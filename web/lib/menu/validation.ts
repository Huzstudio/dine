import { z } from 'zod';
import { STORAGE_UUID_PATTERN } from '../storage/asset-reference.ts';

export const MAX_PRICE_MINOR = 999_999_999;
export const MAX_SELECTIONS = 30;
export const PRODUCT_TAGS = ['vegan', 'vegetarian', 'spicy', 'gluten_free'] as const;
export const idSchema = z.uuid();
const nameSchema = z.string().trim().min(1).max(160);
const descriptionSchema = z.string().max(2048);
const sortOrderSchema = z.number().int().min(0).max(2_147_483_647);
export const priceMinorSchema = z.number().int().min(0).max(MAX_PRICE_MINOR);
export const currencySchema = z.string().regex(/^[A-Z]{3}$/);
export const productImageKeySchema = z.union([
  z.literal(''),
  z
    .string()
    .regex(new RegExp(`^dine/${STORAGE_UUID_PATTERN}/product/${STORAGE_UUID_PATTERN}\\.webp$`)),
]);

// Identity, tenant and timestamps never come from a writable form contract.
export const menuInputSchema = z.strictObject({
  name: nameSchema,
  description: descriptionSchema.default(''),
  currency: currencySchema.default('TRY'),
  is_active: z.boolean().default(true),
  sort_order: sortOrderSchema.default(0),
});
export const categoryInputSchema = z.strictObject({
  name: nameSchema,
  description: descriptionSchema.default(''),
  is_visible: z.boolean().default(true),
  sort_order: sortOrderSchema.default(0),
});
export const productInputSchema = z.strictObject({
  category_id: idSchema,
  name: nameSchema,
  description: descriptionSchema.default(''),
  price_minor: priceMinorSchema,
  image_key: productImageKeySchema.default(''),
  ingredients: descriptionSchema.default(''),
  allergens: z.array(z.string().trim().min(1).max(80)).max(30).default([]),
  tags: z.array(z.enum(PRODUCT_TAGS)).max(PRODUCT_TAGS.length).default([]),
  is_visible: z.boolean().default(true),
  is_available: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  sort_order: sortOrderSchema.default(0),
});
export const optionGroupInputSchema = z
  .strictObject({
    name: nameSchema,
    kind: z.enum(['portion', 'addon']),
    min_selections: z.number().int().min(0).max(MAX_SELECTIONS).default(0),
    max_selections: z.number().int().min(1).max(MAX_SELECTIONS).default(1),
    sort_order: sortOrderSchema.default(0),
  })
  .refine((group) => group.min_selections <= group.max_selections, {
    message: 'Minimum seçim sayısı maksimum seçim sayısından büyük olamaz.',
    path: ['min_selections'],
  });
export const optionInputSchema = z.strictObject({
  name: nameSchema,
  price_minor: priceMinorSchema,
  is_available: z.boolean().default(true),
  sort_order: sortOrderSchema.default(0),
});

export type MenuInput = z.infer<typeof menuInputSchema>;
export type CategoryInput = z.infer<typeof categoryInputSchema>;
export type ProductInput = z.infer<typeof productInputSchema>;
export type OptionGroupInput = z.infer<typeof optionGroupInputSchema>;
export type OptionInput = z.infer<typeof optionInputSchema>;
