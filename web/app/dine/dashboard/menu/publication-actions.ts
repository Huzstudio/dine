'use server';
import { revalidatePath } from 'next/cache';
import { dashboardSummary } from '@/lib/dashboard/summary';
import { homeSetupState } from '@/lib/dashboard/home-setup';
import { publicationActionSchema } from '@/lib/menu/publication';
import { databaseError, menuMutation, MenuInputError } from '@/lib/menu/mutation-result';
import type { MenuMutationState } from '@/lib/menu/management';

export async function changePublication(
  _previous: MenuMutationState,
  form: FormData,
): Promise<MenuMutationState> {
  void _previous;
  return menuMutation(async ({ api }) => {
    const revision = form.get('revision');
    if (typeof revision !== 'string' || !/^(0|[1-9]\d{0,9})$/.test(revision))
      throw new MenuInputError('Yayın durumunu yenileyip tekrar deneyin.');
    const input = publicationActionSchema.parse({
      menu_id: form.get('menu_id'),
      operation: form.get('operation'),
      source_token: form.get('source_token'),
      revision: Number(revision),
    });
    if (input.operation === 'publish') {
      if (form.get('confirmed') !== 'yes')
        throw new MenuInputError('Yayınlama işlemini onaylayın.');
      const summary = await dashboardSummary();
      const setup = homeSetupState({
        ...summary,
        business: summary.user.app_metadata.business_information,
      });
      if (setup.progress !== 100)
        throw new MenuInputError('Yayınlamadan önce ana sayfadaki kurulum adımlarını tamamlayın.');
    }
    if (input.operation === 'activate' && form.get('confirmed') !== 'yes')
      throw new MenuInputError('Menüyü etkinleştirmeyi onaylayın.');
    if (input.operation === 'unpublish' && form.get('confirmed') !== 'yes')
      throw new MenuInputError('Yayından kaldırma işlemini onaylayın.');
    const result = await api.command('change_menu_publication', {
      target_menu: input.menu_id,
      operation: input.operation,
      expected_source_token: input.source_token,
      expected_revision: input.revision,
    });
    if (result.error?.code === 'PT422') throw new MenuInputError(result.error.message);
    databaseError(result.error);
    if (typeof result.data !== 'number' || !Number.isInteger(result.data) || result.data < 1)
      throw new Error('Invalid publication response');
    revalidatePath('/dine/dashboard', 'layout');
    revalidatePath(`/dine/dashboard/menu/${input.menu_id}`);
    revalidatePath(`/dine/preview/menu/${input.menu_id}`);
    revalidatePath('/sites', 'layout');
    return {
      success:
        input.operation === 'publish'
          ? 'Menü yayınlandı. Müşterileriniz güncel menüyü görebilir.'
          : input.operation === 'unpublish'
            ? 'Menü yayından kaldırıldı.'
            : input.operation === 'activate'
              ? 'Menü etkinleştirildi. Önceki menü artık müşterilere görünmez.'
              : 'Varsayılan menü güncellendi.',
    };
  });
}
