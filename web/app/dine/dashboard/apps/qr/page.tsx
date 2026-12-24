// Reuse this visited dashboard page in the client router for up to 30 minutes.
export const unstable_dynamicStaleTime = 1800;

import { EmptyState } from '@/components/ui/empty-state';
import { ButtonLink } from '@/components/ui/button';
import { getTranslations } from '@/lib/i18n/server';
import { Text } from '@/components/ui';
import { QrGallery } from '@/components/qr/qr-gallery';
import { ownedQr } from '@/lib/qr/data';
export const dynamic = 'force-dynamic';
export default async function QrPage() {
  const t = await getTranslations();
  const { active } = await ownedQr();
  return (
    <main className="menu-page qr-workspace-page">
      <header className="menu-page-header">
        <div>
          <Text as="h1" variant="heading">
            {t('QR kod')}{' '}
          </Text>
          <Text as="p" variant="description">
            {t('Müşterilerinizi yayındaki menünüze ulaştıran kalıcı QR kodunuzu hazırlayın.')}{' '}
          </Text>
        </div>
      </header>
      {active ? (
        <QrGallery paid={active.paid} />
      ) : (
        <EmptyState>
          <Text as="h2" variant="heading">
            {t('Önce menünüzü yayınlayın')}{' '}
          </Text>
          <Text as="p" variant="description">
            {t(
              'QR oluşturmak için aktif restoran alan adı ve en az bir yayındaki menü gerekir.',
            )}{' '}
          </Text>
          <ButtonLink navigation="client" variant="blue" href="/dine/dashboard/menu">
            {t('Menülerime git')}{' '}
          </ButtonLink>
        </EmptyState>
      )}
    </main>
  );
}
