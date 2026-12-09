/**
 * 模块注册表：新增分区只需追加一条，门户与导航自动呈现。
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
  tagline: '个人综合门户',
  lede: '把散落在 GitHub 上的开源技术，做成可验证、可复用的个人资产。不追每日热榜，不做项目搬运——只记录真正读懂了、跑通了、改过的那几个。',
  github: 'https://github.com/whaledown007',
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

/**
 * 首页/分区首页的精选项目：只放真实收录，且顺序即展示顺序。
 * 改这里就能换精选，不需要动页面模板。
 */
export const featuredProjectSlugs = ['starlight', 'fuwari', 'quartz'] as const;

/** TechLab 五模块入口（计数在各页由内容集合实时计算） */
export const techlabSections = [
  { id: 'radar', name: '技术雷达', desc: '带证据与置信度的技术动态', icon: 'radar', href: '/techlab/radar/' },
  { id: 'projects', name: '项目资源库', desc: '按状态、方向、标签筛选的台账', icon: 'library', href: '/techlab/projects/' },
  { id: 'learning', name: '学习工作台', desc: '当前项目、阶段目标与进度', icon: 'workbench', href: '/techlab/learning/' },
  { id: 'knowledge', name: '技术知识库', desc: '结构化笔记与全文检索', icon: 'book', href: '/techlab/knowledge/' },
  { id: 'works', name: '成果展示', desc: '二次开发与个人贡献边界', icon: 'trophy', href: '/techlab/works/' },
] as const;