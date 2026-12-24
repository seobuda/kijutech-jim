// Prueba opcional contra el túnel HTTPS de `npm run movil`.
// Uso: ENTE_URL=https://xxxx.trycloudflare.com ENTE_USUARIO=prueba ENTE_CLAVE=… npx playwright test tests/tunel.spec.ts
import { test, expect, type Page } from '@playwright/test';
import { abreBandeja } from './helpers';

const URL = process.env.ENTE_URL;
const USUARIO = process.env.ENTE_USUARIO;
const CLAVE = process.env.ENTE_CLAVE;

const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;

test.describe('Acceso por el túnel HTTPS (hito 7)', () => {
  test.skip(!URL || !USUARIO || !CLAVE, 'Define ENTE_URL, ENTE_USUARIO y ENTE_CLAVE para probar el túnel');

  test('cuenta, cookie segura, chat y voz por HTTPS', async ({ page, context }) => {
    test.setTimeout(150_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

    await page.goto(URL!);
    expect(page.url()).toMatch(/^https:\/\//);
    await page.locator('#usuario').fill(USUARIO!);
    await page.locator('#pin-input').fill(CLAVE!);
    await page.locator('#pin-btn').click();
    await expect(page.locator('#pin-screen')).toBeHidden();
    const cookie = (await context.cookies()).find((c) => c.name === 'ente_sid');
    expect(cookie?.secure).toBe(true);
    expect(cookie?.httpOnly).toBe(true);

    const manifest = await page.request.get(`${URL}/ente.webmanifest`);
    expect(manifest.ok()).toBe(true);

    await abreBandeja(page);
    await page.locator('#texto').fill('Hola, salúdame en una frase corta.');
    await page.locator('#enviar').click();
    await expect.poll(() => ente(page, (m) => m.replies.length), { timeout: 90_000 }).toBe(1);
    const reply = await ente(page, (m) => m.replies[0]);
    console.log('Respuesta por el túnel:', reply.text, JSON.stringify(reply.tools));
    expect(reply.error).toBeUndefined();
    expect(reply.text.length).toBeGreaterThan(3);
    expect(await ente(page, (m) => m.speaker.stats.played)).toBeGreaterThan(0);
    await page.screenshot({ path: 'tests/screenshots/h7-tunel.png' });
    expect(errors).toEqual([]);
  });
});
