// Diagnóstico remoto: envía al servidor eventos cortos (estado del audio, errores…) para poder
// ver desde el ordenador qué pasa en el teléfono. Solo después de entrar con el PIN.
let enabled = false;
let sent = 0;
let windowStart = Date.now();
const queue: { e: string; d?: unknown; t: number }[] = [];

export function enableDiag() {
  enabled = true;
  for (const item of queue.splice(0)) post(item);
}

function post(item: { e: string; d?: unknown; t: number }) {
  const now = Date.now();
  if (now - windowStart > 60_000) {
    windowStart = now;
    sent = 0;
  }
  if (++sent > 60) return; // máximo 60 eventos por minuto
  void fetch('/api/diag', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'same-origin',
    keepalive: true,
    body: JSON.stringify(item),
  }).catch(() => undefined);
}

export function diag(event: string, data?: unknown) {
  const item = { e: event, d: data, t: Date.now() };
  if (!enabled) {
    if (queue.length < 30) queue.push(item);
    return;
  }
  post(item);
}

window.addEventListener('error', (ev) => diag('error', { msg: String(ev.message).slice(0, 200), src: ev.filename?.split('/').pop(), line: ev.lineno }));
window.addEventListener('unhandledrejection', (ev) => diag('promesa', { msg: String(ev.reason?.message ?? ev.reason).slice(0, 200) }));
