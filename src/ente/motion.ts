// Giroscopio: al inclinar el móvil, el ente gira en 3D. En iPhone hay que pedir permiso dentro de
// un toque (lo hacemos al pulsar "Entrar"); en Android basta con escuchar el evento.
import { diag } from '../diag';
import type { Entity } from './entity';

interface DOEWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export function setupMotion(entity: Entity) {
  let listening = false;
  let asked = false;
  let first = true;
  const onOrientation = (e: DeviceOrientationEvent) => {
    if (e.gamma == null || e.beta == null) return;
    if (first) {
      first = false;
      diag('giroscopio', { ok: true });
    }
    // con el móvil en horizontal, los ejes se intercambian
    const angle = screen.orientation?.angle ?? 0;
    let x = e.gamma,
      y = e.beta;
    if (angle === 90) [x, y] = [e.beta, -e.gamma];
    else if (angle === 270 || angle === -90) [x, y] = [-e.beta, e.gamma];
    entity.setOrientation(x, y);
  };
  const listen = () => {
    if (listening) return;
    listening = true;
    window.addEventListener('deviceorientation', onOrientation);
  };
  // sacudida: aceleración fuerte (sin la gravedad) dos veces en menos de 0,8 s
  let peaks: number[] = [];
  const onMotion = (e: DeviceMotionEvent) => {
    const a = e.acceleration ?? e.accelerationIncludingGravity;
    if (!a || a.x == null || a.y == null || a.z == null) return;
    const g = e.acceleration ? 0 : 9.81;
    const mag = Math.abs(Math.hypot(a.x, a.y, a.z) - g);
    const now = performance.now();
    if (mag > 14) {
      peaks = peaks.filter((t) => now - t < 800);
      if (!peaks.length || now - peaks[peaks.length - 1] > 120) peaks.push(now);
      if (peaks.length >= 2) {
        peaks = [];
        entity.shake();
        diag('sacudida');
      }
    }
  };
  window.addEventListener('devicemotion', onMotion);
  const DME = (window as unknown as { DeviceMotionEvent?: DOEWithPermission }).DeviceMotionEvent;
  const DOE = (window as unknown as { DeviceOrientationEvent?: DOEWithPermission }).DeviceOrientationEvent;
  const needsPermission = typeof DOE?.requestPermission === 'function';
  // se escucha siempre: en iPhone los eventos solo empiezan a llegar tras conceder el permiso
  listen();
  let granted = !needsPermission;

  return {
    /** Llamar dentro de un toque del usuario. */
    request() {
      if (!needsPermission || asked || granted) return;
      asked = true;
      // en iOS el movimiento (sacudida) es otro permiso: se pide en el mismo toque
      if (typeof DME?.requestPermission === 'function') DME.requestPermission().catch(() => undefined);
      DOE!.requestPermission!()
        .then((r) => {
          diag('giroscopio-permiso', { r });
          if (r === 'granted') granted = true;
        })
        .catch((err) => {
          asked = false; // se puede volver a intentar en el siguiente toque
          diag('giroscopio-error', { msg: String(err?.message ?? err).slice(0, 120) });
        });
    },
    get active() {
      return listening && granted;
    },
  };
}
