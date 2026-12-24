'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { idSchema } from '@/lib/menu/validation';
import { menuMutation, databaseError, MenuInputError } from '@/lib/menu/mutation-result';
import type { MenuMutationState } from '@/lib/menu/management';
export async function createBackups(_previous: MenuMutationState, form: FormData) {
  void _previous;
  return menuMutation(async ({ api }, t) => {
    const ids = [...new Set(z.array(idSchema).min(1).max(20).parse(form.getAll('menu_id')))];
    let completed = 0;
    for (const id of ids) {
      const result = await api.command('create_menu_backup', { target_menu: id });
      if (result.error) {
        revalidatePath('/dine/dashboard/settings/operations', 'layout');
        try {
          databaseError(result.error);
        } catch (error) {
          if (error instanceof MenuInputError)
            throw new MenuInputError(
              t('{completed}/{total} menü yedeklendi. {error}', {
                completed,
                total: ids.length,
                error: t(error.message),
              }),
            );
          throw error;
        }
      }
      completed++;
    }
    revalidatePath('/dine/dashboard/settings/operations', 'layout');
    return { success: t('{count} menü yedeklendi.', { count: completed }) };
  });
}
