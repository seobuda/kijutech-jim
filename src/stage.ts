// Escenario SVG: capas de fondo, personaje, primer plano de la escena, objetos, cartel y efectos.
import { el } from './character/svg';
import { MarkRig } from './character/mark';

export const VIEW_W = 400;
export const VIEW_H = 680;
/** El viewBox empieza en y = -40 para dejar sitio al cartel sobre la cabeza. */
export const VIEW_Y = -40;

export interface Stage {
  svg: SVGSVGElement;
  defs: SVGDefsElement;
  background: SVGGElement;
  rig: MarkRig;
  sceneFront: SVGGElement;
  objects: SVGGElement;
  cartel: SVGGElement;
  effects: SVGGElement;
}

export function createStage(container: HTMLElement): Stage {
  const svg = el('svg', {
    viewBox: `0 ${VIEW_Y} ${VIEW_W} ${VIEW_H}`,
    preserveAspectRatio: 'xMidYMax meet',
    role: 'img',
    'aria-label': 'Mark, el personaje',
  });
  container.appendChild(svg);
  const defs = el('defs', {}, svg);
  const background = el('g', { id: 'background' }, svg);
  const charLayer = el('g', { id: 'character' }, svg);
  const rig = new MarkRig(charLayer, defs);
  const sceneFront = el('g', { id: 'scene-front' }, svg);
  const objects = el('g', { id: 'objects' }, svg);
  const cartel = el('g', { id: 'cartel' }, svg);
  const effects = el('g', { id: 'effects', 'pointer-events': 'none' }, svg);
  return { svg, defs, background, rig, sceneFront, objects, cartel, effects };
}
