import { ButtonLink } from '@/components/ui/button';
import { getTranslations } from '@/lib/i18n/server';
import { Text } from '@/components/ui';
export async function Pagination({
  count,
  page,
  pageSize,
  href,
  label = 'Sayfalama',
}: {
  count: number;
  page: number;
  pageSize: number;
  href: (page: number) => string;
  label?: string;
}) {
  const t = await getTranslations();
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages === 1 && page === 1) return null;
  return (
    <nav className="menu-pagination" aria-label={t(label)}>
      {page > 1 && (
        <ButtonLink navigation="client" variant="light" href={href(page - 1)}>
          {t('Önceki')}{' '}
        </ButtonLink>
      )}
      <Text variant="description">
        {t('Sayfa')} {page} / {pages} · {count} {t('kayıt')}{' '}
      </Text>
      {page < pages && (
        <ButtonLink navigation="client" variant="light" href={href(page + 1)}>
          {t('Sonraki')}{' '}
        </ButtonLink>
      )}
    </nav>
  );
}
