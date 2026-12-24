import { headers } from 'next/headers';
import { preferredLocale } from '@/lib/i18n/config';
import { CUSTOMER_LABELS } from '@/lib/menu/customer-experience';
export default async function Loading() {
  const locale = preferredLocale(
    ['tr', 'en', 'de', 'ar'] as const,
    'en',
    (await headers()).get('accept-language'),
  );
  const labels = CUSTOMER_LABELS[locale];
  return (
    <main
      className="public-menu-page public-loading"
      role="status"
      aria-label={labels.loading}
      lang={locale}
      dir={locale === 'ar' ? 'rtl' : 'ltr'}
    >
      <div className="public-skeleton public-skeleton-cover" />
      <div className="public-skeleton" />
      <div className="public-skeleton" />
      <p>{labels.loading}</p>
    </main>
  );
}
