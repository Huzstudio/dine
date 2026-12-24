'use server';
import { serverApplicationPath } from '@/lib/domains/server-navigation';

import { businessPlanError } from '@/lib/billing/plans';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireVerifiedUser } from '@/lib/auth/session';
import { hasCompletedOnboarding } from '@/lib/auth/onboarding';
import { completedOnboardingSteps } from '@/lib/auth/onboarding-steps';
import { verifyAsset } from '@/lib/storage/assets';
import { saveWorkspace } from '@/lib/api/workspace';
import {
  businessInformationSchema,
  type BusinessInformationState,
} from '@/lib/auth/business-information';

export async function saveBusinessInformation(
  _previous: BusinessInformationState,
  form: FormData,
): Promise<BusinessInformationState> {
  void _previous;
  const user = await requireVerifiedUser();
  if (hasCompletedOnboarding(user)) redirect(await serverApplicationPath('/dine/dashboard'));
  const previousInformation = businessInformationSchema.safeParse(
    user.app_metadata.business_information,
  );
  const parsed = businessInformationSchema.safeParse({
    ...Object.fromEntries(form),
    social_links: previousInformation.success ? previousInformation.data.social_links : [],
    logo_key: previousInformation.success ? previousInformation.data.logo_key : '',
    cover_key: previousInformation.success ? previousInformation.data.cover_key : '',
  });
  if (!parsed.success)
    return { error: 'Mağaza bilgilerini, bağlantıları ve karakter sınırlarını kontrol edin.' };
  const planError = businessPlanError(user.app_metadata, parsed.data);
  if (planError) return { error: planError };
  try {
    // The authenticated user ID and progress come from the server, never the form.
    await saveWorkspace({
      expected_revision: user.app_metadata.business_revision,
      business_information: parsed.data,
      onboarding_completed_steps: Math.max(1, completedOnboardingSteps(user.app_metadata)),
    });
  } catch {
    return { error: 'Bilgiler kaydedilemedi. Lütfen tekrar deneyin.' };
  }
  revalidatePath('/dine/onboarding', 'layout');
  redirect(await serverApplicationPath('/dine/onboarding/2'));
}

export async function saveSocialLinks(
  _previous: BusinessInformationState,
  form: FormData,
): Promise<BusinessInformationState> {
  void _previous;
  const user = await requireVerifiedUser();
  if (hasCompletedOnboarding(user)) redirect(await serverApplicationPath('/dine/dashboard'));
  const completed = completedOnboardingSteps(user.app_metadata);
  if (completed < 1) redirect(await serverApplicationPath('/dine/onboarding/1'));
  const saved = businessInformationSchema.safeParse(user.app_metadata.business_information);
  if (!saved.success) return { error: 'Önce işyeri bilgilerinizi kaydedin.' };
  let links: unknown;
  try {
    links = JSON.parse(String(form.get('social_links') ?? '[]'));
  } catch {
    return { error: 'Sosyal medya bağlantılarını kontrol edin.' };
  }
  const parsed = businessInformationSchema.safeParse({
    ...saved.data,
    social_links: links,
  });
  if (!parsed.success)
    return { error: 'Geçerli bağlantılar girin. En fazla 20 bağlantı ekleyebilirsiniz.' };
  const planError = businessPlanError(user.app_metadata, parsed.data);
  if (planError) return { error: planError };
  try {
    await saveWorkspace({
      expected_revision: user.app_metadata.business_revision,
      business_information: parsed.data,
      onboarding_completed_steps: Math.max(2, completed),
    });
  } catch {
    return { error: 'Bağlantılar kaydedilemedi. Lütfen tekrar deneyin.' };
  }
  revalidatePath('/dine/onboarding', 'layout');
  redirect(await serverApplicationPath('/dine/onboarding/3'));
}

export async function saveImages(
  _previous: BusinessInformationState,
  form: FormData,
): Promise<BusinessInformationState> {
  void _previous;
  const user = await requireVerifiedUser();
  if (hasCompletedOnboarding(user)) redirect(await serverApplicationPath('/dine/dashboard'));
  const completed = completedOnboardingSteps(user.app_metadata);
  if (completed < 2) redirect(await serverApplicationPath(`/dine/onboarding/${completed + 1}`));
  const saved = businessInformationSchema.safeParse(user.app_metadata.business_information);
  if (!saved.success) return { error: 'Önce işyeri bilgilerinizi kaydedin.' };
  const parsed = businessInformationSchema.safeParse({
    ...saved.data,
    logo_key: String(form.get('logo_key') ?? ''),
    cover_key: String(form.get('cover_key') ?? ''),
  });
  if (!parsed.success) return { error: 'Görselleri kontrol edin.' };
  try {
    await Promise.all([
      verifyAsset(parsed.data.logo_key, user.id, 'logo'),
      verifyAsset(parsed.data.cover_key, user.id, 'cover'),
    ]);
    await saveWorkspace({
      expected_revision: user.app_metadata.business_revision,
      business_information: parsed.data,
      onboarding_completed_steps: Math.max(3, completed),
    });
  } catch {
    return { error: 'Görseller kaydedilemedi. Lütfen tekrar deneyin.' };
  }
  revalidatePath('/dine/onboarding', 'layout');
  redirect(await serverApplicationPath('/dine/onboarding/4'));
}

export async function finishOnboarding(): Promise<BusinessInformationState> {
  const user = await requireVerifiedUser();
  if (hasCompletedOnboarding(user)) redirect(await serverApplicationPath('/dine/dashboard'));
  const completed = completedOnboardingSteps(user.app_metadata);
  if (completed < 4) redirect(await serverApplicationPath(`/dine/onboarding/${completed + 1}`));
  const { registration } = await import('@/lib/domains/registry');
  if (!(await registration(user.id))?.subdomain_active)
    redirect(await serverApplicationPath('/dine/onboarding/4'));
  try {
    await saveWorkspace({
      expected_revision: user.app_metadata.business_revision,
      onboarding_completed_steps: 5,
      onboarding_completed: true,
    });
  } catch {
    return { error: 'Kurulum tamamlanamadı. Lütfen tekrar deneyin.' };
  }
  revalidatePath('/', 'layout');
  redirect(await serverApplicationPath('/dine/dashboard'));
}
