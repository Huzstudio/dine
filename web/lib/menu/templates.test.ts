import test from 'node:test';
import assert from 'node:assert/strict';
import { MENU_TEMPLATES, isPremiumTemplate, isCatalogTemplate } from './templates.ts';
import { DEFAULT_EXPERIENCE, experienceSchema } from './experience.ts';
import { freeExperience } from '../billing/plans.ts';
test('exactly three premium designs are separate from legacy Bahce', () => {
  assert.deepEqual(
    MENU_TEMPLATES.filter((item) => item.tier === 'paid').map((item) => item.id),
    ['editorial', 'bistro', 'garden'],
  );
  assert.equal(isPremiumTemplate('bahce'), false);
  assert.equal(isCatalogTemplate('bahce'), false);
  assert.equal(new Set(MENU_TEMPLATES.map((item) => item.id)).size, MENU_TEMPLATES.length);
});
test('old snapshots retain defaults and reject forged template or image preference', () => {
  assert.equal(experienceSchema.parse({}).template, 'classic');
  assert.equal(experienceSchema.parse({}).template_images, true);
  for (const template of [
    'editorial',
    'bistro',
    'garden',
    'bahce',
    'market',
    'brunch',
    'pastel',
    'columns',
    'ledger',
  ])
    assert.equal(experienceSchema.parse({ template }).template, template);
  assert.equal(experienceSchema.safeParse({ template: 'admin' }).success, false);
  assert.equal(experienceSchema.safeParse({ template_images: 'false' }).success, false);
});
test('expired/free public output removes premium templates without mutating stored identity', () => {
  for (const template of ['editorial', 'bistro', 'garden'] as const) {
    const saved = { ...DEFAULT_EXPERIENCE, template, template_images: false };
    assert.equal(freeExperience(saved).template, 'classic');
    assert.equal(saved.template, template);
    assert.equal(freeExperience(saved).template_images, false);
  }
  for (const template of ['bahce', 'market', 'brunch', 'pastel', 'columns', 'ledger'] as const)
    assert.equal(freeExperience({ ...DEFAULT_EXPERIENCE, template }).template, template);
});
