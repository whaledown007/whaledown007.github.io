import { getCollection } from 'astro:content';

export type CountPair = { real: number; sample: number };

function split<T extends { data: { sample?: boolean } }>(entries: T[]): CountPair {
  const sample = entries.filter((e) => e.data.sample === true).length;
  return { real: entries.length - sample, sample };
}

/**
 * 全站统计的唯一口径：真实条目与示例条目分开计数。
 * 页面展示一律使用 real，示例数量单独标注，避免“示例数据冒充成果”。
 */
export async function getSiteStats() {
  const [projects, radar, learning, works, docs] = await Promise.all([
    getCollection('projects'),
    getCollection('radar'),
    getCollection('learning'),
    getCollection('works'),
    getCollection('docs'),
  ]);

  const notes = docs.filter(
    (d) => d.id.startsWith('techlab/knowledge/') && !d.id.endsWith('/index')
  );

  return {
    projects: split(projects),
    radar: split(radar),
    learning: split(learning),
    works: split(works),
    notes: { real: notes.length, sample: 0 } as CountPair,
  };
}