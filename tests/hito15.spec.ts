import { test, expect, type Page } from '@playwright/test';
import type http from 'node:http';
import { TEST_PIN } from '../playwright.config';
import { watchErrors, SHOTS } from './helpers';
import { extractText } from '../server/fichas.js';
import { startShop, precios, SHOP } from './tienda';

const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;
const send = (page: Page, msg: string) => page.evaluate((m) => window.__ente.talk.send(m), msg);

async function loginEnte(page: Page, path = '/ente') {
  await page.goto(path);
  await page.locator('#pin-input').fill(TEST_PIN);
  await page.locator('#pin-btn').click();
  await expect(page.locator('#pin-screen')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
}

test.describe('Hito 15: el becario, segunda parte', () => {
  let shop: http.Server;
  test.beforeAll(async () => {
    shop = await startShop();
  });
  test.afterAll(() => shop.close());

  test('lectura de páginas: se queda con el artículo, sin menús ni pie', () => {
    return fetch(`${SHOP}/articulo`)
      .then((r) => r.text())
      .then((html) => {
        const p = extractText(html, `${SHOP}/articulo`);
        expect(p.titulo).toMatch(/cómo elegir una caja de PC de madera/i);
        expect(p.sitio).toBe('Revista Hardware');
        expect(p.fecha).toBe('2026-11-02');
        expect(p.texto).toContain('flujo de aire');
        expect(p.texto).toContain('formato ATX si es tu primer montaje');
        expect(p.texto).not.toMatch(/Iniciar sesión|Aviso legal/);
      });
  });

  test('pantalla: comparativa, documento con copiar, favoritos que sobreviven a recargar', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const errors = watchErrors(page);
    await loginEnte(page, '/ente/debug');
    await page.getByRole('button', { name: '📊 comparar' }).click();
    await expect(page.locator('#ente-hoja table tbody tr')).toHaveCount(5); // precio + 4 filas
    await expect(page.locator('#ente-hoja thead th.recomendada')).toContainText('mi elección');
    await page.waitForTimeout(800);
    const tabla = (await page.locator('#ente-hoja').boundingBox())!;
    const bottom = (await page.locator('#bottom').boundingBox())!;
    expect(tabla.y + tabla.height).toBeLessThanOrEqual(bottom.y + 1);
    await page.screenshot({ path: `${SHOTS}/h15-comparativa.png` });

    await page.getByRole('button', { name: '📝 email' }).click();
    await expect(page.locator('#ente-hoja .hoja-texto')).toContainText('Nogal Air');
    await page.getByRole('button', { name: 'Copiar' }).click();
    await expect(page.getByRole('button', { name: 'Copiado ✓' })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('plazo de entrega');
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SHOTS}/h15-documento.png` });
    await page.getByRole('button', { name: 'Cerrar' }).click();
    await expect(page.locator('#ente-hoja')).toBeHidden();

    // favoritos con el corazón
    await page.getByRole('button', { name: '🛒 galería' }).click();
    await page.locator('#ente-galeria .gal-ficha').nth(1).getByRole('button', { name: 'Guardar en favoritos' }).click();
    expect((await ente(page, (e) => e.favoritos)).map((f) => f.nombre)).toEqual(['Torre Roble Mini ITX']);
    expect(await ente(page, (e) => e.contextLine())).toContain('favoritos guardados: 1. Torre Roble Mini ITX (119,90 €)');
    await page.reload();
    await page.locator('#pin-btn').click(); // tras recargar sale "Empezar" (desbloquea el audio)
    await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
    expect((await ente(page, (e) => e.favoritos)).map((f) => f.nombre)).toEqual(['Torre Roble Mini ITX']);
    expect(errors).toEqual([]);
  });

  test('Claude: compara, guarda, vigila el precio y avisa cuando baja', async ({ page }) => {
    test.setTimeout(240_000);
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.evaluate(() => localStorage.removeItem('ente-vigilados'));
    const r1 = await send(page, `Enséñame estas dos cajas: ${SHOP}/caja-nogal y ${SHOP}/torre-roble`);
    expect(r1.tools.map((t) => t.name)).toContain('mostrar_productos');

    const r2 = await send(page, 'Compárame las dos: ¿en qué se diferencian?');
    console.log('Comparar:', r2.text, JSON.stringify(r2.tools.find((t) => t.name === 'comparar_productos')?.input));
    expect(r2.tools.map((t) => t.name)).toContain('comparar_productos');
    expect(await ente(page, (e) => e.hoja.kind)).toBe('comparativa');
    // la tabla usa los datos de las fichas (formato que publica la tienda)
    await expect(page.locator('#ente-hoja')).toContainText('Mini-ITX');
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${SHOTS}/h15-claude-comparativa.png` });

    const r3 = await send(page, 'Guárdame la de nogal en favoritos y vigílame su precio, avísame si baja de 140 euros');
    console.log('Guardar y vigilar:', r3.text, JSON.stringify(r3.tools.map((t) => [t.name, t.input])));
    expect(r3.tools.map((t) => t.name)).toEqual(expect.arrayContaining(['guardar_favorito', 'vigilar_precio']));
    expect((await ente(page, (e) => e.favoritos)).map((f) => f.nombre)).toContain('Caja Nogal Air ATX');
    const v = await ente(page, (e) => e.vigilados.list);
    expect(v).toHaveLength(1);
    expect(v[0]).toMatchObject({ nombre: 'Caja Nogal Air ATX', objetivo: 140, precioNum: 149.9 });

    // la tienda baja el precio: al comprobar, aviso automático y el ente lo cuenta
    precios.nogal = 129.9;
    const before = await ente(page, (e) => e.replies.length);
    const avisos = await ente(page, (e) => e.watchCtl.check(true));
    expect(avisos[0]).toMatch(/Caja Nogal Air ATX ha bajado a 129,90\s€/);
    await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: 60_000 }).toBeGreaterThan(before);
    await expect.poll(() => ente(page, (e) => e.busy), { timeout: 60_000 }).toBe(false);
    const aviso = await ente(page, (e) => e.replies[e.replies.length - 1]);
    console.log('Aviso:', aviso.user, '→', aviso.text);
    expect(aviso.text).toMatch(/129/);
    // no se repite el aviso mientras siga por debajo
    expect(await ente(page, (e) => e.watchCtl.check(true))).toEqual([]);
    precios.nogal = 149.9;
    expect(errors).toEqual([]);
  });

  test('Claude: lee un artículo y lo resume; redacta un email en pantalla', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await loginEnte(page);
    const r1 = await send(page, `Léete este artículo y dime lo importante: ${SHOP}/articulo`);
    console.log('Resumen:', r1.text, JSON.stringify(r1.tools.map((t) => t.name)));
    expect(r1.tools.map((t) => t.name)).toContain('leer_pagina');
    // dice cosas que solo están en el artículo
    expect(r1.text).toMatch(/aire|listones|ATX|maciza/i);

    const r2 = await send(page, 'Redáctame un email para la tienda Madera Shop preguntando si tienen la Caja Nogal Air en stock y cuánto tarda el envío a Madrid. Firma como Ana.');
    console.log('Email:', r2.text);
    const doc = r2.tools.find((t) => t.name === 'mostrar_documento');
    expect(doc).toBeTruthy();
    const h = await ente(page, (e) => e.hoja);
    expect(h.kind).toBe('documento');
    expect(h.texto).toMatch(/Nogal Air/);
    expect(h.texto).toMatch(/Ana/);
    // en voz no lo lee entero
    expect(r2.text.length).toBeLessThan(h.texto.length);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${SHOTS}/h15-claude-email.png` });
    expect(errors).toEqual([]);
  });

  test('Claude: foto de un producto → "¿dónde lo compro?" → busca y enseña fichas', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await loginEnte(page);
    // "foto" de una caja de producto con la marca y el modelo bien legibles
    const jpeg = await page.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 640;
      c.height = 480;
      const g = c.getContext('2d')!;
      g.fillStyle = '#d9d4cc';
      g.fillRect(0, 0, 640, 480);
      g.fillStyle = '#1b1b1b';
      g.fillRect(150, 60, 340, 360);
      g.fillStyle = '#fff';
      g.font = 'bold 34px sans-serif';
      g.textAlign = 'center';
      g.fillText('logitech', 320, 150);
      g.font = 'bold 44px sans-serif';
      g.fillText('MX Master 3S', 320, 230);
      g.font = '22px sans-serif';
      g.fillText('Performance Wireless Mouse', 320, 280);
      return c.toDataURL('image/jpeg', 0.85).replace(/^data:image\/jpeg;base64,/, '');
    });
    const r = await page.evaluate((img) => window.__ente.talk.send('¿Dónde puedo comprar esto y cuánto cuesta?', { imagen: img }), jpeg);
    console.log('Foto → búsquedas:', r.searches, '\n  fichas:', JSON.stringify((r.tools.find((t) => t.name === 'mostrar_productos')?.input.productos as { nombre: string; precio: string }[] | undefined)?.map((p) => `${p.nombre} | ${p.precio}`)), '\n  texto:', r.text);
    expect(r.searches.join(' ')).toMatch(/MX Master/i);
    expect(r.tools.map((t) => t.name)).toContain('mostrar_productos');
    await expect.poll(() => ente(page, (e) => e.galeria.cargadas), { timeout: 20_000 }).toBeGreaterThanOrEqual(1);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${SHOTS}/h15-foto-comprar.png` });
    expect(errors.filter((e) => !/Failed to load resource/.test(e))).toEqual([]);
  });
});
