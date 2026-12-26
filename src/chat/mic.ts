// Pulsar para hablar: graba con MediaRecorder y transcribe con /api/stt.
// - Mantener pulsado: graba mientras está pulsado.
// - Toque corto: empieza a grabar y un segundo toque termina (más cómodo para niños).
// iOS Safari graba en audio/mp4; Chrome/Android en audio/webm.

import { setAudioSession } from '../audio';
import { oido } from './oido';
import { apiFetch } from './session';

const TYPES = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus', 'audio/ogg'];
const TAP_MS = 350;
const MAX_MS = 30_000;
const MIN_BYTES = 1200;
const RELEASE_IDLE_MS = 60_000;

/** Envía el audio a /api/stt y devuelve el texto transcrito. */
export async function transcribe(blob: Blob): Promise<string> {
  const type = (blob.type || 'audio/webm').split(';')[0];
  const r = await apiFetch('/api/stt', {
    method: 'POST',
    headers: { 'Content-Type': type },
    body: blob,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || `Error ${r.status}`);
  return String(data.texto ?? '').trim();
}

/** El texto de lo que se acaba de decir: el que se ha ido sacando sobre la marcha o, si no, el de la grabación. */
export async function escrito(alVuelo: Promise<string | null>, blob: Blob): Promise<string> {
  return (await alVuelo) || transcribe(blob);
}

export function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === 'undefined') return undefined;
  return TYPES.find((t) => MediaRecorder.isTypeSupported?.(t));
}

export type MicState = 'idle' | 'recording' | 'transcribing';

export interface MicOptions {
  button: HTMLButtonElement;
  canStart: () => boolean;
  onStart: () => void;
  onState: (s: MicState) => void;
  onText: (text: string) => void;
  onError: (message: string) => void;
}

export class PushToTalk {
  state: MicState = 'idle';
  readonly stats = { recordings: 0, lastMime: '', lastBytes: 0, lastText: '' };
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private pressedAt = 0;
  private toggleMode = false;
  private maxTimer = 0;
  private releaseTimer = 0;
  private cancelled = false;

  constructor(private o: MicOptions) {
    const b = o.button;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      b.disabled = true;
      b.title = 'Este navegador no permite grabar audio';
      return;
    }
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      try {
        b.setPointerCapture?.(e.pointerId);
      } catch {
        /* sin captura: soltar fuera del botón también termina */
      }
      void this.press();
    });
    b.addEventListener('pointerup', () => this.release());
    b.addEventListener('pointercancel', () => this.release());
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    // teclado: espacio/intro alternan grabación
    b.addEventListener('keydown', (e) => {
      if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
        e.preventDefault();
        if (this.state === 'recording') this.stop();
        else {
          this.toggleMode = true;
          void this.start();
        }
      }
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (this.state === 'recording') this.cancel();
        this.releaseStream();
      }
    });
  }

  private setState(s: MicState) {
    this.state = s;
    this.o.onState(s);
  }

  private async press() {
    if (this.state === 'recording') {
      // segundo toque en modo "toque corto": termina
      if (this.toggleMode) this.stop();
      return;
    }
    this.pressedAt = performance.now();
    this.toggleMode = false;
    await this.start();
  }

  private release() {
    if (this.state !== 'recording' || this.toggleMode) return;
    if (performance.now() - this.pressedAt < TAP_MS) {
      this.toggleMode = true; // toque corto: sigue grabando hasta el siguiente toque
      return;
    }
    this.stop();
  }

  private async getStream(): Promise<MediaStream> {
    clearTimeout(this.releaseTimer);
    if (this.stream && this.stream.getAudioTracks().some((t) => t.readyState === 'live')) return this.stream;
    setAudioSession('play-and-record');
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    return this.stream;
  }

  /** Libera el micrófono si no se usa en un rato (quita el indicador de grabación del sistema). */
  private scheduleRelease() {
    clearTimeout(this.releaseTimer);
    this.releaseTimer = window.setTimeout(() => this.releaseStream(), RELEASE_IDLE_MS);
  }

  private releaseStream() {
    oido.suelta();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    setAudioSession('playback');
  }

  async start() {
    if (this.state !== 'idle' || !this.o.canStart()) return;
    this.o.onStart();
    let stream: MediaStream;
    try {
      this.setState('recording'); // feedback inmediato mientras se concede el permiso
      oido.prepara();
      stream = await this.getStream();
      await oido.engancha(stream);
    } catch (err) {
      this.setState('idle');
      const name = (err as DOMException)?.name;
      this.o.onError(
        name === 'NotAllowedError' ? 'Necesito permiso para usar el micrófono' : 'No puedo acceder al micrófono',
      );
      return;
    }
    if ((this.state as MicState) !== 'recording') return; // se canceló mientras pedía permiso
    const mimeType = pickMimeType();
    this.chunks = [];
    this.cancelled = false;
    this.recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    this.recorder.ondataavailable = (e) => {
      if (e.data.size) this.chunks.push(e.data);
    };
    this.recorder.onstop = () => void this.finish();
    this.recorder.start(250);
    oido.empieza();
    this.maxTimer = window.setTimeout(() => this.stop(), MAX_MS);
  }

  stop() {
    clearTimeout(this.maxTimer);
    if (this.recorder?.state === 'recording') this.recorder.stop();
    else if (this.state === 'recording') this.setState('idle');
  }

  cancel() {
    this.cancelled = true;
    this.stop();
  }

  private async finish() {
    const type = (this.recorder?.mimeType || this.chunks[0]?.type || 'audio/webm').split(';')[0];
    const blob = new Blob(this.chunks, { type });
    this.recorder = null;
    const vale = !this.cancelled && blob.size >= MIN_BYTES;
    const alVuelo = vale ? oido.termina() : null;
    // se suelta el micrófono al terminar: con él abierto iOS baja el volumen de la voz del ente
    this.releaseStream();
    if (this.cancelled) return this.setState('idle');
    if (!alVuelo) {
      this.setState('idle');
      return this.o.onError('Mantén pulsado el botón mientras hablas');
    }
    this.setState('transcribing');
    this.stats.recordings++;
    this.stats.lastMime = type;
    this.stats.lastBytes = blob.size;
    try {
      const text = await escrito(alVuelo, blob);
      this.stats.lastText = text;
      this.setState('idle');
      if (text) this.o.onText(text);
      else this.o.onError('No te he oído bien. ¿Lo repites?');
    } catch (err) {
      this.setState('idle');
      this.o.onError(err instanceof Error ? err.message : 'No he podido entenderte');
    }
  }
}
