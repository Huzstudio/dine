import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  experienceSchema,
  menuIsScheduled,
  campaignPrice,
  translated,
  brandForeground,
} from './experience.ts';
const id = '12345678-1234-4234-8234-123456789012';
test('Bahçe visibility preserves legacy appearance and accepts only known booleans', () => {
  assert.deepEqual(experienceSchema.parse({}).bahce, {
    accent_primary: '#fefe02',
    accent_secondary: '#ff00a8',
    show_cover: true,
    show_logo: true,
    show_name: true,
    show_title: true,
    show_description: false,
    show_product_details: true,
  });
  assert.equal(experienceSchema.parse({ bahce: { show_cover: false } }).bahce.show_cover, false);
  for (const bahce of [null, { show_cover: 'false' }, { show_name: null }, { unknown: true }]) {
    assert.equal(experienceSchema.safeParse({ bahce }).success, false);
  }
});
test('Bahçe accents validate hex colors and choose readable heading text', async () => {
  const { bahceAccentStyles } = await import('./customer-experience.ts');
  const value = experienceSchema.parse({
    bahce: { accent_primary: '#111111', accent_secondary: '#ffffff' },
  });
  assert.deepEqual(bahceAccentStyles(value), {
    '--bahce-yellow': '#111111',
    '--bahce-cyan': '#ffffff',
    '--bahce-yellow-text': '#ffffff',
    '--bahce-cyan-text': '#000000',
  });
  for (const color of ['red', '#fff', 'url(javascript:x)', null, false]) {
    assert.equal(experienceSchema.safeParse({ bahce: { accent_primary: color } }).success, false);
    assert.equal(experienceSchema.safeParse({ bahce: { accent_secondary: color } }).success, false);
  }
});
test('Bahçe product dialog defaults on and preserves disabled settings through archives', async () => {
  assert.equal(experienceSchema.parse({ bahce: {} }).bahce.show_product_details, true);
  for (const value of ['false', null, 0]) {
    assert.equal(
      experienceSchema.safeParse({ bahce: { show_product_details: value } }).success,
      false,
    );
  }
  const { archiveSchema } = await import('./archive.ts');
  const archive = archiveSchema.parse({
    format: 1,
    menu: {
      name: 'Menü',
      currency: 'TRY',
      experience: { template: 'bahce', bahce: { show_product_details: false } },
    },
    categories: [],
  });
  assert.equal(archive.menu.experience.bahce.show_product_details, false);
});
test('Bahçe replaces the retired default cyan with reference pink while preserving custom accents', () => {
  assert.equal(
    experienceSchema.parse({ bahce: { accent_secondary: '#00f5ff' } }).bahce.accent_secondary,
    '#ff00a8',
  );
  assert.equal(
    experienceSchema.parse({ bahce: { accent_secondary: '#ee8844' } }).bahce.accent_secondary,
    '#ee8844',
  );
});
test('language defaults and malicious values fail safely', () => {
  assert.equal(experienceSchema.parse({}).default_language, 'tr');
  assert.equal(
    experienceSchema.safeParse({ languages: ['en'], default_language: 'tr' }).success,
    false,
  );
  assert.equal(experienceSchema.safeParse({ brand_color: 'url(javascript:x)' }).success, false);
  assert.equal(experienceSchema.safeParse({ timezone: 'wrong' }).success, false);
});
test('schedule evaluates local timezone, half-open boundaries, overnight and DST', () => {
  const x = experienceSchema.parse({
    timezone: 'Europe/Istanbul',
    windows: [{ day: 1, start: '22:00', end: '02:00' }],
  });
  assert.equal(menuIsScheduled(x, new Date('2026-10-12T19:00:00Z')), true);
  assert.equal(menuIsScheduled(x, new Date('2026-10-12T23:00:00Z')), false);
  assert.equal(menuIsScheduled(x, new Date('2026-10-12T22:59:00Z')), true);
  const dst = experienceSchema.parse({
    timezone: 'Europe/Berlin',
    windows: [{ day: 0, start: '01:00', end: '04:00' }],
  });
  assert.equal(menuIsScheduled(dst, new Date('2026-10-25T01:30:00Z')), true);
});
test('translations fall back field by field and preserve identifiers', () => {
  const x = experienceSchema.parse({
    languages: ['tr', 'en'],
    translations: {
      tr: { [id]: { name: 'Çorba', description: 'Varsayılan' } },
      en: { [id]: { name: 'Soup', description: '' } },
    },
  });
  assert.deepEqual(translated({ id, name: 'Original', description: 'Base' }, x, 'en'), {
    id,
    name: 'Soup',
    description: 'Varsayılan',
  });
});
test('campaign boundaries use integer cents and contrast chooses readable foreground', () => {
  const x = experienceSchema.parse({
    campaigns: [
      {
        product_id: id,
        label: 'Happy hour',
        price_minor: 5000,
        starts_at: '2026-10-14T10:00:00Z',
        ends_at: '2026-10-14T11:00:00Z',
      },
    ],
  });
  assert.equal(campaignPrice(id, 10000, x, new Date('2026-10-14T10:00:00Z')).price, 5000);
  assert.equal(campaignPrice(id, 10000, x, new Date('2026-10-14T11:00:00Z')).price, 10000);
  assert.equal(brandForeground('#ffffff'), '#000000');
  assert.equal(brandForeground('#000000'), '#ffffff');
});

test('localized customer menu preserves immutable source, nested choices and exact prices', async () => {
  const { localizeMenu } = await import('./customer-experience.ts');
  const { customerMenu } = await import('./public.ts');
  const group = '12345678-1234-4234-8234-123456789013',
    option = '12345678-1234-4234-8234-123456789014',
    category = '12345678-1234-4234-8234-123456789015';
  const experience = experienceSchema.parse({
    default_language: 'en',
    languages: ['tr', 'en', 'ar'],
    translations: {
      en: {
        [id]: { name: 'Soup', ingredients: 'Lentil' },
        [group]: { name: 'Size' },
        [option]: { name: 'Large' },
      },
      ar: { [id]: { name: 'حساء' } },
    },
    campaigns: [
      {
        product_id: id,
        label: 'Special',
        price_minor: 9950,
        starts_at: '2026-10-14T10:00:00Z',
        ends_at: '2026-10-14T11:00:00Z',
      },
    ],
  });
  const menu = customerMenu({
    id: category,
    snapshot: {
      schema_version: 1,
      name: 'Menu',
      description: '',
      currency: 'TRY',
      experience,
      categories: [
        {
          id: category,
          name: 'Food',
          description: '',
          products: [
            {
              id,
              name: 'Base',
              description: 'Base description',
              price_minor: 12550,
              image_key: 'private',
              ingredients: 'Base ingredient',
              allergens: [],
              tags: [],
              is_available: true,
              is_featured: false,
              option_groups: [
                {
                  id: group,
                  name: 'Base group',
                  kind: 'portion',
                  min_selections: 1,
                  max_selections: 1,
                  options: [
                    { id: option, name: 'Base option', price_minor: 18000, is_available: true },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  });
  const source = JSON.stringify(menu);
  const localized = localizeMenu(menu, 'ar', new Date('2026-10-14T10:30:00Z'));
  const p = localized.snapshot.categories[0].products[0];
  assert.equal(p.name, 'حساء');
  assert.equal(p.ingredients, 'Lentil');
  assert.equal(p.price_minor, 9950);
  assert.equal(p.option_groups[0].options[0].name, 'Large');
  assert.equal(p.option_groups[0].options[0].price_minor, 18000);
  assert.equal(JSON.stringify(menu), source);
  assert.equal('image_key' in p, false);
});

test('disabled languages retain private translations; oversized UTF8 settings fail before submission', () => {
  const hidden = experienceSchema.parse({
    languages: ['tr'],
    translations: { en: { [id]: { name: 'Saved for later' } } },
  });
  assert.equal(hidden.translations.en?.[id].name, 'Saved for later');
  const entries = Object.fromEntries(
    Array.from({ length: 300 }, (_, n) => [
      `12345678-1234-4234-8234-${String(n).padStart(12, '0')}`,
      { description: 'ğ'.repeat(2048) },
    ]),
  );
  assert.equal(experienceSchema.safeParse({ translations: { tr: entries } }).success, false);
});

test('template selection is explicit, backwards compatible and carried by archives', async () => {
  const { archiveSchema } = await import('./archive.ts');
  assert.equal(experienceSchema.parse({ theme: 'dark', layout: 'list' }).template, 'classic');
  assert.equal(experienceSchema.parse({ template: 'bahce' }).template, 'bahce');
  for (const template of ['<script>', 'unknown', null, 1]) {
    assert.equal(experienceSchema.safeParse({ template }).success, false);
  }
  const archive = archiveSchema.parse({
    format: 1,
    menu: { name: 'Menü', description: '', currency: 'TRY', experience: { template: 'bahce' } },
    categories: [],
  });
  assert.equal(archive.menu.experience.template, 'bahce');
});
