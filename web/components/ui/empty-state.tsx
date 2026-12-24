import type { ComponentPropsWithRef } from 'react';
import { componentClasses } from './component-classes';
import styles from './empty-state.module.css';

/** Existing menu empty/error surface. Children retain their own semantics and actions. */
export function EmptyState({
  compact = false,
  className = '',
  ...props
}: ComponentPropsWithRef<'section'> & { compact?: boolean }) {
  return (
    <section
      {...props}
      className={componentClasses(
        styles,
        `menu-empty ${compact ? 'menu-empty--compact' : ''} ${className}`,
      )}
    />
  );
}
