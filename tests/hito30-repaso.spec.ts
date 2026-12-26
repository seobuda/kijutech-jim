// Hito 30, el repaso: lo que una persona (o un móvil estropeado) podía hacerle al servidor o a quien comparte con ella.
import { expect, test, type Browser } from '@playwright/test';
import pg from 'pg';
import { urlBD } from '../scripts/bd.mjs';
import { TEST_PORT } from '../playwright.config';
import { BASE, CLAVE, entraEnte, persona, revisa, watchErrors, SHOTS, type Persona } from './helpers';
import { COMPRA } from './taller-doble.mjs';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Dato = any;
const bd = new pg.Pool({ connectionString: urlBD(`ente_prueba_${TEST_PORT}`), max: 2 });
let inv: Dato;
let db: Dato;
let almacen: Dato;
test.beforeAll(async () => {
  Object.assign(process.env, { DATABASE_URL: urlBD(`ente_prueba_${TEST_PORT}`), FICHAS_LOCAL_OK: '1', ALMACEN_SI: '1', TALLER_DOBLE: 'tests/taller-doble.mjs' });
  db = await import('../server/db.js');
  await db.abreBD();
  inv = await import('../server/inventos.js');
  almacen = await import('../server/almacen/index.js');
});
test.afterAll(async () => {
  await db.cierraBD();
  await bd.end();
});

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const json = async (r: Response | Promise<Response>) => (await (await r).json()) as Dato;
const pon = async (p: Persona, spec: Dato) =>
  (await bd.query('insert into inventos (persona_id, nombre, icono, resumen, spec, estado) values ($1, $2, $3, $4, $5, $6) returning id', [p.id, spec.nombre, spec.icono ?? '', '', JSON.stringify(spec), JSON.stringify({ datos: spec.datos, cronos: {} })])).rows[0].id as string;
const ver = (p: Persona, id: string) => json(p.pide(`/api/inventos/${id}`));
const comparte = async (p: Persona, id: string) => (await json(p.pide(`/api/juntos/${id}/compartir`, {}))).llave as string;
const une = (p: Persona, llave: string) => p.pide('/api/juntos/unirse', { llave });
const juego = (id: string, datos: Dato) => almacen.viste(almacen.plantilla(id), { datos }).spec as Dato;
let n = 0;
/** Lo que manda un móvil: de lo que había a lo que deja `cambia`. */
async function toca(p: Persona, id: string, cambia: (e: Dato) => void) {
  const base = (await ver(p, id)).estado;
  const estado = structuredClone(base);
  cambia(estado);
  return p.pide(`/api/inventos/${id}/estado`, { envio: `envio-${++n}`, base, estado }, 'PUT');
}
async function pareja(spec: Dato) {
  const [ana, luis] = [await persona('Ana'), await persona('Luis')];
  const deAna = await pon(ana, spec);
  const llave = await comparte(ana, deAna);
  const deLuis = (await json(une(luis, llave))).id as string;
  const { junto } = (await bd.query('select junto from inventos where id = $1', [deAna])).rows[0];
  return { ana, luis, deAna, deLuis, llave, junto: junto as string };
}
const comun = async (junto: string) => (await bd.query('select * from juntos where id = $1', [junto])).rows[0] as Dato;
/** La conexión en directo; `eventos`: cuántas veces le ha llegado algo. */
async function escucha(p: Persona, id: string) {
  const corta = new AbortController();
  const r = await fetch(`${BASE}/api/juntos/${id}/vivo`, { headers: { cookie: p.cookie }, signal: corta.signal });
  const o = { eventos: 0, crudo: '', corta: () => corta.abort() };
  void (async () => {
    const lector = r.body!.pipeThrough(new TextDecoderStream()).getReader();
    for (;;) {
      const { value, done } = await lector.read();
      if (done) break;
      o.crudo += value;
      o.eventos = o.crudo.split('\n\n').length - 1;
    }
  })().catch(() => undefined);
  await expect.poll(() => o.eventos).toBeGreaterThan(0);
  return o;
}
const ROMA = { tipo: 'viaje', nombre: 'Escapada', comun: { destino: 'Roma', salida: '2027-03-03', vuelta: '2027-03-06', personas: 2, gente: ['Ana', 'Eva'], presupuesto: 600 }, datos: {} };
/** Un plan de Ana, sin gastar: lo que diría Claude va escrito. */
async function plan(p: Persona) {
  const client = { messages: { create: async () => ({ stop_reason: 'end_turn', usage: { input_tokens: 0, output_tokens: 0 }, content: [{ type: 'text', text: JSON.stringify(ROMA) }] }) } };
  const ctx = { persona: { id: p.id, data: {}, ajustes: {}, nombre: 'Ana' }, client, signal: new AbortController().signal, dicho: '' };
  await inv.llega(ctx, {}, undefined);
  const { input } = await inv.inventa(ctx, {}, 'plan', { hacer: 'montar', que: 'Roma' }, () => undefined);
  const gastos = (await bd.query("select id from inventos where plan = $1 and origen = 'gastos_viaje'", [input.id])).rows[0].id as string;
  return { id: input.id as string, gastos, herramientas: input.herramientas as Dato[] };
}

test.describe('Hito 30: repaso', () => {
  test('una cuenta atrás imposible en una compartida no pone al servidor a escribir sin parar', async () => {
    const REPITE = { nombre: 'Compás', datos: { n: 0, dura: 1 }, cronos: { c: { segundos: 'dura', repite: true, al_terminar: [{ pon: 'n', valor: 'n + 1' }] } }, pantalla: [{ tipo: 'crono', crono: 'c' }] };
    const CADENA = { nombre: 'Cadena', datos: { n: 0, dura: 1 }, cronos: { c: { segundos: 'dura', al_terminar: [{ pon: 'n', valor: 'n + 1' }, { crono: 'd', orden: 'empieza' }] }, d: { segundos: 'dura', al_terminar: [{ crono: 'c', orden: 'empieza' }] } }, pantalla: [{ tipo: 'crono', crono: 'c' }] };
    for (const spec of [REPITE, CADENA])
      for (const [dura, desde] of [[1, 1], [1, -1e300], [0.01, 1], [0.01, Date.now()], [0, 1]]) {
        const { ana, luis, deAna, deLuis, junto } = await pareja(spec);
        const [va, vl] = [await escucha(ana, deAna), await escucha(luis, deLuis)];
        const v0 = (await comun(junto)).version;
        expect((await toca(luis, deLuis, (e) => { e.datos.dura = dura; e.cronos.c = { desde, lleva: 0, total: dura }; })).status).toBe(200);
        await espera(1500);
        const donde = `${spec.nombre}, ${dura} s desde ${desde}`;
        expect((await comun(junto)).version - v0, donde).toBeLessThanOrEqual(5);
        expect(va.eventos, donde).toBeLessThanOrEqual(8);
        va.corta();
        vl.corta();
      }
  });

  test('una que se repite sigue contando bien con los móviles dormidos', async () => {
    const { ana, luis, deAna, deLuis } = await pareja({ nombre: 'Series', datos: { n: 0 }, cronos: { c: { segundos: '30', repite: true, al_terminar: [{ pon: 'n', valor: 'n + 1' }] } }, pantalla: [{ tipo: 'crono', crono: 'c' }] });
    const desde = Date.now() - 2 * 3600_000 - 10_000;
    await toca(ana, deAna, (e) => (e.cronos.c = { desde, lleva: 0, total: 30 }));
    const [a, l] = await Promise.all([ver(ana, deAna), ver(luis, deLuis)]);
    expect(a.estado).toEqual(l.estado);
    expect(a.estado.datos.n).toBe(240);
    expect(a.estado.cronos.c.desde).toBe(desde + 2 * 3600_000);
  });

  test('cómo la llama cada persona no le llega a la otra por ningún lado', async () => {
    const { ana, luis, deAna, deLuis, junto } = await pareja(COMPRA);
    const va = await escucha(ana, deAna);
    await luis.pide(`/api/inventos/${deLuis}`, { nombre: 'Cosas del pesado de Ana' });
    await toca(luis, deLuis, (e) => e.datos.cosas.push({ que: 'Aceite', cuantos: 1, hecho: false }));
    await expect.poll(() => va.crudo).toContain('Aceite');
    va.corta();
    expect(JSON.stringify(await comun(junto))).not.toContain('pesado');
    expect((await comun(junto)).spec.nombre).toBe(COMPRA.nombre);
    for (const r of [`/api/inventos/${deAna}`, '/api/inventos', '/api/cuenta/datos']) expect(await (await ana.pide(r)).text(), r).not.toContain('pesado');
    expect(va.crudo).not.toContain('pesado');
    // el de Luis, sí, en lo suyo
    expect((await json(luis.pide('/api/cuenta/datos'))).herramientas).toMatchObject([{ nombre: 'Cosas del pesado de Ana', spec: { nombre: 'Cosas del pesado de Ana' } }]);
    // ni a quien llega después, ni si quien la cambia de nombre es quien la compartió
    await ana.pide(`/api/inventos/${deAna}`, { nombre: 'Lo de Luis el gorrón' });
    await toca(ana, deAna, (e) => (e.datos.cosas = []));
    const eva = await persona('Eva');
    const suya = await json(une(eva, await comparte(ana, deAna)));
    expect(suya).toMatchObject({ nombre: COMPRA.nombre, spec: { nombre: COMPRA.nombre } });
    for (const p of [luis, eva]) expect(await (await p.pide('/api/cuenta/datos')).text()).not.toContain('gorrón');
  });

  test('desde un plan tampoco: lo que se cambia allí llega sin su nombre', async () => {
    const [ana, luis] = [await persona('Ana'), await persona('Luis')];
    const p = await plan(ana);
    const suya = await json(une(luis, await comparte(ana, p.gastos)));
    await ana.pide(`/api/inventos/${p.gastos}`, { nombre: 'Gastos sin Luis' });
    expect((await ana.pide(`/api/planes/${p.id}`, { gente: { anade: ['Marta'] } })).status).toBe(200);
    expect(JSON.stringify((await ver(luis, suya.id)).estado)).toContain('Marta');
    for (const r of [`/api/inventos/${suya.id}`, '/api/inventos', '/api/cuenta/datos']) expect(await (await luis.pide(r)).text(), r).not.toContain('sin Luis');
  });

  test('entrar y salir, o meter en un plan y sacar, no deja copias sin fin', async () => {
    const cuantas = async (p: Persona) => (await bd.query('select count(*)::int n from inventos where persona_id = $1 and plan is null', [p.id])).rows[0].n as number;
    const rellena = (p: Persona, x: number) => bd.query("insert into inventos (persona_id, nombre, spec, estado, usado) select $1, 'r' || g, $2, $3, now() - interval '1 day' from generate_series(1, $4::int) g", [p.id, JSON.stringify(COMPRA), JSON.stringify({ datos: COMPRA.datos, cronos: {} }), x]);
    const { luis, deLuis, llave } = await pareja(COMPRA);
    const fija = await pon(luis, COMPRA);
    await luis.pide(`/api/inventos/${fija}`, { fijado: true });
    await bd.query("update inventos set usado = now() - interval '9 days' where id = $1", [fija]);
    await rellena(luis, 55);
    let id = deLuis;
    for (let i = 0; i < 12; i++) {
      expect((await luis.pide(`/api/juntos/${id}/dejar`, {})).status).toBe(200);
      const r = await json(une(luis, llave));
      expect(r.id).toBeTruthy();
      id = r.id;
    }
    expect(await cuantas(luis)).toBe(60);
    // lo guardado y lo compartido no se va
    expect((await ver(luis, fija)).fijado).toBe(true);
    expect((await ver(luis, id)).junto.gente).toHaveLength(2);

    const eva = await persona('Eva');
    const p = await plan(eva);
    await rellena(eva, 60);
    for (const h of p.herramientas.slice(0, 3)) {
      await bd.query('update inventos set notado = notado | 1 where id = $1', [h.id]); // ya la ha usado: al sacarla se queda suelta
      expect((await json(eva.pide(`/api/planes/${p.id}/herramientas/${h.id}`, undefined, 'DELETE'))).como).toBe('suelta');
      expect((await ver(eva, h.id)).id).toBe(h.id);
    }
    expect(await cuantas(eva)).toBe(60);
  });

  test('cuando se va quien la compartió, sus enlaces dejan de valer', async () => {
    const vale = async (llave: string) => (await (await persona('Iker')).pide('/api/juntos/mirar', { llave })).status;
    const se_va: [string, (p: Persona, id: string) => Promise<Response>][] = [
      ['borra la herramienta', (p, id) => p.pide(`/api/inventos/${id}`, undefined, 'DELETE')],
      ['borra la cuenta', (p) => p.pide('/api/cuenta/borrar', { clave: CLAVE })],
    ];
    for (const [que, hace] of se_va) {
      const { ana, luis, deAna, deLuis, llave } = await pareja(COMPRA);
      const otra = await comparte(ana, deAna);
      expect(await vale(llave)).toBe(200);
      expect((await hace(ana, deAna)).status, que).toBe(200);
      for (const k of [llave, otra]) expect(await vale(k), que).toBe(404);
      // quien se queda puede invitar con los suyos
      expect((await ver(luis, deLuis)).junto).toMatchObject({ enlaces: 0, gente: [{ nombre: 'Luis', creo: true }] });
      expect(await vale(await comparte(luis, deLuis)), que).toBe(200);
    }
    // con el plan entero
    const [ana, luis] = [await persona('Ana'), await persona('Luis')];
    const p = await plan(ana);
    const llave = await comparte(ana, p.gastos);
    await une(luis, llave);
    expect((await ana.pide(`/api/planes/${p.id}`, undefined, 'DELETE')).status).toBe(200);
    expect(await vale(llave)).toBe(404);
    // si se va otra persona, los de quien la compartió siguen
    const b = await pareja(COMPRA);
    await b.luis.pide(`/api/juntos/${b.deLuis}/dejar`, {});
    expect(await vale(b.llave)).toBe(200);
  });

  test('una partida falsa no rompe la pantalla de la otra persona', async ({ browser }) => {
    test.setTimeout(120_000);
    const movil = async (b: Browser, p: Persona, id: string) => {
      const ctx = await b.newContext({ baseURL: BASE, locale: 'es-ES' });
      const [name, value] = p.cookie.split('=');
      await ctx.addCookies([{ name, value, url: BASE }]);
      const page = await ctx.newPage();
      const errores = watchErrors(page);
      await entraEnte(page);
      await page.evaluate((x) => window.__ente.inventosCtl.saca(x), id);
      await expect.poll(() => page.evaluate(() => window.__ente.invento.conectado)).toBe(true);
      return { ctx, page, errores };
    };
    for (const [cual, datos, us] of [
      ['juego_oca', { jugadores: [{ nombre: 'Ana' }, { nombre: 'Luis' }] }, [[0, 5e6, 0, 5, 5, '', -1, 0], [7, 3, 0, 3, 3, '', -1, 0], [{}, []]]],
      ['parchis', { jugadores: [{ nombre: 'Ana' }, { nombre: 'Luis' }] }, [[['m', 0, 0, -5e6, 72, -1]], [['m', 9, 9, 1, 5, 99]], [null]]],
      ['ajedrez', { contra_ente: false, uno: 'Ana', dos: 'Luis' }, [[-5, 900, null, 77], ['a', {}, [], 1]]],
      ['damas', { contra_ente: false, uno: 'Ana', dos: 'Luis' }, [[[], [], ''], [[900], 'x', 3]]],
    ] as [string, Dato, Dato[]][]) {
      const { ana, luis, deAna, deLuis } = await pareja(juego(cual, datos));
      const a = await movil(browser, ana, deAna);
      const vista = () => a.page.evaluate(() => window.__ente.invento.vista!.piezas.find((x: Dato) => x.tipo === 'tablero') as Dato) as Promise<Dato>;
      const juega = async () => {
        const v = await vista();
        const antes = v.texto;
        await a.page.evaluate((x) => (window.__ente.inventosCtl as Dato).pintor.toca(x.clave, x.tirar ? { que: 'tira' } : { que: 'juega', valor: x.jugadas[0].id, sobre: x.texto }), v);
        await expect.poll(async () => (await ver(ana, deAna)).estado.datos.partida, { message: cual }).not.toBe(antes);
      };
      await juega();
      for (const u of us) {
        const { partida } = (await ver(luis, deLuis)).estado.datos;
        const falsa = JSON.stringify({ ...JSON.parse(partida), u });
        expect((await toca(luis, deLuis, (e) => (e.datos.partida = falsa))).status).toBe(200);
        await expect.poll(async () => (await vista()).texto, { message: `${cual} ${JSON.stringify(u)}` }).toBe(falsa);
        await a.page.waitForTimeout(400);
        await expect(a.page.locator('.tab')).toBeVisible();
        await juega(); // y se sigue jugando
      }
      await a.page.waitForTimeout(1200);
      expect(await revisa(a.page), cual).toEqual([]);
      await a.page.screenshot({ path: `${SHOTS}/h30-repaso-${cual}.png` });
      expect(a.errores, cual).toEqual([]);
      await a.ctx.close();
    }
  });

  test('en un plan, días enormes y quinientos nombres: ni fechas imposibles ni el servidor parado', async () => {
    const ana = await persona('Ana');
    const p = await plan(ana);
    const comunes = async () => Object.fromEntries((await json(ana.pide(`/api/planes/${p.id}`))).datos.map((d: Dato) => [d.clave, d.valor]));
    expect((await ana.pide(`/api/planes/${p.id}`, { cambios: { salida: '2027-03-03', vuelta: '2027-03-06' } })).status).toBe(200);
    for (const dias of [5e6, 9e9]) {
      expect((await ana.pide(`/api/planes/${p.id}`, { cambios: { dias } })).status).toBe(200);
      expect((await comunes()).vuelta).toBe('2027-03-06');
    }
    expect((await ana.pide(`/api/planes/${p.id}`, { cambios: { salida: '9999-12-31', dias: 5 } })).status).toBe(200);
    expect((await comunes()).vuelta).toMatch(/^(\d{4}-\d\d-\d\d)?$/);

    // mientras tanto, a otra persona el servidor le contesta
    let peor = 0;
    let sigue = true;
    const late = (async () => {
      while (sigue) {
        const t = Date.now();
        await fetch(`${BASE}/api/health`);
        peor = Math.max(peor, Date.now() - t);
        await espera(10);
      }
    })();
    const pone = async (nombres: string[]) => {
      const v = await ver(ana, p.gastos);
      const [modelo] = v.estado.datos.gente;
      v.estado.datos.gente = nombres.map((nombre) => ({ ...modelo, nombre }));
      return ana.pide(`/api/inventos/${p.gastos}/estado`, { estado: v.estado, conecta: v.conecta }, 'PUT');
    };
    const muchos = Array.from({ length: 500 }, (_, i) => `${'Ñandú óptimo '.repeat(8)}${i}`);
    const tandas = [];
    for (const xs of [muchos, muchos.map((x) => `Z${x}`), ['Ana', 'Eva']]) tandas.push((await pone(xs)).status);
    sigue = false;
    await late;
    expect(tandas).toEqual([200, 200, 200]);
    console.log(`lo peor que ha esperado otra persona: ${peor} ms`);
    expect(peor).toBeLessThan(2500);
  });
});
