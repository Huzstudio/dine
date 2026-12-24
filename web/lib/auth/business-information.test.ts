import assert from 'node:assert/strict';
import test from 'node:test';
import { businessInformationSchema } from './business-information.ts';

const valid = {
  company_name: 'Dine',
  company_title: '',
  working_hours: '',
  company_description: '',
  company_address: '',
};

test('business information requires a nonblank company name', () => {
  assert.equal(
    businessInformationSchema.safeParse({ ...valid, company_name: '   ' }).success,
    false,
  );
  assert.equal(businessInformationSchema.safeParse(valid).success, true);
});

test('description limit is enforced by the server schema', () => {
  assert.equal(
    businessInformationSchema.safeParse({ ...valid, company_description: 'a'.repeat(2048) })
      .success,
    true,
  );
  assert.equal(
    businessInformationSchema.safeParse({ ...valid, company_description: 'a'.repeat(2049) })
      .success,
    false,
  );
});

test('form cannot provide user identity or unlock steps', () => {
  const parsed = businessInformationSchema.parse({
    ...valid,
    user_id: 'another-user',
    onboarding_completed_steps: 5,
    onboarding_completed: true,
  });
  assert.deepEqual(parsed, {
    ...valid,
    social_links: [],
    logo_key: '',
    cover_key: '',
    contact_phone: '',
    contact_email: '',
    map_url: '',
    opening_hours: [],
    special_closures: [],
  });
});

test('social links allow web URLs and reject scripts and malformed URLs', () => {
  const parse = (url: string) =>
    businessInformationSchema.safeParse({
      ...valid,
      social_links: [{ platform: 'Instagram', url }],
    });
  assert.equal(parse('https://instagram.com/dine').success, true);
  for (const url of ['javascript:alert(1)', 'ftp://example.com', 'not a link'])
    assert.equal(parse(url).success, false);
});

test('social links reject unsupported platforms and oversized lists', () => {
  assert.equal(
    businessInformationSchema.safeParse({
      ...valid,
      social_links: [{ platform: 'Fake', url: 'https://example.com' }],
    }).success,
    false,
  );
  assert.equal(
    businessInformationSchema.safeParse({
      ...valid,
      social_links: Array.from({ length: 21 }, () => ({
        platform: 'X',
        url: 'https://x.com/dine',
      })),
    }).success,
    false,
  );
});
