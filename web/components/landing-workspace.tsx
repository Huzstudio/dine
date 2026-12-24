'use client';

import { useId, useState, type ReactNode } from 'react';
import { AppLogo } from '@/components/applogo';
import { useTranslations } from '@/components/i18n/provider';
import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import styles from '@/app/dine/landing.module.css';

const items: { icon: IconName; label: string }[] = [
  { icon: 'Interface_essential_Space-Shuttle_Outlined', label: 'Ana sayfa' },
  { icon: 'Interface_essential_Book_Outlined', label: 'Menülerim' },
  { icon: 'Folder_Folder-information_Outlined', label: 'Restoran bilgileri' },
  { icon: 'Layout_grid-4_Outlined', label: 'QR kod' },
  { icon: 'Interface_essential_World_Outlined', label: 'Alan adı' },
];

export function LandingWorkspace({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const [expanded, setExpanded] = useState(false);
  const navigationId = useId();
  return (
    <div className={styles.workspacePreview} data-expanded={expanded}>
      <aside className={styles.productRail} aria-label={t('Ana gezinme')}>
        <div className={styles.productRailBrand}>
          <AppLogo variant="wordmark" className={styles.productRailLogo} />
          <Button
            variant="ghost"
            iconOnly
            type="button"
            className={styles.productRailToggle}
            aria-label={expanded ? t('Gezinmeyi daralt') : t('Gezinmeyi genişlet')}
            aria-expanded={expanded}
            aria-controls={navigationId}
            data-tooltip={expanded ? undefined : t('Gezinmeyi genişlet')}
            onClick={() => setExpanded((value) => !value)}
          >
            <Icon name="Interface_essential_Dashboard_Open" size={22} />
          </Button>
          <span className={styles.productRailMobileToggle} aria-hidden="true">
            <Icon name="Interface_essential_Dashboard_Open" size={22} />
          </span>
        </div>
        <div id={navigationId} className={styles.productRailLinks} aria-hidden="true">
          {items.map((item) => (
            <span
              key={item.label}
              className={`${styles.productRailItem} ${item.label === 'Menülerim' ? styles.productRailActive : ''}`}
              data-tooltip={expanded ? undefined : t(item.label)}
            >
              <Icon name={item.icon} size={22} />
              <span className={styles.productRailLabel}>{t(item.label)}</span>
            </span>
          ))}
        </div>
        <span className={styles.productRailSettings} aria-hidden="true">
          <span
            className={styles.productRailItem}
            data-tooltip={expanded ? undefined : t('Settings')}
          >
            <Icon name="Settings_Filled" size={22} />
            <span className={styles.productRailLabel}>{t('Settings')}</span>
          </span>
        </span>
      </aside>
      {children}
    </div>
  );
}
