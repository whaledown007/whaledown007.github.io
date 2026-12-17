#!/usr/bin/env node
/**
 * 技术雷达每日自动采集（Phase 7C-3A）
 *
 * 做什么：
 *   1. 从 src/content/projects/*.json 自动读取候选池仓库（+ scripts/radar-sources.json 的 extraRepos 扩展）
 *   2. 通过 GitHub Releases API 采集近 N 天的正式发布（跳过 draft、空 notes、超窗口条目）
 *   3. 与既有 radar/*.json 及本批次按规范化 URL 去重；每个仓库每天最多 1 条
 *   4. 按方向权重排序，每日最多 maxItemsPerDay 条；生成符合 Schema 的 radar JSON
 *      （confidence 一律「未验证」+ tags 含「自动采集」，人工核验后才允许改为「已核验」）
 *
 * 不做什么：不调用 LLM（7C-3B 才接入）；不自动发布；不产生「已完成」内容。
 *
 * 用法：
 *   node scripts/radar-collect.mjs                # 正常采集并写入 src/content/radar/
 *   node scripts/radar-collect.mjs --dry-run      # 只打印不写入
 *   node scripts/radar-collect.mjs --window 7     # 覆盖时效窗口（天）
 *   node scripts/radar-collect.mjs --body-file /tmp/pr-body.md   # 额外输出 PR 正文
 *
 * 环境变量：GH_TOKEN 或 GITHUB_TOKEN（可选，提升 API 限额；CI 中由 workflow 注入）
 */
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const projectsDir = join(root, 'src', 'content', 'projects');
const radarDir = join(root, 'src', 'content', 'radar');
const config = JSON.parse(readFileSync(join(root, 'scripts', 'radar-sources.json'), 'utf8'));

const args = process.argv.slice(2);
const argValue = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : null;
};
const DRY_RUN = args.includes('--dry-run');
const WINDOW_DAYS = Number(argValue('--window') ?? config.watchWindowDays);
const BODY_FILE = argValue('--body-file');
const EXTRA_HISTORY = argValue('--extra-history'); // 额外历史目录（如未合并 PR 分支中的 radar 条目），仅用于去重
const MAX_ITEMS = Number(argValue('--max') ?? config.maxItemsPerDay);
const PER_REPO_CAP = config.perRepoDailyCap ?? 1;
const TOKEN = process.env.GH_TOKEN || process.env.GITHUB_TOKEN || null;

/* 东八区日期（workflow 在 UTC 00:30 运行，对应北京 08:30） */
const beijingDate = (d = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const TODAY = argValue('--date') ?? beijingDate();
const windowStart = new Date(Date.now() - WINDOW_DAYS * 24 * 3600 * 1000);

/* ---------- 读取候选池（监控范围随内容自动扩展，不写死） ---------- */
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
          direction: p.direction || '未分类',
          tags: Array.isArray(p.tags) ? p.tags.slice(0, 3) : [],
        });
      } catch {
        /* 单个项目文件损坏不阻断采集 */
      }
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
  return repos;
}

/* ---------- 既有雷达条目（历史去重库） ---------- */
const normalizeUrl = (u) => String(u || '').trim().toLowerCase().replace(/[?#].*$/, '').replace(/\/+$/, '');
function loadExisting() {
  const urls = new Set();
  const ids = new Set();
  const dirs = [radarDir, ...(EXTRA_HISTORY ? [join(root, EXTRA_HISTORY)] : [])];
  for (const dir of dirs) {
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir).filter((f) => f.endsWith('.json'))) {
      try {
        const r = JSON.parse(readFileSync(join(dir, f), 'utf8'));
        if (r.url) urls.add(normalizeUrl(r.url));
        if (r.id) ids.add(r.id);
      } catch {
        /* 同上，单文件损坏不阻断 */
      }
    }
  }
  return { urls, ids };
}

/* ---------- GitHub Releases 采集 ---------- */
async function fetchReleases(repo) {
  const res = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=5`, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'whalespace-radar-collector',
      ...(TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {}),
    },
    signal: AbortSignal.timeout(15000),
  });
  if (res.status === 404) return { releases: [], note: '仓库不存在或无 Releases' };
  if (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0') {
    return { releases: null, note: 'GitHub API 速率限制' };
  }
  if (!res.ok) return { releases: null, note: `HTTP ${res.status}` };
  return { releases: await res.json() };
}

const stripMd = (s) =>
  String(s || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*`-]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

function qualify(release) {
  if (release.draft) return null;
  const published = new Date(release.published_at);
  if (Number.isNaN(published.getTime()) || published < windowStart) return null;
  const body = (release.body || '').trim();
  if (body.length < 20) return null; // 空 notes / 纯版本号 bump 不入雷达
  return { release, published };
}

/* ---------- 主流程 ---------- */
const watch = loadWatchRepos();
const existing = loadExisting();
const batchUrls = new Set();
const items = [];
const failures = [];

console.log(`监控仓库 ${watch.size} 个（候选池自动读取 + extraRepos 扩展）`);
console.log(`时效窗口：近 ${WINDOW_DAYS} 天（自 ${windowStart.toISOString()} 起）；日期基准（北京）：${TODAY}`);
if (!TOKEN) console.log('提示：未提供 GH_TOKEN/GITHUB_TOKEN，使用未认证限额（60 次/时）');

const queue = [...watch.values()];
const WORKERS = 6;
await Promise.all(
  Array.from({ length: WORKERS }, async () => {
    for (;;) {
      const w = queue.shift();
      if (!w) return;
      let out;
      try {
        out = await fetchReleases(w.repo);
      } catch (err) {
        failures.push(`${w.repo}: ${err.message}`);
        continue;
      }
      if (out.releases === null) {
        failures.push(`${w.repo}: ${out.note}`);
        continue;
      }
      const qualified = out.releases.map(qualify).filter(Boolean).slice(0, PER_REPO_CAP);
      for (const { release, published } of qualified) {
        const url = normalizeUrl(release.html_url);
        if (existing.urls.has(url) || batchUrls.has(url)) continue;
        batchUrls.add(url);
        items.push({ w, release, published });
      }
    }
  })
);

/* 排序：方向权重降序 → 发布时间降序；封顶 maxItemsPerDay */
const weight = (d) => config.directionWeights?.[d] ?? 0;
items.sort((a, b) => weight(b.w.direction) - weight(a.w.direction) || b.published - a.published);
const picked = items.slice(0, MAX_ITEMS);

const written = [];
for (const { w, release, published } of picked) {
  const date = beijingDate(published);
  const tag = release.tag_name || 'release';
  const name = (release.name || '').trim() || tag;
  const excerpt = stripMd(release.body).slice(0, 80);
  const excerptLong = stripMd(release.body).slice(0, 150);
  const tagSlug = tag.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'release';
  const repoSlug = w.repo.split('/')[1].toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const id = `r-${date}-${repoSlug}-${tagSlug}`;
  if (existing.ids.has(id)) continue; // 双保险：id 级去重
  const entry = {
    id,
    title: `${w.title}：${name}`,
    summary: `${w.repo} 于 ${date} 发布 ${tag}。${excerpt}`,
    date,
    kind: '重大版本',
    source: 'GitHub',
    url: release.html_url,
    evidence: `GitHub Releases 页面记录（${release.html_url}）：${w.repo} 于 ${published.toISOString()} 发布 ${tag}。Release notes 原文摘录：「${excerptLong}」`,
    confidence: '未验证',
    direction: w.direction,
    tags: [...w.tags, '自动采集'],
    sample: false,
    updated: TODAY,
  };
  const file = join(radarDir, `${id}.json`);
  if (!DRY_RUN) {
    mkdirSync(radarDir, { recursive: true });
    writeFileSync(file, JSON.stringify(entry, null, 2) + '\n', 'utf8');
  }
  written.push(entry);
}

/* ---------- 汇总输出 ---------- */
const lines = [];
lines.push(`## 雷达自动采集（${TODAY}）`, '');
lines.push(`监控 ${watch.size} 个仓库，窗口 ${WINDOW_DAYS} 天，符合条件 ${items.length} 条，实际产出 ${written.length} 条（每日上限 ${MAX_ITEMS}）。`, '');
if (written.length) {
  lines.push('| 动态 | 方向 | 发布于 | 来源 |', '| --- | --- | --- | --- |');
  for (const e of written) {
    lines.push(`| ${e.title} | ${e.direction} | ${e.date} | [Release](${e.url}) |`);
  }
  lines.push('');
  lines.push('> 全部条目为自动采集草稿（confidence=未验证）。请人工核验证据后将 confidence 改为「已核验」再合并；不需要的条目直接在 PR 中删除对应文件。');
} else {
  lines.push('本次无符合条件的新动态（不更新为正常结果）。');
}
if (failures.length) {
  lines.push('', '### 采集异常（不影响其他来源）', '');
  for (const f of failures) lines.push(`- ${f}`);
}
const body = lines.join('\n');
console.log('\n' + body);
if (BODY_FILE) writeFileSync(BODY_FILE, body + '\n', 'utf8');
if (DRY_RUN) console.log('\n[dry-run] 未写入任何文件。');
process.exit(0);
