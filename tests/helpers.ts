import { spawn } from 'node:child_process';
import { expect, type Page, type ConsoleMessage } from '@playwright/test';
import { TEST_PIN, TEST_PORT } from '../playwright.config';

export const SHOTS = 'tests/screenshots';

/** Recoge errores de consola y de página para comprobar al final que no hay ninguno. */
export function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m: ConsoleMessage) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}

/** Un servidor aparte con su base de datos (para probar reinicios). */
export async function servidor(port: number, bd: string, env: Record<string, string> = {}) {
  const srv = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: String(port), APP_PIN: TEST_PIN, FICHAS_LOCAL_OK: '1', AVISOS_TICK_MS: '3600000', DATABASE_URL: bd, ...env }, stdio: 'ignore' });
  await expect.poll(() => fetch(`http://localhost:${port}/api/health`).then((r) => r.status, () => 0), { timeout: 20_000 }).toBe(200);
  return { srv, base: `http://localhost:${port}`, parar: () => srv.kill() };
}

/** En el ente, el teclado, la cámara, la voz y los ajustes salen del botón «Escribir». */
export async function abreBandeja(page: Page) {
  if (!(await page.locator('#bandeja').isVisible())) await page.locator('#escribir').click();
  await expect(page.locator('#bandeja')).toBeVisible();
}

// --- cuentas: cada prueba estrena la suya, así ninguna hereda listas ni recuerdos de otra ---
export const BASE = `http://localhost:${TEST_PORT}`;
export const CLAVE = 'clave-de-prueba';
const json = { 'Content-Type': 'application/json' };
const cookieDe = (r: Response) => (r.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ');
const duenos = new Map<string, Promise<string>>();

/** Cookie de quien administra: la primera cuenta de ese servidor, creada con el PIN. */
export async function dueno(base = BASE): Promise<string> {
  const antes = duenos.get(base);
  const cookie = await antes?.catch(() => '');
  const vale = cookie && (await fetch(`${base}/api/ping`, { headers: { cookie } })).ok;
  // si dos la piden a la vez, solo entra una
  if (!vale && duenos.get(base) === antes) duenos.set(base, entraDueno(base));
  return duenos.get(base)!;
}
async function entraDueno(base: string): Promise<string> {
  const manda = (ruta: string, cuerpo: object) => fetch(base + ruta, { method: 'POST', headers: json, body: JSON.stringify(cuerpo) });
  let r = await manda('/api/login', { usuario: 'jefa', clave: CLAVE });
  if (!r.ok) r = await manda('/api/alta', { nombre: 'Jefa', usuario: 'jefa', clave: CLAVE, pin: TEST_PIN });
  if (!r.ok) throw new Error(`Sin cuenta de administrar: ${r.status} ${await r.text()}`);
  return cookieDe(r);
}
export async function invita(nombre: string, base = BASE): Promise<string> {
  const r = await fetch(`${base}/api/personas`, { method: 'POST', headers: { ...json, cookie: await dueno(base) }, body: JSON.stringify({ nombre }) });
  return ((await r.json()) as { codigo: string }).codigo;
}
let n = 0;
const usuarioNuevo = () => `p${Date.now().toString(36)}${(n++).toString(36)}`;

/** Una persona nueva, para llamar a la API como ella. */
export async function persona(nombre = 'Ana', base = BASE) {
  const usuario = usuarioNuevo();
  const r = await fetch(`${base}/api/alta`, { method: 'POST', headers: json, body: JSON.stringify({ nombre, usuario, clave: CLAVE, codigo: await invita(nombre, base) }) });
  if (!r.ok) throw new Error(`Alta: ${r.status} ${await r.text()}`);
  const { cuenta } = (await r.json()) as { cuenta: { id: string } };
  const cookie = cookieDe(r);
  const pide = (ruta: string, cuerpo?: object, method = cuerpo ? 'POST' : 'GET') => fetch(base + ruta, { method, headers: { ...json, cookie }, body: cuerpo && JSON.stringify(cuerpo) });
  return {
    id: cuenta.id,
    usuario,
    cookie,
    pide,
    /** Le dice algo al ente y devuelve lo que contesta y las herramientas que usa. */
    async di(mensaje: string, extra: object = {}) {
      const t = await (await pide('/api/chat', { mensaje, mudo: true, ...extra })).text();
      const ev = t.split('\n\n').filter((l) => l.startsWith('data: ')).map((l) => JSON.parse(l.slice(6)) as { type: string; text?: string; name?: string; input?: Record<string, unknown>; message?: string });
      const error = ev.find((e) => e.type === 'error');
      if (error || !ev.length) throw new Error(error?.message ?? t);
      return { texto: ev.filter((e) => e.type === 'text').map((e) => e.text).join(''), tools: ev.filter((e) => e.type === 'tool').map((e) => ({ name: e.name!, input: e.input! })) };
    },
    aprende: async () => ((await (await pide('/api/memoria/_aprende', {})).json()) as { ok: boolean }).ok,
    recuerdos: async () => ((await (await pide('/api/memoria/recuerdos')).json()) as { recuerdos: { id: string; texto: string; hasta: string | null; dicho: string | null }[] }).recuerdos,
  };
}
export type Persona = Awaited<ReturnType<typeof persona>>;

/** Entra en la página: con una cuenta nueva la primera vez; si ya hay sesión, solo "Empezar". */
export async function entraEnte(page: Page, path = '/', nombre = 'Ana') {
  const s = (await (await page.request.get('/api/session')).json()) as { ok: boolean };
  if (!s.ok) {
    const r = await page.request.post('/api/alta', { data: { nombre, usuario: usuarioNuevo(), clave: CLAVE, codigo: await invita(nombre) } });
    expect(r.status()).toBe(200);
  }
  await page.goto(path);
  await expect(page.locator('#pin-btn')).toHaveText('Empezar');
  await page.locator('#pin-btn').click();
  await expect(page.locator('#pin-screen')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__ente?.authenticated)).toBe(true);
}

/** Nada cortado, tapado ni pequeño en lo que se ve. */
export const revisa = (page: Page) =>
  page.evaluate(() => {
    const mal: string[] = [];
    const W = innerWidth;
    const pantalla = document.querySelector('.inv-pantalla')!.getBoundingClientRect();
    const cuerpo = window.__ente.invento.zona;
    if (cuerpo.h < 60) mal.push(`cuerpo de ${cuerpo.h}`);
    if (Math.abs(cuerpo.y + cuerpo.h - pantalla.top) > 2) mal.push('la pantalla no sigue al cuerpo');
    for (const e of document.querySelectorAll<HTMLElement>('#ente-invento *, #bottom *')) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height || e.closest('svg')) continue;
      const suyo = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
      const cs = getComputedStyle(e);
      const n = `${e.tagName}.${e.className} «${(e.textContent ?? '').slice(0, 24)}»`;
      if (suyo && parseFloat(cs.fontSize) < 15) mal.push(`letra de ${cs.fontSize}: ${n}`);
      if (!e.closest('.inv-tabla-caja, .inv-pestanas-lista, .plan-tira') && (r.left < -1 || r.right > W + 1)) mal.push(`se sale: ${n}`);
      if (e.matches('button, input, select, textarea') && (r.height < 43.5 || r.width < (e.closest('.inv-rejilla') ? 28 : 43.5)) && !e.closest('.inv-rejilla')) mal.push(`diana de ${Math.round(r.width)}x${Math.round(r.height)}: ${n}`);
      if (suyo && e.scrollWidth > e.clientWidth + 1 && cs.overflow === 'hidden' && cs.textOverflow !== 'ellipsis') mal.push(`cortado: ${n}`);
    }
    const p = document.querySelector('.inv-pantalla')!;
    if (p.scrollWidth > p.clientWidth + 1) mal.push('scroll de lado');
    return mal;
  });
