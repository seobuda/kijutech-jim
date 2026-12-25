// Sonidos del ente, generados al momento con Web Audio (sin archivos): suaves y cortos.
// Usan el mismo contexto de audio que la voz, así que en iOS ya está desbloqueado al entrar.
// Vibración solo donde existe navigator.vibrate (Android); Safari en iPhone no la tiene.
import { getAudioContext } from '../audio';

export class Sfx {
  muted = false;
  readonly stats = { played: 0, vibrations: 0, last: '' };
  private noise: AudioBuffer | null = null;

  private ctx(): AudioContext | null {
    if (this.muted) return null;
    const c = getAudioContext();
    return c.state === 'running' ? c : null;
  }

  private count(name: string) {
    this.stats.played++;
    this.stats.last = name;
  }

  /** Tono corto con envolvente; `to` desliza la frecuencia. */
  private tone(freq: number, dur: number, opts: { type?: OscillatorType; vol?: number; to?: number; delay?: number } = {}) {
    const c = this.ctx();
    if (!c) return;
    const t0 = c.currentTime + (opts.delay ?? 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = opts.type ?? 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (opts.to) o.frequency.exponentialRampToValueAtTime(opts.to, t0 + dur);
    const v = opts.vol ?? 0.06;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  private noiseBuffer(c: AudioContext) {
    if (!this.noise) {
      const len = Math.round(c.sampleRate * 0.6);
      const b = c.createBuffer(1, len, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = b;
    }
    return this.noise;
  }

  /** Transformación: un soplo de ruido filtrado que sube. */
  whoosh() {
    const c = this.ctx();
    if (!c) return;
    this.count('whoosh');
    const t0 = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuffer(c);
    const f = c.createBiquadFilter();
    f.type = 'bandpass';
    f.Q.value = 1.4;
    f.frequency.setValueAtTime(350, t0);
    f.frequency.exponentialRampToValueAtTime(2600, t0 + 0.4);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.5);
    src.connect(f).connect(g).connect(c.destination);
    src.start(t0);
    src.stop(t0 + 0.55);
  }

  /** Toque: un "blip" cuyo tono depende de la altura (0 arriba, 1 abajo). */
  tap(y01 = 0.5) {
    this.count('tap');
    this.tone(900 - y01 * 400, 0.09, { type: 'triangle', vol: 0.05 });
  }

  pop() {
    this.count('pop');
    this.tone(520, 0.1, { to: 1250, vol: 0.06 });
    this.vibrate(15);
  }

  jump() {
    this.count('jump');
    this.tone(300, 0.22, { to: 760, type: 'triangle', vol: 0.05 });
    this.vibrate(20);
  }

  /** Ronroneo al acariciarlo. */
  purr() {
    const c = this.ctx();
    if (!c) return;
    this.count('purr');
    const t0 = c.currentTime;
    const o = c.createOscillator();
    o.type = 'triangle';
    o.frequency.value = 68;
    const lfo = c.createOscillator();
    lfo.frequency.value = 22;
    const lfoGain = c.createGain();
    lfoGain.gain.value = 0.03;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.15);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1);
    lfo.connect(lfoGain).connect(g.gain);
    o.connect(g).connect(c.destination);
    o.start(t0);
    lfo.start(t0);
    o.stop(t0 + 1.15);
    lfo.stop(t0 + 1.15);
    this.vibrate([12, 40, 12, 40, 12]);
  }

  /** Dos notas que suben: algo ha salido bien. */
  chime() {
    this.count('chime');
    this.tone(660, 0.25, { vol: 0.05 });
    this.tone(990, 0.35, { vol: 0.05, delay: 0.11 });
  }

  /** Campana: ha terminado el tiempo. */
  bell() {
    this.count('bell');
    for (const d of [0, 0.42]) {
      this.tone(1174, 0.9, { vol: 0.06, delay: d });
      this.tone(2349, 0.5, { vol: 0.02, delay: d });
    }
    this.vibrate([80, 60, 80]);
  }

  /** Tres notas: celebración (lista terminada, ganar). */
  fanfare() {
    this.count('fanfare');
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.28, { vol: 0.045, delay: i * 0.09, type: 'triangle' }));
    this.vibrate([20, 60, 30]);
  }

  /** Nota descendente: algo no ha ido bien. */
  low() {
    this.count('low');
    this.tone(420, 0.3, { to: 220, vol: 0.05, type: 'triangle' });
  }

  /** Cuenta atrás de un juego. */
  tick(n = 1) {
    this.count('tick');
    this.tone(n === 0 ? 1320 : 760, 0.08, { type: 'square', vol: 0.025 });
    this.vibrate(10);
  }

  /** Sacudida: un traqueteo de glifos. */
  rattle() {
    this.count('rattle');
    for (let i = 0; i < 7; i++) this.tone(500 + Math.random() * 900, 0.05, { type: 'square', vol: 0.018, delay: i * 0.045 });
    this.vibrate([30, 30, 30]);
  }

  /** Bostezo: una nota grave que baja despacio. */
  yawn() {
    this.count('yawn');
    this.tone(330, 0.9, { to: 180, vol: 0.03, type: 'sine' });
  }

  vibrate(pattern: number | number[]) {
    if (this.muted || typeof navigator.vibrate !== 'function') return;
    try {
      if (navigator.vibrate(pattern)) this.stats.vibrations++;
    } catch {
      /* sin vibración */
    }
  }
}
