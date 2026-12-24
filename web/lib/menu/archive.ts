import { z } from 'zod';
import { categoryInputSchema, idSchema, menuInputSchema, optionInputSchema } from './validation.ts';
import { saveProductSchema, productOptionGroupSchema } from './management.ts';
import { experienceSchema } from './experience.ts';
const option = optionInputSchema.omit({ sort_order: true }).extend({ id: idSchema.optional() });
const group = productOptionGroupSchema.safeExtend({
  id: idSchema.optional(),
  options: z.array(option).min(1).max(30),
});
const product = saveProductSchema
  .omit({ category_id: true })
  .extend({ id: idSchema.optional(), option_groups: z.array(group).max(20) });
const category = categoryInputSchema
  .omit({ sort_order: true })
  .extend({ id: idSchema.optional(), products: z.array(product).max(2000) });
export const archiveSchema = z
  .strictObject({
    format: z.literal(1),
    menu: menuInputSchema.omit({ is_active: true, sort_order: true }).extend({
      id: idSchema.optional(),
      experience: experienceSchema.default(() => experienceSchema.parse({})),
    }),
    categories: z.array(category).max(200),
  })
  .refine((v) => v.categories.reduce((sum, c) => sum + c.products.length, 0) <= 2000, {
    message: 'En fazla 2.000 ürün aktarılabilir.',
  });
export type MenuArchive = z.infer<typeof archiveSchema>;
export const MAX_TRANSFER_BYTES = 2 * 1024 * 1024;
export function transferSummary(value: MenuArchive) {
  return {
    categories: value.categories.length,
    products: value.categories.reduce((sum, c) => sum + c.products.length, 0),
    groups: value.categories
      .flatMap((c) => c.products)
      .reduce((sum, p) => sum + p.option_groups.length, 0),
  };
}
