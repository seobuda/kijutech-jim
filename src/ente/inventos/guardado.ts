// Lo apuntado en las herramientas llega siempre a la cuenta: se sube agrupado, al irse de la app y, si
// falla la red, se queda en cola en el móvil hasta que vuelva. Aquí vive también la copia de la que
// está abierta, para seguir donde estaba si el móvil recarga la app.
import type { Estado } from '../../../shared/inventos/motor.js';
import { apiFetch } from '../../chat/session';

export interface Ficha {
  id: string;
  nombre: string;
  icono: string;
  fijado: boolean;
  plan?: string;
}
export interface Copia extends Ficha {
  spec: unknown;
  estado: Estado;
  abierta: boolean;
  conecta?: number;
}

const COLA = 'ente-inventos-cola';
const COPIA = 'ente-invento';
const ESPERA_MS = 700;

function lee<T>(k: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(k) ?? 'null') as T | null;
  } catch {
    return null;
  }
}
function pon(k: string, v: unknown) {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* sin almacenamiento: dura lo que la pestaña */
  }
}

export class Guardado {
  readonly stats = { subidas: 0, fallos: 0 };
  /** de las que son de un plan: lo último que se ha visto de lo que ponen las demás */
  readonly conecta = new Map<string, number>();
  /** ha subido y vuelve cambiada; false si aún no se ha podido poner */
  alConectar: ((id: string, enviado: Estado, r: { estado: Estado; conecta: number; conectado?: string[]; fuera?: boolean }) => boolean) | null = null;
  private de = '';
  private cola = new Map<string, Estado>();
  private copia: Copia | null = null;
  private espera = 0;
  private reintento = 0;
  private subiendo: Promise<void> | null = null;

  constructor() {
    window.addEventListener('online', () => void this.sube());
    window.addEventListener('pagehide', () => this.vete());
    document.addEventListener('visibilitychange', () => (document.hidden ? this.vete() : void this.sube()));
  }

  /** Al entrar: lo que quedó por subir (si era de otra persona, se tira) y la copia de la abierta. */
  entra(persona: string): Copia | null {
    this.de = persona;
    const c = lee<{ de: string; estados: Record<string, Estado>; conecta?: Record<string, number> }>(COLA);
    if (c?.de === persona) for (const [id, n] of Object.entries(c.conecta ?? {})) this.conecta.set(id, n);
    if (c?.de === persona) for (const [id, e] of Object.entries(c.estados ?? {})) this.cola.set(id, e);
    const a = lee<Copia & { de: string }>(COPIA);
    this.copia = a?.de === persona ? a : null;
    if (this.copia?.conecta !== undefined && !this.conecta.has(this.copia.id)) this.conecta.set(this.copia.id, this.copia.conecta);
    this.escribe(); // lo que fuera de otra persona se borra del móvil
    if (this.cola.size) void this.sube();
    return this.copia;
  }
  olvida() {
    clearTimeout(this.espera);
    clearTimeout(this.reintento);
    this.cola.clear();
    this.conecta.clear();
    this.copia = null;
    pon(COLA, null);
    pon(COPIA, null);
  }

  get pendientes() {
    return [...this.cola.keys()];
  }
  estadoPendiente(id: string) {
    return this.cola.get(id);
  }
  quita(id: string) {
    this.cola.delete(id);
    if (this.copia?.id === id) this.copia = null;
    this.escribe();
  }

  recuerda(c: Copia | null) {
    this.copia = c;
    this.escribe();
  }
  /** Ha cambiado: se sube dentro de un momento, junto con lo que venga detrás. */
  marca(id: string, estado: Estado) {
    this.cola.set(id, estado);
    if (this.copia?.id === id) this.copia.estado = estado;
    clearTimeout(this.espera);
    this.espera = window.setTimeout(() => {
      this.escribe();
      void this.sube();
    }, ESPERA_MS);
  }

  /** Lo que ha puesto otra del plan: ya está en el servidor, no hay que subirlo. */
  adopta(id: string, estado: Estado) {
    if (this.cola.has(id)) this.cola.set(id, estado);
    if (this.copia?.id === id) this.copia.estado = estado;
  }

  private escribe() {
    if (!this.de) return;
    pon(COLA, this.cola.size ? { de: this.de, estados: Object.fromEntries(this.cola), conecta: Object.fromEntries([...this.conecta].filter(([id]) => this.cola.has(id))) } : null);
    pon(COPIA, this.copia && { ...this.copia, conecta: this.conecta.get(this.copia.id), de: this.de });
  }
  private vete() {
    if (!this.de) return;
    clearTimeout(this.espera);
    this.escribe();
    for (const [id, e] of this.cola) void this.uno(id, e);
  }

  /** Sube lo que falte, de uno en uno. */
  sube(): Promise<void> {
    clearTimeout(this.espera);
    this.subiendo ??= this.vuelta().finally(() => (this.subiendo = null));
    return this.subiendo;
  }
  private async vuelta() {
    clearTimeout(this.reintento);
    for (let vueltas = 0; this.cola.size && vueltas < 20; vueltas++) {
      const [id, e] = this.cola.entries().next().value!;
      if (!(await this.uno(id, e))) {
        this.stats.fallos++;
        this.escribe();
        this.reintento = window.setTimeout(() => void this.sube(), Math.min(60_000, 3000 * 2 ** Math.min(5, this.stats.fallos)));
        return;
      }
    }
    this.stats.fallos = 0;
    this.escribe();
  }
  private async uno(id: string, estado: Estado): Promise<boolean> {
    try {
      const body = JSON.stringify({ estado, conecta: this.conecta.get(id) });
      // keepalive: que llegue aunque se cierre la app (el navegador solo lo admite hasta 64 KB)
      const r = await apiFetch(`/api/inventos/${encodeURIComponent(id)}/estado`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 20_000 });
      // si el servidor falla se insiste; si dice que no (ya no existe), no
      if (r.status >= 500 || r.status === 429) return false;
      this.stats.subidas++;
      if (this.cola.get(id) === estado) this.cola.delete(id);
      if (r.status === 200) {
        const d = (await r.json()) as { estado: Estado; conecta: number; conectado?: string[]; fuera?: boolean };
        if (d?.estado && this.alConectar?.(id, estado, d) !== false) this.conecta.set(id, d.conecta);
      }
      return true;
    } catch {
      return false;
    }
  }
}
