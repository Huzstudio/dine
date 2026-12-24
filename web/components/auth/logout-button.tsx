'use client';
import { useTranslations } from '@/components/i18n/provider';

import { Button } from '@/components/ui';
import { logout } from '@/app/dine/auth/actions';

export function LogoutButton() {
  const t = useTranslations();
  return (
    <form action={logout}>
      <Button type="submit">{t('Çıkış yap')}</Button>
    </form>
  );
}
