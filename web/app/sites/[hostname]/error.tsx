'use client';
import { useSyncExternalStore } from 'react';
import { useLocale } from '@/components/i18n/provider';
import { preferredLocale } from '@/lib/i18n/config';
import { CUSTOMER_LABELS } from '@/lib/menu/customer-experience';
import { Button, Text } from '@/components/ui';
export default function PublicMenuError() {
  const siteLocale = useLocale();
  const fallback = siteLocale === 'ru' ? 'en' : siteLocale;
  const locale = useSyncExternalStore(
    (onChange) => {
      window.addEventListener('languagechange', onChange);
      return () => window.removeEventListener('languagechange', onChange);
    },
    () =>
      preferredLocale(['tr', 'en', 'de', 'ar'] as const, fallback, navigator.languages.join(',')),
    () => fallback,
  );
  const labels = CUSTOMER_LABELS[locale];
  return (
    <main
      className="public-menu-page public-empty"
      role="alert"
      lang={locale}
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
    >
      <Text as="h1" variant="heading">
        {labels.loadError}
      </Text>
      <p>{labels.tryLater}</p>
      <Button onClick={() => window.location.reload()}>{labels.retry}</Button>
    </main>
  );
}
