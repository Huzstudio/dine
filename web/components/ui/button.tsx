import styles from './button.module.css';
import { componentClasses } from './component-classes';
import Link, { ApplicationAnchor } from '@/components/navigation/link';
import type { ComponentPropsWithRef } from 'react';
import { Text } from './text';
import { Icon, type IconName } from './icon';

export type ButtonSize = 'small' | 'medium' | 'large' | 'xlarge';
export type ButtonVariant =
  | 'primary'
  | 'white'
  | 'light'
  | 'ghost'
  | 'danger'
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'mint'
  | 'teal'
  | 'cyan'
  | 'blue'
  | 'indigo'
  | 'purple'
  | 'pink'
  | 'brown';
export type ButtonProps = ComponentPropsWithRef<'button'> & {
  size?: ButtonSize;
  fullWidth?: boolean;
  contentAlign?: 'center' | 'between';
  loading?: boolean;
  selectionIndicator?: 'ring' | 'none';
  icon?: IconName;
  iconOnly?: boolean;
  iconSize?: 'default' | 'large';
  mobileIcon?: IconName;
  variant?: ButtonVariant;
};

export function Button({
  size = 'medium',
  fullWidth = false,
  contentAlign = 'center',
  loading = false,
  selectionIndicator = 'ring',
  variant = 'primary',
  icon,
  iconOnly = false,
  iconSize = 'default',
  mobileIcon,
  disabled,
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      data-ui-selection-indicator={selectionIndicator === 'none' ? 'none' : undefined}
      data-ui-button-size={size}
      data-ui-content-align={contentAlign === 'between' ? 'between' : undefined}
      data-ui-icon-size={iconSize === 'large' ? 'large' : undefined}
      data-ui-surface={
        variant === 'light' || variant === 'white' || variant === 'ghost' ? 'light' : 'dark'
      }
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={componentClasses(
        styles,
        `ui-button ui-button--${variant} ${fullWidth ? 'ui-button--full' : ''} ${iconOnly ? 'ui-button--icon-only' : ''} ${mobileIcon ? 'ui-button--mobile-icon' : ''} ${className}`,
      )}
    >
      {loading && <span className={componentClasses(styles, 'ui-spinner')} aria-hidden="true" />}
      <Text className={componentClasses(styles, 'ui-button-label')}>
        {(icon || mobileIcon) && (
          <Icon
            name={icon ?? mobileIcon!}
            size={20}
            inheritButtonSize={iconSize !== 'large'}
            className={!icon && mobileIcon ? styles.mobileIcon : undefined}
          />
        )}
        {mobileIcon ? <span className={styles.mobileLabel}>{children}</span> : children}
      </Text>
    </button>
  );
}

export type ButtonLinkProps = Omit<ComponentPropsWithRef<'a'>, 'href'> & {
  href: string;
  navigation?: 'client' | 'document';
  prefetch?: ComponentPropsWithRef<typeof Link>['prefetch'];
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
  fullWidth?: boolean;
};

/** Navigation keeps anchor semantics and shares the documented button appearance. */
export function ButtonLink({
  navigation = 'document',
  prefetch,
  size = 'medium',
  iconOnly = false,
  variant = 'primary',
  fullWidth = false,
  className = '',
  ...props
}: ButtonLinkProps) {
  const Anchor = navigation === 'client' ? Link : ApplicationAnchor;
  return (
    <Anchor
      {...props}
      data-ui-button-size={size}
      {...(navigation === 'client' ? { prefetch } : {})}
      data-ui-surface={
        variant === 'light' || variant === 'white' || variant === 'ghost' ? 'light' : 'dark'
      }
      className={componentClasses(
        styles,
        `ui-button ui-button-link ui-button--${variant} ${iconOnly ? 'ui-button--icon-only' : ''} ${fullWidth ? 'ui-button--full' : ''} ${className}`,
      )}
    />
  );
}

/** Noninteractive illustration or a decorative action inside an existing link. */
export function ButtonSurface({
  size = 'medium',
  variant = 'primary',
  className = '',
  ...props
}: ComponentPropsWithRef<'span'> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <span
      {...props}
      data-ui-button-size={size}
      data-ui-surface={
        variant === 'light' || variant === 'white' || variant === 'ghost' ? 'light' : 'dark'
      }
      className={componentClasses(styles, `ui-button ui-button--${variant} ${className}`)}
    />
  );
}

export function ButtonContent({ className = '', ...props }: ComponentPropsWithRef<'span'>) {
  return <span {...props} className={componentClasses(styles, `ui-button-content ${className}`)} />;
}

export function Spinner({ className = '', ...props }: ComponentPropsWithRef<'span'>) {
  return (
    <span
      aria-hidden="true"
      {...props}
      className={componentClasses(styles, `ui-spinner ${className}`)}
    />
  );
}

export function ButtonLabel({ className = '', ...props }: ComponentPropsWithRef<'span'>) {
  return <Text {...props} className={componentClasses(styles, `ui-button-label ${className}`)} />;
}
