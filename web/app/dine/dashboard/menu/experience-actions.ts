'use server';
import { membership, freeExperience } from '@/lib/billing/plans';
import { revalidatePath } from 'next/cache';
import { experienceSchema } from '@/lib/menu/experience';
import { workspaceRequest } from '@/lib/api/http';
import { idSchema } from '@/lib/menu/validation';
import { expectedStampSchema, type MenuMutationState } from '@/lib/menu/management';
import { databaseError, jsonField, menuMutation } from '@/lib/menu/mutation-result';
export async function saveExperience(
  _previous: MenuMutationState,
  form: FormData,
): Promise<MenuMutationState> {
  void _previous;
  return menuMutation(async ({ api, user }) => {
    const menuId = idSchema.parse(form.get('menu_id'));
    const value = experienceSchema.parse(jsonField(form, 'experience'));
    if (
      !membership(user.app_metadata).paid &&
      JSON.stringify(value) !== JSON.stringify(freeExperience(value))
    )
      return { error: 'Bu özellik ücretli üyeliğe özeldir.' };
    if (!membership(user.app_metadata).paid) {
      const previous = await workspaceRequest<{ experience: unknown }>('/menus/' + menuId);
      const stored = experienceSchema.parse(previous.experience);
      // Saving Free appearance must not erase paid configuration after downgrade.
      value.translations = stored.translations;
      value.windows = stored.windows;
      value.campaigns = stored.campaigns;
    }
    const result = await api.command('save_menu_experience', {
      target_menu: menuId,
      value,
      expected_updated_at: expectedStampSchema.parse(form.get('updated_at')),
    });
    databaseError(result.error);
    revalidatePath(`/dine/dashboard/menu/${menuId}`, 'layout');
    revalidatePath(`/dine/preview/menu/${menuId}`);
    return {
      success:
        'Dil, görünüm ve zamanlama kaydedildi. Müşteriye yansıtmak için güncellemeleri yayınlayın.',
    };
  });
}
