// Los planes en pantalla: la portada de uno (cómo va cada cosa, lo que falta, sus datos) y la tira para pasar de una
// herramienta a otra sin volver atrás. Las herramientas las abre inventos.ts, como cualquier otra: aquí no se calcula nada.
import { apiFetch } from '../../chat/session';
import type { Entity } from '../entity';
import type { Caja, CuerpoInvento } from '../inventos/cuerpos';
import type { Inventos } from '../inventos/inventos';
import { boton, el } from '../inventos/pintor';
import { botonSeguro } from '../recuerdos';
import type { ShapeSpec } from '../shapes';
import type { Sfx } from '../sfx';

type Clase = 'texto' | 'fecha' | 'numero' | 'nombres';
interface Dato {
  clave: string;
  etiqueta: string;
  clase: Clase;
  euros?: boolean;
  valor: string | number | string[] | null;
}
interface Una {
  id: string;
  nombre: string;
  icono: string;
}
export interface Portada extends Una {
  frase: string;
  datos: Dato[];
  falta: { clave: string; pregunta: string } | null;
  herramientas: (Una & { texto: string; parte: number | null })[];
  mas: Una[];
}
interface Deps {
  stage: HTMLElement;
  entity: Entity;
  sfx: Sfx;
  inventos: Inventos;
  shape: (s: ShapeSpec) => Promise<void>;
  /** hay algo que decir o se está atendiendo: no se escribe encima */
  ocupado: () => boolean;
  escribe: (texto: string) => void;
  /** deja escribir lo que se quiera organizar */
  organiza: () => void;
  onChange: () => void;
}

const COPIA = 'ente-plan';
const guarda = (v: { de: string; id: string } | null) => {
  try {
    if (v) localStorage.setItem(COPIA, JSON.stringify(v));
    else localStorage.removeItem(COPIA);
  } catch {
    /* sin almacenamiento: no se recuerda */
  }
};
const copia = () => {
  try {
    return JSON.parse(localStorage.getItem(COPIA) ?? 'null') as { de: string; id: string } | null;
  } catch {
    return null;
  }
};
async function api<T>(ruta: string, method = 'GET', cuerpo?: object): Promise<T> {
  let r: Response;
  try {
    r = await apiFetch(`/api/planes${ruta}`, { method, ...(cuerpo && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }) });
  } catch {
    throw new Error('Sin conexión no puedo. Prueba otra vez.');
  }
  const d = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw Object.assign(new Error(d.error || 'No se ha podido. Prueba otra vez.'), { codigo: r.status });
  return d;
}
const oculto = (cls: string, t: string) => {
  const s = el('span', cls, t);
  s.setAttribute('aria-hidden', 'true');
  return s;
};

export class Planes {
  p: Portada | null = null;
  visible = false;
  vista: 'portada' | 'datos' | 'anadir' = 'portada';
  /** los que tiene, para la hoja de Herramientas */
  lista: (Una & { frase: string })[] = [];
  private persona = '';
  private caja: Caja = { y: 0, h: 0 };
  private pidiendo = '';
  private raiz = el('section');
  private cabeza = el('header', 'inv-cabeza');
  private pantalla = el('div', 'plan-pantalla');
  private dentro = el('div', 'plan-dentro');
  private nota = el('p', 'inv-error');

  constructor(private d: Deps) {
    this.raiz.id = 'ente-plan';
    this.raiz.hidden = true;
    this.nota.setAttribute('role', 'status');
    this.pantalla.append(this.dentro);
    this.raiz.append(this.cabeza, this.pantalla);
    d.stage.append(this.raiz);
    const mide = new ResizeObserver(() => this.reparte());
    mide.observe(d.stage);
    mide.observe(this.dentro);
    document.addEventListener('visibilitychange', () => !document.hidden && this.visible && void this.refresca());
  }

  // ---------- para el resto de la app ----------

  /** el último que se recogió, por si quiere volver */
  get recogido() {
    return !this.visible && this.p ? this.p.nombre : '';
  }
  paraMensaje() {
    return this.visible && this.p ? { plan: this.p.id } : undefined;
  }
  describe() {
    return this.visible && this.p ? `portada del plan «${this.p.nombre}»` : '';
  }
  /** Al entrar: el que estaba abierto antes de que se recargara la app. */
  restaura(persona: string): boolean {
    this.persona = persona;
    const c = copia();
    if (!c || c.de !== persona) {
      guarda(null);
      return false;
    }
    void this.abre(c.id);
    return true;
  }
  /** Quién ha entrado, si ya hay otra cosa en pantalla. */
  entra(persona: string) {
    this.persona = persona;
  }
  olvida() {
    this.p = null;
    this.lista = [];
    guarda(null);
  }

  // ---------- abrir y cerrar ----------

  async abre(id: string): Promise<boolean> {
    // lo último que se haya tocado cuenta en la portada
    await this.d.inventos.guardado.sube();
    try {
      this.ensena(await api<Portada>(`/${encodeURIComponent(id)}`));
      return true;
    } catch (err) {
      if ((err as { codigo?: number }).codigo === 404) this.borrado(id);
      else this.d.escribe((err as Error).message);
      return false;
    }
  }
  /** Lo que ha hecho el ente. */
  hace(input: Record<string, unknown>) {
    const id = String(input.id ?? '');
    if (input.hacer === 'borrar') return this.borrado(id);
    const p = input as unknown as Portada;
    if (input.quitada) {
      const suya = this.d.inventos.id === input.quitada;
      this.d.inventos.olvidaSi(String(input.quitada));
      if (suya) return this.ensena(p);
    }
    const dentro = this.d.inventos.visible && this.d.inventos.plan === id;
    if (input.hacer === 'anadir' || (dentro && input.hacer !== 'ver' && input.hacer !== 'montar')) {
      // está en una de sus herramientas: ahí se queda, con la tira al día
      this.p = p;
      return this.d.inventos.repintaCabeza();
    }
    this.ensena(p, input.hacer === 'montar');
  }
  private ensena(p: Portada, nuevo = false) {
    const [misma, estaba] = [this.p?.id === p.id && this.visible, this.visible];
    this.p = p;
    if (!misma) this.vista = 'portada';
    if (!estaba) {
      this.d.inventos.finObra(true);
      this.d.inventos.recoge();
      this.visible = true;
      this.tapada = false;
      this.raiz.hidden = false;
      document.body.classList.add('con-invento');
    }
    if (this.persona) guarda({ de: this.persona, id: p.id });
    this.pinta(!misma);
    if (nuevo) {
      this.d.sfx.chime();
      this.d.entity.flash(0.7);
      this.d.entity.beHappy(1.6);
    } else if (!misma && !this.d.ocupado()) this.d.escribe('Toca una para abrirla, o dime qué cambia');
    this.d.onChange();
  }
  /** la ha tapado algo que se está montando: si no sale, se vuelve aquí */
  tapada = false;
  /** Deja su sitio a otra cosa. El plan sigue ahí. */
  oculta(monta = false) {
    if (!this.visible) return;
    this.tapada = monta;
    this.visible = false;
    this.raiz.hidden = true;
    document.body.classList.remove('con-invento');
    guarda(null);
    this.d.onChange();
  }
  cierra() {
    if (!this.visible) return;
    this.oculta();
    void this.d.shape({ kind: 'orbe' });
  }
  /** Al dejar una herramienta del plan se vuelve a su portada. */
  vuelve() {
    if (!this.p) return;
    const { id } = this.p;
    this.ensena(this.p); // lo último que se sabe, al momento; y enseguida, lo de ahora
    void this.abre(id);
  }
  private borrado(id: string) {
    this.lista = this.lista.filter((x) => x.id !== id);
    if (this.d.inventos.plan === id) this.d.inventos.olvidaSi(this.d.inventos.suId);
    if (this.p?.id !== id) return;
    const estaba = this.visible;
    this.p = null;
    guarda(null);
    if (estaba) this.cierra();
    this.d.onChange();
  }
  private async refresca() {
    const id = this.p?.id;
    if (!id || this.raiz.querySelector(':focus-within:is(input)')) return;
    try {
      const p = await api<Portada>(`/${encodeURIComponent(id)}`);
      if (this.visible && this.p?.id === id) this.ensena(p);
    } catch {
      /* se queda lo que había */
    }
  }

  // ---------- la tira, dentro de cada herramienta ----------

  /** Los iconos del plan debajo del nombre de la herramienta abierta. */
  tira(cabeza: HTMLElement, plan: string, abierta: string) {
    let nav = cabeza.querySelector<HTMLElement>('.plan-tira');
    if (!plan) return nav?.remove();
    if (this.p?.id !== plan) {
      // se ha abierto por voz o al recargar: aún no se sabe qué más lleva
      if (this.pidiendo !== plan) {
        this.pidiendo = plan;
        void api<Portada>(`/${encodeURIComponent(plan)}`)
          .then((p) => {
            if (this.visible) return;
            this.p = p;
            this.d.inventos.repintaCabeza();
          })
          .catch(() => undefined)
          .finally(() => (this.pidiendo = ''));
      }
      return;
    }
    const clave = JSON.stringify([plan, abierta, this.p.icono, this.p.nombre, this.p.herramientas.map((h) => [h.id, h.icono, h.nombre])]);
    if (nav?.dataset.clave === clave) return;
    if (!nav) {
      nav = el('nav', 'plan-tira');
      cabeza.append(nav);
    }
    const { p } = this;
    nav.dataset.clave = clave;
    nav.setAttribute('aria-label', `Plan ${p.nombre}`);
    const una = (icono: string, nombre: string, fn: () => void, cls = '') => {
      const b = boton(cls, '', fn);
      b.append(oculto('', icono));
      b.setAttribute('aria-label', nombre);
      return b;
    };
    const portada = una(p.icono, `Portada de ${p.nombre}`, () => this.vuelve(), 'plan-portada');
    portada.append(oculto('plan-tira-nombre', p.nombre));
    // con el mismo icono no se sabe cuál es cuál: esas llevan su nombre
    const iconos = [p.icono, ...p.herramientas.map((h) => h.icono)];
    const x = nav.scrollLeft;
    nav.replaceChildren(portada, ...p.herramientas.map((h) => {
      const b = una(h.icono || '·', h.nombre, () => void this.pasa(h.id));
      if (iconos.filter((i) => i === h.icono).length > 1) {
        b.classList.add('con-nombre');
        b.append(oculto('plan-tira-nombre', h.nombre));
      }
      if (h.id === abierta) b.setAttribute('aria-current', 'true');
      return b;
    }));
    nav.scrollLeft = x;
    // si la abierta no se ve entera, al centro: así se ve que hay más a los lados
    const [suya, caja] = [nav.querySelector<HTMLElement>('[aria-current]'), nav.getBoundingClientRect()];
    const r = suya?.getBoundingClientRect();
    if (r && (r.left < caja.left + 12 || r.right > caja.right - 24)) nav.scrollLeft += r.left + r.width / 2 - caja.left - caja.width / 2;
  }
  private async pasa(id: string) {
    this.d.sfx.tap(0.3);
    if (!(await this.d.inventos.saca(id).catch(() => false))) this.di('No he podido abrirla. Prueba otra vez.');
  }
  private di(t: string) {
    if (this.visible) this.nota.textContent = t;
    else this.d.escribe(t);
  }

  // ---------- en la hoja de Herramientas ----------

  /** La sección de planes, encima de las herramientas sueltas. */
  seccion(sitio: HTMLElement, cierra: () => void) {
    const caja = el('div', 'planes-lista');
    const pinta = () => {
      const filas = this.lista.map((x) => {
        const b = boton('plan-una', '', () => {
          cierra();
          void this.abre(x.id);
        });
        const t = el('span', 'plan-textos');
        t.append(el('span', 'plan-nombre', x.nombre), ...(x.frase ? [el('span', 'plan-texto', x.frase)] : []));
        b.append(oculto('plan-icono', x.icono || '·'), t);
        return b;
      });
      const otro = boton('plan-una', '', () => {
        cierra();
        this.d.organiza();
      });
      const t = el('span', 'plan-textos');
      t.append(el('span', 'plan-nombre', this.lista.length ? 'Organizar otra cosa' : 'Organizar algo entero'), el('span', 'plan-texto', 'Un viaje, una boda, una mudanza, un examen…'));
      otro.append(oculto('plan-icono', '＋'), t);
      caja.replaceChildren(el('h3', '', 'Planes'), ...filas, otro);
    };
    pinta();
    sitio.prepend(caja);
    void api<{ planes: Planes['lista'] }>('')
      .then(({ planes }) => {
        this.lista = planes ?? [];
        if (caja.isConnected) pinta();
      })
      .catch(() => undefined);
  }

  // ---------- pintar la portada ----------

  private pinta(arriba = false) {
    const { p, vista } = this;
    if (!p) return;
    this.raiz.setAttribute('aria-label', `Plan ${p.nombre}`);
    const h2 = el('h2');
    h2.append(oculto('', p.icono), document.createTextNode(p.nombre));
    const cerrar = boton('inv-ico', '✕', () => this.cierra());
    cerrar.setAttribute('aria-label', 'Cerrar el plan');
    if (vista === 'portada') this.cabeza.replaceChildren(h2, cerrar);
    else {
      const atras = boton('inv-ico plan-atras', '‹', () => this.ir('portada'));
      atras.setAttribute('aria-label', 'Volver a la portada');
      this.cabeza.replaceChildren(atras, h2, cerrar);
    }
    this.nota.textContent = '';
    this.dentro.replaceChildren(...(vista === 'datos' ? this.susDatos(p) : vista === 'anadir' ? this.paraAnadir(p) : this.suPortada(p)), this.nota);
    if (arriba) this.pantalla.scrollTop = 0;
    this.reparte();
  }
  private ir(vista: Planes['vista']) {
    this.vista = vista;
    this.pinta(true);
    this.cabeza.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }

  private suPortada(p: Portada): HTMLElement[] {
    const lo = (k: string) => p.datos.find((d) => d.clave === k)?.valor;
    const out: HTMLElement[] = [];
    // de un vistazo: cuánto falta, cuándo y cuántos son
    const [ida, vuelta] = [String(lo('salida') || lo('fecha') || ''), String((lo('salida') && lo('vuelta')) || '')];
    const cuantos = Number(lo('personas') || lo('invitados') || 0);
    const pista = [ida && this.fechas(ida, vuelta), cuantos > 1 && `${cuantos} personas`].filter(Boolean).join(' · ');
    if (p.frase || pista) {
      const f = el('div', 'plan-frase');
      if (p.frase) f.append(el('strong', '', p.frase));
      if (pista) f.append(el('span', '', pista));
      out.push(f);
    }
    if (p.falta) out.push(this.pregunta(p));
    const ul = el('div', 'plan-herramientas');
    for (const h of p.herramientas) {
      const b = boton('plan-una', '', () => void this.pasa(h.id));
      const t = el('span', 'plan-textos');
      t.append(el('span', 'plan-nombre', h.nombre), el('span', 'plan-texto', h.texto));
      if (h.parte) {
        const barra = oculto('plan-parte', '');
        barra.style.setProperty('--parte', String(h.parte));
        t.append(barra);
      }
      b.append(oculto('plan-icono', h.icono || '·'), t, oculto('plan-ir', '›'));
      ul.append(b);
    }
    const pie = el('div', 'plan-pie');
    pie.append(...(p.mas.length ? [boton('plan-accion', 'Añadir otra', () => this.ir('anadir'))] : []), boton('plan-accion', 'Datos del plan', () => this.ir('datos')));
    out.push(ul, pie);
    return out;
  }
  private fechas(a: string, b: string) {
    const f = (x: string, o: Intl.DateTimeFormatOptions) => new Date(`${x}T12:00:00`).toLocaleDateString('es-ES', o);
    const largo: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };
    if (!b || b <= a) return f(a, largo);
    return a.slice(0, 7) === b.slice(0, 7) ? `Del ${Number(a.slice(8))} al ${f(b, largo)}` : `Del ${f(a, largo)} al ${f(b, largo)}`;
  }

  /** Lo que falta por saber, con su hueco para ponerlo ahí mismo. */
  private pregunta(p: Portada) {
    const f = el('form', 'plan-pregunta');
    f.append(el('p', '', p.falta!.pregunta));
    const claves = p.falta!.clave === 'salida' && p.datos.some((d) => d.clave === 'vuelta') ? ['salida', 'vuelta'] : [p.falta!.clave];
    const fila = el('div', 'plan-campos');
    const campos = claves.flatMap((k) => {
      const d = p.datos.find((x) => x.clave === k);
      if (!d) return [];
      const i = this.campo(d);
      if (d.clase === 'nombres') i.placeholder = ['gente', 'lista'].includes(k) ? 'Ana, Luis, Marta' : 'Separa con comas';
      const l = el('label');
      if (claves.length > 1) l.append(el('span', '', d.etiqueta));
      l.append(i);
      fila.append(l);
      return [{ d, i }];
    });
    const ok = el('button', '', 'Listo');
    ok.type = 'submit';
    fila.append(ok);
    f.append(fila);
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const cambios = Object.fromEntries(campos.filter(({ i }) => i.value.trim()).map(({ d, i }) => [d.clave, this.valor(d, i)]));
      if (!Object.keys(cambios).length) return campos[0]?.i.focus();
      void this.manda({ cambios });
    });
    return f;
  }
  private campo(d: Dato) {
    const i = el('input');
    i.type = d.clase === 'fecha' ? 'date' : 'text';
    if (d.clase === 'numero') i.inputMode = 'decimal';
    if (d.euros) i.placeholder = 'Euros';
    i.dataset.clave = d.clave;
    i.setAttribute('aria-label', d.etiqueta);
    i.enterKeyHint = 'done';
    if (d.clase !== 'nombres') i.value = this.escrito(d);
    return i;
  }
  private valor = (d: Dato, i: HTMLInputElement) => (d.clase === 'nombres' ? i.value.split(/,| y /).map((x) => x.trim()).filter(Boolean) : i.value.trim() || null);

  /** Cambia algo del plan y se queda con la portada como vuelve. */
  private async manda(cuerpo: object, ruta = '', method = 'POST') {
    const { p } = this;
    if (!p) return null;
    this.nota.textContent = '';
    this.raiz.classList.add('ocupado');
    try {
      const r = await api<Portada & { conectado?: string[]; nueva?: string; como?: string }>(`/${p.id}${ruta}`, method, cuerpo);
      if (this.p?.id !== p.id) return null;
      this.p = r;
      if (this.visible) {
        if (this.vista === 'datos' && !ruta) this.alDia();
        else this.pinta();
        if (document.activeElement === document.body) this.cabeza.querySelector('button')?.focus({ preventScroll: true });
      }
      this.d.sfx.tap(0.35);
      if (r.conectado?.length) this.d.escribe(r.conectado.length > 2 ? `Cambiado en ${r.conectado.length} herramientas` : `Cambiado en ${r.conectado.join(' y ')}`);
      this.d.onChange();
      return r;
    } catch (err) {
      this.nota.textContent = (err as Error).message;
      this.nota.scrollIntoView({ block: 'nearest' });
      return null;
    } finally {
      this.raiz.classList.remove('ocupado');
    }
  }

  /** Los datos, tal como han quedado, sin tocar el hueco donde se está escribiendo: si se cambia, se cierra el teclado. */
  private alDia() {
    const p = this.p!;
    this.cabeza.querySelector('h2')?.lastChild?.replaceWith(p.nombre);
    this.raiz.setAttribute('aria-label', `Plan ${p.nombre}`);
    for (const i of this.dentro.querySelectorAll<HTMLInputElement>('.plan-dato > input')) {
      const d = p.datos.find((x) => x.clave === i.dataset.clave);
      if (i !== document.activeElement) i.value = d ? this.escrito(d) : p.nombre;
    }
    for (const c of this.dentro.querySelectorAll<HTMLElement>('.plan-chapas')) this.chapas(c);
    this.reparte();
  }
  private escrito = (d: Dato) => (d.valor === null ? '' : d.clase === 'numero' ? String(d.valor).replace('.', ',') : String(d.valor));
  private nombresDe = (clave: string) => (this.p?.datos.find((d) => d.clave === clave)?.valor as string[] | null) ?? [];
  private chapas(c: HTMLElement) {
    const clave = c.dataset.clave!;
    c.replaceChildren(...this.nombresDe(clave).map((x) => {
      const b = boton('', x, () => void this.manda({ cambios: { [clave]: this.nombresDe(clave).filter((y) => y !== x) } }).then((r) => {
        if (r && this.nombresDe(clave).includes(x)) this.nota.textContent = `${x} sigue: tiene algo apuntado.`;
      }));
      b.append(oculto('', '✕'));
      b.setAttribute('aria-label', `Quitar a ${x}`);
      return b;
    }));
  }

  private susDatos(p: Portada): HTMLElement[] {
    const out: HTMLElement[] = [el('h3', '', 'Datos del plan'), el('p', 'plan-ayuda', 'Lo que cambies aquí cambia en todas.')];
    const nombre = this.campo({ clave: '', etiqueta: 'Nombre del plan', clase: 'texto', valor: p.nombre });
    nombre.maxLength = 40;
    nombre.addEventListener('change', () => (nombre.value.trim() ? void this.manda({ nombre: nombre.value }) : (nombre.value = this.p!.nombre)));
    const fila = (t: string, i: HTMLElement) => {
      const l = el('label', 'plan-dato');
      l.append(el('span', '', t), i);
      return l;
    };
    out.push(fila('Nombre', nombre));
    for (const d of p.datos) {
      if (d.clase !== 'nombres') {
        const i = this.campo(d);
        i.addEventListener('change', () => void this.manda({ cambios: { [d.clave]: this.valor(d, i) } }));
        out.push(fila(`${d.etiqueta}${d.euros ? ' (€)' : ''}`, i));
        continue;
      }
      const caja = el('div', 'plan-dato plan-nombres');
      const chapas = el('div', 'plan-chapas');
      chapas.dataset.clave = d.clave;
      this.chapas(chapas);
      const f = el('form', 'plan-campos');
      const i = this.campo(d);
      i.placeholder = 'Añadir';
      const ok = el('button', '', 'Añadir');
      ok.type = 'submit';
      f.append(i, ok);
      f.addEventListener('submit', (e) => {
        e.preventDefault();
        const nuevos = this.valor(d, i) as string[];
        if (!nuevos.length) return i.focus();
        void this.manda({ cambios: { [d.clave]: [...this.nombresDe(d.clave), ...nuevos] } }).then((r) => {
          if (r) i.value = ''; // y se puede escribir el siguiente
        });
      });
      caja.append(el('span', '', d.etiqueta), chapas, f);
      out.push(caja);
    }
    out.push(el('h3', '', 'Sus herramientas'));
    for (const h of p.herramientas) {
      const l = el('div', 'plan-suya');
      const quitar = botonSeguro('Quitar', '¿Seguro?', () => void this.manda({}, `/herramientas/${h.id}`, 'DELETE').then((r) => {
        if (!r) return;
        this.d.inventos.olvidaSi(h.id);
        this.d.escribe(r.como === 'suelta' ? 'Fuera del plan. La tienes en Herramientas' : 'Fuera del plan');
      }));
      quitar.setAttribute('aria-label', `Quitar ${h.nombre}`);
      l.append(oculto('plan-icono', h.icono || '·'), el('span', 'plan-nombre', h.nombre), quitar);
      out.push(l);
    }
    out.push(botonSeguro('Borrar el plan entero', '¿Seguro? Se borra todo lo apuntado', () => {
      void api(`/${p.id}`, 'DELETE').then(() => this.borrado(p.id), (err: Error) => (this.nota.textContent = err.message));
    }, 'plan-borrar'));
    return out;
  }

  private paraAnadir(p: Portada): HTMLElement[] {
    const filas = p.mas.map((m) => {
      const b = boton('plan-una', '', () => {
        b.disabled = true;
        void this.manda({ de: m.id }, '/herramientas').then((r) => {
          b.disabled = false;
          if (r?.nueva) void this.pasa(r.nueva).then(() => (this.vista = 'portada'));
        });
      });
      const t = el('span', 'plan-textos');
      t.append(el('span', 'plan-nombre', m.nombre));
      b.append(oculto('plan-icono', m.icono), t, oculto('plan-ir', '＋'));
      return b;
    });
    return [el('h3', '', 'Añadir al plan'), el('p', 'plan-ayuda', 'O dime cuál quieres y te la pongo.'), ...filas];
  }

  /** Lo que no necesita la portada se lo queda el ente, con la forma del plan. */
  private reparte() {
    if (!this.visible || !this.p) return;
    const [H, w] = [this.d.stage.clientHeight, this.d.stage.clientWidth];
    if (!H || !w) return;
    const cab = this.cabeza.offsetTop + this.cabeza.offsetHeight;
    const libre = H - cab;
    const min = this.vista === 'portada' ? Math.max(104, libre * 0.24) : 84;
    const h = Math.floor(Math.max(min, this.vista === 'portada' ? Math.min(libre - this.dentro.offsetHeight, libre * 0.42) : min) / 4) * 4;
    if (this.caja.y !== cab || Math.abs(h - this.caja.h) >= 14 || h < this.caja.h) this.caja = { y: cab, h };
    this.pantalla.style.top = `${this.caja.y + this.caja.h}px`;
    const cuerpo: CuerpoInvento = { forma: 'emoji', emoji: this.p.icono };
    if (this.d.entity.shapeKind !== 'invento') void this.d.shape({ kind: 'invento', cuerpo, caja: this.caja, w });
    else this.d.entity.ponCuerpo(cuerpo, this.caja);
  }
}
