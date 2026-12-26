// Formas del cuerpo en 3D: nubes de puntos con posición, normal (para la luz), peso, tinte y tipo.
// Unidades: 1 = 100 px de pantalla; la y crece hacia arriba. Los ojos van en px y la y hacia abajo,
// como en shapes.ts, porque los dibuja la capa 2D.
import { escena } from './escenas';
import { deHex, empaca, luzDe, Nube, rnd, siembra, TAU, TIPO, type Rgb } from './nube';
import { formaInvento } from './inventos/formas';
import { medidas } from './inventos/cuerpos';
import type { Rejilla, Shape } from './shapes';

export type EstadoForma = 'calma' | 'escucha' | 'piensa' | 'busca';

export interface Forma3D {
  datos: Float32Array;
  n: number;
  ojos: { x: number; y: number; z: number; scale: number };
  /** cuánto gira con el móvil y con su balanceo (0 = quieta) */
  giro: number;
  /** tamaño del glifo en px */
  pt: number;
}

interface Elipsoide {
  c: [number, number, number];
  r: [number, number, number];
  /** giro en el plano de la pantalla, peso y densidad */
  g?: number;
  w?: number;
  d?: number;
  /** color propio (sin él, el del ente) */
  color?: string;
}

/** Superficie de una unión de elipsoides (sin los puntos que quedan dentro de otro). */
export function elipsoides(L: Elipsoide[], n: number, k: number): Nube {
  const nube = new Nube(n);
  const area = L.map((e) => ((((e.r[0] * e.r[1]) ** 1.6 + (e.r[0] * e.r[2]) ** 1.6 + (e.r[1] * e.r[2]) ** 1.6) / 3) ** (1 / 1.6)) * (e.d ?? 1));
  const color = L.map((e) => (e.color ? empaca(luzDe(deHex(e.color))) : 0));
  const total = area.reduce((a, b) => a + b, 0);
  const dentro = (x: number, y: number, z: number, e: Elipsoide) => {
    let qx = x - e.c[0];
    let qy = y - e.c[1];
    if (e.g) {
      const c = Math.cos(-e.g);
      const s = Math.sin(-e.g);
      [qx, qy] = [qx * c - qy * s, qx * s + qy * c];
    }
    return (qx / e.r[0]) ** 2 + (qy / e.r[1]) ** 2 + ((z - e.c[2]) / e.r[2]) ** 2 < 0.97;
  };
  for (let guard = 0; !nube.llena && guard < n * 12; guard++) {
    let q = rnd() * total;
    let i = 0;
    while (q > area[i] && i < L.length - 1) q -= area[i++];
    const e = L[i];
    const uz = rnd() * 2 - 1;
    const a = rnd() * TAU;
    const ur = Math.sqrt(1 - uz * uz);
    const u = [ur * Math.cos(a), ur * Math.sin(a), uz];
    let [x, y] = [u[0] * e.r[0], u[1] * e.r[1]];
    const z = u[2] * e.r[2] + e.c[2];
    let [nx, ny] = [u[0] / e.r[0], u[1] / e.r[1]];
    const nz = u[2] / e.r[2];
    const l = Math.hypot(nx, ny, nz);
    if (e.g) {
      const c = Math.cos(e.g);
      const s = Math.sin(e.g);
      [x, y] = [x * c - y * s, x * s + y * c];
      [nx, ny] = [nx * c - ny * s, nx * s + ny * c];
    }
    x += e.c[0];
    y += e.c[1];
    if (L.some((o, j) => j !== i && dentro(x, y, z, o))) continue;
    nube.pon(x * k, y * k, z * k, nx / l, ny / l, nz / l, e.w ?? 1, 0, TIPO.normal, color[i]);
  }
  return nube.completa();
}

function escucha(n: number, k: number) {
  const nube = new Nube(n);
  while (!nube.llena) {
    const an = Math.floor(rnd() * 9);
    const r = 0.42 + an * 0.095 + (rnd() - 0.5) * 0.05;
    const a = rnd() * TAU;
    nube.pon(Math.cos(a) * r * k, Math.sin(a) * r * k, (r - 0.8) * 0.75 * k, -Math.cos(a) * 0.45, -Math.sin(a) * 0.45, 0.78, r < 0.6 ? 1.15 : 0.55, 0, TIPO.onda);
  }
  return nube;
}

function nudo(n: number, k: number) {
  const nube = new Nube(n);
  const c = (t: number) => {
    const r = 0.68 + 0.27 * Math.cos(3 * t);
    return [r * Math.cos(2 * t), r * Math.sin(2 * t), 0.36 * Math.sin(3 * t)];
  };
  while (!nube.llena) {
    const t = rnd() * TAU;
    const a = c(t);
    const b = c(t + 0.01);
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(d[0], d[1], d[2]);
    const lu = Math.hypot(d[0], d[1]) || 1;
    const u = [-d[1] / lu, d[0] / lu, 0];
    const v = [(d[1] * u[2] - d[2] * u[1]) / l, (d[2] * u[0] - d[0] * u[2]) / l, (d[0] * u[1] - d[1] * u[0]) / l];
    const h = rnd() * TAU;
    const m = [0, 1, 2].map((i) => u[i] * Math.cos(h) + v[i] * Math.sin(h));
    nube.pon((a[0] + m[0] * 0.17) * k, (a[1] + m[1] * 0.17) * k, (a[2] + m[2] * 0.17) * k, m[0], m[1], m[2], 1, 0, TIPO.nudo);
  }
  return nube;
}

/** Un núcleo con ojos y dos anillos que giran a su alrededor: está trabajando. */
export function busca(n: number, k: number) {
  const nube = new Nube(n);
  const nucleo = elipsoides([{ c: [0, 0, 0], r: [0.62, 0.62, 0.62] }], Math.round(n * 0.6), k);
  nube.datos.set(nucleo.datos);
  nube.i = nucleo.n;
  while (!nube.llena) {
    const dos = rnd() < 0.45;
    const a = rnd() * TAU;
    const h = rnd() * TAU;
    const r = (dos ? 1.12 : 0.92) + Math.cos(h) * 0.035;
    const hueco = Math.sin(a * 3) > 0.5 ? 0.15 : 1.15;
    nube.pon(Math.cos(a) * r * k, Math.sin(h) * 0.035 * k, Math.sin(a) * r * k, Math.cos(a) * 0.4, 0.8, Math.sin(a) * 0.4, hueco, 0, dos ? TIPO.anillo2 : TIPO.anillo);
  }
  return nube;
}

/** Reloj de arena: la de arriba baja y la de abajo sube con el tiempo que queda (uniforme `frac`). */
export function arena(n: number, k: number) {
  const nube = new Nube(n);
  const R = (y: number) => 0.07 + 0.66 * Math.sin(Math.min(1, Math.abs(y) / 1.02) * 2.05) ** 1.25;
  while (!nube.llena) {
    const q = rnd();
    const a = rnd() * TAU;
    const [ca, sa] = [Math.cos(a), Math.sin(a)];
    if (q < 0.2) {
      const y = (rnd() * 2 - 1) * 1.05;
      const r = R(y);
      nube.pon(ca * r * k, y * k, sa * r * k, ca, -0.25 * Math.sign(y), sa, 0.34);
    } else if (q < 0.62) {
      // arena de arriba: maciza, para que siempre tenga superficie al bajar; en el tinte va su altura (0..1)
      const u = rnd() ** 0.75;
      const y = 0.05 + u * 0.68;
      const lleno = rnd() < 0.55 ? 1 : Math.sqrt(rnd());
      const r = R(y) * 0.92 * lleno;
      nube.pon(ca * r * k, y * k, sa * r * k, ca * lleno, 0.5, sa * lleno, 1, u, TIPO.arriba);
    } else if (q < 0.66) {
      nube.pon((rnd() - 0.5) * 0.05 * k, 0, (rnd() - 0.5) * 0.05 * k, 0, 0, 1, 1.2, 0.5, TIPO.cae);
    } else {
      const u = rnd() ** 1.15;
      const y = -1.0 + u * 0.6;
      const lleno = rnd() < 0.55 ? 1 : Math.sqrt(rnd());
      const r = R(y) * 0.92 * lleno;
      nube.pon(ca * r * k, y * k, sa * r * k, ca * 0.8 * lleno, 0.6, sa * 0.8 * lleno, 1, u, TIPO.abajo);
    }
  }
  return nube;
}

/** El ente se vuelve el marco de lo que enseña (semianchos W y H), con los ojos en lo alto. */
function marco(n: number, W: number, H: number) {
  const nube = new Nube(n);
  const g = 0.085;
  const L = 4 * (W + H);
  while (!nube.llena) {
    // más puntos en el centro del lado de arriba, donde se abomba para llevar los ojos
    let s = rnd() < 0.18 ? W + (rnd() - 0.5) * 1.1 : rnd() * L;
    let x: number, y: number;
    let vertical = false;
    if (s < 2 * W) [x, y] = [-W + s, H];
    else if ((s -= 2 * W) < 2 * H) [x, y, vertical] = [W, H - s, true];
    else if ((s -= 2 * H) < 2 * W) [x, y] = [W - s, -H];
    else [x, y, vertical] = [-W, -H + (s - 2 * W), true];
    const h = rnd() * TAU;
    const alto = y > H - 0.01 && Math.abs(x) < 0.55;
    const e = alto ? 1 + 2.6 * Math.cos((x / 0.55) * (Math.PI / 2)) : 1;
    const sube = alto ? g * (e - 1) * 0.75 : 0;
    const m = vertical ? [Math.cos(h), 0, Math.sin(h)] : [0, Math.cos(h), Math.sin(h)];
    nube.pon(x + m[0] * g, y + sube + m[1] * g * e, m[2] * g * e, m[0], m[1], m[2]);
  }
  return nube;
}

/** Distancia al borde (px de muestreo) de cada píxel de la silueta: dos pasadas. */
function distancias(m: Rejilla) {
  const { res } = m;
  const d = new Float32Array(res * res);
  const v = (x: number, y: number) => (x < 0 || y < 0 || x >= res || y >= res ? 0 : d[y * res + x]);
  let max = 1;
  for (let y = 0; y < res; y++)
    for (let x = 0; x < res; x++) d[y * res + x] = m.lleno[y * res + x] ? Math.min(v(x - 1, y) + 1, v(x, y - 1) + 1, v(x - 1, y - 1) + 1.41, v(x + 1, y - 1) + 1.41) : 0;
  for (let y = res - 1; y >= 0; y--)
    for (let x = res - 1; x >= 0; x--) {
      const i = y * res + x;
      if (!m.lleno[i]) continue;
      d[i] = Math.min(d[i], v(x + 1, y) + 1, v(x, y + 1) + 1, v(x + 1, y + 1) + 1.41, v(x - 1, y + 1) + 1.41);
      if (d[i] > max) max = d[i];
    }
  return { d, max };
}

/** Una silueta plana (emoji, texto, dibujo) convertida en volumen: se abomba según la distancia al
 *  borde y cada punto se queda con el color del original, hecho luz. `tono` lo tiñe todo de un color.
 *  En los dibujos lo blanco no tiene color propio: es del color del ente, como los textos. */
export function relieve(m: Rejilla, n: number, k: number, tipo: 'figura' | 'dibujo' | 'texto', tono?: string): { nube: Nube; fondo: number } {
  const { res, f } = m;
  const hinchado = tipo === 'figura';
  const fijo = tono ? deHex(tono) : null;
  const colorDe = (i: number) => {
    if (tipo === 'texto') return 0;
    const c: Rgb = [m.rgb[i * 3] / 255, m.rgb[i * 3 + 1] / 255, m.rgb[i * 3 + 2] / 255];
    if (fijo) return empaca(luzDe([fijo[0] * (0.35 + 0.65 * m.luz[i]), fijo[1] * (0.35 + 0.65 * m.luz[i]), fijo[2] * (0.35 + 0.65 * m.luz[i])]));
    const viveza = Math.max(...c) - Math.min(...c);
    return empaca(luzDe(c), tipo === 'dibujo' ? Math.min(1, viveza * 4) : 1);
  };
  const { d, max } = distancias(m);
  const dentro: number[] = [];
  let l0 = 1;
  let l1 = 0;
  for (let i = 0; i < res * res; i++)
    if (m.lleno[i]) {
      dentro.push(i);
      l0 = Math.min(l0, m.luz[i]);
      l1 = Math.max(l1, m.luz[i]);
    }
  const H = hinchado ? Math.min(0.85 * max * f, 64) / 100 : 0.07;
  const alto = (x: number, y: number) => {
    const q = x < 0 || y < 0 || x >= res || y >= res ? 0 : d[y * res + x];
    if (!hinchado) return H * Math.min(1, q / 3);
    const u = 1 - q / max;
    return H * Math.sqrt(Math.max(0, 1 - u * u));
  };
  const nube = new Nube(n);
  const paso = (2 * f) / 100; // distancia entre las dos muestras de la pendiente
  while (!nube.llena && dentro.length) {
    const i = dentro[Math.floor(rnd() * dentro.length)];
    const gx = i % res;
    const gy = Math.floor(i / res);
    const z = alto(gx, gy);
    let nx = -(alto(gx + 1, gy) - alto(gx - 1, gy)) / paso;
    let ny = (alto(gx, gy + 1) - alto(gx, gy - 1)) / paso;
    const l = Math.hypot(nx, ny, 1);
    nx /= l;
    ny /= l;
    const cara = rnd() < 0.8 ? 1 : -0.7;
    const luz = l1 - l0 > 0.12 ? 0.4 + 0.75 * ((m.luz[i] - l0) / (l1 - l0)) : 1.05;
    const o = m.sitios[Math.floor(rnd() * m.sitios.length)];
    const px = ((gx + rnd() - 0.5 - m.cx) * f + o.x) / 100;
    const py = -((gy + rnd() - 0.5 - m.cy) * f + o.y) / 100;
    nube.pon(px * k, py * k, z * cara * k, nx, ny, Math.sign(cara) / l, hinchado ? luz : 1.25, 0, TIPO.normal, colorDe(i));
  }
  return { nube: nube.completa(), fondo: H * 100 };
}

const esferaCache = new Map<number, Nube>();
/** Esfera de radio 1 (100 px) para los entes ayudantes. */
export function esfera(n: number): Float32Array {
  let e = esferaCache.get(n);
  if (!e) {
    siembra(11);
    e = elipsoides([{ c: [0, 0, 0], r: [1, 1, 1] }], n, 1);
    esferaCache.set(n, e);
  }
  return e.datos;
}
/** Figura de un ayudante o actor: la silueta con volumen, escalada a radio 1. */
export function figura(m: Rejilla, n: number): Float32Array {
  siembra(13);
  return relieve(m, n, 100 / ((Math.max(m.x1 - m.x0, m.y1 - m.y0) / 2) * m.f), 'figura').nube.datos;
}

const PERRO: Elipsoide[] = [
  { c: [0, 0.14, 0], r: [0.76, 0.7, 0.66], color: '#e2a45c' },
  { c: [0, -0.34, 0.42], r: [0.44, 0.36, 0.44], d: 1.5, color: '#ffe6c4' },
  { c: [0, -0.16, 0.84], r: [0.19, 0.13, 0.1], w: 0.05, d: 1.5, color: '#3a2a22' },
  { c: [-0.8, -0.06, 0.02], r: [0.23, 0.66, 0.26], g: -0.2, w: 0.85, d: 1.2, color: '#9a5426' },
  { c: [0.8, -0.06, 0.02], r: [0.23, 0.66, 0.26], g: 0.2, w: 0.85, d: 1.2, color: '#9a5426' },
];

/** Forma 3D que corresponde a la forma del ente y, si es él mismo, a lo que está haciendo. */
export function forma3d(shape: Shape, estado: EstadoForma, n: number): Forma3D {
  siembra(7);
  const R = shape.radius;
  const k = R / 100;
  const sale = (nube: Nube, ojos: Forma3D['ojos'], giro: number, pt: number): Forma3D => ({ datos: nube.datos, n, ojos, giro, pt });
  const pt = Math.max(5, R * 0.043 * 1.6);
  switch (shape.spec.kind) {
    case 'orbe':
      if (estado === 'escucha') return sale(escucha(n, k), { x: 0, y: 0, z: 10, scale: 1.1 }, 0.8, pt);
      if (estado === 'piensa') return sale(nudo(n, k), { x: 0, y: -2, z: R * 0.35, scale: 0.95 }, 0.5, pt);
      if (estado === 'busca') return sale(busca(n, k), { x: 0, y: -R * 0.06, z: R * 0.6, scale: 0.85 }, 0.6, pt);
      return sale(elipsoides([{ c: [0, 0, 0], r: [1, 1, 1] }], n, k), { x: 0, y: -R * 0.12, z: R * 0.94, scale: 1.1 }, 1, pt);
    case 'buscando':
      return sale(busca(n, k), { x: 0, y: -R * 0.06, z: R * 0.6, scale: 0.8 }, 0.6, pt);
    case 'lista':
    case 'corro':
    case 'mapa':
      return sale(elipsoides([{ c: [0, 0, 0], r: [1, 1, 1] }], n, k), { ...shape.eyes, z: R * 0.94 }, 0.8, Math.max(4.6, R * 0.085));
    case 'reloj':
      return sale(arena(n, k), { x: 0, y: -R * 0.42, z: R * 0.62, scale: 0.85 }, 0.35, pt);
    case 'marco':
      return sale(marco(n, shape.spec.w / 200, shape.spec.h / 200), { x: 0, y: -shape.spec.h / 2 - 10, z: 26, scale: 0.72 }, 0, 6.6);
    case 'invento': {
      const m = medidas(shape.spec.cuerpo, shape.spec.w, shape.spec.caja);
      Object.assign(m.ojos, shape.eyes);
      return formaInvento(shape.spec.cuerpo, m, n, shape.rejilla);
    }
    case 'escena': {
      const { nube, centro } = escena(shape.spec.escena, n, k);
      return sale(nube, { ...shape.eyes, z: centro * 94 }, 0.45, 5.4);
    }
    case 'emoji':
      if (/^🐶|^🐕/u.test(shape.spec.emoji)) {
        const tono = shape.spec.color;
        return sale(elipsoides(tono ? PERRO.map((e) => ({ ...e, color: tono })) : PERRO, n, k), { x: 0, y: -R * 0.2, z: R * 0.74, scale: 1 }, 1, pt);
      }
      break;
  }
  if (!shape.rejilla) return sale(elipsoides([{ c: [0, 0, 0], r: [1, 1, 1] }], n, k), { ...shape.eyes, z: R * 0.94 }, 1, pt);
  const hinchado = shape.spec.kind === 'emoji' || shape.spec.kind === 'objetos';
  const { nube, fondo } = relieve(shape.rejilla, n, 1, hinchado ? 'figura' : shape.spec.kind === 'dibujo' ? 'dibujo' : 'texto', shape.spec.kind === 'emoji' ? shape.spec.color : undefined);
  // en las figuras los ojos van sobre la superficie; en textos y dibujos, encima
  return sale(nube, { ...shape.eyes, z: shape.spec.kind === 'emoji' ? fondo + 4 : 8 }, hinchado ? 0.85 : 0.45, hinchado ? Math.max(5.4, R * 0.05) : 6);
}
