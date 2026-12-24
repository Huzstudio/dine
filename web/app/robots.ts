import { publicSiteOrigin } from '@/lib/site/origin';
import type { MetadataRoute } from 'next';
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/dine',
      disallow: [
        '/dine/dashboard/',
        '/dine/onboarding/',
        '/dine/auth/',
        '/dine/api/',
        '/dine/preview/',
        '/dine/q/',
        '/sites/',
      ],
    },
    sitemap: `${publicSiteOrigin()}/sitemap.xml`,
  };
}
