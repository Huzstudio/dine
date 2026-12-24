import type { CSSProperties, ComponentPropsWithoutRef } from 'react';
import type { IconAssetName } from './icon-assets';

const aliases = {
  add: {
    outlined: 'Interface_essential_Pluse_Outlined',
    filled: 'Interface_essential_Pluse_Filled',
  },
  close: {
    outlined: 'Interface_essential_Close_Outlined',
    filled: 'Interface_essential_Close_Filled',
  },
  trash: {
    outlined: 'Interface_essential_Trash_Outlined',
    filled: 'Interface_essential_Trash_Filled',
  },
  check: {
    outlined: 'Interface_essential_Check_Outlined',
    filled: 'Interface_essential_Check_Filled',
  },
  rotate: {
    outlined: 'Arrows-chevron_Rotate_Outlined',
    filled: 'Arrows-chevron_Rotate_Filled_-_0',
  },
  crop: { outlined: 'Edit_Crop_outlined', filled: 'Edit_Crop_Filled' },
  refresh: {
    outlined: 'Interface_essential_Retry-refresh_Outlined',
    filled: 'Interface_essential_Retry-refresh_Filled',
  },
} as const satisfies Record<string, Record<'outlined' | 'filled', IconAssetName>>;

export type IconName = keyof typeof aliases | IconAssetName;
export type IconProps = Omit<ComponentPropsWithoutRef<'span'>, 'children'> & {
  name: IconName;
  variant?: 'outlined' | 'filled';
  size?: number;
  inheritButtonSize?: boolean;
  label?: string;
};

export function Icon({
  name,
  variant = 'outlined',
  size = 20,
  inheritButtonSize = true,
  label,
  className = '',
  style,
  ...props
}: IconProps) {
  const asset = Object.hasOwn(aliases, name)
    ? aliases[name as keyof typeof aliases][variant]
    : name;
  const iconStyle = {
    width: inheritButtonSize ? `var(--ui-button-icon-size, ${size}px)` : `${size}px`,
    height: inheritButtonSize ? `var(--ui-button-icon-size, ${size}px)` : `${size}px`,
    '--icon-url': `url("/icons/${encodeURIComponent(asset)}.svg")`,
    ...style,
  } as CSSProperties;
  return (
    <span
      {...props}
      className={`ui-icon ${className}`}
      style={iconStyle}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
