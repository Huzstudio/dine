'use client';
import styles from './sortable.module.css';
import { componentClasses } from '@/components/ui/component-classes';

import { useTranslations } from '@/components/i18n/provider';
import { useRef, useState, type ReactNode } from 'react';
import { Button, Text } from '@/components/ui';
import { reorderEntries, shiftEntry } from '@/app/dine/dashboard/menu/actions';
import { useMenuMutation } from './feedback';

export function useMenuOrder<T extends { id: string }>(
  items: T[],
  menuId: string,
  kind: 'category' | 'product',
  categoryId?: string,
) {
  const mutation = useMenuMutation(reorderEntries, true);
  const shifts = useMenuMutation(shiftEntry, true);
  const pending = mutation.pending || shifts.pending;
  const signature = items.map((item) => item.id).join(',');
  const [preview, setPreview] = useState<{
    signature: string;
    ids: string[];
    source: string;
  } | null>(null);
  const drag = useRef<{ ids: string[]; source: string } | null>(null);
  const orderedItems =
    preview?.signature === signature
      ? preview.ids.flatMap((id) => {
          const item = items.find((item) => item.id === id);
          return item ? [item] : [];
        })
      : items;
  function beginDrag(source: string) {
    drag.current = { source, ids: items.map((item) => item.id) };
    setPreview({ signature, ...drag.current });
  }
  function previewDrag(target: string) {
    if (pending || !drag.current || drag.current.source === target) return;
    const ids = [...drag.current.ids];
    const from = ids.indexOf(drag.current.source),
      to = ids.indexOf(target);
    if (from < 0 || to < 0) return;
    ids.splice(to, 0, ids.splice(from, 1)[0]);
    drag.current = { ...drag.current, ids };
    setPreview({ signature, ...drag.current });
  }
  function endDrag() {
    drag.current = null;
    setPreview(null);
  }

  function move(source: string, target: string) {
    if (pending || source === target) return;
    const original = items.map((item) => item.id);
    const from = original.indexOf(source),
      to = original.indexOf(target);
    if (from < 0 || to < 0) return;
    const ordered = drag.current?.source === source ? [...drag.current.ids] : [...original];
    if (!drag.current) ordered.splice(to, 0, ordered.splice(from, 1)[0]);
    drag.current = null;
    setPreview(null);
    const form = new FormData();
    form.set('menu_id', menuId);
    form.set('kind', kind);
    if (categoryId) form.set('category_id', categoryId);
    form.set('ids', JSON.stringify(ordered));
    form.set('original_ids', JSON.stringify(original));
    mutation.submit(form);
  }
  function shift(id: string, direction: 'up' | 'down' | 'first' | 'last') {
    if (pending) return;
    const form = new FormData();
    form.set('menu_id', menuId);
    form.set('kind', kind);
    form.set('id', id);
    form.set('direction', direction);
    if (categoryId) form.set('category_id', categoryId);
    shifts.submit(form);
  }
  return {
    pending,
    move,
    shift,
    orderedItems,
    beginDrag,
    previewDrag,
    endDrag,
    draggingId: preview?.signature === signature ? preview.source : null,
  };
}
export function SortableRow({
  id,
  name,
  index,
  items,
  offset = 0,
  total = items.length,
  shift,
  pending,
  move,
  children,
  className = '',
  beginDrag,
  previewDrag,
  endDrag,
  draggingId,
}: {
  id: string;
  name: string;
  index: number;
  items: { id: string }[];
  offset?: number;
  total?: number;
  shift: (id: string, direction: 'up' | 'down' | 'first' | 'last') => void;
  pending: boolean;
  move: (from: string, to: string) => void;
  children: ReactNode;
  className?: string;
  beginDrag?: (id: string) => void;
  previewDrag?: (id: string) => void;
  endDrag?: () => void;
  draggingId?: string | null;
}) {
  const t = useTranslations();
  return (
    <li
      className={componentClasses(
        styles,
        `menu-sortable-row ${className} ${draggingId === id ? 'menu-sortable-row--dragging' : ''}`,
      )}
      data-dragging={draggingId === id || undefined}
      onDragOver={(event) => {
        if (!pending) {
          event.preventDefault();
          previewDrag?.(id);
        }
      }}
      onDrop={(event) => {
        event.preventDefault();
        move(event.dataTransfer.getData('text/plain'), id);
      }}
    >
      <div className={componentClasses(styles, 'menu-order-controls')}>
        <Button
          size="small"
          iconOnly
          variant="light"
          className={componentClasses(styles, 'menu-drag-handle')}
          draggable={!pending}
          disabled={pending}
          onDragStart={(event) => {
            event.dataTransfer.setData('text/plain', id);
            event.dataTransfer.effectAllowed = 'move';
            beginDrag?.(id);
            const ghost = document.createElement('div');
            ghost.className = 'menu-drag-preview';
            ghost.textContent = `⠿  ${name}`;
            ghost.style.position = 'fixed';
            ghost.style.top = '-1000px';
            document.body.append(ghost);
            event.dataTransfer.setDragImage(ghost, 24, 24);
            const remove = () => {
              ghost.remove();
              document.removeEventListener('dragend', remove);
            };
            document.addEventListener('dragend', remove, { once: true });
          }}
          onDragEnd={() => endDrag?.()}
          aria-label={t('{0} sıralamak için sürükleyin', { 0: name })}
          data-tooltip={t('Sıralamak için sürükleyin')}
        >
          <Text aria-hidden="true">⠿</Text>
        </Button>
        <Button
          size="small"
          iconOnly
          variant="light"
          disabled={pending || offset + index === 0}
          onClick={() => shift(id, 'up')}
          aria-label={t('{0} yukarı taşı', { 0: name })}
          data-tooltip={t('Bir sıra yukarı taşı')}
        >
          ↑
        </Button>
        <Button
          size="small"
          iconOnly
          variant="light"
          disabled={pending || offset + index === total - 1}
          onClick={() => shift(id, 'down')}
          aria-label={t('{0} aşağı taşı', { 0: name })}
          data-tooltip={t('Bir sıra aşağı taşı')}
        >
          ↓
        </Button>
        <Button
          size="small"
          iconOnly
          variant="light"
          disabled={pending || offset + index === 0}
          onClick={() => shift(id, 'first')}
          aria-label={t('{0} en başa taşı', { 0: name })}
          data-tooltip={t('Listenin en başına taşı')}
        >
          ⤒
        </Button>
        <Button
          size="small"
          iconOnly
          variant="light"
          disabled={pending || offset + index === total - 1}
          onClick={() => shift(id, 'last')}
          aria-label={t('{0} en sona taşı', { 0: name })}
          data-tooltip={t('Listenin en sonuna taşı')}
        >
          ⤓
        </Button>
      </div>
      {children}
    </li>
  );
}
