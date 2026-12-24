'use server';
import { businessPlanError } from '@/lib/billing/plans';
import { revalidatePath } from 'next/cache';
import { requireRestaurant } from '@/lib/restaurants/context';
import { verifyAsset } from '@/lib/storage/assets';
import { api } from '@/lib/api/commands';
import {
  businessInformationSchema,
  type BusinessInformationState,
} from '@/lib/auth/business-information';
export async function updateRestaurant(
  _previous: BusinessInformationState,
  form: FormData,
): Promise<BusinessInformationState> {
  void _previous;
  const { user } = await requireRestaurant();
  const saved = businessInformationSchema.safeParse(user.app_metadata.business_information);
  if (!saved.success) return { error: 'Restoran bilgileri alınamadı.' };
  let settings: { social_links: unknown; opening_hours: unknown; special_closures: unknown };
  try {
    settings = {
      social_links: JSON.parse(
        String(form.get('social_links') ?? JSON.stringify(saved.data.social_links)),
      ),
      opening_hours: JSON.parse(
        String(form.get('opening_hours') ?? JSON.stringify(saved.data.opening_hours)),
      ),
      special_closures: JSON.parse(
        String(form.get('special_closures') ?? JSON.stringify(saved.data.special_closures)),
      ),
    };
  } catch {
    return { error: 'Bağlantı, saat ve kapanış alanlarını kontrol edin.' };
  }
  const parsed = businessInformationSchema.safeParse({
    ...saved.data,
    ...settings,
    contact_phone: form.get('contact_phone') ?? saved.data.contact_phone,
    contact_email: form.get('contact_email') ?? saved.data.contact_email,
    map_url: form.get('map_url') ?? saved.data.map_url,
    logo_key: form.get('logo_key') ?? saved.data.logo_key,
    cover_key: form.get('cover_key') ?? saved.data.cover_key,
    company_name: form.get('company_name'),
    company_title: form.get('company_title'),
    working_hours: form.get('working_hours'),
    company_description: form.get('company_description'),
    company_address: form.get('company_address'),
  });
  if (!parsed.success)
    return { error: 'İletişim, bağlantı, saat, kapanış tarihi ve alan sınırlarını kontrol edin.' };
  const planError = businessPlanError(user.app_metadata, parsed.data, saved.data);
  if (planError) return { error: planError };
  try {
    await Promise.all([
      parsed.data.logo_key !== saved.data.logo_key
        ? verifyAsset(parsed.data.logo_key, user.id, 'logo')
        : Promise.resolve(),
      parsed.data.cover_key !== saved.data.cover_key
        ? verifyAsset(parsed.data.cover_key, user.id, 'cover')
        : Promise.resolve(),
    ]);
  } catch {
    return { error: 'Görseller doğrulanamadı. Lütfen tekrar yükleyin.' };
  }
  try {
    const { data: revision, error } = await api.command('save_restaurant_information', {
      target_user: user.id,
      business: parsed.data,
      expected_revision: String(form.get('business_revision') ?? ''),
    });
    if (error?.code === 'PT409')
      return {
        error: 'Restoran bilgileri başka bir işlemde değişti. Sayfayı yenileyip tekrar kaydedin.',
      };
    if (error || !revision)
      return { error: 'Kayıt sonucu doğrulanamadı. Sayfayı yenileyip bilgileri kontrol edin.' };
    revalidatePath('/dine/dashboard', 'layout');
    revalidatePath('/sites/[hostname]', 'page');
    return { success: 'Restoran bilgileri kaydedildi.', revision };
  } catch {
    return { error: 'Kayıt sonucu doğrulanamadı. Sayfayı yenileyip bilgileri kontrol edin.' };
  }
}
