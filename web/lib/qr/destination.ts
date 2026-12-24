import { platformMenuUrl } from '../domains/address-policy.ts';
import { customDomainSchema, subdomainSchema } from '../domains/validation.ts';
export function qrDestination(
  domain: {
    subdomain: string;
    subdomain_active: boolean;
    custom_domain: string | null;
    domain_status: string;
  } | null,
  platformOrigin = 'https://huzstudio.com',
  overrides: Record<string, string> = {},
) {
  if (!domain?.subdomain_active) return null;
  if (domain.domain_status === 'active' && domain.custom_domain) {
    const custom = customDomainSchema.safeParse(domain.custom_domain);
    if (!custom.success) return null;
    return `https://${custom.data}/`;
  }
  const subdomain = subdomainSchema.safeParse(domain.subdomain);
  return subdomain.success ? platformMenuUrl(subdomain.data, platformOrigin, overrides) : null;
}
