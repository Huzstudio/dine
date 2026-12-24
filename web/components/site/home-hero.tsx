import type { Locale } from '@/lib/i18n/config';
import { translator } from '@/lib/i18n/translate';
import Image from 'next/image';
import localFont from 'next/font/local';
import { ButtonLabel, ButtonLink } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { getTranslations } from '@/lib/i18n/server';
import styles from './home-hero.module.css';

const anton = localFont({
  src: '../../app/fonts/anton/Anton-Regular.ttf',
  weight: '400',
  style: 'normal',
  display: 'swap',
});

export async function HomeHero({ locale }: { locale?: Locale } = {}) {
  const t = locale ? translator(locale) : await getTranslations();
  return (
    <section className={styles.hero} id="home" aria-labelledby="dine-hero-title">
      <div className={styles.scene}>
        <div className={styles.artwork} aria-hidden="true">
          <Image
            className={styles.pasta}
            src="/images/hero/pasta.webp"
            width={820}
            height={820}
            alt=""
            preload
          />
          <Image
            className={styles.phone}
            src="/images/hero/phone.webp"
            width={616}
            height={924}
            alt=""
            preload
          />
          <Image
            className={styles.basilTop}
            src="/images/hero/basil-top.webp"
            width={250}
            height={250}
            alt=""
          />
          <Image
            className={styles.basilBottom}
            src="/images/hero/basil-bottom.webp"
            width={220}
            height={220}
            alt=""
          />
          <div className={styles.languages}>
            <Icon name="Interface_essential_World_Outlined" size={20} />
            <span>TR</span>
            <span className={styles.selectedLanguage}>EN</span>
          </div>
          <Image
            className={styles.qrTable}
            src="/images/hero/qr-table.webp"
            width={620}
            height={620}
            alt=""
            preload
          />
          <div className={styles.liveMenu}>
            <span className={styles.liveDot} />
            <span>{t('Live menu')}</span>
            <span className={styles.liveSwitch} />
          </div>
          <div className={`${styles.productCard} ${styles.steakCard}`}>
            <Image src="/images/hero/herb-butter-steak.png" width={80} height={80} alt="" />
            <div>
              <strong>{t('Herb Butter Steak')}</strong>
              <p>
                {t('Prime beef, roasted')} <br />
                {t('vegetables, herb butter')}{' '}
              </p>
              <b>₺560</b>
            </div>
            <span className={styles.add}>+</span>
          </div>
          <div className={`${styles.productCard} ${styles.dessertCard}`}>
            <Image src="/images/hero/tiramisu-slice.png" width={80} height={80} alt="" />
            <div>
              <strong>Tiramisu</strong>
              <p>
                {t('Mascarpone, espresso,')} <br />
                {t('cocoa, ladyfingers')}{' '}
              </p>
              <b>₺225</b>
            </div>
            <span className={styles.add}>+</span>
          </div>
        </div>
        <div className={styles.copy}>
          <h1 id="dine-hero-title" className={`${styles.title} ${anton.className}`}>
            <span>{t('Menus')}</span> <span>{t('that feel')}</span>{' '}
            <span className={styles.accent}>{t('effortless')}</span>
          </h1>
          <p className={styles.description}>
            {t(
              'Create digital menus, manage products instantly, and launch QR experiences for your restaurant in minutes.',
            )}
          </p>
          <div className={styles.actions}>
            <ButtonLink
              href="/dine/auth/signup"
              navigation="client"
              size="large"
              className={styles.start}
            >
              <ButtonLabel>{t('Start free')}</ButtonLabel>
              <Icon name="Arrows-chevron_Arrow-Right_Outlined" size={20} />
            </ButtonLink>
            <a className={styles.demo} href="/dine/auth/login">
              {t('Sign in')}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
