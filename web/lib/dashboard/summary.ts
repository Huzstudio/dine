import 'server-only';
import { cache } from 'react';
import { workspaceRequest } from '@/lib/api/http';
import { requireRestaurant } from '@/lib/restaurants/context';
import { registration } from '@/lib/domains/registry';
import { customDomainAccess } from '@/lib/billing/plans';
import { publicAddressPolicy } from '@/lib/domains/address-policy';
import { qrDestination } from '@/lib/qr/destination';
import { stableQrOrigin } from '@/lib/qr/options';
export const dashboardSummary = cache(async () => {
  const context = await requireRestaurant();
  const [counts, domain] = await Promise.all([
    workspaceRequest<{
      menus: number;
      categories: number;
      products: number;
      published: number;
      latest: string | null;
      menu_ready: boolean;
    }>('/summary'),
    registration(context.user.id),
  ]);
  const destination = qrDestination(
    domain &&
      !(
        domain.custom_domain_allowed ??
        customDomainAccess(context.user.app_metadata, domain.custom_domain)
      )
      ? { ...domain, custom_domain: null }
      : domain,
    publicAddressPolicy(process.env).origin,
    publicAddressPolicy(process.env).overrides,
  );
  return {
    user: context.user,
    ...counts,
    destination,
    domainReady: Boolean(destination),
    menuReady: counts.menu_ready,
    ready: Boolean(destination && counts.published),
    link: `${stableQrOrigin(process.env.QR_PUBLIC_ORIGIN)}/q/${context.restaurant.qr_id}`,
  };
});
export type DashboardSummary = Awaited<ReturnType<typeof dashboardSummary>>;
