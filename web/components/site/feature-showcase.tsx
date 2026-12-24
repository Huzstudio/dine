'use client';

import Image from 'next/image';
import Link from '@/components/navigation/link';
import { useTranslations } from '@/components/i18n/provider';
import { MENU_TEMPLATES } from '@/lib/menu/templates';
import styles from './feature-showcase.module.css';

const freeCount = MENU_TEMPLATES.filter((template) => template.tier === 'free').length;

export function FeatureShowcase() {
  const t = useTranslations();
  return (
    <div id="feature-showcase" className={styles.showcase} data-feature-showcase>
      <article className={styles.identity}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}>01 / {t('GÖRÜNÜM & KİMLİK')}</span>
          <h3>
            {t('Sizin mutfağınız.')}
            <br />
            <em>{t('Sizin karakteriniz.')}</em>
          </h3>
          <p>
            {t(
              'Logo, kapak ve size yakışan bir tasarım. Menünüz, kapıdan içeri giren misafirin hissettiği özenin devamı olsun.',
            )}
          </p>
          <Link className={styles.explore} href="/dine/templates">
            {t('{count} ücretsiz tasarımı keşfedin', { count: freeCount })}{' '}
            <span aria-hidden="true">↗</span>
          </Link>
          <span className={styles.footnote}>{t('Tasarım değişir. İçeriğiniz sizinle kalır.')}</span>
        </div>
        <div className={styles.menuStage} aria-hidden="true">
          <span className={styles.stageLabel}>DINE / MENU COLLECTION</span>
          <div className={styles.menuCollection}>
            {[
              ['editorial', '01 — Editorial', 696],
              ['bistro', '02 — Bistro', 679],
              ['garden', '03 — Garden', 696],
            ].map(([theme, label, height]) => (
              <div key={theme} className={styles.menuObject}>
                <Image
                  src={`/images/menu-previews/${theme}.svg`}
                  alt=""
                  width={390}
                  height={Number(height)}
                  unoptimized
                />
                <span>{label}</span>
              </div>
            ))}
          </div>
          <span className={styles.collectionNote}>
            {t('Aynı menü, bambaşka bir his.')} <span>↗</span>
          </span>
        </div>
      </article>

      <article className={styles.qr}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}>02 / {t('KALICI QR')}</span>
          <h3>
            {t('Menü yenilenir.')}
            <br />
            <em>{t('Yeri hep aynı.')}</em>
          </h3>
          <p>
            {t(
              'Fiyatları değiştirin, yeni lezzetler ekleyin. Masanızdaki QR bağlantısı aynı kalsın. Yeniden baskıya gerek kalmasın.',
            )}
          </p>
        </div>
        <div className={styles.qrStage}>
          <div className={styles.orbit} aria-hidden="true" />
          <span className={styles.qrSideNote} aria-hidden="true">
            {t('Bir kez yerleştirin.')}
            <br />
            {t('Her zaman güncel kalsın.')}
            <span>⤵</span>
          </span>
          <div className={styles.qrStand}>
            <span className={styles.paperBrand}>
              dine<span>®</span>
            </span>
            <span className={styles.paperTitle}>
              {t('Güzel bir seçimle')}
              <br />
              <em>{t('başlayalım.')}</em>
            </span>
            <Image
              src="/images/site/demo-qr.png"
              width={132}
              height={132}
              alt={t('Dine ana sayfasına yönlendiren örnek QR')}
            />
            <span className={styles.scanLabel}>{t('MENÜYÜ KEŞFET')} ↗</span>
          </div>
          <span className={styles.updateNote}>
            <span aria-hidden="true">✓</span> {t('Yeni menü. Aynı QR.')}
          </span>
        </div>
        <div className={styles.qrFooter}>
          <span>PNG / SVG / PDF</span>
          <small>{t('Örnek QR, Dine ana sayfasını açar.')}</small>
        </div>
      </article>

      <article className={styles.languages}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}>
            03 / {t('ÇOKLU DİL')} <span className={styles.pro}>PRO</span>
          </span>
          <h3>
            {t('Aynı özen.')}
            <br />
            <em>{t('Farklı diller.')}</em>
          </h3>
          <p>
            {t(
              'Misafiriniz menünüzü kendi dilinde keşfetsin. Dilleri seçin, menü ve ürün çevirilerini kendi cümlelerinizle düzenleyin.',
            )}
          </p>
        </div>
        <div className={styles.languageStage} aria-hidden="true">
          <span className={styles.languageHello} lang="fr">
            Bon appétit.
          </span>
          <span className={styles.languageHelloBack} lang="tr">
            Afiyet olsun.
          </span>
          <div className={styles.translationSheet}>
            <div className={styles.translationTop}>
              <span>{t('MENÜ DİLLERİ')}</span>
              <span>TR / EN</span>
            </div>
            <div className={styles.translationRow}>
              <span>TR</span>
              <div lang="tr">
                <strong>Günün çorbası</strong>
                <small>Mevsimin en taze lezzetleriyle.</small>
              </div>
              <span>✓</span>
            </div>
            <div className={styles.translationRow}>
              <span>EN</span>
              <div lang="en">
                <strong>Soup of the day</strong>
                <small>Made with the season’s freshest.</small>
              </div>
              <span>✓</span>
            </div>
            <div className={styles.translationBottom}>
              <span>↳</span> {t('Sizin menünüz. Sizin cümleleriniz.')}
            </div>
          </div>
        </div>
        <span className={styles.languageFootnote}>
          {t('Eksik çeviriler, varsayılan dilde veya mevcut metniyle gösterilir.')}
        </span>
      </article>

      <article className={styles.schedule}>
        <div className={styles.copy}>
          <span className={styles.eyebrow}>
            04 / {t('ZAMANLAMA')} <span className={styles.pro}>PRO</span>
          </span>
          <h3>
            {t('Günün ritmi değişir.')}
            <br />
            <em>{t('Menünüz ayak uydurur.')}</em>
          </h3>
          <p>
            {t(
              'Yayın saatleri, ürün kampanyaları ve özel kapanış günleri. Her şeyin bir zamanı, hepsinin tek bir yeri var.',
            )}
          </p>
        </div>
        <div className={styles.dayStage} aria-hidden="true">
          <div className={styles.dayHeading}>
            <span>{t('BİR GÜN, ÜÇ FARKLI MENÜ')}</span>
            <span>{t('ÖRNEK AKIŞ')}</span>
          </div>
          <div className={styles.dayTimeline}>
            {[
              ['09:00', '☀', 'Kahvaltı', 'Güne güzel bir başlangıç.'],
              ['12:00', '◒', 'Öğle menüsü', 'Günün taze lezzetleri.'],
              ['18:00', '☾', 'Akşam menüsü', 'Uzun sohbetlere eşlik etsin.'],
            ].map(([time, symbol, title, description]) => (
              <div key={time} className={styles.dayMoment}>
                <span className={styles.time}>{time}</span>
                <span className={styles.timelineDot} />
                <span className={styles.daySymbol}>{symbol}</span>
                <strong>{t(title)}</strong>
                <small>{t(description)}</small>
              </div>
            ))}
          </div>
        </div>
      </article>
    </div>
  );
}
