// Escucha el ambiente mientras baila: rebota con los golpes graves de la música, se sobresalta con
// un aplauso y se "tapa los oídos" si hay mucho ruido. Si no puede abrir el micrófono o no oye
// ritmo, baila a su propio tempo. El audio se analiza en el móvil: no se graba ni se envía nada.
import { setAudioSession } from '../audio';
import { diag } from '../diag';
import type { Entity } from './entity';

export class Ambient {
  on = false;
  readonly stats = { beats: 0, ownBeats: 0, claps: 0, mic: false };
  private stream: MediaStream | null = null;
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private timer = 0;
  private endTimer = 0;
  private bassAvg = 0;
  private rmsAvg = 0;
  private lastBeat = 0;
  private lastHeard = 0;
  private loudSince = 0;
  private freq: Uint8Array<ArrayBuffer> | null = null;
  private wave: Float32Array<ArrayBuffer> | null = null;

  constructor(private entity: Entity) {}

  /** Baila `seconds` segundos. Devuelve cuando termina (o se para). */
  async dance(seconds: number): Promise<void> {
    this.stop();
    this.on = true;
    this.entity.danceUntil = performance.now() / 1000 + 9999; // hasta que se pare (el ente usa su propio reloj)
    await this.openMic();
    const start = performance.now();
    this.lastBeat = start;
    this.lastHeard = 0;
    this.timer = window.setInterval(() => this.step(), 40);
    return new Promise((resolve) => {
      this.endTimer = window.setTimeout(() => {
        this.stop();
        resolve();
      }, seconds * 1000);
    });
  }

  private async openMic() {
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AC();
      await this.ctx.resume().catch(() => undefined);
      const src = this.ctx.createMediaStreamSource(this.stream);
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 1024;
      this.analyser.smoothingTimeConstant = 0.2;
      src.connect(this.analyser);
      this.freq = new Uint8Array(this.analyser.frequencyBinCount);
      this.wave = new Float32Array(this.analyser.fftSize);
      this.stats.mic = true;
    } catch (err) {
      diag('ambiente-sin-micro', { name: (err as DOMException)?.name });
      this.stats.mic = false;
    }
  }

  private step() {
    const now = performance.now();
    const e = this.entity;
    if (this.analyser && this.freq && this.wave && this.ctx) {
      this.analyser.getByteFrequencyData(this.freq);
      this.analyser.getFloatTimeDomainData(this.wave);
      // graves: hasta ~150 Hz
      const binHz = this.ctx.sampleRate / this.analyser.fftSize;
      const top = Math.max(2, Math.round(150 / binHz));
      let bass = 0;
      for (let i = 1; i <= top; i++) bass += this.freq[i];
      bass /= top * 255;
      let sum = 0;
      for (const v of this.wave) sum += v * v;
      const rms = Math.sqrt(sum / this.wave.length);
      // aplauso: un pico brusco de volumen sobre lo habitual
      if (rms > 0.22 && rms > this.rmsAvg * 4.5 && now - this.lastBeat > 250) {
        this.stats.claps++;
        e.startle();
      }
      // golpe de música: graves por encima de su media reciente
      if (bass > 0.25 && bass > this.bassAvg * 1.3 && now - this.lastBeat > 280) {
        this.lastBeat = now;
        this.lastHeard = now;
        this.stats.beats++;
        e.beat(Math.min(1.4, bass * 2));
      }
      this.bassAvg += (bass - this.bassAvg) * 0.06;
      this.rmsAvg += (rms - this.rmsAvg) * 0.05;
      // mucho ruido sostenido: se tapa los oídos
      if (this.rmsAvg > 0.25) this.loudSince ||= now;
      else this.loudSince = 0;
      e.covered = !!this.loudSince && now - this.loudSince > 1500;
    }
    // sin música (o sin micrófono): su propio ritmo, ~110 pulsaciones por minuto
    if (now - this.lastHeard > 1500 && now - this.lastBeat > 545) {
      this.lastBeat = now;
      this.stats.ownBeats++;
      e.beat(0.8);
    }
  }

  stop() {
    clearInterval(this.timer);
    clearTimeout(this.endTimer);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    void this.ctx?.close().catch(() => undefined);
    this.ctx = null;
    this.analyser = null;
    if (this.on) setAudioSession('playback'); // que la voz vuelva al altavoz en iOS
    this.on = false;
    this.entity.danceUntil = 0;
    this.entity.covered = false;
  }
}
