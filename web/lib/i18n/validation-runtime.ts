import type { z } from 'zod';
import type { LocaleMessages } from './runtime.ts';

export function formatValidationIssue(
  issue: z.core.$ZodIssue,
  t: (source: string, values?: Record<string, unknown>) => string,
  messages: LocaleMessages,
): string {
  if (Object.hasOwn(messages, issue.message)) return t(issue.message);
  if (issue.code === 'too_small' && issue.origin === 'string')
    return t('En az {count} karakter girin.', { count: issue.minimum });
  if (issue.code === 'too_big' && issue.origin === 'string')
    return t('En fazla {count} karakter girin.', { count: issue.maximum });
  if (issue.code === 'invalid_value') return t('Geçerli bir seçenek seçin.');
  return t('Bu alanın değerini ve sınırlarını kontrol edin.');
}
