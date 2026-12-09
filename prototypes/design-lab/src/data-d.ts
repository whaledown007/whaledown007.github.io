/**
 * 方案 D 的内容数据 —— 全部来自 scheme-a 已核验的真实内容
 * （prototypes/scheme-a/src/content/），不虚构学习数据。
 * 门户首页不展示 TechLab 子模块明细与学习进度；这些只出现在 TechLab 内页。
 */

export const brand = {
  zh: '鲸屿空间',
  en: 'WhaleSpace',
  tagline: '个人综合门户',
  lede: '把散落在 GitHub 上的开源技术，做成可验证、可复用的个人资产。不追每日热榜，不做项目搬运——只记录真正读懂了、跑通了、改过的那几个。',
  github: 'https://github.com/whaledown007',
} as const;

export interface Project {
  id: string;
  title: string;
  ownerRepo: string;
  url: string;
  summary: string;
  language: string;
  license: string;
  stars: number | null;
  starsCollectedAt: string | null;
  status: string;
  level: string;
  direction: string;
  tags: string[];
  verifiedByRun: boolean;
  sample: boolean;
  hue: number;
}

/** 真实公开仓库，Star 与采集时间来自 2026-12-08 的 GitHub API 核验 */
export const projects: Project[] = [
  {
    id: 'starlight',
    title: 'Starlight',
    ownerRepo: 'withastro/starlight',
    url: 'https://github.com/withastro/starlight',
    summary: 'Astro 官方文档站框架，内置 Pagefind 全文搜索、侧边栏、i18n 与无障碍基线，支持挂载到站内子路径。',
    language: 'TypeScript',
    license: 'MIT',
    stars: 9715,
    starsCollectedAt: '2026-12-08',
    status: '深度学习',
    level: 'L3',
    direction: '前端工程',
    tags: ['docs', 'astro', 'search', 'i18n'],
    verifiedByRun: true,
    sample: false,
    hue: 215,
  },
  {
    id: 'fuwari',
    title: 'Fuwari',
    ownerRepo: 'saicaca/fuwari',
    url: 'https://github.com/saicaca/fuwari',
    summary: 'Astro 博客模板，中文排版与文章组织成熟，构建期用 Pagefind 建索引；结构只有文章与关于页，缺少分区概念。',
    language: 'Astro',
    license: 'MIT',
    stars: 5206,
    starsCollectedAt: '2026-12-08',
    status: '已体验',
    level: 'L2',
    direction: '前端工程',
    tags: ['blog', 'astro', 'pagefind'],
    verifiedByRun: false,
    sample: false,
    hue: 190,
  },
  {
    id: 'quartz',
    title: 'Quartz',
    ownerRepo: 'jackyzha0/quartz',
    url: 'https://github.com/jackyzha0/quartz',
    summary: '面向数字花园的整站生成器，双链、反向链接与关系图是核心能力；自有构建流水线，无法作为 Astro 子分区挂载。',
    language: 'TypeScript',
    license: 'MIT',
    stars: 13683,
    starsCollectedAt: '2026-12-08',
    status: '候选',
    level: 'L1',
    direction: '知识管理',
    tags: ['knowledge-graph', 'backlinks', 'preact'],
    verifiedByRun: false,
    sample: false,
    hue: 260,
  },
  {
    id: 'astrowind',
    title: 'AstroWind',
    ownerRepo: 'arthelokyo/astrowind',
    url: 'https://github.com/arthelokyo/astrowind',
    summary: '面向落地页与博客的 Astro 模板，版式成熟，是个人门户底座的备选对照方案；仅做元数据核验，未读源码。',
    language: 'Astro',
    license: 'MIT',
    stars: 6174,
    starsCollectedAt: '2026-12-08',
    status: '候选',
    level: 'L1',
    direction: '前端工程',
    tags: ['landing-page', 'astro', 'tailwind'],
    verifiedByRun: false,
    sample: false,
    hue: 160,
  },
  {
    id: 'al-folio',
    title: 'al-folio',
    ownerRepo: 'alshedivat/al-folio',
    url: 'https://github.com/alshedivat/al-folio',
    summary: '学术个人主页模板，publications 与 CV 组织方式成熟；Jekyll 技术栈与本站不同源，中文检索能力不足。',
    language: 'HTML',
    license: 'MIT',
    stars: 16417,
    starsCollectedAt: '2026-12-08',
    status: '淘汰',
    level: 'L1',
    direction: '学术主页',
    tags: ['jekyll', 'academic', 'publications'],
    verifiedByRun: false,
    sample: false,
    hue: 25,
  },
  {
    id: 'sample-rag',
    title: '检索增强问答脚手架',
    ownerRepo: 'example/sample-rag',
    url: 'https://example.com/sample-rag',
    summary: '仅用于验证项目卡片、组合筛选与空状态布局的虚构条目，不是真实存在的仓库，也不代表已完成的学习成果。',
    language: 'Python',
    license: 'Apache-2.0',
    stars: null,
    starsCollectedAt: null,
    status: '待筛选',
    level: 'L1',
    direction: 'AI 应用',
    tags: ['rag', '示例数据'],
    verifiedByRun: false,
    sample: true,
    hue: 330,
  },
];

export interface RadarItem {
  id: string;
  title: string;
  summary: string;
  date: string;
  kind: string;
  confidence: string;
  url: string;
  sample: boolean;
}

/** 真实技术动态，证据见 scheme-a 雷达内容 */
export const radar: RadarItem[] = [
  {
    id: 'starlight-pagefind',
    title: 'Starlight 默认内置 Pagefind 全文搜索，支持按页排除索引',
    summary: '官方中文文档写明默认基于 Pagefind 提供全文搜索，可用 frontmatter 的 pagefind: false 将单页排除出索引。',
    date: '2026-12-08',
    kind: '关键功能',
    confidence: '已核验',
    url: 'https://starlight.astro.build/zh-cn/reference/frontmatter/',
    sample: false,
  },
  {
    id: 'pagefind-zh',
    title: 'Pagefind 中文分词：官方文档与第三方实践的冲突已实测结案',
    summary: '在当前栈上整词、词内片段、中英混排查询均能命中，无需 Intl.Segmenter 补丁；官方文档一侧成立。',
    date: '2026-12-08',
    kind: '关键功能',
    confidence: '已核验',
    url: 'https://pagefind.app/docs/multilingual/',
    sample: false,
  },
  {
    id: 'navfolio-zh',
    title: 'astro-navfolio 明确面向中文：force_language 设为 zh',
    summary: '该模板的 pagefind.yml 直接写入 force_language: zh 与 root_selector: main，中文检索是其设计目标。',
    date: '2026-12-08',
    kind: '新增仓库',
    confidence: '已核验',
    url: 'https://github.com/dodolalorc/astro-navfolio',
    sample: false,
  },
];

/** TechLab 五模块：计数为真实内容条数 */
export const techlabModules = [
  { id: 'radar', name: '技术雷达', desc: '带证据与置信度的技术动态', count: 4, unit: '条动态', icon: 'radar', href: null },
  { id: 'projects', name: '项目资源库', desc: '按状态、方向、标签筛选的台账', count: 6, unit: '个项目', icon: 'library', href: '/d/projects/' },
  { id: 'learning', name: '学习工作台', desc: '当前项目、阶段目标与进度', count: 1, unit: '个在研', icon: 'workbench', href: null },
  { id: 'knowledge', name: '技术知识库', desc: '结构化笔记与全文检索', count: 2, unit: '篇笔记', icon: 'book', href: null },
  { id: 'works', name: '成果展示', desc: '二次开发与个人贡献边界', count: 1, unit: '条记录', icon: 'trophy', href: null },
] as const;

/** 真实在研项目（与 scheme-a 学习工作台一致） */
export const learning = {
  project: 'Starlight',
  task: '读懂路由与搜索装配',
  level: 'L3 研读',
  progress: 45,
  next: '用真实中文内容验证整词与分词查询的命中率',
} as const;

/** 门户分区：只放入口，不放子模块明细 */
export const zones = [
  {
    id: 'techlab',
    name: 'TechLab',
    latin: '技术探索与学习',
    href: '/d/techlab/',
    summary: '按技术价值与学习目标筛选开源项目，记录从部署、读源码到二次开发的完整过程。',
    status: 'live' as const,
  },
  {
    id: 'about',
    name: '关于',
    latin: 'About',
    href: null,
    summary: '个人背景、关注方向与联系方式。内容尚未整理。',
    status: 'planned' as const,
  },
  {
    id: 'notes',
    name: '随笔',
    latin: 'Notes',
    href: null,
    summary: '与技术无关的长期记录。是否开放待定。',
    status: 'planned' as const,
  },
];

export const stats = [
  { num: 6, unit: '个', label: '收录开源项目', icon: 'library' },
  { num: 4, unit: '条', label: '技术雷达动态', icon: 'radar' },
  { num: 2, unit: '篇', label: '知识库笔记', icon: 'book' },
] as const;