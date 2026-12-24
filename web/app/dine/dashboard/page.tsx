// Reuse this visited dashboard page in the client router for up to 30 minutes.
export const unstable_dynamicStaleTime = 1800;

import { AnimatedDetails } from '@/components/ui/animated-details';
import { ButtonLink } from '@/components/ui/button';
import { getTranslations } from '@/lib/i18n/server';
import type { CSSProperties } from 'react';
import { Icon, Text } from '@/components/ui';
import { dashboardSummary } from '@/lib/dashboard/summary';
import { Overview } from '@/components/dashboard/overview';
import { homeSetupState } from '@/lib/dashboard/home-setup';
export const dynamic = 'force-dynamic';
export default async function Dashboard() {
  const t = await getTranslations();
  const summary = await dashboardSummary();
  const { completed, progress } = homeSetupState({
    ...summary,
    business: summary.user.app_metadata.business_information,
  });
  const steps = [
    {
      title: t('Restoranını Tanıt'),
      description: t('Restoranının adını ekle; dilersen iletişim bilgilerini tamamla.'),
      href: '/dine/dashboard/restaurant',
      action: t('Restoran bilgilerini düzenle'),
      help: t(
        'Bu adım restoran adı kaydedildiğinde tamamlanır. İletişim bilgileri ve logo isteğe bağlıdır.',
      ),
    },
    {
      title: t('Menünü Oluştur'),
      description: t('Kategorilerini oluştur, ürünlerini ve fiyatlarını ekle.'),
      href: summary.menus ? '/dine/dashboard/menu' : '/dine/dashboard/menu?create=1',
      action: t('Menünü düzenle'),
      help: t('En az bir menü, kategori ve ürün ekleyerek bu adımı tamamla.'),
    },
    {
      title: t('Menünü Özelleştir'),
      description: t('Renklerini, görünümünü ve menü tasarımını belirle.'),
      href: '/dine/dashboard/restaurant',
      action: t('Restoran bilgilerini düzenle'),
      help: t(
        'Restoran açıklaması, logo ve kapak görseli isteğe bağlıdır. Menü ekranından dil, tasarım ve görünür alanları düzenleyebilirsin.',
      ),
    },
    {
      title: t('Alan Adını Hazırla'),
      description: t('Menünün açılacağı adresi belirle ve alan adını etkinleştir.'),
      href: '/dine/dashboard/apps/domains',
      action: t('Alan adını düzenle'),
      help: t(
        'Alt alan adın etkinleştirildiğinde kurulum tamamlanır. Ardından Yayına Geç ile menünü onaylayarak yayınla.',
      ),
    },
  ];
  return (
    <>
      <main className="dashboard-home dashboard-start">
        {progress === 100 ? (
          <Overview summary={summary} />
        ) : (
          <>
            <header className="dashboard-start-heading">
              <Text as="h1" variant="h5" tone="bold">
                {t('Restoranını dijitale taşı.')}{' '}
              </Text>
              <Text variant="p">{t('Dijital menünü oluşturmaya buradan başla.')}</Text>
            </header>
            <section
              className="dashboard-start-hero"
              aria-label={t('Kurulum özeti')}
              data-ui-surface="dark"
            >
              <div>
                <Text as="h2" variant="h4">
                  {t('Her şey hazır, başlayalım!')}{' '}
                </Text>
                <Text as="p" variant="p">
                  {t('Restoranını tanıt, ürünlerini ekle ve menünü özelleştir.')} <br />
                  {t('Birkaç basit adımda QR menün müşterilerinle buluşmaya hazır.')}{' '}
                </Text>
              </div>
              <div
                className="dashboard-setup-progress"
                role="progressbar"
                aria-label={t('Kurulum tamamlanma oranı')}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
                style={{ '--setup-progress': `${progress}%` } as CSSProperties}
              >
                <span>
                  {progress}
                  <small>%</small>
                </span>
              </div>
              <div className="dashboard-setup-meta">
                <span>
                  <Icon name="Documents_Document-1-Copy_Outlined" size={16} />
                  <strong>{t('4 adım')}</strong>
                </span>
                <span>
                  <Icon name="Interface_essential_Clock_Outlined" size={16} />
                  {t('Yaklaşık 5 dakika')}{' '}
                </span>
              </div>
            </section>
            <section className="dashboard-start-steps" aria-label={t('Başlangıç adımları')}>
              {steps.map((step, index) => (
                <AnimatedDetails key={t(step.title)} className="dashboard-setup-step">
                  <summary>
                    <Icon name="add" size={20} />
                    <span className="dashboard-step-body">
                      <span className="dashboard-step-heading">
                        <span className="dashboard-step-title">
                          <span>{String(index + 1).padStart(2, '0')}</span> {t(step.title)}
                        </span>
                        <span
                          className={`dashboard-step-status ${completed[index] ? 'dashboard-step-status--done' : ''}`}
                        >
                          <Icon
                            name={
                              completed[index]
                                ? 'check'
                                : 'Interface_essential_Unavailable_Outlined'
                            }
                            size={16}
                          />
                          {completed[index] ? t('Tamamlandı') : t('Başlamadı')}
                        </span>
                      </span>
                      <span className="dashboard-step-description">{t(step.description)}</span>
                    </span>
                  </summary>
                  <div className="dashboard-step-actions">
                    <p>{t(step.help)}</p>
                    <ButtonLink navigation="client" variant="primary" className="" href={step.href}>
                      {t(step.action)}
                    </ButtonLink>
                    {index === 2 && (
                      <ButtonLink
                        navigation="client"
                        variant="light"
                        className=""
                        href="/dine/dashboard/apps/qr"
                      >
                        {t('QR renklerini düzenle')}{' '}
                      </ButtonLink>
                    )}
                  </div>
                </AnimatedDetails>
              ))}
            </section>
          </>
        )}
      </main>
    </>
  );
}
