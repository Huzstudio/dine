'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useTranslations } from '@/components/i18n/provider';

import { useActionState } from 'react';
import { saveSocialLinks } from '@/app/dine/onboarding/actions';
import { Button } from '@/components/ui';
import type { BusinessInformationState } from '@/lib/auth/business-information';
import type { SocialLink } from '@/lib/auth/social-links';
import { SocialLinksFields } from './social-links-fields';

export function SocialLinksForm({
  initialLinks = [],
  limit = 1,
}: {
  initialLinks?: SocialLink[];
  limit?: number;
}) {
  const t = useTranslations();
  const [state, submit, pending] = useActionState<BusinessInformationState, FormData>(
    saveSocialLinks,
    {},
  );
  return (
    <form
      className="onboarding-business-form"
      aria-label={t('Sosyal medya ve bağlantılar')}
      action={submit}
    >
      <fieldset className="onboarding-form-section" disabled={pending}>
        <SocialLinksFields limit={limit} initialLinks={initialLinks} />
      </fieldset>
      {state.error && <FormFeedback message={state.error} error event={state} />}
      <Button variant="blue" type="submit" fullWidth loading={pending}>
        {t('Devam et')}{' '}
      </Button>
    </form>
  );
}
