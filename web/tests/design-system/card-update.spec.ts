import { test, expect } from '@playwright/test';

for (const width of [1440, 390, 320]) {
  test(`card changes stay on Dine, retry with a fresh session and refresh the saved card at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.route('https://sandbox.polar.sh/embed/payment-method**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<html><body><h1>Secure card update fixture</h1><button id="close">Close</button><button id="confirm">Confirm</button><button id="fail">Fail</button><button id="save">Save card</button><script>
      const send = event => parent.postMessage({type:'POLAR_PAYMENT_METHOD',event,paymentMethodId:'pm_fixture',code:'processing_failed'},'*');
      send('loaded');for(const [id,event] of [['close','close'],['confirm','confirmed'],['fail','error'],['save','success']])document.getElementById(id).onclick=()=>send(event);
      </script></body></html>`,
      }),
    );
    await page.goto('/?billing=card');
    const originalUrl = page.url();
    const button = page.getByRole('button', { name: 'Kartı güncelle' });
    await button.click();
    const dialog = page.getByRole('dialog', { name: 'Kartınızı güvenle güncelleyin' });
    await expect(dialog).toBeVisible();
    const iframe = page.locator('iframe');
    await expect(iframe).toHaveAttribute('data-ready', 'true');
    const url = new URL((await iframe.getAttribute('src')) ?? '');
    expect(url.searchParams.get('set_default')).toBe('true');
    expect(url.searchParams.get('embed_origin')).toBe(new URL(originalUrl).origin);
    await page.evaluate(() =>
      window.dispatchEvent(
        new MessageEvent('message', {
          origin: 'https://sandbox.polar.sh',
          data: { type: 'POLAR_PAYMENT_METHOD', event: 'success' },
        }),
      ),
    );
    await expect(dialog).toBeVisible();
    if (width === 320) await dialog.getByRole('button', { name: 'Kapat', exact: true }).click();
    else
      await page.frameLocator('iframe').getByRole('button', { name: 'Close', exact: true }).click();
    await expect(dialog).toHaveCount(0);
    await expect(button).toBeFocused();
    await button.click();
    await page.frameLocator('iframe').getByRole('button', { name: 'Confirm', exact: true }).click();
    await expect(dialog.getByRole('button', { name: 'Kapat', exact: true })).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeVisible();
    await page.frameLocator('iframe').getByRole('button', { name: 'Fail', exact: true }).click();
    await expect(dialog.getByRole('alert')).toContainText('işlem tamamlanamadı');
    await dialog.getByRole('button', { name: 'Tekrar dene', exact: true }).click();
    await expect(iframe).toHaveAttribute('data-ready', 'true');
    await expect(page.locator('html')).toHaveAttribute('data-card-sessions', '3');
    expect(await iframe.getAttribute('src')).not.toBe(url.href);
    await page
      .frameLocator('iframe')
      .getByRole('button', { name: 'Save card', exact: true })
      .click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('status')).toContainText('Kartınız güncellendi.');
    await expect(page.locator('html')).toHaveAttribute('data-fixture-refreshes', '1');
    expect(page.url()).toBe(originalUrl);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}
