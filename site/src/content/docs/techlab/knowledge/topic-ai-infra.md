---
type: topic
title: AI Infra 与计算机系统
description: 本阶段重点方向：从计算机体系结构、GPU 硬件、算子到模型推理服务的知识地图与学习路线。
sidebar:
  order: 2
---

> 本页是**主题目录与学习路线**（资料整理），不是学习笔记。列出的概念与问题用于指引后续研读；只有实际学习并验证过的结论才会沉淀为正式笔记。

## 方向定位

AI Infra 关注「大模型如何被高效地训练与运行」：向上支撑模型服务与应用，向下依赖计算机体系结构、存储层次、操作系统、GPU 编程模型与分布式通信。本阶段目标是建立从硬件到推理服务的完整知识联系，而不是停留在调用现成框架。

## 分层知识地图

| 层次 | 关键问题 | 关联项目 |
| --- | --- | --- |
| 计算机系统基础 | ISA 与微架构；存储层次（寄存器 / L1-L3 / DRAM）；操作系统内存管理与分页；进程与 I/O | 暂无对应项目，见参考资料（CS:APP、OSTEP） |
| 互连与数据传输 | PCIe / NVLink 带宽与延迟；CPU↔GPU 数据搬运；pinned memory | 概念融入 CUDA 与推理引擎层理解 |
| GPU 硬件与驱动 | SM / Tensor Core / HBM 显存；SIMT 执行模型；驱动如何管理显存与调度 | [NVIDIA Open GPU Kernel Modules](/techlab/projects/open-gpu-kernel-modules/) |
| 编程模型与算子 | CUDA 编程模型（block / warp / 共享内存）；SIMD 与向量化；GEMM 分解；IO 感知注意力 | [CUTLASS](/techlab/projects/cutlass/)、[FlashAttention](/techlab/projects/flash-attention/)、[Triton](/techlab/projects/triton/)、[FlashInfer](/techlab/projects/flashinfer/) |
| 性能分析方法 | Roofline 模型与算术强度：判断 kernel 是算力瓶颈还是带宽瓶颈 | 方法论，贯穿算子与引擎两层 |
| 张量库与推理引擎 | 计算图、GGUF 与量化、KV cache、采样链路 | [ggml](/techlab/projects/ggml/)、[llama.cpp](/techlab/projects/llama-cpp/) |
| 推理服务化 | PagedAttention、连续批处理、前缀缓存、分布式部署 | [vLLM](/techlab/projects/vllm/)、[SGLang](/techlab/projects/sglang/)、[mini-sglang](/techlab/projects/mini-sglang/)、[TensorRT-LLM](/techlab/projects/tensorrt-llm/)、[Ollama](/techlab/projects/ollama/) |
| 分布式训练与通信 | 张量/流水线并行、ZeRO 显存分片、NCCL 集合通信与拓扑感知 | [Megatron-LM](/techlab/projects/megatron-lm/)、[DeepSpeed](/techlab/projects/deepspeed/) |
| 集群编排 | 异构资源调度、训练/推理负载编排 | [Ray](/techlab/projects/ray/)、[Kubernetes](/techlab/projects/kubernetes/) |

## 核心问题

1. 在什么条件下 LLM decode 阶段表现为内存带宽瓶颈？batch size、上下文长度与硬件代际如何改变这一结论？（用 Roofline 模型分析，而不是背结论）KV cache 如何主导显存占用？
2. 量化（INT8 / INT4 / FP8）在精度、带宽与算力之间如何做权衡？GGUF 的 Q4_K / Q8_0 分层量化如何组织？
3. PagedAttention 用「显存分页」解决了什么问题？与操作系统的虚拟内存分页有什么对应关系？
4. 连续批处理（continuous batching）与前缀缓存（RadixAttention）分别提升的是什么指标？
5. CPU 与 GPU 的内存层次差异（DDR 带宽 vs HBM 带宽、PCIe 瓶颈）如何决定推理部署的数据放置策略？
6. 训练侧的张量并行、流水线并行、ZeRO 分别切分的是什么状态？NCCL 的 AllReduce 等集合通信在不同互连拓扑（PCIe / NVLink / 网络）上代价各在哪里？
7. 一个推理请求从 HTTP 到 kernel 的完整路径上，调度器、KV cache 管理器与算子各自承担什么职责？

## 关键概念清单

计算机体系结构（ISA / 微架构 / 流水线）· 存储层次（寄存器 / SRAM 缓存 / DRAM / HBM）· 操作系统内存管理与分页 · PCIe 与 NVLink 互连 · SIMD 与 SIMT 执行模型 · Roofline 模型与算术强度 · CUDA 编程模型（block / warp / 共享内存）· GEMM 与算子融合 · IO 感知算法 · 计算图与张量库 · GGUF 与量化体系 · KV cache 与 paged 显存管理 · 连续批处理与前缀缓存 · 推测解码 · 张量/流水线/数据并行 · ZeRO 显存分片 · NCCL 集合通信 · 服务化（OpenAI 兼容 API、流式输出）

## 参考资料

- 系统基础：《CS:APP》（深入理解计算机系统）、OSTEP（操作系统导论，在线免费）
- 性能分析：Roofline 论文（Williams, Waterman & Patterson, 2009）
- GPU 编程：NVIDIA《CUDA C++ Programming Guide》、[NCCL 官方文档](https://docs.nvidia.com/deeplearning/nccl/)、CUTLASS 文档
- llama.cpp 官方文档：[build](https://github.com/ggml-org/llama.cpp/blob/master/docs/build.md)、[development](https://github.com/ggml-org/llama.cpp/tree/master/docs/development)、[ops](https://github.com/ggml-org/llama.cpp/blob/master/docs/ops.md)
- vLLM 文档与 PagedAttention 论文（SOSP 2023，vLLM 项目主页可索引到）
- FlashAttention 论文（Tri Dao，2022）与官方仓库说明
- SGLang / RadixAttention 论文与 [mini-sglang](https://github.com/sgl-project/mini-sglang)、[zero-to-sglang](https://github.com/datawhalechina/zero-to-sglang) 教程
- Megatron-LM / ZeRO 系列论文；Triton 官方教程

## 建议学习路线

0. **系统基础（按需穿插）**：CS:APP 存储层次章节 + Roofline 论文，建立「带宽 vs 算力」的分析框架；操作系统内存分页为理解 PagedAttention 打底。
1. **入口（纯 CPU 可做）**：llama.cpp 最小运行验证 + 架构阅读，建立推理全链路直觉 —— 已建立为[第一份学习计划](/techlab/learning/)。
2. **算子层**：Triton 官方教程 → FlashAttention 论文与实现 → 按需查阅 CUTLASS。
3. **服务化**：mini-sglang 通读 → vLLM 核心调度与 PagedAttention → SGLang 对照。
4. **训练系统**：Megatron-LM 并行策略 + DeepSpeed ZeRO + NCCL 通信。
5. **贯穿追问**：每层都回答「数据放在哪、谁搬运、谁计算、瓶颈在哪」。
