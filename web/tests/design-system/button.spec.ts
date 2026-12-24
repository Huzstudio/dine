import { test, expect } from '@playwright/test';
const sizes = {
  small: [32, 12, 7, 8, 12, 20, 14, 6],
  medium: [40, 16, 10, 12, 14, 22, 16, 8],
  large: [48, 20, 12, 14, 16, 22, 20, 8],
  xlarge: [56, 24, 16, 16, 18, 22, 20, 10],
};
for (const width of [1440, 390, 320])
  test(`all shared button sizes at ${width}px`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/?buttons=1');
    for (const [size, [height, x, y, radius, font, line, icon, gap]] of Object.entries(sizes)) {
      const button = page.getByTestId(`${size}-button`);
      await expect(button).toHaveCSS('height', `${height}px`);
      await expect(button).toHaveCSS('padding', `${y}px ${x}px`);
      await expect(button).toHaveCSS('border-radius', `${radius}px`);
      await expect(button).toHaveCSS('font-size', `${font}px`);
      await expect(button).toHaveCSS('line-height', `${line}px`);
      await expect(button).toHaveCSS('gap', `${gap}px`);
      await expect(button.locator('.ui-button-label')).toHaveCSS('font-size', `${font}px`);
      await expect(button.locator('.ui-button-label')).toHaveCSS('gap', `${gap}px`);
      await expect(button.locator('.ui-icon')).toHaveCSS('width', `${icon}px`);
      await expect(button.locator('.ui-icon')).toHaveCSS('height', `${icon}px`);
      await expect(page.getByTestId(`${size}-icon`)).toHaveCSS('width', `${height}px`);
      await expect(page.getByTestId(`${size}-icon`)).toHaveCSS('height', `${height}px`);
      await expect(page.getByTestId(`${size}-link`)).toHaveCSS('height', `${height}px`);
      await expect(page.getByTestId(`${size}-link`).locator('.ui-icon')).toHaveCSS(
        'width',
        `${icon}px`,
      );
      await expect(page.getByTestId(`${size}-surface`)).toHaveCSS('height', `${height}px`);
    }
    await expect(page.getByTestId('default-button')).toHaveAttribute(
      'data-ui-button-size',
      'medium',
    );
    await expect(page.getByTestId('default-button')).toHaveCSS('height', '40px');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: testInfo.outputPath(`buttons-${width}.png`), fullPage: true });
  });

test('shared hover, pressed, keyboard and busy states', async ({ page }) => {
  await page.goto('/?buttons=1');
  const blue = page.getByTestId('blue-button');
  await expect(blue).toHaveCSS('background-color', 'rgb(0, 139, 255)');
  await blue.hover();
  await expect(blue).toHaveCSS('background-color', 'rgb(0, 112, 252)');
  await page.mouse.down();
  await expect(blue).toHaveCSS('background-color', 'rgb(0, 120, 219)');
  await page.mouse.up();
  await expect(page.getByTestId('disabled-button')).toBeDisabled();
  await expect(page.getByTestId('loading-button')).toBeDisabled();
  await expect(page.getByTestId('loading-button')).toHaveAttribute('aria-busy', 'true');
  await page.getByRole('button', { name: 'Submit', exact: true }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('status', { name: 'Submissions' })).toHaveText('1');
});

test('loading spinner stays centered throughout a full rotation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?buttons=1');
  const button = page.getByTestId('loading-button');
  const positions = await button.evaluate(async (element) => {
    const spinner = element.querySelector('.ui-spinner')!;
    const animation = spinner.getAnimations()[0];
    animation.pause();
    const samples = [];
    for (const time of [0, 200, 400, 600, 800]) {
      animation.currentTime = time;
      await new Promise(requestAnimationFrame);
      const ring = spinner.getBoundingClientRect();
      const box = element.getBoundingClientRect();
      samples.push({
        x: ring.x + ring.width / 2 - box.x - box.width / 2,
        y: ring.y + ring.height / 2 - box.y - box.height / 2,
      });
    }
    return samples;
  });
  for (const position of positions) {
    expect(Math.abs(position.x)).toBeLessThan(0.5);
    expect(Math.abs(position.y)).toBeLessThan(0.5);
  }
});
