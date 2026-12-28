import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost' } : undefined;

export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  snapshotPathTemplate: '{testDir}/screenshots/{arg}-{projectName}{ext}',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'on-first-retry', locale: 'en-GB', timezoneId: 'Europe/Stockholm' },
  projects: [
    // The page with saved sample ads: quick, and the same every time.
    { name: 'computer', testDir: 'tests/page', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 } } },
    { name: 'phone', testDir: 'tests/page', use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    // Takes the picture in the README.
    { name: 'picture', testDir: 'tests/picture', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 } },
    // The real job search and the real job pages. They need the internet, and can fail when those sites do.
    { name: 'live', testDir: 'tests/live', timeout: 60_000, use: { ...devices['Desktop Chrome'], proxy } },
  ],
  // Tests run against the built page, the same files that get published.
  webServer: {
    command: `npm run build && npm run preview -- --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
