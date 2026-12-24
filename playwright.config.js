import { defineConfig } from '@playwright/test';
const BASE = process.env.BASE_URL || 'http://localhost:4173/obgym-design-lab/';
export default defineConfig({
  testDir: 'tests',
  timeout: 45000,
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: BASE, trace: 'off' },
  webServer: process.env.BASE_URL ? undefined : { command: 'node tools/serve.mjs', url: BASE, reuseExistingServer: true },
});
