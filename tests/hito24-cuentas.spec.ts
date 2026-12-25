import { test, expect } from '@playwright/test';
import pg from 'pg';
import { bdVacia, urlBD } from '../scripts/bd.mjs';
import { TEST_PIN, TEST_PORT } from '../playwright.config';
import { abreBandeja, BASE, CLAVE, dueno, entraEnte, invita, persona, servidor, watchErrors, SHOTS } from './helpers';

const bd = new pg.Pool({ connectionString: urlBD(`ente_prueba_${TEST_PORT}`), max: 2 });
test.afterAll(() => bd.end());

/** Le pone a alguien una vida entera sin gastar en Claude. */
async function siembra(id: string, dato: string) {
  const uno = async (sql: string, v: unknown[]) => (await bd.query(sql, v)).rows[0].id as string;
  const c = await uno('insert into conversaciones (persona_id, resumen) values ($1, $2) returning id', [id, `Hablamos de ${dato}`]);
  const m = await uno("insert into mensajes (persona_id, conversacion_id, de, texto) values ($1, $2, 'persona', $3) returning id", [id, c, `Mi secreto es ${dato}`]);
  const t = await uno('insert into temas (persona_id, nombre, linea, resumen) values ($1, $2, $2, $2) returning id', [id, dato]);
  const r = await uno('insert into recuerdos (persona_id, texto, mensaje_id) values ($1, $2, $3) returning id', [id, `Su secreto es ${dato}`, m]);
  await bd.query('insert into recuerdo_tema values ($1, $2, $3)', [id, r, t]);
  await bd.query('insert into retratos (persona_id, texto) values ($1, $2)', [id, `Guarda ${dato}`]);
  await bd.query("insert into cosas (persona_id, tipo, datos) values ($1, 'favoritos', $2)", [id, JSON.stringify([{ nombre: dato, url: 'https://x.es' }])]);
  await bd.query("insert into sucesos (tipo, persona_id, datos) values ('turno', $1, $2)", [id, JSON.stringify({ dice: dato })]);
  return { conversacion: c, mensaje: m, tema: t, recuerdo: r };
}

test.describe('Hito 24: cuentas', () => {
  test('con la sesión de una persona no se lee, cambia ni borra nada de otra, en ninguna ruta', async () => {
    const [ana, luis] = [await persona('Ana'), await persona('Luis')];
    const deLuis = await siembra(luis.id, 'berilio');
    const movil = 'movil-de-luis-000001';
    await luis.pide('/api/avisos/sincronizar', { deviceId: movil, recordatorios: [{ id: 'r1', texto: 'berilio', at: Date.now() + 9e6 }] });

    // leer: todo lo que devuelve algo, también pidiéndolo por el id de Luis o diciendo ser Luis
    const lecturas = ['/api/memoria', '/api/memoria/recuerdos', `/api/memoria/recuerdos?tema=${deLuis.tema}`, '/api/memoria/recuerdos?q=berilio', '/api/cosas', '/api/cuenta/datos', '/api/uso', `/api/memoria?persona=${luis.id}&persona_id=${luis.id}`];
    for (const r of lecturas) {
      const res = await ana.pide(r);
      expect(res.status, r).toBe(200);
      expect((await res.text()).toLowerCase(), r).not.toContain('berilio');
    }
    // cambiar y borrar
    expect((await ana.pide(`/api/memoria/recuerdos/${deLuis.recuerdo}`, { texto: 'mío' }, 'PUT')).status).toBe(404);
    expect((await ana.pide(`/api/memoria/recuerdos/${deLuis.recuerdo}`, undefined, 'DELETE')).status).toBe(404);
    expect((await ana.pide('/api/memoria/recuerdos/no-es-un-id', undefined, 'DELETE')).status).toBe(404);
    expect((await ana.pide('/api/memoria/borrar', { persona_id: luis.id })).status).toBe(200);
    await ana.pide('/api/cuaderno/borrar', { id: luis.id, persona_id: luis.id });
    await ana.pide('/api/cosas/favoritos', { datos: null, persona_id: luis.id }, 'PUT');
    await ana.pide('/api/chat/reset', { persona_id: luis.id });
    // el móvil de Luis, con el mismo código: ni lo ve ni hereda sus recordatorios
    const s = await (await ana.pide('/api/avisos/sincronizar', { deviceId: movil })).text();
    expect(s).not.toContain('berilio');
    expect(await bd.query("select valor->'dispositivos'->$1->>'persona' p from estado where clave = 'avisos'", [movil]).then((r) => r.rows[0]?.p)).not.toBe(undefined);

    // a Luis no le falta nada
    const suyo = await (await luis.pide('/api/cuenta/datos')).json();
    expect(suyo.recuerdos).toHaveLength(1);
    expect(suyo.conversaciones).toHaveLength(1);
    expect(suyo.usoGuardado).toHaveLength(1);
    expect(JSON.stringify(suyo.cosas)).toContain('berilio');
    expect((await luis.recuerdos())[0].dicho).toContain('berilio');
  });

  test('la base de datos lo impide aunque el código se equivoque', async () => {
    const [ana, luis] = [await persona('Ana'), await persona('Luis')];
    const deLuis = await siembra(luis.id, 'cadmio');
    // como entra el servidor: con el rol sin privilegios
    const c = new pg.Client({ connectionString: urlBD(`ente_prueba_${TEST_PORT}`), options: '-c role=ente_app' });
    await c.connect();
    try {
      const tablas = ['retratos', 'conversaciones', 'mensajes', 'temas', 'recuerdos', 'recuerdo_tema', 'cosas'];
      // sin decir quién es, no hay nada
      for (const t of tablas) expect((await c.query(`select * from ${t}`)).rows, t).toEqual([]);
      await c.query("select set_config('app.persona', $1, false)", [ana.id]);
      for (const t of tablas) {
        expect((await c.query(`select * from ${t} where persona_id = $1`, [luis.id])).rows, t).toEqual([]);
        expect((await c.query(`delete from ${t} where persona_id = $1`, [luis.id])).rowCount, t).toBe(0);
      }
      await expect(c.query("insert into recuerdos (persona_id, texto) values ($1, 'colado')", [luis.id])).rejects.toThrow(/row-level security/);
      // ni enganchar un recuerdo propio a un tema ajeno
      const r = (await c.query("insert into recuerdos (persona_id, texto) values ($1, 'mío') returning id", [ana.id])).rows[0].id;
      await expect(c.query('insert into recuerdo_tema values ($1, $2, $3)', [ana.id, r, deLuis.tema])).rejects.toThrow(/foreign key/);
      // ni cambiar las tablas o quitarse la protección
      await expect(c.query('alter table recuerdos disable row level security')).rejects.toThrow(/owner/);
      await expect(c.query('create table x (a int)')).rejects.toThrow(/permission denied/);
      const rol = (await c.query("select rolsuper, rolbypassrls, rolcanlogin from pg_roles where rolname = 'ente_app'")).rows[0];
      expect(rol).toEqual({ rolsuper: false, rolbypassrls: false, rolcanlogin: false });
    } finally {
      await c.end();
    }
    expect(await luis.recuerdos()).toHaveLength(1);
  });

  test('todas las tablas con datos de una persona están protegidas', async () => {
    // si mañana se añade una tabla con persona_id y se olvida protegerla, esto lo dice
    const { rows } = await bd.query(`select c.relname from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attname = 'persona_id' and not a.attisdropped
      where c.relkind = 'r' and c.relnamespace = 'public'::regnamespace and not (c.relrowsecurity and c.relforcerowsecurity) order by 1`);
    // estas tres no tienen recuerdos y el servidor las usa sin persona (entrar, invitar y apuntar uso)
    expect(rows.map((r) => r.relname)).toEqual(['invitaciones', 'sesiones', 'sucesos']);
  });

  test('sin entrar no hay nada; administrar, solo quien administra; y no ve recuerdos', async () => {
    const rutas = ['/api/ping', '/api/memoria', '/api/memoria/recuerdos', '/api/cosas', '/api/cuenta/datos', '/api/personas', '/api/uso'];
    for (const r of rutas) expect((await fetch(BASE + r)).status, r).toBe(401);
    const ana = await persona('Ana');
    await siembra(ana.id, 'tungsteno');
    for (const [r, c] of [['/api/personas', undefined], ['/api/personas', { nombre: 'X' }], [`/api/personas/${ana.id}`, { activa: true }]] as const) expect((await ana.pide(r, c)).status).toBe(404);
    const headers = { cookie: await dueno(), 'Content-Type': 'application/json' };
    const lista = await (await fetch(`${BASE}/api/personas`, { headers })).text();
    expect(lista).toContain(ana.usuario);
    expect(lista).not.toMatch(/tungsteno|scrypt/);

    // quitar el acceso la echa al momento; devolverlo la deja entrar con todo lo suyo
    const cambia = (cuerpo: object) => fetch(`${BASE}/api/personas/${ana.id}`, { method: 'POST', headers, body: JSON.stringify(cuerpo) });
    const entra = () => fetch(`${BASE}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario: ana.usuario, clave: CLAVE }) });
    expect((await cambia({ borrar: true })).status).toBe(400); // primero, quitar el acceso
    await cambia({ activa: false });
    expect((await ana.pide('/api/memoria')).status).toBe(401);
    expect((await entra()).status).toBe(403);
    await cambia({ activa: true });
    expect((await entra()).status).toBe(200);

    // clave nueva con un enlace de un solo uso: la vieja deja de valer
    const { codigo } = await (await cambia({ clave: true })).json();
    const alta = (clave: string) => fetch(`${BASE}/api/alta`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ codigo, clave }) });
    expect((await alta('corta')).status).toBe(400);
    expect((await alta('otra-clave-mejor')).status).toBe(200);
    expect((await alta('y-otra-mas-aun')).status).toBe(401);
    expect((await entra()).status).toBe(401);

    // borrar del todo no deja rastro
    await cambia({ activa: false });
    expect((await cambia({ borrar: true })).status).toBe(200);
    for (const t of ['recuerdos', 'mensajes', 'temas', 'retratos', 'cosas', 'sucesos', 'sesiones']) expect((await bd.query(`select 1 from ${t} where persona_id = $1`, [ana.id])).rows, t).toEqual([]);
  });

  test('una oficina entera puede entrar a la vez; y muchos intentos a la vez sobre una cuenta se frenan', async () => {
    const gente = await Promise.all(Array.from({ length: 8 }, (_, i) => persona(`P${i}`)));
    const prueba = async (usuario: string, clave: string) => (await fetch(`${BASE}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '203.0.113.77' }, body: JSON.stringify({ usuario, clave }) })).status;
    expect(await Promise.all(gente.map((p) => prueba(p.usuario, CLAVE)))).toEqual(gente.map(() => 200));
    const codigos = await Promise.all(Array.from({ length: 20 }, (_, i) => prueba(gente[0].usuario, `mala-clave-${i}`)));
    expect(codigos.filter((c) => c === 401).length).toBeLessThanOrEqual(7); // cinco, más los dos que ya se estaban calculando
    expect(codigos.filter((c) => c === 429).length).toBeGreaterThanOrEqual(13);
  });

  test('la persona borra su cuenta con su clave', async () => {
    const ana = await persona('Ana');
    await siembra(ana.id, 'vanadio');
    expect((await ana.pide('/api/cuenta/borrar', { clave: 'no-es-esta' })).status).toBe(403);
    expect((await ana.pide('/api/cuenta/borrar', { clave: CLAVE })).status).toBe(200);
    expect((await ana.pide('/api/memoria')).status).toBe(401);
    expect((await bd.query('select 1 from recuerdos where persona_id = $1', [ana.id])).rows).toEqual([]);
    const r = await fetch(`${BASE}/api/cuenta/borrar`, { method: 'POST', headers: { cookie: await dueno(), 'Content-Type': 'application/json' }, body: JSON.stringify({ clave: CLAVE }) });
    expect(r.status).toBe(400); // quien administra no se borra sin querer
  });

  test('pasar de la versión de antes: lo guardado se conserva y la primera cuenta sale del PIN', async ({ page }) => {
    const url = await bdVacia(`ente_prueba_${TEST_PORT}_c`);
    const db = new pg.Client({ connectionString: url });
    await db.connect();
    // la base tal como la dejó la versión publicada
    await db.query(`create table esquema (paso int primary key, puesto timestamptz not null default now()); insert into esquema values (1);
      create table estado (clave text primary key, valor jsonb not null, cambiado timestamptz not null default now());
      create table sesiones (id text primary key, creada timestamptz not null, datos jsonb not null default '{}');
      create table sucesos (id bigint generated always as identity primary key, t timestamptz not null default now(), tipo text not null, persona text, datos jsonb not null);
      create index sucesos_t on sucesos (t); create index sucesos_persona on sucesos (persona) where persona is not null;`);
    const movil = 'ab'.repeat(16);
    await db.query("insert into sesiones values ('x', now(), '{}')");
    await db.query(`insert into sucesos (tipo, persona, datos) values ('turno', $1, '{"dice":"hola"}'), ('turno', null, '{}')`, [movil]);
    await db.query(`insert into estado values ('avisos', '{"dispositivos":{"movil-antiguo-00001":{"sub":null,"recordatorios":[],"vigilados":[]}}}')`);
    const s = await servidor(TEST_PORT + 702, url);
    try {
      expect(await (await fetch(`${s.base}/api/session`)).json()).toEqual({ ok: false, primera: true });
      // la pantalla avisa de que quien crea esta cuenta administra
      await page.goto(s.base);
      await expect(page.locator('#pin-dueno')).toContainText('Serás el administrador');
      await page.waitForTimeout(600);
      await page.screenshot({ path: `${SHOTS}/h26-primera.png` });
      const alta = (pin: string) => fetch(`${s.base}/api/alta`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre: 'Jefa', usuario: 'jefa', clave: CLAVE, pin }) });
      expect((await alta('0000')).status).toBe(401);
      expect((await alta(TEST_PIN)).status).toBe(200);
      expect((await alta(TEST_PIN)).status).toBe(401); // el PIN ya no abre nada
      const cookie = await dueno(s.base);
      const { cuenta } = await (await fetch(`${s.base}/api/session`, { headers: { cookie } })).json();
      expect(cuenta).toMatchObject({ usuario: 'jefa', dueno: true });
      // lo apuntado con el código de su móvil pasa a su cuenta
      await fetch(`${s.base}/api/cuaderno`, { method: 'POST', headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify({ permiso: true, movil }) });
      expect((await db.query('select persona, persona_id from sucesos order by id')).rows).toEqual([{ persona: null, persona_id: cuenta.id }, { persona: null, persona_id: null }]);
    } finally {
      s.parar();
      await db.end();
    }
  });

  test('pantalla: invitación, clave equivocada, entrar, y las listas van con la cuenta', async ({ page, browser }) => {
    const errors = watchErrors(page);
    const codigo = await invita('Marta');
    // lo que había en el móvil de antes de las cuentas
    await page.addInitScript(() => {
      if (!localStorage.getItem('sembrado')) {
        localStorage.setItem('sembrado', '1');
        localStorage.setItem('ente-favoritos', JSON.stringify([{ nombre: 'Lámpara vieja', url: 'https://x.es/l' }]));
      }
    });
    await page.goto(`/#invita=${codigo}`);
    await expect(page.locator('#pin-help')).toHaveText('Hola, Marta. Crea tu cuenta');
    await expect(page.locator('#pin-dueno')).toBeHidden(); // solo la primera cuenta
    await expect(page.locator('#pin-nota')).toContainText('Recordaré lo que hablemos');
    await page.screenshot({ path: `${SHOTS}/h24-invitacion.png` });
    const usuario = `marta${Date.now().toString(36)}`;
    await page.locator('#usuario').fill(usuario);
    await page.locator('#pin-input').fill('corta');
    await page.locator('#pin-btn').click();
    await expect(page.locator('#pin-error')).toContainText('8 caracteres');
    await page.locator('#pin-input').fill(CLAVE);
    await page.locator('#pin-btn').click();
    await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
    expect(new URL(page.url()).hash).toBe('');
    expect(await page.evaluate(() => window.__ente.favoritos.map((f) => f.nombre))).toEqual(['Lámpara vieja']);

    // en otro móvil, con la misma cuenta, está lo mismo
    const ctx = await browser.newContext({ baseURL: BASE, viewport: { width: 390, height: 844 } });
    const p2 = await ctx.newPage();
    await p2.goto('/');
    await expect(p2.locator('#pin-help')).toHaveText('Entra con tu cuenta');
    await expect(p2.locator('#pin-dueno')).toBeHidden();
    await expect(p2.locator('#nombre')).toBeHidden();
    await p2.locator('#usuario').fill(usuario);
    await p2.locator('#pin-input').fill('no-es-esta');
    await p2.locator('#pin-btn').click();
    await expect(p2.locator('#pin-error')).toHaveText('Usuario o clave incorrectos');
    await p2.screenshot({ path: `${SHOTS}/h24-entrar.png` });
    await p2.locator('#pin-input').fill(CLAVE);
    await p2.locator('#pin-btn').click();
    await expect.poll(() => p2.evaluate(() => window.__ente?.favoritos.map((f) => f.nombre))).toEqual(['Lámpara vieja']);

    // al salir, en el móvil no queda nada suyo; y quien entra después empieza vacío
    await abreBandeja(p2);
    await p2.locator('#ajustes').click();
    await p2.getByRole('button', { name: 'Cerrar sesión' }).click();
    await expect(p2.locator('#usuario')).toBeVisible();
    expect(await p2.evaluate(() => localStorage.getItem('ente-favoritos'))).toBeNull();
    await entraEnte(p2, '/', 'Luis');
    expect(await p2.evaluate(() => window.__ente.favoritos)).toEqual([]);
    await ctx.close();
    expect(errors.filter((e) => !/40[01]/.test(e))).toEqual([]);
  });

  test('pantalla: quien administra invita y ve el uso', async ({ page }) => {
    const errors = watchErrors(page);
    const cookie = await dueno();
    const [name, value] = cookie.split('=');
    await page.context().addCookies([{ name, value, url: BASE }]);
    await page.goto('/');
    await page.locator('#pin-btn').click();
    await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
    await abreBandeja(page);
    await page.locator('#ajustes').click();
    await page.getByRole('button', { name: 'Tu cuenta' }).click();
    await page.getByRole('button', { name: 'Personas' }).click();
    await page.getByLabel('Nombre de la persona').fill('Elena');
    await page.getByRole('button', { name: 'Crear su enlace' }).click();
    await expect(page.locator('.enlace')).toContainText(`${BASE}/#invita=`);
    await page.waitForTimeout(350);
    await page.screenshot({ path: `${SHOTS}/h24-personas.png` });
    expect(errors).toEqual([]);
  });
});
