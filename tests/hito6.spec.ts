import { test, expect, type Page } from '@playwright/test';
import { login, watchErrors, SHOTS } from './helpers';

const mark = <T>(page: Page, fn: (m: Window['__mark']) => T) =>
  page.evaluate(`(${fn.toString()})(window.__mark)`) as Promise<T>;

test.describe('Hito 6: búsqueda web con la escena de escritorio', () => {
  test('Mark investiga: voy a ello → humo → estudio tecleando mirando el monitor → lo cuenta a cámara y se queda', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await login(page);
    // registro en la propia página de cada cambio de escena, gesto y estado (sin carreras de tiempo)
    await page.evaluate(() => {
      const w = window as unknown as { __log: string[] };
      w.__log = [];
      let last = '';
      setInterval(() => {
        const m = window.__mark;
        const smoke = document.querySelector('#effects .smoke') ? 'humo' : '-';
        const look = m.pose.headTurn < -0.3 ? 'monitor' : 'camara';
        const s = `${m.scene}|${m.gesture ?? '-'}|${m.state}|${smoke}|${look}`;
        if (s !== last) w.__log.push((last = s));
      }, 30);
    });
    await page.locator('#texto').fill('¿Qué tiempo hace hoy en Madrid? Búscalo en internet, por favor.');
    await page.locator('#enviar').click();

    // capturas en los momentos clave (si se pierde alguno, no falla: lo comprueba el registro)
    let shotSmoke = false;
    let shotDesk = false;
    const t0 = Date.now();
    while ((!shotSmoke || !shotDesk) && Date.now() - t0 < 90_000) {
      const s = await mark(page, (m) => ({ scene: m.scene, gesture: m.gesture, busy: m.busy, smoke: !!document.querySelector('#effects .smoke') }));
      if (!shotSmoke && s.smoke) {
        shotSmoke = true;
        await page.locator('#stage').screenshot({ path: `${SHOTS}/h6-humo.png` });
      } else if (!shotDesk && !s.smoke && s.scene === 'escritorio' && s.gesture === 'teclear') {
        shotDesk = true;
        await page.waitForTimeout(400);
        await page.screenshot({ path: `${SHOTS}/h6-escritorio-tecleando.png` });
      }
      if (!s.busy && Date.now() - t0 > 3000) break;
      await page.waitForTimeout(60);
    }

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

    const log = await page.evaluate(() => (window as unknown as { __log: string[] }).__log);
    console.log('Transiciones:', log.join('  →  '));
    expect(log.some((l) => l.includes('|humo|'))).toBe(true);
    // teclea mirando el monitor y luego se gira a cámara para contarlo
    expect(log.some((l) => l.startsWith('escritorio|teclear|trabajando') && l.endsWith('|monitor'))).toBe(true);
    expect(log.some((l) => l.startsWith('escritorio|') && l.includes('|hablando|') && l.endsWith('|camara'))).toBe(true);
    // el monitor muestra la búsqueda y los resultados
    const monitor = await page.locator('#monitor-contenido').textContent();
    console.log('Monitor:', monitor);
    expect(monitor).toContain(reply.searches[0].slice(0, 12));
    expect(await page.locator('#monitor-contenido text').count()).toBeGreaterThanOrEqual(3);

    // se queda en su estudio para el resumen (sin volver de pie), ya sin teclear, y escucha
    expect(await mark(page, (m) => m.scene)).toBe('escritorio');
    expect(await mark(page, (m) => m.gesture)).not.toBe('teclear');
    await expect(page.locator('#estado')).toHaveText(/Escuchando/);
    expect(await mark(page, (m) => m.speaker.stats.played)).toBeGreaterThanOrEqual(2);
    await page.screenshot({ path: `${SHOTS}/h6-resumen.png` });
    expect(errors).toEqual([]);
  });
});
