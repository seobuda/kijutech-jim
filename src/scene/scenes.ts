// Escenas: fondo, primer plano y pose base de Mark en cada una.
import { el } from '../character/svg';
import { BASE_POSE, type Pose } from '../character/pose';
import { TYPING_ARMS } from '../character/gestures';
import type { Stage } from '../stage';

export const ESCENAS = ['principal', 'escritorio'] as const;
export type Escena = (typeof ESCENAS)[number];

export const SCENE_POSES: Record<Escena, Pose> = {
  principal: { ...BASE_POSE },
  escritorio: { ...BASE_POSE, rootY: 470, ...TYPING_ARMS },
};

export function renderScene(stage: Stage, name: Escena) {
  stage.background.replaceChildren();
  stage.sceneFront.replaceChildren();
  stage.svg.dataset.escena = name;
  if (name === 'principal') drawPrincipal(stage.background);
  else drawEscritorio(stage.background, stage.sceneFront);
}

function cloud(parent: SVGGElement, x: number, y: number, s: number) {
  const g = el('g', { transform: `translate(${x} ${y}) scale(${s})`, fill: '#fff', opacity: 0.85 }, parent);
  el('ellipse', { cx: 0, cy: 0, rx: 34, ry: 16 }, g);
  el('ellipse', { cx: -20, cy: 4, rx: 22, ry: 12 }, g);
  el('ellipse', { cx: 22, cy: 5, rx: 22, ry: 11 }, g);
  el('ellipse', { cx: 4, cy: -10, rx: 20, ry: 14 }, g);
}

function drawPrincipal(bg: SVGGElement) {
  cloud(bg, 70, 150, 1);
  cloud(bg, 330, 200, 0.8);
  // los fondos se extienden más allá del viewBox para pantallas más anchas
  el('ellipse', { cx: 200, cy: 660, rx: 640, ry: 82, fill: '#bfe3a8' }, bg);
  el('ellipse', { cx: 200, cy: 662, rx: 600, ry: 64, fill: '#a9d98e' }, bg);
  // flores
  for (const [x, y, c] of [[40, 612, '#ff8fab'], [355, 606, '#ffd166'], [300, 628, '#ff8fab'], [90, 630, '#ffd166']] as const) {
    el('circle', { cx: x, cy: y, r: 6, fill: c }, bg);
    el('circle', { cx: x, cy: y, r: 2.5, fill: '#fff' }, bg);
  }
}

function drawEscritorio(bg: SVGGElement, front: SVGGElement) {
  // pared y suelo
  el('rect', { x: -800, y: -800, width: 2000, height: 1500, fill: '#f7e9d3' }, bg);
  el('rect', { x: -800, y: 520, width: 2000, height: 300, fill: '#d6ad86' }, bg);
  el('rect', { x: -800, y: 516, width: 2000, height: 8, fill: '#c29470' }, bg);
  // ventana
  el('rect', { x: 28, y: 120, width: 112, height: 96, rx: 6, fill: '#bfe8ff', stroke: '#fff', 'stroke-width': 8 }, bg);
  el('path', { d: 'M 84,120 L 84,216 M 28,168 L 140,168', stroke: '#fff', 'stroke-width': 6 }, bg);
  cloud(bg, 66, 146, 0.45);
  // estantería con libros
  el('rect', { x: 262, y: 190, width: 116, height: 8, rx: 2, fill: '#b07a4f' }, bg);
  const books: [number, number, string][] = [[270, 40, '#e76f51'], [284, 48, '#2a9d8f'], [298, 36, '#e9c46a'], [312, 44, '#6d6bd8'], [330, 30, '#f4a261']];
  for (const [x, h, c] of books) el('rect', { x, y: 190 - h, width: 12, height: h, rx: 2, fill: c }, bg);
  el('circle', { cx: 358, cy: 176, r: 13, fill: '#7cc47f' }, bg);
  el('rect', { x: 350, y: 178, width: 16, height: 12, rx: 2, fill: '#d97b55' }, bg);
  // respaldo de la silla (detrás de Mark)
  el('rect', { x: 118, y: 300, width: 164, height: 190, rx: 30, fill: '#4f5d9e' }, bg);
  el('rect', { x: 132, y: 314, width: 136, height: 160, rx: 22, fill: '#5d6cb3' }, bg);

  // --- primer plano: mesa y portátil (delante de Mark) ---
  el('rect', { x: 14, y: 400, width: 372, height: 20, rx: 6, fill: '#a96f45' }, front);
  el('rect', { x: 30, y: 420, width: 340, height: 160, fill: '#c98d5c' }, front);
  el('rect', { x: 46, y: 436, width: 140, height: 56, rx: 6, fill: '#b97f51' }, front);
  el('rect', { x: 214, y: 436, width: 140, height: 56, rx: 6, fill: '#b97f51' }, front);
  el('rect', { x: 100, y: 460, width: 32, height: 7, rx: 3.5, fill: '#8a5a37' }, front);
  el('rect', { x: 268, y: 460, width: 32, height: 7, rx: 3.5, fill: '#8a5a37' }, front);
  el('rect', { x: 30, y: 580, width: 22, height: 50, fill: '#a96f45' }, front);
  el('rect', { x: 348, y: 580, width: 22, height: 50, fill: '#a96f45' }, front);
  // portátil visto por detrás
  const laptop = el('g', { id: 'portatil' }, front);
  el('rect', { x: 150, y: 342, width: 100, height: 60, rx: 7, fill: '#cfd6e0', stroke: '#9aa5b5', 'stroke-width': 3 }, laptop);
  el('path', { d: 'M 200,360 l 5,10 11,1 -8,8 2,11 -10,-5 -10,5 2,-11 -8,-8 11,-1 Z', fill: '#ffd166' }, laptop);
  el('rect', { x: 138, y: 398, width: 124, height: 7, rx: 3, fill: '#9aa5b5' }, laptop);
  // brillo de la pantalla en la cara de Mark
  el('ellipse', { cx: 200, cy: 330, rx: 70, ry: 26, fill: '#bfe8ff', opacity: 0.18 }, front);
}
