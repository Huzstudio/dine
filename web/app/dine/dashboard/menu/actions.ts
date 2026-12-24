'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { verifyProductImage } from '@/lib/storage/assets';
import {
  bulkUpdateSchema,
  decimalToMinor,
  expectedStampSchema,
  percentageToBasisPoints,
  reorderSchema,
  saveCategorySchema,
  saveMenuSchema,
  saveProductSchema,
  type MenuMutationState,
} from '@/lib/menu/management';
import { idSchema } from '@/lib/menu/validation';
import { databaseError, jsonField, menuMutation, MenuInputError } from '@/lib/menu/mutation-result';

function refreshMenu(menuId?: string) {
  revalidatePath('/dine/dashboard');
  revalidatePath('/dine/dashboard/menu');
  if (menuId) revalidatePath(`/dine/dashboard/menu/${menuId}`, 'layout');
}
function optionalId(form: FormData, name: string) {
  const value = form.get(name);
  return value ? idSchema.parse(value) : undefined;
}
function expectedStamp(form: FormData) {
  const value = form.get('updated_at');
  return value ? expectedStampSchema.parse(value) : undefined;
}
function price(form: FormData, name = 'price') {
  try {
    return decimalToMinor(String(form.get(name) ?? ''));
  } catch (error) {
    throw new MenuInputError(error instanceof Error ? error.message : 'Geçerli fiyat girin.', name);
  }
}

export async function saveMenu(
  _previous: MenuMutationState,
  form: FormData,
): Promise<MenuMutationState> {
  void _previous;
  return menuMutation(async ({ api }) => {
    const data = saveMenuSchema.parse({
      name: form.get('name'),
      description: form.get('description') ?? '',
      currency: form.get('currency'),
      is_active: form.get('is_active') === 'on',
    });
    const id = optionalId(form, 'menu_id');
    const result = await api.command('save_menu', {
      data,
      target_menu: id,
      expected_updated_at: expectedStamp(form),
    });
    databaseError(result.error);
    const saved = idSchema.parse(result.data);
    refreshMenu(saved);
    return { id: saved, success: id ? 'Menü kaydedildi.' : 'Menü oluşturuldu.' };
  });
}
export async function saveCategory(
  _previous: MenuMutationState,
  form: FormData,
): Promise<MenuMutationState> {
  void _previous;
  return menuMutation(async ({ api }) => {
    const menuId = idSchema.parse(form.get('menu_id'));
    const data = saveCategorySchema.parse({
      name: form.get('name'),
      description: form.get('description') ?? '',
      is_visible: form.get('is_visible') === 'on',
    });
    const result = await api.command('save_menu_category', {
      target_menu: menuId,
      data,
      target_category: optionalId(form, 'category_id'),
      expected_updated_at: expectedStamp(form),
    });
    databaseError(result.error);
    refreshMenu(menuId);
    return { id: idSchema.parse(result.data), success: 'Kategori kaydedildi.' };
  });
}
export async function saveProduct(
  _previous: MenuMutationState,
  form: FormData,
): Promise<MenuMutationState> {
  void _previous;
  return menuMutation(async (context) => {
    const menuId = idSchema.parse(form.get('menu_id'));
    const data = saveProductSchema.parse({
      category_id: form.get('category_id'),
      name: form.get('name'),
      description: form.get('description') ?? '',
      price_minor: price(form),
      image_key: form.get('image_key') ?? '',
      ingredients: form.get('ingredients') ?? '',
      allergens: String(form.get('allergens') ?? '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
      tags: form.getAll('tags'),
      is_visible: form.get('is_visible') === 'on',
      is_available: form.get('is_available') === 'on',
      is_featured: form.get('is_featured') === 'on',
      option_groups: jsonField(form, 'option_groups'),
    });
    if (data.image_key) {
      try {
        await verifyProductImage(data.image_key, context);
      } catch {
        throw new MenuInputError(
          'Görsel doğrulanamadı. Restoranınıza ait bir görseli tekrar yükleyin.',
          'image_key',
        );
      }
    }
    const result = await context.api.command('save_menu_product', {
      target_menu: menuId,
      data,
      target_product: optionalId(form, 'product_id'),
      expected_updated_at: expectedStamp(form),
    });
    if (result.error?.code === 'PT422') throw new MenuInputError(result.error.message);
    databaseError(result.error);
    refreshMenu(menuId);
    revalidatePath(`/dine/preview/menu/${menuId}`);
    revalidatePath('/sites', 'layout');
    return { id: idSchema.parse(result.data), success: 'Ürün ve seçenekleri kaydedildi.' };
  });
}
export async function duplicateMenu(
  _previous: MenuMutationState,
  form: FormData,
): Promise<MenuMutationState> {
  void _previous;
  return menuMutation(async ({ api }) => {
    const menuId = idSchema.parse(form.get('menu_id'));
    const result = await api.command('duplicate_menu', { target_menu: menuId });
    databaseError(result.error);
    refreshMenu();
    return {
      id: idSchema.parse(result.data),
      success: 'Menü, kategorileri ve ürünleriyle çoğaltıldı.',
    };
  });
}
export async function duplicateProduct(
  _previous: MenuMutationState,
  form: FormData,
): Promise<MenuMutationState> {
  void _previous;
  return menuMutation(async ({ api }) => {
    const menuId = idSchema.parse(form.get('menu_id'));
    const result = await api.command('duplicate_menu_product', {
      target_menu: menuId,
      target_product: idSchema.parse(form.get('product_id')),
    });
    databaseError(result.error);
    refreshMenu(menuId);
    return { id: idSchema.parse(result.data), success: 'Ürün seçenekleriyle çoğaltıldı.' };
  });
}
export async function deleteEntry(
  _previous: MenuMutationState,
  form: FormData,
): Promise<MenuMutationState> {
  void _previous;
  return menuMutation(async ({ api }) => {
    const menuId = idSchema.parse(form.get('menu_id'));
    const kind = z.enum(['menu', 'category', 'product']).parse(form.get('kind'));
    if (form.get('confirmed') !== 'yes') throw new MenuInputError('Silme işlemini onaylayın.');
    const result = await api.command('delete_menu_entry', {
      target_menu: menuId,
      entity_kind: kind,
      target_id: idSchema.parse(form.get('id')),
      expected_updated_at: expectedStampSchema.parse(form.get('updated_at')),
    });
    databaseError(result.error);
    refreshMenu(kind === 'product' ? menuId : undefined);
    return {
      success:
        kind === 'menu'
          ? 'Menü silindi.'
          : kind === 'category'
            ? 'Kategori ve ürünleri silindi.'
            : 'Ürün silindi.',
    };
  });
}
export async function reorderEntries(
  _previous: MenuMutationState,
  form: FormData,
): Promise<MenuMutationState> {
  void _previous;
  return menuMutation(async ({ api }) => {
    const input = reorderSchema.parse({
      menu_id: form.get('menu_id'),
      kind: form.get('kind'),
      category_id: optionalId(form, 'category_id'),
      ids: jsonField(form, 'ids'),
      original_ids: jsonField(form, 'original_ids'),
    });
    const result = await api.command('reorder_menu_entries', {
      target_menu: input.menu_id,
      entity_kind: input.kind,
      ordered_ids: input.ids,
      original_ids: input.original_ids,
      target_category: input.category_id,
    });
    databaseError(result.error);
    refreshMenu(input.menu_id);
    return { success: 'Sıralama kaydedildi.' };
  });
}
export async function bulkUpdateProducts(
  _previous: MenuMutationState,
  form: FormData,
): Promise<MenuMutationState> {
  void _previous;
  return menuMutation(async ({ api }, t) => {
    const mode = z.enum(['none', 'set', 'percent']).parse(form.get('price_mode'));
    let value = 0;
    if (mode === 'set') value = price(form, 'price_value');
    if (mode === 'percent') {
      try {
        value = percentageToBasisPoints(String(form.get('price_value') ?? ''));
      } catch (error) {
        throw new MenuInputError(
          error instanceof Error ? error.message : 'Geçerli yüzde girin.',
          'price_value',
        );
      }
    }
    const input = bulkUpdateSchema.parse({
      menu_id: form.get('menu_id'),
      ids: jsonField(form, 'ids'),
      price_mode: mode,
      price_value: value,
      visible:
        form.get('visible') === 'show' ? true : form.get('visible') === 'hide' ? false : undefined,
    });
    const result = await api.command('bulk_update_menu_products', {
      target_menu: input.menu_id,
      product_ids: input.ids,
      price_mode: input.price_mode,
      price_value: input.price_value,
      visible: input.visible,
    });
    databaseError(result.error);
    refreshMenu(input.menu_id);
    return { success: t('{count} ürün güncellendi.', { count: result.data }) };
  });
}

export async function shiftEntry(
  _previous: MenuMutationState,
  form: FormData,
): Promise<MenuMutationState> {
  void _previous;
  return menuMutation(async ({ api }) => {
    const menuId = idSchema.parse(form.get('menu_id'));
    const result = await api.command('shift_menu_entry', {
      target_menu: menuId,
      entity_kind: z.enum(['category', 'product']).parse(form.get('kind')),
      target_id: idSchema.parse(form.get('id')),
      direction: z.enum(['up', 'down', 'first', 'last']).parse(form.get('direction')),
      target_category: optionalId(form, 'category_id'),
    });
    databaseError(result.error);
    refreshMenu(menuId);
    return { success: 'Sıralama kaydedildi.' };
  });
}
