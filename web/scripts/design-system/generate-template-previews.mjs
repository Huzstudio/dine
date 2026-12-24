import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import { MENU_TEMPLATES } from '../../lib/menu/templates.ts';

// Run against `node scripts/design-system/preview.mjs`. Synthetic public sample only.
const origin = 'http://127.0.0.1:3014';
const output = new URL('../../public/images/menu/templates/', import.meta.url);
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 720 },
    deviceScaleFactor: 2,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  });
  for (const { id } of MENU_TEMPLATES) {
    await page.setViewportSize(
      id === 'columns' ? { width: 780, height: 1440 } : { width: 390, height: 720 },
    );
    await page.goto(`${origin}/?catalog=thumbnail&template=${id}`);
    await page.getByTestId('template-thumbnail').waitFor({ state: 'visible' });
    await page.evaluate(() => document.fonts.ready);
    if (id === 'garden' || id === 'bahce')
      await page
        .locator(id === 'garden' ? '#catalog-categories' : '#menu')
        .evaluate((element) => element.scrollIntoView());
    await sharp(await page.screenshot({ animations: 'disabled' }))
      .webp({ quality: 90 })
      .toFile(fileURLToPath(new URL(`${id}.webp`, output)));
    console.log(`Generated ${id}.webp`);
  }
} finally {
  await browser.close();
}
