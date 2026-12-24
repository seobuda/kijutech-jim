import { test, expect, type Page } from '@playwright/test';
import { TEST_PIN } from '../playwright.config';
import { abreBandeja, watchErrors, SHOTS } from './helpers';

const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;
async function loginEnte(page: Page, path = '/ente') {
  await page.goto(path);
  await page.locator('#pin-input').fill(TEST_PIN);
  await page.locator('#pin-btn').click();
  await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
  await page.evaluate(() => (document.querySelector('.ente-bienvenida .cerrar') as HTMLElement | null)?.click());
}

test.describe('Hito 18: cuerpo 3D, estado honesto e interfaz nueva', () => {
  test('en reposo no dice que escucha: el micrófono está cerrado y lo cuenta', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    expect(await ente(page, (e) => e.entity.mode)).toBe('reposo');
    await expect(page.locator('#estado')).toHaveText('Micrófono cerrado');
    await expect(page.locator('#subtitulo')).toHaveText('Estoy aquí');
    // cada estado se ve distinto (otra forma), no solo se lee
    const fotos: Buffer[] = [];
    for (const m of ['reposo', 'escuchando', 'pensando', 'trabajando'] as const) {
      await page.evaluate((x) => window.__ente.talk.setMode(x), m);
      await page.waitForTimeout(1300);
      fotos.push(await page.locator('#stage').screenshot({ path: `${SHOTS}/h18-${m}.png` }));
    }
    expect(new Set(fotos.map((b) => b.toString('base64'))).size).toBe(4);
    await page.evaluate(() => window.__ente.talk.enCalma());
    expect(await ente(page, (e) => e.entity.mode)).toBe('reposo');
    expect(errors).toEqual([]);
  });

  test('dos controles fijos; el resto sale de «Escribir». Texto y dianas con tamaño de sobra', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    await expect(page.locator('#barra button')).toHaveCount(2);
    for (const id of ['texto', 'foto', 'mirame', 'conversar', 'silencio', 'ajustes']) await expect(page.locator(`#${id}`)).toBeHidden();
    const mide = () =>
      page.evaluate(() => {
        const mal: string[] = [];
        for (const el of document.querySelectorAll<HTMLElement>('#app *')) {
          const r = el.getBoundingClientRect();
          if (!r.width || !el.checkVisibility() || el.closest('.solo-lector')) continue;
          const propio = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
          if (propio && parseFloat(getComputedStyle(el).fontSize) < 15) mal.push(`letra pequeña: ${el.id || el.className} «${el.textContent}»`);
          if (el.matches('button, a, input') && (r.height < 44 || r.width < 44)) mal.push(`diana pequeña: ${el.id || el.className} ${r.width}x${r.height}`);
          if (el.matches('#bottom *') && (r.left < 0 || r.right > innerWidth || r.bottom > innerHeight)) mal.push(`se sale: ${el.id}`);
        }
        return mal;
      });
    expect(await mide()).toEqual([]);
    // las ideas caben en una sola fila
    const ys = await page.locator('#fichas button').evaluateAll((b) => b.map((x) => Math.round(x.getBoundingClientRect().top)));
    expect(ys.length).toBe(3);
    expect(new Set(ys).size).toBe(1);
    // y las del mapa, también
    await page.evaluate(() => window.__ente.corroCtl.mapa([{ nombre: 'Uno', peso: 1, urgente: false, notas: [], enlaces: [] }]));
    await expect(page.getByRole('button', { name: '¿Qué va primero?' })).toBeVisible();
    const ym = await page.locator('#fichas button').evaluateAll((b) => b.map((x) => Math.round(x.getBoundingClientRect().top)));
    expect(new Set(ym).size).toBe(1);
    await page.getByRole('button', { name: 'Recoger' }).click();
    await abreBandeja(page);
    await page.waitForTimeout(400);
    expect(await mide()).toEqual([]);
    await expect(page.locator('#texto')).toBeFocused();
    await page.screenshot({ path: `${SHOTS}/h18-bandeja.png` });
    await page.locator('#escribir').click();
    await expect(page.locator('#bandeja')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('cuerpo en 3D, y en 2D si el móvil no tiene WebGL', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page, '/ente/debug');
    expect(await ente(page, (e) => e.entity.en3d)).toBe(true);
    await expect(page.locator('canvas.ente-cuerpo')).toHaveCount(1);
    await page.goto('/ente/debug?sin3d');
    await page.locator('#pin-btn').click();
    await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
    expect(await ente(page, (e) => e.entity.en3d)).toBe(false);
    await expect(page.locator('canvas.ente-cuerpo')).toHaveCount(0);
    await page.getByRole('button', { name: 'ayudantes', exact: true }).click();
    await page.waitForTimeout(5000);
    await page.screenshot({ path: `${SHOTS}/h18-2d-ayudantes.png` });
    expect((await ente(page, (e) => e.corro)).cuerpos.length).toBe(3);
    expect(errors).toEqual([]);
  });

  test('la tienda: un producto cada vez, con el ente de marco', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page, '/ente/debug');
    await page.getByRole('button', { name: '🛒 galería' }).click();
    await expect.poll(() => ente(page, (e) => e.shape)).toBe('marco');
    await page.waitForTimeout(1500);
    const foto = (await page.locator('.gal-foto').first().boundingBox())!;
    const centro = await ente(page, (e) => e.entity.center);
    expect(Math.abs(foto.x + foto.width / 2 - centro.x)).toBeLessThan(4);
    expect(Math.abs(foto.y + foto.height / 2 - centro.y)).toBeLessThan(6);
    await page.locator('.gal-ficha').first().getByRole('button', { name: 'Otra' }).click();
    await expect(page.locator('.gal-cuenta')).toHaveText('2 de 3');
    await page.waitForTimeout(1500);
    const foto2 = (await page.locator('.gal-foto').nth(1).boundingBox())!;
    const marco = await page.evaluate(() => window.__ente.entity.shape.spec as { y: number; h: number });
    expect(Math.abs(marco.h - foto2.height)).toBeLessThan(3);
    expect(Math.abs(marco.y - foto2.y)).toBeLessThan(3);
    await page.screenshot({ path: `${SHOTS}/h18-tienda.png` });
    expect(errors).toEqual([]);
  });

  test('un fotograma con la hora atrasada no rompe el dibujo', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page);
    // al cargar con el equipo ocupado, un fotograma puede llegar con una hora anterior a la apuntada
    await page.evaluate(async () => {
      const e = window.__ente.entity as unknown as { last: number };
      window.__ente.talkCtl.setMode('pensando'); // en reposo ese fotograma se salta
      for (let i = 0; i < 20; i++) {
        e.last = performance.now() + 1500;
        await new Promise((r) => requestAnimationFrame(r));
      }
    });
    await page.waitForTimeout(500);
    expect(errors).toEqual([]);
  });
});
