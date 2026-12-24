import styles from './badge.module.css';
import { componentClasses } from './component-classes';
import type { HTMLAttributes } from 'react';
export type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: 'default' | 'black' | 'red' | 'green' | 'blue';
  compactOnMobile?: boolean;
};
export function Badge({
  variant = 'default',
  compactOnMobile = false,
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      title={compactOnMobile && typeof children === 'string' ? children : undefined}
      {...props}
      className={componentClasses(
        styles,
        `ui-badge ui-badge--${variant} ${compactOnMobile ? 'ui-badge--mobile-dot' : ''} ${className}`,
      )}
    >
      {compactOnMobile ? <span className={styles.label}>{children}</span> : children}
    </span>
  );
}
