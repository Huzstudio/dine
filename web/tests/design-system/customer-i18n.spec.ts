import { expect, test } from '@playwright/test';
const languages = [
  {
    option: 'English',
    picker: 'Language',
    locale: 'en',
    heading: 'Restaurant information',
    day: 'Monday',
    open: 'Open 24 hours',
    closed: 'Closed',
  },
  {
    option: 'Deutsch',
    picker: 'Sprache',
    locale: 'de',
    heading: 'Restaurantinformationen',
    day: 'Montag',
    open: '24 Stunden geöffnet',
    closed: 'Geschlossen',
  },
  {
    option: 'العربية',
    picker: 'اللغة',
    locale: 'ar',
    heading: 'معلومات المطعم',
    day: 'الاثنين',
    open: 'مفتوح على مدار الساعة',
    closed: 'مغلق',
  },
  {
    option: 'Türkçe',
    picker: 'Dil',
    locale: 'tr',
    heading: 'Restoran bilgileri',
    day: 'Pazartesi',
    open: '24 saat açık',
    closed: 'Kapalı',
  },
];
test('customer language selection updates the whole menu and footer including RTL', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/?customer-i18n=1');
  let picker = 'Dil';
  for (const language of languages) {
    await page.getByRole('combobox', { name: picker, exact: true }).click();
    await page.getByRole('option', { name: language.option, exact: true }).click();
    await expect(page.locator('main.public-menu-page')).toHaveAttribute('lang', language.locale);
    await expect(page.locator('main.public-menu-page')).toHaveAttribute(
      'dir',
      language.locale === 'ar' ? 'rtl' : 'ltr',
    );
    await expect(page.getByRole('heading', { name: language.heading, exact: true })).toBeVisible();
    await expect(page.locator('.public-restaurant-info')).toContainText(language.day);
    await expect(page.locator('.public-restaurant-info')).toContainText(language.open);
    await expect(page.locator('.public-restaurant-info')).toContainText(language.closed);
    await expect(page.getByRole('button', { name: /Unchanged restaurant content/ })).toBeVisible();
    picker = language.picker;
  }
  expect(errors).toEqual([]);
});
