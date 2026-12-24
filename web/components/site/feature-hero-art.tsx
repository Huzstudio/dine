'use client';
import { useTranslations } from '@/components/i18n/provider';
import Image from 'next/image';
import styles from './feature-hero-art.module.css';

/** Editorial artwork only; the working product preview lives below the hero. */
export function FeatureHeroArt() {
  const t = useTranslations();

  return (
    <div className={styles.art} aria-hidden="true" data-feature-hero-art>
      <div className={styles.paper} />
      <span className={styles.edition}>{t('MUTFAKTAN MASAYA / DINE')}</span>
      <svg className={styles.sketch} viewBox="0 0 560 520" fill="none">
        <path
          className={styles.outline}
          d="M107 113C62 163 54 263 90 348C127 438 256 462 372 410C470 366 501 229 443 139C388 54 212 32 133 93"
        />
        <path
          className={styles.arrow}
          d="M394 91C424 86 455 99 465 128C469 140 466 154 459 165M450 152L459 168L474 158"
        />
        <path
          className={styles.underline}
          d="M63 468C91 457 132 456 167 463M72 474C103 467 130 468 152 471"
        />
        <path
          className={styles.spark}
          d="M75 191L60 184M76 209L55 213M86 174L82 159M450 318L467 310M453 335L474 339"
        />
      </svg>
      <Image
        className={styles.menu}
        src="/images/marketing/menu-clipboard.webp"
        alt=""
        width={960}
        height={960}
        sizes="(max-width: 600px) 85vw, (max-width: 800px) 440px, 440px"
        preload
      />
      <div className={styles.note}>
        {t('Biraz lezzet,')} <br />
        {t('bolca özen.')}{' '}
      </div>
      <div className={styles.scan}>
        <Image src="/images/marketing/menu-scan.webp" alt="" width={96} height={85} />
        <span>
          {t('Bir tarama.')} <br />
          <strong>{t('Kocaman bir sofra.')}</strong>
        </span>
      </div>
      <div className={styles.caption}>
        <span>{t('01 / SİZİN MENÜNÜZ')}</span>
        <span>{t('Sizin imzanızla.')}</span>
      </div>
    </div>
  );
}
