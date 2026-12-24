import { z } from 'zod';
import { experienceSchema } from './experience.ts';
import {
  categoryInputSchema,
  currencySchema,
  idSchema,
  optionGroupInputSchema,
  optionInputSchema,
  productInputSchema,
  type CategoryInput,
  type MenuInput,
  type OptionGroupInput,
  type OptionInput,
  type ProductInput,
} from './validation.ts';

const publicOptionSchema = optionInputSchema
  .pick({ name: true, price_minor: true, is_available: true })
  .strip()
  .extend({ id: idSchema });
const publicGroupSchema = z
  .object({
    name: optionGroupInputSchema.shape.name,
    kind: optionGroupInputSchema.shape.kind,
    min_selections: optionGroupInputSchema.shape.min_selections,
    max_selections: optionGroupInputSchema.shape.max_selections,
    id: idSchema,
    options: z.array(publicOptionSchema),
  })
  .refine((group) => group.min_selections <= group.max_selections);
const publicProductSchema = productInputSchema
  .pick({
    name: true,
    description: true,
    price_minor: true,
    image_key: true,
    ingredients: true,
    allergens: true,
    tags: true,
    is_available: true,
    is_featured: true,
  })
  .strip()
  .extend({ id: idSchema, option_groups: z.array(publicGroupSchema) });
const publicCategorySchema = categoryInputSchema
  .pick({ name: true, description: true })
  .strip()
  .extend({ id: idSchema, products: z.array(publicProductSchema) });

// Explicit allowlist: owner IDs, internal visibility flags and timestamps are never public.
export const menuSnapshotSchema = z.object({
  schema_version: z.literal(1),
  name: z.string().trim().min(1).max(160),
  description: z.string().max(2048),
  currency: currencySchema,
  categories: z.array(publicCategorySchema),
  experience: experienceSchema.optional(),
});
export type MenuSnapshot = z.infer<typeof menuSnapshotSchema>;
type Category = CategoryInput & { id: string };
type Product = ProductInput & { id: string };
type Group = OptionGroupInput & { id: string; product_id: string };
type Option = OptionInput & { id: string; group_id: string };

function ordered<T extends { id: string; sort_order: number }>(items: T[]): T[] {
  return [...items].sort((a, b) => a.sort_order - b.sort_order || a.id.localeCompare(b.id));
}
function indexBy<T>(items: T[], key: (item: T) => string) {
  const index = new Map<string, T[]>();
  for (const item of items) {
    const value = key(item);
    const group = index.get(value) ?? [];
    group.push(item);
    index.set(value, group);
  }
  return index;
}

export function buildMenuSnapshot(
  menu: MenuInput,
  categories: Category[],
  products: Product[],
  groups: Group[],
  options: Option[],
): MenuSnapshot {
  if (!menu.is_active) throw new Error('Pasif menü yayınlanamaz.');
  const productsByCategory = indexBy(ordered(products), (product) => product.category_id);
  const groupsByProduct = indexBy(ordered(groups), (group) => group.product_id);
  const optionsByGroup = indexBy(ordered(options), (option) => option.group_id);
  return menuSnapshotSchema.parse({
    schema_version: 1,
    name: menu.name,
    description: menu.description,
    currency: menu.currency,
    categories: ordered(categories)
      .filter((category) => category.is_visible)
      .map((category) => ({
        ...category,
        products: (productsByCategory.get(category.id) ?? [])
          .filter((product) => product.is_visible)
          .map((product) => ({
            ...product,
            option_groups: (groupsByProduct.get(product.id) ?? []).map((group) => ({
              ...group,
              options: optionsByGroup.get(group.id) ?? [],
            })),
          })),
      })),
  });
}
