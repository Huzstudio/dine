'use client';
import styles from './dropdown.module.css';
import { createPortal } from 'react-dom';
import { useFloatingPanel } from './use-floating-panel';
import { componentClasses } from './component-classes';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type ComponentPropsWithRef,
} from 'react';
import { Button, type ButtonVariant } from './button';
import { Icon, type IconName } from './icon';
export type DropdownItem = {
  id: string;
  label: string;
  icon?: IconName;
  danger?: boolean;
  disabled?: boolean;
  onSelect: () => void;
};
export type DropdownProps = {
  label: string;
  items: DropdownItem[];
  disabled?: boolean;
  icon?: IconName;
  mobileIcon?: IconName;
  iconRotation?: 0 | 90;
  triggerIconSize?: number;
  avatar?: ReactNode;
  triggerVariant?: ButtonVariant;
};
export function Dropdown({
  label,
  items,
  disabled,
  icon,
  mobileIcon,
  iconRotation = 0,
  triggerIconSize,
  avatar,
  triggerVariant,
}: DropdownProps) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const last = useRef(false);
  const menu = useFloatingPanel({ open, trigger, align: 'end' });
  useEffect(() => {
    if (!open) return;
    const options = menu.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
    // Safari may scroll the table ancestor when focusing a top-layer popover.
    // Positioning already keeps the panel visible; focus must not move its anchor.
    (last.current ? options?.[options.length - 1] : options?.[0])?.focus({
      preventScroll: true,
    });
    function outside(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !root.current?.contains(event.target) &&
        !menu.current?.contains(event.target)
      )
        setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open, menu]);
  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }
  const triggerProps: ComponentPropsWithRef<'button'> = {
    ref: trigger,
    type: 'button',
    'aria-label': label,
    disabled,
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': open ? id : undefined,
    onClick: () => {
      last.current = false;
      setOpen(!open);
    },
    onKeyDown: (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        last.current = event.key === 'ArrowUp';
        setOpen(true);
      }
    },
  };

  return (
    <div
      className={componentClasses(styles, 'ui-dropdown')}
      ref={root}
      onBlur={(event) => {
        // Safari can report no focus target when pressing a menu item. Closing
        // here would unmount that item before its click handler runs.
        if (
          event.relatedTarget &&
          !event.currentTarget.contains(event.relatedTarget) &&
          !menu.current?.contains(event.relatedTarget)
        )
          setOpen(false);
      }}
    >
      {avatar ? (
        <Button {...triggerProps} variant={triggerVariant ?? 'white'} iconOnly>
          {avatar}
        </Button>
      ) : (
        <Button
          {...triggerProps}
          mobileIcon={mobileIcon}
          iconOnly={Boolean(icon)}
          variant={triggerVariant ?? 'light'}
        >
          {icon ? (
            <Icon
              name={icon}
              size={triggerIconSize}
              inheritButtonSize={triggerIconSize === undefined}
              className={iconRotation === 90 ? styles.rotatedIcon : undefined}
            />
          ) : (
            label
          )}
        </Button>
      )}
      {open &&
        createPortal(
          <div
            id={id}
            ref={menu}
            popover="manual"
            role="menu"
            aria-label={label}
            className={componentClasses(styles, 'ui-dropdown-menu')}
            onKeyDown={(event) => {
              const options = Array.from(
                event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'),
              );
              const index = options.findIndex((item) => item === document.activeElement);
              if (event.key === 'Escape') {
                event.preventDefault();
                close();
              }
              if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
                event.preventDefault();
                const target =
                  event.key === 'Home'
                    ? 0
                    : event.key === 'End'
                      ? options.length - 1
                      : (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) %
                        options.length;
                options[target]?.focus();
              }
            }}
          >
            {items.map((item) => (
              <Button
                variant={item.danger ? 'danger' : 'ghost'}
                key={item.id}
                type="button"
                role="menuitem"
                className={componentClasses(
                  styles,
                  `ui-dropdown-item ${item.danger ? 'ui-dropdown-item--danger' : ''}`,
                )}
                disabled={item.disabled}
                onClick={() => {
                  close();
                  item.onSelect();
                }}
              >
                {item.icon && <Icon name={item.icon} size={16} />}
                {item.label}
              </Button>
            ))}
          </div>,
          document.body,
        )}
    </div>
  );
}
