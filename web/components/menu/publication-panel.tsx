'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { Badge } from '@/components/ui/badge';
import { Panel } from '@/components/ui/panel';

import { useTranslations } from '@/components/i18n/provider';

import { useId, useState } from 'react';
import { Button, Dialog, Text } from '@/components/ui';
import { changePublication } from '@/app/dine/dashboard/menu/publication-actions';
import { hasUnpublishedChanges, publicationDate } from '@/lib/menu/publication-display';
import type { MenuDraft } from '@/lib/menu/publication';
import { FormError, useMenuMutation } from './feedback';

export function PublicationPanel({
  menuId,
  draft,
  domainActive,
  blocked = false,
  onChanged,
}: {
  menuId: string;
  draft: Omit<MenuDraft, 'snapshot'>;
  domainActive: boolean;
  blocked?: boolean;
  onChanged?: () => void;
}) {
  const t = useTranslations();
  const mutation = useMenuMutation(changePublication, true);
  const [confirm, setConfirm] = useState(false);
  const [operation, setOperation] = useState<'publish' | 'unpublish' | 'default'>('publish');
  const title = useId();
  const published = draft.publication?.is_published;
  const dirty = hasUnpublishedChanges(draft);
  const issues = domainActive
    ? draft.issues
    : [...draft.issues, t('Menüyü yayınlamak için restoran alan adını etkinleştirin.')];
  function submit(operation: 'publish' | 'unpublish' | 'default') {
    setOperation(operation);
    const form = new FormData();
    form.set('menu_id', menuId);
    form.set('operation', operation);
    form.set('source_token', draft.source_token);
    form.set('revision', String(draft.publication?.revision ?? 0));
    if (operation === 'unpublish' || operation === 'publish') form.set('confirmed', 'yes');
    mutation.submit(form, () => {
      setConfirm(false);
      onChanged?.();
    });
  }
  return (
    <Panel className="menu-panel menu-publication-panel" aria-label={t('Yayın işlemleri')}>
      <div className="menu-section-header">
        <div>
          <p className="menu-publication-status">
            {published && <Badge variant="green">{t('Yayında')}</Badge>}
            {draft.publication?.is_default && <Badge>{t('Varsayılan menü')}</Badge>}
            {published && dirty && <Badge>{t('Yayınlanmamış değişiklikler')}</Badge>}
          </p>
        </div>
      </div>
      {draft.publication && (
        <p className="menu-publication-date">
          {t('Son yayın:')}{' '}
          <time dateTime={draft.publication.published_at}>
            {publicationDate(draft.publication.published_at, t.locale)}
          </time>{' '}
          {t('· Sürüm')} {draft.publication.version}
        </p>
      )}
      <Text as="p" variant="description">
        {t(
          'Kaydedilmemiş form değişiklikleri önizlemeye ve yayına aktarılmaz. Taslak düzenlemeleriniz yayınlayana kadar müşteri menüsünü değiştirmez.',
        )}{' '}
      </Text>
      {issues.length > 0 && (
        <FormFeedback message={issues.map((issue) => t(issue)).join(' ')} error />
      )}
      <FormError state={mutation.state} />
      <div className="menu-publication-actions">
        <Button
          className="publication-submit"
          disabled={blocked || mutation.pending || issues.length > 0 || (published && !dirty)}
          loading={mutation.pending && operation === 'publish'}
          onClick={() => submit('publish')}
        >
          {published ? t('Güncellemeleri yayınla') : t('Yayınla')}
        </Button>
        {published && (
          <Button variant="danger" disabled={mutation.pending} onClick={() => setConfirm(true)}>
            {t('Yayından kaldır')}{' '}
          </Button>
        )}
      </div>
      <Dialog
        open={confirm}
        onOpenChange={(open) => {
          if (!mutation.pending) setConfirm(open);
        }}
        labelledBy={`${t(title)}-confirm`}
        className="menu-confirm-dialog"
      >
        <Text as="h2" variant="heading" id={`${t(title)}-confirm`}>
          {t('Menü yayından kaldırılsın mı?')}{' '}
        </Text>
        <p>
          {t(
            'Müşteriler bu menüye ve ürün görsellerine erişemeyecek. Taslağınız ve yayın geçmişiniz korunacak.',
          )}{' '}
        </p>
        <FormError state={mutation.state} />
        <div className="menu-dialog-actions">
          <Button variant="light" disabled={mutation.pending} onClick={() => setConfirm(false)}>
            {t('Vazgeç')}{' '}
          </Button>
          <Button variant="danger" loading={mutation.pending} onClick={() => submit('unpublish')}>
            {t('Evet, yayından kaldır')}{' '}
          </Button>
        </div>
      </Dialog>
    </Panel>
  );
}
