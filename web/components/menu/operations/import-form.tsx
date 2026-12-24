'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useTranslations } from '@/components/i18n/provider';

import { useRef, useState, useTransition } from 'react';
import { Button, Input, Select, Text } from '@/components/ui';
import { previewImport } from '@/app/dine/dashboard/settings/operations/actions';
import { FormError } from '../feedback';
import { FormField } from '../form-field';
import { COMMON_CURRENCIES, formatPrice, type MenuMutationState } from '@/lib/menu/management';
export function ImportForm({
  onImport,
  state,
  disabled,
}: {
  onImport: (form: FormData) => void;
  state: MenuMutationState;
  disabled: boolean;
}) {
  const t = useTranslations();
  const form = useRef<HTMLFormElement>(null);
  const [preview, setPreview] = useState<Awaited<ReturnType<typeof previewImport>> | null>(null),
    [currency, setCurrency] = useState('TRY');
  const [pending, start] = useTransition();
  return (
    <section className="experience-section">
      <div className="menu-form-actions">
        <a
          className="menu-link-button"
          href="/dine/dashboard/settings/operations/export?format=csv&template=1"
        >
          {t('CSV şablonu indir')}{' '}
        </a>
        <a
          className="menu-link-button"
          href="/dine/dashboard/settings/operations/export?format=xlsx&template=1"
        >
          {t('Excel şablonu indir')}{' '}
        </a>
      </div>
      <form
        ref={form}
        className="menu-form"
        aria-label={t('Menü içe aktarma')}
        onChange={() => setPreview(null)}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          start(async () => {
            try {
              setPreview(await previewImport(data));
            } catch {
              setPreview({
                hash: '',
                menuName: '',
                currency: '',
                errors: [],
                summary: null,
                rows: [],
                error: t('Önizleme alınamadı. Bağlantınızı kontrol edip tekrar deneyin.'),
              });
            }
          });
        }}
      >
        <FormField
          id="import-name"
          label={t('Yeni menü adı')}
          description={t(
            'CSV/Excel için kullanılır. JSON dosyasındaki menü adı ve para birimi korunur.',
          )}
        >
          <Input
            id="import-name"
            name="name"
            maxLength={160}
            required
            defaultValue="İçe aktarılan menü"
          />
        </FormField>
        <Select
          name="currency"
          value={currency}
          options={COMMON_CURRENCIES}
          onValueChange={(value) => {
            setCurrency(value);
            setPreview(null);
          }}
          aria-label={t('İçe aktarma para birimi')}
        />
        <Input
          aria-label={t('Menü dosyası')}
          name="file"
          type="file"
          accept=".csv,.xlsx,.json"
          required
        />
        <Button variant="light" type="submit" loading={pending}>
          {t('İçe aktarmayı önizle')}{' '}
        </Button>
      </form>
      {preview && (
        <div aria-live="polite">
          {preview.error && <FormFeedback message={preview.error} error event={preview} />}
          {preview.errors.length > 0 && (
            <>
              <Text as="h3">{t('Hata raporu')}</Text>
              <ul>
                {preview.errors.map((e, i) => (
                  <li key={i}>
                    {t('Satır')} {e.row}: {t(e.message)}
                  </li>
                ))}
              </ul>
            </>
          )}
          {preview.summary && (
            <>
              <p>
                {preview.menuName} · {preview.currency}
              </p>
              <p>
                {preview.summary.categories} {t('kategori,')} {preview.summary.products}{' '}
                {t('ürün,')} {preview.summary.groups} {t('seçenek grubu. İlk 20 ürün:')}{' '}
              </p>
              <ul>
                {preview.rows.map((p, i) => (
                  <li key={i}>
                    {p.category} / {p.name} —{' '}
                    {formatPrice(p.price_minor, preview.currency, t.locale)}
                  </li>
                ))}
              </ul>
              <Button
                variant="blue"
                disabled={pending || disabled}
                onClick={() => {
                  if (!form.current) return;
                  const data = new FormData(form.current);
                  data.set('preview_hash', preview.hash);
                  onImport(data);
                }}
              >
                {t('İçe aktar')}{' '}
              </Button>
            </>
          )}
        </div>
      )}
      <FormError state={state} />
    </section>
  );
}
