'use server';
import { workspaceRequest, request, json, mapKeys } from '@/lib/api/http';
import { requireRestaurant } from '@/lib/restaurants/context';
import type { PaidPeriod } from '@/lib/billing/periods';
export type UpgradePreview = {
  token: string;
  amount: string;
  currency: string;
  nextBilledAt: string;
};
export async function previewAnnualUpgrade(): Promise<{
  preview?: UpgradePreview;
  error?: string;
}> {
  await requireRestaurant();
  try {
    return {
      preview: mapKeys(
        await workspaceRequest('/billing/annual-upgrade/preview', { method: 'POST', ...json({}) }),
        'wire',
      ) as UpgradePreview,
    };
  } catch {
    return { error: 'Teklif şu anda alınamıyor. Tekrar deneyin.' };
  }
}
export async function confirmAnnualUpgrade(
  token: string,
): Promise<{ success?: boolean; error?: string }> {
  await requireRestaurant();
  try {
    await workspaceRequest('/billing/annual-upgrade', { method: 'POST', ...json({ token }) });
    return { success: true };
  } catch (error) {
    if (
      ['dine.upgrade_pending', 'dine.quote_used'].includes((error as { code?: string }).code ?? '')
    )
      return {
        error:
          'Üyelik değişikliği henüz doğrulanamadı. Üyelik durumunuzu kontrol edin; devam ederse destek ile iletişime geçin.',
      };
    return { error: 'Abonelik güncellenemedi. Yeni bir teklif alıp tekrar deneyin.' };
  }
}
export async function membershipPrices(
  locale: 'tr' | 'en' | 'ru' = 'tr',
): Promise<{ monthly?: string; annual?: string; error?: string }> {
  try {
    const value = await request<{
      monthly: { amount: number; currency: string };
      annual: { amount: number; currency: string };
    }>('/dine/v1/public/billing/prices', {}, '');
    const format = (item: { amount: number; currency: string }) =>
      new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : locale === 'ru' ? 'ru-RU' : 'en-US', {
        style: 'currency',
        currency: item.currency,
      }).format(item.amount / 100);
    return { monthly: format(value.monthly), annual: format(value.annual) };
  } catch {
    return { error: 'Ödeme bilgileri şu anda yüklenemedi. Sayfayı yenileyin.' };
  }
}
export async function startMembershipCheckout(
  period: PaidPeriod,
): Promise<{ url?: string; error?: string }> {
  await requireRestaurant();
  if (period !== 'monthly' && period !== 'annual') return { error: 'Geçersiz plan.' };
  try {
    return await workspaceRequest<{ url: string }>('/billing/checkout', {
      method: 'POST',
      ...json({ period }),
    });
  } catch (error) {
    if ((error as { code?: string }).code === 'dine.checkout_pending')
      return {
        error:
          'Ödeme işleminiz henüz doğrulanamadı. Üyelik durumunuzu kontrol edin; devam ederse destek ile iletişime geçin.',
      };
    return { error: 'Ödeme şu anda başlatılamıyor. Lütfen tekrar deneyin.' };
  }
}
