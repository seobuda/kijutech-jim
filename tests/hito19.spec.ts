import { test, expect, type Page } from '@playwright/test';
import { TEST_PIN } from '../playwright.config';
import { desplegar, partirResultado, validarAyudantes } from '../server/ayudantes.js';
import { ENTE_TOOLS } from '../server/ente.js';
import { abreBandeja, watchErrors, SHOTS } from './helpers';

const ente = <T>(page: Page, fn: (e: Window['__ente']) => T) => page.evaluate(`(${fn.toString()})(window.__ente)`) as Promise<T>;
async function loginEnte(page: Page, path = '/ente') {
  await page.goto(path);
  await page.locator('#pin-input').fill(TEST_PIN);
  await page.locator('#pin-btn').click();
  await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
  await page.evaluate(() => {
    (document.querySelector('.ente-bienvenida .cerrar') as HTMLElement | null)?.click();
    const s = document.getElementById('silencio')!;
    if (s.getAttribute('aria-pressed') === 'false') s.click();
  });
}
async function envia(page: Page, texto: string, n: number, ms = 90_000) {
  await abreBandeja(page);
  await page.locator('#texto').fill(texto);
  await page.locator('#enviar').click();
  await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: ms }).toBe(n);
  const r = await ente(page, (e) => e.replies[e.replies.length - 1]);
  console.log(`> ${texto}\n  ${r.text}\n  herramientas: ${r.tools.map((t) => t.name).join(', ')}`);
  expect(r.error).toBeUndefined();
  return r;
}

/** Claude de mentira: contesta según lo que se le pide, y falla para quien se le diga. */
function clienteFalso(falla = '') {
  const llamadas: { system: string; paralelas: number }[] = [];
  let vivas = 0;
  const stream = (p: { system: string; output_config: { format?: { schema: { required: string[]; properties: Record<string, { enum?: string[]; items?: { properties: { para: { enum: string[] } } } }> } } } }) => ({
    on() {},
    async finalMessage() {
      llamadas.push({ system: p.system, paralelas: ++vivas });
      await new Promise((r) => setTimeout(r, 30));
      vivas--;
      const yo = /Eres (\S+),/.exec(p.system)![1];
      if (yo === falla) throw new Error('se ha roto');
      const s = p.output_config.format?.schema;
      const text = !s
        ? `TITULAR: resultado de ${yo}\nDETALLE: detalle de ${yo}`
        : s.required.includes('conclusion')
          ? JSON.stringify({ respuestas: [{ para: s.properties.respuestas.items!.properties.para.enum[0], mensaje: `respuesta de ${yo}` }], conclusion: `final de ${yo}` })
          : JSON.stringify({ para: s.properties.para.enum![0], mensaje: `pregunta de ${yo}` });
      return { stop_reason: 'end_turn', usage: {}, content: [{ type: 'text', text }] };
    },
  });
  return { llamadas, client: { messages: { stream } } };
}
const TRES = { objetivo: 'algo', ayudantes: ['Ana', 'Beto', 'Cris'].map((nombre) => ({ nombre, encargo: `lo de ${nombre}`, buscar: false })) };

test.describe('Hito 19: ayudantes, representaciones y mapa', () => {
  test('motor: trabajan a la vez, se hablan y un fallo se queda como fallo', async () => {
    expect(() => validarAyudantes({ objetivo: 'x', ayudantes: [{ nombre: 'Solo', encargo: 'y' }] })).toThrow();
    expect(() => validarAyudantes({ objetivo: '', ayudantes: TRES.ayudantes })).toThrow();
    expect(validarAyudantes({ objetivo: 'x', ayudantes: [...TRES.ayudantes, ...TRES.ayudantes] }).lista.length).toBe(3);
    expect(partirResultado('TITULAR: Uno.\nDETALLE: Dos.')).toEqual({ titular: 'Uno.', texto: 'Dos.' });
    expect(partirResultado('Sin formato. Y más.').titular).toBe('Sin formato.');

    const ev: Record<string, unknown>[] = [];
    const f = clienteFalso('Cris');
    const out = await desplegar(TRES, { client: f.client, model: 'x', buscar: () => [], send: (e: Record<string, unknown>) => ev.push(e), signal: new AbortController().signal });
    expect(Math.max(...f.llamadas.slice(0, 3).map((l) => l.paralelas))).toBe(3); // de verdad a la vez
    expect(ev[0]).toMatchObject({ type: 'corro', fase: 'sale' });
    expect(ev.filter((e) => e.fase === 'hecho').map((e) => e.id).sort()).toEqual(['a1', 'a2']);
    expect(ev.filter((e) => e.fase === 'fallo').map((e) => e.id)).toEqual(['a3']);
    const dichos = ev.filter((e) => e.fase === 'mensaje');
    expect(dichos.length).toBe(4); // dos preguntas y dos respuestas, entre los que siguen vivos
    for (const d of dichos) expect([d.de, d.a].sort()).toEqual(['a1', 'a2']);
    expect(ev.at(-1)).toMatchObject({ fase: 'fin' });
    expect(out.result).toContain('NO LO HA CONSEGUIDO');
    expect(out.result).toContain('final de Ana');

    // si no queda ninguno, es un error, no un resultado inventado; y si se corta, se corta
    const roto = { messages: { stream: () => ({ on() {}, finalMessage: () => Promise.reject(new Error('caído')) }) } };
    await expect(desplegar(TRES, { client: roto, model: 'x', buscar: () => [], send() {}, signal: new AbortController().signal })).rejects.toThrow(/Ningún ayudante/);
    await expect(desplegar(TRES, { client: roto, model: 'x', buscar: () => [], send() {}, signal: AbortSignal.abort() })).rejects.toThrow('caído');
    expect(ENTE_TOOLS.map((t: { name: string }) => t.name)).toEqual(expect.arrayContaining(['desplegar_ayudantes', 'representar', 'mapa_ideas']));
  });

  test('en pantalla: salen, se hablan a la vista, se lee la charla y vuelven al ente', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page, '/ente/debug');
    await page.getByRole('button', { name: 'ayudantes', exact: true }).click();
    await expect(page.locator('.corro-cuerpo')).toHaveCount(3);
    await expect(page.locator('.corro-dicho').last()).toBeVisible();
    // el mensaje entre dos ayudantes se ve, con quién se lo dice a quién
    await expect(page.locator('#corro-dialogo')).toContainText('Cama → Vuelos', { timeout: 20_000 });
    await expect(page.locator('#corro-dialogo')).toContainText('Vuelos → Cama', { timeout: 10_000 });
    await expect.poll(async () => (await ente(page, (e) => e.corro)).partes.filter((p) => p.ok).length, { timeout: 10_000 }).toBe(2);
    const c = await ente(page, (e) => e.corro);
    expect(c.viajes).toBeGreaterThanOrEqual(7);
    expect(c.cuerpos.find((x) => x.id === 'a3')!.estado).toBe('fallo');
    await expect(page.locator('.corro-cuerpo', { hasText: 'Crítico' })).toContainText('no ha podido');
    // ningún nombre se pisa con otro ni con el diálogo
    const cajas = await page.locator('.corro-cuerpo').evaluateAll((b) => b.map((x) => x.getBoundingClientRect()).map((r) => [r.left, r.right, r.bottom]));
    const dial = (await page.locator('#corro-dialogo').boundingBox())!;
    for (let i = 0; i < cajas.length; i++) {
      if (i) expect(cajas[i][0]).toBeGreaterThanOrEqual(cajas[i - 1][1] - 1);
      expect(cajas[i][2]).toBeLessThanOrEqual(dial.y + 2);
    }
    // solo mensajes enteros: ninguno sale cortado por arriba
    const arriba = await page.locator('.corro-dicho').first().evaluate((x) => x.getBoundingClientRect().top - x.parentElement!.getBoundingClientRect().top);
    expect(arriba).toBeGreaterThanOrEqual(-1);
    await page.locator('.corro-cuerpo', { hasText: 'Vuelos' }).click();
    await expect(page.locator('#ente-hoja')).toContainText('Lo que se han dicho');
    await expect(page.locator('#ente-hoja a')).toHaveAttribute('href', 'https://example.com');
    await page.locator('.hoja-cerrar').click();
    await page.getByRole('button', { name: 'Leer la charla' }).click();
    await expect(page.locator('#ente-hoja')).toContainText('Cama → Vuelos');
    await page.locator('.hoja-cerrar').click();
    await page.getByRole('button', { name: 'Recoger' }).click();
    await expect.poll(async () => (await ente(page, (e) => e.corro)).cuerpos.length).toBe(0);
    expect(await ente(page, (e) => e.shape)).toBe('orbe');
    expect(errors).toEqual([]);
  });

  test('mapa: pesos, urgencia, enlaces, notas y sobrevive a recargar', async ({ page }) => {
    const errors = watchErrors(page);
    await loginEnte(page, '/ente/debug');
    await page.getByRole('button', { name: 'mapa', exact: true }).click();
    await expect(page.locator('.corro-cuerpo')).toHaveCount(5);
    await page.waitForTimeout(2500);
    const c = await ente(page, (e) => e.corro);
    expect(c.enlaces).toBe(3);
    expect(c.cuerpos[0].r).toBeGreaterThan(c.cuerpos[4].r + 5);
    expect(c.cuerpos.filter((x) => x.tinte === 1).length).toBe(1);
    await page.screenshot({ path: `${SHOTS}/h19-mapa.png` });
    await page.locator('.corro-cuerpo').first().click();
    await expect(page.locator('#ente-hoja')).toContainText('Vence el viernes');
    await page.locator('.hoja-cerrar').click();
    expect(await ente(page, (e) => e.contextLine())).toContain('1. Web del cliente (peso 3, urgente');
    await page.reload();
    await page.locator('#pin-btn').click();
    await expect(page.locator('.corro-cuerpo')).toHaveCount(5);
    await page.getByRole('button', { name: 'Recoger' }).click();
    expect(await page.evaluate(() => localStorage.getItem('ente-mapa'))).toBeNull();
    expect(errors).toEqual([]);
  });

  test('de verdad: Claude reparte un trabajo y los ayudantes se hablan', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await loginEnte(page);
    await abreBandeja(page);
    await page.locator('#texto').fill('Reparte entre tus ayudantes, sin buscar en internet: ¿me compro una bici eléctrica o sigo en metro para ir al trabajo a 6 km en Madrid?');
    await page.locator('#enviar').click();
    // se ven hablando mientras aún no hay respuesta
    await expect.poll(async () => (await ente(page, (e) => e.corro)).charla.filter((m) => m.de !== 'Ente' && m.a !== 'Ente').length, { timeout: 90_000 }).toBeGreaterThan(0);
    await page.screenshot({ path: `${SHOTS}/h19-ayudantes.png` });
    await expect.poll(() => ente(page, (e) => e.replies.length), { timeout: 60_000 }).toBe(1);
    const c = await ente(page, (e) => e.corro);
    const r = await ente(page, (e) => e.replies[0]);
    console.log(c.charla.map((m) => `${m.de} → ${m.a}: ${m.texto}`).join('\n'), '\n=>', r.text);
    expect(r.error).toBeUndefined();
    expect(r.tools.map((t) => t.name)).toContain('desplegar_ayudantes');
    expect(c.partes.filter((p) => p.ok).length).toBeGreaterThanOrEqual(2);
    expect(c.modo).toBe('ayudantes');
    expect(r.text.length).toBeGreaterThan(30);
    expect(errors).toEqual([]);
  });

  test('de verdad: vamos a pensar (el mapa crece y conserva) y una representación', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await loginEnte(page);
    await envia(page, 'Vamos a pensar. Tengo que entregar la web de un cliente el viernes, y quiero cambiar de piso pero depende de cobrarla.', 1);
    await expect.poll(async () => (await ente(page, (e) => e.corro)).temas.length).toBeGreaterThanOrEqual(2);
    const antes = (await ente(page, (e) => e.corro)).temas.map((t) => t.nombre);
    await envia(page, 'Además mi madre cumple años el domingo y duermo fatal.', 2);
    await expect.poll(async () => (await ente(page, (e) => e.corro)).temas.length).toBeGreaterThan(antes.length);
    const c = await ente(page, (e) => e.corro);
    for (const n of antes) expect(c.temas.map((t) => t.nombre)).toContain(n);
    expect(c.temas.some((t) => t.urgente)).toBe(true);
    expect(c.enlaces).toBeGreaterThan(0);
    const r = await envia(page, 'Ahora represéntame con dos personajes cómo pedirle a un cliente que me pague', 3);
    expect(r.tools.map((t) => t.name)).toContain('representar');
    await page.screenshot({ path: `${SHOTS}/h19-representacion.png` });
    const e = await ente(page, (x) => x.corro);
    expect(e.modo).toBe('actores');
    expect(e.cuerpos.length).toBeGreaterThanOrEqual(2);
    expect(e.charla.length).toBeGreaterThanOrEqual(3);
    expect(errors).toEqual([]);
  });
});
