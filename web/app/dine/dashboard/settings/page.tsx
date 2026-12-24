import { getTranslations } from '@/lib/i18n/server';
import { SettingsLink } from '@/components/settings/settings-link';
import { Text, type IconName } from '@/components/ui';
import { LogoutOption } from '@/components/settings/logout-option';
const settings: {
  title: string;
  description: string;
  href: string;
  icon: IconName;
  tone: 'blue' | 'purple';
}[] = [
  {
    title: 'Menü işlemleri',
    description: 'Excel/CSV aktarımı, yedekler, kurtarma ve görsel temizliği.',
    href: '/dine/dashboard/settings/operations',
    icon: 'Interface_essential_Dashboard_Open',
    tone: 'blue',
  },
  {
    title: 'Üyelik',
    description: 'Mevcut aboneliğinizi, yenilemeyi ve ödeme bilgilerini yönetin.',
    href: '/dine/dashboard/settings/membership',
    icon: 'Interface_essential_Space-Shuttle_Outlined',
    tone: 'blue',
  },
  {
    title: 'Hesap',
    description: 'Profil bilgilerinizi görüntüleyin ve güncelleyin.',
    href: '/dine/dashboard/settings/account',
    icon: 'User_Person_Filled',
    tone: 'blue',
  },
  {
    title: 'Şifre ve güvenlik',
    description: 'Şifrenizi güncelleyin ve hesabınıza erişimi koruyun.',
    href: '/dine/dashboard/settings/security',
    icon: 'Interface_essential_Lock_Outlined',
    tone: 'purple',
  },
];
export default async function SettingsPage() {
  const t = await getTranslations();
  return (
    <main className="menu-page settings-index">
      <Text as="h1" variant="h5" tone="bold">
        {t('Hesap ve işletme ayarları')}{' '}
      </Text>
      <nav className="settings-links" aria-label={t('Hesap ayarları')}>
        {settings.map((item) => (
          <SettingsLink
            key={item.href}
            href={item.href}
            title={t(item.title)}
            description={t(item.description)}
            icon={item.icon}
            tone={item.tone}
            iconClassName={item.title === 'Üyelik' ? 'dashboard-membership-icon' : undefined}
          />
        ))}
        <LogoutOption />
      </nav>
    </main>
  );
}
