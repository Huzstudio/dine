'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import styles from './asset-upload.module.css';
import { componentClasses } from '@/components/ui/component-classes';

import { useTranslations } from '@/components/i18n/provider';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { Button, Input, Text, ImageEditorDialog, Icon } from '@/components/ui';
import {
  assetLimit,
  allowedAssetType,
  assetAccept,
  assetMime,
  type AssetKind,
} from '@/lib/storage/image-validation';

export function AssetUpload({
  kind,
  label,
  initialPreview = '',
  initialKey = '',
  disabled = false,
  compact = false,
  onSelection,
}: {
  kind: AssetKind | 'product';
  label: string;
  initialPreview?: string;
  initialKey?: string;
  disabled?: boolean;
  compact?: boolean;
  onSelection: (file: File | null, key: string) => void;
}) {
  const t = useTranslations();
  const input = useRef<HTMLInputElement>(null);
  const localUrl = useRef('');
  const [preview, setPreview] = useState(initialPreview);
  const [selected, setSelected] = useState(Boolean(initialKey));
  const [editing, setEditing] = useState<File | null>(null);
  const validationKind = kind === 'product' ? 'cover' : kind;
  const limit = assetLimit(validationKind);
  const [error, setError] = useState('');
  useEffect(
    () => () => {
      if (localUrl.current) URL.revokeObjectURL(localUrl.current);
    },
    [],
  );
  function commit(file: File) {
    if (localUrl.current) URL.revokeObjectURL(localUrl.current);
    localUrl.current = URL.createObjectURL(file);
    setPreview(localUrl.current);
    setSelected(true);
    setError('');
    onSelection(file, '');
  }
  function select(file?: File) {
    if (!file || disabled) return;
    const type = assetMime(file.name, file.type);
    if (type !== file.type)
      file = new File([file], file.name, { type, lastModified: file.lastModified });
    if (!allowedAssetType(file.type, validationKind) || !file.size || file.size > limit) {
      setError(
        kind === 'logo'
          ? t('PNG, JPEG, WebP veya SVG seçin. En fazla 2 MB.')
          : t('PNG, JPEG veya WebP seçin. En fazla 5 MB.'),
      );
      return;
    }
    if (file.type === 'image/svg+xml') commit(file);
    else {
      setError('');
      setEditing(file);
    }
  }
  return (
    <div className={componentClasses(styles, 'onboarding-asset-field')}>
      <Text
        as="label"
        htmlFor={`${kind}-upload`}
        className={componentClasses(styles, 'onboarding-asset-heading')}
      >
        {t(label)}
      </Text>
      <Input
        ref={input}
        id={`${kind}-upload`}
        type="file"
        accept={assetAccept(validationKind)}
        className={componentClasses(styles, 'onboarding-file-input')}
        disabled={disabled}
        onChange={(event) => {
          select(event.target.files?.[0]);
        }}
      />
      <div
        className={componentClasses(styles, `onboarding-asset-box onboarding-asset-box--${kind}`)}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          select(event.dataTransfer.files[0]);
        }}
      >
        {preview ? (
          <Image
            src={preview}
            alt={t(label)}
            fill
            unoptimized
            className={componentClasses(styles, 'onboarding-asset-image')}
          />
        ) : (
          <div
            className={componentClasses(
              styles,
              `onboarding-asset-placeholder ${compact ? 'onboarding-asset-placeholder--compact' : ''}`,
            )}
          >
            {compact && <Icon name="add" size={24} />}
            <Text>{compact ? t('Logo yükle') : t('Yüklemek için sürükleyin veya tıklayın')}</Text>
            <Text variant="caption">
              {!compact && (
                <>
                  {kind === 'logo' ? t('PNG, JPEG, WebP veya SVG') : t('PNG, JPEG veya WebP')}
                  <br />
                </>
              )}
              {t('En fazla')} {kind === 'logo' ? 2 : 5} {t('MB')}{' '}
            </Text>
          </div>
        )}

        {selected && (
          <Button
            variant="danger"
            size="small"
            iconOnly
            className={componentClasses(styles, 'onboarding-asset-remove')}
            disabled={disabled}
            aria-label={t('{0} kaldır', { 0: t(label) })}
            onClick={() => {
              if (localUrl.current) URL.revokeObjectURL(localUrl.current);
              localUrl.current = '';
              setPreview('');
              setSelected(false);
              setError('');
              onSelection(null, '');
            }}
          >
            <Icon name="close" size={14} />
          </Button>
        )}
      </div>
      <Button
        variant="white"
        disabled={disabled}
        aria-label={t('{0} seç', { 0: t(label) })}
        onClick={() => {
          if (input.current) {
            input.current.value = '';
            input.current.click();
          }
        }}
      >
        {t('{0} seç', { 0: t(label) })}
      </Button>
      {editing && (
        <ImageEditorDialog
          file={editing}
          aspectRatio={kind === 'cover' ? 16 / 9 : 1}
          maxBytes={limit}
          onCancel={() => setEditing(null)}
          onSave={(file) => {
            commit(file);
            setEditing(null);
          }}
        />
      )}
      {error && <FormFeedback message={error} error />}
    </div>
  );
}

export function AssetGrid({ children }: { children: import('react').ReactNode }) {
  return <div className={componentClasses(styles, 'onboarding-assets-grid')}>{children}</div>;
}
