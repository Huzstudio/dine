'use client';
import { browserApplicationPath } from '@/lib/domains/navigation';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useTranslations } from '@/components/i18n/provider';

import { startTransition, useActionState, useId, useRef, useState } from 'react';
import { saveBusinessInformation } from '@/app/dine/onboarding/actions';
import type {
  BusinessInformation,
  BusinessInformationState,
} from '@/lib/auth/business-information';
import { FooterAction } from '@/components/dashboard/footer-action';
import { Button, Input, Text, Textarea } from '@/components/ui';
import { BusinessSettingsFields } from '@/components/settings/business-settings-fields';
import { AssetUpload, AssetGrid } from './asset-upload';

type BusinessInformationFormProps = {
  paid?: boolean;
  socialLimit?: number;
  footerAction?: boolean;
  images?: { logo: string; cover: string };
  action?: (
    previous: BusinessInformationState,
    form: FormData,
  ) => Promise<BusinessInformationState>;
  submitLabel?: string;
  className?: string;
  businessName?: string;
  businessRevision?: string;
  initialValues?: BusinessInformation;
};

export function BusinessInformationForm({
  footerAction = false,
  paid = false,
  socialLimit = 1,
  images,
  action = saveBusinessInformation,
  submitLabel = 'Devam et',
  className = '',
  businessName = '',
  businessRevision = '',
  initialValues,
}: BusinessInformationFormProps) {
  const t = useTranslations();
  const formId = useId();
  const [assets, setAssets] = useState<{
    logo: { file: File | null; key: string };
    cover: { file: File | null; key: string };
  }>({
    logo: { file: null, key: initialValues?.logo_key ?? '' },
    cover: { file: null, key: initialValues?.cover_key ?? '' },
  });
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const submitting = useRef(false);

  const [description, setDescription] = useState(initialValues?.company_description ?? '');
  const [state, submit, pending] = useActionState<BusinessInformationState, FormData>(action, {});
  return (
    <form
      id={formId}
      className={`onboarding-business-form ${className}`}
      aria-label={t('İşyeri bilgileri')}
      action={submit}
      onSubmit={
        images
          ? async (event) => {
              event.preventDefault();
              if (submitting.current || pending) return;
              const form = new FormData(event.currentTarget);
              submitting.current = true;
              setUploading(true);
              setUploadError('');
              try {
                for (const kind of ['logo', 'cover'] as const) {
                  let key = assets[kind].key;
                  if (assets[kind].file) {
                    const body = new FormData();
                    body.set('file', assets[kind].file);
                    body.set('kind', kind);
                    const response = await fetch(
                      browserApplicationPath('/dine/api/onboarding/assets'),
                      {
                        method: 'POST',
                        body,
                      },
                    );
                    const result = await response.json();
                    if (!response.ok || typeof result.key !== 'string')
                      throw new Error(result.error || t('Görsel yüklenemedi.'));
                    key = result.key;
                    setAssets((current) => ({ ...current, [kind]: { file: null, key } }));
                  }
                  form.set(`${kind}_key`, key);
                }
                startTransition(() => submit(form));
              } catch (error) {
                setUploadError(error instanceof Error ? error.message : t('Görsel yüklenemedi.'));
              } finally {
                submitting.current = false;
                setUploading(false);
              }
            }
          : undefined
      }
    >
      {images && (
        <input type="hidden" name="business_revision" value={state.revision ?? businessRevision} />
      )}
      {images && (
        <fieldset className="onboarding-form-section" disabled={pending || uploading}>
          <div className="restaurant-section-heading">
            <span className="restaurant-section-index">01</span>
            <Text variant="heading" as="h2">
              {t('Görseller')}
            </Text>
            <p className="menu-help">
              {t('Restoranınızın ilk izlenimi. Logonuz ve kapak görseliniz menünüzü tamamlasın.')}
            </p>
          </div>
          <AssetGrid>
            <AssetUpload
              kind="logo"
              compact
              label="Logo"
              initialKey={initialValues?.logo_key}
              initialPreview={images?.logo}
              disabled={pending || uploading}
              onSelection={(file, key) =>
                setAssets((current) => ({ ...current, logo: { file, key } }))
              }
            />
            <AssetUpload
              kind="cover"
              label={t('Kapak görseli')}
              initialKey={initialValues?.cover_key}
              initialPreview={images?.cover}
              disabled={pending || uploading}
              onSelection={(file, key) =>
                setAssets((current) => ({ ...current, cover: { file, key } }))
              }
            />
          </AssetGrid>
        </fieldset>
      )}
      <fieldset
        disabled={pending || uploading}
        className="onboarding-form-section"
        aria-labelledby="business-basic-heading"
      >
        <div className="restaurant-section-heading">
          {images && <span className="restaurant-section-index">02</span>}
          <Text variant="heading" as="h2" id="business-basic-heading">
            {t('Temel bilgiler')}
          </Text>
          {images && (
            <p className="menu-help">
              {t('Misafirleriniz sizi tanısın. Menünüzde görünecek bilgileri buradan düzenleyin.')}
            </p>
          )}
        </div>
        <div className="restaurant-section-body">
          <div className="form-field">
            <Text as="label" htmlFor="company-name">
              {t('Mağaza adı')}{' '}
              <span className="onboarding-required" aria-hidden="true">
                *
              </span>
            </Text>
            <Input
              id="company-name"
              name="company_name"
              required
              maxLength={160}
              autoComplete="organization"
              defaultValue={initialValues?.company_name ?? businessName}
              placeholder={t('Mağazanızın adı')}
            />
          </div>
          <div className="form-field">
            <Text as="label" htmlFor="company-title">
              {t('Mağaza başlığı')}{' '}
            </Text>
            <Input
              id="company-title"
              name="company_title"
              defaultValue={initialValues?.company_title}
              maxLength={160}
              placeholder={t('Mağazanızın başlığı')}
            />
          </div>
          <div className="form-field">
            <Text as="label" htmlFor="working-hours">
              {t('Çalışma aralığı')}{' '}
            </Text>
            <Input
              id="working-hours"
              name="working_hours"
              defaultValue={initialValues?.working_hours}
              maxLength={160}
              placeholder={t('Örn. Pazartesi–Cumartesi, 09:00–22:00')}
            />
          </div>
          <div className="form-field">
            <div className="form-label-row">
              <Text as="label" htmlFor="company-description">
                {t('Mağaza açıklaması')}{' '}
              </Text>
              <Text variant="caption" id="company-description-count">
                {description.length}/2048
              </Text>
            </div>
            <Textarea
              id="company-description"
              name="company_description"
              maxLength={2048}
              value={description}
              aria-describedby="company-description-count"
              onChange={(event) => {
                setDescription(event.currentTarget.value);
                event.currentTarget.style.height = 'auto';
                event.currentTarget.style.height = `${event.currentTarget.scrollHeight + 2}px`;
              }}
              rows={4}
              placeholder={t('Mağazanızdan kısaca bahsedin')}
            />
          </div>
          <div className="form-field">
            <Text as="label" htmlFor="company-address">
              {t('Mağaza adresi')}{' '}
            </Text>
            <Input
              id="company-address"
              name="company_address"
              defaultValue={initialValues?.company_address}
              autoComplete="street-address"
              maxLength={500}
              placeholder={t('Mağazanızın adresini girin')}
            />
          </div>
        </div>
      </fieldset>
      {images && (
        <BusinessSettingsFields
          paid={paid}
          socialLimit={socialLimit}
          business={initialValues}
          disabled={pending || uploading}
        />
      )}
      {uploadError && <FormFeedback message={uploadError} error />}
      {state.error && <FormFeedback message={state.error} error event={state} />}
      {state.success && <FormFeedback message={state.success} event={state} />}
      {footerAction ? (
        <FooterAction>
          <Button variant="blue" type="submit" form={formId} loading={pending || uploading}>
            {t(submitLabel)}
          </Button>
        </FooterAction>
      ) : (
        <Button variant="blue" type="submit" fullWidth loading={pending || uploading}>
          {t(submitLabel)}
        </Button>
      )}
    </form>
  );
}
