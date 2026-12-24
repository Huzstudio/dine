import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/staging',
  workers: 1,
  retries: 0,
  forbidOnly: true,
  timeout: 120_000,
  reporter: 'list',
  use: {
    browserName: 'chromium',
    locale: 'tr-TR',
    reducedMotion: 'reduce',
    trace: 'off',
    screenshot: 'off',
    video: 'off',
  },
});
