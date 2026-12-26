// La nube de puntos de la que está hecha cualquier forma 3D: posición, normal, peso, tinte, tipo y color.
// Unidades: 1 = 100 px de pantalla; la y crece hacia arriba.

import type { Din } from './inventos/cuerpos';

export const F = 10; // px py pz nx ny nz peso tinte tipo color
/** Comportamiento de cada punto en el shader. En `orbita` y `aro` la normal lleva radio, fase y
 *  velocidad de la órbita (un tinte negativo es luz propia), y la posición es la del punto respecto a su planeta. */
export const TIPO = { normal: 0, cae: 2, polvo: 3, onda: 4, nudo: 5, arriba: 6, abajo: 7, anillo: 8, anillo2: 9, orbita: 10, aro: 11, espiral: 12, brazo: 13, plato: 14, carga: 15, monton: 16, lleno: 17, nivel: 18, dado: 19 } as const;
/** inclinación con la que se ve el dado, para enseñar también la cara de arriba (rad) */
export const PICADO = 0.5;
/** inclinación del plano de las órbitas (rad): abierto, para que ningún planeta tape al del centro */
export const PLANO = 0.92;

export type Rgb = readonly [number, number, number];

// azar con semilla: la misma forma sale siempre igual
let sd = 7;
export const siembra = (n: number) => {
  sd = n;
};
export const rnd = () => {
  sd = (sd * 16807) % 2147483647;
  return sd / 2147483647;
};
export const TAU = Math.PI * 2;

/** Color (0..1) y cuánto manda sobre el del ente, en un solo número: 6 bits por canal. 0 = sin color. */
export function empaca([r, g, b]: Rgb, cuanto = 1): number {
  const q = (v: number) => Math.round(Math.max(0, Math.min(1, v)) * 63);
  return ((q(r) * 64 + q(g)) * 64 + q(b)) * 64 + q(cuanto);
}
const canal = (v: number, i: number) => (Math.floor(v / 64 ** i) % 64) / 63;
/** Mezcla dos colores empaquetados (el que no tiene color no ensucia al otro). */
export function mezclaColor(a: number, b: number, m: number): number {
  const [pa, pb] = [canal(a, 0) * (1 - m), canal(b, 0) * m];
  const p = pa + pb;
  if (p < 0.008) return 0;
  const c = (i: number) => (canal(a, i) * pa + canal(b, i) * pb) / p;
  return empaca([c(3), c(2), c(1)], p);
}

export function deHex(hex: string): Rgb {
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
export const mezcla = (a: Rgb, b: Rgb, m: number): Rgb => [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m, a[2] + (b[2] - a[2]) * m];

/** Pasa un color de pintura a color de luz: más vivo, y lo oscuro sube (sobre negro no se vería). */
export function luzDe([r, g, b]: Rgb): Rgb {
  const l = 0.299 * r + 0.587 * g + 0.114 * b;
  const viva = [r, g, b].map((v) => Math.max(0, Math.min(1, l + (v - l) * 1.08)));
  const max = Math.max(...viva);
  if (max < 0.03) return [0.3, 0.3, 0.3];
  const k = (0.34 + 0.66 * max) / max;
  return [viva[0] * k, viva[1] * k, viva[2] * k];
}

export class Nube {
  datos: Float32Array;
  i = 0;
  constructor(readonly n: number) {
    this.datos = new Float32Array(n * F);
  }
  get llena() {
    return this.i >= this.n;
  }
  pon(x: number, y: number, z: number, nx: number, ny: number, nz: number, peso = 1, tinte = 0, tipo = 0, color = 0) {
    if (this.i >= this.n) return;
    this.datos.set([x, y, z, nx, ny, nz, peso, tinte, tipo, color], this.i++ * F);
  }
  /** Si faltan puntos, repite los que hay. */
  completa() {
    const hay = this.i;
    if (!hay) return this;
    for (let k = hay; k < this.n; k++) this.datos.copyWithin(k * F, (k % hay) * F, ((k % hay) + 1) * F);
    this.i = this.n;
    return this;
  }
}

const gira2 = (x: number, y: number, a: number) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
/** Puntos de las herramientas (balanza, montones, medidor, dado): igual que `situa` en el shader. El séptimo es su peso (0..1). */
function situaInvento(d: Float32Array, o: number, q: Din): [number, number, number, number, number, number, number] {
  const k = d[o + 8];
  let [x, y, z, nx, ny, nz] = d.subarray(o, o + 6);
  let vis = 1;
  if (k === TIPO.brazo) {
    [x, y] = gira2(x, y - q.eje, q.ang);
    y += q.eje;
    [nx, ny] = gira2(nx, ny, q.ang);
  } else if (k === TIPO.plato || k === TIPO.carga) {
    const l = x < 0 ? -1 : 1;
    if (k === TIPO.carga) {
      const c = l < 0 ? q.cargaI : q.cargaD;
      x = l * q.largo + (x - l * q.largo) * c;
      y = q.plato + (y - q.plato) * c;
      z *= c;
      vis = Math.min(1, c * 10);
    }
    x += l * q.largo * (Math.cos(q.ang) - 1);
    y += l * q.largo * Math.sin(q.ang);
  } else if (k === TIPO.monton) {
    const h = q.montones[Math.round(d[o + 7])] ?? 0;
    y = q.suelo + (y <= 1 ? y * h : h + y - 1);
    if (d[o + 1] <= 1) vis = Math.min(1, h * 6);
  } else if (k === TIPO.lleno) vis = d[o + 7] < q.nivel * 1.08 - 0.04 ? 1 : 0;
  else if (k === TIPO.nivel) {
    const h = q.nivel * 1.86 - 0.93;
    const r = Math.sqrt(Math.max(0, 1 - h * h));
    [x, y, z] = [x * q.vaso[0] * r * 0.93, h * q.vaso[1] - z * r * q.vaso[1] * 0.17, z * q.vaso[0] * r * 0.93];
    vis = q.nivel > 0.01 ? 1 : 0;
  } else if (k === TIPO.dado) {
    for (const [a, b, g] of [[1, 2, q.rueda[0]], [0, 1, q.rueda[1]], [1, 2, PICADO]]) {
      const p = [x, y, z];
      const m = [nx, ny, nz];
      [p[a], p[b]] = gira2(p[a], p[b], g);
      [m[a], m[b]] = gira2(m[a], m[b], g);
      [x, y, z] = p;
      [nx, ny, nz] = m;
    }
  }
  return [x, y, z, nx, ny, nz, vis];
}

/** Dónde está ahora un punto que se mueve por su cuenta: lo mismo que hace el shader (`situa`), para cortar un cambio a medias. */
export function situa(d: Float32Array, o: number, ot: number, din: Din): number[] | null {
  const k = d[o + 8];
  if (k < TIPO.orbita) return null;
  if (k >= TIPO.brazo) return situaInvento(d, o, din);
  const gira = (x: number, z: number, a: number) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  const incl = (x: number, y: number, z: number) => [x, y * Math.cos(PLANO) - z * Math.sin(PLANO), y * Math.sin(PLANO) + z * Math.cos(PLANO)] as const;
  let [x, y, z] = [d[o], d[o + 1], d[o + 2]];
  if (k === TIPO.espiral) {
    [x, z] = gira(x, z, ot * 0.12);
    return [...incl(x, y, z), 0, 0, 1];
  }
  if (k === TIPO.orbita) [x, z] = gira(x, z, ot * 0.6);
  const l = Math.hypot(x, y, z) || 1;
  const n = k === TIPO.aro ? ([0, 0.5, 0.87] as const) : incl(x / l, y / l, z / l);
  const a = d[o + 4] + ot * d[o + 5];
  return [...incl(x + Math.cos(a) * d[o + 3], y, z + Math.sin(a) * d[o + 3]), ...n];
}
