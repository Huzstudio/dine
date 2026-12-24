import type { Locale } from './config.ts';
import messages from './messages.json' with { type: 'json' };
import { messageTranslator } from './runtime.ts';
type Message = Record<Locale, string>;
const dictionary: Record<string, Message> = messages;
const localeDictionaries = new Map<Locale, Record<string, string>>();

export function messagesForLocale(locale: Locale) {
  let selected = localeDictionaries.get(locale);
  if (!selected) {
    selected = Object.fromEntries(
      Object.entries(dictionary).map(([source, values]) => [source, values[locale]]),
    );
    localeDictionaries.set(locale, selected);
  }
  return selected;
}

export function clientMessagesForLocale(locale: Locale, publicSite = false) {
  // Customer menus own their four-language labels. Only Select's shared fallback
  // needs the app dictionary; never send account/billing/marketing copy to diners.
  return publicSite ? { Seçin: translate(locale, 'Seçin') } : messagesForLocale(locale);
}
export function translate(
  locale: Locale,
  source: string | number,
  values?: Record<string, unknown>,
): string {
  return translator(locale)(source, values);
}
export function translator(locale: Locale) {
  return messageTranslator(locale, messagesForLocale(locale));
}
