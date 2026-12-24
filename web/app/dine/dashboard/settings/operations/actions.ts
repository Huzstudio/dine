'use server';
import { getLocale } from '@/lib/i18n/server';
import { validationIssueMessage } from '@/lib/i18n/validation';
import { requirePaid, PlanError } from '@/lib/billing/plans';
import { createHash } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireRestaurant } from '@/lib/restaurants/context';
import { workspaceRequest, json } from '@/lib/api/http';
import { archiveSchema, MAX_TRANSFER_BYTES, transferSummary } from '@/lib/menu/archive';
import { parseCsv, rowsToArchive, type ImportReport } from '@/lib/menu/csv';
import { readXlsx } from '@/lib/menu/xlsx';
import { idSchema } from '@/lib/menu/validation';
import { databaseError, menuMutation, MenuInputError } from '@/lib/menu/mutation-result';
import { type MenuMutationState } from '@/lib/menu/management';
async function analyze(form: FormData) {
  const locale = await getLocale();
  const file = form.get('file');
  if (!(file instanceof File) || !file.size || file.size > MAX_TRANSFER_BYTES)
    throw new MenuInputError('Geçerli, en fazla 2 MB CSV, Excel veya JSON dosyası seçin.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const name = String(form.get('name') ?? '').trim(),
    currency = String(form.get('currency') ?? 'TRY');
  const fileHash = createHash('sha256').update(bytes).digest('hex');
  const hash = createHash('sha256')
    .update(JSON.stringify({ fileHash, name, currency }))
    .digest('hex');
  let report: ImportReport;
  if (file.name.endsWith('.json')) {
    const parsed = archiveSchema.safeParse(JSON.parse(new TextDecoder().decode(bytes)));
    report = parsed.success
      ? { archive: parsed.data, errors: [] }
      : {
          archive: null,
          errors: parsed.error.issues.slice(0, 50).map((issue) => ({
            row: 0,
            message: `${issue.path.join('.')}: ${validationIssueMessage(issue, locale)}`,
          })),
        };
  } else if (file.name.endsWith('.xlsx'))
    report = rowsToArchive(readXlsx(bytes), name, currency, locale);
  else if (file.name.endsWith('.csv'))
    report = rowsToArchive(parseCsv(new TextDecoder().decode(bytes)), name, currency, locale);
  else throw new MenuInputError('CSV, XLSX veya JSON dosyası seçin.');
  return { report, hash };
}
export async function previewImport(form: FormData) {
  const context = await requireRestaurant();
  try {
    requirePaid(context.user.app_metadata);
    const reserved = await context.api.command('reserve_import_preview');
    databaseError(reserved.error);
    const { report, hash } = await analyze(form);
    if (
      report.archive &&
      report.archive.categories.some((c) => c.products.some((p) => p.image_key))
    ) {
      const images = await context.api.command('invalid_transfer_images', {
        payload: report.archive,
      });
      databaseError(images.error);
      const invalid = new Set(images.data ?? []);
      let row = 1;
      for (const category of report.archive.categories)
        for (const product of category.products) {
          row++;
          if (invalid.has(product.image_key))
            report.errors.push({
              row,
              message:
                'Görsel bulunamadı, temizleniyor veya bu restorana ait değil. Yeni bir görsel yükleyin.',
            });
        }
      if (report.errors.length) report.archive = null;
    }
    return {
      hash,
      menuName: report.archive?.menu.name ?? '',
      currency: report.archive?.menu.currency ?? '',
      errors: report.errors.slice(0, 50),
      summary: report.archive ? transferSummary(report.archive) : null,
      rows:
        report.archive?.categories
          .flatMap((c) =>
            c.products.map((p) => ({ category: c.name, name: p.name, price_minor: p.price_minor })),
          )
          .slice(0, 20) ?? [],
      error: '',
    };
  } catch (error) {
    return {
      hash: '',
      menuName: '',
      currency: '',
      errors: [],
      summary: null,
      rows: [],
      error:
        error instanceof MenuInputError || error instanceof PlanError
          ? error.message
          : 'Dosya okunamadı. Dosya yapısını kontrol edin.',
    };
  }
}
export async function importMenu(_previous: MenuMutationState, form: FormData) {
  void _previous;
  return menuMutation(async ({ api, user }) => {
    requirePaid(user.app_metadata);
    if (form.get('confirmed') !== 'yes') throw new MenuInputError('İçe aktarmayı onaylayın.');
    const { report, hash } = await analyze(form);
    if (hash !== form.get('preview_hash') || !report.archive || report.errors.length)
      throw new MenuInputError('Dosya veya alanlar değişmiş. Yeniden önizleyin.');
    const result = await api.command('import_menu_archive', { payload: report.archive });
    databaseError(result.error);
    revalidatePath('/dine/dashboard', 'layout');
    return {
      id: idSchema.parse(result.data),
      success: 'Menü yeni bir taslak olarak içe aktarıldı. Mevcut yayın korunuyor.',
    };
  });
}
export async function createBackup(_previous: MenuMutationState, form: FormData) {
  void _previous;
  return menuMutation(async ({ api }) => {
    const result = await api.command('create_menu_backup', {
      target_menu: idSchema.parse(form.get('menu_id')),
    });
    databaseError(result.error);
    revalidatePath('/dine/dashboard/settings/operations');
    return { success: 'Menü yedeklendi. Gizli ürünler ve seçenekler dahil korundu.' };
  });
}
export async function restoreBackup(_previous: MenuMutationState, form: FormData) {
  void _previous;
  return menuMutation(async ({ api }) => {
    if (form.get('confirmed') !== 'yes') throw new MenuInputError('Kurtarmayı onaylayın.');
    const result = await api.command('restore_menu_backup', {
      backup_id: idSchema.parse(form.get('backup_id')),
    });
    databaseError(result.error);
    revalidatePath('/dine/dashboard', 'layout');
    return {
      id: idSchema.parse(result.data),
      success: 'Yedek ayrı taslak olarak geri yüklendi. Mevcut menünüz ve yayınınız korundu.',
    };
  });
}
export async function cleanAssets(_previous: MenuMutationState, form: FormData) {
  void _previous;
  return menuMutation(async (context, t) => {
    const { api } = context;
    if (form.get('confirmed') !== 'yes') throw new MenuInputError('Görsel temizliğini onaylayın.');
    const result = await api.command('unused_menu_assets', { claim: true });
    databaseError(result.error);
    const files = z
      .array(z.object({ bucket: z.enum(['menu-images', 'restaurant-assets']), path: z.string() }))
      .max(50)
      .parse(result.data);
    const removed = await workspaceRequest<{ count: number }>('/assets/unused/cleanup', {
      method: 'POST',
      ...json({ files }),
    });
    const count = removed.count;
    revalidatePath('/dine/dashboard/settings/operations');
    return {
      success: t(
        '{count} kullanılmayan görsel temizlendi. Taslak, yayın ve yedek görselleri korundu.',
        { count },
      ),
    };
  });
}
