'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useTranslations } from '@/components/i18n/provider';

import { useEffect, useId, useState } from 'react';
import { Button, Dialog, Text } from '@/components/ui';
import { launchDetails } from '@/app/dine/dashboard/launch-actions';
import { changePublication } from '@/app/dine/dashboard/menu/publication-actions';
import { FormError, useMenuMutation } from './feedback';
export function MenuActivationDialog({
  menuId,
  name,
  open,
  onOpenChange,
}: {
  menuId: string;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations();
  const title = useId();
  const mutation = useMenuMutation(changePublication, true);
  const [details, setDetails] = useState<Awaited<ReturnType<typeof launchDetails>> | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!open) return;
    let active = true;
    void launchDetails(menuId).then(
      (result) => {
        if (active) {
          setDetails(result);
          setError('');
        }
      },
      () => {
        if (active) setError(t('Menü bilgileri alınamadı. Tekrar deneyin.'));
      },
    );
    return () => {
      active = false;
    };
  }, [open, menuId, attempt, t]);
  const draft = details?.draft;
  const restoring = Boolean(draft?.publication);
  const issues = !restoring
    ? [...new Set([...(details?.issues ?? []), ...(draft?.issues ?? [])])]
    : details && !details.publicUrl
      ? [t('Alan adını etkinleştirin.')]
      : [];
  function activate() {
    if (!draft || draft.publication?.is_published || mutation.pending) return;
    const form = new FormData();
    form.set('menu_id', menuId);
    form.set('operation', restoring ? 'activate' : 'publish');
    form.set('confirmed', 'yes');
    form.set('source_token', draft.source_token);
    form.set('revision', String(draft.publication?.revision ?? 0));
    mutation.submit(form, () => onOpenChange(false));
  }
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!mutation.pending) onOpenChange(value);
      }}
      labelledBy={t(title)}
    >
      <Text as="h2" variant="heading" id={t(title)}>
        {name} {t('etkinleştirilsin mi?')}{' '}
      </Text>
      <p>
        {t(
          'Bu menü müşterilere açılacak. Şu anda etkin olan menü otomatik olarak pasif olacak; menüleriniz ve ürünleriniz korunacak.',
        )}{' '}
      </p>
      <p>
        {restoring
          ? t(
              'Son yayınlanan sürüm açılır. Daha sonra yaptığınız taslak değişiklikler yayınlanmaz.',
            )
          : t('İlk kez etkinleştirirken kaydedilmiş menünüz yayınlanır.')}
      </p>
      {!details && !error && <p role="status">{t('Menü bilgileri yükleniyor…')}</p>}
      {error && (
        <>
          <FormFeedback message={error} error />
          <Button variant="light" onClick={() => setAttempt((value) => value + 1)}>
            {t('Tekrar dene')}{' '}
          </Button>
        </>
      )}
      {issues.length > 0 && (
        <ul>
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      )}
      <FormError state={mutation.state} />
      <div className="menu-dialog-actions">
        <Button variant="light" disabled={mutation.pending} onClick={() => onOpenChange(false)}>
          {t('Vazgeç')}{' '}
        </Button>
        <Button
          variant="blue"
          disabled={
            !draft ||
            Boolean(draft.publication?.is_published) ||
            Boolean(error) ||
            issues.length > 0
          }
          loading={mutation.pending}
          onClick={activate}
        >
          {t('Evet, menüyü etkinleştir')}{' '}
        </Button>
      </div>
    </Dialog>
  );
}
