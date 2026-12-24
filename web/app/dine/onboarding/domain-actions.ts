'use server';
import { domainFailure } from '@/lib/domains/errors';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { requireVerifiedUser } from '@/lib/auth/session';
import { subdomainAvailable, registration, ensureSubdomain } from '@/lib/domains/registry';
import { businessInformationSchema } from '@/lib/auth/business-information';
import { workspaceRequest, json } from '@/lib/api/http';
import { saveWorkspace } from '@/lib/api/workspace';
import {
  dineSubdomainSchema,
  customDomainSchema,
  type DomainSetup,
} from '@/lib/domains/validation';
export async function checkSubdomain(value: string) {
  const user = await requireVerifiedUser();
  try {
    return { available: await subdomainAvailable(value, user.id) };
  } catch {
    return { error: 'Uygunluk kontrolü yapılamadı. Tekrar deneyin.' };
  }
}
export async function prepareCustomDomain(
  value: string,
): Promise<{ setup?: DomainSetup; error?: string }> {
  const user = await requireVerifiedUser();
  const parsed = customDomainSchema.safeParse(value);
  if (!parsed.success) return { error: 'Geçerli bir domain girin; örneğin isletmeniz.com.' };
  try {
    const current = await registration(user.id);
    const business = businessInformationSchema.parse(user.app_metadata.business_information);
    const candidate = current ?? (await ensureSubdomain(user.id, business.company_name));
    await workspaceRequest('/domains', {
      method: 'PUT',
      ...json({
        custom_domain: parsed.data,
        ...(current ? {} : { subdomain: candidate.subdomain }),
      }),
    });
    return {
      setup: await workspaceRequest<DomainSetup>('/domains/setup'),
    };
  } catch (error) {
    return { error: domainFailure(error) };
  }
}
export async function verifyCustomDomain(): Promise<{ setup?: DomainSetup; error?: string }> {
  await requireVerifiedUser();
  try {
    return {
      setup: await workspaceRequest<DomainSetup>('/domains/verify', {
        method: 'POST',
        ...json({}),
      }),
    };
  } catch (error) {
    return { error: domainFailure(error) };
  }
}
export async function saveDomain(
  _previous: { error?: string },
  form: FormData,
): Promise<{ error?: string }> {
  void _previous;
  await requireVerifiedUser();
  const parsed = dineSubdomainSchema.safeParse(form.get('subdomain'));
  if (!parsed.success)
    return { error: 'Geçerli bir subdomain girin. Harf, sayı ve tire kullanabilirsiniz.' };
  try {
    await workspaceRequest('/domains', { method: 'PUT', ...json({ subdomain: parsed.data }) });
    await workspaceRequest('/domains/activate', {
      method: 'POST',
      ...json({ subdomain: parsed.data }),
    });
    await saveWorkspace({ onboarding_completed_steps: 4 });
  } catch (error) {
    return { error: domainFailure(error) };
  }
  revalidatePath('/dine/onboarding', 'layout');
  redirect('/onboarding/5');
}
