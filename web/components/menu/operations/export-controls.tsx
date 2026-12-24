'use client';
import { browserApplicationPath } from '@/lib/domains/navigation';
import { FormFeedback } from '@/components/ui/form-feedback';
import { Badge } from '@/components/ui/badge';

import { useTranslations } from '@/components/i18n/provider';

import Link from '@/components/navigation/link';
import { useRef, useState, useTransition } from 'react';
import { Button, Checkbox } from '@/components/ui';
import { createBackups } from '@/app/dine/dashboard/settings/operations/batch-actions';
import { useMenuMutation, FormError } from '../feedback';
import { menuCreatedDate } from '@/lib/menu/display';
import { MenuFilters } from '../list-filters';
import type { MenuListFilters } from '@/lib/menu/list-filters';
export function BackupControls({
  menus,
  filters,
  selectionKey,
}: {
  menus: { id: string; name: string; created_at: string; status: string }[];
  filters: MenuListFilters;
  selectionKey: string;
}) {
  const t = useTranslations();
  const [selection, setSelection] = useState<{ key: string; ids: string[] }>({
    key: selectionKey,
    ids: [],
  });
  // Reset selection on search/page changes without remounting the focused search field.
  if (selection.key !== selectionKey) {
    setSelection({ key: selectionKey, ids: [] });
  }
  const selected = selection.key === selectionKey ? selection.ids : [];
  function setSelected(ids: string[]) {
    setSelection({ key: selectionKey, ids });
  }
  const [error, setError] = useState('');
  const [downloading, startDownload] = useTransition();
  const downloadingRef = useRef(false);
  const backup = useMenuMutation(createBackups);
  const busy = backup.pending || downloading;
  async function download(format: string) {
    if (downloadingRef.current) return;
    downloadingRef.current = true;
    setError('');
    startDownload(async () => {
      try {
        const params = new URLSearchParams({ format });
        selected.forEach((id) => params.append('menu_id', id));
        const response = await fetch(
          browserApplicationPath(`/dine/dashboard/settings/operations/export-selected?${params}`),
        );
        if (!response.ok || response.redirected) throw new Error('download');
        const url = URL.createObjectURL(await response.blob());
        const link = document.createElement('a');
        link.href = url;
        link.download = selected.length > 1 ? 'menuler.zip' : `menu.${format}`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      } catch {
        setError(
          t('Dosya indirilemedi. İşlem sınırını ve bağlantınızı kontrol edip tekrar deneyin.'),
        );
      } finally {
        downloadingRef.current = false;
      }
    });
  }
  return (
    <>
      <div className="operations-toolbar">
        <MenuFilters filters={filters} />
        <div className="operations-selection">
          {selected.length > 0 && (
            <span aria-live="polite">
              {selected.length} {t('menü seçildi')}
            </span>
          )}
          <div className="menu-form-actions">
            {['csv', 'xlsx', 'json'].map((format) => (
              <Button
                key={format}
                variant="light"
                disabled={!selected.length || busy}
                onClick={() => download(format)}
              >
                {format.toUpperCase()} {t('indir')}{' '}
              </Button>
            ))}
            <Button
              variant="blue"
              disabled={!selected.length || downloading}
              loading={backup.pending}
              onClick={() => {
                const form = new FormData();
                selected.forEach((id) => form.append('menu_id', id));
                backup.submit(form);
              }}
            >
              {t('Yedekle')}{' '}
            </Button>
          </div>
        </div>
      </div>
      <FormError state={backup.state} />
      {error && <FormFeedback message={error} error />}
      <div className="menus-table-scroll">
        <table className="menus-table operations-menu-table">
          <caption className="menus-visually-hidden">
            {t('Dışa aktarılacak ve yedeklenecek menüler')}{' '}
          </caption>
          <thead>
            <tr>
              <th scope="col">
                <Checkbox
                  appearance="checkbox"
                  aria-label={t('Bu sayfadaki tüm menüleri seç')}
                  disabled={!menus.length || busy}
                  checked={menus.length > 0 && selected.length === menus.length}
                  ref={(node) => {
                    if (node)
                      node.indeterminate = selected.length > 0 && selected.length < menus.length;
                  }}
                  onChange={(e) => setSelected(e.target.checked ? menus.map((m) => m.id) : [])}
                />
              </th>
              <th scope="col">{t('Ad')}</th>
              <th scope="col">{t('Durum')}</th>
              <th scope="col">{t('Oluşturulma tarihi')}</th>
            </tr>
          </thead>
          <tbody>
            {menus.map((m) => (
              <tr key={m.id} data-selected={selected.includes(m.id)}>
                <td>
                  <Checkbox
                    appearance="checkbox"
                    aria-label={t('{0} menüsünü seç', { 0: m.name })}
                    disabled={busy}
                    checked={selected.includes(m.id)}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? [...selected, m.id]
                          : selected.filter((id) => id !== m.id),
                      )
                    }
                  />
                </td>
                <td>
                  <Link className="menus-name" href={`/dine/dashboard/menu/${m.id}`}>
                    {m.name}
                  </Link>
                  <time className="menus-created-mobile" dateTime={m.created_at}>
                    {menuCreatedDate(m.created_at, t.locale)}
                  </time>
                </td>
                <td>
                  <Badge
                    compactOnMobile
                    variant={m.status === 'Etkin' ? 'green' : 'default'}
                    className={`menus-status-badge ${m.status === 'Etkin' ? 'menus-status-badge--active' : ''}`}
                  >
                    {t(m.status)}
                  </Badge>
                </td>
                <td className="menus-created">
                  <time dateTime={m.created_at}>{menuCreatedDate(m.created_at, t.locale)}</time>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!menus.length && <div className="menus-list-empty">{t('Menü bulunamadı.')}</div>}
      <p className="asset-note">
        {t(
          'Birden fazla menü ayrı dosyalar olarak ZIP içinde indirilir. JSON tüm menü ayarlarını içerir; görsel dosyalarını içermez.',
        )}{' '}
      </p>
    </>
  );
}
