import { z } from 'zod';
import { validationIssueMessage } from '../i18n/validation.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { browserLocale, resolveLocale, isLocale, preferredLocale } from '../i18n/config.ts';
import { translate, messagesForLocale, clientMessagesForLocale } from '../i18n/translate.ts';
import { messageTranslator } from '../i18n/runtime.ts';

test('browser language uses quality ordering, regional tags and supported language fallback', () => {
  assert.equal(browserLocale('tr-TR,tr;q=0.9,en;q=0.8'), 'tr');
  assert.equal(browserLocale('en-GB,en;q=0.9,tr;q=0.5'), 'en');
  assert.equal(browserLocale('en;q=0.2,tr;q=0.9'), 'tr');
  assert.equal(browserLocale('de-DE,fr;q=0.8'), 'en');
  assert.equal(browserLocale('tr;q=0,en;q=1'), 'en');
  assert.equal(browserLocale('tr;q=bogus,en;q=0.5'), 'en');
  assert.equal(browserLocale(null), 'en');
});
test('account preference overrides cookie and browser; automatic follows the browser', () => {
  assert.equal(resolveLocale('tr', 'en', 'en-GB'), 'tr');
  assert.equal(resolveLocale('auto', 'en', 'tr-TR'), 'tr');
  assert.equal(resolveLocale(undefined, 'en', 'tr-TR'), 'en');
  assert.equal(resolveLocale('invalid', 'invalid', 'tr-TR'), 'tr');
  assert.equal(isLocale('__proto__'), false);
});
test('translations preserve interpolation values and fall back to original user text', () => {
  assert.equal(translate('en', 'Menülerim'), 'My menus');
  assert.equal(translate('tr', 'Sign in'), 'Giriş yap');
  assert.equal(
    translate('en', '{0} kaydının değerini kopyala', { 0: 'TXT' }),
    'Copy TXT record value',
  );
  assert.equal(translate('en', 'Restaurant personal content'), 'Restaurant personal content');
});

test('client receives one locale and preserves all server translation and interpolation behavior', () => {
  for (const locale of ['tr', 'en', 'ru'] as const) {
    const messages = messagesForLocale(locale);
    const t = messageTranslator(locale, messages);
    for (const source of Object.keys(messages)) {
      assert.equal(typeof messages[source], 'string');
      assert.equal(
        t(source, { 0: 'value', code: '1234' }),
        translate(locale, source, { 0: 'value', code: '1234' }),
      );
    }
    assert.equal(t('  Ürün\n etiketleri  '), translate(locale, '  Ürün\n etiketleri  '));
    assert.equal(t('__proto__'), '__proto__');
  }
});

test('customer menu translation payload excludes dashboard, account and billing copy', () => {
  for (const locale of ['tr', 'en', 'ru'] as const) {
    const messages = clientMessagesForLocale(locale, true);
    assert.deepEqual(Object.keys(messages), ['Seçin']);
    assert.equal(messages['Seçin'], translate(locale, 'Seçin'));
    assert.ok(Buffer.byteLength(JSON.stringify(messages)) < 100);
  }
});
test('multiline source text resolves without changing interpolation or customer content', () => {
  assert.equal(translate('en', 'Güven, ayrıntılarda\nbaşlar.'), 'Trust starts\nin the details.');
  assert.equal(translate('en', '  Ürün\n etiketleri  '), 'Product tags');
  assert.equal(translate('tr', 'Müşterinin özel menü metni'), 'Müşterinin özel menü metni');
  assert.equal(
    translate(
      'en',
      'Dine hesap silme kodunuz: {code}\nKod 10 dakika geçerlidir. Bu işlemi siz istemediyseniz kodu paylaşmayın.',
      { code: '12345678' },
    ),
    'Your Dine account deletion code: 12345678\nThis code is valid for 10 minutes. If you did not request this action, do not share the code.',
  );
});

test('public menu status language negotiation includes German and Arabic with quality ordering', () => {
  assert.equal(
    preferredLocale(['tr', 'en', 'de', 'ar'] as const, 'en', 'fr;q=1,ar-SA;q=0.9,de;q=0.8'),
    'ar',
  );
  assert.equal(preferredLocale(['tr', 'en', 'de', 'ar'] as const, 'en', 'de-DE,en;q=0.8'), 'de');
});

test('default schema diagnostics render localized field messages rather than English Zod prose', () => {
  const result = z.string().max(4).safeParse('too long');
  assert.equal(result.success, false);
  if (result.success) return;
  assert.equal(validationIssueMessage(result.error.issues[0], 'tr'), 'En fazla 4 karakter girin.');
  assert.equal(
    validationIssueMessage(result.error.issues[0], 'en'),
    'Enter no more than 4 characters.',
  );
  const missing = z.string().safeParse(undefined);
  if (!missing.success)
    assert.equal(
      validationIssueMessage(missing.error.issues[0], 'tr'),
      'Bu alanın değerini ve sınırlarını kontrol edin.',
    );
});

test('IP country uses shared rules and account auto ignores visitor cookies', () => {
  assert.equal(resolveLocale('auto', 'en', 'en', 'TR'), 'tr');
  assert.equal(resolveLocale('auto', 'tr', 'tr', 'US'), 'en');
  assert.equal(resolveLocale('tr', 'en', 'en', 'US'), 'tr');
  assert.equal(resolveLocale('auto', 'en', 'tr-TR', 'XX'), 'tr');
});
