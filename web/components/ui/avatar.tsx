'use client';
import styles from './avatar.module.css';
import { componentClasses } from './component-classes';

import Image from 'next/image';
import { useState, type HTMLAttributes, type ReactNode } from 'react';
import { Icon, type IconName } from './icon';
export type AvatarProps = HTMLAttributes<HTMLSpanElement> & {
  name: string;
  src?: string;
  status?: 'success' | 'error';
  badgeIcon?: IconName;
};
export function Avatar({ name, src, status, badgeIcon, className = '', ...props }: AvatarProps) {
  const [failedSource, setFailedSource] = useState<string>();
  return (
    <span
      {...props}
      className={componentClasses(styles, `ui-avatar ${className}`)}
      role="img"
      aria-label={name}
    >
      {src && src !== failedSource ? (
        <Image
          src={src}
          alt=""
          width={48}
          height={48}
          unoptimized
          onError={() => setFailedSource(src)}
        />
      ) : (
        <span aria-hidden="true">
          {name
            .trim()
            .split(/\s+/)
            .slice(0, 2)
            .map((part) => Array.from(part)[0])
            .join('')
            .toLocaleUpperCase('tr')}
        </span>
      )}
      {(status || badgeIcon) && (
        <span
          className={componentClasses(
            styles,
            `ui-avatar-badge ui-avatar-badge--${status ?? 'icon'}`,
          )}
          aria-hidden="true"
        >
          {badgeIcon && <Icon name={badgeIcon} size={8} />}
        </span>
      )}
    </span>
  );
}
export function AvatarGroup({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className={componentClasses(styles, 'ui-avatar-group')} role="group" aria-label={label}>
      {children}
    </div>
  );
}
