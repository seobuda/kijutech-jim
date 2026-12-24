import { test, expect, type Page } from '@playwright/test';
import http from 'node:http';
import fs from 'node:fs';
import { TEST_PIN, TEST_PORT } from '../playwright.config';
import { watchErrors, SHOTS } from './helpers';
import { parseFicha, assertPublicUrl, formatPrecio } from '../server/fichas.js';

const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;

async function loginEnte(page: Page, path = '/ente') {
  await page.goto(path);
  await page.locator('#pin-input').fill(TEST_PIN);
  await page.locator('#pin-btn').click();
  await expect(page.locator('#pin-screen')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
}

// --- Una tienda de mentira en localhost: dos fichas con JSON-LD, una con solo Open Graph, fotos PNG ---
const SHOP_PORT = 3199;
const SHOP = `http://localhost:${SHOP_PORT}`;
const PNG_A = fs.readFileSync('public/icon-512.png');
const PNG_B = fs.readFileSync('public/ente-512.png');

const pagina = (head: string) => `<!doctype html><html><head><meta charset="utf-8">${head}</head><body><h1>Tienda</h1></body></html>`;
const SHOP_PAGES: Record<string, string> = {
  '/caja-nogal': pagina(`
    <title>Caja Nogal Air | Tienda Madera</title>
    <meta property="og:site_name" content="Tienda Madera">
    <script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'Organization', name: 'Tienda Madera' },
        {
          '@type': 'Product',
          name: 'Caja Nogal Air con frontal de madera y cristal',
          brand: { '@type': 'Brand', name: 'Nogal' },
          image: [`${SHOP}/fotos/a1.png`, { '@type': 'ImageObject', url: '/fotos/a2.png' }, `${SHOP}/fotos/rota.png`],
          aggregateRating: { ratingValue: '4.7', reviewCount: '128' },
          offers: { '@type': 'Offer', price: '149.90', priceCurrency: 'EUR', availability: 'https://schema.org/InStock' },
        },
      ],
    })}</script>`),
  '/torre-roble': pagina(`
    <title>Torre Roble</title>
    <script type="application/ld+json">{"@context":"https://schema.org","@type":"Product","name":"Torre Roble Mini &amp; Cristal","image":"${SHOP}/fotos/b1.png","offers":{"@type":"AggregateOffer","lowPrice":"1.299,00","highPrice":"1.399,00","priceCurrency":"EUR","offers":[{"@type":"Offer","availability":"https://schema.org/OutOfStock"}]}}</script>`),
  '/solo-og': pagina(`
    <meta property="og:title" content="Chasis Haya &quot;Pro&quot;">
    <meta property="og:image" content="/fotos/b1.png">
    <meta property="product:price:amount" content="99,5">
    <meta property="product:price:currency" content="EUR">`),
  '/sin-nada': pagina('<title>Página sin fotos</title>'),
  '/foto-svg': pagina(`<meta property="og:title" content="Con SVG"><meta property="og:image" content="${SHOP}/fotos/x.svgimg">`),
};

function startShop(): Promise<http.Server> {
  const server = http.createServer((req, res) => {
    const url = req.url ?? '/';
    if (url === '/fotos/a1.png' || url === '/fotos/a2.png') return res.writeHead(200, { 'Content-Type': 'image/png' }).end(PNG_A);
    if (url === '/fotos/b1.png') return res.writeHead(200, { 'Content-Type': 'image/png' }).end(PNG_B);
    // un SVG que se hace pasar por imagen: el proxy no debe servirlo nunca
    if (url === '/fotos/x.svgimg') return res.writeHead(200, { 'Content-Type': 'image/png' }).end('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const html = SHOP_PAGES[url];
    if (html) return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    res.writeHead(404).end('no');
  });
  return new Promise((r) => server.listen(SHOP_PORT, () => r(server)));
}

test.describe('Hito 14: el becario (fichas de producto con foto)', () => {
  test('lee la ficha: JSON-LD (@graph, ImageObject, AggregateOffer) y Open Graph', () => {
    const a = parseFicha(SHOP_PAGES['/caja-nogal'], `${SHOP}/caja-nogal`);
    expect(a).toMatchObject({ nombre: 'Caja Nogal Air con frontal de madera y cristal', marca: 'Nogal', precio: 149.9, moneda: 'EUR', disponibilidad: 'en stock', tienda: 'Tienda Madera', esProducto: true });
    expect(a.valoracion).toEqual({ nota: 4.7, de: 5, opiniones: 128 });
    expect(a.fotos).toEqual([`${SHOP}/fotos/a1.png`, `${SHOP}/fotos/a2.png`, `${SHOP}/fotos/rota.png`]);
    expect(formatPrecio(a.precio, a.moneda)).toMatch(/^149,90\s€$/);

    const b = parseFicha(SHOP_PAGES['/torre-roble'], `${SHOP}/torre-roble`);
    expect(b).toMatchObject({ nombre: 'Torre Roble Mini & Cristal', precio: 1299, disponibilidad: 'agotado' });
    expect(formatPrecio(b.precio, b.moneda)).toMatch(/^1\.?299\s€$/);

    const c = parseFicha(SHOP_PAGES['/solo-og'], `${SHOP}/solo-og`);
    expect(c).toMatchObject({ nombre: 'Chasis Haya "Pro"', precio: 99.5, moneda: 'EUR', fotos: [`${SHOP}/fotos/b1.png`] });

    expect(parseFicha(SHOP_PAGES['/sin-nada'], `${SHOP}/sin-nada`)).toMatchObject({ fotos: [], esProducto: false });
  });

  test('solo abre direcciones públicas (nada de la red local)', async () => {
    for (const u of ['http://127.0.0.1/', 'http://localhost:3100/api/health', 'http://10.0.0.1/', 'http://169.254.169.254/latest/meta-data/', 'http://192.168.1.1/', 'http://[::1]/', 'file:///etc/passwd', 'ftp://example.com/', 'http://user:pw@example.com/']) {
      await expect(assertPublicUrl(u), u).rejects.toThrow();
    }
  });

  test('galería en pantalla: tarjetas, ficha con fotos que se pasan y volver (panel de pruebas)', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page, '/ente/debug');
    await page.getByRole('button', { name: '🛒 galería' }).click();
    const cards = page.locator('#ente-galeria .gal-ficha');
    await expect(cards).toHaveCount(3);
    await expect.poll(() => ente(page, (e) => e.galeria.cargadas)).toBeGreaterThanOrEqual(3);
    await page.waitForTimeout(900);
    await page.screenshot({ path: `${SHOTS}/h14-galeria.png` });
    // la tarjeta entera cabe en pantalla y no tapa los controles
    const box = (await cards.first().boundingBox())!;
    const bottom = (await page.locator('#bottom').boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(bottom.y);
    expect(box.x).toBeGreaterThanOrEqual(0);
    // tocar una tarjeta abre su ficha
    await expect(page.locator('#ente-galeria .gal-cuenta')).toHaveText('1 de 3');
    await cards.nth(2).click();
    await expect(page.locator('#ente-galeria.abierta')).toBeVisible();
    expect(await ente(page, (e) => e.galeria.abierto)).toBe(3);
    await expect(page.locator('#ente-galeria .gal-contador')).toHaveText('1 de 3');
    await ente(page, (e) => e.galleryCtl.goToPhoto(1));
    await expect(page.locator('#ente-galeria .gal-contador')).toHaveText('2 de 3');
    expect(await ente(page, (e) => e.contextLine())).toContain('el usuario mira la ficha 3, foto 2');
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${SHOTS}/h14-ficha.png` });
    // el enlace abre la tienda en otra pestaña, sin pasarle nada
    const link = page.locator('#ente-galeria .gal-tienda');
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', /noopener/);
    await page.getByRole('button', { name: 'Volver a la galería' }).click();
    await expect(cards).toHaveCount(3);
    // otra forma recoge la galería
    await page.getByRole('button', { name: '🐶' }).click();
    await expect(page.locator('#ente-galeria')).toBeHidden();
    expect(errors).toEqual([]);
  });

  test('Claude abre las fichas de la tienda (fotos por el proxy), filtra y enseña más fotos', async ({ page, request }) => {
    test.setTimeout(150_000);
    const shop = await startShop();
    try {
      const errors = watchErrors(page);
      await loginEnte(page);
      const r1 = await ente(page, (e) =>
        e.talk.send(
          'Te paso tres fichas de cajas de PC de mi tienda, enséñamelas: http://localhost:3199/caja-nogal , http://localhost:3199/torre-roble y http://localhost:3199/sin-nada',
        ),
      );
      console.log('Respuesta 1:', r1.text, JSON.stringify(r1.tools.map((t) => t.name)));
      expect(r1.error).toBeUndefined();
      expect(r1.tools.map((t) => t.name)).toContain('mostrar_productos');
      const g = await ente(page, (e) => e.galeria);
      expect(g.visible).toBe(true);
      // la página sin fotos no se enseña; las otras dos sí, con los datos de la página
      expect(g.items.map((p) => p.nombre)).toEqual(expect.arrayContaining(['Caja Nogal Air con frontal de madera y cristal', 'Torre Roble Mini & Cristal']));
      expect(g.items.find((p) => p.nombre.startsWith('Caja Nogal'))?.precio).toMatch(/149,90/);
      expect(g.items.every((p) => p.fotos.every((f) => f.startsWith('/api/img?')))).toBe(true);
      // las fotos llegan por el proxy (la rota se salta y se enseña la siguiente)
      await expect.poll(() => ente(page, (e) => e.galeria.cargadas), { timeout: 15_000 }).toBeGreaterThanOrEqual(2);
      // dice el precio que viene de la página, no uno inventado
      expect(r1.text).toMatch(/149|1\.?299|mil doscientos/i);
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${SHOTS}/h14-claude-galeria.png` });

      const r2 = await ente(page, (e) => e.talk.send('Enséñame más fotos de la caja de nogal'));
      console.log('Respuesta 2:', r2.text, JSON.stringify(r2.tools));
      expect(r2.tools.map((t) => t.name)).toContain('ver_producto');
      await expect.poll(() => ente(page, (e) => e.galeria.abierto)).toBeGreaterThan(0);
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${SHOTS}/h14-claude-ficha.png` });

      const r3 = await ente(page, (e) => e.talk.send('Quita la que está agotada'));
      console.log('Respuesta 3:', r3.text, JSON.stringify(r3.tools.map((t) => t.name)));
      await expect.poll(() => ente(page, (e) => e.galeria.items.map((p) => p.nombre))).toEqual(['Caja Nogal Air con frontal de madera y cristal']);

      // el proxy solo sirve fotos firmadas por el servidor, y nunca SVG
      const foto = (await ente(page, (e) => e.galeria.items[0].fotos[0])) as string;
      const ok = await page.request.get(foto);
      expect(ok.status()).toBe(200);
      expect(ok.headers()['content-type']).toBe('image/png');
      const falsa = foto.replace(/f=[^&]+/, 'f=AAAAAAAAAAAAAAAAAAAAAA');
      expect((await page.request.get(falsa)).status()).toBe(403);
      const otra = foto.replace(encodeURIComponent(`${SHOP}/fotos/a1.png`), encodeURIComponent(`http://localhost:${TEST_PORT}/api/uso`));
      expect((await page.request.get(otra)).status()).toBe(403);
      // sin PIN no hay fotos
      expect((await request.get(`http://localhost:${TEST_PORT}${foto}`, { headers: { cookie: '' } })).status()).toBe(401);
      expect(errors).toEqual([]);
    } finally {
      shop.close();
    }
  });

  test('una "foto" que en realidad es un SVG nunca llega a la pantalla', async ({ page }) => {
    const shop = await startShop();
    try {
      const errors = watchErrors(page);
      await loginEnte(page);
      // el servidor comprueba las fotos antes de enseñar la ficha: el SVG (con script) se descarta
      const r = await ente(page, (e) => e.talk.send('Enséñame esta ficha: http://localhost:3199/foto-svg'));
      console.log('SVG:', r.text, JSON.stringify(r.tools.map((t) => t.name)));
      expect(r.tools.map((t) => t.name)).not.toContain('mostrar_productos');
      expect(await ente(page, (e) => e.galeria.visible)).toBe(false);
      expect(errors).toEqual([]);
    } finally {
      shop.close();
    }
  });

  test('encargo real: busca una caja de PC con cristal y madera y la enseña con foto y precio', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await loginEnte(page);
    const r = await ente(page, (e) => e.talk.send('Búscame una foto de la caja de PC con cristal y madera más top'));
    console.log('Búsquedas:', r.searches);
    console.log('Herramientas:', JSON.stringify(r.tools.map((t) => (t.name === 'mostrar_productos' ? { n: t.name, p: (t.input.productos as { nombre: string; precio: string; tienda: string; fotos: string[] }[]).map((p) => `${p.nombre} | ${p.precio} | ${p.tienda} | ${p.fotos.length} fotos`) } : t.name))));
    console.log('Texto:', r.text);
    expect(r.error).toBeUndefined();
    expect(r.searches.length).toBeGreaterThan(0);
    expect(r.tools.map((t) => t.name)).toContain('mostrar_productos');
    await expect.poll(() => ente(page, (e) => e.galeria.cargadas), { timeout: 20_000 }).toBeGreaterThanOrEqual(1);
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${SHOTS}/h14-real.png` });
    expect(errors.filter((e) => !/Failed to load resource/.test(e))).toEqual([]);
  });
});
