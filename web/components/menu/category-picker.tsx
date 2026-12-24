'use client';
import { browserApplicationPath } from '@/lib/domains/navigation';
import { FormFeedback } from '@/components/ui/form-feedback';
import styles from './category-picker.module.css';
import { useFloatingPanel } from '@/components/ui/use-floating-panel';
import { componentClasses } from '@/components/ui/component-classes';

import { useTranslations } from '@/components/i18n/provider';

import { useEffect, useId, useState, useRef } from 'react';
import { z } from 'zod';
import { Button, Icon, Text } from '@/components/ui';
const choiceSchema = z.object({
  items: z.array(z.object({ id: z.uuid(), name: z.string() })),
  page: z.number(),
  pageSize: z.number(),
  count: z.number(),
});
type Choice = { id: string; name: string };
export function CategoryPicker({
  menuId,
  value,
  onChange,
}: {
  menuId: string;
  value: Choice;
  onChange: (value: Choice) => void;
}) {
  const t = useTranslations();
  const title = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false),
    [page, setPage] = useState(1),
    [retry, setRetry] = useState(0);
  const [result, setResult] = useState<z.infer<typeof choiceSchema> | null>(null);
  const [error, setError] = useState('');
  const panel = useFloatingPanel({ open, trigger, matchWidth: true });
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(
          browserApplicationPath(`/dine/api/menu/categories?menu_id=${menuId}&page=${page}`),
          {
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error();
        const data = choiceSchema.parse(await response.json());
        if (!controller.signal.aborted) {
          setResult(data);
          setError('');
        }
      } catch {
        if (!controller.signal.aborted) setError(t('Kategoriler alınamadı. Tekrar deneyin.'));
      }
    }
    void load();
    return () => controller.abort();
  }, [open, page, menuId, retry, t]);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);
  useEffect(() => {
    if (!open || !result) return;
    const selected = root.current?.querySelector<HTMLButtonElement>(
      '[role="option"][aria-selected="true"]',
    );
    (selected ?? root.current?.querySelector<HTMLButtonElement>('[role="option"]'))?.focus();
  }, [open, result]);
  function navigate(next: number) {
    setResult(null);
    setError('');
    setPage(next);
  }
  return (
    <div
      className={componentClasses(styles, 'menu-category-picker')}
      ref={root}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget))
          setOpen(false);
      }}
    >
      <input type="hidden" name="category_id" value={value.id} />
      <Text>{t('Kategori *')}</Text>
      <Button
        variant="light"
        contentAlign="between"
        ref={trigger}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={t(title)}
        onClick={() => {
          setResult(null);
          setError('');
          setOpen(!open);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            event.preventDefault();
            setResult(null);
            setError('');
            setOpen(true);
          }
        }}
        aria-label={t('Kategori seç')}
      >
        {value.name} <Icon name="Arrows-chevron_Arrow-Down_Outlined" size={20} />
      </Button>
      {open && (
        <div
          ref={panel}
          popover="manual"
          className={componentClasses(styles, 'category-picker-popover')}
        >
          {error ? (
            <>
              <FormFeedback message={error} error />
              <Button
                onClick={() => {
                  setError('');
                  setRetry((value) => value + 1);
                }}
              >
                {t('Tekrar dene')}{' '}
              </Button>
            </>
          ) : !result ? (
            <Text as="p" role="status">
              {t('Kategoriler yükleniyor…')}{' '}
            </Text>
          ) : (
            <>
              <ul
                className={componentClasses(styles, 'menu-picker-list')}
                role="listbox"
                id={t(title)}
                aria-label="Kategoriler"
                onKeyDown={(event) => {
                  if (!['ArrowDown', 'ArrowUp', t('Home'), 'End'].includes(event.key)) return;
                  event.preventDefault();
                  const options = Array.from(
                    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="option"]'),
                  );
                  const current = options.findIndex((option) => option === document.activeElement);
                  const next =
                    event.key === 'Home'
                      ? 0
                      : event.key === 'End'
                        ? options.length - 1
                        : (current + (event.key === 'ArrowUp' ? -1 : 1) + options.length) %
                          options.length;
                  options[next]?.focus();
                }}
              >
                {result.items.map((item) => (
                  <li key={item.id}>
                    <Button
                      variant="light"
                      contentAlign="between"
                      fullWidth
                      onClick={() => {
                        onChange(item);
                        setOpen(false);
                        trigger.current?.focus();
                      }}
                      role="option"
                      aria-selected={item.id === value.id}
                    >
                      {item.name}
                      {item.id === value.id && (
                        <Icon name="Interface_essential_Circle_Checkamark_Filled" size={20} />
                      )}
                    </Button>
                  </li>
                ))}
              </ul>
              {result.items.length === 0 && <Text as="p">{t('Bu sayfada kategori yok.')}</Text>}
              <div className={componentClasses(styles, 'menu-pagination')}>
                <Button variant="light" disabled={page === 1} onClick={() => navigate(page - 1)}>
                  {t('Önceki')}{' '}
                </Button>
                <Text>
                  {page} / {Math.max(1, Math.ceil(result.count / result.pageSize))}
                </Text>
                <Button
                  variant="light"
                  disabled={page * result.pageSize >= result.count}
                  onClick={() => navigate(page + 1)}
                >
                  {t('Sonraki')}{' '}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
