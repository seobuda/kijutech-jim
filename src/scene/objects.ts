// Objetos junto a Mark (manzana, pera, estrella, pelota) y cartel con texto.
import { el } from '../character/svg';
import type { Escena } from './scenes';

export const TIPOS_OBJETO = ['manzana', 'pera', 'estrella', 'pelota'] as const;
export type TipoObjeto = (typeof TIPOS_OBJETO)[number];
export const MAX_OBJETOS = 12;

/** Huecos donde se colocan los objetos en cada escena (primero a la derecha de Mark). */
const SLOTS: Record<Escena, [number, number][]> = {
  principal: [
    [314, 578], [362, 578], [314, 526], [362, 526], [314, 474], [362, 474], [314, 422], [362, 422],
    [86, 578], [38, 578], [86, 526], [38, 526],
  ],
  escritorio: [
    [286, 400], [330, 400], [372, 400], [286, 354], [330, 354], [372, 354],
    [114, 400], [70, 400], [26, 400], [114, 354], [70, 354], [26, 354],
  ],
};

function drawObject(g: SVGGElement, tipo: TipoObjeto) {
  switch (tipo) {
    case 'manzana':
      el('path', { d: 'M 0,-14 C -10,-24 -24,-18 -22,-2 C -20,14 -10,22 0,18 C 10,22 20,14 22,-2 C 24,-18 10,-24 0,-14 Z', fill: '#e63946', stroke: '#b5242f', 'stroke-width': 2 }, g);
      el('path', { d: 'M 0,-14 Q 1,-22 4,-26', stroke: '#6b3f2a', 'stroke-width': 3.5, 'stroke-linecap': 'round', fill: 'none' }, g);
      el('path', { d: 'M 3,-22 Q 12,-30 18,-22 Q 10,-16 3,-22 Z', fill: '#57a85a' }, g);
      el('ellipse', { cx: -10, cy: -6, rx: 4, ry: 7, fill: '#fff', opacity: 0.45, transform: 'rotate(20 -10 -6)' }, g);
      break;
    case 'pera':
      el('path', { d: 'M 0,-22 C -8,-22 -9,-10 -11,-4 C -20,4 -20,22 0,22 C 20,22 20,4 11,-4 C 9,-10 8,-22 0,-22 Z', fill: '#b5d334', stroke: '#8aa324', 'stroke-width': 2 }, g);
      el('path', { d: 'M 0,-22 Q 0,-28 -3,-32', stroke: '#6b3f2a', 'stroke-width': 3.5, 'stroke-linecap': 'round', fill: 'none' }, g);
      el('ellipse', { cx: -8, cy: 4, rx: 3.5, ry: 6, fill: '#fff', opacity: 0.45 }, g);
      break;
    case 'estrella': {
      const pts: string[] = [];
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 10 : 23;
        const a = (Math.PI / 5) * i - Math.PI / 2;
        pts.push(`${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r + 2).toFixed(1)}`);
      }
      el('polygon', { points: pts.join(' '), fill: '#ffd166', stroke: '#e0a800', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
      el('circle', { cx: -4, cy: 1, r: 1.8, fill: '#23304a' }, g);
      el('circle', { cx: 4, cy: 1, r: 1.8, fill: '#23304a' }, g);
      el('path', { d: 'M -3,6 Q 0,9 3,6', stroke: '#23304a', 'stroke-width': 1.5, fill: 'none', 'stroke-linecap': 'round' }, g);
      break;
    }
    case 'pelota':
      el('circle', { cx: 0, cy: 0, r: 20, fill: '#fff', stroke: '#2b4c9b', 'stroke-width': 2 }, g);
      el('path', { d: 'M -20,0 A 20,20 0 0 1 0,-20 Q -4,-6 -20,0 Z', fill: '#e63946' }, g);
      el('path', { d: 'M 0,-20 A 20,20 0 0 1 20,0 Q 4,-6 0,-20 Z', fill: '#ffd166' }, g);
      el('path', { d: 'M 20,0 A 20,20 0 0 1 0,20 Q 4,6 20,0 Z', fill: '#2b9de0' }, g);
      el('path', { d: 'M 0,20 A 20,20 0 0 1 -20,0 Q -4,6 0,20 Z', fill: '#57a85a' }, g);
      el('circle', { cx: 0, cy: 0, r: 20, fill: 'none', stroke: '#2b4c9b', 'stroke-width': 2 }, g);
      el('ellipse', { cx: -8, cy: -9, rx: 5, ry: 3, fill: '#fff', opacity: 0.6, transform: 'rotate(-35 -8 -9)' }, g);
      break;
  }
}

interface Item {
  tipo: TipoObjeto;
  outer: SVGGElement;
  inner: SVGGElement;
}

const POP: Keyframe[] = [
  { transform: 'scale(0)', opacity: 0 },
  { transform: 'scale(1.2)', opacity: 1, offset: 0.65 },
  { transform: 'scale(1)', opacity: 1 },
];

export class ObjectsLayer {
  private items: Item[] = [];
  private scene: Escena = 'principal';

  constructor(private layer: SVGGElement) {}

  get list(): TipoObjeto[] {
    return this.items.map((i) => i.tipo);
  }

  /** Añade `cantidad` objetos del tipo indicado. Devuelve cuántos se añadieron realmente. */
  async show(tipo: TipoObjeto, cantidad: number): Promise<number> {
    const n = Math.max(0, Math.min(Math.floor(cantidad), MAX_OBJETOS - this.items.length));
    const anims: Promise<unknown>[] = [];
    for (let i = 0; i < n; i++) {
      const outer = el('g', { class: `objeto objeto-${tipo}` }, this.layer);
      const inner = el('g', { style: 'transform-box: fill-box; transform-origin: center' }, outer);
      drawObject(inner, tipo);
      const item = { tipo, outer, inner };
      this.items.push(item);
      this.place(item, this.items.length - 1);
      inner.style.opacity = '0';
      const a = inner.animate(POP, { duration: 420, delay: i * 140, easing: 'ease-out', fill: 'forwards' });
      anims.push(a.finished.then(() => (inner.style.opacity = '1')));
    }
    await Promise.all(anims);
    return n;
  }

  /** Quita los últimos `cantidad` objetos (opcionalmente solo de un tipo). */
  async remove(cantidad: number, tipo?: TipoObjeto): Promise<number> {
    const targets: Item[] = [];
    for (let i = this.items.length - 1; i >= 0 && targets.length < cantidad; i--) {
      if (!tipo || this.items[i].tipo === tipo) targets.push(this.items[i]);
    }
    this.items = this.items.filter((i) => !targets.includes(i));
    await Promise.all(
      targets.map((it, k) =>
        it.inner
          .animate(
            [
              { transform: 'scale(1) translateY(0)', opacity: 1 },
              { transform: 'scale(0.2) translateY(-40px)', opacity: 0 },
            ],
            { duration: 380, delay: k * 120, easing: 'ease-in', fill: 'forwards' },
          )
          .finished.then(() => it.outer.remove()),
      ),
    );
    this.relayout();
    return targets.length;
  }

  async clear(): Promise<void> {
    await this.remove(this.items.length);
  }

  setScene(scene: Escena) {
    this.scene = scene;
    this.relayout();
  }

  private relayout() {
    this.items.forEach((it, i) => this.place(it, i));
  }

  private place(it: Item, i: number) {
    const [x, y] = SLOTS[this.scene][i] ?? SLOTS[this.scene][0];
    // la base de cada objeto se apoya en el hueco (los objetos miden ~44 px)
    it.outer.setAttribute('transform', `translate(${x} ${y - 22})`);
  }
}

export class Cartel {
  private group: SVGGElement | null = null;
  text = '';

  constructor(private layer: SVGGElement) {}

  async show(texto: string) {
    texto = texto.trim().replace(/\s+/g, ' ');
    if (texto.length > 48) texto = texto.slice(0, 47).trimEnd() + '…';
    await this.hide();
    if (!texto) return;
    this.text = texto;
    const lines = splitLines(texto);
    const size = lines.length > 1 ? 21 : 25;
    const g = el('g', { class: 'cartel', style: 'transform-box: fill-box; transform-origin: top center' }, this.layer);
    el('path', { d: 'M 90,-60 L 110,-14 M 310,-60 L 290,-14', stroke: '#8a5a37', 'stroke-width': 4 }, g);
    el('rect', { x: 56, y: -20, width: 288, height: lines.length > 1 ? 86 : 64, rx: 14, fill: '#c98d5c', stroke: '#8a5a37', 'stroke-width': 4 }, g);
    el('rect', { x: 66, y: -12, width: 268, height: lines.length > 1 ? 70 : 48, rx: 10, fill: '#fff6e5' }, g);
    lines.forEach((line, i) => {
      const t = el('text', {
        x: 200,
        y: (lines.length > 1 ? 17 : 20) + i * 28,
        'text-anchor': 'middle',
        'font-size': size,
        'font-weight': 700,
        'font-family': 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
        fill: '#23304a',
      }, g);
      t.textContent = line;
      // si la línea no cabe, se encoge
      const w = t.getComputedTextLength?.() ?? 0;
      if (w > 256) t.setAttribute('textLength', '256');
      if (w > 256) t.setAttribute('lengthAdjust', 'spacingAndGlyphs');
    });
    this.group = g;
    await g.animate(
      [
        { transform: 'translateY(-140px) rotate(-4deg)' },
        { transform: 'translateY(10px) rotate(2deg)', offset: 0.7 },
        { transform: 'translateY(0) rotate(0)' },
      ],
      { duration: 650, easing: 'ease-out' },
    ).finished;
  }

  async hide() {
    const g = this.group;
    this.group = null;
    this.text = '';
    if (!g) return;
    await g.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-160px)' }], {
      duration: 350,
      easing: 'ease-in',
      fill: 'forwards',
    }).finished;
    g.remove();
  }
}

function splitLines(text: string): string[] {
  if (text.length <= 20) return [text];
  const mid = text.length / 2;
  let best = -1;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === ' ' && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  }
  if (best < 0) return [text];
  return [text.slice(0, best), text.slice(best + 1)];
}
