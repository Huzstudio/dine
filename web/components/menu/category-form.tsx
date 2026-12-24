'use client';
import { useTranslations } from '@/components/i18n/provider';

import { useId, useState } from 'react';
import { useRouter } from '@/components/navigation/link';
import { Button, Dialog, Input, Text, Textarea } from '@/components/ui';
import { saveCategory } from '@/app/dine/dashboard/menu/actions';
import type { Category } from '@/lib/menu/types';
import { FormError, useMenuMutation } from './feedback';
import { CheckField, FormField } from './form-field';
export function CategoryForm({
  menuId,
  category,
  open: controlledOpen,
  onOpenChange,
  hideTrigger = false,
  disabled = false,
}: {
  menuId: string;
  category?: Category;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  hideTrigger?: boolean;
  disabled?: boolean;
}) {
  const t = useTranslations();
  const [internalOpen, setInternalOpen] = useState(false);
  const open = controlledOpen ?? internalOpen;
  function setOpen(value: boolean) {
    setInternalOpen(value);
    onOpenChange?.(value);
  }

  const title = useId();
  const router = useRouter();
  const { state, pending, submit } = useMenuMutation(saveCategory);
  return (
    <>
      {!hideTrigger && (
        <Button
          mobileIcon={category ? 'Edit_Edit_Outlined' : undefined}
          disabled={disabled && !category}
          title={disabled && !category ? t('Kullanım sınırına ulaşıldı') : undefined}
          variant={category ? 'light' : 'blue'}
          onClick={() => setOpen(true)}
          aria-label={category ? t('{0} düzenle', { 0: category.name }) : t('Kategori ekle')}
        >
          {category ? t('Düzenle') : t('Kategori ekle')}
        </Button>
      )}
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!pending) setOpen(value);
        }}
        labelledBy={t(title)}
        className="menu-edit-dialog"
      >
        <Text as="h2" variant="heading" id={t(title)}>
          {category ? t('Kategoriyi düzenle') : t('Kategori ekle')}
        </Text>
        {open && (
          <form
            className="menu-form"
            action={(form) =>
              submit(form, (result) => {
                setOpen(false);
                if (!category && result.id)
                  router.push(`/dine/dashboard/menu/${menuId}/categories/${result.id}`);
              })
            }
          >
            <input type="hidden" name="menu_id" value={menuId} />
            {category && (
              <>
                <input type="hidden" name="category_id" value={category.id} />
                <input type="hidden" name="updated_at" value={category.updated_at} />
              </>
            )}
            <fieldset disabled={pending}>
              <FormField
                id={`${t(title)}-name`}
                label={t('Kategori adı *')}
                error={state.fields?.name}
              >
                <Input
                  id={`${t(title)}-name`}
                  name="name"
                  required
                  maxLength={160}
                  defaultValue={category?.name}
                  placeholder={t('Örn. Başlangıçlar')}
                />
              </FormField>
              <FormField id={`${t(title)}-description`} label={t('Açıklama')}>
                <Textarea
                  id={`${t(title)}-description`}
                  name="description"
                  rows={3}
                  maxLength={2048}
                  defaultValue={category?.description}
                />
              </FormField>
              <CheckField
                name="is_visible"
                label={t('Kategori görünür')}
                defaultChecked={category?.is_visible ?? true}
              />
            </fieldset>
            <FormError state={state} />
            <div className="menu-dialog-actions">
              <Button variant="light" disabled={pending} onClick={() => setOpen(false)}>
                {t('Vazgeç')}{' '}
              </Button>
              <Button variant="blue" type="submit" loading={pending}>
                {t('Kategoriyi kaydet')}{' '}
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
