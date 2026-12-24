'use client';
import { useTranslations } from '@/components/i18n/provider';

import { useId, useState } from 'react';
import { AppLogo } from '@/components/applogo';
import { Button } from '@/components/ui/button';
import { Icon, type IconName } from '@/components/ui/icon';
import styles from './demo-sidebar.module.css';

type Stage = 'restaurant' | 'menu' | 'design' | 'qr';
const items: { id: Stage; name: string; icon: IconName }[] = [
  { id: 'restaurant', name: 'Restoranınız', icon: 'Folder_Folder-information_Outlined' },
  { id: 'menu', name: 'Menü', icon: 'Interface_essential_Book_Outlined' },
  { id: 'design', name: 'Tasarım', icon: 'Edit_Brush_outlined' },
  { id: 'qr', name: 'QR kod', icon: 'Layout_grid-4_Outlined' },
];

export function DemoSidebar({
  stage,
  onStageChange,
}: {
  stage: Stage;
  onStageChange: (stage: Stage) => void;
}) {
  const t = useTranslations();

  const [expanded, setExpanded] = useState(false);
  const id = useId();
  return (
    <aside className={styles.sidebar} data-expanded={expanded} aria-label={t('Demo gezinmesi')}>
      <div className={styles.brand}>
        <AppLogo variant="wordmark" className={styles.logo} />
      </div>
      <Button
        iconOnly={!expanded}
        variant="ghost"
        className={styles.toggle}
        type="button"
        aria-label={t(expanded ? 'Gezinmeyi daralt' : 'Gezinmeyi genişlet')}
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setExpanded(!expanded)}
      >
        <Icon name="Interface_essential_Dashboard_Open" size={22} />
        {expanded && <span className={styles.label}>{t('Gezinmeyi daralt')}</span>}
      </Button>
      <nav id={id} className={styles.navigation} aria-label={t('Demo bölümleri')}>
        {items.map((item) => (
          <Button
            variant={stage === item.id ? 'light' : 'ghost'}
            iconOnly={!expanded}
            type="button"
            className={styles.item}
            key={item.id}
            aria-label={t(item.name)}
            aria-pressed={stage === item.id}
            title={expanded ? undefined : t(item.name)}
            onClick={() => onStageChange(item.id)}
          >
            <Icon name={item.icon} size={22} />
            {expanded && <span className={styles.label}>{t(item.name)}</span>}
          </Button>
        ))}
      </nav>
      <span className={styles.footer} aria-hidden="true">
        <Icon name="Settings_Filled" size={22} />
        <span className={styles.label}>{t('Ayarlar')}</span>
      </span>
    </aside>
  );
}
