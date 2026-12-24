'use client';
import { useTranslations } from '@/components/i18n/provider';

import { useId, useState } from 'react';
import { useRouter } from '@/components/navigation/link';
import { Button, Dialog, Text, Dropdown, type DropdownItem } from '@/components/ui';
import { deleteEntry, duplicateMenu, duplicateProduct } from '@/app/dine/dashboard/menu/actions';
import type { Menu, Category } from '@/lib/menu/types';
import { MenuActivationDialog } from './menu-activation-dialog';
import { CategoryForm } from './category-form';
import { MenuFormDialog } from './menu-create-dialog';
import { FormError, useMenuMutation } from './feedback';

type Props = {
  duplicateDisabled?: boolean;
  published?: boolean;
  kind: 'menu' | 'category' | 'product';
  menuId: string;
  id: string;
  name: string;
  updatedAt: string;
  afterDelete?: string;
  compact?: boolean;
  menuDetails?: boolean;
  menu?: Menu;
  category?: Category;
};
export function EntityActions({
  kind,
  duplicateDisabled = false,
  published = false,
  menuId,
  id,
  name,
  updatedAt,
  afterDelete,
  compact = false,
  menuDetails = false,
  menu,
  category,
}: Props) {
  const t = useTranslations();
  const router = useRouter();
  const label = useId();
  const [activating, setActivating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const deletion = useMenuMutation(deleteEntry);
  const duplication = useMenuMutation(kind === 'menu' ? duplicateMenu : duplicateProduct, true);
  const busy = deletion.pending || duplication.pending;
  function duplicate() {
    const form = new FormData();
    form.set('menu_id', menuId);
    form.set('product_id', id);
    duplication.submit(form, (result) => {
      if (kind === 'menu' && result.id) router.push(`/dine/dashboard/menu/${result.id}`);
    });
  }
  return (
    <div className="menu-row-actions">
      {menuDetails && kind === 'menu' ? (
        <Dropdown
          label={t('İşlemler')}
          mobileIcon="Layout_grid-2_Outlined"
          disabled={busy}
          items={[
            {
              id: 'appearance',
              label: t('Dil ve görünüm'),
              icon: 'Interface_essential_Setting_Outlined',
              onSelect: () => router.push(`/dine/dashboard/menu/${menuId}/experience`),
            },
            {
              id: 'schedule',
              label: t('Zamanlama ve kampanyalar'),
              icon: 'Interface_essential_Calendar_Outlined',
              onSelect: () => router.push(`/dine/dashboard/menu/${menuId}/experience/schedule`),
            },
            {
              id: 'translations',
              label: t('İçerik çevirileri'),
              icon: 'Interface_essential_World_Outlined',
              onSelect: () => router.push(`/dine/dashboard/menu/${menuId}/experience/translations`),
            },
            {
              id: 'edit',
              label: t('Düzenle'),
              icon: 'Edit_Edit_Outlined',
              onSelect: () => setEditing(true),
            },
            {
              id: 'delete',
              label: t('Sil'),
              icon: 'trash',
              danger: true,
              onSelect: () => setConfirm(true),
            },
          ]}
        />
      ) : compact ? (
        <Dropdown
          label={t('{0} işlemleri', { 0: name })}
          icon="Layout_grid-2_Outlined"
          disabled={busy}
          items={[
            ...(kind === 'product'
              ? []
              : ([
                  {
                    id: 'view',
                    label: kind === 'category' ? t('Kategoriyi görüntüle') : t('Menüyü görüntüle'),
                    icon: 'Interface_essential_Book_Outlined',
                    onSelect: () =>
                      router.push(
                        kind === 'category'
                          ? `/dine/dashboard/menu/${menuId}/categories/${id}`
                          : `/dine/dashboard/menu/${menuId}`,
                      ),
                  },
                ] satisfies DropdownItem[])),
            {
              id: 'edit',
              label:
                kind === 'product'
                  ? t('Düzenle')
                  : kind === 'category'
                    ? t('Kategoriyi düzenle')
                    : t('Menüyü düzenle'),
              icon: 'Folder_Folder_Outlined',
              onSelect: () =>
                kind === 'product'
                  ? router.push(`/dine/dashboard/menu/${menuId}/products/${id}`)
                  : menu || category
                    ? setEditing(true)
                    : router.push(`/dine/dashboard/menu/${menuId}`),
            },
            ...(kind === 'category'
              ? []
              : ([
                  {
                    id: 'duplicate',
                    disabled: duplicateDisabled,
                    label: kind === 'menu' ? t('Menüyü çoğalt') : t('Çoğalt'),
                    icon: 'Interface_essential_Copy_Outlined',
                    onSelect: duplicate,
                  },
                ] satisfies DropdownItem[])),
            ...(kind === 'menu'
              ? ([
                  {
                    id: 'activate',
                    label: t(published ? 'Menü zaten etkin' : 'Menüyü etkinleştir'),
                    disabled: published,
                    icon: 'Interface_essential_Circle_Checkamark_Filled',
                    onSelect: () => {
                      if (!published) setActivating(true);
                    },
                  },
                ] satisfies DropdownItem[])
              : []),
            {
              id: 'delete',
              label:
                kind === 'menu'
                  ? t('Menüyü sil')
                  : kind === 'category'
                    ? t('Kategoriyi sil')
                    : t('Sil'),
              icon: 'trash',
              danger: true,
              onSelect: () => setConfirm(true),
            },
          ]}
        />
      ) : (
        <>
          {menu ? (
            <Button variant="light" disabled={busy} onClick={() => setEditing(true)}>
              {t('Düzenle')}{' '}
            </Button>
          ) : (
            kind !== 'category' && (
              <Button
                variant="light"
                disabled={busy || duplicateDisabled}
                loading={duplication.pending}
                onClick={duplicate}
                aria-label={t('{0} çoğalt', { 0: name })}
              >
                {t('Çoğalt')}{' '}
              </Button>
            )
          )}
          <Button
            variant="danger"
            mobileIcon="trash"
            disabled={busy}
            onClick={() => setConfirm(true)}
            aria-label={t('{0} sil', { 0: name })}
          >
            {t('Sil')}{' '}
          </Button>
        </>
      )}
      {kind === 'menu' && (
        <MenuActivationDialog
          key={activating ? 'open' : 'closed'}
          menuId={menuId}
          name={name}
          open={activating}
          onOpenChange={setActivating}
        />
      )}
      {category && (
        <CategoryForm
          key={category.updated_at}
          menuId={menuId}
          category={category}
          open={editing}
          onOpenChange={setEditing}
          hideTrigger
        />
      )}
      {menu && <MenuFormDialog menu={menu} open={editing} onOpenChange={setEditing} />}
      <Dialog
        open={confirm}
        onOpenChange={(open) => {
          if (!deletion.pending) setConfirm(open);
        }}
        labelledBy={t(label)}
        className="menu-confirm-dialog"
      >
        <Text as="h2" variant="heading" id={t(label)}>
          {name} {t('silinsin mi?')}{' '}
        </Text>
        <Text as="p" variant="description">
          {kind === 'menu'
            ? t('Menü, tüm kategorileri, ürünleri, seçenekleri ve mevcut yayın kaydı silinecek.')
            : kind === 'category'
              ? t('Kategori ve içindeki tüm ürünler ve seçenekler silinecek.')
              : t('Ürün ve tüm seçenekleri silinecek.')}{' '}
          {t('Bu işlem geri alınamaz.')}{' '}
        </Text>
        <form
          action={(form) =>
            deletion.submit(form, () => {
              setConfirm(false);
              if (afterDelete) router.push(afterDelete);
            })
          }
        >
          <input type="hidden" name="menu_id" value={menuId} />
          <input type="hidden" name="kind" value={kind} />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="updated_at" value={updatedAt} />
          <input type="hidden" name="confirmed" value="yes" />
          <FormError state={deletion.state} />
          <div className="menu-dialog-actions">
            <Button variant="light" disabled={deletion.pending} onClick={() => setConfirm(false)}>
              {t('Vazgeç')}{' '}
            </Button>
            <Button variant="danger" type="submit" loading={deletion.pending}>
              {t('Evet, sil')}{' '}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
