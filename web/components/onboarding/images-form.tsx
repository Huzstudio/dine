'use client';
import { browserApplicationPath } from '@/lib/domains/navigation';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useTranslations } from '@/components/i18n/provider';

import { startTransition, useActionState, useRef, useState } from 'react';
import { saveImages } from '@/app/dine/onboarding/actions';
import { Button, Text } from '@/components/ui';
import type { BusinessInformationState } from '@/lib/auth/business-information';
import { AssetUpload, AssetGrid } from './asset-upload';

export function ImagesForm({
  initialLogoKey = '',
  initialCoverKey = '',
  initialPreviews,
}: {
  initialLogoKey?: string;
  initialCoverKey?: string;
  initialPreviews?: { logo: string; cover: string };
}) {
  const t = useTranslations();
  const [assets, setAssets] = useState<{
    logo: { file: File | null; key: string };
    cover: { file: File | null; key: string };
  }>({ logo: { file: null, key: initialLogoKey }, cover: { file: null, key: initialCoverKey } });
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const submitting = useRef(false);
  const [state, submit, pending] = useActionState<BusinessInformationState, FormData>(
    saveImages,
    {},
  );
  return (
    <form
      className="onboarding-business-form"
      aria-label={t('Görseller')}
      action={submit}
      onSubmit={async (event) => {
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
              const response = await fetch(browserApplicationPath('/dine/api/onboarding/assets'), {
                method: 'POST',
                body,
              });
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
      }}
    >
      <input type="hidden" name="logo_key" value={assets.logo.key} />
      <input type="hidden" name="cover_key" value={assets.cover.key} />
      <fieldset className="onboarding-form-section" disabled={pending || uploading}>
        <Text variant="heading" as="h2">
          {t('Görseller')}{' '}
        </Text>
        <Text variant="description" className="menu-help">
          {t('Logo ve kapak görseli isteğe bağlıdır. Görsel eklemeden devam edebilirsiniz.')}{' '}
        </Text>
        <AssetGrid>
          <AssetUpload
            kind="logo"
            label="Logo"
            initialKey={initialLogoKey}
            initialPreview={initialPreviews?.logo}
            disabled={pending || uploading}
            onSelection={(file, key) =>
              setAssets((current) => ({ ...current, logo: { file, key } }))
            }
          />
          <AssetUpload
            kind="cover"
            label={t('Kapak görseli')}
            initialKey={initialCoverKey}
            initialPreview={initialPreviews?.cover}
            disabled={pending || uploading}
            onSelection={(file, key) =>
              setAssets((current) => ({ ...current, cover: { file, key } }))
            }
          />
        </AssetGrid>
      </fieldset>
      {uploadError && <FormFeedback message={uploadError} error />}
      {state.error && <FormFeedback message={state.error} error event={state} />}
      <Button
        variant="blue"
        type="submit"
        fullWidth
        loading={pending || uploading}
        disabled={uploading}
      >
        {t('Devam et')}{' '}
      </Button>
    </form>
  );
}
