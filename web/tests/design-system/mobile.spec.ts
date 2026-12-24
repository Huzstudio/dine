import { test, expect, type Locator } from '@playwright/test';

async function withinViewport(panel: Locator, width: number, height: number) {
  await expect(panel).toBeVisible();
  await expect
    .poll(async () => {
      const box = await panel.boundingBox();
      return (
        box &&
        box.x >= 15 &&
        box.y >= 15 &&
        box.x + box.width <= width - 15 &&
        box.y + box.height <= height - 15
      );
    })
    .toBe(true);
}

for (const width of [320, 390, 768, 1440]) {
  test(`panels remain visible at ${width}px, including clipped parents and dialogs`, async ({
    page,
  }) => {
    const height = 640;
    await page.setViewportSize({ width, height });
    await page.goto('/?mobile=controls');
    for (const name of ['Left actions', 'Right actions']) {
      await page.getByRole('button', { name, exact: true }).click();
      const panel = page.getByRole('menu', { name });
      await withinViewport(panel, width, height);
      await page.keyboard.press('End');
      await expect(panel.getByRole('menuitem').last()).toBeFocused();
      await page.keyboard.press('Escape');
      await expect(page.getByRole('button', { name, exact: true })).toBeFocused();
    }
    const select = page.getByRole('combobox', { name: 'Clipped select' });
    await select.click();
    await withinViewport(page.getByRole('listbox'), width, height);
    await select.press('End');
    await select.press('Enter');
    await expect(select).toContainText('VeryLongUnbroken');
    await page.getByRole('button', { name: 'Open dialog', exact: true }).click();
    const dialogSelect = page.getByRole('combobox', { name: 'Dialog select' });
    await dialogSelect.click();
    await withinViewport(page.getByRole('listbox'), width, height);
    await dialogSelect.press('Escape');
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Close dialog', exact: true }).click();
    const bottom = page.getByRole('combobox', { name: 'Bottom select' });
    await bottom.scrollIntoViewIfNeeded();
    await bottom.click();
    await withinViewport(page.getByRole('listbox'), width, height);
    expect((await page.getByRole('listbox').boundingBox())!.y).toBeLessThan(
      (await bottom.boundingBox())!.y,
    );
    await bottom.press('Escape');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [768, 640],
  [667, 375],
]) {
  test(`compact mobile navigation at ${width}x${height}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto('/?mobile=controls');
    const trigger = page.getByRole('button', { name: /Menüyü aç|Open menu/ });
    await expect(trigger.locator('svg')).toHaveCSS('width', '20px');
    await expect(trigger.locator('svg')).toHaveCSS('height', '20px');
    await expect(page.locator('.dashboard-mobile-mode')).toHaveCSS('font-size', '14px');
    await expect(page.locator('.dashboard-mobile-mode')).toHaveCSS('padding', '4px 16px');
    await trigger.click();
    const drawer = page.getByRole('dialog');
    await expect(drawer).toBeVisible();
    const box = (await drawer.boundingBox())!;
    expect(box.width).toBeLessThanOrEqual(320);
    expect(box.width).toBeLessThan(width);
    expect(box.height).toBe(height);
    await expect(drawer.getByRole('link')).toHaveCount(8);
    await drawer.getByRole('link').last().scrollIntoViewIfNeeded();
    await expect(drawer.getByRole('link').last()).toBeInViewport();
    expect(await page.evaluate(() => getComputedStyle(document.body).overflow)).toBe('hidden');
    await page.screenshot({ path: info.outputPath('mobile-navigation.png') });
    await page.keyboard.press('Escape');
    await expect(drawer).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await trigger.click();
    await page.mouse.click(width - 8, 100);
    await expect(drawer).toHaveCount(0);
    await trigger.click();
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(drawer).toHaveCount(0);
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.body).overflow))
      .not.toBe('hidden');
  });
}

test('product flags preserve selections and category panel fits after async loading', async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.route('**/api/menu/categories?*', (route) =>
    route.fulfill({
      json: {
        items: Array.from({ length: 12 }, (_, i) => ({
          id: `70a4606d-59b9-443b-a76c-${String(i).padStart(12, '0')}`,
          name: `Category ${i}`,
        })),
        page: 1,
        pageSize: 12,
        count: 12,
      },
    }),
  );
  await page.goto('/?mobile=controls');
  const flags = page.getByRole('button', { name: /Etiketler ve durum|Tags and status/ });
  await flags.click();
  const group = page.locator('.product-flags-popover');
  await withinViewport(group, 320, 568);
  const choice = group.getByRole('checkbox').first();
  await choice.check();
  await flags.click();
  await flags.click();
  await expect(choice).toBeChecked();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Kategori seç|Select category/ }).click();
  await expect(page.getByRole('option')).toHaveCount(12);
  await withinViewport(page.locator('.category-picker-popover'), 320, 568);
  await page.getByRole('option').last().click();
  await expect(page.getByRole('button', { name: /Kategori seç|Select category/ })).toContainText(
    'Category 11',
  );
});

for (const width of [390, 1440]) {
  test(`dropdown opening keeps its anchor and panel stable at ${width}px`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?mobile=controls');
    const trigger = page.getByRole('button', { name: 'Right actions', exact: true });
    // A table can be a horizontal scroll container even without visible overflow.
    await trigger.evaluate((el) => {
      const root = el.parentElement!;
      const container = root.parentElement!;
      container.style.overflowX = 'auto';
      const table = document.createElement('table');
      table.style.marginLeft = 'auto';
      const cell = table.insertRow().insertCell();
      cell.style.textAlign = 'right';
      container.append(table);
      cell.append(root);
      const originalFocus = HTMLElement.prototype.focus;
      HTMLElement.prototype.focus = function (options) {
        if (this.getAttribute('role') === 'menuitem') {
          this.dataset.focusPreventScroll = String(options?.preventScroll === true);
        }
        originalFocus.call(this, options);
      };
    });
    const before = await trigger.boundingBox();
    await trigger.click();
    const menu = page.getByRole('menu', { name: 'Right actions' });
    await expect(menu.getByRole('menuitem').first()).toBeFocused();
    await expect(menu.getByRole('menuitem').first()).toHaveAttribute(
      'data-focus-prevent-scroll',
      'true',
    );
    expect(await menu.evaluate((el) => el.parentElement === document.body)).toBe(true);
    const opened = await menu.boundingBox();
    await page.waitForTimeout(1200);
    const settled = await menu.boundingBox();
    const after = await trigger.boundingBox();
    expect(Math.abs(settled!.x - opened!.x)).toBeLessThan(1);
    expect(Math.abs(after!.x - before!.x)).toBeLessThan(1);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  });
}
