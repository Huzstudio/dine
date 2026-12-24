import { test, expect } from '@playwright/test';
for (const width of [1440, 390, 320]) {
  test(`Polar checkout consent, price selection and errors at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?checkout=monthly');
    await expect(page.getByText('$10.00', { exact: true })).toBeVisible();
    const submit = page.getByRole('button', { name: "Dine Pro'ya geç" });
    await expect(submit).toBeDisabled();
    const monthly = page.getByRole('button', { name: 'Monthly membership', exact: true });
    await expect(monthly).toHaveCSS('box-shadow', 'none');
    const consent = page.getByRole('checkbox');
    expect((await consent.boundingBox())!.y).toBeGreaterThan((await submit.boundingBox())!.y);
    await expect(consent.locator('..')).toHaveCSS('font-size', '12px');
    for (const name of ['Kullanım koşulları', 'İade ve iptal politikası', 'Gizlilik']) {
      await expect(page.getByRole('link', { name, exact: true })).toHaveCSS(
        'text-decoration-line',
        'none',
      );
    }
    await page.getByRole('button', { name: 'Annual membership', exact: true }).click();
    await expect(page.getByText('$100.00', { exact: true })).toBeVisible();
    const annual = page.getByRole('button', { name: 'Annual membership', exact: true });
    await expect(annual).toHaveCSS('box-shadow', 'none');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Shift+Tab');
    await expect(annual).toBeFocused();
    await expect(annual).toHaveCSS('outline-style', 'solid');
    await page.getByRole('checkbox').check();
    await expect(submit).toBeEnabled();
    await submit.click();
    await expect(page.getByRole('alert')).toContainText('Ödeme başlatılamadı.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}

test('blocked iframe offers retry and a way back, and forged messages cannot finish checkout', async ({
  page,
}) => {
  await page.clock.install();
  let frames = 0;
  await page.route('https://sandbox.polar.sh/checkout/dine-fixture**', (route) => {
    frames++;
    return route.fulfill({
      contentType: 'text/html',
      body: '<html><body>Blocked fixture: no provider ready signal</body></html>',
    });
  });
  await page.goto('/?checkout=embed');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: "Dine Pro'ya geç" }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.evaluate(() =>
    window.dispatchEvent(
      new MessageEvent('message', {
        origin: 'https://sandbox.polar.sh',
        data: { type: 'POLAR_CHECKOUT', event: 'success' },
      }),
    ),
  );
  await expect(page.getByText('Güvenli ödemeniz hazırlanıyor')).toBeVisible();
  await page.clock.fastForward(20_100);
  await expect(page.getByRole('alert')).toContainText('Ödeme ekranı yüklenemedi.');
  await page.getByRole('button', { name: 'Tekrar dene', exact: true }).click();
  await expect.poll(() => frames).toBe(2);
  await page.getByRole('button', { name: 'Üyeliğe dön' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: "Dine Pro'ya geç" })).toBeEnabled();
});

test('a pending provider confirmation keeps the payment window open until success', async ({
  page,
}) => {
  await page.route('https://sandbox.polar.sh/checkout/dine-fixture**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<html><body><button id="confirm">Confirm</button><button id="close">Close</button><button id="success">Success</button><script>
      const send = event => parent.postMessage({type:'POLAR_CHECKOUT',event},'*');
      send('loaded');document.getElementById('confirm').onclick=()=>send('confirmed');
      document.getElementById('close').onclick=()=>send('close');document.getElementById('success').onclick=()=>send('success');
    </script></body></html>`,
    }),
  );
  await page.goto('/?checkout=embed');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: "Dine Pro'ya geç" }).click();
  const frame = page.frameLocator('iframe');
  await frame.getByRole('button', { name: 'Confirm', exact: true }).click();
  await page.keyboard.press('Escape');
  await frame.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await frame.getByRole('button', { name: 'Success', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('status')).toContainText('Ödeme sonucu doğrulanıyor.');
});
test('missing Polar catalog disables purchases and surfaces the error', async ({ page }) => {
  await page.goto('/?checkout=error');
  await expect(page.getByRole('alert')).toContainText('Ödeme bilgileri şu anda yüklenemedi.');
  await page.getByRole('checkbox').check();
  await expect(page.getByRole('button', { name: "Dine Pro'ya geç" })).toBeDisabled();
});
test('annual scheduling explains timing and requires explicit consent', async ({ page }) => {
  await page.goto('/?checkout=annual');
  await expect(page.getByText(/şimdi ücret alınmaz/)).toBeVisible();
  await page.getByRole('button', { name: 'Yıllık üyelik teklifini görüntüle' }).click();
  const confirm = page.getByRole('button', { name: 'Onayla ve yıllığa geç' });
  await expect(confirm).toBeDisabled();
  await page.getByRole('checkbox').check();
  await confirm.click();
  await expect(page.getByRole('status')).toContainText(
    'Yıllık plana geçişiniz dönem sonu için planlandı.',
  );
});

for (const width of [1440, 390, 320]) {
  test(`embedded card checkout stays on Dine and can reopen at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.route('https://sandbox.polar.sh/checkout/dine-fixture**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<html><body><h1>Secure card checkout fixture</h1><button id="close">Close</button><button id="pay">Pay</button><script>
        const send = (event) => parent.postMessage({type:'POLAR_CHECKOUT', event, redirect:true, successURL:'https://example.com/untrusted'}, '*');
        send('loaded');
        document.getElementById('close').onclick=()=>send('close');
        document.getElementById('pay').onclick=()=>send('success');
      </script></body></html>`,
      }),
    );
    await page.goto('/?checkout=embed');
    const originalUrl = page.url();
    await page.getByRole('checkbox').check();
    const submit = page.getByRole('button', { name: "Dine Pro'ya geç" });
    await submit.click();
    const iframe = page.locator('iframe');
    await expect(iframe).toBeVisible();
    const frameUrl = new URL((await iframe.getAttribute('src')) ?? '');
    expect(frameUrl.searchParams.get('embed')).toBe('true');
    expect(frameUrl.searchParams.get('embed_origin')).toBe(new URL(originalUrl).origin);
    expect(page.url()).toBe(originalUrl);
    await page.frameLocator('iframe').getByRole('button', { name: 'Close', exact: true }).click();
    await expect(iframe).toHaveCount(0);
    await expect(submit).toBeFocused();
    await expect(submit).toBeEnabled();
    await submit.click();
    await page.frameLocator('iframe').getByRole('button', { name: 'Pay', exact: true }).click();
    await expect(iframe).toHaveCount(0);
    await expect(page.getByRole('status')).toContainText('Ödeme sonucu doğrulanıyor.');
    await expect(submit).toBeDisabled();
    expect(page.url()).toBe(originalUrl);
    await expect(page.locator('html')).toHaveAttribute(
      'data-demo-navigation',
      '/dine/dashboard/membership?checkout=returned',
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}
