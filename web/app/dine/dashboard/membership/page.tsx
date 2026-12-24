import { SmoothScrollLink } from '@/components/ui/smooth-scroll-link';
import { AnnualUpgrade } from '@/components/billing/annual-upgrade';
import Link from '@/components/navigation/link';
import { requireRestaurant } from '@/lib/restaurants/context';
import { getTranslations } from '@/lib/i18n/server';
import { membership } from '@/lib/billing/plans';
import { planUsage, usageValue, type PlanUsage } from '@/lib/billing/usage';
import { workspaceRequest } from '@/lib/api/http';
import { businessInformationSchema } from '@/lib/auth/business-information';
import { Badge, Icon, Text } from '@/components/ui';
import { MembershipCheckout } from '@/components/billing/membership-checkout';
import styles from '@/components/billing/membership.module.css';
export const dynamic = 'force-dynamic';
export const maxDuration = 60;
export default async function MembershipPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string; checkout?: string }>;
}) {
  const { plan: selectedPeriod, checkout } = await searchParams;
  const context = await requireRestaurant();
  const t = await getTranslations();
  const plan = membership(context.user.app_metadata);
  const [menus, usageSummary] = await Promise.all([
    planUsage(context, 'menus'),
    workspaceRequest<{
      max_categories: number;
      limit_categories: number;
      max_products: number;
      limit_products: number;
    }>('/usage'),
  ]);
  const maxProducts = usageSummary.max_products;
  const business = businessInformationSchema.safeParse(
    context.user.app_metadata.business_information,
  );
  const usages: { usage: PlanUsage; label: string; scope: string }[] = [
    { usage: menus, label: 'Menüler', scope: 'Restoranınızdaki tüm menüler' },
    {
      usage: usageValue(
        'categories',
        usageSummary.max_categories,
        context.user.app_metadata,
        usageSummary.limit_categories,
      ),
      label: 'Kategoriler',
      scope: 'En çok kategorili menünüz',
    },
    {
      usage: usageValue(
        'products',
        maxProducts,
        context.user.app_metadata,
        usageSummary.limit_products,
      ),
      label: 'Ürünler',
      scope: 'En kalabalık kategoriniz',
    },
    {
      usage: usageValue(
        'socialLinks',
        business.success ? business.data.social_links.length : 0,
        context.user.app_metadata,
      ),
      label: 'Bağlantılar',
      scope: 'Sosyal medya ve web bağlantıları',
    },
  ];
  const subscription = context.user.app_metadata.dine_subscription;
  const expiry =
    plan.paid && subscription?.expires_at
      ? new Intl.DateTimeFormat(t.locale, {
          dateStyle: 'long',
          timeZone: 'Europe/Istanbul',
        }).format(new Date(subscription.expires_at))
      : null;
  return (
    <main className={styles.page}>
      <header className={styles.pageHeading}>
        <div>
          <Text as="h1">{t('Üyeliğiniz, bir bakışta.')}</Text>
          <p>{t('Planınızı, kullanımınızı ve restoranınız için bir sonraki adımı keşfedin.')}</p>
        </div>
        <SmoothScrollLink href="#membership-comparison" className={styles.textLink}>
          <span>{t('Planları karşılaştır')}</span> <span aria-hidden="true">↓</span>
        </SmoothScrollLink>
      </header>
      <section className={styles.planPair} aria-label={t('Mevcut üyeliğiniz')}>
        <div className={styles.currentPlan}>
          <div className={styles.cardTop}>
            <span>{t('Mevcut planınız')}</span>
            <span className={styles.planBadge}>{plan.paid ? 'PRO' : 'FREE'}</span>
          </div>
          <h2>
            {t(
              plan.plan === 'free'
                ? 'Free'
                : plan.plan === 'monthly'
                  ? 'Monthly membership'
                  : 'Annual membership',
            )}
          </h2>
          <p>
            {t(
              plan.paid
                ? 'Gelişmiş menü araçları ve markanıza özel seçenekler planınıza dahil.'
                : 'Temel menü yönetimi ve kalıcı QR kodunuz bu plana dahil.',
            )}
          </p>
          <div className={styles.planBottom}>
            <Badge variant="green">{t('Etkin')}</Badge>
            <span>
              {expiry
                ? t('Üyelik bitişi: {0}', { 0: expiry })
                : t(plan.paid ? 'Dine Pro üyeliğiniz etkin.' : 'Abonelik ücreti yok.')}
            </span>
          </div>
        </div>
        <div className={styles.offer}>
          <span className={styles.eyebrow}>
            {t(plan.paid ? 'PLANINIZA DAHİL' : 'GELİŞMİŞ ÖZELLİKLER')}
          </span>
          <h2>Dine Pro</h2>
          <ul className={styles.proFeatures}>
            {['Özel alan adı', 'Çok dilli menü', 'Zamanlama ve kampanyalar'].map((feature) => (
              <li key={feature}>
                <Icon name="check" size={17} />
                {t(feature)}
              </li>
            ))}
          </ul>
          {plan.plan === 'monthly' ? (
            <AnnualUpgrade />
          ) : plan.paid ? (
            <div className={styles.offerBottom}>
              <span>{t('Dine Pro üyeliğiniz etkin.')}</span>
            </div>
          ) : (
            <MembershipCheckout
              initialPeriod={selectedPeriod === 'annual' ? 'annual' : 'monthly'}
              paymentReturned={checkout === 'returned'}
            />
          )}
        </div>
      </section>
      <section aria-labelledby="membership-usage-title" className={styles.usageSection}>
        <div className={styles.sectionHeading}>
          <h2 id="membership-usage-title">{t('Planınızın içindekiler')}</h2>
          <p>{t('Kullanımınız, güncel haliyle.')}</p>
        </div>
        <div className={styles.usageGrid}>
          {usages.map(({ usage, label, scope }) => (
            <article className={styles.usageCard} key={usage.kind} data-full={usage.full}>
              <div className={styles.usageTitle}>
                <span>{t(label)}</span>
                <p>{t(scope)}</p>
              </div>
              <div className={styles.usageNumber}>
                {usage.used}
                <small>/ {plan.paid ? t('Sınırsız') : usage.limit}</small>
              </div>
              {!plan.paid && (
                <div
                  className={styles.track}
                  role="progressbar"
                  aria-label={t(label)}
                  aria-valuemin={0}
                  aria-valuenow={Math.min(usage.used, usage.limit)}
                  aria-valuemax={usage.limit}
                >
                  <i style={{ width: `${Math.min(100, (usage.used / usage.limit) * 100)}%` }} />
                </div>
              )}
              {usage.full && (
                <span className={styles.limitLabel}>{t('Kullanım sınırına ulaşıldı')}</span>
              )}
            </article>
          ))}
        </div>
      </section>
      <section
        className={styles.comparison}
        id="membership-comparison"
        tabIndex={-1}
        aria-labelledby="comparison-title"
      >
        <div className={styles.sectionHeading}>
          <h2 id="comparison-title">{t('Sizin için hangisi?')}</h2>
          <p>{t('Temel bir başlangıç veya daha fazlası. Seçim sizin.')}</p>
        </div>
        <table>
          <caption className="menus-visually-hidden">{t('Planları karşılaştır')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('Özellik')}</th>
              <th scope="col">{t('Free')}</th>
              <th scope="col">Dine Pro</th>
            </tr>
          </thead>
          <tbody>
            {[
              ['Menüler', '1', 'Sınırsız'],
              ['Menü başına kategori', '6', 'Sınırsız'],
              ['Kategori başına ürün', '10', 'Sınırsız'],
              ['Sosyal bağlantı', '1', 'Sınırsız'],
              ['Özel alan adı', false, true],
              ['Çok dilli menü', false, true],
              ['Zamanlama ve kampanyalar', false, true],
              ['Günlük çalışma saatleri', false, true],
              ['Özel kapanış günleri', false, true],
              ['Excel / CSV içe aktarma', false, true],
            ].map(([label, free, pro]) => (
              <tr key={String(label)}>
                <th scope="row">{t(String(label))}</th>
                {[free, pro].map((value, index) => (
                  <td key={index}>
                    {typeof value === 'boolean' ? (
                      value ? (
                        <span aria-label={t('Dahil')}>
                          <Icon name="check" size={18} />
                        </span>
                      ) : (
                        <span aria-label={t('Dahil değil')}>—</span>
                      )
                    ) : (
                      t(String(value))
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <div className={styles.help}>
        <p>{t('Menünüz değişse de içerikleriniz sizinle kalır.')}</p>
        <Link href="/dine/dashboard/menu">
          {t('Menülerime dön')} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </main>
  );
}
