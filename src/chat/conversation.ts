// Turno de conversación: envía el mensaje, convierte el stream en una línea de tiempo
// (frases + acciones) y gestiona los estados escuchando → pensando → hablando → escuchando.
import type { MarkController } from '../controller';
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
}

export class Conversation {
  readonly replies: Reply[] = [];
  busy = false;
  private timeline: Timeline;
  private subtitle: HTMLElement;
  private spoken = '';
  private onBusy: (busy: boolean) => void = () => {};

  constructor(
    private ctrl: MarkController,
    private speaker: Speaker,
  ) {
    this.subtitle = document.getElementById('subtitulo')!;
    this.timeline = new Timeline(async (text) => {
      // en el escritorio Mark está trabajando (investiga y narra); en la escena principal, habla
      this.ctrl.setState(this.ctrl.scene === 'escritorio' ? 'trabajando' : 'hablando');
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
        return () => void c.gesto(String(input.nombre)).catch(console.warn);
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

  async send(mensaje: string): Promise<Reply> {
    mensaje = mensaje.trim();
    const reply: Reply = { user: mensaje, text: '', tools: [], searches: [] };
    if (!mensaje || this.busy) return reply;
    this.setBusy(true);
    this.speaker.stop();
    this.timeline.clear();
    this.spoken = '';
    this.showSubtitle('');
    const tu = document.getElementById('tu');
    if (tu) tu.textContent = `Tú: ${mensaje}`;
    this.ctrl.setState('pensando');
    const splitter = new SentenceSplitter();
    const say = (sentences: string[]) => {
      for (const s of sentences) {
        this.speaker.prepare?.(s);
        this.timeline.push({ kind: 'say', text: s });
      }
    };
    try {
      for await (const ev of streamChat(mensaje)) {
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
              if (this.ctrl.animator.gestureName !== 'teclear') void this.ctrl.gesto('teclear');
              this.ctrl.setState('trabajando');
              this.showSubtitle(`🔍 ${ev.query}`);
            },
          });
        } else if (ev.type === 'error') {
          reply.error = ev.message;
        }
      }
    } catch (err) {
      reply.error = 'Se ha cortado la conexión';
      console.warn(err);
    }
    say(splitter.flush());
    // si investigó y no volvió a la escena principal, vuelve al terminar
    if (reply.searches.length) {
      this.timeline.push({
        kind: 'action',
        label: 'volver',
        run: async () => {
          if (this.ctrl.scene === 'escritorio') await this.ctrl.cambiarEscena('principal');
        },
      });
    }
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
    this.replies.push(reply);
    this.ctrl.setState('escuchando');
    this.setBusy(false);
    return reply;
  }
}
