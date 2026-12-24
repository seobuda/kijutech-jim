// Permiso para guardar lo que se habla (y así mejorar el ente) y medida de la fluidez en este móvil.
// La elección va con la cuenta; el servidor solo guarda texto en el cuaderno si se ha dicho que sí.
import { apiFetch } from '../chat/session';
import { diag } from '../diag';

const post = (url: string, body: object) =>
  apiFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Antes de haber cuentas, la elección y un código al azar vivían en el móvil. */
function deAntes(): { permiso: boolean; movil: string } | null {
  try {
    const p = localStorage.getItem('ente-cuaderno');
    const movil = localStorage.getItem('ente-cuaderno-id') ?? '';
    return p && /^[a-f0-9]{32}$/.test(movil) ? { permiso: p === 'si', movil } : null;
  } catch {
    return null;
  }
}
function olvidaLoDeAntes() {
  try {
    localStorage.removeItem('ente-cuaderno');
    localStorage.removeItem('ente-cuaderno-id');
  } catch {
    /* sin almacenamiento */
  }
}

export class Cuaderno {
  private eleccion: boolean | null = null;

  get preguntado() {
    return this.eleccion !== null;
  }
  get permiso() {
    return this.eleccion === true;
  }

  /** Al entrar: lo que eligió esta persona. Lo guardado con el código de este móvil pasa a su cuenta. */
  async carga(eleccion?: boolean) {
    this.eleccion = eleccion ?? null;
    const antes = deAntes();
    if (antes && (await this.manda(eleccion ?? antes.permiso, antes.movil))) olvidaLoDeAntes();
  }

  /** Cambia la elección. false si el servidor no se ha enterado (entonces no cambia nada). */
  elige(permiso: boolean) {
    return this.manda(permiso);
  }
  private async manda(permiso: boolean, movil?: string) {
    try {
      if (!(await post('/api/cuaderno', { permiso, movil })).ok) return false;
      this.eleccion = permiso;
      return true;
    } catch {
      return false;
    }
  }

  /** Borra del servidor todo lo apuntado de esta persona. Devuelve si se ha podido. */
  async borra() {
    try {
      return (await post('/api/cuaderno/borrar', {})).ok;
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
