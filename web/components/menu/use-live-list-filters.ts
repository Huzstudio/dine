'use client';

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from '@/components/navigation/link';
import { menuListFilters, menuListHref, type MenuListFilters } from '@/lib/menu/list-filters';

function sameFilters(left: MenuListFilters, right: MenuListFilters) {
  const a = menuListFilters({ q: left.query, status: left.status });
  const b = menuListFilters({ q: right.query, status: right.status });
  return a.query === b.query && a.status === b.status;
}

/** Keep typing responsive while server results catch up; external navigation owns committed filters. */
export function useLiveListFilters(filters: MenuListFilters, path: string) {
  const router = useRouter();
  const committedKey = JSON.stringify([path, filters.query, filters.status]);
  const [draft, setDraft] = useState({ key: committedKey, filters });
  const [seenKey, setSeenKey] = useState(committedKey);
  const [submittedKey, setSubmittedKey] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [pending, startTransition] = useTransition();
  // A response to our previous search must not replace text typed while it loaded.
  // External navigation still owns the committed filters, including back/forward.
  if (seenKey !== committedKey) {
    setSeenKey(committedKey);
    setDraft({
      key: committedKey,
      filters: committedKey === submittedKey ? draft.filters : filters,
    });
    if (committedKey !== submittedKey) setSubmittedKey(null);
  }
  const current = draft.key === committedKey ? draft.filters : filters;

  function cancel() {
    clearTimeout(timer.current);
    timer.current = undefined;
  }

  // Navigation/back/forward and unmount must cancel a search for the previous list.
  useEffect(() => {
    if (committedKey !== submittedKey) clearTimeout(timer.current);
  }, [committedKey, submittedKey]);
  useEffect(() => () => clearTimeout(timer.current), [path]);

  function update(next: MenuListFilters) {
    cancel();
    setDraft({ key: committedKey, filters: next });
    if (!pending && sameFilters(next, filters)) return;
    const normalized = menuListFilters({ q: next.query, status: next.status });
    setSubmittedKey(JSON.stringify([path, normalized.query, normalized.status]));
    startTransition(() => router.replace(menuListHref(normalized, 1, path), { scroll: false }));
  }

  return {
    ...current,
    pending,
    changeQuery: (query: string) => {
      cancel();
      const next = { ...current, query: query.slice(0, 120) };
      setDraft({ key: committedKey, filters: next });
      timer.current = setTimeout(() => update(next), 300);
    },
    changeStatus: (status: MenuListFilters['status']) => update({ ...current, status }),
    submit: () => update(current),
  };
}
