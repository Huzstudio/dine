'use client';
import { useTranslations } from '@/components/i18n/provider';

import { Button, Input, Select, Text } from '@/components/ui';
import {
  MAX_OPTION_GROUPS,
  decimalToMinor,
  minorToDecimal,
  type ProductOptionGroup,
} from '@/lib/menu/management';
import type { OptionGroup } from '@/lib/menu/types';
import { FormField, CheckField } from './form-field';

export type OptionDraft = { key: string; name: string; price: string; is_available: boolean };
export type GroupDraft = {
  key: string;
  name: string;
  kind: 'portion' | 'addon';
  minimum: string;
  maximum: string;
  options: OptionDraft[];
};
export function optionDrafts(groups: OptionGroup[]): GroupDraft[] {
  return groups.map((group) => ({
    key: group.id,
    name: group.name,
    kind: group.kind === 'portion' ? 'portion' : 'addon',
    minimum: String(group.min_selections),
    maximum: String(group.max_selections),
    options: group.options.map((option) => ({
      key: option.id,
      name: option.name,
      price: minorToDecimal(option.price_minor),
      is_available: option.is_available,
    })),
  }));
}
export function serializeOptions(groups: GroupDraft[]): ProductOptionGroup[] {
  return groups.map((group) => ({
    name: group.name,
    kind: group.kind,
    min_selections: Number(group.minimum),
    max_selections: Number(group.maximum),
    sort_order: 0,
    options: group.options.map((option) => ({
      name: option.name,
      price_minor: decimalToMinor(option.price),
      is_available: option.is_available,
    })),
  }));
}
export function ProductOptions({
  groups,
  onChange,
  currency,
}: {
  groups: GroupDraft[];
  onChange: (groups: GroupDraft[]) => void;
  currency: string;
}) {
  const t = useTranslations();
  function update(key: string, change: Partial<GroupDraft>) {
    onChange(groups.map((group) => (group.key === key ? { ...group, ...change } : group)));
  }
  function updateOption(group: GroupDraft, key: string, change: Partial<OptionDraft>) {
    update(group.key, {
      options: group.options.map((option) =>
        option.key === key ? { ...option, ...change } : option,
      ),
    });
  }
  function addGroup() {
    onChange([
      ...groups,
      {
        key: crypto.randomUUID(),
        name: '',
        kind: 'portion',
        minimum: '1',
        maximum: '1',
        options: [{ key: crypto.randomUUID(), name: '', price: '', is_available: true }],
      },
    ]);
  }
  return (
    <section className="menu-option-section">
      <div className="menu-section-header menu-options-heading">
        <div>
          <Text as="h2" variant="heading">
            {t('Porsiyonlar ve ek malzemeler')}{' '}
          </Text>
        </div>
        <Button variant="light" disabled={groups.length >= MAX_OPTION_GROUPS} onClick={addGroup}>
          {t('Seçenek grubu ekle')}{' '}
        </Button>
      </div>
      <Text as="p" variant="description">
        {t('Porsiyonlara tam fiyat, ek malzemelere ilave ücret girin.')}{' '}
      </Text>
      {groups.length === 0 && (
        <Text as="p" variant="description">
          {t('Bu ürünün henüz seçenek grubu yok.')}{' '}
        </Text>
      )}
      {groups.map((group, index) => (
        <section
          className="menu-option-group"
          key={group.key}
          aria-label={t('Seçenek grubu {0}', { 0: index + 1 })}
        >
          <div className="menu-form-grid">
            <FormField id={`${group.key}-name`} label={t('Grup adı *')}>
              <Input
                id={`${group.key}-name`}
                value={group.name}
                onChange={(event) => update(group.key, { name: event.currentTarget.value })}
                required
                maxLength={160}
                placeholder={t('Örn. Porsiyon veya ekstralar')}
              />
            </FormField>
          </div>
          <div className="menu-option-limits">
            <FormField id={`${group.key}-kind`} label={t('Grup türü')}>
              <Select
                id={`${group.key}-kind`}
                value={group.kind}
                onValueChange={(kind) => {
                  if (kind === 'portion' || kind === 'addon')
                    update(group.key, {
                      kind,
                      minimum: kind === 'portion' ? '1' : '0',
                      maximum: '1',
                    });
                }}
                options={[
                  { value: 'portion', label: 'Porsiyon / boyut' },
                  { value: 'addon', label: t('Ek malzeme') },
                ]}
              />
            </FormField>
            <FormField id={`${group.key}-min`} label={t('En az seçim')}>
              <Input
                id={`${group.key}-min`}
                type="number"
                min={0}
                max={30}
                step={1}
                required
                value={group.minimum}
                onChange={(event) => update(group.key, { minimum: event.currentTarget.value })}
              />
            </FormField>
            <FormField id={`${group.key}-max`} label={t('En fazla seçim')}>
              <Input
                id={`${group.key}-max`}
                type="number"
                min={1}
                max={group.kind === 'portion' ? 1 : 30}
                step={1}
                required
                value={group.maximum}
                onChange={(event) => update(group.key, { maximum: event.currentTarget.value })}
              />
            </FormField>
          </div>
          {group.options.map((option, optionIndex) => (
            <div className="menu-option-row" key={option.key}>
              <FormField
                id={`${option.key}-name`}
                label={t('Seçenek {0} adı *', { 0: optionIndex + 1 })}
              >
                <Input
                  id={`${option.key}-name`}
                  value={option.name}
                  onChange={(event) =>
                    updateOption(group, option.key, { name: event.currentTarget.value })
                  }
                  required
                  maxLength={160}
                  placeholder={t('Örn. Büyük')}
                />
              </FormField>
              <FormField
                id={`${option.key}-price`}
                label={`${group.kind === 'portion' ? t('Tam fiyat') : t('İlave ücret')} (${currency}) *`}
              >
                <Input
                  id={`${option.key}-price`}
                  value={option.price}
                  onChange={(event) =>
                    updateOption(group, option.key, { price: event.currentTarget.value })
                  }
                  required
                  inputMode="decimal"
                  placeholder="0,00"
                />
              </FormField>
              <CheckField
                name={`${option.key}-available`}
                label="Mevcut"
                checked={option.is_available}
                onChange={(is_available) => updateOption(group, option.key, { is_available })}
              />
              <Button
                variant="danger"
                disabled={group.options.length === 1}
                onClick={() =>
                  update(group.key, {
                    options: group.options.filter((item) => item.key !== option.key),
                  })
                }
                aria-label={t('{0} seçeneğini kaldır', {
                  0: option.name || t('Seçenek {0}', { 0: optionIndex + 1 }),
                })}
              >
                {t('Kaldır')}{' '}
              </Button>
            </div>
          ))}
          <div className="menu-option-group-actions">
            <Button
              variant="danger"
              onClick={() => onChange(groups.filter((item) => item.key !== group.key))}
              aria-label={t('{0} grubunu kaldır', { 0: group.name || `Grup ${index + 1}` })}
            >
              {t('Grubu kaldır')}{' '}
            </Button>
            <Button
              variant="light"
              disabled={group.options.length >= 30}
              onClick={() =>
                update(group.key, {
                  options: [
                    ...group.options,
                    { key: crypto.randomUUID(), name: '', price: '', is_available: true },
                  ],
                })
              }
            >
              {t('Seçenek ekle')}{' '}
            </Button>
          </div>
        </section>
      ))}
    </section>
  );
}
