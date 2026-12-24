import { test, expect } from '@playwright/test';

for (const width of [1440, 768, 390, 320]) {
  test(`membership layout and renewal consent at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    const artwork = page.waitForResponse((response) =>
      response.url().endsWith('/images/billing/dine-pro-background.webp'),
    );
    await page.goto('/?membership=monthly');
    expect((await artwork).status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Üyelik ayarları ve detayları',
    );
    await expect(page.getByRole('heading', { name: 'Dine Pro', exact: true })).toBeVisible();
    await expect(page.getByText('17 Kasım 2026', { exact: true })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Yıllık üyeliğe geç' })).toHaveAttribute(
      'href',
      '/dine/dashboard/membership?plan=annual',
    );
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await page.getByRole('button', { name: 'Yenileme tercihleri', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Yenileme tercihleri' })).toBeVisible();
    const cancel = page.getByRole('button', { name: 'Otomatik yenilemeyi kapat' });
    await expect(cancel).toBeDisabled();
    await page.getByRole('checkbox').focus();
    await page.keyboard.press('Space');
    await expect(cancel).toBeEnabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: testInfo.outputPath(`membership-${width}.png`), fullPage: true });
  });
}

test('billing navigation stays in Dine and renewal errors remain visible', async ({ page }) => {
  await page.goto('/?membership=monthly');
  await expect(page.getByRole('link', { name: 'Ödeme ve faturaları yönet' })).toHaveAttribute(
    'href',
    '/dine/dashboard/settings/billing',
  );
  await page.getByRole('button', { name: 'Yenileme tercihleri', exact: true }).click();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Otomatik yenilemeyi kapat' }).click();
  await expect(page.getByRole('alert').last()).toContainText('Yenileme tercihiniz güncellenemedi.');
});

test('free, annual, cancellation, payment warning and pending states', async ({ page }) => {
  await page.goto('/?membership=free');
  await expect(page.getByRole('heading', { name: 'Dine Free', exact: true })).toBeVisible();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Ödeme ve faturaları yönet' })).toHaveCount(1);
  await page.goto('/?membership=annual');
  await expect(page.getByRole('link', { name: 'Yıllık üyeliğe geç' })).toHaveCount(0);
  await page.goto('/?membership=canceled');
  await expect(page.getByText('Otomatik yenileme kapalı', { exact: true })).toBeVisible();
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await page.goto('/?membership=past_due');
  await expect(page.getByText('Ödeme bekleniyor', { exact: true })).toBeVisible();
  await page.goto('/?membership=pending');
  await expect(page.getByRole('status')).toContainText('Yeniden ödeme başlatmayın.');
  await page.goto('/?membership=monthly&locale=en');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Membership settings and details',
  );
});

test('renewal dialog closes with Escape and restores focus to its header action', async ({
  page,
}) => {
  await page.goto('/?membership=monthly');
  const trigger = page.getByRole('button', { name: 'Yenileme tercihleri', exact: true });
  const planLink = page.getByRole('link', { name: 'Planları ve kullanımı incele', exact: true });
  const a = await trigger.boundingBox(),
    b = await planLink.boundingBox();
  expect(a!.x + a!.width).toBeLessThanOrEqual(b!.x);
  await trigger.click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await trigger.click();
  await page.getByRole('button', { name: 'Kapat', exact: true }).click();
  await expect(trigger).toBeFocused();
  await page.goto('/?membership=free');
  await expect(page.getByRole('button', { name: 'Yenileme tercihleri', exact: true })).toHaveCount(
    0,
  );
});

test('renewal failure is a dismissible toast above the open dialog', async ({ page }) => {
  await page.goto('/?membership=monthly');
  await page.getByRole('button', { name: 'Yenileme tercihleri', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Yenileme tercihleri' });
  await dialog.getByRole('checkbox').check();
  await dialog.getByRole('button', { name: 'Otomatik yenilemeyi kapat' }).click();
  const toast = page.locator('.ui-toast');
  await expect(toast).toContainText('Yenileme tercihiniz güncellenemedi.');
  expect(await toast.evaluate((el) => el.matches(':popover-open'))).toBe(true);
  await expect(dialog.locator('[class*=controls]').getByRole('alert')).toHaveCount(0);
  await toast.getByRole('button', { name: 'Bildirimi kapat' }).click();
  await expect(toast).toHaveCount(0);
  await expect(dialog).toBeVisible();
});
