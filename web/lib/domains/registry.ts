import 'server-only';
import { cache } from 'react';
import { workspaceRequest, json } from '@/lib/api/http';
import { generatedSubdomain, dineSubdomainSchema } from './validation';
import { createHash } from 'node:crypto';
import { dineSession } from '@/lib/auth/cookies';
export type DomainRegistration = {
  subdomain: string;
  platform_hostname?: string;
  public_url?: string;
  subdomain_active: boolean;
  custom_domain: string | null;
  custom_domain_allowed?: boolean;
  verification_token: string;
  domain_status: 'pending' | 'active';
};
export const registration = cache(async (_userId: string): Promise<DomainRegistration | null> => {
  void _userId;
  try {
    return await workspaceRequest<DomainRegistration>('/domains');
  } catch (error) {
    if ((error as { status?: number }).status === 404) return null;
    throw error;
  }
});
export async function ensureSubdomain(userId: string, company: string) {
  const current = await registration(userId);
  if (current) return current;
  // Rendering may suggest an address, but only the explicit save action reserves it.
  const session = await dineSession();
  const suffix =
    100000 +
    (parseInt(
      createHash('sha256')
        .update(session.organizationId ?? userId)
        .digest('hex')
        .slice(0, 8),
      16,
    ) %
      900000);
  return {
    subdomain: generatedSubdomain(company, suffix),
    subdomain_active: false,
    custom_domain: null,
    verification_token: '',
    domain_status: 'pending' as const,
  };
}
export async function subdomainAvailable(value: string, _userId: string) {
  void _userId;
  const parsed = dineSubdomainSchema.safeParse(value);
  if (!parsed.success) return false;
  return (
    await workspaceRequest<{ available: boolean }>(
      '/domains/availability?subdomain=' + encodeURIComponent(parsed.data),
    )
  ).available;
}
export async function saveRegistration(value: Record<string, unknown>) {
  return workspaceRequest<DomainRegistration>('/domains', { method: 'PUT', ...json(value) });
}
