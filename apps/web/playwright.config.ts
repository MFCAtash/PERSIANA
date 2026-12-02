import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.E2E_PORT ?? 4173);
// E2E_BROWSERS=all adds Firefox, WebKit and two phones (roadmap 7.2, docs/phase-7/BROWSER-MATRIX.md); default stays Chromium-only and fast
const ALL = process.env.E2E_BROWSERS === 'all';

/**
 * E2E + visual tests run against the STATIC export (apps/web/out), exactly what gets deployed.
 *   npm run build && npm run test:e2e          (functional + a11y)
 *   npm run test:visual:docker                  (visual baselines: Docker only, fixed fonts/OS → stable pixels)
 */
export default defineConfig({
  testDir: './e2e',
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFilePath}/{arg}{ext}', // no OS suffix: baselines are Docker-only
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: 'on-first-retry', reducedMotion: 'reduce' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], channel: process.env.PLAYWRIGHT_CHROMIUM_CHANNEL ?? 'chrome' } },
    ...(ALL
      ? [
          { name: 'firefox', use: { ...devices['Desktop Firefox'] }, testIgnore: /visual\.spec\.ts/ },
          { name: 'webkit', use: { ...devices['Desktop Safari'] }, testIgnore: /visual\.spec\.ts/ },
          { name: 'android-phone', use: { ...devices['Pixel 7'] }, testIgnore: /visual\.spec\.ts/ },
          { name: 'iphone', use: { ...devices['iPhone 14'] }, testIgnore: /visual\.spec\.ts/ },
        ]
      : []),
  ],
  webServer: { command: `npx serve out -l ${PORT} --no-clipboard`, url: `http://127.0.0.1:${PORT}/fa/`, reuseExistingServer: !process.env.CI, timeout: 60_000 },
});
