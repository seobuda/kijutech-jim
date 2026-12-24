import { spawn } from 'node:child_process';
import { expect, type Page, type ConsoleMessage } from '@playwright/test';
import { TEST_PIN } from '../playwright.config';

export const SHOTS = 'tests/screenshots';

/** Recoge errores de consola y de página para comprobar al final que no hay ninguno. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m: ConsoleMessage) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}

/** Un servidor aparte con su base de datos (para probar reinicios). */
export async function servidor(port: number, bd: string, env: Record<string, string> = {}) {
  const srv = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: String(port), APP_PIN: TEST_PIN, FICHAS_LOCAL_OK: '1', AVISOS_TICK_MS: '3600000', DATABASE_URL: bd, ...env }, stdio: 'ignore' });
  await expect.poll(() => fetch(`http://localhost:${port}/api/health`).then((r) => r.status, () => 0), { timeout: 20_000 }).toBe(200);
  return { srv, base: `http://localhost:${port}`, parar: () => srv.kill() };
}

/** En el ente, el teclado, la cámara, la voz y los ajustes salen del botón «Escribir». */
export async function abreBandeja(page: Page) {
  if (!(await page.locator('#bandeja').isVisible())) await page.locator('#escribir').click();
  await expect(page.locator('#bandeja')).toBeVisible();
}

export async function login(page: Page, path = '/mark') {
  await page.goto(path);
  await page.locator('#pin-input').fill(TEST_PIN);
  await page.locator('#pin-btn').click();
  await expect(page.locator('#pin-screen')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__mark?.authenticated)).toBe(true);
}
