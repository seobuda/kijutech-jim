// Lo que el ente recuerda de la persona: los temas a su alrededor y, al tocar uno, cada recuerdo con su
// fecha y de dónde salió. Todo se puede corregir y borrar.
import { apiFetch } from '../chat/session';
import type { Corro } from './corro';

interface TemaVisto {
  id: string;
  nombre: string;
  linea: string;
  n: number;
  peso: number;
}
interface Memoria {
  activa: boolean;
  retrato: string;
  temas: TemaVisto[];
  enlaces: { a: string; b: string }[];
  total: number;
}
export interface Recuerdo {
  id: string;
  texto: string;
  desde: string;
  hasta: string | null;
  dicho: string | null;
  cuando: string | null;
}

const EN_PANTALLA = 8;
const dia = (t: string) => new Date(t).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = '') => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
export function boton(texto: string, fn: () => void, cls = '') {
  const b = el('button', cls, texto);
  b.type = 'button';
  b.addEventListener('click', fn);
  return b;
}
/** Un botón que borra de verdad pide un segundo toque. */
export function botonSeguro(texto: string, seguro: string, fn: () => void, cls = '') {
  let t = 0;
  const b = boton(texto, () => {
    if (b.classList.contains('seguro')) return fn();
    b.classList.add('seguro');
    b.textContent = seguro;
    // quien no ve la pantalla también tiene que saber que falta un toque
    const nombre = b.getAttribute('aria-label');
    if (nombre) b.setAttribute('aria-label', `${seguro} ${nombre}`);
    t = window.setTimeout(() => {
      b.classList.remove('seguro');
      b.textContent = texto;
      if (nombre) b.setAttribute('aria-label', nombre);
    }, 4000);
  }, cls);
  b.addEventListener('blur', () => clearTimeout(t));
  return b;
}
const json = async <T>(url: string, init?: RequestInit): Promise<T> => {
  const r = await apiFetch(url, init && { headers: { 'Content-Type': 'application/json' }, ...init });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error((d as { error?: string }).error || 'No se ha podido. Prueba otra vez.');
  return d as T;
};

export class Recuerdos {
  readonly stats = { abiertos: 0, borrados: 0, corregidos: 0 };
  private hoja = el('div', 'ente-ajustes ente-recuerdos');
  private memoria: Memoria | null = null;

  constructor(private d: { corro: Corro; say: (t: string) => void; antes: () => void; recoge: () => void }) {
    this.hoja.hidden = true;
    this.hoja.setAttribute('role', 'dialog');
    this.hoja.setAttribute('aria-label', 'Lo que recuerdo de ti');
    document.body.append(this.hoja);
  }

  get visible() {
    return !this.hoja.hidden;
  }

  /** Los temas salen alrededor del ente. Si aún no hay, lo dice. */
  async ver() {
    this.stats.abiertos++;
    try {
      this.memoria = await json<Memoria>('/api/memoria');
    } catch (err) {
      return this.d.say((err as Error).message);
    }
    const { temas, enlaces, total } = this.memoria;
    if (!total) return this.lista();
    this.d.antes();
    const vistos = temas.slice(0, EN_PANTALLA);
    const nombre = new Map(vistos.map((t) => [t.id, t.nombre]));
    await this.d.corro.mapa(
      vistos.map((t) => ({
        nombre: t.nombre,
        peso: t.n > 7 ? 3 : t.n > 2 ? 2 : 1,
        urgente: false,
        notas: [],
        enlaces: enlaces.flatMap((e) => (e.a === t.id ? (nombre.get(e.b) ?? []) : e.b === t.id ? (nombre.get(e.a) ?? []) : [])),
      })),
      false,
      { nota: (i) => (vistos[i].n === 1 ? '1 recuerdo' : `${vistos[i].n} recuerdos`), alTocar: (i) => void this.lista(vistos[i]) },
    );
  }

  /** Los recuerdos de un tema o, sin tema, todos. */
  async lista(tema?: TemaVisto) {
    const cab = el('div', 'cabecera');
    const cerrar = boton('✕', () => this.cierra(), 'quitar');
    cerrar.setAttribute('aria-label', 'Cerrar');
    cab.append(el('h2', '', tema?.nombre ?? 'Lo que recuerdo de ti'), cerrar);
    const nota = tema ? tema.linea : this.memoria?.retrato;
    const cuerpo = el('div');
    this.hoja.replaceChildren(cab, ...(nota ? [el('p', 'retrato', nota)] : []));
    if (!tema && this.memoria?.total) {
      const busca = el('input');
      busca.type = 'search';
      busca.placeholder = 'Buscar';
      busca.setAttribute('aria-label', 'Buscar en mis recuerdos');
      let t = 0;
      busca.addEventListener('input', () => {
        clearTimeout(t);
        t = window.setTimeout(() => void this.pinta(cuerpo, `q=${encodeURIComponent(busca.value)}`), 250);
      });
      this.hoja.append(busca);
    }
    this.hoja.append(cuerpo);
    this.hoja.hidden = false;
    this.hoja.scrollTop = 0;
    await this.pinta(cuerpo, tema ? `tema=${tema.id}` : '');
  }

  private async pinta(cuerpo: HTMLElement, filtro: string) {
    try {
      const { recuerdos } = await json<{ recuerdos: Recuerdo[] }>(`/api/memoria/recuerdos?${filtro}`);
      const vacio = this.memoria && !this.memoria.activa ? 'Tengo la memoria apagada. Puedes encenderla en Ajustes.' : filtro.length > 2 ? 'No hay nada con eso.' : 'Todavía nada. Aprendo de lo que hablamos, unos minutos después de terminar.';
      cuerpo.replaceChildren(...(recuerdos.length ? recuerdos.map((r) => this.uno(r)) : [el('p', 'retrato', vacio)]));
    } catch (err) {
      cuerpo.replaceChildren(el('p', 'retrato', (err as Error).message));
    }
  }

  private uno(r: Recuerdo): HTMLElement {
    const caja = el('div', `recuerdo${r.hasta ? ' viejo' : ''}`);
    const fallo = (err: unknown) => {
      cuando.textContent = (err as Error).message;
    };
    const cuando = el('p', 'cuando', r.hasta ? `Valió del ${dia(r.desde)} al ${dia(r.hasta)}` : `Desde el ${dia(r.desde)}`);
    const botones = el('div', 'botones');
    if (r.dicho) {
      const origen = boton('De dónde sale', () => {
        origen.replaceWith();
        cuando.after(el('p', 'cuando', `El ${dia(r.cuando!)} dijiste: «${r.dicho}»`));
      });
      botones.append(origen);
    }
    if (!r.hasta) botones.append(boton('Corregir', () => this.corrige(caja, r)));
    botones.append(
      botonSeguro('Olvidar', '¿Seguro? Toca otra vez', async () => {
        try {
          await json(`/api/memoria/recuerdos/${r.id}`, { method: 'DELETE' });
          this.stats.borrados++;
          caja.remove();
          this.d.recoge();
        } catch (err) {
          fallo(err);
        }
      }),
    );
    caja.append(el('p', '', r.texto), cuando, botones);
    return caja;
  }

  private corrige(caja: HTMLElement, r: Recuerdo) {
    const texto = el('textarea');
    texto.value = r.texto;
    texto.maxLength = 300;
    texto.setAttribute('aria-label', 'Corregir el recuerdo');
    const aviso = el('p', 'cuando');
    aviso.setAttribute('role', 'status');
    const botones = el('div', 'botones');
    const vuelve = (x: Recuerdo) => caja.replaceWith(this.uno(x));
    botones.append(
      boton('Guardar', async () => {
        const nuevo = texto.value.trim();
        if (!nuevo || nuevo === r.texto) return vuelve(r);
        try {
          await json(`/api/memoria/recuerdos/${r.id}`, { method: 'PUT', body: JSON.stringify({ texto: nuevo }) });
          this.stats.corregidos++;
          vuelve({ ...r, texto: nuevo });
        } catch (err) {
          aviso.textContent = (err as Error).message;
        }
      }),
      boton('Cancelar', () => vuelve(r)),
    );
    caja.replaceChildren(texto, aviso, botones);
    texto.focus();
  }

  cierra() {
    this.hoja.hidden = true;
  }
}
