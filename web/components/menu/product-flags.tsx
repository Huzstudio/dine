'use client';
import styles from './product-flags.module.css';
import { useFloatingPanel } from '@/components/ui/use-floating-panel';
import { componentClasses } from '@/components/ui/component-classes';

import { useTranslations } from '@/components/i18n/provider';

import { useEffect, useId, useRef, useState } from 'react';
import { Button, Icon } from '@/components/ui';
import { PRODUCT_TAG_LABELS } from '@/lib/menu/management';
import { PRODUCT_TAGS } from '@/lib/menu/validation';
import type { Product } from '@/lib/menu/types';
import { CheckField } from './form-field';
export function ProductFlags({ product }: { product?: Product }) {
  const t = useTranslations();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const panel = useFloatingPanel({ open, trigger, matchWidth: true });
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    // Safari may leave focus on the body after mouse selection of a checkbox.
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  return (
    <div
      ref={root}
      className={componentClasses(styles, 'product-flags-dropdown')}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
          setOpen(false);
      }}
    >
      <Button
        ref={trigger}
        variant="white"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
      >
        {t('Etiketler ve durum')} <Icon name="Arrows-chevron_Arrow-Down_Outlined" size={16} />
      </Button>
      <div
        id={id}
        ref={panel}
        popover="manual"
        role="group"
        aria-label={t('Etiketler ve durum seçenekleri')}
        className={componentClasses(styles, 'product-flags-popover')}
        hidden={!open}
      >
        {PRODUCT_TAGS.map((tag) => (
          <CheckField
            appearance="checkbox"
            key={tag}
            name="tags"
            value={tag}
            label={PRODUCT_TAG_LABELS[tag]}
            defaultChecked={product?.tags.includes(tag)}
          />
        ))}
        <CheckField
          appearance="checkbox"
          name="is_visible"
          label={t('Ürün görünür')}
          defaultChecked={product?.is_visible ?? true}
        />
        <CheckField
          appearance="checkbox"
          name="is_available"
          label={t('Ürün mevcut (tükenmedi)')}
          defaultChecked={product?.is_available ?? true}
        />
        <CheckField
          appearance="checkbox"
          name="is_featured"
          label={t('Öne çıkan ürün')}
          defaultChecked={product?.is_featured ?? false}
        />
      </div>
    </div>
  );
}
