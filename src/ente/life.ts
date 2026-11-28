// Vida propia: cuando nadie le habla ni le toca, de vez en cuando hace algo por su cuenta (bosteza,
// mira alrededor, da una vuelta, juega a ser algo pequeño). Con la cámara encendida, te saluda
// cuando vuelves y se queda dormido si te vas un rato. Nada de esto llama a la IA.
import type { Entity } from './entity';
import type { Sfx } from './sfx';

export interface LifeDeps {
  entity: Entity;
  sfx: Sfx;
  /** ¿Puede hacer cosas ahora? (no habla, no piensa, nadie le habla) */
  canAct: () => boolean;
  /** ¿Puede cambiar de forma? (es la nube normal, sin lista ni reloj) */
  canTransform: () => boolean;
  transform: (emoji: string | null) => Promise<void>;
  onGreet: () => void;
}

const TOYS = ['✨', '⭐', '🌙', '🪐', '🫧', '💡', '🌱', '🎈', '🧩'];
export const IDLE_AFTER_MS = 25_000;

export class Life {
  readonly stats = { acts: 0, last: '', greets: 0 };
  private lastInteraction = performance.now();
  private nextAct = performance.now() + IDLE_AFTER_MS;
  private wasAway = false;
  private timer: number;

  constructor(private d: LifeDeps) {
    this.timer = window.setInterval(() => this.step(), 1000);
  }

  /** Cualquier interacción (hablar, tocar, gesto) aplaza la vida propia. */
  touch() {
    this.lastInteraction = performance.now();
    this.nextAct = Math.max(this.nextAct, this.lastInteraction + IDLE_AFTER_MS);
  }

  /** Hace ya una de sus cosas (pruebas y /debug). */
  act(kind?: string) {
    const e = this.d.entity;
    const night = e.mood.name === 'noche' || e.mood.name === 'tarde';
    const options = ['mirar', 'mirar', 'bostezo', 'vuelta', 'jugar', 'estirarse'];
    if (night) options.push('bostezo', 'bostezo');
    let k = kind ?? options[Math.floor(Math.random() * options.length)];
    if (k === 'jugar' && !this.d.canTransform()) k = 'vuelta';
    this.stats.acts++;
    this.stats.last = k;
    switch (k) {
      case 'bostezo':
        e.yawn();
        this.d.sfx.yawn();
        break;
      case 'vuelta':
        e.spin();
        break;
      case 'estirarse':
        e.jump(0.35);
        break;
      case 'jugar': {
        const toy = TOYS[Math.floor(Math.random() * TOYS.length)];
        void this.d.transform(toy).then(() =>
          setTimeout(() => {
            // vuelve a su forma solo si sigue siendo el juguete (nadie ha pedido otra cosa)
            const spec = e.shape.spec;
            if (spec.kind === 'emoji' && spec.emoji === toy) void this.d.transform(null);
          }, 2600),
        );
        break;
      }
      case 'mirar':
      default: {
        // mira a un lado, luego al otro
        const side = Math.random() < 0.5 ? -1 : 1;
        e.glance(side * 0.95, -0.2 + Math.random() * 0.4, 1.1);
        setTimeout(() => e.glance(-side * 0.9, Math.random() * 0.4 - 0.2, 0.9), 1100);
        break;
      }
    }
  }

  private step() {
    const now = performance.now();
    const e = this.d.entity;
    // cámara: saludo al volver tras 20 s fuera
    const away = e.faceAwaySeconds;
    if (e.cameraOn) {
      if (away > 20) this.wasAway = true;
      else if (this.wasAway && e.faceVisible) {
        this.wasAway = false;
        this.stats.greets++;
        e.beHappy(2.5);
        e.nod();
        this.d.sfx.chime();
        this.d.onGreet();
        this.touch();
      }
    } else this.wasAway = false;
    // dormido (cámara encendida y nadie en un minuto): no hace nada más
    if (away > 60) return;
    if (!this.d.canAct()) {
      this.nextAct = Math.max(this.nextAct, now + 8000);
      return;
    }
    if (now - this.lastInteraction < IDLE_AFTER_MS || now < this.nextAct) return;
    this.act();
    this.nextAct = now + 10_000 + Math.random() * 15_000;
  }

  dispose() {
    clearInterval(this.timer);
  }
}
