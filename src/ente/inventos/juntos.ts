// Compartir una herramienta: la conexión en directo mientras está abierta, la hoja para mandar el enlace y ver con
// quién se comparte, y lo que pasa al abrir el enlace que te mandan. Juntar lo de unos y otros es cosa de guardado.ts.
import { apiFetch } from '../../chat/session';
import { botonSeguro } from '../recuerdos';
import type { Traida } from './inventos';
import { enlacePendiente, olvidaEnlace } from './enlace';
import type { Llega, Miembro } from './guardado';
import { boton, el } from './pintor';

const SIN_LATIDO_MS = 50_000; // el servidor da señales cada 20 s

/** Lo que hacen los demás, según lo hacen. Solo con la herramienta delante. */
export class Directo {
  private de = '';
  private es: EventSource | null = null;
  private perro = 0;
  private otra = 0;
  private fallos = 0;
  readonly stats = { conexiones: 0, llegan: 0 };

  /** @param pierde no se puede conectar: puede que ya no se comparta. Se mira antes de volver a probar */
  constructor(
    private llega: (id: string, s: Llega) => void,
    private pierde: (id: string) => Promise<void>,
  ) {}
  get conectado() {
    return this.es?.readyState === EventSource.OPEN;
  }
  /** La que hay que seguir ('': ninguna). */
  sigue(id: string) {
    if (id === this.de && (this.es || this.otra)) return;
    this.corta();
    this.de = id;
    this.fallos = 0;
    if (id) this.conecta();
  }
  /** Ha vuelto la red. */
  reintenta() {
    if (!this.de || this.conectado) return;
    this.corta();
    this.conecta();
  }
  private corta() {
    clearTimeout(this.perro);
    clearTimeout(this.otra);
    this.otra = 0;
    this.es?.close();
    this.es = null;
  }
  private conecta() {
    const id = this.de;
    const es = (this.es = new EventSource(`/api/juntos/${encodeURIComponent(id)}/vivo`));
    this.stats.conexiones++;
    this.vigila();
    es.onmessage = (e) => {
      if (this.es !== es) return;
      this.fallos = 0;
      this.vigila();
      const s = JSON.parse(e.data as string) as Llega & { late?: 1 };
      if (s.late) return;
      this.stats.llegan++;
      if (!s.junto) this.corta();
      this.llega(id, s);
    };
    es.onerror = () => {
      // si solo se ha cortado, el navegador vuelve solo; si el servidor ha dicho que no, no
      if (this.es === es && es.readyState === EventSource.CLOSED) this.luego();
    };
  }
  /** Una conexión puede quedarse muda sin que nadie avise (el móvil ha cambiado de red). */
  private vigila() {
    clearTimeout(this.perro);
    this.perro = window.setTimeout(() => this.luego(), SIN_LATIDO_MS);
  }
  private luego() {
    this.corta();
    const id = this.de;
    this.otra = window.setTimeout(async () => {
      await this.pierde(id).catch(() => undefined);
      if (this.de !== id || this.es) return;
      this.otra = 0;
      this.conecta();
    }, Math.min(30_000, 1500 * 2 ** this.fallos++));
  }
}

export const nombres = (gente: Miembro[]) => {
  const xs = gente.filter((x) => !x.yo).map((x) => x.nombre);
  return xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}`;
};
async function pide<T>(ruta: string, cuerpo: object = {}): Promise<T> {
  const r = await apiFetch(`/api/juntos${ruta}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) }).catch(() => null);
  if (!r) throw new Error('No hay conexión. Prueba otra vez.');
  const d = (await r.json().catch(() => ({}))) as { error?: string };
  if (!r.ok) throw Object.assign(new Error(d.error || 'No se ha podido. Prueba otra vez.'), { codigo: r.status });
  return d as T;
}

interface Deps {
  /** cómo se llama quien usa este móvil: es lo que verán los demás */
  yo: () => string;
  /** con quién comparte ahora la abierta (null: con nadie, no se comparte) */
  gente: () => { gente: Miembro[]; enlaces: number } | null;
  nombre: () => string;
  /** sube lo pendiente y da un enlace nuevo */
  enlace: () => Promise<string>;
  /** lo que contesta el servidor sobre la abierta */
  llega: (id: string, s: Llega) => void;
  abre: (t: Traida) => boolean;
  saca: (id: string) => Promise<boolean>;
  dice: (t: string) => void;
}

export class HojaJuntos {
  private hoja = el('div', 'ente-ajustes ente-juntos');
  private foco: HTMLElement | null = null;
  private de = '';
  private url = '';
  /** lo último que se ha dicho en la hoja, y con quién se pintó */
  private dicho = '';
  private pintada = '';

  constructor(private d: Deps) {
    this.hoja.hidden = true;
    this.hoja.setAttribute('role', 'dialog');
    this.hoja.setAttribute('aria-modal', 'true');
    this.hoja.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return this.cierra();
      if (e.key !== 'Tab') return;
      // con el teclado no se sale a lo que hay debajo
      const bs = [...this.hoja.querySelectorAll('button')].filter((b) => !b.disabled);
      const [va, sigue] = e.shiftKey ? [bs[0], bs.at(-1)] : [bs.at(-1), bs[0]];
      if (document.activeElement !== va) return;
      e.preventDefault();
      sigue?.focus();
    });
    document.body.append(this.hoja);
  }
  get visible() {
    return !this.hoja.hidden;
  }
  cierra() {
    if (!this.visible) return;
    this.hoja.hidden = true;
    this.de = '';
    if (this.foco?.isConnected && this.foco.checkVisibility()) this.foco.focus({ preventScroll: true });
  }
  private ensena(titulo: string, ...hijos: HTMLElement[]) {
    const estaba = this.visible;
    if (!estaba) this.foco = document.activeElement as HTMLElement | null;
    const cab = el('div', 'cabecera');
    const cerrar = boton('quitar', '✕', () => this.cierra());
    cerrar.setAttribute('aria-label', 'Cerrar');
    cab.append(el('h2', '', titulo), cerrar);
    this.hoja.setAttribute('aria-label', titulo);
    this.hoja.replaceChildren(cab, ...hijos);
    this.hoja.hidden = false;
    if (estaba && this.hoja.contains(document.activeElement)) return;
    if (!estaba) this.hoja.scrollTop = 0;
    cerrar.focus({ preventScroll: true });
  }

  // ---------- compartir la abierta ----------
  abre(id: string) {
    this.de = id;
    this.url = '';
    this.pinta();
  }
  /** Ha llegado algo con la hoja abierta. Solo se repinta si cambia quién está: si no, se perdería un «¿Seguro?» a medias. */
  refresca(id: string) {
    if (this.visible && this.de === id && this.pintada !== this.quienes()) this.pinta(this.dicho);
  }
  private quienes() {
    const c = this.d.gente();
    return JSON.stringify(c && [c.gente, c.enlaces]);
  }
  private pinta(dicho = '') {
    const { de: id } = this;
    const c = this.d.gente();
    this.dicho = dicho;
    this.pintada = this.quienes();
    const nota = el('p', 'uso-avisos', dicho);
    nota.setAttribute('role', 'status');
    /** Hace algo; si no sale, lo dice y deja la hoja como estaba. */
    const haz = async (fn: () => Promise<string | void>) => {
      if (this.hoja.classList.contains('ocupada')) return; // dos toques seguidos son uno
      let t = '';
      this.hoja.classList.add('ocupada');
      try {
        t = (await fn()) || '';
      } catch (err) {
        t = (err as Error).message;
      }
      this.hoja.classList.remove('ocupada');
      if (this.visible && this.de === id) this.pinta(t);
    };
    const a = async (que: string, cuerpo?: object) => this.d.llega(id, await pide<Llega>(`/${encodeURIComponent(id)}/${que}`, cuerpo));
    const manda = boton('accion cerrar', c && nombres(c.gente) ? 'Invitar a otra persona' : 'Mandar el enlace', () =>
      void haz(async () => {
        this.url ||= `${location.origin}/#junto=${await this.d.enlace()}`;
        const text = `Te comparto «${this.d.nombre()}». Ábrelo y lo vemos a la vez:`;
        if ('share' in navigator) {
          try {
            await navigator.share({ text, url: this.url });
            this.url = '';
            return 'Enlace mandado.';
          } catch (err) {
            // ha cerrado el menú, o el móvil no lo abre sin otro toque: el enlace queda a la vista
            return (err as Error).name === 'AbortError' ? '' : 'Ya está listo: toca otra vez para mandarlo, o cópialo de aquí.';
          }
        }
        try {
          await (navigator as Navigator).clipboard.writeText(this.url);
          return 'Enlace copiado. Mándaselo a quien quieras.';
        } catch {
          return 'Copia el enlace y mándaselo a quien quieras.';
        }
      }),
    );
    const enlace = this.url ? [el('div', 'enlace', this.url)] : [];
    if (!c)
      return this.ensena('Compartir', el('p', 'uso', `Quien abra el enlace con su cuenta tendrá esta herramienta: veréis lo mismo y la podréis cambiar a la vez. De ti solo verá tu nombre, ${this.d.yo()}.`), manda, ...enlace, nota);
    const yo = c.gente.find((x) => x.yo);
    const lista = el('ul', 'juntos-gente');
    for (const x of c.gente) {
      const li = el('li');
      li.append(el('span', '', x.yo ? `${x.nombre} (tú)` : x.nombre));
      if (yo?.creo && !x.yo) {
        const b = botonSeguro('Quitar', '¿Seguro?', () => void haz(async () => ((this.url = ''), await a('quitar', { quien: x.id }), `${x.nombre} ya no está. Se queda con una copia.`)));
        b.setAttribute('aria-label', `Quitar a ${x.nombre}`);
        li.append(b);
      }
      lista.append(li);
    }
    const solo = c.gente.length < 2;
    this.ensena(
      solo ? 'Compartir' : 'Con quién la compartes',
      ...(solo ? [el('p', 'uso', 'Todavía no ha entrado nadie. El enlace vale siete días.')] : [lista]),
      manda,
      ...enlace,
      nota,
      ...(c.enlaces ? [botonSeguro('Anular los enlaces mandados', '¿Seguro? Quien no haya entrado ya no podrá', () => void haz(async () => ((this.url = ''), await a('anular'), 'Los enlaces de antes ya no valen.')), 'accion tenue')] : []),
      botonSeguro(yo?.creo ? 'Dejar de compartir' : 'Salirme', yo?.creo ? (solo ? '¿Seguro?' : '¿Seguro? Cada persona se queda con la suya') : '¿Seguro? Te quedas con una copia', () => void haz(async () => {
        await a('dejar');
        this.cierra();
      }), 'accion tenue'),
    );
  }

  // ---------- abrir el enlace de otra persona ----------
  /** Si hay un enlace esperando: se pregunta antes de entrar, porque los demás verán su nombre. */
  async atiende() {
    const llave = enlacePendiente();
    if (!llave) return;
    let q: { nombre: string; icono: string; con: string[]; id?: string };
    try {
      q = await pide('/mirar', { llave });
    } catch (err) {
      if ((err as { codigo?: number }).codigo === 404) olvidaEnlace(); // sin red se guarda para la próxima
      return this.d.dice((err as Error).message);
    }
    if (q.id) {
      olvidaEnlace();
      if (!(await this.d.saca(q.id).catch(() => false))) this.d.dice('No he podido abrirla. Está en tus herramientas');
      return;
    }
    const nota = el('p', 'uso-avisos');
    nota.setAttribute('role', 'status');
    const entra = boton('accion cerrar', 'Unirme', async () => {
      entra.disabled = true;
      nota.textContent = '';
      try {
        const t = await pide<Traida>('/unirse', { llave });
        olvidaEnlace();
        this.cierra();
        this.d.abre(t);
      } catch (err) {
        if ((err as { codigo?: number }).codigo === 404) olvidaEnlace();
        nota.textContent = (err as Error).message;
        entra.disabled = false;
      }
    });
    const no = boton('accion tenue', 'Ahora no', () => {
      olvidaEnlace();
      this.cierra();
    });
    this.de = '';
    const de = nombres(q.con.map((nombre) => ({ id: '', nombre })));
    this.ensena(`${q.icono} ${q.nombre}`.trim(), el('p', 'uso', `${de} ${q.con.length > 1 ? 'la comparten' : 'la comparte'} contigo. Veréis lo mismo y la podréis cambiar a la vez. De ti solo se verá tu nombre, ${this.d.yo()}.`), entra, no, nota);
  }
}
