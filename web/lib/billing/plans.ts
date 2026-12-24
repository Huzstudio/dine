import { customDomainSchema } from '../domains/validation.ts';
import { isPremiumTemplate } from '../menu/templates.ts';
import type { MenuExperience } from '../menu/experience.ts';

export const PAID_FEATURE_MESSAGE = 'Bu özellik ücretli üyeliğe özeldir.';
export const PLAN_LIMIT_MESSAGE = 'Planınızın kullanım sınırına ulaştınız.';
export type Plan = 'free' | 'monthly' | 'annual';
export const PLAN_LIMITS = {
  free: { menus: 1, categories: 6, productsPerCategory: 10, socialLinks: 1 },
  monthly: { menus: 50, categories: 100, productsPerCategory: 200, socialLinks: 20 },
  annual: { menus: 50, categories: 100, productsPerCategory: 200, socialLinks: 20 },
} as const;
export function membership(metadata: Record<string, unknown>, now = Date.now()) {
  const raw = metadata.dine_subscription;
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const value = raw as Record<string, unknown>;
    if (
      (value.plan === 'monthly' || value.plan === 'annual') &&
      value.status === 'active' &&
      (value.expires_at == null ||
        (typeof value.expires_at === 'string' && Date.parse(value.expires_at) > now))
    ) {
      const plan = value.plan;
      return { plan, paid: true, limits: PLAN_LIMITS[plan] };
    }
  }
  return { plan: 'free' as const, paid: false, limits: PLAN_LIMITS.free };
}
export class PlanError extends Error {}
export function requirePaid(metadata: Record<string, unknown>) {
  if (!membership(metadata).paid) throw new PlanError(PAID_FEATURE_MESSAGE);
}
// Only server-managed app_metadata grants an exact hostname exception.
export function customDomainException(metadata: Record<string, unknown>) {
  const parsed = customDomainSchema.safeParse(metadata.dine_custom_domain_exception);
  return parsed.success && parsed.data === metadata.dine_custom_domain_exception
    ? parsed.data
    : null;
}
export function customDomainAccess(metadata: Record<string, unknown>, domain?: string | null) {
  if (membership(metadata).paid) return true;
  const exception = customDomainException(metadata);
  return exception !== null && (domain === undefined || domain === exception);
}
export function requireCustomDomain(metadata: Record<string, unknown>, domain: string) {
  if (!customDomainAccess(metadata, domain)) throw new PlanError(PAID_FEATURE_MESSAGE);
}
export function freeExperience(value: MenuExperience): MenuExperience {
  return {
    ...value,
    template: isPremiumTemplate(value.template) ? 'classic' : value.template,
    languages: [value.default_language],
    translations: {},
    windows: [],
    campaigns: [],
  };
}
export function businessPlanError(
  metadata: Record<string, unknown>,
  next: { social_links: unknown[]; opening_hours: unknown[]; special_closures: unknown[] },
  previous?: { social_links: unknown[]; opening_hours: unknown[]; special_closures: unknown[] },
) {
  const plan = membership(metadata);
  if (
    next.social_links.length > plan.limits.socialLinks &&
    JSON.stringify(next.social_links) !== JSON.stringify(previous?.social_links)
  )
    return plan.paid
      ? PLAN_LIMIT_MESSAGE
      : 'Ücretsiz üyelikte en fazla 1 sosyal bağlantı ekleyebilirsiniz.';
  if (
    !plan.paid &&
    (['opening_hours', 'special_closures'] as const).some(
      (key) => next[key].length && JSON.stringify(next[key]) !== JSON.stringify(previous?.[key]),
    )
  )
    return PAID_FEATURE_MESSAGE;
  return '';
}
