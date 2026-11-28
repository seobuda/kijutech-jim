// Pantalla encendida mientras hace falta (foco en marcha, modo conversación): Screen Wake Lock.
// Funciona en Chrome/Android y en Safari (también en PWA desde iOS 18.4). Si no existe, no pasa nada.
type Sentinel = { released: boolean; release(): Promise<void>; addEventListener(t: 'release', f: () => void): void };
type WakeNav = { wakeLock?: { request(type: 'screen'): Promise<Sentinel> } };

const reasons = new Set<string>();
let sentinel: Sentinel | null = null;
export const wakeStats = { requests: 0, releases: 0, active: false };

async function acquire() {
  const wl = (navigator as unknown as WakeNav).wakeLock;
  if (!wl || sentinel || document.hidden) return;
  try {
    sentinel = await wl.request('screen');
    wakeStats.requests++;
    wakeStats.active = true;
    sentinel.addEventListener('release', () => {
      sentinel = null;
      wakeStats.active = false;
    });
  } catch {
    /* sin permiso o sin soporte */
  }
}

function release() {
  if (!sentinel) return;
  const s = sentinel;
  sentinel = null;
  wakeStats.releases++;
  wakeStats.active = false;
  void s.release().catch(() => undefined);
}

/** Pide (o suelta) mantener la pantalla encendida por un motivo; se apaga cuando no queda ninguno. */
export function keepAwake(reason: string, on: boolean) {
  if (on) reasons.add(reason);
  else reasons.delete(reason);
  if (reasons.size) void acquire();
  else release();
}

// el sistema suelta el bloqueo al ocultar la app: se vuelve a pedir al volver
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && reasons.size) void acquire();
});
