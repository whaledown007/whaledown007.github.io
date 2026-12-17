# TechLab 网站建设期内容归档（Phase 7C-1）

## 归档原因

本目录保存 WhaleSpace（whaledown007.github.io）在 2026-12 网站选型与建设期间产生的真实内容。Phase 7C-1 将 TechLab 重新定位为「围绕当前值得关注的技术方向，持续探索开源项目、学习技术原理、记录知识笔记和沉淀工程实践的个人技术空间」，建设期内容不再属于当前 TechLab 的活跃项目和学习记录，故从站点内容集合迁入本目录保存。

## 归档时间

2026-12-17（Phase 7C-1，分支 `phase-7c/techlab-content-cleanup`，基准 master `1f395cb`，即 PR #28 合并后状态）。

## 原始文件路径与归档去向

| 原始路径（site/src/content/ 下） | 归档后路径（本目录下） | 性质 |
| --- | --- | --- |
| projects/al-folio.json | projects/al-folio.json | 真实调研：学术主页模板，已淘汰 |
| projects/astrowind.json | projects/astrowind.json | 真实调研：Astro 落地页模板，候选 |
| projects/fuwari.json | projects/fuwari.json | 真实调研：Astro 博客模板，已体验 |
| projects/quartz.json | projects/quartz.json | 真实调研：数字花园生成器，候选 |
| projects/starlight.json | projects/starlight.json | 真实调研：最终选用的文档站框架，深度学习 |
| radar/navfolio-zh.json | radar/navfolio-zh.json | 真实动态：astro-navfolio 中文检索配置，已核验 |
| radar/pagefind-zh-conflict.json | radar/pagefind-zh-conflict.json | 真实动态：Pagefind 中文分词的文档冲突与本站实测，已核验 |
| radar/starlight-pagefind.json | radar/starlight-pagefind.json | 真实动态：Starlight 内置 Pagefind 检索，已核验 |
| learning/starlight-routing.json | learning/starlight-routing.json | **AI 辅助整理、`confirmedByUser` 为 false**，未经本人复核，不属于本人已完成的学习成果 |
| docs/techlab/knowledge/astro-subpath.md | knowledge/astro-subpath.md | 真实构建笔记：Starlight 子路径挂载 |
| docs/techlab/knowledge/pagefind-chinese.md | knowledge/pagefind-chinese.md | 真实构建笔记：Pagefind 中文检索实测（由 AI 在项目构建中执行并整理） |
| docs/techlab/knowledge/index.md（归档前版本） | knowledge/knowledge-index-before-migration.md | 归档前知识库首页原文（快照复制） |

所有文件均按原样迁移，未修改内容、状态、许可证、Star 采集时间、证据、日期与置信度；迁移前后已逐一核对 SHA256 哈希一致。

## 历史内容的性质与使用限制

- 这些内容是**网站建设过程**的真实记录（选型调研、构建验证），不是当前技术方向上的在研项目或在学主题。
- `learning/starlight-routing.json` 由 AI 辅助整理且 `confirmedByUser: false`；归档时必须保留这一属性，不得将其描述为本人已完成的学习成果。
- 两篇知识笔记中，Pagefind 中文检索结论由 AI 在构建过程中实测整理，仅在「本站构建 + Pagefind 1.6.0」范围内成立。
- 本目录内容不进入网站构建产物，不进入 Pagefind 索引，不在任何线上页面展示。

## 未归档的虚构内容

以下虚构 UI 测试示例在本阶段从内容集合中直接删除，**不纳入归档**（其历史版本仍可查阅 Git 提交记录）：

- site/src/content/projects/sample-demo-rag.json
- site/src/content/radar/sample-demo-event.json
- site/src/content/works/sample-portal-shell.json
