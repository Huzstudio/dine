'use client';
import { useState } from 'react';
import Image from 'next/image';
import {
  GalleryPlanFilter,
  type GalleryPlanFilterValue,
} from '@/components/ui/gallery-plan-filter';
import { PlanBadge } from '@/components/ui/plan-badge';
import { useTranslations } from '@/components/i18n/provider';
import type { MenuExperience } from '@/lib/menu/experience';
import { MENU_TEMPLATES } from '@/lib/menu/templates';
import styles from './template-picker.module.css';
export function TemplatePicker({
  value,
  onChange,
  onActivate,
}: {
  value: MenuExperience['template'];
  onChange: (value: MenuExperience['template']) => void;
  paid?: boolean;
  onActivate?: () => void;
}) {
  const t = useTranslations();
  const [filter, setFilter] = useState<GalleryPlanFilterValue>('all');
  const visibleTemplates = MENU_TEMPLATES.filter(
    (item) => filter === 'all' || (filter === 'free' ? item.tier !== 'paid' : item.tier === 'paid'),
  );
  return (
    <div className={styles.picker}>
      <section
        className={styles.banner}
        aria-labelledby="template-banner-title"
        data-ui-surface="dark"
      >
        <div className={styles.bannerCopy}>
          <span className={styles.eyebrow}>{t('MENÜNÜZE YENİ BİR GÖRÜNÜM')}</span>
          <h2 id="template-banner-title">{t('Menünüzün tarzını keşfedin')}</h2>
          <p>
            {t(
              'İşletmenizin ruhunu yansıtan bir şablon seçin. Renkleriniz, logonuz ve lezzetlerinizle menünüzü size özel hale getirin.',
            )}
          </p>
        </div>
        <div className={styles.bannerArt} aria-hidden="true">
          {(['bistro', 'editorial', 'garden'] as const).map((template) => (
            <Image
              className={styles.bannerPreview}
              src={`/images/menu/templates/${template}.webp`}
              alt=""
              width={390}
              height={720}
              key={template}
            />
          ))}
        </div>
      </section>
      <GalleryPlanFilter
        value={filter}
        onChange={setFilter}
        label={t('Tasarım filtresi')}
        counts={{
          all: MENU_TEMPLATES.length,
          paid: MENU_TEMPLATES.filter((item) => item.tier === 'paid').length,
          free: MENU_TEMPLATES.filter((item) => item.tier !== 'paid').length,
        }}
      />
      <fieldset className={styles.group}>
        <legend className={styles.listLabel}>{t('Menü tasarımı seçin')}</legend>
        <div className={styles.options}>
          {visibleTemplates.map((item) => (
            <label
              className={styles.option}
              data-selected={value === item.id}
              data-locked={item.id !== 'bahce'}
              key={item.id}
            >
              <input
                type="radio"
                name="menu-template"
                value={item.id}
                checked={value === item.id}
                disabled={item.id !== 'bahce'}
                onClick={onActivate}
                onChange={() => onChange(item.id)}
              />
              <PlanBadge
                className={styles.planBadge}
                plan={item.tier === 'paid' ? 'pro' : 'free'}
              />
              <span className={styles.preview} aria-hidden="true">
                <Image
                  className={styles.templatePreview}
                  src={`/images/menu/templates/${item.id}.webp`}
                  alt=""
                  width={390}
                  height={720}
                  sizes="(max-width: 540px) 200px, 240px"
                />
              </span>
              <span className={styles.cardContent}>
                <strong>{item.name}</strong>
                <span className={styles.description}>{t(item.description)}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
