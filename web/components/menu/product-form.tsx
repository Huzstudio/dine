'use client';
import { browserApplicationPath } from '@/lib/domains/navigation';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useTranslations } from '@/components/i18n/provider';

import { useRef, useState } from 'react';
import { useRouter } from '@/components/navigation/link';
import { z } from 'zod';
import { Button, Input } from '@/components/ui';
import { AssetUpload } from '@/components/onboarding/asset-upload';
import { saveProduct } from '@/app/dine/dashboard/menu/actions';
import { decimalToMinor, minorToDecimal } from '@/lib/menu/management';
import type { Category, OptionGroup, Product } from '@/lib/menu/types';
import { FormError, useMenuMutation } from './feedback';
import { FormField } from './form-field';
import { ProductFlags } from './product-flags';
import { CountedTextarea } from './counted-textarea';
import { PriceInput } from './price-input';
import { CategoryPicker } from './category-picker';
import { optionDrafts, ProductOptions, serializeOptions } from './product-options';

const uploadResponse = z.object({ key: z.string().startsWith('dine/'), url: z.string() });
export function ProductForm({
  menuId,
  currency,
  category,
  product,
  groups = [],
  preview = '',
}: {
  menuId: string;
  currency: string;
  category: Category;
  product?: Product;
  groups?: OptionGroup[];
  preview?: string;
}) {
  const t = useTranslations();
  const router = useRouter();
  const mutation = useMenuMutation(saveProduct);
  const submitting = useRef(false);
  const [options, setOptions] = useState(() => optionDrafts(groups));
  const [selectedCategory, setCategory] = useState({ id: category.id, name: category.name });
  const [asset, setAsset] = useState<{ file: File | null; key: string }>({
    file: null,
    key: product?.image_key ?? '',
  });
  const [uploading, setUploading] = useState(false),
    [clientError, setClientError] = useState('');
  const busy = uploading || mutation.pending;
  return (
    <form
      className="menu-form menu-product-form"
      aria-label={t('Ürün bilgileri')}
      onSubmit={async (event) => {
        event.preventDefault();
        if (submitting.current || mutation.pending) return;
        const form = new FormData(event.currentTarget);
        submitting.current = true;
        setClientError('');
        try {
          decimalToMinor(String(form.get('price') ?? ''));
          form.set('option_groups', JSON.stringify(serializeOptions(options)));
          let key = asset.key;
          if (asset.file) {
            setUploading(true);
            const body = new FormData();
            body.set('file', asset.file);
            const response = await fetch(browserApplicationPath('/dine/api/menu/assets'), {
              method: 'POST',
              body,
            });
            const result: unknown = await response.json();
            if (!response.ok)
              throw new Error(t('Görsel yüklenemedi. Dosyanızı kontrol edip tekrar deneyin.'));
            key = uploadResponse.parse(result).key;
            setAsset({ file: null, key });
          }
          form.set('image_key', key);
          mutation.submit(form, () =>
            router.push(`/dine/dashboard/menu/${menuId}/categories/${selectedCategory.id}`),
          );
        } catch (error) {
          setClientError(error instanceof Error ? error.message : t('Ürün kaydedilemedi.'));
        } finally {
          submitting.current = false;
          setUploading(false);
        }
      }}
    >
      <input type="hidden" name="menu_id" value={menuId} />
      {product && (
        <>
          <input type="hidden" name="product_id" value={product.id} />
          <input type="hidden" name="updated_at" value={product.updated_at} />
        </>
      )}
      <fieldset disabled={busy}>
        <div className="menu-product-basics">
          <div className="menu-product-image">
            <AssetUpload
              kind="product"
              label={t('Ürün görseli')}
              initialKey={product?.image_key}
              initialPreview={preview}
              disabled={busy}
              onSelection={(file, key) => setAsset({ file, key })}
            />
          </div>
          <div className="menu-product-fields">
            <CategoryPicker menuId={menuId} value={selectedCategory} onChange={setCategory} />
            <FormField
              id="product-name"
              label={t('Ürün adı *')}
              error={mutation.state.fields?.name}
            >
              <Input
                id="product-name"
                name="name"
                required
                maxLength={160}
                defaultValue={product?.name}
                placeholder={t('Ürünün adı')}
              />
            </FormField>
            <FormField
              id="product-price"
              label={t('Ürün fiyatı ({0}) *', { 0: currency })}
              error={mutation.state.fields?.price}
            >
              <PriceInput
                id="product-price"
                name="price"
                currency={currency}
                initial={product ? minorToDecimal(product.price_minor) : ''}
              />
            </FormField>
            <CountedTextarea
              heightMode="bounded"
              id="product-description"
              name="description"
              label={t('Açıklama')}
              maximum={2048}
              initial={product?.description}
            />
          </div>
        </div>
        <div className="menu-form-grid">
          <CountedTextarea
            heightMode="bounded"
            id="product-ingredients"
            name="ingredients"
            label={t('İçerik')}
            maximum={2048}
            initial={product?.ingredients}
          />
          <CountedTextarea
            heightMode="bounded"
            id="product-allergens"
            name="allergens"
            label="Alerjenler"
            maximum={2430}
            initial={product?.allergens.join(', ')}
            description={t('Virgülle ayırın. Örn. Süt, yumurta, fındık')}
            error={mutation.state.fields?.allergens}
          />
        </div>
        <ProductFlags product={product} />
        <ProductOptions groups={options} onChange={setOptions} currency={currency} />
        {mutation.state.fields?.option_groups && (
          <FormFeedback
            message={mutation.state.fields.option_groups}
            error
            event={mutation.state}
          />
        )}
      </fieldset>
      {clientError && <FormFeedback message={clientError} error />}
      <FormError state={mutation.state} />
      <div className="menu-form-actions">
        <Button
          variant="light"
          disabled={busy}
          onClick={() => router.push(`/dine/dashboard/menu/${menuId}/categories/${category.id}`)}
        >
          {t('Vazgeç')}{' '}
        </Button>
        <Button variant="blue" type="submit" loading={busy}>
          {t('Ürünü kaydet')}{' '}
        </Button>
      </div>
    </form>
  );
}
