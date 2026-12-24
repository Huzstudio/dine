import 'server-only';
import { workspaceRequest } from '@/lib/api/http';
import type { RestaurantContext } from '@/lib/restaurants/context';
import { idSchema } from './validation';
import { CATEGORY_PAGE_SIZE, MENU_PAGE_SIZE, PRODUCT_PAGE_SIZE } from './management';
import type { Category, Menu, OptionGroup, PageResult, Product } from './types';
import type { MenuListFilters } from './list-filters';
const filtersDefault = { query: '', status: 'all' } as const;
function query(page: number, pageSize: number, filters: MenuListFilters) {
  return new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    query: filters.query,
    status: filters.status,
  }).toString();
}
async function owned<T>(path: string, id: string): Promise<T | null> {
  if (!idSchema.safeParse(id).success) return null;
  try {
    return await workspaceRequest<T>(path);
  } catch (error) {
    if ((error as { status?: number }).status === 404) return null;
    throw error;
  }
}
export async function menuPage(
  _context: RestaurantContext,
  page: number,
  filters: MenuListFilters = filtersDefault,
) {
  void _context;
  const value = await workspaceRequest<PageResult<Menu> & { page_size?: number }>(
    '/menus?' + query(page, MENU_PAGE_SIZE, filters),
  );
  return { ...value, pageSize: value.page_size ?? value.pageSize };
}
export async function ownedMenu(_context: RestaurantContext, id: string) {
  void _context;
  return owned<Menu>('/menus/' + encodeURIComponent(id), id);
}
export async function categoryPage(
  _context: RestaurantContext,
  menuId: string,
  page: number,
  filters: MenuListFilters = filtersDefault,
) {
  void _context;
  return paged<Category>(
    '/menus/' +
      encodeURIComponent(menuId) +
      '/categories?' +
      query(page, CATEGORY_PAGE_SIZE, filters),
  );
}
export async function ownedCategory(_context: RestaurantContext, menuId: string, id: string) {
  void _context;
  return owned<Category>(
    '/menus/' + encodeURIComponent(menuId) + '/categories/' + encodeURIComponent(id),
    id,
  );
}
export async function productPage(
  _context: RestaurantContext,
  menuId: string,
  categoryId: string,
  page: number,
  filters: MenuListFilters = filtersDefault,
) {
  void _context;
  return paged<Product>(
    '/menus/' +
      encodeURIComponent(menuId) +
      '/products?categoryId=' +
      encodeURIComponent(categoryId) +
      '&' +
      query(page, PRODUCT_PAGE_SIZE, filters),
  );
}
export async function ownedProduct(_context: RestaurantContext, menuId: string, id: string) {
  void _context;
  return owned<Product>(
    '/menus/' + encodeURIComponent(menuId) + '/products/' + encodeURIComponent(id),
    id,
  );
}
export async function productOptions(_context: RestaurantContext, productId: string) {
  void _context;
  return workspaceRequest<OptionGroup[]>('/products/' + encodeURIComponent(productId) + '/options');
}

async function paged<T>(path: string): Promise<PageResult<T>> {
  const value = await workspaceRequest<PageResult<T> & { page_size?: number }>(path);
  return { ...value, pageSize: value.page_size ?? value.pageSize };
}
