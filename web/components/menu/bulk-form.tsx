'use client';
import { useTranslations } from '@/components/i18n/provider';

import { useState } from 'react';
import { Button, Input, Select, Text } from '@/components/ui';
import { bulkUpdateProducts } from '@/app/dine/dashboard/menu/actions';
import { FormError, useMenuMutation } from './feedback';
import { FormField } from './form-field';
export function BulkForm({
  menuId,
  ids,
  currency,
  onComplete,
}: {
  menuId: string;
  ids: string[];
  currency: string;
  onComplete: () => void;
}) {
  const t = useTranslations();
  const [mode, setMode] = useState('none');
  const mutation = useMenuMutation(bulkUpdateProducts);
  return (
    <form
      className="menu-bulk-form"
      aria-label={t('Toplu ürün güncelleme')}
      action={(form) => mutation.submit(form, onComplete)}
    >
      <input type="hidden" name="menu_id" value={menuId} />
      <input type="hidden" name="ids" value={JSON.stringify(ids)} />
      <Text as="h3">
        {ids.length} {t('ürün seçildi')}
      </Text>
      <fieldset disabled={mutation.pending} className="menu-bulk-fields">
        <FormField id="bulk-price-mode" label={t('Fiyat işlemi')}>
          <Select
            id="bulk-price-mode"
            name="price_mode"
            value={mode}
            onValueChange={setMode}
            options={[
              { value: 'none', label: t('Fiyatı koru') },
              { value: 'set', label: t('Yeni fiyat belirle') },
              { value: 'percent', label: t('Yüzde ile değiştir') },
            ]}
          />
        </FormField>
        {mode !== 'none' && (
          <FormField
            id="bulk-price-value"
            label={
              mode === 'set' ? t('Yeni fiyat ({currency})', { currency }) : t('Yüzde değişimi')
            }
          >
            <Input
              id="bulk-price-value"
              name="price_value"
              required
              inputMode="decimal"
              placeholder={mode === 'percent' ? t('Örn. 10 veya -5') : t('Örn. 150,00')}
            />
          </FormField>
        )}
        <FormField id="bulk-visible" label={t('Görünürlük')}>
          <Select
            id="bulk-visible"
            name="visible"
            defaultValue="keep"
            options={[
              { value: 'keep', label: t('Görünürlüğü koru') },
              { value: 'show', label: t('Görünür yap') },
              { value: 'hide', label: t('Gizle') },
            ]}
          />
        </FormField>
        <Button variant="blue" type="submit" loading={mutation.pending}>
          {t('Seçilenleri güncelle')}{' '}
        </Button>
      </fieldset>
      <Text as="p" variant="description">
        {t('Seçenek fiyatları bu işlemden etkilenmez.')}{' '}
      </Text>
      <FormError state={mutation.state} />
    </form>
  );
}
