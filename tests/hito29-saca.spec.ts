// Hito 29: qué pasa cuando el ente encuentra la herramienta hecha, casi hecha, o duda. Con un Claude de mentira: no gasta.
import { expect, test } from '@playwright/test';
import { urlBD } from '../scripts/bd.mjs';
import { TEST_PORT } from '../playwright.config';
import { persona } from './helpers';

type Dato = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let inv: Dato;
let db: Dato;
test.beforeAll(async () => {
  Object.assign(process.env, { DATABASE_URL: urlBD(`ente_prueba_${TEST_PORT}`), FICHAS_LOCAL_OK: '1', TALLER_DOBLE: 'tests/taller-doble.mjs', ALMACEN_SI: '1' });
  db = await import('../server/db.js');
  await db.abreBD();
  inv = await import('../server/inventos.js');
});
test.afterAll(() => db.cierraBD());

/** Pide una herramienta. `contesta`: lo que va diciendo Claude al elegir, con lo que tarda si se da. */
async function pide(que: string, contesta: [Dato, number?][], extra: Dato = {}) {
  const p = await persona('Ana');
  const eventos: Dato[] = [];
  const llamadas: Dato[] = [];
  const client = {
    messages: {
      create: async (cuerpo: Dato) => {
        const [r, ms = 0] = contesta[llamadas.length];
        llamadas.push(cuerpo);
        await new Promise((ok) => setTimeout(ok, ms));
        return { stop_reason: 'end_turn', usage: { input_tokens: 1, output_tokens: 1 }, content: [{ type: 'text', text: JSON.stringify(r) }] };
      },
    },
  };
  const ctx = { persona: { id: p.id, data: {}, ajustes: {}, nombre: 'Ana' }, client, dicho: que, signal: new AbortController().signal };
  const r = await inv.inventa(ctx, {}, 'crear_herramienta', { que, ...extra }, (e: Dato) => eventos.push(e));
  const suyas = ((await (await p.pide('/api/inventos')).json()) as Dato).inventos as Dato[];
  return { r, eventos, llamadas, suyas };
}

test('hecha y evidente: una sola pregunta, sin pensar, y sin taller', async () => {
  const { r, eventos, llamadas } = await pide('Un marcador para Ana y Luis', [[{ id: 'marcador_varios', datos: { jugadores: [{ nombre: 'Ana', puntos: 0 }, { nombre: 'Luis', puntos: 0 }] } }]]);
  expect(llamadas.map((x) => x.thinking.type)).toEqual(['disabled']);
  expect(r.input.estado.datos.jugadores.map((x: Dato) => x.nombre)).toEqual(['Ana', 'Luis']);
  expect(eventos.map((e) => e.fase)).toEqual(['piensa']);
});

test('se ha dejado un dato: se lo piensa, sabiendo cuál', async () => {
  const datos = { jugadores: [{ nombre: 'Ana', puntos: 0 }, { nombre: 'Luis', puntos: 0 }] };
  const { r, llamadas } = await pide('Un marcador para Ana y Luis', [[{ id: 'marcador_varios', datos: {} }], [{ id: 'marcador_varios', datos }]]);
  expect(llamadas.map((x) => x.thinking.type)).toEqual(['disabled', 'adaptive']);
  expect(llamadas[1].messages[0].content).toContain('No te dejes: Ana, Luis');
  expect(r.input.estado.datos.jugadores).toHaveLength(2);
});

test('casi: se abre ya, y lo que le falta llega encima de la misma', async () => {
  const casi = { id: 'marcador_varios', datos: {}, falta: 'Un hueco para una nota' };
  const { r, eventos, suyas } = await pide('Un marcador de varios con notas', [[casi], [casi]]);
  const abierta = eventos.find((e) => e.type === 'tool');
  expect(abierta.name).toBe('crear_herramienta');
  expect(eventos.indexOf(abierta)).toBeLessThan(eventos.findIndex((e) => e.fase === 'monta'));
  expect(r.input.id).toBe(abierta.input.id);
  expect([abierta.input.estado.datos.nota, r.input.estado.datos.nota]).toEqual([undefined, '']);
  expect(suyas).toHaveLength(1);
});

test('casi, y el retoque no sale: se queda la hecha y se dice qué falta', async () => {
  const casi = { id: 'marcador_varios', datos: {}, falta: 'Algo imposible' };
  const { r, suyas } = await pide('Un marcador de varios con algo raro', [[casi], [casi]]);
  expect(r.result).toContain('no he podido añadirle esto: Algo imposible');
  expect(suyas.map((x) => x.id)).toEqual([r.input.id]);
});

test('si duda, el taller va empezando: vale si no había, y no se ve ni deja rastro si había', async () => {
  const no = { id: null, parecida: 'marcador_varios' };
  const nada = await pide('Un marcador de varios para la petanca', [[no], [no, 300]]);
  expect(nada.eventos.map((e) => e.fase)).toEqual(['piensa', 'piensa', 'monta']);
  expect(nada.suyas).toHaveLength(1);
  const habia = await pide('Un marcador de varios para la petanca', [[no], [{ id: 'marcador_varios', datos: {} }, 300]]);
  expect(habia.eventos.map((e) => e.fase)).toEqual(['piensa']);
  expect(habia.suyas).toHaveLength(1);
  expect(habia.r.input.spec.encargo).toBeUndefined(); // no es la del taller
});
