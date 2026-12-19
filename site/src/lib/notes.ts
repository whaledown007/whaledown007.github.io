import { getCollection } from 'astro:content';
import type { CollectionEntry } from 'astro:content';

export type NoteEntry = CollectionEntry<'notes'>;

/** 全部随笔：按发布日期倒序（新 → 旧），同日期按标题排序保证稳定 */
export async function getNotes(): Promise<NoteEntry[]> {
  const notes = await getCollection('notes');
  return notes.sort(
    (a, b) => b.data.date.localeCompare(a.data.date) || a.data.title.localeCompare(b.data.title, 'zh-CN')
  );
}

/**
 * 预计阅读时长（分钟）：
 * 中文按 400 字/分钟、西文按 200 词/分钟估算，下限 1 分钟。
 * 统计前剔除代码块、公式块与 Markdown 标记，避免符号虚增字数。
 */
export function readingTime(body: string): number {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*`|\-[\]()!~\\]/g, ' ');
  // CJK 统一表意文字（⺀-鿿）、兼容表意（豈-﫿）、兼容形式（︰-﹏）与全角字符（＀-￯）
  const CJK = /[⺀-鿿豈-﫿︰-﹏＀-￯]/g;
  const cjk = (text.match(CJK) || []).length;
  const latin = (text.replace(CJK, ' ').match(/[a-zA-Z0-9]+/g) || []).length;
  return Math.max(1, Math.round(cjk / 400 + latin / 200));
}

/** 2026-12-18 → 2026 年 12 月 18 日 */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${y} 年 ${Number(m)} 月 ${Number(d)} 日`;
}

/** 发布年份（用于列表归档分组与筛选） */
export function yearOf(iso: string): string {
  return iso.slice(0, 4);
}
