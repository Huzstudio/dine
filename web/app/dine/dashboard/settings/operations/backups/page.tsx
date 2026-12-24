import { getTranslations } from '@/lib/i18n/server';
import { BackupControls } from '@/components/menu/operations/export-controls';
import { OperationHeading } from '@/components/menu/operations/heading';
import { Pagination } from '@/components/menu/pagination';
import { requireRestaurant } from '@/lib/restaurants/context';
import { menuPage } from '@/lib/menu/data';
import { menuPublications } from '@/lib/menu/publication-data';
import { menuListFilters } from '@/lib/menu/list-filters';
import { pageNumber } from '@/lib/menu/management';
export const dynamic = 'force-dynamic';
export default async function BackupsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; status?: string }>;
}) {
  const t = await getTranslations();
  const params = await searchParams,
    filters = menuListFilters(params),
    context = await requireRestaurant();
  const menus = await menuPage(context, pageNumber(params.page), filters);
  const publications = await menuPublications(
    context,
    menus.items.map((m) => m.id),
  );
  return (
    <main className="menu-page menus-list-page">
      <OperationHeading
        title={t('Dışa aktarma ve yedekleme')}
        description={t('Menülerinizi seçin, dosya olarak indirin veya yedekleyin.')}
      />
      <BackupControls
        selectionKey={`${params.page}:${filters.query}:${filters.status}`}
        filters={filters}
        menus={menus.items.map((m) => ({
          ...m,
          status: publications.get(m.id)?.is_published
            ? t('Etkin')
            : publications.has(m.id)
              ? t('Pasif')
              : t('Taslak'),
        }))}
      />
      <Pagination
        {...menus}
        label={t('Menü sayfaları')}
        href={(page) =>
          `/dine/dashboard/settings/operations/backups?${new URLSearchParams({ page: String(page), q: filters.query, status: filters.status })}`
        }
      />
    </main>
  );
}
