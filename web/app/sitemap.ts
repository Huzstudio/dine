import { publicSiteOrigin } from '@/lib/site/origin';
import type { MetadataRoute } from 'next';
import { PUBLIC_PAGES } from '@/lib/site/routes';
const origin = publicSiteOrigin();
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: origin, changeFrequency: 'monthly', priority: 1 },
    ...Object.keys(PUBLIC_PAGES).map((slug) => ({
      url: `${origin}/${slug}`,
      changeFrequency: 'monthly' as const,
      priority: ['features', 'pricing', 'templates'].includes(slug) ? 0.8 : 0.5,
    })),
  ];
}
