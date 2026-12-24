// Reuse this visited dashboard page in the client router for up to 30 minutes.
export const unstable_dynamicStaleTime = 1800;

import { serverApplicationPath } from '@/lib/domains/server-navigation';
import { EmptyState } from '@/components/ui/empty-state';
import { ButtonLink } from '@/components/ui/button';
import { getTranslations } from '@/lib/i18n/server';
import { Text } from '@/components/ui';
import { notFound, redirect } from 'next/navigation';
import { QR_DESIGNS, qrDesign, canUseQrDesign } from '@/lib/qr/designs';
import { QrEditor } from '@/components/qr/qr-editor';
import { ownedQr } from '@/lib/qr/data';
export const dynamic = 'force-dynamic';
export default async function QrEditPage({ params }: { params: Promise<{ design: string }> }) {
  const { design: requested } = await params;
  const design = qrDesign(requested);
  if (design !== requested) notFound();
  const t = await getTranslations();
  const { active, link } = await ownedQr();
  if (active && !canUseQrDesign(design, active.paid))
    redirect(await serverApplicationPath('/dine/dashboard/membership'));
  return (
    <main className="menu-page qr-workspace-page">
      <header className="menu-page-header">
        <div>
          <Text as="h1" variant="heading">
            {t('QR kod düzenle')} · {QR_DESIGNS.find((item) => item.id === design)?.name}{' '}
          </Text>
          <Text as="p" variant="description">
            {t('Müşterilerinizi yayındaki menünüze ulaştıran kalıcı QR kodunuzu hazırlayın.')}{' '}
          </Text>
        </div>
        <ButtonLink navigation="client" variant="light" href="/dine/dashboard/apps/qr">
          {t('Tasarımlara dön')}
        </ButtonLink>
      </header>
      {active ? (
        <QrEditor
          key={design}
          design={design}
          link={link}
          destination={active.destination}
          company={active.business.company_name}
          hasLogo={Boolean(active.business.logo_key)}
        />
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
