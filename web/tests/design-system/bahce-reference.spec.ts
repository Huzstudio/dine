import { test, expect, type Page } from '@playwright/test';

async function jump(page: Page, y: number) {
  await page.evaluate(async (y) => {
    scrollTo({ top: y, behavior: 'instant' });
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  }, y);
}
for (const width of [320, 390, 768, 1440]) {
  test(`Bahçe wraps category headings without duplicate titles at ${width}px`, async ({
    page,
    context,
  }, info) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?catalog=bahce-reference');
    await page.evaluate(() => document.fonts.ready);
    // The cover geometry still follows the supplied HTML. Sticky/category behavior
    // intentionally follows the user's later wrapping and single-heading request.
    const reference = await context.newPage();
    await reference.setViewportSize({ width, height: 1000 });
    await reference.goto('/bahce-reference.html');
    await reference.evaluate(() => document.fonts.ready);
    for (const [actual, expected] of [
      ['.bahce-cover', '.cover'],
      ['.bahce-cover-inner', '.cover-card'],
      ['.bahce-cover-logo', '.cover-logo'],
    ]) {
      const a = (await page.locator(actual).boundingBox())!;
      const b = (await reference.locator(expected).boundingBox())!;
      for (const key of ['x', 'y', 'width', 'height'] as const)
        expect(Math.abs(a[key] - b[key])).toBeLessThan(1);
    }
    await reference.close();
    await expect(page.locator('.bahce-product-list .public-product-card')).toHaveCount(123);
    await expect(page.locator('.bahce-addons')).toHaveCount(3);
    await expect(page.locator('.bahce-language')).toBeEmpty();
    const category = page.locator('.bahce-category').nth(3);
    const heading = category.getByRole('heading', {
      name: 'ÖZEL ALKOLSÜZ KOKTEYLLER',
      exact: true,
    });
    const header = category.locator('.bahce-sticky-heading');
    await expect(heading).toHaveCount(1);
    await expect(category.locator('.bahce-category-inner h3')).toHaveCount(0);
    const y = await category.evaluate((el) => el.getBoundingClientRect().top + scrollY);
    await jump(page, y);
    await expect
      .poll(() => header.evaluate((el) => Math.abs(el.getBoundingClientRect().top)))
      .toBeLessThan(1);
    const dimensions = await heading.evaluate((el) => ({
      h: el.clientHeight,
      line: parseFloat(getComputedStyle(el).lineHeight),
      w: el.clientWidth,
      sw: el.scrollWidth,
    }));
    expect(dimensions.h).toBeGreaterThan(dimensions.line * 1.5);
    expect(dimensions.sw).toBeLessThanOrEqual(dimensions.w + 1);
    const headingBox = (await heading.boundingBox())!;
    const brandBox = (await header.locator('small').boundingBox())!;
    expect(headingBox.x + headingBox.width).toBeLessThan(brandBox.x);
    await page.screenshot({
      path: info.outputPath(`category-start-${width}.png`),
      animations: 'disabled',
    });
    await jump(page, y + 250);
    await expect
      .poll(() => header.evaluate((el) => Math.abs(el.getBoundingClientRect().top)))
      .toBeLessThan(1);
    await expect(page.locator('.public-menu-page')).toHaveAttribute('data-bahce-tone', 'paper');
    await page.screenshot({
      path: info.outputPath(`sticky-heading-${width}.png`),
      animations: 'disabled',
    });
    const next = page.locator('.bahce-category').nth(4);
    await jump(page, await next.evaluate((el) => el.getBoundingClientRect().top + scrollY));
    await expect
      .poll(() =>
        next
          .locator('.bahce-sticky-heading')
          .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
      )
      .toBeLessThan(1);
    await expect(page.locator('.public-menu-page')).toHaveAttribute('data-bahce-tone', 'ink');
    await jump(page, await page.evaluate(() => document.body.scrollHeight));
    await expect(header).not.toBeInViewport();
    await expect(page.getByRole('button', { name: 'Başa dön' })).toBeVisible();
    await page.getByRole('button', { name: 'Başa dön' }).click();
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await expect(page.locator('.public-menu-page')).toHaveAttribute('data-bahce-tone', 'ink');
  });
}

test('desktop scrolling performs no JavaScript layout measurements', async ({ page }, info) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/?catalog=bahce-reference');
  await page.evaluate(() => document.fonts.ready);
  await jump(page, 0);
  const reads = await page.evaluate(async () => {
    let bounds = 0,
      styles = 0;
    const originalBounds = Element.prototype.getBoundingClientRect;
    const originalStyle = window.getComputedStyle;
    Element.prototype.getBoundingClientRect = function () {
      bounds++;
      return originalBounds.call(this);
    };
    window.getComputedStyle = (...args) => {
      styles++;
      return originalStyle(...args);
    };
    try {
      for (let i = 0; i < 120; i++) {
        // Exercise both directions and cross every category, including contact.
        const step = i < 60 ? i : 119 - i;
        scrollTo({ top: 1000 + step * 280, behavior: 'instant' });
        await new Promise(requestAnimationFrame);
      }
      return { bounds, styles };
    } finally {
      Element.prototype.getBoundingClientRect = originalBounds;
      window.getComputedStyle = originalStyle;
    }
  });
  await info.attach('scroll-layout-reads', {
    body: JSON.stringify(reads),
    contentType: 'application/json',
  });
  expect(reads).toEqual({ bounds: 0, styles: 0 });
  for (const image of await page
    .locator('.bahce-category')
    .first()
    .evaluate((el) => [getComputedStyle(el, '::after').backgroundImage]))
    expect(image).not.toContain('svg');
});
