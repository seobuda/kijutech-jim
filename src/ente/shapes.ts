// Formas del ente: cada forma es una nube de puntos (coordenadas locales en px CSS, centradas)
// con un brillo por punto y el sitio donde van los ojos. Las formas "de dibujo" (emoji, texto)
// se obtienen pintándolas en un lienzo oculto y muestreando sus píxeles.

import { reparte, type EscenaOrbital } from './escenas';
import { enLineas, medidas, type Caja, type CuerpoInvento } from './inventos/cuerpos';

export interface ShapePoint {
  x: number;
  y: number;
  /** brillo 0..1 */
  b: number;
  /** ángulo (rad) y radio normalizado respecto al centro: para deformaciones y relojes */
  a: number;
  r: number;
}

export type ShapeSpec =
  | { kind: 'orbe' }
  /** `color` (#rrggbb) solo si piden uno concreto: si no, los suyos */
  | { kind: 'emoji'; emoji: string; color?: string }
  /** un centro y cuerpos que giran a su alrededor */
  | { kind: 'escena'; escena: EscenaOrbital }
  | { kind: 'texto'; texto: string }
  | { kind: 'objetos'; emoji: string; cantidad: number }
  | { kind: 'reloj' }
  | { kind: 'lista' }
  | { kind: 'buscando' }
  | { kind: 'dibujo'; svg: string }
  /** pequeño y arriba, con sus ayudantes (o actores) debajo */
  | { kind: 'corro' }
  /** pequeño y arriba, con los temas de «vamos a pensar» debajo */
  | { kind: 'mapa' }
  /** el cuerpo de la herramienta abierta, en su hueco (px del escenario; `w`, su ancho) */
  | { kind: 'invento'; cuerpo: CuerpoInvento; caja: Caja; w: number }
  /** el marco de lo que enseña: rectángulo en px del escenario */
  | { kind: 'marco'; x: number; y: number; w: number; h: number };

/** Silueta muestreada (para darle volumen en 3D): qué píxeles ocupa, su luz y su color. */
export interface Rejilla {
  res: number;
  lleno: Uint8Array;
  luz: Float32Array;
  rgb: Uint8Array;
  /** px de pantalla por px de muestreo, centro y caja */
  f: number;
  cx: number;
  cy: number;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** dónde se repite (px de pantalla) */
  sitios: { x: number; y: number }[];
}

export interface Shape {
  spec: ShapeSpec;
  points: ShapePoint[];
  /** ojos (locales) y su tamaño relativo */
  eyes: { x: number; y: number; scale: number };
  /** centro vertical en fracción de la altura del escenario */
  fy: number;
  /** cuánto "respira" el contorno (1 = nube viva, 0 = rígido) */
  organic: number;
  /** tamaño relativo de los glifos */
  glyph: number;
  /** radio aproximado (para el aura) */
  radius: number;
  rejilla?: Rejilla;
}

const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Segoe UI Symbol",sans-serif';
const TEXT_FONT = '800 {px}px ui-monospace,"SF Mono",Menlo,Consolas,"Roboto Mono",monospace';
const RES = 220; // resolución del lienzo de muestreo

let sampler: CanvasRenderingContext2D | null = null;
function samplerCtx(): CanvasRenderingContext2D {
  if (!sampler) {
    const c = document.createElement('canvas');
    c.width = RES;
    c.height = RES;
    sampler = c.getContext('2d', { willReadFrequently: true })!;
  }
  return sampler;
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function polar(points: { x: number; y: number; b: number }[]): ShapePoint[] {
  let maxR = 1;
  for (const p of points) maxR = Math.max(maxR, Math.hypot(p.x, p.y));
  return points.map((p) => ({ ...p, a: Math.atan2(p.y, p.x), r: Math.hypot(p.x, p.y) / maxR }));
}

/** Nube redonda con distribución de girasol (uniforme y orgánica). */
function orbPoints(radius: number, spacing: number, max: number, cx = 0, cy = 0): ShapePoint[] {
  const n = Math.min(max, Math.round((Math.PI * radius * radius) / (spacing * spacing)));
  const golden = Math.PI * (3 - Math.sqrt(5));
  const pts: ShapePoint[] = [];
  for (let i = 0; i < n; i++) {
    const rn = Math.sqrt((i + 0.5) / n);
    const a = i * golden;
    // borde más brillante, centro más tenue (para que los ojos destaquen)
    const b = 0.35 + 0.6 * rn ** 2.2 + Math.random() * 0.12;
    pts.push({ x: cx + Math.cos(a) * rn * radius, y: cy + Math.sin(a) * rn * radius, b: Math.min(1, b), a, r: rn });
  }
  return pts;
}

interface Raster {
  points: { x: number; y: number; b: number }[];
  /** caja en coordenadas locales */
  box: { x0: number; y0: number; x1: number; y1: number };
  /** para cada fila local (cada 1 px de muestreo), centro horizontal de lo pintado */
  rowCenter: (yLocal: number) => number | null;
  rejilla: Rejilla;
}

/** Pinta algo en el lienzo oculto y lo convierte en puntos de tamaño `size` px. */
function rasterize(draw: (ctx: CanvasRenderingContext2D) => void, size: number, spacing: number, max: number): Raster | null {
  const ctx = samplerCtx();
  ctx.clearRect(0, 0, RES, RES);
  ctx.save();
  draw(ctx);
  ctx.restore();
  const img = ctx.getImageData(0, 0, RES, RES).data;
  const alpha = (x: number, y: number) => (x < 0 || y < 0 || x >= RES || y >= RES ? 0 : img[(y * RES + x) * 4 + 3]);
  // luminosidad (0..1) de un píxel; fuera de la forma cuenta como la del propio punto
  const lum = (x: number, y: number) => {
    if (alpha(x, y) <= 110) return -1;
    const i = (y * RES + x) * 4;
    return (0.299 * img[i] + 0.587 * img[i + 1] + 0.114 * img[i + 2]) / 255;
  };
  let x0 = RES,
    y0 = RES,
    x1 = -1,
    y1 = -1;
  for (let y = 0; y < RES; y++)
    for (let x = 0; x < RES; x++)
      if (alpha(x, y) > 110) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 < 0) return null;
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const f = size / Math.max(bw, bh); // px locales por px de muestreo
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  let step = Math.max(1, spacing / f);
  let pts: { x: number; y: number; b: number }[] = [];
  for (let attempt = 0; attempt < 4; attempt++) {
    pts = [];
    for (let gy = y0; gy <= y1; gy += step) {
      for (let gx = x0; gx <= x1; gx += step) {
        const sx = Math.round(gx + (Math.random() - 0.5) * step * 0.7);
        const sy = Math.round(gy + (Math.random() - 0.5) * step * 0.7);
        if (alpha(sx, sy) <= 110) continue;
        const l = lum(sx, sy);
        const s = Math.max(1, Math.round(step));
        const edge = alpha(sx + s, sy) < 60 || alpha(sx - s, sy) < 60 || alpha(sx, sy + s) < 60 || alpha(sx, sy - s) < 60;
        // bordes interiores (cambios de color: ojos, nariz, orejas…) también brillan: dan el detalle
        const k = Math.max(1, Math.round(s * 0.6));
        const grad = Math.max(Math.abs(l - lum(sx + k, sy)), Math.abs(l - lum(sx - k, sy)), Math.abs(l - lum(sx, sy + k)), Math.abs(l - lum(sx, sy - k)));
        const b = edge || grad > 0.16 ? 1 : 0.14 + 0.6 * l * l;
        pts.push({ x: (sx - cx) * f, y: (sy - cy) * f, b });
      }
    }
    if (pts.length <= max) break;
    step *= Math.sqrt(pts.length / max) * 1.02;
  }
  const rowCenter = (yLocal: number) => {
    const sy = Math.round(cy + yLocal / f);
    let sum = 0,
      n = 0;
    for (let x = x0; x <= x1; x++)
      if (alpha(x, sy) > 110) {
        sum += x;
        n++;
      }
    return n ? (sum / n - cx) * f : null;
  };
  const lleno = new Uint8Array(RES * RES);
  const luz = new Float32Array(RES * RES);
  const rgb = new Uint8Array(RES * RES * 3);
  for (let i = 0; i < RES * RES; i++) {
    if (img[i * 4 + 3] <= 110) continue;
    const [r, g, b] = [img[i * 4], img[i * 4 + 1], img[i * 4 + 2]];
    lleno[i] = 1;
    luz[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    rgb.set([r, g, b], i * 3);
  }
  const rejilla: Rejilla = { res: RES, lleno, luz, rgb, f, cx, cy, x0, y0, x1, y1, sitios: [{ x: 0, y: 0 }] };
  return { rejilla, points: pts, box: { x0: (x0 - cx) * f, y0: (y0 - cy) * f, x1: (x1 - cx) * f, y1: (y1 - cy) * f }, rowCenter };
}

// Dibujos SVG (herramienta "dibujar"): se cargan como imagen antes de construir la forma.
const svgCache = new Map<string, HTMLImageElement>();

/** Carga un SVG como imagen (una vez). false si el navegador no puede pintarlo. */
export function loadSvg(svg: string): Promise<boolean> {
  if (svgCache.has(svg)) return Promise.resolve(true);
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const done = (ok: boolean) => {
      URL.revokeObjectURL(url);
      if (ok) svgCache.set(svg, img);
      if (svgCache.size > 20) svgCache.delete(svgCache.keys().next().value as string);
      resolve(ok);
    };
    img.onload = () => done(true);
    img.onerror = () => done(false);
    img.src = url;
  });
}

function svgRatio(svg: string): number {
  const m = /viewBox="([^"]+)"/.exec(svg);
  const n = m?.[1].split(/[\s,]+/).map(Number);
  return n && n[2] > 0 && n[3] > 0 ? n[2] / n[3] : 1;
}

function drawEmoji(emoji: string) {
  return (ctx: CanvasRenderingContext2D) => {
    ctx.font = `${RES * 0.78}px ${EMOJI_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, RES / 2, RES / 2 + RES * 0.04);
  };
}

/** Silueta de un emoji (para los cuerpos pequeños); null si el móvil no lo sabe pintar. */
export function rejillaEmoji(emoji: string): Rejilla | null {
  return rasterize(drawEmoji(emoji), 200, 6, 2000)?.rejilla ?? null;
}

/** Lo mismo, con todos los símbolos que traiga (caben a lo ancho). */
function rejillaFigura(emoji: string): Rejilla | null {
  return (
    rasterize((ctx) => {
      ctx.font = `100px ${EMOJI_FONT}`;
      const px = Math.min(RES * 0.78, (RES * 0.9 * 100) / Math.max(1, ctx.measureText(emoji).width));
      ctx.font = `${px}px ${EMOJI_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(emoji, RES / 2, RES / 2 + px * 0.05);
    }, 200, 6, 2000)?.rejilla ?? null
  );
}
/** Silueta de un texto de una a tres líneas. */
function rejillaTexto(texto: string): Rejilla | null {
  const lineas = enLineas(texto);
  return (
    rasterize((ctx) => {
      const largo = Math.max(...lineas.map((l) => l.length));
      const px = Math.min((RES * 0.94) / lineas.length, RES / Math.max(1.6, largo * 0.62));
      ctx.font = TEXT_FONT.replace('{px}', String(Math.round(px)));
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#fff';
      lineas.forEach((l, i) => ctx.fillText(l, RES / 2, RES / 2 + (i - (lineas.length - 1) / 2) * px * 1.02, RES - 4));
    }, 200, 6, 2000)?.rejilla ?? null
  );
}
/** Ajusta una silueta a un hueco (px) y la baja `dy`. */
function encaja(r: Rejilla | null, w: number, h: number, dy = 0): Rejilla | undefined {
  return r ? { ...r, f: Math.min(w / (r.x1 - r.x0 + 1), h / (r.y1 - r.y0 + 1)), sitios: [{ x: 0, y: dy }] } : undefined;
}

/** Construye la forma pedida para un escenario de `w`×`h` px y como mucho `max` partículas. */
export function buildShape(spec: ShapeSpec, w: number, h: number, max: number): Shape {
  const S = Math.min(w * 0.82, h * 0.6, 380); // tamaño de referencia
  const sp = Math.max(5.2, S / 52); // separación entre glifos
  switch (spec.kind) {
    case 'emoji': {
      const r = rasterize(drawEmoji(spec.emoji), S * 0.82, sp * 0.92, max);
      if (!r || r.points.length < 30) return buildShape({ kind: 'orbe' }, w, h, max);
      const ey = r.box.y0 + (r.box.y1 - r.box.y0) * 0.36;
      const ex = r.rowCenter(ey) ?? 0;
      return { spec, points: shuffle(polar(r.points)), eyes: { x: ex, y: ey, scale: 0.95 }, fy: 0.44, organic: 0.12, glyph: 0.95, radius: S * 0.45, rejilla: r.rejilla };
    }
    case 'escena': {
      const R = S * 0.49;
      const { centro, r, orbitas } = reparte(spec.escena, R);
      const pts = orbPoints(centro, sp * 0.8, max * 0.4);
      orbitas.forEach((o, i) => {
        const a = i * 2.4 + 0.6;
        pts.push(...orbPoints(r[i], 5, 60, Math.cos(a) * o, Math.sin(a) * o * 0.8));
        for (let q = 0; q < 40; q++) pts.push({ x: Math.cos((q / 40) * 6.283) * o, y: Math.sin((q / 40) * 6.283) * o * 0.8, b: 0.3, a: 0, r: 1 });
      });
      if (spec.escena.tipo === 'galaxia')
        for (let q = 0; q < max * 0.5; q++) {
          const u = Math.random();
          const h = (q % 2) * Math.PI + u * 4.4 + (Math.random() - 0.5);
          pts.push({ x: Math.cos(h) * (centro + u * (R - centro)), y: Math.sin(h) * (centro + u * (R - centro)) * 0.8, b: 0.7 - 0.4 * u, a: h, r: u });
        }
      return { spec, points: shuffle(pts.slice(0, max)), eyes: { x: 0, y: -centro * 0.08, scale: Math.min(0.9, centro / 62) }, fy: 0.45, organic: 0, glyph: 0.8, radius: R };
    }
    case 'texto': {
      const t = spec.texto;
      const px = Math.round(RES / Math.max(1.6, t.length * 0.62));
      const r = rasterize(
        (ctx) => {
          ctx.font = TEXT_FONT.replace('{px}', String(px));
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = '#fff';
          ctx.fillText(t, RES / 2, RES / 2, RES - 4);
        },
        Math.min(S * 0.95, w * 0.86),
        Math.max(4, sp * 0.7),
        max,
      );
      if (!r) return buildShape({ kind: 'orbe' }, w, h, max);
      return { spec, points: shuffle(polar(r.points)), eyes: { x: 0, y: r.box.y0 - 34, scale: 0.75 }, fy: 0.47, organic: 0.04, glyph: 0.78, radius: S * 0.5, rejilla: r.rejilla };
    }
    case 'dibujo': {
      const img = svgCache.get(spec.svg);
      if (!img) return buildShape({ kind: 'orbe' }, w, h, max);
      const ratio = svgRatio(spec.svg);
      const r = rasterize(
        (ctx) => {
          const big = RES * 0.94;
          const dw = ratio >= 1 ? big : big * ratio;
          const dh = ratio >= 1 ? big / ratio : big;
          ctx.drawImage(img, (RES - dw) / 2, (RES - dh) / 2, dw, dh);
        },
        Math.min(S * 0.95, w * 0.88),
        Math.max(4, sp * 0.72),
        max,
      );
      if (!r || r.points.length < 20) return buildShape({ kind: 'orbe' }, w, h, max);
      return { spec, points: shuffle(polar(r.points)), eyes: { x: 0, y: r.box.y0 - 32, scale: 0.72 }, fy: 0.5, organic: 0.04, glyph: 0.8, radius: S * 0.5, rejilla: r.rejilla };
    }
    case 'objetos': {
      const n = Math.max(1, Math.min(12, spec.cantidad));
      const cols = n <= 3 ? n : n === 4 ? 2 : n <= 6 ? 3 : 4;
      const rows = Math.ceil(n / cols);
      const cell = Math.min((w * 0.86) / cols, (h * 0.5) / rows, S * 0.6);
      const one = rasterize(drawEmoji(spec.emoji), cell * 0.8, Math.max(4.2, sp * 0.7), Math.floor(max / n));
      if (!one) return buildShape({ kind: 'orbe' }, w, h, max);
      const pts: { x: number; y: number; b: number }[] = [];
      const sitios: { x: number; y: number }[] = [];
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / cols);
        const inRow = Math.min(cols, n - row * cols);
        const ox = (i % cols - (inRow - 1) / 2) * cell;
        const oy = (row - (rows - 1) / 2) * cell;
        sitios.push({ x: ox, y: oy });
        for (const p of one.points) pts.push({ x: p.x + ox, y: p.y + oy, b: p.b });
      }
      const top = -((rows - 1) / 2) * cell + one.box.y0;
      return { spec, points: shuffle(polar(pts)), eyes: { x: 0, y: top - 30, scale: 0.7 }, fy: 0.5, organic: 0.05, glyph: 0.8, radius: S * 0.5, rejilla: { ...one.rejilla, sitios } };
    }
    case 'reloj': {
      // anillo: el ángulo (desde arriba, en sentido horario) dice qué parte del tiempo queda
      const R = S * 0.4;
      const thick = Math.max(14, S * 0.06);
      const n = Math.min(max, Math.round((2 * Math.PI * R * thick) / (sp * sp * 0.8)));
      const pts: ShapePoint[] = [];
      for (let i = 0; i < n; i++) {
        const frac = i / n;
        const ang = -Math.PI / 2 + frac * Math.PI * 2;
        const rr = R + (Math.random() - 0.5) * thick;
        pts.push({ x: Math.cos(ang) * rr, y: Math.sin(ang) * rr, b: 0.6 + Math.random() * 0.4, a: frac, r: rr / R });
      }
      return { spec, points: shuffle(pts), eyes: { x: 0, y: -R * 0.28, scale: 0.9 }, fy: 0.45, organic: 0, glyph: 0.9, radius: R };
    }
    case 'lista': {
      // pequeño y arriba: la lista (texto real) ocupa el resto
      const R = Math.min(S * 0.17, 58);
      return { spec, points: orbPoints(R, sp * 0.8, max), eyes: { x: 0, y: -R * 0.1, scale: 0.62 }, fy: 0.14, organic: 1, glyph: 0.8, radius: R };
    }
    case 'corro':
    case 'mapa': {
      const R = Math.min(S * 0.17, 54);
      return { spec, points: orbPoints(R, sp * 0.8, max), eyes: { x: 0, y: -R * 0.1, scale: 0.62 }, fy: Math.max(0.12, (R + 22) / h), organic: 1, glyph: 0.8, radius: R };
    }
    case 'marco': {
      const { w: mw, h: mh } = spec;
      const pts: { x: number; y: number; b: number }[] = [];
      const n = Math.min(max, 700);
      for (let i = 0; i < n; i++) {
        let q = (i / n) * 2 * (mw + mh);
        const j = () => (Math.random() - 0.5) * 14;
        if (q < mw) pts.push({ x: q - mw / 2, y: -mh / 2 + j(), b: 0.9 });
        else if ((q -= mw) < mh) pts.push({ x: mw / 2 + j(), y: q - mh / 2, b: 0.9 });
        else if ((q -= mh) < mw) pts.push({ x: mw / 2 - q, y: mh / 2 + j(), b: 0.9 });
        else pts.push({ x: -mw / 2 + j(), y: mh / 2 - (q - mw), b: 0.9 });
      }
      return { spec, points: shuffle(polar(pts)), eyes: { x: 0, y: -mh / 2 - 12, scale: 0.7 }, fy: (spec.y + mh / 2) / h, organic: 0, glyph: 0.8, radius: Math.max(mw, mh) / 2 };
    }
    case 'buscando': {
      // dos anillos que giran en sentidos opuestos y un núcleo: "trabajando"
      const R = S * 0.3;
      const pts: ShapePoint[] = [];
      const ring = (radius: number, thick: number, count: number, tag: number) => {
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2;
          const rr = radius + (Math.random() - 0.5) * thick;
          const gap = Math.sin(ang * 3) > 0.55 ? 0.25 : 1; // huecos para que se note el giro
          pts.push({ x: Math.cos(ang) * rr, y: Math.sin(ang) * rr, b: (0.55 + Math.random() * 0.45) * gap, a: ang, r: tag });
        }
      };
      ring(R, 12, Math.min(max * 0.45, Math.round((2 * Math.PI * R * 12) / (sp * sp * 0.7))), 1);
      ring(R * 0.68, 8, Math.min(max * 0.3, Math.round((2 * Math.PI * R * 0.68 * 8) / (sp * sp * 0.7))), 0.6);
      for (const p of orbPoints(R * 0.32, sp, max * 0.2)) pts.push({ ...p, r: p.r * 0.3 });
      return { spec, points: shuffle(pts.slice(0, max)), eyes: { x: 0, y: 0, scale: 0.7 }, fy: 0.62, organic: 0, glyph: 0.85, radius: R };
    }
    case 'invento': {
      const c = spec.cuerpo;
      const m = medidas(c, spec.w, spec.caja);
      let rejilla: Rejilla | undefined;
      let ojos = m.ojos;
      // los textos dejan sitio arriba para los ojos; en las figuras los ojos van dentro
      if (c.forma === 'texto') {
        rejilla = encaja(rejillaTexto(c.texto || '·'), m.ancho * 0.96, m.alto - 38, 17);
        if (rejilla) ojos = { ...ojos, y: 17 - ((rejilla.y1 - rejilla.y0) * rejilla.f) / 2 - 20 };
      } else if (c.forma === 'emoji') rejilla = encaja(rejillaFigura(c.emoji), m.ancho * 0.9, m.alto * 0.96);
      else if (c.forma === 'taller' && c.icono) rejilla = encaja(rejillaFigura(c.icono), m.ancho * 0.5, m.alto * 0.6);
      else if (c.forma === 'dado' && !(Number.isInteger(c.valor) && c.valor >= 1 && c.valor <= 6)) rejilla = rejillaTexto(c.valor ? String(c.valor).replace('.', ',') : '?') ?? undefined;
      return { spec, points: [], eyes: { x: ojos.x, y: ojos.y, scale: ojos.scale }, fy: m.cy / h, organic: 0, glyph: 0.8, radius: m.radio, rejilla };
    }
    case 'orbe':
    default: {
      const R = S * 0.39;
      return { spec: { kind: 'orbe' }, points: orbPoints(R, sp, max), eyes: { x: 0, y: -R * 0.12, scale: 1 }, fy: 0.45, organic: 1, glyph: 1, radius: R };
    }
  }
}
