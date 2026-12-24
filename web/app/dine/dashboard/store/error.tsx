'use client';
import { EmptyState } from '@/components/ui/empty-state';

import { useTranslations } from '@/components/i18n/provider';

import { Button, Text } from '@/components/ui';
export default function ErrorPage() {
  const t = useTranslations();
  return (
    <main className="menu-page">
      <EmptyState>
        <Text as="h1" variant="heading">
          {t('Panel bilgileri alınamadı')}{' '}
        </Text>
        <p>{t('Kaydedilen bilgileriniz korunuyor. Bağlantınızı kontrol edin.')}</p>
        <Button variant="blue" onClick={() => window.location.reload()}>
          {t('Tekrar dene')}{' '}
        </Button>
      </EmptyState>
    </main>
  );
}
