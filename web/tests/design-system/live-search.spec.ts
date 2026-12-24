import { test, expect } from '@playwright/test';

const paths = {
  menu: '/dine/dashboard/menu',
  category: '/dine/dashboard/menu/demo',
  product: '/dine/dashboard/menu/demo/categories/demo',
  backups: '/dine/dashboard/settings/operations/backups',
};

test('fast typing sends one navigation and Enter flushes the debounce immediately', async ({
  page,
}) => {
  await page.goto(`${paths.menu}?live-search=menu`);
  await page.getByRole('searchbox').pressSequentially('Kahve', { delay: 20 });
  expect(
    await page.evaluate(() => Number(document.documentElement.dataset.fixtureReplaces ?? 0)),
  ).toBe(0);
  await expect(page.getByTestId('results')).toHaveText('Kahve & çay');
  await expect
    .poll(() => page.evaluate(() => Number(document.documentElement.dataset.fixtureReplaces ?? 0)))
    .toBe(1);
  await page.getByRole('searchbox').fill('Ak');
  await page.getByRole('searchbox').press('Enter');
  await expect
    .poll(() => page.evaluate(() => Number(document.documentElement.dataset.fixtureReplaces ?? 0)))
    .toBe(2);
  await expect(page.getByTestId('results')).toHaveText('Akşam');
});

test('an earlier server response never erases newer text waiting for its debounce', async ({
  page,
}) => {
  await page.goto(`${paths.menu}?live-search=menu`);
  const input = page.getByRole('searchbox');
  await input.fill('Ak');
  await expect
    .poll(() => page.evaluate(() => Number(document.documentElement.dataset.fixtureReplaces ?? 0)))
    .toBe(1);
  await input.fill('Akşam');
  await page.waitForTimeout(180);
  await expect(input).toHaveValue('Akşam');
  await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBe('Akşam');
  await expect(input).toBeFocused();
});
for (const [mode, path] of Object.entries(paths)) {
  test(`${mode}: typing searches without submit, keeps focus and clears results`, async ({
    page,
  }) => {
    await page.goto(`${path}?live-search=${mode}&page=3`);
    const input = page.getByRole('searchbox');
    const original = await input.elementHandle();
    const historyLength = await page.evaluate(() => history.length);
    await expect(page.getByRole('button', { name: 'Ara', exact: true })).toHaveCount(0);
    await input.pressSequentially('Kahve & çay', { delay: 25 });
    await expect(input).toHaveValue('Kahve & çay');
    await expect(input).toBeFocused();
    await expect(page.getByTestId('results')).toHaveText('Kahve & çay');
    await expect(page).toHaveURL(new RegExp(`${path}\\?q=Kahve`));
    expect(new URL(page.url()).searchParams.get('q')).toBe('Kahve & çay');
    expect(new URL(page.url()).searchParams.has('page')).toBe(false);
    expect(await input.evaluate((node, previous) => node === previous, original)).toBe(true);
    expect(await page.evaluate(() => history.length)).toBe(historyLength);
    await input.fill('bulunmayan');
    await expect(page.getByTestId('results')).toHaveText('Sonuç yok');
    await input.fill('');
    await expect(page.getByTestId('results')).toHaveText('Kahve & çay, Akşam');
    await expect(input).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
  });
}

test('query and status changes during navigation both survive; external navigation syncs', async ({
  page,
}) => {
  await page.goto(`${paths.menu}?live-search=menu`);
  await page.getByRole('searchbox').fill('Ak');
  await page.getByRole('combobox').click();
  await page.getByRole('option', { name: 'Durum: Pasif' }).click();
  await expect(page.getByTestId('results')).toHaveText('Akşam');
  await expect(page).toHaveURL(/q=Ak&status=inactive$/);
  await page.evaluate(() => {
    history.pushState(null, '', '/dine/dashboard/menu?q=Kahve&status=active');
    window.dispatchEvent(new PopStateEvent('popstate'));
  });
  await expect(page.getByRole('searchbox')).toHaveValue('Kahve');
  await expect(page.getByTestId('results')).toHaveText('Kahve & çay');
  await page.goBack();
  await expect(page.getByRole('searchbox')).toHaveValue('Ak');
  await expect(page.getByTestId('results')).toHaveText('Akşam');
});

test('backup selection resets after filtering and stays cleared on returning to the list', async ({
  page,
}) => {
  await page.goto(`${paths.backups}?live-search=backups`);
  await page.getByRole('checkbox').nth(1).check();
  await expect(page.getByRole('button', { name: 'CSV indir' })).toBeEnabled();
  const input = page.getByRole('searchbox');
  await input.fill('Akşam');
  await expect(page.getByTestId('results')).toHaveText('Akşam');
  await expect(page.getByRole('button', { name: 'CSV indir' })).toBeDisabled();
  await input.fill('');
  await expect(page.getByTestId('results')).toHaveText('Kahve & çay, Akşam');
  await expect(page.getByRole('checkbox').nth(1)).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'CSV indir' })).toBeDisabled();
});

for (const width of [1440, 390]) {
  test(`list selects share the neutral design at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    let reference: unknown;
    for (const [mode, path] of Object.entries(paths)) {
      await page.goto(`${path}?live-search=${mode}`);
      const select = page.getByRole('combobox');
      await expect(select).toBeVisible();
      const appearance = await select.evaluate((element) => {
        const style = getComputedStyle(element);
        return Object.fromEntries(
          [
            'backgroundColor',
            'color',
            'borderTopWidth',
            'borderTopStyle',
            'borderTopColor',
            'borderRadius',
            'height',
            'fontSize',
            'padding',
          ].map((key) => [key, style[key as keyof CSSStyleDeclaration]]),
        );
      });
      if (reference) expect(appearance).toEqual(reference);
      else reference = appearance;
      expect(appearance).toMatchObject({
        height: '40px',
        borderRadius: '12px',
        fontSize: '14px',
        borderTopWidth: '1px',
        borderTopStyle: 'solid',
      });
      await select.press('ArrowDown');
      await expect(page.getByRole('listbox')).toBeVisible();
      await select.press('Escape');
      await expect(page.getByRole('listbox')).toHaveCount(0);
      await expect(select).toBeFocused();
    }
  });
}
