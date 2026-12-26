// Las tres partes juntas y de verdad: Claude entiende, el taller inventa, la pantalla lo pinta y se maneja. Gasta en la API.
//   MUESTRA=1 … además, una docena de peticiones distintas con su captura, para mirarlas
import fs from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { compila, lee, type Estado } from '../shared/inventos/motor.js';
import { entraEnte, SHOTS, watchErrors } from './helpers';

const calla = (page: Page) => page.route('**/api/tts', (r) => r.fulfill({ status: 200, contentType: 'audio/pcm', body: Buffer.alloc(9600) }));
async function di(page: Page, t: string) {
  const t0 = Date.now();
  await page.evaluate((x) => window.__ente.talk.send(x).then(() => undefined), t);
  const r = await page.evaluate(() => {
    const x = window.__ente.replies.at(-1)!;
    return { texto: x.text, error: x.error ?? '', tools: x.tools.map((y) => y.name) };
  });
  console.log(`> ${t}\n  ${((Date.now() - t0) / 1000).toFixed(1)} s [${r.tools}] ${r.texto} ${r.error}`);
  return r;
}
const datos = (page: Page) => page.evaluate(() => JSON.stringify((window.__ente.invento as unknown as { estado: { datos: unknown } | null })?.estado?.datos ?? null));

test('se pide, se convierte, se maneja por voz, se cambia y se saca otro día', async ({ page }) => {
  test.setTimeout(240_000);
  const errores = watchErrors(page);
  await calla(page);
  await entraEnte(page);
  expect((await di(page, 'Quiero llevar los gastos del viaje a Lisboa: vamos Ana, Luis y Marta')).tools).toContain('crear_herramienta');
  await expect(page.locator('.inv-cabeza h2')).toBeVisible();
  expect((await di(page, 'Ana ha pagado 90 euros del hotel y Luis 30 de la cena')).tools).toContain('usar_herramienta');
  expect(await datos(page)).toMatch(/90/);
  expect(await datos(page)).toMatch(/30/);
  // lo que se calcula al apuntar con el dedo también se tiene que calcular al apuntar hablando
  const suyas = (await (await page.request.get('/api/inventos')).json()) as { inventos: { id: string }[] };
  const g = (await (await page.request.get(`/api/inventos/${suyas.inventos[0].id}`)).json()) as { spec: unknown; estado: Estado };
  fs.writeFileSync(`test-results/viaje-${Date.now()}.json`, JSON.stringify(g, null, 1));
  const { invento } = compila(g.spec);
  const leido = lee(invento!, JSON.parse(await page.evaluate(() => JSON.stringify((window.__ente.invento as unknown as { estado: unknown }).estado))) as Estado).join('\n');
  expect(leido).toMatch(/Marta[^\n]*40/);
  expect((await di(page, '¿Cuánto le debe Marta a Ana?')).texto).toMatch(/40|cuarenta/i);
  await di(page, 'Ponle también una fecha a cada gasto');
  expect(await datos(page)).toMatch(/90/);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${SHOTS}/h28-junto-viaje.png` });
  await di(page, 'Cierra eso y vuelve a tu forma');
  await expect(page.locator('.inv-cabeza h2')).toBeHidden();
  await di(page, 'Saca otra vez lo del viaje');
  await expect(page.locator('.inv-cabeza h2')).toBeVisible();
  expect(await datos(page)).toMatch(/90/);
  expect(errores).toEqual([]);
});

const MUESTRA = [
  'Hazme un marcador de pádel para nosotros y ellos, con juegos y sets',
  'Hazme una balanza para decidir si compro coche nuevo o arreglo el viejo',
  'Montame un juego para practicar las tablas de multiplicar con mi hijo',
  'Necesito un temporizador para hacer pan: amasar 10 minutos, reposar 60 y hornear 40',
  'Lleva la cuenta de los vasos de agua que bebo, quiero llegar a ocho',
  'Hazme una calculadora de ROAS para mis campañas de Google y Meta',
  'Un sorteo del amigo invisible para Ana, Luis, Marta, Iker y Sara',
  'Hazme un presupuesto para un cliente que pueda ir tocando: diseño web 1200, fotos 300, y quiero ver el IVA',
  'Quiero una lista para ir tachando la maleta de esquí',
  'Hazme un ahorcado',
  'Reparte las tareas de casa entre los cuatro y que se vea quién lleva más',
  'Contador de repeticiones para el gimnasio, tres ejercicios, cuatro series',
];
test('muestra de herramientas inventadas, para mirarlas', async ({ browser }) => {
  test.skip(!process.env.MUESTRA, 'Solo con MUESTRA=1');
  test.setTimeout(900_000);
  const fallos: string[] = [];
  const una = async (pide: string, i: number) => {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const errores = watchErrors(page);
    await calla(page);
    await entraEnte(page);
    const r = await di(page, pide);
    await page.waitForTimeout(1500);
    const n = `${SHOTS}/h28-muestra-${String(i + 1).padStart(2, '0')}`;
    await page.screenshot({ path: `${n}.png` });
    const hay = await datos(page);
    if (hay === 'null') fallos.push(`${pide}: ${r.texto} ${r.error}`);
    if (errores.length) fallos.push(`${pide}: ${errores}`);
    const sobra = await page.evaluate(() => {
      const p = document.querySelector('.inv-pantalla')!;
      return { alto: p.clientHeight, todo: p.scrollHeight, botones: p.querySelectorAll('button, input').length };
    });
    const lista = (await (await page.request.get('/api/inventos')).json()) as { inventos: { id: string }[] };
    const suyo = lista.inventos[0] && (await (await page.request.get(`/api/inventos/${lista.inventos[0].id}`)).json());
    fs.writeFileSync(`${n}.json`, JSON.stringify({ sobra, ...suyo }, null, 1));
    console.log(`  ${pide.slice(0, 30)}:`, JSON.stringify(sobra));
    await ctx.close();
  };
  for (let i = 0; i < MUESTRA.length; i += 3) await Promise.all(MUESTRA.slice(i, i + 3).map((m, j) => una(m, i + j)));
  expect(fallos).toEqual([]);
});
