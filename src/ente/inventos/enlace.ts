// El enlace de una herramienta que comparten contigo (/#junto=…). Se guarda en cuanto se abre: así aguanta aunque
// antes haya que entrar con la cuenta. Va detrás de # para no quedar en ningún registro, y se quita de la dirección.
const CLAVE = 'ente-junto-enlace';
const DURA_MS = 7 * 86_400_000;

export function recogeEnlace(): boolean {
  const llave = /^#junto=([\w-]{20,64})$/.exec(location.hash)?.[1];
  if (!llave) return false;
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ llave, t: Date.now() }));
  } catch {
    return false; // sin dónde guardarlo, se queda en la dirección
  }
  history.replaceState(null, '', location.pathname + location.search);
  return true;
}
export function enlacePendiente(): string {
  try {
    const e = JSON.parse(localStorage.getItem(CLAVE) ?? 'null') as { llave: string; t: number } | null;
    return e && Date.now() - e.t < DURA_MS ? e.llave : '';
  } catch {
    return '';
  }
}
export function olvidaEnlace() {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    /* sin almacenamiento */
  }
}
