'use server';
import { domainFailure } from '@/lib/domains/errors';
import { revalidatePath } from 'next/cache';
import { requireRestaurant } from '@/lib/restaurants/context';
import { workspaceRequest, json } from '@/lib/api/http';
import { subdomainAvailable } from '@/lib/domains/registry';
import {
  dineSubdomainSchema,
  customDomainSchema,
  type DomainSetup,
} from '@/lib/domains/validation';
import type { BusinessInformationState } from '@/lib/auth/business-information';
function refresh() {
  revalidatePath('/dine/dashboard', 'layout');
  revalidatePath('/sites', 'layout');
}
function failure(error: unknown) {
  return { error: domainFailure(error) };
}
export async function checkSubdomain(value: string) {
  const { user } = await requireRestaurant();
  try {
    return { available: await subdomainAvailable(value, user.id) };
  } catch (error) {
    return failure(error);
  }
}
export async function saveDomain(
  _previous: BusinessInformationState,
  form: FormData,
): Promise<BusinessInformationState> {
  void _previous;
  await requireRestaurant();
  const parsed = dineSubdomainSchema.safeParse(form.get('subdomain'));
  if (!parsed.success) return { error: 'Geçerli bir alt alan adı girin.' };
  try {
    await workspaceRequest('/domains', {
      method: 'PUT',
      ...json({
        subdomain: parsed.data,
        expected_subdomain: form.get('expected_subdomain'),
        confirmed: form.get('confirmed') === 'yes',
      }),
    });
    await workspaceRequest('/domains/activate', {
      method: 'POST',
      ...json({ subdomain: parsed.data }),
    });
    refresh();
    return { success: 'Alt alan adı kaydedildi. Kalıcı QR bağlantınız korunuyor.' };
  } catch (error) {
    return failure(error);
  }
}
export async function prepareCustomDomain(
  value: string,
  confirmed = false,
): Promise<{ setup?: DomainSetup; error?: string }> {
  await requireRestaurant();
  const parsed = customDomainSchema.safeParse(value);
  if (!parsed.success) return { error: 'Geçerli bir özel alan adı girin.' };
  try {
    await workspaceRequest('/domains', {
      method: 'PUT',
      ...json({ custom_domain: parsed.data, confirmed }),
    });
    const setup = await workspaceRequest<DomainSetup>('/domains/setup');
    refresh();
    return { setup };
  } catch (error) {
    return failure(error);
  }
}
export async function verifyCustomDomain(): Promise<{ setup?: DomainSetup; error?: string }> {
  await requireRestaurant();
  try {
    const setup = await workspaceRequest<DomainSetup>('/domains/verify', {
      method: 'POST',
      ...json({}),
    });
    refresh();
    return { setup };
  } catch (error) {
    return failure(error);
  }
}
export async function disconnectDomain(
  _previous: BusinessInformationState,
  form: FormData,
): Promise<BusinessInformationState> {
  void _previous;
  await requireRestaurant();
  if (form.get('confirmed') !== 'yes') return { error: 'Bağlantıyı kaldırmayı onaylayın.' };
  try {
    await workspaceRequest('/domains', {
      method: 'PUT',
      ...json({
        custom_domain: null,
        expected_domain: form.get('expected_domain'),
        confirmed: true,
      }),
    });
    refresh();
    return { success: 'Özel alan adı bağlantısı kaldırıldı; QR alt alan adınıza yönlenir.' };
  } catch (error) {
    return failure(error);
  }
}
