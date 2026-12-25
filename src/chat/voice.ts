// Voz del ente: pide cada frase a /api/tts en cuanto llega (en paralelo, para reducir la espera),
// las reproduce en orden con Web Audio y mueve la boca según el volumen del audio.
// El audio empieza a sonar según llega, sin esperar a tener la frase entera.
import { ensureAudioRunning, getAudioContext, reportAudioBlocked } from '../audio';
import { diag } from '../diag';
import { conversor } from './pcm';
import { apiFetch } from './session';

const MUTE_KEY = 'ente-silencio';

const COLCHON_S = 0.2; // audio que se junta antes de empezar, por si la red va a tirones
const ATASCO_MS = 6000; // sin recibir nada más: se da la frase por terminada

/** El audio de una frase, que puede estar llegando todavía. */
class Locucion {
  trozos: Float32Array[] = [];
  fin = false;
  segundos = 0;
  private avisa: (() => void) | null = null;
  constructor(readonly rate: number) {}
  pon(t: Float32Array) {
    this.trozos.push(t);
    this.segundos += t.length / this.rate;
    this.avisa?.();
  }
  acaba() {
    this.fin = true;
    this.avisa?.();
  }
  /** Espera a que llegue algo más (o a que se acabe). false: se ha atascado. */
  mas(): Promise<boolean> {
    return new Promise((resolve) => {
      const t = window.setTimeout(() => resolve(false), ATASCO_MS);
      this.avisa = () => {
        clearTimeout(t);
        this.avisa = null;
        resolve(true);
      };
    });
  }
  async junta(s: number) {
    while (!this.fin && this.segundos < s) if (!(await this.mas())) this.fin = true;
  }
}

/** Quien dice las frases. */
export interface Speaker {
  /** Prepara la frase con antelación (pide el audio) para reducir la espera. */
  prepare?(text: string): void;
  say(text: string): Promise<void>;
  stop(): void;
}

/** Lo que se mueve con el volumen de la voz (el pulso del ente, un ayudante). */
export interface MouthTarget {
  mouthLevel: number;
}

export class VoiceSpeaker implements Speaker {
  muted = false;
  readonly stats = { played: 0, failed: 0, blocked: 0, maxLevel: 0 };
  private prepared = new Map<string, Promise<Locucion | null>>();
  private sources = new Set<AudioBufferSourceNode>();
  private finish: (() => void) | null = null;
  private analyser: AnalyserNode | null = null;
  private level = 0;
  private raf = 0;
  private generation = 0;
  /** Cancela las frases pedidas a /api/tts que aún no han llegado (al interrumpir no se pagan). */
  private aborter = new AbortController();
  /** Quien mueve la boca ahora, si no es el cuerpo principal (un actor de una representación). */
  boca: MouthTarget | null = null;

  constructor(private animator: MouthTarget) {
    try {
      this.muted = (localStorage.getItem(MUTE_KEY) ?? localStorage.getItem('mark-silencio')) === '1'; // la clave de antes
    } catch {
      /* sin almacenamiento: no pasa nada */
    }
  }

  setMuted(m: boolean) {
    this.muted = m;
    try {
      localStorage.setItem(MUTE_KEY, m ? '1' : '0');
    } catch {
      /* ignorado */
    }
    if (m) this.stop();
  }

  prepare(text: string, voz = '') {
    const k = voz + '|' + text;
    if (this.muted || this.prepared.has(k)) return;
    this.prepared.set(k, this.fetchAudio(text, voz));
  }

  private async fetchAudio(text: string, voz: string): Promise<Locucion | null> {
    try {
      const r = await apiFetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texto: text, directo: true, ...(voz && { voz }) }),
        signal: this.aborter.signal,
      });
      if (!r.ok) throw new Error(`tts ${r.status}`);
      const ctx = getAudioContext();
      const loc = new Locucion(ctx.sampleRate);
      if (r.body && r.headers.get('content-type')?.startsWith('audio/pcm')) {
        void this.recibe(r.body.getReader(), loc);
        await loc.junta(COLCHON_S);
        if (!loc.trozos.length) throw new Error('voz vacía');
        return loc;
      }
      const buf = await ctx.decodeAudioData(await r.arrayBuffer());
      loc.pon(buf.getChannelData(0));
      loc.acaba();
      return loc;
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return null;
      console.warn('No se pudo sintetizar la voz:', err);
      this.stats.failed++;
      diag('voz-error', { msg: String((err as Error)?.message ?? err).slice(0, 120) });
      return null;
    }
  }

  private async recibe(lector: ReadableStreamDefaultReader<Uint8Array>, loc: Locucion) {
    const convierte = conversor(loc.rate);
    try {
      for (;;) {
        const { done, value } = await lector.read();
        if (done) break;
        const t = convierte(value);
        if (t.length) loc.pon(t);
      }
    } catch {
      /* cortado (al interrumpir o por la red): suena lo que haya llegado */
    }
    loc.acaba();
  }

  async say(text: string, voz = ''): Promise<void> {
    const k = voz + '|' + text;
    const gen = this.generation;
    if (this.muted) return readingPause(text);
    let p = this.prepared.get(k);
    if (!p) {
      p = this.fetchAudio(text, voz);
    }
    const loc = await p;
    this.prepared.delete(k);
    if (gen !== this.generation) return; // se paró mientras esperábamos
    if (!loc || this.muted) return readingPause(text);
    // el audio puede estar parado (iOS tras usar el micrófono, al volver de otra app…)
    if (!(await ensureAudioRunning())) {
      this.stats.blocked++;
      diag('voz-bloqueada', { estado: getAudioContext().state });
      reportAudioBlocked();
      return readingPause(text);
    }
    if (gen !== this.generation) return;
    await this.play(loc);
  }

  private play(loc: Locucion): Promise<void> {
    const ctx = getAudioContext();
    if (!this.analyser) {
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.connect(ctx.destination);
    }
    const salida = this.analyser;
    const n = ++this.stats.played;
    return new Promise<void>((resolve) => {
      let safety = 0;
      const done = () => {
        if (this.finish !== done) return;
        clearTimeout(safety);
        this.finish = null;
        this.sources.clear();
        cancelAnimationFrame(this.raf);
        this.level = 0;
        this.animator.mouthLevel = 0;
        if (this.boca) this.boca.mouthLevel = 0;
        resolve();
      };
      this.finish = done;
      this.lipSync();
      void (async () => {
        let hasta = 0; // cuándo acaba lo ya programado
        let huecos = 0;
        for (;;) {
          if (this.finish !== done) return; // interrumpido
          // lo que haya llegado, en un solo trozo
          const trozos = loc.trozos.splice(0);
          const total = trozos.reduce((s, t) => s + t.length, 0);
          if (total) {
            const buf = ctx.createBuffer(1, total, loc.rate);
            const datos = buf.getChannelData(0);
            let i = 0;
            for (const t of trozos) {
              datos.set(t, i);
              i += t.length;
            }
            const src = ctx.createBufferSource();
            src.buffer = buf;
            src.connect(salida);
            const ya = ctx.currentTime + 0.02;
            if (hasta && hasta < ya) huecos++;
            const cuando = Math.round(Math.max(hasta, ya) * loc.rate) / loc.rate;
            hasta = cuando + total / loc.rate;
            this.sources.add(src);
            src.onended = () => {
              this.sources.delete(src);
              if (loc.fin && !loc.trozos.length && !this.sources.size) done();
            };
            src.start(cuando);
            // por si el navegador no avisa del final (audio bloqueado a mitad): seguimos igual
            clearTimeout(safety);
            safety = window.setTimeout(done, (hasta - ctx.currentTime + 1.5) * 1000 + (loc.fin ? 0 : ATASCO_MS));
          }
          if (loc.fin && !loc.trozos.length) break;
          if (!(await loc.mas())) loc.fin = true;
        }
        if (n <= 3 || huecos) diag('voz', { n, estado: ctx.state, seg: +loc.segundos.toFixed(1), huecos });
        if (!this.sources.size) done();
      })();
    });
  }

  /** Volumen del audio → apertura de la boca, con ataque rápido y caída suave. */
  private lipSync() {
    const analyser = this.analyser!;
    const data = new Float32Array(analyser.fftSize);
    const step = () => {
      analyser.getFloatTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
      const rms = Math.sqrt(sum / data.length);
      const target = Math.max(0, Math.min(1, (rms - 0.012) * 4.5));
      this.level += (target - this.level) * (target > this.level ? 0.6 : 0.3);
      (this.boca ?? this.animator).mouthLevel = this.level * 0.85;
      if (this.level > this.stats.maxLevel) this.stats.maxLevel = this.level;
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  stop() {
    this.generation++;
    this.prepared.clear();
    this.aborter.abort();
    this.aborter = new AbortController();
    for (const s of this.sources) {
      try {
        s.stop();
      } catch {
        /* ya parado */
      }
    }
    this.finish?.();
  }
}

/** Sin voz: deja la frase en el subtítulo un tiempo proporcional a su longitud. */
function readingPause(text: string) {
  return new Promise<void>((r) => setTimeout(r, Math.min(2500, 250 + text.length * 25)));
}
