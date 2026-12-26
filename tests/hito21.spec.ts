import { test, expect } from '@playwright/test';
import pg from 'pg';
import { urlBD } from '../scripts/bd.mjs';
import { TEST_PORT } from '../playwright.config';
import { dueno, persona, servidor } from './helpers';

const BD = urlBD(`ente_prueba_${TEST_PORT}`);
const PUERTO = TEST_PORT + 600;
const json = { 'Content-Type': 'application/json' };

test.describe('Hito 21: base de datos', () => {
  test('un reinicio no pierde la sesión, el gasto, el permiso ni los recordatorios; lo hablado solo va a su memoria', async () => {
    await dueno(); // la cuenta que administra, en el servidor de la tanda: si no, no se entera de la que crea el otro
    const bd = new pg.Pool({ connectionString: BD, max: 2 });
    let s = await servidor(PUERTO, BD);
    try {
      const { cookie, id } = await persona('Ana', s.base);
      const post = (url: string, body: object) => fetch(s.base + url, { method: 'POST', headers: { ...json, cookie }, body: JSON.stringify(body) });
      const deviceId = 'movil-de-prueba-0001';
      await post('/api/avisos/sincronizar', { deviceId, recordatorios: [{ id: 'r1', texto: 'regar', at: Date.now() - 1000 }] });
      const clave = await (await fetch(`${s.base}/api/avisos/clave`, { headers: { cookie } })).json();
      await (await post('/api/chat', { mensaje: 'Di solo: berenjena', mudo: true })).text();
      const uso = async () => (await (await fetch(`${s.base}/api/uso`, { headers: { cookie } })).json()) as { usd: number; mensajes: number };
      const antes = await uso();
      expect(antes.mensajes).toBe(1);
      await expect.poll(async () => (await bd.query("select round((uso->>'usd')::numeric, 4)::float n from personas where id = $1 and uso is not null", [id])).rows.map((x) => x.n)).toContain(antes.usd);
      await expect.poll(async () => (await bd.query("select valor->'dispositivos'->$1 d from estado where clave = 'avisos'", [deviceId])).rows[0]?.d?.recordatorios?.length).toBe(1);

      // la cookie no está en la base (solo su resumen), y lo hablado sin permiso tampoco
      const todo = JSON.stringify([(await bd.query('select * from sesiones')).rows, (await bd.query('select * from estado')).rows, (await bd.query('select * from sucesos')).rows, (await bd.query('select * from invitaciones')).rows]);
      expect(todo).not.toContain(cookie.split('=')[1]);
      expect(todo.toLowerCase()).not.toContain('berenjena');

      s.parar(); // de golpe, como un corte de luz
      await expect.poll(() => s.srv.exitCode ?? s.srv.signalCode).not.toBeNull();
      s = await servidor(PUERTO, BD);

      expect(await uso()).toMatchObject({ mensajes: 1, usd: antes.usd });
      expect(await (await fetch(`${s.base}/api/avisos/clave`, { headers: { cookie } })).json()).toEqual(clave);
      await post('/api/avisos/_tick', {});
      const { pendientes } = await (await post('/api/avisos/sincronizar', { deviceId })).json();
      expect(pendientes.map((p: { id: string }) => p.id)).toEqual(['r1']);

      // salir la borra de verdad, también tras otro reinicio
      await post('/api/logout', {});
      s.parar();
      await expect.poll(() => s.srv.exitCode ?? s.srv.signalCode).not.toBeNull();
      s = await servidor(PUERTO, BD);
      expect((await fetch(`${s.base}/api/uso`, { headers: { cookie } })).status).toBe(401);
      expect(await (await fetch(`${s.base}/api/health`)).json()).toMatchObject({ ok: true, bd: true });
    } finally {
      s.parar();
      await bd.end();
    }
  });

  test('desde internet, http salta a https; en local no', async () => {
    const pide = (h: Record<string, string>) => fetch(`http://localhost:${TEST_PORT}/?x=1`, { headers: h, redirect: 'manual' });
    const r = await pide({ 'X-Forwarded-Proto': 'http' });
    expect([r.status, r.headers.get('location')]).toEqual([308, `https://localhost:${TEST_PORT}/?x=1`]);
    expect((await pide({ 'X-Forwarded-Proto': 'https' })).status).toBe(200);
    expect((await pide({})).status).toBe(200);
  });

  test('el ente está en la raíz; /ente salta ahí y de Mark no queda nada', async () => {
    const base = `http://localhost:${TEST_PORT}`;
    const titulo = async (r: string) => /<title>(.*?)<\/title>/.exec(await (await fetch(base + r)).text())?.[1];
    expect(await titulo('/')).toBe('Ente');
    expect(await titulo('/debug')).toBe('Ente');
    expect(await titulo('/mark')).toBe('Ente');
    expect((await fetch(`${base}/manifest.webmanifest`)).headers.get('content-type')).toContain('html'); // ya no es un archivo
    const salta = async (r: string) => (await fetch(base + r, { redirect: 'manual' })).headers.get('location');
    expect([await salta('/ente'), await salta('/ente/'), await salta('/ente/debug?sin3d'), await salta('/ente?a=1')]).toEqual(['/', '/', '/debug?sin3d', '/?a=1']);
  });
});
