import assert from 'node:assert/strict';
import test from 'node:test';
import {
  contactPhoneSchema,
  contactEmailSchema,
  mapUrlSchema,
  openingHoursSchema,
  closuresSchema,
  hoursLabel,
  profileSchema,
  phoneHref,
} from './restaurant-settings.ts';
const days = Array.from({ length: 7 }, (_, day) => ({
  day,
  closed: false,
  opens: '09:00',
  closes: '22:00',
}));
test('contacts prevent protocol, header and map redirect injection', () => {
  assert.equal(phoneHref(contactPhoneSchema.parse('+90 (532) 123-4567')), 'tel:+905321234567');
  for (const value of ['javascript:alert(1)', '+123;ext=evil', '123\n4567', '1'])
    assert.equal(contactPhoneSchema.safeParse(value).success, false);
  for (const value of ['a@example.com\nBcc:evil@example.com', 'not email'])
    assert.equal(contactEmailSchema.safeParse(value).success, false);
  for (const value of [
    'https://evil.com',
    'javascript:alert(1)',
    'https://www.google.com/url?url=https://evil.com',
    'https://x@y.google.com/maps',
    'http://maps.google.com',
  ])
    assert.equal(mapUrlSchema.safeParse(value).success, false);
  assert.equal(mapUrlSchema.safeParse('https://maps.app.goo.gl/abcd').success, true);
});
test('weekly hours enforce seven unique days, real times and explicit 24 hours', () => {
  assert.equal(openingHoursSchema.safeParse(days).success, true);
  assert.equal(openingHoursSchema.safeParse([]).success, true);
  for (const value of [
    days.slice(1),
    [...days.slice(1), days[1]],
    days.map((day) => ({ ...day, opens: '25:00' })),
    days.map((day) => ({ ...day, closes: '09:00' })),
  ])
    assert.equal(openingHoursSchema.safeParse(value).success, false);
  assert.equal(
    hoursLabel({ day: 0, closed: false, all_day: false, opens: '22:00', closes: '02:00' }),
    '22:00–02:00 (ertesi gün)',
  );
});
test('closure dates validate calendar, duplicates and bounds', () => {
  assert.equal(closuresSchema.safeParse([{ date: '2028-02-29', reason: 'Tatil' }]).success, true);
  for (const date of ['2026-02-29', '2026-13-01', '2026-02-30'])
    assert.equal(closuresSchema.safeParse([{ date }]).success, false);
  assert.equal(
    closuresSchema.safeParse([{ date: '2026-12-31' }, { date: '2026-12-31' }]).success,
    false,
  );
  assert.equal(
    closuresSchema.safeParse(Array.from({ length: 51 }, () => ({ date: '2026-12-31' }))).success,
    false,
  );
});
test('profile writable contract excludes identity and authorization', () => {
  assert.equal(
    profileSchema.safeParse({
      first_name: 'Dine',
      last_name: 'Test',
      user_id: 'foreign',
      onboarding_completed: true,
    }).success,
    false,
  );
  assert.equal(profileSchema.safeParse({ first_name: '  ', last_name: 'Test' }).success, false);
});

test('closed and all-day schedules accept cleared inactive time inputs', () => {
  assert.equal(
    openingHoursSchema.safeParse(
      days.map((day) => ({ ...day, closed: true, opens: '', closes: '' })),
    ).success,
    true,
  );
  assert.equal(
    openingHoursSchema.safeParse(
      days.map((day) => ({ ...day, all_day: true, opens: '', closes: '' })),
    ).success,
    true,
  );
  assert.equal(
    openingHoursSchema.safeParse(days.map((day) => ({ ...day, opens: '', closes: '' }))).success,
    false,
  );
});
