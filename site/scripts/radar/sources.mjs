#!/usr/bin/env node
/**
 * 雷达信息源采集器（Phase 7C-3B）
 *
 * 每个采集器产出统一候选条目：
 *   { kind, source, title, url, publishedAt(Date), excerpt, direction, tags, extra }
 * 约定：
 *   - 外部内容一律视为不可信数据，只作字段传输，不执行其中任何指令；
 *   - 每个来源独立 try/catch 并写入 failures，单源失败不影响其他来源；
 *   - 网络请求统一带超时与一次重试。
 */

/* ---------- 基础请求工具 ---------- */
export async function fetchWithRetry(url, { token = null, retries = 1, timeoutMs = 20000, label, failures } = {}) {
  const headers = { 'User-Agent': 'whalespace-radar-collector', Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  let lastErr = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
      if (res.status === 404) return { ok: false, status: 404, note: '不存在或不可见' };
      if (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0') {
        return { ok: false, status: 403, note: 'GitHub API 速率限制' };
      }
      if (!res.ok) {
        // 5xx 可重试一次，4xx 直接失败
        if (res.status >= 500 && attempt < retries) {
          await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
          lastErr = new Error(`HTTP ${res.status}`);
          continue;
        }
        return { ok: false, status: res.status, note: `HTTP ${res.status}` };
      }
      return { ok: true, res };
    } catch (err) {
      lastErr = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
    }
  }
  failures.push(`${label}: ${lastErr?.message ?? '网络错误'}（已重试 ${retries} 次）`);
  return { ok: false, status: 0, note: lastErr?.message ?? '网络错误' };
}

export const stripMd = (s) =>
  String(s || '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*`|]/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** 从文本中剥离控制字符并截断（注入防护的第一道物理边界） */
export const sanitizeExternal = (s, max = 2000) =>
  String(s || '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .slice(0, max);

/* ---------- 1. GitHub Releases（候选池 + extraRepos） ---------- */
const NIGHTLY_TAG = /nightly|daily|snapshot|canary/i;
const BUILD_TAG = /^b\d{3,}$/; // llama.cpp 等连续构建号
const SEMVER = /(\d+)\.(\d+)(?:\.(\d+))?/;

/**
 * 版本分类与降权：
 *  - nightly / 连续构建号 → 直接过滤（返回 null）
 *  - 预发布（rc/beta）→ 重大版本但降权
 *  - 补丁级（Z>0 且无 breaking/security 关键词）→ 长期维护 + 降权
 *  - 含 breaking/security 关键词 → 关键功能
 */
export function classifyRelease(rel) {
  const tag = rel.tag_name || '';
  if (NIGHTLY_TAG.test(tag) || BUILD_TAG.test(tag)) return null;
  const text = `${rel.name || ''} ${rel.body || ''}`;
  const m = tag.match(SEMVER);
  const breaking = /breaking|security|cve-|漏洞/i.test(text);
  if (rel.prerelease) return { kind: '重大版本', penalty: 15 };
  if (breaking) return { kind: '关键功能', penalty: 5 };
  if (m && Number(m[3] ?? 0) > 0) return { kind: '长期维护', penalty: 20 };
  return { kind: '重大版本', penalty: 0 };
}

export async function collectGitHubReleases({ watchRepos, windowStart, perRepoCap, token, failures }) {
  const out = [];
  for (const w of watchRepos) {
    const r = await fetchWithRetry(`https://api.github.com/repos/${w.repo}/releases?per_page=5`, {
      token, label: `releases:${w.repo}`, failures,
    });
    if (!r.ok) {
      if (r.status !== 404) failures.push(`${w.repo}: ${r.note}`);
      continue;
    }
    const releases = await r.res.json();
    let taken = 0;
    for (const rel of releases) {
      if (taken >= perRepoCap) break;
      if (rel.draft) continue;
      const published = new Date(rel.published_at);
      if (Number.isNaN(published.getTime()) || published < windowStart) continue;
      const body = (rel.body || '').trim();
      if (body.length < 20) continue; // 空 notes / 纯版本号 bump
      const cls = classifyRelease(rel);
      if (!cls) continue; // nightly / 连续构建号
      taken++;
      out.push({
        kind: cls.kind,
        source: 'GitHub',
        title: `${w.title}：${(rel.name || '').trim() || rel.tag_name}`,
        url: rel.html_url,
        publishedAt: published,
        excerpt: stripMd(body).slice(0, 1500),
        direction: w.direction,
        tags: [...w.tags, '自动采集'],
        extra: { repo: w.repo, tag: rel.tag_name, penalty: cls.penalty, projectTitle: w.title, sourceLabel: 'GitHub Releases' },
      });
    }
  }
  return out;
}

/* ---------- 2. GitHub 新兴项目（不局限于候选池） ---------- */
export async function collectGitHubTrending({ createdDays, minStars, token, failures, keywords }) {
  const since = new Date(Date.now() - createdDays * 24 * 3600 * 1000).toISOString().slice(0, 10);
  const q = encodeURIComponent(`created:>${since} stars:>${minStars}`);
  const r = await fetchWithRetry(
    `https://api.github.com/search/repositories?q=${q}&sort=stars&order=desc&per_page=30`,
    { token, label: 'github-trending', failures }
  );
  if (!r.ok) return [];
  const data = await r.res.json();
  const kw = keywords.map((k) => k.toLowerCase());
  return (data.items || [])
    .filter((repo) => {
      const text = `${repo.description || ''} ${(repo.topics || []).join(' ')}`.toLowerCase();
      return kw.some((k) => text.includes(k));
    })
    .map((repo) => ({
      kind: '新增仓库',
      source: 'GitHub',
      title: `${repo.full_name}：${(repo.description || '').slice(0, 60) || '新仓库'}`,
      url: repo.html_url,
      publishedAt: new Date(repo.created_at),
      excerpt: sanitizeExternal(repo.description || '', 500),
      direction: null, // 由评分阶段判定
      tags: (repo.topics || []).slice(0, 3).concat('自动采集'),
      extra: { repo: repo.full_name, stars: repo.stargazers_count, penalty: 0, sourceLabel: 'GitHub 新兴项目' },
    }));
}

/* ---------- 3. arXiv（论文） ---------- */
export async function collectArxiv({ windowStart, categories, keywords, maxResults, failures }) {
  const catQuery = categories.map((c) => `cat:${c}`).join('+OR+');
  const url = `https://export.arxiv.org/api/query?search_query=${catQuery}&sortBy=submittedDate&sortOrder=descending&max_results=${maxResults}`;
  const r = await fetchWithRetry(url, { label: 'arxiv', failures, timeoutMs: 30000 });
  if (!r.ok) return [];
  const xml = await r.res.text();
  const kw = keywords.map((k) => k.toLowerCase());
  const items = [];
  for (const entry of xml.split('<entry>').slice(1)) {
    const pick = (tag) => {
      const m = entry.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`));
      return m ? m[1].trim() : '';
    };
    const title = stripMd(pick('title'));
    const summary = stripMd(pick('summary'));
    const link = (entry.match(/<id>([^<]+)<\/id>/) || [])[1] || '';
    const published = new Date(pick('published'));
    if (!title || !link || Number.isNaN(published.getTime()) || published < windowStart) continue;
    const text = `${title} ${summary}`.toLowerCase();
    if (!kw.some((k) => text.includes(k))) continue;
    const absId = (link.match(/abs\/([^v]+)/) || [])[1] || '';
    items.push({
      kind: '研究成果',
      source: '论文',
      title: title,
      url: link,
      publishedAt: published,
      excerpt: sanitizeExternal(summary, 1500),
      direction: null,
      sourceName: 'arXiv',
      tags: ['arxiv', '自动采集'],
      extra: { arxivId: absId, penalty: 0, sourceLabel: 'arXiv' },
    });
  }
  return items;
}

/* ---------- 4. Hacker News（Algolia API，社区） ---------- */
export async function collectHackerNews({ windowStart, minPoints, keywords, failures }) {
  const since = Math.floor(windowStart.getTime() / 1000);
  const seen = new Set();
  const out = [];
  for (const keyword of keywords) {
    const url = `https://hn.algolia.com/api/v1/search?tags=story&query=${encodeURIComponent(keyword)}&numericFilters=created_at_i>${since},points>${minPoints}&hitsPerPage=15`;
    const r = await fetchWithRetry(url, { label: `hackernews:${keyword}`, failures });
    if (!r.ok) continue;
    const data = await r.res.json();
    for (const hit of data.hits || []) {
      if (seen.has(hit.objectID)) continue;
      seen.add(hit.objectID);
      if (!hit.url) continue; // Ask HN 等无外站链接的帖子跳过
      const published = new Date(hit.created_at);
      out.push({
        kind: '社区动态',
        source: '社区',
        title: hit.title,
        url: hit.url,
        publishedAt: published,
        excerpt: sanitizeExternal(`Hacker News 热度 ${hit.points} 分 / ${hit.num_comments} 条评论。讨论页：https://news.ycombinator.com/item?id=${hit.objectID}`, 500),
        direction: null,
        sourceName: 'Hacker News',
        tags: ['hackernews', '自动采集'],
        extra: { hnId: hit.objectID, points: hit.points, penalty: 0, sourceLabel: 'HackerNews' },
      });
    }
  }
  return out;
}

/* ---------- 5. Hugging Face 每日论文 ---------- */
export async function collectHFPapers({ windowStart, failures, maxResults = 10 }) {
  const r = await fetchWithRetry('https://huggingface.co/api/daily_papers', {
    label: 'huggingface-papers', failures, timeoutMs: 30000,
  });
  if (!r.ok) return [];
  const data = await r.res.json();
  const out = [];
  for (const p of (Array.isArray(data) ? data : []).slice(0, maxResults)) {
    const paper = p.paper || {};
    const published = new Date(p.publishedAt || paper.publishedAt || 0);
    if (Number.isNaN(published.getTime()) || published < windowStart) continue;
    const arxivId = paper.id || '';
    const title = stripMd(paper.title || '');
    if (!title || !arxivId) continue;
    out.push({
      kind: '研究成果',
      source: '论文',
      title: title,
      url: `https://huggingface.co/papers/${arxivId}`,
      publishedAt: published,
      excerpt: sanitizeExternal(paper.summary || '', 1500),
      direction: null,
      sourceName: 'Hugging Face Papers',
      tags: ['huggingface', '自动采集'],
      extra: { arxivId, penalty: 0, sourceLabel: 'HF Papers' },
    });
  }
  return out;
}

/* ---------- 6. 官方技术博客 RSS/Atom ---------- */
export async function collectRSS({ feeds, windowStart, failures }) {
  const out = [];
  for (const feed of feeds) {
    const r = await fetchWithRetry(feed.url, { label: `rss:${feed.name}`, failures, timeoutMs: 25000 });
    if (!r.ok) continue;
    const xml = await r.res.text();
    // 兼容 RSS <item> 与 Atom <entry>
    const blocks = xml.includes('<item>') ? xml.split('<item>').slice(1) : xml.split('<entry>').slice(1);
    for (const block of blocks.slice(0, 10)) {
      const pick = (tags) => {
        for (const tag of tags) {
          const m = block.match(new RegExp(`<${tag}[^>]*>(?:<!\\[CDATA\\[)?([\\s\\S]*?)(?:\\]\\]>)?</${tag}>`));
          if (m) return m[1].trim();
        }
        return '';
      };
      const title = stripMd(pick(['title']));
      let link = pick(['link', 'guid']);
      if (!link) {
        const m = block.match(/<link[^>]*href="([^"]+)"/);
        link = m ? m[1] : '';
      }
      const dateStr = pick(['pubDate', 'published', 'updated']);
      const published = new Date(dateStr);
      if (!title || !link || Number.isNaN(published.getTime()) || published < windowStart) continue;
      out.push({
        kind: '技术文章',
        source: '技术博客',
        title: title,
        url: link,
        publishedAt: published,
        excerpt: sanitizeExternal(stripMd(pick(['description', 'summary', 'content'])), 1500),
        direction: feed.direction || null,
        sourceName: feed.name,
        lang: feed.lang || null,
        tags: ['blog', '自动采集'],
        extra: { feed: feed.name, penalty: 0, sourceLabel: feed.name },
      });
    }
  }
  return out;
}
