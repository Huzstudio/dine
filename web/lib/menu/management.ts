import { z } from 'zod';
import {
  MAX_PRICE_MINOR,
  categoryInputSchema,
  idSchema,
  menuInputSchema,
  optionGroupInputSchema,
  optionInputSchema,
  productInputSchema,
} from './validation.ts';

export const MENU_PAGE_SIZE = 20;
export const CATEGORY_PAGE_SIZE = 20;
export const PRODUCT_PAGE_SIZE = 20;
export const MAX_BULK_PRODUCTS = 100;
export const MAX_OPTION_GROUPS = 20;
export const COMMON_CURRENCIES = [
  { value: 'TRY', label: 'Türk lirası (TRY)' },
  { value: 'EUR', label: 'Euro (EUR)' },
  { value: 'USD', label: 'ABD doları (USD)' },
  { value: 'GBP', label: 'İngiliz sterlini (GBP)' },
] as const;
export const PRODUCT_TAG_LABELS = {
  vegan: 'Vegan',
  vegetarian: 'Vejetaryen',
  spicy: 'Acılı',
  gluten_free: 'Glutensiz',
} as const;

// Parse decimal text with integer arithmetic; do not multiply floating-point currency.
export function decimalToMinor(value: string): number {
  const match = /^(\d{1,9})(?:[.,](\d{1,2}))?$/.exec(value.trim());
  if (!match) throw new Error('Geçerli bir fiyat girin; en fazla iki ondalık basamak kullanın.');
  const minor = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  if (minor > MAX_PRICE_MINOR) throw new Error('Fiyat izin verilen sınırı aşıyor.');
  return minor;
}
export function percentageToBasisPoints(value: string): number {
  const text = value.trim();
  const negative = text.startsWith('-');
  const result = decimalToMinor(text.replace(/^[+-]/, '')) * (negative ? -1 : 1);
  if (result < -10000 || result > 100000)
    throw new Error('Yüzde değişimi -100 ile 1000 arasında olmalıdır.');
  return result;
}
export function minorToDecimal(value: number): string {
  return `${Math.floor(value / 100)}.${String(value % 100).padStart(2, '0')}`;
}
export function formatPrice(value: number, currency: string, locale = 'tr-TR'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value / 100);
}
export function pageNumber(value: string | string[] | undefined): number {
  if (typeof value !== 'string' || !/^\d{1,6}$/.test(value)) return 1;
  return Math.max(1, Number(value));
}

export const expectedStampSchema = z.iso.datetime({ offset: true });
export const saveMenuSchema = menuInputSchema.omit({ sort_order: true });
export const saveCategorySchema = categoryInputSchema.omit({ sort_order: true });
export const productOptionGroupSchema = optionGroupInputSchema
  .safeExtend({
    options: z
      .array(optionInputSchema.omit({ sort_order: true }))
      .min(1)
      .max(30),
  })
  .refine((group) => group.min_selections <= group.options.length, {
    message: 'Minimum seçim sayısı seçenek sayısını aşamaz.',
  })
  .refine((group) => group.kind !== 'portion' || group.max_selections === 1, {
    message: 'Porsiyon gruplarında tek seçenek seçilir.',
  });
export const saveProductSchema = productInputSchema.omit({ sort_order: true }).extend({
  option_groups: z.array(productOptionGroupSchema).max(MAX_OPTION_GROUPS).default([]),
});
export const idListSchema = z
  .array(idSchema)
  .min(1)
  .max(MAX_BULK_PRODUCTS)
  .refine((ids) => new Set(ids).size === ids.length, {
    message: 'Aynı kayıt birden fazla kez seçilemez.',
  });
export const reorderSchema = z
  .strictObject({
    menu_id: idSchema,
    kind: z.enum(['category', 'product']),
    category_id: idSchema.optional(),
    ids: idListSchema,
    original_ids: idListSchema,
  })
  .refine((input) => input.kind === 'category' || Boolean(input.category_id), {
    message: 'Ürün kategorisi eksik.',
  });
export const bulkUpdateSchema = z
  .strictObject({
    menu_id: idSchema,
    ids: idListSchema,
    price_mode: z.enum(['none', 'set', 'percent']),
    price_value: z.number().int(),
    visible: z.boolean().optional(),
  })
  .refine((input) => input.price_mode !== 'none' || input.visible !== undefined, {
    message: 'En az bir güncelleme seçin.',
  })
  .refine(
    (input) =>
      input.price_mode !== 'set' ||
      (input.price_value >= 0 && input.price_value <= MAX_PRICE_MINOR),
    { message: 'Fiyat sınırını kontrol edin.' },
  )
  .refine(
    (input) =>
      input.price_mode !== 'percent' ||
      (input.price_value >= -10000 && input.price_value <= 100000),
    { message: 'Yüzde sınırını kontrol edin.' },
  );

export type SaveProduct = z.infer<typeof saveProductSchema>;
export type ProductOptionGroup = z.infer<typeof productOptionGroupSchema>;
export type MenuMutationState = {
  error?: string;
  success?: string;
  id?: string;
  fields?: Record<string, string>;
};
export type MenuMutationAction = (
  previous: MenuMutationState,
  form: FormData,
) => Promise<MenuMutationState>;
