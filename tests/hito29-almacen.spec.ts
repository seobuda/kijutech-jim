// Hito 29: las herramientas del almacén, vistas en el móvil. No gasta.
// Una de cada categoría; con ALMACEN=viajes, todas las de esa (o ALMACEN=id1,id2) y deja hojas de fotos en tests/screenshots/almacen.
import fs from 'node:fs';
import { expect, test } from '@playwright/test';
import { compila, estrena } from '../shared/inventos/motor.js';
import { entraEnte, revisa, watchErrors } from './helpers';

test.use({ locale: 'es-ES' });
const DIR = 'tests/screenshots/almacen';

test('las del almacén se ven enteras y sin errores', async ({ page, context }) => {
  test.setTimeout(1_200_000);
  const { CATEGORIAS, PLANTILLAS, viste } = await import('../server/almacen/index.js');
  const pide = process.env.ALMACEN;
  type P = (typeof PLANTILLAS)[0];
  const estas: P[] = pide ? PLANTILLAS.filter((p: P) => p.categoria === pide || pide.split(',').includes(p.id)) : Object.keys(CATEGORIAS).map((c) => PLANTILLAS.find((p: P) => p.categoria === c)!);
  expect(estas.length).toBeGreaterThan(0);
  const errores = watchErrors(page);
  await page.route('**/api/tts', (r) => r.fulfill({ status: 200, contentType: 'audio/pcm', body: Buffer.alloc(9600) }));
  await page.route(/\/api\/inventos(\/.*)?$/, (r) => (r.request().method() === 'GET' ? r.fulfill({ json: { inventos: [] } }) : r.fulfill({ status: 204 })));
  await entraEnte(page);
  const mal: Record<string, string[]> = {};
  const fotos: { id: string; url: string }[] = [];
  const foto = async (id: string) => pide && fotos.push({ id, url: `data:image/jpeg;base64,${(await page.screenshot({ type: 'jpeg', quality: 70, scale: 'css' })).toString('base64')}` });
  for (const p of estas) {
    const v = viste(p);
    expect(v.error, p.id).toBeUndefined();
    const spec = v.spec!;
    const estado = estrena(compila(spec).invento!);
    const abierta = await page.evaluate((t) => window.__ente.inventosCtl.abre(t), { id: p.id, nombre: spec.nombre, icono: spec.icono, spec, estado } as never);
    if (!abierta) {
      mal[p.id] = ['no se abre'];
      continue;
    }
    await expect(page.locator('#ente-invento .inv-dentro')).toBeVisible();
    await page.waitForTimeout(pide ? 1500 : 1900);
    const m = [...(await page.evaluate(() => window.__ente.invento.vista?.fallos ?? [])), ...(await revisa(page))];
    if (m.length) mal[p.id] = m;
    await foto(p.id);
    if (pide && (await page.evaluate(() => { const q = document.querySelector('.inv-pantalla')!; q.scrollTop = 1e6; return q.scrollTop > 40; }))) {
      await page.waitForTimeout(120);
      await foto(`${p.id} (abajo)`);
    }
  }
  if (pide) {
    fs.mkdirSync(DIR, { recursive: true });
    const hoja = await context.newPage();
    await hoja.setViewportSize({ width: 1300, height: 760 });
    for (let i = 0; i < fotos.length; i += 5) {
      await hoja.setContent(`<body style="margin:0;background:#333;display:flex;gap:8px;font:14px sans-serif;color:#fff">${fotos.slice(i, i + 5).map((f) => `<div>${f.id}<br><img width=250 src="${f.url}"></div>`).join('')}</body>`);
      await hoja.locator('img').last().evaluate((e: HTMLImageElement) => e.decode());
      await hoja.screenshot({ path: `${DIR}/${pide.split(',')[0]}-${String(i / 5 + 1).padStart(2, '0')}.png`, scale: 'css', clip: { x: 0, y: 0, width: 1300, height: 570 } });
    }
    console.log(`${Math.ceil(fotos.length / 5)} hojas en ${DIR}/${pide.split(',')[0]}-NN.png`);
  }
  expect(mal).toEqual({});
  expect(errores).toEqual([]);
});
