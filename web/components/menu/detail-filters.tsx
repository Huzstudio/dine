'use client';
import { useTranslations } from '@/components/i18n/provider';

import { Input, Select } from '@/components/ui';
import type { MenuListFilters } from '@/lib/menu/list-filters';
import { useLiveListFilters } from './use-live-list-filters';

export function DetailFilters({
  filters,
  path,
  label,
}: {
  filters: MenuListFilters;
  path: string;
  label: string;
}) {
  const t = useTranslations();
  const live = useLiveListFilters(filters, path);
  return (
    <form
      className="menus-list-filters"
      role="search"
      aria-busy={live.pending}
      aria-label={`${t(label)} arama`}
      onSubmit={(event) => {
        event.preventDefault();
        live.submit();
      }}
    >
      <Input
        iconSize={16}
        icon="Interface_essential_Magnifier_Outlined"
        type="search"
        aria-label={t('{0} adı ara', { 0: t(label) })}
        placeholder={t('{0} adı ara', { 0: t(label) })}
        maxLength={120}
        value={live.query}
        onChange={(event) => live.changeQuery(event.currentTarget.value)}
      />
      <Select
        aria-label={`${t(label)} durumu`}
        className="menus-status-select"
        value={live.status}
        onValueChange={(status) =>
          live.changeStatus(status === 'active' || status === 'inactive' ? status : 'all')
        }
        options={[
          { value: 'all', label: t('Durum: Tümü') },
          { value: 'active', label: t('Durum: Görünür') },
          { value: 'inactive', label: 'Durum: Gizli' },
        ]}
      />
    </form>
  );
}
