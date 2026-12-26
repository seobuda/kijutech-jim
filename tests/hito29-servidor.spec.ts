// Hito 29: sacar del almacén, y lo que se aprende al usarlas. Sin Claude: no gasta.
import { expect, test } from '@playwright/test';
import pg from 'pg';
import { anonimo, pesoDe } from '../server/aprende.js';
import { entraEnte, persona, SHOTS, watchErrors } from './helpers';
import { TEST_PORT } from '../playwright.config';
import { urlBD } from '../scripts/bd.mjs';

test.use({ locale: 'es-ES' });
type Dato = any; // eslint-disable-line @typescript-eslint/no-explicit-any

test('se descubre, se saca con el dedo y queda en el bolsillo', async ({ page }) => {
  const errores = watchErrors(page);
  await entraEnte(page);
  await page.evaluate(() => void window.__ente.bolsilloCtl.ver());
  await page.getByRole('button', { name: 'Descubrir herramientas' }).click();
  await page.locator('.bolsillo-tema').filter({ hasText: 'Viajes' }).locator('summary').click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/h29-descubrir.png` });
  const busca = page.getByRole('searchbox', { name: 'Buscar herramientas' });
  await busca.fill('unicornios voladores');
  await expect(page.getByText('Esa no la tengo hecha')).toBeVisible();
  await busca.fill('gastos del viaje');
  await page.screenshot({ path: `${SHOTS}/h29-buscar.png` });
  await page.getByRole('button', { name: /Gastos del viaje/ }).first().click();
  await expect(page.locator('.inv-cabeza h2')).toContainText('Gastos del viaje');
  await expect(page.locator('.ente-bolsillo')).toBeHidden();
  expect(errores).toEqual([]);
});

test('se cuenta lo que gusta, sin saber de quién ni qué ha escrito', async () => {
  const bd = new pg.Client({ connectionString: urlBD(`ente_prueba_${TEST_PORT}`) });
  await bd.connect();
  const consulta = async (sql: string) => (await bd.query(sql)).rows as Dato[];
  const cuentas = async () => Object.fromEntries((await consulta("select clave, n from contadores where clave like '%:gastos_viaje'")).map((f: Dato) => [f.clave.split(':')[0], f.n]));
  const antes: Dato = await cuentas();
  const mas = async () => Object.fromEntries(Object.entries(await cuentas()).map(([k, n]) => [k, (n as number) - (antes[k] ?? 0)]).filter(([, n]) => n));
  const ana = await persona('Ana');
  const saca = async () => (await (await ana.pide('/api/almacen/gastos_viaje', {})).json()) as Dato;
  const a = await saca();
  const mismo = () => ana.pide(`/api/inventos/${a.id}/estado`, { estado: a.estado }, 'PUT');
  expect((await mismo()).status).toBe(204);
  expect(await mas()).toEqual({ sacada: 1 });
  a.estado.datos.gastos.push({ que: 'Secretísimo', euros: 5, paga: 'Ana' });
  await mismo();
  a.estado.datos.gastos.push({ que: 'Otro', euros: 5, paga: 'Ana' });
  await mismo();
  expect(await mas()).toEqual({ sacada: 1, usada: 1 });
  await ana.pide(`/api/inventos/${a.id}`, undefined, 'DELETE');
  const b = await saca();
  await ana.pide(`/api/inventos/${b.id}`, undefined, 'DELETE');
  expect(await mas()).toEqual({ sacada: 2, usada: 1, dejada: 1 });
  expect(JSON.stringify(await consulta('select * from contadores'))).not.toMatch(/Secret|Ana/);
  expect((await ana.pide('/api/almacen/no_existe', {})).status).toBe(404);
  await bd.end();
});

test('lo que gusta pesa más, poco a poco', () => {
  expect(pesoDe({})).toBe(1);
  expect(pesoDe({ sacada: 1, usada: 1 })).toBeLessThan(1.05);
  expect(pesoDe({ sacada: 50, usada: 45, vuelta: 20 })).toBeGreaterThan(1.15);
  expect(pesoDe({ sacada: 50, usada: 5, dejada: 30 })).toBeLessThan(0.85);
  expect(anonimo('Se usa «sueldo de Marta» en una fila que no lo tiene (tiene: marta, luis). Todas')).not.toMatch(/marta/i);
});

test('el aviso de cada día: con la app cerrada sigue, y al volver no se cuentan todos', async ({ page }) => {
  const ana = await persona('Ana');
  const deviceId = `movil-de-prueba-${Date.now()}`;
  const DIA = 86_400_000;
  const manda = async (recordatorios: object[]) => (await (await ana.pide('/api/avisos/sincronizar', { deviceId, recordatorios, vigilados: [] })).json()) as Dato;
  const pasa = async () => expect((await ana.pide('/api/avisos/_tick', {})).ok).toBe(true);
  const at = Date.now() - 1000;
  await manda([{ id: 'rec-a.0', texto: 'Pastilla', at, repite: 'dia' }, { id: 'rec-b', texto: 'Una vez', at }]);
  await pasa();
  await pasa();
  const r = await manda([{ id: 'rec-a.1', texto: 'Pastilla', at: at + DIA, repite: 'dia' }]);
  expect(r.pendientes.map((p: Dato) => p.id).sort()).toEqual(['rec-a.0', 'rec-b']);

  // en el móvil: poner, que suene, que quede el de mañana a la misma hora, y quitarlo
  await entraEnte(page);
  await page.route('**/api/chat', (x) => x.fulfill({ contentType: 'text/event-stream', body: 'data: {"type":"done"}\n\n' }));
  const lista = () => page.evaluate(() => window.__ente.recordatorios.list);
  await page.evaluate(() => void window.__ente.avisosCtl.add('Pastilla', '', 0.01, { de: 'mi-invento', repite: 'dia' }));
  const [uno] = await lista();
  await expect.poll(async () => (await lista()).length).toBe(2);
  const l = await lista();
  expect(l.map((x) => !!x.hecho)).toEqual([true, false]);
  expect(l[1].id).toBe(uno.id.replace(/0$/, '1'));
  expect(new Date(l[1].at).getHours()).toBe(new Date(uno.at).getHours());
  await page.evaluate(() => window.__ente.avisosCtl.quitaDe('mi-invento'));
  expect((await lista()).filter((x) => !x.hecho)).toEqual([]);
});
