# WhaleSpace（暂定）个人综合网站建设需求

> 版本：v1.0｜日期：2026-12-08｜状态：需求讨论稿
> GitHub 用户名：`whaledown007`
> 本文定义个人主站及扩展边界，与《TechLab_技术学习平台需求_v1.1.md》配套。不是正式开发指令。

## 1. 项目背景与定位

将 GitHub Pages 建设为长期使用的个人综合网站，承载个人内容、知识、作品及未来的独立应用。当前首个重点模块是开源技术探索与学习平台 TechLab，但它不是主站本身。未来增加其他类型内容时，不应被技术学习平台的数据模型、导航或页面布局限制。

网站既用于本人持续使用，也可以展示经确认可公开的成果。优先复用成熟开源框架、主题、组件与经过审核的 Agent Skill，降低建设维护成本；不为网站本身消耗过多实际学习时间。

## 2. 已确定事项与建议事项

| 事项 | 内容 | 状态 |
| --- | --- | --- |
| 部署 | GitHub Pages | 用户确认 |
| GitHub 账号 | `whaledown007` | 用户提供 |
| 主站仓库名 | `whaledown007.github.io` | GitHub Pages 用户站点命名规则 |
| 目标网址 | `https://whaledown007.github.io/` | 未部署验证 |
| 整体架构 | 独立个人主页面 + 可扩展的功能分区 | 用户确认 |
| 首个分区 | 技术探索与学习平台 | 用户确认 |
| 品牌名称 | WhaleSpace（鲸屿空间） | 推荐，待确认 |
| 子模块名称与路径 | TechLab，`/techlab/` | 建议，待确认 |
| 语言与视觉 | 中文为主，响应式，现代简洁，深浅色 | 建议 |
| 技术底座 | 成熟静态网站框架和主题 | 具体选型待验证 |
| 成本 | 免费部署优先，不强制购买域名、服务器或数据库 | 建设约束 |

品牌名与仓库名分离：网站品牌可以更换，用户站点仓库名遵循 GitHub Pages 规则。不得将 TechLab 作为整站名称或根页面的唯一内容。

## 3. 信息架构

```text
whaledown007.github.io/
├── /                  个人门户（全站首页）
├── /techlab/          首个功能分区（建议路径）
│   ├── /radar/        技术雷达
│   ├── /projects/     开源项目库
│   ├── /learning/     学习工作台
│   ├── /knowledge/    技术知识库
│   └── /works/        二次开发与成果
└── 其他分区            按实际需求新增，不预先开发
```

关于我、科研、生活、工具箱等仅为可能的未来扩展示例，不作为已确认模块。主站应提供一致的品牌、全局导航及返回主页入口；子模块允许具有独立导航、布局和数据结构。新增模块不应要求重建已有模块或修改既有公开 URL（必要迁移需保留跳转）。

## 4. 功能范围

| 模块 | MVP 要求 | 说明 |
| --- | --- | --- |
| 个人门户 | 站点标识、简短介绍、模块入口、统一导航 | 不直接堆叠 TechLab 的全部数据 |
| 公共布局 | 页眉页脚、全站导航、响应式、深浅色 | 可复用但不强制子模块同一布局 |
| 模块注册 | 统一记录模块 ID、路径、名称、简介、状态 | 新模块可通过明确扩展接口接入 |
| TechLab | 独立首页、资源库、技术雷达、学习记录、知识库、成果 | 以配套需求为准，分批实现 |
| 基础发布 | 本地预览、静态构建、GitHub Actions、GitHub Pages | 实测后上线 |
| 可选增强 | 全站搜索、个人简介、其他功能分区 | 按真实需求决定，不提前承诺 |

首版不开发传统管理后台、登录、多用户权限、数据库、复杂在线编辑，不强制 AI API。静态站的公开内容通过文件修改、审核和重新构建发布；私有工作区独立管理。

## 5. 技术架构与扩展约束

初步建议：一个用户主站仓库、一个静态构建入口、共享 UI/路由/样式基础，子模块独立组织内容和组件。优先比较 Astro 系列（个人门户主题 + 内容集合）、Jekyll/Hugo 等成熟静态站点方案。不提前锁定框架、不强行拼接多个独立模板。若未来某分区技术栈确有特殊要求，再评估独立项目仓库与子路径部署，避免路由冲突和重复构建。

参考目录（仅以 Astro 为例）：

```text
whaledown007.github.io/
├── src/
│   ├── pages/index.astro
│   ├── pages/techlab/       # 独立路由
│   ├── components/          # 公共组件
│   ├── layouts/             # 公共与分区布局
│   ├── content/             # 分区内容集合
│   └── config/              # 模块导航与站点配置
├── public/                  # 经审核的静态资源
├── scripts/                 # 内容校验、去重、构建辅助
├── skills/                  # 经审核且允许公开的维护能力
├── docs/                    # 可公开的建设文档
└── .github/workflows/       # CI 与 Pages 部署
```

技术选型需验证子路径、资源引用、直接刷新、404、搜索范围、中文分词/检索、内容 schema、构建速度及新增模块的修改范围。保留开放内容格式（Markdown/MDX、YAML、JSON），不将内容锁死在 UI 代码中。

## 6. 部署、成本与安全

- GitHub Pages 用户站点使用 `whaledown007.github.io` 仓库；若已存在，先核查，不覆盖。免费账户通常使用公开仓库发布；部署目标不是已上线地址。
- 推荐 GitHub Actions 在审核合并后构建静态文件并部署。PR 检查、发布权限、依赖版本及回滚应可追踪。初期人工确认发布，不自动合并 AI 生成的内容。
- 免费托管及平台提供的域名和 HTTPS 不等同于所有服务无限免费；GitHub Actions、Pages 使用限制及第三方服务费用以实施时官方条款为准。
- GitHub Pages 不提供传统服务端运行时。浏览器端代码和构建产物对访问者可见，不得放入 Token、API 密钥或私人数据。私有仓库也不当然意味着网站访问是私有的。
- 实习单位内部资料、未公开科研数据、私人笔记及未经授权的第三方内容必须与公开站点隔离；检查构建产物、搜索索引、Git 历史和日志。私人资料不进入公开仓库，仅靠页面隐藏无效。
- 未经本人授权，不创建/公开仓库、不推送 main、不删除或覆盖已有资料、不安装高权限第三方工具、不启用付费服务。

## 7. 开源调研与 Skill 复用

主站候选应是完整个人门户或易于扩展的站点模板，而非只面向技术文档。候选来源：Astro 官方主题目录、GitHub Topics、真实个人站点源码、Jekyll/Hugo 主题。先看在线示例、目录结构、构建要求、许可证、依赖、安全性和维护情况；确认后选 2–3 个做本地试运行比较。

| 候选 | 作用 | 来源 |
| --- | --- | --- |
| Fuwari | Astro 博客模板，参考视觉、中文和文章组织 | https://github.com/saicaca/fuwari |
| astro-navfolio | 个人主页、博客、作品集、数字花园组合候选 | https://github.com/dodolalorc/astro-navfolio |
| Starlight | TechLab 文档布局、导航与搜索参考 | https://github.com/withastro/starlight |
| Quartz | 知识链接及数字花园参考 | https://github.com/jackyzha0/quartz |
| al-folio | 学术个人主页、作品和论文展示参考 | https://github.com/alshedivat/al-folio |

Skill 是辅助 AI 设计、开发、审核、维护的能力，不是可直接部署的网站。第一批可评估 Anthropic `frontend-design`、`webapp-testing`、Vercel `web-design-guidelines`；后续按实际流程探索项目发现、质量评估、内容维护等 Skill。需核查每个 Skill 的源码、许可证、外部访问与运行依赖、工具兼容性，固定审核版本，不盲目执行第三方脚本。

## 8. 实施阶段与验收

| 阶段 | 交付及准入 |
| --- | --- |
| P0 需求 | 主站与 TechLab 需求分离；确认品牌（可延后）与公开边界 |
| P1 调研 | 主站模板、TechLab 功能参考、Skill 对比，给出证据和候选名单 |
| P2 原型 | 本地试运行 2–3 个候选；验证主页、子路由、内容及静态构建 |
| P3 MVP | 选一个底座，完成个人门户与 TechLab 首批功能；复用已有能力 |
| P4 质量验收 | 桌面/手机、明暗模式、中文搜索、直接访问子页、空状态、404、链接、内容校验及隐私检查 |
| P5 发布 | 本人审核后创建或复用仓库，配置 Pages，实测 HTTPS、构建、访问及更新流程 |
| P6 迭代 | 经真实使用验证后增加资源、自动化与其他分区 |

关键验收：主站根路径不是 TechLab；从主站进入 TechLab 并可返回；新增一个测试分区无需重写 TechLab；所有正式内容来源可追踪；静态构建通过，公开产物无保密数据；目标站点可访问才记为部署完成。测试分区及占位示例不冒充已确认功能。

## 9. 尚待确认与官方入口

待确认：品牌名称、最终框架/主题、个人主页展示内容、模块 URL、公开边界、AI 工具实际权限和 Skill 兼容性。尚未访问用户仓库、创建仓库、运行候选或部署。

- GitHub Pages 用户站点规则：https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- 创建站点：https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- 自动部署：https://docs.github.com/en/get-started/start-your-journey/deploying-your-website-automatically
- Pages 限制：https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Astro 主题：https://astro.build/themes/
- Agent Skills 规范：https://agentskills.io/
- Anthropic frontend-design：https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md
- Anthropic webapp-testing：https://github.com/anthropics/skills/blob/main/skills/webapp-testing/SKILL.md
- Vercel web-design-guidelines：https://github.com/vercel-labs/agent-skills/blob/main/skills/web-design-guidelines/SKILL.md

以上开源候选与 Skill 为 2026-12-08 初步公开资料调研结果，不代表已安装或通过验收；以实际选定版本的许可证及运行结果为准。
