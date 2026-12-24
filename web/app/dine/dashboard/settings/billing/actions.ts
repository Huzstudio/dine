'use server';
import { workspaceRequest, json, mapKeys } from '@/lib/api/http';
import { requireRestaurant } from '@/lib/restaurants/context';
export async function prepareInvoice(
  orderId: string,
  generateIfMissing = true,
): Promise<{ url?: string; pending?: boolean; error?: string; needsDetails?: boolean }> {
  await requireRestaurant();
  try {
    return mapKeys(
      await workspaceRequest('/billing/orders/' + encodeURIComponent(orderId) + '/invoice', {
        method: 'POST',
        ...json({ generate_if_missing: generateIfMissing }),
      }),
      'wire',
    ) as { url?: string; pending?: boolean; needsDetails?: boolean };
  } catch {
    return { error: 'Fatura indirilemedi. Birkaç saniye sonra tekrar deneyin.' };
  }
}
export async function completeInvoiceDetails(orderId: string, form: FormData) {
  await requireRestaurant();
  try {
    await workspaceRequest('/billing/orders/' + encodeURIComponent(orderId) + '/details', {
      method: 'PUT',
      ...json(Object.fromEntries(form)),
    });
    return { saved: true };
  } catch {
    return { error: 'Fatura bilgileri kaydedilemedi. Tekrar deneyin.' };
  }
}
