import { EmptyState } from '@/components/ui/empty-state';
import { ButtonLink } from '@/components/ui/button';
import { getTranslations } from '@/lib/i18n/server';
import { Text } from '@/components/ui';
export default async function MenuNotFound() {
  const t = await getTranslations();
  return (
    <main className="menu-page">
      <EmptyState>
        <Text as="h1" variant="heading">
          {t('Kayıt bulunamadı')}{' '}
        </Text>
        <Text as="p" variant="description">
          {t('Bu kayıt silinmiş olabilir veya bu kayda erişiminiz bulunmuyor.')}{' '}
        </Text>
        <ButtonLink navigation="client" variant="light" href="/dine/dashboard/menu">
          {t('Menülerime dön')}{' '}
        </ButtonLink>
      </EmptyState>
    </main>
  );
}
