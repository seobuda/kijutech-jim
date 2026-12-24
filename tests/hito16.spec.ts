import { test, expect, type Page } from '@playwright/test';
import type http from 'node:http';
import https from 'node:https';
import crypto from 'node:crypto';
import selfsigned from 'selfsigned';
// @ts-expect-error sin tipos: la misma librería que usa web-push para cifrar
import ece from 'http_ece';
import { TEST_PIN, TEST_PORT } from '../playwright.config';
import { watchErrors, SHOTS } from './helpers';
import { startShop, precios, SHOP } from './tienda';

const BASE = `http://localhost:${TEST_PORT}`;
const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;

async function loginEnte(page: Page, path = '/') {
  await page.goto(path);
  await page.locator('#pin-input').fill(TEST_PIN);
  await page.locator('#pin-btn').click();
  await expect(page.locator('#pin-screen')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
}

async function apiLogin() {
  const r = await fetch(`${BASE}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: TEST_PIN }) });
  return (r.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ');
}
const post = (cookie: string, path: string, body: unknown) =>
  fetch(`${BASE}${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(body) });

/** Un servicio de push de mentira: guarda lo que le llega y lo descifra con las claves del "móvil". */
async function fakePushService(port: number) {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  const auth = crypto.randomBytes(16);
  const received: { path: string; headers: http.IncomingHttpHeaders; payload: Record<string, string> }[] = [];
  let status = 201;
  // los servicios de push reales son https: este también (certificado propio solo para la prueba)
  const pems = await selfsigned.generate([{ name: 'commonName', value: 'localhost' }], { days: 1 });
  const server = https.createServer({ key: pems.private, cert: pems.cert }, (req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      try {
        const plain = ece.decrypt(Buffer.concat(chunks), { version: 'aes128gcm', privateKey: ecdh, authSecret: auth });
        received.push({ path: req.url ?? '', headers: req.headers, payload: JSON.parse(plain.toString('utf8')) });
      } catch (err) {
        received.push({ path: req.url ?? '', headers: req.headers, payload: { error: String(err) } });
      }
      res.writeHead(status).end();
    });
  });
  await new Promise<void>((r) => server.listen(port, r));
  return {
    server,
    received,
    setStatus: (s: number) => (status = s),
    subscription: (path = '/push/movil-1') => ({
      endpoint: `https://localhost:${port}${path}`,
      keys: { p256dh: ecdh.getPublicKey().toString('base64url'), auth: auth.toString('base64url') },
    }),
  };
}

test.describe('Hito 16: recordatorios y avisos con la app cerrada', () => {
  test('Web Push: recordatorio vencido y bajada de precio llegan cifrados; lo avisado queda pendiente', async () => {
    const shop = await startShop();
    const push = await fakePushService(3197);
    try {
      const cookie = await apiLogin();
      const deviceId = crypto.randomUUID();
      // la clave pública VAPID existe y la suscripción a una dirección local de verdad se rechaza
      expect(((await (await fetch(`${BASE}/api/avisos/clave`, { headers: { cookie } })).json()) as { publicKey: string }).publicKey).toMatch(/^[A-Za-z0-9_-]{80,}$/);
      expect((await post(cookie, '/api/avisos/suscribir', { deviceId, subscription: { endpoint: 'https://10.0.0.1/push', keys: { p256dh: 'x', auth: 'y' } } })).status).toBe(400);
      expect((await post(cookie, '/api/avisos/suscribir', { deviceId, subscription: push.subscription() })).status).toBe(200);
      // sin PIN, nada
      expect((await fetch(`${BASE}/api/avisos/sincronizar`, { method: 'POST' })).status).toBe(401);

      // un recordatorio que ya toca y uno de mañana; un precio vigilado
      precios.nogal = 149.9;
      const ahora = Date.now();
      let r = await post(cookie, '/api/avisos/sincronizar', {
        deviceId,
        recordatorios: [
          { id: 'rec-1', texto: 'Llamar al gestor', at: ahora - 1000 },
          { id: 'rec-2', texto: 'Comprar pan', at: ahora + 86_400_000 },
        ],
        vigilados: [{ url: `${SHOP}/caja-nogal`, nombre: 'Caja Nogal Air ATX', precioNum: 149.9, precio: '149,90 €', moneda: 'EUR', objetivo: 140, comprobado: ahora }],
      });
      expect(r.status).toBe(200);
      await post(cookie, '/api/avisos/_tick', { deviceId });
      expect(push.received).toHaveLength(1);
      expect(push.received[0].path).toBe('/push/movil-1');
      expect(push.received[0].headers.authorization).toMatch(/^vapid t=.+, k=/);
      expect(push.received[0].payload).toMatchObject({ tipo: 'recordatorio', id: 'rec-1', cuerpo: 'Llamar al gestor' });
      expect(push.received[0].payload.aviso).toMatch(/Recordatorio: Llamar al gestor/);

      // la tienda baja el precio por debajo del objetivo: aviso de precio (una sola vez)
      precios.nogal = 129.9;
      await post(cookie, '/api/avisos/_tick', { deviceId, precios: true });
      expect(push.received).toHaveLength(2);
      expect(push.received[1].payload).toMatchObject({ tipo: 'precio' });
      expect(push.received[1].payload.cuerpo).toMatch(/Ha bajado a 129,90\s€ \(el objetivo era 140\s€\)/);
      await post(cookie, '/api/avisos/_tick', { deviceId, precios: true });
      expect(push.received).toHaveLength(2);

      // al abrir la app: lo avisado llega como pendiente (una vez) y el precio nuevo vuelve al móvil
      r = await post(cookie, '/api/avisos/sincronizar', { deviceId });
      const s = (await r.json()) as { pendientes: { id: string; aviso: string }[]; vigilados: { precioNum: number; avisado: boolean }[]; avisos: boolean };
      expect(s.pendientes.map((p) => p.id)).toEqual(['rec-1', expect.stringMatching(/^precio-/)]);
      expect(s.vigilados[0]).toMatchObject({ precioNum: 129.9, avisado: true });
      expect(s.avisos).toBe(true);
      expect(((await (await post(cookie, '/api/avisos/sincronizar', { deviceId })).json()) as { pendientes: unknown[] }).pendientes).toEqual([]);

      // el servicio de push dice que la suscripción ya no existe: se olvida
      push.setStatus(410);
      expect(((await (await post(cookie, '/api/avisos/probar', { deviceId })).json()) as { ok: boolean }).ok).toBe(false);
      expect((await post(cookie, '/api/avisos/probar', { deviceId })).status).toBe(400);
    } finally {
      precios.nogal = 149.9;
      shop.close();
      push.server.close();
    }
  });

  test('Claude pone un recordatorio, suena a su hora con la app abierta y el ente lo dice', async ({ page }) => {
    test.setTimeout(240_000);
    const errors = watchErrors(page);
    await loginEnte(page);
    await page.evaluate(() => localStorage.removeItem('ente-recordatorios'));
    const t0 = Date.now();
    const r = await page.evaluate(() => window.__ente.talk.send('Recuérdame dentro de un minuto que tengo que beber agua'));
    console.log('Recordatorio:', r.text, JSON.stringify(r.tools.map((t) => [t.name, t.input])));
    expect(r.tools.map((t) => t.name)).toContain('recordatorio');
    const rec = await ente(page, (e) => e.recordatorios.list);
    expect(rec).toHaveLength(1);
    expect(rec[0].texto).toMatch(/agua/i);
    // "dentro de un minuto": entre 0 y 2,5 minutos desde que se pidió (Claude redondea al minuto)
    expect(rec[0].at - t0).toBeGreaterThan(-30_000);
    expect(rec[0].at - t0).toBeLessThan(150_000);
    expect(await ente(page, (e) => e.contextLine())).toMatch(/recordatorios: 1\. .*agua/i);
    await page.screenshot({ path: `${SHOTS}/h16-recordatorio.png` });

    // suena a su hora: aviso automático y el ente lo dice
    await expect.poll(() => ente(page, (e) => e.recordatorios.disparados), { timeout: 170_000, intervals: [2000] }).toBe(1);
    await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: 60_000 }).toBeGreaterThan(1);
    await expect.poll(() => ente(page, (e) => e.busy), { timeout: 60_000 }).toBe(false);
    const aviso = await ente(page, (e) => e.replies[e.replies.length - 1]);
    console.log('Aviso:', aviso.user, '→', aviso.text);
    expect(aviso.user).toMatch(/Recordatorio: .*agua/i);
    expect(aviso.text).toMatch(/agua/i);
    expect(await ente(page, (e) => e.contextLine())).not.toMatch(/recordatorios:/);

    // hora concreta: "mañana a las nueve" → mañana 09:00 en la hora del móvil
    const r2 = await page.evaluate(() => window.__ente.talk.send('Recuérdame mañana a las nueve llamar al gestor'));
    console.log('Mañana:', r2.text, JSON.stringify(r2.tools.map((t) => t.input)));
    const manana = await page.evaluate(() => {
      const d = new Date();
      return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 9, 0).getTime();
    });
    await expect.poll(() => ente(page, (e) => e.recordatorios.list.filter((x) => !x.hecho).map((x) => x.at))).toEqual([manana]);
    expect(r2.text).toMatch(/nueve|9/);
    // quitarlo
    const r3 = await page.evaluate(() => window.__ente.talk.send('Quita el recordatorio del gestor'));
    console.log('Quitar:', r3.text, JSON.stringify(r3.tools.map((t) => [t.name, t.input])));
    expect(r3.tools.map((t) => t.name)).toContain('cancelar_recordatorio');
    expect(await ente(page, (e) => e.recordatorios.list.filter((x) => !x.hecho))).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('lo avisado con la app cerrada lo cuenta el ente al abrirla (una sola vez)', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await loginEnte(page);
    const deviceId = await page.evaluate(() => localStorage.getItem('ente-dispositivo')!.replace(/"/g, ''));
    // como si el servidor hubiera avisado con la app cerrada
    const cookie = await apiLogin();
    await post(cookie, '/api/avisos/sincronizar', { deviceId, recordatorios: [{ id: 'rec-cerrada', texto: 'Sacar la ropa de la lavadora', at: Date.now() - 5000 }] });
    await post(cookie, '/api/avisos/_tick', { deviceId });
    await page.reload();
    await page.locator('#pin-btn').click();
    await expect.poll(() => ente(page, (e) => e.recordatorios.pendientes), { timeout: 20_000 }).toBe(1);
    await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: 60_000 }).toBeGreaterThan(0);
    await expect.poll(() => ente(page, (e) => e.busy), { timeout: 60_000 }).toBe(false);
    const r = await ente(page, (e) => e.replies[e.replies.length - 1]);
    console.log('Al abrir:', r.text);
    expect(r.text).toMatch(/lavadora/i);
    // recargar otra vez no lo repite
    await page.reload();
    await page.locator('#pin-btn').click();
    await page.waitForTimeout(3000);
    expect(await ente(page, (e) => e.recordatorios.pendientes)).toBe(0);
    expect(await ente(page, (e) => e.replies.length)).toBe(0);
    expect(errors).toEqual([]);
  });

  test('service worker: con la app a la vista, el push se lo pasa a la app en vez de notificar', async ({ page, context }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await loginEnte(page);
    const cdp = await context.newCDPSession(page);
    const regs: { registrationId: string; scopeURL: string }[] = [];
    cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => regs.push(...e.registrations));
    await cdp.send('ServiceWorker.enable');
    await page.evaluate(() => navigator.serviceWorker.register('/sw.js', { scope: '/' }).then(() => navigator.serviceWorker.ready));
    await expect.poll(() => regs.find((r) => r.scopeURL.endsWith(`:${TEST_PORT}/`))?.registrationId).toBeTruthy();
    const reg = regs.find((r) => r.scopeURL.endsWith(`:${TEST_PORT}/`))!;
    await cdp.send('ServiceWorker.deliverPushMessage', {
      origin: BASE,
      registrationId: reg.registrationId,
      data: JSON.stringify({ tipo: 'recordatorio', id: 'rec-sw', titulo: '⏰ Recordatorio', cuerpo: 'Regar las plantas', aviso: '[Aviso automático] Recordatorio: Regar las plantas (era para las 10:00).' }),
    });
    await expect.poll(() => ente(page, (e) => e.recordatorios.mensajesSW), { timeout: 15_000 }).toBe(1);
    await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: 60_000 }).toBeGreaterThan(0);
    await expect.poll(() => ente(page, (e) => e.busy), { timeout: 60_000 }).toBe(false);
    const r = await ente(page, (e) => e.replies[e.replies.length - 1]);
    console.log('Desde el SW:', r.text);
    expect(r.text).toMatch(/plantas/i);
    // el mismo aviso otra vez (por ejemplo, también como pendiente) no se repite
    await cdp.send('ServiceWorker.deliverPushMessage', { origin: BASE, registrationId: reg.registrationId, data: JSON.stringify({ tipo: 'recordatorio', id: 'rec-sw', aviso: '[Aviso automático] Recordatorio: Regar las plantas.' }) });
    await page.waitForTimeout(2000);
    expect(await ente(page, (e) => e.recordatorios.disparados)).toBe(1);
    await page.evaluate(() => navigator.serviceWorker.getRegistration('/').then((r) => r?.unregister()));
    expect(errors).toEqual([]);
  });
});
