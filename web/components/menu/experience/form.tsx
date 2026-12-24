'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useTranslations } from '@/components/i18n/provider';

import { ZodError } from 'zod';
import { useId, useState } from 'react';
import { Button, Dialog, Text } from '@/components/ui';
import { TemplatePicker } from './template-picker';
import { MENU_TEMPLATES } from '@/lib/menu/templates';
import { saveExperience } from '@/app/dine/dashboard/menu/experience-actions';
import { decimalToMinor } from '@/lib/menu/management';
import { type MenuExperience, experienceSchema } from '@/lib/menu/experience';
import { FormError, useMenuMutation } from '../feedback';
import { AppearanceFields } from './appearance';
import { ScheduleFields } from './schedule';
import { TranslationFields, type TranslationEntity } from './translations';
import styles from './form.module.css';
export type ExperienceMode = 'settings' | 'translations' | 'schedule';
export function ExperienceForm({
  menuId,
  updatedAt,
  initial,
  entities,
  products,
  currency,
  mode = 'settings',
  paid = false,
}: {
  mode?: ExperienceMode;
  paid?: boolean;
  menuId: string;
  updatedAt: string;
  initial: MenuExperience;
  entities: TranslationEntity[];
  products: { id: string; name: string; price_minor: number }[];
  currency: string;
}) {
  const t = useTranslations();
  const [value, setValue] = useState(initial),
    [error, setError] = useState('');
  const mutation = useMenuMutation(saveExperience);
  const [appearanceOpen, setAppearanceOpen] = useState(false);
  const titleId = useId();
  const form = (
    <form
      className="menu-form experience-form"
      aria-label={
        mode === 'translations'
          ? t('İçerik çevirileri')
          : mode === 'schedule'
            ? t('Zamanlama ve kampanyalar')
            : t('Dil ve görünüm')
      }
      onSubmit={(e) => {
        e.preventDefault();
        if (mutation.pending) return;
        const form = new FormData(e.currentTarget);
        setError('');
        try {
          const translations = Object.fromEntries(
            Object.entries(value.translations).map(([language, entries]) => [
              language,
              Object.fromEntries(
                Object.entries(entries).map(([id, fields]) => [
                  id,
                  {
                    ...fields,
                    ...(fields.allergens ? { allergens: fields.allergens.filter(Boolean) } : {}),
                  },
                ]),
              ),
            ]),
          );
          const experience = experienceSchema.parse({
            ...value,
            translations,
            campaigns: value.campaigns.map((c, index) => ({
              ...c,
              price_minor:
                mode === 'schedule'
                  ? decimalToMinor(String(form.get(`campaign-price-${index}`) ?? ''))
                  : c.price_minor,
            })),
          });
          form.set('menu_id', menuId);
          form.set('updated_at', updatedAt);
          form.set('experience', JSON.stringify(experience));
          mutation.submit(form, () => {
            if (mode === 'settings') setAppearanceOpen(false);
          });
        } catch (error) {
          setError(
            error instanceof ZodError
              ? error.issues
                  .map((issue) =>
                    issue.code === 'custom'
                      ? t(issue.message)
                      : t('{0}: Değeri ve sınırları kontrol edin.', { 0: issue.path.join('.') }),
                  )
                  .slice(0, 5)
                  .join(' ')
              : t('Fiyat ve tarih alanlarını kontrol edin.'),
          );
        }
      }}
    >
      {mode === 'settings' && (
        <Text as="h2" variant="heading" id={titleId}>
          {MENU_TEMPLATES.find((item) => item.id === value.template)?.name} —{' '}
          {t('Görünüm ayarları')}
        </Text>
      )}
      <fieldset disabled={mutation.pending}>
        {mode === 'settings' ? (
          <AppearanceFields paid={paid} value={value} onChange={setValue} />
        ) : mode === 'schedule' ? (
          <ScheduleFields
            value={value}
            onChange={setValue}
            products={products}
            currency={currency}
          />
        ) : (
          <TranslationFields value={value} onChange={setValue} entities={entities} />
        )}
      </fieldset>
      {error && <FormFeedback message={error} error />}
      <FormError state={mutation.state} />
      <div className={mode === 'settings' ? 'menu-form-actions' : styles.saveBar}>
        {mode !== 'settings' && (
          <Text as="p" variant="description">
            {t('Değişiklikler yayınlayana kadar taslakta kalır.')}
          </Text>
        )}
        {mode === 'settings' && (
          <Button
            variant="light"
            disabled={mutation.pending}
            onClick={() => setAppearanceOpen(false)}
          >
            {t('Kapat')}
          </Button>
        )}
        {mode === 'settings' && (
          <Button
            type="button"
            variant="light"
            disabled={mutation.pending}
            onClick={() =>
              setValue({
                ...value,
                template: 'classic',
                brand_color: '#17653e',
                theme: 'light',
                layout: 'cards',
              })
            }
          >
            {t('Görünümü sıfırla')}{' '}
          </Button>
        )}
        <Button type="submit" variant="blue" loading={mutation.pending}>
          {mode === 'translations' ? t('Çevirileri kaydet') : t('Ayarları kaydet')}
        </Button>
      </div>
    </form>
  );
  if (mode !== 'settings') return form;
  return (
    <div className="experience-form">
      <TemplatePicker
        paid={paid}
        value={value.template}
        onChange={(template) => setValue((current) => ({ ...current, template }))}
        onActivate={() => setAppearanceOpen(true)}
      />
      <Dialog
        open={appearanceOpen}
        onOpenChange={(open) => {
          if (!mutation.pending) setAppearanceOpen(open);
        }}
        labelledBy={titleId}
      >
        {form}
      </Dialog>
    </div>
  );
}
