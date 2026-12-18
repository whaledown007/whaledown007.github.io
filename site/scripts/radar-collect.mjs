#!/usr/bin/env node
/**
 * 技术雷达每日自动采集（Phase 7C-4：优质技术文章发现与学习平台）
 *
 * 管线：滚动清理（保留期/上限/豁免）→ 多源采集（文章为主）→ 历史去重/人工排除/跨源合并
 *       → 规则预筛（候选池）→ 正文抓取 → AI 评分 + 中文解读（可降级/主备供应商）
 *       → 阈值过滤 → 来源名额 → 每日目标 → 生成 radar JSON → 汇总输出（供 PR 正文）
 *
 * 红线：
 *   - 自动条目 confidence 一律「未验证」+ tags 含「自动采集」；已核验只能人工改
 *   - 无 LLM Key 或 LLM 异常 → 自动降级为纯规则模式，不中断采集
 *   - 外部内容一律视为不可信数据（见 sources.mjs / fetch-article.mjs / llm.mjs 的注入防护）
 *   - 采集失败时不误删有效内容；人工核验/非自动/已转入知识库的内容不受自动清理影响
 *
 * 用法：
 *   node scripts/radar-collect.mjs [--dry-run] [--window N] [--date YYYY-MM-DD]
 *       [--max N] [--no-llm] [--body-file <path>] [--pending-dir <dir>]
 *
 * 环境变量：
 *   GH_TOKEN / GITHUB_TOKEN   GitHub API（可选，提升限额）
 *   RADAR_LLM_API_KEY / RADAR_LLM_BACKUP_API_KEY        主/备供应商密钥（Secret）
 *   RADAR_LLM_BASE_URL / RADAR_LLM_MODEL / RADAR_LLM_TOKEN_BUDGET        主供应商（Variables）
 *   RADAR_LLM_BACKUP_BASE_URL / RADAR_LLM_BACKUP_MODEL / RADAR_LLM_BACKUP_TOKEN_BUDGET  备用（Variables）
 *   RADAR_LLM_THRESHOLD       AI 入选阈值（0-10，默认 6）
 */
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  collectGitHubReleases,
  collectGitHubTrending,
  collectArxiv,
  collectHackerNews,
  collectHFPapers,
  collectRSS,
} from './radar/sources.mjs';
import { fetchArticleContent } from './radar/fetch-article.mjs';
import { llmConfigFromEnv, scoreItemsWithLLM } from './radar/llm.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const projectsDir = join(root, 'src', 'content', 'projects');
const radarDir = join(root, 'src', 'content', 'radar');
const knowledgeDir = join(root, 'src', 'content', 'docs', 'techlab', 'knowledge');
const config = JSON.parse(readFileSync(join(root, 'scripts', 'radar-sources.json'), 'utf8'));

const args = process.argv.slice(2);
const argValue = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const DRY_RUN = args.includes('--dry-run');
const NO_LLM = args.includes('--no-llm');
const WINDOW_DAYS = Number(argValue('--window') ?? config.watchWindowDays);
const RSS_WINDOW_DAYS = config.rssWindowDays ?? 7;
const BODY_FILE = argValue('--body-file');
const PENDING_DIR = argValue('--pending-dir');
const DAILY_TARGET = Number(argValue('--max') ?? config.dailyTarget ?? 10);
const PER_REPO_CAP = config.perRepoDailyCap ?? 1;
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || null;
const ARTICLE_RETENTION_DAYS = config.articleRetentionDays ?? 20;
const MAX_AUTO_ARTICLES = config.maxAutoArticles ?? 200;

const beijingDate = (d = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const TODAY = argValue('--date') ?? beijingDate();
const windowStart = new Date(Date.now() - WINDOW_DAYS * 24 * 3600 * 1000);
const rssWindowStart = new Date(Date.now() - RSS_WINDOW_DAYS * 24 * 3600 * 1000);

/* ---------- 监控仓库（候选池自动读取 + extraRepos 扩展） ---------- */
function loadWatchRepos() {
  const repos = new Map();
  if (existsSync(projectsDir)) {
    for (const f of readdirSync(projectsDir).filter((f) => f.endsWith('.json'))) {
      try {
        const p = JSON.parse(readFileSync(join(projectsDir, f), 'utf8'));
        if (p.sample || !p.ownerRepo || p.ownerRepo.startsWith('example/')) continue;
        repos.set(p.ownerRepo.toLowerCase(), {
          repo: p.ownerRepo,
          title: p.title,
          direction: p.direction || null,
          tags: Array.isArray(p.tags) ? p.tags.slice(0, 3) : [],
        });
      } catch { /* 单文件损坏不阻断 */ }
    }
  }
  for (const extra of config.extraRepos || []) {
    if (!extra.repo || !extra.direction) continue;
    repos.set(extra.repo.toLowerCase(), {
      repo: extra.repo,
      title: extra.title || extra.repo,
      direction: extra.direction,
      tags: Array.isArray(extra.tags) ? extra.tags : [],
    });
  }
  return [...repos.values()];
}

/* ---------- 待审条目处理：拷回保留 + 超期清理（防长期无人审核时无限累积） ---------- */
// 规则：人工动过的条目（confidence 非「未验证」或非自动采集）永久保留；
// 自动且未核验的条目超过 pendingRetentionDays 天从待审 PR 移除（git 历史仍可查）。
const pendingRetentionDays = config.pendingRetentionDays ?? 7;
let pendingKept = 0;
let pendingExpired = 0;
if (PENDING_DIR && existsSync(join(root, PENDING_DIR))) {
  mkdirSync(radarDir, { recursive: true });
  for (const f of readdirSync(join(root, PENDING_DIR)).filter((f) => f.endsWith('.json'))) {
    try {
      const e = JSON.parse(readFileSync(join(root, PENDING_DIR, f), 'utf8'));
      const isAuto = Array.isArray(e.tags) && e.tags.includes('自动采集');
      const isUnverified = e.confidence === '未验证';
      const ageDays = (Date.now() - new Date(e.updated).getTime()) / 86400000;
      if (!isAuto || !isUnverified || ageDays < pendingRetentionDays) {
        writeFileSync(join(radarDir, f), JSON.stringify(e, null, 2) + '\n', 'utf8');
        pendingKept++;
      } else {
        pendingExpired++;
      }
    } catch { /* 单个损坏跳过 */ }
  }
}

/* ---------- 滚动清理（文章保留期 + 上限 + 豁免） ---------- */
// 清理对象：自动采集 且 未验证 的条目，且满足 (超过保留期) 或 (超出总量上限的最旧者)。
// 豁免：人工核验（已核验）、非自动采集（人工编写）、被知识库笔记引用的条目。
function loadKnowledgeRefs() {
  const refs = new Set();
  if (existsSync(knowledgeDir)) {
    for (const f of readdirSync(knowledgeDir).filter((f) => f.endsWith('.md') || f.endsWith('.mdx'))) {
      try {
        for (const m of readFileSync(join(knowledgeDir, f), 'utf8').matchAll(/\/techlab\/radar\/([a-z0-9-]+)\//g)) {
          refs.add(m[1]);
        }
      } catch { /* 同上 */ }
    }
  }
  return refs;
}

function rollingCleanup(reserveSlots = 0) {
  if (!existsSync(radarDir)) return { removed: 0, keptAuto: 0 };
  const entries = [];
  for (const f of readdirSync(radarDir).filter((f) => f.endsWith('.json'))) {
    try {
      const e = JSON.parse(readFileSync(join(radarDir, f), 'utf8'));
      entries.push({ f, e });
    } catch { /* 损坏文件不参与清理判断 */ }
  }
  const knowledgeRefs = loadKnowledgeRefs();
  const exempt = (e, f) =>
    e.confidence !== '未验证' ||
    !(Array.isArray(e.tags) && e.tags.includes('自动采集')) ||
    knowledgeRefs.has(e.id) ||
    knowledgeRefs.has(f.replace(/\.json$/, ''));

  const cutoff = Date.now() - ARTICLE_RETENTION_DAYS * 86400000;
  const autos = entries
    .filter(({ e, f }) => !exempt(e, f))
    .sort((a, b) => new Date(a.e.updated) - new Date(b.e.updated));

  const toDelete = new Set();
  for (const { f, e } of autos) {
    if (new Date(e.updated).getTime() < cutoff) toDelete.add(f);
  }
  // 数量上限需为今日计划新增预留名额，确保写入后总量仍 ≤ maxAutoArticles
  const effectiveMax = Math.max(0, MAX_AUTO_ARTICLES - Math.max(0, reserveSlots));
  const remainingAfterAge = autos.filter((a) => !toDelete.has(a.f));
  if (remainingAfterAge.length > effectiveMax) {
    for (const a of remainingAfterAge.slice(0, remainingAfterAge.length - effectiveMax)) {
      toDelete.add(a.f);
    }
  }
  for (const f of toDelete) {
    if (!DRY_RUN) unlinkSync(join(radarDir, f));
  }
  return { removed: toDelete.size, keptAuto: autos.length - toDelete.size };
}

/* ---------- 历史去重库（既有雷达 + 刚拷回的待审条目） ---------- */
const normalizeUrl = (u) => String(u || '').trim().toLowerCase().replace(/[?#].*$/, '').replace(/\/+$/, '');
function loadExisting() {
  const urls = new Set();
  const ids = new Set();
  const arxivIds = new Set();
  let todayAuto = 0;
  const countedIds = new Set();
  if (!existsSync(radarDir)) return { urls, ids, arxivIds, todayAuto };
  for (const f of readdirSync(radarDir).filter((f) => f.endsWith('.json'))) {
    try {
      const r = JSON.parse(readFileSync(join(radarDir, f), 'utf8'));
      if (r.url) {
        urls.add(normalizeUrl(r.url));
        const m = String(r.url).match(/(?:arxiv\.org\/abs\/|huggingface\.co\/papers\/)([^v?\s#]+)/i);
        if (m) arxivIds.add(m[1]);
      }
      if (r.id) ids.add(r.id);
      if (r.updated === TODAY && Array.isArray(r.tags) && r.tags.includes('自动采集') && r.id && !countedIds.has(r.id)) {
        countedIds.add(r.id);
        todayAuto++;
      }
    } catch { /* 同上 */ }
  }
  return { urls, ids, arxivIds, todayAuto };
}

/* 人工排除清单（一行一个链接，# 开头为注释）：被排除的条目不重新采集 */
function loadDismissed() {
  const f = join(root, 'scripts', 'radar-dismissed.txt');
  const urls = new Set();
  if (existsSync(f)) {
    for (const line of readFileSync(f, 'utf8').split('\n')) {
      const t = line.trim();
      if (t && !t.startsWith('#')) urls.add(normalizeUrl(t));
    }
  }
  return urls;
}

/* 规则模式的方向分类：按方向关键词命中数归类，无命中时回落到来源自带方向或站点重点方向 */
function classifyDirection(c) {
  if (c.direction) return c.direction;
  const text = `${c.title} ${c.excerpt || ''}`.toLowerCase();
  let best = null;
  let bestHits = 0;
  for (const [dir, kws] of Object.entries(config.directionKeywordMap || {})) {
    const hits = kws.filter((k) => text.includes(k.toLowerCase())).length;
    if (hits > bestHits) {
      best = dir;
      bestHits = hits;
    }
  }
  return best ?? 'AI Infra'; // 无关键词命中时回落到本站重点方向（内容已过来源级关键词粗筛）
}

/* ---------- 跨源近重复合并（同一事件多源报道） ---------- */
const titleTokens = (t) =>
  new Set(String(t).toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, ' ').split(' ').filter((w) => w.length > 2));
function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let inter = 0;
  for (const w of a) if (b.has(w)) inter++;
  return inter / (a.size + b.size - inter);
}
function dedupCrossSource(items) {
  const kept = [];
  const tokenSets = [];
  for (const item of items) {
    const tokens = titleTokens(item.title);
    let dup = false;
    for (const tk of tokenSets) {
      if (jaccard(tokens, tk) > 0.6) { dup = true; break; }
    }
    if (!dup) {
      kept.push(item);
      tokenSets.push(tokens);
    }
  }
  return kept;
}

/* ---------- 综合评分（方向权重是评分因子而非排序唯一依据） ---------- */
const weight = (d) => config.directionWeights?.[d] ?? 5;
const freshnessOf = (item) => Math.max(0, 10 - Math.floor((Date.now() - item.publishedAt.getTime()) / 86400000) * 3);
function ruleScore(item) {
  const freshness = freshnessOf(item);
  const len = (item.excerpt || '').length;
  const quality = len > 2000 ? 8 : len > 500 ? 5 : len > 0 ? 2 : 0;
  return weight(item.direction) * 0.4 + freshness * 3 + quality * 2 - (item.extra?.penalty ?? 0);
}

/* ---------- 主流程 ---------- */
const failures = [];
const watch = loadWatchRepos();
const src = config.sources || {};

console.log(`监控仓库 ${watch.length} 个（候选池自动读取 + extraRepos 扩展）`);
console.log(`时效窗口：Releases 近 ${WINDOW_DAYS} 天 / RSS 近 ${RSS_WINDOW_DAYS} 天；日期基准（北京）：${TODAY}`);
if (!TOKEN) console.log('提示：未提供 GH_TOKEN/GITHUB_TOKEN，GitHub 使用未认证限额（60 次/时）');

/* 采集（每源独立容错：HTTP 错误与解析异常都隔离记录） */
let candidates = [];
const sourceStats = [];
const sourcesFailed = [];
let sourcesOk = 0;
const collectSource = async (name, fn) => {
  try {
    const items = await fn();
    sourceStats.push(`${name} ${items.length} 条`);
    sourcesOk++;
    candidates.push(...items);
  } catch (err) {
    failures.push(`${name}: ${err.message}（解析或内部异常）`);
    sourcesFailed.push(name);
    sourceStats.push(`${name} 失败`);
  }
};
if (src.rss?.enabled && Array.isArray(src.rss.feeds)) {
  await collectSource('RSS 博客', () => collectRSS({ feeds: src.rss.feeds, windowStart: rssWindowStart, failures }));
}
if (src.githubReleases?.enabled !== false) {
  await collectSource('GitHub Releases', () => collectGitHubReleases({ watchRepos: watch, windowStart, perRepoCap: PER_REPO_CAP, token: TOKEN, failures }));
}
if (src.githubTrending?.enabled) {
  await collectSource('GitHub 新兴项目', () => collectGitHubTrending({ ...src.githubTrending, token: TOKEN, failures, keywords: config.directionKeywords || [] }));
}
if (src.arxiv?.enabled) {
  await collectSource('arXiv', () => collectArxiv({ ...src.arxiv, windowStart, keywords: config.directionKeywords || [], failures }));
}
if (src.hackerNews?.enabled) {
  await collectSource('HackerNews', () => collectHackerNews({ ...src.hackerNews, windowStart, failures }));
}
if (src.huggingFacePapers?.enabled) {
  await collectSource('HF Papers', () => collectHFPapers({ ...src.huggingFacePapers, windowStart, failures }));
}

/* 采集结束后：先读既有内容与今日名额，再做预留式滚动清理（全部来源失败时跳过，不误删有效内容） */
const existing = loadExisting();
const dismissed = loadDismissed();
// 今日已产出（含未合并 PR）的自动条目占名额；清理为新增预留名额，使最终总量仍符合上限
const slotsPlanned = Math.max(0, DAILY_TARGET - existing.todayAuto);
let cleanup = { removed: 0, keptAuto: 0, skipped: true };
if (sourcesOk > 0) {
  cleanup = rollingCleanup(slotsPlanned);
  console.log(`滚动清理：移除过期自动条目 ${cleanup.removed} 条，当前自动条目 ${cleanup.keptAuto} 条（保留期 ${ARTICLE_RETENTION_DAYS} 天 / 上限 ${MAX_AUTO_ARTICLES} 篇，已为今日新增预留 ${slotsPlanned} 个名额）`);
} else {
  console.log('全部来源采集失败：本次跳过滚动清理，不删除任何既有内容');
}

/* 历史去重 + 人工排除 + 批次内论文 ID 去重（arXiv 与 HF Papers 同源合并） */
const beforeHistory = candidates.length;
const batchArxivIds = new Set();
candidates = candidates.filter((c) => {
  if (existing.urls.has(normalizeUrl(c.url))) return false;
  if (dismissed.has(normalizeUrl(c.url))) return false;
  const aid = c.extra?.arxivId;
  if (aid) {
    if (existing.arxivIds.has(aid) || batchArxivIds.has(aid)) return false;
    batchArxivIds.add(aid);
  }
  return true;
});
const historyDropped = beforeHistory - candidates.length;

/* 规则模式的方向分类（AI 模式下由 AI 修正） */
for (const c of candidates) c.direction = classifyDirection(c);

/* 跨源近重复合并 */
const beforeCross = candidates.length;
candidates = dedupCrossSource(candidates);
const crossDropped = beforeCross - candidates.length;

/* 规则预筛：候选池封顶（控制正文抓取与 AI 调用量） */
const llmPoolSize = config.llmCandidatePool ?? 20;
const preScored = candidates
  .map((c) => ({ item: c, base: ruleScore(c) }))
  .sort((a, b) => b.base - a.base || b.item.publishedAt - a.item.publishedAt);
const poolCandidates = preScored.slice(0, llmPoolSize).map((s) => s.item);

/* 正文抓取（AI 解读需要真实原文；失败则仅用摘要，并在汇总中记录） */
let contentFetched = 0;
for (const c of poolCandidates) {
  if (c.extra?.repo && c.excerpt && c.excerpt.length > 400) continue; // Release notes 已是完整内容
  const content = await fetchArticleContent(c.url, failures);
  if (content) {
    c.content = content.text;
    c.pageLinks = content.links;
    contentFetched++;
  }
}

/* 可解读性门槛：正文抓取成功或摘要足够完整才送 AI 解读；
   正文抓取失败且摘要过短的条目不作为完整技术文章发布（仅作规则模式普通条目） */
const analyzable = (c) => Boolean(c.content) || (c.excerpt || '').length >= 400;
const llmCandidates = poolCandidates.filter(analyzable);
const notAnalyzable = poolCandidates.length - llmCandidates.length;

/* AI 评分 + 中文解读（可降级，支持主/备供应商故障转移；仅可解读条目送审） */
const llmConfig = NO_LLM ? null : llmConfigFromEnv(process.env);
let llmResult = null;
let mode = '规则模式';
if (llmConfig) {
  llmResult = await scoreItemsWithLLM(llmCandidates, llmConfig, failures);
  if (llmResult && llmResult.scores.size > 0) {
    mode = `AI 评分模式（${llmResult.providerUsed} ${llmResult.modelUsed}，${llmResult.scores.size} 条 AI 评分）`;
  } else if (llmCandidates.length > 0) {
    mode = '规则模式（AI 全部失败或预算耗尽，已降级）';
  } else {
    mode = '规则模式（无可解读候选）';
  }
} else {
  mode = NO_LLM ? '规则模式（--no-llm）' : '规则模式（未配置 RADAR_LLM_API_KEY）';
}

/* 综合评分：AI 模式 = AI 分 × 7 + 方向权重 × 0.5 + 时效 × 0.5 − 降权；规则模式 = ruleScore */
const scored = poolCandidates.map((c) => {
  const ai = llmResult?.scores.get(c.url) ?? null;
  if (ai) c.direction = ai.direction; // AI 修正方向归类
  const base = ruleScore(c);
  const final = ai ? ai.score * 7 + weight(ai.direction) * 0.5 + freshnessOf(c) * 0.5 - (c.extra?.penalty ?? 0) : base;
  return { item: c, ai, base, final };
});

/* AI 阈值过滤：AI 已评分条目低于阈值淘汰；降级/未送审条目回退规则评分、保留入选资格 */
let pool = scored;
if (llmResult) {
  pool = scored.filter((s) => (s.ai ? s.ai.score >= llmConfig.primary.threshold : true));
}
pool.sort((a, b) => b.final - a.final || b.item.publishedAt - a.item.publishedAt);

/* 来源名额（文章类来源不设上限；Release/论文/社区动态等按 sourceCaps 限制） */
const caps = config.sourceCaps || {};
const perSourceCount = new Map();
const cappedPool = [];
for (const s of pool) {
  const label = s.item.extra?.sourceLabel || s.item.sourceName || s.item.source;
  const cap = caps[label];
  if (cap != null) {
    const n = perSourceCount.get(label) || 0;
    if (n >= cap) continue;
    perSourceCount.set(label, n + 1);
  }
  cappedPool.push(s);
}

/* 窗口扩展：优质内容不足时放宽 RSS 窗口再补一轮（不凑数，仅补充达标内容）；
   与首次采集共享同一 LLM 状态（预算与供应商），不独立计算 */
let windowExpanded = false;
if (llmResult && cappedPool.filter((s) => s.ai).length < DAILY_TARGET && RSS_WINDOW_DAYS < 14 && src.rss?.enabled) {
  const widerStart = new Date(Date.now() - 14 * 86400000);
  const more = await collectRSS({ feeds: src.rss.feeds, windowStart: widerStart, failures });
  const fresh = more.filter((c) => {
    if (existing.urls.has(normalizeUrl(c.url)) || dismissed.has(normalizeUrl(c.url))) return false;
    return !poolCandidates.some((p) => normalizeUrl(p.url) === normalizeUrl(c.url));
  });
  if (fresh.length) {
    windowExpanded = true;
    for (const c of fresh) c.direction = classifyDirection(c);
    for (const c of fresh.slice(0, llmPoolSize)) {
      const content = await fetchArticleContent(c.url, failures);
      if (content) {
        c.content = content.text;
        c.pageLinks = content.links;
      }
    }
    const moreAnalyzable = fresh.filter(analyzable).slice(0, llmPoolSize);
    const more2 = await scoreItemsWithLLM(moreAnalyzable, llmConfig, failures, llmResult._state);
    if (more2) {
      llmResult = more2;
      for (const c of fresh) {
        const ai = more2.scores.get(c.url) ?? null;
        if (!ai || ai.score < llmConfig.primary.threshold) continue;
        const label = c.extra?.sourceLabel || c.sourceName || c.source;
        const cap = caps[label];
        if (cap != null && (perSourceCount.get(label) || 0) >= cap) continue;
        if (cap != null) perSourceCount.set(label, (perSourceCount.get(label) || 0) + 1);
        c.direction = ai.direction;
        const final = ai.score * 7 + weight(ai.direction) * 0.5 + freshnessOf(c) * 0.5 - (c.extra?.penalty ?? 0);
        cappedPool.push({ item: c, ai, base: ruleScore(c), final });
      }
      cappedPool.sort((a, b) => b.final - a.final || b.item.publishedAt - a.item.publishedAt);
    }
  }
}

/* 每日目标：今日已产出（含未合并 PR）的自动条目占用名额，重跑不超额 */
const slots = Math.max(0, DAILY_TARGET - existing.todayAuto);
const picked = cappedPool.slice(0, slots);

/* ---------- 生成 radar JSON ---------- */
// 同日同源多条目必须区分：id 附 URL 短哈希，避免互相覆盖
const urlHash = (u) => {
  let h = 5381;
  for (let i = 0; i < u.length; i++) h = ((h << 5) + h + u.charCodeAt(i)) >>> 0;
  return h.toString(36).slice(-4);
};
const written = [];
for (const { item: c, ai } of picked) {
  const date = beijingDate(c.publishedAt);
  const slugSource = c.extra?.repo?.split('/')[1] || c.extra?.arxivId || c.extra?.feed || c.sourceName || c.source;
  const slug = `${date}-${String(slugSource)}`
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const id = `r-${slug}-${urlHash(normalizeUrl(c.url))}`;
  if (existing.ids.has(id)) continue;
  // 标题：中文标题优先（AI 提供），原标题保留在 titleOriginal
  const titleZh = ai?.titleZh || c.title;
  const summary = ai
    ? ai.summary
    : `${(c.excerpt || '').slice(0, 120) || c.title}`;
  const evidenceHead = c.extra?.repo
    ? `GitHub 记录（${c.url}），发布于 ${c.publishedAt.toISOString()}`
    : `${c.sourceName || c.source}（${c.url}），发布于 ${c.publishedAt.toISOString()}`;
  // 相关链接：只允许页面真实存在的链接
  const relatedLinks = ai
    ? (ai.relatedLinkUrls || [])
        .map((u) => (c.pageLinks || []).find((l) => l.url === u))
        .filter(Boolean)
    : [];
  const entry = {
    id,
    title: titleZh,
    ...(ai?.titleZh && ai.titleZh !== c.title ? { titleOriginal: c.title } : {}),
    summary: summary.length >= 20 ? summary : `${summary}（摘要过短，待人工补充）`,
    date,
    kind: c.kind,
    source: c.source,
    url: c.url,
    evidence: `${evidenceHead}。原文摘录：「${(c.content || c.excerpt || '').slice(0, 150)}」`,
    confidence: '未验证',
    direction: c.direction || 'AI Infra',
    tags: c.tags,
    sample: false,
    updated: TODAY,
    ...(c.lang || ai?.language ? { language: ai?.language || c.lang } : {}),
    ...(c.sourceName ? { sourceName: c.sourceName } : {}),
    ...(ai?.intro ? { intro: ai.intro } : {}),
    ...(ai?.keyPoints?.length ? { keyPoints: ai.keyPoints } : {}),
    ...(ai?.learningValue ? { learningValue: ai.learningValue } : {}),
    ...(relatedLinks.length ? { relatedLinks } : {}),
  };
  const file = join(radarDir, `${id}.json`);
  if (!DRY_RUN) {
    mkdirSync(radarDir, { recursive: true });
    writeFileSync(file, JSON.stringify(entry, null, 2) + '\n', 'utf8');
  }
  written.push({ entry, ai, final: Math.round((picked.find((s) => s.item === c)?.final ?? 0) * 10) / 10 });
}

/* ---------- 汇总输出（区分采集失败与真实零更新） ---------- */
const lines = [];
lines.push(`## 雷达自动采集（${TODAY}）`, '');
lines.push(`模式：${mode}`);
if (llmConfig && llmResult) {
  const budgetText = Object.entries(llmResult.budgetByProvider)
    .map(([name, used]) => {
      const prov = name === llmConfig.primary.name ? llmConfig.primary : llmConfig.backup;
      const cap = prov.tokenBudget > 0 ? ` / 单次上限 ${prov.tokenBudget}` : '（不限量）';
      return `${name}约 ${used} tokens${cap}`;
    })
    .join('；');
  lines.push(`Token 消耗（单次运行，按 API usage 实报校正、失败调用按估算计入）：${budgetText}。`);
}
lines.push(`采集：${sourceStats.join('；') || '无来源启用'}；历史去重 ${historyDropped} 条；跨源合并 ${crossDropped} 条；正文抓取成功 ${contentFetched}/${poolCandidates.length}；今日已占名额 ${existing.todayAuto} 条；本次产出 ${written.length} 条（每日目标 ${DAILY_TARGET}）。`);
lines.push(`滚动清理：本次移除过期自动条目 ${cleanup.removed} 条；当前自动条目 ${cleanup.keptAuto} 条（保留 ${ARTICLE_RETENTION_DAYS} 天 / 上限 ${MAX_AUTO_ARTICLES} 篇；人工核验与人工编写内容不受影响）。`);
if (windowExpanded) lines.push('', '> 今日优质内容不足，已自动将文章窗口扩展至 14 天补充候选（仅补充达标内容，不凑数）。');
lines.push('');
if (written.length) {
  lines.push('| 文章 | 方向 | 评分 | 发布于 | 来源 |', '| --- | --- | --- | --- | --- |');
  for (const { entry, ai, final } of written) {
    lines.push(`| ${entry.title} | ${entry.direction} | ${ai ? `AI ${ai.score}/10 · 综合 ${final}` : `规则 ${final}`} | ${entry.date} | [链接](${entry.url}) |`);
  }
  lines.push('');
  lines.push('> 全部条目为自动采集草稿（confidence=未验证）。请人工核验证据后将 confidence 改为「已核验」再合并；不需要的条目直接在 PR 中删除对应文件。要永久排除某条（窗口期内防止重新采集）：删除其 JSON 文件，并把链接加入 `site/scripts/radar-dismissed.txt`（一行一个）。');
} else if (sourcesFailed.length > 0 && sourcesOk === 0) {
  lines.push(`**本次无产出：全部来源采集失败**（${sourcesFailed.join('、')}，见下方异常列表），非真实零更新。`);
} else if (sourcesFailed.length > 0) {
  lines.push(`本次无产出：部分来源失败（${sourcesFailed.join('、')}），其余来源无有效更新。`);
} else if (existing.todayAuto >= DAILY_TARGET) {
  lines.push(`今日已达每日目标（${DAILY_TARGET} 条，含未合并 PR 中的条目），本次不再新增。`);
} else {
  lines.push('本次无符合条件的优质内容（真实零更新，属正常结果，不为更新而凑数）。');
}
if (pendingKept > 0 || pendingExpired > 0) {
  lines.push('', `> 待审条目：保留 ${pendingKept} 条${pendingExpired > 0 ? `，清理超期（>${pendingRetentionDays} 天）未核验条目 ${pendingExpired} 条（git 历史可查）` : ''}。`);
}
if (llmResult && (llmResult.budgetSkipped > 0 || llmResult.degraded.length || llmResult.failoverEvents.length)) {
  lines.push('', '### AI 降级、故障转移与预算');
  for (const e of llmResult.failoverEvents) lines.push(`- 故障转移：${e}`);
  if (llmResult.budgetSkipped > 0) lines.push(`- 超出 token 预算，${llmResult.budgetSkipped} 条未送 AI 评分（按规则模式处理）`);
  for (const u of llmResult.degraded) lines.push(`- AI 输出异常，按规则模式降级：${u}`);
}
if (failures.length) {
  const bySrc = {};
  for (const f of failures) {
    const k = f.startsWith('LLM') ? 'LLM API' : f.split(':')[0];
    bySrc[k] = (bySrc[k] || 0) + 1;
  }
  lines.push('', `### 采集异常（共 ${failures.length} 项，已隔离，不影响其他来源）`, '');
  for (const [k, n] of Object.entries(bySrc)) lines.push(`- ${k}：${n} 项`);
  lines.push('', '<details><summary>异常明细</summary>', '');
  for (const f of failures) lines.push(`- ${f}`);
  lines.push('', '</details>');
}
const body = lines.join('\n');
console.log('\n' + body);
if (BODY_FILE) writeFileSync(BODY_FILE, body + '\n', 'utf8');
if (DRY_RUN) console.log('\n[dry-run] 未写入任何文件。');
process.exit(0);
