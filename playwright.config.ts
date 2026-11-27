import { defineConfig, devices } from '@playwright/test';

export const TEST_PORT = 3100;
// PIN de prueba: dotenv no sobrescribe variables ya definidas, así que no choca con .env
export const TEST_PIN = '4321';

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  globalSetup: './tests/global-setup.ts',
  use: {
    baseURL: `http://localhost:${TEST_PORT}`,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: devices['iPhone 13'].userAgent,
  },
  projects: [{ name: 'movil-chromium', use: { browserName: 'chromium' } }],
});
