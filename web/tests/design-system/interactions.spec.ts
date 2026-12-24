import { test, expect } from '@playwright/test';

test('switch contrast and square selection retain native keyboard behavior', async ({ page }) => {
  await page.goto('/?interactions=controls');
  const toggle = page.getByRole('switch', { name: 'Setting toggle' });
  const colors = await toggle.evaluate((el) => ({
    track: getComputedStyle(el).backgroundColor,
    thumb: getComputedStyle(el, '::before').backgroundColor,
  }));
  expect(colors.track).not.toBe(colors.thumb);
  await toggle.focus();
  await toggle.press('Space');
  await expect(toggle).toBeChecked();
  const checkbox = page.getByRole('checkbox', { name: 'Select row' });
  expect(await checkbox.evaluate((el) => getComputedStyle(el).width)).toBe('18px');
  await checkbox.focus();
  await checkbox.press('Space');
  await expect(checkbox).toBeChecked();
});

test('each weekday has one exclusive opening state and preserves edited hours', async ({
  page,
}) => {
  await page.goto('/?interactions=controls');
  await page.getByRole('switch', { name: /Gün bazında|daily opening hours/ }).check();
  const mode = page.getByRole('combobox', { name: /Pazartesi|Monday/ });
  const time = page.locator('input[type="time"]').first();
  await time.fill('10:30');
  await mode.click();
  await page.getByRole('option', { name: /^(Kapalı|Closed)$/ }).click();
  let days = await page.locator('input[name="opening_hours"]').inputValue();
  expect(JSON.parse(days)[0]).toMatchObject({ closed: true, all_day: false, opens: '10:30' });
  await mode.click();
  await page.getByRole('option', { name: /24/ }).click();
  days = await page.locator('input[name="opening_hours"]').inputValue();
  expect(JSON.parse(days)[0]).toMatchObject({ closed: false, all_day: true });
  await mode.click();
  await page.getByRole('option', { name: /^(Saat aralığı|Opening hours)$/ }).click();
  await expect(page.locator('input[type="time"]').first()).toHaveValue('10:30');
});

test('disclosure animates both directions and reduced motion remains immediate', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?interactions=controls');
  const details = page.getByTestId('animated-details');
  await details.locator('summary').click();
  expect(await details.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);
  await expect(details).toHaveAttribute('open');
  await page.waitForTimeout(280);
  await details.locator('summary').click();
  expect(await details.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);
  await expect(details).not.toHaveAttribute('open');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await details.locator('summary').focus();
  await page.keyboard.press('Enter');
  await expect(details).toHaveAttribute('open');
  expect(await details.evaluate((el) => el.getAnimations().length)).toBe(0);
});

test('loader centers in remaining content at either sidebar width and mobile', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/?interactions=loading');
  for (const [index, left] of [64, 240].entries()) {
    if (index) await page.getByRole('button', { name: 'Toggle sidebar' }).click();
    const box = await page.getByRole('status').boundingBox();
    expect(box!.x).toBe(left);
    expect(box!.width).toBe(1440 - left);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect((await page.getByRole('status').boundingBox())!.x).toBe(0);
});

test('comparison link scrolls progressively, then focuses its destination', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?interactions=controls');
  await page.locator('a[href="#comparison"]').click();
  const initial = await page.evaluate(() => scrollY);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(initial);
  await expect(page.locator('#comparison')).toBeFocused();
  await expect(page).toHaveURL(/#comparison$/);
});

for (const width of [1440, 390])
  test(`table header selection precedes visible columns at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?interactions=table');
    const check = page.getByRole('checkbox', { name: 'Bu sayfadaki ürünleri seç' });
    await expect(check).toBeVisible();
    await expect(page.getByText('Bu sayfadaki ürünleri seç', { exact: true })).toHaveCount(0);
    const checkBox = await check.boundingBox();
    const orderBox = await page
      .getByText(width === 1440 ? 'Sıra' : 'Ürün adı', { exact: true })
      .boundingBox();
    expect(checkBox!.x + checkBox!.width).toBeLessThan(orderBox!.x);
    await check.check();
    await expect(check).toBeChecked();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });

test('product status flags use native checkboxes and preserve submitted values', async ({
  page,
}) => {
  await page.goto('/?interactions=flags');
  await page.getByRole('button', { name: 'Etiketler ve durum', exact: true }).click();
  const form = page.getByTestId('product-flags-form');
  for (const label of ['Ürün görünür', 'Ürün mevcut (tükenmedi)', 'Öne çıkan ürün']) {
    const checkbox = form.getByRole('checkbox', { name: label, exact: true });
    await expect(checkbox).toBeVisible();
    await expect(checkbox).toHaveCSS('width', '18px');
  }
  await expect(form.getByRole('checkbox', { name: 'Ürün görünür', exact: true })).toBeChecked();
  const featured = form.getByRole('checkbox', { name: 'Öne çıkan ürün', exact: true });
  await featured.focus();
  await featured.press('Space');
  expect(
    await form.evaluate((el) => Array.from(new FormData(el as HTMLFormElement).keys())),
  ).toEqual(['is_visible', 'is_available', 'is_featured']);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Etiketler ve durum', exact: true })).toBeFocused();
});

for (const width of [1440, 390]) {
  test(`compact menu lists and product actions at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?interactions=lists');
    const row = page.locator('.menu-product-row');
    await expect(row.getByRole('button', { name: 'Düzenle', exact: true })).toHaveCount(0);
    const trigger = row.getByRole('button', { name: 'Espresso işlemleri' });
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    const menu = page.getByRole('menu', { name: 'Espresso işlemleri' });
    await expect(menu.getByRole('menuitem')).toHaveCount(3);
    await expect(menu.getByRole('menuitem', { name: 'Düzenle', exact: true })).toBeFocused();
    await expect(menu.getByRole('menuitem', { name: 'Çoğalt', exact: true })).toBeVisible();
    await menu.getByRole('menuitem', { name: 'Sil', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Vazgeç', exact: true }).click();
    await trigger.click();
    await menu.getByRole('menuitem', { name: 'Düzenle', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute(
      'data-demo-navigation',
      '/dine/dashboard/menu/menu/products/espresso',
    );
    if (width === 1440) {
      expect((await row.boundingBox())!.height).toBeLessThan(135);
      expect((await page.locator('.menu-category-row').boundingBox())!.height).toBeLessThan(110);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}
