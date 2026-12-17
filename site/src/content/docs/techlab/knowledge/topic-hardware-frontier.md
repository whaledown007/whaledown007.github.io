---
type: topic
title: 硬件与前沿交叉技术
description: GPU 驱动、开源芯片、具身智能与机器人：理解计算栈最底层与最前沿的交叉地带。
sidebar:
  order: 7
---

> 本页是**主题目录与学习路线**（资料整理），不是学习笔记。

## 方向定位

两个方向的交叉：向下补齐「硬件-系统边界」（GPU 驱动、显存管理、芯片设计流程），向外跟踪「AI 进入物理世界」（具身智能、机器人学习）。定位为视野拓展与按需选读，不作为当前主线。

## 核心问题

1. GPU 驱动在操作系统中承担什么职责？显存分配与通道调度发生在哪一层？
2. 开源芯片项目（OpenTitan）如何组织设计、验证与固件协同？
3. 具身智能的「模型-数据-硬件」闭环与纯软件 AI 有何本质差异？
4. 模仿学习策略（ACT、Diffusion Policy）如何从示范数据学到动作？
5. 机器人数据集格式与训练管线如何设计（LeRobotDataset 案例）？

## 关键概念

GPU 驱动与内核模块 · 显存管理与虚拟化 · RTL 与硬件验证 · 开源 EDA 工具链 · 具身智能（VLA 模型）· 模仿学习与扩散策略 · 机器人数据集与仿真

## 关联项目

- [NVIDIA Open GPU Kernel Modules](/techlab/projects/open-gpu-kernel-modules/) —— GPU 驱动源码窗口
- [LeRobot](/techlab/projects/lerobot/) —— 机器人学习全栈库
- [OpenTitan](/techlab/projects/opentitan/) —— 开源硅信任根

## 参考资料

- 各项目官方文档；Linux 设备驱动相关资料（选读）
- OpenVLA 等具身智能论文（研读时补全引用）

## 建议学习路线

1. 选读 GPU 内核模块中显存管理相关文件，回答「显存谁分配、谁回收」。
2. LeRobot 用公开数据集跑通一次策略训练流程（仿真优先，不急着上真机）。
3. OpenTitan 仅做工程组织观察，不深入 RTL 细节。
