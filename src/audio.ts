// Contexto de audio compartido. En iOS hay que crearlo/reanudarlo dentro de un gesto del
// usuario: lo hacemos al pulsar "Entrar" en la pantalla del PIN.
let ctx: AudioContext | null = null;

export function getAudioContext(): AudioContext {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  return ctx;
}

/** Llamar SIEMPRE desde un manejador de toque/clic. */
export function unlockAudio() {
  try {
    const c = getAudioContext();
    if (c.state === 'suspended') void c.resume();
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
