// Lenguaje corporal automático según lo que esté haciendo Mark:
// - hablando: gestos de manos al explicar, cabeceos y cejas en los golpes de voz, miradas
// - pensando: mira hacia arriba, mano a la barbilla
// - escuchando: atento, cabeza ladeada, asiente de vez en cuando
// - trabajando: mira el monitor del escritorio mientras teclea
// Es una capa del animador: modifica la pose objetivo; los gestos de las herramientas van encima.
import type { Pose } from './pose';
import type { Animator } from './animator';

export type Mode = 'reposo' | 'escuchando' | 'pensando' | 'hablando' | 'trabajando';
export type SentenceKind = 'normal' | 'pregunta' | 'exclamacion';

type ArmPose = Partial<Pick<Pose, 'armL_sh' | 'armL_el' | 'armL_hand' | 'armR_sh' | 'armR_el' | 'armR_hand' | 'bodyRot'>>;

// Repertorio de gestos al hablar (ángulos con la convención espejo: positivo = hacia fuera)
const TALK_POSES: { pose: ArmPose; weight: number }[] = [
  // explica con la mano derecha de la pantalla, palma arriba
  { pose: { armR_sh: 22, armR_el: 60, armR_hand: 28, bodyRot: -1.5 }, weight: 3 },
  // explica con la izquierda
  { pose: { armL_sh: 22, armL_el: 60, armL_hand: 28, bodyRot: 1.5 }, weight: 3 },
  // las dos manos abiertas
  { pose: { armL_sh: 20, armL_el: 48, armL_hand: 26, armR_sh: 20, armR_el: 48, armR_hand: 26 }, weight: 2 },
  // manos juntas delante
  { pose: { armL_sh: 12, armL_el: -78, armL_hand: -12, armR_sh: 12, armR_el: -78, armR_hand: -12 }, weight: 2 },
  // mano en el pecho ("yo")
  { pose: { armR_sh: -5, armR_el: -100, armR_hand: -10 }, weight: 1 },
  // una mano a media altura, la otra baja
  { pose: { armR_sh: 24, armR_el: 30, armR_hand: 10, armL_sh: 10 }, weight: 2 },
  // brazos relajados (pausa)
  { pose: {}, weight: 2 },
];
const TOTAL_WEIGHT = TALK_POSES.reduce((s, p) => s + p.weight, 0);

function pickTalkPose(exclude: ArmPose | null): ArmPose {
  for (let tries = 0; tries < 5; tries++) {
    let r = Math.random() * TOTAL_WEIGHT;
    for (const p of TALK_POSES) {
      r -= p.weight;
      if (r <= 0) {
        if (p.pose !== exclude) return p.pose;
        break;
      }
    }
  }
  return TALK_POSES[0].pose;
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export class Behavior {
  mode: Mode = 'reposo';
  /** Lado donde está el monitor en el escritorio (-1 = izquierda de la pantalla). */
  monitorSide = -1;
  /** Nivel de voz del usuario (0..1) en modo conversación, para asentir mientras habla. */
  userLevel = 0;
  readonly stats = { gestures: 0, nods: 0, glances: 0 };

  private modeSince = 0;
  private now = 0;
  // hablando
  private talkPose: ArmPose = {};
  private nextTalkPose = 0;
  private intensity = 1;
  private nod = 0; // impulso de cabeceo (decae)
  private brow = 0; // impulso de cejas (decae)
  private lastLevel = 0;
  private lastNodAt = 0;
  private glance = { x: 0, turn: 0, until: 0 };
  private sentence: SentenceKind = 'normal';
  private sentenceAt = 0;
  // escuchando
  private nextListenNod = 0;
  private lookAtMonitor = true;

  constructor(private animator: Animator) {
    animator.layers.set('comportamiento', (target, t) => this.apply(target, t));
  }

  setMode(mode: Mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    this.modeSince = this.now;
    if (mode === 'hablando') this.nextTalkPose = this.now + 0.15;
    if (mode === 'escuchando') this.nextListenNod = this.now + 1.5 + Math.random() * 2;
  }

  /** Llamar al empezar cada frase que dice Mark. */
  sentenceStart(text: string) {
    const t = text.trim();
    this.sentence = /\?\s*$/.test(t) ? 'pregunta' : /!\s*$/.test(t) ? 'exclamacion' : 'normal';
    this.sentenceAt = this.now;
    this.intensity = this.sentence === 'exclamacion' ? 1.35 : 1;
    // gesto nuevo al empezar la frase, y a veces una mirada de lado "pensando lo que dice"
    this.nextTalkPose = this.now + 0.05;
    this.nod = Math.max(this.nod, 0.5); // cada frase empieza con un pequeño cabeceo
    this.stats.nods++;
    if (this.sentence === 'pregunta') this.brow = 1;
    if (Math.random() < 0.3) {
      const side = Math.random() < 0.5 ? -1 : 1;
      this.glance = { x: side * 0.7, turn: side * 0.22, until: this.now + 0.5 + Math.random() * 0.4 };
      this.stats.glances++;
    }
  }

  /** Mientras trabaja: mirar al monitor (teclear/leer) o a cámara (contarlo). */
  setLookAtMonitor(v: boolean) {
    this.lookAtMonitor = v;
  }

  private apply(target: Pose, t: number) {
    const dt = this.now ? Math.min(0.1, t - this.now) : 0;
    this.now = t;
    const since = t - this.modeSince;
    switch (this.mode) {
      case 'hablando':
        this.talking(target, t, dt);
        break;
      case 'pensando':
        this.thinking(target, t, since);
        break;
      case 'escuchando':
        this.listening(target, t);
        break;
      case 'trabajando':
        this.working(target, t);
        break;
    }
    // impulsos que decaen (cabeceo y cejas)
    this.nod *= Math.exp(-dt * 6);
    this.brow *= Math.exp(-dt * 3);
    target.headY += this.nod * 6;
    target.headRot += this.nod * 1.5;
    target.browL_y -= this.brow * 7;
    target.browR_y -= this.brow * 7;
  }

  private talking(target: Pose, t: number, dt: number) {
    // cambio de gesto cada 0,9-2,2 s
    if (t >= this.nextTalkPose) {
      this.talkPose = pickTalkPose(this.talkPose);
      this.nextTalkPose = t + 1.2 + Math.random() * 1.4;
      this.stats.gestures++;
    }
    const level = this.animator.mouthLevel;
    // golpe de voz: cabeceo y, a veces, cejas arriba
    if (level > 0.32 && this.lastLevel <= 0.18 && t - this.lastNodAt > 0.35) {
      this.lastNodAt = t;
      this.nod = Math.min(1.2, this.nod + 0.6 * this.intensity);
      this.stats.nods++;
      if (Math.random() < 0.3) this.brow = Math.max(this.brow, 0.7);
    }
    this.lastLevel = level;

    // brazos: la pose elegida con un pequeño "rebote" al ritmo de la voz
    const beat = level * 8 * this.intensity;
    for (const [k, v] of Object.entries(this.talkPose) as [keyof Pose, number][]) {
      let val = v;
      if (k.endsWith('_el')) val += Math.sign(v || 1) * beat;
      target[k] = lerp(target[k], val, 0.9);
    }
    target.bodyRot += Math.sin(t * 1.7) * 0.8 * this.intensity;

    // mirada: a cámara, con miradas breves de lado
    if (t < this.glance.until) {
      target.pupilX = this.glance.x;
      target.pupilY = -0.2;
      target.headTurn += this.glance.turn;
    } else {
      target.pupilX = 0.001 + Math.sin(t * 0.9) * 0.08;
      target.pupilY = 0.05;
    }
    // pregunta: cabeza ladeada al final de la frase
    if (this.sentence === 'pregunta') target.headRot += 5 * Math.min(1, (t - this.sentenceAt) / 0.8);
    void dt;
  }

  private thinking(target: Pose, t: number, since: number) {
    // al principio mira arriba de lado; si tarda, se lleva la mano a la barbilla
    const k = Math.min(1, since / 0.6);
    target.pupilX = 0.55;
    target.pupilY = -0.8;
    target.headTurn += 0.25 * k;
    target.headRot += 6 * k;
    target.browL_y -= 6 * k;
    target.browR_y += 2 * k;
    target.mouthW = lerp(target.mouthW, 13, k);
    target.mouthX += 6 * k;
    if (since > 1.2) {
      const h = Math.min(1, (since - 1.2) / 0.5);
      target.armR_sh = lerp(target.armR_sh, -35, h);
      target.armR_el = lerp(target.armR_el, -133, h);
      target.armR_hand = lerp(target.armR_hand, -20 + 4 * Math.sin(t * 2), h);
    }
  }

  private listening(target: Pose, t: number) {
    // atento: cabeza algo ladeada, cejas un poco arriba, asiente de vez en cuando
    target.headRot += 4;
    target.bodyRot -= 1;
    target.browL_y -= 3;
    target.browR_y -= 3;
    const speaking = this.userLevel > 0.15;
    if (t >= this.nextListenNod) {
      this.nod = Math.max(this.nod, speaking ? 0.8 : 0.4);
      this.nextListenNod = t + (speaking ? 1.2 + Math.random() * 1.5 : 3 + Math.random() * 3);
    }
  }

  private working(target: Pose, t: number) {
    if (this.lookAtMonitor) {
      // mira la pantalla del monitor, de lado
      target.headTurn += 0.65 * this.monitorSide;
      target.pupilX = 0.85 * this.monitorSide;
      target.pupilY = 0.1 + Math.sin(t * 2.3) * 0.12; // lee línea a línea
      target.headRot += -3 * this.monitorSide;
    }
  }
}
