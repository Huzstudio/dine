import { customDomainSchema, subdomainSchema } from './validation.ts';

export function publicAddressPolicy(environment: Record<string, string | undefined>) {
  const local = environment.DINE_LOCAL_DEVELOPMENT === 'true';
  const origin = new URL(
    local
      ? (environment.DINE_PUBLIC_MENU_ORIGIN ?? 'http://localhost:3003')
      : `https://${environment.DINE_PUBLIC_PLATFORM_DOMAIN ?? 'huzstudio.com'}`,
  );
  if (
    origin.username ||
    origin.password ||
    origin.pathname !== '/' ||
    origin.search ||
    origin.hash ||
    (local
      ? origin.hostname !== 'localhost' || origin.protocol !== 'http:'
      : origin.protocol !== 'https:' ||
        Boolean(origin.port) ||
        !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(origin.hostname) ||
        origin.hostname.endsWith('.localhost'))
  )
    throw new Error('Invalid public menu address configuration');
  const overrides: Record<string, string> = {};
  const configured = JSON.parse(environment.DINE_PUBLIC_PLATFORM_DOMAIN_OVERRIDES ?? '{}');
  if (!configured || typeof configured !== 'object' || Array.isArray(configured))
    throw new Error('Invalid platform address overrides');
  for (const [label, domain] of Object.entries(configured)) {
    if (
      local ||
      !subdomainSchema.safeParse(label).success ||
      !label.endsWith('-dine') ||
      typeof domain !== 'string' ||
      domain.length > 180 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain)
    )
      throw new Error('Invalid platform address override');
    overrides[label] = domain;
  }
  return {
    local,
    origin: origin.origin,
    domain: origin.host,
    hostname: origin.hostname,
    overrides,
  };
}

export function platformMenuUrl(
  subdomain: string,
  origin: string,
  overrides: Record<string, string> = {},
) {
  const label = subdomainSchema.parse(subdomain);
  const url = new URL(origin);
  url.hostname = `${label}.${Object.hasOwn(overrides, label) ? overrides[label] : url.hostname}`;
  return url.href;
}

export function publicMenuDestination(
  value: string,
  policy: ReturnType<typeof publicAddressPolicy>,
) {
  const url = new URL(value);
  const label = url.hostname.endsWith(`.${policy.hostname}`)
    ? url.hostname.slice(0, -`.${policy.hostname}`.length)
    : null;
  const platform =
    (label !== null &&
      !Object.hasOwn(policy.overrides, label) &&
      subdomainSchema.safeParse(label).success) ||
    Object.entries(policy.overrides).some(
      ([candidate, domain]) => url.hostname === `${candidate}.${domain}`,
    );
  if (
    url.username ||
    url.password ||
    url.pathname !== '/' ||
    url.search ||
    url.hash ||
    (policy.local
      ? !platform || url.protocol !== 'http:' || url.port !== new URL(policy.origin).port
      : url.protocol !== 'https:' ||
        Boolean(url.port) ||
        (!platform && !customDomainSchema.safeParse(url.hostname).success))
  )
    throw new Error('Invalid public menu destination');
  return url.href;
}
