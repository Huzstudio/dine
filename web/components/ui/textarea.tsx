import type { ComponentPropsWithRef } from 'react';
import type { InputProps } from './input';
import styles from './input.module.css';

export type TextareaProps = ComponentPropsWithRef<'textarea'> &
  Pick<InputProps, 'status'> & {
    heightMode?: 'default' | 'bounded';
  };

export function Textarea({
  className = '',
  status = 'default',
  heightMode = 'default',
  ...props
}: TextareaProps) {
  const invalid =
    props['aria-invalid'] === true || props['aria-invalid'] === 'true' || status === 'error';
  return (
    <textarea
      {...props}
      aria-invalid={invalid || props['aria-invalid']}
      data-status={invalid ? 'error' : status}
      className={`ui-input ui-textarea ${styles.control} ${styles.textarea} ${heightMode === 'bounded' ? styles.bounded : ''} ${className}`}
    />
  );
}
