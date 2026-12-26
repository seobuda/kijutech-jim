// Hito 30: pasar de la v0.29 a esta sin que nadie pierda nada. Parte de una base guardada de la v0.29 (tests/datos/base-v0.29.sql).
// El ensayo grande, con el servidor y la app de entonces, está contado en DECISIONS.md.
import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import pg from 'pg';
import { bdVacia, urlBD } from '../scripts/bd.mjs';
import { compila, estadoValido, vista } from '../shared/inventos/motor.js';
import { TEST_PORT } from '../playwright.config';
import { CLAVE, revisa, servidor, SHOTS, watchErrors } from './helpers';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Dato = any;
const BD = `ente_prueba_${TEST_PORT}_m`;
const SIN_GASTAR = { ANTHROPIC_API_KEY: 'falsa', OPENAI_API_KEY: 'falsa' };
const sql = async (texto: string, valores?: unknown[]) => {
  const c = new pg.Client({ connectionString: urlBD(BD) });
  await c.connect();
  try {
    return ((await c.query(texto, valores)).rows ?? []) as Dato[];
  } finally {
    await c.end();
  }
};
const TABLAS = {
  personas: 'id, nombre, usuario, clave, rol, ajustes', recuerdos: '*', temas: '*', conversaciones: '*', mensajes: '*', cosas: '*', contadores: '*',
  inventos: 'persona_id, id, nombre, icono, resumen, spec::text, estado::text, fijado, version, creado, usado, origen, pedido, notado',
};
const foto = async () => Object.fromEntries(await Promise.all(Object.entries(TABLAS).map(async ([t, cols]) => [t, JSON.stringify(await sql(`select ${cols} from ${t} x order by x::text`))])));
const pasos = async () => (await sql('select paso from esquema order by paso')).map((x) => x.paso);
/** La base de la v0.29, recién puesta. */
async function deAntes() {
  await bdVacia(BD);
  await sql(readFileSync('tests/datos/base-v0.29.sql', 'utf8'));
}
async function entra(base: string, usuario: string) {
  const r = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ usuario, clave: CLAVE }) });
  expect(r.status).toBe(200);
  const cookie = r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
  const { cuenta } = (await r.json()) as Dato;
  const pide = async (ruta: string, cuerpo?: object, method = cuerpo ? 'POST' : 'GET') => {
    const x = await fetch(base + ruta, { method, headers: { 'Content-Type': 'application/json', cookie }, body: cuerpo && JSON.stringify(cuerpo) });
    return { status: x.status, d: (await x.json().catch(() => null)) as Dato };
  };
  return { id: cuenta.id as string, cookie, pide, ver: async (id: string) => (await pide(`/api/inventos/${id}`)).d, pon: (id: string, estado: Dato) => pide(`/api/inventos/${id}/estado`, { estado }, 'PUT') };
}
const suya = async (persona: string, origen: string) => (await sql('select id from inventos where persona_id = $1 and origen = $2', [persona, origen]))[0].id as string;

test('la base de la v0.29 se pone al día sin cambiar nada, aunque arranquen dos a la vez', async () => {
  await deAntes();
  const antes = await foto();
  expect(await pasos()).toEqual([1, 2, 3, 4]);
  const [a, b] = await Promise.all([servidor(TEST_PORT + 1, urlBD(BD), SIN_GASTAR), servidor(TEST_PORT + 2, urlBD(BD), SIN_GASTAR)]);
  try {
    expect(await pasos()).toEqual([1, 2, 3, 4, 5, 6]);
    expect(await foto()).toEqual(antes);

    const [ana, luis] = [await entra(a.base, 'ana'), await entra(a.base, 'luis')];
    const { inventos } = (await ana.pide('/api/inventos')).d;
    expect(inventos).toHaveLength(6);
    expect((await ana.pide('/api/planes')).d.planes).toEqual([]);
    expect(JSON.stringify((await ana.pide('/api/memoria/recuerdos')).d)).toContain('Trueno');
    for (const { id } of inventos) {
      const x = await ana.ver(id);
      const { invento } = compila(x.spec);
      expect(invento, x.nombre).toBeTruthy();
      expect(estadoValido(invento!, x.estado), x.nombre).toEqual(x.estado);
      expect(vista(invento!, x.estado).fallos, x.nombre).toEqual([]);
      expect((await ana.pon(id, x.estado)).status).toBe(204);
      for (const [ruta, cuerpo, metodo] of [[`/api/inventos/${id}`], [`/api/inventos/${id}/estado`, { estado: x.estado }, 'PUT'], [`/api/juntos/${id}/compartir`, {}]] as [string, object?, string?][]) expect((await luis.pide(ruta, cuerpo, metodo)).status).toBe(404);
      // y se comparten, también las que ahora son distintas en el almacén
      const { llave } = (await ana.pide(`/api/juntos/${id}/compartir`, {})).d;
      const u = (await luis.pide('/api/juntos/unirse', { llave })).d;
      expect(Object.keys(u.estado.datos), x.nombre).toEqual(Object.keys(x.estado.datos));
    }
  } finally {
    a.parar();
    b.parar();
  }
});

test('la app vieja abierta en un móvil no borra lo que pone la otra persona en una compartida', async () => {
  await deAntes();
  const s = await servidor(TEST_PORT + 1, urlBD(BD), SIN_GASTAR);
  try {
    const [ana, movil, tableta] = [await entra(s.base, 'ana'), await entra(s.base, 'luis'), await entra(s.base, 'luis')];
    const id = await suya(movil.id, 'lista_compra');
    const pantalla = (await movil.ver(id)).estado; // lo que tiene delante la app vieja, que nunca mira lo que le contestan
    const { llave } = (await tableta.pide(`/api/juntos/${id}/compartir`, {})).d;
    const deAna = (await ana.pide('/api/juntos/unirse', { llave })).d;
    let n = 0;
    const apunta = async (que: string) => {
      const { estado: base } = await ana.ver(deAna.id);
      const estado = structuredClone(base);
      estado.datos.cosas.push({ ...base.datos.cosas[0], que, hecho: false });
      expect((await ana.pide(`/api/inventos/${deAna.id}/estado`, { envio: `envio-ana-${n++}`, base, estado }, 'PUT')).status).toBe(200);
    };
    const cosas = async () => (await ana.ver(deAna.id)).estado.datos.cosas as Dato[];
    const habia = pantalla.datos.cosas.length;

    await apunta('Aceite');
    await tableta.ver(id); // la copia de Luis ya lleva el aceite, pero su móvil no lo sabe
    pantalla.datos.cosas[0].hecho = true;
    expect((await movil.pon(id, pantalla)).status).toBe(200);
    expect(await cosas()).toHaveLength(habia + 1);
    await apunta('Sal');
    await tableta.ver(id);
    pantalla.datos.cosas.push({ ...pantalla.datos.cosas[0], que: 'Pilas', hecho: false });
    await movil.pon(id, pantalla);
    pantalla.datos.cosas[1].hecho = true;
    await movil.pon(id, pantalla);
    let hay = await cosas();
    expect(hay.map((x) => x.que).filter((q) => ['Aceite', 'Sal', 'Pilas'].includes(q)).sort()).toEqual(['Aceite', 'Pilas', 'Sal']);
    expect(hay).toHaveLength(habia + 3);
    expect(hay.filter((x) => x.hecho)).toHaveLength(2);
    // lo que quita él, sí se quita
    pantalla.datos.cosas = pantalla.datos.cosas.filter((x: Dato) => x.que !== 'Pilas');
    await movil.pon(id, pantalla);
    hay = await cosas();
    expect(hay.map((x) => x.que)).toEqual(expect.arrayContaining(['Aceite', 'Sal']));
    expect(hay.map((x) => x.que)).not.toContain('Pilas');
    // si vuelve a abrirla ve lo de todos, y tocar otra vez no lo repite
    const otra = (await movil.ver(id)).estado;
    otra.datos.cosas[2].hecho = true;
    await movil.pon(id, otra);
    expect(await cosas()).toHaveLength(habia + 2);
  } finally {
    s.parar();
  }
});

test('lo que se quedó sin mandar en la app vieja llega al abrir la nueva', async ({ page }) => {
  await deAntes();
  const errores = watchErrors(page);
  const s = await servidor(TEST_PORT + 1, urlBD(BD), SIN_GASTAR);
  try {
    const ana = await entra(s.base, 'ana');
    const [trivial, compra] = [await suya(ana.id, 'trivial'), await suya(ana.id, 'lista_compra')];
    const [t, c] = [await ana.ver(trivial), await ana.ver(compra)];
    c.estado.datos.cosas.push({ ...c.estado.datos.cosas[0], que: 'Pilas', hecho: false });
    // tal como lo guardaba la v0.29: la cola y la que estaba abierta
    await page.addInitScript(([cola, copia]) => {
      if (sessionStorage.getItem('puesto')) return;
      sessionStorage.setItem('puesto', '1');
      localStorage.setItem('ente-inventos-cola', cola);
      localStorage.setItem('ente-invento', copia);
    }, [JSON.stringify({ de: ana.id, estados: { [compra]: c.estado } }), JSON.stringify({ id: trivial, nombre: t.nombre, icono: t.icono, fijado: t.fijado, spec: t.spec, estado: t.estado, abierta: true, de: ana.id })]);
    const [nombre, valor] = ana.cookie.split('=');
    await page.context().addCookies([{ name: nombre, value: valor, url: s.base }]);
    await page.goto(s.base);
    await page.locator('#pin-btn').click();
    await expect(page.locator('.inv-cabeza h2')).toContainText('Trivial');
    await expect.poll(async () => (await sql('select estado from inventos where id = $1', [compra]))[0].estado.datos.cosas.at(-1).que).toBe('Pilas');
    await expect.poll(() => page.evaluate(() => window.__ente.invento.pendientes)).toEqual([]);
    // el trivial de antes sigue con sus preguntas y se juega
    await page.waitForTimeout(700);
    expect(await revisa(page)).toEqual([]);
    await page.screenshot({ path: `${SHOTS}/h30-mudanza-trivial.png` });
    await page.getByRole('button', { name: /^(Siguiente|Ver el resultado)$/ }).click();
    await expect.poll(async () => (await sql('select estado from inventos where id = $1', [trivial]))[0].estado.datos.hechas).toBe(t.estado.datos.hechas + 1);
    expect(errores).toEqual([]);
    // un trozo de otra versión no es la página: el móvil se lo guardaría como si fuera el bueno
    expect((await fetch(`${s.base}/assets/de-otra-version.js`)).status).toBe(404);
  } finally {
    s.parar();
  }
});

test('se puede volver a la base de la v0.29 con lo apuntado después, y subir otra vez', async () => {
  await deAntes();
  let s = await servidor(TEST_PORT + 1, urlBD(BD), SIN_GASTAR);
  const [ana, luis] = [await entra(s.base, 'ana'), await entra(s.base, 'luis')];
  const id = await suya(ana.id, 'lista_compra');
  const { llave } = (await ana.pide(`/api/juntos/${id}/compartir`, {})).d;
  const deLuis = (await luis.pide('/api/juntos/unirse', { llave })).d;
  const estado = structuredClone(deLuis.estado);
  estado.datos.cosas[0].que = 'Lo último';
  await luis.pide(`/api/inventos/${deLuis.id}/estado`, { envio: 'envio-1', base: deLuis.estado, estado }, 'PUT');
  await sql("with p as (insert into planes (persona_id, nombre) values ($1, 'Roma') returning id) update inventos set plan = p.id from p where origen = 'pomodoro'", [ana.id]);
  const cuantas = (await sql('select count(*)::int as n from inventos'))[0].n;
  s.parar();

  const vuelta = readFileSync('despliegue/vuelta-a-v0.29.sql', 'utf8').replace(/^\\set.*$/m, '');
  await sql(vuelta);
  expect(await pasos()).toEqual([1, 2, 3, 4]);
  await expect(sql(vuelta)).rejects.toThrow(/no está en el paso 6/);
  const columnas = async () => (await sql("select table_name || '.' || column_name as c from information_schema.columns where table_schema = 'public' order by 1")).map((x) => x.c);
  const quedan = await columnas();
  expect((await sql('select count(*)::int as n from inventos'))[0].n).toBe(cuantas);
  for (const x of await sql("select estado, fijado from inventos where id = any($1)", [[id, deLuis.id]])) expect(x).toMatchObject({ fijado: true, estado: { datos: { cosas: expect.arrayContaining([expect.objectContaining({ que: 'Lo último' })]) } } });
  s = await servidor(TEST_PORT + 1, urlBD(BD), SIN_GASTAR);
  s.parar();
  expect(await pasos()).toHaveLength(6);
  await deAntes();
  expect(quedan).toEqual(await columnas()); // igual que la dejaba la v0.29
});
