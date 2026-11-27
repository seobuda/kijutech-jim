// Voz de Mark: pide cada frase a /api/tts en cuanto llega (en paralelo, para reducir la espera),
// las reproduce en orden con Web Audio y mueve la boca según el volumen del audio.
import { getAudioContext } from '../audio';
import type { Animator } from '../character/animator';
import type { Speaker } from './conversation';

const MUTE_KEY = 'mark-silencio';

export class VoiceSpeaker implements Speaker {
  muted = false;
  readonly stats = { played: 0, failed: 0, maxLevel: 0 };
  private prepared = new Map<string, Promise<AudioBuffer | null>>();
  private source: AudioBufferSourceNode | null = null;
  private finish: (() => void) | null = null;
  private analyser: AnalyserNode | null = null;
  private level = 0;
  private raf = 0;
  private generation = 0;

  constructor(private animator: Animator) {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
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

  prepare(text: string) {
    if (this.muted || this.prepared.has(text)) return;
    this.prepared.set(text, this.fetchAudio(text));
  }

  private async fetchAudio(text: string): Promise<AudioBuffer | null> {
    try {
      const r = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ texto: text }),
      });
      if (!r.ok) throw new Error(`tts ${r.status}`);
      const data = await r.arrayBuffer();
      return await getAudioContext().decodeAudioData(data);
    } catch (err) {
      console.warn('No se pudo sintetizar la voz:', err);
      this.stats.failed++;
      return null;
    }
  }

  async say(text: string): Promise<void> {
    const gen = this.generation;
    if (this.muted) return readingPause(text);
    let p = this.prepared.get(text);
    if (!p) {
      p = this.fetchAudio(text);
    }
    const buffer = await p;
    this.prepared.delete(text);
    if (gen !== this.generation) return; // se paró mientras esperábamos
    if (!buffer || this.muted) return readingPause(text);
    await this.play(buffer);
  }

  private play(buffer: AudioBuffer): Promise<void> {
    const ctx = getAudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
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
    return new Promise<void>((resolve) => {
      const done = () => {
        if (this.finish !== done) return;
        this.finish = null;
        this.source = null;
        cancelAnimationFrame(this.raf);
        this.level = 0;
        this.animator.mouthLevel = 0;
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
      this.animator.mouthLevel = this.level * 0.85;
      if (this.level > this.stats.maxLevel) this.stats.maxLevel = this.level;
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  stop() {
    this.generation++;
    this.prepared.clear();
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
