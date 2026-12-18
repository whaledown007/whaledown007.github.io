#!/usr/bin/env node
/**
 * 文章正文抓取与提取（Phase 7C-4）
 *
 * 目的：为 AI 解读提供真实原文内容，而不是仅根据标题猜测。
 * - 抓取文章 HTML，剥离脚本/样式/导航等噪声，提取正文文本（封顶 4000 字符）
 * - 同时提取页面中的真实链接（供 AI 从真实存在的链接中选择相关资源）
 * - 正文不足 300 字符视为抓取失败（可能被反爬或需 JS 渲染），调用方按失败隔离处理
 */

export async function fetchArticleContent(url, failures, { timeoutMs = 25000, maxChars = 4000 } = {}) {
  let res;
  try {
    res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(timeoutMs),
      redirect: 'follow',
    });
  } catch (err) {
    failures.push(`fetch:${new URL(url).hostname}: ${err.message}`);
    return null;
  }
  if (!res.ok) {
    failures.push(`fetch:${new URL(url).hostname}: HTTP ${res.status}`);
    return null;
  }
  const html = await res.text();

  // 提取正文：优先 <article>/<main>，否则 <body>
  const pickRegion = (htmlText) => {
    const m = htmlText.match(/<article[^>]*>([\s\S]*?)<\/article>/i) || htmlText.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    return m ? m[1] : htmlText;
  };
  const cleaned = pickRegion(html)
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<(nav|header|footer|aside|form|noscript|iframe|svg|figure)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const text = cleaned
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxChars);

  if (text.length < 300) {
    failures.push(`fetch:${new URL(url).hostname}: 正文过短（${text.length} 字符，可能需 JS 渲染或被反爬）`);
    return null;
  }

  // 提取真实链接（供 AI 选择相关资源，只允许从该列表中选）
  const links = [];
  const seen = new Set();
  for (const m of html.matchAll(/<a\s[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    try {
      const abs = new URL(m[1], url);
      if (!abs.protocol.startsWith('http')) continue;
      const linkUrl = abs.href.split('#')[0];
      if (linkUrl === url || seen.has(linkUrl)) continue;
      const linkText = m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      if (!linkText || linkText.length < 4) continue;
      seen.add(linkUrl);
      links.push({ title: linkText.slice(0, 80), url: linkUrl });
      if (links.length >= 60) break;
    } catch { /* 非法链接跳过 */ }
  }

  return { text, links };
}
