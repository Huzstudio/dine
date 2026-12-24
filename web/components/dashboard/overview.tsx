import { ButtonLink } from '@/components/ui/button';
import { getTranslations } from '@/lib/i18n/server';
import Link from '@/components/navigation/link';
import QRCode from 'qrcode';
import { Icon, Text } from '@/components/ui';
import { publicationDate } from '@/lib/menu/publication-display';
import { businessInformationSchema } from '@/lib/auth/business-information';
import type { DashboardSummary } from '@/lib/dashboard/summary';
import styles from './overview.module.css';

export async function Overview({ summary }: { summary: DashboardSummary }) {
  const t = await getTranslations();
  const business = businessInformationSchema.safeParse(
    summary.user.app_metadata.business_information,
  );
  const name = business.success ? business.data.company_name : t('Restoranınız');
  const qr = summary.ready
    ? await QRCode.toString(summary.link, {
        type: 'svg',
        margin: 1,
        errorCorrectionLevel: 'M',
        color: { dark: '#202628', light: '#ffffff' },
      })
    : null;
  const address = summary.destination ? new URL(summary.destination).hostname : null;
  return (
    <section className={styles.overview} aria-label={t('Restoran genel bakışı')}>
      <header className={styles.header}>
        <div>
          <Text as="h1" className={styles.title}>
            {name}
          </Text>
          <p>{t('Menünüz, adresiniz ve masalarınıza ulaşan her şey.')}</p>
        </div>
        <div className={styles.headerActions}>
          <ButtonLink
            navigation="client"
            href="/dine/dashboard/menu?create=1"
            variant="light"
            className=""
          >
            {t('Yeni menü')}
          </ButtonLink>
          <ButtonLink
            navigation="client"
            href="/dine/dashboard/menu"
            variant="primary"
            className=""
          >
            {t('Menülerim')}
            <Icon name="Arrows-chevron_Arrow-Right_Outlined" size={18} />
          </ButtonLink>
        </div>
      </header>

      <dl className={styles.numbers}>
        {[
          [t('Menü'), summary.menus],
          [t('Kategori'), summary.categories],
          [t('Ürün'), summary.products],
          [t('Yayındaki menü'), summary.published],
        ].map(([label, count]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{count}</dd>
          </div>
        ))}
      </dl>

      <div className={styles.workspace}>
        <section className={styles.publication} aria-labelledby="publication-title">
          <div className={styles.publicationTop}>
            <span className={styles.eyebrow}>{t('Müşteri deneyimi')}</span>
            <span className={styles.status} data-live={summary.ready}>
              <i />
              {summary.ready ? t('Yayında') : t('Taslak')}
            </span>
          </div>
          <Text as="h2" id="publication-title" className={styles.publicationTitle}>
            {summary.ready ? t('Menünüz yayında.') : t('Sıradaki adım: yayın.')}
          </Text>
          <p className={styles.publicationDescription}>
            {summary.ready
              ? t('Misafirleriniz güncel menünüze bu adresten ulaşabilir.')
              : t('Menünüzü kontrol edin, ardından Menülerim sayfasından yayınlayın.')}
          </p>
          <div className={styles.address}>
            <span>{t('Menü adresi')}</span>
            {summary.ready && summary.destination ? (
              <a href={summary.destination} target="_blank" rel="noopener noreferrer">
                {address}
                <Icon name="Arrows-chevron_Arrow-Right_Outlined" size={20} />
              </a>
            ) : (
              <Link href="/dine/dashboard/apps/domains">
                {t('Adresinizi düzenleyin')}
                <Icon name="Arrows-chevron_Arrow-Right_Outlined" size={20} />
              </Link>
            )}
          </div>
          <div className={styles.publicationBottom}>
            <span>
              {summary.latest
                ? `${t('Son yayın:')} ${publicationDate(summary.latest, t.locale)}`
                : t('Henüz yayın yapılmadı.')}
            </span>
            <Link href="/dine/dashboard/menu">
              {t('Menüyü düzenle')}
              <Icon name="Edit_Edit_Outlined" size={16} />
            </Link>
          </div>
        </section>

        <section className={styles.share} aria-labelledby="share-title">
          <span className={styles.eyebrow}>{t('Masadan menüye')}</span>
          {qr ? (
            <div
              className={styles.qr}
              role="img"
              aria-label={t('Kalıcı menü QR kodu')}
              dangerouslySetInnerHTML={{ __html: qr }}
            />
          ) : (
            <div className={styles.qrPlaceholder}>
              <Icon name="Layout_grid-4_Outlined" size={48} />
              <span>{t('Yayınladığınızda QR kodunuz burada.')}</span>
            </div>
          )}
          <Text as="h2" id="share-title" className={styles.shareTitle}>
            {t('Bir kez basın. Hep güncel kalsın.')}
          </Text>
          <p>{t('Menünüz değişse de masalarınızdaki QR kod aynı kalır.')}</p>
          <div className={styles.qrActions}>
            <ButtonLink
              navigation="client"
              href="/dine/dashboard/apps/qr"
              variant="light"
              className=""
            >
              {t('QR tasarla')}
            </ButtonLink>
            {summary.ready && (
              <ButtonLink
                href="/dine/dashboard/apps/qr/export?format=png&download=1"
                variant="primary"
                className=""
              >
                <Icon name="Interface_essential_Download_Filled" size={16} />
                {t('PNG indir')}
              </ButtonLink>
            )}
          </div>
          {summary.ready && (
            <a
              className={styles.permanentLink}
              href={summary.link}
              target="_blank"
              rel="noopener noreferrer"
            >
              {t('Kalıcı menü bağlantısını aç')}
              <Icon name="Arrows-chevron_Arrow-Right_Outlined" size={14} />
            </a>
          )}
        </section>
      </div>

      <nav className={styles.shortcuts} aria-label={t('Hızlı işlemler')}>
        {[
          {
            href: '/dine/dashboard/restaurant',
            title: 'Restoran bilgileri',
            text: 'Restoranınızın kimliği ve iletişim bilgileri',
          },
          {
            href: '/dine/dashboard/apps/domains',
            title: 'Alan adı yönetimi',
            text: 'Menünüzün internetteki adresi',
          },
          {
            href: '/dine/dashboard/apps/qr',
            title: 'QR kod',
            text: 'Masalarınız için tasarlayın, indirin',
          },
        ].map((item) => (
          <Link key={item.href} href={item.href}>
            <span>
              <strong>{t(item.title)}</strong>
              <small>{t(item.text)}</small>
            </span>
            <Icon name="Arrows-chevron_Arrow-Right_Outlined" size={20} />
          </Link>
        ))}
      </nav>
    </section>
  );
}
