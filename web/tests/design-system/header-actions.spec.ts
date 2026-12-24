import { test, expect } from '@playwright/test';
for (const width of [320, 390, 600, 768, 1440]) {
  test(`mobile heading actions and inline menu filters at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?interactions=headers');
    const menus = page.getByTestId('menus-header'),
      menu = page.getByTestId('menu-header'),
      category = page.getByTestId('category-header');
    const actions = [
      menus.getByRole('button', { name: 'Yeni menü', exact: true }),
      menu.getByRole('button', { name: 'İşlemler', exact: true }),
      category.getByRole('button', { name: 'Sıcak Kahveler düzenle' }),
      category.getByRole('button', { name: 'Sıcak Kahveler sil' }),
    ];
    for (const action of actions) {
      await expect(action).toBeVisible();
      await expect(action.locator('.ui-icon').first()).toBeVisible({
        visible: width <= 600 || action === actions[0],
      });
    }
    if (width <= 600) {
      for (const section of [menus, menu, category]) {
        const heading = (await section.getByRole('heading', { level: 1 }).boundingBox())!;
        const action = (await section.locator('header button:visible').last().boundingBox())!;
        const header = (await section.locator('header').boundingBox())!;
        expect(action.y).toBe(heading.y);
        expect(action.x + action.width).toBeCloseTo(header.x + header.width, 0);
      }
      for (const action of actions) expect((await action.boundingBox())!.width).toBe(40);
      const search = (await menus.locator('.ui-input-shell').boundingBox())!;
      const status = (await menus.getByRole('combobox').boundingBox())!;
      expect(search.y).toBe(status.y);
      expect(status.width).toBe(148);
    }
    await menu.getByRole('button', { name: 'İşlemler', exact: true }).click();
    await expect(page.getByRole('menu', { name: 'İşlemler', exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await actions[0].click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await actions[2].click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await actions[3].click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    if (width === 390)
      await page.screenshot({ path: info.outputPath('mobile-headers.png'), fullPage: true });
  });
}

for (const width of [320, 1440]) {
  test(`appearance publishes the current menu without leaving the page at ${width}px`, async ({
    page,
  }) => {
    const menuId = '00000000-0000-4000-8000-000000000099';
    await page.setViewportSize({ width, height: 1000 });
    await page.addInitScript((menuId) => {
      history.replaceState(
        null,
        '',
        `/dine/dashboard/menu/${menuId}/experience?interactions=headers&appearance`,
      );
    }, menuId);
    await page.goto('/?interactions=headers&appearance');
    const trigger = page.getByRole('button', { name: 'Güncellemeleri yayınla', exact: true });
    await expect(trigger).toBeVisible();
    await trigger.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('combobox', { name: 'Yayınlanacak menü' })).toHaveText(
      "MMO'S Menü",
    );
    await expect(dialog.getByRole('link', { name: 'Önizle', exact: true })).toHaveAttribute(
      'href',
      `/dine/preview/menu/${menuId}`,
    );
    await dialog.getByRole('button', { name: 'Güncellemeleri yayınla', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute(
      'data-fixture-publication',
      JSON.stringify({
        menu_id: menuId,
        operation: 'publish',
        source_token: 'a'.repeat(32),
        revision: '1',
        confirmed: 'yes',
      }),
    );
    await expect(
      dialog.getByRole('button', { name: 'Güncellemeleri yayınla', exact: true }),
    ).toBeDisabled();
    await expect(page).toHaveURL(new RegExp(`/menu/${menuId}/experience`));
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });
}
