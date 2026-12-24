'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useTranslations } from '@/components/i18n/provider';

import { useActionState, useId, useState } from 'react';
import { Button, Dialog, Input, Text } from '@/components/ui';
import { FormField } from '@/components/menu/form-field';
import { updateProfile } from '@/app/dine/dashboard/apps/settings/actions';
import { EmailForm } from '@/components/settings/email-form';
export function ProfileForm({
  firstName,
  lastName,
  email,
  pendingEmail,
}: {
  firstName: string;
  lastName: string;
  email: string;
  pendingEmail?: string;
}) {
  const t = useTranslations();
  const [state, submit, pending] = useActionState(updateProfile, {});
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const emailDialogTitle = useId();
  const emailDialogDescription = useId();
  return (
    <>
      <form
        action={submit}
        className="onboarding-business-form settings-form"
        aria-label={t('Profil ayarları')}
      >
        <fieldset disabled={pending} className="onboarding-form-section">
          <Text as="h2" variant="heading">
            {t('Profil ve hesap')}{' '}
          </Text>
          <FormField id="first-name" label={t('Ad')}>
            <Input
              id="first-name"
              name="first_name"
              autoComplete="given-name"
              required
              maxLength={80}
              defaultValue={firstName}
            />
          </FormField>
          <FormField id="last-name" label="Soyad">
            <Input
              id="last-name"
              name="last_name"
              autoComplete="family-name"
              required
              maxLength={80}
              defaultValue={lastName}
            />
          </FormField>
          <FormField id="account-email" label={t('Hesap e-postası')}>
            <div className="settings-account-email-control">
              <Input id="account-email" value={email} readOnly />
              <Button
                type="button"
                variant="light"
                icon="Edit_Edit_Outlined"
                iconOnly
                aria-label={t('Hesap e-postasını düzenle')}
                aria-haspopup="dialog"
                onClick={() => setEmailDialogOpen(true)}
              />
            </div>
          </FormField>
          <Button type="submit" variant="blue" loading={pending}>
            {t('Profili kaydet')}{' '}
          </Button>
        </fieldset>
        {state.error && <FormFeedback message={state.error} error event={state} />}
        {state.success && <FormFeedback message={state.success} event={state} />}
        <Text as="p" variant="caption" className="settings-profile-help">
          {t(
            'Hesap e-postası doğrulanmış giriş adresinizdir. Restoran iletişim e-postası ayrı düzenlenir.',
          )}{' '}
        </Text>
      </form>
      <Dialog
        open={emailDialogOpen}
        onOpenChange={setEmailDialogOpen}
        labelledBy={emailDialogTitle}
        describedBy={emailDialogDescription}
        className="menu-edit-dialog settings-email-dialog"
      >
        <Text as="h2" variant="heading" id={emailDialogTitle}>
          {t('Hesap e-postasını değiştir')}{' '}
        </Text>
        <Text as="p" variant="description" id={emailDialogDescription}>
          {t(
            'E-posta değişikliğini tamamlamak için mevcut ve yeni adresinizi doğrulamanız gerekir.',
          )}{' '}
        </Text>
        {emailDialogOpen && (
          <EmailForm
            email={email}
            pendingEmail={pendingEmail}
            onCancel={() => setEmailDialogOpen(false)}
          />
        )}
      </Dialog>
    </>
  );
}
