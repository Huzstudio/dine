export type MenuListFilters = { query: string; status: 'all' | 'active' | 'inactive' };
export function menuListFilters(params: {
  q?: string | string[];
  status?: string | string[];
}): MenuListFilters {
  return {
    query: typeof params.q === 'string' ? params.q.trim().slice(0, 120) : '',
    status: params.status === 'active' || params.status === 'inactive' ? params.status : 'all',
  };
}
export function menuListHref(filters: MenuListFilters, page = 1, path = '/dine/dashboard/menu') {
  const params = new URLSearchParams();
  if (filters.query) params.set('q', filters.query);
  if (filters.status !== 'all') params.set('status', filters.status);
  if (page > 1) params.set('page', String(page));
  return `${path}${params.size ? `?${params}` : ''}`;
}
export function literalSearchPattern(query: string) {
  return `%${query.replace(/[\\%_]/g, '\\$&')}%`;
}
