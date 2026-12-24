import type { z } from 'zod';
import type { Locale } from './config.ts';
import { translator, messagesForLocale } from './translate.ts';
import { formatValidationIssue } from './validation-runtime.ts';
/** Never expose Zod's default English diagnostics in a localized form. */
export function validationIssueMessage(issue: z.core.$ZodIssue, locale: Locale): string {
  return formatValidationIssue(issue, translator(locale), messagesForLocale(locale));
}
