import { defineConfig } from '@playwright/test';

const url = 'http://localhost:4173/training-lukas/';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: url,
    viewport: { width: 393, height: 960 },
    // Locally the preinstalled Edge is used, so no extra browser download is needed.
    channel: process.env.CI ? undefined : 'msedge',
  },
  // Expects a finished build in dist/.
  webServer: { command: 'npm run preview', url, reuseExistingServer: false },
});
