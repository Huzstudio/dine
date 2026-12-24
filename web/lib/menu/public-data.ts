import 'server-only';
import { request } from '@/lib/api/http';
import { freeExperience } from '@/lib/billing/plans';
import { DEFAULT_EXPERIENCE, menuIsScheduled } from './experience';
import { menuSnapshotSchema } from './snapshot';
import { productImageKey, type PublishedMenu } from './public';
export async function publishedMenus(
  restaurantId: string,
  menuId?: string,
  paid = false,
): Promise<PublishedMenu[]> {
  const rows = await request<PublishedMenu[]>(
    '/dine/v1/public/restaurants/' +
      encodeURIComponent(restaurantId) +
      '/menus' +
      (menuId ? '?menuId=' + encodeURIComponent(menuId) : ''),
    {},
    '',
  );
  return rows.flatMap((row) => {
    const snapshot = menuSnapshotSchema.parse(row.snapshot);
    if (!paid) snapshot.experience = freeExperience(snapshot.experience ?? DEFAULT_EXPERIENCE);
    return menuIsScheduled(snapshot.experience ?? DEFAULT_EXPERIENCE)
      ? [{ id: row.id, snapshot }]
      : [];
  });
}
export async function hasPublishedMenu(restaurantId: string) {
  return (await publishedMenus(restaurantId)).length > 0;
}
export async function publishedProductImageKey(
  restaurantId: string,
  menuId: string,
  productId: string,
  paid: boolean,
) {
  const menu = (await publishedMenus(restaurantId, menuId, paid))[0];
  return menu ? productImageKey(menu.snapshot, productId) : null;
}
