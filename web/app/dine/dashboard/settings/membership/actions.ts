'use server';
import { workspaceRequest, json } from '@/lib/api/http';
import { requireRestaurant } from '@/lib/restaurants/context';
export async function updatePaymentCard(): Promise<{ url?: string; error?: string }> {
  await requireRestaurant();
  try {
    return await workspaceRequest('/billing/payment-method', { method: 'POST', ...json({}) });
  } catch {
    return { error: 'Ödeme bilgileri şu anda güncellenemiyor.' };
  }
}
export async function cancelRenewal(): Promise<{ error?: string; success?: string }> {
  await requireRestaurant();
  try {
    await workspaceRequest('/billing/cancel-renewal', { method: 'POST', ...json({}) });
    return {
      success: 'Yenileme iptal edildi. Üyeliğiniz ücretli dönemin sonuna kadar devam eder.',
    };
  } catch {
    return { error: 'Yenileme iptal edilemedi. Tekrar deneyin.' };
  }
}
