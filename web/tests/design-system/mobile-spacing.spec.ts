import { test, expect } from '@playwright/test';
for (const width of [320, 390, 600, 768, 1440]) {
  test(`list spacing and description tone at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/?interactions=headers&spacing=1');
    const sections = page.locator('main.menu-page');
    await expect(sections).toHaveCount(3);
    const reference = await page
      .locator('.menus-publication-detail')
      .evaluate((el) => getComputedStyle(el).color);
    for (const section of await sections.all()) {
      const description = section.locator('header > div:first-child > p');
      await expect(description).toHaveCSS('color', reference);
      if (width <= 800) {
        const header = (await section.locator('header').boundingBox())!;
        const filters = (await section.getByRole('search').boundingBox())!;
        const table = (await section.getByTestId('spacing-table').boundingBox())!;
        expect(filters.y - (header.y + header.height)).toBe(12);
        expect(table.y - (filters.y + filters.height)).toBe(12);
      }
    }
    if (width <= 800) {
      const bar = (await page.locator('.dashboard-mobile-bar').boundingBox())!;
      const menuButton = (await page.locator('.dashboard-mobile-menu-action').boundingBox())!;
      const content = (await sections.first().boundingBox())!;
      expect(menuButton.x + menuButton.width).toBeCloseTo(content.x + content.width, 0);
      await expect(page.locator('.dashboard-mobile-bar')).toHaveCSS(
        'padding-right',
        width <= 600 ? '16px' : '24px',
      );
      const heading = (await sections.first().locator('header').boundingBox())!;
      expect(heading.y - (bar.y + bar.height)).toBe(12);
      expect(
        await page
          .locator('.dashboard-main > div')
          .first()
          .evaluate((el) => getComputedStyle(el).display),
      ).toBe('none');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    if (width === 390)
      await page.screenshot({ path: info.outputPath('mobile-spacing.png'), fullPage: true });
  });
}
