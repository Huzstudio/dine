'use client';
import { EmptyState } from '@/components/ui/empty-state';

import { useTranslations } from '@/components/i18n/provider';

import { Button, Text } from '@/components/ui';
export default function MenuError({ reset }: { reset: () => void }) {
  const t = useTranslations();
  return (
    <main className="menu-page">
      <EmptyState>
        <Text as="h1" variant="heading">
          {t('Menü bilgileri alınamadı')}{' '}
        </Text>
        <Text as="p" variant="description">
          {t('Bağlantınızı kontrol edip tekrar deneyin. Kaydedilen bilgileriniz korunuyor.')}{' '}
        </Text>
        <Button variant="blue" onClick={reset}>
          {t('Tekrar dene')}{' '}
        </Button>
      </EmptyState>
    </main>
  );
}
