import { getTranslations } from '@/lib/i18n/server';
import { ButtonLabel } from '@/components/ui/button';
import { ButtonLink } from '@/components/ui/button';
import { Text } from '@/components/ui';
import styles from './not-found.module.css';

export default async function SiteNotFound() {
  const t = await getTranslations();
  return (
    <main className={styles.page}>
      <Text as="h1" className={styles.code}>
        404
      </Text>
      <ButtonLink variant="primary" className="" href="https://huzstudio.com">
        <ButtonLabel>{t('Siteye git')}</ButtonLabel>
      </ButtonLink>
    </main>
  );
}
