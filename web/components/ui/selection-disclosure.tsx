'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { Icon } from './icon';
import styles from './selection-disclosure.module.css';

/** Multi-choice composition: native choices remain independently tabbable. */
export function SelectionDisclosure({
  label,
  summary,
  disabled = false,
  children,
}: {
  label: string;
  summary: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  const root = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target) && root.current)
        root.current.open = false;
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, []);
  return (
    <details
      className={styles.root}
      ref={root}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.preventDefault();
          event.stopPropagation();
          event.currentTarget.open = false;
          event.currentTarget.querySelector('summary')?.focus();
        }
      }}
    >
      <summary
        aria-label={label}
        aria-disabled={disabled || undefined}
        onClick={(event) => {
          if (disabled) event.preventDefault();
        }}
      >
        <span>{summary}</span>
        <Icon name="Arrows-chevron_Arrow-Down_Outlined" size={16} />
      </summary>
      <div className={styles.options} role="group" aria-label={label}>
        {children}
      </div>
    </details>
  );
}
