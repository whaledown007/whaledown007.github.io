#!/usr/bin/env node
/**
 * 内容一致性校验（构建前执行）：
 * 1. 项目 / 学习 / 成果的 id 唯一，项目 slug、ownerRepo 唯一（按需求 4.4 去重）
 * 2. 关联关系可解析：relatedNotes、projectId、upstreamProjectId
 * 3. 封面、Logo 等本地资源真实存在
 * 4. 示例条目的约束（example/ 前缀、不使用真实 repoId）
 * 5. 笔记 id 与项目关联双向可达
 * 6. 随笔（content/notes）slug 唯一、字段完整、封面与正文引用存在
 * 7. 技术导航（content/links）id/url 唯一、仅 https、字段完整
 *
 * 用法：node scripts/check-content.mjs
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = join(root, 'src', 'content');
const publicDir = join(root, 'public');

const errors = [];
const warnings = [];

function loadJsonDir(name) {
  const dir = join(contentDir, name);
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => {
      try {
        return { file: `${name}/${f}`, data: JSON.parse(readFileSync(join(dir, f), 'utf8')) };
      } catch (err) {
        errors.push(`${name}/${f}: JSON 解析失败 —— ${err.message}`);
        return null;
      }
    })
    .filter(Boolean);
}

const projects = loadJsonDir('projects');
const learning = loadJsonDir('learning');
const works = loadJsonDir('works');
const modules = loadJsonDir('modules');
const siteSettings = loadJsonDir('site');
const aboutPages = loadJsonDir('about');
const links = loadJsonDir('links');

/** 文档笔记（techlab/knowledge/*.md）解析 frontmatter 里的 projectId / type / topic */
const docsDir = join(contentDir, 'docs', 'techlab', 'knowledge');
const notes = existsSync(docsDir)
  ? readdirSync(docsDir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => {
        const raw = readFileSync(join(docsDir, f), 'utf8');
        const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
        const fm = match ? match[1] : '';
        const pick = (key) => (fm.match(new RegExp(`^${key}:\\s*(.+)$`, 'm')) || [])[1];
        return {
          slug: f.replace(/\.md$/, ''),
          body: raw,
          projectId: pick('projectId') ? pick('projectId').trim() : null,
          type: pick('type') ? pick('type').trim() : 'note',
          topic: pick('topic') ? pick('topic').trim() : null,
        };
      })
  : [];

/** 随笔（content/notes/*.md）：解析 frontmatter 的 slug / date / category / cover */
const essaysDir = join(contentDir, 'notes');
const essays = existsSync(essaysDir)
  ? readdirSync(essaysDir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => {
        const raw = readFileSync(join(essaysDir, f), 'utf8');
        const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
        const fm = match ? match[1] : '';
        const pick = (key) => (fm.match(new RegExp(`^${key}:\\s*(.+)$`, 'm')) || [])[1];
        return {
          file: `notes/${f}`,
          body: raw,
          slug: pick('slug') ? pick('slug').trim() : null,
          date: pick('date') ? pick('date').trim() : null,
          category: pick('category') ? pick('category').trim() : null,
          cover: pick('cover') ? pick('cover').trim() : null,
          coverAlt: pick('coverAlt') ? pick('coverAlt').trim() : null,
        };
      })
  : [];

const projectBySlug = new Map();
const projectById = new Map();
const seenRepo = new Map();

const checkUnique = (map, key, label, file) => {
  if (map.has(key)) errors.push(`${file}: ${label} 重复 —— "${key}" 已出现在 ${map.get(key)}`);
  else map.set(key, file);
};

for (const { file, data } of projects) {
  checkUnique(projectBySlug, data.slug, 'slug', file);
  checkUnique(projectById, data.id, 'id', file);
  const repoKey = String(data.ownerRepo || '').toLowerCase();
  checkUnique(seenRepo, repoKey, 'ownerRepo（同一仓库重复收录）', file);

  if (data.sample && !String(data.ownerRepo).startsWith('example/')) {
    errors.push(`${file}: 示例条目的 ownerRepo 必须以 example/ 开头`);
  }
  if (data.sample && data.repoId !== null) {
    errors.push(`${file}: 示例条目不得填写真实 repoId`);
  }
  if (!data.sample && data.repoId === null) {
    warnings.push(`${file}: 缺少 repoId（建议补上 GitHub 仓库 ID，作为首选去重键）`);
  }
  for (const [field, label] of [
    ['coverImage', '封面'],
    ['logo', 'Logo'],
  ]) {
    const value = data[field];
    if (!value) continue;
    if (!value.startsWith('/')) errors.push(`${file}: ${label} 必须是 public/ 下的绝对路径`);
    else if (!existsSync(join(publicDir, value.slice(1)))) errors.push(`${file}: ${label} 文件不存在 —— public${value}`);
  }
  const coverSource = data.coverSource || (data.coverSourceUrl && data.coverLicense && data.coverCollectedAt ? {} : null);
  const logoSource = data.logoSource || (data.logoSourceUrl && data.logoLicense && data.logoCollectedAt ? {} : null);
  if (data.logo && !logoSource) errors.push(`${file}: 使用 Logo 必须登记来源（对象或扁平三字段）`);
  if (data.coverImage && !data.coverImageAlt) errors.push(`${file}: 使用真实封面必须写 coverImageAlt`);
  if (data.coverImage && !coverSource) errors.push(`${file}: 使用真实封面必须登记来源（coverSource 或扁平三字段）`);
  const flatCover = [data.coverSourceUrl, data.coverLicense, data.coverCollectedAt];
  const flatLogo = [data.logoSourceUrl, data.logoLicense, data.logoCollectedAt];
  if (flatCover.some(Boolean) && !flatCover.every(Boolean)) {
    errors.push(`${file}: 封面扁平来源三项必须同时填写`);
  }
  if (flatLogo.some(Boolean) && !flatLogo.every(Boolean)) {
    errors.push(`${file}: Logo 扁平来源三项必须同时填写`);
  }

  for (const noteSlug of data.relatedNotes || []) {
    if (!notes.some((n) => n.slug === noteSlug)) {
      errors.push(`${file}: relatedNotes 指向不存在的笔记 "${noteSlug}"（应为 src/content/docs/techlab/knowledge/${noteSlug}.md）`);
    }
  }
}

for (const { file, data } of learning) {
  if (!projectById.has(data.projectId)) {
    errors.push(`${file}: projectId "${data.projectId}" 不存在于项目资源库`);
  }
}

const projectIds = new Set(projects.map((p) => p.data.id));
for (const { file, data } of works) {
  if (data.upstreamProjectId && !projectIds.has(data.upstreamProjectId)) {
    errors.push(`${file}: upstreamProjectId "${data.upstreamProjectId}" 不存在于项目资源库`);
  }
}

/* 笔记的 topic 字段必须指向真实存在的主题目录页（type: topic） */
const topicSlugs = new Set(notes.filter((n) => n.type === 'topic').map((n) => n.slug));
for (const note of notes) {
  if (note.topic && !topicSlugs.has(note.topic)) {
    errors.push(`docs/techlab/knowledge/${note.slug}.md: topic "${note.topic}" 不存在或不是主题目录页（type: topic）`);
  }
}

for (const note of notes) {
  if (note.projectId && !projectIds.has(note.projectId)) {
    errors.push(`docs/techlab/knowledge/${note.slug}.md: projectId "${note.projectId}" 不存在于项目资源库`);
  }
  // 笔记中的本地图片/附件必须存在；删除仍被引用的资源会让构建失败
  const refs = [...note.body.matchAll(/!?\[[^\]]*\]\((\/[^)\s]+)\)/g)].map((m) => m[1]);
  for (const ref of refs) {
    if (/\.(?:svg|png|jpe?g|webp|avif|pdf|zip)$/i.test(ref) && !existsSync(join(publicDir, ref.slice(1)))) {
      errors.push(`docs/techlab/knowledge/${note.slug}.md: 引用的资源不存在 —— public${ref}`);
    }
  }
}

/* ---------- 分区与模块：唯一性、路径冲突、父子关系 ---------- */
const moduleById = new Map();
const moduleByPath = new Map();
const RESERVED_PATHS = new Set(['/', '/admin/', '/pagefind/', '/404/']);
const TECH_LAB_PATHS = {
  projects: '/techlab/projects/',
  learning: '/techlab/learning/',
  knowledge: '/techlab/knowledge/',
  works: '/techlab/works/',
};
const modulePathPattern = /^\/(?:[a-z0-9-]+\/)*$/;

for (const { file, data } of modules) {
  if (!modulePathPattern.test(String(data.path))) {
    errors.push(`${file}: path 必须以 / 开头并以 / 结尾，且只包含小写字母、数字、连字符`);
  }
  checkUnique(moduleById, data.id, '模块 id', file);
  checkUnique(moduleByPath, data.path, '模块 path', file);

  if (RESERVED_PATHS.has(data.path)) errors.push(`${file}: path "${data.path}" 与系统路由冲突`);
  if (data.routeMode === 'generic' && String(data.path).startsWith('/techlab/')) {
    const fixed = Object.values(TECH_LAB_PATHS);
    if (fixed.includes(data.path) || String(data.path).startsWith('/techlab/knowledge/')) {
      errors.push(`${file}: generic 路径 "${data.path}" 与 TechLab 自定义/知识库路由冲突`);
    }
  }
  if (data.routeMode === 'external' && !data.externalUrl) {
    errors.push(`${file}: routeMode 为 external 时必须填写 externalUrl`);
  }
  // custom 只允许代码路由（TechLab 与其子模块、随笔 /notes/、关于 /about/、技术导航 /links/）；其他模块新增时必须用 generic 或 external
  const CUSTOM_IDS = new Set(['techlab', 'notes', 'about', 'links']);
  if (data.routeMode === 'custom' && !CUSTOM_IDS.has(data.id) && data.parentId !== 'techlab') {
    errors.push(`${file}: custom 路由仅限 TechLab、随笔、关于与技术导航；新增分区/模块请使用 generic 或 external`);
  }
}

for (const { file, data } of modules) {
  if (!data.parentId) continue;
  const parent = modules.find((m) => m.data.id === data.parentId);
  if (!parent) {
    errors.push(`${file}: parentId "${data.parentId}" 不存在`);
    continue;
  }
  if (parent.data.kind !== 'section') errors.push(`${file}: 上级 "${data.parentId}" 不是分区（kind=section）`);
  if (parent.data.routeMode === 'external') errors.push(`${file}: 上级 "${data.parentId}" 是外链分区，不能拥有子模块`);
  if (!String(data.path).startsWith(String(parent.data.path))) {
    errors.push(`${file}: 子模块路径 "${data.path}" 必须以父分区路径 "${parent.data.path}" 开头`);
  }
  if (data.status === 'live' && parent.data.status !== 'live') {
    errors.push(`${file}: 子模块为 live，但上级分区 "${data.parentId}" 尚未开放（status=${parent.data.status}）`);
  }
  if (data.status === 'live' && parent.data.visible === false) {
    errors.push(`${file}: 子模块为 live，但上级分区 "${data.parentId}" 已隐藏（visible=false）`);
  }
}

/* TechLab 是固定自定义路由：五个模块的 id/路径必须保持，额外子模块必须另建一级分区 */
const techlab = modules.find((m) => m.data.id === 'techlab');
if (!techlab) {
  errors.push('modules/: 缺少 TechLab 分区（id=techlab）');
} else if (techlab.data.path !== '/techlab/' || techlab.data.routeMode !== 'custom') {
  errors.push('modules/techlab.json: TechLab 必须保持 path=/techlab/ 且 routeMode=custom');
}
for (const { file, data } of modules) {
  if (data.parentId !== 'techlab') continue;
  const expected = TECH_LAB_PATHS[data.id];
  if (expected) {
    // 五个专用模块继续锁定代码路由
    if (data.path !== expected) errors.push(`${file}: TechLab 模块 "${data.id}" 的路径必须保持为 ${expected}`);
    if (data.routeMode !== 'custom') errors.push(`${file}: TechLab 模块 "${data.id}" 必须使用 routeMode=custom`);
    continue;
  }
  // 其他 TechLab 子模块允许 generic/external，但不能再占用固定路由
  if (data.routeMode === 'custom') {
    errors.push(`${file}: TechLab 新增模块只支持 generic 或 external；custom 仅限固定五模块`);
  }
  if (data.routeMode === 'generic' && String(data.path).startsWith('/techlab/knowledge/')) {
    errors.push(`${file}: 该路径位于知识库路由下，不能新建 generic 模块`);
  }
}
for (const id of Object.keys(TECH_LAB_PATHS)) {
  if (!modules.some((m) => m.data.id === id && m.data.parentId === 'techlab')) {
    warnings.push(`modules/${id}.json: TechLab 固定模块 "${id}" 缺失，首页将少一个入口`);
  }
}

/* 随笔是固定自定义路由（代码路由 src/pages/notes/）：id 与路径必须保持 */
const notesModule = modules.find((m) => m.data.id === 'notes');
if (notesModule && (notesModule.data.path !== '/notes/' || notesModule.data.routeMode !== 'custom')) {
  errors.push('modules/notes.json: 随笔分区必须保持 path=/notes/ 且 routeMode=custom');
}

/* 关于是固定自定义路由（代码路由 src/pages/about.astro）：id 与路径必须保持 */
const aboutModule = modules.find((m) => m.data.id === 'about');
if (aboutModule && (aboutModule.data.path !== '/about/' || aboutModule.data.routeMode !== 'custom')) {
  errors.push('modules/about.json: 关于分区必须保持 path=/about/ 且 routeMode=custom');
}

/* 技术导航是固定自定义路由（代码路由 src/pages/links/）：id 与路径必须保持 */
const linksModule = modules.find((m) => m.data.id === 'links');
if (linksModule && (linksModule.data.path !== '/links/' || linksModule.data.routeMode !== 'custom')) {
  errors.push('modules/links.json: 技术导航必须保持 path=/links/ 且 routeMode=custom');
}

/* ---------- 技术导航：id/url 唯一、仅 https、字段完整 ---------- */
const linkById = new Map();
const linkByUrl = new Map();
for (const { file, data } of links) {
  checkUnique(linkById, data.id, '链接 id', file);
  // URL 归一化后查重（忽略大小写与末尾斜杠）
  const urlKey = String(data.url || '').toLowerCase().replace(/\/+$/, '');
  checkUnique(linkByUrl, urlKey, '链接 url（同一网站重复收录）', file);
  if (data.url && !String(data.url).startsWith('https://')) {
    errors.push(`${file}: url 仅接受 https 链接 —— ${data.url}`);
  }
  if (!data.name || !data.desc || !data.category) {
    errors.push(`${file}: 技术导航条目缺少 name / desc / category`);
  }
}

/* ---------- 随笔：slug 唯一、字段完整、封面与正文引用真实存在 ---------- */
const essaySlugs = new Map();
for (const e of essays) {
  if (!e.slug) {
    errors.push(`${e.file}: 缺少 slug（frontmatter 必填，决定文章地址 /notes/<slug>/）`);
  } else {
    if (!/^[a-z0-9-]+$/.test(e.slug)) errors.push(`${e.file}: slug "${e.slug}" 仅允许小写字母、数字与连字符`);
    checkUnique(essaySlugs, e.slug, '随笔 slug', e.file);
  }
  if (!e.date || !/^\d{4}-\d{2}-\d{2}$/.test(e.date)) {
    errors.push(`${e.file}: date 必须是 YYYY-MM-DD（当前：${e.date ?? '缺失'}）`);
  }
  if (!e.category) errors.push(`${e.file}: 缺少分类 category`);
  if (e.cover) {
    if (!e.cover.startsWith('/')) errors.push(`${e.file}: 封面必须是 public/ 下的绝对路径`);
    else if (!existsSync(join(publicDir, e.cover.slice(1)))) errors.push(`${e.file}: 封面文件不存在 —— public${e.cover}`);
    if (!e.coverAlt) errors.push(`${e.file}: 使用封面必须写 coverAlt（图片替代文本）`);
  }
  // 正文中的本地图片/附件必须存在（与知识库同一保护规则）
  const refs = [...e.body.matchAll(/!?\[[^\]]*\]\((\/[^)\s]+)\)/g)].map((m) => m[1]);
  for (const ref of refs) {
    if (/\.(?:svg|png|jpe?g|webp|avif|gif|pdf|zip)$/i.test(ref) && !existsSync(join(publicDir, ref.slice(1)))) {
      errors.push(`${e.file}: 引用的资源不存在 —— public${ref}`);
    }
  }
}

/* 分区 featuredProjects（如 TechLab 首页精选）必须指向真实存在的项目 slug */
for (const { file, data } of modules) {
  for (const slug of data.featuredProjects || []) {
    if (!projectBySlug.has(slug)) {
      errors.push(`${file}: featuredProjects 引用了不存在的项目 slug "${slug}"`);
    }
  }
}

/* ---------- 站点设置：单例且必填 ---------- */
if (siteSettings.length !== 1) {
  errors.push(`site/: 必须且只能有一个站点设置 JSON（当前 ${siteSettings.length} 个）`);
} else {
  const { data, file } = siteSettings[0];
  for (const key of ['name', 'zhName', 'tagline', 'lede', 'github', 'description']) {
    if (!data[key]) errors.push(`${file}: 站点设置缺少 ${key}`);
  }
}

/* ---------- 关于页面：单例且必填 ---------- */
if (aboutPages.length !== 1) {
  errors.push(`about/: 必须且只能有一个关于页面 JSON（当前 ${aboutPages.length} 个）`);
} else {
  const { data, file } = aboutPages[0];
  for (const key of ['identity', 'siteIntro']) {
    if (!data[key]) errors.push(`${file}: 关于页面缺少 ${key}`);
  }
  if (!Array.isArray(data.interests) || data.interests.length === 0) {
    errors.push(`${file}: 关于页面 interests 必须是非空数组`);
  }
  if (!Array.isArray(data.principles) || data.principles.length === 0) {
    errors.push(`${file}: 关于页面 principles 必须是非空数组`);
  }
}

const sampleCount = projects.filter((p) => p.data.sample).length;
if (warnings.length) {
  console.log(`内容校验提示（${warnings.length}）：`);
  for (const w of warnings) console.log(`  · ${w}`);
}
if (errors.length) {
  console.error(`\n内容校验失败（${errors.length}）：`);
  for (const e of errors) console.error(`  ✗ ${e}`);
  process.exit(1);
}
console.log(
  `内容校验通过：项目 ${projects.length}（示例 ${sampleCount}）、学习 ${learning.length}、成果 ${works.length}、笔记 ${notes.length}、随笔 ${essays.length}、导航 ${links.length}、分区/模块 ${modules.length}`
);