import type { ComponentPropsWithRef } from 'react';
import styles from './checkbox.module.css';

export type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type'> & {
  appearance?: 'switch' | 'checkbox';
};

/** Native form control; settings toggle by default, square checkbox for selections. */
export function Checkbox({ appearance = 'switch', className = '', ...props }: CheckboxProps) {
  return (
    <input
      role={appearance === 'switch' ? 'switch' : undefined}
      {...props}
      type="checkbox"
      className={`menu-checkbox ${styles.checkbox} ${appearance === 'checkbox' ? styles.selection : ''} ${className}`}
    />
  );
}
