'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import styles from './form-field.module.css';
import { Checkbox } from '@/components/ui/checkbox';

import { useTranslations } from '@/components/i18n/provider';
import type { ReactNode } from 'react';
import { Text } from '@/components/ui';
export function FormField({
  id,
  label,
  error,
  description,
  labelAction,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  description?: string;
  labelAction?: ReactNode;
  children: ReactNode;
}) {
  const t = useTranslations();
  return (
    <div className="form-field">
      <div className="form-field-label-row">
        <Text as="label" htmlFor={id}>
          {t(label)}
        </Text>
        {labelAction}
      </div>
      {children}
      {description && (
        <Text as="p" variant="description" id={`${id}-help`}>
          {t(description)}
        </Text>
      )}
      {error && (
        <>
          <FormFeedback message={`${t(label)}: ${t(error)}`} error />
          <span hidden id={`${id}-error`}>
            {t(error)}
          </span>
        </>
      )}
    </div>
  );
}
export function CheckField({
  name,
  label,
  defaultChecked,
  checked,
  onChange,
  value,
  align = 'inline',
  appearance = 'switch',
}: {
  name: string;
  label: string;
  defaultChecked?: boolean;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
  value?: string;
  align?: 'inline' | 'spread';
  appearance?: 'switch' | 'checkbox';
}) {
  const t = useTranslations();
  return (
    <label className={`menu-check ${align === 'spread' ? styles.spread : ''}`}>
      <Checkbox
        appearance={appearance}
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        checked={checked}
        onChange={onChange ? (event) => onChange(event.currentTarget.checked) : undefined}
      />
      <Text>{t(label)}</Text>
    </label>
  );
}
