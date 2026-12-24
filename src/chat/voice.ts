// Voz del ente: pide cada frase a /api/tts en cuanto llega (en paralelo, para reducir la espera),
// las reproduce en orden con Web Audio y mueve la boca según el volumen del audio.
import { ensureAudioRunning, getAudioContext, reportAudioBlocked } from '../audio';
import { diag } from '../diag';
import { apiFetch } from './session';

const MUTE_KEY = 'ente-silencio';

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
  private prepared = new Map<string, Promise<AudioBuffer | null>>();
  private source: AudioBufferSourceNode | null = null;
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

  private async fetchAudio(text: string, voz: string): Promise<AudioBuffer | null> {
    try {
      const r = await apiFetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texto: text, ...(voz && { voz }) }),
        signal: this.aborter.signal,
      });
      if (!r.ok) throw new Error(`tts ${r.status}`);
      const data = await r.arrayBuffer();
      return await getAudioContext().decodeAudioData(data);
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return null;
      console.warn('No se pudo sintetizar la voz:', err);
      this.stats.failed++;
      diag('voz-error', { msg: String((err as Error)?.message ?? err).slice(0, 120) });
      return null;
    }
  }

  async say(text: string, voz = ''): Promise<void> {
    const k = voz + '|' + text;
    const gen = this.generation;
    if (this.muted) return readingPause(text);
    let p = this.prepared.get(k);
    if (!p) {
      p = this.fetchAudio(text, voz);
    }
    const buffer = await p;
    this.prepared.delete(k);
    if (gen !== this.generation) return; // se paró mientras esperábamos
    if (!buffer || this.muted) return readingPause(text);
    // el audio puede estar parado (iOS tras usar el micrófono, al volver de otra app…)
    if (!(await ensureAudioRunning())) {
      this.stats.blocked++;
      diag('voz-bloqueada', { estado: getAudioContext().state });
      reportAudioBlocked();
      return readingPause(text);
    }
    if (gen !== this.generation) return;
    await this.play(buffer);
  }

  private play(buffer: AudioBuffer): Promise<void> {
    const ctx = getAudioContext();
    if (!this.analyser) {
      this.analyser = ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.connect(ctx.destination);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.analyser);
    this.source = src;
    this.stats.played++;
    if (this.stats.played <= 3) diag('voz', { n: this.stats.played, estado: ctx.state, seg: +buffer.duration.toFixed(1) });
    return new Promise<void>((resolve) => {
      // por si el navegador no avisa del final (audio bloqueado a mitad): seguimos igual
      const safety = window.setTimeout(() => done(), (buffer.duration + 1.5) * 1000);
      const done = () => {
        if (this.finish !== done) return;
        clearTimeout(safety);
        this.finish = null;
        this.source = null;
        cancelAnimationFrame(this.raf);
        this.level = 0;
        this.animator.mouthLevel = 0;
        if (this.boca) this.boca.mouthLevel = 0;
        resolve();
      };
      this.finish = done;
      src.onended = done;
      src.start();
      this.lipSync();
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
    try {
      this.source?.stop();
    } catch {
      /* ya parado */
    }
    this.finish?.();
  }
}

/** Sin voz: deja la frase en el subtítulo un tiempo proporcional a su longitud. */
function readingPause(text: string) {
  return new Promise<void>((r) => setTimeout(r, Math.min(2500, 250 + text.length * 25)));
}
