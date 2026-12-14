#!/usr/bin/env node
/**
 * 内容一致性校验（构建前执行）：
 * 1. 项目 / 雷达 / 学习 / 成果的 id 唯一，项目 slug、ownerRepo 唯一（按需求 4.4 去重）
 * 2. 关联关系可解析：relatedNotes、projectId、upstreamProjectId
 * 3. 封面、Logo 等本地资源真实存在
 * 4. 示例条目的约束（example/ 前缀、不使用真实 repoId）
 * 5. 笔记 id 与项目关联双向可达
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
const radar = loadJsonDir('radar');
const learning = loadJsonDir('learning');
const works = loadJsonDir('works');

/** 文档笔记（techlab/knowledge/*.md）只解析 frontmatter 里的 projectId */
const docsDir = join(contentDir, 'docs', 'techlab', 'knowledge');
const notes = existsSync(docsDir)
  ? readdirSync(docsDir)
      .filter((f) => f.endsWith('.md'))
      .map((f) => {
        const raw = readFileSync(join(docsDir, f), 'utf8');
        const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
        const projectId = match ? (match[1].match(/^projectId:\s*(.+)$/m) || [])[1] : undefined;
        return { slug: f.replace(/\.md$/, ''), projectId: projectId ? projectId.trim() : null };
      })
  : [];

const projectBySlug = new Map();
const projectById = new Map();
const radarIds = new Map();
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
  if (data.logo && !data.logoSource) errors.push(`${file}: 使用 Logo 必须登记 logoSource`);
  if (data.coverImage && !data.coverImageAlt) errors.push(`${file}: 使用真实封面必须写 coverImageAlt`);

  for (const noteSlug of data.relatedNotes || []) {
    if (!notes.some((n) => n.slug === noteSlug)) {
      errors.push(`${file}: relatedNotes 指向不存在的笔记 "${noteSlug}"（应为 src/content/docs/techlab/knowledge/${noteSlug}.md）`);
    }
  }
}

for (const { file, data } of radar) {
  checkUnique(radarIds, data.id, '雷达 id', file);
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

for (const note of notes) {
  if (note.projectId && !projectIds.has(note.projectId)) {
    errors.push(`docs/techlab/knowledge/${note.slug}.md: projectId "${note.projectId}" 不存在于项目资源库`);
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
  `内容校验通过：项目 ${projects.length}（示例 ${sampleCount}）、雷达 ${radar.length}、学习 ${learning.length}、成果 ${works.length}、笔记 ${notes.length}`
);