import { test, expect } from '@playwright/test';

test('translations retain edits across selection, languages and pagination', async ({ page }) => {
  await page.goto('/?translations=filled');
  const name = page.getByRole('textbox', { name: 'Ad · Türkçe', exact: true });
  await name.fill('Yeni menü');
  await page.getByRole('link', { name: /Kategori Sıcak Kahveler/ }).click();
  await page.getByRole('textbox', { name: 'Ad · Türkçe', exact: true }).fill('Kahveler');
  await page.getByRole('link', { name: /Menü Yalıbahçe Menü/ }).click();
  await expect(name).toHaveValue('Yeni menü');
  await page.getByRole('combobox', { name: 'Çeviri dili', exact: true }).click();
  await page.getByRole('option', { name: 'English', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Ad · English', exact: true })).toBeEmpty();
  await page.getByRole('link', { name: /Kategori Sıcak Kahveler/ }).click();
  await expect(page.getByRole('textbox', { name: 'Ad · English', exact: true })).toHaveValue(
    'Hot coffees',
  );
  await page.getByRole('button', { name: 'Sonraki çeviriler' }).click();
  await expect(page.getByText('2 / 2', { exact: true })).toBeVisible();
  await page.getByRole('searchbox').fill('Espresso');
  await expect(page.getByRole('heading', { name: 'Espresso', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sonraki çeviriler' })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Çeviri dili', exact: true }).click();
  await page.getByRole('option', { name: 'العربية', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Ad · العربية', exact: true })).toHaveAttribute(
    'dir',
    'auto',
  );
  await page.getByRole('searchbox').fill('xyz');
  await expect(page.getByRole('heading', { name: 'Çevrilecek içerik bulunamadı.' })).toBeVisible();
  await page.getByRole('button', { name: 'Filtreleri temizle' }).click();
  await expect(page.getByRole('heading', { name: 'Yalıbahçe Menü' })).toBeVisible();
});

test('completion and missing filter use all nonempty source fields', async ({ page }) => {
  await page.goto('/?translations=filled');
  await page.getByRole('combobox', { name: 'Çeviri filtresi' }).click();
  await page.getByRole('option', { name: 'Eksik çeviriler' }).click();
  await page.getByRole('textbox', { name: 'Ad · Türkçe', exact: true }).fill('Menü adı');
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '0');
  await page
    .getByRole('textbox', { name: 'Açıklama · Türkçe', exact: true })
    .fill('Menü açıklaması');
  await expect(page.getByRole('progressbar')).toHaveAttribute('value', '1');
  await expect(page.getByRole('heading', { name: 'Yalıbahçe Menü', exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Açıklama · Türkçe', exact: true })).toHaveValue(
    'Menü açıklaması',
  );
  await expect(page.getByRole('link', { name: /Menü Yalıbahçe Menü/ })).toHaveCount(0);
});

for (const width of [1440, 768, 390, 320]) {
  test(`translation workspace fits ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?translations=filled');
    await expect(page.getByRole('heading', { name: 'Yalıbahçe Menü' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({
      path: testInfo.outputPath(`translations-${width}.png`),
      fullPage: true,
    });
    await page.goto('/?translations=empty');
    await expect(page.getByRole('progressbar')).toHaveAttribute('value', '0');
    await expect(
      page.getByRole('heading', { name: 'Çevrilecek içerik bulunamadı.' }),
    ).toBeVisible();
  });
}
