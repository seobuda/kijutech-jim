// El tablero en pantalla: casillas que se tocan, fichas que se mueven de verdad y el ente jugando cuando le toca. Se carga aparte,
// solo al abrir un juego, con las reglas de ese juego y nada más. Qué se puede hacer lo dice el motor (shared/inventos/tablero.js).
import type { Casilla, Toque, VistaTablero } from '../../../shared/inventos/motor.js';
import { cargado, registra } from '../../../shared/inventos/tablero.js';
import type { Toca } from './pintor';
import { boton, el, pon } from './pintor';
import { DE_CUADROS, dibujaFicha, fondo, LADO, nombreCuadro, sitioDe, tinta, type Juego } from './tablero-dibujo';
import './tablero.css';

const CARGA: Record<Juego, () => Promise<{ default: unknown }>> = {
  ajedrez: () => import('../../../shared/inventos/juegos/ajedrez.js'),
  damas: () => import('../../../shared/inventos/juegos/damas.js'),
  parchis: () => import('../../../shared/inventos/juegos/parchis.js'),
  oca: () => import('../../../shared/inventos/juegos/oca.js'),
};
export async function carga(juego: Juego) {
  if (!cargado(juego)) registra(juego, (await CARGA[juego]()).default);
}

// ---------- pensar sin parar la pantalla ----------
let hilo: Worker | null = null;
let turnoHilo = 0;
const esperan = new Map<number, (jugada: string) => void>();
/** La jugada del ente, o '' si el hilo no ha podido. */
function piensaAparte(p: VistaTablero): Promise<string> {
  // con dado se decide al momento
  if (!DE_CUADROS.has(p.juego)) return Promise.resolve('');
  try {
    if (!hilo) {
      hilo = new Worker(new URL('./tablero-piensa.ts', import.meta.url), { type: 'module' });
      hilo.onmessage = ({ data }: MessageEvent<{ n: number; jugada: string }>) => {
        esperan.get(data.n)?.(data.jugada);
        esperan.delete(data.n);
      };
      hilo.onerror = () => {
        for (const f of esperan.values()) f('');
        esperan.clear();
        hilo?.terminate();
        hilo = null;
      };
    }
    const n = ++turnoHilo;
    return new Promise((ok) => {
      esperan.set(n, ok);
      hilo!.postMessage({ n, juego: p.juego, texto: p.texto, nivel: p.nivel });
    });
  } catch {
    return Promise.resolve('');
  }
}

const calma = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
type Ficha = VistaTablero['fichas'][number];
type Jugada = VistaTablero['jugadas'][number];
interface Nodo {
  e: HTMLElement;
  f: Ficha;
  /** dónde descansa (centro, de 0 a 1) */
  x: number;
  y: number;
  dibujo: string;
}
/** Un tramo de camino de una ficha: de cuándo a cuándo y por dónde. */
interface Tramo {
  t0: number;
  t1: number;
  por: [number, number][];
}

export class Tablero {
  readonly el = el('div', 'tab');
  private mensaje = el('strong');
  private detalle = el('span');
  private mesa = el('div', 'tab-mesa');
  private suelo = el('div', 'tab-suelo');
  private capa = el('div', 'tab-fichas');
  private gente = el('div', 'tab-gente');
  private accion = el('div', 'tab-accion');
  private cuadros: HTMLButtonElement[] = [];
  private casas: HTMLElement[] = [];
  private nodos: Nodo[] = [];
  private anims = new Set<Animation>();
  private p: VistaTablero | null = null;
  private elegida: Casilla | null = null;
  /** damas: jugadas que acaban en el mismo sitio por caminos distintos */
  private duda: Jugada[] = [];
  /** ajedrez: el peón que corona, a falta de decir en qué */
  private corona: Jugada[] = [];
  private girado: boolean | null = null;
  private pintado = '';
  private accionHecha = '';
  /** cuándo acaba de moverse todo */
  private listo = 0;
  /** lo que cambia ahora lo ha hecho este móvil */
  private mia = false;
  private espera: { texto: string; t: number } | null = null;

  constructor(private clave: string, private juego: Juego, private toca: Toca, private propia: () => boolean) {
    this.el.dataset.juego = juego;
    const m = el('p', 'tab-mensaje');
    m.setAttribute('role', 'status');
    m.append(this.mensaje, this.detalle);
    this.mesa.setAttribute('role', 'group');
    this.mesa.style.setProperty('--ficha', `${LADO[juego] * 100}%`);
    this.mesa.append(this.suelo, this.capa);
    this.el.append(m, this.mesa, this.gente, this.accion);
    if (DE_CUADROS.has(juego)) {
      for (let i = 0; i < 64; i++) {
        const b = boton('tab-cuadro', '', () => this.tocaCuadro(Number(b.dataset.c)));
        b.tabIndex = i === 56 ? 0 : -1;
        this.cuadros.push(b);
      }
      const rejilla = el('div', 'tab-cuadros');
      rejilla.append(...this.cuadros);
      this.mesa.append(rejilla);
      rejilla.addEventListener('keydown', (ev) => this.flechas(ev));
    } else if (juego === 'parchis') {
      this.casas = [0, 1, 2, 3].map((q) => {
        const e = el('div', 'tab-casa');
        e.dataset.casa = String(q);
        e.append(el('b'), el('span'));
        return e;
      });
      this.mesa.append(...this.casas);
      this.mesa.addEventListener('click', (ev) => this.tocaCerca(ev));
    }
  }

  pon(p: VistaTablero) {
    const antes = this.p;
    const cambia = !antes || antes.texto !== p.texto;
    this.p = p;
    this.el.classList.toggle('falta', !!p.falta);
    pon(this.mensaje, p.mensaje);
    pon(this.detalle, p.detalle);
    this.el.classList.toggle('piensa', p.juegaEnte);
    this.el.classList.toggle('fin', p.fin);
    this.el.classList.toggle('largos', p.jugadores.some((j) => j.nombre.length > 14));
    if (p.falta) return this.accion.replaceChildren();
    if (cambia) {
      this.elegida = null;
      this.duda = this.corona = [];
      if (this.espera) clearTimeout(this.espera.t);
      this.espera = null;
    }
    const girado = DE_CUADROS.has(p.juego) && (this.girado ?? p.abajo === 1);
    const fondoYa = `${p.juego}${girado}`;
    const otroFondo = this.pintado !== fondoYa;
    if (otroFondo) {
      this.pintado = fondoYa;
      this.suelo.innerHTML = fondo(p.juego, girado);
      this.cuadros.forEach((b, i) => (b.dataset.c = String(girado ? 63 - (i ^ 56) : i ^ 56)));
    }
    this.mesa.setAttribute('aria-label', `Tablero de ${p.titulo}`);
    if (cambia || otroFondo) this.mueve(p, !!antes && !otroFondo && !calma());
    this.marcas(p);
    this.personas(p);
    this.pie(p);
    this.turnoEnte(p, cambia, !antes);
  }

  // ---------- las fichas ----------
  private centro(c: Casilla, k = 0, de = 1): [number, number, number] {
    return sitioDe(this.juego, c, k, de, this.pintado.endsWith('true'));
  }

  /** Lleva las fichas de como estaban a como están, por el camino que han hecho. */
  private mueve(p: VistaTablero, anima: boolean) {
    for (const a of [...this.anims]) a.finish();
    const tramos = new Map<Nodo, Tramo[]>();
    const antesDe = new Map(this.nodos.map((n) => [n, [n.x, n.y] as [number, number]]));
    const seVan: { n: Nodo; t: number }[] = [];
    // el dado rueda antes de que se mueva nada
    let t = anima && p.rodado ? 780 : 0;
    const anda = (n: Nodo, por: [number, number][], ms: number, desde = t) => {
      tramos.set(n, [...(tramos.get(n) ?? []), { t0: desde, t1: desde + ms, por }]);
      return desde + ms;
    };
    const fijas = DE_CUADROS.has(p.juego);
    if (anima) for (const paso of p.pasos) {
      const n = this.nodos.find((x) => (fijas ? x.f.c === paso.por[0] : x.f.id === paso.ficha));
      if (!n || n.f.c !== paso.por[0]) continue;
      const largo = paso.por.length - 1;
      const ms = fijas ? 230 * largo : paso.salta ? 480 : paso.vuelve ? 520 : Math.min(1300, Math.max(240, largo * (largo > 8 ? 65 : 150)));
      const de = paso.junto ? t - 230 : t;
      const fin = anda(n, paso.por.map((c, i) => (i ? this.centro(c) : ([n.x, n.y] as [number, number]))).map(([x, y]) => [x, y]), ms, de);
      t = Math.max(t, fin);
      n.f = { ...n.f, c: paso.por.at(-1)! };
      [n.x, n.y] = this.centro(n.f.c);
      for (const c of paso.quita ?? []) {
        const x = this.nodos.find((q) => q !== n && q.f.c === c && q.f.de !== n.f.de);
        if (x) seVan.push({ n: x, t: fin - 60 });
      }
      this.nodos = this.nodos.filter((q) => !seVan.some((s) => s.n === q));
      const come = paso.come;
      if (come !== undefined && come >= 0) {
        const x = this.nodos.find((q) => q.f.id === come);
        const casa = p.fichas.find((f) => f.id === come);
        if (x && casa && casa.c !== x.f.c) {
          t = anda(x, [[x.x, x.y], this.centro(casa.c, (casa.n ?? 1) - 1, 4) as unknown as [number, number]], 420);
          x.f = { ...x.f, c: casa.c };
          [x.x, x.y] = this.centro(casa.c, (casa.n ?? 1) - 1, 4);
        }
      }
    }
    // cada ficha de ahora se queda con su nodo: el suyo, el que ya está ahí o el que más se le parezca
    const libres = new Set(this.nodos);
    const suyo = new Map<Ficha, Nodo>();
    const coge = (casa: (n: Nodo, f: Ficha) => boolean) => {
      for (const f of p.fichas) if (!suyo.has(f)) for (const n of libres) if (casa(n, f)) {
        suyo.set(f, n);
        libres.delete(n);
        break;
      }
    };
    if (fijas) {
      coge((n, f) => n.f.c === f.c && n.f.de === f.de && n.f.que === f.que);
      coge((n, f) => n.f.c === f.c && n.f.de === f.de);
      coge((n, f) => n.f.que === f.que && n.f.de === f.de);
    } else coge((n, f) => n.f.id === f.id);
    for (const n of libres) seVan.push({ n, t: 0 });

    const juntas = new Map<Casilla, Ficha[]>();
    for (const f of p.fichas) juntas.set(f.c, [...(juntas.get(f.c) ?? []), f]);
    const W = this.mesa.clientWidth;
    this.nodos = p.fichas.map((f) => {
      let n = suyo.get(f);
      const nueva = !n;
      if (!n) {
        n = { e: el('div', 'tab-ficha'), f, x: 0, y: 0, dibujo: '' };
        this.capa.append(n.e);
      }
      const aqui = juntas.get(f.c)!;
      const enCasa = typeof f.c === 'string' && f.c[0] === 'h';
      const [x, y, escala] = this.centro(f.c, enCasa ? (f.n ?? 1) - 1 : aqui.indexOf(f), aqui.length);
      const dibujo = `${f.que ?? ''}|${f.de}`;
      if (n.dibujo !== dibujo) {
        n.dibujo = dibujo;
        n.e.innerHTML = dibujaFicha(p.juego, f.que ?? '', f.de, tinta(p.jugadores[f.de].bando), f.n);
      }
      Object.assign(n, { f, x, y });
      n.e.style.left = `${x * 100}%`;
      n.e.style.top = `${y * 100}%`;
      n.e.style.setProperty('--escala', String(escala));
      if (!anima) return n;
      const antes = antesDe.get(n);
      const tr = tramos.get(n) ?? (antes && Math.hypot(antes[0] - x, antes[1] - y) > 0.002 ? [{ t0: t, t1: t + 220, por: [antes, [x, y]] as [number, number][] }] : []);
      if (nueva) this.corre(n.e, [{ opacity: 0 }, { opacity: 1 }], 220, 0);
      if (tr.length) this.viaja(n, tr, W);
      return n;
    });
    for (const { n, t: cuando } of seVan) {
      if (!anima) n.e.remove();
      else this.corre(n.e, [{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.6 }], 200, cuando, () => n.e.remove());
    }
    const total = Math.max(t, ...[...tramos.values()].flat().map((x) => x.t1));
    this.listo = performance.now() + (anima ? total : 0);
  }
  /** Mueve una ficha por sus tramos hasta donde ya está puesta. */
  private viaja(n: Nodo, tramos: Tramo[], W: number) {
    const fin = tramos.at(-1)!.t1;
    const ks: Keyframe[] = [];
    const pon1 = ([x, y]: [number, number], t: number) => ks.push({ translate: `${(x - n.x) * W}px ${(y - n.y) * W}px`, offset: Math.min(1, t / fin), easing: 'ease-in-out' });
    pon1(tramos[0].por[0], 0);
    for (const { t0, t1, por } of tramos) por.forEach((q, i) => pon1(q, t0 + ((t1 - t0) * i) / (por.length - 1)));
    pon1([n.x, n.y], fin);
    n.e.classList.add('va');
    this.corre(n.e, ks, fin, 0, () => n.e.classList.remove('va'));
  }
  private corre(e: HTMLElement, ks: Keyframe[], duration: number, delay: number, alAcabar?: () => void) {
    if (!e.animate || !duration) return alAcabar?.();
    const a = e.animate(ks, { duration, delay, fill: 'backwards' });
    this.anims.add(a);
    a.onfinish = () => {
      this.anims.delete(a);
      alAcabar?.();
    };
    // al adelantar el final (llega otra jugada) hay que recoger ya
    const fin = a.finish.bind(a);
    a.finish = () => {
      fin();
      a.onfinish = null;
      this.anims.delete(a);
      alAcabar?.();
    };
  }

  // ---------- qué se puede tocar ----------
  private get puede() {
    const p = this.p;
    return !!p && !p.fin && !p.juegaEnte && !p.falta;
  }
  private marcas(p: VistaTablero) {
    const de = this.puede ? p.jugadas : [];
    if (this.cuadros.length) {
      const salen = new Set(de.map((j) => j.de));
      const mias = this.duda.length ? this.duda : de.filter((j) => j.de === this.elegida);
      const llega = new Map(mias.map((j) => [j.a, j.come]));
      const pasa = new Set(mias.flatMap((j) => j.pasa ?? []));
      const en = new Map(p.fichas.map((f) => [f.c, f]));
      const obliga = p.juego === 'damas' && !!de[0]?.come;
      for (const b of this.cuadros) {
        const c = Number(b.dataset.c);
        const f = en.get(c);
        const m = [
          p.marca.includes(c) && 'ultima', c === this.elegida && 'elegida', llega.has(c) && (f || llega.get(c) ? 'come' : 'llega'), !llega.has(c) && pasa.has(c) && 'pasa',
          p.aviso === c && 'peligro', obliga && salen.has(c) && 'obliga',
        ].filter(Boolean).join(' ');
        if (b.dataset.marca !== m) b.dataset.marca = m;
        const nombre = `${nombreCuadro(c)}, ${f ? f.nombre : 'vacía'}${llega.has(c) ? ', puede ir aquí' : ''}${c === this.elegida ? ', elegida' : ''}`;
        if (b.getAttribute('aria-label') !== nombre) b.setAttribute('aria-label', nombre);
      }
      return;
    }
    const movibles = new Set(de.map((j) => j.de));
    for (const n of this.nodos) {
      const si = n.f.de === p.turno && movibles.has(n.f.c);
      n.e.classList.toggle('puede', si);
      n.e.classList.toggle('ultima', p.pasos.length > 0 && p.pasos.at(-1)!.ficha === n.f.id);
      n.e.style.color = tinta(p.jugadores[n.f.de].bando);
    }
  }
  private juega(j: Jugada) {
    this.elegida = null;
    this.duda = this.corona = [];
    this.manda({ que: 'juega', valor: j.id });
  }
  private manda(ev: Toque, junto = false): boolean {
    this.mia = true;
    const mal = this.toca(this.clave, { ...ev, sobre: this.p!.texto }, { junto, callado: junto, ...((ev.que === 'tira' || (ev.que === 'ente' && this.p!.tirar)) && { pieza: 'boton-principal' }) });
    this.mia = false;
    return mal === null;
  }
  private tocaCuadro(c: number) {
    const p = this.p;
    if (!p || !this.puede) return;
    this.corona = [];
    const mias = this.duda.length ? this.duda : p.jugadas.filter((j) => j.de === this.elegida);
    const llegan = mias.filter((j) => j.a === c);
    const pasan = mias.filter((j) => j.pasa?.includes(c));
    if (llegan.length && llegan.every((j) => j.corona)) {
      this.corona = [...llegan].sort((x, y) => 'QRBN'.indexOf(x.corona!) - 'QRBN'.indexOf(y.corona!));
    } else if (llegan.length === 1) return this.juega(llegan[0]);
    else if (llegan.length > 1 && !this.duda.length) this.duda = llegan;
    else if (pasan.length === 1) return this.juega(pasan[0]);
    else if (pasan.length) this.duda = pasan;
    else {
      this.duda = [];
      const suya = p.fichas.find((f) => f.c === c && f.de === p.turno);
      const mueve = p.jugadas.some((j) => j.de === c);
      this.elegida = mueve && this.elegida !== c ? c : null;
      if (suya && !mueve) pon(this.detalle, p.juego === 'damas' && p.jugadas[0]?.come ? 'Es obligatorio comer: mueve una de las marcadas' : p.aviso !== -1 ? 'Hay que salir del jaque' : 'Esa ahora no puede mover');
    }
    if (this.duda.length) pon(this.detalle, 'Hay dos caminos: toca por dónde pasa');
    this.marcas(p);
    this.pie(p);
  }
  /** En el parchís las fichas son pequeñas: vale tocar cerca. */
  private tocaCerca(ev: MouseEvent) {
    const p = this.p;
    if (!p || !this.puede || !p.jugadas.length) return;
    const r = this.mesa.getBoundingClientRect();
    const [x, y] = [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height];
    const cerca = this.nodos.filter((n) => n.f.de === p.turno && p.jugadas.some((j) => j.de === n.f.c)).map((n) => ({ n, d: Math.hypot(n.x - x, n.y - y) })).sort((a, b) => a.d - b.d)[0];
    if (cerca && cerca.d < 0.13) this.juega(p.jugadas.find((j) => j.de === cerca.n.f.c)!);
  }
  private flechas(ev: KeyboardEvent) {
    const i = this.cuadros.indexOf(document.activeElement as HTMLButtonElement);
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -8, ArrowDown: 8 }[ev.key];
    if (i < 0 || !d) return;
    ev.preventDefault();
    const k = i + d;
    if (k < 0 || k > 63 || (Math.abs(d) === 1 && k >> 3 !== i >> 3)) return;
    this.cuadros[i].tabIndex = -1;
    this.cuadros[k].tabIndex = 0;
    this.cuadros[k].focus();
  }

  // ---------- quién juega y lo que se pulsa ----------
  private personas(p: VistaTablero) {
    const pinta = (e: HTMLElement, j: VistaTablero['jugadores'][number], i: number) => {
      e.style.setProperty('--bando', tinta(j.bando));
      e.classList.toggle('toca', !p.fin && p.turno === i);
      pon(e.children[0], j.nombre);
      pon(e.children[1], [j.nota, j.ganadas ? `${j.ganadas} ${j.ganadas === 1 ? 'ganada' : 'ganadas'}` : ''].filter(Boolean).join(' · '));
    };
    if (this.casas.length) {
      this.casas.forEach((e, q) => {
        const i = p.jugadores.findIndex((j) => j.bando === ['amarillo', 'azul', 'rojo', 'verde'][q]);
        e.hidden = i < 0;
        if (i >= 0) pinta(e, p.jugadores[i], i);
      });
      return;
    }
    while (this.gente.children.length > p.jugadores.length) this.gente.lastElementChild!.remove();
    p.jugadores.forEach((j, i) => {
      let e = this.gente.children[i] as HTMLElement | undefined;
      if (!e) {
        e = el('div');
        e.append(el('b'), el('span'));
        this.gente.append(e);
      }
      pinta(e, j, i);
    });
  }
  private pie(p: VistaTablero) {
    const dado = !DE_CUADROS.has(p.juego);
    type B = { t: string; e: string; f: () => void; punto?: string };
    let bs: B[] = [];
    if (p.fin) bs = [{ t: 'Otra partida', e: 'principal', f: () => this.manda({ que: 'otra' }) }];
    else if (this.corona.length) bs = this.corona.map((j) => ({ t: ({ Q: 'Dama', R: 'Torre', B: 'Alfil', N: 'Caballo' } as Record<string, string>)[j.corona!], e: 'normal', f: () => this.juega(j) }));
    else if (p.juegaEnte) bs = [];
    else if (p.tirar) bs = [{ t: 'Tirar', e: 'principal', f: () => this.manda({ que: 'tira' }) }];
    else if (dado) bs = p.jugadas.map((j) => ({ t: j.nombre.replace(/^ficha (\d): /, '$1 · '), e: 'normal', f: () => this.juega(j) }));
    else if (p.jugadores.every((j) => !j.ente)) bs = [{ t: 'Girar el tablero', e: 'suave', f: () => this.gira() }];
    this.accion.hidden = !dado && !bs.length;
    const firma = bs.map((b) => b.t + b.e).join('|');
    if (firma === this.accionHecha) {
      [...this.accion.children].forEach((x, i) => ((x as HTMLButtonElement).onclick = bs[i].f));
      return;
    }
    this.accionHecha = firma;
    this.accion.replaceChildren(...bs.map((b) => {
      const x = boton('inv-boton', b.t, () => undefined);
      x.onclick = b.f;
      x.dataset.estilo = b.e;
      return x;
    }));
  }
  private gira() {
    this.girado = !(this.girado ?? this.p!.abajo === 1);
    this.pon(this.p!);
  }

  /** Si le toca al ente, juega en este móvil: enseguida si lo último se ha hecho aquí; si no, solo si nadie más lo hace. */
  private turnoEnte(p: VistaTablero, cambia: boolean, primera: boolean) {
    if (!p.juegaEnte || this.espera?.texto === p.texto) return;
    const aqui = cambia && (this.mia || this.propia());
    const pausa = aqui ? Math.max(this.listo - performance.now() + 260, 450) : primera && !p.texto ? 1100 : 3000 + Math.random() * 1500;
    const pensada = aqui ? piensaAparte(p) : null;
    const t = window.setTimeout(() => {
      void (pensada ?? piensaAparte(p)).then((jugada) => {
        const ahora = this.p;
        if (this.espera?.t !== t) return;
        this.espera = null;
        // guardada, tapada o cambiada: ya jugará cuando se vuelva a ver
        if (!ahora?.juegaEnte || ahora.texto !== p.texto || !this.el.isConnected || !this.el.offsetParent || document.hidden) return;
        this.manda({ que: 'ente', valor: jugada }, true);
      });
    }, pausa);
    this.espera = { texto: p.texto, t };
  }
}
