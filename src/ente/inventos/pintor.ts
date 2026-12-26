// Pinta la pantalla de una herramienta (la `vista` del motor) y la va actualizando sin rehacerla: cada
// pieza se queda con su nodo mientras siga ahí, así no se pierde el foco, el cursor, lo que se está
// escribiendo, la pestaña elegida ni el scroll. Todo el texto entra con textContent.
import type { OpcionVista, Pieza, Tono, Toque, Valor } from '../../../shared/inventos/motor.js';
import { grafico } from './graficos';
import type { Tablero } from './tablero';

export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
export function boton(cls: string, texto: string, fn: () => void) {
  const b = el('button', cls, texto);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
}
/** Solo escribe si cambia: no interrumpe al lector de pantalla ni repinta de más. */
export const pon = (e: Element, t: string) => {
  if (e.textContent !== t) e.textContent = t;
};
const atr = (e: Element, k: string, v: string | null) => {
  if (v === null) e.removeAttribute(k);
  else if (e.getAttribute(k) !== v) e.setAttribute(k, v);
};
const tono = (e: HTMLElement, t: Tono) => {
  if (e.dataset.tono !== t) e.dataset.tono = t;
};
const igual = (a: unknown, b: unknown) => a === b || JSON.stringify(a) === JSON.stringify(b);
const conComa = (v: Valor) => (typeof v === 'number' ? String(v).replace('.', ',') : v === null ? '' : String(v));

type P<T extends Pieza['tipo']> = Extract<Pieza, { tipo: T }>;
/** Resultado de tocar algo: el motivo si no se ha podido. */
export type Toca = (clave: string, ev: Toque, opciones?: { seguido?: boolean; callado?: boolean; pieza?: string; junto?: boolean }) => string | null;

interface Nodo {
  el: HTMLElement;
  tipo: string;
  pon: (p: Pieza) => void;
}

let n = 0;
const nuevoId = () => `inv-${++n}`;

export class Pintor {
  private nodos = new Map<string, Nodo>();
  private vistos = new Set<string>();
  /** pestaña elegida en cada grupo */
  private pestanas = new Map<string, number>();

  constructor(
    private raiz: HTMLElement,
    private toca: Toca,
    /** ha llegado algo que se cargaba aparte: hay que volver a calcular la vista */
    private repinta: () => void = () => undefined,
  ) {}
  /** lo que se va a pintar lo ha hecho esta persona por voz: si le toca al ente, juega aquí */
  propia = false;

  pinta(piezas: Pieza[]) {
    this.vistos.clear();
    this.hijos(this.raiz, piezas);
    for (const [k, v] of this.nodos)
      if (!this.vistos.has(k)) {
        v.el.remove();
        this.nodos.delete(k);
      }
    // el botón principal de la pantalla se queda siempre a mano, aunque haya que bajar para llegar a él
    const fija = piezas.find((p) => esPrincipal(p) || (p.tipo === 'fila' && p.piezas.some(esPrincipal)));
    for (const h of this.raiz.children) h.classList.toggle('inv-fija', h === (fija && this.nodos.get(fija.clave)?.el));
  }

  /** Se nota, sin molestar, lo que ha cambiado otra persona. `antes`: lo que había pintado. */
  ajeno(antes: Pieza[], ahora: Pieza[]) {
    const hojas = (ps: Pieza[]): Pieza[] => ps.flatMap((p) => ('piezas' in p ? hojas(p.piezas) : p.tipo === 'repite' ? p.grupos.flatMap((g) => hojas(g.piezas)) : p.tipo === 'pestanas' ? p.pestanas.flatMap((s) => hojas(s.piezas)) : [p]));
    const viejas = new Map(hojas(antes).map((p) => [p.clave, p]));
    for (const p of hojas(ahora)) {
      const v = viejas.get(p.clave);
      const nodo = this.nodos.get(p.clave)?.el;
      if (!nodo || (v && igual(v, p)) || p.tipo === 'separador' || p.tipo === 'crono' || p.tipo === 'boton') continue;
      // de una lista o un tablero, solo lo que haya cambiado dentro
      const [filas, eran, sitios] = p.tipo === 'lista' ? [p.filas, v?.tipo === 'lista' ? v.filas : [], nodo.querySelectorAll('li')] : p.tipo === 'rejilla' ? [p.casillas, v?.tipo === 'rejilla' ? v.casillas : [], nodo.querySelectorAll('button')] : [null, null, null];
      if (!filas) destello(nodo);
      else {
        const sin = p.tipo === 'lista'; // en una lista, bajar un puesto no es cambiar
        const habia = new Set(eran.map((f) => JSON.stringify(sin ? { ...f, i: 0 } : f)));
        filas.forEach((f, i) => sitios[i] && !habia.has(JSON.stringify(sin ? { ...f, i: 0 } : f)) && destello(sitios[i] as HTMLElement));
      }
    }
  }

  vacia() {
    this.nodos.clear();
    this.pestanas.clear();
    this.raiz.replaceChildren();
  }

  /** Pone estas piezas dentro de `caja`, en orden, tocando solo lo que haga falta. */
  private hijos(caja: HTMLElement, piezas: Pieza[]) {
    let sitio: ChildNode | null = caja.firstChild;
    for (const p of piezas) {
      let nodo = this.nodos.get(p.clave);
      if (nodo && nodo.tipo !== firma(p)) {
        if (nodo.el === sitio) sitio = sitio.nextSibling;
        nodo.el.remove();
        nodo = undefined;
      }
      if (!nodo) {
        nodo = this.crea(p);
        this.nodos.set(p.clave, nodo);
      }
      this.vistos.add(p.clave);
      if (nodo.el === sitio) sitio = sitio.nextSibling;
      else caja.insertBefore(nodo.el, sitio);
      nodo.pon(p);
    }
  }

  private crea(p: Pieza): Nodo {
    const hecho = this.fabrica(p);
    hecho.el.classList.add('inv-pieza', `inv-${p.tipo}`);
    return { ...hecho, tipo: firma(p) };
  }

  private fabrica(p: Pieza): { el: HTMLElement; pon: (p: Pieza) => void } {
    const f = <T extends Pieza['tipo']>(e: HTMLElement, fn: (p: P<T>) => void) => ({ el: e, pon: fn as (p: Pieza) => void });
    switch (p.tipo) {
      case 'texto': {
        const e = p.estilo === 'titulo' ? el('h3') : el('p');
        return f<'texto'>(e, (q) => {
          e.dataset.estilo = q.estilo;
          tono(e, q.tono);
          pon(e, q.texto);
          e.hidden = !q.texto;
        });
      }
      case 'cifra': {
        const e = el('div');
        const [et, v, d] = [el('span', 'inv-etiqueta'), el('strong', 'inv-valor'), el('span', 'inv-detalle')];
        e.append(et, v, d);
        return f<'cifra'>(e, (q) => {
          pon(et, q.etiqueta);
          if (v.textContent && v.textContent !== q.valor) destella(v);
          pon(v, q.valor || '—');
          pon(d, q.detalle);
          e.style.setProperty('--letras', String(Math.max(2, q.valor.length)));
          tono(e, q.tono);
        });
      }
      case 'boton': {
        const e = boton('', '', () => this.toca(p.clave, { que: 'pulsa' }, { pieza: `boton-${e.dataset.estilo}` }));
        return f<'boton'>(e, (q) => {
          pon(e, q.texto);
          e.dataset.estilo = q.estilo;
          tono(e, q.tono);
          e.disabled = !q.activo;
        });
      }
      case 'contador':
        return this.contador(p.clave);
      case 'campo':
        return this.campo(p);
      case 'opciones': {
        const e = el('div');
        const et = el('span', 'inv-etiqueta');
        et.id = nuevoId();
        const op = new Opciones((v) => void this.toca(p.clave, { que: 'pon', valor: v }));
        e.append(et, op.el);
        return f<'opciones'>(e, (q) => {
          pon(et, q.etiqueta);
          op.pinta(q.opciones, q.varias, q.etiqueta ? et.id : '');
        });
      }
      case 'interruptor': {
        const { el: e, pon: ponlo } = interruptor((v) => void this.toca(p.clave, { que: 'pon', valor: v }));
        return f<'interruptor'>(e, (q) => ponlo(q.etiqueta, q.valor));
      }
      case 'deslizador':
        return this.deslizador(p.clave);
      case 'lista':
        return this.lista(p.clave);
      case 'tabla':
        return this.tabla(p.clave);
      case 'formulario':
        return this.formulario(p);
      case 'grafico':
        return grafico(p.forma) as { el: HTMLElement; pon: (p: Pieza) => void };
      case 'progreso': {
        const e = el('div');
        const cab = el('div', 'inv-entre');
        const [et, v, riel, barra] = [el('span', 'inv-etiqueta'), el('span', 'inv-pct'), el('div', 'inv-riel'), el('i')];
        cab.append(et, v);
        riel.append(barra);
        riel.setAttribute('role', 'progressbar');
        riel.setAttribute('aria-valuemin', '0');
        riel.setAttribute('aria-valuemax', '100');
        e.append(cab, riel);
        return f<'progreso'>(e, (q) => {
          const pct = Math.round(q.parte * 100);
          pon(et, q.etiqueta);
          pon(v, `${pct} %`);
          atr(riel, 'aria-valuenow', String(pct));
          atr(riel, 'aria-label', q.etiqueta || 'Progreso');
          barra.style.transform = `scaleX(${q.parte})`;
          tono(e, q.tono);
        });
      }
      case 'crono':
        return this.crono(p.clave);
      case 'rejilla':
        return this.rejilla(p.clave);
      case 'tablero':
        return this.tablero(p);
      case 'fila': {
        const e = el('div');
        return f<'fila'>(e, (q) => {
          e.style.setProperty('--n', String(q.piezas.length));
          this.hijos(e, q.piezas);
        });
      }
      case 'grupo': {
        const e = el('section');
        const [h, dentro] = [el('h3', 'inv-titulo'), el('div', 'inv-columna')];
        h.id = nuevoId();
        e.append(h, dentro);
        return f<'grupo'>(e, (q) => {
          pon(h, q.titulo);
          h.hidden = !q.titulo;
          atr(e, 'aria-labelledby', q.titulo ? h.id : null);
          this.hijos(dentro, q.piezas);
        });
      }
      case 'repite': {
        const e = el('div');
        const vacia = el('p', 'inv-vacia');
        const cajas: HTMLElement[] = [];
        e.append(vacia);
        return f<'repite'>(e, (q) => {
          pon(vacia, q.vacia);
          vacia.hidden = q.grupos.length > 0 || !q.vacia;
          while (cajas.length > q.grupos.length) cajas.pop()!.remove();
          q.grupos.forEach((g, i) => {
            if (!cajas[i]) {
              cajas[i] = el('div', 'inv-columna inv-de-lista');
              e.append(cajas[i]);
            }
            this.hijos(cajas[i], g.piezas);
          });
        });
      }
      case 'pestanas':
        return this.hazPestanas(p.clave);
      default:
        return f<'separador'>(el('hr'), () => undefined);
    }
  }

  // ---------- piezas con más de una parte ----------

  private contador(clave: string) {
    const e = el('div');
    const et = el('span', 'inv-etiqueta');
    const mandos = el('div', 'inv-mandos');
    const v = el('output', 'inv-valor');
    // mantener pulsado sigue sumando, más deprisa cuanto más se aguanta
    const paso = (que: 'mas' | 'menos', signo: string) => {
      let t = 0;
      let veces = 0;
      const b = boton('inv-redondo', signo, () => {
        if (veces) return void (veces = 0); // ya ha sumado mientras se aguantaba
        this.toca(clave, { que });
      });
      const para = () => clearTimeout(t);
      const otra = () => {
        if (b.disabled || !b.isConnected || this.toca(clave, { que }, { seguido: true })) return;
        veces++;
        t = window.setTimeout(otra, veces > 12 ? 50 : 120);
      };
      b.addEventListener('pointerdown', () => {
        veces = 0;
        t = window.setTimeout(otra, 480);
      });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave'] as const) b.addEventListener(ev, para);
      b.addEventListener('contextmenu', (ev) => ev.preventDefault());
      return b;
    };
    const [menos, mas] = [paso('menos', '−'), paso('mas', '+')];
    mandos.append(menos, v, mas);
    e.append(et, mandos);
    return {
      el: e,
      pon: ((q: P<'contador'>) => {
        pon(et, q.etiqueta);
        pon(v, q.texto);
        v.style.setProperty('--letras', String(Math.max(2, q.texto.length)));
        menos.disabled = !q.puedeMenos;
        mas.disabled = !q.puedeMas;
        atr(menos, 'aria-label', `Quitar${q.etiqueta ? ` en ${q.etiqueta}` : ''}`);
        atr(mas, 'aria-label', `Sumar${q.etiqueta ? ` en ${q.etiqueta}` : ''}`);
      }) as (p: Pieza) => void,
    };
  }

  private campo(p: P<'campo'>) {
    const e = el('label');
    const et = el('span', 'inv-etiqueta', p.etiqueta);
    const error = el('span', 'inv-error');
    error.setAttribute('role', 'alert');
    const c = entrada(p.tipoCampo);
    let suyo: string | null = null; // lo último que se ha escrito aquí
    const manda = () => {
      suyo = c.value;
      if (c.tagName === 'TEXTAREA') crece(c);
      const mal = this.toca(p.clave, { que: 'pon', valor: c.value }, { seguido: true, callado: true });
      if (!mal) pon(error, '');
      return mal;
    };
    c.addEventListener('input', manda);
    c.addEventListener('blur', () => {
      if (suyo !== null) pon(error, manda() ?? '');
      suyo = null;
    });
    c.addEventListener('keydown', (ev) => {
      if ((ev as KeyboardEvent).key === 'Enter' && !(ev as KeyboardEvent).isComposing && c.tagName !== 'TEXTAREA') c.blur();
    });
    e.append(et, c, error);
    let antes: Valor | undefined;
    return {
      el: e,
      pon: ((q: P<'campo'>) => {
        pon(et, q.etiqueta);
        c.placeholder = q.pista;
        if (!q.etiqueta) atr(c, 'aria-label', q.pista || 'Dato');
        const cambia = antes === undefined || !igual(antes, q.valor);
        antes = q.valor;
        // mientras se escribe, lo escrito manda; solo se pisa si la herramienta lo ha cambiado por su cuenta
        if (document.activeElement === c && suyo !== null && (!cambia || conComa(q.valor) === suyo || (q.tipoCampo === 'numero' && Number(suyo.replace(/\./g, '').replace(',', '.')) === q.valor))) return;
        if (cambia || document.activeElement !== c) {
          const t = conComa(q.valor);
          if (c.value !== t) c.value = t;
          if (c.tagName === 'TEXTAREA') requestAnimationFrame(() => crece(c));
        }
      }) as (p: Pieza) => void,
    };
  }

  private deslizador(clave: string) {
    const e = el('label');
    const cab = el('span', 'inv-entre');
    const [et, v] = [el('span', 'inv-etiqueta'), el('span', 'inv-valor')];
    cab.append(et, v);
    const r = el('input');
    r.type = 'range';
    r.addEventListener('input', () => this.toca(clave, { que: 'pon', valor: Number(r.value) }, { seguido: true }));
    e.append(cab, r);
    return {
      el: e,
      pon: ((q: P<'deslizador'>) => {
        pon(et, q.etiqueta);
        pon(v, q.texto);
        for (const [k, x] of [['min', q.min], ['max', q.max], ['step', q.paso]] as const) if (r[k] !== String(x)) r[k] = String(x);
        if (Number(r.value) !== q.valor) r.value = String(q.valor);
        r.style.setProperty('--parte', String(q.max > q.min ? (q.valor - q.min) / (q.max - q.min) : 0));
        atr(r, 'aria-valuetext', q.texto);
      }) as (p: Pieza) => void,
    };
  }

  private lista(clave: string) {
    const e = el('div');
    const vacia = el('p', 'inv-vacia');
    const ul = el('ul');
    e.append(vacia, ul);
    interface Fila {
      li: HTMLElement;
      marca: HTMLButtonElement | null;
      cuerpo: HTMLElement;
      texto: HTMLElement;
      detalle: HTMLElement;
      derecha: HTMLElement;
      quita: HTMLButtonElement | null;
    }
    const filas: Fila[] = [];
    let antes: string[] | null = null;
    const hazla = (i: number, q: P<'lista'>): Fila => {
      const li = el('li');
      const marca = q.marcable ? boton('inv-marca', '', () => this.toca(clave, { que: 'marca', i })) : null;
      marca?.setAttribute('role', 'checkbox');
      // si solo se puede marcar, vale tocar en cualquier parte de la fila
      const cuerpo = q.tocable ? boton('inv-fila-cuerpo', '', () => this.toca(clave, { que: 'toca', i })) : el('div', 'inv-fila-cuerpo');
      if (!q.tocable && marca) cuerpo.addEventListener('click', () => marca.click());
      const caja = el('span', 'inv-fila-textos');
      const [texto, detalle, derecha] = [el('span', 'inv-fila-texto'), el('span', 'inv-detalle'), el('span', 'inv-derecha')];
      caja.append(texto, detalle);
      cuerpo.append(caja, derecha);
      const quita = q.quitar ? boton('inv-quita', '', () => this.toca(clave, { que: 'quita', i })) : null;
      if (quita) quita.append(aspa());
      li.append(...[marca, cuerpo, quita].filter((x) => x !== null));
      return { li, marca, cuerpo, texto, detalle, derecha, quita };
    };
    return {
      el: e,
      pon: ((q: P<'lista'>) => {
        pon(vacia, q.vacia);
        vacia.hidden = q.filas.length > 0;
        ul.hidden = !q.filas.length;
        while (filas.length > q.filas.length) filas.pop()!.li.remove();
        const ahora = q.filas.map((f) => f.texto + f.detalle);
        // la fila que acaba de entrar se nota
        const nueva = antes && ahora.length === antes.length + 1 ? ahora.findIndex((t, i) => t !== antes![i]) : -1;
        antes = ahora;
        const faltan = document.createDocumentFragment();
        q.filas.forEach((f, i) => {
          if (!filas[i]) {
            filas[i] = hazla(f.i, q);
            faltan.append(filas[i].li);
          }
          const x = filas[i];
          pon(x.texto, f.texto);
          pon(x.detalle, f.detalle);
          pon(x.derecha, f.derecha);
          x.li.classList.toggle('marcada', f.marcada);
          tono(x.li, f.tono);
          if (x.marca) {
            atr(x.marca, 'aria-checked', String(f.marcada));
            atr(x.marca, 'aria-label', f.texto);
          }
          if (x.quita) atr(x.quita, 'aria-label', `Quitar ${f.texto}`);
          if (i === nueva) entra(x.li);
        });
        ul.append(faltan);
      }) as (p: Pieza) => void,
    };
  }

  private tabla(clave: string) {
    const e = el('div');
    const vacia = el('p', 'inv-vacia');
    const caja = el('div', 'inv-tabla-caja');
    const t = el('table');
    const [th, tb] = [el('thead'), el('tbody')];
    const cab = el('tr');
    th.append(cab);
    t.append(th, tb);
    caja.append(t);
    e.append(vacia, caja);
    const filas: HTMLTableRowElement[] = [];
    return {
      el: e,
      pon: ((q: P<'tabla'>) => {
        pon(vacia, q.vacia);
        vacia.hidden = q.filas.length > 0;
        caja.hidden = !q.filas.length;
        while (cab.children.length < q.columnas.length) cab.append(el('th'));
        // las columnas de números, a la derecha para que se comparen
        const num = q.columnas.map((_, c) => c > 0 && q.filas.length > 0 && q.filas.every((f) => /^[-+−]?[\d.,:]+\s?[€%\w]{0,3}$|^—?$/.test(f.celdas[c] ?? '')));
        q.columnas.forEach((c, i) => {
          pon(cab.children[i], c);
          cab.children[i].classList.toggle('num', num[i]);
        });
        th.hidden = q.columnas.every((c) => !c);
        while (filas.length > q.filas.length) filas.pop()!.remove();
        q.filas.forEach((f, i) => {
          if (!filas[i]) {
            const tr = (filas[i] = el('tr'));
            if (q.tocable) {
              tr.tabIndex = 0;
              tr.setAttribute('role', 'button');
              const va = () => this.toca(clave, { que: 'toca', i: f.i });
              tr.addEventListener('click', va);
              tr.addEventListener('keydown', (ev) => {
                if (ev.key !== 'Enter' && ev.key !== ' ') return;
                ev.preventDefault();
                va();
              });
            }
            tb.append(tr);
          }
          const tr = filas[i];
          while (tr.children.length < q.columnas.length) tr.append(el('td'));
          f.celdas.forEach((c, k) => {
            pon(tr.children[k], c);
            tr.children[k].classList.toggle('num', num[k]);
          });
        });
      }) as (p: Pieza) => void,
    };
  }

  private formulario(p: P<'formulario'>) {
    const e = el('form');
    e.noValidate = true;
    const caja = el('div', 'inv-campos');
    const error = el('p', 'inv-error');
    error.id = nuevoId();
    error.setAttribute('role', 'alert');
    const manda = el('button', '');
    manda.type = 'submit';
    manda.dataset.estilo = 'principal';
    manda.classList.add('inv-boton');
    e.append(caja, error, manda);
    interface Campo {
      caja: HTMLElement;
      foco: () => HTMLElement | null;
      lee: () => Valor;
      pon: (v: Valor) => void;
      opciones?: (o: OpcionVista[]) => void;
      inicial: Valor;
      tocado: boolean;
      obligatorio: boolean;
    }
    const campos = new Map<string, Campo>();
    const hazlo = (c: P<'formulario'>['campos'][number]): Campo => {
      const base = { inicial: c.inicial, tocado: false, obligatorio: c.obligatorio };
      const toca = () => {
        campos.get(c.id)!.tocado = true;
        pon(error, '');
        campos.get(c.id)!.caja.removeAttribute('data-mal');
        campos.get(c.id)!.foco()?.removeAttribute('aria-invalid');
      };
      if (c.tipo === 'opciones') {
        const g = el('div', 'inv-c inv-c-ancho');
        const et = el('span', 'inv-etiqueta', c.etiqueta);
        et.id = nuevoId();
        let lista = c.opciones ?? [];
        let v: Valor = null;
        const op = new Opciones((x) => {
          v = igual(v, x) && !c.obligatorio ? null : x;
          toca();
          pinta();
        });
        const pinta = () => op.pinta(lista.map((o) => ({ ...o, elegida: v !== null && igual(o.valor, v) })), false, et.id);
        g.append(et, op.el);
        return {
          ...base, caja: g, foco: () => g.querySelector('button, select'), lee: () => v,
          pon: (x) => {
            v = x === '' ? null : x;
            pinta();
          },
          opciones: (o) => {
            lista = o;
            if (v !== null && !o.some((q) => igual(q.valor, v))) v = null;
            pinta();
          },
        };
      }
      if (c.tipo === 'interruptor') {
        let v = false;
        const s = interruptor((x) => {
          v = x;
          toca();
          s.pon(c.etiqueta, v);
        });
        s.el.classList.add('inv-c', 'inv-c-ancho', 'inv-interruptor');
        return { ...base, caja: s.el, foco: () => s.el, lee: () => v, pon: (x) => s.pon(c.etiqueta, (v = !!x)) };
      }
      const l = el('label', `inv-c inv-c-${c.tipo}`);
      const i = entrada(c.tipo);
      i.placeholder = c.pista;
      i.enterKeyHint = 'done';
      i.addEventListener('input', () => {
        toca();
        if (i.tagName === 'TEXTAREA') crece(i);
      });
      l.append(el('span', 'inv-etiqueta', c.etiqueta), i);
      return { ...base, caja: l, foco: () => i, lee: () => i.value, pon: (x) => (i.value = conComa(x)) };
    };
    e.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const valores = Object.fromEntries([...campos].map(([id, c]) => [id, c.lee()]));
      const escribiendo = e.contains(document.activeElement) && !!document.activeElement?.matches('input, textarea');
      const mal = this.toca(p.clave, { que: 'envia', valores }, { callado: true });
      if (mal) {
        pon(error, mal);
        const culpable = [...campos.values()].find((c) => c.obligatorio && (c.lee() === null || c.lee() === '')) ?? [...campos.values()].find((c) => mal.startsWith(`${c.caja.querySelector('.inv-etiqueta')?.textContent}:`));
        culpable?.caja.setAttribute('data-mal', '');
        const donde = culpable?.foco();
        if (donde?.matches('input, textarea, select')) donde.setAttribute('aria-invalid', 'true');
        donde?.focus();
        return;
      }
      pon(error, '');
      for (const c of campos.values()) {
        c.tocado = false;
        c.pon(c.inicial);
      }
      // si se estaba escribiendo, se puede apuntar lo siguiente sin volver a tocar
      if (escribiendo) [...campos.values()].find((c) => c.foco()?.matches('input, textarea'))?.foco()?.focus();
    });
    return {
      el: e,
      pon: ((q: P<'formulario'>) => {
        pon(manda, q.boton);
        const sextos = reparto(q.campos);
        for (const c of q.campos) {
          let x = campos.get(c.id);
          if (!x) {
            x = hazlo(c);
            campos.set(c.id, x);
            caja.append(x.caja);
            x.caja.style.gridColumn = `span ${sextos[q.campos.indexOf(c)]}`;
            x.opciones?.(c.opciones ?? []);
            x.pon(c.inicial);
          } else if (c.opciones) x.opciones?.(c.opciones);
          // el valor de partida puede cambiar (la fecha de hoy…): solo se pone si no se ha tocado
          if (!igual(x.inicial, c.inicial)) {
            x.inicial = c.inicial;
            if (!x.tocado) x.pon(c.inicial);
          }
        }
      }) as (p: Pieza) => void,
    };
  }

  private crono(clave: string) {
    const e = el('div');
    const et = el('span', 'inv-etiqueta');
    const t = el('time', 'inv-valor');
    t.setAttribute('role', 'timer');
    const riel = el('div', 'inv-riel');
    const barra = el('i');
    riel.append(barra);
    const mandos = el('div', 'inv-crono-mandos');
    const va = boton('inv-boton', '', () => this.toca(clave, { que: 'alterna' }));
    const cero = boton('inv-boton', 'Reiniciar', () => this.toca(clave, { que: 'reinicia' }));
    cero.dataset.estilo = 'suave';
    mandos.append(va, cero);
    e.append(et, t, riel, mandos);
    return {
      el: e,
      pon: ((q: P<'crono'>) => {
        pon(et, q.etiqueta);
        pon(t, q.texto);
        t.style.setProperty('--letras', String(q.texto.length));
        atr(t, 'aria-label', `${q.etiqueta || 'Tiempo'}: ${q.texto}`);
        e.classList.toggle('en-marcha', q.enMarcha);
        e.classList.toggle('terminado', q.terminado);
        riel.hidden = !q.total;
        if (q.total) barra.style.transform = `scaleX(${Math.max(0, Math.min(1, q.segundos / q.total))})`;
        mandos.hidden = !q.botones;
        const limpio = q.total === null ? q.segundos === 0 : q.segundos >= q.total;
        pon(va, q.enMarcha ? 'Parar' : q.terminado ? 'Otra vez' : limpio ? 'Empezar' : 'Seguir');
        va.dataset.estilo = q.enMarcha ? 'normal' : 'principal';
        va.disabled = q.total === 0;
        cero.disabled = limpio && !q.enMarcha;
      }) as (p: Pieza) => void,
    };
  }

  private rejilla(clave: string) {
    const e = el('div');
    const g = el('div', 'inv-casillas');
    e.append(g);
    const casillas: HTMLElement[] = [];
    return {
      el: e,
      pon: ((q: P<'rejilla'>) => {
        const largo = Math.max(1, ...q.casillas.map((c) => Math.max(...c.texto.split(/\s+/).map((t) => [...t].length))));
        const total = Math.max(1, ...q.casillas.map((c) => [...c.texto].length));
        g.style.setProperty('--col', String(q.columnas));
        g.style.setProperty('--filas', String(Math.ceil(q.casillas.length / q.columnas)));
        // tamaño de letra: que quepa la palabra más larga y, si hay frases, varias líneas
        g.style.setProperty('--letras', String(Math.max(largo * 0.62, Math.sqrt(total) * 0.95, 1.7)));
        g.classList.toggle('tocable', q.tocable);
        // respuestas, cartas… con palabras: casillas anchas en vez de cuadradas
        g.classList.toggle('anchas', q.columnas <= 3 && largo > 3);
        while (casillas.length > q.casillas.length) casillas.pop()!.remove();
        q.casillas.forEach((c, i) => {
          if (!casillas[i]) {
            casillas[i] = q.tocable ? boton('inv-casilla', '', () => this.toca(clave, { que: 'toca', i: c.i })) : el('div', 'inv-casilla');
            g.append(casillas[i]);
          }
          const x = casillas[i];
          if (x.textContent !== c.texto) {
            if (x.dataset.puesta) entra(x);
            x.textContent = c.texto;
          }
          x.dataset.puesta = '1';
          tono(x, c.tono);
          x.classList.toggle('activa', c.activa && q.tocable);
          x.classList.toggle('llena', !!c.texto);
          if (q.tocable) {
            atr(x, 'aria-disabled', c.activa ? null : 'true');
            atr(x, 'aria-label', c.texto ? `Casilla ${i + 1}: ${c.texto}` : `Casilla ${i + 1}, vacía`);
          }
        });
      }) as (p: Pieza) => void,
    };
  }

  /** Los juegos se cargan aparte, al abrir uno: a las demás herramientas no les cuestan nada. */
  private tablero(p: P<'tablero'>) {
    const e = el('div');
    let t: Tablero | null = null;
    const carga = () => {
      e.replaceChildren(el('p', 'inv-vacia', 'Preparando el tablero…'));
      import('./tablero').then(async (m) => {
        await m.carga(p.juego);
        t = new m.Tablero(p.clave, p.juego, this.toca, () => this.propia);
        e.replaceChildren(t.el);
        this.repinta();
      }).catch(() => e.replaceChildren(el('p', 'inv-vacia', 'No he podido traer el tablero'), boton('inv-boton', 'Probar otra vez', carga)));
    };
    carga();
    return { el: e, pon: ((q: P<'tablero'>) => q.listo && t?.pon(q)) as (p: Pieza) => void };
  }

  private hazPestanas(clave: string) {
    const e = el('div');
    const lista = el('div', 'inv-pestanas-lista');
    lista.setAttribute('role', 'tablist');
    e.append(lista);
    const tabs: { b: HTMLButtonElement; caja: HTMLElement }[] = [];
    const elige = (i: number, foco = false) => {
      this.pestanas.set(clave, i);
      tabs.forEach(({ b, caja }, k) => {
        atr(b, 'aria-selected', String(k === i));
        b.tabIndex = k === i ? 0 : -1;
        caja.hidden = k !== i;
      });
      if (foco) tabs[i]?.b.focus();
    };
    lista.addEventListener('keydown', (ev) => {
      const paso = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0;
      if (!paso) return;
      ev.preventDefault();
      elige(((this.pestanas.get(clave) ?? 0) + paso + tabs.length) % tabs.length, true);
    });
    return {
      el: e,
      pon: ((q: P<'pestanas'>) => {
        q.pestanas.forEach((s, i) => {
          if (!tabs[i]) {
            const b = boton('inv-pestana', '', () => elige(i));
            const caja = el('div', 'inv-columna');
            b.id = nuevoId();
            caja.id = nuevoId();
            b.setAttribute('role', 'tab');
            b.setAttribute('aria-controls', caja.id);
            caja.setAttribute('role', 'tabpanel');
            caja.setAttribute('aria-labelledby', b.id);
            tabs[i] = { b, caja };
            lista.append(b);
            e.append(caja);
          }
          pon(tabs[i].b, s.titulo);
          this.hijos(tabs[i].caja, s.piezas);
        });
        while (tabs.length > q.pestanas.length) {
          const t = tabs.pop()!;
          t.b.remove();
          t.caja.remove();
        }
        elige(Math.min(this.pestanas.get(clave) ?? 0, tabs.length - 1));
      }) as (p: Pieza) => void,
    };
  }
}

const esPrincipal = (p: Pieza) => p.tipo === 'boton' && (p.estilo === 'principal' || p.estilo === 'grande');

/** Si cambia, el nodo ya no vale y se hace otro. */
function firma(p: Pieza): string {
  switch (p.tipo) {
    case 'texto':
      return `texto:${p.estilo === 'titulo'}`;
    case 'campo':
      return `campo:${p.tipoCampo}`;
    case 'lista':
      return `lista:${p.marcable}${p.tocable}${p.quitar}`;
    case 'tabla':
      return `tabla:${p.tocable}${p.columnas.length}`;
    case 'rejilla':
      return `rejilla:${p.tocable}`;
    case 'tablero':
      return `tablero:${p.juego}`;
    case 'grafico':
      return `grafico:${p.forma}`;
    case 'formulario':
      return `formulario:${p.campos.map((c) => c.id + c.tipo + c.etiqueta).join()}`;
    default:
      return p.tipo;
  }
}

/** Pocas opciones: a la vista. Muchas: el selector del móvil. */
class Opciones {
  readonly el = el('div', 'inv-opciones-caja');
  private botones: HTMLButtonElement[] = [];
  private select: HTMLSelectElement | null = null;
  private lista: OpcionVista[] = [];
  constructor(private elige: (v: Valor) => void) {}

  pinta(ops: OpcionVista[], varias: boolean, etiqueta: string) {
    this.lista = ops;
    const conSelect = !varias && ops.length > 9;
    if (conSelect !== !!this.select || (!ops.length && this.el.childElementCount)) {
      this.el.replaceChildren();
      this.botones = [];
      this.select = null;
    }
    if (conSelect) return this.pintaSelect(ops, etiqueta);
    atr(this.el, 'role', varias ? 'group' : 'radiogroup');
    atr(this.el, 'aria-labelledby', etiqueta || null);
    // dos o tres cortas: a partes iguales, como un conmutador
    this.el.classList.toggle('iguales', ops.length > 1 && ops.length <= 4 && Math.max(...ops.map((o) => o.texto.length)) * ops.length <= 30);
    while (this.botones.length > ops.length) this.botones.pop()!.remove();
    ops.forEach((o, i) => {
      if (!this.botones[i]) {
        this.botones[i] = boton('inv-opcion', '', () => this.elige(this.lista[i].valor));
        this.el.append(this.botones[i]);
      }
      const b = this.botones[i];
      pon(b, o.texto);
      atr(b, 'role', varias ? 'checkbox' : 'radio');
      atr(b, 'aria-checked', String(!!o.elegida));
    });
  }

  private pintaSelect(ops: OpcionVista[], etiqueta: string) {
    if (!this.select) {
      this.select = el('select', 'inv-entrada');
      this.select.addEventListener('change', () => this.select!.value !== '' && this.elige(this.lista[Number(this.select!.value)].valor));
      this.el.append(this.select);
    }
    const s = this.select;
    atr(s, 'aria-labelledby', etiqueta || null);
    const textos = ['Elige', ...ops.map((o) => o.texto)];
    if (textos.length !== s.options.length || textos.some((t, i) => s.options[i].text !== t)) s.replaceChildren(...textos.map((t, i) => new Option(t, i ? String(i - 1) : '')));
    const i = ops.findIndex((o) => o.elegida);
    s.value = i < 0 ? '' : String(i);
  }
}

function interruptor(cambia: (v: boolean) => void) {
  const e = el('button');
  e.type = 'button';
  e.setAttribute('role', 'switch');
  const [t, b] = [el('span'), el('i', 'inv-palanca')];
  e.append(t, b);
  e.addEventListener('click', () => cambia(e.getAttribute('aria-checked') !== 'true'));
  return {
    el: e as HTMLElement,
    pon: (etiqueta: string, v: boolean) => {
      pon(t, etiqueta);
      atr(e, 'aria-checked', String(v));
    },
  };
}

/** Cuánto ocupa cada campo de un formulario (de 6): los cortos, de dos en dos; un nombre con su cantidad, juntos. */
function reparto(campos: Extract<Pieza, { tipo: 'formulario' }>['campos']): number[] {
  const corto = (i: number) => ['numero', 'fecha', 'hora'].includes(campos[i]?.tipo) && campos[i].etiqueta.length < 20;
  const out: number[] = [];
  for (let i = 0; i < campos.length; i++) {
    if (corto(i) && corto(i + 1)) out.push(3, 3), i++;
    else if (campos[i].tipo === 'texto' && campos[i].pista.length <= 16 && campos[i + 1]?.tipo === 'numero' && corto(i + 1) && !corto(i + 2)) out.push(4, 2), i++;
    else out.push(6);
  }
  return out;
}

function entrada(tipo: string): HTMLInputElement {
  if (tipo === 'largo') {
    const t = el('textarea', 'inv-entrada');
    t.rows = 2;
    t.maxLength = 2000;
    return t as unknown as HTMLInputElement;
  }
  const i = el('input', 'inv-entrada');
  // los números, como texto con teclado de números: admite la coma y no cambia solo al hacer scroll
  i.type = tipo === 'fecha' ? 'date' : tipo === 'hora' ? 'time' : 'text';
  if (tipo === 'numero') i.inputMode = 'decimal';
  i.maxLength = 500;
  i.autocomplete = 'off';
  i.enterKeyHint = 'done';
  return i;
}
function crece(t: HTMLElement) {
  t.style.height = 'auto';
  t.style.height = `${Math.min(220, t.scrollHeight + 2)}px`;
}
function aspa() {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24');
  s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  p.setAttribute('d', 'M7 7l10 10M17 7L7 17');
  s.append(p);
  return s;
}
const calma = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
function entra(e: HTMLElement) {
  if (!calma()) e.animate?.([{ opacity: 0, transform: 'scale(0.94)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
}
function destello(e: HTMLElement) {
  e.classList.remove('ajeno');
  void e.offsetWidth; // si ya estaba, empieza otra vez
  e.classList.add('ajeno');
  e.addEventListener('animationend', () => e.classList.remove('ajeno'), { once: true });
}
function destella(e: HTMLElement) {
  if (!calma()) e.animate?.([{ opacity: 0.45 }, { opacity: 1 }], { duration: 240 });
}
