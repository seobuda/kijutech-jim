import { test, expect, chromium, type Page } from '@playwright/test';
import { TEST_PIN } from '../playwright.config';
import { abreBandeja, watchErrors, SHOTS } from './helpers';

const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;

async function loginEnte(page: Page, path = '/ente/debug') {
  await page.goto(path);
  await page.locator('#pin-input').fill(TEST_PIN);
  await page.locator('#pin-btn').click();
  await expect(page.locator('#pin-screen')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
}

test.describe('Hito 11: más vida en el ente', () => {
  test('asiente mientras le hablas y al terminar', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.evaluate(() => window.__ente.talk.setMode('escuchando')); // como al abrir el micrófono
    await page.waitForTimeout(800);
    const n0 = await ente(page, (e) => e.stats.nods);
    // simula tu voz por el micrófono: sílabas (subidas y bajadas de volumen) durante 4 s
    await page.evaluate(async () => {
      const e = window.__ente.entity;
      for (let i = 0; i < 16; i++) {
        e.userLevel = i % 2 ? 0.02 : 0.4;
        await new Promise((r) => setTimeout(r, 250));
      }
      e.userLevel = 0;
    });
    const n1 = await ente(page, (e) => e.stats.nods);
    expect(n1 - n0).toBeGreaterThanOrEqual(1);
    await page.waitForTimeout(800); // y un último "te he oído"
    const n2 = await ente(page, (e) => e.stats.nods);
    expect(n2).toBeGreaterThan(n1);
    console.log('Cabeceos:', n0, '→', n1, '→', n2);
    expect(errors).toEqual([]);
  });

  test('al sacudir el móvil se desordena, se marea y se recompone', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.waitForTimeout(1200);
    const shake = () =>
      page.evaluate(async () => {
        const ev = () => new DeviceMotionEvent('devicemotion', { acceleration: { x: 22, y: 5, z: 3 }, accelerationIncludingGravity: { x: 22, y: 14, z: 3 }, interval: 16 });
        window.dispatchEvent(ev());
        await new Promise((r) => setTimeout(r, 200));
        window.dispatchEvent(ev());
      });
    await shake();
    await expect.poll(() => ente(page, (e) => e.stats.shakes)).toBe(1);
    await page.waitForTimeout(120);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h11-sacudida.png` });
    expect(await ente(page, (e) => e.entity.dizzy)).toBe(true);
    await page.waitForTimeout(700);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h11-mareado.png` });
    await page.waitForTimeout(1800);
    expect(await ente(page, (e) => e.entity.dizzy)).toBe(false);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h11-recompuesto.png` });
    expect(errors).toEqual([]);
  });

  test('ánimo según la hora: de noche más lento, tenue y azulado', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.evaluate(() => window.__ente.forceMood('dia'));
    await page.waitForTimeout(4000);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h11-dia.png` });
    await page.evaluate(() => window.__ente.forceMood('noche'));
    await page.waitForTimeout(5000);
    const m = await ente(page, (e) => e.mood);
    console.log('Ánimo:', m);
    expect(m.name).toBe('noche');
    expect(m.speed).toBeLessThan(0.75);
    expect(m.bright).toBeLessThan(0.8);
    await page.locator('#stage').screenshot({ path: `${SHOTS}/h11-noche.png` });
    // la hora real elige uno de los cuatro
    await page.evaluate(() => window.__ente.forceMood(null));
    expect(['mañana', 'dia', 'tarde', 'noche']).toContain(await ente(page, (e) => e.mood.name));
    expect(errors).toEqual([]);
  });

  test('mírame: enciende la cámara, carga el detector y sigue la cara', async () => {
    test.setTimeout(120_000);
    const browser = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] });
    try {
      const ctx = await browser.newContext({
        baseURL: test.info().project.use.baseURL,
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
        isMobile: true,
        hasTouch: true,
        permissions: ['camera'],
      });
      const p = await ctx.newPage();
      const errors = watchErrors(p);
      await loginEnte(p, '/ente');
      await abreBandeja(p);
      await p.locator('#mirame').click();
      await expect(p.locator('#mirame')).toHaveClass(/activo/, { timeout: 60_000 });
      // el detector analiza imágenes de la cámara (la falsa de Chrome es un dibujo de prueba)
      await expect.poll(() => ente(p, (e) => e.face.frames), { timeout: 30_000 }).toBeGreaterThan(5);
      console.log('Cámara:', await ente(p, (e) => e.face));
      // con una cara a la izquierda, los ojos van hacia allí
      await p.evaluate(() => {
        const e = window.__ente.entity;
        (window as unknown as { __faceTimer: number }).__faceTimer = window.setInterval(() => e.setFace(-0.9, 0.1), 100);
      });
      await p.waitForTimeout(2500);
      await p.locator('#stage').screenshot({ path: `${SHOTS}/h11-mirame-izquierda.png` });
      expect(await ente(p, (e) => e.face.visible)).toBe(true);
      await abreBandeja(p);
      await p.locator('#mirame').click();
      await expect(p.locator('#mirame')).not.toHaveClass(/activo/);
      expect(await ente(p, (e) => e.face.on)).toBe(false);
      expect(errors.filter((x) => !/WebGL|GPU|gl_|XNNPACK|TensorFlow/i.test(x))).toEqual([]);
    } finally {
      await browser.close();
    }
  });
});
