// Modo conversación (manos libres): el micrófono queda abierto y se detecta la voz.
// - Mientras escucha, graba de forma continua (así no se pierde el principio de la frase).
// - Mientras hablas se va transcribiendo (oido.ts); al callar, el texto va al ente. Se espera menos si la frase
//   está acabada y más si se ha quedado a medias. Si eso falla, se envía lo grabado a /api/stt.
// - Mientras el ente piensa y habla, suelta el micrófono: no se oye a sí mismo y en iOS el sonido
//   sigue saliendo por el altavoz (con el micrófono abierto, iOS lo baja o lo manda al auricular).
import { setAudioSession } from '../audio';
import { diag } from '../diag';
import { escrito, pickMimeType } from './mic';
import { micContext, oido } from './oido';

export type HandsFreeState = 'apagado' | 'escuchando' | 'oyendo' | 'enviando' | 'en-pausa';

export interface HandsFreeOptions {
  /** ¿Puede escuchar ahora? (false mientras el ente piensa o habla) */
  canListen: () => boolean;
  onState: (s: HandsFreeState) => void;
  onLevel: (level: number) => void;
  onText: (text: string) => void;
  onError: (message: string) => void;
  /** ¿Suena música ahora? (el ente baila): entonces no se envía nada a transcribir */
  isMusic?: () => boolean;
  /** Se ha apagado solo (app en segundo plano o mucho rato sin frases): motivo para avisar. */
  onAutoOff?: (motivo: 'oculta' | 'inactivo') => void;
}

// Transcripciones típicas de ruido o silencio (Whisper y similares "alucinan" estas frases)
const HALLUCINATIONS = /subt[ií]tulos|amara\.org|gracias por ver|suscr[ií]bete|thank(s)? for watching/i;

const FRAME_MS = 50;
const ONSET_FRAMES = 3; // 150 ms de voz para empezar
const SILENCE_END_MS = 1000; // silencio que cierra la frase…
const SILENCE_DONE_MS = 600; // …si ya se ve que está acabada
const SILENCE_HALF_MS = 1700; // …si se ha quedado en «quiero que»
const MIN_SPEECH_MS = 450; // un aplauso (~150 ms) no es una frase
const NO_PAUSE_MS = 6000; // el habla tiene pausas; 6 s sin ninguna es música o ruido
const MAX_UTTERANCE_MS = 30_000;
const MAX_WINDOW_SILENT_MS = 15_000; // reinicia la grabación si nadie habla en un rato
// se apaga solo si en este tiempo no ha llegado ninguna frase válida (una tele, una reunión…)
export const IDLE_OFF_MS = 3 * 60_000;
const MAX_DISCARDS_IN_ROW = 8;

export class HandsFree {
  state: HandsFreeState = 'apagado';
  readonly stats: { utterances: number; lastText: string; discarded: number; music?: number; recovered?: number } = { utterances: 0, lastText: '', discarded: 0 };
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
  private lastQuiet = 0;
  private lastRecover = -Infinity;
  /** última frase aceptada (o activación) y descartes seguidos: para el apagado automático */
  private lastUseful = 0;
  private discardsInRow = 0;
  private onHidden = () => {
    if (document.hidden && this.enabled) this.autoOff('oculta');
  };
  /** Contexto propio solo para medir el volumen del micrófono (separado de la voz del ente). */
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
    oido.prepara();
    const ok = await this.openMic();
    if (!ok) {
      this.setState('apagado');
      return false;
    }
    this.timer = window.setInterval(() => this.tick(), FRAME_MS);
    this.lastUseful = performance.now();
    this.discardsInRow = 0;
    // con la app en segundo plano no se escucha: ni coste, ni voces ajenas, ni batería
    document.addEventListener('visibilitychange', this.onHidden);
    return true;
  }

  private autoOff(motivo: 'oculta' | 'inactivo') {
    diag('manos-libres-auto', { motivo });
    this.disable();
    this.o.onAutoOff?.(motivo);
  }

  /** Comprueba si toca apagarse por falta de uso (se llama en cada tick). */
  private checkIdle(now: number) {
    if (!this.o.canListen()) {
      this.lastUseful = Math.max(this.lastUseful, now - IDLE_OFF_MS / 2); // mientras habla el ente no cuenta
      return false;
    }
    if (now - this.lastUseful > IDLE_OFF_MS || this.discardsInRow >= MAX_DISCARDS_IN_ROW) {
      this.autoOff('inactivo');
      return true;
    }
    return false;
  }

  disable() {
    document.removeEventListener('visibilitychange', this.onHidden);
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
    const ctx = (this.micCtx = micContext());
    if (ctx.state !== 'running') await ctx.resume().catch(() => undefined);
    // si el sistema corta el micrófono (llamada, Siri, otra app), se intenta recuperar
    for (const track of this.stream.getAudioTracks()) track.addEventListener('ended', () => void this.recover());
    this.source = ctx.createMediaStreamSource(this.stream);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.source.connect(this.analyser);
    await oido.engancha(this.stream);
    return true;
  }

  /** El micrófono se ha perdido: un reintento (como mucho uno cada 10 s) o se apaga con aviso. */
  private async recover() {
    if (!this.enabled || !this.stream) return;
    const now = performance.now();
    diag('manos-libres-micro-perdido', {});
    this.stopRecorder(true);
    this.closeMic();
    if (now - this.lastRecover < 10_000 || !(await this.openMic())) {
      this.disable();
      this.o.onError('He perdido el micrófono. Toca Conversación para volver a activarlo');
      return;
    }
    this.lastRecover = now;
    this.stats.recovered = (this.stats.recovered ?? 0) + 1;
  }

  private closeMic() {
    oido.suelta();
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
    if (this.checkIdle(now)) return;

    // el ente está pensando o hablando: micrófono suelto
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
    if (this.stream && this.stream.getAudioTracks().some((t) => t.readyState !== 'live')) return void this.recover();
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

    if (!isVoice) this.lastQuiet = now;
    const music = this.o.isMusic?.() ?? false;
    if (this.state === 'escuchando') {
      this.voiced = isVoice && !music ? this.voiced + 1 : 0;
      if (this.voiced >= ONSET_FRAMES) {
        this.speechStart = now - ONSET_FRAMES * FRAME_MS;
        this.lastVoice = now;
        oido.empieza();
        this.setState('oyendo');
      } else if (now - this.windowStart > MAX_WINDOW_SILENT_MS) {
        // nadie habla: empieza una grabación nueva para no acumular silencio
        await this.stopRecorder(true);
        this.startRecorder();
      }
      return;
    }

    if (this.state === 'oyendo') {
      // música (baile) o sonido sin pausas: no es alguien hablando, se descarta
      if (music || now - this.lastQuiet > NO_PAUSE_MS) {
        oido.cancela();
        this.stats.music = (this.stats.music ?? 0) + 1;
        this.stats.discarded++;
        await this.stopRecorder(true);
        this.startRecorder();
        this.setState('escuchando');
        return;
      }
      if (isVoice) this.lastVoice = now;
      const silencio = oido.acabada() ? SILENCE_DONE_MS : oido.aMedias() ? SILENCE_HALF_MS : SILENCE_END_MS;
      const ended = now - this.lastVoice > silencio;
      const tooLong = now - this.speechStart > MAX_UTTERANCE_MS;
      if (ended || tooLong) await this.finishUtterance(this.lastVoice - this.speechStart);
    }
  }

  private async finishUtterance(speechMs: number) {
    this.finishing = true;
    const blob = await this.stopRecorder(false);
    if (!blob || speechMs < MIN_SPEECH_MS || blob.size < 1200) {
      oido.cancela();
      this.stats.discarded++;
      this.discardsInRow++;
      this.finishing = false;
      this.setState('escuchando');
      this.startRecorder();
      return;
    }
    const alVuelo = oido.termina(true);
    this.setState('enviando');
    try {
      const text = await escrito(alVuelo, blob);
      this.stats.lastText = text;
      this.finishing = false;
      if (text && /[a-záéíóúñü0-9]/i.test(text) && !HALLUCINATIONS.test(text)) {
        this.stats.utterances++;
        this.lastUseful = performance.now();
        this.discardsInRow = 0;
        this.o.onText(text);
      } else {
        this.stats.discarded++;
        this.discardsInRow++;
      }
    } catch (err) {
      this.finishing = false;
      this.o.onError(err instanceof Error ? err.message : 'No he podido entenderte');
    }
    // si el ente no va a responder (texto vacío), seguimos escuchando
    if (this.enabled && this.o.canListen()) {
      this.setState('escuchando');
      this.startRecorder();
    } else if (this.enabled) {
      this.setState('en-pausa');
    }
  }
}
