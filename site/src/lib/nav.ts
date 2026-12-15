import type { SiteModule } from './modules';

/**
 * 统一的模块链接规则：
 * - planned / hidden 一律不可点击（返回 null）；
 * - external 用 externalUrl；
 * - generic / custom 用 path。
 * 注意：custom 的实际页面由代码提供，检查脚本会约束 TechLab 的固定路由。
 */
export function moduleHref(m: SiteModule): string | null {
  if (m.status !== 'live' || !m.visible) return null;
  if (m.routeMode === 'external') return m.externalUrl ?? null;
  return m.path;
}

export function isVisibleLive(m: SiteModule): boolean {
  return m.status === 'live' && m.visible;
}
