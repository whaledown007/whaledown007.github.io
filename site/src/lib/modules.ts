import { getCollection, getEntry } from 'astro:content';

export type SiteModule = {
  id: string;
  name: string;
  latin?: string;
  path: string;
  summary: string;
  desc?: string;
  status: 'live' | 'planned';
  visible: boolean;
  order: number;
  icon: string;
  parentId: string | null;
  kind: 'section' | 'module';
  routeMode: 'generic' | 'custom' | 'external';
  externalUrl: string | null;
  /** 精选项目 slug 列表（CMS 维护；目前仅 TechLab 分区首页使用） */
  featuredProjects: string[];
};

export type SiteSettings = {
  name: string;
  zhName: string;
  tagline: string;
  lede: string;
  github: string;
  description: string;
  /** 公开身份：用于首页 Hero 主标题及页脚品牌栏；仅填写已确认可公开的身份名称 */
  owner: string;
  /** 首页「关注领域」卡片 */
  domains: { name: string; desc: string }[];
  /** 首页「内容理念」卡片 */
  principles: { title: string; desc: string }[];
};

/** 站点设置：单例内容集合（src/content/site/settings.json） */
export async function getSite(): Promise<SiteSettings> {
  const entry = await getEntry('site', 'settings');
  if (!entry) throw new Error('缺少站点设置：site/src/content/site/settings.json');
  return entry.data;
}

/** 全部模块：按 order 排序，默认只返回 visible 的条目 */
export async function getModules({ includeHidden = false } = {}): Promise<SiteModule[]> {
  const entries = await getCollection('modules');
  return entries
    .map((e) => {
      const d = e.data;
      // CMS 的可选字段可能写成空字符串，统一归一化为 null
      return { ...d, parentId: d.parentId || null, externalUrl: d.externalUrl || null } as SiteModule;
    })
    .filter((m) => includeHidden || m.visible)
    .sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
}

/** 顶部导航用：只取一级分区 */
export async function getTopModules(opts?: { includeHidden?: boolean }): Promise<SiteModule[]> {
  return (await getModules(opts)).filter((m) => m.parentId === null);
}

/** 某个分区/模块的子模块 */
export async function getChildModules(parentId: string, opts?: { includeHidden?: boolean }): Promise<SiteModule[]> {
  return (await getModules(opts)).filter((m) => m.parentId === parentId);
}
