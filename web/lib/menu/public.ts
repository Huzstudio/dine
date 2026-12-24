import type { MenuSnapshot } from './snapshot.ts';
import { idSchema, PRODUCT_TAGS } from './validation.ts';

export type PublishedMenu = { id: string; snapshot: MenuSnapshot };
export type PublicProduct = MenuSnapshot['categories'][number]['products'][number];
type PublicCategory = MenuSnapshot['categories'][number];
export type CustomerProduct = Omit<PublicProduct, 'image_key'> & {
  has_image: boolean;
  original_price_minor?: number;
  campaign_label?: string;
};
export type CustomerMenu = {
  id: string;
  snapshot: Omit<MenuSnapshot, 'categories'> & {
    categories: (Omit<PublicCategory, 'products'> & { products: CustomerProduct[] })[];
  };
};
export function customerMenu(menu: PublishedMenu): CustomerMenu {
  return {
    ...menu,
    snapshot: {
      ...menu.snapshot,
      categories: menu.snapshot.categories.map((category) => ({
        ...category,
        products: category.products.map(({ image_key, ...product }) => ({
          ...product,
          has_image: Boolean(image_key),
        })),
      })),
    },
  };
}
export type ProductTag = (typeof PRODUCT_TAGS)[number];
export const PUBLIC_PAGE_SIZE = 24;
export const PUBLIC_IMAGE_WIDTHS = [320, 640, 1280] as const;
export function searchText(value: string): string {
  return value
    .toLocaleLowerCase('tr-TR')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ı/g, 'i');
}
export function filterCategories<
  Product extends Pick<PublicProduct, 'name' | 'description' | 'ingredients' | 'tags'>,
>(
  menu: { categories: (Omit<PublicCategory, 'products'> & { products: Product[] })[] },
  search: string,
  tags: ProductTag[],
) {
  const terms = searchText(search.trim()).split(/\s+/).filter(Boolean);
  return menu.categories
    .map((category) => ({
      ...category,
      products: category.products.filter((product) => {
        const text = searchText(
          `${category.name} ${product.name} ${product.description} ${product.ingredients}`,
        );
        return (
          terms.every((term) => text.includes(term)) &&
          tags.every((tag) => product.tags.includes(tag))
        );
      }),
    }))
    .filter((category) => category.products.length > 0);
}
export function publicMediaPath(asset: string[]): boolean {
  return (
    (asset.length === 1 && ['logo', 'cover'].includes(asset[0])) ||
    (asset.length === 3 &&
      asset[0] === 'product' &&
      idSchema.safeParse(asset[1]).success &&
      idSchema.safeParse(asset[2]).success)
  );
}
export function publicMediaWidth(value: string | null): number | null {
  if (value === null) return 640;
  const width = Number(value);
  return PUBLIC_IMAGE_WIDTHS.some((allowed) => allowed === width) && String(width) === value
    ? width
    : null;
}
export function productImageKey(menu: MenuSnapshot, productId: string): string | null {
  for (const category of menu.categories) {
    const product = category.products.find((item) => item.id === productId);
    if (product) return product.image_key || null;
  }
  return null;
}
