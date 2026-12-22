import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config';

// Optional cross-engine audit. Run separately so the default Chromium suite
// remains available on a checkout with only Chromium installed.
export default defineConfig({
  ...base,
  testMatch: '**/engineering.spec.ts',
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } },
    { name: 'android', use: { ...devices['Pixel 7'], colorScheme: 'dark' } },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], viewport: { width: 1024, height: 768 }, colorScheme: 'dark' },
    },
    { name: 'iphone', use: { ...devices['iPhone SE'], viewport: { width: 320, height: 640 } } },
  ],
});
