import { defineCollection, z } from 'astro:content';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { glob } from 'astro/loaders';

/** Starlight 文档集合：/techlab/knowledge/** ；projectId 用于笔记↔项目关联 */
const docs = defineCollection({
  loader: docsLoader(),
  schema: docsSchema({
    extend: z.object({
      projectId: z.string().optional(),
      /** 内容类型：topic=主题目录（资料整理），note=正式学习笔记（需本人复核） */
      type: z.enum(['topic', 'note']).default('note'),
      /** 笔记所属主题：主题目录页的文件名（如 topic-ai-infra）；主题页自身不填 */
      topic: z.string().optional(),
    }),
  }),
});

/** Starlight UI 文案（zh-CN.json）；pagefind.* 用于中文搜索结果文案 */
const i18n = defineCollection({
  loader: i18nLoader(),
  schema: i18nSchema(),
});

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const PATH = /^\/(?:[a-z0-9-]+\/)*$/;

/** 分区与模块注册表：门户、导航与通用页面由此数据驱动 */
const modules = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/modules' }),
  schema: z.object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'id 仅允许小写字母、数字、连字符'),
    name: z.string().min(1),
    latin: z.string().optional(),
    path: z.string().regex(PATH, 'path 必须以 / 开头并以 / 结尾，如 /about/'),
    summary: z.string().min(10),
    desc: z.string().optional(),
    status: z.enum(['live', 'planned']).default('planned'),
    visible: z.boolean().default(true),
    order: z.number().int().min(0).default(100),
    icon: z.enum(['library', 'workbench', 'book', 'trophy', 'whale']).default('book'),
    parentId: z.string().nullable().default(null),
    kind: z.enum(['section', 'module']).default('section'),
    routeMode: z.enum(['generic', 'custom', 'external']).default('generic'),
    externalUrl: z.string().url().nullable().default(null),
    /** 精选项目 slug 列表（目前仅 TechLab 分区用于首页展示；须为已存在的项目 slug） */
    featuredProjects: z.array(z.string()).default([]),
  }),
});

/** 站点设置：单例 JSON，供门户、导航与页脚读取 */
const site = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/site' }),
  schema: z.object({
    name: z.string().min(2),
    zhName: z.string().min(2),
    tagline: z.string().min(2),
    lede: z.string().min(20),
    github: z.string().url(),
    description: z.string().min(10),
    /** 公开身份（如 Whaledown）：用于首页 Hero 主标题及页脚品牌栏；仅填写已确认可公开的身份名称 */
    owner: z.string().min(1),
    /** 首页「关注领域」卡片：描述领域方向本身，不作能力声明 */
    domains: z
      .array(z.object({ name: z.string().min(1), desc: z.string().min(1) }))
      .min(1)
      .max(6),
    /** 首页「内容理念」卡片 */
    principles: z
      .array(z.object({ title: z.string().min(1), desc: z.string().min(1) }))
      .min(1)
      .max(6),
  }),
});

/**
 * 本地静态资源路径：必须位于 public/ 下，禁止外链图片。
 * 用于项目封面与官方 Logo——外链资源既不可控也不符合“公开内容可核验”的要求。
 */
const LOCAL_ASSET = /^\/(?:[\w.-]+\/)*[\w.-]+\.(?:svg|png|jpe?g|webp|avif)$/;

const baseFields = {
  id: z.string().min(1),
  title: z.string().min(2),
  summary: z.string().min(20, '简介至少 20 字，避免出现空条目'),
  tags: z.array(z.string()).default([]),
  sample: z.boolean().default(false),
  updated: z.string().regex(ISO_DATE, '日期必须是 YYYY-MM-DD'),
};

/** 项目资源库：字段对应需求 6.3；relatedNotes 用于项目↔笔记关联 */
const projects = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/projects' }),
  schema: z
    .object({
      ...baseFields,
      /** URL 安全的短标识，用于详情页路由 */
      slug: z.string().regex(/^[a-z0-9-]+$/, 'slug 仅允许小写字母数字与连字符'),
      ownerRepo: z.string().regex(/^[\w.-]+\/[\w.-]+$/, '必须是 owner/repo 形式'),
      repoId: z.number().int().positive().nullable().default(null),
      url: z.string().url(),
      upstream: z
        .object({ ownerRepo: z.string(), url: z.string().url() })
        .nullable()
        .default(null),
      language: z.string(),
      license: z
        .enum([
          'MIT',
          'Apache-2.0',
          'BSD-3-Clause',
          'GPL-3.0',
          'LGPL-3.0',
          'MPL-2.0',
          'Unlicense',
          'NOASSERTION',
          '未知',
        ])
        .default('未知'),
      stars: z.number().int().nonnegative().nullable().default(null),
      starsCollectedAt: z.string().regex(ISO_DATE).nullable().default(null),
      status: z.enum([
        '待筛选',
        '候选',
        '已体验',
        '深度学习',
        '二次开发',
        '已完成',
        '暂缓',
        '淘汰',
      ]),
      level: z.enum(['L1', 'L2', 'L3', 'L4', 'L5']),
      direction: z.string(),
      verifiedByRun: z.boolean().default(false),
      /** 封面色相（自绘 SVG 用） */
      hue: z.number().min(0).max(360).default(215),
      /** 关联笔记 slug（content/docs/techlab/knowledge/<slug>） */
      relatedNotes: z.array(z.string()).default([]),

      /* ---------- 封面：三种来源，优先级 实拍封面 > 官方 Logo > 默认自绘 ---------- */
      /** 真实项目封面（本地资源，推荐 800×336 或同比例） */
      coverImage: z.string().regex(LOCAL_ASSET, '封面必须是 public/ 下的本地图片路径，如 /covers/xxx.webp').nullable().default(null),
      coverImageAlt: z.string().min(4).nullable().default(null),
      /** 封面来源与授权记录（上传真实封面时三项均必填） */
      coverSource: z
        .object({
          url: z.string().url(),
          license: z.string().min(4, '必须写清封面的授权依据或使用条件'),
          collectedAt: z.string().regex(ISO_DATE),
        })
        .nullable()
        .default(null),
      /** 扁平来源字段（CMS 5.7.5 对象字段渲染不稳定，新数据优先写这三个字段） */
      coverSourceUrl: z.string().url().nullable().default(null),
      coverLicense: z.string().min(4, '必须写清封面的授权依据或使用条件').nullable().default(null),
      coverCollectedAt: z.string().regex(ISO_DATE).nullable().default(null),
      /** 官方 Logo（本地资源）；必须同时登记来源与许可证 */
      logo: z.string().regex(LOCAL_ASSET, 'Logo 必须是 public/ 下的本地图片路径，如 /logos/xxx.svg').nullable().default(null),
      logoSource: z
        .object({
          url: z.string().url(),
          license: z.string().min(4, '必须写清 Logo 的授权依据或使用条件'),
          collectedAt: z.string().regex(ISO_DATE),
        })
        .nullable()
        .default(null),
      /** 扁平 Logo 来源字段（新数据优先写这三个字段） */
      logoSourceUrl: z.string().url().nullable().default(null),
      logoLicense: z.string().min(4, '必须写清 Logo 的授权依据或使用条件').nullable().default(null),
      logoCollectedAt: z.string().regex(ISO_DATE).nullable().default(null),

      /* ---------- 需求 6.3 的评估字段（可为空，但不允许 AI 代填假内容） ---------- */
      recommendation: z.string().min(10).nullable().default(null),
      fit: z.string().min(4).nullable().default(null),
      highlights: z.array(z.string()).default([]),
      prerequisites: z.array(z.string()).default([]),
      environmentCost: z.string().min(4).nullable().default(null),
      risks: z.array(z.string()).default([]),
    })
    .refine((v) => v.stars === null || v.starsCollectedAt !== null, {
      message: '记录了 stars 就必须同时记录 starsCollectedAt（采集时间）',
      path: ['starsCollectedAt'],
    })
    .refine((v) => v.sample === false || v.repoId === null, {
      message: '示例条目不得伪造 GitHub 仓库 ID',
      path: ['repoId'],
    })
    .refine((v) => v.sample === false || v.ownerRepo.startsWith('example/'), {
      message: '示例条目必须使用 example/ 前缀，避免与真实仓库混淆',
      path: ['ownerRepo'],
    })
    .refine((v) => v.logo === null || v.logoSource !== null || Boolean(v.logoSourceUrl && v.logoLicense && v.logoCollectedAt), {
      message: '使用官方 Logo 必须登记来源（logoSource 或扁平三字段：logoSourceUrl/logoLicense/logoCollectedAt）',
      path: ['logoSource'],
    })
    .refine((v) => [v.logoSourceUrl, v.logoLicense, v.logoCollectedAt].every((x) => x === null) || Boolean(v.logoSourceUrl && v.logoLicense && v.logoCollectedAt), {
      message: 'Logo 扁平来源三项必须同时填写或同时留空',
      path: ['logoSourceUrl'],
    })
    .refine((v) => v.coverImage === null || v.coverImageAlt !== null, {
      message: '使用真实封面必须写 coverImageAlt（图片替代文本）',
      path: ['coverImageAlt'],
    })
    .refine((v) => v.coverImage === null || v.coverSource !== null || Boolean(v.coverSourceUrl && v.coverLicense && v.coverCollectedAt), {
      message: '使用真实封面必须登记来源（coverSource 或扁平三字段：coverSourceUrl/coverLicense/coverCollectedAt）',
      path: ['coverSource'],
    })
    .refine((v) => [v.coverSourceUrl, v.coverLicense, v.coverCollectedAt].every((x) => x === null) || Boolean(v.coverSourceUrl && v.coverLicense && v.coverCollectedAt), {
      message: '封面扁平来源三项必须同时填写或同时留空',
      path: ['coverSourceUrl'],
    }),
});

const learning = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/learning' }),
  schema: z.object({
    ...baseFields,
    projectId: z.string().min(1),
    goal: z.string().min(10),
    level: z.enum(['L1', 'L2', 'L3', 'L4', 'L5']),
    /**
     * 学习状态：计划中=仅建立计划、尚未开始学习（startedAt 此时为计划建立日期）；
     * 进行中=已实际开始学习；已完成=目标达成并经本人确认。
     */
    status: z.enum(['计划中', '进行中', '已完成']).default('计划中'),
    startedAt: z.string().regex(ISO_DATE),
    /**
     * 进度不再手填：由 tasks 完成比例自动计算（见 src/lib/learning.ts），
     * 避免“进度 45% 但任务已完成 3/5”这类前后矛盾。
     */
    nextAction: z.string().min(4),
    blockers: z.string().nullable().default(null),
    /** 本人是否已确认该记录属于本人学习成果；未确认时页面显示“待本人确认” */
    confirmedByUser: z.boolean().default(false),
    tasks: z
      .array(z.object({ text: z.string().min(2), done: z.boolean() }))
      .min(1, '至少有一个任务'),
  }),
});

const works = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/works' }),
  schema: z.object({
    ...baseFields,
    upstreamProjectId: z.string().nullable().default(null),
    demoUrl: z.string().url().nullable().default(null),
    testsSummary: z.string().min(4),
    contribution: z.string().min(10),
    licenseNotice: z.string().min(4),
    /** 需求 6.3：个人仓库 / 改进目标 / 提交记录 / 测试基线（按需填写，不造假） */
    personalRepo: z.string().url().nullable().default(null),
    changeGoal: z.string().min(10).nullable().default(null),
    commits: z.array(z.string()).default([]),
    testBaseline: z.string().nullable().default(null),
  }),
});

/**
 * 随笔（/notes/）：独立于 TechLab 的轻量个人文字空间，Markdown 存储。
 * 分类保持开放：初始五类由 CMS 提供选项，schema 不做枚举限制，便于后续自主调整。
 */
const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z
    .object({
      title: z.string().min(2),
      /** URL 标识：/notes/<slug>/；与文件名保持一致（CMS 按 slug 命名文件） */
      slug: z.string().regex(/^[a-z0-9-]+$/, 'slug 仅允许小写字母、数字与连字符'),
      /** 摘要：列表页与搜索结果使用 */
      summary: z.string().min(10, '摘要至少 10 字'),
      /**
       * 发布日期 YYYY-MM-DD；列表按此倒序。
       * YAML 会把未加引号的 2026-12-18 解析为 Date，这里统一归一化回字符串；
       * Date 按 UTC 零点解析，取 ISO 前 10 位可无损还原。
       */
      date: z
        .union([z.string(), z.date()])
        .transform((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v))
        .pipe(z.string().regex(ISO_DATE, '日期必须是 YYYY-MM-DD')),
      /** 分类：初始「成长思考/生活杂记/阅读感悟/学习与科研/职业思考」，可自行增改 */
      category: z.string().min(1, '必须选择一个分类'),
      tags: z.array(z.string()).default([]),
      /** 置顶：列表页优先展示 */
      pinned: z.boolean().default(false),
      /** 可选封面（本地资源）；列表不强制展示封面 */
      cover: z
        .string()
        .regex(LOCAL_ASSET, '封面必须是 public/ 下的本地图片路径，如 /notes/xxx.webp')
        .nullable()
        .default(null),
      coverAlt: z.string().min(4).nullable().default(null),
    })
    .refine((v) => v.cover === null || v.coverAlt !== null, {
      message: '使用封面必须写 coverAlt（图片替代文本）',
      path: ['coverAlt'],
    }),
});

/**
 * 关于页面（/about/）：单例 JSON，CMS「关于页面」维护。
 * 名称复用站点设置的 owner，联系方式复用 github，这里只存放页面专属内容。
 */
const about = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/about' }),
  schema: z.object({
    /** 一句话身份介绍（如：WhaleSpace 的建设者与记录者） */
    identity: z.string().min(4),
    /** 关于鲸屿空间：建设初衷、定位与主要内容 */
    siteIntro: z.string().min(20),
    /** 关注领域关键词 */
    interests: z.array(z.string().min(1)).min(1).max(12),
    /** 记录理念 */
    principles: z
      .array(z.object({ title: z.string().min(1), desc: z.string().min(1) }))
      .min(1)
      .max(6),
  }),
});

/** 技术导航的分类（页面按此顺序分区展示） */
export const LINK_CATEGORIES = ['国内技术团队与开发者社区', '国外官方技术博客', '独立技术博客与技术社区'] as const;

/**
 * 技术导航（/links/）：优质技术网站收藏，一网站一文件。
 * 只收录经核实的真实官方地址；不引入雷达式的采集与自动化机制。
 */
const links = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/links' }),
  schema: z.object({
    id: z.string().regex(/^[a-z0-9-]+$/, 'id 仅允许小写字母、数字、连字符'),
    name: z.string().min(2),
    /** 官方访问地址，优先技术博客/开发者社区直接入口 */
    url: z.string().url().startsWith('https://', '仅接受 https 链接'),
    category: z.enum(LINK_CATEGORIES),
    /** 一句话简介：它是什么、主要内容方向 */
    desc: z.string().min(8, '简介至少 8 字'),
    tags: z.array(z.string()).default([]),
    /** 分区内的展示顺序，数字越小越靠前 */
    order: z.number().int().min(0).default(100),
  }),
});

export const collections = { docs, i18n, modules, site, projects, learning, works, notes, about, links };