import { test, expect } from '@playwright/test';

for (const width of [1440, 1100, 768, 390, 320]) {
  test(`asset archive empty and populated at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1100 });
    await page.goto('/?assets=clear');
    await expect(page.getByRole('heading', { name: 'Arşiviniz tertemiz.' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'Kullanılmayan görselleri temizle' }),
    ).toBeDisabled();
    await expect(page.locator('time')).toHaveAttribute('datetime', '2026-10-15T04:09:32Z');
    await expect(page.getByText('İçe aktarma', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({
      path: testInfo.outputPath(`assets-clear-${width}.png`),
      fullPage: true,
    });
    await page.goto('/?assets=populated');
    await expect(page.locator('.asset-files li')).toHaveCount(1);
    await expect(page.getByText('storage_error', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Kullanılmayan görselleri temizle' }).click();
    await expect(page.getByRole('status')).toHaveText('Cleanup requested in isolated fixture');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({
      path: testInfo.outputPath(`assets-populated-${width}.png`),
      fullPage: true,
    });
    await page.goto('/?assets=empty');
    await expect(page.getByText('Henüz işlem kaydı yok.', { exact: true })).toBeVisible();
  });
}
