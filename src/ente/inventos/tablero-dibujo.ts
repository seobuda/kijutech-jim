// Los dibujos de los tableros: el fondo de cada juego, sus fichas y dónde cae cada casilla (de 0 a 1, desde arriba a la izquierda).
import type { Casilla, VistaTablero } from '../../../shared/inventos/motor.js';
import { ESPECIAL, SEGUROS } from '../../../shared/inventos/juegos/casillas.js';

export type Juego = VistaTablero['juego'];
export const DE_CUADROS = new Set<Juego>(['ajedrez', 'damas']);
export const nombreCuadro = (c: number) => 'abcdefgh'[c & 7] + ((c >> 3) + 1);
export const COLOR = ['#ffd84d', '#6aa8ff', '#ff7a66', '#63d17f'];
/** Color de cada jugador de parchís u oca, por el nombre de su bando. */
export const tinta = (bando: string) => COLOR[['amarillo', 'azul', 'rojo', 'verde'].indexOf(bando)] ?? (bando === 'blancas' ? '#f4f0e8' : '#1b1f1e');

// ---------- piezas de ajedrez (dibujadas para el ente, en 45 × 45) ----------
const PIE = 'v4.5h-23v-4.5';
const PIEZAS: Record<string, { cuerpo: string; trazo?: string; cruz?: string; puntos?: [number, number, number][] }> = {
  P: { cuerpo: 'M22.5 9a5.800 5.800 0 0 1 3.700 10.300c2.500.900 3.800 2.200 4 4.200h-4c.500 5 2.300 8 6.800 11v4.500h-21V34.500c4.500-3 6.300-6 6.800-11h-4c.200-2 1.500-3.300 4-4.200A5.800 5.800 0 0 1 22.500 9z' },
  R: { cuerpo: `M11.500 8h5.500v3.800h3V8h5v3.800h3V8h5.500v8.500l-3.800 3.500.800 11.500 3.500 3${PIE}l3.500-3 .800-11.500-3.800-3.500z`, trazo: 'M15.300 20h14.400M14.500 31.500h16' },
  N: { cuerpo: 'M12.500 39v-4c0-7 8.300-8.500 9.500-15.500-2.700 2.700-5.800 2.700-7.200 5.300-.9 1.700-3 2-4.600.700-1.500-1.200-1.300-3.200-.200-4.900l5.200-8-.400-5.600 5 3.300c8.500.500 13.700 7.700 13.700 17.200 0 3.500-.700 5-.700 7.500v4z', trazo: 'M24.500 13.500c4 2.500 5.800 7 5.800 13', puntos: [[18, 15.700, 1.300]] },
  B: { cuerpo: `M22.500 5.500a2.700 2.700 0 0 1 1.900 4.600c4.800 3.200 7.100 7.200 7.100 11.200 0 3-1.300 5-3.500 6.500l1.200 5.200 4.800 1.500${PIE}l4.800-1.500 1.200-5.200c-2.200-1.500-3.500-3.500-3.500-6.500 0-4 2.300-8 7.100-11.200a2.700 2.700 0 0 1 1.900-4.600z`, trazo: 'M22.500 15v8M18.800 18.700h7.400M17 27.800h11' },
  Q: { cuerpo: `M8.500 13.500l7 8.500.500-11.500 6.500 10.500 6.500-10.500.500 11.500 7-8.500-4 18 1.500 3${PIE}l1.500-3z`, trazo: 'M12.800 31.500h19.400', puntos: [[8.500, 12, 2.100], [16, 9, 2.100], [29, 9, 2.100], [36.500, 12, 2.100]] },
  K: { cuerpo: `M22.500 14c2.600 0 4 1.700 4 3.800 3.500-2.800 10.500-2 10.500 4 0 4.500-3.600 6.200-4.600 9.700l1.600 3${PIE}l1.600-3c-1-3.500-4.600-5.200-4.600-9.700 0-6 7-6.800 10.500-4 0-2.100 1.400-3.800 4-3.800z`, trazo: 'M13 31.500h19', cruz: 'M22.500 4.500V14M18.500 8.500h8' },
};
const COLORES_PIEZA = [{ relleno: '#f6f2ea', borde: '#23201a' }, { relleno: '#171b1a', borde: '#dfe5e0' }];

export function dibujaFicha(juego: Juego, que: string, de: number, color: string, n?: number): string {
  if (juego === 'ajedrez') {
    const { cuerpo, trazo, cruz, puntos = [] } = PIEZAS[que];
    const { relleno, borde } = COLORES_PIEZA[de];
    return `<svg viewBox="0 0 45 45" aria-hidden="true"><g fill="${relleno}" stroke="${borde}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${cruz ? `<path d="${cruz}" stroke-width="5"/><path d="${cruz}" stroke="${relleno}" stroke-width="2.200"/>` : ''}<path d="${cuerpo}"/>${puntos.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"${que === 'N' ? ` fill="${borde}" stroke="none"` : ''}/>`).join('')}${trazo ? `<path d="${trazo}" fill="none"/>` : ''}</g></svg>`;
  }
  if (juego === 'damas') {
    const { relleno, borde } = COLORES_PIEZA[de];
    const corona = que === 'dama' ? `<path d="M13 28l-1.500-11 6 4.500 5-7.500 5 7.500 6-4.500L32 28z" fill="${de ? '#ffdca8' : '#8a5a12'}"/>` : `<circle cx="22.500" cy="22.500" r="11" fill="none" stroke="${borde}" stroke-width="1.200" opacity="0.55"/>`;
    return `<svg viewBox="0 0 45 45" aria-hidden="true"><circle cx="22.500" cy="22.500" r="17.500" fill="${relleno}" stroke="${borde}" stroke-width="1.800"/>${corona}</svg>`;
  }
  return `<svg viewBox="0 0 45 45" aria-hidden="true"><circle cx="22.500" cy="22.500" r="20" fill="${color}" stroke="#000" stroke-width="4"/>${n ? `<text x="22.500" y="31" text-anchor="middle" font-size="25" font-weight="700" fill="#000">${n}</text>` : '<circle cx="22.500" cy="22.500" r="9" fill="none" stroke="#000" stroke-width="2.500" opacity="0.5"/>'}</svg>`;
}

// ---------- parchís: 22 × 22, brazos de tres calles de dos de ancho ----------
type Caja = [x: number, y: number, w: number, h: number];
function cajaParchis(c: number): Caja {
  if (c <= 8) return [12, 22 - c, 2, 1];
  if (c <= 16) return [c + 5, 12, 1, 2];
  if (c === 17) return [21, 10, 1, 2];
  if (c <= 25) return [39 - c, 8, 1, 2];
  if (c <= 33) return [12, 33 - c, 2, 1];
  if (c === 34) return [10, 0, 2, 1];
  if (c <= 42) return [8, c - 35, 2, 1];
  if (c <= 50) return [50 - c, 8, 1, 2];
  if (c === 51) return [0, 10, 1, 2];
  if (c <= 59) return [c - 52, 12, 1, 2];
  if (c <= 67) return [8, c - 46, 2, 1];
  return [10, 21, 2, 1];
}
const pasillo = (color: number, k: number): Caja => [[10, 21 - k, 2, 1], [21 - k, 10, 1, 2], [10, k, 2, 1], [k, 10, 1, 2]][color] as Caja;
/** Esquina de cada casa. */
const CASA = [[14, 14], [14, 0], [0, 0], [0, 14]];
const HUECOS = [[2.600, 2.900], [5.400, 2.900], [2.600, 5.150], [5.400, 5.150]];
const SALIDAS: Record<number, number> = { 5: 0, 22: 1, 39: 2, 56: 3 };

function fondoParchis(): string {
  const r = ([x, y, w, h]: Caja, clase: string, nombre: string, estilo = '') => `<rect x="${x + 0.05}" y="${y + 0.05}" width="${w - 0.1}" height="${h - 0.1}" rx="0.180" class="${clase}" ${estilo} role="img" aria-label="${nombre}"/>`;
  let s = '';
  for (let c = 1; c <= 68; c++) {
    const caja = cajaParchis(c);
    const sal = SALIDAS[c];
    s += r(caja, 'pa-c', `Casilla ${c}${sal !== undefined ? `, salida del ${['amarillo', 'azul', 'rojo', 'verde'][sal]}` : SEGUROS.has(c) ? ', seguro' : ''}`, sal !== undefined ? `style="fill:${COLOR[sal]};fill-opacity:.62"` : '');
    if (SEGUROS.has(c)) s += `<circle cx="${caja[0] + caja[2] / 2}" cy="${caja[1] + caja[3] / 2}" r="0.340" class="pa-s"/>`;
  }
  for (let q = 0; q < 4; q++) {
    for (let k = 1; k <= 7; k++) s += r(pasillo(q, k), 'pa-p', `Pasillo ${['amarillo', 'azul', 'rojo', 'verde'][q]}, ${k} de 7`, `style="fill:${COLOR[q]}"`);
    s += `<rect x="${CASA[q][0] + 0.25}" y="${CASA[q][1] + 0.25}" width="7.500" height="7.500" rx="1.100" class="pa-casa" style="stroke:${COLOR[q]};fill:${COLOR[q]}"/>`;
    for (const [x, y] of HUECOS) s += `<circle cx="${CASA[q][0] + x}" cy="${CASA[q][1] + y}" r="1" class="pa-h" style="stroke:${COLOR[q]}"/>`;
  }
  const meta = ['8.200,14 13.800,14 11,11.200', '14,8.200 14,13.800 11.200,11', '8.200,8 13.800,8 11,10.800', '8,8.200 8,13.800 10.800,11'];
  meta.forEach((p, q) => (s += `<polygon points="${p}" class="pa-m" style="fill:${COLOR[q]}"/>`));
  return `<svg viewBox="0 0 22 22" class="tab-fondo">${s}</svg>`;
}
/** Centro de una casilla del parchís y cuánto se separan dos fichas en ella. */
function sitioParchis(c: string, k: number, de: number): [number, number, number] {
  const q = Number(c[1]);
  if (c[0] === 'h') return [(CASA[q][0] + HUECOS[k][0]) / 22, (CASA[q][1] + HUECOS[k][1]) / 22, 1.7];
  if (c[0] === 'm') {
    const l = (k - (de - 1) / 2) * 0.95;
    const [x, y] = [[11 + l, 13.300], [13.300, 11 + l], [11 + l, 8.700], [8.700, 11 + l]][q];
    return [x / 22, y / 22, 0.95];
  }
  const [x, y, w, h] = c[0] === 'p' ? pasillo(q, Number(c.slice(3))) : cajaParchis(Number(c.slice(1)));
  const s = de > 1 ? k - 0.5 : 0;
  return [(x + w / 2 + (w > h ? s : 0)) / 22, (y + h / 2 + (h > w ? s : 0)) / 22, de > 1 ? 1.05 : 1.2];
}

// ---------- la oca: una espiral de 8 × 8 que empieza abajo a la izquierda ----------
const ESPIRAL: [number, number][] = (() => {
  const out: [number, number][] = [];
  let [x, y, dx, dy] = [0, 7, 1, 0];
  const hecha = new Set<string>();
  while (out.length < 64) {
    out.push([x, y]);
    hecha.add(`${x},${y}`);
    const [a, b] = [x + dx, y + dy];
    if (a < 0 || a > 7 || b < 0 || b > 7 || hecha.has(`${a},${b}`)) [dx, dy] = [dy, -dx];
    x += dx;
    y += dy;
  }
  return out;
})();
const TINTE: Record<string, string> = { oca: '#46d9bc', puente: '#8ab8ff', dados: '#8ab8ff', posada: '#ffdca8', pozo: '#ffb199', laberinto: '#ffb199', cárcel: '#ffb199', calavera: '#ffb199', meta: '#ffd84d' };
function fondoOca(): string {
  const camino = ESPIRAL.map(([x, y]) => `${x + 0.5},${y + 0.5}`).join(' ');
  let s = `<polyline points="${camino}" class="oc-c"/>`;
  ESPIRAL.forEach(([x, y], c) => {
    const [dibujo, nombre] = ESPECIAL[c] ?? ['', ''];
    const t = TINTE[nombre];
    s += `<g role="img" aria-label="${c ? `Casilla ${c}${nombre ? `, ${nombre}` : ''}` : 'Salida'}"><rect x="${x + 0.05}" y="${y + 0.05}" width="0.900" height="0.900" rx="0.160" class="oc-k" ${t ? `style="fill:${t};fill-opacity:.24"` : ''}/>`;
    if (dibujo) s += `<text x="${x + 0.5}" y="${y + 0.72}" text-anchor="middle" font-size="0.460">${dibujo}</text>`;
    s += c ? `<text x="${dibujo ? x + 0.13 : x + 0.5}" y="${dibujo ? y + 0.32 : y + 0.62}" ${dibujo ? '' : 'text-anchor="middle"'} class="oc-n" font-size="${dibujo ? 0.25 : 0.34}">${c}</text></g>` : `<text x="${x + 0.5}" y="${y + 0.6}" text-anchor="middle" class="oc-n" font-size="0.240">Salida</text></g>`;
  });
  return `<svg viewBox="0 0 8 8" class="tab-fondo">${s}</svg>`;
}

// ---------- ajedrez y damas ----------
function fondoCuadros(girado: boolean): string {
  let s = '';
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) s += `<rect x="${x}" y="${y}" width="1.010" height="1.010" class="${(x + y) % 2 ? 'cu-o' : 'cu-c'}"/>`;
  for (let i = 0; i < 8; i++) {
    const k = girado ? 7 - i : i;
    s += `<text x="${i + 0.9}" y="7.930" text-anchor="end" font-size="0.210" class="${(i + 7) % 2 ? 'cu-tc' : 'cu-to'}">${'abcdefgh'[k]}</text><text x="0.070" y="${i + 0.27}" font-size="0.210" class="${i % 2 ? 'cu-tc' : 'cu-to'}">${8 - k}</text>`;
  }
  return `<svg viewBox="0 0 8 8" class="tab-fondo" aria-hidden="true">${s}</svg>`;
}

export const fondo = (juego: Juego, girado: boolean) => (juego === 'parchis' ? fondoParchis() : juego === 'oca' ? fondoOca() : fondoCuadros(girado));
/** Centro (0 a 1) y tamaño (1: el normal del juego) de la ficha `k` de las `de` que hay en una casilla. */
export function sitioDe(juego: Juego, c: Casilla, k = 0, de = 1, girado = false): [number, number, number] {
  if (juego === 'parchis') return sitioParchis(String(c), k, de);
  const n = Number(c);
  if (juego === 'oca') {
    const [x, y] = ESPIRAL[n];
    const s = de > 1 ? 0.2 : 0;
    return [(x + 0.5 + (k % 2 ? s : -s)) / 8, (y + 0.5 + (de > 2 ? (k > 1 ? s : -s) : 0)) / 8, de > 1 ? 0.78 : 1];
  }
  const [x, y] = [n & 7, 7 - (n >> 3)];
  return [((girado ? 7 - x : x) + 0.5) / 8, ((girado ? 7 - y : y) + 0.5) / 8, 1];
}
/** Lado de una ficha normal, en partes del tablero. */
export const LADO: Record<Juego, number> = { ajedrez: 0.117, damas: 0.122, parchis: 1 / 22, oca: 0.066 };
