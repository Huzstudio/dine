import { test, expect } from '@playwright/test';
for (const width of [320, 1440]) {
  test(`Bahçe allergen information works independently of product details at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?catalog=bahce-reference&details=off&allergens=1');
    const trigger = page.getByRole('button', {
      name: 'Tüketici bilgilendirmesini aç',
      exact: true,
    });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Tüketici bilgilendirmesi', exact: true });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('li')).toHaveCount(14);
    await expect(dialog).toContainText('Süt (laktoz dahil)');
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await expect(trigger).toBeFocused();
    const milk = page
      .getByRole('button', { name: 'Alerjenler: 7 — Süt (laktoz dahil)', exact: true })
      .first();
    const circle = await milk.boundingBox();
    expect(circle).not.toBeNull();
    expect(circle!.width).toBe(28);
    expect(circle!.height).toBe(28);
    await milk.scrollIntoViewIfNeeded();
    await milk.click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: 'Bilgilendirmeyi kapat', exact: true }).click();
    await expect(milk).toBeFocused();
    await expect(page.getByText('Özel alerjen', { exact: false }).first()).toBeVisible();
    await expect(page.locator('button button')).toHaveCount(0);
    await page.goto('/?catalog=bahce-reference&allergens=1');
    await page
      .getByRole('button', { name: 'Alerjenler: 7 — Süt (laktoz dahil)', exact: true })
      .first()
      .click();
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await page.locator('.bahce-product-name-button').first().click();
    await expect(page.getByRole('dialog')).toContainText('Tek Espresso');
  });
}
