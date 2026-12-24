'use client';
import { membershipPrices } from '@/app/dine/dashboard/membership/actions';
import { useEffect, useState } from 'react';
import { useTranslations } from '@/components/i18n/provider';
export function PlanPrice({ period }: { period: 'monthly' | 'annual' }) {
  const t = useTranslations();
  const [price, setPrice] = useState('');
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    membershipPrices(t.locale)
      .then((result) => {
        if (active) {
          setPrice(result[period] ?? '');
          setError(Boolean(result.error));
        }
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [period, t.locale]);
  return price || t(error ? 'Güncel fiyat ödeme ekranında gösterilir.' : 'Fiyatlar yükleniyor...');
}
