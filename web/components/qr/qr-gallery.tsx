'use client';
import { useState } from 'react';
import {
  GalleryPlanFilter,
  type GalleryPlanFilterValue,
} from '@/components/ui/gallery-plan-filter';
import { useTranslations } from '@/components/i18n/provider';
import Image from 'next/image';
import Link from '@/components/navigation/link';
import { QR_DESIGNS, canUseQrDesign } from '@/lib/qr/designs';
import styles from './qr-gallery.module.css';
import { PlanBadge } from '@/components/ui/plan-badge';

export function QrGallery({ paid = false }: { paid?: boolean }) {
  const t = useTranslations();
  const [filter, setFilter] = useState<GalleryPlanFilterValue>('all');
  const freeCount = QR_DESIGNS.filter((design) => design.id === 'default').length;
  const visibleDesigns = QR_DESIGNS.filter(
    (design) =>
      filter === 'all' || (filter === 'free' ? design.id === 'default' : design.id !== 'default'),
  );
  return (
    <div className={styles.gallery}>
      <section className={styles.banner} data-ui-surface="dark">
        <div>
          <span>{t('MENÜNÜZE AÇILAN KÜÇÜK BİR KAPI')}</span>
          <h2>{t('QR kodunuza kendi tarzınızı katın')}</h2>
          <p>
            {t(
              'Bir tasarım seçin, metinlerinizi düzenleyin ve değişiklikleri anında önizleyin. Menünüz aynı bağlantıda, tasarımınız size özel.',
            )}
          </p>
        </div>
        <Image
          className={styles.bannerArt}
          src="/images/qr/thanks-preview.png"
          alt=""
          width={170}
          height={220}
        />
      </section>
      <GalleryPlanFilter
        value={filter}
        onChange={setFilter}
        label={t('Tasarım filtresi')}
        counts={{ all: QR_DESIGNS.length, paid: QR_DESIGNS.length - freeCount, free: freeCount }}
      />
      <div className={styles.grid}>
        {visibleDesigns.map((design) => (
          <Link
            key={design.id}
            href={
              canUseQrDesign(design.id, paid)
                ? `/dine/dashboard/apps/qr/edit/${design.id}`
                : '/dine/dashboard/membership'
            }
            className={styles.card}
          >
            <div className={styles.artwork}>
              <Image
                src={`/images/qr/${design.id}-preview.png`}
                alt={t('{0} QR tasarımı', { 0: t(design.name) })}
                width={510}
                height={660}
              />
              <PlanBadge className={styles.badge} plan={design.id === 'default' ? 'free' : 'pro'} />
            </div>
            <div className={styles.copy}>
              <h2>{design.name}</h2>
              <p>{t(design.description)}</p>
              <span>
                {t(canUseQrDesign(design.id, paid) ? 'Tasarımı düzenle' : 'Pro’yu incele')} ↗
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
