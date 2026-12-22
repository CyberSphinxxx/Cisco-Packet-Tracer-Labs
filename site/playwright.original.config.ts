import { defineConfig } from '@playwright/test';
import base from './playwright.engineering.config';

// Share the desktop, Android, WebKit and narrow iPhone profiles.
export default defineConfig({ ...base, testMatch: '**/original.spec.ts' });
