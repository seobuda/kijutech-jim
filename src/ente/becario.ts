// El becario, en el móvil: favoritos y precios vigilados (guardados aquí, sin base de datos), la hoja
// para comparativas y documentos (emails, resúmenes) y el aviso cuando cambia un precio.
import { apiFetch } from '../chat/session';
import type { Producto } from './gallery';

function load<T>(key: string, fallback: T): T {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? 'null');
    return (v ?? fallback) as T;
  } catch {
    return fallback;
  }
}
function save(key: string, v: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* sin almacenamiento: dura lo que la pestaña */
  }
}

// ---------------------------------------------------------------------------------------------
// Favoritos
// ---------------------------------------------------------------------------------------------
const FAV_KEY = 'ente-favoritos';
const MAX_FAVS = 30;

export class Favorites {
  list: Producto[] = load<Producto[]>(FAV_KEY, []).filter((p) => p && p.url && p.nombre);
  onChange: () => void = () => {};

  has(url: string) {
    return this.list.some((p) => p.url === url);
  }
  add(p: Producto) {
    if (!p || this.has(p.url)) return;
    this.list.unshift({ ...p, nota: '' });
    this.list = this.list.slice(0, MAX_FAVS);
    this.persist();
  }
  remove(url: string) {
    this.list = this.list.filter((p) => p.url !== url);
    this.persist();
  }
  removeAt(i: number) {
    if (i >= 0 && i < this.list.length) this.remove(this.list[i].url);
  }
  toggle(p: Producto) {
    if (this.has(p.url)) this.remove(p.url);
    else this.add(p);
    return this.has(p.url);
  }
  describe() {
    if (!this.list.length) return '';
    return `favoritos guardados: ${this.list.slice(0, 8).map((p, i) => `${i + 1}. ${p.nombre.slice(0, 36)}${p.precio ? ` (${p.precio})` : ''}`).join(', ')}${this.list.length > 8 ? ` y ${this.list.length - 8} más` : ''}`;
  }
  private persist() {
    save(FAV_KEY, this.list);
    this.onChange();
  }
}

// ---------------------------------------------------------------------------------------------
// Precios vigilados
// ---------------------------------------------------------------------------------------------
export interface Vigilado {
  url: string;
  nombre: string;
  /** último precio visto (número) */
  precioNum: number | null;
  precio: string;
  moneda: string;
  objetivo: number;
  disponibilidad: string;
  desde: number;
  comprobado: number;
  /** ya se avisó de que está por debajo del objetivo (no repetir) */
  avisado?: boolean;
}

const WATCH_KEY = 'ente-vigilados';
const CHECK_EVERY_MS = 30 * 60_000;

const fmt = (n: number, moneda: string) => {
  try {
    return new Intl.NumberFormat('es-ES', { style: 'currency', currency: moneda || 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  } catch {
    return `${n} ${moneda}`;
  }
};

export class PriceWatch {
  list: Vigilado[] = load<Vigilado[]>(WATCH_KEY, []).filter((v) => v && v.url);
  stats = { comprobaciones: 0, avisos: 0 };
  /** se llama con el texto del aviso automático para Claude */
  onAlert: (msg: string, v: Vigilado) => void = () => {};
  private timer = 0;

  add(p: Producto & { precioNum?: number | null; moneda?: string }, objetivo = 0) {
    this.list = this.list.filter((v) => v.url !== p.url);
    this.list.push({
      url: p.url,
      nombre: p.nombre,
      precioNum: p.precioNum ?? null,
      precio: p.precio ?? '',
      moneda: p.moneda || 'EUR',
      objetivo: objetivo || 0,
      disponibilidad: p.disponibilidad ?? '',
      desde: Date.now(),
      comprobado: Date.now(),
    });
    this.list = this.list.slice(-12);
    save(WATCH_KEY, this.list);
    this.onChange();
  }
  removeAt(i: number) {
    this.list.splice(i, 1);
    save(WATCH_KEY, this.list);
    this.onChange();
  }
  has(url: string) {
    return this.list.some((v) => v.url === url);
  }
  /** al cambiar la lista (para pasársela al servidor) */
  onChange: () => void = () => {};
  /** Lo que el servidor comprobó más tarde que el móvil (con la app cerrada) manda. */
  merge(server: Vigilado[]) {
    let changed = false;
    for (const s of server) {
      const v = this.list.find((x) => x.url === s.url);
      if (v && s.comprobado > v.comprobado) {
        Object.assign(v, { precioNum: s.precioNum, precio: s.precio, disponibilidad: s.disponibilidad, comprobado: s.comprobado, avisado: s.avisado });
        changed = true;
      }
    }
    if (changed) save(WATCH_KEY, this.list);
  }
  describe() {
    if (!this.list.length) return '';
    return `precios vigilados: ${this.list
      .map((v, i) => `${i + 1}. ${v.nombre.slice(0, 32)} (${v.precio || 'sin precio'}${v.objetivo ? `, avisar si baja de ${fmt(v.objetivo, v.moneda)}` : ''})`)
      .join(', ')}`;
  }

  /** Comprueba ahora y luego cada media hora (mientras la app está abierta y visible). */
  start() {
    void this.check();
    window.clearInterval(this.timer);
    // también en segundo plano (si el sistema no congela la página): así la notificación tiene sentido
    this.timer = window.setInterval(() => void this.check(), CHECK_EVERY_MS);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && this.list.some((v) => Date.now() - v.comprobado > CHECK_EVERY_MS)) void this.check();
    });
  }

  async check(force = false) {
    const due = this.list.filter((v) => force || Date.now() - v.comprobado > 5 * 60_000);
    if (!due.length) return [];
    this.stats.comprobaciones++;
    let data: { precios: { url: string; precio?: number | null; moneda?: string; precioTexto?: string; disponibilidad?: string; error?: string }[] };
    try {
      const res = await apiFetch('/api/precios', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ vigilados: due.map((v) => ({ url: v.url })), ...(force && { fresco: true }) }) });
      if (!res.ok) return [];
      data = await res.json();
    } catch {
      return [];
    }
    const avisos: string[] = [];
    for (const r of data.precios ?? []) {
      const v = this.list.find((x) => x.url === r.url);
      if (!v || r.error) continue;
      v.comprobado = Date.now();
      const antes = v.precioNum;
      const ahora = r.precio ?? null;
      const volvioStock = /agotado|descatalogado/.test(v.disponibilidad) && r.disponibilidad && !/agotado|descatalogado/.test(r.disponibilidad);
      let motivo = '';
      if (ahora != null && v.objetivo && ahora <= v.objetivo && !v.avisado) {
        motivo = `ha bajado a ${r.precioTexto} (el objetivo era ${fmt(v.objetivo, v.moneda)})`;
        v.avisado = true;
      } else if (ahora != null && !v.objetivo && antes != null && ahora < antes) {
        motivo = `ha bajado de ${v.precio} a ${r.precioTexto}`;
      } else if (volvioStock) {
        motivo = `vuelve a estar ${r.disponibilidad}${r.precioTexto ? ` a ${r.precioTexto}` : ''}`;
      }
      if (ahora != null && v.objetivo && ahora > v.objetivo) v.avisado = false;
      if (ahora != null) {
        v.precioNum = ahora;
        v.precio = r.precioTexto ?? v.precio;
      }
      if (r.disponibilidad) v.disponibilidad = r.disponibilidad;
      if (motivo) {
        const msg = `[Aviso automático] Precio vigilado: ${v.nombre} ${motivo}.`;
        avisos.push(msg);
        this.stats.avisos++;
        this.onAlert(msg, v);
        void systemNotify(`${v.nombre.slice(0, 60)}`, motivo.charAt(0).toUpperCase() + motivo.slice(1));
      }
    }
    save(WATCH_KEY, this.list);
    this.onChange();
    return avisos;
  }
}

/** Notificación del sistema (si el usuario la permitió): solo con la app en segundo plano. */
async function systemNotify(title: string, body: string) {
  if (!('Notification' in window) || Notification.permission !== 'granted' || !document.hidden) return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration('/ente');
    if (reg) await reg.showNotification(title, { body, icon: '/ente-192.png', tag: 'precio' });
    else new Notification(title, { body, icon: '/ente-192.png' });
  } catch {
    /* sin notificaciones */
  }
}

// ---------------------------------------------------------------------------------------------
// Hoja: comparativa y documentos
// ---------------------------------------------------------------------------------------------
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

export interface Comparativa {
  productos: { numero: number; nombre: string; precio: string }[];
  filas: { caracteristica: string; valores: string[] }[];
  recomendada?: number;
}

export class Sheet {
  kind: '' | 'comparativa' | 'documento' = '';
  titulo = '';
  texto = '';
  stats = { copias: 0 };
  private root: HTMLElement;
  constructor(parent: HTMLElement) {
    this.root = el('div');
    this.root.id = 'ente-hoja';
    this.root.hidden = true;
    parent.append(this.root);
  }
  get visible() {
    return !this.root.hidden;
  }
  hide() {
    this.root.hidden = true;
    this.root.replaceChildren();
    this.kind = '';
  }

  private header(titulo: string) {
    const head = el('div', 'hoja-cabecera');
    const close = el('button', 'hoja-cerrar', '✕') as HTMLButtonElement;
    close.type = 'button';
    close.setAttribute('aria-label', 'Cerrar');
    close.addEventListener('click', () => this.hide());
    head.append(el('h2', '', titulo), close);
    return head;
  }

  showComparison(c: Comparativa) {
    this.root.replaceChildren();
    this.root.hidden = false;
    this.kind = 'comparativa';
    this.titulo = 'Comparativa';
    const wrap = el('div', 'hoja-tabla');
    const table = el('table');
    const rec = c.recomendada ?? 0;
    const thead = el('thead');
    const hr = el('tr');
    hr.append(el('th', 'hoja-esquina', ''));
    for (const p of c.productos) {
      const th = el('th', p.numero === rec ? 'recomendada' : '');
      th.append(el('span', 'hoja-n', String(p.numero)), el('span', 'hoja-nombre', p.nombre));
      if (p.numero === rec) th.append(el('span', 'hoja-rec', 'mi elección'));
      hr.append(th);
    }
    thead.append(hr);
    const tbody = el('tbody');
    const rows = [{ caracteristica: 'Precio', valores: c.productos.map((p) => p.precio || '—') }, ...c.filas];
    rows.forEach((f, ri) => {
      const tr = el('tr');
      tr.style.animationDelay = `${ri * 70}ms`;
      tr.append(el('th', '', f.caracteristica));
      f.valores.forEach((v, i) => tr.append(el('td', c.productos[i]?.numero === rec ? 'recomendada' : '', v)));
      tbody.append(tr);
    });
    table.append(thead, tbody);
    wrap.append(table);
    this.root.append(this.header('Comparativa'), wrap);
  }

  showDocument(titulo: string, texto: string, fuentes: { titulo: string; url: string }[] = []) {
    this.root.replaceChildren();
    this.root.hidden = false;
    this.kind = 'documento';
    this.titulo = titulo;
    this.texto = texto;
    const body = el('div', 'hoja-texto');
    body.textContent = texto;
    body.tabIndex = 0;
    if (fuentes.length) {
      const lista = el('div', 'hoja-fuentes');
      lista.append(el('span', '', 'De dónde sale'));
      for (const f of fuentes) {
        if (!/^https?:\/\//i.test(f.url)) continue;
        const a = el('a', '', f.titulo) as HTMLAnchorElement;
        a.href = f.url;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        lista.append(a);
      }
      body.append(lista);
    }
    const actions = el('div', 'hoja-acciones');
    const copy = el('button', 'hoja-boton', 'Copiar') as HTMLButtonElement;
    copy.type = 'button';
    copy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(texto);
        this.stats.copias++;
        copy.textContent = 'Copiado ✓';
      } catch {
        // sin permiso de portapapeles: se selecciona para copiar a mano
        const r = document.createRange();
        r.selectNodeContents(body);
        getSelection()?.removeAllRanges();
        getSelection()?.addRange(r);
        copy.textContent = 'Seleccionado';
      }
      setTimeout(() => (copy.textContent = 'Copiar'), 1800);
    });
    actions.append(copy);
    if (typeof navigator.share === 'function') {
      const share = el('button', 'hoja-boton', 'Compartir') as HTMLButtonElement;
      share.type = 'button';
      share.addEventListener('click', () => void navigator.share({ title: titulo, text: texto }).catch(() => undefined));
      actions.append(share);
    }
    this.root.append(this.header(titulo), body, actions);
  }
}

/** Botón de un toque para activar los avisos con la app cerrada (iOS exige un toque del usuario). */
export function offerNotifications(parent: HTMLElement, avisos: { supported: boolean; pushActive: boolean; enablePush: () => Promise<string> }) {
  if (!avisos.supported || avisos.pushActive || Notification.permission === 'denied' || parent.querySelector('#ente-avisos')) return;
  const b = el('button', '', 'Avisarme aunque cierre la app') as HTMLButtonElement;
  b.id = 'ente-avisos';
  b.type = 'button';
  b.addEventListener('click', async () => {
    b.disabled = true;
    const r = await avisos.enablePush();
    b.textContent = r === 'activo' ? 'Avisos activados' : r === 'denegado' ? 'Sin permiso para avisar' : 'No se pudieron activar';
    setTimeout(() => b.remove(), 1800);
  });
  parent.append(b);
  setTimeout(() => b.isConnected && !b.disabled && b.remove(), 20_000);
}
