/**
 * 仅保留不适合内容化的少量常量。
 * 分区/模块已迁移到 src/content/modules/*.json（由 CMS 管理）。
 * featuredProjectSlugs：TechLab 首页精选项目（Phase 7B 起门户首页不再引用）。
 * Phase 7C-2：回填首批候选池代表项目（推理引擎入口 / 服务化 / 算子层）。
 */
export const featuredProjectSlugs = ['llama-cpp', 'vllm', 'triton'] as const;
