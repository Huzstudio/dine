'use client';
import { FormFeedback } from '@/components/ui/form-feedback';
import { useState, useTransition } from 'react';
import { useRouter } from '@/components/navigation/link';
import { Select } from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { localeOptions } from '@/lib/i18n/config';
import { changeLanguage } from '@/app/dine/language-actions';
import { useTranslations } from './provider';
export function LanguagePicker({
  preference = 'auto',
  compact = false,
}: {
  preference?: string;
  compact?: boolean;
}) {
  const t = useTranslations();
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  return (
    <div
      className={
        compact ? 'dine-language-picker dine-language-picker--compact' : 'dine-language-picker'
      }
    >
      {!compact && (
        <Text as="label" htmlFor="account-language">
          {t('Dil')}
        </Text>
      )}
      <Select
        id={compact ? 'landing-language' : 'account-language'}
        value={preference}
        loading={pending}
        controlSize={compact ? 'compact' : 'default'}
        align={compact ? 'end' : 'start'}
        side={compact ? 'top' : 'bottom'}
        aria-label={t('Dil')}
        options={localeOptions.map((option) => ({ value: option.value, label: t(option.label) }))}
        onValueChange={(value) => {
          setError('');
          startTransition(async () => {
            try {
              const result = await changeLanguage(value);
              if (result.error) setError(t(result.error));
              else router.refresh();
            } catch {
              setError(t('Dil tercihi kaydedilemedi. Tekrar deneyin.'));
            }
          });
        }}
      />
      {error && <FormFeedback message={error} error />}
    </div>
  );
}
