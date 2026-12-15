---
title: 为什么 /techlab/ 能挂在同一个 Astro 站点里
description: Starlight 子路径挂载的官方做法与代价。
projectId: gh:withastro/starlight
---

## 官方做法

Starlight 文档「在子路径中使用 Starlight」给出的方案很直接：**把所有文档内容放进 `src/content/docs/` 的子目录**。

```text
src/content/docs/
└── techlab/
    ├── index.md          → /techlab/
    └── knowledge/
        └── pagefind-chinese.md  → /techlab/knowledge/pagefind-chinese/
```

于是 `/techlab/**` 全部由 Starlight 渲染，而 `src/pages/index.astro` 仍然是普通的 Astro 页面，作为主站门户。

## 代价

官方同时说明这是过渡方案（「将来会更好地支持这种用例，避免额外的嵌套目录」）。具体影响：

- 文档 URL 里必然多一层 `techlab/`，无法用配置把它去掉。
- 升级 Starlight 大版本时需要回归 `/techlab/` 路由是否仍然成立。

## 与本项目的契合点

本站是**用户站点**（`whaledown007.github.io`），部署在根路径，`base` 保持 `/`。
所以 `/techlab/` 只是站内路由，不存在项目站点那种「资源前缀 / base」的路径问题。

## 状态

- 子路径挂载：**已核验**（官方文档 + 本轮构建产物）
- 升级兼容性：**未验证**（需跨版本实测）![QA 笔记插图](/notes/qa-cover.webp)
