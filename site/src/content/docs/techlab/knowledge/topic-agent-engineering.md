---
type: topic
title: 大模型与 Agent 工程
description: Agent Harness、MCP、工具调用与上下文工程：从原理到工程化框架的主题地图。
sidebar:
  order: 3
---

> 本页是**主题目录与学习路线**（资料整理），不是学习笔记。

## 方向定位

Agent 工程关注「如何让大模型可靠地使用工具、维持状态并完成多步任务」。重点不是调提示词，而是理解 Agent harness 的结构：循环、工具抽象、上下文管理、状态持久化与评测。

## 核心问题

1. 一个 Agent harness 的最小内核是什么？（模型调用循环 + 工具调度 + 上下文组装）
2. MCP 把「工具接入」标准化成了什么？工具 / 资源 / prompt 三类原语各自解决什么？
3. 「代码即动作」（CodeAct）相比 JSON 函数调用的优劣边界在哪里？
4. 图式编排（LangGraph）相比手写循环换来了什么、付出了什么？
5. 长任务的记忆与上下文工程（压缩、检索、结构化）有哪些工程化做法？
6. Agent 系统如何评测与观测（tracing、任务成功率、回归集）？

## 关键概念

Agent loop · ReAct / CodeAct · 工具调用与 JSON schema · MCP（server / client / transport）· 上下文工程 · 记忆与持久化 checkpoint · handoff 与多智能体 · guardrail · tracing 与评测 · Skills（可复用能力包）

## 关联项目

- [MCP Servers（官方参考实现）](/techlab/projects/mcp-servers/) —— 协议与工具接入样例
- [smolagents](/techlab/projects/smolagents/) —— 极简 CodeAgent 内核
- [OpenAI Agents SDK](/techlab/projects/openai-agents/) —— 官方轻量 harness
- [LangGraph](/techlab/projects/langgraph/) —— 图式编排与状态持久化

## 参考资料

- [Model Context Protocol 官方文档](https://modelcontextprotocol.io)
- 各项目官方文档与 examples 目录
- ReAct、CodeAct 等原始论文（按需在研读时补全引用）

## 建议学习路线

1. 通读 smolagents 核心循环，手写一个最小 Agent（无框架）。
2. 用 MCP 官方 server 跑通一次真实工具接入，理解协议握手与传输层。
3. 对照阅读 OpenAI Agents SDK 与 LangGraph，整理「循环 vs 图」的取舍笔记。
