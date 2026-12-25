// El bolsillo: las herramientas que el ente ha montado para la persona. Se abren, se fijan, se renombran
// y se borran (con un segundo toque). Vacío, propone algunas para empezar.
import { apiFetch } from '../../chat/session';
import { botonSeguro } from '../recuerdos';
import { boton, el } from './pintor';

export interface EnBolsillo {
  id: string;
  nombre: string;
  icono: string;
  resumen: string;
  fijado: boolean;
  usado?: string | number;
}
interface Deps {
  abre: (id: string) => Promise<boolean>;
  /** se ha renombrado, fijado o borrado (borrado: null) */
  cambia: (id: string, c: { nombre?: string; fijado?: boolean } | null) => void;
  pide: (texto: string) => void;
  /** deja escribir lo que se quiera pedir */
  escribe: () => void;
}

/** Para empezar: una de cada clase. */
export const EJEMPLOS = ['Un marcador para jugar al ping-pong', 'Repartir la cuenta de una cena entre amigos', 'Una rutina de estiramientos con descansos', 'Una balanza para decidir si cambio de trabajo', 'Un tres en raya para dos'];

const api = async (ruta: string, method = 'GET', cuerpo?: object) => {
  const r = await apiFetch(`/api/inventos${ruta}`, { method, ...(cuerpo && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }) });
  const d = (await r.json().catch(() => ({}))) as { error?: string };
  if (!r.ok) throw new Error(d.error || 'No se ha podido. Prueba otra vez.');
  return d;
};

export class Bolsillo {
  lista: EnBolsillo[] = [];
  private hoja = el('div', 'ente-ajustes ente-bolsillo');
  private cuerpo = el('div', 'bolsillo-cuerpo');
  private foco: HTMLElement | null = null;
  private desplegada = '';

  constructor(private d: Deps) {
    this.hoja.hidden = true;
    this.hoja.setAttribute('role', 'dialog');
    this.hoja.setAttribute('aria-modal', 'true');
    this.hoja.setAttribute('aria-label', 'Tus herramientas');
    this.hoja.addEventListener('keydown', (e) => e.key === 'Escape' && this.cierra());
    document.body.append(this.hoja);
  }
  get visible() {
    return !this.hoja.hidden;
  }

  async ver(lista?: EnBolsillo[]) {
    if (!this.visible) this.foco = document.activeElement as HTMLElement | null;
    this.desplegada = '';
    const cab = el('div', 'cabecera');
    const cerrar = boton('quitar', '✕', () => this.cierra());
    cerrar.setAttribute('aria-label', 'Cerrar');
    cab.append(el('h2', '', 'Tus herramientas'), cerrar);
    this.hoja.replaceChildren(cab, this.cuerpo);
    this.hoja.hidden = false;
    this.hoja.scrollTop = 0;
    cerrar.focus({ preventScroll: true });
    if (lista) this.lista = lista;
    // lo que ya se sabía se ve al momento; mientras tanto se pide lo último
    if (this.lista.length) this.pinta();
    else this.cuerpo.replaceChildren(el('p', 'retrato', 'Un momento…'));
    if (!lista) await this.baja();
    else this.pinta();
  }
  private async baja() {
    try {
      this.lista = ((await api('')) as { inventos: EnBolsillo[] }).inventos ?? [];
      if (this.visible) this.pinta();
    } catch (err) {
      if (this.lista.length || !this.visible) return;
      const p = el('p', 'retrato', navigator.onLine === false ? 'Sin conexión no puedo sacar tus herramientas.' : (err as Error).message);
      this.cuerpo.replaceChildren(p, boton('accion', 'Probar otra vez', () => void this.ver()));
    }
  }
  /** Lo ha cambiado el ente (por voz) con la hoja abierta. */
  refresca() {
    if (this.visible) void this.baja();
  }
  cierra() {
    if (!this.visible) return;
    this.hoja.hidden = true;
    if (this.foco?.isConnected && this.foco.checkVisibility()) this.foco.focus({ preventScroll: true });
  }

  private pinta() {
    if (!this.lista.length) return this.vacio();
    const [fijas, otras] = [this.lista.filter((x) => x.fijado), this.lista.filter((x) => !x.fijado)];
    const partes: HTMLElement[] = [];
    if (fijas.length) partes.push(el('h3', '', 'Guardadas'), ...fijas.map((x) => this.una(x)));
    if (otras.length) partes.push(...(fijas.length ? [el('h3', '', 'Recientes')] : []), ...otras.map((x) => this.una(x)));
    const otra = boton('accion cerrar', 'Pedir una nueva', () => {
      this.cierra();
      this.d.escribe();
    });
    partes.push(otra);
    this.cuerpo.replaceChildren(...partes);
  }

  private vacio() {
    const ideas = el('div', 'bolsillo-ideas');
    for (const t of EJEMPLOS)
      ideas.append(
        boton('idea', t, () => {
          this.cierra();
          this.d.pide(`Hazme esta herramienta: ${t.charAt(0).toLowerCase()}${t.slice(1)}`);
        }),
      );
    this.cuerpo.replaceChildren(el('p', 'retrato', 'Aún no tienes ninguna. Dime qué necesitas y me convierto en ello. Por ejemplo:'), ideas, boton('accion cerrar', 'Pedir otra cosa', () => {
      this.cierra();
      this.d.escribe();
    }));
  }

  private una(x: EnBolsillo): HTMLElement {
    const caja = el('div', 'bolsillo-una');
    const fila = el('div', 'bolsillo-fila');
    const abre = boton('bolsillo-abre', '', async () => {
      nota.textContent = '';
      abre.disabled = true;
      const ok = await this.d.abre(x.id).catch(() => false);
      abre.disabled = false;
      if (ok) this.cierra();
      else nota.textContent = 'No he podido abrirla. Prueba otra vez.';
    });
    const icono = el('span', 'bolsillo-icono', x.icono || '·');
    icono.setAttribute('aria-hidden', 'true');
    const textos = el('span', 'bolsillo-textos');
    textos.append(el('span', 'bolsillo-nombre', x.nombre), ...(x.resumen ? [el('span', 'bolsillo-resumen', x.resumen)] : []));
    abre.append(icono, textos);
    const nota = el('p', 'inv-error');
    nota.setAttribute('role', 'status');
    const mas = boton('bolsillo-mas', '···', () => {
      this.desplegada = this.desplegada === x.id ? '' : x.id;
      this.pinta();
      if (this.desplegada) this.cuerpo.querySelector<HTMLElement>('.bolsillo-botones button')?.focus({ preventScroll: true });
    });
    mas.setAttribute('aria-label', `Más opciones de ${x.nombre}`);
    mas.setAttribute('aria-expanded', String(this.desplegada === x.id));
    fila.append(abre, mas);
    caja.append(fila);
    const intenta = async (fn: () => Promise<unknown>, luego: () => void) => {
      try {
        await fn();
        luego();
        this.pinta();
      } catch (err) {
        nota.textContent = (err as Error).message;
      }
    };
    if (this.desplegada === x.id) {
      const b = el('div', 'bolsillo-botones');
      b.append(
        boton('', x.fijado ? 'No guardar' : 'Guardar', () =>
          void intenta(
            () => api(`/${encodeURIComponent(x.id)}`, 'POST', { fijado: !x.fijado }),
            () => {
              x.fijado = !x.fijado;
              this.desplegada = '';
              this.d.cambia(x.id, { fijado: x.fijado });
            },
          ),
        ),
        boton('', 'Renombrar', () => {
          const f = el('form', 'bolsillo-renombra');
          const i = el('input');
          i.type = 'text';
          i.value = x.nombre;
          i.maxLength = 40;
          i.setAttribute('aria-label', 'Nombre nuevo');
          i.enterKeyHint = 'done';
          const ok = el('button', '', 'Listo');
          ok.type = 'submit';
          f.append(i, ok);
          f.addEventListener('submit', (e) => {
            e.preventDefault();
            const nombre = i.value.trim();
            if (!nombre) return i.focus();
            void intenta(
              () => (nombre === x.nombre ? Promise.resolve() : api(`/${encodeURIComponent(x.id)}`, 'POST', { nombre })),
              () => {
                x.nombre = nombre;
                this.desplegada = '';
                this.d.cambia(x.id, { nombre });
              },
            );
          });
          b.replaceWith(f);
          i.focus();
          i.select();
        }),
        botonSeguro('Borrar', '¿Seguro? Toca otra vez', () =>
          void intenta(
            () => api(`/${encodeURIComponent(x.id)}`, 'DELETE'),
            () => {
              this.lista = this.lista.filter((y) => y.id !== x.id);
              this.d.cambia(x.id, null);
            },
          ),
        ),
      );
      caja.append(b);
    }
    caja.append(nota);
    return caja;
  }
}
