import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
type Case = {
  name: string;
  path: string;
  authenticated?: boolean;
  width: number;
  probes: Record<string, string>;
  baseline: string;
};
const file = process.env.DS_ROUTE_FIXTURE;
if (!file) throw new Error('Missing explicit authorized fixture');
const fixture = JSON.parse(fs.readFileSync(file, 'utf8')) as {
  origin: string;
  storageState?: string;
  cases: Case[];
};
const origin = new URL(fixture.origin);
if (!['localhost', '127.0.0.1'].includes(origin.hostname))
  throw new Error(
    'Local read-only test server required; public hostname acceptance remains separately authorized.',
  );
if (!fixture.cases.length) throw new Error('Empty route fixture is not a passing test suite');
for (const item of fixture.cases) {
  const url = new URL(item.path, origin);
  if (url.origin !== origin.origin) throw new Error('Fixture cannot navigate to another origin');
  const baseline = path.resolve(path.dirname(file), item.baseline);
  if (!fs.existsSync(baseline))
    throw new Error(
      `Missing reviewed baseline: ${item.name}. Actual captures are never automatically accepted.`,
    );
  if (item.authenticated && (!fixture.storageState || !fs.existsSync(fixture.storageState)))
    throw new Error(
      'Existing authorized storage state required; no account/login creation in this runner',
    );
  test(`${item.name} ${item.width}px read-only`, async ({ browser }, testInfo) => {
    const context = await browser.newContext({
      storageState: item.authenticated ? fixture.storageState : undefined,
      viewport: { width: item.width, height: 1000 },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    const blocked: string[] = [];
    await page.route('**/*', (route) => {
      if (!['GET', 'HEAD', 'OPTIONS'].includes(route.request().method())) {
        blocked.push(route.request().method());
        return route.abort();
      }
      return route.continue();
    });
    try {
      await page.goto(url.href);
      await page.evaluate(() => document.fonts.ready);
      expect(new URL(page.url()).pathname, 'Unexpected redirect is not route acceptance').toBe(
        url.pathname,
      );
      const actual: Record<string, unknown> = {};
      for (const [name, selector] of Object.entries(item.probes)) {
        const element = page.locator(selector);
        await expect(element).toHaveCount(1);
        await expect(element).toBeVisible();
        actual[name] = await element.evaluate((el) => {
          const css = getComputedStyle(el),
            r = el.getBoundingClientRect();
          const properties = [
            'font-family',
            'font-size',
            'line-height',
            'font-weight',
            'color',
            'background-color',
            'border-radius',
            'border-top-width',
            'padding-top',
            'padding-right',
            'padding-bottom',
            'padding-left',
            'box-shadow',
          ];
          return {
            box: { x: r.x, y: r.y, width: r.width, height: r.height },
            styles: Object.fromEntries(properties.map((p) => [p, css.getPropertyValue(p)])),
          };
        });
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      expect(overflow).toBe(false);
      fs.writeFileSync(
        testInfo.outputPath('computed-actual.json'),
        JSON.stringify(actual, null, 2),
      );
      await page.screenshot({
        path: testInfo.outputPath('route.png'),
        animations: 'disabled',
        fullPage: true,
      });
      expect(actual).toEqual(JSON.parse(fs.readFileSync(baseline, 'utf8')));
      expect(
        blocked,
        'Unexpected non-read-only browser request: investigate, never allow automatically',
      ).toEqual([]);
    } finally {
      await context.close();
    }
  });
}
