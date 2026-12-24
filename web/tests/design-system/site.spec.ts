import { test, expect } from '@playwright/test';
import { PUBLIC_PAGES } from '../../lib/site/routes';
for (const width of [1440, 768, 390, 320]) {
  test(`public site pages render without overflow at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.context().addCookies([
      {
        name: 'dine_cookie_preferences',
        value: 'necessary-v1',
        domain: '127.0.0.1',
        path: '/',
      },
    ]);
    for (const slug of Object.keys(PUBLIC_PAGES)) {
      await page.goto(`/?site=${slug}`);
      await expect(page.locator('main h1')).toHaveCount(1);
      await expect(page.locator('main h1')).toBeVisible();
      await expect(page.locator('footer')).toHaveCount(1);
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        slug,
      ).toBe(true);
      if (['features', 'pricing', 'contact'].includes(slug))
        await page.screenshot({
          path: testInfo.outputPath(`${slug}-${width}.png`),
          fullPage: true,
        });
    }
  });
}
test('mobile site navigation exposes real public destinations', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto('/?site=features');
  await page.getByRole('banner').getByRole('button', { name: 'Menü', exact: true }).click();
  const menu = page.getByRole('menu', { name: 'Menü', exact: true });
  await expect(menu.getByRole('menuitem', { name: 'Fiyatlar', exact: true })).toBeVisible();
  await menu.getByRole('menuitem', { name: 'Fiyatlar', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-demo-navigation', '/dine/pricing');
  await expect(menu).not.toBeVisible();
});
test('help search filters content and reports an empty result', async ({ page }) => {
  await page.goto('/?site=help');
  await page.getByLabel('Nasıl yardımcı olabiliriz?').fill('QR');
  await expect(page.locator('main details')).toHaveCount(2);
  await page.getByLabel('Nasıl yardımcı olabiliriz?').fill('zzzzzz');
  await expect(page.getByRole('status')).toContainText('0 rehber');
  await expect(
    page.getByText('Aradığınız konuda bir rehber bulamadık.', { exact: false }),
  ).toBeVisible();
});
test('template filters preserve actual catalog tiers without legacy enrollment', async ({
  page,
}) => {
  await page.goto('/?site=templates');
  await expect(page.getByTestId('public-template')).toHaveCount(9);
  await page.getByRole('button', { name: 'Premium', exact: true }).click();
  await expect(page.getByTestId('public-template')).toHaveCount(3);
  await page.getByRole('button', { name: 'Ücretsiz', exact: true }).click();
  await expect(page.getByTestId('public-template')).toHaveCount(6);
});
test('cookie preferences persist without enabling trackers or clearing sessions', async ({
  page,
}) => {
  await page.goto('/dine/cookies');
  await page
    .context()
    .addCookies([{ name: 'test-session', value: 'preserve', domain: '127.0.0.1', path: '/' }]);
  await expect(page.getByRole('switch', { name: 'Zorunlu depolama her zaman açık' })).toBeChecked();
  await expect(page.getByRole('switch', { name: 'Analitik kullanılmıyor' })).not.toBeChecked();
  await expect(page.getByRole('switch', { name: 'Analitik kullanılmıyor' })).toBeDisabled();
  await page.getByRole('button', { name: 'Tercihlerimi kaydet' }).click();
  await expect(page.getByRole('status')).toContainText('180 gün');
  await page.reload();
  await expect(page.getByRole('complementary', { name: 'Çerez bilgilendirmesi' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Bildirim tercihini temizle' }).click();
  await expect(page.getByRole('complementary', { name: 'Çerez bilgilendirmesi' })).toBeVisible();
  expect((await page.context().cookies()).find((item) => item.name === 'test-session')?.value).toBe(
    'preserve',
  );
});

test('contact form preserves native validation and requires a challenge before submission', async ({
  page,
}) => {
  await page.goto('/?site=contact');
  const form = page.locator('main form');
  expect(await form.evaluate((el: HTMLFormElement) => el.checkValidity())).toBe(false);
  await page.getByLabel('Adınız', { exact: true }).fill('Test Ziyaretçi');
  await page.getByLabel('E-posta adresiniz').fill('test@example.test');
  await page.getByLabel('Mesajınız').fill('Dine kurulumu hakkında bilgi almak istiyorum.');
  expect(await form.evaluate((el: HTMLFormElement) => el.checkValidity())).toBe(true);
  await expect(page.getByRole('button', { name: 'Mesajı gönder' })).toBeDisabled();
  await expect(form).toContainText('güvenli şekilde kaydedilir');
});

test('public call to action keeps the shared light button foreground', async ({ page }) => {
  await page.goto('/?site=features');
  const cta = page.getByRole('link', { name: 'İlk menümü oluştur', exact: true });
  await expect(cta).toHaveCSS('color', 'rgb(0, 0, 0)');
});

for (const width of [390, 1440]) {
  test(`navbar stays at the viewport top after scrolling at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/?site=features');
    const header = page.getByRole('banner');
    const height = (await header.boundingBox())!.height;
    await page.evaluate(() => window.scrollTo(0, 700));
    await expect.poll(async () => (await header.boundingBox())!.y).toBe(0);
    expect((await header.boundingBox())!.height).toBe(height);
    if (width === 390) {
      const trigger = header.getByRole('button', { name: 'Menü', exact: true });
      const triggerBox = (await trigger.boundingBox())!;
      await page.mouse.click(
        triggerBox.x + triggerBox.width / 2,
        triggerBox.y + triggerBox.height / 2,
      );
      const menu = page.getByRole('menu', { name: 'Menü', exact: true });
      await expect(menu.getByRole('menuitem', { name: 'Özellikler', exact: true })).toBeVisible();
      expect((await menu.boundingBox())!.y).toBeGreaterThanOrEqual(
        triggerBox.y + triggerBox.height,
      );
      expect((await header.boundingBox())!.y).toBe(0);
    }
  });
}
