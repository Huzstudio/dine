import 'server-only';
import { publicAddressPolicy, publicMenuDestination } from '@/lib/domains/address-policy';
import { request } from '@/lib/api/http';
import { requireRestaurant, type RestaurantContext } from '@/lib/restaurants/context';
import { stableQrOrigin } from './options';
import { qrIdentitySchema } from './identity';
import type { BusinessInformation } from '@/lib/auth/business-information';
export async function resolveQrRestaurant(identity: string) {
  if (!qrIdentitySchema.safeParse(identity).success) return null;
  try {
    const value = await request<{
      destination: string;
      business: BusinessInformation;
      owner_id: string;
      paid: boolean;
    }>('/dine/v1/public/qr/' + encodeURIComponent(identity), {}, '');
    return {
      ...value,
      destination: publicMenuDestination(value.destination, publicAddressPolicy(process.env)),
      ownerId: value.owner_id,
    };
  } catch (error) {
    if ((error as { status?: number }).status === 404) return null;
    throw error;
  }
}
export async function ownedQr(context?: RestaurantContext) {
  const { restaurant } = context ?? (await requireRestaurant());
  return {
    link: `${stableQrOrigin(process.env.QR_PUBLIC_ORIGIN)}/q/${restaurant.qr_id}`,
    active: await resolveQrRestaurant(restaurant.qr_id),
  };
}
