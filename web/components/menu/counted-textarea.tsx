'use client';
import { useState } from 'react';
import { Text, Textarea } from '@/components/ui';
import type { TextareaProps } from '@/components/ui/textarea';
import { FormField } from './form-field';
export function CountedTextarea({
  id,
  name,
  label,
  maximum,
  initial = '',
  description,
  error,
  heightMode,
}: {
  id: string;
  name: string;
  label: string;
  maximum: number;
  initial?: string;
  description?: string;
  error?: string;
  heightMode?: TextareaProps['heightMode'];
}) {
  const [value, setValue] = useState(initial);
  return (
    <FormField
      id={id}
      label={label}
      description={description}
      error={error}
      labelAction={
        <Text variant="caption" id={`${id}-count`}>
          {value.length}/{maximum}
        </Text>
      }
    >
      <Textarea
        id={id}
        name={name}
        value={value}
        onChange={(event) => setValue(event.currentTarget.value)}
        rows={4}
        heightMode={heightMode}
        maxLength={maximum}
        aria-describedby={`${id}-count${description ? ` ${id}-help` : ''}`}
      />
    </FormField>
  );
}
