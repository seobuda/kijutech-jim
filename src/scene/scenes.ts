// Escenas: fondo, primer plano y pose base de Mark en cada una.
import { el } from '../character/svg';
import { BASE_POSE, type Pose } from '../character/pose';
import { TYPING_ARMS } from '../character/gestures';
import type { Stage } from '../stage';

export const ESCENAS = ['principal', 'escritorio'] as const;
export type Escena = (typeof ESCENAS)[number];

export const SCENE_POSES: Record<Escena, Pose> = {
  principal: { ...BASE_POSE },
  escritorio: { ...BASE_POSE, rootX: 235, rootY: 470, ...TYPING_ARMS },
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
  // Estudio de "youtuber": pared con luces LED, estantería, silla gamer, mesa con teclado,
  // micrófono de sobremesa y un monitor de lado donde se ve lo que Mark investiga.
  el('rect', { x: -800, y: -800, width: 2000, height: 1500, fill: '#36406e' }, bg);
  el('rect', { x: -800, y: 520, width: 2000, height: 300, fill: '#262c4d' }, bg);
  // tira LED
  el('rect', { x: -800, y: 18, width: 2000, height: 14, fill: '#ff7ad9', opacity: 0.18 }, bg);
  el('rect', { x: -800, y: 23, width: 2000, height: 4, fill: '#ff9be4' }, bg);
  el('ellipse', { cx: 200, cy: 70, rx: 380, ry: 60, fill: '#7f6bff', opacity: 0.12 }, bg);
  // cuadro con estrella
  el('rect', { x: 28, y: 70, width: 92, height: 92, rx: 8, fill: '#ffd166', stroke: '#fff', 'stroke-width': 5 }, bg);
  el('path', { d: 'M 74,92 l 9,19 21,2 -16,14 5,21 -19,-11 -19,11 5,-21 -16,-14 21,-2 Z', fill: '#f25c54' }, bg);
  // estantería con libros y planta
  el('rect', { x: 286, y: 176, width: 104, height: 8, rx: 2, fill: '#8a5a37' }, bg);
  const books: [number, number, string][] = [[294, 40, '#e76f51'], [307, 48, '#2a9d8f'], [320, 36, '#e9c46a'], [333, 44, '#a78bfa']];
  for (const [x, h, c] of books) el('rect', { x, y: 176 - h, width: 11, height: h, rx: 2, fill: c }, bg);
  el('circle', { cx: 368, cy: 160, r: 13, fill: '#7cc47f' }, bg);
  el('rect', { x: 360, y: 162, width: 16, height: 14, rx: 2, fill: '#d97b55' }, bg);
  // silla gamer detrás de Mark
  el('rect', { x: 150, y: 236, width: 170, height: 250, rx: 36, fill: '#e2574c' }, bg);
  el('rect', { x: 176, y: 252, width: 118, height: 226, rx: 26, fill: '#c94339' }, bg);
  el('rect', { x: 226, y: 236, width: 18, height: 250, fill: '#23304a', opacity: 0.35 }, bg);

  // --- primer plano ---
  // mesa
  el('rect', { x: -400, y: 400, width: 1200, height: 20, rx: 6, fill: '#a96f45' }, front);
  el('rect', { x: -400, y: 420, width: 1200, height: 160, fill: '#c98d5c' }, front);
  el('rect', { x: 28, y: 438, width: 150, height: 56, rx: 6, fill: '#b97f51' }, front);
  el('rect', { x: 222, y: 438, width: 150, height: 56, rx: 6, fill: '#b97f51' }, front);
  el('rect', { x: 88, y: 462, width: 32, height: 7, rx: 3.5, fill: '#8a5a37' }, front);
  el('rect', { x: 282, y: 462, width: 32, height: 7, rx: 3.5, fill: '#8a5a37' }, front);
  // teclado delante de Mark
  el('rect', { x: 180, y: 390, width: 112, height: 14, rx: 4, fill: '#2b3350' }, front);
  for (let i = 0; i < 9; i++) el('rect', { x: 186 + i * 11.5, y: 393, width: 8, height: 4, rx: 1, fill: '#8fa0c8' }, front);
  for (let i = 0; i < 8; i++) el('rect', { x: 191 + i * 11.5, y: 398.5, width: 8, height: 3.5, rx: 1, fill: '#8fa0c8' }, front);
  // micrófono de sobremesa
  el('ellipse', { cx: 384, cy: 401, rx: 20, ry: 5, fill: '#2b3350' }, front);
  el('rect', { x: 381, y: 336, width: 6, height: 64, rx: 3, fill: '#4a5478' }, front);
  el('rect', { x: 371, y: 296, width: 26, height: 46, rx: 13, fill: '#2b3350', transform: 'rotate(-12 384 319)' }, front);
  el('path', { d: 'M 376,306 h 16 M 376,314 h 16 M 376,322 h 16', stroke: '#8fa0c8', 'stroke-width': 2, transform: 'rotate(-12 384 319)' }, front);

  // monitor de lado (vista 3/4): el contenido plano 120x118 se proyecta con una matriz
  const M = { a: 0.9, b: 0.14, x0: 14, y0: 250 };
  const P = (x: number, y: number) => `${(M.x0 + M.a * x).toFixed(1)},${(M.y0 + M.b * x + y).toFixed(1)}`;
  const monitor = el('g', { id: 'monitor' }, front);
  el('rect', { x: 64, y: 370, width: 14, height: 30, fill: '#4a5478' }, monitor);
  el('ellipse', { cx: 72, cy: 401, rx: 32, ry: 6, fill: '#2b3350' }, monitor);
  el('polygon', { points: [P(-6, -6), P(126, -6), P(126, 124), P(-6, 124)].join(' '), fill: '#1d2238' }, monitor);
  el('polygon', { points: [P(0, 0), P(120, 0), P(120, 118), P(0, 118)].join(' '), fill: '#eef6ff' }, monitor);
  el('g', { id: 'monitor-contenido', transform: `matrix(${M.a} ${M.b} 0 1 ${M.x0} ${M.y0})` }, monitor);
  // brillo de la pantalla
  el('polygon', { points: [P(0, 0), P(120, 0), P(120, 118), P(0, 118)].join(' '), fill: '#7fd3ff', opacity: 0.08 }, monitor);
  renderMonitor({});
}

export interface MonitorState {
  query: string;
  results: string[];
  status: 'idle' | 'buscando' | 'resultados';
}

let monitorState: MonitorState = { query: '', results: [], status: 'idle' };

export function getMonitorState(): MonitorState {
  return monitorState;
}

/** Pinta en el monitor del escritorio la búsqueda en curso y los títulos encontrados. */
export function renderMonitor(state: Partial<MonitorState>) {
  monitorState = { ...monitorState, ...state };
  const g = document.getElementById('monitor-contenido');
  if (!g) return;
  g.replaceChildren();
  const { query, results, status } = monitorState;
  const txt = (x: number, y: number, text: string, size: number, fill: string, weight = 400) => {
    const t = el('text', { x, y, 'font-size': size, fill, 'font-weight': weight, 'font-family': 'system-ui, sans-serif' }, g);
    t.textContent = text.length > 30 ? text.slice(0, 29) + '…' : text;
    return t;
  };
  // barra del navegador con el buscador
  el('rect', { x: 0, y: 0, width: 120, height: 18, fill: '#c9d6ea' }, g);
  el('rect', { x: 6, y: 4, width: 108, height: 10, rx: 5, fill: '#fff' }, g);
  el('circle', { cx: 12, cy: 9, r: 2.5, fill: 'none', stroke: '#5b6b85', 'stroke-width': 1.2 }, g);
  txt(17, 11.8, query || 'Buscar…', 6.5, query ? '#23304a' : '#9aa5b5');
  if (status === 'idle') {
    txt(30, 64, '★ Mark busca', 9, '#5b6b85', 700);
    return;
  }
  if (status === 'buscando' && !results.length) {
    txt(8, 34, 'Buscando…', 8, '#2b9de0', 700);
    for (let i = 0; i < 4; i++) el('rect', { x: 8, y: 44 + i * 16, width: 70 + ((i * 23) % 35), height: 6, rx: 3, fill: '#dbe4f0' }, g);
    return;
  }
  results.slice(0, 4).forEach((title, i) => {
    const y = 30 + i * 22;
    txt(8, y, title, 7, '#1a5fd0', 700);
    el('rect', { x: 8, y: y + 4, width: 100, height: 3.5, rx: 1.5, fill: '#dbe4f0' }, g);
    el('rect', { x: 8, y: y + 10, width: 72, height: 3.5, rx: 1.5, fill: '#dbe4f0' }, g);
  });
}
