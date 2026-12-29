import { defineConfig } from '@playwright/test';

const url = 'http://localhost:4173/training-lukas/';
const devUrl = 'http://localhost:5174/training-lukas/';

export default defineConfig({
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: {
    baseURL: url,
    viewport: { width: 393, height: 960 },
    // Locally the preinstalled Edge is used, so no extra browser download is needed.
    channel: process.env.CI ? undefined : 'msedge',
  },
  projects: [
    { name: 'app', testDir: 'tests/e2e' },
    // Real IndexedDB: loads the storage modules from the development server.
    { name: 'storage', testDir: 'tests/storage', use: { baseURL: devUrl } },
  ],
  webServer: [
    // Expects a finished build in dist/.
    { command: 'npm run preview', url, reuseExistingServer: false },
    { command: 'npm run dev -- --port 5174 --strictPort', url: devUrl, reuseExistingServer: false },
  ],
});
