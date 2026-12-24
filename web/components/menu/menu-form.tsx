'use client';
import { useTranslations } from '@/components/i18n/provider';

import { useRouter } from '@/components/navigation/link';
import { Button, Input, Select, Text, Textarea } from '@/components/ui';
import { saveMenu } from '@/app/dine/dashboard/menu/actions';
import { COMMON_CURRENCIES } from '@/lib/menu/management';
import type { Menu } from '@/lib/menu/types';
import { FormError, useMenuMutation } from './feedback';
import { CheckField, FormField } from './form-field';
import { CurrencyInfo } from './currency-info';

export function MenuForm({
  menu,
  showHeading = true,
  onCancel,
  onSaved,
}: {
  menu?: Menu;
  showHeading?: boolean;
  onCancel?: () => void;
  onSaved?: () => void;
}) {
  const t = useTranslations();
  const router = useRouter();
  const { state, pending, submit } = useMenuMutation(saveMenu);
  const currencies =
    menu && !COMMON_CURRENCIES.some((currency) => currency.value === menu.currency)
      ? [...COMMON_CURRENCIES, { value: menu.currency, label: menu.currency }]
      : COMMON_CURRENCIES;
  return (
    <form
      className="menu-form"
      aria-label={t('Menü bilgileri')}
      action={(form) =>
        submit(form, (result) => {
          onSaved?.();
          if (!menu && result.id) router.push(`/dine/dashboard/menu/${result.id}`);
        })
      }
    >
      {menu && (
        <>
          <input type="hidden" name="menu_id" value={menu.id} />
          <input type="hidden" name="updated_at" value={menu.updated_at} />
        </>
      )}
      <fieldset disabled={pending}>
        {showHeading && (
          <Text as="h2" variant="heading">
            {t('Menü bilgileri')}{' '}
          </Text>
        )}
        <div className="menu-form-grid">
          <FormField id="menu-name" label={t('Menü adı *')} error={state.fields?.name}>
            <Input
              id="menu-name"
              name="name"
              required
              maxLength={160}
              defaultValue={menu?.name}
              placeholder={t('Örn. Ana menü')}
              aria-invalid={Boolean(state.fields?.name)}
            />
          </FormField>
          <FormField id="menu-currency" label={t('Para birimi')} labelAction={<CurrencyInfo />}>
            <Select
              id="menu-currency"
              name="currency"
              defaultValue={menu?.currency ?? 'TRY'}
              options={currencies}
            />
          </FormField>
        </div>
        <FormField id="menu-description" label={t('Açıklama')} error={state.fields?.description}>
          <Textarea
            id="menu-description"
            name="description"
            maxLength={2048}
            rows={3}
            defaultValue={menu?.description}
            placeholder={t('Bu menü hakkında kısa bir açıklama')}
          />
        </FormField>
        <CheckField
          name="is_active"
          label={t('Menü etkin')}
          defaultChecked={menu?.is_active ?? true}
        />
      </fieldset>
      <FormError state={state} />
      {onCancel ? (
        <div className="menu-dialog-actions">
          <Button variant="light" disabled={pending} onClick={onCancel}>
            {t('Vazgeç')}{' '}
          </Button>
          <Button type="submit" variant="blue" loading={pending}>
            {menu ? t('Menüyü kaydet') : t('Menü oluştur')}
          </Button>
        </div>
      ) : (
        <Button type="submit" variant="blue" loading={pending}>
          {menu ? t('Menüyü kaydet') : t('Menü oluştur')}
        </Button>
      )}
    </form>
  );
}
