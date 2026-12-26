import { defineConfig, devices } from '@playwright/test';
import { urlBD } from './scripts/bd.mjs';

// TEST_PORT distinto por proceso = varias tandas de pruebas a la vez, cada una con su servidor
export const TEST_PORT = Number(process.env.TEST_PORT) || 3100;
// PIN de prueba: dotenv no sobrescribe variables ya definidas, así que no choca con .env
export const TEST_PIN = '4321';
// Las pruebas que usan server/db.js aquí mismo van siempre a la base de pruebas, se importe cuando se importe
process.env.DATABASE_URL = urlBD(`ente_prueba_${TEST_PORT}`);

// El cuerpo del ente es WebGL. En Windows, con la gráfica real (por software satura el equipo y falsea los tiempos)
const GL = process.platform === 'win32' ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  outputDir: `test-results/${TEST_PORT}`,
  globalSetup: './tests/global-setup.ts',
  use: {
    baseURL: `http://localhost:${TEST_PORT}`,
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    userAgent: devices['iPhone 13'].userAgent,
  },
  projects: [{ name: 'movil-chromium', use: { browserName: 'chromium', launchOptions: { args: GL } } }],
});
