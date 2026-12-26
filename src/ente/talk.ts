// Turno de conversación del ente: las herramientas
// transforman el cuerpo de código (forma, lista, reloj, búsqueda…).
import ente from '../../shared/ente.json';
import type { Speaker } from '../chat/voice';
import { streamChat } from '../chat/sse';
import { SentenceSplitter, Timeline } from '../chat/timeline';
import type { Entity, EnteExpression, EnteMode } from './entity';
import type { Panel } from './panel';
import type { Gallery, Producto } from './gallery';
import { offerNotifications, type Comparativa, type Favorites, type PriceWatch, type Sheet } from './becario';
import type { Avisos } from './avisos';
import { escenaDe } from './escenas';
import { loadSvg } from './shapes';
import type { Sfx } from './sfx';
import type { FocusTimer } from './timer';
import type { Corro, Representacion, Tema } from './corro';
import type { FaseTaller, Inventos, Traida } from './inventos/inventos';
import type { Efecto } from '../../shared/inventos/motor.js';

export interface EnteReply {
  user: string;
  text: string;
  tools: { name: string; input: Record<string, unknown> }[];
  searches: string[];
  error?: string;
  interrupted?: boolean;
  /** con foto */
  foto?: boolean;
  /** ms hasta el primer texto o acción */
  ms?: number;
}

/** Lo que el ente sabe hacer fuera de la conversación (lo conecta main.ts). */
export interface TalkExtras {
  sfx: Sfx;
  dance: (segundos: number) => Promise<void>;
  rps: () => Promise<string>;
  /** Línea de contexto que acompaña a cada mensaje (hora, cámara, temporizador…). */
  context: () => string;
}

const COLORES = ente.colores as Record<string, string>;
/** Lo que pasa de verdad, dicho sin adornos: si el micrófono está cerrado, se dice. */
const ESTADOS: Record<EnteMode, string> = {
  reposo: 'Micrófono cerrado',
  escuchando: 'Toca otra vez al terminar',
  pensando: 'Pensando',
  hablando: 'Toca el micro para interrumpir',
  trabajando: 'Trabajando en ello',
};

export class EnteTalk {
  readonly replies: EnteReply[] = [];
  readonly acciones: string[] = [];
  busy = false;
  lastIdleAt = 0;
  private timeline: Timeline;
  private spoken = '';
  private abort: AbortController | null = null;
  private interrupted = false;
  private current: Promise<EnteReply> | null = null;
  private onBusy: (b: boolean) => void = () => {};
  private subtitle = document.getElementById('subtitulo')!;
  private estado = document.getElementById('estado')!;
  private notices: { msg: string; clave: string }[] = [];
  /** ¿el micrófono está abierto todo el rato (modo conversación)? */
  manosLibres: () => boolean = () => false;
  corro: Corro | null = null;
  /** la herramienta en la que se ha convertido */
  inventos: Inventos | null = null;
  /** diciendo algo que ha pedido la herramienta (fuera de una respuesta) */
  diciendo = false;
  private porDecir = '';
  private dichoN = 0;
  extras: TalkExtras | null = null;
  gallery: Gallery | null = null;
  /** Enseña lo que recuerda de la persona. */
  verRecuerdos: () => Promise<void> = async () => {};
  becario: { sheet: Sheet; favs: Favorites; watch: PriceWatch; stage: HTMLElement; avisos: Avisos } | null = null;
  lastCancelMin = 0;
  /** latencias del último mensaje (ms): primer evento, primer texto, primera voz */
  latencias: { evento?: number; texto?: number; voz?: number }[] = [];
  private lat: { t0: number; evento?: number; texto?: number; voz?: number } | null = null;
  /** se llama al cambiar de forma (para anunciarlo a lectores de pantalla) */
  onShape: (spec: Parameters<Entity['transform']>[0]) => void = () => {};
  /** se llama justo antes de que empiece a hablar (la mirada vuelve al usuario) */
  onSpeakStart: () => void = () => {};

  constructor(
    private entity: Entity,
    private speaker: Speaker,
    private panel: Panel,
    private timer: FocusTimer,
  ) {
    this.timeline = new Timeline(async (text) => {
      if (this.entity.mode !== 'hablando') this.onSpeakStart();
      if (this.lat && this.lat.voz === undefined) this.lat.voz = Math.round(performance.now() - this.lat.t0);
      this.setMode('hablando');
      this.spoken += (this.spoken ? ' ' : '') + text;
      this.showSubtitle(this.spoken);
      await this.speaker.say(text);
    });
  }

  onBusyChange(fn: (b: boolean) => void) {
    this.onBusy = fn;
  }

  setMode(m: EnteMode) {
    this.entity.mode = m;
    this.estado.textContent = m === 'escuchando' && this.manosLibres() ? 'Micrófono abierto: habla cuando quieras' : ESTADOS[m];
    document.body.dataset.modo = m;
    if (m === 'reposo' && !this.subtitle.textContent) this.subtitle.textContent = 'Estoy aquí';
  }

  /** Cómo se queda cuando no hace nada: escuchando solo si de verdad escucha. */
  enCalma() {
    this.setMode(this.manosLibres() ? 'escuchando' : 'reposo');
  }

  /** Una nota concreta en lugar de la del estado. */
  nota(texto: string) {
    this.estado.textContent = texto;
  }

  setColor(name: string) {
    const hex = COLORES[name] ?? COLORES.menta;
    this.entity.setColor(hex);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    document.body.style.setProperty('--ente', hex);
    document.body.style.setProperty('--ente-dim', `rgba(${r},${g},${b},0.55)`);
  }

  showSubtitle(text: string) {
    const MAX = document.body.classList.contains('con-invento') ? 84 : 115;
    let t = text;
    if (t.length > MAX) {
      t = t.slice(-MAX);
      const cut = t.search(/[.!?…]\s/);
      t = '…' + (cut >= 0 && cut < 80 ? t.slice(cut + 2) : t.replace(/^\S*\s/, ''));
    }
    this.subtitle.textContent = t;
  }

  /** Coloca el reloj: grande dentro del anillo si el ente es el reloj, si no en pequeño arriba. */
  placeTimer() {
    this.timer.place(this.entity.shapeKind === 'reloj', this.entity.relojY);
  }

  /** Cambia de forma; lo que había en el panel solo sigue si la forma nueva es la lista. */
  async shape(spec: Parameters<Entity['transform']>[0]) {
    if (spec.kind !== 'lista' && spec.kind !== 'buscando' && this.panel.kind) this.panel.clear();
    // la galería y la hoja conviven con el ente pequeño (forma "lista"); cualquier otra forma las recoge
    if (spec.kind !== 'invento') this.inventos?.recoge();
    if (spec.kind !== 'corro' && spec.kind !== 'mapa' && this.corro?.visible) this.corro.recoger(false);
    if (spec.kind !== 'lista' && spec.kind !== 'buscando' && spec.kind !== 'marco') {
      this.gallery?.hide();
      this.becario?.sheet.hide();
    }
    const p = this.entity.transform(spec);
    this.extras?.sfx.whoosh();
    this.onShape(spec);
    this.placeTimer();
    await p;
  }

  /** Se vuelve el marco de la foto que se ve en la galería (si cabe; si no, se queda pequeño arriba). */
  async enmarca() {
    const h = this.gallery?.hueco;
    const s = this.entity.shape.spec;
    if (h && h.h > 80) {
      if (s.kind === 'marco' && Math.abs(s.w - h.w) + Math.abs(s.h - h.h) + Math.abs(s.y - h.y) < 2) return;
      await this.shape({ kind: 'marco', ...h });
    } else if (s.kind !== 'lista') await this.shape({ kind: 'lista' });
  }

  private action(name: string, input: Record<string, unknown>): () => Promise<unknown> | unknown {
    this.acciones.push(name);
    switch (name) {
      case 'transformarse':
        return () => this.shape({ kind: 'emoji', emoji: String(input.emoji), ...(input.color ? { color: ente.colores[input.color as keyof typeof ente.colores] } : {}) });
      case 'orbitas':
        return () => this.shape({ kind: 'escena', escena: escenaDe(input) });
      case 'mostrar_texto':
        return () => this.shape({ kind: 'texto', texto: String(input.texto) });
      case 'mostrar_objetos':
        return () => this.shape({ kind: 'objetos', emoji: String(input.emoji), cantidad: Number(input.cantidad) });
      case 'mostrar_lista':
        return async () => {
          const items = (input.elementos as unknown[]).map(String);
          await this.shape({ kind: 'lista' });
          this.panel.showList(items, input.titulo ? String(input.titulo) : undefined);
        };
      case 'temporizador':
        return async () => {
          const min = Number(input.minutos);
          if (!min) {
            if (this.timer.running) this.lastCancelMin = this.timer.elapsedMin;
            this.timer.cancel();
            if (this.entity.shapeKind === 'reloj') await this.shape({ kind: 'orbe' });
            return;
          }
          this.timer.start(min, input.etiqueta ? String(input.etiqueta) : '', input.plan ? String(input.plan) : '');
          this.entity.setTimerFraction(1);
          await this.shape({ kind: 'reloj' });
        };
      case 'dibujar':
        return async () => {
          const svg = String(input.svg);
          if (await loadSvg(svg)) await this.shape({ kind: 'dibujo', svg });
          else console.warn('No se pudo pintar el dibujo');
        };
      case 'mostrar_productos':
        return async () => {
          this.panel.clear();
          this.becario?.sheet.hide();
          this.gallery?.show(input.productos as Producto[], input.titulo ? String(input.titulo) : '');
          await this.enmarca();
        };
      case 'ver_producto':
        return async () => {
          const n = Number(input.numero) || 0;
          // si otra forma la había recogido, vuelve a aparecer (el ente se hace pequeño otra vez)
          this.becario?.sheet.hide();
          this.gallery?.open(n);
          await this.enmarca();
        };
      case 'comparar_productos':
        return async () => {
          this.panel.clear();
          this.gallery?.hide();
          this.becario?.sheet.showComparison(input as unknown as Comparativa);
          this.extras?.sfx.whoosh();
          // con una herramienta abierta, la hoja sale encima y al cerrarla sigue ahí
          if (!this.inventos?.visible && this.entity.shapeKind !== 'lista') await this.shape({ kind: 'lista' });
        };
      case 'guardar_favorito':
        return () => {
          const p = this.gallery?.items[Number(input.numero) - 1];
          if (p && this.becario && !this.becario.favs.has(p.url)) this.becario.favs.add(p);
          this.gallery?.refresh();
          this.extras?.sfx.chime();
        };
      case 'ver_recuerdos':
        return () => this.verRecuerdos();
      case 'ver_favoritos':
        return async () => {
          this.panel.clear();
          this.becario?.sheet.hide();
          this.gallery?.show(this.becario?.favs.list ?? [], 'Favoritos', 'favoritos');
          await this.enmarca();
        };
      case 'quitar_favorito':
        return () => {
          this.becario?.favs.removeAt(Number(input.numero) - 1);
          if (this.gallery?.modo === 'favoritos') this.gallery.refresh(this.becario?.favs.list ?? []);
        };
      case 'vigilar_precio':
        return () => {
          const p = this.gallery?.items[Number(input.numero) - 1];
          if (p && this.becario) {
            this.becario.watch.add(p, Number(input.objetivo) || 0);
            this.gallery?.refresh();
            offerNotifications(this.becario.stage, this.becario.avisos);
          }
        };
      case 'recordatorio':
        return () => {
          if (!this.becario) return;
          const r = this.becario.avisos.add(String(input.texto), String(input.cuando ?? ''), Number(input.minutos) || 0);
          const when = new Date(r.at).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
          if (!this.inventos?.visible) this.panel.showWorking('Recordatorio', [`${when}: ${r.texto}`]);
          else this.nota(`Te aviso: ${when}`);
          this.extras?.sfx.chime();
          offerNotifications(this.becario.stage, this.becario.avisos);
        };
      case 'cancelar_recordatorio':
        return () => this.becario?.avisos.removeAt(Number(input.numero) - 1);
      case 'dejar_de_vigilar':
        return () => {
          this.becario?.watch.removeAt(Number(input.numero) - 1);
          this.gallery?.refresh();
        };
      case 'leer_pagina':
        return () => {
          if (this.inventos?.visible) return this.nota('Página leída');
          this.panel.showWorking('Leído', [`${String(input.titulo ?? '').slice(0, 70)} · ${String(input.sitio ?? '')}`]);
          this.panel.dim(true);
        };
      case 'mostrar_documento':
        return async () => {
          this.panel.clear();
          this.gallery?.hide();
          this.becario?.sheet.showDocument(String(input.titulo), String(input.texto));
          this.extras?.sfx.whoosh();
          if (!this.inventos?.visible && this.entity.shapeKind !== 'lista') await this.shape({ kind: 'lista' });
        };
      case 'bailar':
        // no bloquea la conversación: baila mientras sigue hablando
        return () => void this.extras?.dance(Number(input.segundos) || 20);
      case 'piedra_papel_tijera':
        return async () => {
          const aviso = (await this.extras?.rps()) ?? '';
          if (aviso) this.notify(aviso);
        };
      case 'adivina_emoji':
        return () => {
          if (this.panel.kind) this.panel.clear();
          this.inventos?.recoge();
          this.extras?.sfx.whoosh();
          void this.entity.reveal({ kind: 'emoji', emoji: String(input.emoji) }, 20);
        };
      case 'desplegar_ayudantes':
        // ya se ha ido viendo (eventos "corro"): antes de concluir, se termina de ver lo que se dicen
        return () => this.corro?.vacio();
      case 'representar':
        return async () => {
          this.setMode('trabajando');
          this.nota('Toca un personaje para leerlo todo');
          await this.corro?.representar(input as unknown as Representacion);
        };
      case 'mapa_ideas':
        return () => void this.corro?.mapa(input.temas as Tema[]);
      case 'crear_herramienta':
      case 'cambiar_herramienta':
        return () => void this.inventos?.abre(input as unknown as Traida, name === 'crear_herramienta');
      case 'usar_herramienta':
        return () => this.inventos?.usa(input as { id?: string; estado?: unknown; efectos?: Efecto[]; deshacer?: boolean });
      case 'bolsillo':
        return () => this.inventos?.bolsilloHace(input);
      case 'plan':
        return () => this.inventos?.planes?.hace(input);
      case 'volver_a_forma':
        return () => {
          this.corro?.recoger();
          this.panel.clear();
          return this.shape({ kind: 'orbe' });
        };
      case 'set_expresion':
        return () => this.entity.setExpression(String(input.nombre) as EnteExpression);
      case 'cambiar_color':
        return () => this.setColor(String(input.color));
      default:
        return () => console.warn('Herramienta desconocida', name);
    }
  }

  interrupt() {
    if (!this.busy) return;
    this.interrupted = true;
    this.abort?.abort();
    this.timeline.clear();
    this.speaker.stop();
    this.corro?.interrumpir();
  }

  /** Aviso automático para Claude: se envía en cuanto termine la respuesta en curso. */
  notify(msg: string, clave = msg) {
    if (!this.busy && !this.diciendo) return void this.send(msg, { hidden: true });
    this.notices = this.notices.filter((n) => n.clave !== clave);
    this.notices.push({ msg, clave });
  }

  /** Lo que dice la herramienta. Nunca encima de nadie: si está respondiendo, espera (y solo queda lo
   *  último); si la persona está hablando, se queda escrito. */
  async dice(texto: string) {
    if (this.busy) return void (this.porDecir = texto);
    this.showSubtitle(texto);
    if (this.entity.mode === 'escuchando' && (!this.manosLibres() || this.entity.userLevel > 0.15)) return;
    const n = ++this.dichoN;
    this.speaker.stop();
    this.diciendo = true;
    this.setMode('hablando');
    await this.speaker.say(texto);
    if (n !== this.dichoN) return; // ya está diciendo otra cosa
    this.diciendo = false;
    if (this.busy) return;
    this.lastIdleAt = performance.now();
    if (this.entity.mode === 'hablando') this.enCalma();
    this.sigueAviso();
  }
  private sigueAviso() {
    const next = this.notices.shift();
    if (next) setTimeout(() => this.notify(next.msg, next.clave), 300);
  }

  async send(mensaje: string, opts: { hidden?: boolean; imagen?: string } = {}): Promise<EnteReply> {
    // lo que dice el usuario manda: si el ente estaba respondiendo (p. ej. a un aviso automático),
    // se corta y se atiende su frase, en vez de tirarla
    if (this.busy && !opts.hidden) this.interrupt();
    if (this.busy && this.interrupted && this.current) await this.current.catch(() => undefined);
    const p = this.doSend(mensaje, opts.hidden ?? false, opts.imagen);
    this.current = p;
    return p;
  }

  private async doSend(mensaje: string, hidden: boolean, imagen?: string): Promise<EnteReply> {
    mensaje = mensaje.trim();
    const reply: EnteReply = { user: mensaje, text: '', tools: [], searches: [], foto: !!imagen };
    const t0 = performance.now();
    this.lat = { t0 };
    if (!mensaje || this.busy) return reply;
    this.interrupted = false;
    this.abort = new AbortController();
    this.busy = true;
    this.diciendo = false;
    this.dichoN++;
    this.porDecir = '';
    this.onBusy(true);
    this.speaker.stop();
    this.timeline.clear();
    this.spoken = '';
    this.showSubtitle('');
    if (!hidden) document.getElementById('tu')!.textContent = `${mensaje}${imagen ? ' (con foto)' : ''}`;
    // las fuentes de la búsqueda anterior se retiran al hablar de otra cosa
    if (this.panel.kind === 'fuentes') this.panel.clear();
    this.setMode('pensando');
    this.showSubtitle('Déjame ver');
    const splitter = new SentenceSplitter();
    const say = (sentences: string[]) => {
      for (const s of sentences) {
        this.speaker.prepare?.(s);
        this.timeline.push({ kind: 'say', text: s });
      }
    };
    try {
      let contexto = '';
      try {
        contexto = this.extras?.context() ?? '';
      } catch {
        /* sin contexto */
      }
      for await (const ev of streamChat(mensaje, this.abort.signal, { imagen, contexto, mudo: (this.speaker as { muted?: boolean }).muted, invento: this.inventos?.paraMensaje() })) {
        if (this.interrupted) break;
        if (reply.ms === undefined && ev.type !== 'done') reply.ms = this.lat!.evento = Math.round(performance.now() - t0);
        if (ev.type === 'text' && this.lat && this.lat.texto === undefined) this.lat.texto = Math.round(performance.now() - t0);
        if (ev.type === 'text') {
          reply.text += ev.text;
          say(splitter.push(ev.text));
        } else if (ev.type === 'tool') {
          say(splitter.flush());
          reply.tools.push({ name: ev.name, input: ev.input });
          this.timeline.push({ kind: 'action', label: ev.name, run: this.action(ev.name, ev.input) });
        } else if (ev.type === 'search') {
          say(splitter.flush());
          reply.searches.push(ev.query);
          this.timeline.push({
            kind: 'action',
            label: 'buscar',
            run: () => {
              this.setMode('trabajando');
              if (this.corro?.visible || this.inventos?.ocupa) return this.nota(`Busco «${ev.query}»`);
              this.panel.showSearch(ev.query);
              if (this.entity.shapeKind !== 'buscando') void this.shape({ kind: 'buscando' });
            },
          });
        } else if (ev.type === 'corro') {
          if (ev.fase === 'sale') {
            say(splitter.flush());
            this.timeline.push({
              kind: 'action',
              label: 'ayudantes',
              run: () => {
                this.setMode('trabajando');
                this.nota('Tus ayudantes están en ello');
              },
            });
          }
          this.corro?.evento(ev);
        } else if (ev.type === 'working') {
          // el servidor abre las páginas de los productos: se ve a qué tiendas está entrando
          say(splitter.flush());
          this.timeline.push({
            kind: 'action',
            label: 'abriendo',
            run: () => {
              this.setMode('trabajando');
              if (this.corro?.visible || this.inventos?.ocupa) return this.nota('Abriendo páginas');
              this.gallery?.hide();
              this.panel.showWorking('Abriendo páginas', ev.detalle ?? []);
              if (this.entity.shapeKind !== 'buscando') void this.shape({ kind: 'buscando' });
            },
          });
        } else if (ev.type === 'taller') {
          // se ve enseguida, aunque todavía esté diciendo «voy a ello»
          say(splitter.flush());
          if (ev.fase === 'falla') this.inventos?.finObra();
          else this.inventos?.evento({ ...ev, fase: ev.fase as FaseTaller });
          this.timeline.push({
            kind: 'action',
            label: 'taller',
            run: () => {
              if (!this.inventos?.obra) return;
              this.setMode('trabajando');
              this.nota(this.inventos.haciendo);
            },
          });
        } else if (ev.type === 'search_done') {
          this.timeline.push({
            kind: 'action',
            label: 'fuentes',
            run: async () => {
              if (this.inventos?.ocupa) return;
              this.panel.showSources(ev.titles ?? []);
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
          this.entity.setExpression('triste');
          this.showSubtitle(String(reply.error));
        },
      });
    }
    await this.timeline.idle();
    if (this.interrupted) reply.interrupted = true;
    this.replies.push(reply);
    this.inventos?.finObra();
    // terminada la búsqueda, el cuerpo vuelve a su forma y las fuentes quedan a la vista, tenues
    if (this.entity.shapeKind === 'buscando') {
      void this.entity.transform(this.timer.running ? { kind: 'reloj' } : { kind: 'orbe' }).then(() => this.placeTimer());
      this.panel.dim(true);
    }
    this.enCalma();
    this.lastIdleAt = performance.now();
    this.busy = false;
    this.onBusy(false);
    // lo que quería decir la herramienta: si el ente ya ha hablado, sobra repetirlo
    const pendiente = this.porDecir;
    this.porDecir = '';
    if (pendiente && !reply.interrupted && !(reply.text.trim() && reply.tools.some((t) => t.name === 'usar_herramienta'))) void this.dice(pendiente);
    else this.sigueAviso();
    if (this.lat) this.latencias.push({ evento: this.lat.evento, texto: this.lat.texto, voz: this.lat.voz });
    if (this.latencias.length > 20) this.latencias.shift();
    this.lat = null;
    return reply;
  }
}
