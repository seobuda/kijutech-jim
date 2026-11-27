// Bucle de animación: combina la pose base (escena), las capas de expresión y gesto,
// interpola suavemente hacia el objetivo y añade la capa siempre activa
// (respiración, parpadeo, movimientos de cabeza, mirada).
import { BASE_POSE, POSE_KEYS, clonePose, type Pose } from './pose';
import type { MarkRig } from './mark';
import { EXPRESSION_POSES, type Expresion } from './expressions';
import { GESTURES, RELATIVE_KEYS, type Gesto } from './gestures';

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

interface ActiveGesture {
  name: Gesto;
  start: number;
  stopAt: number | null;
  done: () => void;
}

/** Una capa modifica la pose objetivo en cada fotograma. */
export type Layer = (target: Pose, t: number) => void;

// Canales que necesitan responder más rápido que el resto
const FAST = new Set<keyof Pose>(['mouthOpen', 'pupilX', 'pupilY', 'eyeL_open', 'eyeR_open']);

export class Animator {
  base: Pose = clonePose(BASE_POSE);
  current: Pose = clonePose(BASE_POSE);
  readonly layers = new Map<string, Layer>();
  /** Valor externo de apertura de boca (lip-sync), 0..1 */
  mouthLevel = 0;
  blinkCount = 0;
  frames = 0;

  private lookTarget: { x: number; y: number } | null = null;
  private lastPointer = 0;
  private wander = { x: 0, y: 0, next: 0 };
  private blinkStart = -1;
  private nextBlink = 2;
  private doubleBlink = false;
  private last = 0;
  private raf = 0;

  expression: Expresion = 'neutral';
  private gesture: ActiveGesture | null = null;

  get gestureName(): Gesto | null {
    return this.gesture?.name ?? null;
  }

  setExpression(name: Expresion) {
    this.expression = name;
  }

  /** Lanza un gesto. Resuelve cuando termina (o cuando se detiene, si es en bucle). */
  playGesture(name: Gesto): Promise<void> {
    this.gesture?.done();
    return new Promise((resolve) => {
      this.gesture = { name, start: this.last, stopAt: null, done: resolve };
    });
  }

  /** Detiene el gesto actual con una salida suave. */
  stopGesture() {
    const g = this.gesture;
    if (g && g.stopAt === null) g.stopAt = this.last - g.start;
  }

  /** Copia al instante los valores de cuerpo de la base (para cambios de escena ocultos por el humo). */
  snapToBase() {
    this.current = { ...this.current, ...this.base, ...pickFace(this.current) };
  }

  constructor(private rig: MarkRig, private svg: SVGSVGElement) {
    const onPointer = (e: PointerEvent) => this.lookAtClient(e.clientX, e.clientY);
    window.addEventListener('pointermove', onPointer, { passive: true });
    window.addEventListener('pointerdown', onPointer, { passive: true });
  }

  start() {
    const loop = (ms: number) => {
      this.tick(ms / 1000);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
  }

  lookAtClient(cx: number, cy: number) {
    const ctm = this.svg.getScreenCTM();
    if (!ctm) return;
    const pt = new DOMPoint(cx, cy).matrixTransform(ctm.inverse());
    this.lookTarget = { x: pt.x, y: pt.y };
    this.lastPointer = performance.now() / 1000;
  }

  private tick(t: number) {
    const dt = this.last ? Math.min(0.1, t - this.last) : 1 / 60;
    this.last = t;
    this.frames++;

    // 1) Objetivo = base de la escena + capas (expresión, gesto, ...)
    const target = clonePose(this.base);
    Object.assign(target, EXPRESSION_POSES[this.expression]);
    for (const layer of this.layers.values()) layer(target, t);
    this.applyGesture(target, t);

    // 2) Mirada: sigue el puntero; si está quieto, vaga por la escena
    let look = { x: 0, y: 0.1 };
    if (this.lookTarget && t - this.lastPointer < 4) {
      const c = this.rig.faceCenter(this.current);
      const dx = this.lookTarget.x - c.x;
      const dy = this.lookTarget.y - c.y;
      const dist = Math.hypot(dx, dy) || 1;
      const k = Math.min(1, dist / 140);
      look = { x: (dx / dist) * k, y: (dy / dist) * k };
    } else {
      if (t > this.wander.next) {
        const centered = Math.random() < 0.55;
        this.wander = {
          x: centered ? 0 : (Math.random() * 2 - 1) * 0.8,
          y: centered ? 0.1 : (Math.random() * 2 - 1) * 0.5,
          next: t + 1.5 + Math.random() * 3,
        };
      }
      look = this.wander;
    }
    // las capas pueden fijar la mirada (p. ej. "pensar" mira arriba); si no, usamos el puntero
    if (target.pupilX === this.base.pupilX && target.pupilY === this.base.pupilY) {
      target.pupilX = look.x;
      target.pupilY = look.y;
    }

    // 3) Interpolación suave (exponencial) hacia el objetivo
    const slow = 1 - Math.exp(-dt * 7);
    const fast = 1 - Math.exp(-dt * 18);
    for (const k of POSE_KEYS) {
      const a = FAST.has(k) ? fast : slow;
      this.current[k] += (target[k] - this.current[k]) * a;
    }

    // 4) Capa siempre activa (aditiva, no se interpola)
    const out = clonePose(this.current);
    const breath = Math.sin((t * 2 * Math.PI) / 3.6);
    out.rootY += breath * 1.2;
    out.headRot += 2.2 * Math.sin(t * 0.7) + 1.1 * Math.sin(t * 1.9 + 1);
    out.headY += 1.2 * Math.sin(t * 1.3);
    out.headX += 1.0 * Math.sin(t * 0.45);
    out.rootX += 1.2 * Math.sin(t * 0.5);
    out.armL_el -= 2 * breath;
    out.armR_el -= 2 * breath;

    // parpadeo aleatorio (cierre-apertura de ~150 ms, a veces doble)
    if (this.blinkStart < 0 && t > this.nextBlink) {
      this.blinkStart = t;
      this.blinkCount++;
    }
    if (this.blinkStart >= 0) {
      const p = (t - this.blinkStart) / 0.16;
      if (p >= 1) {
        this.blinkStart = -1;
        if (!this.doubleBlink && Math.random() < 0.2) {
          this.doubleBlink = true;
          this.nextBlink = t + 0.12;
        } else {
          this.doubleBlink = false;
          this.nextBlink = t + 2 + Math.random() * 4;
        }
      } else {
        const closed = 1 - Math.abs(p * 2 - 1); // 0 -> 1 -> 0
        out.eyeL_open *= 1 - closed;
        out.eyeR_open *= 1 - closed;
      }
    }

    // lip-sync aditivo
    out.mouthOpen = Math.min(1, out.mouthOpen + this.mouthLevel);

    this.rig.apply(out, breath);
    this.renderedPose = out;
  }

  renderedPose: Pose = clonePose(BASE_POSE);

  private applyGesture(target: Pose, t: number) {
    const g = this.gesture;
    if (!g) return;
    const def = GESTURES[g.name];
    const s = t - g.start;
    let w = smoothstep(0, 0.28, s);
    let finished = false;
    if (def.loop) {
      if (g.stopAt !== null) {
        w *= 1 - smoothstep(g.stopAt, g.stopAt + 0.3, s);
        finished = s > g.stopAt + 0.3;
      }
    } else {
      const end = g.stopAt !== null ? Math.min(def.duration, g.stopAt + 0.3) : def.duration;
      w *= smoothstep(0, 0.3, end - s);
      finished = s >= end;
    }
    if (finished) {
      this.gesture = null;
      g.done();
      return;
    }
    const p = def.loop ? (s / def.duration) % 1 : Math.min(1, s / def.duration);
    const values = def.pose(p, s);
    for (const [k, v] of Object.entries(values) as [keyof Pose, number][]) {
      const goal = RELATIVE_KEYS.has(k) ? target[k] + v : v;
      target[k] += (goal - target[k]) * w;
    }
  }
}

const FACE_KEYS: (keyof Pose)[] = [
  'eyeL_open', 'eyeR_open', 'eyeScale', 'lidL', 'lidR', 'pupilX', 'pupilY',
  'browL_y', 'browR_y', 'browL_rot', 'browR_rot', 'mouthW', 'mouthOpen', 'mouthSmile', 'mouthX', 'blush',
];
function pickFace(p: Pose): Partial<Pose> {
  const out: Partial<Pose> = {};
  for (const k of FACE_KEYS) out[k] = p[k];
  return out;
}
