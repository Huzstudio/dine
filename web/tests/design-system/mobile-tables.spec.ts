import { test, expect } from '@playwright/test';

for (const width of [320, 390, 768, 1000, 1440]) {
  test(`table rows align and fit with long names at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?interactions=lists&long=1');
    if (width <= 1000) {
      const countHeader = page
        .locator('.detail-table-head')
        .first()
        .getByText('Ürün sayısı', { exact: true });
      await expect(countHeader).toHaveCSS('white-space', 'nowrap');
      expect(
        await countHeader.evaluate((element) => element.scrollWidth <= element.clientWidth),
      ).toBe(true);
    }
    const rows = page.locator('.menu-category-row, .menu-product-row');
    await expect(rows).toHaveCount(4);
    for (const row of await rows.all()) {
      const box = (await row.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      const status = row.locator('.menus-status-badge');
      await expect(status).toContainText(/Görünür|Gizli/);
      const badge = (await status.boundingBox())!;
      expect(badge.width).toBe(width <= 1000 ? 12 : badge.width);
      expect(badge.height).toBe(width <= 1000 ? 12 : 40);
      const action = (await row.locator('.menu-row-end').boundingBox())!;
      expect(action.x + action.width).toBeLessThanOrEqual(width);
      if (width <= 1000) {
        const heading = (await row.locator('h3').boundingBox())!;
        expect(action.y).toBeLessThan(heading.y + heading.height);
        expect(action.y + action.height).toBeGreaterThan(heading.y);
      }
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    // Check overflowing descendants too: hiding page overflow would not pass.
    expect(
      await page
        .locator('.detail-table')
        .evaluateAll((tables) => tables.every((table) => table.scrollWidth <= table.clientWidth)),
    ).toBe(true);
    if (width === 390)
      await page.screenshot({ path: info.outputPath('mobile-tables.png'), fullPage: true });
  });
}

for (const width of [320, 390, 650, 768, 1440]) {
  test(`native menu, export and recovery tables fit at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?interactions=native-tables');
    await expect(page.getByRole('table')).toHaveCount(3);
    const overflow = await page
      .locator('.menus-table-scroll, table, td')
      .evaluateAll((elements) =>
        elements
          .filter((element) => element.scrollWidth > element.clientWidth + 1)
          .map((element) => element.className || element.tagName),
      );
    expect(overflow).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await expect(page.getByRole('button', { name: 'Geri yükle' })).toBeInViewport();
    if (width === 390)
      await page.screenshot({ path: info.outputPath('native-mobile-tables.png'), fullPage: true });
  });
}

for (const width of [320, 390, 600, 768, 1440]) {
  test(`controls share typography and mobile toolbar fills one row at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?interactions=lists');
    const family = page.getByTestId('control-family');
    const button = family.getByRole('button');
    await expect(button).toHaveCSS('font-size', '14px');
    for (const control of [
      family.getByRole('textbox', { name: 'Ortak metin' }),
      family.getByRole('textbox', { name: 'Ortak açıklama' }),
      family.getByRole('combobox'),
    ]) {
      await expect(control).toHaveCSS('font-size', '14px');
      await expect(control).toHaveCSS('line-height', '22px');
      await expect(control).toHaveCSS('border-radius', '12px');
    }
    const status = page.getByRole('combobox', { name: 'Kategori durumu' });
    const add = page.getByRole('button', { name: 'Kategori ekle', exact: true });
    if (width <= 600) {
      const selectBox = (await status.boundingBox())!;
      const addBox = (await add.boundingBox())!;
      const toolbar = (await page.locator('.detail-toolbar').boundingBox())!;
      expect(addBox.y).toBe(selectBox.y);
      expect(addBox.width).toBeCloseTo(selectBox.width, 0);
      expect(addBox.x + addBox.width).toBeCloseTo(toolbar.x + toolbar.width, 0);
      expect(selectBox.x).toBe(toolbar.x);
      await expect(page.locator('.menu-product-description')).toBeHidden();
    } else {
      await expect(page.locator('.menu-product-description')).toBeVisible();
    }
    await status.click();
    await expect(page.getByRole('option').first()).toHaveCSS('font-size', '14px');
    await page.keyboard.press('Escape');
    await add.click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByRole('dialog').getByRole('textbox').first()).toHaveCSS(
      'font-size',
      '14px',
    );
    await page.keyboard.press('Escape');
    if (width === 390)
      await page.screenshot({ path: info.outputPath('consistent-mobile-ui.png'), fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

for (const width of [320, 390, 600, 768]) {
  test(`compact category and product rows and spaced selection card at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?interactions=lists');
    const category = page.locator('.menu-category-row'),
      product = page.locator('.menu-product-row');
    if (width <= 600) {
      for (const row of [category, product]) {
        await expect(row.locator('time')).toBeHidden();
        await expect(row.locator('.menu-order-controls')).toBeHidden();
        const cells = await row.locator(':scope > *:visible').all();
        const centers = await Promise.all(
          cells.map(async (cell) => {
            const b = (await cell.boundingBox())!;
            return b.y + b.height / 2;
          }),
        );
        expect(Math.max(...centers) - Math.min(...centers)).toBeLessThanOrEqual(1);
        expect((await row.boundingBox())!.height).toBeLessThanOrEqual(65);
      }
      const check = category.getByRole('checkbox');
      await check.check();
      await expect(check).toBeChecked();
      await check.uncheck();
      await expect(category.locator('.detail-count')).toBeVisible();
      await expect(product.locator('.category-position')).toBeVisible();
      await expect(product.locator('.detail-product-image')).toHaveCount(0);
      await expect(product.locator('.menu-product-price')).toBeVisible();
    } else {
      await expect(category.locator('time')).toBeVisible();
      await expect(product.locator('time')).toBeVisible();
      await expect(product.locator('.menu-order-controls')).toBeVisible();
    }
    await product.getByRole('checkbox').check();
    const card = page.getByRole('form', { name: 'Toplu ürün güncelleme' });
    await expect(card).toBeVisible();
    const header = (await page.locator('.detail-table-head').last().boundingBox())!;
    const box = (await card.boundingBox())!;
    expect(box.y - header.y - header.height).toBeGreaterThanOrEqual(12);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

for (const width of [390, 768, 1440]) {
  test(`product image column collapses only for an imageless list at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?interactions=lists&images=mixed');
    const table = page.locator('.detail-table').last();
    const rows = table.locator('.menu-product-row');
    await expect(rows).toHaveCount(2);
    await expect(rows.first().getByRole('img', { name: 'Espresso' })).toBeVisible();
    await expect(rows.last().locator('.detail-product-image')).toHaveCount(0);
    await expect(table.getByRole('img', { name: 'Görsel eklenmedi' })).toHaveCount(0);
    const withImages = (await rows.first().locator('h3').boundingBox())!.x;
    expect((await rows.last().locator('h3').boundingBox())!.x).toBe(withImages);
    if (width > 1000) await expect(table.getByText('Ürün görseli', { exact: true })).toBeVisible();
    await page.goto('/?interactions=lists');
    await expect(table.getByText('Ürün görseli', { exact: true })).toBeHidden();
    await expect(table.locator('.detail-product-image')).toHaveCount(0);
    expect((await rows.first().locator('h3').boundingBox())!.x).toBeLessThan(withImages);
    expect(await table.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(
      true,
    );
  });
}
