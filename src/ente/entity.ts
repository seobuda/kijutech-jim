// El ente: miles de glifos (0, 1 y símbolos) que forman un cuerpo vivo sobre negro, con dos ojos
// que conserva siempre. Aquí vive su comportamiento: mirada, gestos, tacto, ánimo y formas.
// El cuerpo lo pinta cuerpo.ts en 3D (WebGL) y encima una capa 2D pone los ojos y los hilos. Sin
// WebGL, esa misma capa dibuja el cuerpo antiguo: cada glifo es un muelle que persigue su punto.
import { Cuerpo } from './cuerpo';
import { forma3d, type EstadoForma } from './formas3d';
import { PUNTOS } from './cuerpo';
import { claveCuerpo, describeCuerpo, dinCero, medidas, type Caja, type CuerpoInvento, type Rotulo } from './inventos/cuerpos';
import { situa, F, TIPO } from './nube';
import { Satelites } from './satelites';
import { buildShape, type Shape, type ShapePoint, type ShapeSpec } from './shapes';

export type EnteMode = 'reposo' | 'escuchando' | 'pensando' | 'hablando' | 'trabajando';
export type EnteExpression = 'neutral' | 'alegre' | 'sorprendido' | 'pensativo' | 'triste' | 'guiño';

const GLYPHS = ['0', '1', '0', '1', '0', '1', '0', '1', '{', '}', '<', '>', '/', '*', '+', '=', ';', '#', 'λ', 'Δ'];
const BINARY = 8; // los primeros 8 son ceros y unos (los más frecuentes)
const ATLAS_FONT = 'ui-monospace,"SF Mono",Menlo,Consolas,"Roboto Mono",monospace';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** destino local actual y el siguiente (se cambia al llegar su turno) */
  tx: number;
  ty: number;
  b: number;
  a: number;
  r: number;
  nx: number;
  ny: number;
  nb: number;
  na: number;
  nr: number;
  switchAt: number;
  /** activo en la forma; si no, es "polvo" que flota por la pantalla */
  on: boolean;
  nextOn: boolean;
  g: number;
  s: number;
  p1: number;
  p2: number;
  /** profundidad (px) para el giro 3D: actual y la de la forma siguiente */
  z: number;
  nz: number;
  /** destino del polvo (px de pantalla) */
  dx: number;
  dy: number;
}

/** Texto para lectores de pantalla: qué forma tiene ahora el ente. */
export function describeShape(spec: ShapeSpec): string {
  switch (spec.kind) {
    case 'emoji':
      return `El ente con forma de ${spec.emoji}`;
    case 'texto':
      return `El ente muestra ${spec.texto}`;
    case 'objetos':
      return `El ente dividido en ${spec.cantidad} ${spec.emoji}`;
    case 'reloj':
      return 'El ente convertido en reloj de arena';
    case 'corro':
      return 'El ente con sus ayudantes';
    case 'mapa':
      return 'El ente con el mapa de tus ideas';
    case 'marco':
      return 'El ente enmarca lo que ha encontrado';
    case 'lista':
      return 'El ente, pequeño, junto a una lista';
    case 'buscando':
      return 'El ente buscando en internet';
    case 'escena':
      return spec.escena.tipo === 'sistema_solar' ? 'El ente es el Sol, con los planetas girando a su alrededor' : spec.escena.tipo === 'galaxia' ? 'El ente es el centro de una galaxia que gira' : `El ente en el centro, con ${spec.escena.cuerpos.map((c) => c.nombre).join(', ')} girando a su alrededor`;
    case 'dibujo':
      return 'El ente hace un dibujo';
    case 'invento':
      return describeCuerpo(spec.cuerpo);
    default:
      return 'El ente, un ser hecho de código';
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex);
  return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : [94, 242, 200];
}
const mix = (a: [number, number, number], b: [number, number, number], t: number) =>
  a.map((v, i) => Math.round(v + (b[i] - v) * t)) as [number, number, number];
const rgb = (c: [number, number, number], alpha = 1) => `rgba(${c[0]},${c[1]},${c[2]},${alpha})`;

export class Entity {
  mode: EnteMode = 'reposo';
  expression: EnteExpression = 'neutral';
  /** volumen de su voz 0..1 (lo escribe VoiceSpeaker) */
  mouthLevel = 0;
  /** volumen de la voz del usuario 0..1 (modo conversación) */
  userLevel = 0;
  /** fracción de tiempo que queda (forma reloj) */
  timerFraction = 1;
  readonly stats = { frames: 0, transforms: 0, blinks: 0, fps: 0, particles: 0, active: 0, nods: 0, shakes: 0, jumps: 0, pets: 0, beats: 0, startles: 0, yawns: 0, spins: 0 };
  /** Toques sobre el cuerpo (los maneja main/talk): tap, doble toque, mantener, acariciar, pellizcar. */
  onTouch: (ev: { type: 'tap' | 'doubletap' | 'longpress' | 'pet' | 'pinch'; x: number; y: number; scale?: number }) => void = () => {};
  /** escala que pone el usuario pellizcando (vuelve sola a 1) */
  private userScale = 1;
  private userScaleTarget = 1;
  private pointers = new Map<number, { x: number; y: number }>();
  private pinch: { d0: number; s0: number } | null = null;
  private press = { x0: 0, y0: 0, t0: 0, moved: 0, long: false, timer: 0 };
  private lastTap = { t: -10, x: 0, y: 0 };
  private petAcc = 0;
  private lastPet = -10;
  private happyUntil = 0;
  private wideUntil = 0;
  // saltos, latidos de baile, giros y bostezos
  private bounce = 0;
  private bounceV = 0;
  private flashLevel = 0;
  private spinStart = -1;
  private yawnStart = -1;
  danceUntil = 0;
  /** ruido fuerte en la sala: se "tapa los oídos" */
  covered = false;
  /** 'mesa': foco largo sin tocarlo; 15 fps, más tenue y con una deriva lenta (cuida la OLED) */
  power: 'normal' | 'mesa' = 'normal';
  private powerDim = 1;
  private lastFlashAt = -10;
  private prevMode: EnteMode = 'reposo';
  private thinkSpot = 0;
  shape!: Shape;
  /** última forma pedida (puede no haberse aplicado aún: anticipación) */
  private target!: Shape;

  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private atlas: HTMLCanvasElement = document.createElement('canvas');
  private cell = 0;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private parts: Particle[] = [];
  private max: number;
  private color: [number, number, number] = [94, 242, 200];
  private eyeColor: [number, number, number] = [220, 255, 245];
  private t = 0;
  private last = 0;
  private raf = 0;
  private fpsAcc = { n: 0, t: 0 };
  // centro y escala globales (suavizados)
  private cy = 0;
  private cyTarget = 0;
  private squeeze = 1; // contracción de anticipación
  private squeezeTarget = 1;
  // ojos
  private eye = { x: 0, y: 0, scale: 1 };
  private eyeTarget = { x: 0, y: 0, scale: 1 };
  private look = { x: 0, y: 0 };
  private lookTarget = { x: 0, y: 0 };
  private nextSaccade = 0;
  private blink = 1;
  private blinkAt = 0;
  private blinkStart = -1;
  private winkUntil = 0;
  private prevExpression: EnteExpression = 'neutral';
  private exprMix = { happy: 0, sad: 0, wide: 0, lid: 0 };
  // dedo
  private pointer: { x: number; y: number; active: boolean; at: number } = { x: 0, y: 0, active: false, at: 0 };
  private ripples: { x: number; y: number; t0: number }[] = [];
  private level = 0;
  private uLevel = 0;
  // inclinación del móvil (giroscopio): bruta, referencia que se recoloca despacio y suavizada (-1..1)
  private tiltRaw: { x: number; y: number } | null = null;
  private tiltBase = { x: 0, y: 0 };
  private tilt = { x: 0, y: 0 };
  /** giro actual (rad) aplicado al cuerpo */
  private rot = { yaw: 0, pitch: 0 };
  /** tiempo "ambiental" (respiración, ondas, deriva): va más lento de noche */
  private at = 0;
  // ánimo según la hora
  private baseColor: [number, number, number] = [94, 242, 200];
  mood = { name: 'dia', speed: 1, bright: 1, sleepy: 0 };
  private moodTarget = { speed: 1, bright: 1, sleepy: 0 };
  private tint: { color: [number, number, number]; amount: number } | null = null;
  // asentir mientras le hablas
  private nodStart = -1;
  private lastNod = -10;
  private lowSeen = true;
  private voiceAt = -10;
  private ackPending = false;
  // mareo al sacudir el móvil
  private dizzyUntil = 0;
  // cara del usuario (cámara frontal)
  private face: { x: number; y: number; at: number } | null = null;
  private awayUntil = 0;
  /** la cámara está encendida (si no ve a nadie un rato, se adormila) */
  cameraOn = false;
  private reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  private cuerpo: Cuerpo | null;
  /** ayudantes, actores y temas: los otros cuerpos en pantalla */
  readonly satelites: Satelites;
  private formaId = 0;
  private formaClave = '';
  private visto = 1;
  private eyeZ = 0;
  private eyeZTarget = 0;
  private caos = 0;
  private yaw = 0;
  private pitch = 0;
  private transformTimer = 0;
  /** forma que espera a que acabe la anticipación, y quien espera a que se transforme */
  private proxima: Shape | null = null;
  private suelta: (() => void) | null = null;
  // el cuerpo de una herramienta: lo que se mueve (ahora y a dónde va) sin rehacer la forma
  private din = dinCero();
  private dinMeta = dinCero();
  private angV = 0;
  private dinMueve = false;
  private vuelo = 1;
  private suave = false;
  private poco = 0.2;
  private dadoT0 = -9;
  private plano2d = 0;

  constructor(private host: HTMLElement) {
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'ente-canvas';
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'El ente, un ser hecho de código');
    host.prepend(this.canvas);
    this.cuerpo = Cuerpo.crear(host);
    this.ctx = this.canvas.getContext('2d', { alpha: !!this.cuerpo })!;
    this.satelites = new Satelites(() => ({ x: this.w / 2, y: this.cy, r: this.shape.radius }), this.cuerpo);
    const small = Math.min(screen.width, screen.height) < 500;
    this.max = small ? 1500 : 2200;
    this.resize();
    new ResizeObserver(() => this.resize()).observe(host);
    this.shape = this.construir({ kind: 'orbe' });
    this.initParticles();
    this.bindPointer();
    window.matchMedia?.('(prefers-reduced-motion: reduce)').addEventListener?.('change', (e) => (this.reduced = e.matches));
  }

  /** Forma pedida para este escenario (el reloj de arena, en 3D, se coloca más arriba que el anillo). */
  private construir(spec: ShapeSpec): Shape {
    const s = buildShape(spec, this.w, this.h, this.max);
    if (this.cuerpo && spec.kind === 'reloj') {
      s.radius = Math.min(this.w * 0.36, this.h * 0.29, 150);
      s.fy = (s.radius * 1.12 + 26) / this.h;
      s.eyes = { x: 0, y: -s.radius * 0.42, scale: 0.85 };
    }
    return s;
  }

  /** ¿Se ve en 3D? */
  get en3d() {
    return !!this.cuerpo;
  }

  /** Dónde va la hora cuando es un reloj (px). */
  get relojY() {
    const c = this.center;
    return this.cuerpo ? c.y + c.radius * 1.05 + 46 : c.y + c.radius * 0.28;
  }

  // ---------- API ----------

  start() {
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.max(0, Math.min(0.1, (now - this.last) / 1000)); // el primer fotograma puede venir con hora anterior
      // en calma (escuchando sin voz, sin transición) dibuja a 30 fps: menos batería
      const calm =
        (this.mode === 'reposo' || this.mode === 'escuchando') &&
        this.uLevel < 0.02 &&
        Math.abs(this.squeeze - 1) < 0.01 &&
        !this.pointer.active &&
        this.nodStart < 0 &&
        this.t > this.dizzyUntil &&
        this.t > this.danceUntil &&
        Math.abs(this.bounce) + Math.abs(this.bounceV) < 0.5 &&
        this.spinStart < 0 &&
        !this.satelites.lista.length &&
        !this.dinMueve &&
        this.yawnStart < 0 &&
        this.flashLevel < 0.02 &&
        Math.abs(this.userScale - this.userScaleTarget) < 0.005 &&
        this.pointers.size === 0 &&
        Math.abs(this.tilt.x) + Math.abs(this.tilt.y) < 0.03;
      // limita por tiempo, no por fotogramas: así a 30 fps (bajo consumo de iOS) no cae a 15
      const minGap = this.power === 'mesa' ? 64 : calm ? 29 : 0;
      if (minGap && now - this.last < minGap) return;
      this.last = now;
      this.t += dt;
      this.frame(dt);
      this.fpsAcc.n++;
      this.fpsAcc.t += dt;
      if (this.fpsAcc.t >= 1) {
        this.stats.fps = Math.round(this.fpsAcc.n / this.fpsAcc.t);
        this.fpsAcc = { n: 0, t: 0 };
      }
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
  }

  get shapeKind() {
    return this.target.spec.kind;
  }

  /** Centro (px de pantalla) de la forma actual: para colocar textos encima. */
  get center() {
    const s = this.target;
    return { x: this.w / 2, y: s.fy * this.h, radius: s.radius, eyesY: s.fy * this.h + s.eyes.y };
  }

  setColor(hex: string) {
    this.baseColor = hexToRgb(hex);
    this.recolor();
  }

  private recolor() {
    this.color = this.tint ? mix(this.baseColor, this.tint.color, this.tint.amount) : this.baseColor;
    this.eyeColor = mix(this.color, [255, 255, 255], 0.72);
    this.buildAtlas();
  }

  /** Ánimo según la hora: velocidad del movimiento, brillo, tinte y algo de sueño en los ojos. */
  setMood(name: string, m: { speed: number; bright: number; sleepy: number; tint?: string; tintAmount?: number }) {
    this.mood.name = name;
    this.moodTarget = { speed: m.speed, bright: m.bright, sleepy: m.sleepy };
    this.tint = m.tint ? { color: hexToRgb(m.tint), amount: m.tintAmount ?? 0.25 } : null;
    this.recolor();
  }

  /** Asiente (un cabeceo corto de todo el cuerpo): "te sigo". */
  nod() {
    if (this.t - this.lastNod < 0.5) return;
    this.nodStart = this.t;
    this.lastNod = this.t;
    this.stats.nods++;
  }

  /** Sacudida del móvil: los glifos salen volando, se marea y se recompone. */
  shake() {
    if (this.t < this.dizzyUntil - 1) return;
    this.dizzyUntil = this.t + 1.8;
    this.stats.shakes++;
    this.caos = this.reduced ? 0.25 : 1;
    for (const p of this.parts) {
      const ang = Math.random() * Math.PI * 2;
      const f = (500 + Math.random() * 900) * (this.reduced ? 0.3 : 1);
      p.vx += Math.cos(ang) * f;
      p.vy += Math.sin(ang) * f;
      if (Math.random() < 0.5) p.g = this.randomGlyph();
    }
  }

  get dizzy() {
    return this.t < this.dizzyUntil;
  }

  /** Posición de tu cara (-1..1, ya en espejo) o null si no se ve. */
  setFace(x: number, y: number) {
    this.face = { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)), at: this.t };
  }

  get faceVisible() {
    return !!this.face && this.t - this.face.at < 1;
  }

  setExpression(e: EnteExpression) {
    if (e === 'guiño') {
      this.winkUntil = this.t + 0.7;
      return;
    }
    this.prevExpression = e;
    this.expression = e;
  }

  /** Salto (doble toque, celebración): rebota hacia arriba. */
  jump(power = 1) {
    this.bounceV -= 520 * power * (this.reduced ? 0.3 : 1);
    this.stats.jumps++;
  }

  /** Latido de baile: un rebote corto al ritmo y un destello. */
  beat(power = 1) {
    this.bounceV -= 240 * power * (this.reduced ? 0.3 : 1);
    if (!this.reduced && this.t - this.lastFlashAt >= 0.35) {
      this.lastFlashAt = this.t;
      this.flashLevel = Math.min(0.25, this.flashLevel + 0.25 * power);
    }
    this.stats.beats++;
  }

  /** Destello de brillo (celebrar, avisar). */
  flash(amount = 1) {
    if (this.reduced) return;
    this.lastFlashAt = this.t;
    this.flashLevel = Math.min(1.2, this.flashLevel + amount);
  }

  /** Sobresalto (un aplauso, un portazo): ojos muy abiertos y un respingo. */
  startle() {
    this.wideUntil = this.t + 1.1;
    if (!this.reduced) {
      this.jump(0.6);
      this.squeeze = 0.86;
    }
    this.stats.startles++;
  }

  /** Ojos felices durante un rato (caricia, saludo) sin cambiar la expresión elegida. */
  beHappy(seconds = 1.8) {
    this.happyUntil = this.t + seconds;
  }

  /** Bosteza: entorna los ojos, se estira y vuelve. */
  yawn() {
    this.yawnStart = this.t;
    this.stats.yawns++;
  }

  /** Da una vuelta sobre sí mismo (jugando). */
  spin() {
    if (this.reduced) return;
    this.spinStart = this.t;
    this.stats.spins++;
  }

  /** Mira a un sitio concreto un momento (-1..1). */
  glance(x: number, y: number, seconds = 1) {
    this.lookTarget = { x, y };
    this.nextSaccade = this.t + seconds;
  }

  /** Segundos que lleva la cámara sin ver a nadie (0 si te ve o está apagada). */
  get faceAwaySeconds() {
    if (!this.cameraOn) return 0;
    return this.face ? Math.max(0, this.t - this.face.at) : this.t;
  }

  /** Se forma poco a poco (juego de adivinar): empieza con pocos glifos y completa la forma. */
  reveal(spec: ShapeSpec, seconds = 20): Promise<void> {
    const full = this.construir(spec);
    this.formaId++;
    this.target = full;
    this.stats.transforms++;
    this.corta();
    const total = full.points.length;
    const steps = Math.max(4, Math.round(seconds));
    let i = 0;
    return new Promise((resolve) => {
      const tick = () => {
        if (this.target !== full) return resolve(); // otra forma ha tomado el relevo
        i++;
        const frac = Math.min(1, 0.04 + 0.96 * (i / steps) ** 1.6);
        this.applyShape({ ...full, points: full.points.slice(0, Math.round(total * frac)) }, 0.3, frac);
        this.target = full;
        if (i >= steps) {
          this.applyShape(full, 0.3);
          return resolve();
        }
        this.transformTimer = window.setTimeout(tick, (seconds * 1000) / steps);
      };
      tick();
    });
  }

  /** Se transforma con anticipación: mira, se encoge un instante y estalla en la forma nueva. */
  transform(spec: ShapeSpec, opts: { instant?: boolean } = {}): Promise<void> {
    const next = this.construir(spec);
    if (spec.kind !== 'corro' && spec.kind !== 'mapa') this.satelites.recoge();
    this.canvas.setAttribute('aria-label', describeShape(spec));
    this.target = next;
    this.stats.transforms++;
    this.corta();
    if (spec.kind === 'invento') this.apunta(spec.cuerpo, spec.caja, spec.w);
    // los ojos se adelantan (anticipación)
    this.eyeTarget = { ...next.eyes };
    this.cyTarget = next.fy * this.h;
    if (opts.instant || this.reduced) {
      this.formaId++;
      this.applyShape(next, 0);
      return Promise.resolve();
    }
    this.squeezeTarget = 0.82;
    this.proxima = next;
    return new Promise((resolve) => {
      this.suelta = resolve;
      this.transformTimer = window.setTimeout(() => {
        this.squeezeTarget = 1;
        this.formaId++;
        const lista = this.proxima ?? next;
        this.proxima = null;
        this.applyShape(lista, 0.45);
        // estallido hacia fuera
        const cx = this.w / 2;
        const cy = this.cy;
        for (const p of this.parts) {
          if (!p.on) continue;
          const dx = p.x - cx;
          const dy = p.y - cy;
          const d = Math.hypot(dx, dy) || 1;
          const f = 260 + Math.random() * 420;
          p.vx += (dx / d) * f + (Math.random() - 0.5) * 200;
          p.vy += (dy / d) * f + (Math.random() - 0.5) * 200;
        }
        setTimeout(resolve, 700);
      }, 190);
    });
  }

  /** Deja a medias el cambio de forma que esperaba (y no deja colgado a quien lo esperaba). */
  private corta() {
    clearTimeout(this.transformTimer);
    this.proxima = null;
    this.suave = false;
    this.suelta?.();
    this.suelta = null;
  }

  /** A dónde tienen que ir los platos, los montones, el nivel… */
  private apunta(c: CuerpoInvento, caja: Caja, w: number) {
    Object.assign(this.dinMeta, medidas(c, w, caja).din);
    // las medidas del recipiente no se animan: van con la forma
    const { largo, eje, plato, suelo, vaso } = this.dinMeta;
    Object.assign(this.din, { largo, eje, plato, suelo, vaso });
    if (this.reduced) Object.assign(this.din, { ...this.dinMeta, montones: [...this.dinMeta.montones], rueda: [0, 0] });
  }

  /** La herramienta ha cambiado: si la forma es la misma solo se mueve; si es otra, se reforma sin
   *  estallido. `tirada`: el dado se ha vuelto a tirar, aunque salga lo mismo. */
  ponCuerpo(cuerpo: CuerpoInvento, caja: Caja, tirada = false) {
    const antes = this.target.spec;
    if (antes.kind !== 'invento') return;
    const w = this.w;
    const spec: ShapeSpec = { kind: 'invento', cuerpo, caja, w };
    this.canvas.setAttribute('aria-label', describeCuerpo(cuerpo));
    this.apunta(cuerpo, caja, w);
    const [c0, c1] = [claveCuerpo(antes.cuerpo, antes.w, antes.caja), claveCuerpo(cuerpo, w, caja)];
    if (cuerpo.forma === 'dado' && antes.cuerpo.forma === 'dado' && cuerpo.valor && (tirada || cuerpo.valor !== antes.cuerpo.valor) && !this.reduced) {
      this.dadoT0 = this.t;
      this.wideUntil = this.t + 0.9;
    }
    if (c0 === c1) {
      const m = medidas(cuerpo, w, caja);
      const quietos = cuerpo.forma === 'texto' || cuerpo.forma === 'emoji';
      for (const s of new Set([this.target, this.shape, this.proxima])) {
        if (s?.spec.kind !== 'invento') continue;
        s.spec = spec;
        s.fy = m.cy / this.h;
        if (!quietos) s.eyes = { x: m.ojos.x, y: m.ojos.y, scale: m.ojos.scale };
      }
      this.cyTarget = m.cy;
      if (!quietos) this.eyeTarget = { ...this.target.eyes };
      if (!this.cuerpo && !this.proxima && this.t - this.plano2d > 0.4) this.applyShape(this.shape, 0.15);
      return;
    }
    const next = this.construir(spec);
    this.target = next;
    this.eyeTarget = { ...next.eyes };
    this.cyTarget = next.fy * this.h;
    if (this.proxima) {
      this.proxima = next; // aún no había estallado: estallará ya en la nueva
      return;
    }
    this.formaId++;
    this.suave = true;
    // si solo ha cambiado de tamaño, casi no se deshace
    this.poco = cuerpo.forma === antes.cuerpo.forma && antes.caja.h !== caja.h ? 0.04 : 0.2;
    this.applyShape(next, 0.15);
  }

  /** Dónde van los nombres y los números de debajo del cuerpo (px del escenario). */
  rotulos(cuerpo: CuerpoInvento, caja: Caja): Rotulo[] {
    return medidas(cuerpo, this.w, caja).rotulos;
  }

  /** Un paso de lo que se mueve: la balanza oscila hasta pararse; el resto llega suave. */
  private pasoDin(dt: number) {
    const [d, m] = [this.din, this.dinMeta];
    const k = 1 - Math.exp(-dt * (this.reduced ? 40 : 5.5));
    let falta = 0;
    const ve = (v: number, meta: number) => {
      const n = v + (meta - v) * k;
      falta = Math.max(falta, Math.abs(meta - n));
      return n;
    };
    if (this.reduced) d.ang = m.ang;
    else {
      this.angV += ((m.ang - d.ang) * 42 - this.angV * 5.2) * dt;
      d.ang += this.angV * dt;
      falta = Math.max(falta, Math.abs(m.ang - d.ang), Math.abs(this.angV) * 0.3);
    }
    d.cargaI = ve(d.cargaI, m.cargaI);
    d.cargaD = ve(d.cargaD, m.cargaD);
    d.montones = d.montones.map((v, i) => ve(v, m.montones[i]));
    d.nivel = ve(d.nivel, m.nivel);
    d.frac = ve(d.frac, m.frac);
    d.cae = ve(d.cae, m.cae);
    const u = (this.t - this.dadoT0) / 0.95;
    if (u < 1) {
      const e = (1 - u) ** 3;
      d.rueda = [-e * Math.PI * 5, e * Math.PI * 3];
      falta = 1;
    } else d.rueda = [0, 0];
    this.dinMueve = falta > 0.004;
  }
  /** Lo que sube el dado al caer y botar (px). */
  private get bote() {
    const u = (this.t - this.dadoT0) / 0.95;
    if (u < 0 || u >= 1) return 0;
    return -Math.min(1, u / 0.12) * Math.abs(Math.cos(u * Math.PI * 2.5)) * (1 - u) ** 1.4 * Math.min(70, this.shape.radius * 0.8);
  }

  /** Sin WebGL, los mismos puntos de la forma 3D vistos de frente. */
  private aplana(shape: Shape): ShapePoint[] {
    this.plano2d = this.t;
    const n = Math.min(this.max, 1400);
    const { datos, ojos } = forma3d(shape, 'calma', n);
    shape.eyes = { x: ojos.x, y: ojos.y, scale: ojos.scale };
    const out: ShapePoint[] = [];
    for (let i = 0; i < n; i++) {
      const o = i * F;
      const p = situa(datos, o, 0, this.dinMeta) ?? [...datos.subarray(o, o + 6), 1];
      const [tipo, tinte] = [datos[o + 8], datos[o + 7]];
      const { frac } = this.dinMeta;
      const vis = tipo === TIPO.arriba ? tinte < frac : tipo === TIPO.abajo ? tinte < 1 - frac : p[6] > 0.5;
      if (!vis || p[5] < -0.2) continue;
      out.push({ x: p[0] * 100, y: -p[1] * 100, b: Math.min(1, datos[o + 6] * (0.35 + 0.55 * Math.max(0, p[5] * 0.6 + p[4] * 0.6))), a: 0, r: 0 });
    }
    return out;
  }

  /** Cambia la forma del reloj sin rehacer nada: solo baja el brillo de lo consumido. */
  setTimerFraction(f: number) {
    this.timerFraction = Math.max(0, Math.min(1, f));
  }

  /** Grados del giroscopio: gamma (izquierda/derecha) y beta (adelante/atrás). */
  setOrientation(gamma: number, beta: number) {
    if (!Number.isFinite(gamma) || !Number.isFinite(beta)) return;
    if (!this.tiltRaw) this.tiltBase = { x: gamma, y: beta };
    this.tiltRaw = { x: gamma, y: beta };
  }

  get tiltState() {
    return { ...this.tilt, yaw: this.rot.yaw, pitch: this.rot.pitch, sensor: this.tiltRaw !== null };
  }

  private updateTilt(dt: number) {
    let tx = 0,
      ty = 0;
    if (this.tiltRaw) {
      // la referencia sigue a la postura en la que sujetas el móvil (unos 4 s): inclinar es relativo
      const kb = 1 - Math.exp(-dt / 4);
      this.tiltBase.x += (this.tiltRaw.x - this.tiltBase.x) * kb;
      this.tiltBase.y += (this.tiltRaw.y - this.tiltBase.y) * kb;
      const clamp = (v: number) => Math.max(-1, Math.min(1, v / 28));
      tx = clamp(this.tiltRaw.x - this.tiltBase.x);
      ty = clamp(this.tiltRaw.y - this.tiltBase.y);
    }
    const k = 1 - Math.exp(-dt * 7);
    this.tilt.x += (tx - this.tilt.x) * k;
    this.tilt.y += (ty - this.tilt.y) * k;
    const m = this.reduced ? 0.3 : 1;
    this.rot.yaw = this.tilt.x * 0.6 * m;
    this.rot.pitch = -this.tilt.y * 0.5 * m;
  }

  /** Gira un punto local (x, y, z) y lo proyecta con perspectiva. */
  private project(x: number, y: number, z: number): [number, number, number, number] {
    const { yaw, pitch } = this.rot;
    if (!yaw && !pitch) return [x, y, z, 1];
    const cyw = Math.cos(yaw),
      syw = Math.sin(yaw),
      cp = Math.cos(pitch),
      sp = Math.sin(pitch);
    const x1 = x * cyw + z * syw;
    const z1 = -x * syw + z * cyw;
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;
    const f = 700 / (700 - z2);
    return [x1 * f, y2 * f, z2, f];
  }

  /** Reacción inmediata a un toque (antes de que responda la IA). */
  poke(x: number, y: number) {
    this.ripples.push({ x, y, t0: this.t });
    if (this.ripples.length > 4) this.ripples.shift();
    this.lookTarget = { x: Math.max(-1, Math.min(1, (x - this.w / 2) / (this.w / 2))), y: Math.max(-1, Math.min(1, (y - this.cy) / (this.h / 2))) };
    this.nextSaccade = this.t + 1.5;
  }

  // ---------- internos ----------

  private resize() {
    const r = this.host.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    const first = this.w === 0;
    this.w = w;
    this.h = h;
    this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.buildAtlas();
    this.ctx.fillStyle = '#000';
    if (!this.cuerpo) this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    if (!first && this.target?.spec.kind === 'invento') {
      // la herramienta va en píxeles desde arriba: si solo cambia el alto, no hay nada que rehacer
      for (const s of new Set([this.target, this.shape, this.proxima])) if (s?.spec.kind === 'invento') s.fy = medidas(s.spec.cuerpo, s.spec.w, s.spec.caja).cy / this.h;
      return;
    }
    this.formaId++;
    if (!first && this.target) this.applyShape(this.construir(this.target.spec), 0);
  }

  private glyphPx() {
    return Math.max(9, Math.min(13, this.w / 34));
  }

  /** Atlas de glifos ya teñidos del color del ente: dibujar es solo copiar trozos de imagen. */
  private buildAtlas() {
    const px = this.glyphPx() * this.dpr;
    const cell = Math.ceil(px * 1.5);
    this.cell = cell;
    const a = this.atlas;
    a.width = cell * GLYPHS.length;
    a.height = cell;
    const c = a.getContext('2d')!;
    c.clearRect(0, 0, a.width, a.height);
    c.font = `600 ${px}px ${ATLAS_FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = '#fff';
    GLYPHS.forEach((g, i) => c.fillText(g, i * cell + cell / 2, cell / 2));
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = rgb(mix(this.color, [255, 255, 255], 0.25));
    c.fillRect(0, 0, a.width, a.height);
    c.globalCompositeOperation = 'source-over';
  }

  private randomGlyph() {
    return Math.random() < 0.82 ? Math.floor(Math.random() * BINARY) : BINARY + Math.floor(Math.random() * (GLYPHS.length - BINARY));
  }

  private dust(p: Particle) {
    p.dx = Math.random() * this.w;
    p.dy = Math.random() * this.h;
  }

  private initParticles() {
    this.parts = [];
    this.cy = this.cyTarget = this.shape.fy * this.h;
    this.eye = { ...this.shape.eyes };
    this.eyeTarget = { ...this.shape.eyes };
    for (let i = 0; i < this.max; i++) {
      const p: Particle = {
        x: Math.random() * this.w,
        y: Math.random() * this.h,
        vx: 0,
        vy: 0,
        tx: 0,
        ty: 0,
        b: 0,
        a: 0,
        r: 0,
        nx: 0,
        ny: 0,
        nb: 0,
        na: 0,
        nr: 0,
        switchAt: 0,
        on: false,
        nextOn: false,
        g: this.randomGlyph(),
        s: 0.75 + Math.random() * 0.45,
        p1: Math.random() * Math.PI * 2,
        p2: Math.random() * Math.PI * 2,
        z: 0,
        nz: 0,
        dx: 0,
        dy: 0,
      };
      this.dust(p);
      this.parts.push(p);
    }
    this.applyShape(this.shape, 0.9);
  }

  /** Reparte los puntos de la forma entre las partículas; cada una cambia tras un retardo. */
  private applyShape(shape: Shape, stagger: number, visto = 1) {
    this.visto = visto;
    this.shape = shape;
    this.target = shape;
    this.cyTarget = shape.fy * this.h;
    this.eyeTarget = { ...shape.eyes };
    if (!this.cuerpo && shape.spec.kind === 'invento') shape.points = this.aplana(shape);
    const pts = shape.points;
    this.stats.particles = this.parts.length;
    this.stats.active = Math.min(pts.length, this.parts.length);
    if (this.cuerpo) return; // en 3D la forma la hace cuerpo.ts
    for (let i = 0; i < this.parts.length; i++) {
      const p = this.parts[i];
      const q = pts[i];
      p.switchAt = this.t + Math.random() * stagger;
      if (q) {
        p.nx = q.x;
        p.ny = q.y;
        p.nb = q.b;
        p.na = q.a;
        p.nr = q.r;
        // volumen: las formas vivas son una esfera (glifos delante y detrás); las demás, una lámina gruesa
        p.nz = shape.organic > 0.5 ? (Math.random() < 0.5 ? -1 : 1) * Math.sqrt(Math.max(0, 1 - q.r * q.r)) * shape.radius * 0.75 : (Math.random() - 0.5) * 16;
        p.nextOn = true;
      } else {
        p.nextOn = false;
        this.dust(p);
      }
    }
  }

  private bindPointer() {
    const el = this.host;
    const pos = (e: PointerEvent) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
    el.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('button, a, #ente-panel li, #ente-camara, #ente-galeria, #ente-hoja, .inv-cabeza, .inv-pantalla, .inv-aviso, .inv-obra')) return;
      const p = pos(e);
      this.pointers.set(e.pointerId, p);
      if (this.pointers.size === 2) {
        // dos dedos: pellizcar para encogerlo o inflarlo
        const [a, b] = [...this.pointers.values()];
        this.pinch = { d0: Math.max(20, dist(a, b)), s0: this.userScaleTarget };
        clearTimeout(this.press.timer);
        this.press.long = false;
        return;
      }
      this.pointer = { ...p, active: true, at: this.t };
      this.press = { x0: p.x, y0: p.y, t0: this.t, moved: 0, long: false, timer: 0 };
      // mantener pulsado: se concentra en tu dedo
      this.press.timer = window.setTimeout(() => {
        if (this.pointer.active && this.press.moved < 14 && this.pointers.size === 1) {
          this.press.long = true;
          this.squeezeTarget = 0.88;
          this.onTouch({ type: 'longpress', x: this.pointer.x, y: this.pointer.y });
        }
      }, 600);
      this.poke(p.x, p.y);
    });
    el.addEventListener('pointermove', (e) => {
      const p = pos(e);
      if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, p);
      if (this.pinch && this.pointers.size >= 2) {
        const [a, b] = [...this.pointers.values()];
        this.userScaleTarget = Math.max(0.6, Math.min(1.5, (this.pinch.s0 * dist(a, b)) / this.pinch.d0));
        return;
      }
      if (e.pointerType === 'mouse' || this.pointer.active) {
        const step = Math.hypot(p.x - this.pointer.x, p.y - this.pointer.y);
        if (this.pointer.active) {
          this.press.moved += step;
          // acariciar: recorrer el cuerpo con el dedo
          const d = Math.hypot(p.x - this.w / 2, p.y - this.cy);
          if (d < this.shape.radius * 1.2) this.petAcc += step;
          if (this.petAcc > 420 && this.t - this.lastPet > 2) {
            this.lastPet = this.t;
            this.petAcc = 0;
            this.stats.pets++;
            this.beHappy(2.2);
            this.onTouch({ type: 'pet', x: p.x, y: p.y });
          }
        }
        this.pointer.x = p.x;
        this.pointer.y = p.y;
        this.pointer.at = this.t;
        this.lookTarget = { x: Math.max(-1, Math.min(1, (p.x - this.w / 2) / (this.w / 2))), y: Math.max(-1, Math.min(1, (p.y - this.cy) / (this.h / 2))) };
        this.nextSaccade = this.t + 2;
      }
    });
    const up = (e: PointerEvent) => {
      const had = this.pointers.delete(e.pointerId);
      if (this.pinch) {
        if (this.pointers.size < 2) {
          this.onTouch({ type: 'pinch', x: this.w / 2, y: this.cy, scale: this.userScaleTarget });
          this.pinch = null;
          // vuelve solo a su tamaño
          window.setTimeout(() => (this.userScaleTarget = 1), 1600);
        }
        if (!this.pointers.size) this.pointer.active = false;
        return;
      }
      if (!this.pointer.active || !had) return;
      this.pointer.active = false;
      clearTimeout(this.press.timer);
      if (this.press.long) {
        this.squeezeTarget = 1;
        this.press.long = false;
        return;
      }
      if (e.type === 'pointerup' && this.press.moved < 14 && this.t - this.press.t0 < 0.35) {
        const { x, y } = this.pointer;
        if (this.t - this.lastTap.t < 0.38 && Math.hypot(x - this.lastTap.x, y - this.lastTap.y) < 60) {
          this.lastTap.t = -10;
          this.jump();
          this.onTouch({ type: 'doubletap', x, y });
        } else {
          this.lastTap = { t: this.t, x, y };
          this.onTouch({ type: 'tap', x, y });
        }
      }
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  }

  /** Dónde cae un punto de pantalla respecto a la forma de objetos: índice del objeto o -1. */
  objectAt(x: number, y: number): number {
    const s = this.shape;
    if (s.spec.kind !== 'objetos') return -1;
    // el objeto más cercano entre los centros de la cuadrícula (misma geometría que shapes.ts)
    const n = Math.max(1, Math.min(12, s.spec.cantidad));
    const cols = n <= 3 ? n : n === 4 ? 2 : n <= 6 ? 3 : 4;
    const rows = Math.ceil(n / cols);
    const S = Math.min(this.w * 0.82, this.h * 0.6, 380);
    const cell = Math.min((this.w * 0.86) / cols, (this.h * 0.5) / rows, S * 0.6);
    let best = -1;
    let bestD = cell * 0.7;
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, n - row * cols);
      const ox = this.w / 2 + (i % cols - (inRow - 1) / 2) * cell;
      const oy = this.cy + (row - (rows - 1) / 2) * cell;
      const d = Math.hypot(x - ox, y - oy);
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
    return best;
  }

  /** Mientras le hablas asiente de vez en cuando, y una vez al terminar ("te he oído"). */
  private updateListening() {
    const t = this.t;
    if (this.mode !== 'escuchando') {
      this.ackPending = false;
      return;
    }
    const u = this.uLevel;
    if (u > 0.16) {
      this.voiceAt = t;
      this.ackPending = true;
      if (this.lowSeen && t - this.lastNod > 1.4 && Math.random() < 0.6) this.nod();
      this.lowSeen = false;
    } else if (u < 0.07) {
      this.lowSeen = true;
      if (this.ackPending && t - this.voiceAt > 0.45) {
        this.ackPending = false;
        this.nod();
      }
    }
  }

  /** Mira al usuario (su cara si se ve) y parpadea: "te toca". */
  lookAtUser(seconds = 1.4) {
    this.lookTarget = this.faceVisible && this.face ? { x: this.face.x, y: this.face.y } : { x: 0, y: 0.1 };
    this.nextSaccade = this.t + seconds;
    if (this.blinkStart < 0) this.blinkAt = this.t;
  }

  /** Hacia dónde mira ahora (-1..1), para las pruebas. */
  get gaze() {
    return { ...this.look };
  }

  private updateGaze(dt: number) {
    const t = this.t;
    const faceOn = this.faceVisible;
    // al acabar de hablar, te mira: turno de palabra
    if (this.prevMode !== this.mode) {
      if (this.prevMode === 'hablando' && (this.mode === 'escuchando' || this.mode === 'reposo')) this.lookAtUser(1.4);
      this.prevMode = this.mode;
    }
    if (t < this.dizzyUntil) {
      // mareado: los ojos dan vueltas
      const r = 0.9 * Math.min(1, (this.dizzyUntil - t) / 0.6);
      this.lookTarget = { x: Math.cos(t * 11) * r, y: Math.sin(t * 11) * r };
    } else if (this.mode === 'pensando') {
      // al pensar aparta la mirada, saltando entre varios puntos (no un ojo "atascado")
      const spots = [{ x: 0.55, y: -0.7 }, { x: -0.4, y: -0.75 }, { x: 0.7, y: -0.3 }];
      if (t > this.nextSaccade && !this.reduced) {
        this.thinkSpot = (this.thinkSpot + 1 + Math.floor(Math.random() * 2)) % spots.length;
        this.nextSaccade = t + 0.7 + Math.random() * 0.7;
      }
      this.lookTarget = spots[this.reduced ? 0 : this.thinkSpot];
    } else if (this.mode === 'trabajando' && !this.satelites.activos) {
      // mira "el trabajo": arriba, donde aparecen la búsqueda y las fuentes
      this.lookTarget = { x: Math.sin(t * 1.7) * 0.5, y: -0.75 };
    } else if (t > this.nextSaccade) {
      // vistazos: casi siempre a ti, a veces se desvía un momento (menos si te está viendo)
      const away = Math.random() < (faceOn ? 0.15 : this.mode === 'hablando' ? 0.35 : 0.45);
      this.lookTarget = away ? { x: (Math.random() - 0.5) * 1.6, y: (Math.random() - 0.5) * 1.0 } : { x: (Math.random() - 0.5) * 0.2, y: 0.1 };
      if (away) this.awayUntil = t + 0.6 + Math.random() * 0.9;
      this.nextSaccade = t + (away ? 0.6 + Math.random() * 0.9 : 1.6 + Math.random() * 2.8);
    } else if (faceOn && t > this.awayUntil && this.face) {
      // te sigue con la mirada
      this.lookTarget = { x: this.face.x, y: this.face.y };
    }
    // movimiento sacádico: rápido
    const k = 1 - Math.exp(-dt * 18);
    this.look.x += (this.lookTarget.x - this.look.x) * k;
    this.look.y += (this.lookTarget.y - this.look.y) * k;

    // parpadeo
    if (this.blinkStart < 0 && t > this.blinkAt) {
      this.blinkStart = t;
      this.stats.blinks++;
      this.blinkAt = t + 2 + Math.random() * 4.5;
      if (Math.random() < 0.15) this.blinkAt = t + 0.35; // doble parpadeo
    }
    if (this.blinkStart >= 0) {
      const u = (t - this.blinkStart) / 0.16;
      this.blink = u < 0.5 ? 1 - u * 2 * 0.92 : 0.08 + (u - 0.5) * 2 * 0.92;
      if (u >= 1) {
        this.blink = 1;
        this.blinkStart = -1;
      }
    }

    // expresión: mezcla suave de los mandos
    const e = this.expression;
    const away = this.faceAwaySeconds;
    const yawnU = this.yawnStart >= 0 ? (t - this.yawnStart) / 1.8 : -1;
    if (yawnU >= 1) this.yawnStart = -1;
    const target = {
      happy: e === 'alegre' || t < this.happyUntil || t < this.danceUntil ? 1 : 0,
      sad: e === 'triste' ? 1 : 0,
      wide: e === 'sorprendido' || t < this.wideUntil ? 1 : 0,
      lid: Math.min(
        1,
        (e === 'pensativo' ? 1 : this.mode === 'pensando' ? 0.35 : 0) +
          this.mood.sleepy +
          // con la cámara encendida y nadie delante un rato, se adormila; al minuto, casi dormido
          (away > 60 ? 0.85 : away > 15 ? 0.4 : 0) +
          (this.covered ? 0.6 : 0) +
          (yawnU >= 0 ? Math.sin(Math.min(1, yawnU) * Math.PI) * 0.9 : 0),
      ),
    };
    if (t < this.dizzyUntil) target.wide = 0.6;
    const ke = 1 - Math.exp(-dt * 10);
    for (const key of Object.keys(target) as (keyof typeof target)[]) this.exprMix[key] += (target[key] - this.exprMix[key]) * ke;

    // los ojos viajan hacia su sitio en la forma nueva (antes que el cuerpo)
    const kp = 1 - Math.exp(-dt * 7);
    this.eye.x += (this.eyeTarget.x - this.eye.x) * kp;
    this.eye.y += (this.eyeTarget.y - this.eye.y) * kp;
    this.eye.scale += (this.eyeTarget.scale - this.eye.scale) * kp;
    this.eyeZ += (this.eyeZTarget - this.eyeZ) * kp;
  }

  private frame(dt: number) {
    const ctx = this.ctx;
    const { w, h, dpr } = this;
    const t = this.t;
    const motion = this.reduced ? 0.25 : 1;
    this.stats.frames++;

    // niveles de voz suavizados
    this.level += (this.mouthLevel - this.level) * (1 - Math.exp(-dt * (this.mouthLevel > this.level ? 40 : 10)));
    this.uLevel += (this.userLevel - this.uLevel) * (1 - Math.exp(-dt * 21));
    this.squeeze += (this.squeezeTarget - this.squeeze) * (1 - Math.exp(-dt * 16));
    this.cy += (this.cyTarget - this.cy) * (1 - Math.exp(-dt * 5));
    // ánimo (suave) y tiempo ambiental
    const km = 1 - Math.exp(-dt * 0.8);
    this.mood.speed += (this.moodTarget.speed - this.mood.speed) * km;
    this.mood.bright += (this.moodTarget.bright - this.mood.bright) * km;
    this.mood.sleepy += (this.moodTarget.sleepy - this.mood.sleepy) * km;
    this.at += dt * this.mood.speed;
    const at = this.at;
    this.pasoDin(dt);
    this.updateListening();
    this.updateGaze(dt);
    this.updateTilt(dt);

    this.satelites.paso(dt, t, this.reduced);

    if (this.cuerpo) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
    } else {
    // estela: no borra del todo, deja un rastro corto (da fluidez)
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.fillStyle = this.reduced ? '#000' : `rgba(0,0,0,${(1 - Math.pow(0.58, dt * 60)).toFixed(3)})`;
    ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const cx = w / 2;
    // cabeceo: baja un poco y vuelve (todo el cuerpo y los ojos)
    let nodY = 0;
    if (this.nodStart >= 0) {
      const u = (t - this.nodStart) / 0.5;
      if (u >= 1) this.nodStart = -1;
      else nodY = Math.sin(u * Math.PI) * 9 * (this.reduced ? 0.4 : 1);
    }
    // rebote (saltos y baile): muelle vertical propio
    this.bounceV += (-this.bounce * 180 - this.bounceV * 11) * dt;
    this.bounce += this.bounceV * dt;
    this.flashLevel *= Math.exp(-dt * 4);
    this.petAcc *= Math.exp(-dt * 1.2);
    this.userScale += (this.userScaleTarget - this.userScale) * (1 - Math.exp(-dt * 9));
    this.powerDim += ((this.power === 'mesa' ? 0.6 : 1) - this.powerDim) * (1 - Math.exp(-dt * 1.5));
    const drift = this.power === 'mesa' ? Math.sin(this.at * 0.02) * 12 : 0;
    const cy = this.cy + nodY + this.bounce + this.bote + drift;
    // giro sobre sí mismo (jugando)
    let spinAng = 0;
    if (this.spinStart >= 0) {
      const u = (t - this.spinStart) / 1.3;
      if (u >= 1) this.spinStart = -1;
      else spinAng = (1 - Math.cos(u * Math.PI)) * Math.PI * (this.reduced ? 0 : 1);
    }
    const shape = this.shape;
    const kind = shape.spec.kind;
    const mode = this.mode;

    // aura
    const breath = 1 + Math.sin(at * 1.4) * 0.018 * motion;
    if (!this.cuerpo) {
      const aura = shape.radius * (1.5 + this.level * 0.25);
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, aura);
      g.addColorStop(0, rgb(this.color, (0.07 + this.level * 0.08 + this.uLevel * 0.05) * this.mood.bright));
      g.addColorStop(1, rgb(this.color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(cx - aura, cy - aura, aura * 2, aura * 2);
    }

    // escala global por estado
    let scale = breath * this.squeeze * this.userScale * (1 + Math.max(0, -this.bounce) * 0.0012);
    if (this.yawnStart >= 0) scale *= 1 + Math.sin(Math.min(1, (t - this.yawnStart) / 1.8) * Math.PI) * 0.06;
    if (this.covered) scale *= 0.9;
    if (mode === 'pensando') scale *= 0.93;
    if (mode === 'escuchando') scale *= 1.02 + this.uLevel * 0.05;
    if (mode === 'hablando') scale *= 1 + this.level * 0.07;

    if (this.cuerpo) return this.frame3d(dt, cx, cy, scale, spinAng);

    const k = 70; // rigidez del muelle
    const damp = 10.5;
    const flip = (mode === 'hablando' ? 0.02 + this.level * 0.08 : mode === 'pensando' || mode === 'trabajando' ? 0.035 : 0.006) * motion;
    const atlas = this.atlas;
    const cell = this.cell;
    const gpx = this.glyphPx();
    const baseSize = (cell / dpr) * shape.glyph;
    const pointer = this.pointer;
    const pointerOn = pointer.active || t - pointer.at < 0.25;
    const dragging = pointer.active && this.press.moved > 25 && !this.pinch;
    const flash = this.flashLevel;
    const ripples = this.ripples.filter((r) => t - r.t0 < 1.2);
    this.ripples = ripples;
    const frac = this.timerFraction;
    const spin = kind === 'buscando' ? t : 0;

    for (const p of this.parts) {
      if (t >= p.switchAt && (p.nextOn !== p.on || p.tx !== p.nx || p.ty !== p.ny)) {
        p.on = p.nextOn;
        p.tx = p.nx;
        p.ty = p.ny;
        p.b = p.nb;
        p.a = p.na;
        p.r = p.nr;
        p.z = p.nz;
      }
      let gx: number;
      let gy: number;
      let alpha: number;
      if (p.on) {
        let lx = p.tx;
        let ly = p.ty;
        // contorno vivo (sobre todo en su forma propia)
        if (shape.organic > 0) {
          const def = 1 + shape.organic * motion * (0.05 * Math.sin(3 * p.a + at * 0.8) + 0.035 * Math.sin(5 * p.a - at * 1.25 + 1.3)) * p.r;
          lx *= def;
          ly *= def;
        }
        // pensando: corrientes internas lentas (giro que depende del radio)
        if (mode === 'pensando' && kind !== 'texto') {
          const ang = 0.28 * Math.sin(at * 0.9 + p.r * 4) * motion;
          const c = Math.cos(ang),
            s = Math.sin(ang);
          [lx, ly] = [lx * c - ly * s, lx * s + ly * c];
        }
        // buscando: anillos que giran en sentidos opuestos
        if (spin || spinAng) {
          const ang = spin * (p.r > 0.8 ? 0.9 : p.r > 0.45 ? -1.5 : 0.3) + spinAng;
          const c = Math.cos(ang),
            s = Math.sin(ang);
          [lx, ly] = [lx * c - ly * s, lx * s + ly * c];
        }
        // hablando: pulso que sale del centro; escuchando: ondas que entran con tu voz
        let ripple = 0;
        if (mode === 'hablando') ripple = this.level * 0.09 * Math.sin(p.r * 9 - t * 13);
        else if (this.uLevel > 0.02) ripple = this.uLevel * 0.08 * Math.sin(p.r * 9 + t * 12);
        lx *= scale * (1 + ripple * motion);
        ly *= scale * (1 + ripple * motion);
        // ruido continuo: nunca quieto
        const amp = (1.3 + (mode === 'hablando' ? this.level * 2.5 : 0)) * motion;
        const [px, py, pz] = this.project(lx, ly, p.z * scale);
        gx = cx + px + Math.sin(at * 1.1 + p.p1) * amp;
        gy = cy + py + Math.cos(at * 0.9 + p.p2) * amp;
        // los glifos de atrás, algo más apagados: se nota el volumen al girar
        alpha = p.b * Math.max(0.55, Math.min(1.15, 1 + pz / 320));
        if (kind === 'reloj' && p.a > frac) alpha *= 0.13; // tiempo consumido: anillo apagado
      } else {
        // polvo: deriva lenta por la pantalla
        p.dx += Math.sin(at * 0.3 + p.p1) * 6 * dt * this.mood.speed;
        p.dy += (Math.cos(at * 0.25 + p.p2) * 6 - 3) * dt * this.mood.speed;
        if (p.dy < -10) p.dy = h + 10;
        if (p.dx < -10) p.dx = w + 10;
        if (p.dx > w + 10) p.dx = -10;
        // el polvo del fondo se mueve al revés que el cuerpo (paralaje: profundidad)
        gx = p.dx - this.tilt.x * 30 * p.s;
        gy = p.dy - this.tilt.y * 30 * p.s;
        alpha = 0.1 + 0.08 * Math.sin(t + p.p1);
      }
      // el dedo aparta los glifos al tocar; al arrastrar, los cercanos lo siguen (estela)
      if (pointerOn) {
        const dx = gx - pointer.x;
        const dy = gy - pointer.y;
        const d2 = dx * dx + dy * dy;
        if (dragging && p.on && d2 < 8100) {
          const d = Math.sqrt(d2);
          const pull = (1 - d / 90) * 0.55;
          gx -= dx * pull;
          gy -= dy * pull;
        } else if (d2 < 3600) {
          const d = Math.sqrt(d2) || 1;
          const push = (60 - d) * 0.9;
          gx += (dx / d) * push;
          gy += (dy / d) * push;
        }
      }
      for (const r of ripples) {
        const age = t - r.t0;
        const dx = gx - r.x;
        const dy = gy - r.y;
        const d = Math.hypot(dx, dy) || 1;
        const front = age * 420;
        const wave = Math.exp(-(((d - front) / 26) ** 2)) * 14 * (1 - age / 1.2);
        gx += (dx / d) * wave;
        gy += (dy / d) * wave;
      }
      // muelle amortiguado
      p.vx += ((gx - p.x) * k - p.vx * damp) * dt;
      p.vy += ((gy - p.y) * k - p.vy * damp) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (Math.random() < flip * dt * 60) p.g = this.randomGlyph();
      if (alpha < 0.02) continue;
      // brillo extra si va rápido (el estallido "chispea")
      const speed = Math.abs(p.vx) + Math.abs(p.vy);
      const a = Math.min(1, alpha * (mode === 'hablando' ? 0.85 + this.level * 0.35 : 1) * this.mood.bright * this.powerDim * (1 + flash * 0.6) + Math.min(0.4, speed / 1500));
      const size = (p.on ? baseSize : (cell / dpr) * 0.7) * p.s;
      ctx.globalAlpha = a;
      ctx.drawImage(atlas, p.g * cell, 0, cell, cell, p.x - size / 2, p.y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    void gpx;
    this.satelites.dibuja(ctx, this.glifo, rgb(this.eyeColor), true);
    this.drawEyes(cx, cy, scale);
  }

  /** Un glifo suelto en la capa 2D (hilos entre cuerpos). */
  private glifo = (x: number, y: number, size: number, alpha: number, g: number) => {
    this.ctx.globalAlpha = Math.max(0, Math.min(1, alpha * this.powerDim));
    this.ctx.drawImage(this.atlas, (Math.abs(g) % GLYPHS.length) * this.cell, 0, this.cell, this.cell, x - size * 0.75, y - size * 0.75, size * 1.5, size * 1.5);
  };

  /** Qué forma toca: la pedida y, si es él mismo, una distinta por estado. */
  private estadoForma(): EstadoForma {
    if (this.shape.spec.kind !== 'orbe') return 'calma';
    if (this.mode === 'escuchando') return 'escucha';
    if (this.mode === 'pensando') return 'piensa';
    if (this.mode === 'trabajando') return 'busca';
    return 'calma';
  }

  private frame3d(dt: number, cx: number, cy: number, scale: number, spin: number) {
    const cuerpo = this.cuerpo!;
    const t = this.t;
    const estado = this.estadoForma();
    const clave = `${this.formaId}:${estado}`;
    if (clave !== this.formaClave) {
      const deEstado = this.formaClave.split(':')[0] === String(this.formaId);
      this.formaClave = clave;
      const nueva = cuerpo.poner(clave, () => forma3d(this.shape, estado, PUNTOS), this.reduced ? 0 : this.suave ? 0.6 : deEstado ? 0.75 : 1.1);
      this.vuelo = this.suave ? this.poco : 1;
      this.suave = false;
      if (nueva) {
        this.eyeTarget = { x: nueva.ojos.x, y: nueva.ojos.y, scale: nueva.ojos.scale };
        this.eyeZTarget = nueva.ojos.z;
      }
    }
    this.caos *= Math.exp(-dt * 2.6);
    const mov = this.reduced ? 0.25 : 1;
    // se balancea despacio, mira con el cuerpo y se inclina con el móvil
    const miraX = this.rot.yaw + (Math.sin(this.at * 0.45) * 0.16 + this.look.x * 0.22) * mov;
    const miraY = -this.rot.pitch + (Math.sin(this.at * 0.33) * 0.06 + this.look.y * 0.12) * mov;
    this.yaw = miraX;
    this.pitch = miraY;
    const wave = this.level * 1.5 + this.uLevel * 1.1 + (this.mode === 'hablando' ? 0.12 : 0);
    const claro = [255, 219, 168].map((v, i) => (v + (this.color[i] - v) * 0.16) / 255);
    const pointer = this.pointer;
    cuerpo.pinta({
      w: this.w,
      h: this.h,
      dpr: this.dpr,
      t,
      cx,
      cy,
      esc: scale,
      yaw: miraX + spin,
      pitch: miraY,
      wave: wave * mov,
      luz: this.mood.bright * this.powerDim * (1 + this.flashLevel * 0.5 + this.level * 0.2),
      caos: this.caos,
      visto: this.visto,
      frac: this.shape.spec.kind === 'invento' ? this.din.frac : this.timerFraction,
      din: this.shape.spec.kind === 'reloj' ? { ...this.din, cae: 1 } : this.din,
      vuelo: this.vuelo,
      puntero: { x: pointer.x, y: pointer.y, fuerza: pointer.active || t - pointer.at < 0.25 ? 1 : 0 },
      ondas: this.ripples.map((r) => ({ x: r.x, y: r.y, edad: t - r.t0 })),
      key: claro,
      fill: this.color.map((v) => (v / 255) * 0.86),
      movimiento: mov * this.mood.speed,
      sats: this.satelites.gl(this.tilt),
    });
    this.ripples = this.ripples.filter((r) => t - r.t0 < 1.2);
    this.satelites.dibuja(this.ctx, this.glifo, rgb(this.eyeColor), false);
    this.drawEyes(cx, cy, scale, spin);
  }

  private drawEyes(cx: number, cy: number, scale: number, spin = 0) {
    const ctx = this.ctx;
    const e = this.eye;
    const s = e.scale * Math.max(0.85, Math.min(1.6, this.w / 390)) * (1 + this.exprMix.wide * 0.22);
    // los ojos están en la superficie delantera: giran con el cuerpo y miran hacia donde inclinas
    const ez = this.shape.organic > 0.5 ? this.shape.radius * 0.62 : 12;
    let [px, py] = this.project(e.x * scale, e.y * scale, ez * scale);
    if (this.cuerpo) {
      // mismo giro y misma perspectiva que el cuerpo 3D (la y, hacia abajo)
      const giro = this.cuerpo.forma?.giro ?? 1;
      const [yaw, pitch] = [this.yaw * giro + spin, this.pitch * giro];
      const [x, y, z] = [e.x * scale, -e.y * scale, this.eyeZ * scale];
      const x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
      const z1 = -x * Math.sin(yaw) + z * Math.cos(yaw);
      const y2 = y * Math.cos(pitch) - z1 * Math.sin(pitch);
      const z2 = y * Math.sin(pitch) + z1 * Math.cos(pitch);
      if (z2 < -4) return; // de espaldas (dando una vuelta)
      const f = 700 / (700 - z2);
      px = x1 * f;
      py = -y2 * f;
    }
    const lx = Math.max(-1, Math.min(1, this.look.x + this.tilt.x * 0.6));
    const ly = Math.max(-1, Math.min(1, this.look.y + this.tilt.y * 0.5));
    const ex = cx + px + lx * 7 * s;
    const ey = cy + py + ly * 5 * s;
    const squash = Math.cos(this.rot.yaw * 0.9); // de perfil, los ojos se estrechan
    const gap = 21 * s * squash;
    const ew = 15 * s;
    const eh = 23 * s;
    const wink = this.t < this.winkUntil;
    for (const side of [-1, 1]) {
      const x = ex + side * gap;
      let open = this.blink * (1 - this.exprMix.lid * 0.45);
      if (wink && side === 1) open = 0.09;
      const hh = Math.max(2.4, eh * open);
      const ww = ew * (1 + this.exprMix.wide * 0.1) * (0.6 + 0.4 * squash);
      // hueco negro detrás (los ojos siempre se leen, sea cual sea la forma)
      if (this.cuerpo) {
        // sombra suave: los ojos están hundidos en la materia
        ctx.save();
        ctx.translate(x, ey);
        ctx.scale(1, 1.25);
        const g = ctx.createRadialGradient(0, 0, ww * 0.4, 0, 0, ww * 1.45);
        g.addColorStop(0, 'rgba(0,0,0,.95)');
        g.addColorStop(0.45, 'rgba(0,0,0,.82)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 1;
        ctx.fillStyle = g;
        ctx.fillRect(-ww * 1.5, -ww * 1.5, ww * 3, ww * 3);
        ctx.restore();
      } else {
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.ellipse(x, ey, ww * 0.95, Math.max(eh * 0.62, hh * 0.75), 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // ojo: cápsula brillante
      ctx.globalAlpha = 1;
      ctx.save();
      ctx.shadowColor = rgb(this.color, 0.9);
      ctx.shadowBlur = 14 * s;
      ctx.fillStyle = rgb(this.eyeColor);
      ctx.beginPath();
      ctx.roundRect(x - ww / 2, ey - hh / 2, ww, hh, Math.min(ww, hh) / 2);
      ctx.fill();
      ctx.restore();
      // los recortes de expresión se quedan dentro del hueco del ojo
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(x, ey, ww * 0.95, Math.max(eh * 0.62, hh * 0.75), 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = '#000';
      // alegre: la parte de abajo se curva hacia arriba (ojos sonrientes, ∩)
      if (this.exprMix.happy > 0.02) {
        ctx.globalAlpha = Math.min(1, this.exprMix.happy * 1.4);
        ctx.beginPath();
        ctx.ellipse(x, ey + hh * 0.5, ww * 0.62, hh * 0.62 * this.exprMix.happy, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // triste: párpado caído hacia fuera
      if (this.exprMix.sad > 0.02) {
        ctx.globalAlpha = Math.min(1, this.exprMix.sad * 1.4);
        ctx.translate(x, ey - hh / 2);
        ctx.rotate(side * 0.42 * this.exprMix.sad);
        ctx.fillRect(-ww * 1.5, -hh, ww * 3, hh * (1 + 0.42 * this.exprMix.sad));
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }
  }
}
