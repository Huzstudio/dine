import 'server-only';
import { getTranslations } from '@/lib/i18n/server';
import { PlanError } from '@/lib/billing/plans';
import { ZodError } from 'zod';
import { requireRestaurant, type RestaurantContext } from '@/lib/restaurants/context';
import type { MenuMutationState } from './management';

export class MenuInputError extends Error {
  constructor(message: string, readonlyField?: string) {
    super(message);
    this.field = readonlyField;
  }
  readonly field?: string;
}
export function jsonField(form: FormData, name: string): unknown {
  try {
    return JSON.parse(String(form.get(name) ?? '[]'));
  } catch {
    throw new MenuInputError('Seçenekleri ve seçilen kayıtları kontrol edin.', name);
  }
}
export function databaseError(error: { code: string } | null) {
  if (!error) return;
  const messages: Record<string, string> = {
    'dine.paid_feature': 'Bu özellik ücretli üyeliğe özeldir.',
    'dine.plan_limit': 'Planınızın kullanım sınırına ulaştınız.',
    'dine.concurrent_change': 'Kayıt başka bir işlemde değişti. Sayfayı yenileyip tekrar deneyin.',
    'dine.publication_requirements':
      'Yayınlamadan önce ana sayfadaki kurulum adımlarını tamamlayın.',
    validation_failed: 'Fiyat, seçim sınırları veya alan değerlerini kontrol edin.',
    resource_not_found: 'Kayıt bulunamadı veya bu işlem için yetkiniz yok.',
    access_denied: 'Bu işlem için yetkiniz yok.',
    precondition_failed: 'Kayıt başka bir işlemde değişti. Sayfayı yenileyip tekrar deneyin.',
    rate_limit_exceeded: 'İşlem sınırına ulaştınız. Bir dakika sonra tekrar deneyin.',
    PF001: 'Bu özellik ücretli üyeliğe özeldir.',
    PM001: 'Menü sınırına ulaştınız. Ücretsiz üyelikte 1 menü oluşturabilirsiniz.',
    PC001:
      'Bu menü için kategori sınırına ulaştınız. Ücretsiz üyelikte en fazla 6 kategori ekleyebilirsiniz.',
    PP001:
      'Bu kategori için ürün sınırına ulaştınız. Ücretsiz üyelikte en fazla 10 ürün ekleyebilirsiniz.',
    PL001: 'Planınızın kullanım sınırına ulaştınız.',
    PS001: 'Sosyal bağlantı sınırına ulaştınız. Ücretsiz üyelikte 1 bağlantı ekleyebilirsiniz.',
    P0002: 'Kayıt bulunamadı veya bu işlem için yetkiniz yok.',
    '42501': 'Bu işlem için yetkiniz yok.',
    '40001': 'Kayıt başka bir işlemde değişti. Sayfayı yenileyip tekrar deneyin.',
    PT429: 'İşlem sınırına ulaştınız. Bir dakika sonra tekrar deneyin.',
    PT409: 'Kayıt başka bir işlemde değişti. Sayfayı yenileyip tekrar deneyin.',
    '23503': 'Kategori veya ilişkili kayıt artık mevcut değil. Sayfayı yenileyin.',
    '23514': 'Fiyat, seçim sınırları veya alan değerlerini kontrol edin.',
    '23502': 'Zorunlu alanları doldurun.',
    '22023': 'İşlem değerlerini ve seçilen kayıtları kontrol edin.',
    '22003': 'Fiyat değişimi izin verilen sınırı aşıyor.',
    '22P02': 'Geçerli alan değerleri girin.',
  };
  if (messages[error.code]) throw new MenuInputError(messages[error.code]);
  throw new Error('Menu database operation failed', { cause: error });
}
export async function menuMutation(
  work: (
    context: RestaurantContext,
    t: Awaited<ReturnType<typeof getTranslations>>,
  ) => Promise<MenuMutationState>,
): Promise<MenuMutationState> {
  // Keep redirect-based auth guards outside the mutation error handler.
  let context: RestaurantContext;
  try {
    context = await requireRestaurant();
  } catch (error) {
    const failure = error as {
      status?: number;
      code?: string;
      traceId?: string;
      authError?: string;
      operation?: string;
    };
    console.error('Menu mutation context unavailable', {
      status: failure.status,
      code: failure.code,
      traceId: failure.traceId,
      authError: failure.authError,
      operation: failure.operation,
    });
    throw error;
  }
  const t = await getTranslations();
  try {
    return await work(context, t);
  } catch (error) {
    if (error instanceof ZodError) {
      const fields: Record<string, string> = {};
      for (const issue of error.issues) {
        const key = String(issue.path[0] ?? 'form');
        fields[key] ??=
          key === 'option_groups'
            ? `${typeof issue.path[1] === 'number' ? t('{number}. seçenek grubu', { number: issue.path[1] + 1 }) : t('Seçenek grupları')}: ${t(issue.code === 'custom' ? issue.message : 'Adları, fiyatları ve seçim sınırlarını kontrol edin.')}`
            : 'Bu alanın değerini ve sınırlarını kontrol edin.';
      }
      return {
        error: 'Alanları kontrol edin. Zorunlu alanları doldurun ve geçerli değerler girin.',
        fields,
      };
    }
    if (error instanceof PlanError) return { error: error.message };
    if (error instanceof MenuInputError)
      return {
        error: error.message,
        fields: error.field ? { [error.field]: error.message } : undefined,
      };
    await recordMenuError(context);
    console.error('Menu mutation failed', {
      name: error instanceof Error ? error.name : 'Unknown',
    });
    return { error: 'İşlem tamamlanamadı. Lütfen tekrar deneyin.' };
  }
}

// Reporting failures must not replace the original mutation error or expose its payload.
export async function recordMenuError(context: RestaurantContext) {
  try {
    const recorded = await context.api.command('record_menu_error', {
      error_code: 'mutation_failed',
    });
    if (recorded.error) console.error('Menu error log unavailable', { code: recorded.error.code });
  } catch (error) {
    console.error('Menu error log unavailable', {
      name: error instanceof Error ? error.name : 'Unknown',
    });
  }
}
