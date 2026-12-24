'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useTranslations } from '@/components/i18n/provider';

import { useActionState, useId, useState } from 'react';
import { Button, Input, Text } from '@/components/ui';
import { FormField } from '@/components/menu/form-field';
import { changeEmail } from '@/app/dine/dashboard/apps/settings/actions';
export function EmailForm({
  email,
  pendingEmail,
  onCancel,
}: {
  email: string;
  pendingEmail?: string;
  onCancel: () => void;
}) {
  const t = useTranslations();
  const [nextEmail, setNextEmail] = useState(email);
  const [state, submit, pending] = useActionState(changeEmail, {});
  const emailInputId = useId();
  return (
    <form
      action={submit}
      className="settings-email-form"
      aria-label={t('Hesap e-postasını değiştir')}
    >
      <Text as="p" variant="description">
        {t('Giriş adresiniz:')} <strong>{email}</strong>
      </Text>
      {pendingEmail && (
        <FormFeedback message={`${pendingEmail} ${t('adresi için onay bekleniyor.')}`} />
      )}
      <FormField id={emailInputId} label={t('Yeni e-posta adresi')}>
        <Input
          id={emailInputId}
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={nextEmail}
          disabled={pending}
          onChange={(event) => setNextEmail(event.currentTarget.value)}
        />
      </FormField>
      <Text as="p" variant="description">
        {t(
          'Mevcut ve yeni adresinize onay bağlantıları gönderilir. İki bağlantı da onaylanana kadar giriş adresiniz değişmez.',
        )}{' '}
      </Text>
      {state.error && <FormFeedback message={state.error} error event={state} />}
      {state.success && <FormFeedback message={state.success} event={state} />}
      <div className="menu-dialog-actions">
        <Button type="button" variant="light" disabled={pending} onClick={onCancel}>
          {t('Vazgeç')}{' '}
        </Button>
        <Button
          type="submit"
          variant="blue"
          loading={pending}
          disabled={nextEmail.trim().toLowerCase() === email.toLowerCase()}
        >
          {t('Onay bağlantılarını gönder')}{' '}
        </Button>
      </div>
    </form>
  );
}
