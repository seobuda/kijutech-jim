// Cliente de /api/chat: envía un mensaje y va entregando los eventos del stream SSE.
import { apiFetch } from './session';
export type ChatEvent =
  | { type: 'text'; text: string }
  | { type: 'tool'; name: string; input: Record<string, unknown> }
  | { type: 'search'; query: string }
  | { type: 'search_done'; results: number; titles: string[]; error?: string }
  | { type: 'working'; name: string; detalle?: string[] }
  | { type: 'done' }
  | { type: 'error'; message: string };

export async function* streamChat(
  mensaje: string,
  signal?: AbortSignal,
  cuerpo?: string,
  extra: { imagen?: string; contexto?: string } = {},
): AsyncGenerator<ChatEvent> {
  const res = await apiFetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo ? { mensaje, cuerpo, ...extra } : { mensaje }),
    signal,
  });
  if (!res.ok || !res.body) {
    const data = await res.json().catch(() => ({}));
    yield { type: 'error', message: data.error || `Error ${res.status}` };
    return;
  }
  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
  let buf = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    buf += value;
    let i: number;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const chunk = buf.slice(0, i);
      buf = buf.slice(i + 2);
      for (const line of chunk.split('\n')) {
        if (line.startsWith('data: ')) yield JSON.parse(line.slice(6)) as ChatEvent;
      }
    }
  }
}
