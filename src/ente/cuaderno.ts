// Permiso para guardar lo que se habla (y así mejorar el ente) y medida de la fluidez en este móvil.
// La elección vive en el móvil; el servidor solo guarda texto si aquí se ha dicho que sí.
import { apiFetch } from '../chat/session';
import { diag } from '../diag';

const ID_KEY = 'ente-cuaderno-id';
const PERMISO_KEY = 'ente-cuaderno';

function lee(k: string) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
function escribe(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* sin almacenamiento: se volverá a preguntar */
  }
}
const post = (url: string, body: object) =>
  apiFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

export class Cuaderno {
  private id: string;
  private eleccion: boolean | null;

  constructor() {
    const v = lee(PERMISO_KEY);
    this.eleccion = v === 'si' ? true : v === 'no' ? false : null;
    const id = lee(ID_KEY);
    this.id = id && /^[a-f0-9]{32}$/.test(id) ? id : [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
    escribe(ID_KEY, this.id);
  }

  get preguntado() {
    return this.eleccion !== null;
  }
  get permiso() {
    return this.eleccion === true;
  }

  /** Cambia la elección. false si el servidor no se ha enterado (entonces no cambia nada). */
  async elige(permiso: boolean) {
    const antes = this.eleccion;
    this.eleccion = permiso;
    if (!(await this.sincroniza())) {
      this.eleccion = antes;
      return false;
    }
    escribe(PERMISO_KEY, permiso ? 'si' : 'no');
    return true;
  }

  /** El servidor lo olvida al reiniciarse: se le repite al entrar. */
  async sincroniza() {
    if (this.eleccion === null) return true;
    try {
      return (await post('/api/cuaderno', { id: this.id, permiso: this.eleccion })).ok;
    } catch {
      return false;
    }
  }

  /** Borra del servidor todo lo guardado de este móvil. Devuelve si se ha podido. */
  async borra() {
    try {
      return (await post('/api/cuaderno/borrar', { id: this.id })).ok;
    } catch {
      return false;
    }
  }
}

/** Cada minuto con la app a la vista: imágenes por segundo y el peor tirón. */
export function mideFluidez(cada = 60_000) {
  let n = 0;
  let peor = 0;
  let previo = 0;
  let desde = 0;
  const cero = () => {
    n = peor = previo = desde = 0;
  };
  document.addEventListener('visibilitychange', cero);
  const paso = (t: number) => {
    if (!document.hidden) {
      if (previo) {
        n++;
        peor = Math.max(peor, t - previo);
      } else desde = t;
      previo = t;
      if (t - desde >= cada) {
        diag('fluidez', { fps: Math.round((n * 1000) / (t - desde)), tironMs: Math.round(peor), sin3d: new URLSearchParams(location.search).has('sin3d') });
        cero();
      }
    }
    requestAnimationFrame(paso);
  };
  requestAnimationFrame(paso);
}
