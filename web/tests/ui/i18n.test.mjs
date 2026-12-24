import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { LEGAL_CONTENT, LEGAL_UPDATED_AT } from '../../lib/site/legal.ts';
import { PUBLIC_PAGES } from '../../lib/site/routes.ts';
import { MENU_TEMPLATES } from '../../lib/menu/templates.ts';
import { QR_DESIGNS } from '../../lib/qr/designs.ts';
const messages = JSON.parse(
  fs.readFileSync(new URL('../../lib/i18n/messages.json', import.meta.url)),
);
const covered = (text) => {
  if (!text) return;
  const message = messages[text] ?? messages[text.trim().replace(/\s+/g, ' ')];
  assert.ok(message, `Missing message: ${text}`);
  assert.ok(message.tr?.trim(), `Missing Turkish: ${text}`);
  assert.ok(message.en?.trim(), `Missing English: ${text}`);
  assert.ok(message.ru?.trim(), `Missing Russian: ${text}`);
};
test('every application message and static translation call passes the source audit', () => {
  const result = spawnSync(process.execPath, ['scripts/i18n/check.mjs'], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
});
test('all legal sections, navigation metadata and template descriptions are translated', () => {
  covered(LEGAL_UPDATED_AT);
  for (const sections of Object.values(LEGAL_CONTENT)) {
    for (const section of sections) {
      [
        section.title,
        ...section.paragraphs,
        ...(section.items ?? []),
        ...(section.links ?? []).map((link) => link.label),
      ].forEach(covered);
    }
  }
  Object.values(PUBLIC_PAGES).forEach((page) => [page.title, page.description].forEach(covered));
  [...MENU_TEMPLATES, ...QR_DESIGNS].forEach((item) => covered(item.description));
});

test('all authentication email bodies localize all copy while preserving the confirmation token', () => {
  for (const kind of ['confirmation', 'recovery', 'email-change']) {
    const template = fs.readFileSync(
      new URL(`../../docs/emails/${kind}.html`, import.meta.url),
      'utf8',
    );
    for (const locale of ['tr', 'en']) {
      const html = template.replace(
        /\{\{ if eq \.Data\.dine_locale "tr" \}\}([\s\S]*?)\{\{ else \}\}([\s\S]*?)\{\{ end \}\}/g,
        (_, tr, en) => (locale === 'tr' ? tr : en),
      );
      assert.match(html, new RegExp(`lang=['"]${locale}['"]`));
      assert.ok(html.includes('{{ .TokenHash }}'));
      assert.ok(
        html.includes(
          kind === 'recovery'
            ? 'type=recovery'
            : kind === 'email-change'
              ? 'type=email_change'
              : 'type=email',
        ),
      );
      if (locale === 'en') assert.doesNotMatch(html, /[ğüşöçıİĞÜŞÖÇ]/);
      else assert.match(html, /[ğüşöçıİĞÜŞÖÇ]/);
    }
  }
});
