import { defineConfig } from '@playwright/test';
import fs from 'node:fs';
const fixture = process.env.DS_ROUTE_FIXTURE;
if (!fixture || !fs.existsSync(fixture))
  throw new Error(
    'DS_ROUTE_FIXTURE must name an existing authorized read-only route fixture. No routes are silently skipped. See docs/design-system-guardrails.md.',
  );
export default defineConfig({
  testDir: './tests/design-system-routes',
  testMatch: '*.spec.ts',
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 45000,
  reporter: 'list',
  updateSnapshots: 'none',
  use: { browserName: 'chromium', locale: 'tr-TR', reducedMotion: 'reduce', trace: 'off' },
});
