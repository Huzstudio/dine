import { test, expect } from '@playwright/test';
import fs from 'node:fs';
const baseline = JSON.parse(
  fs.readFileSync(new URL('./computed-baseline.json', import.meta.url), 'utf8'),
) as Record<string, object>;
import { measureControls } from './measure.mjs';
for (const width of [1440, 768, 390, 320])
  test(`isolated controls at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    // The fixture has no network dependency. A new external request is a failure.
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === 'http://127.0.0.1:3014'
        ? route.continue()
        : route.abort(),
    );
    await page.goto('/');
    await expect(page.getByTestId('fixture')).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const actual = await page.evaluate(measureControls);
    const { checkbox: oldSwitch, ...unchanged } = baseline[
      String(width) as keyof typeof baseline
    ] as Record<string, object>;
    void oldSwitch;
    const { checkbox: newSwitch, ...measured } = actual;
    void newSwitch;
    // Reviewed 21 October user request: controls match medium buttons (docs/typography.md).
    // Apply only the named design changes; keep every other baseline property locked.
    const expected = structuredClone(unchanged) as Record<string, Record<string, string>>;
    for (const name of [
      'input',
      'error',
      'disabled',
      'embedded',
      'textarea',
      'select',
      'floating',
    ]) {
      Object.assign(expected[name], {
        'font-size': '14px',
        'line-height': '22px',
        'border-radius': '12px',
      });
    }
    Object.assign(expected.search, { 'line-height': '22px', 'border-radius': '14px' });
    expected['search-frame']['border-radius'] = '14px';
    Object.assign(expected['select-compact'], { 'line-height': '20px', 'border-radius': '8px' });
    expect(measured).toEqual(expected);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    const toggle = page.getByRole('switch', { name: 'Checkbox' });
    await expect(toggle).not.toBeChecked();
    await toggle.focus();
    await toggle.press('Space');
    await expect(toggle).toBeChecked();
    expect(await toggle.evaluate((el) => getComputedStyle(el).width)).toBe('36px');
    const input = page.getByLabel('Normal', { exact: true });
    await input.fill('Keyboard contract');
    await expect(page.getByLabel('Typed value')).toHaveText('Keyboard contract');
    await expect(input).toHaveAttribute('required', '');
    await expect(page.getByLabel('Error', { exact: true })).toHaveAttribute('aria-invalid', 'true');
    await expect(page.getByLabel('Disabled', { exact: true })).toBeDisabled();
    await input.press('Tab');
    expect(
      await page
        .getByLabel('Search', { exact: true })
        .evaluate((el) => el === document.activeElement),
    ).toBe(true);
    await page.getByRole('combobox', { name: 'Fixture select', exact: true }).press('ArrowDown');
    await page.getByRole('combobox', { name: 'Fixture select', exact: true }).press('End');
    await page.getByRole('combobox', { name: 'Fixture select', exact: true }).press('Enter');
    await expect(page.getByRole('combobox', { name: 'Fixture select', exact: true })).toHaveText(
      'Chestnut',
    );
    await page.getByRole('button', { name: 'Open notification', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Contract notification' });
    await expect(dialog).toBeVisible();
    expect(
      await dialog.evaluate((el) => ({
        width: getComputedStyle(el).width,
        padding: getComputedStyle(el).padding,
        gap: getComputedStyle(el).gap,
      })),
    ).toEqual({
      width: width === 320 ? '288px' : width === 390 ? '358px' : '460px',
      padding: width === 320 ? '32px 24px' : '48px',
      gap: '10px',
    });
    await dialog.press('Escape');
    await expect(dialog).not.toBeVisible();
    await page.screenshot({
      path: testInfo.outputPath(`controls-${width}.png`),
      animations: 'disabled',
      fullPage: true,
    });
  });

test('Browser CSS grammar accepts authored declarations and rejects invalid values', async ({
  page,
}) => {
  await page.goto('/declarations.json');
  const declarations = JSON.parse(await page.locator('body').innerText()) as {
    file: string;
    line: number;
    property: string;
    value: string;
  }[];
  const failures = await page.evaluate(
    (items) => items.filter((item) => !CSS.supports(item.property, item.value)),
    declarations,
  );
  expect(failures).toEqual([]);
  expect(await page.evaluate(() => CSS.supports('padding', 'banana'))).toBe(false);
  expect(
    await page.evaluate(() =>
      CSS.supports('background', 'linear-gradient(no-such-color, transparent)'),
    ),
  ).toBe(false);
});
