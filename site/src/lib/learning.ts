/** 学习进度唯一口径：已完成任务 / 总任务数，四舍五入到整数百分比。 */
export function progressOf(tasks: { done: boolean }[]): number {
  if (!tasks.length) return 0;
  const done = tasks.filter((t) => t.done).length;
  return Math.round((done / tasks.length) * 100);
}