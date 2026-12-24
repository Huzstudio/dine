import { test, expect } from '@playwright/test';
for (const width of [1440, 1024, 768, 390, 320]) {
  test(`Dine billing, invoices and card action at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?billing=paid');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Ödeme ve faturalar');
    await expect(page.getByRole('heading', { name: 'Ödeme geçmişi', exact: true })).toBeVisible();
    await expect(page.getByText('4242', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Planı yönet' })).toHaveAttribute(
      'href',
      '/dine/dashboard/settings/membership',
    );
    await expect(page.getByRole('button', { name: 'Kartı güncelle' })).toBeVisible();
    await expect(
      page.getByRole('button', { name: 'DINE-2026-0001 faturasını indir' }),
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: testInfo.outputPath(`billing-${width}.png`), fullPage: true });
  });
}
test('card form errors stay in Dine and remain readable', async ({ page }) => {
  await page.goto('/?billing=paid');
  await page.getByRole('button', { name: 'Kartı güncelle' }).click();
  await expect(page.getByRole('alert')).toContainText('Kart formu açılamadı. Tekrar deneyin.');
  await expect(page).toHaveURL(/billing=paid/);
});
test('invoice errors stay on Dine with an available retry', async ({ page }) => {
  await page.goto('/?billing=paid');
  const invoice = page.getByRole('button', { name: 'DINE-2026-0001 faturasını indir' });
  await invoice.click();
  await expect(page.getByRole('alert')).toContainText('birkaç saniye sonra tekrar deneyin');
  await expect(invoice).toBeEnabled();
  await expect(page).toHaveURL(/billing=paid/);
});
test('empty, failed, refund, pending and loading states have real actions and clear labels', async ({
  page,
}) => {
  await page.goto('/?billing=free');
  await expect(page.getByText('İlk faturanız burada görünecek.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Kartı güncelle' })).toHaveCount(0);
  await page.goto('/?billing=error');
  await expect(page.getByRole('alert')).toContainText('Ödeme bilgilerine şu anda ulaşılamıyor.');
  await expect(page.getByRole('link', { name: 'Tekrar dene' })).toHaveAttribute(
    'href',
    '/dine/dashboard/settings/billing',
  );
  await page.goto('/?billing=refund');
  await expect(page.getByText('Kısmi iade', { exact: true })).toBeVisible();
  await page.goto('/?billing=annual');
  await expect(page.getByRole('status')).toContainText('Yıllık planınız');
  await page.goto('/?billing=canceled');
  await expect(page.getByText('Erişim bitişi', { exact: false })).toBeVisible();
  await page.goto('/?billing=past_due');
  await expect(page.getByRole('status')).toContainText('kartınızı güncelleyin');
  await page.goto('/?billing=loading');
  await expect(page.getByRole('main')).toHaveAttribute('aria-busy', 'true');
});
test('pagination uses local URLs and English labels translate', async ({ page }) => {
  await page.goto('/?billing=pagination');
  await expect(page.getByRole('link', { name: 'Sonraki', exact: true })).toHaveAttribute(
    'href',
    '/dine/dashboard/settings/billing?page=2',
  );
  await page.goto('/?billing=paid&locale=en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Payments and invoices');
  await expect(page.getByText('Payment history', { exact: true })).toBeVisible();
});

test('preparing invoices stay busy then download locally without a second generation', async ({
  page,
}) => {
  await page.route('**/dine/dashboard/settings/billing/invoices/fixture', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/pdf',
      headers: { 'Content-Disposition': 'attachment; filename="Dine-fixture.pdf"' },
      body: '%PDF-1.4 fixture',
    }),
  );
  await page.goto('/?billing=preparing');
  const button = page.getByRole('button', { name: 'DINE-2026-0001 faturasını indir' });
  const downloading = page.waitForEvent('download');
  await button.click();
  await expect(button).toBeDisabled();
  await expect(page.getByRole('status')).toHaveText('Fatura hazırlanıyor...');
  const file = await downloading;
  expect(file.suggestedFilename()).toBe('Dine-fixture.pdf');
  expect(await page.locator('html').getAttribute('data-invoice-generations')).toBe('1');
  await expect(page).toHaveURL(/billing=preparing/);
});

for (const width of [1440, 390, 320]) {
  test(`missing invoice details can be completed inside Dine at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('**/dine/dashboard/settings/billing/invoices/fixture', (route) =>
      route.fulfill({
        contentType: 'application/pdf',
        headers: { 'Content-Disposition': 'attachment; filename="Dine-fixture.pdf"' },
        body: '%PDF-1.4 fixture',
      }),
    );
    await page.goto('/?billing=paid&invoiceDetails=1');
    const trigger = page.getByRole('button', { name: 'DINE-2026-0001 faturasını indir' });
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: 'Fatura bilgilerini tamamlayın' });
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await trigger.click();
    await dialog.getByLabel('Ad soyad veya şirket unvanı').fill('Test Customer');
    await dialog.getByLabel('Fatura adresi').fill('Fixture address');
    await dialog.getByLabel('Şehir').fill('Istanbul');
    await dialog.getByLabel('Posta kodu').fill('34000');
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`invoice-details-${width}.png`) });
    const download = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Kaydet ve faturayı indir' }).click();
    expect((await download).suggestedFilename()).toBe('Dine-fixture.pdf');
    await expect(dialog).not.toBeVisible();
    await expect(page).toHaveURL(/billing=paid/);
  });
}
