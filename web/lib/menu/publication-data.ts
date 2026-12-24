import 'server-only';
import { getLocale } from '@/lib/i18n/server';
import { workspaceRequest } from '@/lib/api/http';
import type { RestaurantContext } from '@/lib/restaurants/context';
import { idSchema } from './validation';
import { parseMenuDraft, publicationSchema, type Publication } from './publication';
import { ownedProduct, ownedCategory } from './data';
export async function ownedMenuDraft(_context: RestaurantContext, menuId: string) {
  void _context;
  if (!idSchema.safeParse(menuId).success) return null;
  try {
    return parseMenuDraft(await workspaceRequest('/menus/' + menuId + '/draft'), await getLocale());
  } catch (error) {
    if ((error as { status?: number }).status === 404) return null;
    throw error;
  }
}
export async function menuPublications(_context: RestaurantContext, menuIds: string[]) {
  void _context;
  if (!menuIds.length) return new Map<string, Publication>();
  const rows = await workspaceRequest<(Publication & { menu_id: string })[]>(
    '/publications?menuIds=' + encodeURIComponent(menuIds.join(',')),
  );
  return new Map(rows.map((row) => [row.menu_id, publicationSchema.parse(row)]));
}
export async function previewProductImageKey(
  context: RestaurantContext,
  menuId: string,
  productId: string,
) {
  const product = await ownedProduct(context, menuId, productId);
  if (!product?.is_visible) return null;
  const category = await ownedCategory(context, menuId, product.category_id);
  return category?.is_visible ? product.image_key || null : null;
}
