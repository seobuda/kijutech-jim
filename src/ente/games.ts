// Juegos rápidos: piedra, papel o tijera con la mano delante de la cámara. El ente cuenta con su
// cuerpo, lee tu mano (MediaPipe, en el móvil) y saca la suya al azar. El resultado se le pasa a
// Claude como aviso automático para que lo comente.
import type { Entity } from './entity';
import type { FaceTracker } from './face';
import type { Sfx } from './sfx';
import type { ShapeSpec } from './shapes';

export type Jugada = 'piedra' | 'papel' | 'tijera';
const EMOJI: Record<Jugada, string> = { piedra: '✊', papel: '✋', tijera: '✌️' };
const DE_GESTO: Record<string, Jugada> = { Closed_Fist: 'piedra', Open_Palm: 'papel', Victory: 'tijera' };
const GANA: Record<Jugada, Jugada> = { piedra: 'tijera', papel: 'piedra', tijera: 'papel' };

export function resultado(tu: Jugada, yo: Jugada): 'gana el usuario' | 'gana el ente' | 'empate' {
  if (tu === yo) return 'empate';
  return GANA[tu] === yo ? 'gana el usuario' : 'gana el ente';
}

export interface GameDeps {
  entity: Entity;
  face: FaceTracker;
  sfx: Sfx;
  shape: (s: ShapeSpec) => Promise<void>;
  /** Enciende la cámara si hace falta; devuelve un error o null. */
  ensureCamera: () => Promise<string | null>;
  say: (text: string) => void;
}

export class Games {
  playing = false;
  readonly stats = { partidas: 0, last: null as null | { tu: Jugada | null; yo: Jugada; res: string } };
  /** Para las pruebas: fuerza la jugada del ente. */
  forceMine: Jugada | null = null;

  constructor(private d: GameDeps) {}

  /** Juega una partida y devuelve el texto del aviso para Claude. */
  async rps(): Promise<string> {
    if (this.playing) return '';
    this.playing = true;
    try {
      const camErr = await this.d.ensureCamera();
      const ready = !camErr && (await this.d.face.handsReady(9000));
      if (ready) this.d.say('enséñame la mano…');
      for (const n of ['1', '2', '3']) {
        this.d.sfx.tick(1);
        await this.d.shape({ kind: 'texto', texto: n });
        await new Promise((r) => setTimeout(r, 450));
      }
      this.d.sfx.tick(0);
      // tu jugada: lo que vea la cámara en el segundo y medio siguiente (o lo último visto)
      let tu: Jugada | null = null;
      if (ready || this.d.face.hand.at) {
        const t0 = performance.now();
        while (performance.now() - t0 < 1500) {
          const h = this.d.face.hand;
          if (DE_GESTO[h.name] && performance.now() - h.at < 600) {
            tu = DE_GESTO[h.name];
            break;
          }
          await new Promise((r) => setTimeout(r, 100));
        }
      }
      const jugadas: Jugada[] = ['piedra', 'papel', 'tijera'];
      const yo = this.forceMine ?? jugadas[Math.floor(Math.random() * 3)];
      await this.d.shape({ kind: 'emoji', emoji: EMOJI[yo] });
      this.stats.partidas++;
      if (!tu) {
        this.stats.last = { tu: null, yo, res: 'sin ver' };
        return `[Aviso automático] Piedra, papel o tijera: tú has sacado ${yo}, pero no he podido ver la mano del usuario${camErr ? ' (la cámara no está disponible)' : ''}. Pregúntale qué ha sacado y di quién gana.`;
      }
      const res = resultado(tu, yo);
      this.stats.last = { tu, yo, res };
      if (res === 'gana el ente') {
        this.d.entity.beHappy(2.5);
        this.d.entity.jump(0.6);
        this.d.sfx.chime();
      } else if (res === 'gana el usuario') {
        this.d.entity.setExpression('sorprendido');
        setTimeout(() => this.d.entity.setExpression('neutral'), 1800);
        this.d.sfx.low();
      }
      return `[Aviso automático] Piedra, papel o tijera: el usuario ha sacado ${tu} y tú ${yo}. Resultado: ${res}.`;
    } finally {
      this.playing = false;
    }
  }
}
