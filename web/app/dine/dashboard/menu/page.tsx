// Reuse this visited dashboard page in the client router for up to 30 minutes.
export const unstable_dynamicStaleTime = 1800;

import { Badge } from '@/components/ui/badge';
import { planUsage, usageValue } from '@/lib/billing/usage';
import { getTranslations } from '@/lib/i18n/server';
import { LaunchDialog } from '@/components/dashboard/launch-dialog';
import { publicationState } from '@/lib/dashboard/publication-state';
import Link from '@/components/navigation/link';
import { menuCreatedDate } from '@/lib/menu/display';
import { Text } from '@/components/ui';
import { requireRestaurant } from '@/lib/restaurants/context';
import { menuPublications } from '@/lib/menu/publication-data';
import { menuPage } from '@/lib/menu/data';
import { menuListFilters, menuListHref } from '@/lib/menu/list-filters';
import { pageNumber } from '@/lib/menu/management';
import { MenuFilters } from '@/components/menu/list-filters';
import { EntityActions } from '@/components/menu/entity-actions';
import { Pagination } from '@/components/menu/pagination';
import { MenuCreateDialog } from '@/components/menu/menu-create-dialog';
export const dynamic = 'force-dynamic';
export default async function MenusPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string; status?: string; create?: string }>;
}) {
  const t = await getTranslations();
  const params = await searchParams;
  const filters = menuListFilters(params);
  const context = await requireRestaurant();
  const [ready, menus, usage] = await Promise.all([
    publicationState(context),
    menuPage(context, pageNumber(params.page), filters),
    filters.query || filters.status !== 'all' ? planUsage(context, 'menus') : null,
  ]);
  const menuUsage = usage ?? usageValue('menus', menus.count, context.user.app_metadata);
  const publications = await menuPublications(
    context,
    menus.items.map((menu) => menu.id),
  );
  return (
    <>
      <main className="menu-page menus-list-page">
        <header className="menus-list-heading">
          <div>
            <Text as="h1" variant="heading">
              {t('Menülerim')}{' '}
            </Text>
            <Text variant="description">
              {t('Menülerinizi, kategorilerinizi ve ürünlerinizi yönetin.')}{' '}
            </Text>
          </div>
          <div className="menus-list-heading-actions">
            <LaunchDialog ready={ready} />
            <MenuCreateDialog
              key={params.create === '1' ? 'create' : 'closed'}
              openOnLoad={params.create === '1'}
              usage={menuUsage}
            />
          </div>
        </header>
        <MenuFilters filters={filters} />
        <div className="menus-table-scroll">
          <table className="menus-table menus-table--numbered">
            <caption className="menus-visually-hidden">{t('Restoran menüleri')}</caption>
            <thead>
              <tr>
                <th scope="col" className="menus-order-heading" aria-label={t('Sıra')}>
                  #
                </th>
                <th scope="col" className="menus-name-heading">
                  {t('Ad')}
                </th>
                <th scope="col">{t('Durum')}</th>
                <th scope="col" className="menus-created-heading">
                  {t('Oluşturulma tarihi')}{' '}
                </th>
                <th scope="col">
                  <span className="menus-visually-hidden">{t('İşlemler')}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {menus.items.map((menu, index) => {
                const publication = publications.get(menu.id);
                const isPublished = publication?.is_published;
                return (
                  <tr key={menu.id}>
                    <td className="menus-order">{(menus.page - 1) * menus.pageSize + index + 1}</td>
                    <td>
                      <Link className="menus-name" href={`/dine/dashboard/menu/${menu.id}`}>
                        {menu.name}
                      </Link>
                      <time className="menus-created-mobile" dateTime={menu.created_at}>
                        {menuCreatedDate(menu.created_at, t.locale)}
                      </time>
                      {publication?.is_default && (
                        <span className="menus-publication-detail">{t('Varsayılan menü')}</span>
                      )}
                    </td>
                    <td>
                      <Badge
                        compactOnMobile
                        variant={isPublished ? 'green' : 'default'}
                        className={`menus-status-badge ${isPublished ? 'menus-status-badge--active' : ''}`}
                      >
                        {isPublished ? t('Etkin') : publication ? t('Pasif') : t('Taslak')}
                      </Badge>
                    </td>
                    <td className="menus-created">
                      <time dateTime={menu.created_at}>
                        {menuCreatedDate(menu.created_at, t.locale)}
                      </time>
                    </td>
                    <td>
                      <EntityActions
                        duplicateDisabled={menuUsage.full}
                        published={Boolean(isPublished)}
                        kind="menu"
                        menuId={menu.id}
                        id={menu.id}
                        name={menu.name}
                        updatedAt={menu.updated_at}
                        compact
                        menu={menu}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {!menus.items.length && (
          <section className="menus-list-empty">
            <Text as="h2" variant="h6" tone="bold">
              {t('Sonuç bulunamadı')}{' '}
            </Text>
            <Text as="p" variant="p">
              {filters.query || filters.status !== 'all'
                ? t('Aramanızı veya filtrelerinizi değiştirmeyi deneyin.')
                : t('İlk menünüzü oluşturmak için Yeni menü düğmesini kullanın.')}
            </Text>
            {menus.count > 0 && <Link href={menuListHref(filters)}>{t('İlk sayfaya dön')}</Link>}
          </section>
        )}
        <Pagination
          label={t('Menü sayfaları')}
          {...menus}
          href={(page) => menuListHref(filters, page)}
        />
      </main>
    </>
  );
}
