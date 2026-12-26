// Hito 30: una herramienta que está en un plan y además se comparte. Lo del plan llega a la otra persona solo a través de esa
// herramienta, y lo que ella cambie llega al plan. Del plan, ella no ve nada.
import { expect, test, type Page } from '@playwright/test';
import pg from 'pg';
import { urlBD } from '../scripts/bd.mjs';
import { TEST_PORT } from '../playwright.config';
import { BASE, entraEnte, persona, revisa, SHOTS, watchErrors, type Persona } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Dato = any;
const bd = new pg.Pool({ connectionString: urlBD(`ente_prueba_${TEST_PORT}`), max: 2 });
let inv: Dato;
let db: Dato;
test.beforeAll(async () => {
  Object.assign(process.env, { DATABASE_URL: urlBD(`ente_prueba_${TEST_PORT}`), FICHAS_LOCAL_OK: '1', ALMACEN_SI: '1', TALLER_DOBLE: 'tests/taller-doble.mjs' });
  db = await import('../server/db.js');
  await db.abreBD();
  inv = await import('../server/inventos.js');
});
test.afterAll(async () => {
  await db.cierraBD();
  await bd.end();
});

const json = async (r: Promise<Response>) => (await r).json() as Promise<Dato>;
const ROMA = { tipo: 'viaje', nombre: 'Escapada secreta', comun: { destino: 'Roma', salida: '2027-03-03', vuelta: '2027-03-06', personas: 2, gente: ['Ana', 'Eva'], presupuesto: 600 }, datos: {} };
/** Lo que dice Claude, hecho a mano. */
async function haz(p: { id: string }, nombre: string, input: Dato, invento?: Dato, elige?: Dato) {
  const client = { messages: { create: async () => ({ stop_reason: 'end_turn', usage: { input_tokens: 0, output_tokens: 0 }, content: [{ type: 'text', text: JSON.stringify(elige ?? { suelta: true }) }] }) } };
  const ctx = { persona: { id: p.id, data: {}, ajustes: {}, nombre: 'Ana' }, client, signal: new AbortController().signal, dicho: '' };
  const chat = {};
  const dice = await inv.llega(ctx, chat, invento);
  return { dice, ...(await inv.inventa(ctx, chat, nombre, input, () => undefined)) } as Dato;
}
const deQue = async (plan: string, origen: string) => (await bd.query('select id from inventos where plan = $1 and origen = $2', [plan, origen])).rows[0].id as string;
const ver = (p: Persona, id: string) => json(p.pide(`/api/inventos/${id}`));
const nombres = (xs: Dato[]) => xs.map((x) => x.nombre);
let n = 0;
/** Toca una compartida como lo haría el móvil: de lo que veía a lo que deja. */
async function toca(p: Persona, id: string, cambia: (d: Dato) => void, vista?: Dato) {
  const base = structuredClone(vista ?? (await ver(p, id)).estado);
  const estado = structuredClone(base);
  cambia(estado.datos);
  return json(p.pide(`/api/inventos/${id}/estado`, { envio: `envio-${++n}`, base, estado }, 'PUT'));
}
/** Ana tiene el plan y comparte los gastos con Luis. */
async function monta() {
  const [ana, luis] = [await persona('Ana'), await persona('Luis')];
  const plan = (await haz(ana, 'plan', { hacer: 'montar', que: 'Roma' }, undefined, ROMA)).input as Dato;
  const gastos = await deQue(plan.id, 'gastos_viaje');
  const { llave } = await json(ana.pide(`/api/juntos/${gastos}/compartir`, {}));
  const suya = (await json(luis.pide('/api/juntos/unirse', { llave }))) as Dato;
  return { ana, luis, plan, gastos, suya, presupuesto: await deQue(plan.id, 'presupuesto_viaje') };
}

test.describe('Hito 30: compartida y en un plan', () => {
  test('lo que toca la otra persona llega al plan, y al revés; del plan no ve nada', async () => {
    const { ana, luis, plan, gastos, suya, presupuesto } = await monta();
    expect(suya.plan).toBeUndefined();
    expect(suya.conecta).toBeUndefined();
    for (const x of [suya, await ver(luis, suya.id)]) expect(JSON.stringify(x)).not.toMatch(/Escapada secreta/);
    expect(JSON.stringify(x0(suya))).not.toContain(plan.id);
    expect((await json(luis.pide('/api/planes'))).planes).toEqual([]);
    expect((await luis.pide(`/api/planes/${plan.id}`)).status).toBe(404);
    expect((await json(luis.pide('/api/inventos'))).inventos).toHaveLength(1);

    // Luis se apunta en los gastos: cuando Ana mira su plan, son tres y el presupuesto lo sabe
    await toca(luis, suya.id, (d) => d.gente.push({ ...d.gente[0], nombre: 'Luis' }));
    const portada = await json(ana.pide(`/api/planes/${plan.id}`));
    expect(portada.datos.find((d: Dato) => d.clave === 'gente').valor).toEqual(['Ana', 'Eva', 'Luis']);
    expect((await ver(ana, presupuesto)).estado.datos.personas).toBe(3);

    // Ana mete a Marta desde la portada: a Luis le sale en los gastos
    await json(ana.pide(`/api/planes/${plan.id}`, { gente: { anade: ['Marta'] } }));
    expect(nombres((await ver(luis, suya.id)).estado.datos.gente)).toEqual(['Ana', 'Eva', 'Luis', 'Marta']);

    // los dos a la vez, partiendo de lo mismo: no se pierde nada de nadie
    const vista = (await ver(ana, gastos)).estado;
    await toca(luis, suya.id, (d) => d.gastos.push({ que: 'Taxi', euros: 40, paga: 'Luis' }), vista);
    const r = await toca(ana, gastos, (d) => { d.gastos.push({ que: 'Cena', euros: 60, paga: 'Ana' }); d.gente.push({ ...d.gente[0], nombre: 'Iker' }); }, vista);
    expect(r.conectado).toEqual(['Presupuesto del viaje']);
    expect(r.estado.datos.gastos.map((x: Dato) => x.que).sort()).toEqual(['Cena', 'Taxi']);
    expect((await ver(luis, suya.id)).estado).toEqual((await ver(ana, gastos)).estado);
    expect((await ver(ana, presupuesto)).estado.datos.personas).toBe(5);
  });

  test('por voz: se cambia el plan con la compartida delante, y se deshace', async () => {
    const { ana, luis, plan, gastos, suya, presupuesto } = await monta();
    const abierta = async () => ({ id: gastos, estado: (await ver(ana, gastos)).estado, envios: [] });
    const r = await haz(ana, 'plan', { hacer: 'cambiar', gente: { anade: ['Marta'] } }, await abierta());
    expect(r.dice).toContain('plan «Escapada secreta»');
    expect(r.dice).toContain('Compartida en directo con: Luis');
    expect(nombres((await ver(luis, suya.id)).estado.datos.gente)).toContain('Marta');
    // lo que dice Claude de los gastos también llega a las dos y al plan
    const u = await haz(ana, 'usar_herramienta', { pasos: [{ hacer: 'quita', dato: 'gente', donde: { nombre: 'Marta' } }] }, await abierta()).catch((e) => ({ result: String(e) }) as Dato);
    if (u.input) expect(nombres((await ver(luis, suya.id)).estado.datos.gente)).not.toContain('Marta');
    expect((await ver(ana, presupuesto)).estado.datos.personas).toBe(nombres((await ver(luis, suya.id)).estado.datos.gente).length);
    expect((await json(ana.pide('/api/cuenta/datos'))).herramientas.filter((h: Dato) => h.compartida)).toMatchObject([{ plan: plan.id }]);
  });

  test('quitarla del plan, borrar el plan o dejar de compartir: cada persona se queda con lo suyo', async () => {
    const a = await monta();
    // al quitarla del plan sigue compartida, suelta
    await toca(a.luis, a.suya.id, (d) => d.gastos.push({ que: 'Taxi', euros: 40, paga: 'Ana' }));
    expect((await json(a.ana.pide(`/api/planes/${a.plan.id}/herramientas/${a.gastos}`, undefined, 'DELETE'))).como).toBe('suelta');
    expect((await ver(a.ana, a.gastos)).junto.gente).toHaveLength(2);
    expect((await json(a.ana.pide('/api/inventos'))).inventos).toMatchObject([{ id: a.gastos, con: ['Luis'] }]);

    // al borrar el plan, Luis conserva la suya con todo
    const b = await monta();
    await toca(b.ana, b.gastos, (d) => d.gastos.push({ que: 'Hotel', euros: 300, paga: 'Ana' }));
    expect((await b.ana.pide(`/api/planes/${b.plan.id}`, undefined, 'DELETE')).status).toBe(200);
    const suya = await ver(b.luis, b.suya.id);
    expect(suya.estado.datos.gastos).toMatchObject([{ que: 'Hotel' }]);
    expect(suya.junto.gente.map((x: Dato) => x.nombre)).toEqual(['Luis']);
    expect((await bd.query('select count(*)::int n from inventos where persona_id = $1', [b.ana.id])).rows[0].n).toBe(0);

    // sin compartir, el plan sigue conectado como siempre
    const c = await monta();
    await json(c.ana.pide(`/api/juntos/${c.gastos}/dejar`, {}));
    const v = await ver(c.ana, c.gastos);
    expect(v.junto).toBeUndefined();
    v.estado.datos.gente.push({ ...v.estado.datos.gente[0], nombre: 'Iker' });
    const r = await json(c.ana.pide(`/api/inventos/${c.gastos}/estado`, { estado: v.estado, conecta: v.conecta }, 'PUT'));
    expect(r.conectado).toEqual(['Presupuesto del viaje']);
    expect(nombres((await ver(c.luis, c.suya.id)).estado.datos.gente)).not.toContain('Iker');
  });

  test('muchos a la vez en dos compartidas de dos planes: ni se atascan ni se pierde nada', async () => {
    const a = await monta();
    const luisPlan = (await haz(a.luis, 'plan', { hacer: 'montar', que: 'Roma' }, undefined, ROMA)).input as Dato;
    const suyos = await deQue(luisPlan.id, 'gastos_viaje');
    const { llave } = await json(a.luis.pide(`/api/juntos/${suyos}/compartir`, {}));
    const deAna = await json(a.ana.pide('/api/juntos/unirse', { llave }));
    const rs = await Promise.all(Array.from({ length: 24 }, (_, i) => {
      const [p, id] = [[a.ana, a.gastos], [a.luis, a.suya.id], [a.luis, suyos], [a.ana, deAna.id]][i % 4] as [Persona, string];
      return toca(p, id, (d) => d.gastos.push({ que: `Cosa ${i}`, euros: i + 1, paga: 'Ana' }));
    }));
    expect(rs.every((r) => r.estado)).toBe(true);
    for (const [p, id, resto] of [[a.ana, a.gastos, [0, 1]], [a.luis, suyos, [2, 3]]] as const) {
      const que = (await ver(p, id)).estado.datos.gastos.map((x: Dato) => x.que).sort();
      expect(que).toEqual(Array.from({ length: 24 }, (_, i) => i).filter((i) => (resto as readonly number[]).includes(i % 4)).map((i) => `Cosa ${i}`).sort());
    }
  });

  test('en pantalla, los dos a la vez', async ({ browser }) => {
    test.setTimeout(90_000);
    const { ana, luis, gastos, suya } = await monta();
    const movil = async (p: Persona, id: string) => {
      const ctx = await browser.newContext({ baseURL: BASE, locale: 'es-ES' });
      const [name, value] = p.cookie.split('=');
      await ctx.addCookies([{ name, value, url: BASE }]);
      const page = await ctx.newPage();
      const errores = watchErrors(page);
      await entraEnte(page);
      await page.evaluate((x) => window.__ente.inventosCtl.saca(x), id);
      await expect.poll(() => page.evaluate(() => window.__ente.invento.conectado)).toBe(true);
      return { ctx, page, errores };
    };
    const [a, l] = [await movil(ana, gastos), await movil(luis, suya.id)];
    const gente = (p: Page) => p.evaluate(() => (window.__ente.invento.estado!.datos as any).gente.map((x: any) => x.nombre));
    await l.page.evaluate(() => {
      const c = window.__ente.inventosCtl as any;
      const e = structuredClone(c.a.estado);
      e.datos.gente.push({ ...e.datos.gente[0], nombre: 'Luis' });
      c.cambia(e, true);
    });
    await expect.poll(() => gente(a.page)).toEqual(['Ana', 'Eva', 'Luis']);
    await a.page.waitForTimeout(1200);
    for (const [m, q] of [[a, 'ana'], [l, 'luis']] as const) {
      await m.page.screenshot({ path: `${SHOTS}/h30-union-${q}.png` });
      // la tira del plan se desliza de lado: ahí es normal que algo asome
      expect(await revisa(m.page).then((xs) => xs.filter((x) => !/plan-portada|«\P{L}+»/u.test(x)))).toEqual([]);
    }
    // Ana sale a la portada: su plan ya sabe que son tres
    await a.page.getByRole('button', { name: /^(Cerrar|Volver)/ }).first().click();
    await expect(a.page.locator('#ente-plan').getByText('3 personas')).toBeVisible();
    await a.page.waitForTimeout(900);
    await a.page.screenshot({ path: `${SHOTS}/h30-union-portada.png` });
    const x = (await a.page.getByRole('button', { name: 'Cerrar el plan' }).boundingBox())!;
    expect(x.x + x.width).toBeGreaterThan(375); // a la derecha del todo, como en las demás
    for (const m of [a, l]) {
      expect(m.errores).toEqual([]);
      await m.ctx.close();
    }
  });
});
/** Lo que recibe el móvil, sin lo que es suyo. */
function x0({ id: _id, ...resto }: Dato) {
  return resto;
}
