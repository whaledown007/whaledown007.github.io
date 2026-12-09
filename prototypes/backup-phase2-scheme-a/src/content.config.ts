import { defineCollection, z } from 'astro:content';
import { docsLoader, i18nLoader } from '@astrojs/starlight/loaders';
import { docsSchema, i18nSchema } from '@astrojs/starlight/schema';
import { glob } from 'astro/loaders';

/** Starlight 的分区文档集合（/techlab/ 下由内容目录驱动） */
const docs = defineCollection({
  loader: docsLoader(),
  schema: docsSchema(),
});

/** Starlight 的界面文案集合（保持默认，仅用于消除构建警告） */
const i18n = defineCollection({
  loader: i18nLoader(),
  schema: i18nSchema(),
});

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** 所有条目共享的基础字段 */
const baseFields = {
  id: z.string().min(1),
  title: z.string().min(2),
  summary: z.string().min(20, '简介至少 20 字，避免出现空条目'),
  tags: z.array(z.string()).default([]),
  /** 示例数据必须显式标注，防止冒充真实学习成果 */
  sample: z.boolean().default(false),
  updated: z.string().regex(ISO_DATE, '日期必须是 YYYY-MM-DD'),
};

/** 项目资源库：字段对应需求 6.3「项目详情字段建议」 */
const projects = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/projects' }),
  schema: z
    .object({
      ...baseFields,
      ownerRepo: z.string().regex(/^[\w.-]+\/[\w.-]+$/, '必须是 owner/repo 形式'),
      /** GitHub 仓库 ID：去重优先键；缺失时用 ownerRepo 兜底 */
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
      /** 动态字段必须带采集时间 */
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
      /** 是否本人实际运行验证过 */
      verifiedByRun: z.boolean().default(false),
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
    }),
});

/** 技术雷达：每条都要有证据与置信度 */
const radar = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/radar' }),
  schema: z.object({
    ...baseFields,
    date: z.string().regex(ISO_DATE),
    kind: z.enum([
      '新增仓库',
      '重大版本',
      '关键功能',
      '研究成果',
      '长期维护',
      '社区动态',
    ]),
    source: z.enum(['GitHub', '官方文档', '论文', '社区']),
    url: z.string().url(),
    evidence: z.string().min(10, '必须写清证据本身，而不只是结论'),
    confidence: z.enum(['已核验', '未验证', '推测']),
    direction: z.string(),
  }),
});

/** 学习工作台：当前项目、阶段目标、任务与进度 */
const learning = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/learning' }),
  schema: z.object({
    ...baseFields,
    projectId: z.string().min(1),
    goal: z.string().min(10),
    level: z.enum(['L1', 'L2', 'L3', 'L4', 'L5']),
    startedAt: z.string().regex(ISO_DATE),
    progress: z.number().min(0).max(100),
    nextAction: z.string().min(4),
    blockers: z.string().nullable().default(null),
    tasks: z
      .array(z.object({ text: z.string().min(2), done: z.boolean() }))
      .min(1, '至少有一个任务'),
  }),
});

/** 成果展示：二次开发与贡献 */
const works = defineCollection({
  loader: glob({ pattern: '**/*.json', base: './src/content/works' }),
  schema: z.object({
    ...baseFields,
    upstreamProjectId: z.string().nullable().default(null),
    demoUrl: z.string().url().nullable().default(null),
    testsSummary: z.string().min(4),
    contribution: z.string().min(10),
    licenseNotice: z.string().min(4),
  }),
});

export const collections = { docs, i18n, projects, radar, learning, works };