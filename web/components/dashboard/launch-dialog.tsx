'use client';
import { ButtonLink } from '@/components/ui/button';
import { useTranslations } from '@/components/i18n/provider';

import { useEffect, useEffectEvent, useId, useRef, useState, useTransition } from 'react';
import Link from '@/components/navigation/link';
import { usePathname } from '@/components/navigation/link';
import { MENU_PAGE_SIZE } from '@/lib/menu/management';
import { Button, Dialog, Icon, Select, Text } from '@/components/ui';
import { launchDetails } from '@/app/dine/dashboard/launch-actions';
import { PublicationPanel } from '@/components/menu/publication-panel';
import type { MenuDraft } from '@/lib/menu/publication';
import { FormError } from '@/components/menu/feedback';

type Details = {
  page: number;
  count: number;
  menus: { id: string; name: string }[];
  menuId: string | null;
  draft: Omit<MenuDraft, 'snapshot'> | null;
  publicUrl: string | null;
  issues: string[];
};
export function LaunchDialog({
  ready,
  publishUpdates = false,
}: {
  ready: boolean;
  publishUpdates?: boolean;
}) {
  const t = useTranslations();
  const title = useId();
  const routeMenuId = usePathname().match(/^\/dine\/dashboard\/menu\/([a-f0-9-]{36})(?:\/|$)/)?.[1];
  const [open, setOpen] = useState(false);
  const [details, setDetails] = useState<Details | null>(null);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const requestSequence = useRef(0);
  const inFlight = useRef<string | null>(null);
  function load(menuId?: string, page = details?.page ?? 1) {
    const key = JSON.stringify([menuId, page]);
    if (inFlight.current === key) return;
    inFlight.current = key;
    const sequence = ++requestSequence.current;
    setError('');
    startTransition(async () => {
      try {
        const result = await launchDetails(menuId, page);
        if (sequence === requestSequence.current) setDetails(result);
      } catch {
        if (sequence !== requestSequence.current) return;
        setDetails(null);
        setError(t('Yayın bilgileri alınamadı. Tekrar deneyin.'));
      } finally {
        if (sequence === requestSequence.current) inFlight.current = null;
      }
    });
  }
  const refresh = useEffectEvent(() => load(details?.menuId ?? routeMenuId));
  useEffect(() => {
    if (!open) return;
    let timer: ReturnType<typeof setTimeout>;
    const onFocus = () => {
      clearTimeout(timer);
      timer = setTimeout(() => refresh(), 150);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') onFocus();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [open]);
  return (
    <>
      <Button
        variant="light"
        onClick={() => {
          setOpen(true);
          load(routeMenuId, 1);
        }}
      >
        {publishUpdates ? t('Güncellemeleri yayınla') : ready ? t('Yayını Yönet') : t('Yayına Geç')}
        <Icon name="Arrows-chevron_Arrow-Right_Outlined" size={20} />
      </Button>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!pending) setOpen(value);
        }}
        labelledBy={t(title)}
      >
        <div className="launch-dialog-heading">
          <Text as="h2" variant="h5" tone="bold" id={t(title)}>
            {t('Menünü yayınla')}{' '}
          </Text>
          <Button
            variant="light"
            iconOnly
            aria-label={t('Yayın penceresini kapat')}
            disabled={pending}
            onClick={() => setOpen(false)}
          >
            {t('×')}{' '}
          </Button>
        </div>
        <p>
          {t(
            'Onayladığında kaydedilmiş menün müşterilerinize açılır. Taslak değişiklikler yeniden yayınlayana kadar görünmez.',
          )}{' '}
        </p>
        {pending && <p role="status">{t('Yayın bilgileri yükleniyor…')}</p>}
        <FormError state={{ error }} />
        {error && (
          <Button variant="light" disabled={pending} onClick={() => load()}>
            {t('Tekrar dene')}{' '}
          </Button>
        )}
        {details && (
          <>
            {details.menus.length > 0 && (
              <div className="launch-menu-picker">
                <Select
                  aria-label={t('Yayınlanacak menü')}
                  disabled={pending}
                  value={details.menuId ?? ''}
                  options={details.menus.map((menu) => ({ value: menu.id, label: menu.name }))}
                  onValueChange={(id) => load(id)}
                />
                {details.menuId && (
                  <ButtonLink
                    href={`/dine/preview/menu/${details.menuId}`}
                    navigation="client"
                    variant="light"
                    target="_blank"
                    rel="noopener noreferrer"
                    prefetch={false}
                  >
                    {t('Önizle')}{' '}
                  </ButtonLink>
                )}
              </div>
            )}
            {details.count > MENU_PAGE_SIZE && (
              <div className="menu-dialog-actions" aria-label={t('Yayın menü sayfaları')}>
                <Button
                  variant="light"
                  disabled={pending || details.page <= 1}
                  onClick={() => load(undefined, details.page - 1)}
                >
                  {t('Önceki menüler')}{' '}
                </Button>
                <span>
                  {details.page} / {Math.ceil(details.count / MENU_PAGE_SIZE)}
                </span>
                <Button
                  variant="light"
                  disabled={pending || details.page * MENU_PAGE_SIZE >= details.count}
                  onClick={() => load(undefined, details.page + 1)}
                >
                  {t('Sonraki menüler')}{' '}
                </Button>
              </div>
            )}
            {details.issues.length > 0 && (
              <div className="launch-checks">
                <p>{t('Yayınlamadan önce kurulumu tamamlayın:')}</p>
                <ul>
                  {details.issues.map((issue) => (
                    <li key={issue}>{issue}</li>
                  ))}
                </ul>
                <Link href="/dine/dashboard" onClick={() => setOpen(false)}>
                  {t('Kurulum adımlarına git')}{' '}
                </Link>
              </div>
            )}
            {details.draft && details.menuId && (
              <PublicationPanel
                key={details.menuId + details.draft.source_token}
                menuId={details.menuId}
                draft={details.draft}
                domainActive={Boolean(details.publicUrl)}
                blocked={pending || details.issues.length > 0}
                onChanged={() => load(details.menuId ?? undefined)}
              />
            )}
            {!details.menus.length && (
              <Link href="/dine/dashboard/menu?create=1" onClick={() => setOpen(false)}>
                {t('İlk menünü oluştur')}{' '}
              </Link>
            )}
          </>
        )}
      </Dialog>
    </>
  );
}
