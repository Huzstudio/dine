import assert from 'node:assert/strict';
import test from 'node:test';
import {
  hasUnpublishedChanges,
  parseMenuDraft,
  publicationActionSchema,
  publicationChecks,
} from './publication.ts';
import { menuSnapshotSchema } from './snapshot.ts';
const token = 'a'.repeat(32),
  id = '00000000-0000-4000-8000-000000000001';
const snapshot = menuSnapshotSchema.parse({
  schema_version: 1,
  name: 'Menü',
  description: '',
  currency: 'TRY',
  categories: [
    {
      id,
      name: 'Yemekler',
      description: '',
      products: [
        {
          id,
          name: 'Çorba',
          description: '',
          price_minor: 12500,
          image_key: '',
          ingredients: '',
          allergens: [],
          tags: [],
          is_available: true,
          is_featured: false,
          option_groups: [],
        },
      ],
    },
  ],
});
test('publication requires active menus and visible products; invalid snapshots fail closed', () => {
  assert.equal(publicationChecks(snapshot, true).issues.length, 0);
  assert.match(publicationChecks(snapshot, false).issues[0], /Pasif/);
  assert.match(publicationChecks({ ...snapshot, categories: [] }, true).issues[0], /görünür/);
  assert.equal(publicationChecks({ ...snapshot, name: '' }, true).snapshot, null);
});
test('required groups must have available valid choices; sold out products remain readable', () => {
  const copy = structuredClone(snapshot);
  copy.categories[0].products[0].option_groups = [
    { id, name: 'Boyut', kind: 'portion', min_selections: 1, max_selections: 1, options: [] },
  ];
  assert.equal(publicationChecks(copy, true).issues.length, 1);
  copy.categories[0].products[0].option_groups[0].options = [
    { id, name: 'Büyük', price_minor: 19000, is_available: false },
  ];
  assert.equal(publicationChecks(copy, true).issues.length, 1);
  copy.categories[0].products[0].is_available = false;
  assert.equal(publicationChecks(copy, true).issues.length, 0);
});
test('draft token and publication source distinguish unpublished changes from live content', () => {
  const draft = parseMenuDraft({
    source_token: token,
    is_active: true,
    snapshot,
    publication: null,
  });
  assert.equal(hasUnpublishedChanges(draft), true);
  const publication = {
    is_published: true,
    is_default: true,
    source_token: token,
    published_at: '2026-10-14T00:00:00Z',
    revision: 1,
    version: 1,
  };
  assert.equal(hasUnpublishedChanges({ ...draft, publication }), false);
  assert.equal(
    hasUnpublishedChanges({
      ...draft,
      publication: { ...publication, source_token: 'b'.repeat(32) },
    }),
    true,
  );
  assert.equal(
    hasUnpublishedChanges({ ...draft, publication: { ...publication, is_published: false } }),
    true,
  );
});
test('publication actions reject invalid IDs, operation, token and stale-state shapes', () => {
  const input = { menu_id: id, operation: 'publish', source_token: token, revision: 0 };
  assert.equal(publicationActionSchema.safeParse(input).success, true);
  for (const invalid of [
    { ...input, revision: -1 },
    { ...input, revision: 2147483648 },
    { ...input, source_token: 'forged' },
    { ...input, menu_id: 'foreign' },
    { ...input, operation: 'delete' },
  ])
    assert.equal(publicationActionSchema.safeParse(invalid).success, false);
});
