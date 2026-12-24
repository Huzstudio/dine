'use client';
import { EmptyState } from '@/components/ui/empty-state';

import { useTranslations } from '@/components/i18n/provider';

import { Button, Text } from '@/components/ui';
export default function QrError() {
  const t = useTranslations();
  return (
    <main className="menu-page">
      <EmptyState>
        <Text as="h1" variant="heading">
          {t('QR bilgileri alınamadı')}{' '}
        </Text>
        <Text as="p" variant="description">
          {t('Bağlantınızı kontrol edip tekrar deneyin.')}{' '}
        </Text>
        <Button variant="blue" onClick={() => window.location.reload()}>
          {t('Tekrar dene')}{' '}
        </Button>
      </EmptyState>
    </main>
  );
}
