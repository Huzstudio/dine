'use client';
import { useTranslations } from '@/components/i18n/provider';

import { useId, useState } from 'react';
import { Button, Dialog, Text } from '@/components/ui';
import type { Menu } from '@/lib/menu/types';
import { MenuForm } from '@/components/menu/menu-form';
import { PlanUpgradeDialog } from '@/components/billing/plan-upgrade-dialog';
import type { PlanUsage } from '@/lib/billing/usage';

export function MenuCreateDialog({
  openOnLoad = false,
  usage,
}: {
  openOnLoad?: boolean;
  usage: PlanUsage;
}) {
  const t = useTranslations();
  const [open, setOpen] = useState(openOnLoad);

  return (
    <>
      <Button
        mobileIcon="add"
        aria-label={t('Yeni menü')}
        variant="primary"
        icon="add"
        className="menus-create"
        onClick={() => setOpen(true)}
      >
        {t('Yeni menü')}{' '}
      </Button>
      {usage.full ? (
        <PlanUpgradeDialog open={open} onOpenChange={setOpen} usage={usage} />
      ) : (
        <MenuFormDialog open={open} onOpenChange={setOpen} />
      )}
    </>
  );
}

export function MenuFormDialog({
  open,
  onOpenChange,
  menu,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  menu?: Menu;
}) {
  const t = useTranslations();
  const title = useId();
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      labelledBy={t(title)}
      className="menu-edit-dialog menu-create-dialog"
    >
      <Text as="h2" variant="heading" id={t(title)}>
        {menu ? t('Menüyü düzenle') : t('Menü oluştur')}
      </Text>
      {open && (
        <MenuForm
          menu={menu}
          showHeading={false}
          onCancel={() => onOpenChange(false)}
          onSaved={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}
