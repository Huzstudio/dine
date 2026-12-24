import { getTranslations } from '@/lib/i18n/server';
import { SettingsLink } from '@/components/settings/settings-link';
import { Text } from '@/components/ui';
const operations = [
  {
    title: 'Excel / CSV içe aktarma',
    description: 'Dosyanızı önizleyin ve yeni bir menü oluşturun.',
    path: 'import',
    tone: 'blue' as const,
  },
  {
    title: 'Dışa aktarma ve yedekleme',
    description: 'Menülerinizi seçin, indirin veya güvenle yedekleyin.',
    path: 'backups',
    tone: 'purple' as const,
  },
  {
    title: 'Silinen içerikler ve yedekler',
    description: 'Yedeklerinizi ve silinen içeriklerinizi geri yükleyin.',
    path: 'recovery',
    tone: 'blue' as const,
  },
  {
    title: 'Görsel temizliği ve işlem izleme',
    description: 'Kullanılmayan görselleri inceleyin ve son işlemleri takip edin.',
    path: 'assets',
    tone: 'purple' as const,
  },
];
export default async function OperationsPage() {
  const t = await getTranslations();
  return (
    <main className="menu-page settings-index">
      <Text as="h1" variant="h5" tone="bold">
        {t('Menü işlemleri')}{' '}
      </Text>
      <nav className="settings-links" aria-label={t('Menü işlemleri')}>
        {operations.map((item) => (
          <SettingsLink
            key={item.path}
            href={`/dine/dashboard/settings/operations/${item.path}`}
            title={t(item.title)}
            description={t(item.description)}
            icon="Interface_essential_Dashboard_Open"
            tone={item.tone}
          />
        ))}
      </nav>
    </main>
  );
}
