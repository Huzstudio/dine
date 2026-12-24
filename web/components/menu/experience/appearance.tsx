'use client';
import { useTranslations } from '@/components/i18n/provider';

import { Input, Select, Text } from '@/components/ui';
import { SelectionDisclosure } from '@/components/ui/selection-disclosure';
import styles from './appearance.module.css';
import { CheckField, FormField } from '../form-field';
import { LANGUAGES, type MenuExperience } from '@/lib/menu/experience';
export function AppearanceFields({
  value,
  onChange,
  paid = false,
}: {
  paid?: boolean;
  value: MenuExperience;
  onChange: (value: MenuExperience) => void;
}) {
  const t = useTranslations();
  return (
    <section className="experience-section">
      {['editorial', 'bistro'].includes(value.template) && (
        <CheckField
          name="template-images"
          label={t('Ürün görsellerini göster')}
          checked={value.template_images}
          onChange={(template_images) => onChange({ ...value, template_images })}
        />
      )}
      {value.template === 'bahce' && (
        <div className={styles.group}>
          <Text as="h3" variant="p" tone="bold">
            {t('Bahçe renkleri')}
          </Text>
          <Text as="p" variant="description" className={styles.description}>
            {t('Kategori başlıklarında dönüşümlü kullanılacak iki vurgu rengini seçin.')}{' '}
          </Text>
          <div className="menu-form-grid">
            {(
              [
                ['accent_primary', t('Birinci vurgu rengi')],
                ['accent_secondary', t('İkinci vurgu rengi')],
              ] as const
            ).map(([key, label]) => (
              <div className="form-field" key={key}>
                <Text as="label" variant="label" htmlFor={`bahce-${key}`}>
                  {t(label)}
                </Text>
                <Input
                  id={`bahce-${key}`}
                  type="color"
                  value={value.bahce[key]}
                  onChange={(event) =>
                    onChange({
                      ...value,
                      bahce: { ...value.bahce, [key]: event.currentTarget.value },
                    })
                  }
                />
              </div>
            ))}
          </div>
        </div>
      )}
      {value.template === 'bahce' && (
        <div className={styles.group}>
          <Text as="h3" variant="p" tone="bold">
            {t('Bahçe karşılama alanı')}
          </Text>
          <Text as="p" variant="description" className={styles.description}>
            {t(
              'Menüyü keşfet bağlantısının üstünde gösterilecek alanları seçin. Görseller isteğe bağlıdır; yalnızca yüklediğiniz görseller gösterilir.',
            )}{' '}
          </Text>
          <SelectionDisclosure
            label={t('Karşılama alanında gösterilecekler')}
            summary={t('Gösterilecek alanları seçin')}
          >
            {(
              [
                ['show_cover', t('Kapak görselini göster')],
                ['show_logo', t('Logoyu göster')],
                ['show_name', t('Restoran adını göster')],
                ['show_title', t('Restoran başlığını göster')],
                ['show_description', t('Restoran açıklamasını göster')],
              ] as const
            ).map(([key, label]) => (
              <CheckField
                key={key}
                align="spread"
                name={`bahce-${key}`}
                label={t(label)}
                checked={value.bahce[key]}
                onChange={(checked) =>
                  onChange({ ...value, bahce: { ...value.bahce, [key]: checked } })
                }
              />
            ))}
          </SelectionDisclosure>
        </div>
      )}
      {value.template === 'bahce' && (
        <div className={styles.group}>
          <CheckField
            name="bahce-show-product-details"
            label={t('Ürün detay penceresi')}
            checked={value.bahce.show_product_details}
            onChange={(show_product_details) =>
              onChange({
                ...value,
                bahce: { ...value.bahce, show_product_details },
              })
            }
          />
          <Text as="p" variant="description" className={styles.description}>
            {t('Açıkken ürünlere dokunulduğunda detay penceresi açılır.')}
          </Text>
        </div>
      )}
      <div className="menu-form-grid">
        <div className={styles.defaultLanguage}>
          <Text as="label" htmlFor="default-language" tone="bold">
            {t('Varsayılan dil')}
          </Text>
          <Select
            id="default-language"
            value={value.default_language}
            options={LANGUAGES}
            onValueChange={(lang) => {
              const choice = LANGUAGES.find((v) => v.value === lang);
              if (choice)
                onChange({
                  ...value,
                  default_language: choice.value,
                  languages: paid
                    ? [...new Set([...value.languages, choice.value])]
                    : [choice.value],
                });
            }}
          />
        </div>
        {value.template === 'classic' && (
          <>
            <FormField id="brand-color" label={t('Marka rengi')}>
              <Input
                id="brand-color"
                type="color"
                value={value.brand_color}
                onChange={(e) => onChange({ ...value, brand_color: e.currentTarget.value })}
              />
            </FormField>
            <FormField id="menu-theme" label="Tema">
              <Select
                id="menu-theme"
                value={value.theme}
                options={[
                  { value: 'light', label: t('Açık') },
                  { value: 'dark', label: 'Koyu' },
                ]}
                onValueChange={(theme) => {
                  if (theme === 'light' || theme === 'dark') onChange({ ...value, theme });
                }}
              />
            </FormField>
            <FormField id="menu-layout" label={t('Menü görünümü')}>
              <Select
                id="menu-layout"
                value={value.layout}
                options={[
                  { value: 'cards', label: 'Kartlar' },
                  { value: 'list', label: 'Liste' },
                ]}
                onValueChange={(layout) => {
                  if (layout === 'cards' || layout === 'list') onChange({ ...value, layout });
                }}
              />
            </FormField>
          </>
        )}
      </div>
      <div className={styles.group}>
        <Text as="h3" variant="p" tone="bold">
          {t('Menüde kullanılacak diller')}
        </Text>
        {!paid && (
          <Text as="p" variant="description" className={styles.description}>
            {t('Bu özellik ücretli üyeliğe özeldir.')}
          </Text>
        )}
        <fieldset disabled={!paid} className={styles.choices}>
          <SelectionDisclosure
            label={t('Menüde kullanılacak diller')}
            summary={LANGUAGES.filter((lang) => value.languages.includes(lang.value))
              .map((lang) => lang.label)
              .join(', ')}
            disabled={!paid}
          >
            {LANGUAGES.map((lang) => (
              <CheckField
                appearance="checkbox"
                key={lang.value}
                name={`language-${lang.value}`}
                label={lang.label}
                checked={value.languages.includes(lang.value)}
                onChange={(checked) => {
                  if (!checked && lang.value === value.default_language) return;
                  onChange({
                    ...value,
                    languages: checked
                      ? [...value.languages, lang.value]
                      : value.languages.filter((v) => v !== lang.value),
                  });
                }}
              />
            ))}
          </SelectionDisclosure>
        </fieldset>
        <Text as="p" variant="description">
          {t(
            'Devre dışı bırakılan dilin çevirileri korunur. Çevirisi bulunmayan alanlar varsayılan dilde, o çeviri de yoksa ürünün mevcut metniyle gösterilir.',
          )}{' '}
        </Text>
      </div>
    </section>
  );
}
