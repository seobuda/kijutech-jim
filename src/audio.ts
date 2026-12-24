// Contexto de audio compartido para la voz del ente.
// iOS Safari es delicado:
// - El contexto debe arrancar dentro de un gesto del usuario (lo hacemos al pulsar "Entrar").
// - Puede quedarse "suspended" o "interrupted" (p. ej. tras usar el micrófono, una llamada o al
//   volver de otra app): en cualquier toque posterior lo reactivamos.
// - Con la API Audio Session (Safari 17+) pedimos modo "playback" para que suene por el altavoz
//   aunque el interruptor de silencio esté puesto, y "play-and-record" solo mientras se graba.
import { diag } from './diag';

let ctx: AudioContext | null = null;
let blockedHandler: (() => void) | null = null;

type AudioSessionType = 'auto' | 'playback' | 'transient' | 'transient-solo' | 'ambient' | 'play-and-record';
interface NavigatorWithAudioSession {
  audioSession?: { type: AudioSessionType };
}

export function setAudioSession(type: AudioSessionType) {
  const s = (navigator as unknown as NavigatorWithAudioSession).audioSession;
  if (!s) return;
  try {
    if (s.type !== type) s.type = type;
  } catch {
    /* no disponible */
  }
}

export function audioSessionType(): string {
  return (navigator as unknown as NavigatorWithAudioSession).audioSession?.type ?? 'sin-api';
}

export function getAudioContext(): AudioContext {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
    ctx.addEventListener('statechange', () => diag('audio-estado', { estado: ctx?.state }));
  }
  return ctx;
}

/** Llamar desde un manejador de toque/clic: arranca o reactiva el audio. */
export function unlockAudio() {
  try {
    setAudioSession('playback');
    const c = getAudioContext();
    if (c.state !== 'running') void c.resume().catch(() => undefined);
    // reproducir un búfer silencioso desbloquea la salida en iOS Safari
    const buf = c.createBuffer(1, 1, 22050);
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(c.destination);
    src.start(0);
  } catch (err) {
    console.warn('No se pudo desbloquear el audio', err);
  }
}

/** Intenta que el audio esté en marcha (sin gesto puede no conseguirlo en iOS). */
export async function ensureAudioRunning(timeoutMs = 600): Promise<boolean> {
  const c = getAudioContext();
  if (c.state === 'running') return true;
  try {
    await Promise.race([c.resume(), new Promise((r) => setTimeout(r, timeoutMs))]);
  } catch {
    /* ignorado */
  }
  return (c.state as AudioContextState) === 'running';
}

/** Avisar cuando el audio está bloqueado y hace falta un toque. */
export function onAudioBlocked(fn: () => void) {
  blockedHandler = fn;
}
export function reportAudioBlocked() {
  blockedHandler?.();
}

/** En cualquier toque, si el audio no está en marcha, se reactiva (cuenta como gesto). */
export function installAudioKeepAlive() {
  const wake = () => {
    if (ctx && ctx.state !== 'running') unlockAudio();
  };
  for (const ev of ['pointerdown', 'touchend', 'click', 'keydown']) {
    window.addEventListener(ev, wake, { capture: true, passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && ctx && ctx.state !== 'running') void ctx.resume().catch(() => undefined);
  });
}
