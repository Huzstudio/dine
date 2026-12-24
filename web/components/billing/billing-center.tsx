import Link from '@/components/navigation/link';
import { Badge, ButtonLink, Icon, Text } from '@/components/ui';
import type { translator } from '@/lib/i18n/translate';
import type { BillingOverview } from '@/lib/billing/history-types';
import { billingMoney, billingOrderStatus } from '@/lib/billing/history-types';
import { InvoiceDownload } from './invoice-download';
import { CardUpdateButton } from './subscription-controls';
import styles from './billing-center.module.css';

type Props = { data: BillingOverview; t: ReturnType<typeof translator> };
export function BillingCenter({ data, t }: Props) {
  const sub = data.subscription;
  const date = (value: string) =>
    new Intl.DateTimeFormat(t.locale === 'tr' ? 'tr-TR' : t.locale === 'ru' ? 'ru-RU' : 'en-US', {
      dateStyle: 'long',
      timeZone: 'Europe/Istanbul',
    }).format(new Date(value));
  const money = (amount: number, currency: string) => billingMoney(amount, currency, t.locale);
  const states: Record<string, string> = {
    active: 'Etkin',
    canceled: 'İptal edildi',
    past_due: 'Ödeme bekleniyor',
    unpaid: 'Ödenmedi',
    paused: 'Duraklatıldı',
    trialing: 'Deneme',
  };
  const statuses: Record<string, string> = {
    paid: 'Ödendi',
    refunded: 'İade edildi',
    partial_refund: 'Kısmi iade',
    pending: 'Bekliyor',
    draft: 'Taslak',
    void: 'Geçersiz',
    unpaid: 'Ödenmedi',
    partially_paid: 'Kısmen ödendi',
  };
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.back} href="/dine/dashboard/settings/membership">
          <Icon name="Arrows-chevron_Arrow-Left_Outlined" size={16} />
          {t('Üyelik ayarları')}
        </Link>
        <div className={styles.headingRow}>
          <div>
            <Text as="h1" variant="h4" tone="bold">
              {t('Ödeme ve faturalar')}
            </Text>
            <p>{t('Planınız, ödeme yönteminiz ve tüm faturalarınız. Tek bir yerde.')}</p>
          </div>
          <span className={styles.secure}>
            <Icon name="Interface_essential_Shield_Outlined" size={16} />
            {t('Güvenli faturalandırma')}
          </span>
        </div>
      </header>
      {data.unavailable ? (
        <section className={styles.notice} role="alert">
          <Icon name="Interface_essential_Information-circle_Outlined" size={24} />
          <div>
            <Text as="h2" variant="h6" tone="bold">
              {t('Ödeme bilgilerine şu anda ulaşılamıyor.')}
            </Text>
            <p>{t('Aboneliğiniz bundan etkilenmez. Biraz sonra tekrar deneyin.')}</p>
          </div>
          <ButtonLink href="/dine/dashboard/settings/billing" variant="light">
            {t('Tekrar dene')}
          </ButtonLink>
        </section>
      ) : (
        <>
          <div className={styles.summaryGrid}>
            <section className={styles.plan} aria-labelledby="billing-plan-title">
              <div className={styles.planTop}>
                <span className={styles.eyebrow}>{t('MEVCUT PLANINIZ')}</span>
                <Badge
                  variant={
                    sub?.status === 'active'
                      ? 'green'
                      : sub?.status === 'past_due'
                        ? 'red'
                        : 'default'
                  }
                >
                  {t(sub ? (states[sub.status] ?? 'Abonelik') : 'Ücretsiz')}
                </Badge>
              </div>
              <div className={styles.planMiddle}>
                <div>
                  <Text as="h2" variant="h5" tone="bold" surface="dark" id="billing-plan-title">
                    Dine {sub ? 'Pro' : 'Free'}
                  </Text>
                  <p className={styles.planPeriod}>
                    {t(
                      sub
                        ? sub.plan === 'annual'
                          ? 'Annual membership'
                          : 'Monthly membership'
                        : 'Temel menü yönetimi',
                    )}
                  </p>
                </div>
                <span className={styles.planEmblem} aria-hidden="true">
                  <Icon name="Interface_essential_Space-Shuttle_Outlined" size={36} />
                </span>
              </div>
              <div className={styles.planPrice}>
                {sub ? (
                  <>
                    <strong>{money(sub.amount, sub.currency)}</strong>
                    <span>/ {t(sub.plan === 'annual' ? 'yıl' : 'ay')}</span>
                  </>
                ) : (
                  <strong>{t('Ücretsiz')}</strong>
                )}
                <small>{t('Mevcut plan ücreti')}</small>
              </div>
              <div className={styles.planFooter}>
                <div>
                  <Icon name="Interface_essential_Calendar_Outlined" size={18} />
                  <span>
                    {t(
                      sub
                        ? sub.cancelAtPeriodEnd
                          ? 'Erişim bitişi'
                          : 'Sonraki yenileme'
                        : 'Abonelik ücreti yok.',
                    )}
                    {sub && <strong>{date(sub.periodEnd)}</strong>}
                  </span>
                </div>
                <ButtonLink href="/dine/dashboard/settings/membership" variant="white" size="small">
                  {t('Planı yönet')}
                  <Icon name="Arrows-chevron_Arrow-Right_Outlined" />
                </ButtonLink>
              </div>
            </section>
            <section className={styles.method} aria-labelledby="billing-method-title">
              <div className={styles.sectionTitle}>
                <span className={styles.squareIcon}>
                  <Icon name="Interface_essential_Credit-card_Outlined" size={22} />
                </span>
                <Text as="h2" variant="h6" tone="bold" id="billing-method-title">
                  {t('Ödeme yöntemi')}
                </Text>
              </div>
              {data.card ? (
                <div className={styles.cardPreview}>
                  <div className={styles.cardTop}>
                    <span className={styles.eyebrow}>{t('KAYITLI KARTINIZ')}</span>
                    <strong>{data.card.brand.toUpperCase()}</strong>
                  </div>
                  <p className={styles.cardDigits}>
                    <span aria-hidden="true">•••• &nbsp; •••• &nbsp; •••• &nbsp;</span>
                    <span>{data.card.last4}</span>
                  </p>
                  <div className={styles.cardBottom}>
                    <span>{t('Son kullanma')}</span>
                    <strong>
                      {String(data.card.month).padStart(2, '0')} /{' '}
                      {String(data.card.year).slice(-2)}
                    </strong>
                  </div>
                </div>
              ) : (
                <div className={styles.noCard}>
                  <Icon name="Interface_essential_Credit-card_Outlined" size={32} />
                  <p>
                    {t(
                      data.methodsCount > 1
                        ? '{0} kayıtlı ödeme yöntemi'
                        : 'Henüz bir kart gösterilemiyor.',
                      { 0: data.methodsCount },
                    )}
                  </p>
                </div>
              )}
              {sub ? (
                <CardUpdateButton />
              ) : (
                <ButtonLink href="/dine/dashboard/membership" variant="light" fullWidth>
                  {t('Planları incele')}
                </ButtonLink>
              )}
              <p className={styles.methodNote}>
                <Icon name="Interface_essential_Lock_Outlined" size={14} />
                {t('Kartınızı bu sayfadan ayrılmadan güvenle güncelleyebilirsiniz.')}
              </p>
            </section>
          </div>
          {sub?.pendingAnnualAt && (
            <div className={styles.inlineNotice} role="status">
              <Icon name="Interface_essential_Calendar_Outlined" size={20} />
              {t('Yıllık planınız {0} tarihinde başlayacak.', { 0: date(sub.pendingAnnualAt) })}
            </div>
          )}
          {sub?.status === 'past_due' && (
            <div className={styles.inlineNotice} role="status">
              {t('Son ödemeniz tamamlanamadı. Üyeliğinizi sürdürmek için kartınızı güncelleyin.')}
            </div>
          )}
          <div className={styles.detailGrid}>
            <section className={styles.history} aria-labelledby="billing-history-title">
              <div className={styles.historyHeader}>
                <div>
                  <Text as="h2" variant="h6" tone="bold" id="billing-history-title">
                    {t('Ödeme geçmişi')}
                  </Text>
                  <p>{t('Ödemelerinizi inceleyin, faturalarınızı indirin.')}</p>
                </div>
                <span className={styles.count}>{t('{0} işlem', { 0: data.total })}</span>
              </div>
              {data.orders.length ? (
                <div className={styles.tableWrap}>
                  <table className={styles.table} role="table">
                    <caption>{t('Hesabınıza ait ödemeler ve faturalar')}</caption>
                    <thead role="rowgroup">
                      <tr role="row">
                        <th scope="col" role="columnheader">
                          {t('Fatura')}
                        </th>
                        <th scope="col" role="columnheader">
                          {t('Durum')}
                        </th>
                        <th scope="col" role="columnheader">
                          {t('Tutar')}
                        </th>
                        <th scope="col" role="columnheader">
                          <span className={styles.visuallyHidden}>{t('İşlemler')}</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody role="rowgroup">
                      {data.orders.map((order) => {
                        const state = billingOrderStatus(order);
                        return (
                          <tr key={order.id} role="row">
                            <td role="cell">
                              <div className={styles.invoiceIdentity}>
                                <span className={styles.documentIcon}>
                                  <Icon name="Documents_Document_Outlined" size={20} />
                                </span>
                                <div>
                                  <strong>{order.description || 'Dine Pro'}</strong>
                                  <span>{date(order.date)}</span>
                                  <small>{order.number ?? t('Fatura hazırlanıyor')}</small>
                                </div>
                              </div>
                            </td>
                            <td role="cell">
                              <Badge
                                variant={
                                  state === 'paid'
                                    ? 'green'
                                    : state.includes('refund')
                                      ? 'blue'
                                      : 'default'
                                }
                              >
                                {t(statuses[state] ?? 'Bekliyor')}
                              </Badge>
                            </td>
                            <td role="cell">
                              <div className={styles.amount}>
                                <strong>{money(order.amount, order.currency)}</strong>
                                <span>{t('Vergi dahil')}</span>
                                {order.refunded > 0 && (
                                  <small>
                                    {t('İade: {0}', { 0: money(order.refunded, order.currency) })}
                                  </small>
                                )}
                              </div>
                            </td>
                            <td role="cell">
                              {order.invoiceAvailable ? (
                                <InvoiceDownload id={order.id} number={order.number ?? order.id} />
                              ) : (
                                <span className={styles.preparing}>{t('Hazırlanıyor')}</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className={styles.empty}>
                  <span className={styles.emptyIcon}>
                    <Icon name="Documents_Document_Outlined" size={30} />
                  </span>
                  <Text as="h3" variant="h6" tone="bold">
                    {t(data.total ? 'Bu sayfada işlem yok.' : 'İlk faturanız burada görünecek.')}
                  </Text>
                  <p>
                    {t(
                      data.total
                        ? 'Ödeme geçmişinin ilk sayfasına dönebilirsiniz.'
                        : 'İlk ödemenizden sonra ödeme geçmişiniz ve indirilebilir faturalarınız burada yer alır.',
                    )}
                  </p>
                  {data.total > 0 && (
                    <ButtonLink href="/dine/dashboard/settings/billing" variant="light">
                      {t('İlk sayfaya dön')}
                    </ButtonLink>
                  )}
                </div>
              )}
              {data.total > 0 && (
                <nav className={styles.pagination} aria-label={t('Ödeme geçmişi sayfaları')}>
                  <span>{t('Sayfa {0} / {1}', { 0: data.page, 1: data.pages })}</span>
                  <div>
                    {data.page > 1 && (
                      <ButtonLink
                        variant="ghost"
                        size="small"
                        href={`/dine/dashboard/settings/billing?page=${data.page - 1}`}
                      >
                        {t('Önceki')}
                      </ButtonLink>
                    )}
                    {data.page < data.pages && (
                      <ButtonLink
                        variant="light"
                        size="small"
                        href={`/dine/dashboard/settings/billing?page=${data.page + 1}`}
                      >
                        {t('Sonraki')}
                        <Icon name="Arrows-chevron_Arrow-Right_Outlined" />
                      </ButtonLink>
                    )}
                  </div>
                </nav>
              )}
            </section>
            <aside className={styles.aside}>
              <section
                className={styles.billingDetails}
                aria-labelledby="billing-information-title"
              >
                <div className={styles.sectionTitle}>
                  <Icon name="Documents_Document_Outlined" size={20} />
                  <Text as="h2" variant="h6" tone="bold" id="billing-information-title">
                    {t('Fatura bilgileri')}
                  </Text>
                </div>
                {data.customer ? (
                  <dl>
                    <div>
                      <dt>{t('Ad / işletme')}</dt>
                      <dd>{data.customer.name || '—'}</dd>
                    </div>
                    <div>
                      <dt>{t('E-posta adresi')}</dt>
                      <dd>{data.customer.email || '—'}</dd>
                    </div>
                    <div>
                      <dt>{t('Fatura adresi')}</dt>
                      <dd>
                        {data.customer.address.length
                          ? data.customer.address.map((line, i) => <span key={i}>{line}</span>)
                          : '—'}
                      </dd>
                    </div>
                    {data.customer.taxId && (
                      <div>
                        <dt>{t('Vergi bilgisi')}</dt>
                        <dd>{data.customer.taxId}</dd>
                      </div>
                    )}
                  </dl>
                ) : (
                  <p className={styles.muted}>
                    {t('İlk satın alımınızda verdiğiniz fatura bilgileri burada görünür.')}
                  </p>
                )}
              </section>
              <section className={styles.help}>
                <span className={styles.squareIcon}>
                  <Icon name="Interface_essential_Information-circle_Outlined" size={22} />
                </span>
                <Text as="h2" variant="h6" tone="bold">
                  {t('Bir sorunuz mu var?')}
                </Text>
                <p>
                  {t(
                    'Ödemeleriniz veya faturalarınızla ilgili yardıma ihtiyacınız olursa bize yazın.',
                  )}
                </p>
                <ButtonLink href="mailto:info@huzstudio.com" variant="ghost" size="small">
                  {t('Destek ile iletişime geç')}
                  <Icon name="Arrows-chevron_Arrow-Right-Up_Outlined" />
                </ButtonLink>
              </section>
            </aside>
          </div>
        </>
      )}
      <footer className={styles.footer}>
        <span>
          <Icon name="Interface_essential_Shield_Outlined" size={17} />
          {t('Ödemeleriniz Polar tarafından güvenle işlenir.')}
        </span>
        <Link href="/dine/refund">
          {t('İade ve iptal politikası')}
          <Icon name="Arrows-chevron_Arrow-Right-Up_Outlined" size={14} />
        </Link>
      </footer>
    </main>
  );
}
