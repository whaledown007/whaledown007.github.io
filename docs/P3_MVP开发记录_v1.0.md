# Phase 3 MVP 开发记录

> 版本：v1.0｜日期：2026-12-09｜阶段：Phase 3（本地正式版本，未部署）
> 正式代码位置：`site/`｜预览：http://localhost:4323/
> 视觉方案：D（深蓝门户），经本人确认采用。

## 一、架构与迁移

| 项 | 说明 |
| --- | --- |
| 框架 | Astro 7.4.14 + @astrojs/starlight 0.43.2（与 Phase 2 验证一致） |
| 目录 | `site/` 为正式本地版本；`prototypes/scheme-a`（架构原型）、`prototypes/design-lab`（A/B/C/D 视觉原型）、`prototypes/backup-phase2-scheme-a`（Phase 2 源码备份）均保留未改动 |
| 路由 | `/` 门户；`/techlab/` 分区首页；`/techlab/{radar,projects,learning,works}/` 自定义页；`/techlab/projects/<slug>/` 详情；`/techlab/knowledge/**` 由 Starlight 文档渲染；`/404` 自定义 |
| 内容 | 复用 scheme-a 已核验真实内容（6 项目 / 4 雷达 / 1 学习 / 1 成果 / 2 笔记），新增 `slug`、`hue`、`relatedNotes` 字段与笔记 `projectId` 关联 |
| 设计系统 | `src/styles/tokens.css`（全站变量）+ `ui.css`（组件）+ `starlight.css`（--sl-* 映射），主站与分区共用 |
| 模块注册 | `src/config/modules.ts`：新增分区只需追加一条 |

## 二、功能完成清单（P0）

| 模块 | 完成内容 |
| --- | --- |
| 个人门户 | D 首屏 + 真实数据带 + 分区索引 + 精选项目 + 雷达 + 宣言 + 站点地图页脚；不堆子模块/学习进度 |
| TechLab 首页 | 搜索导向子首屏 + 五模块网格（实时计数）+ 当前在研 + 精选 + 雷达 |
| 技术雷达 | 列表 + 类型/置信度筛选 + 证据展示 |
| 项目资源库 | 关键词/状态/方向/隐藏示例组合筛选 + URL 同步 + 空状态 + 卡片进详情 |
| 项目详情 | 基本/核验字段、收录说明、学习过程、二开成果、关联笔记（双向）、原仓库链接 |
| 学习工作台 | 在研项目环进度 + 任务清单 + 目标/下一步/阻塞 + 项目链接 |
| 技术知识库 | Starlight 文档 + 索引页 + 侧边栏 + 全站 Pagefind 全文搜索 + 笔记↔项目关联 |
| 成果展示 | 列表 + 上游/演示/测试/贡献/许可证字段 |
| 搜索 | 项目组合筛选；Starlight Pagefind 全站全文（中文整词/片段命中） |
| 404 / 隐私 | 自定义 404；`pagefind: false` 排除；示例数据显式标注 |
| 响应式 | 360/390 折叠菜单 + 单列；768/1024 双列 + 栏堆叠；1440/1920 三列宽屏；触控 ≥44px |
| 深浅色 | 全站 token 反转；主站与 Starlight 共用 `starlight-theme` 键，状态互通 |

## 三、实测结论（详见 P3_测试记录.md）

- 六档宽度（360/390/768/1024/1440/1920）无横向溢出；手机为折叠菜单 + 单列，非等比缩小。
- 筛选/深链/详情关联/雷达筛选/深色同步/全文搜索/404 全部通过。
- 构建 16 页 / ~6s；Pagefind 索引 16 个 HTML。
- 自审修正：门户"精选/雷达"原取集合字母序前 3（含示例），改为明确挑选 starlight/fuwari/quartz 并排除示例。

## 四、边界遵守

未创建远程仓库、未推送、未部署；需求文档未改动；原型与备份保留；依赖仅 astro + starlight（MIT）。

## 五、已知限制（留待 Phase 4）

- Firefox/Safari、真机触屏、Lighthouse/axe 未测。
- `astro preview` 不模拟 GH Pages 目录跳转（`/techlab` 无尾斜杠 404），Phase 5 实测。
- 构建两条非阻断警告：i18n 集合空、/404 路由竞争（产物正确）。