'use client';

import { FormFeedback } from '@/components/ui/form-feedback';
import { useState, useTransition } from 'react';
import { useRouter } from '@/components/navigation/link';
import { Dropdown, type DropdownItem } from '@/components/ui/dropdown';
import { Text } from '@/components/ui/text';
import { useTranslations } from '@/components/i18n/provider';
import styles from './site-account-menu.module.css';
import { siteNavigation } from './site-navigation';
import { logout } from '@/app/dine/auth/actions';

export function SiteAccountMenu({
  mobile = false,
  signedIn = true,
}: {
  logo?: string;
  name?: string;
  mobile?: boolean;
  signedIn?: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState('');
  return (
    <div className={styles.root}>
      <Dropdown
        label={t(mobile ? 'Menü' : 'Hesap menüsü')}
        icon="Interface_essential_Menu-1_Outlined"
        iconRotation={90}
        triggerIconSize={20}
        triggerVariant="ghost"
        disabled={pending}
        items={[
          ...(mobile
            ? siteNavigation.map(([slug, title, icon]) => ({
                id: slug,
                label: t(title),
                icon,
                onSelect: () => router.push(`/dine/${slug}`),
              }))
            : []),
          ...(signedIn
            ? ([
                {
                  id: 'dashboard',
                  label: t('Kontrol paneli'),
                  icon: 'Interface_essential_Dashboard_Open',
                  onSelect: () => router.push('/dine/dashboard'),
                },
                {
                  id: 'menus',
                  label: t('Menülerim'),
                  icon: 'Interface_essential_Book_Outlined',
                  onSelect: () => router.push('/dine/dashboard/menu'),
                },
                {
                  id: 'account',
                  label: t('Hesap ayarları'),
                  icon: 'Settings_Filled',
                  onSelect: () => router.push('/dine/dashboard/settings/account'),
                },
                {
                  id: 'help',
                  label: t('Yardım merkezi'),
                  icon: 'Interface_essential_Information-circle_Outlined',
                  onSelect: () => router.push('/dine/help'),
                },
                {
                  id: 'logout',
                  icon: 'Interface_essential_Logout_Outlined',
                  label: t('Çıkış yap'),
                  onSelect: () => {
                    setError('');
                    startTransition(async () => {
                      try {
                        await logout();
                      } catch (error) {
                        // Next redirects are handled by the action transport. Real failures remain visible.
                        if (error instanceof Error && error.message === 'NEXT_REDIRECT')
                          throw error;
                        setError(t('Çıkış yapılamadı. Lütfen tekrar deneyin.'));
                      }
                    });
                  },
                },
              ] satisfies DropdownItem[])
            : [
                {
                  id: 'help',
                  label: t('Yardım merkezi'),
                  icon: 'Interface_essential_Information-circle_Outlined' as const,
                  onSelect: () => router.push('/dine/help'),
                },
                {
                  id: 'login',
                  label: t('Giriş yap'),
                  icon: 'Interface_essential_Dashboard_Open' as const,
                  onSelect: () => router.push('/dine/auth/login'),
                },
                {
                  id: 'signup',
                  label: t('Ücretsiz başla'),
                  icon: 'User_Add-Person_Outlined' as const,
                  onSelect: () => router.push('/dine/auth/signup'),
                },
              ]),
        ]}
      />
      {pending && (
        <Text variant="description" role="status">
          {t('Çıkış yapılıyor…')}
        </Text>
      )}
      {error && <FormFeedback message={error} error />}
    </div>
  );
}
