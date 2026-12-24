import { test, expect } from '@playwright/test';
for (const width of [320, 1440]) {
  test(`Bahçe product dialog switch saves both states at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?catalog=settings');
    await page.locator('input[value="bahce"]').click();
    const dialog = page.getByRole('dialog');
    const toggle = dialog.getByRole('switch', { name: 'Ürün detay penceresi', exact: true });
    await expect(toggle).toBeChecked();
    await toggle.uncheck();
    await dialog.getByRole('button', { name: 'Ayarları kaydet', exact: true }).click();
    await expect
      .poll(() =>
        page
          .locator('html')
          .getAttribute('data-fixture-experience')
          .then((value) => JSON.parse(value ?? '{}').bahce?.show_product_details),
      )
      .toBe(false);
    await page.locator('input[value="bahce"]').click();
    await expect(toggle).not.toBeChecked();
    await toggle.check();
    await dialog.screenshot({ path: info.outputPath(`product-details-switch-${width}.png`) });
    await dialog.getByRole('button', { name: 'Ayarları kaydet', exact: true }).click();
    await expect
      .poll(() =>
        page
          .locator('html')
          .getAttribute('data-fixture-experience')
          .then((value) => JSON.parse(value ?? '{}').bahce?.show_product_details),
      )
      .toBe(true);
  });
  test(`Bahçe product details respect the saved setting at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?catalog=bahce-reference&details=off');
    const row = page.locator('article.public-product-card').first();
    await expect(page.locator('article.public-product-card')).toHaveCount(123);
    await expect(page.locator('button.public-product-card')).toHaveCount(0);
    await row.click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(row).not.toHaveAttribute('tabindex');
    await page.goto('/?catalog=bahce-reference');
    await page.locator('button.public-product-card').first().click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('dialog')).toContainText('Tek Espresso');
  });
}
