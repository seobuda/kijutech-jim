// Transcribir mientras se habla: el audio va saliendo por un WebSocket y, al callar, el texto ya está.
// Es solo la vía rápida. Quien lo usa sigue grabando como siempre: si aquí algo falla, `termina` devuelve
// null y se transcribe la grabación con /api/stt.
import { diag } from '../diag';

const PREVIO = 15; // trozos de 40 ms que se guardan antes de empezar (el principio de la frase)
const ESPERA_FINAL_MS = 1200;
const QUIETO_MS = 350;
const SIN_USO_MS = 60_000;

let ctx: AudioContext | null = null;
/** Contexto propio para el micrófono, separado del de la voz del ente. */
export function micContext(): AudioContext {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  return ctx;
}

class Oido {
  readonly stats = { frases: 0, alVuelo: 0, respaldo: 0 };
  /** lo que va entendiendo de la frase en curso */
  parcial = '';
  private cambio = 0;
  private ws: WebSocket | null = null;
  private listo = false;
  private modulo: Promise<void> | null = null;
  private nodo: AudioWorkletNode | null = null;
  private fuente: MediaStreamAudioSourceNode | null = null;
  private previo: ArrayBuffer[] = [];
  private enviando = false;
  private n = 0;
  private espera: ((texto: string | null) => void) | null = null;
  private ocio = 0;

  /** Deja todo a punto (dentro del toque, mientras se abre el micrófono). */
  prepara() {
    try {
      this.modulo ??= micContext().audioWorklet.addModule('/oido.js');
      this.modulo.catch(() => (this.modulo = null));
      this.conecta();
    } catch {
      /* sin AudioWorklet: se usa la grabación */
    }
  }

  private conecta() {
    clearTimeout(this.ocio);
    if (this.ws && this.ws.readyState <= WebSocket.OPEN) return;
    this.listo = false;
    const ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/oido`);
    this.ws = ws;
    ws.onmessage = (e) => {
      if (this.ws !== ws) return;
      const m = JSON.parse(String(e.data)) as { t: string; texto?: string; n?: number };
      if (m.t === 'listo') this.listo = true;
      else if (m.t === 'parcial' && this.enviando) {
        this.parcial = String(m.texto ?? '').replace(/\s+/g, ' ').trim();
        this.cambio = performance.now();
      } else if (m.t === 'final' && m.n === this.n) this.espera?.(m.texto || null);
      else if (m.t === 'error') this.espera?.(null);
    };
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.listo = false;
      this.espera?.(null);
    };
  }

  /** Engancha el micrófono abierto. Si no puede, no pasa nada: queda la grabación. */
  async engancha(stream: MediaStream): Promise<void> {
    this.suelta();
    this.prepara();
    if (!this.modulo) return;
    try {
      const c = micContext();
      if (c.state !== 'running') void c.resume().catch(() => undefined);
      // la primera vez hay que cargar el módulo; no se hace esperar a la grabación por él
      const cargado = await Promise.race([this.modulo.then(() => true), new Promise<boolean>((r) => setTimeout(() => r(false), 250))]);
      if (!cargado || !stream.active) return;
      this.fuente = c.createMediaStreamSource(stream);
      this.nodo = new AudioWorkletNode(c, 'oido', { numberOfInputs: 1, numberOfOutputs: 1, channelCount: 1, channelCountMode: 'explicit' });
      this.nodo.port.onmessage = (e) => this.trozo(e.data as ArrayBuffer);
      this.fuente.connect(this.nodo);
      this.nodo.connect(c.destination); // no suena (no escribe salida), pero así el navegador lo mantiene en marcha
    } catch (err) {
      diag('oido-error', { msg: String((err as Error)?.message ?? err).slice(0, 100) });
      this.suelta();
    }
  }

  private trozo(b: ArrayBuffer) {
    if (this.enviando && this.ws?.readyState === WebSocket.OPEN) return this.ws.send(b);
    this.previo.push(b);
    // mientras se abre la conexión se guarda todo; si no se está hablando, solo lo último
    if (!this.enviando && this.previo.length > PREVIO) this.previo.shift();
    if (this.enviando && this.ws?.readyState === WebSocket.CONNECTING) this.ws.onopen = () => this.vacia();
  }
  private vacia() {
    if (!this.enviando || this.ws?.readyState !== WebSocket.OPEN) return;
    for (const b of this.previo) this.ws.send(b);
    this.previo = [];
  }

  /** Empieza una frase (incluye el poco de antes que se ha guardado). */
  empieza() {
    this.parcial = '';
    this.cambio = 0;
    this.enviando = !!this.nodo;
    if (this.nodo) this.conecta(); // por si se había caído
    this.vacia();
  }

  cancela() {
    if (this.enviando && this.ws?.readyState === WebSocket.OPEN) this.ws.send('{"t":"cancela"}');
    this.enviando = false;
    this.previo = [];
    this.parcial = '';
  }

  /** Acaba la frase: su texto, o null si no se ha podido (entonces vale la grabación).
   *  @param callado ya ha habido un silencio: si la frase está escrita y no cambia, no se espera más */
  termina(callado = false): Promise<string | null> {
    const enviaba = this.enviando;
    const hecho = this.parcial;
    const quieto = performance.now() - this.cambio > QUIETO_MS;
    this.enviando = false;
    this.previo = [];
    this.stats.frases++;
    if (!enviaba || !this.listo || this.ws?.readyState !== WebSocket.OPEN) {
      this.stats.respaldo++;
      return Promise.resolve(null);
    }
    const n = ++this.n;
    this.ws.send(JSON.stringify({ t: 'fin', n }));
    // ya está escrita entera y hace rato que no cambia: no hace falta esperar a la confirmación
    if (callado && quieto && /[.?!…]$/.test(hecho)) {
      this.stats.alVuelo++;
      return Promise.resolve(hecho);
    }
    return new Promise((resolve) => {
      const fin = (t: string | null) => {
        clearTimeout(tope);
        this.espera = null;
        if (!t) this.stats.respaldo++;
        resolve(t);
      };
      const tope = window.setTimeout(() => fin(null), ESPERA_FINAL_MS);
      this.espera = fin;
    });
  }

  /** ¿Ha quedado la frase a medias? ("quiero que…"). null si no se sabe. */
  aMedias(): boolean | null {
    if (!this.parcial) return null;
    return /[,:]$/.test(this.parcial) || /(^|\s)(y|e|o|u|que|de|del|a|al|en|con|por|para|pero|porque|si|como|cuando|el|la|los|las|un|una|mi|tu|su|es|muy|más)(\.{3}|…|\.)?$/i.test(this.parcial);
  }
  /** ¿Parece una frase acabada? */
  acabada(): boolean {
    return /[.?!]$/.test(this.parcial) && !/\.{3}$/.test(this.parcial) && !this.aMedias() && performance.now() - this.cambio > QUIETO_MS;
  }

  /** Suelta el micrófono. La conexión sigue abierta un rato, para la frase siguiente. */
  suelta() {
    if (this.enviando) this.cancela();
    this.fuente?.disconnect();
    this.nodo?.disconnect();
    if (this.nodo) this.nodo.port.onmessage = null;
    this.fuente = null;
    this.nodo = null;
    this.previo = [];
    clearTimeout(this.ocio);
    this.ocio = window.setTimeout(() => this.ws?.close(), SIN_USO_MS);
  }
}

export const oido = new Oido();
