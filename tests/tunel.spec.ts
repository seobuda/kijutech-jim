// Prueba opcional contra el túnel HTTPS de `npm run movil`.
// Uso: MARK_URL=https://xxxx.trycloudflare.com MARK_PIN=1234 npx playwright test tests/tunel.spec.ts
import { test, expect, type Page } from '@playwright/test';

const URL = process.env.MARK_URL;
const PIN = process.env.MARK_PIN;

const mark = <T>(page: Page, fn: (m: Window['__mark']) => T) =>
  page.evaluate(`(${fn.toString()})(window.__mark)`) as Promise<T>;

test.describe('Acceso por el túnel HTTPS (hito 7)', () => {
  test.skip(!URL || !PIN, 'Define MARK_URL y MARK_PIN para probar el túnel');

  test('PIN, cookie segura, chat y voz por HTTPS', async ({ page, context }) => {
    test.setTimeout(150_000);
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

    await page.goto(`${URL}/mark`);
    expect(page.url()).toMatch(/^https:\/\//);
    await page.locator('#pin-input').fill(PIN!);
    await page.locator('#pin-btn').click();
    await expect(page.locator('#pin-screen')).toBeHidden();
    const cookie = (await context.cookies()).find((c) => c.name === 'mark_sid');
    expect(cookie?.secure).toBe(true);
    expect(cookie?.httpOnly).toBe(true);

    const manifest = await page.request.get(`${URL}/manifest.webmanifest`);
    expect(manifest.ok()).toBe(true);

    await page.locator('#texto').fill('Hola Mark, salúdame en una frase corta.');
    await page.locator('#enviar').click();
    await expect.poll(() => mark(page, (m) => m.replies.length), { timeout: 90_000 }).toBe(1);
    const reply = await mark(page, (m) => m.replies[0]);
    console.log('Respuesta por el túnel:', reply.text, JSON.stringify(reply.tools));
    expect(reply.error).toBeUndefined();
    expect(reply.text.length).toBeGreaterThan(3);
    expect(await mark(page, (m) => m.speaker.stats.played)).toBeGreaterThan(0);
    await page.screenshot({ path: 'tests/screenshots/h7-tunel.png' });
    expect(errors).toEqual([]);
  });
});
