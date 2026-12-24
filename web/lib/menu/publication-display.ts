import type { MenuDraft } from './publication.ts';

export function hasUnpublishedChanges(
  draft: Pick<MenuDraft, 'publication' | 'source_token'>,
): boolean {
  return !draft.publication?.is_published || draft.publication.source_token !== draft.source_token;
}
export function publicationDate(value: string, locale = 'tr'): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Europe/Istanbul',
  }).format(new Date(value));
}
