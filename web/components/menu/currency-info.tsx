'use client';
import styles from './currency-info.module.css';
import { componentClasses } from '@/components/ui/component-classes';
import { useTranslations } from '@/components/i18n/provider';

import { useId, useState } from 'react';
import { Button, Dialog, Icon, Text } from '@/components/ui';

const description = 'Para birimini değiştirmek fiyat tutarlarını dönüştürmez.';

export function CurrencyInfo() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const title = useId();

  return (
    <>
      <span className={componentClasses(styles, 'currency-info-button')} data-tooltip={description}>
        <Button
          variant="ghost"
          size="small"
          iconOnly
          type="button"
          aria-label={t('Para birimi açıklaması')}
          aria-haspopup="dialog"
          onClick={() => setOpen(true)}
        >
          <Icon name="Interface_essential_Information-circle_Outlined" size={18} />
        </Button>
      </span>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        labelledBy={t(title)}
        className="menu-edit-dialog currency-info-dialog"
      >
        <Text as="h2" variant="heading" id={t(title)}>
          {t('Para birimi')}{' '}
        </Text>
        <Text as="p" variant="description">
          {description}
        </Text>
        <div className="menu-dialog-actions">
          <Button variant="light" onClick={() => setOpen(false)}>
            {t('Kapat')}{' '}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
