'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import styles from './disconnect-domain.module.css';
import { componentClasses } from '@/components/ui/component-classes';

import { Checkbox } from '@/components/ui/checkbox';

import { useTranslations } from '@/components/i18n/provider';
import { useActionState, useId, useState } from 'react';
import { Button, Dialog, Text } from '@/components/ui';
import { disconnectDomain } from '@/app/dine/dashboard/apps/domains/actions';
import type { BusinessInformationState } from '@/lib/auth/business-information';
export function DisconnectDomain({ domain }: { domain: string }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const title = useId();
  const [state, submit, pending] = useActionState(
    async (previous: BusinessInformationState, form: FormData) => {
      const result = await disconnectDomain(previous, form);
      if (result.success) setOpen(false);
      return result;
    },
    {},
  );
  return (
    <>
      <Button
        variant="white"
        className={componentClasses(styles, 'domain-disconnect-trigger')}
        onClick={() => setOpen(true)}
      >
        {t('Bağlantıyı kaldır')}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!pending) setOpen(value);
        }}
        labelledBy={title}
        className={componentClasses(styles, 'domain-disconnect-dialog')}
      >
        <Text as="h2" variant="heading" id={title}>
          {t('Alan adı bağlantısı kaldırılsın mı?')}
        </Text>
        <p className={componentClasses(styles, 'domain-disconnect-host')}>{domain}</p>
        <p>{t('Kalıcı QR bağlantınız korunur ve Dine alt alan adınıza yönlenir.')}</p>
        <form
          action={submit}
          className={componentClasses(styles, 'settings-form domain-disconnect-form')}
        >
          <input type="hidden" name="expected_domain" value={domain} />
          <div className={componentClasses(styles, 'domain-disconnect-confirmation')}>
            <Checkbox
              appearance="checkbox"
              id="disconnect-domain-confirmed"

              name="confirmed"

              value="yes"
              required
              disabled={pending}
            />
            <label htmlFor="disconnect-domain-confirmed">
              {domain}{' '}
              {t('bağlantısını kaldırmayı onaylıyorum. Kalıcı QR alt alan adına yönlenecek.')}
            </label>
          </div>
          {state.error && <FormFeedback message={state.error} error event={state} />}
          <div className={componentClasses(styles, 'menu-dialog-actions')}>
            <Button variant="white" disabled={pending} onClick={() => setOpen(false)}>
              {t('Vazgeç')}
            </Button>
            <Button type="submit" variant="danger" loading={pending}>
              {t('Özel alan adını kaldır')}
            </Button>
          </div>
        </form>
      </Dialog>
      {state.success && <FormFeedback message={state.success} event={state} />}
    </>
  );
}
