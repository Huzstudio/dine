// Isolated menu UI checks: no backend reads or writes.
import type { MenuMutationAction } from '../../lib/menu/management';
const mutation: MenuMutationAction = async () => ({ success: 'Tamamlandı' });
export const deleteEntry = mutation;
export const duplicateMenu = mutation;
export const duplicateProduct = mutation;
export const saveCategory = mutation;
export const saveMenu = mutation;
export const reorderEntries = mutation;
export const shiftEntry = mutation;
export const bulkUpdateProducts = mutation;
let published = false;
export const changePublication: MenuMutationAction = async (_, form) => {
  document.documentElement.dataset.fixturePublication = JSON.stringify(Object.fromEntries(form));
  published = true;
  return { success: 'Menü yayınlandı.' };
};
export async function launchDetails(menuId = '00000000-0000-4000-8000-000000000001') {
  document.documentElement.dataset.fixtureLaunchMenu = menuId;
  return {
    page: 1,
    count: 1,
    menus: [{ id: menuId, name: "MMO'S Menü" }],
    menuId,
    draft: {
      is_active: true,
      source_token: 'a'.repeat(32),
      issues: [],
      publication: {
        is_published: true,
        is_default: true,
        published_at: '2026-10-23T09:00:00Z',
        version: published ? 2 : 1,
        revision: published ? 2 : 1,
        source_token: (published ? 'a' : 'b').repeat(32),
      },
    },
    publicUrl: 'https://example.com',
    issues: [],
  };
}
