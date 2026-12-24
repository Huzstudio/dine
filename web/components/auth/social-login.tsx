'use client';

import { FormFeedback } from '@/components/ui/form-feedback';
import Image from 'next/image';
import { useActionState } from 'react';
import { socialLogin } from '@/app/dine/auth/actions';
import { useTranslations } from '@/components/i18n/provider';
import { Button, Text } from '@/components/ui';
import styles from './social-login.module.css';
import type { AuthState } from '@/lib/auth/validation';

export function SocialLogin({ mode }: { mode: string }) {
  const t = useTranslations();
  const [state, action, pending] = useActionState<AuthState, FormData>(socialLogin, {});
  return (
    <form
      action={action}
      className={`auth-form ${styles.form}`}
      aria-label={t('Sosyal hesap ile devam et')}
    >
      <div className={styles.divider}>
        <span aria-hidden="true" className={styles.line} />
        <Text variant="caption" surface="light">
          {t('or')}{' '}
        </Text>
        <span aria-hidden="true" className={styles.line} />
      </div>
      <fieldset disabled={pending}>
        <Button
          type="submit"
          name="provider"
          value="google"
          variant="white"
          fullWidth
          disabled={pending}
        >
          <Image src="/brand/google-logo.svg" width={24} height={24} alt="" aria-hidden="true" />
          {t(mode === 'signup' ? 'Google ile kayıt ol' : 'Google ile giriş yap')}
        </Button>
        <Button
          type="submit"
          name="provider"
          value="apple"
          variant="primary"
          fullWidth
          disabled={pending}
        >
          <Image src="/brand/apple-logo.svg" width={24} height={24} alt="" aria-hidden="true" />
          {t(mode === 'signup' ? 'Apple ile kayıt ol' : 'Apple ile giriş yap')}
        </Button>
        {pending && (
          <Text variant="description" role="status">
            {t('Yönlendiriliyor…')}
          </Text>
        )}
        {state.error && <FormFeedback message={state.error} error event={state} />}
      </fieldset>
    </form>
  );
}
