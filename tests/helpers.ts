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

export async function login(page: Page, path = '/') {
  await page.goto(path);
  await page.locator('#pin-input').fill(TEST_PIN);
  await page.locator('#pin-btn').click();
  await expect(page.locator('#pin-screen')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__mark?.authenticated)).toBe(true);
}
