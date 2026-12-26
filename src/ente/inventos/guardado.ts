// Lo apuntado en las herramientas llega siempre a la cuenta: se sube agrupado, al irse de la app y, si
// falla la red, se queda en cola en el móvil hasta que vuelva. Aquí vive también la copia de la que
// está abierta, para seguir donde estaba si el móvil recarga la app.
//
// Las compartidas van aparte: se manda lo que ha cambiado (de esto a esto) y lo que contesta el servidor, o llega en
// directo, se junta con lo que aún no se ha mandado. Las cuentas de eso están en shared/inventos/mezcla.js.
import { comun, empaqueta, es, mezcla, recibe, type Comun } from '../../../shared/inventos/mezcla.js';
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

export interface Miembro {
  id: string;
  nombre: string;
  yo?: boolean;
  /** quien la compartió: puede quitar a otros y dejar de compartirla para todos */
  creo?: boolean;
}
export interface DeJunto {
  version: number;
  forma: number;
  gente: Miembro[];
  envios: string[];
  enlaces: number;
}
/** Lo que dice el servidor de una compartida. Sin `junto`: ya no lo es. */
export interface Llega {
  estado?: Estado;
  icono?: string;
  spec?: unknown;
  junto?: DeJunto;
  suelta?: 'fuera' | 'cerrada' | 'yo';
  envios?: string[];
  /** si además es de un plan (ver `conecta` en Copia), y en cuáles ha cambiado algo de rebote */
  conecta?: number;
  conectado?: string[];
  fuera?: boolean;
  borrada?: boolean;
  error?: string;
}
type Compartida = Comun & Pick<DeJunto, 'forma' | 'gente' | 'enlaces'>;

const COLA = 'ente-inventos-cola';
const COPIA = 'ente-invento';
const ESPERA_MS = 700;
const DIRECTO_MS = 260; // una compartida se manda enseguida, aunque se siga tocando
const numero = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), (x) => x.toString(36)).join('-');
const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms));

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
  private comunes = new Map<string, Compartida>();
  private copia: Copia | null = null;
  /** ha llegado algo de una compartida: su estado ya está junto con lo de aquí */
  alLlegar: (id: string, s: Llega, estado: Estado) => void = () => undefined;
  private ultimo = 0;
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
    const c = lee<{ de: string; estados: Record<string, Estado>; comunes?: Record<string, Compartida>; conecta?: Record<string, number> }>(COLA);
    if (c?.de === persona) for (const [id, n] of Object.entries(c.conecta ?? {})) this.conecta.set(id, n);
    if (c?.de === persona) for (const [id, e] of Object.entries(c.estados ?? {})) this.cola.set(id, e);
    if (c?.de === persona) for (const [id, x] of Object.entries(c.comunes ?? {})) this.comunes.set(id, x);
    const a = lee<Copia & { de: string }>(COPIA);
    this.copia = a?.de === persona ? a : null;
    if (this.copia?.conecta !== undefined && !this.conecta.has(this.copia.id)) this.conecta.set(this.copia.id, this.copia.conecta);
    this.escribe(); // lo que fuera de otra persona se borra del móvil
    if (this.pendientes.length) void this.sube();
    return this.copia;
  }
  olvida() {
    clearTimeout(this.espera);
    clearTimeout(this.reintento);
    this.cola.clear();
    this.comunes.clear();
    this.conecta.clear();
    this.copia = null;
    pon(COLA, null);
    pon(COPIA, null);
  }

  get pendientes() {
    return [...this.cola.keys(), ...this.sinMandar()];
  }
  estadoPendiente(id: string) {
    return this.cola.get(id) ?? this.comunes.get(id)?.estado;
  }
  quita(id: string) {
    this.cola.delete(id);
    this.comunes.delete(id);
    if (this.copia?.id === id) this.copia = null;
    this.escribe();
  }

  // ---------- las compartidas ----------
  compartida(id: string) {
    return this.comunes.get(id);
  }
  private sinMandar() {
    return [...this.comunes].filter(([, c]) => c.envios.length || !es(c.sombra, c.estado)).map(([id]) => id);
  }
  /**
   * Junta lo que dice el servidor con lo de aquí y devuelve cómo queda. `base`: lo último que se sabe que tenía el
   * servidor, si aquí todavía no se sabía que se comparte.
   */
  junta(id: string, s: Llega, base?: Estado): Estado {
    let c = this.comunes.get(id);
    const suyo = s.estado!;
    if (s.conecta !== undefined) this.conecta.set(id, s.conecta);
    if (!s.junto) {
      if (!c) return suyo;
      // ya no se comparte: lo que faltara por mandar va a su copia
      const { estado } = recibe({ ...c, version: 0 }, { version: 1, estado: suyo, envios: s.envios ?? [] });
      this.comunes.delete(id);
      if (!es(estado, suyo)) this.marca(id, estado);
      this.escribe();
      return estado;
    }
    const { version, forma, gente, envios, enlaces } = s.junto;
    if (!c) {
      const local = this.cola.get(id) ?? (this.copia?.id === id ? this.copia.estado : undefined);
      c = { ...comun({ version, estado: suyo }), forma, gente, enlaces };
      // sin base, lo que hubiera en cola sigue en ella: el servidor sabrá juntarlo
      if (base) this.cola.delete(id);
      if (base && local) c.estado = mezcla(base, local, suyo);
    } else if (version >= c.version) c = { ...recibe(c, { version, estado: suyo, envios }), forma, gente, enlaces };
    this.comunes.set(id, c);
    if (this.copia?.id === id) this.copia.estado = c.estado;
    this.escribe();
    if (!es(c.sombra, c.estado)) this.pronto();
    return c.estado;
  }
  llega(id: string, s: Llega, base?: Estado) {
    if (s.borrada) this.quita(id);
    else if (!s.estado) return;
    this.alLlegar(id, s, s.borrada ? { datos: {}, cronos: {} } : this.junta(id, s, base));
  }
  /** Se ha acabado una cuenta atrás. No lo ha hecho esta persona: le pasa a todos, y el servidor ya lo cuenta. */
  pasa(id: string, fn: (e: Estado) => Estado) {
    const c = this.comunes.get(id);
    if (c) this.comunes.set(id, { ...c, estado: fn(c.estado), sombra: fn(c.sombra) });
  }
  /** Para acompañar a un mensaje: lo que el servidor no sepa, en envíos (si llegan también por su lado, cuentan una vez). */
  envios(id: string) {
    const c = this.comunes.get(id);
    if (!c) return undefined;
    const n = empaqueta(c, numero());
    this.comunes.set(id, n);
    return n.envios;
  }
  private pronto() {
    if (this.espera) return;
    this.espera = window.setTimeout(() => {
      this.espera = 0;
      this.escribe();
      void this.sube();
    }, DIRECTO_MS);
  }

  recuerda(c: Copia | null) {
    this.copia = c;
    const faltan = this.sinMandar();
    for (const id of [...this.comunes.keys()]) if (id !== c?.id && !faltan.includes(id)) this.comunes.delete(id);
    this.escribe();
  }
  /** Ha cambiado: se sube dentro de un momento, junto con lo que venga detrás. */
  marca(id: string, estado: Estado) {
    if (this.copia?.id === id) this.copia.estado = estado;
    const c = this.comunes.get(id);
    if (c) {
      this.comunes.set(id, { ...c, estado });
      return this.pronto();
    }
    this.cola.set(id, estado);
    clearTimeout(this.espera);
    this.espera = window.setTimeout(() => {
      this.espera = 0;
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
    pon(COLA, this.cola.size || this.comunes.size ? { de: this.de, estados: Object.fromEntries(this.cola), conecta: Object.fromEntries([...this.conecta].filter(([id]) => this.cola.has(id))), ...(this.comunes.size && { comunes: Object.fromEntries(this.comunes) }) } : null);
    pon(COPIA, this.copia && { ...this.copia, conecta: this.conecta.get(this.copia.id), de: this.de });
  }
  private vete() {
    if (!this.de) return;
    clearTimeout(this.espera);
    this.espera = 0;
    const van = this.sinMandar().map((id) => [id, this.envios(id)!] as const); // antes de escribir: se repetirán con el mismo número
    this.escribe();
    for (const [id, e] of this.cola) void this.uno(id, e);
    for (const [id, es] of van) for (const e of es) void this.comun(id, e);
  }

  /** Sube lo que falte, de uno en uno. */
  sube(): Promise<void> {
    clearTimeout(this.espera);
    this.espera = 0;
    this.subiendo ??= this.vuelta().finally(() => (this.subiendo = null));
    return this.subiendo;
  }
  private async vuelta() {
    clearTimeout(this.reintento);
    for (let vueltas = 0; vueltas < 20; vueltas++) {
      const [propia] = this.cola;
      const [comun] = this.sinMandar();
      if (!propia && !comun) break;
      if (!propia) {
        const falta = this.ultimo + DIRECTO_MS - Date.now();
        if (falta > 0) await espera(falta);
        this.ultimo = Date.now();
      }
      const envio = propia ? undefined : this.envios(comun)?.[0];
      if (!propia && !envio) continue; // mientras tanto ha dejado de compartirse, o ya había llegado
      if (envio) this.escribe();
      if (!(await (propia ? this.uno(...propia) : this.comun(comun, envio!)))) {
        this.stats.fallos++;
        this.escribe();
        this.reintento = window.setTimeout(() => void this.sube(), Math.min(60_000, 3000 * 2 ** Math.min(5, this.stats.fallos)));
        return;
      }
    }
    this.stats.fallos = 0;
    this.escribe();
    if (this.pendientes.length) this.pronto();
  }
  private async uno(id: string, estado: Estado): Promise<boolean> {
    try {
      const body = JSON.stringify({ estado, conecta: this.conecta.get(id) });
      // keepalive: que llegue aunque se cierre la app (el navegador solo lo admite hasta 64 KB)
      const r = await apiFetch(`/api/inventos/${encodeURIComponent(id)}/estado`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 20_000 });
      // si el servidor falla se insiste; si dice que no (ya no existe), no
      if (r.status >= 500 || r.status === 429) return false;
      this.stats.subidas++;
      const s = r.status === 200 ? ((await r.json().catch(() => null)) as Llega | null) : null;
      if (s?.junto) this.llega(id, s, estado); // se ha compartido desde otro aparato
      if (this.cola.get(id) === estado) this.cola.delete(id);
      // de un plan: puede volver cambiada de rebote
      if (s?.estado && !s.junto && s.conecta !== undefined && this.alConectar?.(id, estado, { estado: s.estado, conecta: s.conecta, conectado: s.conectado, fuera: s.fuera }) !== false) this.conecta.set(id, s.conecta);
      return true;
    } catch {
      return false;
    }
  }
  private async comun(id: string, e: Comun['envios'][0]): Promise<boolean> {
    try {
      const body = JSON.stringify({ ...e, forma: this.comunes.get(id)?.forma, ahora: Date.now() });
      const ruta = `/api/inventos/${encodeURIComponent(id)}`;
      const r = await apiFetch(`${ruta}/estado`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 20_000 });
      if (r.status >= 500 || r.status === 429 || r.status === 401) return false;
      this.stats.subidas++;
      if (r.ok) this.llega(id, (await r.json()) as Llega);
      else if (r.status === 404) this.llega(id, { borrada: true });
      else {
        // no lo admite (ya no cabe más): vale lo del servidor
        const error = ((await r.json().catch(() => ({}))) as { error?: string }).error;
        const v = await apiFetch(ruta);
        if (!v.ok) return false;
        this.comunes.delete(id);
        this.llega(id, { ...((await v.json()) as Llega), error });
      }
      return true;
    } catch {
      return false;
    }
  }
}
