'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useTranslations } from '@/components/i18n/provider';

import { useActionState, useState, useCallback } from 'react';
import { changePassword } from '@/app/dine/dashboard/settings/security/actions';
import { Button, Input } from '@/components/ui';
import { Turnstile } from '@/components/auth/turnstile';
import { FormField } from '@/components/menu/form-field';
export function SecurityForm() {
  const t = useTranslations();
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [state, submit, pending] = useActionState(changePassword, {});
  const [captcha, setCaptcha] = useState({ token: '', revision: 0 });
  const onToken = useCallback(
    (token: string) => setCaptcha({ token, revision: state.revision ?? 0 }),
    [state.revision],
  );
  const token = captcha.revision === (state.revision ?? 0) ? captcha.token : '';
  return (
    <form
      action={submit}
      className="menu-form settings-security-form"
      aria-label={t('Şifre ve güvenlik')}
    >
      <input type="hidden" name="captchaToken" value={token} />
      <p>
        {t(
          'Şifrenizi değiştirdikten sonra tüm oturumlarınız kapatılır. Yeni şifrenizle tekrar giriş yapın.',
        )}{' '}
      </p>
      <fieldset disabled={pending}>
        <FormField
          id="current-password"
          label={t('Mevcut şifre')}
          error={state.fields?.current_password?.[0]}
        >
          <Input
            id="current-password"
            name="current_password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={128}
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.currentTarget.value)}
          />
        </FormField>
        <FormField id="new-password" label={t('Yeni şifre')} error={state.fields?.password?.[0]}>
          <Input
            id="new-password"
            name="password"
            value={password}
            onChange={(event) => setPassword(event.currentTarget.value)}
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
          />
        </FormField>
        <FormField
          id="confirm-password"
          label={t('Yeni şifreyi tekrar girin')}
          error={state.fields?.confirm_password?.[0]}
        >
          <Input
            id="confirm-password"
            name="confirm_password"
            value={confirmation}
            onChange={(event) => setConfirmation(event.currentTarget.value)}
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
          />
        </FormField>
      </fieldset>
      <Turnstile key={state.revision ?? 0} onToken={onToken} />
      {state.error && <FormFeedback message={state.error} error event={state} />}
      <Button variant="blue" type="submit" loading={pending} disabled={!token}>
        {t('Şifreyi güncelle')}{' '}
      </Button>
    </form>
  );
}
