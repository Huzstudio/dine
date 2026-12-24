'use client';
import { useTranslations } from '@/components/i18n/provider';
import styles from './toast.module.css';
import { componentClasses } from './component-classes';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './icon';
import { Button } from './button';
export type ToastProps = {
  title: string;
  description?: ReactNode;
  variant?: 'default' | 'success' | 'error';
  onDismiss: () => void;
  autoDismiss?: boolean;
  topLayer?: boolean;
  action?: ReactNode;
};
export function Toast({
  title,
  description,
  variant = 'default',
  onDismiss,
  action,
  autoDismiss = true,
  topLayer = false,
}: ToastProps) {
  const t = useTranslations();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (topLayer) root.current?.showPopover();
  }, [topLayer]);
  const [paused, setPaused] = useState(false);
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  }, [onDismiss]);
  useEffect(() => {
    if (paused || !autoDismiss) return;
    const timer = setTimeout(() => dismiss.current(), 3000);
    return () => clearTimeout(timer);
  }, [paused, autoDismiss]);
  return (
    <div
      ref={root}
      popover={topLayer ? 'manual' : undefined}
      className={componentClasses(styles, `ui-toast ui-toast--${variant}`)}
      data-ui-surface="dark"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      onClick={onDismiss}
    >
      {variant !== 'default' && (
        <Icon
          name={
            variant === 'success'
              ? 'Interface_essential_Circle_Checkamark_Filled'
              : 'Interface_essential_Circle_XMark_Filled'
          }
          size={24}
        />
      )}
      <div className={componentClasses(styles, 'ui-toast-content')}>
        <div role={variant === 'error' ? 'alert' : 'status'}>
          <p className={componentClasses(styles, 'ui-toast-title')}>{title}</p>
          {description && (
            <div className={componentClasses(styles, 'ui-toast-description')}>{description}</div>
          )}
        </div>
        {action}
      </div>
      <Button
        variant="ghost"
        size="small"
        iconOnly
        icon="close"
        aria-label={t('Bildirimi kapat')}
        onClick={onDismiss}
      />
    </div>
  );
}
