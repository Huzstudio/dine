import type { Locale } from './config.ts';

export type LocaleMessages = Record<string, string>;

export function messageTranslator(locale: Locale, messages: LocaleMessages) {
  return Object.assign(
    (source: string | number, values?: Record<string, unknown>) => {
      const key = String(source);
      const normalized = key.trim().replace(/\s+/g, ' ');
      const message = Object.hasOwn(messages, key)
        ? messages[key]
        : Object.hasOwn(messages, normalized)
          ? messages[normalized]
          : key;
      return values
        ? message.replace(/\{(\w+)\}/g, (match, name) =>
            Object.hasOwn(values, name) ? String(values[name]) : match,
          )
        : message;
    },
    { locale },
  );
}
