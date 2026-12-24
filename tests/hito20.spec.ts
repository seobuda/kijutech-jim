import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import pg from 'pg';
import { urlBD } from '../scripts/bd.mjs';
import { TEST_PORT } from '../playwright.config';
import { abreBandeja, BASE, CLAVE, entraEnte, persona, servidor, watchErrors, SHOTS } from './helpers';

const BD = urlBD(`ente_prueba_${TEST_PORT}`);
const bd = new pg.Pool({ connectionString: BD, max: 2 });
test.afterAll(() => bd.end());
type Suceso = { tipo: string; persona?: string; dice?: string; responde?: string; fin?: string; suceso?: string; datos?: { ua?: string }; herramientas?: { nombre: string }[] };
const sucesos = async (): Promise<Suceso[]> => (await bd.query('select tipo, persona_id as persona, datos from sucesos order by id')).rows.map(({ datos, persona, tipo }) => ({ ...datos, tipo, persona: persona ?? undefined }));
const crudo = async () => JSON.stringify(await sucesos());
const turnos = async () => (await sucesos()).filter((s) => s.tipo === 'turno');

test.describe('Hito 20: cuaderno de uso', () => {
  test('sin permiso no se guarda texto; con permiso sí, y se puede borrar', async () => {
    const ana = await persona();
    const { id, pide: post } = ana;
    const n = (await turnos()).length;
    await (await post('/api/chat', { mensaje: 'Di solo: zanahoria', mudo: true })).text();
    await expect.poll(async () => (await turnos()).length).toBe(n + 1);
    expect((await crudo()).toLowerCase()).not.toContain('zanahoria');
    expect((await turnos())[n]).toMatchObject({ fin: 'ok' });
    expect((await turnos())[n].persona).toBeUndefined();

    expect((await post('/api/cuaderno', { movil: '../../x', permiso: true })).status).toBe(400);
    expect((await post('/api/cuaderno', { permiso: true })).status).toBe(200);
    await (await post('/api/chat', { mensaje: 'Transfórmate en un gato', mudo: true, contexto: 'favoritos: secreto-del-contexto' })).text();
    await expect.poll(async () => (await turnos()).length).toBe(n + 2);
    const t = (await turnos())[n + 1];
    expect(t).toMatchObject({ persona: id, dice: 'Transfórmate en un gato', fin: 'ok' });
    expect(t.herramientas!.map((h) => h.nombre)).toContain('transformarse');
    expect(await crudo()).not.toContain('secreto-del-contexto');
    expect(await crudo()).not.toContain(CLAVE);

    // el resumen lo lee, y lo enseña
    const informe = execFileSync(process.execPath, ['scripts/uso.mjs'], { env: { ...process.env, DATABASE_URL: BD }, encoding: 'utf8' });
    expect(informe).toContain('Transfórmate en un gato');
    expect(informe).toContain('- transformarse:');

    // otra persona no borra lo mío; yo sí
    const { pide: post2 } = await persona('Luis');
    expect(await (await post2('/api/cuaderno/borrar', {})).json()).toMatchObject({ borradas: 0 });
    expect(await crudo()).toContain(id);
    expect((await (await post('/api/cuaderno/borrar', {})).json()).borradas).toBeGreaterThan(0);
    expect(await crudo()).not.toContain(id);
    expect((await turnos()).length).toBe(n + 1); // lo anónimo sigue
  });

  test('una respuesta interrumpida queda apuntada como tal', async () => {
    const { id, cookie, pide } = await persona();
    await pide('/api/cuaderno', { permiso: true });
    const corte = new AbortController();
    const res = await fetch(`${BASE}/api/chat`, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, signal: corte.signal, body: JSON.stringify({ mensaje: 'Cuéntame un cuento largo', mudo: true }) });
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
    await entraEnte(page, '/?permiso&bienvenida');
    const card = page.locator('.ente-permiso');
    await expect(card).toBeVisible();
    await expect(page.locator('.ente-bienvenida')).toBeHidden();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${SHOTS}/h20-permiso.png` });
    await card.getByRole('button', { name: 'Sí, te ayudo' }).click();
    await expect(card).toBeHidden();
    await expect(page.locator('.ente-bienvenida')).toBeVisible(); // la bienvenida, después
    await page.locator('.ente-bienvenida .cerrar').click();
    const id = await page.evaluate(() => window.__ente.cuenta!.id);

    // recordado tras recargar, y el servidor se entera solo
    await page.reload();
    await page.locator('#pin-btn').click();
    await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
    await expect.poll(async () => (await sucesos()).some((s) => s.persona === id && s.suceso === 'inicio' && !!s.datos?.ua)).toBe(true);
    await expect(card).toBeHidden();

    await abreBandeja(page);
    await page.locator('#ajustes').click();
    const hoja = page.getByRole('dialog', { name: 'Ajustes' });
    const sw = hoja.locator('label', { hasText: 'Ayudar a mejorarme' }).locator('input');
    await expect(sw).toBeChecked();
    await sw.click();
    await expect(hoja).toContainText('Ya no apunto nada nuevo');
    await expect(sw).not.toBeChecked();
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${SHOTS}/h20-ajustes.png` });
    await hoja.getByRole('button', { name: 'Borrar lo apuntado para mejorarme' }).click();
    await expect(hoja).toContainText('Borrado.');
    expect(await crudo()).not.toContain(id!);
    expect(errors).toEqual([]);
  });
});
