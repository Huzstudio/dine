import { getTranslations } from '@/lib/i18n/server';
export async function Footer() {
  const t = await getTranslations();
  return (
    <footer
      className="dashboard-footer"
      id="dashboard-footer-actions"
      aria-label={t('Sayfa işlemleri')}
    />
  );
}
