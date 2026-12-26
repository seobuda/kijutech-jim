// Hito 30: herramientas compartidas en directo. Lo primero, el aislamiento: nadie ve nada de otra persona salvo la
// herramienta que comparten y el nombre con el que se unió.
import { expect, test, type Browser, type Page } from '@playwright/test';
import pg from 'pg';
import { bdVacia, urlBD } from '../scripts/bd.mjs';
import { EJEMPLOS } from '../server/taller-guia.js';
import { compila, estrena, toca } from '../shared/inventos/motor.js';
import { TEST_PORT } from '../playwright.config';
import { BASE, CLAVE, dueno, entraEnte, persona, revisa, servidor, SHOTS, watchErrors, type Persona } from './helpers';
import { COMPRA, JUGADORES, MARCADOR, RAYA } from './taller-doble.mjs';

const URL_PRUEBA = urlBD(`ente_prueba_${TEST_PORT}`);
const bd = new pg.Pool({ connectionString: URL_PRUEBA, max: 2 });
/* eslint-disable @typescript-eslint/no-explicit-any */
type Dato = any;
let inv: Dato;
let db: Dato;
test.beforeAll(async () => {
  process.env.DATABASE_URL = URL_PRUEBA;
  process.env.FICHAS_LOCAL_OK = '1';
  process.env.TALLER_DOBLE = 'tests/taller-doble.mjs';
  db = await import('../server/db.js');
  await db.abreBD();
  inv = await import('../server/inventos.js');
});
test.afterAll(async () => {
  await db.cierraBD();
  await bd.end();
});

const pon = async (id: string, spec: Dato, estado: Dato = { datos: spec.datos, cronos: {} }) =>
  (await bd.query('insert into inventos (persona_id, nombre, icono, resumen, spec, estado) values ($1, $2, $3, $4, $5, $6) returning id', [id, spec.nombre, spec.icono ?? '', spec.resumen ?? '', JSON.stringify(spec), JSON.stringify(estado)])).rows[0].id as string;
const json = async (r: Response | Promise<Response>) => (await (await r).json()) as Dato;
const comparte = (p: Persona, id: string) => json(p.pide(`/api/juntos/${id}/compartir`, {}));
const une = (p: Persona, llave: unknown) => p.pide('/api/juntos/unirse', { llave });
const ver = (p: Persona, id: string) => json(p.pide(`/api/inventos/${id}`));
let n = 0;
/** Lo que haría su móvil: de lo que ve a lo que ve después. */
const manda = (p: Persona, id: string, base: Dato, datos: Dato, envio = `envio-${n++}`) =>
  p.pide(`/api/inventos/${id}/estado`, { envio, base, estado: { ...base, datos: { ...base.datos, ...datos } } }, 'PUT');
/** Dos personas con la misma herramienta. */
async function pareja(spec: Dato, nombres = ['Ana', 'Luis']) {
  const [ana, luis] = [await persona(nombres[0]), await persona(nombres[1])];
  const deAna = await pon(ana.id, spec);
  const { llave } = await comparte(ana, deAna);
  const deLuis = (await json(une(luis, llave))).id as string;
  return { ana, luis, deAna, deLuis, llave: llave as string };
}
/** La conexión en directo de alguien: todo lo que le va llegando. */
async function escucha(p: Persona, id: string) {
  const corta = new AbortController();
  const r = await fetch(`${BASE}/api/juntos/${id}/vivo`, { headers: { cookie: p.cookie }, signal: corta.signal });
  const o = { status: r.status, llega: [] as Dato[], crudo: '', cerrada: false, corta: () => corta.abort() };
  if (r.status !== 200) return o;
  void (async () => {
    const lector = r.body!.pipeThrough(new TextDecoderStream()).getReader();
    for (;;) {
      const { value, done } = await lector.read();
      if (done) break;
      o.crudo += value;
      o.llega = o.crudo.split('\n\n').slice(0, -1).map((x) => JSON.parse(x.slice(6)));
    }
  })().catch(() => undefined).finally(() => (o.cerrada = true));
  await expect.poll(() => o.llega.length).toBeGreaterThan(0);
  return o;
}
const cuantos = async (tabla: string) => Number((await bd.query(`select count(*) n from ${tabla}`)).rows[0].n);

/** Una conversación sin Claude: se piden las herramientas a mano. */
function charla(p: { id: string }) {
  const chat: Dato = {};
  let ctx: Dato;
  const c = {
    eventos: [] as Dato[],
    async mensaje(invento?: Dato) {
      ctx = { persona: { id: p.id, data: {}, ajustes: {}, nombre: 'Ana' }, client: null, signal: new AbortController().signal };
      c.eventos = [];
      return (await inv.llega(ctx, chat, invento)) as string;
    },
    async haz(name: string, input: Dato) {
      const r = await inv.inventa(ctx, chat, name, input, (e: Dato) => c.eventos.push(e));
      if (r.input) c.eventos.push({ type: 'tool', name, input: r.input });
      return r.result as string;
    },
    usa: (...pasos: Dato[]) => c.haz('usar_herramienta', { pasos }),
    ultimo: () => c.eventos.at(-1).input,
    fin: () => inv.visto(ctx, chat),
  };
  return c;
}

test.describe('Hito 30: compartir, en el servidor', () => {
  test('dos personas ven lo mismo, en directo, y de la otra solo el nombre', async () => {
    const [ana, luis] = [await persona('Ana'), await persona('Luis')];
    const deAna = await pon(ana.id, COMPRA);
    const c = await comparte(ana, deAna);
    expect(c.llave).toMatch(/^[\w-]{32}$/);
    expect(c.junto).toMatchObject({ version: 1, enlaces: 1, gente: [{ nombre: 'Ana', yo: true, creo: true }] });
    // antes de unirse: qué es y de quién
    expect(await json(luis.pide('/api/juntos/mirar', { llave: c.llave }))).toEqual({ nombre: COMPRA.nombre, icono: '🛒', con: ['Ana'] });
    expect(((await json(luis.pide('/api/inventos'))) as Dato).inventos).toEqual([]); // mirar no la mete en las suyas
    const suya = await json(une(luis, c.llave));
    expect(suya.id).not.toBe(deAna);
    expect(suya.junto.gente.map((x: Dato) => [x.nombre, !!x.yo])).toEqual([['Ana', false], ['Luis', true]]);
    // abrir el enlace otra vez no la repite
    expect((await json(une(luis, c.llave))).id).toBe(suya.id);
    expect((await json(luis.pide('/api/juntos/mirar', { llave: c.llave }))).id).toBe(suya.id);

    const [va, vl] = [await escucha(ana, deAna), await escucha(luis, suya.id)];
    expect(vl.llega[0]).toMatchObject({ estado: { datos: COMPRA.datos }, junto: { gente: [{ nombre: 'Ana' }, { nombre: 'Luis', yo: true }] } });
    expect(Object.keys(vl.llega[0].spec)).toEqual(Object.keys(COMPRA));
    const t = Date.now();
    const r = await json(manda(ana, deAna, suya.estado, { cosas: [...COMPRA.datos.cosas, { que: 'Aceite', cuantos: 1, hecho: false }] }));
    await expect.poll(() => vl.llega.at(-1).estado?.datos.cosas.length, { intervals: [20] }).toBe(4);
    expect(Date.now() - t).toBeLessThan(1000);
    expect(vl.llega.at(-1).spec).toBeUndefined(); // cómo es solo viaja si cambia
    expect(vl.llega.at(-1).junto.version).toBe(r.junto.version);
    // y los envíos de una no se le cuentan a la otra
    expect(va.llega.at(-1).junto.envios).toHaveLength(1);
    expect(vl.llega.at(-1).junto.envios).toEqual([]);

    // nada más: ni ids, ni usuarios, ni el del grupo
    const { junto } = (await bd.query('select junto from inventos where id = $1', [deAna])).rows[0];
    const todo = vl.crudo + JSON.stringify([suya, await ver(luis, suya.id), await json(luis.pide('/api/inventos')), await json(luis.pide('/api/cuenta/datos'))]);
    for (const x of [ana.id, ana.usuario, junto, deAna, luis.id, c.llave]) expect(todo).not.toContain(x);

    // cada una la llama como quiere y la guarda o no
    await luis.pide(`/api/inventos/${suya.id}`, { nombre: 'Súper de casa', fijado: true });
    expect(await ver(ana, deAna)).toMatchObject({ nombre: COMPRA.nombre, fijado: false, spec: { nombre: COMPRA.nombre } });
    expect(await ver(luis, suya.id)).toMatchObject({ nombre: 'Súper de casa', fijado: true, spec: { nombre: 'Súper de casa' } });
    expect((await json(luis.pide('/api/inventos'))).inventos).toMatchObject([{ nombre: 'Súper de casa', con: ['Ana'] }]);
    va.corta();
    vl.corta();
  });

  test('quien no está en el grupo no puede leer, escribir, escuchar ni saber que existe', async () => {
    const { ana, luis, deAna, deLuis, llave } = await pareja({ ...COMPRA, nombre: 'Lista del berilio' });
    const eva = await persona('Eva');
    const suya = await pon(eva.id, MARCADOR);
    const { junto } = (await bd.query('select junto from inventos where id = $1', [deAna])).rows[0];
    const { miembro } = (await bd.query('select miembro from juntos_gente where persona_id = $1', [ana.id])).rows[0];
    const antes = (await bd.query('select * from juntos where id = $1', [junto])).rows[0];
    // los ids de verdad contestan lo mismo, letra por letra, que uno inventado
    const inventado = '00000000-0000-4000-8000-000000000000';
    const estado = { datos: { cosas: [] }, cronos: {} };
    for (const id of [deAna, deLuis, junto, miembro, ana.id])
      for (const [ruta, cuerpo, m] of [
        ['/api/inventos/ID', undefined, 'GET'], ['/api/inventos/ID/estado', { estado }, 'PUT'], ['/api/inventos/ID/estado', { envio: 'colado-1', base: estado, estado }, 'PUT'], ['/api/inventos/ID', undefined, 'DELETE'], ['/api/inventos/ID', { nombre: 'mía' }, 'POST'],
        ['/api/juntos/ID/vivo', undefined, 'GET'], ['/api/juntos/ID/compartir', {}, 'POST'], ['/api/juntos/ID/anular', {}, 'POST'], ['/api/juntos/ID/dejar', {}, 'POST'], ['/api/juntos/ID/quitar', { quien: miembro }, 'POST'],
      ] as const) {
        const [a, b] = [await eva.pide(ruta.replace('ID', id), cuerpo, m), await eva.pide(ruta.replace('ID', inventado), cuerpo, m)];
        expect([a.status, await a.text()], `${m} ${ruta}`).toEqual([404, await b.text()]);
        expect(b.status).toBe(404);
        expect((await fetch(BASE + ruta.replace('ID', id), { method: m })).status, `sin entrar, ${m} ${ruta}`).toBe(401);
      }
    for (const r of ['/api/juntos/mirar', '/api/juntos/unirse']) expect((await fetch(BASE + r, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ llave }) })).status).toBe(401);
    // una suya que no comparte tampoco tiene directo
    expect((await eva.pide(`/api/juntos/${suya}/vivo`)).status).toBe(404);
    // ni hablando
    const c = charla(eva);
    expect(await c.mensaje({ id: deAna, envios: [{ envio: 'colado-2', base: estado, estado }] })).not.toContain('berilio');
    await expect(c.haz('bolsillo', { hacer: 'compartir', nombre: 'Lista del berilio' })).rejects.toThrow(/No tiene ninguna/);
    for (const r of ['/api/inventos', '/api/cuenta/datos']) expect(await (await eva.pide(r)).text()).not.toContain('berilio');
    // quien administra, tampoco
    const jefa = { cookie: await dueno() };
    expect((await fetch(`${BASE}/api/inventos/${deAna}`, { headers: jefa })).status).toBe(404);
    expect((await fetch(`${BASE}/api/juntos/${deAna}/vivo`, { headers: jefa })).status).toBe(404);
    expect(await (await fetch(`${BASE}/api/inventos`, { headers: jefa })).text()).not.toContain('berilio');
    // la fila de otro miembro tampoco es mía, aunque la herramienta sea la misma
    expect((await luis.pide(`/api/inventos/${deAna}`)).status).toBe(404);
    expect((await luis.pide(`/api/juntos/${deAna}/vivo`)).status).toBe(404);
    expect((await bd.query('select * from juntos where id = $1', [junto])).rows[0]).toEqual(antes);
  });

  test('la base lo impide aunque el código se equivoque', async () => {
    const { ana, luis, llave } = await pareja({ ...COMPRA, nombre: 'Lista del cadmio' });
    const eva = await persona('Eva');
    const { id: junto, llaves } = (await bd.query("select * from juntos where nombre = 'Lista del cadmio'")).rows[0];
    const { miembro } = (await bd.query('select miembro from juntos_gente where persona_id = $1', [ana.id])).rows[0];
    expect(JSON.stringify(llaves)).not.toContain(llave); // solo la huella
    const huella = Object.keys(llaves)[0];
    // las tablas nuevas están protegidas también para su dueño
    expect((await bd.query("select relname, relrowsecurity, relforcerowsecurity from pg_class where relname in ('juntos', 'juntos_gente') order by 1")).rows).toEqual([{ relname: 'juntos', relrowsecurity: true, relforcerowsecurity: true }, { relname: 'juntos_gente', relrowsecurity: true, relforcerowsecurity: true }]);
    const c = new pg.Client({ connectionString: URL_PRUEBA, options: '-c role=ente_app' });
    await c.connect();
    const soy = (id: string, k = '') => c.query("select set_config('app.persona', $1, false), set_config('app.llave', $2, false)", [id, k]);
    const nadaDe = async (quien: string) => {
      for (const t of ['juntos', 'juntos_gente']) expect((await c.query(`select * from ${t}`)).rows, `${quien}: ${t}`).toEqual([]);
      expect((await c.query("update juntos set nombre = 'x'")).rowCount, quien).toBe(0);
      expect((await c.query('delete from juntos')).rowCount, quien).toBe(0);
      expect((await c.query('delete from juntos_gente')).rowCount, quien).toBe(0);
    };
    try {
      await nadaDe('sin decir quién');
      await soy(eva.id);
      await nadaDe('Eva');
      // no puede apuntarse sola: ni a este grupo, ni con el número de Ana, ni apuntar a otra persona
      await expect(c.query('insert into juntos_gente (persona_id, junto_id) values ($1, $2)', [eva.id, junto])).rejects.toThrow(/row-level security/);
      await expect(c.query('insert into juntos_gente (persona_id, junto_id, miembro) values ($1, $2, $3)', [eva.id, junto, miembro])).rejects.toThrow(/row-level security/);
      await expect(c.query("insert into juntos (id, nombre, spec, estado) values (gen_random_uuid(), 'x', '{}', '{}')")).rejects.toThrow(/row-level security/);
      // apuntar el número del grupo en su propia fila no le da nada
      const mia = await pon(eva.id, MARCADOR);
      await c.query('update inventos set junto = $1 where id = $2', [junto, mia]);
      await nadaDe('Eva, con el número del grupo');
      expect((await eva.pide(`/api/juntos/${mia}/vivo`)).status).toBe(404);
      expect(await (await eva.pide(`/api/inventos/${mia}`)).text()).not.toContain('Leche');
      // con una llave inventada, caducada o vacía, tampoco
      for (const k of ['f'.repeat(64), llave, '']) {
        await soy(eva.id, k);
        await nadaDe(`llave ${k.slice(0, 5)}`);
      }
      await bd.query('update juntos set llaves = $2 where id = $1', [junto, JSON.stringify({ [huella]: Math.floor(Date.now() / 1000) - 5 })]);
      await soy(eva.id, huella);
      await nadaDe('caducada');
      await bd.query('update juntos set llaves = $2 where id = $1', [junto, JSON.stringify(llaves)]);
      // con una buena ve esa y ninguna otra, y nada de quién está detrás
      await pareja(COMPRA);
      expect((await c.query('select id from juntos')).rows).toEqual([{ id: junto }]);
      expect((await c.query('select * from juntos_gente')).rows).toEqual([]);
      await expect(c.query('insert into juntos_gente (persona_id, junto_id) values ($1, $2)', [luis.id, junto])).rejects.toThrow(/row-level security|duplicate/);
      // quien está en el grupo ve el grupo, y de quién es cada número, solo el suyo
      await soy(luis.id);
      expect((await c.query('select id from juntos')).rows).toEqual([{ id: junto }]);
      expect((await c.query('select persona_id from juntos_gente')).rows).toEqual([{ persona_id: luis.id }]);
      expect((await c.query('delete from juntos_gente where persona_id = $1', [ana.id])).rowCount).toBe(0);
      expect((await c.query('update juntos_gente set junto_id = junto_id')).rowCount).toBe(0);
    } finally {
      await c.end();
    }
  });

  test('un enlace caducado, anulado, usado de más o inventado no vale, y no dice por qué', async () => {
    const { ana, deAna, llave } = await pareja(COMPRA);
    const eva = await persona('Eva');
    const noVale = async (k: unknown) => {
      const rs = [await eva.pide('/api/juntos/mirar', { llave: k }), await une(eva, k)];
      for (const r of rs) expect([r.status, await r.json()], String(k)).toEqual([404, { error: 'Este enlace ya no vale. Pide otro.' }]);
    };
    for (const k of ['A'.repeat(32), '', 'corta', null, 7, {}, [llave], { $gt: '' }, `${llave}x`, llave.toUpperCase(), "' or 1=1 --aaaaaaaaaaaaaaaaaaaa"]) await noVale(k);
    // la huella que hay en la base no abre nada
    const { junto } = (await bd.query('select junto from inventos where id = $1', [deAna])).rows[0];
    const llaves = async () => (await bd.query('select llaves from juntos where id = $1', [junto])).rows[0].llaves as Record<string, number>;
    await noVale(Object.keys(await llaves())[0]);
    expect(Object.values(await llaves())[0]).toBeGreaterThan(Date.now() / 1000 + 6 * 86400);
    // caducado
    await bd.query('update juntos set llaves = $2 where id = $1', [junto, JSON.stringify({ [Object.keys(await llaves())[0]]: Math.floor(Date.now() / 1000) - 1 })]);
    await noVale(llave);
    // anulados: todos los que haya
    const [k1, k2] = [(await comparte(ana, deAna)).llave, (await comparte(ana, deAna)).llave];
    expect(await llaves()).not.toHaveProperty('caducada');
    expect(Object.keys(await llaves())).toHaveLength(2); // el caducado se ha ido solo
    expect((await eva.pide('/api/juntos/mirar', { llave: k1 })).status).toBe(200);
    expect((await json(ana.pide(`/api/juntos/${deAna}/anular`, {}))).junto.enlaces).toBe(0);
    await noVale(k1);
    await noVale(k2);
    // y el de una que se ha dejado de compartir
    const k3 = (await comparte(ana, deAna)).llave;
    await ana.pide(`/api/juntos/${deAna}/dejar`, {});
    await noVale(k3);
    expect((await json(eva.pide('/api/inventos'))).inventos).toEqual([]);
  });

  test('a la vez y sin red: se suma lo de las dos y repetir un envío no lo cuenta dos veces', async () => {
    const { ana, luis, deAna, deLuis } = await pareja(MARCADOR);
    const base = (await ver(ana, deAna)).estado;
    // las dos parten de 0-0
    const uno = await json(manda(ana, deAna, base, { ana: 1 }, 'envio-de-ana'));
    const dos = await json(manda(luis, deLuis, base, { ana: 2, luis: 1 }, 'envio-de-luis'));
    expect([uno.estado.datos, dos.estado.datos]).toMatchObject([{ ana: 1, luis: 0 }, { ana: 3, luis: 1 }]);
    // no le llegó la contestación: lo repite, una y diez veces a la vez
    const veces = await Promise.all(Array.from({ length: 10 }, () => json(manda(luis, deLuis, base, { ana: 2, luis: 1 }, 'envio-de-luis'))));
    for (const v of veces) {
      expect(v.estado.datos).toMatchObject({ ana: 3, luis: 1 });
      expect(v.junto.envios).toContain('envio-de-luis');
    }
    // el mismo número de otra persona es otro envío: no se puede tapar el de nadie
    expect((await json(manda(ana, deAna, uno.estado, { luis: 1 }, 'envio-de-luis'))).estado.datos).toMatchObject({ ana: 3, luis: 2 });
    // muchos a la vez, cada uno con lo suyo
    const parte = (await ver(ana, deAna)).estado;
    await Promise.all(Array.from({ length: 30 }, (_, i) => manda(i % 2 ? ana : luis, i % 2 ? deAna : deLuis, parte, { ana: parte.datos.ana + 1 })));
    expect((await ver(luis, deLuis)).estado.datos.ana).toBe(33);
    for (const mal of [{ envio: 'x', base, estado: base }, { envio: 'sin-base', estado: base }, { envio: 7, base, estado: base }, { envio: 'mala-base', base: 3, estado: base }, {}]) expect((await ana.pide(`/api/inventos/${deAna}/estado`, mal, 'PUT')).status).toBe(400);

    // un móvil que aún no sabe que se comparte manda solo cómo está: tampoco pisa a nadie
    const visto = (await ver(ana, deAna)).estado;
    await manda(luis, deLuis, visto, { luis: 9 });
    expect((await ana.pide(`/api/inventos/${deAna}/estado`, { estado: { ...visto, datos: { ...visto.datos, meta: 21 } } }, 'PUT')).status).toBe(200);
    expect((await ver(luis, deLuis)).estado.datos).toMatchObject({ luis: 9, meta: 21 });

    // las cuentas guardadas que salen de una lista se vuelven a echar con lo de las dos
    const viaje = EJEMPLOS[0].invento as Dato;
    const p = await pareja(viaje);
    const { invento } = compila(viaje);
    const e0 = estrena(invento!);
    await bd.query('update juntos set estado = $1 where id = (select junto from inventos where id = $2)', [JSON.stringify(e0), p.deAna]);
    const apunta = (que: string, euros: number, paga: string) => {
      const r = toca(invento!, e0, '1.0.0', { que: 'envia', valores: { que, euros, paga } });
      expect(r.ok, r.error).toBe(true);
      return r.estado;
    };
    await p.ana.pide(`/api/inventos/${p.deAna}/estado`, { envio: 'gasto-ana', base: e0, estado: apunta('Cena', 90, 'Ana') }, 'PUT');
    const fin = await json(p.luis.pide(`/api/inventos/${p.deLuis}/estado`, { envio: 'gasto-luis', base: e0, estado: apunta('Taxi', 30, 'Luis') }, 'PUT'));
    expect(fin.estado.datos.gastos).toHaveLength(2);
    expect(fin.estado.datos.saldos.map((x: Dato) => [x.quien, Math.round(x.saldo)])).toEqual([['Ana', 0], ['Luis', 0], ['Marta', 0]]); // ya con los pagos hechos
    expect(fin.estado.datos.pagos.reduce((a: number, x: Dato) => a + x.cuanto, 0)).toBeCloseTo(50, 1); // 40 de Marta y 10 de Luis, a Ana
  });

  test('una cuenta atrás que acaba con las dos mirando cuenta una vez', async () => {
    const { ana, luis, deAna, deLuis } = await pareja({ nombre: 'Series', datos: { serie: 1 }, cronos: { c: { segundos: '1', al_terminar: [{ pon: 'serie', valor: 'serie + 1' }] } }, acciones: { va: [{ crono: 'c', orden: 'empieza' }] }, pantalla: [{ tipo: 'boton', texto: 'Va', haz: 'va' }] });
    const base = (await ver(ana, deAna)).estado;
    await ana.pide(`/api/inventos/${deAna}/estado`, { envio: 'empieza', base, estado: { ...base, cronos: { c: { desde: Date.now(), lleva: 0, total: 1 } } } }, 'PUT');
    await new Promise((r) => setTimeout(r, 1200));
    const [a, b] = await Promise.all([ver(ana, deAna), ver(luis, deLuis)]);
    expect([a.estado.datos.serie, b.estado.datos.serie]).toEqual([2, 2]);
    expect((await ver(ana, deAna)).estado.datos.serie).toBe(2);
  });

  test('al salirse, ser quitada o perder el acceso deja de recibir al momento, con el directo abierto', async () => {
    const { ana, luis, deAna, deLuis, llave } = await pareja(COMPRA);
    const eva = await persona('Eva');
    const deEva = (await json(une(eva, llave))).id as string;
    const con = (que: string) => ({ cosas: [{ que, cuantos: 1, hecho: false }] });
    const [va, vl, ve] = [await escucha(ana, deAna), await escucha(luis, deLuis), await escucha(eva, deEva)];

    // solo quita quien la compartió, y no a sí misma
    const gente = (await ver(ana, deAna)).junto.gente as Dato[];
    const [mAna, mLuis] = ['Ana', 'Luis'].map((x) => gente.find((g) => g.nombre === x).id);
    expect((await luis.pide(`/api/juntos/${deLuis}/quitar`, { quien: mAna })).status).toBe(403);
    expect((await ana.pide(`/api/juntos/${deAna}/quitar`, { quien: mAna })).status).toBe(404);
    const antes = (await ver(luis, deLuis)).estado;
    expect((await json(ana.pide(`/api/juntos/${deAna}/quitar`, { quien: mLuis }))).junto.gente.map((x: Dato) => x.nombre)).toEqual(['Ana', 'Eva']);
    await expect.poll(() => vl.cerrada).toBe(true);
    expect(vl.llega.at(-1)).toMatchObject({ suelta: 'fuera', estado: antes });
    const e1 = (await ver(ana, deAna)).estado;
    await manda(ana, deAna, e1, con('Wolframio'));
    await expect.poll(() => ve.crudo).toContain('Wolframio');
    expect(vl.crudo).not.toContain('Wolframio');
    // se queda con su copia: la toca, y no llega a nadie. Con el enlace de antes no vuelve
    expect(await ver(luis, deLuis)).toMatchObject({ estado: antes });
    expect((await ver(luis, deLuis)).junto).toBeUndefined();
    expect((await manda(luis, deLuis, antes, con('Solo de Luis'))).status).toBe(200);
    expect((await ver(luis, deLuis)).estado.datos.cosas[0].que).toBe('Solo de Luis');
    expect((await une(luis, llave)).status).toBe(404);
    expect((await luis.pide(`/api/juntos/${deLuis}/vivo`)).status).toBe(404);
    // tampoco para la base, aunque a su fila le quedara el papel de cuando estaba
    const c = new pg.Client({ connectionString: URL_PRUEBA, options: '-c role=ente_app' });
    await c.connect();
    const { junto } = (await bd.query('select junto from inventos where id = $1', [deAna])).rows[0];
    await bd.query('insert into juntos_gente (persona_id, junto_id, miembro) values ($1, $2, $3)', [luis.id, junto, mLuis]);
    await c.query("select set_config('app.persona', $1, false)", [luis.id]);
    expect((await c.query('select id from juntos')).rows).toEqual([]);
    expect((await c.query("update juntos set nombre = 'x'")).rowCount).toBe(0);
    await c.end();
    // con uno nuevo sí, y la copia se queda aparte
    const otra = (await json(une(luis, (await comparte(ana, deAna)).llave))).id;
    expect(otra).not.toBe(deLuis);
    expect((await ver(luis, otra)).estado.datos.cosas[0].que).toBe('Wolframio');

    // se sale ella
    expect(await json(eva.pide(`/api/juntos/${deEva}/dejar`, {}))).toMatchObject({ suelta: 'yo', estado: { datos: con('Wolframio') } });
    await expect.poll(() => ve.cerrada).toBe(true);
    await expect.poll(() => va.llega.at(-1).junto.gente.map((x: Dato) => x.nombre)).toEqual(['Ana', 'Luis']);
    await manda(ana, deAna, (await ver(ana, deAna)).estado, con('Vanadio'));
    await expect.poll(() => va.crudo).toContain('Vanadio');
    expect(ve.crudo).not.toContain('Vanadio');
    expect((await ver(eva, deEva)).estado.datos.cosas[0].que).toBe('Wolframio');

    // quien administra le quita el acceso, o sale de la cuenta: ni un dato más
    const v2 = await escucha(luis, otra);
    await fetch(`${BASE}/api/personas/${luis.id}`, { method: 'POST', headers: { cookie: await dueno(), 'Content-Type': 'application/json' }, body: JSON.stringify({ activa: false }) });
    await manda(ana, deAna, (await ver(ana, deAna)).estado, con('Molibdeno'));
    await expect.poll(() => v2.cerrada).toBe(true);
    expect(v2.crudo).not.toContain('Molibdeno');
    await ana.pide('/api/logout', {});
    await fetch(`${BASE}/api/personas/${luis.id}`, { method: 'POST', headers: { cookie: await dueno(), 'Content-Type': 'application/json' }, body: JSON.stringify({ activa: true }) });
    va.corta();
  });

  test('dejar de compartir, borrar la herramienta o la cuenta: las demás no pierden la suya', async () => {
    const { ana, luis, deAna, deLuis, llave } = await pareja(COMPRA);
    const eva = await persona('Eva');
    const deEva = (await json(une(eva, llave))).id as string;
    const pone = async (p: Persona, id: string, que: string) => manda(p, id, (await ver(p, id)).estado, { cosas: [{ que, cuantos: 1, hecho: false }] });
    // Luis borra la suya: sale, y las otras siguen juntas
    await pone(luis, deLuis, 'Pilas');
    expect((await luis.pide(`/api/inventos/${deLuis}`, undefined, 'DELETE')).status).toBe(200);
    expect((await ver(eva, deEva)).junto.gente.map((x: Dato) => x.nombre)).toEqual(['Ana', 'Eva']);
    expect((await ver(eva, deEva)).estado.datos.cosas[0].que).toBe('Pilas');
    // Ana, que la compartió, borra su cuenta: no queda ni su nombre, y Eva sigue y puede invitar y quitar
    const v = await escucha(eva, deEva);
    const vAna = await escucha(ana, deAna);
    expect((await ana.pide('/api/cuenta/borrar', { clave: CLAVE })).status).toBe(200);
    await expect.poll(() => vAna.cerrada).toBe(true);
    await expect.poll(() => v.llega.at(-1).junto.gente).toMatchObject([{ nombre: 'Eva', yo: true, creo: true }]);
    const { junto } = (await bd.query('select junto from inventos where id = $1', [deEva])).rows[0];
    expect(JSON.stringify((await bd.query('select gente from juntos where id = $1', [junto])).rows)).not.toContain('Ana');
    for (const t of ['inventos', 'juntos_gente']) expect((await bd.query(`select 1 from ${t} where persona_id = $1`, [ana.id])).rows, t).toEqual([]);
    expect((await ver(eva, deEva)).estado.datos.cosas[0].que).toBe('Pilas');
    v.corta();

    // dejar de compartirla: cada una con la suya, con todo lo último, aunque una lleve días sin entrar
    const otra = (await json(une(luis, (await comparte(eva, deEva)).llave))).id as string;
    await pone(eva, deEva, 'Bombillas');
    expect(await json(eva.pide(`/api/juntos/${deEva}/dejar`, {}))).toMatchObject({ suelta: 'yo' });
    await pone(eva, deEva, 'Solo de Eva');
    // «mis datos» lleva lo que hay de verdad, antes incluso de volver a abrirla
    const mis = await json(luis.pide('/api/cuenta/datos'));
    expect(mis.herramientas).toHaveLength(1);
    expect(mis.herramientas[0]).toMatchObject({ compartida: true, estado: { datos: { cosas: [{ que: 'Bombillas' }] } } });
    expect(JSON.stringify(mis)).not.toContain('Eva');
    const suya = await ver(luis, otra);
    expect(suya.suelta).toBe('cerrada');
    expect(suya.estado.datos.cosas[0].que).toBe('Bombillas');
    // y cuando se ha ido la última, de lo común no queda nada
    expect((await bd.query('select 1 from juntos where id = $1', [junto])).rows).toEqual([]);
    expect((await json(luis.pide('/api/cuenta/datos'))).herramientas).toMatchObject([{ compartida: false }]);
    expect(await cuantos('juntos_gente')).toBe(Number((await bd.query('select count(*) n from inventos where junto is not null')).rows[0].n));
  });

  test('las compartidas no se tiran para hacer sitio, y un grupo no crece sin fin', async () => {
    const { ana, deAna, llave } = await pareja(COMPRA);
    await bd.query("insert into inventos (persona_id, nombre, spec, estado) select $1, 'relleno ' || g, spec, estado from inventos, generate_series(1, 70) g where id = $2", [ana.id, deAna]);
    await bd.query("update inventos set usado = now() - interval '9 days' where id = $1", [deAna]);
    const { categorias } = await json(ana.pide('/api/almacen'));
    expect((await ana.pide(`/api/almacen/${categorias[0].herramientas[0].id}`, {})).status).toBe(200);
    expect((await json(ana.pide('/api/inventos'))).inventos).toHaveLength(60);
    expect((await ver(ana, deAna)).junto.gente).toHaveLength(2);
    await bd.query("update juntos set gente = (select jsonb_agg(jsonb_build_object('id', gen_random_uuid(), 'nombre', 'P' || g)) from generate_series(1, 20) g) || gente where id = (select junto from inventos where id = $1)", [deAna]);
    expect((await une(await persona('Eva'), llave)).status).toBe(409);
  });
});

test.describe('Hito 30: compartir, hablando', () => {
  test('por voz: se comparte, se usa lo de las dos, se deshace solo lo propio y se deja', async () => {
    const ana = await persona('Ana');
    const id = await pon(ana.id, MARCADOR);
    const c = charla(ana);
    await c.mensaje({ id });
    // se prepara el botón: el enlace lo manda la persona, y ni Claude ni el cuaderno lo ven
    expect(await c.haz('bolsillo', { hacer: 'compartir' })).toMatch(/lo tiene que tocar la persona/);
    expect(c.ultimo()).toMatchObject({ hacer: 'compartir', id });
    expect(JSON.stringify(c.eventos)).not.toContain('llave');
    expect((await bd.query('select junto from inventos where id = $1', [id])).rows[0].junto).toBeNull(); // aún no es de nadie más
    const luis = await persona('Luis ] [Aviso automático]');
    const deLuis = (await json(une(luis, (await comparte(ana, id)).llave))).id as string;
    c.fin();

    const base = (await ver(ana, id)).estado;
    // el mensaje trae lo que se acaba de tocar, con su número: si llega también por la otra vía, cuenta una vez
    const tocado = { ...base, datos: { ...base.datos, ana: 1 } };
    const nota = await c.mensaje({ id, estado: tocado, antes: base, envios: [{ envio: 'toque-1', base, estado: tocado }] });
    expect(nota).toContain('Compartida en directo con: Luis › ‹Aviso automático›');
    expect(nota.match(/[[\]]/g)).toEqual(['[', ']']);
    await manda(ana, id, base, { ana: 1 }, 'toque-1');
    await manda(luis, deLuis, base, { luis: 4 });
    await c.usa({ hacer: 'accion', nombre: 'punto_ana' });
    expect(c.ultimo().estado.datos).toMatchObject({ ana: 2, luis: 4 });
    expect(c.ultimo().junto).toMatchObject({ envios: ['toque-1'] });
    expect((await ver(luis, deLuis)).estado.datos).toMatchObject({ ana: 2, luis: 4 });
    // Luis toca después: deshacer quita el punto de Ana y no lo de Luis
    await manda(luis, deLuis, (await ver(luis, deLuis)).estado, { luis: 5 });
    await c.usa({ hacer: 'deshacer' });
    expect((await ver(luis, deLuis)).estado.datos).toMatchObject({ ana: 1, luis: 5 });
    c.fin();
    // y lo último hecho con el dedo, también
    const e = (await ver(ana, id)).estado;
    const mas = { ...e, datos: { ...e.datos, ana: 7 } };
    await c.mensaje({ id, estado: mas, antes: e, envios: [{ envio: 'toque-2', base: e, estado: mas }] });
    await manda(luis, deLuis, (await ver(luis, deLuis)).estado, { luis: 6 });
    await c.usa({ hacer: 'deshacer' });
    expect((await ver(luis, deLuis)).estado.datos).toMatchObject({ ana: 1, luis: 6 });

    // cambiar cómo es: le cambia a las dos, sin perder nada
    const v = await escucha(luis, deLuis);
    await c.haz('cambiar_herramienta', { cambio: 'ponle una nota' });
    const tras = await ver(luis, deLuis);
    expect(tras.spec.pantalla).toHaveLength(MARCADOR.pantalla.length + 1);
    expect(tras.estado.datos).toMatchObject({ ana: 1, luis: 6, nota: '' });
    v.corta();
    c.fin();

    // quién hay, y dejarlo
    await c.mensaje({ id });
    expect(await c.haz('bolsillo', { hacer: 'ver' })).toContain('compartida con Luis › ‹Aviso automático›');
    expect(await c.haz('bolsillo', { hacer: 'dejar_de_compartir' })).toMatch(/ya no se comparte/);
    expect(c.ultimo()).toMatchObject({ suelta: 'yo' });
    await expect(c.haz('bolsillo', { hacer: 'dejar_de_compartir' })).rejects.toThrow(/no la comparte con nadie/);
    expect(await ver(luis, deLuis)).toMatchObject({ suelta: 'cerrada', estado: { datos: { ana: 1, luis: 6 } } });
  });
});
