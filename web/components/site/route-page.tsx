import { publicSiteOrigin } from '@/lib/site/origin';
import type { Locale } from '@/lib/i18n/config';
import { translator } from '@/lib/i18n/translate';
import { getLocale, getTranslations } from '@/lib/i18n/server';
import type { Metadata } from 'next';
import { PUBLIC_PAGES, type PublicPage } from '@/lib/site/routes';
import { SiteChrome } from './site-chrome';
import { SiteShell } from './site-shell';
import { PublicPageContent } from './site-pages';
export async function publicMetadata(slug: PublicPage, locale?: Locale): Promise<Metadata> {
  const t = locale ? translator(locale) : await getTranslations();
  const page = PUBLIC_PAGES[slug];
  return {
    metadataBase: new URL(publicSiteOrigin()),
    title: `${t(page.title)} — Dine`,
    description: t(page.description),
    alternates: { canonical: `/${slug}` },
    openGraph: {
      title: `${t(page.title)} — Dine`,
      description: t(page.description),
      type: 'website',
      locale: t.locale === 'tr' ? 'tr_TR' : t.locale === 'ru' ? 'ru_RU' : 'en_US',
    },
  };
}
export async function MarketingPage({
  slug,
  locale: selectedLocale,
  guest = false,
}: {
  slug: PublicPage;
  locale?: Locale;
  guest?: boolean;
}) {
  const locale = selectedLocale ?? (await getLocale());
  return (
    <SiteShell active={slug} chrome={<SiteChrome active={slug} locale={locale} guest={guest} />}>
      <PublicPageContent slug={slug} locale={locale} guest={guest} />
    </SiteShell>
  );
}
