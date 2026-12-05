import { defineConfig, devices } from '@playwright/test';

// PW_BASE_URL lets parallel agents run specs against their own dev server instead of the shared preview build.
const external = process.env.PW_BASE_URL;

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  use: { baseURL: external ?? 'http://localhost:4173', ...devices['Pixel 7'], channel: 'chrome' },
  webServer: external
    ? undefined
    : { command: 'BASE_PATH=/ npm run build && npx vite preview --port 4173 --strictPort', port: 4173, reuseExistingServer: true, timeout: 120_000 },
});
