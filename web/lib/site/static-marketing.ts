import { isLocale, resolveLocale, type Locale } from '../i18n/config.ts';
import { PUBLIC_PAGES, isPublicPage } from './routes.ts';

export const STATIC_MARKETING_PREFIX = '/marketing-static';
export const marketingLanguages = ['tr', 'en', 'ru', 'auto-tr', 'auto-en', 'auto-ru'] as const;
export type MarketingLanguage = (typeof marketingLanguages)[number];
export type MarketingMount = 'dedicated' | 'shared';
export function marketingLanguage(preference: unknown, acceptLanguage: string | null) {
  return isLocale(preference)
    ? preference
    : (`auto-${resolveLocale(undefined, undefined, acceptLanguage)}` as MarketingLanguage);
}
export function marketingLocale(language: string): Locale {
  const locale = language.replace(/^auto-/, '');
  return isLocale(locale) ? locale : 'en';
}
export function marketingPreference(language: string) {
  return language.startsWith('auto-') ? 'auto' : language;
}
export function marketingSlug(pathname: string) {
  if (pathname === '/dine' || pathname === '/dine/') return 'home';
  const match = /^\/dine\/([^/]+)\/?$/.exec(pathname);
  return match && isPublicPage(match[1]) ? match[1] : null;
}
export const marketingSlugs = ['home', ...Object.keys(PUBLIC_PAGES)];
export function staticMarketingPath(
  pathname: string,
  dedicated: boolean,
  preference: unknown,
  acceptLanguage: string | null,
) {
  const slug = marketingSlug(pathname);
  return slug
    ? `${STATIC_MARKETING_PREFIX}/${dedicated ? 'dedicated' : 'shared'}/${marketingLanguage(preference, acceptLanguage)}/${slug}`
    : null;
}
