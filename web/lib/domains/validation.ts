import { z } from 'zod';
export const PLATFORM_DOMAIN = 'huzstudio.com';
const reserved = new Set([
  'dine',
  'www',
  'api',
  'app',
  'admin',
  'auth',
  'dashboard',
  'mail',
  'smtp',
  'cdn',
  'assets',
  'static',
  'support',
  'onboarding',
  'status',
  'dev',
  'staging',
  'test',
  'localhost',
  'ns1',
  'ns2',
]);
export const subdomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(2)
  .max(63)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .refine((value) => !reserved.has(value));
// Write paths normalize the mandatory app suffix; legacy host reads remain valid.
export const dineSubdomainSchema = subdomainSchema
  .transform((value) => (value.endsWith('-dine') ? value : `${value}-dine`))
  .pipe(subdomainSchema);
export function generatedSubdomain(company: string, number: number) {
  return dineSubdomainSchema.parse(
    `${companySlug(company).slice(0, 51).replace(/-+$/g, '')}-${number}`,
  );
}
export const customDomainSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(253)
  .regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/)
  .refine((value) => value !== PLATFORM_DOMAIN && !value.endsWith(`.${PLATFORM_DOMAIN}`));
export function companySlug(name: string) {
  return (
    name
      .replace(/[ıİ]/g, 'i')
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 56)
      .replace(/-+$/g, '') || 'isletme'
  );
}
export type DnsRecord = { type: 'A' | 'CNAME' | 'TXT'; name: string; value: string };
export type DomainSetup = {
  domain: string;
  zone?: string;
  records: DnsRecord[];
  cloudflare: boolean;
  active: boolean;
  providerUrl?: string;
  providerFlow?: 'domain-connect' | 'dashboard';
};
