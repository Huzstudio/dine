import test from 'node:test';
import assert from 'node:assert/strict';
import { CUSTOMER_LABELS, customerHours } from './customer-experience.ts';
import { formatPrice } from './management.ts';
import { sampleMenu } from '../site/demo-menu.ts';
test('every customer menu language has the complete interface and opening-hours vocabulary', () => {
  for (const [language, labels] of Object.entries(CUSTOMER_LABELS)) {
    assert.deepEqual(Object.keys(labels).sort(), Object.keys(CUSTOMER_LABELS.tr).sort(), language);
    assert.equal(labels.locale, language);
    assert.equal(labels.weekdays.length, 7);
    for (const value of Object.values(labels)) {
      if (typeof value === 'string') assert.ok(value.trim(), language);
    }
    assert.deepEqual(Object.keys(labels.tags).sort(), Object.keys(CUSTOMER_LABELS.tr.tags).sort());
    assert.equal(
      customerHours({ closed: true, all_day: false, opens: '', closes: '' }, labels),
      labels.closed,
    );
    assert.equal(
      customerHours({ closed: false, all_day: true, opens: '', closes: '' }, labels),
      labels.allDay,
    );
    assert.equal(
      customerHours({ closed: false, all_day: false, opens: '22:00', closes: '02:00' }, labels),
      `22:00–02:00 ${labels.nextDay}`,
    );
  }
});
test('menu prices follow the selected language and synthetic demo content follows the site locale', () => {
  for (const locale of ['tr', 'en', 'de', 'ar'] as const) {
    assert.equal(
      formatPrice(123450, 'TRY', locale),
      new Intl.NumberFormat(locale, {
        style: 'currency',
        currency: 'TRY',
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(1234.5),
    );
  }
  const english = sampleMenu({ locale: 'en' });
  assert.equal(english.snapshot.name, 'Seasonal menu');
  assert.equal(english.snapshot.categories[0].products[0].name, 'Soup of the day');
  assert.equal(english.snapshot.categories[0].name, 'From our kitchen');
  assert.equal(english.snapshot.experience?.default_language, 'en');
  assert.deepEqual(english.snapshot.experience?.languages, ['en']);
  assert.equal(
    sampleMenu({ locale: 'en', product: 'My own dish' }).snapshot.categories[0].products[0].name,
    'My own dish',
  );
});
