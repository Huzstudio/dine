'use client';
import { Badge } from '@/components/ui/badge';

import { useTranslations } from '@/components/i18n/provider';

import { useState } from 'react';
import { useRouter } from '@/components/navigation/link';
import { Button, Text, Dialog } from '@/components/ui';
import {
  importMenu,
  restoreBackup,
  cleanAssets,
} from '@/app/dine/dashboard/settings/operations/actions';
import { useMenuMutation, FormError } from '../feedback';
import { ImportForm } from './import-form';
import { menuCreatedDate } from '@/lib/menu/display';
import { AssetsWorkspace } from './assets-workspace';
export function OperationsPanel({
  mode,
  backups,
  unused,
  events,
}: {
  mode: 'import' | 'recovery' | 'assets';
  backups: { id: string; name: string; reason: string; created_at: string }[];
  unused: { bucket: string; path: string; url: string | null }[];
  events: { operation: string; code: string; created_at: string }[];
}) {
  const t = useTranslations();
  const router = useRouter();
  const importer = useMenuMutation(importMenu),
    restore = useMenuMutation(restoreBackup),
    cleaner = useMenuMutation(cleanAssets);
  const [confirm, setConfirm] = useState<
    | { kind: 'import'; form: FormData }
    | { kind: 'restore'; id: string }
    | { kind: 'cleanup' }
    | null
  >(null);
  const busy = importer.pending || restore.pending || cleaner.pending;
  function perform() {
    if (!confirm) return;
    const data = new FormData();
    data.set('confirmed', 'yes');
    if (confirm.kind === 'import') {
      const data = confirm.form;
      data.set('confirmed', 'yes');
      importer.submit(data, (r) => {
        setConfirm(null);
        if (r.id) router.push(`/dine/dashboard/menu/${r.id}`);
      });
    } else if (confirm.kind === 'restore') {
      data.set('backup_id', confirm.id ?? '');
      restore.submit(data, (r) => {
        setConfirm(null);
        if (r.id) router.push(`/dine/dashboard/menu/${r.id}`);
      });
    } else if (confirm.kind === 'cleanup')
      cleaner.submit(data, () => {
        setConfirm(null);
        router.refresh();
      });
  }
  return (
    <div className="operations-grid">
      {mode === 'import' && (
        <ImportForm
          disabled={busy}
          state={importer.state}
          onImport={(form) => setConfirm({ kind: 'import', form })}
        />
      )}
      {mode === 'recovery' && (
        <>
          <div className="menus-table-scroll">
            <table className="menus-table operations-recovery-table">
              <caption className="menus-visually-hidden">
                {t('Silinen içerikler ve yedekler')}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{t('Ad')}</th>
                  <th scope="col">{t('Tür')}</th>
                  <th scope="col">{t('Oluşturulma tarihi')}</th>
                  <th scope="col">{t('İşlemler')}</th>
                </tr>
              </thead>
              <tbody>
                {backups.map((b) => (
                  <tr key={b.id}>
                    <td>
                      <span className="menus-name">{b.name}</span>
                      <time className="menus-created-mobile" dateTime={b.created_at}>
                        {menuCreatedDate(b.created_at, t.locale)}
                      </time>
                    </td>
                    <td>
                      <Badge className="menus-status-badge">
                        {b.reason === 'manual' ? t('Manuel yedek') : t('Silme öncesi kurtarma')}
                      </Badge>
                    </td>
                    <td className="menus-created">
                      <time dateTime={b.created_at}>{menuCreatedDate(b.created_at, t.locale)}</time>
                    </td>
                    <td>
                      <Button
                        variant="light"
                        disabled={busy}
                        onClick={() => setConfirm({ kind: 'restore', id: b.id })}
                      >
                        {t('Geri yükle')}{' '}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!backups.length && (
            <div className="menus-list-empty">{t('Henüz yedek veya kurtarma kaydı yok.')}</div>
          )}
          <FormError state={restore.state} />
        </>
      )}
      {mode === 'assets' && (
        <AssetsWorkspace
          unused={unused}
          events={events}
          busy={busy}
          onCleanup={() => setConfirm({ kind: 'cleanup' })}
        >
          <FormError state={cleaner.state} />
        </AssetsWorkspace>
      )}
      <Dialog
        open={Boolean(confirm)}
        onOpenChange={(value) => {
          if (!busy && !value) setConfirm(null);
        }}
        labelledBy="operation-confirm"
      >
        <Text as="h2" id="operation-confirm" variant="heading">
          {confirm?.kind === 'cleanup'
            ? t('Görseller kalıcı olarak silinsin mi?')
            : confirm?.kind === 'restore'
              ? t('Yedek yeni taslak olarak geri yüklensin mi?')
              : t('Yeni menü içe aktarılsın mı?')}
        </Text>
        <p>
          {confirm?.kind === 'cleanup'
            ? t(
                'Yalnızca kullanılmayan ve yedi günden eski dosyalar silinecek. Bu işlem geri alınamaz.',
              )
            : t(
                'Mevcut menünüz ve yayınınız korunacak. Oluşturulan taslağı kontrol ettikten sonra ayrıca yayınlayabilirsiniz.',
              )}
        </p>
        <FormError
          state={
            confirm?.kind === 'restore'
              ? restore.state
              : confirm?.kind === 'cleanup'
                ? cleaner.state
                : importer.state
          }
        />
        <div className="menu-dialog-actions">
          <Button variant="light" disabled={busy} onClick={() => setConfirm(null)}>
            {t('Vazgeç')}{' '}
          </Button>
          <Button
            variant={confirm?.kind === 'cleanup' ? 'danger' : 'blue'}
            loading={busy}
            onClick={perform}
          >
            {t('Evet, onaylıyorum')}{' '}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
