// "¿Qué es esto?": una cámara a pantalla completa para enseñarle algo al ente. Al disparar se hace
// una foto JPEG reducida (lado mayor ≤ 1024 px, como recomienda Anthropic para la visión) y se
// envía con la pregunta. No hay vídeo continuo: solo la foto que tú decides hacer.
import { diag } from '../diag';

export interface PhotoResult {
  data: string; // data:image/jpeg;base64,…
  w: number;
  h: number;
}

const MAX = 1024;

export function frameToJpeg(src: CanvasImageSource, sw: number, sh: number, max = MAX): PhotoResult {
  const k = Math.min(1, max / Math.max(sw, sh));
  const c = document.createElement('canvas');
  c.width = Math.round(sw * k);
  c.height = Math.round(sh * k);
  c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height);
  return { data: c.toDataURL('image/jpeg', 0.82), w: c.width, h: c.height };
}

export class PhotoCapture {
  open = false;
  readonly stats = { photos: 0, cancels: 0, errors: 0 };
  private el: HTMLDivElement;
  private video: HTMLVideoElement;
  private hint: HTMLParagraphElement;
  private still: HTMLImageElement;
  private confirmTimer = 0;
  private pending: PhotoResult | null = null;
  private stream: MediaStream | null = null;
  private facing: 'environment' | 'user' = 'environment';
  private resolve: ((r: PhotoResult | null) => void) | null = null;

  constructor() {
    const el = document.createElement('div');
    el.id = 'ente-camara';
    el.hidden = true;
    el.innerHTML = `
      <video playsinline muted></video>
      <img class="vista" alt="La foto que vas a enviar" hidden />
      <p class="pista">Enséñame lo que quieras y pulsa el botón</p>
      <div class="barra">
        <button type="button" class="cerrar" aria-label="Cerrar la cámara">✕</button>
        <button type="button" class="disparar" aria-label="Hacer la foto"></button>
        <button type="button" class="girar" aria-label="Cambiar de cámara">⟲</button>
      </div>`;
    document.getElementById('app')!.append(el);
    this.el = el;
    this.video = el.querySelector('video')!;
    this.hint = el.querySelector('.pista')!;
    this.still = el.querySelector('.vista')!;
    el.querySelector('.cerrar')!.addEventListener('click', () => {
      clearTimeout(this.confirmTimer);
      this.pending = null;
      this.finish(null);
    });
    el.querySelector('.girar')!.addEventListener('click', () => {
      this.facing = this.facing === 'environment' ? 'user' : 'environment';
      void this.startStream();
    });
    el.querySelector('.disparar')!.addEventListener('click', () => {
      // con una foto esperando confirmación, el botón la envía
      if (this.pending && this.el.classList.contains('pedir')) {
        clearTimeout(this.confirmTimer);
        const p = this.pending;
        this.pending = null;
        this.finish(p);
      } else this.shoot();
    });
  }

  /** Enseña una foto que no has hecho tú (la de la cámara frontal al decir "¿qué es esto?") y solo
   *  la envía si tocas el botón; si no, se descarta sola. Ninguna imagen sale del móvil sin un toque. */
  confirm(photo: PhotoResult, hint?: string): Promise<PhotoResult | null> {
    if (this.open) this.finish(null);
    this.open = true;
    this.el.hidden = false;
    this.el.classList.add('confirmando');
    return new Promise((resolve) => {
      this.resolve = resolve;
      this.showStill(photo, hint, true);
    });
  }

  private showStill(photo: PhotoResult, hint?: string, askTap = false) {
    this.pending = photo;
    this.still.src = photo.data;
    this.still.hidden = false;
    this.video.hidden = true;
    this.el.classList.add('confirmando');
    this.el.classList.toggle('pedir', askTap);
    if (askTap) {
      this.hint.textContent = `${hint ? `“${hint}” · ` : ''}toca ◉ para enviarla`;
      this.confirmTimer = window.setTimeout(() => {
        this.pending = null;
        this.finish(null);
      }, 10_000);
      return;
    }
    this.hint.textContent = `${hint ? `“${hint}” · ` : ''}enviando la foto… (✕ para cancelar)`;
    this.confirmTimer = window.setTimeout(() => {
      const p = this.pending;
      this.pending = null;
      this.finish(p);
    }, 1200);
  }

  /** Abre la cámara y espera a que hagas la foto (o cierres: null). */
  take(hint?: string): Promise<PhotoResult | null> {
    if (this.open) this.finish(null);
    this.open = true;
    this.el.hidden = false;
    this.el.classList.remove('confirmando');
    this.still.hidden = true;
    this.video.hidden = false;
    this.hint.textContent = hint ? `“${hint}”` : 'Enséñame lo que quieras y pulsa el botón';
    return new Promise((resolve) => {
      this.resolve = resolve;
      void this.startStream();
    });
  }

  private async startStream() {
    this.stream?.getTracks().forEach((t) => t.stop());
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: this.facing, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      this.video.srcObject = this.stream;
      this.video.classList.toggle('espejo', this.facing === 'user');
      await this.video.play().catch(() => undefined);
    } catch (err) {
      this.stats.errors++;
      diag('foto-error', { name: (err as DOMException)?.name });
      this.hint.textContent = (err as DOMException)?.name === 'NotAllowedError' ? 'Necesito permiso para usar la cámara' : 'No puedo usar la cámara';
    }
  }

  private shoot() {
    const v = this.video;
    if (!v.videoWidth) return;
    this.stats.photos++;
    this.el.classList.add('flash');
    setTimeout(() => this.el.classList.remove('flash'), 250);
    const photo = frameToJpeg(v, v.videoWidth, v.videoHeight);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.showStill(photo);
  }

  private finish(r: PhotoResult | null) {
    if (!r && this.open) this.stats.cancels++;
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.video.srcObject = null;
    this.el.hidden = true;
    this.el.classList.remove('confirmando', 'pedir');
    this.still.hidden = true;
    this.still.removeAttribute('src');
    this.video.hidden = false;
    this.open = false;
    const res = this.resolve;
    this.resolve = null;
    res?.(r);
  }
}

/** ¿La frase pide mirar algo? ("¿qué es esto?", "mira esto", "¿qué pone aquí?", "léeme esto"…) */
export const WANTS_TO_SEE = /\b(qu[eé] es esto|qu[eé] ves|m[ií]ra(me)? esto|mira lo que|qu[eé] pone|l[eé]e(me)? esto|qu[eé] tengo (aqu[ií]|en la mano)|c[oó]mo me queda|qu[eé] llevo|traduce(me)? esto)\b/i;
