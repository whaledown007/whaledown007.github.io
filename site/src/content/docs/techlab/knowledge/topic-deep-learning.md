---
type: topic
title: 深度学习与算法实现
description: Transformer、训练、微调、量化与框架实现：用最小代码库建立可迁移的算法直觉。
sidebar:
  order: 4
---

> 本页是**主题目录与学习路线**（资料整理），不是学习笔记。

## 方向定位

以「能自己动手实现一遍」为标准的深度学习：不追求课程式全面覆盖，而是围绕 Transformer 训练与推理的关键机制，用可读的最小代码库把原理落到实现。

## 核心问题

1. Transformer 的前向 / 反向在矩阵与内存层面到底发生了什么？
2. 自动微分框架（autograd）如何把「定义网络」变成「可执行计算图」？
3. 训练循环里混合精度、梯度累积与学习率调度各自解决什么？
4. 量化感知训练与后训练量化（PTQ）的误差来源分别是什么？
5. 从 nanoGPT 到 llm.c：同一份算法在框架内与裸 CUDA 下的实现差异有多大？

## 关键概念

注意力机制与位置编码 · 反向传播与计算图 · autograd 实现 · 混合精度训练 · 优化器（AdamW 等）· 量化（PTQ / QAT）· 算子融合与 lazy 执行 · 分布式训练入门（衔接 AI Infra 主题）

## 关联项目

- [nanoGPT](/techlab/projects/nanogpt/) —— 最小 GPT 训练实现
- [llm.c](/techlab/projects/llm-c/) —— 纯 C/CUDA 复现 GPT-2 训练
- [tinygrad](/techlab/projects/tinygrad/) —— 可通读的深度学习框架

## 参考资料

- Karpathy「Neural Networks: Zero to Hero」系列视频（配合 nanoGPT / llm.c）
- Attention Is All You Need 等原始论文（研读时补全引用）
- tinygrad 文档与源码注释

## 建议学习路线

1. nanoGPT 跑通并逐行读懂（训练侧全景）。
2. tinygrad 核心模块通读（autograd 与后端机制）。
3. llm.c 选读关键 kernel（前向 / 反向 / 优化器），与 PyTorch 实现对齐。
