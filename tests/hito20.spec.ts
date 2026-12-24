import { test, expect, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import pg from 'pg';
import { urlBD } from '../scripts/bd.mjs';
import { TEST_PIN, TEST_PORT } from '../playwright.config';
import { abreBandeja, servidor, watchErrors, SHOTS } from './helpers';

const BD = urlBD(`ente_prueba_${TEST_PORT}`);
const bd = new pg.Pool({ connectionString: BD, max: 2 });
test.afterAll(() => bd.end());
const base = `http://localhost:${TEST_PORT}`;
type Suceso = { tipo: string; persona?: string; dice?: string; responde?: string; fin?: string; suceso?: string; datos?: { ua?: string }; herramientas?: { nombre: string }[] };
const sucesos = async (): Promise<Suceso[]> => (await bd.query('select tipo, persona, datos from sucesos order by id')).rows.map(({ datos, persona, tipo }) => ({ ...datos, tipo, persona: persona ?? undefined }));
const crudo = async () => JSON.stringify(await sucesos());
const turnos = async () => (await sucesos()).filter((s) => s.tipo === 'turno');

async function entra() {
  const r = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: TEST_PIN }) });
  const cookie = r.headers.get('set-cookie')!.split(';')[0];
  return (url: string, body: object) => fetch(base + url, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(body) });
}
async function pin(page: Page, ruta: string) {
  await page.goto(ruta);
  await page.locator('#pin-input').fill(TEST_PIN);
  await page.locator('#pin-btn').click();
  await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
}

test.describe('Hito 20: cuaderno de uso', () => {
  test('sin permiso no se guarda texto; con permiso sí, y se puede borrar', async () => {
    const id = 'ab'.repeat(16);
    const otro = 'cd'.repeat(16);
    const post = await entra();
    const n = (await turnos()).length;
    await (await post('/api/chat', { mensaje: 'Di solo: zanahoria', cuerpo: 'ente', mudo: true })).text();
    await expect.poll(async () => (await turnos()).length).toBe(n + 1);
    expect((await crudo()).toLowerCase()).not.toContain('zanahoria');
    expect((await turnos())[n]).toMatchObject({ fin: 'ok' });
    expect((await turnos())[n].persona).toBeUndefined();

    expect((await post('/api/cuaderno', { id: '../../x', permiso: true })).status).toBe(400);
    expect((await post('/api/cuaderno', { id, permiso: true })).status).toBe(200);
    await (await post('/api/chat', { mensaje: 'Transfórmate en un gato', cuerpo: 'ente', mudo: true, contexto: 'favoritos: secreto-del-contexto' })).text();
    await expect.poll(async () => (await turnos()).length).toBe(n + 2);
    const t = (await turnos())[n + 1];
    expect(t).toMatchObject({ persona: id, dice: 'Transfórmate en un gato', fin: 'ok' });
    expect(t.herramientas!.map((h) => h.nombre)).toContain('transformarse');
    expect(await crudo()).not.toContain('secreto-del-contexto');
    expect(await crudo()).not.toContain(TEST_PIN + '"');

    // el resumen lo lee, y lo enseña
    const informe = execFileSync(process.execPath, ['scripts/uso.mjs'], { env: { ...process.env, DATABASE_URL: BD }, encoding: 'utf8' });
    expect(informe).toContain('Transfórmate en un gato');
    expect(informe).toContain('- transformarse:');

    // otro móvil no borra lo mío; yo sí
    const post2 = await entra();
    expect(await (await post2('/api/cuaderno/borrar', { id: otro })).json()).toMatchObject({ borradas: 0 });
    expect(await crudo()).toContain(id);
    expect((await (await post('/api/cuaderno/borrar', { id })).json()).borradas).toBeGreaterThan(0);
    expect(await crudo()).not.toContain(id);
    expect((await turnos()).length).toBe(n + 1); // lo anónimo sigue
  });

  test('una respuesta interrumpida queda apuntada como tal', async () => {
    const id = 'ef'.repeat(16);
    const r = await fetch(`${base}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: TEST_PIN }) });
    const headers = { 'Content-Type': 'application/json', cookie: r.headers.get('set-cookie')!.split(';')[0] };
    await fetch(`${base}/api/cuaderno`, { method: 'POST', headers, body: JSON.stringify({ id, permiso: true }) });
    const corte = new AbortController();
    const res = await fetch(`${base}/api/chat`, { method: 'POST', headers, signal: corte.signal, body: JSON.stringify({ mensaje: 'Cuéntame un cuento largo', cuerpo: 'ente', mudo: true }) });
    await res.body!.getReader().read();
    corte.abort();
    await expect.poll(async () => (await turnos()).find((t) => t.persona === id)?.fin, { timeout: 15_000 }).toBe('interrumpido');
  });

  test('caduca: lo de hace más de 90 días se borra al arrancar y lo demás no', async () => {
    await bd.query("insert into sucesos (t, tipo, datos) values (now() - interval '91 days', 'viejo', '{}'), (now() - interval '89 days', 'reciente', '{}')");
    const { srv, parar } = await servidor(TEST_PORT + 500, BD);
    await expect.poll(async () => (await sucesos()).filter((x) => ['viejo', 'reciente'].includes(x.tipo)).map((x) => x.tipo)).toEqual(['reciente']);
    expect(srv.exitCode).toBeNull();
    parar();
  });

  test('pantalla: se pregunta una vez, se cambia en Ajustes y se borra', async ({ page }) => {
    const errors = watchErrors(page);
    await pin(page, '/ente?permiso&bienvenida');
    const card = page.locator('.ente-permiso');
    await expect(card).toBeVisible();
    await expect(page.locator('.ente-bienvenida')).toBeHidden();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SHOTS}/h20-permiso.png` });
    await card.getByRole('button', { name: 'Sí, guárdalo' }).click();
    await expect(card).toBeHidden();
    await expect(page.locator('.ente-bienvenida')).toBeVisible(); // la bienvenida, después
    await page.locator('.ente-bienvenida .cerrar').click();
    const id = await page.evaluate(() => localStorage.getItem('ente-cuaderno-id'));

    // recordado tras recargar, y el servidor se entera solo
    await page.reload();
    await page.locator('#pin-btn').click();
    await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
    await expect.poll(async () => (await sucesos()).some((s) => s.persona === id && s.suceso === 'inicio' && !!s.datos?.ua)).toBe(true);
    await expect(card).toBeHidden();

    await abreBandeja(page);
    await page.locator('#ajustes').click();
    const hoja = page.locator('.ente-ajustes');
    const sw = hoja.locator('label', { hasText: 'Guardar lo que hablo' }).locator('input');
    await expect(sw).toBeChecked();
    await sw.click();
    await expect(hoja).toContainText('Ya no guardo nada nuevo');
    await expect(sw).not.toBeChecked();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SHOTS}/h20-ajustes.png` });
    await hoja.getByRole('button', { name: 'Borrar lo guardado de mí' }).click();
    await expect(hoja).toContainText('Borrado.');
    expect(await crudo()).not.toContain(id!);
    expect(errors).toEqual([]);
  });
});
