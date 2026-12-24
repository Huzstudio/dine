import { useEffect, useState } from 'react';
import { MenuFilters } from '../../components/menu/list-filters';
import { DetailFilters } from '../../components/menu/detail-filters';
import { BackupControls } from '../../components/menu/operations/export-controls';
import { menuListFilters } from '../../lib/menu/list-filters';

function readFilters() {
  const params = new URLSearchParams(location.search);
  return menuListFilters({ q: params.get('q') ?? '', status: params.get('status') ?? '' });
}
const mode = new URLSearchParams(location.search).get('live-search');
const menus = [
  { id: 'a', name: 'Kahve & çay', status: 'Etkin', created_at: '2026-10-15' },
  { id: 'b', name: 'Akşam', status: 'Pasif', created_at: '2026-10-15' },
];
export function SearchFixture() {
  const [filters, setFilters] = useState(readFilters);
  useEffect(() => {
    const sync = () => setFilters(readFilters());
    window.addEventListener('fixture-navigation', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('fixture-navigation', sync);
      window.removeEventListener('popstate', sync);
    };
  }, []);
  const results = menus.filter(
    (menu) =>
      menu.name.toLocaleLowerCase('tr').includes(filters.query.toLocaleLowerCase('tr')) &&
      (filters.status === 'all' || (menu.status === 'Etkin') === (filters.status === 'active')),
  );
  return (
    <main>
      {mode === 'backups' ? (
        <BackupControls menus={results} filters={filters} selectionKey={JSON.stringify(filters)} />
      ) : mode === 'menu' ? (
        <MenuFilters filters={filters} />
      ) : (
        <DetailFilters
          filters={filters}
          label={mode === 'category' ? 'Kategori' : 'Ürün'}
          path={location.pathname}
        />
      )}
      <output data-testid="results">
        {results.map((menu) => menu.name).join(', ') || 'Sonuç yok'}
      </output>
    </main>
  );
}
