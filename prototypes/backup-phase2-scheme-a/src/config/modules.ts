/**
 * 模块注册表
 * 需求文档 4「功能范围」要求：统一记录模块 ID、路径、名称、简介、状态。
 * 新增分区只需往 modules 里加一条，无需改动门户结构。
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
  description:
    '把散落在 GitHub 上的开源技术，做成可验证、可复用的个人资产。当前开放第一个分区 TechLab。',
  url: 'https://whaledown007.github.io',
  repo: 'whaledown007/whaledown007.github.io',
  phase: 'Phase 2 · 原型验证',
  updated: '2026-12-08',
} as const;

export const modules: SiteModule[] = [
  {
    id: 'techlab',
    name: 'TechLab',
    latin: '技术探索与学习',
    path: '/techlab/',
    summary:
      '按技术价值与学习目标筛选开源项目，记录从部署、读源码到二次开发的完整过程。',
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