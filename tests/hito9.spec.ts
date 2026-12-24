import { test, expect, type Page } from '@playwright/test';
import { TEST_PIN } from '../playwright.config';
import { abreBandeja, watchErrors, SHOTS } from './helpers';

const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;

async function loginEnte(page: Page, path = '/ente') {
  await page.goto(path);
  await page.locator('#pin-input').fill(TEST_PIN);
  await page.locator('#pin-btn').click();
  await expect(page.locator('#pin-screen')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
}

/** Cuántos píxeles encendidos hay en pantalla (el ente se ve), sea en 3D o en el 2D de respaldo */
const litPixels = async (page: Page) => {
  const png = (await page.locator('#stage').screenshot()).toString('base64');
  return page.evaluate(async (b64) => {
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const img = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const c = new OffscreenCanvas(img.width, img.height);
    const g = c.getContext('2d')!;
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 16) if (d[i + 1] > 60) n++;
    return n;
  }, png);
};

async function sendAndWait(page: Page, text: string, n: number) {
  await abreBandeja(page);
  await page.locator('#texto').fill(text);
  await page.locator('#enviar').click();
  await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: 90_000 }).toBe(n);
  const r = await ente(page, (e) => e.replies[e.replies.length - 1]);
  console.log(`> ${text}\n  ${r.text}\n  herramientas: ${r.tools.map((t) => `${t.name}(${JSON.stringify(t.input)})`).join(', ')}${r.searches.length ? `\n  búsquedas: ${r.searches.join(' | ')}` : ''}`);
  expect(r.error).toBeUndefined();
  return r;
}

test.describe('Hito 9: el ente de código', () => {
  test('se ve vivo, cambia de forma y conserva los ojos', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    await loginEnte(page, '/ente/debug');
    await page.waitForTimeout(1500);
    expect(await litPixels(page)).toBeGreaterThan(3000);
    await page.screenshot({ path: `${SHOTS}/h9-ente.png` });
    // se mueve solo (respira, parpadea, cambian los glifos)
    const a = await page.locator('#stage').screenshot();
    await page.waitForTimeout(700);
    const b = await page.locator('#stage').screenshot();
    expect(a.equals(b)).toBe(false);
    const f0 = await ente(page, (e) => e.stats.frames);
    await page.waitForTimeout(1000);
    const st = await ente(page, (e) => e.stats);
    expect(st.frames - f0).toBeGreaterThan(20);
    console.log('Estadísticas:', st);

    for (const [btn, kind] of [['🐶', 'emoji'], ['42', 'texto'], ['3×🍎', 'objetos'], ['lista', 'lista'], ['reloj 1 min', 'reloj'], ['ente', 'orbe']] as const) {
      await page.locator('#ente-debug button', { hasText: btn }).first().click();
      await expect.poll(() => ente(page, (e) => e.shape)).toBe(kind);
      await page.waitForTimeout(1300);
      expect(await litPixels(page)).toBeGreaterThan(1500);
      await page.screenshot({ path: `${SHOTS}/h9-forma-${kind}.png` });
    }
    // el toque provoca una reacción inmediata (onda)
    await page.mouse.click(200, 200);
    for (const ex of ['alegre', 'triste', 'sorprendido']) {
      await page.locator('#ente-debug button', { hasText: ex }).click();
      await page.waitForTimeout(500);
      await page.locator('#stage').screenshot({ path: `${SHOTS}/h9-ojos-${ex}.png` });
    }
    expect(await ente(page, (e) => e.stats.blinks)).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('Claude mueve el cuerpo: transformarse, lista y temporizador', async ({ page }) => {
    test.setTimeout(300_000);
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.evaluate(() => window.__ente.speaker.setMuted(true));

    let r = await sendAndWait(page, 'Transfórmate en un perro.', 1);
    expect(r.tools.map((t) => t.name)).toContain('transformarse');
    expect(await ente(page, (e) => e.shape)).toBe('emoji');
    await page.screenshot({ path: `${SHOTS}/h9-chat-perro.png` });

    r = await sendAndWait(page, 'Esta tarde tengo que llamar a Ana, enviar la factura y preparar la propuesta. Organízamelo.', 2);
    expect(r.tools.map((t) => t.name)).toContain('mostrar_lista');
    const panel = await ente(page, (e) => e.panel);
    expect(panel.kind).toBe('lista');
    expect(panel.items.length).toBeGreaterThanOrEqual(3);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${SHOTS}/h9-chat-lista.png` });

    r = await sendAndWait(page, 'Vale, empieza ya sin preguntarme nada: pon un temporizador de 25 minutos para la propuesta.', 3);
    expect(r.tools.map((t) => t.name)).toContain('temporizador');
    const t = await ente(page, (e) => e.timer);
    expect(t.running).toBe(true);
    expect(t.remainingMs).toBeGreaterThan(24 * 60_000);
    expect(await ente(page, (e) => e.shape)).toBe('reloj');
    await page.screenshot({ path: `${SHOTS}/h9-chat-reloj.png` });

    // al terminar un temporizador, la app avisa al ente y este pregunta cómo ha ido
    await page.evaluate(() => window.__ente.focusTimer.start(0.04, 'Prueba'));
    await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: 90_000 }).toBe(4);
    r = await ente(page, (e) => e.replies[3]);
    console.log('Aviso automático →', r.text);
    expect(r.user).toContain('[Aviso automático]');
    expect(r.text.length).toBeGreaterThan(5);
    expect(errors).toEqual([]);
  });

  test('investiga: se ve la búsqueda y las fuentes', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.evaluate(() => {
      window.__ente.speaker.setMuted(true);
      const w = window as unknown as { __formas: string[] };
      w.__formas = [];
      setInterval(() => {
        const s = window.__ente.shape;
        if (w.__formas[w.__formas.length - 1] !== s) w.__formas.push(s);
      }, 50);
    });
    await abreBandeja(page);
    await page.locator('#texto').fill('¿Qué tiempo hace hoy en Madrid?');
    await page.locator('#enviar').click();
    await expect.poll(() => ente(page, (e) => e.panel.kind), { timeout: 60_000 }).toMatch(/busqueda|fuentes/);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${SHOTS}/h9-buscando.png` });
    await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: 120_000 }).toBe(1);
    const r = await ente(page, (e) => e.replies[0]);
    console.log('Búsqueda:', r.searches, '→', r.text);
    expect(r.searches.length).toBeGreaterThan(0);
    const formas = await page.evaluate(() => (window as unknown as { __formas: string[] }).__formas);
    expect(formas).toContain('buscando');
    await page.waitForTimeout(1500);
    expect(await ente(page, (e) => e.shape)).not.toBe('buscando');
    await page.screenshot({ path: `${SHOTS}/h9-busqueda-resumen.png` });
    expect(errors).toEqual([]);
  });

  test('giroscopio: al inclinar el móvil el ente gira en 3D', async ({ page }) => {
    test.setTimeout(60_000);
    const errors = watchErrors(page);
    await loginEnte(page, '/ente/debug');
    // simula el sensor del móvil (el mismo evento que da el iPhone)
    const orient = (gamma: number, beta: number) =>
      page.evaluate(([g, b]) => window.dispatchEvent(new DeviceOrientationEvent('deviceorientation', { alpha: 0, beta: b, gamma: g })), [gamma, beta]);
    await orient(0, 40); // postura de referencia: móvil en la mano
    await page.waitForTimeout(1500);
    expect(await ente(page, (e) => e.tilt.sensor)).toBe(true);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h9-giro-centro.png` });
    for (const [name, g, b] of [['izquierda', -25, 40], ['derecha', 25, 40], ['adelante', 0, 15]] as const) {
      await orient(0, 40);
      await page.waitForTimeout(600);
      await orient(g, b);
      await page.waitForTimeout(450);
      const t = await ente(page, (e) => e.tilt);
      console.log(name, t);
      if (g) expect(Math.sign(t.yaw)).toBe(Math.sign(g));
      if (g) expect(Math.abs(t.yaw)).toBeGreaterThan(0.2);
      else expect(Math.abs(t.pitch)).toBeGreaterThan(0.2);
      await page.locator('#stage').screenshot({ path: `${SHOTS}/h9-giro-${name}.png` });
    }
    // si sujetas el móvil quieto en la nueva postura, vuelve poco a poco al centro
    await page.waitForTimeout(6000);
    expect(Math.abs(await ente(page, (e) => e.tilt.yaw))).toBeLessThan(0.15);
    // también con otra forma
    await page.locator('#ente-debug button', { hasText: '🐶' }).first().click();
    await page.waitForTimeout(1500);
    await orient(0, 40);
    await page.waitForTimeout(400);
    await orient(25, 40);
    await page.waitForTimeout(450);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h9-giro-perro.png` });
    expect(errors).toEqual([]);
  });
});
