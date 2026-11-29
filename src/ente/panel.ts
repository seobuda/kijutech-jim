// Contenido legible junto al ente (texto real, nítido): listas, la búsqueda y sus fuentes.
// El texto aparece "descifrándose" desde glifos, como si el ente lo escribiera.
const SCRAMBLE = '01{}<>/*+=#λΔ';

function decode(el: HTMLElement, text: string, delayMs = 0, durMs = 520) {
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (reduce) {
    el.textContent = text;
    return;
  }
  el.textContent = '';
  const start = performance.now() + delayMs;
  const step = (now: number) => {
    if (!el.isConnected) return;
    const u = Math.max(0, (now - start) / durMs);
    const shown = Math.floor(Math.min(1, u) * text.length);
    let out = text.slice(0, shown);
    for (let i = shown; i < Math.min(text.length, shown + 6); i++) out += text[i] === ' ' ? ' ' : SCRAMBLE[(Math.random() * SCRAMBLE.length) | 0];
    el.textContent = u <= 0 ? '' : out;
    if (u < 1) requestAnimationFrame(step);
    else el.textContent = text;
  };
  requestAnimationFrame(step);
}

const KEY = 'ente-lista';
function save(v: unknown) {
  try {
    if (v) localStorage.setItem(KEY, JSON.stringify(v));
    else localStorage.removeItem(KEY);
  } catch {
    /* sin almacenamiento */
  }
}

export type PanelKind = '' | 'lista' | 'busqueda' | 'fuentes';

export class Panel {
  kind: PanelKind = '';
  items: string[] = [];
  /** índices tachados de la lista */
  done = new Set<number>();
  /** Al tachar o destachar un punto con el dedo (y si ya están todos). */
  onToggle: (i: number, done: boolean, all: boolean) => void = () => {};
  private titulo: string | undefined;
  constructor(private el: HTMLElement) {}

  /** La lista que había antes de recargar (con sus tachados), si la hay. */
  restore(): boolean {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as { items: string[]; titulo?: string; done: number[] } | null;
      if (!v?.items?.length) return false;
      this.showList(v.items, v.titulo);
      for (const i of v.done ?? []) {
        if (i < 0 || i >= v.items.length) continue;
        this.done.add(i);
        this.el.querySelectorAll('li')[i]?.classList.add('hecho');
      }
      this.persist();
      return true;
    } catch {
      return false;
    }
  }

  private persist() {
    save(this.kind === 'lista' ? { items: this.items, titulo: this.titulo, done: [...this.done] } : null);
  }

  clear() {
    if (this.kind === 'lista') save(null);
    this.titulo = undefined;
    this.el.replaceChildren();
    this.el.className = '';
    this.kind = '';
    this.items = [];
    this.done = new Set();
  }

  /** Tacha (o destacha) el punto i de la lista. */
  toggle(i: number) {
    if (this.kind !== 'lista' || i < 0 || i >= this.items.length) return;
    const li = this.el.querySelectorAll('li')[i];
    const on = !this.done.has(i);
    if (on) this.done.add(i);
    else this.done.delete(i);
    li?.classList.toggle('hecho', on);
    this.persist();
    this.onToggle(i, on, this.done.size === this.items.length);
  }

  showList(items: string[], titulo?: string) {
    this.clear();
    this.kind = 'lista';
    this.items = items;
    this.titulo = titulo;
    this.persist();
    if (titulo) {
      const h = document.createElement('h2');
      this.el.append(h);
      decode(h, titulo, 150);
    }
    const ol = document.createElement('ol');
    items.forEach((t, i) => {
      const li = document.createElement('li');
      const n = document.createElement('span');
      n.className = 'n';
      n.textContent = String(i + 1).padStart(2, '0');
      const s = document.createElement('span');
      li.append(n, s);
      li.addEventListener('click', () => this.toggle(i));
      ol.append(li);
      decode(s, t, 250 + i * 220);
    });
    this.el.append(ol);
  }

  showSearch(query: string) {
    this.clear();
    this.kind = 'busqueda';
    this.el.className = 'arriba';
    const h = document.createElement('h2');
    h.textContent = 'buscando';
    const q = document.createElement('div');
    q.className = 'consulta';
    this.el.append(h, q);
    decode(q, query, 0, 700);
  }

  showSources(titles: string[]) {
    if (this.kind !== 'busqueda') return;
    this.kind = 'fuentes';
    this.el.classList.add('hecho');
    const h = this.el.querySelector('h2');
    if (h) h.textContent = titles.length ? `${titles.length} fuentes` : 'sin resultados';
    const ul = document.createElement('ul');
    ul.className = 'fuentes';
    titles.forEach((t, i) => {
      const li = document.createElement('li');
      const s = document.createElement('span');
      li.append(s);
      ul.append(li);
      decode(s, t, i * 160, 420);
    });
    this.el.append(ul);
  }

  /** El ente trabaja (abre páginas de productos…): un título y a dónde está entrando. */
  showWorking(titulo: string, lugares: string[]) {
    this.clear();
    // como las fuentes: se retira sola al cambiar de tema
    this.kind = 'fuentes';
    this.el.className = 'arriba';
    const h = document.createElement('h2');
    h.textContent = titulo;
    const q = document.createElement('div');
    q.className = 'consulta';
    const ul = document.createElement('ul');
    ul.className = 'fuentes';
    lugares.forEach((t, i) => {
      const li = document.createElement('li');
      const s = document.createElement('span');
      li.append(s);
      ul.append(li);
      decode(s, `→ ${t}`, i * 180, 420);
    });
    this.el.append(h, q, ul);
  }

  dim(on = true) {
    this.el.classList.toggle('tenue', on);
  }
}
