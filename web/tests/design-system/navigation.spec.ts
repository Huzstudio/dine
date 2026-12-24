import { test, expect } from '@playwright/test';

for (const dedicated of [false, true]) {
  test(`same-page links stay idle while preserving navigation semantics (dedicated=${dedicated})`, async ({
    page,
  }) => {
    await page.goto(`/?navigation=controls${dedicated ? '&dedicated=1' : ''}`);
    const navigations: string[] = [];
    page.on('framenavigated', (frame) => navigations.push(frame.url()));
    await page.getByRole('textbox', { name: 'Draft' }).fill('Keep this draft');
    for (const name of ['Current client page', 'Current document page', 'Current button page']) {
      await page.getByRole('link', { name, exact: true }).click();
    }
    await page.getByRole('link', { name: 'Current client page', exact: true }).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(300);
    expect(navigations).toEqual([]);
    await expect(page.getByRole('textbox', { name: 'Draft' })).toHaveValue('Keep this draft');
    await expect(page.getByLabel('Clicks')).toHaveText('2');
    // Observe the final React click decision, then stop native actions in this fixture.
    await page.evaluate(() => {
      document.addEventListener('click', (event) => {
        document.body.dataset.cancelled = String(event.defaultPrevented);
        event.preventDefault();
      });
    });
    for (const name of [
      'Different filter',
      'Section',
      'New tab',
      'Download',
      'External',
      'Different page',
    ]) {
      await page.getByRole('link', { name, exact: true }).click();
      await expect(page.locator('body')).toHaveAttribute('data-cancelled', 'false');
    }
    for (const modifier of ['Control', 'Meta', 'Shift', 'Alt'] as const) {
      await page
        .getByRole('link', { name: 'Current client page', exact: true })
        .click({ modifiers: [modifier] });
      await expect(page.locator('body')).toHaveAttribute('data-cancelled', 'false');
    }
    await page.getByRole('link', { name: 'Custom cancellation', exact: true }).click();
    await expect(page.locator('body')).toHaveAttribute('data-cancelled', 'true');
  });
}
