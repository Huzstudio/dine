import { publicSiteOrigin } from '@/lib/site/origin';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DineHome, homeMetadata } from '@/components/site/home-page';
import { MarketingPage, publicMetadata } from '@/components/site/route-page';
import { isPublicPage } from '@/lib/site/routes';
import {
  marketingLanguages,
  marketingSlugs,
  marketingLocale,
  marketingPreference,
} from '@/lib/site/static-marketing';

type Props = {
  params: Promise<{ mount: string; language: string; slug: string }>;
};
// Fail the build if a personalized request API leaks into this tree.
export const dynamic = 'error';
export const dynamicParams = false;
export function generateStaticParams() {
  return (['dedicated', 'shared'] as const).flatMap((mount) =>
    marketingLanguages.flatMap((language) =>
      marketingSlugs.map((slug) => ({ mount, language, slug })),
    ),
  );
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { language, slug } = await params;
  const locale = marketingLocale(language);
  const page =
    slug === 'home'
      ? await homeMetadata(locale)
      : isPublicPage(slug)
        ? await publicMetadata(slug, locale)
        : {};
  return {
    ...page,
    metadataBase: new URL(publicSiteOrigin()),
    alternates: { canonical: slug === 'home' ? '/' : `/${slug}` },
    icons: {
      icon: [
        {
          url: '/dine/brand/dine-logo-symbol-black.svg?v=7fe915f29b',
          type: 'image/svg+xml',
          media: '(prefers-color-scheme: light)',
        },
        {
          url: '/dine/brand/dine-logo-symbol-white.svg?v=265e532477',
          type: 'image/svg+xml',
          media: '(prefers-color-scheme: dark)',
        },
      ],
    },
  };
}
export default async function Page({ params }: Props) {
  const { language, slug } = await params;
  const locale = marketingLocale(language);
  if (slug === 'home')
    return <DineHome guest locale={locale} preference={marketingPreference(language)} />;
  if (!isPublicPage(slug)) notFound();
  return <MarketingPage guest locale={locale} slug={slug} />;
}
