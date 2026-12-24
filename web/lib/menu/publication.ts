import { translator } from '../i18n/translate.ts';
import type { Locale } from '../i18n/config.ts';
import { z } from 'zod';
import { menuSnapshotSchema } from './snapshot.ts';
import { idSchema, MAX_SELECTIONS } from './validation.ts';
import { expectedStampSchema, MAX_OPTION_GROUPS } from './management.ts';

export const publicationSchema = z.object({
  is_published: z.boolean(),
  is_default: z.boolean(),
  published_at: expectedStampSchema,
  revision: z.number().int().positive(),
  version: z.number().int().positive(),
  source_token: z.string().nullable(),
});
export type Publication = z.infer<typeof publicationSchema>;
export const sourceTokenSchema = z.string().regex(/^[a-f0-9]{32}$/);
export const publicationActionSchema = z.object({
  menu_id: idSchema,
  operation: z.enum(['publish', 'unpublish', 'default', 'activate']),
  source_token: sourceTokenSchema,
  revision: z.number().int().min(0).max(2_147_483_647),
});
const draftSchema = z.object({
  is_active: z.boolean(),
  source_token: sourceTokenSchema,
  snapshot: z.unknown(),
  publication: publicationSchema.nullable(),
});
export function publicationChecks(value: unknown, active: boolean, locale: Locale = 'tr') {
  const t = translator(locale);
  const parsed = menuSnapshotSchema.safeParse(value);
  const issues: string[] = [];
  if (!active) issues.push(t('Pasif menü yayınlanamaz. Önce menüyü etkinleştirin.'));
  if (!parsed.success)
    return {
      snapshot: null,
      issues: [...issues, t('Menü alanlarının adlarını ve uzunluk sınırlarını kontrol edin.')],
    };
  const snapshot = parsed.data;
  const products = snapshot.categories.flatMap((category) => category.products);
  if (!products.length) issues.push(t('En az bir görünür kategoriye görünür ürün ekleyin.'));
  for (const product of products) {
    if (product.option_groups.length > MAX_OPTION_GROUPS)
      issues.push(t('{product}: en fazla 20 seçenek grubu kullanın.', { product: product.name }));
    for (const group of product.option_groups) {
      if (
        !group.options.length ||
        group.options.length > MAX_SELECTIONS ||
        group.min_selections > group.options.length ||
        (product.is_available &&
          group.min_selections > group.options.filter((option) => option.is_available).length) ||
        (group.kind === 'portion' && group.max_selections !== 1)
      )
        issues.push(
          t('{product} / {group}: seçenekleri ve seçim sınırlarını kontrol edin.', {
            product: product.name,
            group: group.name,
          }),
        );
    }
  }
  return { snapshot, issues };
}
export function parseMenuDraft(value: unknown, locale: Locale = 'tr') {
  const data = draftSchema.parse(value);
  return { ...data, ...publicationChecks(data.snapshot, data.is_active, locale) };
}
export type MenuDraft = ReturnType<typeof parseMenuDraft>;
export { hasUnpublishedChanges, publicationDate } from './publication-display.ts';
