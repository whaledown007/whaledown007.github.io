# Phase 7C-1 内容清理与历史归档报告

- 执行日期：2026-12-17
- 分支：`phase-7c/techlab-content-cleanup`（基准：master `1f395cb`，即 PR #28 合并后状态）
- 迁移前备份：本地分支 `backup/phase-7c-pre-cleanup`（指向 `1f395cb`）

## 一、迁移前内容统计

| 内容集合 | 真实条目 | 虚构示例 | 合计 |
| --- | --- | --- | --- |
| projects | 5（al-folio / astrowind / fuwari / quartz / starlight） | 1（sample-demo-rag） | 6 |
| radar | 3（navfolio-zh / pagefind-zh-conflict / starlight-pagefind） | 1（sample-demo-event） | 4 |
| learning | 1（starlight-routing，AI 辅助整理、confirmedByUser=false） | 0 | 1 |
| works | 0 | 1（sample-portal-shell） | 1 |
| knowledge（docs） | 2 篇笔记 + 1 个首页（index.md） | 0 | 3 |
| modules / site / i18n | 8 + 1 + 1（本阶段不迁移） | — | — |

迁移前已对全部 15 个待迁移/待删除文件记录 SHA256 指纹；迁移后逐一核对，12 个归档文件哈希全部一致（另 3 个虚构示例为删除，不涉及哈希核对）。

## 二、迁移文件清单（git mv，保留文件历史）

| 原始路径（site/src/content/ 下） | 归档后路径（docs/archive/techlab-website-build/ 下） |
| --- | --- |
| projects/al-folio.json | projects/al-folio.json |
| projects/astrowind.json | projects/astrowind.json |
| projects/fuwari.json | projects/fuwari.json |
| projects/quartz.json | projects/quartz.json |
| projects/starlight.json | projects/starlight.json |
| radar/navfolio-zh.json | radar/navfolio-zh.json |
| radar/pagefind-zh-conflict.json | radar/pagefind-zh-conflict.json |
| radar/starlight-pagefind.json | radar/starlight-pagefind.json |
| learning/starlight-routing.json | learning/starlight-routing.json（`confirmedByUser: false` 原样保留） |
| docs/techlab/knowledge/astro-subpath.md | knowledge/astro-subpath.md |
| docs/techlab/knowledge/pagefind-chinese.md | knowledge/pagefind-chinese.md |
| docs/techlab/knowledge/index.md（归档前原文） | knowledge/knowledge-index-before-migration.md（快照复制） |

所有 JSON 的项目状态、许可证、Star 采集时间、关联信息，雷达条目的来源、证据、日期、置信度，以及笔记的 frontmatter 与正文均原样保留，未做任何改写。

## 三、删除的虚构示例清单（git rm，历史版本仍可查 Git 记录）

- `site/src/content/projects/sample-demo-rag.json`（虚构 RAG 脚手架条目）
- `site/src/content/radar/sample-demo-event.json`（虚构雷达事件条目）
- `site/src/content/works/sample-portal-shell.json`（虚构成果条目）

三者均为此前验证 UI 与数据结构的测试条目（`sample: true`、`example/` 前缀），不属于真实项目或成果，未纳入归档。

## 四、新归档目录结构

```text
docs/archive/techlab-website-build/
├── README.md                                    # 归档说明（原因/原路径/时间/性质/使用限制）
├── projects/   al-folio.json  astrowind.json  fuwari.json  quartz.json  starlight.json
├── radar/      navfolio-zh.json  pagefind-zh-conflict.json  starlight-pagefind.json
├── learning/   starlight-routing.json
└── knowledge/  astro-subpath.md  pagefind-chinese.md  knowledge-index-before-migration.md
```

## 五、页面文案修改情况

| 文件 | 修改内容 |
| --- | --- |
| `site/src/content/docs/techlab/knowledge/index.md` | 正文重写：新定位（AI Infra、计算机系统、大模型与 Agent 工程、知识工程及前沿交叉技术）、验证规则（已验证标准 / AI 辅助内容不得作为本人已掌握知识）、「暂无已发布笔记」空状态；移除旧笔记列表与建设期介绍；保留搜索使用说明 |
| `site/src/pages/techlab/index.astro` | 定位介绍更新为新定位；删除 Astro/Pagefind/知识图谱/RAG 热门搜索标签（搜索框保留）；「精选项目」「最新雷达」区块在无真实内容时整体隐藏（「当前在研」原本即条件渲染，现自动隐藏） |
| `site/src/pages/techlab/projects/index.astro` | 空集合时副标题改为「项目候选池正在整理中…」并显示明确空状态，不再渲染筛选条（避免「共 0 条、隐藏示例」等误导性描述）；筛选脚本增加空集合守卫 |
| `site/src/pages/techlab/radar/index.astro` | 空集合时副标题改为「当前暂无经过核验的技术动态」并保留证据优先原则；筛选条同样条件渲染 + 脚本守卫 |
| `site/src/pages/techlab/learning/index.astro` | 空状态文案改为「当前暂无学习记录…只有经本人确认的记录才计为学习成果」 |
| `site/src/content/modules/techlab.json` | `summary` 更新为体现技术探索、开源项目、学习与知识沉淀的简介；`desc` 同步模块实际命名 |
| `site/src/config/modules.ts` | `featuredProjectSlugs` 清空（旧项目已归档，避免引用），注释说明原因 |

未修改：`content.config.ts`、`public/admin/config.yml`、`components/`、`styles/`、任何现有路由、五个 TechLab 模块的 id/路径/父子关系/开放状态、`site/settings.json`、主站首页与 Phase 7B 身份文案、GitHub Actions、Pagefind 机制。未新建任何项目/雷达/学习/成果记录。

## 六、构建与内容校验结果

- `npm run check:content`：**通过**（项目 0、雷达 0、学习 0、成果 0、笔记 1、分区/模块 8）
- `npm run build`：**成功**，8 个页面（原 16 个；5 个项目详情页与 2 个旧笔记页随归档消失），Pagefind 索引 9 个 HTML 正常生成
- 构建警告：4 条 glob-loader 提示（`projects/`、`radar/`、`works/` 目录不存在、`learning/` 无匹配文件）——这是集合被有意清空的预期信号，Astro 官方行为仅为警告、不影响构建；CI 全新克隆下同样只产生警告
- 泄漏检查：对 `dist/` 全量检索 `al-folio`、`astrowind`、`navfolio`、`sample-*`、`starlight-routing`、`pagefind-chinese`、`astro-subpath`、`alshedurat`/`arthelokyo`/`saicaca`/`jackyzha0` 等标识，**均无命中**；`withastro/starlight` 仅出现在页脚既有技术致谢外链（Phase 7B 保留项），与归档内容无关
- 归档目录位于 `docs/`，不在 `site/` 内容集合内，**不进入构建产物与 Pagefind 索引**

## 七、五个模块的访问情况（本地 preview 实测）

| 路由 | 状态码 | 实测结果 |
| --- | --- | --- |
| `/techlab/` | 200 | 新定位文案；模块区五个入口完整（计数 0 条动态/0 个项目/0 个在研/0 篇笔记/0 条记录）；无热门标签、无精选项目/最新雷达/当前在研空白区块；搜索框保留 |
| `/techlab/projects/` | 200 | 「项目候选池正在整理中」+ 空状态提示；筛选条不渲染；无 JS 报错 |
| `/techlab/radar/` | 200 | 「当前暂无经过核验的技术动态」+ 证据优先原则；筛选条不渲染；无 JS 报错 |
| `/techlab/learning/` | 200 | 「当前暂无学习记录」空状态；原则说明文案保留 |
| `/techlab/knowledge/` | 200 | 重写后首页；「暂无已发布笔记」；无旧笔记链接；侧边栏自动生成正常 |
| `/techlab/works/` | 200 | 「还没有可展示的成果」空状态；无示例条目 |
| `/`（主站） | 200 | Phase 7B 门户首页保持原样 |
| `/about/`、任意未匹配路径 | 404 | 自定义 404 行为不变（About 仍为 planned） |

## 八、实际 Git diff 文件清单

**重命名（内容零改动，11 个）**：5 个 projects JSON、3 个 radar JSON、1 个 learning JSON、2 个 knowledge 笔记 → `docs/archive/techlab-website-build/`
**新增（2 个）**：`docs/archive/techlab-website-build/README.md`、`docs/archive/techlab-website-build/knowledge/knowledge-index-before-migration.md`
**删除（3 个）**：`sample-demo-rag.json`、`sample-demo-event.json`、`sample-portal-shell.json`
**修改（7 个）**：`site/src/config/modules.ts`、`site/src/content/modules/techlab.json`、`site/src/content/docs/techlab/knowledge/index.md`、`site/src/pages/techlab/index.astro`、`site/src/pages/techlab/projects/index.astro`、`site/src/pages/techlab/radar/index.astro`、`site/src/pages/techlab/learning/index.astro`

合计 23 个文件，无误删、误改；3 个历史报告（Phase7A/7B/7B2）保持未跟踪状态，未混入本次提交。

## 九、遗留问题

1. 构建存在 4 条 glob-loader 空集合警告（见第六节），为有意空集合的预期表现；若后续希望彻底消除，可在恢复收录内容后自然消失，不建议为此保留占位假数据。
2. `docs/Phase7A_网站现状审计与建设规划.md`、`docs/Phase7B2_个人门户首页内容规划.md`、`docs/Phase7B_实施报告_2026-12-15.md` 三份前序阶段报告在本地一直处于未跟踪状态，是否补录入库由本人另行决定，本阶段未处理。
3. 项目资源库、技术雷达、学习工作台、成果展示当前均为空集合，等待下一阶段按新定位填充真实内容。
