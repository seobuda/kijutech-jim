// Galería de fichas de producto (herramientas mostrar_productos y ver_producto): lo que traería un
// buen becario — foto, nombre, precio, disponibilidad y tienda — en tarjetas que se pasan con el dedo.
// Tocar una tarjeta abre su ficha con todas las fotos; "Ver en la tienda" abre la página real.

export interface Producto {
  nombre: string;
  marca?: string;
  precio?: string;
  disponibilidad?: string;
  valoracion?: { nota: number; de: number; opiniones: number } | null;
  tienda?: string;
  url: string;
  nota?: string;
  esProducto?: boolean;
  fotos: string[];
  precioNum?: number | null;
  moneda?: string;
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export class Gallery {
  items: Producto[] = [];
  titulo = '';
  /** ficha abierta (1 = la primera); 0 = ninguna */
  abierto = 0;
  /** foto que se ve en la ficha abierta */
  fotoActual = 0;
  stats = { cargadas: 0, fallidas: 0 };
  /** al tocar una tarjeta o cerrar la ficha (para el contexto de Claude) */
  onChange: () => void = () => {};
  /** Ha pasado a otro producto. */
  onPase: () => void = () => {};
  /** 'productos' (lo que ha traído el ente) o 'favoritos' */
  modo: 'productos' | 'favoritos' = 'productos';
  /** favoritos y vigilados (los conecta main.ts) */
  isFav: (url: string) => boolean = () => false;
  isWatched: (url: string) => boolean = () => false;
  onFav: (p: Producto, on: boolean) => void = () => {};
  toggleFav: (p: Producto) => boolean = () => false;
  private root: HTMLElement;

  constructor(parent: HTMLElement) {
    this.root = el('div');
    this.root.id = 'ente-galeria';
    this.root.hidden = true;
    this.root.setAttribute('aria-label', 'Productos');
    parent.append(this.root);
  }

  get visible() {
    return !this.root.hidden;
  }

  show(items: Producto[], titulo = '', modo: 'productos' | 'favoritos' = 'productos') {
    this.items = items;
    this.titulo = titulo;
    this.modo = modo;
    this.abierto = 0;
    this.render();
  }

  /** Vuelve a pintar (p. ej. tras quitar un favorito) conservando la ficha abierta si sigue existiendo. */
  refresh(items?: Producto[]) {
    if (items) this.items = items;
    if (this.abierto > this.items.length) this.abierto = 0;
    if (this.visible) this.render();
  }

  /** Dónde está la foto que se ve (px del escenario): ahí se pone el ente de marco. */
  get hueco(): { x: number; y: number; w: number; h: number } | null {
    const pista = this.root.querySelector<HTMLElement>('.gal-pista');
    const i = pista ? Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth)) : 0;
    const f = this.root.querySelectorAll<HTMLElement>(this.abierto ? '.gal-marco' : '.gal-ficha > .gal-foto')[this.abierto ? 0 : i];
    const p = this.root.parentElement;
    if (!f || !p || this.root.hidden) return null;
    const [a, b] = [f.getBoundingClientRect(), p.getBoundingClientRect()];
    return { x: (b.width - f.offsetWidth) / 2, y: a.top - b.top, w: f.offsetWidth, h: f.offsetHeight };
  }

  private heart(p: Producto) {
    const b = el('button', 'gal-fav') as HTMLButtonElement;
    b.type = 'button';
    const paint = () => {
      const on = this.isFav(p.url);
      b.textContent = on ? 'Guardado' : 'Guardar';
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', on ? 'Quitar de favoritos' : 'Guardar en favoritos');
    };
    paint();
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const on = this.toggleFav(p);
      paint();
      this.onFav(p, on);
    });
    return b;
  }

  /** Abre la ficha n (1..N); 0 cierra y vuelve a la galería. Si estaba oculta, la vuelve a enseñar. */
  open(n: number) {
    if (!this.items.length) return;
    this.abierto = n >= 1 && n <= this.items.length ? n : 0;
    this.fotoActual = 0;
    this.render();
    this.onChange();
  }

  hide() {
    if (this.root.hidden) return;
    this.root.hidden = true;
    this.root.replaceChildren();
    this.abierto = 0;
  }

  /** Línea para el contexto de Claude: qué hay en pantalla y qué está mirando el usuario. */
  describe(): string {
    if (!this.visible || !this.items.length) return '';
    const list = this.items.map((p, i) => `${i + 1}. ${p.nombre.slice(0, 40)}${p.precio ? ` (${p.precio})` : ''}`).join(', ');
    return `${this.modo === 'favoritos' ? 'galería de favoritos en pantalla' : 'productos en pantalla'}: ${list}${this.abierto ? `; el usuario mira la ficha ${this.abierto}, foto ${this.fotoActual + 1}` : ''}`;
  }

  private img(src: string, alt: string, onFail: () => void) {
    const i = el('img');
    i.alt = alt;
    i.decoding = 'async';
    i.referrerPolicy = 'no-referrer';
    i.addEventListener('load', () => this.stats.cargadas++);
    i.addEventListener('error', () => {
      this.stats.fallidas++;
      onFail();
    });
    i.src = src;
    return i;
  }

  /** Foto de tarjeta: si una falla, prueba con la siguiente; si no queda ninguna, un hueco con glifos. */
  private photoBox(p: Producto, idx = 0): HTMLElement {
    const box = el('div', 'gal-foto');
    const tryAt = (k: number) => {
      box.replaceChildren();
      if (k >= p.fotos.length) {
        box.classList.add('vacia');
        box.append(el('span', '', 'Sin foto'));
        return;
      }
      box.append(this.img(p.fotos[k], p.nombre, () => tryAt(k + 1)));
    };
    tryAt(idx);
    return box;
  }

  private meta(p: Producto) {
    const m = el('div', 'gal-meta');
    const bits = [p.disponibilidad, p.valoracion ? `★ ${p.valoracion.nota.toLocaleString('es-ES')}${p.valoracion.opiniones ? ` (${p.valoracion.opiniones})` : ''}` : '', p.tienda].filter(Boolean) as string[];
    m.textContent = bits.join(' · ');
    if (p.disponibilidad && /agotado|descatalogado/.test(p.disponibilidad)) m.classList.add('malo');
    return m;
  }

  private shopLink(p: Producto, text: string) {
    const a = el('a', 'gal-tienda', text) as HTMLAnchorElement;
    a.href = p.url;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.addEventListener('click', (e) => e.stopPropagation());
    return a;
  }

  private render() {
    this.root.hidden = false;
    this.root.replaceChildren();
    this.root.classList.toggle('abierta', !!this.abierto);
    if (this.abierto) return this.renderDetail(this.items[this.abierto - 1], this.abierto);

    const head = el('div', 'gal-cabecera');
    const cuenta = el('span', 'gal-cuenta', this.items.length ? `1 de ${this.items.length}` : '0');
    head.append(el('h2', '', this.titulo || 'Lo que he encontrado'), cuenta);
    if (!this.items.length) {
      this.root.append(head, el('p', 'gal-vacia', this.modo === 'favoritos' ? 'Aún no hay favoritos. Toca «Guardar» en una ficha.' : 'No hay nada que enseñar.'));
      return;
    }
    const pista = el('div', 'gal-pista');
    this.items.forEach((p, i) => {
      const card = el('article', 'gal-ficha');
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', `${i + 1}. ${p.nombre}${p.precio ? `, ${p.precio}` : ''}. Toca para ver sus fotos`);
      const foto = this.photoBox(p);
      if (p.fotos.length > 1) foto.append(el('span', 'gal-nfotos', `${p.fotos.length} fotos`));
      if (this.isWatched(p.url)) foto.append(el('span', 'gal-vigila', 'Vigilo su precio'));
      const datos = el('div', 'gal-datos');
      if (p.nota) datos.append(el('span', 'gal-nota', p.nota));
      datos.append(el('div', 'gal-nombre', p.nombre));
      const fila = el('div', 'gal-fila');
      fila.append(el('span', 'gal-precio', p.precio || (p.esProducto === false ? 'página' : 'sin precio')), this.shopLink(p, 'Ver tienda'));
      const botones = el('div', 'gal-botones');
      if (this.items.length > 1) {
        const otra = el('button', 'gal-otra', 'Otra') as HTMLButtonElement;
        otra.type = 'button';
        otra.addEventListener('click', (e) => {
          e.stopPropagation();
          const k = (i + 1) % this.items.length;
          pista.scrollTo({ left: k * pista.clientWidth, behavior: 'smooth' });
        });
        botones.append(otra);
      }
      botones.append(this.heart(p));
      datos.append(fila, this.meta(p), botones);
      card.append(foto, datos);
      const go = () => this.open(i + 1);
      card.addEventListener('click', go);
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          go();
        }
      });
      pista.append(card);
    });
    let visto = 0;
    pista.addEventListener(
      'scroll',
      () => {
        const i = Math.round(pista.scrollLeft / Math.max(1, pista.clientWidth));
        if (i === visto) return;
        visto = i;
        cuenta.textContent = `${i + 1} de ${this.items.length}`;
        this.onPase(); // cada foto tiene su alto: el marco la sigue
      },
      { passive: true },
    );
    this.root.append(head, pista);
  }

  private renderDetail(p: Producto, n: number) {
    const top = el('div', 'gal-cabecera');
    const back = el('button', 'gal-cerrar', '‹ Volver') as HTMLButtonElement;
    back.type = 'button';
    back.setAttribute('aria-label', 'Volver a la galería');
    back.addEventListener('click', () => this.open(0));
    const counter = el('span', 'gal-cuenta', `${n} de ${this.items.length}`);
    top.append(back, counter);

    const fotos = el('div', 'gal-fotos');
    const contador = el('span', 'gal-contador');
    const fotosOk = p.fotos.slice();
    const setCount = () => (contador.textContent = fotosOk.length > 1 ? `${this.fotoActual + 1} de ${fotosOk.length}` : '');
    p.fotos.forEach((src) => {
      const slide = el('div', 'gal-foto grande');
      slide.append(
        this.img(src, p.nombre, () => {
          slide.remove();
          fotosOk.splice(fotosOk.indexOf(src), 1);
          if (!fotosOk.length) {
            const vacia = el('div', 'gal-foto grande vacia');
            vacia.append(el('span', '', 'Sin foto'));
            fotos.append(vacia);
          }
          setCount();
        }),
      );
      fotos.append(slide);
    });
    fotos.addEventListener(
      'scroll',
      () => {
        const k = Math.round(fotos.scrollLeft / Math.max(1, fotos.clientWidth));
        if (k !== this.fotoActual) {
          this.fotoActual = k;
          setCount();
        }
      },
      { passive: true },
    );
    setCount();
    const marco = el('div', 'gal-marco');
    marco.append(fotos, contador);

    const datos = el('div', 'gal-datos');
    if (p.nota) datos.append(el('span', 'gal-nota', p.nota));
    datos.append(el('div', 'gal-nombre grande', p.nombre));
    const fila = el('div', 'gal-fila');
    fila.append(el('span', 'gal-precio', p.precio || 'sin precio'), this.shopLink(p, 'Ver en la tienda'));
    const botones = el('div', 'gal-botones');
    botones.append(this.heart(p));
    datos.append(fila, this.meta(p), botones);
    this.root.append(top, marco, datos);
  }

  /** Para las pruebas: pasa a la foto k de la ficha abierta. */
  goToPhoto(k: number) {
    const fotos = this.root.querySelector<HTMLElement>('.gal-fotos');
    if (!fotos) return;
    // el contador y fotoActual los actualiza el evento scroll, como al pasar con el dedo
    fotos.scrollTo({ left: k * fotos.clientWidth, behavior: 'instant' as ScrollBehavior });
  }
}
