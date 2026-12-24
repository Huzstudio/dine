'use client';
import { useId, useRef, useState, type ReactNode } from 'react';
import { Button, Dialog, Icon, Text } from '@/components/ui';
import { useTranslations } from '@/components/i18n/provider';
import styles from './renewal-preferences-dialog.module.css';

export function RenewalPreferencesDialog({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  function changeOpen(value: boolean) {
    setOpen(value);
    if (!value) requestAnimationFrame(() => trigger.current?.focus());
  }
  return (
    <>
      <Button ref={trigger} variant="light" onClick={() => changeOpen(true)} aria-haspopup="dialog">
        {t('Yenileme tercihleri')}
      </Button>
      <Dialog
        open={open}
        onOpenChange={changeOpen}
        labelledBy={titleId}
        describedBy={descriptionId}
      >
        <div className={styles.content}>
          <div className={styles.heading}>
            <Icon name="refresh" size={22} />
            <Text as="h2" variant="h6" tone="bold" id={titleId}>
              {t('Yenileme tercihleri')}
            </Text>
          </div>
          <p id={descriptionId}>{t('Üyeliğinizin bir sonraki dönemini siz yönetin.')}</p>
          {children}
          <div className={styles.footer}>
            <Button variant="ghost" onClick={() => changeOpen(false)}>
              {t('Kapat')}
            </Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
