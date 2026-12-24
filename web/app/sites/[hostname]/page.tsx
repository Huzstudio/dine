import { MenuVisitRecorder } from '@/components/public-menu/visit-recorder';
import { LiveMenuRefresh } from '@/components/public-menu/live-refresh';
import { MenuSkipLink } from '@/components/public-menu/language-context';
import { isCatalogTemplate } from '@/lib/menu/templates';
import type { Metadata } from 'next';
import { faviconVersion } from '@/lib/storage/favicon';
import { notFound } from 'next/navigation';
import { publicRestaurant } from '@/lib/domains/public-site';
import { customerMenu } from '@/lib/menu/public';
import { publishedMenus } from '@/lib/menu/public-data';
import { RestaurantHeader, RestaurantInformation } from '@/components/public-menu/restaurant';
import { PublicMenuShell } from '@/components/public-menu/shell';
import { MenuBrowser } from '@/components/public-menu/menu-browser';
export const dynamic = 'force-dynamic';
export async function generateMetadata({
  params,
}: {
  params: Promise<{ hostname: string }>;
}): Promise<Metadata> {
  const restaurant = await publicRestaurant((await params).hostname);
  if (!restaurant) return { title: '404', robots: { index: false, follow: false } };
  return {
    title: { absolute: restaurant.business.company_name },
    description: restaurant.business.company_description,
    icons: restaurant.business.logo_key
      ? {
          icon: [
            {
              url: `/media/favicon.ico?v=${faviconVersion(restaurant.business.logo_key)}`,
              type: 'image/x-icon',
            },
          ],
          shortcut: `/media/favicon.ico?v=${faviconVersion(restaurant.business.logo_key)}`,
        }
      : undefined,
  };
}

export default async function PublicSite({ params }: { params: Promise<{ hostname: string }> }) {
  const restaurant = await publicRestaurant((await params).hostname);
  if (!restaurant) notFound();
  const menus = restaurant.restaurantId
    ? await publishedMenus(restaurant.restaurantId, undefined, restaurant.paid)
    : [];
  // Storage references stay on the server; visitors receive only authorized, relative media URLs.
  const safeMenus = menus.map(customerMenu);
  return (
    <PublicMenuShell experience={safeMenus[0]?.snapshot.experience}>
      {safeMenus[0] && <MenuVisitRecorder menuId={safeMenus[0].id} />}
      <LiveMenuRefresh />
      <MenuSkipLink />
      {safeMenus[0]?.snapshot.experience?.template !== 'bahce' &&
        !isCatalogTemplate(safeMenus[0]?.snapshot.experience?.template ?? 'classic') && (
          <RestaurantHeader business={restaurant.business} />
        )}
      <MenuBrowser
        bahceFooter={<RestaurantInformation business={restaurant.business} template="bahce" />}
        branding={{
          name: restaurant.business.company_name,
          address: restaurant.business.company_address,
          hours: restaurant.business.working_hours,
          title: restaurant.business.company_title,
          description: restaurant.business.company_description,
          hasLogo: Boolean(restaurant.business.logo_key),
          hasCover: Boolean(restaurant.business.cover_key),
        }}
        menus={safeMenus}
        at={new Date().toISOString()}
      />
      {safeMenus[0]?.snapshot.experience?.template !== 'bahce' && (
        <RestaurantInformation
          business={restaurant.business}
          template={safeMenus[0]?.snapshot.experience?.template}
        />
      )}
    </PublicMenuShell>
  );
}
