// Modo conversación (manos libres): el micrófono queda abierto y se detecta la voz.
// - Mientras escucha, graba de forma continua (así no se pierde el principio de la frase).
// - Cuando hay voz y después ~1 s de silencio, envía lo grabado a /api/stt y luego a Mark.
// - Mientras Mark piensa y habla, suelta el micrófono: no se oye a sí mismo y en iOS el sonido
//   sigue saliendo por el altavoz (con el micrófono abierto, iOS lo baja o lo manda al auricular).
import { setAudioSession } from '../audio';
import { diag } from '../diag';
import { pickMimeType, transcribe } from './mic';

export type HandsFreeState = 'apagado' | 'escuchando' | 'oyendo' | 'enviando' | 'en-pausa';

export interface HandsFreeOptions {
  /** ¿Puede escuchar ahora? (false mientras Mark piensa o habla) */
  canListen: () => boolean;
  onState: (s: HandsFreeState) => void;
  onLevel: (level: number) => void;
  onText: (text: string) => void;
  onError: (message: string) => void;
}

const FRAME_MS = 50;
const ONSET_FRAMES = 3; // 150 ms de voz para empezar
const SILENCE_END_MS = 1000; // silencio que cierra la frase
const MIN_SPEECH_MS = 350;
const MAX_UTTERANCE_MS = 30_000;
const MAX_WINDOW_SILENT_MS = 15_000; // reinicia la grabación si nadie habla en un rato

export class HandsFree {
  state: HandsFreeState = 'apagado';
  readonly stats = { utterances: 0, lastText: '', discarded: 0 };
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private timer = 0;
  private floor = 0.01;
  private voiced = 0;
  private speechStart = 0;
  private lastVoice = 0;
  private windowStart = 0;
  private level = 0;
  private finishing = false;
  /** Contexto propio solo para medir el volumen del micrófono (separado de la voz de Mark). */
  private micCtx: AudioContext | null = null;

  constructor(private o: HandsFreeOptions) {}

  get enabled() {
    return this.state !== 'apagado';
  }

  private setState(s: HandsFreeState) {
    if (s === this.state) return;
    this.state = s;
    diag('manos-libres', { estado: s, micCtx: this.micCtx?.state });
    this.o.onState(s);
  }

  async enable(): Promise<boolean> {
    if (this.enabled) return true;
    this.setState('en-pausa');
    const ok = await this.openMic();
    if (!ok) {
      this.setState('apagado');
      return false;
    }
    this.timer = window.setInterval(() => this.tick(), FRAME_MS);
    return true;
  }

  disable() {
    clearInterval(this.timer);
    this.stopRecorder(true);
    this.closeMic();
    this.o.onLevel(0);
    this.setState('apagado');
  }

  private async openMic(): Promise<boolean> {
    setAudioSession('play-and-record');
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch (err) {
      const name = (err as DOMException)?.name;
      this.o.onError(name === 'NotAllowedError' ? 'Necesito permiso para usar el micrófono' : 'No puedo acceder al micrófono');
      diag('manos-libres-error', { name });
      setAudioSession('playback');
      return false;
    }
    if (!this.micCtx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.micCtx = new AC();
    }
    const ctx = this.micCtx;
    if (ctx.state !== 'running') await ctx.resume().catch(() => undefined);
    this.source = ctx.createMediaStreamSource(this.stream);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.source.connect(this.analyser);
    return true;
  }

  private closeMic() {
    this.source?.disconnect();
    this.source = null;
    this.analyser = null;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    // micrófono cerrado: el audio vuelve a modo reproducción (altavoz)
    setAudioSession('playback');
  }

  private startRecorder() {
    if (!this.stream) return;
    const mimeType = pickMimeType();
    this.chunks = [];
    this.recorder = new MediaRecorder(this.stream, mimeType ? { mimeType } : undefined);
    this.recorder.ondataavailable = (e) => {
      if (e.data.size) this.chunks.push(e.data);
    };
    this.recorder.start(250);
    this.windowStart = performance.now();
    this.voiced = 0;
    this.speechStart = 0;
  }

  /** Para la grabación. Si `discard`, se tira; si no, devuelve el audio. */
  private stopRecorder(discard: boolean): Promise<Blob | null> {
    const rec = this.recorder;
    this.recorder = null;
    if (!rec || rec.state === 'inactive') return Promise.resolve(null);
    return new Promise((resolve) => {
      rec.onstop = () => {
        if (discard) return resolve(null);
        const type = (rec.mimeType || this.chunks[0]?.type || 'audio/webm').split(';')[0];
        resolve(new Blob(this.chunks, { type }));
      };
      rec.stop();
    });
  }

  private rms(): number {
    if (!this.analyser) return 0;
    const data = new Float32Array(this.analyser.fftSize);
    this.analyser.getFloatTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i++) sum += data[i] * data[i];
    return Math.sqrt(sum / data.length);
  }

  private async tick() {
    if (this.finishing) return;
    const now = performance.now();

    // Mark está pensando o hablando: micrófono suelto
    if (!this.o.canListen()) {
      if (this.recorder) await this.stopRecorder(true);
      if (this.stream) this.closeMic();
      this.o.onLevel(0);
      this.setState('en-pausa');
      return;
    }
    // vuelve a escuchar
    if (!this.stream) {
      this.finishing = true;
      const ok = await this.openMic();
      this.finishing = false;
      if (!ok) return this.disable();
    }
    if (!this.recorder) {
      this.startRecorder();
      this.setState('escuchando');
    }

    const r = this.rms();
    // suelo de ruido adaptativo: baja rápido, sube despacio (y no mientras se habla)
    if (this.state !== 'oyendo') this.floor = r < this.floor ? r : this.floor * 0.995 + r * 0.005;
    const threshold = Math.max(0.012, this.floor * 2.8);
    const isVoice = r > threshold;
    this.level += (Math.min(1, r * 8) - this.level) * 0.4;
    this.o.onLevel(this.level);

    if (this.state === 'escuchando') {
      this.voiced = isVoice ? this.voiced + 1 : 0;
      if (this.voiced >= ONSET_FRAMES) {
        this.speechStart = now - ONSET_FRAMES * FRAME_MS;
        this.lastVoice = now;
        this.setState('oyendo');
      } else if (now - this.windowStart > MAX_WINDOW_SILENT_MS) {
        // nadie habla: empieza una grabación nueva para no acumular silencio
        await this.stopRecorder(true);
        this.startRecorder();
      }
      return;
    }

    if (this.state === 'oyendo') {
      if (isVoice) this.lastVoice = now;
      const ended = now - this.lastVoice > SILENCE_END_MS;
      const tooLong = now - this.speechStart > MAX_UTTERANCE_MS;
      if (ended || tooLong) await this.finishUtterance(this.lastVoice - this.speechStart);
    }
  }

  private async finishUtterance(speechMs: number) {
    this.finishing = true;
    const blob = await this.stopRecorder(false);
    if (!blob || speechMs < MIN_SPEECH_MS || blob.size < 1200) {
      this.stats.discarded++;
      this.finishing = false;
      this.setState('escuchando');
      this.startRecorder();
      return;
    }
    this.setState('enviando');
    try {
      const text = await transcribe(blob);
      this.stats.lastText = text;
      this.finishing = false;
      if (text && /[a-záéíóúñü0-9]/i.test(text)) {
        this.stats.utterances++;
        this.o.onText(text);
      } else {
        this.stats.discarded++;
      }
    } catch (err) {
      this.finishing = false;
      this.o.onError(err instanceof Error ? err.message : 'No he podido entenderte');
    }
    // si Mark no va a responder (texto vacío), seguimos escuchando
    if (this.enabled && this.o.canListen()) {
      this.setState('escuchando');
      this.startRecorder();
    } else if (this.enabled) {
      this.setState('en-pausa');
    }
  }
}
