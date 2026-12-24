'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import styles from './finish-setup.module.css';
import { componentClasses } from '@/components/ui/component-classes';

import { useTranslations } from '@/components/i18n/provider';

import { useActionState } from 'react';
import { Button, Text } from '@/components/ui';
import { finishOnboarding } from '@/app/dine/onboarding/actions';
export function FinishSetup() {
  const t = useTranslations();
  const [state, action, pending] = useActionState(finishOnboarding, {});
  return (
    <form className={componentClasses(styles, 'onboarding-finish-setup')} action={action}>
      <Text variant="description">
        {t(
          'İşyerinizin dijital adresi hazır. Yönetim panelinden menünüzü oluşturun, ürünlerinizi ekleyin ve müşterilerinizle paylaşın.',
        )}{' '}
      </Text>
      {state.error && <FormFeedback message={state.error} error event={state} />}
      <Button variant="green" fullWidth type="submit" loading={pending}>
        {t('Kurulumu bitir')}{' '}
      </Button>
    </form>
  );
}
