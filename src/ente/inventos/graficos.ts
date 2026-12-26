// Gráficos de las herramientas: barras, línea y tarta. Marcas finas, el dato es lo único que brilla y
// cada valor se lee en texto (el color nunca es la única pista).
import type { Pieza, Tono } from '../../../shared/inventos/motor.js';

type G = Extract<Pieza, { tipo: 'grafico' }>;
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag: string, at: Record<string, string | number>) => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(at)) e.setAttribute(k, String(v));
  return e;
};
const caja = (cls: string, texto = '') => {
  const e = document.createElement('div');
  e.className = cls;
  if (texto) e.textContent = texto;
  return e;
};
/** Orden fijo comprobado para daltonismo sobre negro; a partir de la octava porción, gris. */
const PORCIONES = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b', '#0aac23', '#9887ef', '#eb6263'];
const color = (t: Tono, si: string) => (t === 'normal' ? si : `var(--t-${t})`);

export function grafico(forma: G['forma']): { el: HTMLElement; pon: (p: G) => void } {
  const e = document.createElement('figure');
  e.dataset.forma = forma;
  let antes = '';
  const pinta = { barras, linea, tarta }[forma];
  return {
    el: e,
    pon: (p) => {
      const clave = JSON.stringify(p.puntos);
      if (clave === antes) return;
      antes = clave;
      if (!p.puntos.length) return e.replaceChildren(caja('inv-vacia', 'Todavía no hay nada que dibujar'));
      pinta(e, p);
    },
  };
}

const extremos = (p: G) => [Math.min(0, ...p.puntos.map((x) => x.valor)), Math.max(0, ...p.puntos.map((x) => x.valor))];

/** Hasta ocho, tumbadas (se lee el nombre entero); más, de pie. */
function barras(e: HTMLElement, p: G) {
  const [min, max] = extremos(p);
  const alto = max - min || 1;
  const depie = p.puntos.length > 8;
  const clase = depie ? 'inv-columnas' : 'inv-barras';
  let g = e.firstElementChild as HTMLElement | null;
  if (!g?.classList.contains(clase) || g.childElementCount !== p.puntos.length) {
    g = caja(clase);
    g.setAttribute('role', 'list');
    for (let i = 0; i < p.puntos.length; i++) {
      const f = caja('inv-barra');
      f.setAttribute('role', 'listitem');
      const riel = caja('inv-barra-riel');
      riel.append(document.createElement('i'));
      f.append(caja('inv-barra-nombre'), riel, caja('inv-barra-valor'));
      g.append(f);
    }
    e.replaceChildren(g);
  }
  // de pie no cabe un número en cada una: se escriben el mayor y el último
  const mayor = p.puntos.reduce((a, x, i) => (x.valor > p.puntos[a].valor ? i : a), 0);
  const cada = Math.ceil(p.puntos.length / 6);
  p.puntos.forEach((x, i) => {
    const f = g!.children[i] as HTMLElement;
    const [nombre, riel, valor] = f.children;
    nombre.textContent = depie && i % cada ? '' : x.etiqueta;
    valor.textContent = depie && i !== mayor ? '' : x.texto;
    // que el número no se salga por los lados
    if (depie) (valor as HTMLElement).style.transform = `translateX(${(-100 * i) / Math.max(1, p.puntos.length - 1)}%)`;
    f.setAttribute('aria-label', `${x.etiqueta}: ${x.texto}`);
    const b = riel.firstElementChild as HTMLElement;
    const desde = ((Math.min(0, x.valor) - min) / alto) * 100;
    b.style.setProperty('--desde', `${desde}%`);
    b.style.setProperty('--largo', `${(Math.abs(x.valor) / alto) * 100}%`);
    b.style.background = color(x.tono, x.valor < 0 ? 'var(--coral)' : 'var(--luz)');
  });
}

function linea(e: HTMLElement, p: G) {
  const W = 340;
  const H = 130;
  const vs = p.puntos.map((x) => x.valor);
  let [min, max] = [Math.min(...vs), Math.max(...vs)];
  if (min === max) [min, max] = [min - 1, max + 1];
  const n = p.puntos.length;
  const x = (i: number) => (n === 1 ? W / 2 : 6 + (i / (n - 1)) * (W - 12));
  const y = (v: number) => 10 + (1 - (v - min) / (max - min)) * (H - 20);
  const s = svg('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', role: 'img', 'aria-label': p.puntos.map((q) => `${q.etiqueta}: ${q.texto}`).join(', ') });
  const pts = vs.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`);
  const c = color(p.puntos[n - 1].tono, 'var(--luz)');
  s.append(svg('line', { x1: 0, x2: W, y1: H - 1, y2: H - 1, stroke: 'var(--linea)', 'vector-effect': 'non-scaling-stroke' }));
  if (n > 1) {
    s.append(svg('polygon', { points: `${x(0)},${H - 1} ${pts.join(' ')} ${x(n - 1)},${H - 1}`, style: `fill:${c};opacity:.12` }));
    s.append(svg('polyline', { points: pts.join(' '), style: `fill:none;stroke:${c};stroke-width:2;stroke-linejoin:round;stroke-linecap:round`, 'vector-effect': 'non-scaling-stroke' }));
  }
  const lienzo = caja('inv-lienzo');
  lienzo.append(s);
  // los puntos, fuera del dibujo estirado para que salgan redondos: el último, el mayor y el menor
  const marca = (i: number, cls = '') => {
    const m = caja(`inv-punto ${cls}`);
    m.style.left = `${(x(i) / W) * 100}%`;
    m.style.top = `${(y(vs[i]) / H) * 100}%`;
    m.style.background = c;
    lienzo.append(m);
  };
  if (n <= 14) vs.forEach((_, i) => marca(i, i === n - 1 ? 'ultimo' : ''));
  else marca(n - 1, 'ultimo');
  const cab = caja('inv-linea-cab');
  const [hi, lo] = [vs.indexOf(Math.max(...vs)), vs.indexOf(Math.min(...vs))];
  const dato = (t: string, i: number) => {
    const d = caja('inv-linea-dato');
    d.append(caja('inv-etiqueta', t), caja('inv-linea-valor', p.puntos[i].texto));
    return d;
  };
  cab.append(dato('Último', n - 1), ...(n > 2 ? [dato('Más alto', hi), dato('Más bajo', lo)] : []));
  const pie = caja('inv-entre inv-ejes');
  pie.append(caja('', p.puntos[0].etiqueta));
  if (n > 1) pie.append(caja('', p.puntos[n - 1].etiqueta));
  e.replaceChildren(cab, lienzo, pie);
}

function tarta(e: HTMLElement, p: G) {
  const total = p.puntos.reduce((a, x) => a + Math.max(0, x.valor), 0);
  const s = svg('svg', { viewBox: '0 0 120 120', role: 'img', 'aria-label': p.puntos.map((q) => `${q.etiqueta}: ${q.texto}`).join(', ') });
  const R = 46;
  const L = 2 * Math.PI * R;
  let a = 0;
  const vivos = p.puntos.filter((x) => x.valor > 0).length;
  s.append(svg('circle', { cx: 60, cy: 60, r: R, style: 'fill:none;stroke:var(--linea);stroke-width:18' }));
  const lista = document.createElement('ul');
  p.puntos.forEach((x, i) => {
    const c = color(x.tono, PORCIONES[i] ?? '#7c817d');
    if (x.valor > 0 && total > 0) {
      const l = (x.valor / total) * L;
      const hueco = vivos > 1 ? 2 : 0;
      s.append(svg('circle', { cx: 60, cy: 60, r: R, style: `fill:none;stroke:${c};stroke-width:18`, 'stroke-dasharray': `${Math.max(0.5, l - hueco)} ${L}`, 'stroke-dashoffset': -a, transform: 'rotate(-90 60 60)' }));
      a += l;
    }
    const li = document.createElement('li');
    const m = document.createElement('i');
    m.style.background = c;
    const [nom, val] = [document.createElement('span'), document.createElement('span')];
    nom.textContent = x.etiqueta;
    val.textContent = x.texto;
    val.className = 'inv-derecha';
    li.append(m, nom, val);
    lista.append(li);
  });
  e.replaceChildren(s, lista);
}
