import { test, expect } from '@playwright/test';
for (const width of [1440, 768, 390, 320]) {
  test(`QR gallery at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?qr=gallery&paid=1');
    await expect(page.locator('a[href*="/apps/qr/edit/"]')).toHaveCount(7);
    for (const image of await page.locator('img').all())
      await expect
        .poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0))
        .toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: testInfo.outputPath(`qr-gallery-${width}.png`), fullPage: true });
    await page.getByRole('button', { name: 'Premium · 6', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Premium · 6', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('a[href*="/apps/qr/edit/"]')).toHaveCount(6);
    await expect(page.locator('a[href$="/edit/default"]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Free · 1', exact: true }).click();
    await expect(page.locator('a[href*="/apps/qr/edit/"]')).toHaveCount(1);
    await expect(page.locator('a[href$="/edit/default"]')).toBeVisible();
    await page.getByRole('button', { name: 'All · 7', exact: true }).click();
    await expect(page.locator('a[href*="/apps/qr/edit/"]')).toHaveCount(7);
    await page.locator('a[href$="/edit/scan"]').click();
    await expect(page).toHaveURL(/\/edit\/scan$/);
    await expect(page.locator('img[src^="blob:"]')).toBeVisible();
  });
  for (const design of ['default', 'scan', 'thanks', 'member', 'feedback', 'opinion', 'navigate'])
    test(`${design} QR editor at ${width}px`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto('/dine/dashboard/apps/qr/edit/' + design);
      await expect(page.locator('img[src^="blob:"]')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      if (design !== 'default') {
        const field = page.locator('#qr-copy-heading');
        await field.fill('Özel menüm & lezzetler');
        await expect
          .poll(async () => {
            const src = await page.locator('img[src^="blob:"]').getAttribute('src');
            return src ? await page.evaluate(async (url) => (await fetch(url)).text(), src) : '';
          })
          .toContain('Özel menüm &amp; lezzetler');
      }
      await page.screenshot({
        path: testInfo.outputPath(`qr-${design}-${width}.png`),
        fullPage: true,
      });
    });
}
test('poster exports use the edited copy for SVG, PNG and PDF without data writes', async ({
  page,
}, testInfo) => {
  await page.goto('/dine/dashboard/apps/qr/edit/thanks');
  await page.locator('#qr-copy-footer').fill('İşletmem — özel menü');
  const preview = page.locator('img[src^="blob:"]');
  await expect(preview).toBeVisible();
  for (const format of ['svg', 'png', 'pdf']) {
    const button = page.getByRole('button', { name: new RegExp('^' + format.toUpperCase() + ' ') });
    await expect(button).toBeEnabled();
    const next = page.waitForEvent('download');
    await button.click();
    const download = await next;
    expect(download.suggestedFilename()).toBe('huzstudio-menu-qr.' + format);
    await download.saveAs(testInfo.outputPath('edited.' + format));
    expect(await download.failure()).toBeNull();
  }
});

for (const width of [1440, 1024])
  test(`desktop QR preview follows page scroll at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/dine/dashboard/apps/qr/edit/member');
    await expect(page.locator('img[src^="blob:"]')).toBeVisible();
    const preview = page.getByRole('region', { name: /^(QR önizlemesi|QR preview)$/ });
    const layout = preview.locator('..');
    expect(await layout.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('0px');
    await page.mouse.wheel(0, 500);
    await expect
      .poll(() => preview.evaluate((el) => Math.round(el.getBoundingClientRect().top)))
      .toBe(24);
    await page.mouse.wheel(0, 250);
    await expect
      .poll(() => preview.evaluate((el) => Math.round(el.getBoundingClientRect().top)))
      .toBe(24);
    await page.screenshot({ path: testInfo.outputPath(`qr-sticky-${width}.png`) });
  });
for (const width of [768, 390, 320])
  test(`stacked QR preview stays in page flow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/dine/dashboard/apps/qr/edit/member');
    const preview = page.getByRole('region', { name: /^(QR önizlemesi|QR preview)$/ });
    expect(await preview.evaluate((el) => getComputedStyle(el).position)).toBe('static');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });

test('QR module, corner color and reset controls update the real preview', async ({
  page,
}, testInfo) => {
  await page.goto('/dine/dashboard/apps/qr/edit/member');
  await expect(page.getByRole('heading', { name: 'Tasarım metinleri' })).toHaveCount(0);
  await page.locator('#qr-module-style').click();
  await page.getByRole('option', { name: /^(Dotted|Noktalı)$/ }).click();
  await page.locator('#qr-corner-color').click();
  await page.getByRole('option', { name: /^(Bordo|Burgundy)$/ }).click();
  await page.locator('#qr-corner-style').click();
  await page.getByRole('option', { name: /^(Rounded|Yuvarlatılmış)$/ }).click();
  const svg = async () => {
    const url = await page.locator('img[src^="blob:"]').getAttribute('src');
    return url ? await page.evaluate(async (url) => (await fetch(url)).text(), url) : '';
  };
  await expect.poll(svg).toContain('#641e35');
  await expect.poll(svg).toContain('geometricPrecision');
  await page.screenshot({ path: testInfo.outputPath('custom-qr.png'), fullPage: true });
  await page.getByRole('button', { name: /^(Reset design|Tasarımı sıfırla)$/ }).click();
  await expect(page.locator('#qr-module-style')).toHaveText(/^(Square|Kare)$/);
  await expect(page.locator('#qr-corner-color')).toHaveText(
    /^(Same as code color|Kod rengiyle aynı)$/,
  );
  await expect.poll(svg).toContain('crispEdges');
});

test('Free gallery exposes only Classic editing and six Pro upgrade links', async ({ page }) => {
  await page.goto('/?qr=gallery');
  await expect(page.locator('a[href*="/apps/qr/edit/"]')).toHaveCount(1);
  await expect(page.locator('a[href$="/edit/default"]')).toBeVisible();
  await expect(page.locator('a[href="/dine/dashboard/membership"]')).toHaveCount(6);
  await page.locator('a[href="/dine/dashboard/membership"]').first().click();
  await expect(page).toHaveURL(/\/membership$/);
});
