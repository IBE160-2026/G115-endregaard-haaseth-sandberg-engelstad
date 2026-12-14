import { defineConfig, devices } from '@playwright/test';

// Browser tests in e2e/ (npm run e2e). They start the Vite dev server and drive the real app in Chromium:
// pages load without errors, the playthrough starts, and axe finds no serious accessibility problems.
// Vitest (npm test) does not pick these up; its include list covers src/ and api/ only.
const port = 5179;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    // Only on a retry: tracing snapshots every step, and with the software-rendered 3D card that makes the
    // stage 2 test (axe at the event) time out.
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] }, testIgnore: /view-card-layout/ },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, testIgnore: /view-card-layout/ },
    // The 3D card's layout check plays stage 1 with software WebGL for minutes; run in parallel it starved the
    // other tests of CPU, so it runs alone after them.
    {
      name: 'layout',
      use: { ...devices['Desktop Chrome'] },
      testMatch: /view-card-layout/,
      dependencies: ['desktop', 'mobile'],
    },
  ],
  webServer: {
    command: `npx vite --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
