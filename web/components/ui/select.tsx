'use client';
import styles from './select.module.css';
import { useFloatingPanel } from './use-floating-panel';
import buttonStyles from './button.module.css';
import { componentClasses } from './component-classes';

import { useEffect, useId, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import { useTranslations } from '@/components/i18n/provider';
import { Icon } from './icon';

export type SelectOptionData = { value: string; label: string; disabled?: boolean };
export type SelectProps = Omit<
  ComponentPropsWithoutRef<'button'>,
  'value' | 'defaultValue' | 'onChange' | 'children' | 'name'
> & {
  options: readonly SelectOptionData[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  name?: string;
  loading?: boolean;
  side?: 'top' | 'bottom';
  controlSize?: 'default' | 'compact';
  align?: 'start' | 'end';
  appearance?: 'default' | 'filter';
};

export function SelectOption({
  label,
  selected,
  active,
  ...props
}: ComponentPropsWithoutRef<'button'> & {
  label: string;
  selected: boolean;
  active: boolean;
}) {
  return (
    <button
      {...props}
      type="button"
      role="option"
      aria-selected={selected}
      tabIndex={-1}
      className={componentClasses(styles, 'ui-select-option')}
      data-active={active || undefined}
    >
      <span>{label}</span>
      {selected && <Icon name="check" size={16} />}
    </button>
  );
}

export function Select({
  options,
  value,
  defaultValue = '',
  onValueChange,
  placeholder,
  name,
  disabled,
  loading = false,
  side = 'bottom',
  controlSize = 'default',
  align = 'start',
  appearance = 'default',
  className = '',
  onKeyDown,
  onBlur,
  ...props
}: SelectProps) {
  const t = useTranslations();
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef({ text: '', time: 0 });
  const [internalValue, setInternalValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const panel = useFloatingPanel({ open, trigger, side, align, matchWidth: true });
  const selected = value ?? internalValue;
  const enabled = options
    .map((option, index) => (option.disabled ? -1 : index))
    .filter((index) => index >= 0);
  const current = options.find((option) => option.value === selected);
  function show() {
    if (!enabled.length) return;
    setActive(
      options.findIndex((option) => option.value === selected && !option.disabled) >= 0
        ? options.findIndex((option) => option.value === selected)
        : enabled[0],
    );
    setOpen(true);
  }
  function choose(index: number) {
    const option = options[index];
    if (!option || option.disabled) return;
    if (value === undefined) setInternalValue(option.value);
    onValueChange?.(option.value);
    setOpen(false);
    trigger.current?.focus();
  }
  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);
  useEffect(() => {
    if (open)
      document
        .getElementById(`${id}-option-${active}`)
        ?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [open, active, id]);
  return (
    <div className={componentClasses(styles, 'ui-select-root')} ref={root}>
      {name && <input type="hidden" name={name} value={selected} disabled={disabled} />}
      <button
        {...props}
        ref={trigger}
        type="button"
        role="combobox"
        disabled={disabled || loading}
        data-size={appearance === 'filter' ? 'default' : controlSize}
        data-appearance={appearance}
        aria-busy={loading || undefined}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={open ? `${id}-list` : undefined}
        aria-activedescendant={open ? `${id}-option-${active}` : undefined}
        className={componentClasses(styles, `ui-input ui-select-trigger ${className}`)}
        onClick={() => (open ? setOpen(false) : show())}
        onBlur={(event) => {
          if (!root.current?.contains(event.relatedTarget as Node)) setOpen(false);
          onBlur?.(event);
        }}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          if (event.defaultPrevented || disabled || !enabled.length) return;
          if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
            event.preventDefault();
            if (!open) {
              show();
              return;
            }
            const position = enabled.indexOf(active);
            const next =
              (position + (event.key === 'ArrowDown' ? 1 : -1) + enabled.length) % enabled.length;
            setActive(enabled[next]);
          } else if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            if (!open) show();
            setActive(event.key === 'Home' ? enabled[0] : enabled[enabled.length - 1]);
          } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            if (open) choose(active);
            else show();
          } else if (event.key === 'Escape' && open) {
            event.preventDefault();
            setOpen(false);
          } else if (event.key === 'Tab') setOpen(false);
          else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
            const now = Date.now();
            search.current.text =
              now - search.current.time > 600 ? event.key : search.current.text + event.key;
            search.current.time = now;
            const match = options.findIndex(
              (option) =>
                !option.disabled &&
                option.label
                  .toLocaleLowerCase(t.locale)
                  .startsWith(search.current.text.toLocaleLowerCase(t.locale)),
            );
            if (match >= 0) {
              if (!open) show();
              setActive(match);
            }
          }
        }}
      >
        <span
          className={componentClasses(styles, 'ui-select-value')}
          data-placeholder={!current || undefined}
        >
          {current?.label ?? placeholder ?? t('Seçin')}
        </span>
        {loading ? (
          <span className={componentClasses(buttonStyles, 'ui-spinner')} aria-hidden="true" />
        ) : (
          <Icon
            className={componentClasses(styles, 'ui-select-arrow-icon')}
            name="Arrows-chevron_Arrow-Down_Outlined"
            size={16}
          />
        )}
      </button>
      {open && (
        <div
          id={`${id}-list`}
          role="listbox"
          ref={panel}
          popover="manual"
          aria-label={props['aria-label']}
          className={componentClasses(styles, 'ui-select-dropdown')}
          data-side={side}
          data-align={align}
        >
          {options.map((option, index) => (
            <SelectOption
              key={option.value}
              id={`${id}-option-${index}`}
              label={option.label}
              disabled={option.disabled}
              selected={option.value === selected}
              active={active === index}
              onPointerMove={() => {
                if (!option.disabled) setActive(index);
              }}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => choose(index)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
