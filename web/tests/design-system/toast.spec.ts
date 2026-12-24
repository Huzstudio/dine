import { test, expect } from '@playwright/test';

for (const width of [1440, 820, 800, 390, 320]) {
  test(`shared toast host and placement at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?toast=1');
    await page.clock.install();
    const toast = page.locator('.ui-toast');
    for (const expanded of [false, true]) {
      if (expanded) await page.getByRole('button', { name: 'Toggle rail' }).click();
      for (const name of ['Menu', 'Operations']) {
        await page.getByRole('button', { name: `${name} success` }).click();
        await expect(toast).toHaveCount(1);
        await expect(toast.getByRole('status')).toContainText('Menü kaydedildi.');
        const box = (await toast.boundingBox())!;
        expect(box.x).toBe(width <= 800 ? 0 : expanded ? 264 : 88);
        expect(box.width).toBe(
          width <= 800 ? width : Math.min(440, width - (expanded ? 288 : 112)),
        );
        expect(box.x + box.width).toBeLessThanOrEqual(width);
        expect(box.y + box.height).toBe(900 - (width <= 800 ? 0 : 24));
        await page.getByRole('button', { name: `${name} error` }).click();
        await expect(toast).toHaveCount(1);
        await expect(toast.getByRole('alert')).toContainText('İşlem tamamlanamadı');
        const errorBox = (await toast.boundingBox())!;
        expect(errorBox.x).toBe(box.x);
        expect(errorBox.width).toBe(box.width);
        await expect(toast.getByRole('button', { name: 'Sayfayı yenile' })).toBeVisible();
        expect(
          await toast
            .getByRole('button', { name: 'Sayfayı yenile' })
            .evaluate((el) => getComputedStyle(el).minHeight),
        ).toBe('32px');
      }
    }
    await page.getByRole('button', { name: 'Change screen' }).click();
    await expect(page.getByRole('status', { name: 'Screen' })).toHaveText('1');
    await expect(toast).toBeVisible();
    await toast.getByRole('button', { name: 'Bildirimi kapat' }).click();
    await expect(toast).toHaveCount(0);
    await page.getByRole('button', { name: 'Menu success' }).click();
    await page.screenshot({ path: testInfo.outputPath(`toast-${width}.png`) });
  });
}

test('toast replacement resets duration; hover and keyboard focus pause dismissal', async ({
  page,
}) => {
  await page.goto('/?toast=1');
  await page.clock.install();
  const toast = page.locator('.ui-toast');
  await page.getByRole('button', { name: 'Menu success' }).click();
  await page.clock.runFor(2000);
  await page.getByRole('button', { name: 'Operations success' }).click();
  await page.clock.runFor(2000);
  await expect(toast).toBeVisible();
  await toast.hover();
  await page.clock.runFor(4000);
  await expect(toast).toBeVisible();
  await page.mouse.move(0, 0);
  await page.clock.runFor(1500);
  await expect(toast).toBeVisible();
  await page.clock.runFor(1500);
  await expect(toast).toHaveCount(0);
  await page.getByRole('button', { name: 'Menu error' }).click();
  await toast.getByRole('button', { name: 'Sayfayı yenile' }).focus();
  await page.clock.runFor(4000);
  await expect(toast).toBeVisible();
  await page.getByRole('button', { name: 'Change screen' }).focus();
  await page.clock.runFor(3000);
  await expect(toast).toHaveCount(0);
});
