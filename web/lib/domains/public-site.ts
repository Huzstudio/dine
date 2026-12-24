import 'server-only';
import { cache } from 'react';
import { request } from '@/lib/api/http';
import { businessInformationSchema } from '@/lib/auth/business-information';
import { customDomainSchema } from './validation';
import { publicAddressPolicy } from './address-policy';
import { platformLabel } from './host';
export const publicRestaurant = cache(async (hostname: string) => {
  const addresses = publicAddressPolicy(process.env);
  if (
    !platformLabel(hostname, addresses.local, addresses.hostname, addresses.overrides) &&
    !customDomainSchema.safeParse(hostname).success
  )
    return null;
  try {
    const value = await request<{
      business?: unknown;
      published_business?: unknown;
      restaurant_id: string;
      owner_id: string;
      paid: boolean;
      account_active?: boolean;
    }>('/dine/v1/public/sites/' + encodeURIComponent(hostname), {}, '');
    if (value.account_active === false) return null;
    const business = businessInformationSchema.parse(value.business ?? value.published_business);
    return {
      paid: value.paid,
      business: value.paid
        ? business
        : {
            ...business,
            social_links: business.social_links.slice(0, 1),
            opening_hours: [],
            special_closures: [],
          },
      restaurantId: value.restaurant_id,
      ownerId: value.owner_id,
    };
  } catch (error) {
    if ((error as { status?: number }).status === 404) return null;
    throw error;
  }
});
export async function publicBusiness(hostname: string) {
  return (await publicRestaurant(hostname))?.business ?? null;
}
