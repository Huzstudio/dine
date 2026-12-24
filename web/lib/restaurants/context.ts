import 'server-only';
import { cache } from 'react';
import { requireOnboardedUser } from '@/lib/auth/session';
import { readWorkspace } from '@/lib/api/workspace';
import { api } from '@/lib/api/commands';
export const requireRestaurant = cache(async () => {
  const user = await requireOnboardedUser();
  const workspace = await readWorkspace();
  if (!workspace.restaurant?.id)
    throw new Error('Restoran hesabı alınamadı. Lütfen tekrar deneyin.');
  return {
    user,
    restaurant: { ...workspace.restaurant, owner_id: workspace.restaurant.organization_id },
    api,
  };
});
export type RestaurantContext = Awaited<ReturnType<typeof requireRestaurant>>;
