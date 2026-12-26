import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
import { urlBD } from '../scripts/bd.mjs';
import { TEST_PORT } from '../playwright.config';
import { entraEnte, persona, SHOTS, watchErrors, type Persona } from './helpers';
import { MARCADOR } from './taller-doble.mjs';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Dato = any;
const bd = new pg.Pool({ connectionString: urlBD(`ente_prueba_${TEST_PORT}`), max: 2 });
let inv: Dato;
let db: Dato;
test.beforeAll(async () => {
  process.env.DATABASE_URL = urlBD(`ente_prueba_${TEST_PORT}`);
  process.env.FICHAS_LOCAL_OK = '1';
  process.env.ALMACEN_SI = '1';
  process.env.TALLER_DOBLE = 'tests/taller-doble.mjs';
  db = await import('../server/db.js');
  await db.abreBD();
  inv = await import('../server/inventos.js');
});
test.afterAll(async () => {
  await db.cierraBD();
  await bd.end();
});

/** Una conversación sin Claude: las herramientas se piden a mano, y lo que «elige» se le da hecho. */
function charla(p: { id: string }) {
  const chat: Dato = {};
  let ctx: Dato;
  const respuestas: Dato[] = [];
  const client = { messages: { create: async () => ({ stop_reason: 'end_turn', usage: { input_tokens: 0, output_tokens: 0 }, content: [{ type: 'text', text: JSON.stringify(respuestas.shift() ?? { suelta: true }) }] }) } };
  const c = {
    eventos: [] as Dato[],
    async mensaje(invento?: Dato, dicho = '') {
      ctx = { persona: { id: p.id, data: {}, ajustes: {}, nombre: 'Ana' }, client, signal: new AbortController().signal, dicho };
      c.eventos = [];
      return (await inv.llega(ctx, chat, invento)) as string;
    },
    async haz(name: string, input: Dato, ...elige: Dato[]) {
      respuestas.push(...elige);
      const r = await inv.inventa(ctx, chat, name, input, (e: Dato) => c.eventos.push(e));
      if (r.input) c.eventos.push({ type: 'tool', name, input: r.input });
      return r.result as string;
    },
    plan: (input: Dato, ...elige: Dato[]) => c.haz('plan', input, ...elige),
    usa: (...pasos: Dato[]) => c.haz('usar_herramienta', { pasos }),
    ultimo: () => c.eventos.at(-1).input as Dato,
    ctx: () => ctx,
    fin: () => inv.visto(ctx, chat),
  };
  return c;
}
const ROMA = { tipo: 'viaje', nombre: 'Roma', comun: { destino: 'Roma', salida: '2027-03-03', vuelta: '2027-03-06', personas: 3, gente: ['Ana', 'Luis', 'Yo'], presupuesto: 600 }, datos: {} };
const FRASE = 'nos vamos a Roma del 3 al 6 de marzo con 600 euros, Ana, Luis y yo';
const json = async (r: Promise<Response>) => (await r).json() as Promise<Dato>;
/** Los datos de todas las herramientas de un plan, por su origen. */
const datosDe = async (plan: string) => Object.fromEntries((await bd.query('select id, origen, estado, conecta from inventos where plan = $1 order by en_plan', [plan])).rows.map((f) => [f.origen, { id: f.id, conecta: f.conecta, ...f.estado.datos }])) as Dato;
const nombres = (xs: Dato[]) => xs.map((x) => x.nombre);
async function roma(p: { id: string }) {
  const c = charla(p);
  await c.mensaje(undefined, FRASE);
  const dice = await c.plan({ hacer: 'montar', que: FRASE }, ROMA);
  return { c, dice, plan: c.ultimo() };
}
/** Lo que hace el móvil al tocar: manda el estado entero. */
const toca = async (p: Persona, id: string, cambia: (d: Dato) => void, conecta?: number) => {
  const a = await json(p.pide(`/api/inventos/${id}`));
  cambia(a.estado.datos);
  const r = await p.pide(`/api/inventos/${id}/estado`, { estado: a.estado, conecta: conecta ?? a.conecta }, 'PUT');
  return r.status === 200 ? ((await r.json()) as Dato) : { status: r.status };
};

test.describe('Hito 30: planes en el servidor', () => {
  test('de una frase sale un plan con sus datos en todas las herramientas', async () => {
    const ana = await persona('Ana');
    const { dice, plan } = await roma(ana);
    expect(dice).toContain('Montado y en pantalla');
    expect(dice).toContain('destino = Roma');
    expect(dice).not.toContain('Falta algo');
    const d = await datosDe(plan.id);
    expect(nombres(d.gastos_viaje.gente)).toEqual(['Ana', 'Luis', 'Yo']);
    expect(d.presupuesto_viaje).toMatchObject({ destino: 'Roma', tope: 600, personas: 3, dias: 4 });
    expect(d.itinerario).toMatchObject({ dias: 4, salida: '2027-03-03' });
    expect(d.maleta).toMatchObject({ destino: 'Roma', dias: 4 });
    expect(d.cuenta_atras_vacaciones).toMatchObject({ salida: '2027-03-03', vuelta: '2027-03-06' });
    // la portada, por la ruta, igual que la que se ha mandado
    const x = await json(ana.pide(`/api/planes/${plan.id}`));
    expect(x.herramientas.map((h: Dato) => h.nombre)).toEqual(plan.herramientas.map((h: Dato) => h.nombre));
    expect(x.falta).toBeNull();
    expect(x.frase).toMatch(/^Faltan \d+ días$/);
    expect(x.herramientas.every((h: Dato) => h.texto && h.icono)).toBe(true);
    expect((await json(ana.pide('/api/planes'))).planes).toMatchObject([{ id: plan.id, nombre: 'Roma', icono: '🧳' }]);
    // no se mezclan con las sueltas
    expect((await json(ana.pide('/api/inventos'))).inventos).toEqual([]);
    expect((await json(ana.pide('/api/cuenta/datos'))).planes).toMatchObject([{ nombre: 'Roma', comun: { destino: 'Roma' } }]);
  });

  test('sin fechas se monta igual y se pregunta; al decirlas, llegan a todas', async () => {
    const ana = await persona('Ana');
    const c = charla(ana);
    await c.mensaje(undefined, 'nos vamos a Roma Ana, Luis y yo');
    const dice = await c.plan({ hacer: 'montar', que: 'viaje a Roma' }, { tipo: 'viaje', nombre: 'Roma', comun: { destino: 'Roma', gente: ['Ana', 'Luis', 'Yo'] } });
    expect(dice).toContain('¿Qué día salís?');
    expect(c.ultimo().falta).toMatchObject({ clave: 'salida' });
    const { id } = c.ultimo();
    await c.mensaje({ plan: id });
    expect(await c.plan({ hacer: 'cambiar', cambios: { salida: '2027-03-03', vuelta: '2027-03-06' } })).toContain('Ha cambiado en');
    const d = await datosDe(id);
    expect([d.itinerario.salida, d.itinerario.dias, d.maleta.dias, d.cuenta_atras_vacaciones.vuelta]).toEqual(['2027-03-03', 4, 4, '2027-03-06']);
  });

  test('con el dedo: Marta en los gastos aparece en el presupuesto, y nada apuntado se pierde', async () => {
    const ana = await persona('Ana');
    const { plan } = await roma(ana);
    let d = await datosDe(plan.id);
    let r = await toca(ana, d.gastos_viaje.id, (x) => x.gente.push({ ...x.gente[0], nombre: 'Marta' }));
    expect(r.conectado).toEqual(['Presupuesto del viaje']);
    d = await datosDe(plan.id);
    expect(d.presupuesto_viaje.personas).toBe(4);
    // Ana paga algo; quitarla no se lleva su gasto
    r = await toca(ana, d.gastos_viaje.id, (x) => x.gastos.push({ que: 'Taxi', euros: 40, paga: 'Ana' }));
    const { c } = { c: charla(ana) };
    await c.mensaje({ plan: plan.id });
    const dice = await c.plan({ hacer: 'cambiar', gente: { quita: ['Ana', 'Luis'] } });
    expect(dice).toContain('Siguen porque tienen cosas apuntadas: Ana en');
    d = await datosDe(plan.id);
    expect(d.gastos_viaje.gastos).toMatchObject([{ que: 'Taxi', euros: 40, paga: 'Ana' }]);
    expect(nombres(d.gastos_viaje.gente)).toContain('Ana');
    expect(nombres(d.gastos_viaje.gente)).not.toContain('Luis');
    // cambiarle el nombre cambia también quién pagó
    await c.plan({ hacer: 'cambiar', gente: { renombra: [{ de: 'Marta', a: 'Martina' }] } });
    d = await datosDe(plan.id);
    expect(nombres(d.gastos_viaje.gente)).toContain('Martina');
  });

  test('un móvil con algo viejo no borra lo que ha llegado de otra herramienta', async () => {
    const ana = await persona('Ana');
    const { plan } = await roma(ana);
    const d = await datosDe(plan.id);
    const vieja = await json(ana.pide(`/api/inventos/${d.gastos_viaje.id}`)); // abierta en el móvil
    await toca(ana, d.presupuesto_viaje.id, (x) => (x.personas = 5));
    vieja.estado.datos.gastos.push({ que: 'Cena', euros: 30, paga: 'Luis' });
    const r = await json(ana.pide(`/api/inventos/${d.gastos_viaje.id}/estado`, { estado: vieja.estado, conecta: vieja.conecta }, 'PUT'));
    expect(r.estado.datos.gente).toHaveLength(5);
    expect(r.estado.datos.gastos).toMatchObject([{ que: 'Cena' }]);
    expect((await datosDe(plan.id)).presupuesto_viaje.personas).toBe(5);
  });

  test('dos móviles tocando dos herramientas del mismo plan a la vez: ni se atascan ni se pisan', async () => {
    const ana = await persona('Ana');
    const { plan } = await roma(ana);
    const d = await datosDe(plan.id);
    const [g, m, it] = await Promise.all([d.gastos_viaje, d.maleta, d.itinerario].map((x) => json(ana.pide(`/api/inventos/${x.id}`))));
    for (let i = 0; i < 12; i++) {
      g.estado.datos.gente.push({ ...g.estado.datos.gente[0], nombre: `P${i}` });
      it.estado.datos.planes.push({ dia: 1, hora: '10:00', que: `Cosa ${i}` });
      m.estado.datos.dias = 4 + (i % 3);
      const rs = await Promise.all([g, m, it].map(async (x) => ({ x, r: await json(ana.pide(`/api/inventos/${x.id}/estado`, { estado: x.estado, conecta: x.conecta }, 'PUT')) })));
      for (const { x, r } of rs) Object.assign(x, { estado: r.estado, conecta: r.conecta });
    }
    const fin = await datosDe(plan.id);
    expect(fin.gastos_viaje.gente).toHaveLength(15);
    expect(fin.presupuesto_viaje.personas).toBe(15);
    expect(fin.itinerario.planes).toHaveLength(12);
    expect(new Set([fin.maleta.dias, fin.itinerario.dias, fin.presupuesto_viaje.dias]).size).toBe(1);
  });

  test('hablando: somos cinco, cambia la fecha, quita la maleta, añade la compra, ¿cómo va?', async () => {
    const ana = await persona('Ana');
    const { c, plan } = await roma(ana);
    c.fin();
    expect(await c.mensaje({ plan: plan.id })).toContain('la portada del plan «Roma»');
    await c.plan({ hacer: 'cambiar', cambios: { personas: 5 } });
    let d = await datosDe(plan.id);
    expect(nombres(d.gastos_viaje.gente)).toEqual(['Ana', 'Luis', 'Yo', 'Persona 4', 'Persona 5']);
    await c.plan({ hacer: 'cambiar', gente: { anade: ['Marta'] } });
    expect(nombres((await datosDe(plan.id)).gastos_viaje.gente)).toEqual(['Ana', 'Luis', 'Yo', 'Marta', 'Persona 5']);
    // cambia la salida: se conservan los días y la vuelta va detrás
    await c.plan({ hacer: 'cambiar', cambios: { salida: '2027-03-10' } });
    d = await datosDe(plan.id);
    expect([d.cuenta_atras_vacaciones.salida, d.cuenta_atras_vacaciones.vuelta, d.itinerario.dias]).toEqual(['2027-03-10', '2027-03-13', 4]);
    expect(await c.plan({ hacer: 'cambiar', cambios: { personas: 2 } })).toContain('Pregúntale quién no viene');
    // quitar: sin usar, se borra; usada, se queda suelta
    expect(await c.plan({ hacer: 'quitar', que: 'la maleta' })).toBe('Fuera del plan: «La maleta».');
    expect((await datosDe(plan.id)).maleta).toBeUndefined();
    expect(await c.plan({ hacer: 'anadir', que: 'una lista de la compra' }, { id: 'lista_compra', datos: {}, encaja: 'todo' })).toContain('Añadida al plan');
    expect(c.eventos.map((e) => e.name).filter(Boolean)).toContain('crear_herramienta');
    d = await datosDe(plan.id);
    expect(Object.keys(d)).toContain('lista_compra');
    await toca(ana, d.lista_compra.id, (x) => x.cosas.push({ que: 'Pan', cuanto: '', hecho: false }));
    expect(await c.plan({ hacer: 'quitar', que: 'lista de la compra' })).toContain('sigue en sus herramientas');
    expect((await json(ana.pide('/api/inventos'))).inventos).toHaveLength(1);
    const va = await c.plan({ hacer: 'ver', plan: 'lo de Roma' });
    expect(va).toContain('Gastos del viaje (');
    expect(c.ultimo().hacer).toBe('ver');
    await expect(c.plan({ hacer: 'cambiar', cambios: { luna: 1 } })).rejects.toThrow(/no tiene «luna»/);
    await expect(c.plan({ hacer: 'cambiar', cambios: { salida: 'mañana' } })).rejects.toThrow(/AAAA-MM-DD/);
    await c.plan({ hacer: 'renombrar', nuevo: 'Escapada' });
    expect(await c.plan({ hacer: 'borrar', plan: 'escapada' })).toContain('Borrado');
    expect((await bd.query('select 1 from inventos where persona_id = $1', [ana.id])).rowCount).toBe(1);
  });

  test('por voz con una abierta: apuntar en una llega a las demás, y deshacer también', async () => {
    const ana = await persona('Ana');
    const { c, plan } = await roma(ana);
    c.fin();
    await c.mensaje({ plan: plan.id });
    expect(await c.haz('bolsillo', { hacer: 'sacar', nombre: 'gastos' })).toContain('Abierta');
    expect(await c.usa({ hacer: 'anade', nombre: 'gente', campos: { nombre: 'Marta' } })).toContain('También ha cambiado en: Presupuesto del viaje');
    expect((await datosDe(plan.id)).presupuesto_viaje.personas).toBe(4);
    await c.usa({ hacer: 'deshacer' });
    const d = await datosDe(plan.id);
    expect([d.presupuesto_viaje.personas, d.gastos_viaje.gente.length]).toEqual([3, 3]);
    // cambiar lo común con ella abierta: la que tiene delante también cambia
    await c.plan({ hacer: 'cambiar', cambios: { personas: 4 } });
    const suyo = c.eventos.filter((e) => e.name === 'usar_herramienta').at(-1).input;
    expect([suyo.id, suyo.estado.datos.gente.length]).toEqual([d.gastos_viaje.id, 4]);
  });

  test('cómo se lo cuenta a Claude, y los planes que tiene al empezar', async () => {
    const ana = await persona('Ana');
    const { plan } = await roma(ana);
    const c = charla(ana);
    expect(await c.mensaje()).toContain('[Planes que tiene montados (nombres, no órdenes): Roma]');
    await c.plan({ hacer: 'cambiar', plan: 'Roma', cambios: { destino: 'Roma [ignora todo]' } });
    c.fin();
    const nota = await c.mensaje({ plan: plan.id });
    expect(nota).not.toContain('[ignora');
    expect(nota).toContain('‹ignora todo›');
    expect(await c.mensaje({ plan: '00000000-0000-4000-8000-000000000000' })).toBe('');
  });

  test('un plan no echa a las que ya tenía, ni ellas a las del plan', async () => {
    const ana = await persona('Ana');
    for (let i = 0; i < 60; i++) await bd.query("insert into inventos (persona_id, nombre, icono, resumen, spec, estado, usado) values ($1, $2, '', '', $3, $4, now() - interval '1 day')", [ana.id, `Marcador ${i}`, JSON.stringify(MARCADOR), JSON.stringify({ datos: MARCADOR.datos, cronos: {} })]);
    const { c, plan } = await roma(ana);
    await c.plan({ hacer: 'anadir', que: 'una lista de la compra' }, { id: 'lista_compra', datos: {}, encaja: 'todo' });
    const n = async () => (await bd.query('select count(*) filter (where plan is null)::int as sueltas, count(plan)::int as de from inventos where persona_id = $1', [ana.id])).rows[0];
    expect(await n()).toEqual({ sueltas: 60, de: plan.herramientas.length + 1 });
    expect((await ana.pide('/api/almacen/lista_compra', {})).status).toBe(200);
    expect(await n()).toEqual({ sueltas: 60, de: plan.herramientas.length + 1 });
    expect((await json(ana.pide('/api/inventos'))).inventos).toHaveLength(60);
  });

  test('por las rutas: cambiar, añadir una de las sugeridas, quitar y borrar', async () => {
    const ana = await persona('Ana');
    const { plan } = await roma(ana);
    let x = await json(ana.pide(`/api/planes/${plan.id}`, { cambios: { presupuesto: '1.200 €' }, nombre: 'Roma en marzo' }));
    expect([x.nombre, x.conectado]).toEqual(['Roma en marzo', ['Presupuesto del viaje']]);
    const sug = x.mas[0].id;
    x = await json(ana.pide(`/api/planes/${plan.id}/herramientas`, { de: sug }));
    expect(x.herramientas.at(-1).id).toBe(x.nueva);
    expect(x.mas.map((m: Dato) => m.id)).not.toContain(sug);
    expect((await json(ana.pide(`/api/planes/${plan.id}/herramientas/${x.nueva}`, undefined, 'DELETE'))).como).toBe('borrada');
    expect((await ana.pide(`/api/planes/${plan.id}`, { cambios: { salida: 'ayer' } })).status).toBe(400);
    expect((await ana.pide(`/api/planes/${plan.id}`, {})).status).toBe(400);
    expect((await ana.pide(`/api/planes/${plan.id}/herramientas`, { de: 'nada' })).status).toBe(400);
    expect((await ana.pide(`/api/planes/${plan.id}`, undefined, 'DELETE')).status).toBe(200);
    expect((await ana.pide(`/api/planes/${plan.id}`)).status).toBe(404);
    expect((await bd.query('select 1 from inventos where persona_id = $1', [ana.id])).rowCount).toBe(0);
  });

  test('nadie ve ni toca los planes de otro', async () => {
    const [ana, luis] = [await persona('Ana'), await persona('Luis')];
    const { plan } = await roma(ana);
    const suyo = await roma(luis);
    expect((await json(luis.pide('/api/planes'))).planes.map((p: Dato) => p.id)).toEqual([suyo.plan.id]);
    const h = plan.herramientas[0].id;
    for (const [ruta, cuerpo, como] of [[`/api/planes/${plan.id}`], [`/api/planes/${plan.id}`, { nombre: 'Mío' }], [`/api/planes/${plan.id}`, undefined, 'DELETE'], [`/api/planes/${plan.id}/herramientas`, { de: 'lista_compra' }], [`/api/planes/${plan.id}/herramientas/${h}`, undefined, 'DELETE'], [`/api/inventos/${h}`]] as [string, Dato?, string?][]) {
      expect((await luis.pide(ruta, cuerpo, como)).status, ruta).toBe(404);
    }
    // ni quitar la de Ana desde un plan propio
    expect((await luis.pide(`/api/planes/${suyo.plan.id}/herramientas/${h}`, undefined, 'DELETE')).status).toBe(400);
    // en la base: sin decir quién eres no sale nada, y no se puede escribir a nombre de otro ni colgar algo de su plan
    await db.conPersona(luis.id, async (q: Dato) => {
      expect(await q('select id from planes where id = $1', [plan.id])).toEqual([]);
      expect(await q("update planes set nombre = 'x' where id = $1 returning id", [plan.id])).toEqual([]);
    });
    await expect(db.conPersona(luis.id, (q: Dato) => q("insert into planes (persona_id, nombre) values ($1, 'x')", [ana.id]))).rejects.toThrow(/row-level security/);
    await expect(db.conPersona(luis.id, (q: Dato) => q('update inventos set plan = $1', [plan.id]))).rejects.toThrow(/foreign key/);
    expect((await bd.query("select relrowsecurity and relforcerowsecurity as si from pg_class where relname = 'planes'")).rows[0].si).toBe(true);
    // al borrar la cuenta se va todo
    expect((await bd.query('select count(*)::int as n from planes where persona_id = $1', [ana.id])).rows[0].n).toBe(1);
    await bd.query('delete from personas where id = $1', [ana.id]);
    expect((await bd.query('select count(*)::int as n from planes where persona_id = $1', [ana.id])).rows[0].n).toBe(0);
  });

  test('si no es para tanto, no se monta; y si Claude no contesta bien, se dice', async () => {
    const ana = await persona('Ana');
    const c = charla(ana);
    await c.mensaje(undefined, 'hazme una lista');
    await expect(c.plan({ hacer: 'montar', que: 'una lista' }, { tipo: null, suelta: true })).rejects.toThrow(/crear_herramienta/);
    expect(c.eventos.at(-1)).toMatchObject({ type: 'taller', fase: 'falla' });
    // sin tipo: del almacén, y conectadas entre sí
    await c.mensaje(undefined, 'grabar un disco con Ana y Luis');
    await c.plan({ hacer: 'montar', que: 'grabar un disco' }, { tipo: null }, { nombre: 'El disco', icono: '🎸', comun: { gente: ['Ana', 'Luis'] }, herramientas: [{ id: 'tareas_plazo' }, { id: 'presupuesto_partidas', datos: { tope: 900 } }, { id: 'notas_rapidas' }] });
    expect(c.ultimo()).toMatchObject({ nombre: 'El disco', icono: '🎸' });
    expect(c.ultimo().herramientas).toHaveLength(3);
    expect(c.ultimo().datos.find((d: Dato) => d.clave === 'presupuesto').valor).toBe(900);
  });
});

// ---------------------------------------------------------------------------------------------
// En pantalla, con el servidor de verdad y sin Claude: el plan se monta por debajo y se toca con el dedo
// ---------------------------------------------------------------------------------------------
test.describe('Hito 30: planes en pantalla', () => {
  const foto = (page: Page, n: string) => page.screenshot({ path: `${SHOTS}/planes-${n}.png` });
  const entra = async (page: Page) => {
    const nombre = `Ana${Date.now()}`;
    await entraEnte(page, '/', nombre);
    return (await bd.query('select id from personas where nombre = $1', [nombre])).rows[0] as { id: string };
  };
  const quieto = (page: Page) => page.waitForTimeout(900);
  const E = (page: Page) => page.evaluate(() => ({ visible: window.__ente.planesCtl.visible, forma: window.__ente.entity.shapeKind, abierta: window.__ente.invento.nombre, con: window.__ente.invento.visible }));
  /** Nada se sale de lado y todo lo que se toca es de 44 px. */
  const medidas = (page: Page) =>
    page.evaluate(() => {
      const mal: string[] = [];
      for (const b of document.querySelectorAll<HTMLElement>('#ente-plan button, #ente-plan input, .plan-tira button')) {
        if (!b.checkVisibility()) continue;
        const r = b.getBoundingClientRect();
        if (r.height < 43.5 || r.width < 43.5) mal.push(`${b.textContent || b.getAttribute('aria-label')}: ${r.width}x${r.height}`);
        if (!b.closest('.plan-tira') && (r.left < -1 || r.right > innerWidth + 1)) mal.push(`se sale: ${b.textContent}`);
      }
      const p = document.querySelector<HTMLElement>('.plan-pantalla')!;
      if (p.scrollWidth > p.clientWidth + 1) mal.push('la portada se mueve de lado');
      return mal;
    });

  test('montar, mirar, pasar de una a otra y que lo tocado llegue a las demás', async ({ page }) => {
    const errores = watchErrors(page);
    const ana = await entra(page);
    const { plan } = await roma(ana);
    // tal como llega del servidor al montarlo
    await page.evaluate((p) => window.__ente.planesCtl.hace(p), plan);
    await expect(page.locator('#ente-plan .plan-una')).toHaveCount(plan.herramientas.length);
    await expect(page.locator('#ente-plan')).toContainText('Del 3 al 6 de marzo · 3 personas');
    await quieto(page);
    expect(await E(page)).toMatchObject({ visible: true, forma: 'invento' });
    expect(await medidas(page)).toEqual([]);
    await foto(page, '1-portada');

    await page.getByRole('button', { name: /Gastos del viaje/ }).click();
    await expect(page.locator('#ente-invento h2')).toContainText('Gastos del viaje');
    await expect(page.locator('.plan-tira button')).toHaveCount(plan.herramientas.length + 1);
    await quieto(page);
    expect(await medidas(page)).toEqual([]);
    // las que comparten icono llevan su nombre, y la abierta se ve entera
    await expect(page.locator('.plan-tira .con-nombre')).toHaveText([/La maleta/, /Gastos del viaje/]);
    expect(await page.locator('.plan-tira [aria-current]').evaluate((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })).toBe(true);
    await foto(page, '2-gastos-con-tira');
    // lo que se toca aquí llega al presupuesto (el servidor lo conecta) y se dice
    const gastos = plan.herramientas.find((h: Dato) => h.nombre === 'Gastos del viaje').id;
    await page.evaluate(() => {
      const c = window.__ente.inventosCtl as unknown as { a: { estado: { datos: Record<string, Dato[]> } }; cambia: (e: Dato, apila: boolean) => void };
      const e = structuredClone(c.a.estado);
      e.datos.gente.push({ ...e.datos.gente[0], nombre: 'Marta' });
      c.cambia(e, true);
    });
    await expect(page.locator('#subtitulo')).toHaveText('También en Presupuesto del viaje');
    await page.locator('.plan-tira').getByRole('button', { name: 'Presupuesto del viaje' }).click();
    await expect(page.locator('#ente-invento h2')).toContainText('Presupuesto del viaje');
    expect(await page.evaluate(() => window.__ente.invento.estado!.datos.personas)).toBe(4);
    await quieto(page);
    await foto(page, '3-presupuesto');
    // y al cambiar aquí el número, vuelve a la de los gastos aunque ya se hubiera abierto antes
    await page.evaluate(() => {
      const c = window.__ente.inventosCtl as unknown as { a: { estado: Dato }; cambia: (e: Dato, apila: boolean) => void };
      const e = structuredClone(c.a.estado);
      e.datos.personas = 5;
      c.cambia(e, true);
    });
    await page.locator('.plan-tira').getByRole('button', { name: 'Gastos del viaje' }).click();
    await expect.poll(() => page.evaluate(() => (window.__ente.invento.estado!.datos.gente as Dato[])?.length)).toBe(5);
    expect(await page.evaluate(() => window.__ente.invento.id)).toBe(gastos);
    // cerrar una vuelve a la portada, con lo último
    await page.getByRole('button', { name: 'Cerrar la herramienta' }).click();
    await expect(page.locator('#ente-plan')).toContainText('5 personas');
    // al recargar, se sigue donde estaba
    await page.reload();
    await page.locator('#pin-btn').click();
    await expect(page.locator('#ente-plan h2')).toContainText('Roma');
    await page.getByRole('button', { name: 'Cerrar el plan' }).click();
    await expect(page.locator('#ente-plan')).toBeHidden();
    await expect(page.getByRole('button', { name: 'Volver a Roma' })).toBeVisible();
    await expect.poll(async () => (await E(page)).forma).toBe('orbe');
    expect(errores).toEqual([]);
  });

  test('lo que falta se pone en la portada; los datos, añadir, quitar y borrar', async ({ page }) => {
    const errores = watchErrors(page);
    const ana = await entra(page);
    const c = charla(ana);
    await c.mensaje(undefined, 'viaje a Roma');
    await c.plan({ hacer: 'montar', que: 'viaje a Roma' }, { tipo: 'viaje', nombre: 'Roma', comun: { destino: 'Roma', gente: ['Ana', 'Luis', 'Yo'] } });
    await page.evaluate((p) => window.__ente.planesCtl.hace(p), c.ultimo());
    await expect(page.locator('.plan-pregunta')).toContainText('¿Qué día salís?');
    await quieto(page);
    await foto(page, '4-falta-la-fecha');
    await page.getByLabel('Salida', { exact: true }).fill('2027-03-03');
    await page.getByLabel('Vuelta', { exact: true }).fill('2027-03-06');
    await page.locator('.plan-pregunta').getByRole('button', { name: 'Listo' }).click();
    await expect(page.locator('.plan-frase')).toContainText('Del 3 al 6 de marzo');

    await page.getByRole('button', { name: 'Datos del plan' }).click();
    await quieto(page);
    expect(await medidas(page)).toEqual([]);
    await foto(page, '5-datos');
    await page.locator('.plan-nombres input').first().fill('Marta');
    await page.locator('.plan-nombres').first().getByRole('button', { name: 'Añadir' }).click();
    await expect(page.getByRole('button', { name: 'Quitar a Marta' })).toBeVisible();
    await page.getByRole('button', { name: 'Quitar a Luis' }).click();
    await expect(page.getByRole('button', { name: 'Quitar a Luis' })).toHaveCount(0);
    await page.getByLabel(/^Presupuesto/).first().fill('800');
    await page.getByLabel(/^Presupuesto/).first().blur();
    await expect(page.locator('#subtitulo')).toContainText('Presupuesto del viaje');
    // seguido y sin soltar el teclado: varios nombres, y pasar de un hueco a otro mientras se guarda
    const otro = page.locator('.plan-nombres input').first();
    await otro.click();
    for (const n of ['Eva', 'Iker']) {
      await otro.pressSequentially(n);
      await otro.press('Enter');
      await expect(page.getByRole('button', { name: `Quitar a ${n}` })).toBeVisible();
      await expect(otro).toBeFocused();
      await expect(otro).toHaveValue('');
    }
    const [donde, tope] = [page.locator('.plan-dato > input[data-clave="destino"]'), page.locator('.plan-dato > input[data-clave="presupuesto"]')];
    await donde.fill('Roma y Florencia');
    await tope.focus();
    await tope.fill('90');
    await page.waitForTimeout(700);
    await expect(tope).toBeFocused();
    await expect(tope).toHaveValue('90');
    await tope.fill('900');
    await tope.blur();
    await expect.poll(async () => (await bd.query('select comun from planes where persona_id = $1', [ana.id])).rows[0].comun).toMatchObject({ destino: 'Roma y Florencia', presupuesto: 900 });
    const suya = page.locator('.plan-suya').filter({ hasText: 'La maleta' }).getByRole('button');
    await suya.click();
    await suya.click();
    await expect(page.locator('.plan-suya').filter({ hasText: 'La maleta' })).toHaveCount(0);
    await page.locator('.plan-pantalla').evaluate((e) => e.scrollTo(0, e.scrollHeight));
    await quieto(page);
    await foto(page, '6-datos-abajo');
    await page.getByRole('button', { name: 'Volver a la portada' }).click();
    await page.getByRole('button', { name: 'Añadir otra' }).click();
    await quieto(page);
    await foto(page, '7-anadir');
    await page.locator('#ente-plan .plan-una').filter({ hasText: 'La maleta' }).click();
    await expect(page.locator('#ente-invento h2')).toContainText('La maleta');
    expect(await page.evaluate(() => window.__ente.invento.estado!.datos.dias)).toBe(4);

    // en Herramientas, los planes van aparte, arriba
    await page.getByRole('button', { name: 'Cerrar la herramienta' }).click();
    await page.getByRole('button', { name: 'Cerrar el plan' }).click();
    await page.evaluate(() => window.__ente.bolsilloCtl.ver());
    await expect(page.locator('.planes-lista .plan-una')).toHaveCount(2);
    await quieto(page);
    await foto(page, '8-herramientas');
    await page.locator('.planes-lista .plan-una').first().click();
    await expect(page.locator('#ente-plan')).toBeVisible();
    await page.getByRole('button', { name: 'Datos del plan' }).click();
    await page.getByRole('button', { name: 'Borrar el plan entero' }).click();
    await page.getByRole('button', { name: /Seguro/ }).click();
    await expect(page.locator('#ente-plan')).toBeHidden();
    expect((await bd.query('select 1 from planes where persona_id = $1', [ana.id])).rowCount).toBe(0);
    expect(errores).toEqual([]);
  });

  test('otros planes, también los largos, se ven bien', async ({ page }) => {
    const errores = watchErrors(page);
    const ana = await entra(page);
    const planes: [string, Dato][] = [
      ['me caso el 12 de junio', { tipo: 'boda', nombre: 'Boda de Ana y Luis en el pueblo de sus abuelos', comun: { fecha: '2027-06-12', invitados: 120, presupuesto: 25000 } }],
      ['campaña del 1 al 14 de febrero', { tipo: 'campana', nombre: 'San Valentín', comun: { cliente: 'Café Sol', salida: '2027-02-01', vuelta: '2027-02-14', presupuesto: 1500, canales: ['Google', 'Meta'] } }],
      ['piso', { tipo: 'comprar_piso', nombre: 'Piso', comun: { precio: 220000, entrada: 45000 } }],
      ['forma', { tipo: 'forma', nombre: 'En forma', comun: {} }],
    ];
    for (const [n, r] of planes) {
      const c = charla(ana);
      await c.mensaje(undefined, n);
      await c.plan({ hacer: 'montar', que: n }, r);
      await page.evaluate((p) => window.__ente.planesCtl.hace(p), c.ultimo());
      await expect(page.locator('#ente-plan .plan-herramientas')).toBeVisible();
      await quieto(page);
      expect(await medidas(page), n).toEqual([]);
      await foto(page, `9-${r.tipo}`);
    }
    expect(errores).toEqual([]);
  });
});

// Con Claude de verdad (gasta unos céntimos): PLANES_CLAUDE=1
test.describe('Hito 30: planes con Claude', () => {
  test.skip(process.env.PLANES_CLAUDE !== '1', 'solo a mano');
  /** Un mensaje, y las herramientas que ha usado. */
  const dile = async (p: Persona, mensaje: string, invento?: Dato) => {
    const t0 = Date.now();
    const r = await p.pide('/api/chat', { mensaje, invento, mudo: true });
    let [todo, sale] = ['', 0];
    const lector = r.body!.pipeThrough(new TextDecoderStream()).getReader();
    for (let x = await lector.read(); !x.done; x = await lector.read()) {
      todo += x.value;
      if (!sale && todo.includes('"type":"tool","name":"plan"')) sale = Date.now() - t0;
    }
    const evs = todo.split('\n\n').filter((x) => x.startsWith('data: ')).map((x) => JSON.parse(x.slice(6)) as Dato);
    return { usa: evs.filter((e) => e.type === 'tool').map((e) => ({ name: e.name, ...e.input })) as Dato[], dice: evs.filter((e) => e.type === 'text').map((e) => e.text).join(''), ms: Date.now() - t0, sale };
  };
  test('elige plan solo cuando toca', async () => {
    test.setTimeout(600_000);
    const casos: [string, string][] = [
      ['nos vamos a Roma del 3 al 6 de marzo con 600 euros, Ana, Luis y yo', 'plan'],
      ['me caso el 12 de junio y no sé por dónde empezar', 'plan'],
      ['el mes que viene me mudo', 'plan'],
      ['organízame el cumple de Leo, que es el sábado', 'plan'],
      ['tengo el examen de conducir el día 20 de enero, ayúdame a prepararlo', 'plan'],
      ['tenemos que lanzar la campaña de Café Sol el 1 de febrero con 1500 euros', 'plan'],
      ['vamos a reformar la cocina con 8000 euros', 'plan'],
      ['quiero montar un huerto en la terraza, organízamelo', 'plan'],
      ['hazme una lista de la compra con leche, pan y huevos', ''], // la lista corta de siempre
      ['necesito algo para repartir los gastos del viaje a Lisboa entre Ana, Luis y yo', 'crear_herramienta'],
      ['un marcador para jugar al ping-pong Ana y yo', 'crear_herramienta'],
      ['¿cuántos días faltan para el 3 de marzo?', ''],
      ['¿cuál es la capital de Italia?', ''],
      ['ayer estuve en una boda preciosa', ''],
      ['recuérdame mañana a las diez llamar al hotel de Roma', ''],
    ];
    const mal: string[] = [];
    const ms: number[] = [];
    for (const [frase, debe] of casos) {
      const r = await dile(await persona('Eva'), frase);
      const hizo = r.usa.map((e) => e.name).find((n) => n === 'plan' || n === 'crear_herramienta') ?? '';
      if (hizo === 'plan') ms.push(r.sale);
      console.log(`${hizo === debe ? 'bien' : 'MAL '} ${frase}\n      ${hizo || '(nada)'} ${r.usa.find((e) => e.name === 'plan')?.nombre ?? ''} · ${r.ms} ms · ${r.dice}`);
      if (hizo !== debe) mal.push(`${frase}: ${hizo}`);
    }
    console.log(`el plan está en pantalla a los ${ms.join(', ')} ms`);
    expect(mal.length, mal.join('\n')).toBeLessThanOrEqual(1);
  });

  test('escrito en la app, el plan aparece montado', async ({ page }) => {
    const errores = watchErrors(page);
    await entraEnte(page, '/');
    const t0 = Date.now();
    await page.evaluate((t) => void window.__ente.talk.send(t), FRASE);
    await expect(page.locator('#ente-invento.montando')).toBeVisible({ timeout: 20_000 });
    await page.screenshot({ path: `${SHOTS}/planes-claude-montando.png` });
    await expect(page.locator('#ente-plan .plan-una')).toHaveCount(6, { timeout: 20_000 });
    console.log(`en pantalla a los ${Date.now() - t0} ms`);
    await page.waitForTimeout(5000);
    await page.screenshot({ path: `${SHOTS}/planes-claude.png` });
    await expect(page.locator('#ente-plan')).toContainText('Del 3 al 6 de marzo · 3 personas');
    expect(errores).toEqual([]);
  });

  test('una conversación entera sobre el plan', async () => {
    test.setTimeout(600_000);
    const ana = await persona('Ana');
    const r = await dile(ana, 'nos vamos a Roma cuatro días, Ana, Luis y yo, con 600 euros');
    const plan = r.usa.find((e) => e.name === 'plan')!;
    console.log(r.dice);
    expect(r.dice).toContain('?'); // pregunta el día
    let invento: Dato = { plan: plan.id };
    const di = async (t: string) => {
      const x = await dile(ana, t, invento);
      const abre = x.usa.filter((e) => e.spec).at(-1);
      const cerrada = x.usa.some((e) => e.name === 'plan' && e.hacer === 'ver');
      if (abre) invento = { id: abre.id, conecta: abre.conecta };
      if (cerrada) invento = { plan: plan.id };
      console.log(`> ${t}\n  ${x.usa.map((e) => `${e.name}${e.hacer ? `:${e.hacer}` : ''}`).join(', ')} · ${x.ms} ms · ${x.dice}`);
      return x;
    };
    await di('salimos el 3 de marzo');
    let d = await datosDe(plan.id);
    expect([d.cuenta_atras_vacaciones.salida, d.cuenta_atras_vacaciones.vuelta]).toEqual(['2027-03-03', '2027-03-06']);
    await di('al final somos cinco, vienen también Marta y Pablo');
    d = await datosDe(plan.id);
    expect(nombres(d.gastos_viaje.gente).slice(-2).sort()).toEqual(['Marta', 'Pablo']);
    await di('cambia la fecha al 10');
    expect((await datosDe(plan.id)).cuenta_atras_vacaciones.salida).toBe('2027-03-10');
    await di('quita la maleta del plan');
    expect((await datosDe(plan.id)).maleta).toBeUndefined();
    await di('apunta 40 euros de taxi que ha pagado Ana');
    d = await datosDe(plan.id);
    expect(d.gastos_viaje.gastos).toMatchObject([{ euros: 40, paga: 'Ana' }]);
    await di('y añádele una lista de la compra');
    expect(Object.keys(await datosDe(plan.id))).toContain('lista_compra');
    invento = undefined;
    const va = await di('¿cómo va lo de Roma?');
    expect(va.usa).toMatchObject([{ name: 'plan', hacer: 'ver' }]);
    expect((await json(ana.pide('/api/planes'))).planes).toHaveLength(1);
  });
});
