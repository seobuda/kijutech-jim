import { test, expect, type Page } from '@playwright/test';
import { login, watchErrors, SHOTS } from './helpers';

const mark = <T>(page: Page, fn: (m: Window['__mark']) => T) =>
  page.evaluate(`(${fn.toString()})(window.__mark)`) as Promise<T>;

test.describe('Hito 6: búsqueda web con la escena de escritorio', () => {
  test('Mark investiga: voy a ello → humo → escritorio tecleando → narra → vuelve → resumen', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await login(page);
    await page.locator('#texto').fill('¿Qué tiempo hace hoy en Madrid? Búscalo en internet, por favor.');
    await page.locator('#enviar').click();

    // humo durante el cambio de escena
    await expect(page.locator('#effects .smoke')).toHaveCount(1, { timeout: 60_000 });
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h6-humo.png` });

    // en el escritorio, tecleando y "trabajando"
    await expect.poll(() => mark(page, (m) => m.scene), { timeout: 30_000 }).toBe('escritorio');
    await expect.poll(() => mark(page, (m) => m.gesture), { timeout: 30_000 }).toBe('teclear');
    await expect(page.locator('#estado')).toHaveText(/Trabajando/, { timeout: 30_000 });
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${SHOTS}/h6-escritorio-tecleando.png` });

    await expect.poll(() => mark(page, (m) => m.replies.length), { timeout: 120_000 }).toBe(1);
    const reply = await mark(page, (m) => m.replies[0]);
    console.log('Búsquedas:', reply.searches, '\nTexto:', reply.text, '\nHerramientas:', JSON.stringify(reply.tools));
    expect(reply.error).toBeUndefined();
    expect(reply.searches.length).toBeGreaterThanOrEqual(1);
    expect(reply.text).toMatch(/voy a ello/i);
    expect(reply.text).not.toMatch(/https?:\/\//);
    expect(reply.text.length).toBeGreaterThan(60);

    // orden de las acciones: escritorio → teclear → trabajando → principal
    const acc = await mark(page, (m) => m.acciones.map((a) => `${a.nombre}:${a.args[0] ?? ''}`));
    const idx = (s: string) => acc.indexOf(s);
    expect(idx('cambiar_escena:escritorio')).toBeGreaterThanOrEqual(0);
    expect(idx('gesto:teclear')).toBeGreaterThan(idx('cambiar_escena:escritorio'));
    expect(idx('estado:trabajando')).toBeGreaterThan(idx('cambiar_escena:escritorio'));
    expect(acc.lastIndexOf('cambiar_escena:principal')).toBeGreaterThan(idx('gesto:teclear'));

    // vuelve a la escena principal para el resumen, sin teclear, y escucha de nuevo
    expect(await mark(page, (m) => m.scene)).toBe('principal');
    expect(await mark(page, (m) => m.gesture)).not.toBe('teclear');
    await expect(page.locator('#estado')).toHaveText(/Escuchando/);
    expect(await mark(page, (m) => m.speaker.stats.played)).toBeGreaterThanOrEqual(2);
    await page.screenshot({ path: `${SHOTS}/h6-resumen.png` });
    expect(errors).toEqual([]);
  });
});
