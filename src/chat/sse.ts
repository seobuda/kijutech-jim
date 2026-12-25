// Cliente de /api/chat: envía un mensaje y va entregando los eventos del stream SSE.
import { apiFetch } from './session';
/** Lo que un ayudante trae de vuelta. */
export interface ParteAyudante {
  id: string;
  nombre: string;
  encargo: string;
  ok: boolean;
  titular?: string;
  texto?: string;
  conclusion?: string;
  motivo?: string;
  fuentes?: { titulo: string; url: string }[];
}
/** Los ayudantes del ente, contados en directo: salen, buscan, terminan (o fallan) y se hablan. */
export type EventoCorro = { type: 'corro' } & (
  | { fase: 'sale'; objetivo: string; ayudantes: { id: string; nombre: string; encargo: string }[] }
  | { fase: 'busca' | 'fallo'; id: string; texto: string }
  | { fase: 'hecho'; id: string; texto: string; detalle?: string; fuentes?: { titulo: string; url: string }[] }
  | { fase: 'mensaje'; de: string; a: string; texto: string }
  | { fase: 'fin'; ayudantes: ParteAyudante[] }
);
export type ChatEvent =
  | { type: 'text'; text: string }
  | { type: 'tool'; name: string; input: Record<string, unknown> }
  | { type: 'search'; query: string }
  | { type: 'search_done'; results: number; titles: string[]; error?: string }
  | { type: 'working'; name: string; detalle?: string[] }
  | EventoCorro
  /** se está montando una herramienta */
  | { type: 'taller'; fase: 'piensa' | 'monta' | 'prueba' | 'arregla' | 'falla'; nombre?: string; icono?: string }
  | { type: 'done' }
  | { type: 'error'; message: string };

export async function* streamChat(
  mensaje: string,
  signal?: AbortSignal,
  extra: { imagen?: string; contexto?: string; mudo?: boolean; invento?: unknown } = {},
): AsyncGenerator<ChatEvent> {
  const res = await apiFetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mensaje, ...extra }),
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
