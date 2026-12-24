// Las cosas de la persona (favoritos, precios vigilados, recordatorios, mapa y lista) van con su cuenta.
// En el móvil queda una copia para que la app abra al momento; el servidor manda, salvo en lo que se
// cambió aquí y aún no ha llegado. Si en este móvil entra otra persona, la copia se borra.
import { apiFetch } from '../chat/session';

export type Tipo = 'favoritos' | 'vigilados' | 'recordatorios' | 'mapa' | 'lista';
const TIPOS: Tipo[] = ['favoritos', 'vigilados', 'recordatorios', 'mapa', 'lista'];
const DE_QUIEN = 'ente-cuenta';
const POR_SUBIR = 'ente-por-subir';
/** lo que no viaja, pero es de la persona y no del móvil */
const SOLO_AQUI = ['ente-foco', 'ente-avisados', 'ente-cuaderno', 'ente-cuaderno-id'];

const clave = (t: Tipo) => `ente-${t}`;
function leeClave<T>(k: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(k) ?? 'null') as T | null;
  } catch {
    return null;
  }
}
function pon(k: string, v: unknown) {
  try {
    if (v === null || v === undefined) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* sin almacenamiento: dura lo que la pestaña */
  }
}

let porSubir = new Set(leeClave<Tipo[]>(POR_SUBIR) ?? []);
let dentro = false;
let espera = 0;

export const lee = <T>(t: Tipo): T | null => leeClave<T>(clave(t));
export function guarda(t: Tipo, v: unknown) {
  pon(clave(t), v);
  marca(t);
}
function marca(t: Tipo) {
  porSubir.add(t);
  pon(POR_SUBIR, [...porSubir]);
  clearTimeout(espera);
  espera = window.setTimeout(() => void sube(), 400);
}

/** Sube lo que falte. Lo que falle se queda apuntado para la próxima vez. */
export async function sube() {
  clearTimeout(espera);
  if (!dentro) return;
  for (const t of [...porSubir]) {
    porSubir.delete(t);
    try {
      const body = JSON.stringify({ datos: lee(t) });
      // keepalive: que llegue aunque se cierre la app (el navegador solo lo admite hasta 64 KB)
      const r = await apiFetch(`/api/cosas/${t}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body, keepalive: body.length < 20_000 });
      if (!r.ok) throw new Error(String(r.status));
    } catch {
      porSubir.add(t);
    }
  }
  pon(POR_SUBIR, porSubir.size ? [...porSubir] : null);
}

/** Baja lo de la cuenta. Devuelve si algo ha cambiado aquí. */
async function baja(): Promise<Partial<Record<Tipo, unknown>> | null> {
  try {
    const r = await apiFetch('/api/cosas');
    return r.ok ? ((await r.json()) as { cosas: Partial<Record<Tipo, unknown>> }).cosas : null;
  } catch {
    return null;
  }
}

const une = (a: unknown, b: unknown, id: string) =>
  Array.isArray(a) && Array.isArray(b) ? [...a, ...b.filter((x) => !a.some((y) => y?.[id] === x?.[id]))] : (a ?? b);

/** Al entrar: deja en el móvil lo de esta persona. Lo que hubiera de antes de las cuentas pasa a ser suyo. */
export async function entra(id: string) {
  const antes = leeClave<string>(DE_QUIEN);
  if (antes && antes !== id) vacia();
  const suyas = await baja();
  if (suyas) {
    for (const t of TIPOS) {
      const aqui = lee(t);
      if (!antes && aqui) {
        const junto = t === 'mapa' || t === 'lista' ? (suyas[t] ?? aqui) : une(suyas[t], aqui, t === 'recordatorios' ? 'id' : 'url');
        pon(clave(t), junto);
        porSubir.add(t);
      } else if (!porSubir.has(t)) pon(clave(t), suyas[t] ?? null);
    }
    pon(DE_QUIEN, id);
  } else if (!antes) return; // sin conexión la primera vez: se hará en la próxima
  dentro = true;
  if (porSubir.size) void sube();
}

/** Al volver a la app: por si se ha cambiado algo desde otro aparato. */
export async function refresca(): Promise<boolean> {
  if (!dentro) return false;
  await sube();
  const suyas = await baja();
  if (!suyas) return false;
  let cambia = false;
  for (const t of ['favoritos', 'vigilados', 'recordatorios'] as const) {
    if (porSubir.has(t)) continue;
    const nuevo = suyas[t] ?? null;
    if (JSON.stringify(nuevo) === JSON.stringify(lee(t))) continue;
    pon(clave(t), nuevo);
    cambia = true;
  }
  return cambia;
}

/** Borra la copia de este móvil (al salir de la cuenta o si entra otra persona). */
export function vacia() {
  clearTimeout(espera);
  dentro = false;
  porSubir = new Set();
  for (const k of [...TIPOS.map(clave), ...SOLO_AQUI, POR_SUBIR, DE_QUIEN]) pon(k, null);
}
