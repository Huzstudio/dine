'use client';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Locale } from '@/lib/i18n/config';
import { messageTranslator, type LocaleMessages } from '@/lib/i18n/runtime';
import { formatValidationIssue } from '@/lib/i18n/validation-runtime';
import { useCallback } from 'react';
import type { z } from 'zod';
const LocaleContext = createContext<Locale>('en');
const MessagesContext = createContext<LocaleMessages>({});
export function LocaleProvider({
  locale,
  messages,
  children,
}: {
  locale: Locale;
  messages?: LocaleMessages;
  children: ReactNode;
}) {
  const inheritedMessages = useContext(MessagesContext);
  return (
    <LocaleContext.Provider value={locale}>
      <MessagesContext.Provider value={messages ?? inheritedMessages}>
        {children}
      </MessagesContext.Provider>
    </LocaleContext.Provider>
  );
}
export function useLocale() {
  return useContext(LocaleContext);
}
export function useTranslations() {
  const locale = useLocale();
  const messages = useContext(MessagesContext);
  return useMemo(() => messageTranslator(locale, messages), [locale, messages]);
}

export function useValidationMessage() {
  const t = useTranslations();
  const messages = useContext(MessagesContext);
  return useCallback(
    (issue: z.core.$ZodIssue) => formatValidationIssue(issue, t, messages),
    [t, messages],
  );
}
