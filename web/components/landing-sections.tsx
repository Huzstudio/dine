import type { Locale } from '@/lib/i18n/config';
import { translator } from '@/lib/i18n/translate';
import { ButtonLabel } from '@/components/ui/button';
import { ButtonSurface, ButtonLink } from '@/components/ui/button';
import QRCode from 'qrcode';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { LandingWorkspace } from '@/components/landing-workspace';
import { getTranslations } from '@/lib/i18n/server';
import styles from '@/app/dine/landing.module.css';

export async function LandingSections({ locale }: { locale?: Locale } = {}) {
  const t = locale ? translator(locale) : await getTranslations();
  const qr = await QRCode.toString('https://huzstudio.com/dine', {
    type: 'svg',
    margin: 0,
    color: { dark: '#202628', light: '#ffffff' },
  });
  return (
    <>
      <section id="features" className={styles.solutions} aria-label={t('Özellikler')}>
        <div className={styles.benefitGrid}>
          {[
            {
              icon: 'Edit_Edit_Outlined' as const,
              title: 'Change it once. See it everywhere.',
              description:
                'Update dishes and prices from one place. Your published menu follows along.',
            },
            {
              icon: 'devices_iPhone_Outlined' as const,
              title: 'A better welcome on every screen.',
              description:
                'A clear, beautiful menu your guests can open straight from their phones.',
            },
            {
              icon: 'check' as const,
              title: 'Your restaurant. Your identity.',
              description:
                'Bring your own colors, logo and domain. Make every detail feel familiar.',
            },
          ].map((item) => (
            <article key={item.title}>
              <Icon name={item.icon} size={24} />
              <h3>{t(item.title)}</h3>
              <p>{t(item.description)}</p>
            </article>
          ))}
        </div>
        <div className={styles.blueShowcase}>
          <br />
          <div className={styles.previewComposition}>
            <LandingWorkspace>
              <div className={styles.productBody} aria-hidden="true">
                <div className={styles.productMode}>
                  <span>{t('Yayında')}</span>
                </div>
                <div className={styles.productContent}>
                  <div className={styles.productHeader}>
                    <div>
                      <Text as="h3" variant="h5" tone="bold">
                        {t('Menülerim')}
                      </Text>
                      <Text as="p">
                        {t('Menülerinizi, kategorilerinizi ve ürünlerinizi yönetin.')}
                      </Text>
                    </div>
                    <div className={styles.productActions}>
                      <ButtonSurface variant="light" className="">
                        {t('Yayını Yönet')}
                        <Icon name="Arrows-chevron_Arrow-Right_Outlined" size={16} />
                      </ButtonSurface>
                      <ButtonSurface variant="primary" className="">
                        {t('Yeni menü')}
                      </ButtonSurface>
                    </div>
                  </div>
                  <div className={styles.productFilters}>
                    <div className={styles.productSearch}>
                      <Icon name="Interface_essential_Magnifier_Outlined" size={16} />
                      {t('Menü adı ara')}
                    </div>
                    <div className={styles.productFilter}>
                      {t('Durum: Tümü')}
                      <Icon name="Arrows-chevron_Arrow-Down_Outlined" size={14} />
                    </div>
                  </div>
                  <div className={styles.productTableWrap}>
                    <table className={styles.productTable}>
                      <thead>
                        <tr>
                          <th>{t('Ad')}</th>
                          <th>{t('Durum')}</th>
                          <th>{t('Oluşturulma tarihi')}</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          {
                            name: t('All-day menu'),
                            active: true,
                            date: '2026-10-15T09:30:00+03:00',
                          },
                          {
                            name: t('Breakfast menu'),
                            active: false,
                            date: '2026-10-14T10:15:00+03:00',
                          },
                          {
                            name: t('Drinks menu'),
                            active: false,
                            date: '2026-10-13T14:00:00+03:00',
                          },
                          {
                            name: t('Seasonal specials'),
                            active: false,
                            date: '2026-10-12T11:45:00+03:00',
                          },
                        ].map((menu) => (
                          <tr key={menu.name}>
                            <td>
                              <strong>{menu.name}</strong>
                              {menu.active && <small>{t('Varsayılan menü')}</small>}
                            </td>
                            <td>
                              <span
                                className={`menus-status-badge ${styles.mockStatus} ${menu.active ? styles.mockStatusActive : ''}`}
                              >
                                {menu.active ? t('Etkin') : t('Taslak')}
                              </span>
                            </td>
                            <td>
                              {new Intl.DateTimeFormat(t.locale, {
                                dateStyle: 'medium',
                                timeStyle: 'short',
                                timeZone: 'Europe/Istanbul',
                              }).format(new Date(menu.date))}
                            </td>
                            <td>
                              <Icon name="Edit_Edit_Outlined" size={17} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className={styles.productPagination}>
                    <span>1–4 / 4</span>
                    <span>
                      ←<span className={styles.productCurrentPage}>1</span>→
                    </span>
                  </div>
                </div>
              </div>
            </LandingWorkspace>
            <div className={styles.floatingQr}>
              <div dangerouslySetInnerHTML={{ __html: qr }} />
              <span>{t('Scan. Discover. Enjoy.')}</span>
            </div>
            <div className={styles.floatingLive}>
              <span className={styles.liveDot} />
              {t('Your menu is live')}
              <Icon name="check" size={16} />
            </div>
          </div>
          <p className={styles.showcaseFootnote}>
            {t('An illustration of your next menu. Made with Dine.')}
          </p>
        </div>
      </section>

      <section className={styles.featurePanel} aria-labelledby="toolkit-title">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionPill}>{t('Small details. Big difference.')}</span>
          <Text as="h2" id="toolkit-title">
            {t('Everything your menu needs. In one place.')}
          </Text>
          <p>
            {t(
              'Thoughtful tools that keep your menu fresh and your restaurant unmistakably yours.',
            )}
          </p>
        </div>
        <div className={styles.featureBento}>
          <article className={styles.brandFeature}>
            <div className={styles.brandIllustration} aria-hidden="true">
              <div className={styles.appearanceControls}>
                <span className={styles.previewLabel}>{t('Appearance')}</span>
                <strong>{t('Make it yours.')}</strong>
                <span className={styles.colorOption}>
                  <i />
                  {t('Ink')}
                </span>
                <span className={styles.colorOption}>
                  <i />
                  {t('Paper')}
                </span>
                <span className={styles.colorOption}>
                  <i />
                  {t('Accent')}
                </span>
              </div>
              <div className={styles.menuIdentity}>
                <span className={styles.menuWordmark}>
                  {t('BAHÇE')}
                  <span>©</span>
                </span>
                <small>{t('Good food. Great company.')}</small>
                <div className={styles.menuCategory}>{t('Fresh & seasonal')}</div>
                <div className={styles.menuPreviewRow}>
                  <span>{t('Garden salad')}</span>
                  <span>240</span>
                </div>
                <div className={styles.menuPreviewRow}>
                  <span>{t('Fresh lemonade')}</span>
                  <span>140</span>
                </div>
              </div>
            </div>
            <div className={styles.featureCopy}>
              <h3>{t('Your brand, served beautifully.')}</h3>
              <p>
                {t(
                  'Choose your colors, add your logo and let your restaurant’s character shine through.',
                )}
              </p>
            </div>
          </article>
          <article className={styles.languageFeature}>
            <div className={styles.languageIllustration} aria-hidden="true">
              <span className={styles.languageBubble} lang="en">
                Hello<span>EN</span>
              </span>
              <span className={styles.languageBubble} lang="tr">
                Merhaba<span>TR</span>
              </span>
              <div className={styles.translationSheet}>
                <span>{t('One dish. More possibilities.')}</span>
                <div lang="tr">
                  <span>TR</span>Taze limonata
                  <Icon name="check" size={16} />
                </div>
                <div lang="en">
                  <span>EN</span>Fresh lemonade
                  <Icon name="check" size={16} />
                </div>
              </div>
            </div>
            <div className={styles.featureCopy}>
              <h3>{t('Make every guest feel at home.')}</h3>
              <p>
                {t(
                  'Manage menu translations side by side. Let your guests discover your dishes in their language.',
                )}
              </p>
            </div>
          </article>
          <article className={styles.scheduleFeature}>
            <div className={styles.featureCopy}>
              <h3>{t('The right menu. At the right moment.')}</h3>
              <p>
                {t(
                  'Set opening hours and plan product campaigns. Keep your menu in step with your day.',
                )}
              </p>
            </div>
            <div className={styles.scheduleIllustration} aria-hidden="true">
              <div className={styles.scheduleHeader}>
                <span className={styles.previewLabel}>{t('Menu schedule')}</span>
                <span className={styles.scheduleStatus}>{t('Active')}</span>
              </div>
              <strong className={styles.scheduleName}>{t('Lunch menu')}</strong>
              <div className={styles.weekDays}>
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, index) => (
                  <span key={day} className={index < 5 ? styles.selectedDay : ''}>
                    {t(day)}
                  </span>
                ))}
              </div>
              <div className={styles.scheduleHours}>
                <span>{t('Serving hours')}</span>
                <strong>
                  11:00 <span>—</span> 15:00
                </strong>
              </div>
              <div className={styles.scheduleRule}>
                <span>
                  <strong>{t('Lunch campaign')}</strong>
                  <small>{t('Monday – Friday')}</small>
                </span>
                <strong className={styles.discountValue}>
                  −15<span>%</span>
                </strong>
              </div>
            </div>
          </article>
          <article className={styles.qrFeature}>
            <div className={styles.qrIllustration} aria-hidden="true">
              <div dangerouslySetInnerHTML={{ __html: qr }} />
              <span className={styles.qrOrbit}>
                <Icon name="refresh" size={20} />
              </span>
            </div>
            <div className={styles.featureCopy}>
              <h3>{t('One QR. Always your menu.')}</h3>
              <p>
                {t(
                  'Print it once. Keep your menu fresh without replacing the QR code on your tables.',
                )}
              </p>
            </div>
          </article>
        </div>
        <p className={styles.panelFootnote}>
          {t('Your dishes change. Your guests’ experience stays effortless.')}
        </p>
      </section>

      <section id="how-it-works" className={styles.howSection} aria-labelledby="how-title">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionPill}>{t('From kitchen to screen')}</span>
          <Text as="h2" id="how-title">
            {t('Ready for your first scan?')}
          </Text>
          <p>{t('A few simple steps between your menu and your next guest.')}</p>
        </div>
        <ol className={styles.steps}>
          {[
            {
              title: 'Make yourself at home.',
              text: 'Create your restaurant and add the details that make it yours.',
            },
            {
              title: 'Bring your dishes to life.',
              text: 'Add categories, dishes and prices. Give your menu its own look.',
            },
            {
              title: 'Put it on the table.',
              text: 'Publish your menu, share your QR code and welcome your guests.',
            },
          ].map((step, index) => (
            <li key={step.title}>
              <span className={styles.stepNumber}>0{index + 1}</span>
              <h3>{t(step.title)}</h3>
              <p>{t(step.text)}</p>
            </li>
          ))}
        </ol>
        <ButtonLink navigation="client" href="/dine/auth/signup" variant="primary" className="">
          <ButtonLabel>{t('Create your restaurant')}</ButtonLabel>
          <Icon name="Arrows-chevron_Arrow-Right_Outlined" size={18} />
        </ButtonLink>
      </section>
    </>
  );
}
