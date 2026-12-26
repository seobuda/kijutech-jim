// La herramienta abierta: el ente se convierte en ella. Aquí se junta todo: el motor dice qué pintar y
// qué pasa al tocar; el pintor lo pone en pantalla; el cuerpo del ente toma su forma; y el estado se
// guarda, se deshace y se recupera. Aquí no se calcula nada: eso es cosa de shared/inventos/motor.js.
import { compila, estadoValido, hereda, proximo, tic, toca, vista, type Efecto, type Estado, type Invento, type Toque, type Vista } from '../../../shared/inventos/motor.js';
import { apiFetch } from '../../chat/session';
import type { Entity } from '../entity';
import type { ShapeSpec } from '../shapes';
import { keepAwake } from '../wake';
import type { Sfx } from '../sfx';
import type { Bolsillo, EnBolsillo } from './bolsillo';
import type { Caja, CuerpoInvento } from './cuerpos';
import { Guardado, type Ficha } from './guardado';
import { boton, el, Pintor, pon } from './pintor';
import type { Planes } from '../planes/planes';

export type FaseTaller = 'piensa' | 'monta' | 'prueba' | 'arregla';
/** Lo que manda el servidor al crear, cambiar o sacar una herramienta. */
export interface Traida {
  id: string;
  nombre?: string;
  icono?: string;
  spec: unknown;
  estado?: unknown;
  fijado?: boolean;
  /** si es de un plan: cuál, y cuántas veces se ha escrito en ella desde fuera */
  plan?: string;
  conecta?: number;
}
interface Abierta extends Ficha {
  spec: unknown;
  inv: Invento;
  estado: Estado;
}
interface Deps {
  stage: HTMLElement;
  entity: Entity;
  sfx: Sfx;
  shape: (s: ShapeSpec) => Promise<void>;
  /** lo dice en voz alta cuando pueda (nunca encima de otra cosa) */
  di: (texto: string) => void;
  /** solo lo escribe */
  escribe: (texto: string) => void;
  /** está hablando o atendiendo a la persona */
  ocupado: () => boolean;
  /** hay un mensaje en marcha: puede llegar un estado que no sepa lo último que se ha tocado */
  respondiendo: () => boolean;
  pregunta: (mensaje: string) => void;
  avisa: (texto: string, minutos: number, cadaDia: boolean, de: string) => string;
  /** quita los avisos de una herramienta: todos o los de ese texto */
  noAvises: (de: string, texto: string) => void;
  /** enseña un texto que se puede copiar a mano */
  documento: (titulo: string, texto: string) => void;
  interrumpe: () => void;
  onChange: () => void;
}

const MAX_PASOS = 30;
const SEGUIDO_MS = 1200;
const FASES: { fase: FaseTaller; texto: string }[] = [
  { fase: 'piensa', texto: 'Pensar cómo hacerla' },
  { fase: 'monta', texto: 'Montarla' },
  { fase: 'prueba', texto: 'Comprobar que funciona' },
];
const FASES_PLAN: typeof FASES = [{ fase: 'piensa', texto: 'Pensar qué te hace falta' }, { fase: 'monta', texto: 'Montarlo todo' }];
const HACIENDO: Record<FaseTaller, string> = { piensa: 'Pensando cómo hacerla', monta: 'Montándola', prueba: 'Comprobando que funciona', arregla: 'Arreglando un detalle' };
const PARTE: Record<FaseTaller, number> = { piensa: 0.2, monta: 0.5, arregla: 0.65, prueba: 0.85 };
const icono = (d: string) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', d);
  s.append(p);
  return s;
};

export class Inventos {
  /** la abierta o, si se ha recogido, la última (sus cronómetros siguen) */
  private a: Abierta | null = null;
  visible = false;
  v: Vista | null = null;
  bolsillo: Bolsillo | null = null;
  planes: Planes | null = null;
  readonly guardado = new Guardado();
  readonly stats = { abiertas: 0, toques: 0, efectos: [] as string[], fallos: [] as string[] };
  /** montando: fase, y nombre e icono en cuanto se saben */
  obra: { fase: FaseTaller; nombre: string; icono: string; plan?: boolean } | null = null;
  private pila: { estado: Estado; cronos: boolean; t: number }[] = [];
  private grupo = { clave: '', t: 0 };
  /** sube con cada cambio: así se sabe si se ha tocado algo mientras el ente pensaba */
  private version = 0;
  private enviada = 0;
  /** lo que se ha tocado desde el último mensaje: si el ente contesta con otro estado, se le suma */
  private desdeMensaje: { clave: string; ev: Toque }[] = [];
  private reloj = 0;
  private refresco = 0;
  private avisoT = 0;
  private caja: Caja = { y: 0, h: 0 };
  private tirada = false;
  private altoMax = window.innerHeight;

  private raiz = el('section');
  private cabeza = el('header', 'inv-cabeza');
  private titulo = el('h2');
  private bDeshacer: HTMLButtonElement;
  private bGuardar: HTMLButtonElement;
  private rotulos = el('div', 'inv-rotulos');
  private pantalla = el('div', 'inv-pantalla');
  private dentro = el('div', 'inv-dentro');
  private taller = el('div', 'inv-obra');
  private aviso = el('div', 'inv-aviso');
  private pintor: Pintor;

  constructor(private d: Deps) {
    this.raiz.id = 'ente-invento';
    this.raiz.hidden = true;
    this.bDeshacer = boton('inv-ico', '', () => this.deshace());
    this.bDeshacer.append(icono('M9 6L4.500 10.500 9 15M5 10.500h9a5 5 0 0 1 0 10h-3'));
    this.bDeshacer.setAttribute('aria-label', 'Deshacer');
    this.bGuardar = boton('inv-ico', '', () => void this.fija());
    this.bGuardar.append(icono('M7 4h10v16l-5-4-5 4z'));
    const cerrar = boton('inv-ico', '', () => this.cierra());
    cerrar.append(icono('M6 6l12 12M18 6L6 18'));
    cerrar.setAttribute('aria-label', 'Cerrar la herramienta');
    this.cabeza.append(this.titulo, this.bDeshacer, this.bGuardar, cerrar);
    this.pantalla.append(this.dentro);
    this.taller.hidden = this.aviso.hidden = true;
    this.aviso.setAttribute('role', 'status');
    this.raiz.append(this.cabeza, this.rotulos, this.pantalla, this.taller, this.aviso);
    d.stage.append(this.raiz);
    this.guardado.alConectar = (id, enviado, r) => this.adopta(id, enviado, r);
    this.pintor = new Pintor(this.dentro, (clave, ev, o) => this.tocada(clave, ev, o));
    const mide = new ResizeObserver(() => this.reparte());
    mide.observe(d.stage);
    mide.observe(this.dentro);
    new ResizeObserver(() => this.sombras()).observe(this.pantalla);
    window.addEventListener('resize', () => {
      this.altoMax = Math.max(this.altoMax, window.innerHeight);
      this.teclea();
    });
    this.raiz.addEventListener('focusin', () => this.teclea());
    this.raiz.addEventListener('focusout', () => setTimeout(() => this.teclea(), 250));
    this.pantalla.addEventListener('scroll', () => this.sombras(), { passive: true });
    document.addEventListener('visibilitychange', () => !document.hidden && this.late());
    window.addEventListener('pageshow', () => this.late());
  }

  // ---------- para el resto de la app ----------

  get id() {
    return this.visible && this.a ? this.a.id : '';
  }
  get nombre() {
    return this.a?.nombre ?? '';
  }
  get estado() {
    return this.a?.estado ?? null;
  }
  get puedeDeshacer() {
    return this.visible && this.pila.length > 0;
  }
  /** la última que se recogió, por si quiere volver */
  get recogida(): string {
    return !this.visible && !this.obra && this.a ? this.a.nombre : '';
  }
  /** está en pantalla, montada o montándose */
  get ocupa() {
    return this.visible || !!this.obra || !!this.planes?.visible;
  }
  get haciendo() {
    return this.obra ? (this.obra.plan ? 'Montando tu plan' : HACIENDO[this.obra.fase]) : '';
  }
  get zona() {
    return { ...this.caja };
  }
  /** Lo que acompaña a cada mensaje: cuál está abierta, lo último que se ha tocado y cómo estaba un paso antes. */
  paraMensaje() {
    this.enviada = this.version;
    this.desdeMensaje = [];
    if (!this.visible && this.planes?.visible) return this.planes.paraMensaje();
    return this.visible && this.a ? { id: this.a.id, estado: this.a.estado, ...(this.a.plan && { conecta: this.guardado.conecta.get(this.a.id) }), antes: this.pila.at(-1)?.estado, ahora: Date.now() } : undefined;
  }
  describe() {
    return this.visible && this.a ? `herramienta abierta: «${this.a.nombre}»` : (this.planes?.describe() ?? '');
  }

  // ---------- abrir y cerrar ----------

  /** Abre una herramienta (o la versión cambiada de la que hay). false si no se puede enseñar. */
  abre(t: Traida, nueva = false): boolean {
    const r = compila(t.spec);
    if (!r.ok || !r.invento) {
      this.stats.fallos.push(...r.errores.map((e) => `${e.donde}: ${e.mensaje}`));
      console.warn('Herramienta que no se puede abrir', r.errores);
      this.finObra();
      this.d.escribe('Esa herramienta no se deja abrir. Pídemela otra vez');
      return false;
    }
    const inv = r.invento;
    const misma = this.visible && this.a?.id === t.id;
    if (this.a && this.a.id !== t.id) void this.guardado.sube();
    // si ha tocado algo mientras el ente la cambiaba, eso no se pierde
    const estado = misma && this.version !== this.enviada ? hereda(inv, this.a!.estado) : estadoValido(inv, t.estado);
    this.a = { id: t.id, nombre: t.nombre || inv.nombre, icono: t.icono || inv.icono, fijado: t.fijado ?? (this.a?.id === t.id ? this.a.fijado : false), spec: t.spec, inv, estado, plan: t.plan };
    if (t.conecta !== undefined && !this.guardado.estadoPendiente(t.id)) this.guardado.conecta.set(t.id, t.conecta);
    this.pila = [];
    this.grupo.clave = '';
    this.stats.abiertas++;
    if (!misma) {
      this.pintor.vacia();
      this.pantalla.scrollTop = 0;
    }
    this.obra = null;
    this.raiz.classList.remove('cambiando');
    this.taller.hidden = true;
    this.taller.replaceChildren();
    this.ocultaAviso();
    this.visible = true;
    this.muestra(true);
    this.recuerda(true);
    this.pinta();
    this.late();
    if (!misma && !this.d.ocupado()) this.d.escribe(inv.resumen);
    if (nueva) {
      this.d.sfx.chime();
      this.d.entity.flash(0.7);
      this.d.entity.beHappy(1.6);
    }
    this.d.onChange();
    return true;
  }

  /** La saca del bolsillo. */
  async saca(id: string): Promise<boolean> {
    // en un plan puede haber cambiado desde otra: se sube lo tocado y se trae la última
    const dePlan = !!(this.a?.plan || this.planes?.visible);
    if (dePlan) await this.guardado.sube();
    if (this.a?.id === id && (!dePlan || this.visible)) {
      if (!this.visible) this.vuelve();
      return true;
    }
    const r = await apiFetch(`/api/inventos/${encodeURIComponent(id)}`);
    if (!r.ok) return false;
    const t = (await r.json()) as Traida;
    return this.abre({ ...t, id, estado: this.guardado.estadoPendiente(id) ?? t.estado });
  }
  /** Vuelve la que se había recogido. */
  vuelve() {
    if (!this.a || this.visible) return;
    this.visible = true;
    this.muestra(true);
    this.recuerda(true);
    this.pinta();
    this.late();
    if (this.a.plan) void this.confirma(this.a.id);
    this.d.onChange();
  }

  /** Se quita de la pantalla sin perder nada: sigue en el bolsillo y sus cronómetros siguen contando. */
  recoge() {
    this.planes?.oculta();
    if (!this.visible && !this.obra) return;
    this.obra = null;
    this.raiz.classList.remove('cambiando');
    this.taller.hidden = true;
    this.visible = false;
    this.ocultaAviso();
    this.muestra(false);
    if (this.a) this.recuerda(false);
    void this.guardado.sube();
    this.programa();
    this.d.onChange();
  }
  /** Recoge y vuelve a ser él. */
  cierra() {
    if (!this.visible && !this.obra) return;
    const suya = this.visible && this.a?.plan === this.planes?.p?.id && !!this.a?.plan;
    this.recoge();
    if (suya) return this.planes!.vuelve();
    void this.d.shape({ kind: 'orbe' });
  }

  /** Al entrar: la que estaba abierta antes de que se recargara la app. */
  restaura(persona: string): boolean {
    const c = this.guardado.entra(persona);
    if (!c?.abierta || !this.abre({ ...c, estado: this.guardado.estadoPendiente(c.id) ?? c.estado })) return false;
    void this.confirma(c.id);
    return true;
  }
  /** Por si se ha cambiado o borrado desde otro aparato. */
  private async confirma(id: string) {
    const antes = this.version;
    try {
      const r = await apiFetch(`/api/inventos/${encodeURIComponent(id)}`);
      if (this.a?.id !== id) return;
      if (r.status === 404) return this.borrada(id);
      if (!r.ok) return;
      const t = (await r.json()) as Traida;
      if (this.a?.id !== id || !this.visible || antes !== this.version || this.guardado.estadoPendiente(id)) return;
      if (JSON.stringify([t.spec, t.estado]) !== JSON.stringify([this.a.spec, this.a.estado])) this.abre({ ...t, id });
    } catch {
      /* sin red: vale la copia del móvil */
    }
  }
  private borrada(id: string) {
    this.guardado.quita(id);
    if (this.a?.id !== id) return;
    const estaba = this.visible;
    if (estaba) this.cierra();
    this.a = null;
    this.guardado.quita(id);
    this.programa();
    this.d.onChange();
  }
  /** Sale de la cuenta: aquí no queda nada suyo. */
  olvida() {
    this.a = null;
    this.guardado.olvida();
  }

  private muestra(on: boolean) {
    if (on) this.planes?.oculta(!!this.obra);
    this.raiz.hidden = !on;
    this.raiz.classList.remove('montando');
    document.body.classList.toggle('con-invento', on);
  }
  private recuerda(abierta: boolean) {
    const { id, nombre, icono, fijado, spec, estado, plan } = this.a!;
    this.guardado.recuerda({ id, nombre, icono, fijado, spec, estado, abierta, plan });
  }

  // ---------- herramientas que usa el ente ----------

  /** El servidor ya ha hecho los pasos: se adopta el estado y se aplican los efectos. */
  usa(input: { id?: string; estado?: unknown; efectos?: Efecto[]; deshacer?: boolean; conecta?: number; conectado?: string[] }) {
    if (!this.a || (input.id && input.id !== this.a.id)) return;
    if (input.conecta !== undefined) this.guardado.conecta.set(this.a.id, input.conecta);
    this.vuelve();
    if (input.deshacer && this.deshace()) return;
    if (input.estado) {
      const { inv } = this.a;
      let estado = estadoValido(inv, input.estado);
      for (const { clave, ev } of this.desdeMensaje) {
        const r = toca(inv, estado, clave, ev);
        if (r.ok) estado = r.estado;
      }
      const limpia = this.version === this.enviada;
      this.cambia(estado, true);
      if (limpia) this.enviada = this.version;
    }
    this.aplica(input.efectos ?? []);
  }

  bolsilloHace(input: Record<string, unknown>) {
    const id = String(input.id ?? '');
    switch (input.hacer) {
      case 'ver':
        return void this.bolsillo?.ver(input.inventos as EnBolsillo[] | undefined);
      case 'sacar':
        this.bolsillo?.cierra();
        if (input.spec) this.abre(input as unknown as Traida);
        else if (id) void this.saca(id);
        return;
      case 'cerrar':
        this.bolsillo?.cierra();
        return this.cierra();
      case 'borrar':
        if (id) this.borrada(id);
        break;
      case 'fijar':
        this.apunta(id, { fijado: input.fijado !== false });
        break;
      case 'renombrar':
        this.apunta(id, { nombre: String(input.nombre ?? '') });
        break;
    }
    this.bolsillo?.refresca();
  }
  /** Ha cambiado el nombre o si está guardada (null: borrada). */
  apunta(id: string, c: { nombre?: string; fijado?: boolean } | null) {
    if (!c) return this.borrada(id);
    if (!this.a || (id && id !== this.a.id)) return;
    if (c.nombre) this.a.nombre = c.nombre;
    if (c.fijado !== undefined) this.a.fijado = c.fijado;
    this.recuerda(this.visible);
    this.cabecera();
    this.d.onChange();
  }
  private async fija() {
    if (!this.a) return;
    const { id } = this.a;
    const fijado = !this.a.fijado;
    this.apunta(id, { fijado });
    this.d.sfx.tap(0.3);
    try {
      const r = await apiFetch(`/api/inventos/${encodeURIComponent(id)}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fijado }) });
      if (!r.ok) throw new Error(String(r.status));
      this.nota(fijado ? 'Guardada en tu bolsillo' : 'Ya no está entre las guardadas');
    } catch {
      this.apunta(id, { fijado: !fijado });
      this.nota('No he podido guardarla. Prueba otra vez');
    }
  }

  // ---------- mientras se monta ----------

  evento(ev: { fase: FaseTaller; nombre?: string; icono?: string; plan?: boolean }) {
    const antes = this.obra;
    this.obra = { fase: ev.fase, nombre: ev.nombre || antes?.nombre || '', icono: ev.icono || antes?.icono || '', plan: ev.plan };
    const cuerpo: CuerpoInvento = { forma: 'taller', icono: this.obra.icono, parte: PARTE[ev.fase] ?? 0.5 };
    if (this.visible) {
      // cambiando la que hay: sigue a la vista y se dice qué está haciendo
      this.raiz.classList.add('cambiando');
      this.d.entity.ponCuerpo(this.obra.icono || !this.a ? cuerpo : { ...cuerpo, icono: this.a.icono }, this.caja);
      this.rotulos.replaceChildren();
      return;
    }
    this.muestra(true);
    this.raiz.classList.add('montando');
    this.pintaObra();
    const primera = !antes || this.d.entity.shapeKind !== 'invento';
    this.reparte();
    if (primera) void this.d.shape({ kind: 'invento', cuerpo, caja: this.caja, w: this.d.stage.clientWidth });
    else {
      this.d.entity.ponCuerpo(cuerpo, this.caja);
      this.d.sfx.tap(0.4);
    }
    this.d.onChange();
  }
  /** Ha terminado el turno: si se estaba montando y no ha llegado, vuelve a lo que había. */
  finObra(callado = false) {
    if (!this.obra) return;
    this.obra = null;
    this.raiz.classList.remove('cambiando');
    this.taller.hidden = true;
    if (this.visible) return this.pinta();
    this.muestra(false);
    if (!callado && this.planes?.tapada) return this.planes.vuelve();
    if (!callado && this.d.entity.shapeKind === 'invento') void this.d.shape({ kind: 'orbe' });
    this.d.onChange();
  }
  private pintaObra() {
    const o = this.obra!;
    if (this.taller.hidden || !this.taller.childElementCount) {
      const pasos = el('ol');
      for (const f of o.plan ? FASES_PLAN : FASES) {
        const li = el('li');
        li.append(el('i'), el('span', '', f.texto));
        pasos.append(li);
      }
      const dejar = boton('inv-boton', 'Dejarlo', () => this.d.interrumpe());
      dejar.dataset.estilo = 'suave';
      const h = el('h2');
      h.setAttribute('aria-live', 'polite');
      this.taller.replaceChildren(h, pasos, dejar);
      this.taller.hidden = false;
    }
    pon(this.taller.querySelector('h2')!, o.nombre || 'Tu herramienta');
    const va = o.fase === 'arregla' ? 2 : FASES.findIndex((f) => f.fase === o.fase);
    [...this.taller.querySelectorAll('li')].forEach((li, i) => {
      li.className = i < va ? 'hecho' : i === va ? 'va' : '';
      if (i === va) li.setAttribute('aria-current', 'step');
      else li.removeAttribute('aria-current');
      if (i === 2) pon(li.querySelector('span')!, o.fase === 'arregla' ? HACIENDO.arregla : FASES[2].texto);
    });
  }

  // ---------- tocar, deshacer y el paso del tiempo ----------

  private tocada(clave: string, ev: Toque, o: { seguido?: boolean; callado?: boolean; pieza?: string } = {}): string | null {
    if (!this.a) return null;
    this.stats.toques++;
    const r = toca(this.a.inv, this.a.estado, clave, ev);
    if (!r.ok) {
      if (!o.callado) {
        this.d.sfx.low();
        this.nota(r.error || 'Eso ahora no se puede');
      }
      return r.error || 'Eso ahora no se puede';
    }
    if (this.d.respondiendo()) this.desdeMensaje.push({ clave, ev });
    // escribir o arrastrar es un solo paso para deshacer
    const seguido = !!o.seguido && this.grupo.clave === clave && performance.now() - this.grupo.t < SEGUIDO_MS;
    this.grupo = { clave: o.seguido ? clave : '', t: performance.now() };
    this.tirada = !!o.pieza && /principal|grande/.test(o.pieza);
    if (!o.callado && !r.efectos.some((e) => e.tipo === 'suena' || e.tipo === 'celebra')) this.d.sfx.tap(ev.que === 'menos' || ev.que === 'quita' ? 0.8 : 0.35);
    if (JSON.stringify(r.estado) !== JSON.stringify(this.a.estado)) this.cambia(r.estado, !seguido);
    else this.pinta();
    this.tirada = false;
    this.aplica(r.efectos);
    return null;
  }

  /** Tocar el cuerpo: el reloj de arena arranca o para, y el dado se tira. */
  tocaCuerpo(y: number): boolean {
    if (!this.visible || !this.a || !this.v || this.obra || y < this.caja.y || y > this.caja.y + this.caja.h) return false;
    const c = this.v.cuerpo;
    const todas = (ps: Vista['piezas']): Vista['piezas'] => ps.flatMap((p) => (p.tipo === 'fila' || p.tipo === 'grupo' ? todas(p.piezas) : [p]));
    const piezas = todas(this.v.piezas);
    if (c.forma === 'reloj') {
      const p = piezas.find((x) => x.tipo === 'crono' && x.crono === c.crono && x.botones);
      if (p) return this.tocada(p.clave, { que: 'alterna' }) === null;
    }
    if (c.forma === 'dado') {
      const ps = piezas.filter((x) => x.tipo === 'boton' && x.activo && (x.estilo === 'principal' || x.estilo === 'grande'));
      if (ps.length === 1) return this.tocada(ps[0].clave, { que: 'pulsa' }, { pieza: 'boton-principal' }) === null;
    }
    return false;
  }

  private cambia(estado: Estado, apila: boolean) {
    const a = this.a!;
    if (apila) {
      this.pila.push({ estado: a.estado, cronos: JSON.stringify(a.estado.cronos) !== JSON.stringify(estado.cronos), t: Date.now() });
      if (this.pila.length > MAX_PASOS) this.pila.shift();
    } else if (this.pila.length) {
      const p = this.pila[this.pila.length - 1];
      p.cronos ||= JSON.stringify(a.estado.cronos) !== JSON.stringify(estado.cronos);
    }
    a.estado = estado;
    this.version++;
    this.guardado.marca(a.id, estado);
    if (this.visible) this.pinta();
    this.programa();
  }

  /** Vuelve atrás un paso. Lo que cuenta sigue contando, salvo que lo que se deshace fuera el cronómetro. */
  deshace(): boolean {
    const p = this.a && this.pila.pop();
    if (!p || !this.a) return false;
    let { cronos } = this.a.estado;
    if (p.cronos) {
      // un cronómetro que estaba en marcha sigue por donde iba entonces
      const pasado = Date.now() - p.t;
      cronos = Object.fromEntries(Object.entries(p.estado.cronos).map(([k, c]) => [k, c.desde ? { ...c, desde: c.desde + pasado } : c]));
    }
    this.a.estado = { ...p.estado, cronos };
    this.version++;
    this.grupo.clave = '';
    this.desdeMensaje = [];
    this.guardado.marca(this.a.id, this.a.estado);
    this.d.sfx.tap(0.75);
    this.nota('Deshecho');
    if (this.visible) this.pinta();
    this.programa();
    return true;
  }

  /** Pasa el tiempo: acaba lo que tenga que acabar y repinta los cronómetros. */
  private late() {
    if (!this.a) return;
    const r = tic(this.a.inv, this.a.estado);
    if (r.cambiado) {
      this.a.estado = r.estado;
      this.version++;
      this.guardado.marca(this.a.id, r.estado);
      this.aplica(r.efectos);
    }
    if (this.visible && !document.hidden) this.pinta();
    this.programa();
  }
  private programa() {
    clearTimeout(this.reloj);
    clearTimeout(this.refresco);
    if (!this.a) return keepAwake('invento', false);
    const marcha = Object.values(this.a.estado.cronos).some((c) => c.desde);
    keepAwake('invento', marcha && this.visible);
    const t = proximo(this.a.inv, this.a.estado);
    if (t !== null) this.reloj = window.setTimeout(() => this.late(), Math.min(2_000_000_000, Math.max(0, t - Date.now()) + 5));
    // con algo en marcha se repinta cuatro veces por segundo: los números no se saltan ninguno
    if (marcha && this.visible)
      this.refresco = window.setTimeout(() => {
        if (!document.hidden) this.pinta();
        this.programa();
      }, 250);
    // la que mira la hora se repinta al cambiar el minuto: «te quedan 20 minutos» no se queda parado
    else if (this.visible && /\bhora\(\)|\bhoy\(\)/.test(JSON.stringify([this.a.inv.calculos, this.a.inv.pantalla, this.a.inv.cuerpo])))
      this.refresco = window.setTimeout(() => {
        if (!document.hidden) this.pinta();
        this.programa();
      }, 60_050 - (Date.now() % 60_000));
  }

  // ---------- pintar ----------

  private pinta() {
    if (!this.a) return;
    this.v = vista(this.a.inv, this.a.estado);
    this.cabecera();
    // el nombre ya está en la cabecera: un título igual sobra
    const nombre = this.v.nombre.trim().toLowerCase();
    this.pintor.pinta(this.v.piezas.filter((p) => !(p.tipo === 'texto' && p.estilo === 'titulo' && p.texto.trim().toLowerCase() === nombre)));
    this.reparte();
  }
  // ---------- si es de un plan ----------

  get plan() {
    return this.a?.plan ?? '';
  }
  get suId() {
    return this.a?.id ?? '';
  }
  repintaCabeza() {
    if (this.visible) this.cabecera();
    this.reparte();
  }
  /** Ya no es del plan, o ya no existe: que no se vuelva a ella con lo de antes. */
  olvidaSi(id: string) {
    if (id) this.borrada(id);
  }
  /** Lo que ha subido vuelve cambiado (otra del plan ha puesto algo aquí). Lo tocado mientras tanto no se pierde. */
  private adopta(id: string, enviado: Estado, r: { estado: Estado; conectado?: string[]; fuera?: boolean }): boolean {
    if (r.conectado?.length && this.visible && this.a?.id === id && !this.d.ocupado()) this.d.escribe(`También en ${r.conectado.length > 2 ? `otras ${r.conectado.length}` : r.conectado.join(' y ')}`);
    if (this.a?.id !== id) return !this.guardado.estadoPendiente(id);
    const [j, suyo] = [JSON.stringify, this.a.estado.datos];
    const datos = { ...suyo };
    for (const k of Object.keys(r.estado.datos)) {
      if (j(r.estado.datos[k]) === j(enviado.datos[k]) || j(r.estado.datos[k]) === j(suyo[k])) continue;
      // ha cambiado aquí y allí a la vez: lo junta el servidor en la próxima subida
      if (j(suyo[k]) !== j(enviado.datos[k])) return false;
      datos[k] = r.estado.datos[k];
    }
    if (j(datos) === j(suyo)) return true;
    this.a.estado = { ...this.a.estado, datos };
    if (r.fuera) this.pila = [];
    this.guardado.adopta(id, this.a.estado);
    if (this.visible) this.pinta();
    this.programa();
    return true;
  }

  private cabecera() {
    const a = this.a;
    if (!a) return;
    this.planes?.tira(this.cabeza, a.plan ?? '', a.id);
    if (this.titulo.dataset.t !== a.icono + a.nombre) {
      this.titulo.dataset.t = a.icono + a.nombre;
      const i = el('span', '', a.icono);
      i.setAttribute('aria-hidden', 'true');
      this.titulo.replaceChildren(...(a.icono ? [i] : []), document.createTextNode(a.nombre));
      this.raiz.setAttribute('aria-label', a.nombre);
    }
    this.bDeshacer.disabled = !this.pila.length;
    this.bGuardar.setAttribute('aria-pressed', String(a.fijado));
    const que = a.fijado ? 'Quitar de las guardadas' : 'Guardar en el bolsillo';
    if (this.bGuardar.getAttribute('aria-label') !== que) this.bGuardar.setAttribute('aria-label', que);
  }

  /** Reparte el alto entre el cuerpo y la pantalla: lo que no necesita la pantalla se lo queda el ente. */
  private reparte() {
    if (this.raiz.hidden) return;
    const H = this.d.stage.clientHeight;
    const w = this.d.stage.clientWidth;
    if (!H || !w) return;
    const cab = this.cabeza.offsetTop + this.cabeza.offsetHeight;
    if (this.obra && !this.visible) {
      this.caja = { y: this.cabeza.offsetTop, h: Math.max(120, H - this.taller.offsetHeight - this.cabeza.offsetTop - 12) };
      this.caja.h = Math.min(this.caja.h, H * 0.62);
      this.taller.style.top = `${this.caja.y + this.caja.h + 6}px`;
      return;
    }
    if (!this.v) return;
    const c = this.v.cuerpo;
    const libre = H - cab;
    const pide = this.dentro.offsetHeight;
    let min = Math.min(96, libre * 0.2);
    if (c.forma !== 'pequeno') min = document.body.classList.contains('tecleando') ? 72 : Math.max(118, libre * 0.29);
    let h = Math.max(min, libre - pide);
    h = Math.floor(h / 4) * 4;
    // por poco no crece: que no baile con cada línea
    const suelto = this.caja.y === cab && h >= this.caja.h && h - this.caja.h < 14;
    if (!suelto) this.caja = { y: cab, h };
    const { y } = this.caja;
    this.pantalla.style.top = `${y + this.caja.h}px`;
    // los tableros se miden con el cuerpo en lo mínimo: así no se persiguen el uno al otro
    this.raiz.style.setProperty('--inv-alto', `${Math.round(libre - min - 24)}px`);
    this.sombras();
    this.cuerpo(c);
  }
  private cuerpo(c: CuerpoInvento) {
    const { entity } = this.d;
    if (this.obra) return;
    if (entity.shapeKind !== 'invento') void this.d.shape({ kind: 'invento', cuerpo: c, caja: this.caja, w: this.d.stage.clientWidth });
    else entity.ponCuerpo(c, this.caja, this.tirada);
    const rs = entity.rotulos(c, this.caja);
    while (this.rotulos.children.length > rs.length) this.rotulos.lastElementChild!.remove();
    rs.forEach((r, i) => {
      let e = this.rotulos.children[i] as HTMLElement | undefined;
      if (!e) {
        e = el('div');
        e.append(el('strong'), el('span'));
        this.rotulos.append(e);
      }
      pon(e.children[0], r.valor);
      pon(e.children[1], r.texto);
      e.style.cssText = `left:${r.x - r.ancho / 2}px;top:${r.y}px;width:${r.ancho}px`;
      e.dataset.forma = c.forma;
    });
  }
  private sombras() {
    const p = this.pantalla;
    p.classList.toggle('hay-arriba', p.scrollTop > 8);
    p.classList.toggle('hay-abajo', p.scrollHeight - p.clientHeight - p.scrollTop > 14);
  }
  /** Con el teclado abierto (Android encoge la página) la pantalla de la herramienta se queda el sitio. */
  private teclea() {
    const on = this.visible && !!document.activeElement?.matches('#ente-invento :is(input:not([type=range]), textarea)') && window.innerHeight < this.altoMax * 0.75;
    if (document.body.classList.contains('tecleando') === on) return; // al tocar otra cosa, que nada se mueva bajo el dedo
    document.body.classList.toggle('tecleando', on);
    this.reparte();
    if (on) setTimeout(() => document.activeElement?.closest('.inv-pantalla') && document.activeElement.scrollIntoView({ block: 'nearest' }), 380);
  }

  // ---------- efectos ----------

  private aplica(efectos: Efecto[]) {
    if (!efectos.length) return;
    const { sfx, entity } = this.d;
    // si ha vuelto tarde (app cerrada, móvil bloqueado) no se repite el jaleo: se dice y ya está
    const fin = efectos.filter((e) => e.tipo === 'fin').at(-1);
    const tarde = fin?.tipo === 'fin' && fin.tarde > 20 ? fin.tarde : 0;
    let sonado = false;
    let dicho = '';
    const preguntas: string[] = [];
    for (const e of efectos) {
      this.stats.efectos.push(e.tipo);
      switch (e.tipo) {
        case 'di':
          dicho = e.texto;
          break;
        case 'pregunta':
          if (!tarde) preguntas.push(`[Aviso automático] La herramienta «${this.nombre}» te pregunta: ${e.texto}`);
          break;
        case 'copia':
          this.copia(e.texto);
          break;
        case 'celebra':
          if (tarde) break;
          entity.beHappy(3);
          entity.jump(0.8);
          entity.flash(1);
          if (!sonado) sfx.fanfare();
          sonado = true;
          break;
        case 'vibra':
          sfx.vibrate([40, 40, 40]);
          break;
        case 'suena':
          // mientras habla, los sonidos pequeños sobran
          if (sonado || (this.d.ocupado() && (e.sonido === 'toque' || e.sonido === 'tic'))) break;
          sonado = true;
          ({ toque: () => sfx.tap(0.3), bien: () => sfx.chime(), mal: () => sfx.low(), campana: () => sfx.bell(), fanfarria: () => sfx.fanfare(), tic: () => sfx.tick() })[e.sonido]();
          break;
        case 'avisa':
          this.nota(this.d.avisa(e.texto, e.minutos, !!e.cadaDia, this.a?.id ?? ''));
          break;
        case 'no_avises':
          if (this.a) this.d.noAvises(this.a.id, e.texto);
          break;
      }
    }
    this.stats.efectos.splice(0, Math.max(0, this.stats.efectos.length - 60));
    if (fin && !sonado) sfx.bell();
    if (fin && !tarde) {
      entity.flash(0.5);
      entity.nod();
    }
    if (tarde) this.nota(`Terminó hace ${tarde < 90 ? `${tarde} segundos` : tarde < 5400 ? `${Math.round(tarde / 60)} minutos` : `${Math.round(tarde / 3600)} horas`}`);
    else if (dicho) this.d.di(dicho);
    preguntas.forEach((p) => this.d.pregunta(p));
  }

  /** Copia al portapapeles. Si el móvil no deja sin un toque, ofrece el botón; y si tampoco, el texto. */
  private copia(texto: string) {
    const prueba = () => (navigator.clipboard ? navigator.clipboard.writeText(texto) : Promise.reject(new Error('sin portapapeles')));
    void prueba().then(
      () => this.nota('Copiado'),
      () =>
        this.nota('No he podido copiarlo', {
          texto: 'Copiar',
          fn: () => void prueba().then(() => this.nota('Copiado'), () => this.d.documento('Cópialo de aquí', texto)),
        }),
    );
  }

  /** Una nota corta, donde lo que dice el ente; con botón, sobre la herramienta. */
  nota(texto: string, accion?: { texto: string; fn: () => void }) {
    this.ocultaAviso();
    if (!accion || !this.visible) return this.d.escribe(texto);
    this.d.escribe('');
    this.aviso.hidden = false;
    this.aviso.replaceChildren(el('span', '', texto), boton('', accion.texto, accion.fn));
    this.avisoT = window.setTimeout(() => this.ocultaAviso(), 9000);
  }
  private ocultaAviso() {
    clearTimeout(this.avisoT);
    this.aviso.hidden = true;
    this.aviso.replaceChildren();
  }
}
