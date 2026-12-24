'use client';
import { useTranslations } from '@/components/i18n/provider';

import { useState } from 'react';
import { Input } from '@/components/ui';
import { displayPrice, numericPrice } from '@/lib/menu/price-input';
export function PriceInput({
  id,
  name,
  initial = '',
  currency,
}: {
  id: string;
  name: string;
  initial?: string;
  currency: string;
}) {
  const t = useTranslations();
  const [value, setValue] = useState(initial.replace('.', ','));
  const symbol =
    new Intl.NumberFormat(t.locale, { style: 'currency', currency })
      .formatToParts(0)
      .find((part) => part.type === 'currency')?.value ?? currency;
  return (
    <div className="price-input">
      <input type="hidden" name={name} value={value} />
      <Input
        endAdornment={
          <span id={`${id}-currency`} aria-label={currency}>
            {symbol}
          </span>
        }
        id={id}
        required
        inputMode="decimal"
        value={displayPrice(value, t.locale)}
        placeholder={t('Örn. 1.000,00')}
        onChange={(event) => setValue(numericPrice(event.currentTarget.value, t.locale))}
        aria-describedby={`${id}-currency`}
      />
    </div>
  );
}
