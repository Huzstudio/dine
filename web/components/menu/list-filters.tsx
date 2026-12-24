'use client';
import { useTranslations } from '@/components/i18n/provider';

import { usePathname } from '@/components/navigation/link';
import { Input, Select } from '@/components/ui';
import { type MenuListFilters } from '@/lib/menu/list-filters';
import { useLiveListFilters } from './use-live-list-filters';

export function MenuFilters({ filters }: { filters: MenuListFilters }) {
  const t = useTranslations();
  const live = useLiveListFilters(filters, usePathname());
  return (
    <form
      className="menus-list-filters"
      role="search"
      aria-label={t('Menü arama')}
      aria-busy={live.pending}
      onSubmit={(event) => {
        event.preventDefault();
        live.submit();
      }}
    >
      <Input
        type="search"
        enterKeyHint="search"
        iconSize={16}
        aria-label={t('Menü adı ara')}
        icon="Interface_essential_Magnifier_Outlined"
        placeholder={t('Menü adı ara')}
        value={live.query}
        maxLength={120}
        onChange={(event) => live.changeQuery(event.currentTarget.value)}
      />
      <Select
        aria-label={t('Menü durumu')}
        className="menus-status-select"
        value={live.status}
        onValueChange={(status) =>
          live.changeStatus(status === 'active' || status === 'inactive' ? status : 'all')
        }
        options={[
          { value: 'all', label: t('Durum: Tümü') },
          { value: 'active', label: 'Durum: Etkin' },
          { value: 'inactive', label: 'Durum: Pasif' },
        ]}
      />
    </form>
  );
}
