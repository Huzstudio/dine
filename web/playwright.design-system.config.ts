import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests/design-system',
  testMatch: '*.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 30000,
  forbidOnly: Boolean(process.env.CI),
  reporter: 'list',
  updateSnapshots: 'none',
  use: {
    baseURL: 'http://127.0.0.1:3014',
    browserName: 'chromium',
    locale: 'en-US',
    colorScheme: 'light',
    reducedMotion: 'reduce',
    trace: 'off',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'node scripts/design-system/preview.mjs',
    url: 'http://127.0.0.1:3014',
    reuseExistingServer: false,
    timeout: 60000,
  },
});
