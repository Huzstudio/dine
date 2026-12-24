'use client';

import styles from './dialog.module.css';
import { useToastLayer } from './toast-provider';
import { useEffect, useRef, useState, type ReactNode } from 'react';

export type DialogProps = {
  children: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  appearance?: 'standard' | 'notification' | 'customer' | 'embedded';
  labelledBy: string;
  describedBy?: string;
};

export function Dialog({
  children,
  open,
  defaultOpen = false,
  onOpenChange,
  className = '',
  appearance = 'standard',
  labelledBy,
  describedBy,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const isOpen = open ?? internalOpen;
  useToastLayer(isOpen, ref);
  function change(value: boolean) {
    if (open === undefined) setInternalOpen(value);
    onOpenChange?.(value);
  }
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);
  return (
    <dialog
      ref={ref}
      className={`ui-dialog ${styles.dialog} ${appearance === 'standard' ? styles.standardSurface : ''} ${appearance === 'notification' ? styles.notification : appearance === 'embedded' ? styles.embedded : styles.frame} ${className}`}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onKeyDown={(event) => {
        if (event.key !== 'Tab') return;
        const items = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>(
            'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]',
          ),
        ).filter((element) => element.tabIndex >= 0 && element.getClientRects().length > 0);
        const first = items[0];
        const last = items.at(-1);
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }}
      onCancel={(event) => {
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        change(false);
      }}
      onClose={(event) => {
        if (event.target !== event.currentTarget) return;
        if (isOpen) change(false);
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const box = event.currentTarget.getBoundingClientRect();
        if (
          event.clientX < box.left ||
          event.clientX > box.right ||
          event.clientY < box.top ||
          event.clientY > box.bottom
        )
          change(false);
      }}
    >
      {children}
    </dialog>
  );
}
