// Hito 30: los juegos de tablero, jugados con el dedo. El servidor se simula, menos en la prueba de la voz: no gasta nada.
import { expect, test, type Page } from '@playwright/test';
import pg from 'pg';
import { urlBD } from '../scripts/bd.mjs';
import { compila, estrena, type VistaTablero } from '../shared/inventos/motor.js';
import { TEST_PORT } from '../playwright.config';
import { entraEnte, persona, revisa, SHOTS, watchErrors } from './helpers';

test.use({ locale: 'es-ES' });
type Dato = any; // eslint-disable-line @typescript-eslint/no-explicit-any
let errores: string[] = [];
let abiertas = 0;

async function abre(page: Page, id: string, datos: Record<string, unknown> = {}, partida?: string) {
  const { plantilla, viste } = await import('../server/almacen/index.js');
  const v = viste(plantilla(id)!, { datos }) as Dato;
  expect(v.error).toBeUndefined();
  if (partida !== undefined) v.spec.datos.partida = partida;
  const estado = estrena(compila(v.spec).invento!);
  expect(await page.evaluate((t) => window.__ente.inventosCtl.abre(t), { id: `${id}-${++abiertas}`, nombre: v.spec.nombre, icono: v.spec.icono, spec: v.spec, estado } as never)).toBe(true);
  await expect(page.locator('.tab-mesa')).toBeVisible();
}
const tablero = (page: Page) => page.evaluate(() => window.__ente.invento.vista!.piezas.find((p) => p.tipo === 'tablero')) as Promise<unknown> as Promise<VistaTablero>;
const casilla = (page: Page, c: string) => page.locator(`.tab-cuadro[aria-label^="${c},"]`);
const mueve = async (page: Page, de: string, a: string) => {
  await casilla(page, de).tap();
  await casilla(page, a).tap();
};
const leToca = (page: Page) => expect.poll(async () => { const t = await tablero(page); return t.fin || !t.juegaEnte; }, { timeout: 8000 }).toBe(true);
const foto = (page: Page, n: string) => page.screenshot({ path: `${SHOTS}/hito30-${n}.png` });
const partida = (j: string, n: number, mas: object) => JSON.stringify({ j, n, f: null, r: '', v: Array(n).fill(0), x: 0, a: 7, t: 0, u: [], ...mas });

test.beforeEach(async ({ page }) => {
  errores = watchErrors(page);
  await page.route('**/api/tts', (r) => r.fulfill({ status: 200, contentType: 'audio/pcm', body: Buffer.alloc(9600) }));
  await page.route(/\/api\/inventos(\/.*)?$/, (r) => (r.request().method() === 'GET' ? r.fulfill({ json: { inventos: [] } }) : r.fulfill({ status: 204 })));
  await entraEnte(page);
});
test.afterEach(() => expect(errores).toEqual([]));

test('ajedrez contra el ente: se toca, contesta solo y se deshace', async ({ page }) => {
  await abre(page, 'ajedrez');
  await page.waitForTimeout(1500);
  expect(await revisa(page)).toEqual([]);
  await foto(page, 'ajedrez-1');
  // cada casilla con su nombre y a tamaño de dedo
  await expect(page.locator('.tab-cuadro')).toHaveCount(64);
  await expect(casilla(page, 'g1')).toHaveAttribute('aria-label', 'g1, caballo blanco');
  const lado = (await casilla(page, 'g1').boundingBox())!;
  expect(Math.min(lado.width, lado.height)).toBeGreaterThan(43.5);
  // las jugadas posibles se marcan
  await casilla(page, 'g1').tap();
  await expect(page.locator('.tab-cuadro[data-marca~="llega"]')).toHaveCount(2);
  await expect(casilla(page, 'f3')).toHaveAttribute('aria-label', 'f3, vacía, puede ir aquí');
  await page.waitForTimeout(250);
  await foto(page, 'ajedrez-2-elegida');
  await casilla(page, 'f3').tap();
  expect((await tablero(page)).juegaEnte).toBe(true);
  // mientras le toca al ente no se puede mover
  await casilla(page, 'e2').tap();
  await expect(page.locator('.tab-cuadro[data-marca~="elegida"]')).toHaveCount(0);
  await leToca(page);
  const t = await tablero(page);
  expect(t.detalle).toContain('El ente:');
  await page.waitForTimeout(600);
  await expect(page.locator('.tab-cuadro[data-marca~="ultima"]')).toHaveCount(2);
  await foto(page, 'ajedrez-3-contesta');
  // deshacer vuelve al turno de la persona, no al del ente
  await page.evaluate(() => window.__ente.inventosCtl.deshace());
  await page.waitForTimeout(700);
  expect([(await tablero(page)).texto, (await tablero(page)).juegaEnte]).toEqual(['', false]);
  // diez jugadas seguidas con el dedo
  for (let i = 0; i < 10; i++) {
    const v = await tablero(page);
    if (v.fin) break;
    const n = (c: unknown) => 'abcdefgh'[Number(c) & 7] + ((Number(c) >> 3) + 1);
    const j = v.jugadas.find((x) => x.come) ?? v.jugadas[(i * 7) % v.jugadas.length];
    await mueve(page, n(j.de), n(j.a));
    await expect.poll(async () => (await tablero(page)).texto).not.toBe(v.texto);
    await leToca(page);
    await page.waitForTimeout(350);
  }
  await page.waitForTimeout(500);
  await foto(page, 'ajedrez-4-a-mitad');
  // las fichas dibujadas son las que dice el motor, cada una en su casilla
  expect(await page.locator('.tab-ficha').count()).toBe((await tablero(page)).fichas.length);
  expect(await revisa(page)).toEqual([]);
});

test('ajedrez: el ente piensa en difícil sin parar la pantalla y en menos de un segundo', async ({ page }) => {
  await abre(page, 'ajedrez', { nivel: 'Difícil' }, partida('ajedrez', 2, { b: 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', h: '' }));
  await page.waitForTimeout(1200);
  const medida = page.evaluate(() => new Promise<{ peor: number; ms: number }>((ok) => {
    const cuadro = () => document.querySelector('.tab')!.classList.contains('piensa');
    let [antes, peor, t0, visto] = [performance.now(), 0, 0, false];
    const mira = () => {
      const t = performance.now();
      if (visto) peor = Math.max(peor, t - antes);
      antes = t;
      if (cuadro() && !visto) [visto, t0] = [true, t];
      if (visto && !cuadro()) return ok({ peor, ms: t - t0 });
      requestAnimationFrame(mira);
    };
    mira();
  }));
  await mueve(page, 'd5', 'e6');
  const { peor, ms } = await medida;
  console.log(`contesta en ${Math.round(ms)} ms, con la pausa y la animación; el cuadro más largo, ${Math.round(peor)} ms`);
  expect(ms).toBeLessThan(1500);
  expect(peor).toBeLessThan(120);
  await page.waitForTimeout(500);
  await foto(page, 'ajedrez-5-dificil');
});

test('ajedrez entre dos: coronar, jaque, mate y otra partida', async ({ page }) => {
  await abre(page, 'ajedrez', { contra_ente: false, uno: 'Ana', dos: 'Luis' }, partida('ajedrez', 2, { b: '6k1/P4ppp/8/8/8/8/8/K7 w - - 0 1', h: '' }));
  await mueve(page, 'a7', 'a8');
  await expect(page.locator('.tab-accion button')).toHaveText(['Dama', 'Torre', 'Alfil', 'Caballo']);
  await page.waitForTimeout(300);
  expect(await revisa(page)).toEqual([]);
  await foto(page, 'ajedrez-6-corona');
  await page.locator('.tab-accion button', { hasText: 'Torre' }).tap();
  const v = await tablero(page);
  expect([v.fin, v.gana, v.mensaje, v.jugadores[0].ganadas]).toEqual([true, 0, '¡Gana Ana!', 1]);
  await page.waitForTimeout(700);
  await expect(casilla(page, 'g8')).toHaveAttribute('data-marca', /peligro/);
  await foto(page, 'ajedrez-7-mate');
  await page.getByRole('button', { name: 'Otra partida' }).tap();
  expect((await tablero(page)).fichas.length).toBe(32);
  await page.waitForTimeout(500);
  await expect(page.locator('.tab-ficha')).toHaveCount(32);
  await page.getByRole('button', { name: 'Girar el tablero' }).tap();
  await page.waitForTimeout(300);
  expect((await casilla(page, 'e8').boundingBox())!.y).toBeGreaterThan((await casilla(page, 'e1').boundingBox())!.y);
  await foto(page, 'ajedrez-8-girado');
  await mueve(page, 'e2', 'e4');
  expect((await tablero(page)).turno).toBe(1);
});

test('con negras empieza el ente y el tablero se ve desde su lado; con el teclado también se mueve', async ({ page }) => {
  await abre(page, 'ajedrez', { color: 'Negras', nivel: 'Fácil' });
  expect((await tablero(page)).juegaEnte).toBe(true);
  await leToca(page);
  await page.waitForTimeout(500);
  expect((await casilla(page, 'e8').boundingBox())!.y).toBeGreaterThan((await casilla(page, 'e1').boundingBox())!.y);
  await casilla(page, 'e7').focus();
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  expect((await tablero(page)).juegaEnte).toBe(true);
  await leToca(page);
});

test('damas: comer es obligatorio, se marca y se come en cadena', async ({ page }) => {
  const claras = Array.from({ length: 64 }, (_, c) => c).filter((c) => ((c >> 3) + (c & 7)) % 2);
  const b = (fs: Record<string, string>) => claras.map((c) => fs['abcdefgh'[c & 7] + ((c >> 3) + 1)] ?? '.').join('');
  await abre(page, 'damas');
  await page.waitForTimeout(1200);
  expect(await revisa(page)).toEqual([]);
  await foto(page, 'damas-1');
  await mueve(page, 'd3', 'e4');
  await leToca(page);
  await page.waitForTimeout(600);
  await foto(page, 'damas-2');
  await abre(page, 'damas', { contra_ente: false }, partida('damas', 2, { b: b({ b3: 'b', c4: 'n', c6: 'n', f3: 'b', h7: 'n', g2: 'B' }), h: '', r3: 0 }));
  await expect(page.locator('.tab-cuadro[data-marca~="obliga"]')).toHaveCount(1);
  await casilla(page, 'f3').tap();
  await expect(page.locator('.tab-mensaje span')).toContainText('Es obligatorio comer');
  await casilla(page, 'b3').tap();
  await expect(casilla(page, 'b7')).toHaveAttribute('data-marca', 'come');
  await foto(page, 'damas-3-obliga');
  await casilla(page, 'b7').tap();
  await page.waitForTimeout(230);
  await foto(page, 'damas-4-comiendo');
  await page.waitForTimeout(900);
  await expect(page.locator('.tab-ficha')).toHaveCount(4);
  await foto(page, 'damas-5-comidas');
});

test('parchís: se tira, se elige la ficha tocándola y come', async ({ page }) => {
  await abre(page, 'parchis');
  await page.waitForTimeout(1500);
  expect(await revisa(page)).toEqual([]);
  await foto(page, 'parchis-1');
  await page.getByRole('button', { name: 'Tirar' }).tap();
  await expect.poll(async () => (await tablero(page)).texto).not.toBe('');
  // cuatro personas, a mitad, con un tres por contar: una ficha come
  await abre(page, 'parchis', { jugadores: ['Ana', 'Luis', 'Eva', 'Iker'] }, partida('parchis', 4, { p: [[20, 8, 0, 72], [45, 0, 30, 1], [57, 25, 1, 0], [70, 12, 64, 0]], d: 3, m: 3, k: 'd', q: [], s: 0, l: -1, o: [] }));
  await page.waitForTimeout(900);
  expect(await revisa(page)).toEqual([]);
  await foto(page, 'parchis-2-elige');
  let v = await tablero(page);
  expect(v.jugadas.map((j) => j.nombre)).toEqual(['ficha 1: come', 'ficha 2: a la 15']);
  const f = (await page.locator('.tab-ficha.puede').first().boundingBox())!;
  await page.touchscreen.tap(f.x + f.width / 2 + 5, f.y + f.height / 2 - 5);
  v = await tablero(page);
  expect(v.fichas.find((x) => x.de === 2 && x.n === 1)!.c).toBe('h2');
  await page.waitForTimeout(500);
  await foto(page, 'parchis-3-moviendo');
  await page.waitForTimeout(900);
  // el premio de veinte: se elige con los botones
  expect(v.pide).toBe('Elige con cuál cuentas 20');
  await foto(page, 'parchis-4-premio');
  await page.locator('.tab-accion button').last().tap();
  expect((await tablero(page)).turno).toBe(1);
  await page.waitForTimeout(1500);
  // tocar el dado del ente también tira
  const antes = (await tablero(page)).texto;
  const z = await page.evaluate(() => window.__ente.invento.zona);
  await page.touchscreen.tap(195, z.y + z.h / 2);
  await expect.poll(async () => (await tablero(page)).texto).not.toBe(antes);
});

test('una partida entera de la oca contra el ente, con el dedo', async ({ page }) => {
  test.setTimeout(240_000);
  await abre(page, 'juego_oca');
  await page.waitForTimeout(1500);
  expect(await revisa(page)).toEqual([]);
  await foto(page, 'oca-1');
  for (let i = 0; i < 80 && !(await tablero(page)).fin; i++) {
    const b = page.getByRole('button', { name: 'Tirar' });
    await b.tap();
    await page.waitForTimeout(150);
    if (i === 2) {
      await page.waitForTimeout(900);
      await foto(page, 'oca-2-moviendo');
    }
    await leToca(page);
    if (i === 6) await foto(page, 'oca-3-a-mitad');
  }
  const v = await tablero(page);
  expect(v.fin).toBe(true);
  await page.waitForTimeout(1800);
  expect(await revisa(page)).toEqual([]);
  await foto(page, 'oca-4-fin');
  await page.getByRole('button', { name: 'Otra partida' }).tap();
  expect((await tablero(page)).jugadores.map((j) => j.ganadas).reduce((a, b) => a + b)).toBe(1);
});

test('en un móvil pequeño se ve el botón sin bajar, también al acabar; y con nombres largos el tablero no baila', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  const LARGOS = ['Maximiliana Fernández-Ro', 'Bartolomé de las Casas X', 'Inmaculada Concepción Vi', 'Francisco Javier Echevar'];
  /** El botón, entero dentro de lo que se ve, y cada nombre al lado de su color. */
  const cabe = (texto: string) => page.evaluate((t) => {
    const b = [...document.querySelectorAll('.tab-accion button')].find((x) => x.textContent === t)!.getBoundingClientRect();
    const p = document.querySelector('.inv-pantalla')!;
    return { falta: Math.max(0, Math.round(b.bottom - p.getBoundingClientRect().bottom)), bajado: p.scrollTop };
  }, texto);
  const alto = async () => Math.round((await page.locator('.tab-mesa').boundingBox())!.y);
  for (const [id, jugadores] of [['parchis', ['Tú', 'El ente']], ['parchis', LARGOS], ['juego_oca', ['Tú', 'El ente']], ['juego_oca', LARGOS]] as const) {
    await abre(page, id, { jugadores });
    await page.waitForTimeout(1000);
    expect(await cabe('Tirar'), `${id} ${jugadores.length}`).toEqual({ falta: 0, bajado: 0 });
    await foto(page, `pequeno-${id}-${jugadores.length}`);
  }
  await abre(page, 'ajedrez', { contra_ente: false, uno: LARGOS[0], dos: 'Luis' });
  await page.waitForTimeout(600);
  const y = await alto();
  await mueve(page, 'f2', 'f3');
  expect(await alto()).toBe(y);
  await mueve(page, 'e7', 'e5');
  expect(await alto()).toBe(y);
  await foto(page, 'pequeno-ajedrez');
  await mueve(page, 'g2', 'g4');
  await mueve(page, 'd8', 'h4');
  await page.waitForTimeout(900);
  expect(await cabe('Otra partida')).toEqual({ falta: 0, bajado: 0 });
  await foto(page, 'pequeno-ajedrez-fin');
});

test('si la jugada llega de fuera, este móvil no juega el turno del ente al momento', async ({ page }) => {
  await abre(page, 'ajedrez');
  const { tocaTablero } = await import('../shared/inventos/tablero.js') as Dato;
  const t = tocaTablero('ajedrez', '', ['Tú', 'El ente'], 'Normal', { que: 'dice', valor: 'e4' }, () => 0.5).texto as string;
  // como llega lo de otro móvil: cambia el estado sin que nadie lo haya tocado aquí
  await page.evaluate((x) => {
    const c = window.__ente.inventosCtl as unknown as { a: { estado: { datos: Record<string, unknown> } }; pinta: () => void };
    c.a.estado = { ...c.a.estado, datos: { ...c.a.estado.datos, partida: x } };
    c.pinta();
  }, t);
  await page.waitForTimeout(2300);
  expect((await tablero(page)).texto).toBe(t);
  // si no lo hace nadie, al rato sí
  await leToca(page);
  expect((await tablero(page)).texto).not.toBe(t);
});

test('con «reducir movimiento» no se anima', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await abre(page, 'ajedrez');
  await mueve(page, 'e2', 'e4');
  expect(await page.evaluate(() => document.querySelector('.tab-fichas')!.getAnimations({ subtree: true }).length)).toBe(0);
  await leToca(page);
});

test('las demás herramientas no cargan nada de los tableros', async ({ page }) => {
  const pedido: string[] = [];
  page.on('request', (r) => pedido.push(r.url()));
  const { plantilla, viste } = await import('../server/almacen/index.js');
  const v = viste(plantilla('tres_en_raya') ?? plantilla('turnos_parchis')!) as Dato;
  await page.evaluate((t) => window.__ente.inventosCtl.abre(t), { id: 'x', nombre: 'X', icono: '', spec: v.spec, estado: estrena(compila(v.spec).invento!) } as never);
  await page.waitForTimeout(500);
  expect(pedido.filter((u) => /tablero|ajedrez|damas|parchis|oca/.test(u))).toEqual([]);
  await abre(page, 'juego_oca');
  expect(pedido.some((u) => /oca-/.test(u))).toBe(true);
  expect(pedido.some((u) => /ajedrez|damas/.test(u))).toBe(false);
});

test('por voz: jugadas, dado, quién va ganando y deshacer', async () => {
  process.env.DATABASE_URL = urlBD(`ente_prueba_${TEST_PORT}`);
  const db = (await import('../server/db.js')) as Dato;
  await db.abreBD();
  const inv = (await import('../server/inventos.js')) as Dato;
  const { plantilla, viste } = await import('../server/almacen/index.js');
  const bd = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
  const p = await persona();
  const saca = async (id: string, datos: object) => {
    const spec = (viste(plantilla(id)!, { datos } as Dato) as Dato).spec;
    const fila = (await bd.query('insert into inventos (persona_id, nombre, icono, resumen, spec, estado) values ($1, $2, $3, $4, $5, $6) returning id', [p.id, spec.nombre, '', '', JSON.stringify(spec), JSON.stringify({ datos: spec.datos, cronos: {} })])).rows[0].id as string;
    const ctx: Dato = { persona: { id: p.id, data: {}, ajustes: {}, nombre: 'Ana' }, client: null, signal: new AbortController().signal };
    const chat: Dato = {};
    const nota = (await inv.llega(ctx, chat, { id: fila })) as string;
    const usa = async (...pasos: Dato[]) => (await inv.inventa(ctx, chat, 'usar_herramienta', { pasos }, () => undefined)).result as string;
    return { nota, usa };
  };
  try {
    const a = await saca('ajedrez', {});
    expect(a.nota).toContain('Tablero: se juega con accion');
    expect(a.nota).not.toContain('partida =');
    let r = await a.usa({ hacer: 'accion', nombre: 'mueve el caballo a f3' });
    expect(r).toContain('caballo a f3');
    expect(r).toContain('juega solo, en la pantalla');
    expect(r).toContain('Van iguales en piezas');
    await expect(a.usa({ hacer: 'accion', nombre: 'mueve', valor: 'caballo a c6' })).rejects.toThrow(/le toca al ente/);
    r = await a.usa({ hacer: 'deshacer' });
    expect(r).toContain('Te toca');
    await expect(a.usa({ hacer: 'accion', nombre: 'mueve', valor: 'caballo a e4' })).rejects.toThrow(/Puede ir a/);
    r = await a.usa({ hacer: 'accion', nombre: 'mover', campos: { pieza: 'peón', casilla: 'e4' } });
    expect(r).toContain('peón a e4');
    // cambiar algo que no es la partida sigue valiendo
    r = await a.usa({ hacer: 'pon', nombre: 'nivel', valor: 'fácil' });
    expect(r).toContain('«Fácil»');
    const o = await saca('juego_oca', { jugadores: ['Ana', 'Luis'] });
    r = await o.usa({ hacer: 'accion', nombre: 'tira el dado' });
    expect(r).toMatch(/Ana: un \d/);
    expect(r).toMatch(/Va por delante Ana|está en la/);
    r = await o.usa({ hacer: 'accion', nombre: 'Tirar' });
    r = await o.usa({ hacer: 'accion', nombre: 'otra partida' });
    expect(r).toContain('Luis (azul) está en la salida');
    const x = await saca('parchis', { jugadores: ['Ana', 'Luis'] });
    await expect(x.usa({ hacer: 'accion', nombre: 'mueve la segunda ficha' })).rejects.toThrow(/tirar el dado/);
    r = await x.usa({ hacer: 'toca', nombre: 'dado' });
    expect(r).toMatch(/Ana: un \d/);
  } finally {
    await bd.end();
    await db.cierraBD();
  }
});
