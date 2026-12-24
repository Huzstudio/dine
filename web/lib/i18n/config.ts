import { resolveLocale as sharedResolveLocale, isLocale } from '@huzstudio/i18n';
export { locales, defaultLocale, isLocale, preferredLocale, browserLocale } from '@huzstudio/i18n';
export type { Locale } from '@huzstudio/i18n';
export const localeCookie = 'dine_locale';
export const localeOptions = [
  { value: 'auto', label: 'Otomatik (IP ülkesi, ardından tarayıcı dili)' },
  { value: 'tr', label: 'Türkçe' },
  { value: 'en', label: 'English' },
  { value: 'ru', label: 'Русский' },
] as const;
// Visitor cookies apply only when there is no authenticated account preference.
export function resolveLocale(
  account: unknown,
  cookie: unknown,
  acceptLanguage: string | null,
  country: string | null = null,
) {
  return sharedResolveLocale(
    account === 'auto' || isLocale(account) ? account : cookie,
    country,
    acceptLanguage,
  );
}
