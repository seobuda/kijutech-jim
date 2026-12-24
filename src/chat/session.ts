// Sesión caducada (30 días, clave cambiada…): en vez de dejar la app rota, se vuelve a pedir
// la clave y la petición se repite una vez. La página registra cómo pedirlo con onSessionExpired.
let handler: (() => Promise<void>) | null = null;
let pending: Promise<void> | null = null;

export function onSessionExpired(fn: () => Promise<void>) {
  handler = fn;
}

/** Pide entrar (una sola vez aunque fallen varias peticiones a la vez). false si no hay cómo. */
export async function renewSession(): Promise<boolean> {
  if (!handler) return false;
  pending ??= handler().finally(() => {
    pending = null;
  });
  await pending;
  return true;
}

/** fetch que, ante un 401, pide entrar y repite la petición una vez. */
export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const go = () => fetch(url, { credentials: 'same-origin', ...init });
  const r = await go();
  if (r.status !== 401 || init.signal?.aborted) return r;
  if (!(await renewSession())) return r;
  return go();
}
