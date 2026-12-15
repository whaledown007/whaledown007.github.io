# Phase 6D/6E 需求补充：媒体资产与数据驱动分区/模块

> 版本：v1.0｜日期：2026-12-15｜状态：实现完成，PR 待审核
> 对应需求：主站需求第 4 节（模块注册、公共布局）、第 5 节（内容与路由扩展）；TechLab 需求第 6 节（网站功能与非功能）
> 目标：把媒体资产与分区/模块从“代码配置”提升为“数据 + CMS 管理”，同时不改变方案 D、Astro + Starlight 架构与现有 URL。

## 1. 范围与决策

| 事项 | 决策 |
| --- | --- |
| 媒体目录 | `public/covers/`（项目封面）、`public/logos/`（官方 Logo）、`public/notes/`（笔记插图与附件） |
| 图片处理 | 上传自动转 WebP、最长边 1600、质量 82；SVG 优化；单文件上限 5 MB |
| 来源与授权 | 封面使用 `coverSource`，Logo 使用 `logoSource`，均记录 URL、授权依据、采集日期 |
| 删除保护 | CMS 不直接阻止删除；构建前校验所有被引用的本地媒体存在，缺失即构建失败（等价于 PR 门禁） |
| 分区/模块 | 迁移到 `src/content/modules/*.json`；支持增删改查、排序、启停、图标、名称、路径、父子关系 |
| 站点设置 | 单例 `src/content/site/settings.json`（名称、标语、首页引言、GitHub、默认描述） |
| 通用页面 | `routeMode=generic` 且 `status=live` 的分区/模块自动生成页面；`custom` 保留代码路由（TechLab） |
| TechLab 兼容 | 五个专用模块的 id、路径、routeMode 固定不变；TechLab 下允许新增 generic/external 子模块，custom 仅限固定五模块 |
| 链接规则 | planned/hidden 不可点击；external 使用 externalUrl；generic/custom 使用 path；父分区不可为 external |
| 发布控制 | 全部内容与设置沿用 Editorial Workflow；合并 PR 后才构建部署 |

## 2. 数据模型

### 2.1 modules

```json
{
  "id": "about",
  "name": "关于",
  "latin": "About",
  "path": "/about/",
  "summary": "个人背景、关注方向与联系方式。内容尚未整理。",
  "desc": "可选的页面说明",
  "status": "planned",
  "visible": true,
  "order": 20,
  "icon": "book",
  "parentId": null,
  "kind": "section",
  "routeMode": "generic",
  "externalUrl": null
}
```

- `id`、`path` 全局唯一；`path` 必须以 `/` 开头并以 `/` 结尾。
- `parentId` 为空表示一级分区；子模块必须指向 `kind=section` 的父分区，且路径以父路径开头。
- `status=live` 子模块要求父分区也为 live。
- `routeMode`：
  - `generic`：由通用模板生成页面；
  - `custom`：由代码路由提供；仅限 TechLab 及其固定五模块，其他模块使用 custom 会被校验拒绝；
  - `external`：跳转 `externalUrl`。
- 通用路由禁止占用 `/`、`/admin/`、`/pagefind/`、`/404/` 与 `/techlab/` 前缀。
- `visible=false` 的分区不应拥有 live 子模块（校验会报错），避免导航隐藏但页面仍可直达。

### 2.2 site settings

单例 `settings.json`：`name`、`zhName`、`tagline`、`lede`、`github`、`description`。门户、页头、页脚与默认 meta description 均从此读取。

## 3. 页面生成与兼容

- `src/pages/[...path].astro` 读取 live + visible + generic 的模块生成静态页面；子模块以卡片形式出现在父分区页面。
- 顶部导航取一级分区（`parentId=null`）：live 显示链接，planned 显示为“筹备中”；`visible=false` 不显示。
- 门户“功能分区”同样由一级模块数据渲染。
- TechLab 首页的模块网格读取 `parentId=techlab` 的模块数据，但页面路由仍是 `src/pages/techlab/**`。
- TechLab 五个专用模块（radar/projects/learning/knowledge/works）的 id、路径与 `routeMode=custom` 由校验锁定；其余 TechLab 子模块允许 `generic` 或 `external`，`custom` 仅限固定五模块。
- TechLab 下的 generic 模块会自动生成 `/techlab/<id>/` 页面，但不能占用五个固定路径或 `/techlab/knowledge/**`；external 模块跳 `externalUrl`，不生成页面。
- planned 或 `visible=false` 的模块在导航、页脚、首页与父分区页均不可点击；planned 子模块只显示“筹备中”卡片，不生成页面。
- external 模块在所有入口统一使用 `externalUrl`；generic/custom 使用 `path`；external 分区不能拥有子模块。
- 现有 `/`、`/techlab/`、五个模块、知识库路径保持不变；planned 的“关于/随笔”仍不可访问，直到改为 live。

## 4. 校验与保护

构建前 `npm run check:content` 新增：

1. 模块 id/path 唯一，路径格式与保留路径冲突；
2. 父分区存在、类型正确、路径前缀一致、live 子模块的父级必须 live；
3. `external` 必须有 `externalUrl`；
4. 站点设置必须且只能有一个文件，并包含必填字段；
5. 项目封面/Logo、笔记 Markdown 中引用的本地媒体必须真实存在；
6. 使用真实封面必须同时提供 `coverImageAlt` 与 `coverSource`。

删除被引用媒体会导致内容校验失败，PR 构建无法通过；因此删除操作必须同步更新引用（或先移除引用）。

## 5. 管理方式（Sveltia）

- 新增“分区与模块”集合：增删改查、排序、启停、图标、路径、父子关系。
- 新增“站点设置”单例。
- 媒体：项目封面上传到 `covers/`、Logo 到 `logos/`、笔记编辑器的图片/附件到 `notes/`；资源库支持替换与删除。
- 所有保存仍进入 Editorial Workflow：Draft → In Review → Ready → Publish；合并 PR 后自动部署。

## 6. 已知边界

- 通用分区页面只提供标题、简介、说明与子模块卡片；复杂版式仍需新增自定义路由与组件。
- “内容归属”目前以路径前缀与父子关系约束，尚未实现每个分区独立内容集合的自动创建。
- 媒体删除保护依赖构建校验，不是数据库外键；删除未引用资源不会报错。
- 笔记插图/附件的来源与授权暂无结构化字段，需在正文中人工注明。
- 新增 generic 分区在合并 PR 前不会出现在线上；预览请使用本地构建。
