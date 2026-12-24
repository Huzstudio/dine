import { publicAddressPolicy } from '@/lib/domains/address-policy';
import { serverApplicationPath } from '@/lib/domains/server-navigation';
import { membership } from '@/lib/billing/plans';
import { redirect } from 'next/navigation';
import { requireVerifiedUser } from '@/lib/auth/session';
import { hasCompletedOnboarding } from '@/lib/auth/onboarding';
import {
  canVisitOnboardingStep,
  completedOnboardingSteps,
  nextOnboardingStep,
  parseOnboardingStep,
} from '@/lib/auth/onboarding-steps';
import { OnboardingShell } from '@/components/onboarding/onboarding-shell';
import { BusinessInformationForm } from '@/components/onboarding/business-information-form';
import { DomainForm } from '@/components/onboarding/domain-form';
import { ensureSubdomain, registration } from '@/lib/domains/registry';
import { domainProviderConfigured } from '@/lib/domains/provider';
import { ImagesForm } from '@/components/onboarding/images-form';
import { SuccessAnimation } from '@/components/onboarding/success-animation';
import { SocialLinksForm } from '@/components/onboarding/social-links-form';
import { restaurantAssetPreviews } from '@/lib/storage/assets';
import { Text } from '@/components/ui';
import { businessInformationSchema } from '@/lib/auth/business-information';

export const dynamic = 'force-dynamic';

export default async function OnboardingStepPage({
  params,
}: {
  params: Promise<{ step: string }>;
}) {
  const user = await requireVerifiedUser();
  if (hasCompletedOnboarding(user)) redirect(await serverApplicationPath('/dine/dashboard'));
  const completed = completedOnboardingSteps(user.app_metadata);
  const step = parseOnboardingStep((await params).step);
  if (!step || !canVisitOnboardingStep(step, completed)) {
    redirect(await serverApplicationPath(`/dine/onboarding/${nextOnboardingStep(completed)}`));
  }
  if (step === 5 && !(await registration(user.id))?.subdomain_active)
    redirect(await serverApplicationPath('/dine/onboarding/4'));
  const saved = businessInformationSchema.safeParse(user.app_metadata.business_information);
  const domain =
    step === 4
      ? await ensureSubdomain(user.id, saved.success ? saved.data.company_name : 'İşletme')
      : null;
  const previews =
    step === 3 && saved.success
      ? await restaurantAssetPreviews(
          { logo: saved.data.logo_key, cover: saved.data.cover_key },
          user.id,
        )
      : { logo: '', cover: '', error: '' };
  return (
    <OnboardingShell activeStep={step} completedSteps={completed}>
      {step === 1 && (
        <BusinessInformationForm
          initialValues={saved.success ? saved.data : undefined}
          businessName={
            typeof user.user_metadata.business_name === 'string'
              ? user.user_metadata.business_name
              : ''
          }
        />
      )}
      {step === 2 && (
        <SocialLinksForm
          limit={membership(user.app_metadata).limits.socialLinks}
          initialLinks={saved.success ? saved.data.social_links : []}
        />
      )}
      {step === 3 && previews.error && (
        <Text variant="description" role="alert">
          {previews.error}
        </Text>
      )}
      {step === 3 && (
        <ImagesForm
          initialLogoKey={saved.success ? saved.data.logo_key : ''}
          initialCoverKey={saved.success ? saved.data.cover_key : ''}
          initialPreviews={{ logo: previews.logo, cover: previews.cover }}
        />
      )}
      {step === 4 && domain && (
        <DomainForm
          platformDomain={publicAddressPolicy(process.env).domain}
          initialSubdomain={domain.subdomain}
          initialDomain={domain.custom_domain ?? ''}
          paid={membership(user.app_metadata).paid}
          configured={await domainProviderConfigured()}
        />
      )}
      {step === 5 && <SuccessAnimation />}
    </OnboardingShell>
  );
}
