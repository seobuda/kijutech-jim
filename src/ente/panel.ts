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

export type PanelKind = '' | 'lista' | 'busqueda' | 'fuentes';

export class Panel {
  kind: PanelKind = '';
  items: string[] = [];
  /** índices tachados de la lista */
  done = new Set<number>();
  /** Al tachar o destachar un punto con el dedo (y si ya están todos). */
  onToggle: (i: number, done: boolean, all: boolean) => void = () => {};
  constructor(private el: HTMLElement) {}

  clear() {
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
    this.onToggle(i, on, this.done.size === this.items.length);
  }

  showList(items: string[], titulo?: string) {
    this.clear();
    this.kind = 'lista';
    this.items = items;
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

  dim(on = true) {
    this.el.classList.toggle('tenue', on);
  }
}
