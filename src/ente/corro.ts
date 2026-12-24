// El corro: lo que pasa entre el ente y los cuerpos que saca de sí mismo. Cuatro usos con la misma
// materia: ayudantes que trabajan y se hablan, actores que representan algo, el mapa de ideas y lo que recuerda.
// Aquí están los nombres, los mensajes y el orden en que se ven; los cuerpos los pinta satelites.ts.
import type { EventoCorro, ParteAyudante } from '../chat/sse';
import type { VoiceSpeaker } from '../chat/voice';
import type { Sheet } from './becario';
import { guarda, lee } from './cosas';
import type { Entity } from './entity';
import type { Satelite } from './satelites';
import type { Sfx } from './sfx';
import type { ShapeSpec } from './shapes';

export interface Tema {
  nombre: string;
  peso: number;
  urgente: boolean;
  notas: string[];
  enlaces: string[];
}
export interface Representacion {
  titulo: string;
  actores: { id: string; nombre: string; emoji: string }[];
  pasos: { de: string; a: string; texto: string }[];
}
export interface MensajeCorro {
  de: string;
  a: string;
  texto: string;
}

interface Deps {
  stage: HTMLElement;
  entity: Entity;
  speaker: VoiceSpeaker;
  sfx: Sfx;
  sheet: Sheet;
  shape: (s: ShapeSpec) => Promise<void>;
  onChange: () => void;
}

const VOCES = ['marin', 'cedar', 'coral', 'verse', 'sage'];
const espera = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const lectura = (t: string) => Math.min(3600, 1100 + t.length * 17);

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export class Corro {
  modo: '' | 'ayudantes' | 'actores' | 'mapa' | 'recuerdos' = '';
  /** todo lo que se han dicho, con nombres */
  charla: MensajeCorro[] = [];
  partes: ParteAyudante[] = [];
  temas: Tema[] = [];
  objetivo = '';
  readonly stats = { despliegues: 0, mensajes: 0, recogidas: 0 };
  private nombres = new Map<string, string>();
  private etiquetas = new Map<string, { caja: HTMLButtonElement; nota: HTMLElement }>();
  private root = el('div');
  private dialogo = el('div');
  private cola: Promise<void> = Promise.resolve();
  private gen = 0;
  /** ya no hay prisa por leer: el usuario ha tocado para pasar al siguiente mensaje */
  private saltar: (() => void) | null = null;

  constructor(private d: Deps) {
    this.root.id = 'ente-corro';
    this.root.hidden = true;
    this.dialogo.id = 'corro-dialogo';
    this.dialogo.setAttribute('role', 'log');
    this.dialogo.setAttribute('aria-label', 'Lo que se dicen');
    this.root.append(this.dialogo);
    d.stage.append(this.root);
    this.dialogo.addEventListener('click', () => {
      if (this.saltar) this.saltar();
      else if (this.charla.length) this.verCharla();
    });
    new ResizeObserver(() => this.coloca()).observe(d.stage);
  }

  private get enMapa() {
    return this.modo === 'mapa' || this.modo === 'recuerdos';
  }
  get visible() {
    return this.modo !== '';
  }

  /** Resuelve cuando se ha visto todo lo que ha llegado hasta ahora. */
  vacio() {
    return this.cola;
  }

  private luego(fn: (vivo: () => boolean) => Promise<void> | void) {
    const g = this.gen;
    this.cola = this.cola.then(async () => {
      if (g !== this.gen) return;
      try {
        await fn(() => g === this.gen);
      } catch (err) {
        console.warn('Corro:', err);
      }
    });
    return this.cola;
  }

  private async empieza(modo: 'ayudantes' | 'actores' | 'mapa' | 'recuerdos') {
    const seguido = modo === 'mapa' && this.modo === 'mapa';
    if (!seguido) {
      this.limpia();
      this.d.entity.satelites.recoge(true);
      // primero cambia él; al llegar a su sitio suelta a los demás
      await this.d.shape({ kind: modo === 'mapa' || modo === 'recuerdos' ? 'mapa' : 'corro' });
    }
    this.modo = modo;
    this.root.hidden = false;
    this.root.dataset.modo = modo === 'recuerdos' ? 'mapa' : modo;
    this.d.onChange();
  }

  private limpia() {
    this.etiquetas.forEach((e) => e.caja.remove());
    this.etiquetas.clear();
    this.nombres.clear();
    this.dialogo.replaceChildren();
    this.charla = [];
    this.partes = [];
    this.temas = [];
    this.root.hidden = true;
    this.modo = '';
  }

  /** Todos vuelven dentro del ente. */
  recoger(olvidar = true) {
    this.gen++;
    this.saltar?.();
    if (!this.modo) return;
    if (this.modo === 'mapa' && olvidar) guarda('mapa', null);
    this.stats.recogidas++;
    this.d.speaker.boca = null;
    this.d.entity.satelites.recoge();
    this.limpia();
    this.d.onChange();
  }

  /** El usuario ha cortado: quien no había terminado se queda parado, y se dice. */
  interrumpir() {
    this.gen++;
    this.cola = Promise.resolve();
    this.saltar?.();
    this.d.speaker.boca = null;
    for (const s of this.d.entity.satelites.lista) {
      if (s.estado === 'trabaja') this.nota(s.id, 'parado');
      if (s.estado !== 'fallo') s.estado = 'quieto';
      s.mira = null;
    }
  }

  // ---------- sitio de cada cuerpo ----------

  private sitios(n: number): { x: number; y: number; r: number }[] {
    const w = this.d.stage.clientWidth;
    const h = this.d.stage.clientHeight;
    if (this.enMapa) {
      const top = this.d.entity.center.y + this.d.entity.center.radius + 26;
      const filas = n <= 2 ? [n] : n === 3 ? [1, 2] : n === 4 ? [2, 2] : n <= 6 ? [3, n - 3] : [3, 3, n - 6];
      const alto = (h - top) / filas.length;
      const out: { x: number; y: number; r: number }[] = [];
      let i = 0;
      filas.forEach((c, f) => {
        for (let k = 0; k < c; k++, i++) {
          const peso = this.temas[i]?.peso ?? 1;
          const r = Math.min([24, 34, 44][peso - 1], alto * 0.3, (w / c) * 0.36);
          // un poco descolocados: es un mapa, no una tabla
          const dy = (k % 2 ? 1 : -1) * Math.min(9, alto * 0.05);
          out.push({ x: (w * (k + 0.5)) / c, y: top + alto * (f + 0.38) + dy, r });
        }
      });
      return out;
    }
    const actores = this.modo === 'actores';
    const r = Math.min(actores ? 52 : 38, (w / n) * 0.39, h * 0.1);
    const y = h * (actores ? 0.44 : 0.4);
    return Array.from({ length: n }, (_, i) => ({ x: (w * (i + 0.5)) / n, y: y + (n > 2 && i % 2 ? 14 : 0), r }));
  }

  private coloca() {
    if (!this.modo) return;
    const ids = [...this.etiquetas.keys()];
    const s = this.sitios(ids.length);
    ids.forEach((id, i) => {
      const sat = this.d.entity.satelites.busca(id);
      if (sat) Object.assign(sat, s[i]);
      this.situa(id, s[i], ids.length);
    });
    const abajo = Math.max(...s.map((p) => p.y + p.r)) + 58;
    this.dialogo.style.top = `${abajo}px`;
    this.ajusta();
  }

  private situa(id: string, p: { x: number; y: number; r: number }, n: number) {
    const e = this.etiquetas.get(id);
    if (!e) return;
    const ancho = Math.min(this.enMapa ? 128 : 150, this.d.stage.clientWidth / Math.min(n, this.enMapa ? 3 : 5) - 4);
    // el botón cubre el cuerpo y su nombre: se toca cualquiera de los dos
    Object.assign(e.caja.style, { left: `${p.x - ancho / 2}px`, top: `${p.y - p.r - 6}px`, width: `${ancho}px`, paddingTop: `${p.r * 2 + 14}px` });
  }

  private etiqueta(id: string, nombre: string, nota: string, alTocar: () => void) {
    this.nombres.set(id, nombre);
    let e = this.etiquetas.get(id);
    if (!e) {
      const caja = el('button', 'corro-cuerpo') as HTMLButtonElement;
      caja.type = 'button';
      const n = el('span', 'corro-nota');
      caja.append(el('span', 'corro-nombre'), n);
      this.root.append(caja);
      e = { caja, nota: n };
      this.etiquetas.set(id, e);
    }
    e.caja.querySelector('.corro-nombre')!.textContent = nombre;
    e.nota.textContent = nota;
    e.caja.onclick = alTocar;
  }

  private nota(id: string, texto: string) {
    const e = this.etiquetas.get(id);
    if (e) e.nota.textContent = texto;
  }

  private sat(id: string): Satelite | undefined {
    return this.d.entity.satelites.busca(id);
  }

  private nombre(id: string) {
    return id === 'ente' ? 'Ente' : id === 'todos' ? 'todos' : (this.nombres.get(id) ?? id);
  }

  // ---------- diálogo ----------

  /** Alguien le dice algo a alguien: viaja por el hilo, se lee abajo y el otro lo recibe. */
  private async habla(de: string, a: string, texto: string, vivo: () => boolean, voz?: string) {
    const [d, r] = [this.sat(de), this.sat(a)];
    const antes = [d?.estado, r?.estado] as const;
    if (d) Object.assign(d, { estado: 'habla', mira: a === 'todos' ? null : a });
    if (r) Object.assign(r, { estado: 'escucha', mira: de });
    if (a === 'todos') this.d.entity.satelites.lista.forEach((s) => s !== d && (s.mira = de));
    if (de === 'ente') this.d.entity.glance(0, 0.8, 1.2);
    else if (d) this.d.entity.glance((d.px - this.d.stage.clientWidth / 2) / (this.d.stage.clientWidth / 2), 0.7, 2.5);
    this.etiquetas.forEach((e, id) => e.caja.classList.toggle('habla', id === de));
    this.d.entity.satelites.hilo(de, a === 'todos' ? 'ente' : a, voz ? 0.9 : 1.1);
    this.escribe(de, a, texto);
    this.d.sfx.tap(0.3 + (this.charla.length % 4) * 0.15);
    const llega = setTimeout(() => r && (r.salto = 1), 750);
    if (voz !== undefined) {
      const sat = d;
      this.d.speaker.boca = {
        set mouthLevel(v: number) {
          if (sat) sat.wave = v * 1.6;
        },
      } as { mouthLevel: number };
      await this.d.speaker.say(texto, voz);
      this.d.speaker.boca = null;
    } else {
      await Promise.race([espera(lectura(texto)), new Promise<void>((ok) => (this.saltar = ok))]);
      this.saltar = null;
    }
    clearTimeout(llega);
    if (!vivo()) return;
    if (d) Object.assign(d, { estado: antes[0] ?? 'quieto', mira: null });
    if (r) Object.assign(r, { estado: antes[1] ?? 'quieto', mira: null });
    if (a === 'todos') this.d.entity.satelites.lista.forEach((s) => (s.mira = null));
    this.etiquetas.get(de)?.caja.classList.remove('habla');
  }

  private escribe(de: string, a: string, texto: string) {
    const m = { de: this.nombre(de), a: this.nombre(a), texto };
    this.charla.push(m);
    this.stats.mensajes++;
    if (this.charla.length === 1) this.d.onChange(); // ya se puede leer entera
    const p = el('p', 'corro-dicho');
    p.append(el('span', 'corro-quien', a === 'todos' ? m.de : `${m.de} → ${m.a}`), document.createTextNode(texto));
    this.dialogo.append(p);
    while (this.dialogo.children.length > 3) this.dialogo.firstElementChild!.remove();
    this.ajusta();
  }

  /** Solo mensajes enteros: si el más viejo no cabe, se va (sigue en «Leer la charla»). */
  private ajusta() {
    const alto = () => [...this.dialogo.children].reduce((n, c) => n + (c as HTMLElement).offsetHeight + 8, -8);
    while (this.dialogo.children.length > 1 && alto() > this.dialogo.clientHeight) this.dialogo.firstElementChild!.remove();
  }

  verCharla() {
    this.d.sheet.showDocument(this.modo === 'actores' ? 'La representación' : 'Lo que se han dicho', this.charla.map((m) => `${m.de} → ${m.a}\n${m.texto}`).join('\n\n'));
  }

  // ---------- ayudantes ----------

  evento(ev: EventoCorro) {
    switch (ev.fase) {
      case 'sale':
        this.stats.despliegues++;
        void this.luego(async (vivo) => {
          await this.empieza('ayudantes');
          this.objetivo = ev.objetivo;
          const s = this.sitios(ev.ayudantes.length);
          for (const [i, a] of ev.ayudantes.entries()) {
            if (!vivo()) return;
            this.partes.push({ ...a, ok: false });
            this.etiqueta(a.id, a.nombre, 'recibe su parte', () => this.verParte(a.id));
            this.coloca();
            this.d.entity.satelites.saca({ id: a.id, ...s[i] });
            this.d.entity.satelites.enlaces.push({ de: 'ente', a: a.id });
            this.d.sfx.pop();
            await espera(420);
            this.d.entity.satelites.hilo('ente', a.id, 0.9);
            this.escribe('ente', a.id, recorta(a.encargo, 150));
            await espera(520);
            const b = this.sat(a.id);
            if (b && vivo()) b.estado = 'trabaja';
            this.nota(a.id, 'trabajando');
          }
        });
        break;
      case 'busca':
        void this.luego(() => this.nota(ev.id, `busca «${ev.texto}»`));
        break;
      case 'hecho':
        void this.luego(async (vivo) => {
          const b = this.sat(ev.id);
          if (b) b.estado = 'hecho';
          const parte = this.partes.find((p) => p.id === ev.id);
          if (parte) Object.assign(parte, { ok: true, titular: ev.texto, texto: ev.detalle ?? '', fuentes: ev.fuentes });
          this.nota(ev.id, 'listo, toca');
          await this.habla(ev.id, 'ente', ev.texto, vivo);
        });
        break;
      case 'fallo':
        void this.luego(async () => {
          const b = this.sat(ev.id);
          if (b) b.estado = 'fallo';
          const parte = this.partes.find((p) => p.id === ev.id);
          if (parte) parte.motivo = ev.texto;
          this.nota(ev.id, 'no ha podido');
          this.escribe(ev.id, 'ente', `No lo he conseguido: ${ev.texto}.`);
          this.d.sfx.low();
          await espera(900);
        });
        break;
      case 'mensaje':
        void this.luego((vivo) => this.habla(ev.de, ev.a, ev.texto, vivo));
        break;
      case 'fin':
        void this.luego(async () => {
          this.partes = ev.ayudantes;
          // le entregan lo suyo todos a la vez
          for (const a of ev.ayudantes) if (a.ok) this.d.entity.satelites.hilo(a.id, 'ente', 0.9);
          await espera(700);
          this.d.entity.flash(0.6);
          this.d.entity.nod();
          this.d.sfx.chime();
        });
        break;
    }
  }

  private verParte(id: string) {
    const p = this.partes.find((x) => x.id === id);
    if (!p) return;
    const suyos = this.charla.filter((m) => (m.de === p.nombre || m.a === p.nombre) && m.de !== 'Ente' && m.a !== 'Ente');
    const trozos = [
      `Su encargo: ${p.encargo}`,
      p.motivo ? `No lo ha conseguido: ${p.motivo}.` : p.ok ? [p.titular, p.texto].filter(Boolean).join('\n\n') : 'Todavía está trabajando.',
      p.conclusion ? `Tras hablar con los demás: ${p.conclusion}` : '',
      suyos.length ? `Lo que se han dicho:\n${suyos.map((m) => `${m.de} → ${m.a}: ${m.texto}`).join('\n')}` : '',
    ];
    this.d.sheet.showDocument(p.nombre, trozos.filter(Boolean).join('\n\n'), p.fuentes);
  }

  // ---------- representación ----------

  representar(r: Representacion) {
    this.stats.despliegues++;
    // las voces se piden ya, para que la escena no tenga huecos
    const voz = (id: string) => VOCES[r.actores.findIndex((a) => a.id === id) % VOCES.length];
    for (const p of r.pasos.slice(0, 3)) this.d.speaker.prepare(p.texto, voz(p.de));
    return this.luego(async (vivo) => {
      await this.empieza('actores');
      const s = this.sitios(r.actores.length);
      for (const [i, a] of r.actores.entries()) {
        if (!vivo()) return;
        this.etiqueta(a.id, a.nombre, '', () => this.verCharla());
        this.coloca();
        this.d.entity.satelites.saca({ id: a.id, ...s[i], forma: a.emoji });
        this.d.sfx.pop();
        await espera(380);
      }
      await espera(400);
      for (const [i, p] of r.pasos.entries()) {
        if (!vivo()) return;
        const sig = r.pasos[i + 3];
        if (sig) this.d.speaker.prepare(sig.texto, voz(sig.de));
        await this.habla(p.de, p.a, p.texto, vivo, voz(p.de));
        if (vivo()) await espera(180);
      }
    });
  }

  // ---------- mapa de ideas ----------

  /** Con `recuerdos`, los temas son los de su memoria: qué se lee debajo de cada uno y qué pasa al tocarlo. */
  mapa(temas: Tema[], instantaneo = false, recuerdos?: { nota: (i: number) => string; alTocar: (i: number) => void }) {
    return this.luego(async (vivo) => {
      const antes = new Set(this.modo === 'mapa' ? this.temas.map((t) => t.nombre) : []);
      await this.empieza(recuerdos ? 'recuerdos' : 'mapa');
      const ids = temas.map((t) => `t:${t.nombre}`);
      for (const id of [...this.etiquetas.keys()])
        if (!ids.includes(id)) {
          this.etiquetas.get(id)!.caja.remove();
          this.etiquetas.delete(id);
          this.d.entity.satelites.quita([id]);
        }
      this.temas = temas;
      if (!recuerdos) guarda('mapa', temas);
      // las etiquetas, en el orden de prioridad que manda Claude
      const viejas = new Map(this.etiquetas);
      this.etiquetas.clear();
      ids.forEach((id) => viejas.has(id) && this.etiquetas.set(id, viejas.get(id)!));
      const orden = new Map<string, { caja: HTMLButtonElement; nota: HTMLElement }>();
      temas.forEach((t, i) => {
        if (recuerdos) this.etiqueta(ids[i], t.nombre, recuerdos.nota(i), () => recuerdos.alTocar(i));
        else this.etiqueta(ids[i], t.nombre, t.urgente ? `${i + 1}º · urgente` : `${i + 1}º`, () => this.verTema(t.nombre));
        orden.set(ids[i], this.etiquetas.get(ids[i])!);
        orden.get(ids[i])!.caja.classList.toggle('urgente', t.urgente);
      });
      this.etiquetas = orden;
      const s = this.sitios(temas.length);
      const { satelites } = this.d.entity;
      satelites.enlaces = [];
      for (const [i, t] of temas.entries()) {
        if (!vivo()) return;
        satelites.saca({ id: ids[i], ...s[i], tinte: t.urgente ? 1 : 0, ojos: false });
        if (!antes.has(t.nombre) && !instantaneo) {
          satelites.hilo('ente', ids[i], 0.8);
          this.d.sfx.pop();
          await espera(220);
        }
      }
      const hecho = new Set<string>();
      for (const t of temas)
        for (const o of t.enlaces) {
          const par = [t.nombre, o].sort().join('|');
          if (hecho.has(par)) continue;
          hecho.add(par);
          satelites.enlaces.push({ de: `t:${t.nombre}`, a: `t:${o}` });
        }
      this.coloca();
      this.d.onChange();
    });
  }

  /** El mapa que quedó a medias (en este móvil), si lo hay. */
  restaurar(): boolean {
    try {
      const v = lee<Tema[]>('mapa');
      if (!Array.isArray(v) || !v.length) return false;
      void this.mapa(v, true);
      return true;
    } catch {
      return false;
    }
  }

  private verTema(nombre: string) {
    const t = this.temas.find((x) => x.nombre === nombre);
    if (!t) return;
    const trozos = [t.notas.length ? t.notas.map((n) => `· ${n}`).join('\n') : 'Aún no hay notas.', t.enlaces.length ? `Tiene que ver con: ${t.enlaces.join(', ')}` : ''];
    this.d.sheet.showDocument(t.nombre, trozos.filter(Boolean).join('\n\n'));
  }

  /** Para el contexto de Claude. */
  describe(): string {
    if (this.modo === 'mapa')
      return `modo «vamos a pensar», mapa en pantalla: ${this.temas.map((t, i) => `${i + 1}. ${t.nombre} (peso ${t.peso}${t.urgente ? ', urgente' : ''}${t.notas.length ? `; notas: ${t.notas.join(' / ')}` : ''})`).join('; ')}`.slice(0, 900);
    if (this.modo === 'recuerdos') return 'en pantalla: los temas de los que recuerdas algo';
    if (this.modo === 'ayudantes') return `tus ayudantes en pantalla: ${this.partes.map((p) => `${p.nombre}${p.ok ? '' : ' (no lo consiguió)'}`).join(', ')}`;
    return '';
  }
}

function recorta(t: string, max: number) {
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}
