import { PLATFORM_DOMAIN, customDomainSchema, subdomainSchema } from './validation.ts';
export const DINE_APPLICATION_HOST = `dine.${PLATFORM_DOMAIN}`;

export function dineInternalPath(pathname: string): string {
  return pathname === '/' ? '/dine' : `/dine${pathname}`;
}

export function dineCanonicalPath(pathname: string): string | null {
  if (pathname === '/dine' || pathname === '/dine/') return '/';
  if (pathname.startsWith('/dine/')) return pathname.slice('/dine'.length);
  return null;
}

export function siteHost(
  hostname: string,
  applicationHosts: string[] = [],
  development = false,
  platformDomain = PLATFORM_DOMAIN,
  overrides: Record<string, string> = {},
): 'application' | 'site' | 'invalid' {
  const host = hostname.toLowerCase().replace(/\.$/, '');
  if (
    [
      'localhost',
      '127.0.0.1',
      PLATFORM_DOMAIN,
      `www.${PLATFORM_DOMAIN}`,
      DINE_APPLICATION_HOST,
      ...applicationHosts,
    ].includes(host)
  )
    return 'application';
  if (Object.entries(overrides).some(([label, domain]) => host === `${label}.${domain}`))
    return 'site';
  if (host.endsWith(`.${platformDomain}`))
    return subdomainSchema.safeParse(host.slice(0, -`.${platformDomain}`.length)).success
      ? 'site'
      : 'invalid';
  if (development && host.endsWith('.localhost'))
    return subdomainSchema.safeParse(host.slice(0, -10)).success ? 'site' : 'invalid';
  return customDomainSchema.safeParse(host).success ? 'site' : 'invalid';
}
export function platformLabel(
  hostname: string,
  development = false,
  platformDomain = PLATFORM_DOMAIN,
  overrides: Record<string, string> = {},
): string | null {
  const mapped = Object.entries(overrides).find(
    ([label, domain]) => hostname === `${label}.${domain}`,
  );
  if (mapped) return mapped[0];
  const suffix = hostname.endsWith(`.${platformDomain}`)
    ? `.${platformDomain}`
    : development && hostname.endsWith('.localhost')
      ? '.localhost'
      : null;
  if (!suffix) return null;
  const parsed = subdomainSchema.safeParse(hostname.slice(0, -suffix.length));
  return parsed.success && !Object.hasOwn(overrides, parsed.data) ? parsed.data : null;
}
