// Transcribir mientras se habla. El navegador manda el audio por un WebSocket (/api/oido) y el servidor lo
// pasa a OpenAI (gpt-live-transcribe): al terminar la frase, el texto ya está casi hecho.
// Es la vía rápida: si algo falla, el navegador usa lo que ha grabado con /api/stt.
//
// navegador → servidor: audio (PCM 16 bits, mono, 24 kHz) · {t:'fin', n} · {t:'cancela'}
// servidor → navegador: {t:'listo'} · {t:'parcial', texto} · {t:'final', n, texto} · {t:'error'}
import WebSocket, { WebSocketServer } from 'ws';
import { getSession } from './auth.js';
import { apuntaPeticion } from './cuaderno.js';
import { allowRate, overBudget, recordSttVivo } from './usage.js';

export const MODELO_OIDO = process.env.OPENAI_OIDO_MODEL || 'gpt-live-transcribe';
const URL_OPENAI = 'wss://api.openai.com/v1/realtime?intent=transcription';
const BYTES_S = 48_000;
const MAX_FRASE = 35 * BYTES_S; // el navegador corta a los 30 s
const MAX_ESPERA = 10 * BYTES_S; // audio guardado mientras se abre la conexión con OpenAI
const MIN_FRASE = BYTES_S / 5;
const MAX_VIDA_MS = 50 * 60_000; // OpenAI corta a los 60 min
const SIN_USO_MS = 5 * 60_000;
const MAX_POR_PERSONA = 3;

const wss = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
const abiertos = new Map(); // id de persona -> cuántas conexiones tiene

export function ponOido(server) {
  server.on('upgrade', (req, socket, head) => {
    const no = (estado) => socket.end(`HTTP/1.1 ${estado}\r\nConnection: close\r\n\r\n`);
    socket.on('error', () => undefined);
    if (req.url.split('?')[0] !== '/api/oido') return no('404 Not Found');
    // solo desde esta misma web
    let origen = '';
    try {
      origen = new URL(req.headers.origin ?? '').host;
    } catch {
      /* sin origen: no */
    }
    if (!origen || origen !== req.headers.host) return no('403 Forbidden');
    const persona = getSession(req)?.persona;
    if (!persona) return no('401 Unauthorized');
    if (!process.env.OPENAI_API_KEY) return no('503 Service Unavailable');
    if (overBudget(persona) || (abiertos.get(persona.id) ?? 0) >= MAX_POR_PERSONA) return no('429 Too Many Requests');
    wss.handleUpgrade(req, socket, head, (ws) => atiende(ws, req, persona));
  });
}
export const cierraOido = () => wss.clients.forEach((c) => c.terminate());

function atiende(ws, req, persona) {
  abiertos.set(persona.id, (abiertos.get(persona.id) ?? 0) + 1);
  const di = (m) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(m));
  let listo = false;
  let espera = [];
  let bytes = 0; // de la frase actual
  let texto = '';
  let ignorar = false; // tras cancelar: lo que llegue de esa frase no cuenta
  const pedidas = []; // frases cerradas a la espera de su identificador
  const porItem = new Map(); // identificador -> { n, t }

  const ia = new WebSocket(URL_OPENAI, { headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` } });
  const manda = (m) => ia.readyState === WebSocket.OPEN && ia.send(JSON.stringify(m));
  const audio = (b) => manda({ type: 'input_audio_buffer.append', audio: b.toString('base64') });
  const cobra = () => {
    if (bytes) recordSttVivo(persona, bytes / BYTES_S);
    bytes = 0;
  };
  const cierra = () => {
    if (ws.readyState === WebSocket.OPEN) ws.close();
    if (ia.readyState <= WebSocket.OPEN) ia.close();
  };
  let ocio = setTimeout(cierra, SIN_USO_MS);
  const vida = setTimeout(cierra, MAX_VIDA_MS);

  ia.on('message', (d) => {
    let e;
    try {
      e = JSON.parse(d);
    } catch {
      return;
    }
    if (e.type === 'session.created') {
      manda({
        type: 'session.update',
        session: {
          type: 'transcription',
          audio: { input: { format: { type: 'audio/pcm', rate: 24000 }, transcription: { model: MODELO_OIDO, languages: ['es'], delay: 'low' }, turn_detection: null } },
        },
      });
    } else if (e.type === 'session.updated') {
      listo = true;
      espera.forEach(audio);
      espera = [];
      di({ t: 'listo' });
    } else if (e.type === 'input_audio_buffer.committed') {
      const p = pedidas.shift();
      if (p) porItem.set(e.item_id, p);
    } else if (e.type === 'conversation.item.input_audio_transcription.delta') {
      if (ignorar || porItem.has(e.item_id)) return;
      texto += e.delta ?? '';
      di({ t: 'parcial', texto });
    } else if (e.type === 'conversation.item.input_audio_transcription.completed') {
      const p = porItem.get(e.item_id);
      if (!p) return;
      porItem.delete(e.item_id);
      const ms = Date.now() - p.t;
      console.log(`[api] WS /oido 200 ${ms} ms`);
      apuntaPeticion(persona, '/oido', 200, ms);
      di({ t: 'final', n: p.n, texto: String(e.transcript ?? '').trim() });
    } else if (e.type === 'error' || e.type === 'conversation.item.input_audio_transcription.failed') {
      console.error('[oido] error:', e.error?.code ?? '', e.error?.message ?? '');
      di({ t: 'error' });
      cierra();
    }
  });
  ia.on('error', (err) => {
    if (ws.readyState === WebSocket.OPEN) console.error('[oido] conexión:', err.message); // si ya se había ido, da igual
    cierra();
  });
  ia.on('close', cierra);

  ws.on('message', (d, binario) => {
    clearTimeout(ocio);
    ocio = setTimeout(cierra, SIN_USO_MS);
    if (binario) {
      if (d.length % 2 || bytes + d.length > MAX_FRASE) return;
      if (!listo && bytes > MAX_ESPERA) return;
      if (!bytes) {
        ignorar = false;
        texto = '';
      }
      bytes += d.length;
      if (listo) audio(d);
      else espera.push(d);
      return;
    }
    let m;
    try {
      m = JSON.parse(d);
    } catch {
      return;
    }
    if (m.t === 'cancela') {
      if (listo && bytes) manda({ type: 'input_audio_buffer.clear' });
      if (!listo) bytes = 0; // no ha llegado a salir de aquí
      espera = [];
      ignorar = true;
      cobra();
    } else if (m.t === 'fin') {
      // la cuenta puede haber perdido el acceso, o haber llegado a su límite, con la conexión abierta
      const vale = getSession(req) && !overBudget(persona) && allowRate(persona, 'stt');
      if (!listo || !vale || bytes < MIN_FRASE) {
        di({ t: 'error' });
        if (!vale) return cierra();
        if (listo && bytes) manda({ type: 'input_audio_buffer.clear' });
        if (!listo) bytes = 0;
        espera = [];
        ignorar = true;
        return cobra();
      }
      pedidas.push({ n: Number(m.n) || 0, t: Date.now() });
      manda({ type: 'input_audio_buffer.commit' });
      cobra();
    }
  });
  ws.on('error', () => undefined);
  ws.on('close', () => {
    clearTimeout(ocio);
    clearTimeout(vida);
    if (listo) cobra();
    const quedan = (abiertos.get(persona.id) ?? 1) - 1;
    if (quedan > 0) abiertos.set(persona.id, quedan);
    else abiertos.delete(persona.id);
    cierra();
  });
}
