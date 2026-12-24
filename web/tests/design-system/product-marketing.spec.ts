import { test, expect } from '@playwright/test';
for (const width of [1440, 768, 390, 320])
  test(`product marketing demo and real menu preview at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page
      .context()
      .addCookies([
        { name: 'dine_cookie_preferences', value: 'necessary-v1', domain: '127.0.0.1', path: '/' },
      ]);
    await page.goto('/dine/features');
    await expect(page.locator('main h1')).toHaveCount(1);
    await page.getByLabel('Örnek ürün adı', { exact: true }).fill('Günün özel lezzeti');
    await page.getByLabel('Örnek fiyat', { exact: true }).fill('245,50');
    await expect(
      page
        .getByLabel('Canlı menü önizlemesi')
        .getByRole('button', { name: 'Günün özel lezzeti ürün detayını aç', exact: true }),
    ).toContainText('Günün özel lezzeti');
    await expect(
      page
        .getByLabel('Canlı menü önizlemesi')
        .getByRole('button', { name: 'Günün özel lezzeti ürün detayını aç', exact: true }),
    ).toContainText('245,50');
    await page.getByLabel('Örnek fiyat', { exact: true }).fill('245,');
    await expect(page.getByLabel('Örnek fiyat', { exact: true })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    await expect(
      page
        .getByLabel('Canlı menü önizlemesi')
        .getByRole('button', { name: 'Günün özel lezzeti ürün detayını aç', exact: true }),
    ).toContainText('245,50');
    await expect(
      page.getByText('Fiyatı tamamlayın. Önizlemede son geçerli fiyat korunur.'),
    ).toBeVisible();
    await page.getByLabel('Örnek fiyat', { exact: true }).fill('245,50');
    await expect(page.getByRole('button', { name: 'Tam menüyü önizle' })).toHaveCount(0);
    await expect(page.getByRole('dialog', { name: 'Örnek müşteri menüsü' })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: testInfo.outputPath(`features-interactive-${width}.png`),
      fullPage: true,
    });
  });
test('design preview uses actual catalog renderer and Pro stays a demo', async ({ page }) => {
  await page.goto('/dine/features');
  await page.getByRole('button', { name: 'Tasarım', exact: true }).click();
  await page.getByLabel('Menü tasarımı', { exact: true }).click();
  await page.getByRole('option', { name: 'Bistro · Pro', exact: true }).click();
  await expect(
    page.getByText('Pro tasarımlar burada incelenebilir;', { exact: false }),
  ).toBeVisible();
  await expect(
    page.getByLabel('Canlı menü önizlemesi').locator('[data-menu-catalog][data-template="bistro"]'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'QR kod', exact: true }).click();
  const qr = page.getByRole('img', { name: 'Dine ana sayfasını açan örnek QR kod', exact: true });
  await expect(qr).toBeVisible();
  expect(
    await qr.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0),
  ).toBe(true);
});
for (const width of [1440, 320])
  test(`how it works walkthrough at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page
      .context()
      .addCookies([
        { name: 'dine_cookie_preferences', value: 'necessary-v1', domain: '127.0.0.1', path: '/' },
      ]);
    await page.goto('/dine/how-it-works');
    await page.getByLabel('İşletme adı', { exact: true }).fill('Örnek işletmem');
    await expect(page.locator('main')).toContainText('Örnek işletmem');
    await page.getByRole('button', { name: 'Sonraki adım' }).click();
    await expect(page.getByLabel('Örnek ürün adı', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Sonraki adım' }).click();
    await expect(page.getByLabel('Menü tasarımı', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Sonraki adım' }).click();
    await expect(page.getByRole('button', { name: 'Sonraki adım' })).toBeDisabled();
    await expect(
      page.getByRole('img', { name: 'Dine ana sayfasını açan örnek QR kod', exact: true }),
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: testInfo.outputPath(`workflow-${width}.png`), fullPage: true });
  });
