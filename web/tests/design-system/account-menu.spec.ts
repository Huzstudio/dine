import { expect, test } from '@playwright/test';
for (const width of [390, 1440]) {
  test(`profile menu supports keyboard navigation and account actions at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/?account=1');
    const label = width < 900 ? 'Menü' : 'Hesap menüsü';
    const trigger = page.getByRole('button', { name: label, exact: true });
    await expect(trigger.locator('img, .app-logo')).toHaveCount(0);
    await expect(trigger).toHaveCSS('height', '40px');
    await expect(trigger.locator('.ui-icon')).toHaveCSS('width', '20px');
    await expect(trigger.locator('.ui-icon')).toHaveCSS('height', '20px');
    await expect(trigger.locator('.ui-icon')).toHaveCSS('rotate', '90deg');
    expect(await trigger.locator('.ui-icon').getAttribute('style')).toContain(
      'Interface_essential_Menu-1_Outlined',
    );
    await trigger.focus();
    await page.keyboard.press('ArrowDown');
    const menu = page.getByRole('menu', { name: label, exact: true });
    await expect(menu).toBeVisible();
    await expect(
      menu.getByRole('menuitem', { name: width < 900 ? 'Özellikler' : 'Kontrol paneli' }),
    ).toBeFocused();
    const logout = menu.getByRole('menuitem', { name: 'Çıkış yap' });
    await expect(logout).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
    await expect(logout).toHaveCSS(
      'color',
      await menu
        .getByRole('menuitem', { name: 'Kontrol paneli' })
        .evaluate((el) => getComputedStyle(el).color),
    );
    await page.keyboard.press('End');
    await expect(menu.getByRole('menuitem', { name: 'Çıkış yap' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(menu).not.toBeVisible();
    await expect(trigger).toBeFocused();
    for (const [label, path] of [
      ['Kontrol paneli', '/dine/dashboard'],
      ['Menülerim', '/dine/dashboard/menu'],
      ['Hesap ayarları', '/dine/dashboard/settings/account'],
      ['Yardım merkezi', '/dine/help'],
    ]) {
      await trigger.click();
      await menu.getByRole('menuitem', { name: label, exact: true }).click();
      await expect(page.locator('html')).toHaveAttribute('data-demo-navigation', path);
      await expect(menu).not.toBeVisible();
    }
    await trigger.click();
    await menu.getByRole('menuitem', { name: 'Çıkış yap' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-demo-logout', 'true');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}
test('profile menu reports a failed sign-out and remains usable', async ({ page }) => {
  await page.goto('/?account=1&logout-error=1');
  const trigger = page.getByRole('button', { name: 'Hesap menüsü', exact: true });
  await trigger.click();
  await page.getByRole('menuitem', { name: 'Çıkış yap' }).click();
  await expect(page.getByRole('alert')).toContainText('Çıkış yapılamadı. Lütfen tekrar deneyin.');
  await expect(trigger).toBeEnabled();
  await trigger.click();
  await page.mouse.click(5, 850);
  await expect(page.getByRole('menu')).not.toBeVisible();
});

for (const width of [320, 390, 768]) {
  for (const signedIn of [false, true]) {
    test(`one flat mobile navbar menu at ${width}px, signed in: ${signedIn}`, async ({
      page,
    }, info) => {
      await page.setViewportSize({ width, height: 568 });
      await page.goto(signedIn ? '/?account=1' : '/?site=features');
      const trigger = page.getByRole('banner').getByRole('button', { name: 'Menü', exact: true });
      await expect(trigger).toHaveText('');
      await expect(trigger.locator('.ui-icon')).toHaveCount(1);
      await expect(trigger.locator('.ui-icon')).toHaveCSS('rotate', '90deg');
      expect(await trigger.locator('.ui-icon').getAttribute('style')).toContain(
        'Interface_essential_Menu-1_Outlined',
      );
      await trigger.click();
      const menu = page.getByRole('menu', { name: 'Menü', exact: true });
      await expect(menu).toBeVisible();
      await expect(page.getByRole('menu')).toHaveCount(1);
      await expect(menu.locator('[aria-haspopup]')).toHaveCount(0);
      await expect(menu.getByRole('menuitem')).toHaveText([
        'Özellikler',
        'Nasıl çalışır?',
        'Tasarımlar',
        'Fiyatlar',
        'İletişim',
        ...(signedIn
          ? ['Kontrol paneli', 'Menülerim', 'Hesap ayarları', 'Yardım merkezi', 'Çıkış yap']
          : ['Yardım merkezi', 'Giriş yap', 'Ücretsiz başla']),
      ]);
      await expect(menu).toHaveCSS('border-radius', '12px');
      const box = await menu.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(16);
      expect(box!.y + box!.height).toBeLessThanOrEqual(552);
      await page.keyboard.press('End');
      await expect(menu.getByRole('menuitem').last()).toBeFocused();
      await page.screenshot({ path: info.outputPath(`mobile-navbar-${width}-${signedIn}.png`) });
      await page.keyboard.press('Escape');
      await expect(trigger).toBeFocused();
      await trigger.click();
      await page.mouse.click(5, 560);
      await expect(menu).not.toBeVisible();
    });
  }
}
