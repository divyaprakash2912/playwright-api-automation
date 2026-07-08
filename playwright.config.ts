import { defineConfig } from '@playwright/test';

// Register tsconfig path aliases at runtime so '@/' imports resolve correctly
require('tsconfig-paths/register');

export default defineConfig({
  globalSetup: './src/config/globalSetup',
  globalTeardown: './src/config/globalTeardown',
  testDir: './src/tests',
  outputDir: './test-results',
  timeout: 60000,
  expect: {
    timeout: 10000,
  },
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : 4,
  reporter: [
    ['list'],
    ['allure-playwright'],
  ],
  use: {
    baseURL: process.env.BASE_URL,
    ignoreHTTPSErrors: true,
  },
  projects: [
    {
      name: 'api-tests',
      use: {},
    },
  ],
});
