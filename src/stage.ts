// Escenario SVG: fondo, personaje y capas para objetos/efectos.
import { el } from './character/svg';
import { MarkRig } from './character/mark';

export const VIEW_W = 400;
export const VIEW_H = 640;

export interface Stage {
  svg: SVGSVGElement;
  defs: SVGDefsElement;
  background: SVGGElement;
  rig: MarkRig;
  front: SVGGElement;
}

export function createStage(container: HTMLElement): Stage {
  const svg = el('svg', {
    viewBox: `0 0 ${VIEW_W} ${VIEW_H}`,
    preserveAspectRatio: 'xMidYMax meet',
    role: 'img',
    'aria-label': 'Mark, el personaje',
  });
  container.appendChild(svg);
  const defs = el('defs', {}, svg);
  const background = el('g', { id: 'background' }, svg);

  // fondo "principal": nubes y suelo
  const cloud = (x: number, y: number, s: number) => {
    const g = el('g', { transform: `translate(${x} ${y}) scale(${s})`, fill: '#fff', opacity: 0.85 }, background);
    el('ellipse', { cx: 0, cy: 0, rx: 34, ry: 16 }, g);
    el('ellipse', { cx: -20, cy: 4, rx: 22, ry: 12 }, g);
    el('ellipse', { cx: 22, cy: 5, rx: 22, ry: 11 }, g);
    el('ellipse', { cx: 4, cy: -10, rx: 20, ry: 14 }, g);
  };
  cloud(70, 70, 1);
  cloud(330, 120, 0.8);
  el('ellipse', { cx: 200, cy: 640, rx: 330, ry: 60, fill: '#bfe3a8' }, background);
  el('ellipse', { cx: 200, cy: 640, rx: 300, ry: 46, fill: '#a9d98e' }, background);

  const charLayer = el('g', { id: 'character' }, svg);
  const rig = new MarkRig(charLayer, defs);
  const front = el('g', { id: 'front' }, svg);
  return { svg, defs, background, rig, front };
}
