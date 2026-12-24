import 'server-only';
import type { RestaurantContext } from '@/lib/restaurants/context';
import { membership } from './plans';
import { workspaceRequest } from '@/lib/api/http';
export type UsageKind = 'menus' | 'categories' | 'products' | 'socialLinks';
export type PlanUsage = {
  kind: UsageKind;
  used: number;
  limit: number;
  full: boolean;
  paid: boolean;
};
export function usageValue(
  kind: UsageKind,
  used: number,
  metadata: Record<string, unknown>,
  importedLimit?: number,
): PlanUsage {
  const plan = membership(metadata);
  const planLimit = kind === 'products' ? plan.limits.productsPerCategory : plan.limits[kind];
  const limit =
    typeof importedLimit === 'number' && Number.isInteger(importedLimit)
      ? Math.max(planLimit, importedLimit)
      : planLimit;
  return { kind, used, limit, full: used >= limit, paid: plan.paid };
}
export async function planUsage(
  context: RestaurantContext,
  kind: Exclude<UsageKind, 'socialLinks'>,
  parentId?: string,
) {
  if (kind !== 'menus' && !parentId) throw new Error('Kullanım kapsamı eksik.');
  const value = await workspaceRequest<{ used: number; limit?: number }>(
    '/usage?kind=' + kind + (parentId ? '&parentId=' + encodeURIComponent(parentId) : ''),
  );
  return usageValue(kind, value.used, context.user.app_metadata, value.limit);
}
