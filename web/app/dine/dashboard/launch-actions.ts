'use server';
import { dashboardSummary } from '@/lib/dashboard/summary';
import { homeSetupState } from '@/lib/dashboard/home-setup';
import { requireRestaurant } from '@/lib/restaurants/context';
import { ownedMenu, menuPage } from '@/lib/menu/data';
import { pageNumber } from '@/lib/menu/management';
import { ownedMenuDraft } from '@/lib/menu/publication-data';

async function setupIssues() {
  const summary = await dashboardSummary();
  const setup = homeSetupState({
    ...summary,
    business: summary.user.app_metadata.business_information,
  });
  return {
    summary,
    issues: [
      'Restoran adını ekleyin.',
      'Menü, kategori ve ürün ekleyin.',
      'Restoran açıklamasını ekleyin.',
      'Alan adını etkinleştirin.',
    ].filter((_, index) => !setup.completed[index]),
  };
}
export async function launchDetails(menuId?: string, requestedPage = 1) {
  const page = pageNumber(String(requestedPage));
  const context = await requireRestaurant();
  const [{ summary, issues }, menus] = await Promise.all([
    setupIssues(),
    menuPage(context, page).then((value) => ({
      data: value.items,
      count: value.count,
      error: null,
    })),
  ]);
  if (menus.error) throw new Error('Menüler alınamadı.');
  const id = menuId ?? menus.data[0]?.id ?? null;
  const draft = id ? await ownedMenuDraft(context, id) : null;
  if (id && !draft) throw new Error('Menü bulunamadı.');
  const selected =
    id && !menus.data.some((menu) => menu.id === id) ? await ownedMenu(context, id) : null;
  return {
    page,
    count: menus.count ?? 0,
    menus: selected ? [{ id: selected.id, name: selected.name }, ...menus.data] : menus.data,
    menuId: id,
    draft: draft
      ? {
          source_token: draft.source_token,
          is_active: draft.is_active,
          publication: draft.publication,
          issues: draft.issues,
        }
      : null,
    publicUrl: summary.destination,
    issues,
  };
}
