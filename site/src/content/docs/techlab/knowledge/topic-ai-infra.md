---
title: AI Infra 与计算机系统
description: 本阶段重点方向：从 GPU 硬件、计算系统、算子到模型推理服务的知识地图与学习路线。
sidebar:
  order: 2
---

> 本页是**主题目录与学习路线**（资料整理），不是学习笔记。列出的概念与问题用于指引后续研读；只有实际学习并验证过的结论才会沉淀为正式笔记。

## 方向定位

AI Infra 关注「大模型如何被高效地训练与运行」：向上支撑模型服务与应用，向下依赖 GPU 体系结构、显存与内存系统、算子实现与分布式通信。本阶段目标是建立从硬件到推理服务的完整知识联系，而不是停留在调用现成框架。

## 分层知识地图

| 层次 | 关键问题 | 关联项目 |
| --- | --- | --- |
| GPU 硬件与驱动 | SM / HBM 显存 / 带宽瓶颈；驱动如何管理显存与调度 | [NVIDIA Open GPU Kernel Modules](/techlab/projects/open-gpu-kernel-modules/) |
| 编程模型与算子 | CUDA 编程模型、Tensor Core、GEMM 分解、IO 感知注意力 | [CUTLASS](/techlab/projects/cutlass/)、[FlashAttention](/techlab/projects/flash-attention/)、[Triton](/techlab/projects/triton/)、[FlashInfer](/techlab/projects/flashinfer/) |
| 张量库与推理引擎 | 计算图、GGUF 与量化、KV cache、采样链路 | [ggml](/techlab/projects/ggml/)、[llama.cpp](/techlab/projects/llama-cpp/) |
| 推理服务化 | PagedAttention、连续批处理、前缀缓存、分布式部署 | [vLLM](/techlab/projects/vllm/)、[SGLang](/techlab/projects/sglang/)、[mini-sglang](/techlab/projects/mini-sglang/)、[TensorRT-LLM](/techlab/projects/tensorrt-llm/)、[Ollama](/techlab/projects/ollama/) |
| 分布式训练 | 张量/流水线并行、ZeRO 显存分片、通信优化 | [Megatron-LM](/techlab/projects/megatron-lm/)、[DeepSpeed](/techlab/projects/deepspeed/) |
| 集群编排 | 异构资源调度、训练/推理负载编排 | [Ray](/techlab/projects/ray/)、[Kubernetes](/techlab/projects/kubernetes/) |

## 核心问题

1. 为什么 LLM decode 阶段是**内存带宽瓶颈**而不是算力瓶颈？KV cache 如何主导显存占用？
2. 量化（INT8 / INT4 / FP8）在精度、带宽与算力之间如何做权衡？GGUF 的 Q4_K / Q8_0 分层量化如何组织？
3. PagedAttention 用「显存分页」解决了什么问题？与操作系统的虚拟内存有什么对应关系？
4. 连续批处理（continuous batching）与前缀缓存（RadixAttention）分别提升的是什么指标？
5. 训练侧的张量并行、流水线并行、ZeRO 分别切分的是什么状态？通信代价各在哪里？
6. 一个推理请求从 HTTP 到 kernel 的完整路径上，调度器、KV cache 管理器与算子各自承担什么职责？

## 关键概念清单

GPU 体系结构（SM / Tensor Core / HBM）· CUDA 编程模型（block / warp / 共享内存）· GEMM 与算子融合 · IO 感知算法 · 计算图与张量库 · GGUF 与量化体系 · KV cache 与 paged 显存管理 · 连续批处理与前缀缓存 · 推测解码 · 张量/流水线/数据并行 · ZeRO 显存分片 · NCCL 通信 · 服务化（OpenAI 兼容 API、流式输出）

## 参考资料

- llama.cpp 官方文档：[build](https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md)、[development](https://github.com/ggml-org/llama.cpp/tree/master/docs/development)、[ops](https://github.com/ggml-org/llama.cpp/blob/master/docs/ops.md)
- vLLM 文档与 PagedAttention 论文（SOSP 2023，vLLM 项目主页可索引到）
- FlashAttention 论文（Tri Dao，2022）与官方仓库说明
- SGLang / RadixAttention 论文与 [mini-sglang](https://github.com/sgl-project/mini-sglang)、[zero-to-sglang](https://github.com/datawhalechina/zero-to-sglang) 教程
- Megatron-LM / ZeRO 系列论文；Triton 官方教程；NVIDIA CUTLASS 文档
- 《CS:APP》（计算机系统导论）作为系统底层通用基础

## 建议学习路线

1. **入口（纯 CPU 可做）**：llama.cpp 最小运行验证 + 架构阅读，建立推理全链路直觉 —— 已建立为[第一份学习计划](/techlab/learning/)。
2. **算子层**：Triton 官方教程 → FlashAttention 论文与实现 → 按需查阅 CUTLASS。
3. **服务化**：mini-sglang 通读 → vLLM 核心调度与 PagedAttention → SGLang 对照。
4. **训练系统**：Megatron-LM 并行策略 + DeepSpeed ZeRO。
5. **贯穿追问**：每层都回答「数据放在哪、谁搬运、谁计算、瓶颈在哪」。
