import { test, expect } from '@playwright/test';
for (const template of [
  'editorial',
  'bistro',
  'garden',
  'market',
  'brunch',
  'pastel',
  'columns',
  'ledger',
])
  for (const width of [390, 320, 768, 1440])
    test(`${template} ${width}px`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/?catalog=' + template);
      await expect(page.getByTestId('catalog-menu')).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
        true,
      );
      await expect(page.getByRole('heading', { name: 'COFFEE', exact: true })).toHaveCount(
        template === 'garden' ? 2 : 1,
      );
      await page.screenshot({
        path: testInfo.outputPath(template + '-' + width + '-initial.png'),
        fullPage: true,
        animations: 'disabled',
      });
      if (template === 'editorial')
        expect(
          await page.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily),
        ).toContain('MenuMontserrat');
      if (template === 'bistro')
        expect(
          await page.locator('h1').evaluate((el) => getComputedStyle(el).fontFamily),
        ).toContain('MenuBebasNeue');
      await page.getByRole('button', { name: 'Americano ürün detayını aç' }).first().click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.getByRole('dialog').press('Escape');
      await expect(page.getByRole('dialog')).not.toBeVisible();
      await page.screenshot({
        path: testInfo.outputPath(template + '-' + width + '.png'),
        fullPage: true,
        animations: 'disabled',
      });
    });
for (const paid of [false, true])
  test(`${paid ? 'Paid' : 'Free'} selector temporarily allows only Bahce`, async ({ page }) => {
    await page.goto('/?catalog=picker&paid=' + paid);
    await expect(page.locator('input[name="menu-template"]:disabled')).toHaveCount(9);
    await expect(page.locator('input[name="menu-template"]:enabled')).toHaveCount(1);
    await expect(page.locator('input[value="bahce"]')).toBeEnabled();
    const classic = page.locator('input[value="classic"]');
    await classic.locator('..').locator('strong').click({ force: true });
    await expect(page.locator('output')).toHaveText('editorial');
    await page.locator('input[value="bahce"]').check();
    await expect(page.locator('output')).toHaveText('bahce');
    await page.locator('input[value="bahce"]').focus();
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('input[value="bahce"]')).toBeChecked();
    await expect(page.locator('output')).toHaveText('bahce');
  });

for (const template of ['editorial', 'bistro'])
  test(`${template} supports both image editions`, async ({ page }) => {
    await page.goto('/?catalog=' + template + '&images=true');
    const menu = page.getByTestId('catalog-menu');
    await expect(menu.locator('img')).toHaveCount(18);
    expect(
      await menu
        .locator('img')
        .first()
        .evaluate((el) => ({
          width: getComputedStyle(el).width,
          height: getComputedStyle(el).height,
        })),
    ).toEqual({ width: '40px', height: '40px' });
    await page.goto('/?catalog=' + template + '&images=false');
    await expect(page.getByTestId('catalog-menu').locator('img')).toHaveCount(0);
  });

test('Mixed menus switch from Classic to a paid template without legacy CSS leakage', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/?catalog=browser');
  await page.getByRole('button', { name: 'Premium Editorial', exact: true }).click();
  await expect(page.locator('[data-menu-catalog]')).toBeVisible();
  expect(await page.locator('main').evaluate((el) => getComputedStyle(el).padding)).toBe('0px');
  expect(
    await page
      .getByRole('button', { name: 'Americano ürün detayını aç' })
      .first()
      .evaluate((el) => el.getBoundingClientRect().height),
  ).toBeLessThan(44);
  const select = page.getByRole('combobox', { name: 'Menüler', exact: true });
  await select.press('ArrowDown');
  await select.press('Home');
  await select.press('Enter');
  await expect(page.locator('[data-menu-catalog]')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Legacy Classic' })).toBeVisible();
});

for (const width of [1440, 768, 390, 320])
  test(`template introduction at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    const background = page.waitForResponse((response) =>
      response.url().endsWith('/images/menu/template-banner.webp'),
    );
    await page.goto('/?catalog=picker');
    expect((await background).status()).toBe(200);
    const banner = page.getByRole('region', { name: 'Menünüzün tarzını keşfedin' });
    await expect(banner).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.evaluate(() => document.fonts.ready);
    await banner.screenshot({ path: testInfo.outputPath(`template-banner-${width}.png`) });
  });

test('template filters preserve selection and temporarily disabled designs', async ({
  page,
}, testInfo) => {
  await page.goto('/?catalog=picker');
  await expect(page.locator('input[name="menu-template"]')).toHaveCount(10);
  await page.locator('input[value="bahce"]').check();
  await page.getByRole('button', { name: 'Premium · 3', exact: true }).click();
  await expect(page.locator('input[name="menu-template"]')).toHaveCount(3);
  for (const value of ['editorial', 'bistro', 'garden'])
    await expect(page.locator(`input[value="${value}"]`)).toBeDisabled();
  await expect(page.locator('output')).toHaveText('bahce');
  await page.getByRole('button', { name: 'Free · 7', exact: true }).click();
  await expect(page.locator('input[name="menu-template"]')).toHaveCount(7);
  await expect(page.locator('input[value="bahce"]')).toBeChecked();
  await expect(page.locator('input[value="bahce"]')).toBeEnabled();
  await page.getByRole('button', { name: 'All · 10', exact: true }).click();
  await expect(page.locator('input[name="menu-template"]')).toHaveCount(10);
  await page.screenshot({ path: testInfo.outputPath('template-gallery.png'), fullPage: true });
});

for (const width of [1440, 320])
  test(`template settings dialog at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?catalog=settings');
    const dialog = page.getByRole('dialog');
    await expect(dialog).not.toBeVisible();
    await page.locator('input[value="bahce"]').click();
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole('button', { name: /^(Ayarları kaydet|Save settings)$/ }),
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();
    await page.locator('input[value="bahce"]').click();
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /^(Kapat|Close)$/ }).click();
    await page.locator('input[value="bahce"]').click();
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('heading', { level: 2 })).toContainText('Bahçe');
    await dialog.getByRole('button', { name: /^(Ayarları kaydet|Save settings)$/ }).click();
    await expect(dialog).not.toBeVisible();
    await expect(page.locator('input[value="bahce"]')).toBeChecked();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  });

for (const width of [1440, 320])
  test(`Bahce multi-choice switches at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?catalog=settings');
    await page.locator('input[value="bahce"]').click();
    const dialog = page.getByRole('dialog');
    const welcome = dialog.locator('details').first();
    await expect(welcome).not.toHaveAttribute('open');
    await welcome.locator('summary').click();
    await expect(welcome.getByRole('switch')).toHaveCount(5);
    const cover = welcome.getByRole('switch').first();
    const before = await cover.isChecked();
    await cover.click();
    expect(await cover.isChecked()).toBe(!before);
    await cover.press('Escape');
    await expect(welcome).not.toHaveAttribute('open');
    await expect(dialog).toBeVisible();
    const languages = dialog.locator('details').last();
    await languages.locator('summary').click();
    await expect(languages.getByRole('checkbox')).toHaveCount(4);
    await languages.getByRole('checkbox', { name: 'English', exact: true }).check();
    await expect(languages.getByRole('checkbox', { name: 'English', exact: true })).toBeChecked();
    await dialog.screenshot({ path: testInfo.outputPath(`bahce-switches-${width}.png`) });
    expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });

for (const width of [1440, 768, 390, 320])
  test(`template picker uses real template screenshots at ${width}px`, async ({
    page,
  }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?catalog=picker');
    const picker = page.getByTestId('catalog-picker');
    const images = picker.locator('img[src^="/images/menu/templates/"]');
    await expect(images).toHaveCount(13);
    await expect(picker.locator('label [data-plan="free"]')).toHaveCount(7);
    await expect(picker.locator('label [data-plan="pro"]')).toHaveCount(3);
    await expect(picker.getByText('Ücretli üyelik gerekir.', { exact: true })).toHaveCount(0);
    for (const badge of await picker.locator('label [data-plan]').all()) {
      const bounds = await badge.boundingBox();
      const card = await badge.locator('..').boundingBox();
      expect(bounds!.x - card!.x).toBeCloseTo(13, 0);
      expect(bounds!.y - card!.y).toBeCloseTo(13, 0);
    }
    for (const image of await images.all())
      await expect
        .poll(() =>
          image.evaluate(
            (element: HTMLImageElement) => element.complete && element.naturalWidth > 0,
          ),
        )
        .toBe(true);
    for (const id of [
      'classic',
      'market',
      'brunch',
      'pastel',
      'columns',
      'ledger',
      'editorial',
      'bistro',
      'garden',
      'bahce',
    ])
      await expect(picker.locator(`label:has(input[value="${id}"]) img`)).toHaveAttribute(
        'src',
        `/images/menu/templates/${id}.webp`,
      );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({
      path: testInfo.outputPath(`real-template-picker-${width}.png`),
      fullPage: true,
    });
  });
