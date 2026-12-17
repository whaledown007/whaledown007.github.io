---
type: topic
title: 软件工程与系统架构
description: 分布式系统、容器编排与工程自动化：以成熟开源工程为样本的架构主题地图。
sidebar:
  order: 6
---

> 本页是**主题目录与学习路线**（资料整理），不是学习笔记。

## 方向定位

以成熟开源系统为样本学习「架构决策如何落地」：声明式 API、控制器模式、一致性协议、调度与可观测性。这些思想在 AI Infra 平台层（训练平台、推理服务编排）被反复复用。

## 核心问题

1. 声明式 API + reconcile 循环为什么成为云原生的统一范式？
2. Raft 等一致性协议在真实工程中如何处理成员变更、日志压缩与读一致性？
3. 计算存储分离架构解决了什么、引入了什么？
4. 调度器框架（Kubernetes scheduling framework）如何支持可扩展的调度策略？
5. 大规模 Go 工程如何组织代码、测试与发布（工程自动化视角）？

## 关键概念

声明式 API 与控制器模式 · Raft / Paxos 一致性 · CAP 与分布式事务 · 调度框架与资源模型 · CRD 与扩展机制 · HTAP 与向量化执行 · 可观测性（指标 / 日志 / 追踪）· 工程自动化与 CI/CD

## 关联项目

- [Kubernetes](/techlab/projects/kubernetes/) —— 容器编排与调度框架
- [TiDB](/techlab/projects/tidb/) —— 分布式 SQL（Raft、事务、HTAP）

## 参考资料

- Kubernetes 官方文档（架构章节）与 TiDB 官方文档 / PingCAP 技术博客
- Raft 论文（In Search of an Understandable Consensus Algorithm）
- 《Designing Data-Intensive Applications》（DDIA）

## 建议学习路线

1. Kubernetes 架构导读：API server、etcd、控制器与调度器的职责边界。
2. TiDB 子系统选读：Raft（TiKV）与分布式事务。
3. 回到 AI Infra 主题：对照 Ray / 推理服务编排，整理「平台层通用模式」笔记。
