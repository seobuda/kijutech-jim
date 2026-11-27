// Construcción del SVG de Mark como jerarquía de piezas articuladas y
// aplicación de una Pose a las transformaciones de cada pieza.
import { el, f } from './svg';
import type { Pose } from './pose';

const C = {
  skin: '#ffd6b0',
  skinShade: '#f2b98d',
  ink: '#23304a',
  hair: '#6b3f2a',
  hoodie: '#2bb3a3',
  hoodieDark: '#1f9184',
  pants: '#3d4a8a',
  pantsDark: '#2f3a70',
  shoe: '#f25c54',
  sole: '#ffffff',
  cheek: '#ff8a8a',
  mouth: '#8a2c3c',
  tongue: '#ff7b8a',
};

// Medidas del esqueleto
const UPPER_ARM = 56;
const FOREARM = 52;
const THIGH = 70;
const SHIN = 64;
const SHOULDER_X = 50;
const SHOULDER_Y = -132;
const NECK_Y = -150;
const HIP_X = 26;
const HEAD_CY = -84; // centro de la cabeza relativo al cuello

interface Limb {
  root: SVGGElement;
  joint: SVGGElement;
  end: SVGGElement;
  side: 1 | -1; // 1 = izquierda de pantalla, -1 = derecha
  baseX: number;
  baseY: number;
}

interface Eye {
  group: SVGGElement; // apertura (escala vertical)
  closed: SVGPathElement; // línea del ojo cerrado
  pupil: SVGGElement;
  lid: SVGRectElement;
  cx: number;
}

export class MarkRig {
  readonly root: SVGGElement;
  private torso: SVGGElement;
  private head: SVGGElement;
  private arms: { L: Limb; R: Limb };
  private legs: { L: Limb; R: Limb };
  private fingers: { L: SVGGElement; R: SVGGElement };
  private eyes: { L: Eye; R: Eye };
  private brows: { L: SVGPathElement; R: SVGPathElement };
  private mouth: SVGPathElement;
  private mouthClip: SVGPathElement;
  private mouthLine: SVGPathElement;
  private tongue: SVGEllipseElement;
  private teeth: SVGRectElement;
  private cheeks: SVGGElement;
  private mouthGroup: SVGGElement;
  private features: SVGGElement;
  private ears: SVGGElement[] = [];
  private hair: SVGGElement;
  private nose: SVGEllipseElement;

  constructor(parent: SVGElement, defs: SVGDefsElement) {
    this.root = el('g', { id: 'mark' }, parent);

    // Sombra en el suelo
    el('ellipse', { cx: 0, cy: 158, rx: 78, ry: 11, fill: '#23304a', opacity: 0.13 }, this.root);

    // --- Piernas (detrás del torso) ---
    this.legs = { L: this.buildLeg(1), R: this.buildLeg(-1) };

    // Pantalón: cadera
    el('path', {
      d: 'M -54,-24 Q 0,-30 54,-24 L 56,8 Q 30,18 0,10 Q -30,18 -56,8 Z',
      fill: C.pants,
    }, this.root);

    // --- Torso ---
    this.torso = el('g', { id: 'torso' }, this.root);
    el('path', {
      d: 'M -58,-4 C -64,-60 -64,-112 -48,-140 Q 0,-160 48,-140 C 64,-112 64,-60 58,-4 Q 0,6 -58,-4 Z',
      fill: C.hoodie,
      stroke: C.hoodieDark,
      'stroke-width': 3,
    }, this.torso);
    // bolsillo canguro
    el('path', {
      d: 'M -34,-14 L -26,-54 Q 0,-60 26,-54 L 34,-14 Z',
      fill: C.hoodieDark,
      opacity: 0.55,
    }, this.torso);
    // franja inferior
    el('path', { d: 'M -58,-10 Q 0,0 58,-10', stroke: C.hoodieDark, 'stroke-width': 6, fill: 'none' }, this.torso);
    // cordones
    el('path', { d: 'M -12,-140 L -15,-108', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round' }, this.torso);
    el('path', { d: 'M 12,-140 L 15,-108', stroke: '#fff', 'stroke-width': 4, 'stroke-linecap': 'round' }, this.torso);
    // cuello
    el('ellipse', { cx: 0, cy: NECK_Y + 6, rx: 22, ry: 10, fill: C.skinShade }, this.torso);

    // --- Cabeza ---
    this.head = el('g', { id: 'head' }, this.torso);
    const face = el('g', { transform: `translate(0 ${HEAD_CY})` }, this.head);
    // orejas
    for (const s of [-1, 1]) {
      const ear = el('g', {}, face);
      el('ellipse', { cx: s * 82, cy: 6, rx: 17, ry: 21, fill: C.skin, stroke: C.skinShade, 'stroke-width': 3 }, ear);
      el('ellipse', { cx: s * 84, cy: 6, rx: 8, ry: 11, fill: C.skinShade }, ear);
      this.ears.push(ear);
    }
    el('ellipse', { cx: 0, cy: 0, rx: 84, ry: 78, fill: C.skin, stroke: C.skinShade, 'stroke-width': 3 }, face);
    // pelo
    this.hair = el('g', {}, face);
    el('path', {
      d: 'M -80,-14 C -88,-66 -44,-82 0,-80 C 44,-82 88,-66 80,-14 C 70,-38 54,-48 34,-44 C 20,-56 -6,-58 -22,-48 C -42,-54 -68,-42 -80,-14 Z',
      fill: C.hair,
    }, this.hair);
    el('path', {
      d: 'M -6,-78 C -14,-104 10,-118 26,-104 C 18,-108 8,-102 10,-90',
      fill: 'none',
      stroke: C.hair,
      'stroke-width': 9,
      'stroke-linecap': 'round',
    }, this.hair);

    // rasgos de la cara: se desplazan juntos al girar la cabeza (efecto 3/4)
    this.features = el('g', {}, face);

    // mejillas
    this.cheeks = el('g', {}, this.features);
    for (const s of [-1, 1]) el('ellipse', { cx: s * 52, cy: 26, rx: 13, ry: 9, fill: C.cheek }, this.cheeks);

    // ojos
    this.eyes = { L: this.buildEye(this.features, defs, -30, 'L'), R: this.buildEye(this.features, defs, 30, 'R') };

    // cejas
    const brow = (x: number) =>
      el('path', {
        d: 'M -14,3 Q 0,-6 14,3',
        fill: 'none',
        stroke: C.hair,
        'stroke-width': 7,
        'stroke-linecap': 'round',
        'data-x': x,
      }, this.features);
    this.brows = { L: brow(-30), R: brow(30) };

    // nariz
    this.nose = el('ellipse', { cx: 0, cy: 16, rx: 9, ry: 7, fill: C.skinShade }, this.features);

    // boca
    this.mouthGroup = el('g', {}, this.features);
    const clip = el('clipPath', { id: 'mouth-clip' }, defs);
    this.mouthClip = el('path', {}, clip);
    this.mouth = el('path', { fill: C.mouth }, this.mouthGroup);
    const inner = el('g', { 'clip-path': 'url(#mouth-clip)' }, this.mouthGroup);
    this.teeth = el('rect', { x: -14, y: -10, width: 28, height: 8, rx: 3, fill: '#fff' }, inner);
    this.tongue = el('ellipse', { cx: 0, cy: 22, rx: 14, ry: 9, fill: C.tongue }, inner);
    // contorno por encima del interior
    this.mouthLine = el('path', {
      fill: 'none',
      stroke: C.ink,
      'stroke-width': 3.5,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
    }, this.mouthGroup);

    // --- Brazos (delante del torso) ---
    this.fingers = { L: el('g'), R: el('g') };
    this.arms = { L: this.buildArm(1), R: this.buildArm(-1) };
  }

  private buildEye(face: SVGGElement, defs: SVGDefsElement, cx: number, id: string): Eye {
    const cy = -4;
    const pos = el('g', { transform: `translate(${cx} ${cy})` }, face);
    const group = el('g', {}, pos);
    const clip = el('clipPath', { id: `eye-clip-${id}` }, defs);
    el('ellipse', { cx: 0, cy: 0, rx: 19, ry: 24 }, clip);
    el('ellipse', { cx: 0, cy: 0, rx: 19, ry: 24, fill: '#fff' }, group);
    const inner = el('g', { 'clip-path': `url(#eye-clip-${id})` }, group);
    const pupil = el('g', {}, inner);
    el('circle', { cx: 0, cy: 2, r: 11, fill: C.ink }, pupil);
    el('circle', { cx: 4, cy: -3, r: 4, fill: '#fff' }, pupil);
    el('circle', { cx: -3, cy: 7, r: 1.8, fill: '#fff', opacity: 0.8 }, pupil);
    const lid = el('rect', { x: -22, y: -26, width: 44, height: 0, fill: C.skin }, inner);
    el('ellipse', { cx: 0, cy: 0, rx: 19, ry: 24, fill: 'none', stroke: C.ink, 'stroke-width': 3 }, group);
    const closed = el('path', {
      d: 'M -17,0 Q 0,11 17,0',
      fill: 'none',
      stroke: C.ink,
      'stroke-width': 4,
      'stroke-linecap': 'round',
      opacity: 0,
    }, pos);
    return { group, closed, pupil, lid, cx };
  }

  private buildArm(side: 1 | -1): Limb {
    const baseX = -side * SHOULDER_X;
    const root = el('g', { class: 'arm' }, this.torso);
    const sleeve = { stroke: C.hoodie, 'stroke-width': 25, 'stroke-linecap': 'round', fill: 'none' };
    const outline = { ...sleeve, stroke: C.hoodieDark, 'stroke-width': 30 };
    el('line', { x1: 0, y1: 0, x2: 0, y2: UPPER_ARM, ...outline }, root);
    el('line', { x1: 0, y1: 0, x2: 0, y2: UPPER_ARM, ...sleeve }, root);
    const joint = el('g', { transform: `translate(0 ${UPPER_ARM})` }, root);
    el('line', { x1: 0, y1: 0, x2: 0, y2: FOREARM - 8, ...outline }, joint);
    el('line', { x1: 0, y1: 0, x2: 0, y2: FOREARM - 8, ...sleeve }, joint);
    el('circle', { cx: 0, cy: 0, r: 12.5, fill: C.hoodie }, joint);
    // puño de la manga
    el('line', { x1: 0, y1: FOREARM - 12, x2: 0, y2: FOREARM - 4, ...sleeve, stroke: C.hoodieDark, 'stroke-width': 27, 'stroke-linecap': 'butt' }, joint);
    const end = el('g', { transform: `translate(0 ${FOREARM})` }, joint);
    // mano: palma + pulgar + dedo índice opcional
    const finger = el('g', {}, end);
    el('rect', { x: -5, y: 8, width: 10, height: 24, rx: 5, fill: C.skin, stroke: C.skinShade, 'stroke-width': 2 }, finger);
    el('ellipse', { cx: side * 12, cy: 4, rx: 6, ry: 9, fill: C.skin, stroke: C.skinShade, 'stroke-width': 2, transform: `rotate(${side * 30} ${side * 12} 4)` }, end);
    el('circle', { cx: 0, cy: 10, r: 15, fill: C.skin, stroke: C.skinShade, 'stroke-width': 2 }, end);
    this.fingers[side === 1 ? 'L' : 'R'] = finger;
    return { root, joint, end, side, baseX, baseY: SHOULDER_Y };
  }

  private buildLeg(side: 1 | -1): Limb {
    const baseX = -side * HIP_X;
    const root = el('g', { class: 'leg' }, this.root);
    const tube = { stroke: C.pants, 'stroke-width': 32, 'stroke-linecap': 'round', fill: 'none' };
    el('line', { x1: 0, y1: 0, x2: 0, y2: THIGH, ...tube }, root);
    const joint = el('g', { transform: `translate(0 ${THIGH})` }, root);
    el('line', { x1: 0, y1: 0, x2: 0, y2: SHIN - 10, ...tube }, joint);
    const end = el('g', { transform: `translate(0 ${SHIN})` }, joint);
    // zapatilla, apuntando un poco hacia fuera
    const s = -side;
    el('path', {
      d: `M ${s * -14},-8 Q ${s * -18},12 ${s * -6},14 L ${s * 30},14 Q ${s * 38},12 ${s * 34},0 Q ${s * 26},-12 ${s * 6},-10 Z`,
      fill: C.shoe,
      stroke: '#c8453e',
      'stroke-width': 2.5,
    }, end);
    el('path', { d: `M ${s * -16},12 L ${s * 36},12`, stroke: C.sole, 'stroke-width': 5, 'stroke-linecap': 'round' }, end);
    return { root, joint, end, side, baseX, baseY: -4 };
  }

  /** Coordenadas (en el SVG del escenario) del centro de la cara, aproximadas. */
  faceCenter(p: Pose): { x: number; y: number } {
    return { x: p.rootX + p.headX, y: p.rootY + (NECK_Y + HEAD_CY) * p.scale + p.headY };
  }

  apply(p: Pose, breath = 0) {
    this.root.setAttribute('transform', `translate(${f(p.rootX)} ${f(p.rootY)}) scale(${f(p.scale)})`);
    const sy = 1 + breath * 0.012;
    this.torso.setAttribute('transform', `rotate(${f(p.bodyRot)}) scale(${f(1 - breath * 0.004)} ${f(sy)})`);
    this.head.setAttribute(
      'transform',
      `translate(${f(p.headX)} ${f(NECK_Y + p.headY)}) rotate(${f(p.headRot)}) scale(1 ${f(1 / sy)})`,
    );

    const limb = (l: Limb, a: number, b: number, c: number) => {
      // l.side = 1 (izquierda de pantalla): positivo hacia fuera = sentido horario en SVG
      l.root.setAttribute('transform', `translate(${l.baseX} ${l.baseY}) rotate(${f(l.side * a)})`);
      const len = l.root.classList.contains('arm') ? UPPER_ARM : THIGH;
      l.joint.setAttribute('transform', `translate(0 ${len}) rotate(${f(l.side * b)})`);
      const len2 = l.root.classList.contains('arm') ? FOREARM : SHIN;
      l.end.setAttribute('transform', `translate(0 ${len2}) rotate(${f(l.side * c)})`);
    };
    limb(this.arms.L, p.armL_sh + breath * 1.2, p.armL_el, p.armL_hand);
    limb(this.arms.R, p.armR_sh + breath * 1.2, p.armR_el, p.armR_hand);
    // los pies se contrarrotan para quedar planos en el suelo
    limb(this.legs.L, p.legL_hip, p.legL_knee, -(p.legL_hip + p.legL_knee));
    limb(this.legs.R, p.legR_hip, p.legR_knee, -(p.legR_hip + p.legR_knee));
    this.fingers.L.setAttribute('transform', `scale(1 ${f(Math.max(0.001, p.handL_point))})`);
    this.fingers.R.setAttribute('transform', `scale(1 ${f(Math.max(0.001, p.handR_point))})`);

    // giro de cabeza (2.5D): los rasgos van hacia el lado al que mira, orejas y pelo al contrario
    const turn = Math.max(-1, Math.min(1, p.headTurn));
    this.features.setAttribute('transform', `translate(${f(turn * 26)} 0)`);
    this.nose.setAttribute('cx', f(turn * 7));
    this.ears[0].setAttribute('transform', `translate(${f(-turn * 9 + (turn > 0 ? turn * 6 : 0))} 0)`);
    this.ears[1].setAttribute('transform', `translate(${f(-turn * 9 + (turn < 0 ? turn * 6 : 0))} 0)`);
    this.hair.setAttribute('transform', `translate(${f(turn * 5)} 0)`);

    // ojos (el más alejado se estrecha al girar)
    const eye = (e: Eye, open: number, lid: number) => {
      const o = Math.max(0.06, Math.min(1, open));
      const far = e.cx < 0 ? Math.max(0, turn) : Math.max(0, -turn);
      e.group.setAttribute('transform', `scale(${f(p.eyeScale * (1 - far * 0.28))} ${f(o * p.eyeScale)})`);
      // por debajo de ~25 % de apertura se funde con una línea de pestaña curva
      const shut = Math.max(0, Math.min(1, (0.28 - o) / 0.18));
      e.group.setAttribute('opacity', f(1 - shut));
      e.closed.setAttribute('opacity', f(shut));
      e.pupil.setAttribute('transform', `translate(${f(p.pupilX * 7)} ${f(p.pupilY * 8)})`);
      e.lid.setAttribute('height', f(Math.max(0, Math.min(1, lid)) * 52));
    };
    eye(this.eyes.L, p.eyeL_open, p.lidL);
    eye(this.eyes.R, p.eyeR_open, p.lidR);

    // cejas: rot positivo = extremo interior baja
    this.brows.L.setAttribute('transform', `translate(-30 ${f(-42 + p.browL_y)}) rotate(${f(p.browL_rot)})`);
    this.brows.R.setAttribute('transform', `translate(30 ${f(-42 + p.browR_y)}) rotate(${f(-p.browR_rot)})`);

    this.cheeks.setAttribute('opacity', f(p.blush));

    // boca
    const o = Math.max(0, Math.min(1, p.mouthOpen));
    const s = Math.max(-1, Math.min(1, p.mouthSmile));
    const w = p.mouthW * (1 - o * 0.18);
    const cy = -s * 7;
    const up = s * 9 - o * 8;
    const lo = s * 9 + 4 + o * 38;
    const d = `M ${f(-w)},${f(cy)} Q 0,${f(up)} ${f(w)},${f(cy)} Q 0,${f(lo)} ${f(-w)},${f(cy)} Z`;
    this.mouth.setAttribute('d', d);
    this.mouthClip.setAttribute('d', d);
    this.mouthLine.setAttribute('d', d);
    this.mouthGroup.setAttribute('transform', `translate(${f(p.mouthX)} 42)`);
    this.teeth.setAttribute('y', f(Math.min(cy, up) - 2));
    this.teeth.setAttribute('opacity', f(Math.min(1, o * 3)));
    this.tongue.setAttribute('cy', f(cy + o * 26 + 6));
  }
}
