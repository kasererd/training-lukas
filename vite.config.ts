import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };

// Must match the GitHub repository name, because GitHub Pages serves from /<repo>/.
const base = '/training-lukas/';

export default defineConfig({
  base,
  define: { __APP_VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    {
      // The licences require their notices to be shipped with the built app.
      name: 'third-party-licenses',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'THIRD_PARTY_LICENSES.md',
          source: readFileSync('THIRD_PARTY_LICENSES.md', 'utf8'),
        });
      },
    },
    VitePWA({
      // "prompt": a new version waits until the user taps the update button.
      registerType: 'prompt',
      workbox: { globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'] },
      manifest: {
        id: base,
        name: 'Training',
        short_name: 'Training',
        description: 'Trainingsprogramm für zu Hause, funktioniert ohne Internet',
        lang: 'de',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#11161b',
        theme_color: '#11161b',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: { include: ['tests/unit/**/*.test.ts'], env: { TZ: 'Europe/Rome' } },
});
