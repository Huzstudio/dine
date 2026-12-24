import type { ComponentPropsWithRef, ReactNode } from 'react';
import { Icon, type IconName } from './icon';
import styles from './input.module.css';

export type InputProps = ComponentPropsWithRef<'input'> & {
  icon?: IconName;
  endIcon?: IconName;
  iconSize?: number;
  status?: 'default' | 'success' | 'error';
  floatingLabel?: string;
  controlSize?: 'default' | 'large';
  surface?: 'default' | 'customer';
  appearance?: 'default' | 'embedded';
  endAdornment?: ReactNode;
};

export function Input({
  className = '',
  icon,
  endIcon,
  iconSize = 16,
  status = 'default',
  floatingLabel,
  controlSize = 'default',
  surface = 'default',
  appearance = 'default',
  endAdornment,
  ...props
}: InputProps) {
  const invalid =
    props['aria-invalid'] === true || props['aria-invalid'] === 'true' || status === 'error';
  const nativeControl = ['checkbox', 'radio', 'range', 'file', 'color'].includes(
    props.type ?? 'text',
  );
  const standaloneAdornment = endAdornment != null && !icon && !endIcon && !floatingLabel;
  const input = (
    <input
      {...props}
      aria-invalid={invalid || props['aria-invalid']}
      className={`ui-input ${nativeControl ? styles.nativeControl : `${styles.control} ${controlSize === 'large' && !floatingLabel ? styles.large : ''} ${surface === 'customer' ? styles.customer : ''} ${appearance === 'embedded' ? styles.embedded : ''} ${standaloneAdornment ? styles.adornedControl : ''}`}  ${floatingLabel ? `ui-input--floating ${styles.floatingControl}` : ''} ${className}`}
      data-status={invalid ? 'error' : status}
    />
  );
  if (!icon && !endIcon && !floatingLabel) {
    if (endAdornment == null) return input;
    return (
      <span className={styles.adorned}>
        {input}
        <span className={styles.adornment}>{endAdornment}</span>
      </span>
    );
  }
  const Wrapper = floatingLabel ? 'label' : 'span';
  return (
    <Wrapper
      className={`ui-input-shell ${styles.shell} ${surface === 'customer' ? styles.customer : ''} ${floatingLabel ? `ui-input-shell--floating ${styles.floatingShell}` : ''}`}
    >
      {icon && <Icon name={icon} size={iconSize} />}
      <span className={`ui-input-shell-content ${styles.content}`}>
        {floatingLabel && (
          <span className={`ui-input-floating-label ${styles.floatingLabel}`}>{floatingLabel}</span>
        )}
        {input}
      </span>
      {endIcon && <Icon name={endIcon} size={iconSize} />}
      {endAdornment}
    </Wrapper>
  );
}
