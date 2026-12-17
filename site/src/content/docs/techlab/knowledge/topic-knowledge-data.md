---
type: topic
title: 知识工程与数据系统
description: RAG、知识图谱、信息抽取与向量检索：从框架抽象到系统实现的主题地图。
sidebar:
  order: 5
---

> 本页是**主题目录与学习路线**（资料整理），不是学习笔记。

## 方向定位

知识工程关注「如何让模型可靠地利用外部知识」：文档解析与切块、向量检索、图谱构建、上下文组装。本方向与文献阅读、知识库建设直接相关，是长期主线之一。

## 核心问题

1. RAG 链路中解析、切块、索引、检索、生成各环节的典型失败模式是什么？
2. HNSW 等 ANN 索引如何在召回率与延迟之间权衡？过滤检索如何与向量索引结合？
3. GraphRAG 的「实体抽取 → 图谱 → 社区摘要」相比向量 RAG 适合回答哪类问题？
4. 检索结果如何可追溯（引用追踪）？评估一个 RAG 系统需要哪些指标？
5. 向量数据库作为「系统软件」，其存储、索引与查询层如何组织？

## 关键概念

文档解析与切块策略 · embedding 与相似度 · HNSW / IVF / 量化索引 · 混合检索（稠密 + 稀疏）· 重排序 · 知识图谱与信息抽取（NER / RE）· 社区检测与分层摘要 · 引用追踪与评估 · 上下文工程（衔接 Agent 工程主题）

## 关联项目

- [RAGFlow](/techlab/projects/ragflow/) —— 产品级 RAG 引擎全链路
- [LlamaIndex](/techlab/projects/llama-index/) —— RAG 框架抽象范本
- [Qdrant](/techlab/projects/qdrant/) —— 向量数据库系统实现（Rust）
- [GraphRAG](/techlab/projects/graphrag/) —— 图谱增强检索

## 参考资料

- 各项目官方文档；HNSW 原始论文（Malkov & Yashunin）
- 微软 GraphRAG 论文与文档
- 信息抽取与知识图谱方向的综述文献（结合文献笔记专题）

## 建议学习路线

1. 用 LlamaIndex 跑通最小 RAG 示例，理解框架抽象层。
2. 阅读 Qdrant 的 HNSW 与存储实现，补「系统底层」一课。
3. 小语料试跑 GraphRAG，对比向量 RAG 的问答差异并记录结论。
