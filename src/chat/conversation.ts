// Turno de conversación: envía el mensaje, convierte el stream en una línea de tiempo
// (frases + acciones) y gestiona los estados escuchando → pensando → hablando → escuchando.
import type { MarkController } from '../controller';
import type { Behavior } from '../character/behavior';
import { renderMonitor } from '../scene/scenes';
import { streamChat } from './sse';
import { SentenceSplitter, Timeline } from './timeline';

/** Quien "dice" las frases: en el hito 3 solo subtítulos; en el 4, voz. */
export interface Speaker {
  /** Prepara la frase con antelación (p. ej. pedir el audio) para reducir la espera. */
  prepare?(text: string): void;
  say(text: string): Promise<void>;
  stop(): void;
}

export interface Reply {
  user: string;
  text: string;
  tools: { name: string; input: Record<string, unknown> }[];
  searches: string[];
  error?: string;
  interrupted?: boolean;
}

export class Conversation {
  readonly replies: Reply[] = [];
  busy = false;
  private timeline: Timeline;
  private subtitle: HTMLElement;
  private spoken = '';
  private onBusy: (busy: boolean) => void = () => {};
  private deskTimer = 0;
  private abort: AbortController | null = null;
  private interrupted = false;
  private current: Promise<Reply> | null = null;
  /** Momento (ms) en que Mark terminó de responder por última vez. */
  lastIdleAt = 0;
  /** Tras este tiempo sin hablar en el escritorio, Mark vuelve (con humo) a la escena principal. */
  deskIdleMs = 90_000;

  constructor(
    private ctrl: MarkController,
    private speaker: Speaker,
    private behavior: Behavior,
  ) {
    this.subtitle = document.getElementById('subtitulo')!;
    this.timeline = new Timeline(async (text) => {
      // al hablar se gira a cámara: si estaba tecleando, deja el teclado
      if (this.ctrl.animator.gestureName === 'teclear') this.ctrl.animator.stopGesture();
      this.behavior.setLookAtMonitor(false);
      this.behavior.setMode('hablando');
      this.behavior.sentenceStart(text);
      this.ctrl.setState('hablando');
      this.spoken += (this.spoken ? ' ' : '') + text;
      this.showSubtitle(this.spoken);
      await this.speaker.say(text);
    });
  }

  onBusyChange(fn: (busy: boolean) => void) {
    this.onBusy = fn;
  }

  private setBusy(b: boolean) {
    this.busy = b;
    this.onBusy(b);
  }

  showSubtitle(text: string) {
    // muestra el final del texto (las últimas frases) para que quepa en 3 líneas
    const MAX = 115;
    let t = text;
    if (t.length > MAX) {
      t = t.slice(-MAX);
      const cut = t.search(/[.!?…]\s/);
      t = '…' + (cut >= 0 && cut < 80 ? t.slice(cut + 2) : t.replace(/^\S*\s/, ''));
    }
    this.subtitle.textContent = t;
  }

  /** Ejecuta la acción de una herramienta en el personaje. */
  private action(name: string, input: Record<string, unknown>): () => Promise<unknown> | unknown {
    const c = this.ctrl;
    switch (name) {
      case 'set_expresion':
        return () => c.setExpresion(String(input.nombre));
      case 'gesto':
        // los gestos no bloquean la voz: Mark habla mientras gesticula
        return () => {
          if (input.nombre === 'teclear') this.startWorking();
          void c.gesto(String(input.nombre)).catch(console.warn);
        };
      case 'cambiar_escena':
        return () => c.cambiarEscena(String(input.nombre));
      case 'mostrar_objetos':
        return () => c.mostrarObjetos(String(input.tipo), Number(input.cantidad));
      case 'quitar_objetos':
        return () => c.quitarObjetos(Number(input.cantidad), input.tipo ? String(input.tipo) : undefined);
      case 'mostrar_cartel':
        return () => c.mostrarCartel(String(input.texto ?? ''));
      case 'limpiar_objetos':
        return () => c.limpiarObjetos();
      default:
        return () => console.warn('Herramienta desconocida', name);
    }
  }

  /** Mark trabaja en el ordenador: teclea mirando el monitor. */
  private startWorking() {
    this.behavior.setLookAtMonitor(true);
    this.behavior.setMode('trabajando');
    this.ctrl.setState('trabajando');
  }

  /** Programa la vuelta discreta a la escena principal si se queda mucho rato en el escritorio. */
  private scheduleDeskReturn() {
    clearTimeout(this.deskTimer);
    if (this.ctrl.scene !== 'escritorio') return;
    this.deskTimer = window.setTimeout(() => {
      if (!this.busy && this.ctrl.scene === 'escritorio') void this.ctrl.cambiarEscena('principal');
    }, this.deskIdleMs);
  }

  /** Corta a Mark mientras piensa o habla (el usuario quiere decir algo). */
  interrupt() {
    if (!this.busy) return;
    this.interrupted = true;
    this.abort?.abort();
    this.timeline.clear();
    this.speaker.stop();
  }

  async send(mensaje: string): Promise<Reply> {
    // si se acaba de interrumpir, espera a que termine de recoger el turno anterior
    if (this.busy && this.interrupted && this.current) await this.current.catch(() => undefined);
    const p = this.doSend(mensaje);
    this.current = p;
    return p;
  }

  private async doSend(mensaje: string): Promise<Reply> {
    mensaje = mensaje.trim();
    const reply: Reply = { user: mensaje, text: '', tools: [], searches: [] };
    if (!mensaje || this.busy) return reply;
    this.interrupted = false;
    this.abort = new AbortController();
    this.setBusy(true);
    this.speaker.stop();
    this.timeline.clear();
    this.spoken = '';
    this.showSubtitle('');
    const tu = document.getElementById('tu');
    if (tu) tu.textContent = `Tú: ${mensaje}`;
    clearTimeout(this.deskTimer);
    this.ctrl.setState('pensando');
    this.behavior.setMode('pensando');
    const splitter = new SentenceSplitter();
    const say = (sentences: string[]) => {
      for (const s of sentences) {
        this.speaker.prepare?.(s);
        this.timeline.push({ kind: 'say', text: s });
      }
    };
    try {
      for await (const ev of streamChat(mensaje, this.abort.signal)) {
        if (this.interrupted) break;
        if (ev.type === 'text') {
          reply.text += ev.text;
          say(splitter.push(ev.text));
        } else if (ev.type === 'tool') {
          // lo dicho antes de la herramienta va antes en la línea de tiempo
          say(splitter.flush());
          reply.tools.push({ name: ev.name, input: ev.input });
          this.timeline.push({ kind: 'action', label: ev.name, run: this.action(ev.name, ev.input) });
        } else if (ev.type === 'search') {
          say(splitter.flush());
          const first = reply.searches.length === 0;
          reply.searches.push(ev.query);
          // coreografía de búsqueda garantizada aunque el modelo no la haga entera:
          // "voy a ello" → humo → escritorio → teclear → trabajando
          if (first && !reply.text.trim()) say(['¡Voy a ello!']);
          this.timeline.push({
            kind: 'action',
            label: 'buscar',
            run: async () => {
              if (this.ctrl.scene !== 'escritorio') await this.ctrl.cambiarEscena('escritorio');
              renderMonitor({ query: ev.query, results: [], status: 'buscando' });
              if (this.ctrl.animator.gestureName !== 'teclear') void this.ctrl.gesto('teclear');
              this.startWorking();
              this.showSubtitle(`🔍 ${ev.query}`);
            },
          });
        } else if (ev.type === 'search_done') {
          // los resultados aparecen en el monitor y Mark los lee un momento antes de contarlo
          this.timeline.push({
            kind: 'action',
            label: 'resultados',
            run: async () => {
              renderMonitor({ status: 'resultados', results: ev.titles ?? [] });
              if (this.ctrl.animator.gestureName === 'teclear') this.ctrl.animator.stopGesture();
              this.startWorking();
              await new Promise((r) => setTimeout(r, 900));
            },
          });
        } else if (ev.type === 'error') {
          reply.error = ev.message;
        }
      }
    } catch (err) {
      if (!this.interrupted) {
        reply.error = 'Se ha cortado la conexión';
        console.warn(err);
      }
    }
    if (this.interrupted) {
      reply.interrupted = true;
      this.timeline.clear();
    } else say(splitter.flush());
    if (reply.error) {
      this.timeline.push({
        kind: 'action',
        label: 'error',
        run: () => {
          this.ctrl.setExpresion('triste');
          this.showSubtitle(`⚠️ ${reply.error}`);
        },
      });
    }
    await this.timeline.idle();
    // también cuenta como interrumpida si se cortó mientras hablaba (con la respuesta ya recibida)
    if (this.interrupted) reply.interrupted = true;
    this.replies.push(reply);
    // Mark se queda donde está (en el escritorio sigue en su estudio, mirando a cámara)
    if (this.ctrl.animator.gestureName === 'teclear') this.ctrl.animator.stopGesture();
    this.behavior.setLookAtMonitor(false);
    this.behavior.setMode('escuchando');
    this.scheduleDeskReturn();
    this.ctrl.setState('escuchando');
    this.lastIdleAt = performance.now();
    this.setBusy(false);
    return reply;
  }
}
