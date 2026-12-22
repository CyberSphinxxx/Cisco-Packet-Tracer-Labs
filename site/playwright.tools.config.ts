import { defineConfig } from '@playwright/test';
import base from './playwright.engineering.config';

// One catalog, both generations of tools, four viewport and engine profiles.
export default defineConfig({
  ...base,
  testMatch: ['**/tools-catalog.spec.ts', '**/original.spec.ts', '**/engineering.spec.ts'],
});
