// Hito 30: el trivial y el rosco no se agotan. Jugar, gastar las que hay y pedir más; sin red, y con uno guardado de antes. No gasta.
import fs from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import pg from 'pg';
import { urlBD } from '../scripts/bd.mjs';
import { compila, estrena, type Estado } from '../shared/inventos/motor.js';
import { TEST_PORT } from '../playwright.config';
import { entraEnte, persona, revisa, SHOTS, watchErrors } from './helpers';

test.use({ locale: 'es-ES' });
type Dato = any; // eslint-disable-line @typescript-eslint/no-explicit-any

const boton = (page: Page, name: string) => page.locator('#ente-invento').getByRole('button', { name, exact: true });
const datos = (page: Page) => page.evaluate(() => window.__ente.inventosCtl.estado!.datos) as Promise<Dato>;
const calla = (page: Page) => page.route('**/api/tts', (r) => r.fulfill({ status: 200, contentType: 'audio/pcm', body: Buffer.alloc(9600) }));
async function saca(page: Page, id: string) {
  const a = (await (await page.request.post(`/api/almacen/${id}`)).json()) as Dato;
  expect(await page.evaluate((t) => window.__ente.inventosCtl.abre(t), a)).toBe(true);
  return a;
}
async function foto(page: Page, nombre: string) {
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${SHOTS}/h30-${nombre}.png` });
  expect(await revisa(page)).toEqual([]);
}
/** Contesta a la que hay y pasa a la siguiente. */
async function juega(page: Page) {
  await page.locator('.inv-rejilla button').first().click();
  await page.locator('#ente-invento').getByRole('button', { name: /^(Siguiente|Ver el resultado)$/ }).click();
}

test('trivial: se juega, se agota, se piden más y no se repite ninguna', async ({ page }) => {
  test.setTimeout(120_000);
  const errores = watchErrors(page);
  await calla(page);
  await entraEnte(page);
  const a = await saca(page, 'trivial');
  expect(a.estado.datos.preguntas).toHaveLength(60);
  await foto(page, 'trivial-abre');
  // se dejan tres sin salir: con diez por partida, no llega
  await page.evaluate(() => {
    const c = window.__ente.inventosCtl;
    const e = structuredClone(c.estado!) as Dato;
    e.datos.usadas = e.datos.preguntas.slice(3);
    c.usa({ estado: e });
  });
  const primeras: string[] = (await datos(page)).preguntas;
  await expect(page.getByText('Solo quedan 3 preguntas nuevas')).toBeVisible();
  await foto(page, 'trivial-pocas');
  await boton(page, 'Empezar').click();
  await foto(page, 'trivial-pregunta');
  await page.locator('.inv-rejilla button').first().click();
  await foto(page, 'trivial-contestada');
  await boton(page, 'Siguiente').click();
  await juega(page);
  await juega(page);
  await expect(page.getByText('Ya han salido todas las preguntas que tenía')).toBeVisible();
  await foto(page, 'trivial-agotado');
  // sin red: se dice, y se puede seguir con las de antes
  await page.context().setOffline(true);
  await boton(page, 'Más preguntas').click();
  await expect(page.getByText('No he podido traer más')).toBeVisible();
  await expect(boton(page, 'Repetir las que han salido')).toBeEnabled();
  await page.context().setOffline(false);
  await boton(page, 'Más preguntas').click();
  await expect(page.getByText(/pregunta 4 de 10/)).toBeVisible();
  await expect(page.getByText('No he podido traer más')).toHaveCount(0);
  // dos toques muy seguidos no se quejan de que el botón ya no esté
  await page.locator('.inv-rejilla button').first().click();
  await page.evaluate(() => {
    const b = [...document.querySelectorAll<HTMLElement>('#ente-invento button')].find((x) => x.textContent === 'Siguiente')!;
    b.click();
    b.click();
  });
  await expect(page.getByText(/pregunta 5 de 10/)).toBeVisible();
  await expect(page.getByText(/ya no está/)).toHaveCount(0);
  const d = await datos(page);
  expect(d.preguntas).toHaveLength(60);
  expect(d.preguntas.filter((x: string) => primeras.includes(x))).toEqual([]);
  for (let i = 0; i < 6; i++) await juega(page);
  await expect(page.getByText(/Has acertado \d+ de 10/).first()).toBeVisible();
  await foto(page, 'trivial-final');
  // queda guardado en el servidor
  await expect.poll(async () => ((await (await page.request.get(`/api/inventos/${a.id}`)).json()) as Dato).estado.datos.preguntas_van).toBe(d.preguntas_van);
  expect(errores.filter((e) => !/ERR_INTERNET_DISCONNECTED/.test(e))).toEqual([]);
});

test('trivial: al elegir temas trae de esos', async ({ page }) => {
  await calla(page);
  await entraEnte(page);
  await saca(page, 'trivial');
  const tema = (t: string) => page.locator('#ente-invento').getByText(t, { exact: true });
  await tema('Historia').click();
  await expect.poll(async () => (await datos(page)).preguntas.every((x: string) => x.startsWith('Historia|'))).toBe(true);
  await tema('Deporte').click();
  await expect.poll(async () => (await datos(page)).preguntas.filter((x: string) => x.startsWith('Deporte|')).length).toBe(30);
  await tema('Deporte').scrollIntoViewIfNeeded();
  await foto(page, 'trivial-temas');
});

test('rosco: se acaban los que tiene y vienen otros', async ({ page }) => {
  const errores = watchErrors(page);
  await calla(page);
  await entraEnte(page);
  await saca(page, 'rosco_palabras');
  const antes = (await datos(page)).roscos as string[][];
  expect(antes.map((r) => r.length)).toEqual([25, 25, 25, 25]);
  await page.evaluate(() => {
    const c = window.__ente.inventosCtl;
    const e = structuredClone(c.estado!) as Dato;
    Object.assign(e.datos, { cual: 3, estados: Array(25).fill(1), jugando: false });
    c.usa({ estado: e });
  });
  await foto(page, 'rosco-ultimo');
  await boton(page, 'Más roscos').click();
  await expect(boton(page, 'Pasapalabra')).toBeVisible();
  const d = await datos(page);
  expect(d.roscos.filter((r: string[]) => antes.some((x) => x[0] === r[0] && x[1] === r[1]))).toEqual([]);
  const [, , , , otras] = d.roscos[0][0].split('|');
  await page.locator('#ente-invento input').first().fill(`  ${(otras.split(',')[0] || d.roscos[0][0].split('|')[1]).toUpperCase()} `);
  await boton(page, 'Contestar').click();
  await expect(page.getByText(/^¡Sí!/)).toBeVisible();
  await foto(page, 'rosco-jugando');
  expect(errores).toEqual([]);
});

test('un trivial guardado antes de los bancos sigue igual', async ({ page }) => {
  const errores = watchErrors(page);
  await calla(page);
  await entraEnte(page);
  const spec = JSON.parse(fs.readFileSync('tests/datos/trivial-hito29.json', 'utf8'));
  const id = ((await (await page.request.get('/api/session')).json()) as Dato).cuenta.id;
  const estado = estrena(compila(spec).invento!) as Estado & Dato;
  estado.datos.por_jugador = 2;
  const bd = new pg.Client({ connectionString: urlBD(`ente_prueba_${TEST_PORT}`) });
  await bd.connect();
  const [{ id: suyo }] = (await bd.query("insert into inventos (persona_id, nombre, icono, resumen, spec, estado, origen) values ($1, $2, $3, $4, $5, $6, 'trivial') returning id", [id, spec.nombre, spec.icono, spec.resumen, JSON.stringify(spec), JSON.stringify(estado)])).rows;
  await bd.end();
  expect(await page.evaluate((x) => window.__ente.inventosCtl.saca(x), suyo)).toBe(true);
  await boton(page, 'Empezar').click();
  await juega(page);
  await juega(page);
  await expect(page.getByText(/Has acertado \d de 2/).first()).toBeVisible();
  await foto(page, 'trivial-de-antes');
  expect(errores).toEqual([]);
});

test('otra tanda solo se da a quien ha entrado', async () => {
  const p = await persona('Ana');
  const base = `http://localhost:${TEST_PORT}/api/bancos/`;
  expect((await fetch(`${base}trivial`, { method: 'POST' })).status).toBe(401);
  const r = (await (await p.pide('/api/bancos/trivial', { cuantas: 9999, temas: ['Historia', 7, null], van: 5 })).json()) as Dato;
  expect(r.filas).toHaveLength(150);
  expect((await p.pide('/api/bancos/nada', {})).status).toBe(404);
});
