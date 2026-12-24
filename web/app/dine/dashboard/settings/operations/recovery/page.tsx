import { getTranslations } from '@/lib/i18n/server';
import { OperationsPanel } from '@/components/menu/operations/workspace-panel';
import { OperationHeading } from '@/components/menu/operations/heading';
import { Pagination } from '@/components/menu/pagination';
import { requireRestaurant } from '@/lib/restaurants/context';
import { pageNumber } from '@/lib/menu/management';
import { workspaceRequest } from '@/lib/api/http';
export const dynamic = 'force-dynamic';
export default async function RecoveryPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const t = await getTranslations();
  const context = await requireRestaurant();
  const page = pageNumber((await searchParams).page);
  void context;
  const response = await workspaceRequest<{
    items: { id: string; name: string; reason: string; created_at: string }[];
    count: number;
  }>('/backups?page=' + page + '&pageSize=20');
  const backups = { data: response.items, count: response.count };
  return (
    <main className="menu-page menus-list-page">
      <OperationHeading
        title={t('Silinen içerikler ve yedekler')}
        description={t(
          'Menü yedeklerinizi ve silme öncesi kurtarma kayıtlarınızı yönetin. Silinen içerikler menü yedeğinde saklanır; geri yükleme ayrı bir taslak oluşturur.',
        )}
      />
      <OperationsPanel mode="recovery" backups={backups.data ?? []} unused={[]} events={[]} />
      <Pagination
        count={backups.count ?? 0}
        page={page}
        pageSize={20}
        label={t('Yedek sayfaları')}
        href={(p) => `/dine/dashboard/settings/operations/recovery?page=${p}`}
      />
    </main>
  );
}
