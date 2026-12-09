/**
 * 三个方案共享的站点内容。
 * 与 scheme-a 的 src/config/modules.ts 同源，避免原型之间文案漂移。
 */

export interface SiteModule {
  id: string;
  name: string;
  latin: string;
  path: string;
  summary: string;
  status: 'live' | 'planned';
}

export const site = {
  name: 'WhaleSpace',
  zhName: '鲸屿空间',
  tagline: '个人综合空间',
  lede: '把散落在 GitHub 上的开源技术，做成可验证、可复用的个人资产。不追每日热榜，不做项目搬运——只记录真正读懂了、跑通了、改过的那几个。',
  phase: 'Phase 2 · 原型验证',
  updated: '2026-12-09',
  stack: 'Astro + Starlight',
} as const;

export const modules: SiteModule[] = [
  {
    id: 'techlab',
    name: 'TechLab',
    latin: '技术探索与学习',
    path: '/techlab/',
    summary: '按技术价值与学习目标筛选开源项目，记录从部署、读源码到二次开发的完整过程。',
    status: 'live',
  },
  {
    id: 'about',
    name: '关于',
    latin: 'About',
    path: '/about/',
    summary: '个人背景、关注方向与联系方式。内容尚未整理。',
    status: 'planned',
  },
  {
    id: 'notes',
    name: '随笔',
    latin: 'Notes',
    path: '/notes/',
    summary: '与技术无关的长期记录。是否开放待定。',
    status: 'planned',
  },
];

/** TechLab 的五个模块，用于在门户上演示分区入口的视觉语言 */
export const techlabSections = [
  { id: 'radar', name: '技术雷达', summary: '带证据与置信度的技术动态', icon: 'radar' },
  { id: 'projects', name: '项目资源库', summary: '按状态、方向、标签筛选的台账', icon: 'library' },
  { id: 'learning', name: '学习工作台', summary: '当前项目、阶段目标与进度', icon: 'workbench' },
  { id: 'knowledge', name: '技术知识库', summary: '结构化笔记与全文检索', icon: 'book' },
  { id: 'works', name: '成果展示', summary: '二次开发与个人贡献边界', icon: 'trophy' },
] as const;

/** 当前正在进行的深度项目（对应学习工作台的真实数据） */
export const nowFocus = {
  project: 'Starlight',
  task: '读懂路由与搜索装配',
  level: 'L3 研读',
  progress: 45,
  next: '用真实中文内容验证整词与分词查询的命中率',
} as const;

export const schemes = [
  {
    id: 'a',
    path: '/a/',
    name: '深空声呐',
    latin: 'Abyssal Sonar',
    character: '暗色优先 · 深海声呐 · 等宽数据标签 · 玻璃面板',
    brief: '把「鲸」的世界直接画出来：深渊底色上的声呐扫描与坐标网格。',
  },
  {
    id: 'b',
    path: '/b/',
    name: '研究期刊',
    latin: 'Field Journal',
    character: '浅色优先 · 宋体刊头 · 朱红印章 · 目录式导览',
    brief: '把站点当作一期研究者手账：刊头、期号、目录与一枚个人印章。',
  },
  {
    id: 'c',
    path: '/c/',
    name: '极光座舱',
    latin: 'Aurora Deck',
    character: '极光渐变 · 玻璃拟态卡片 · 圆角图标芯片 · 轻盈动效',
    brief: '现代产品级的光泽与空间感：渐变光晕下的磨砂玻璃面板。',
  },
] as const;