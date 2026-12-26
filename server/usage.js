// Uso y coste: lo que gasta cada persona (Claude, voz) y límites para que un usuario —o un abuso—
// no dispare la factura. Los precios son estimaciones configurables en .env.
// Se cuenta en memoria y se guarda en la base de datos: reiniciar no pone el gasto del día a cero.
//
// - Ritmo: ventana deslizante de 1 minuto por persona y tipo de petición.
// - Presupuesto diario por persona (en dólares estimados) y global del servidor.
// - Métricas de producto sin contenido: qué herramientas y funciones se usan.

import { guardaPersona } from './auth.js';
import { guardaEstado, leeEstado } from './db.js';

const num = (v, d) => (Number.isFinite(Number(v)) && v !== '' && v != null ? Number(v) : d);

export const PRICES = {
  // dólares por millón de tokens (Claude Haiku 5.5 por defecto)
  claudeIn: num(process.env.PRICE_CLAUDE_IN, 0.1),
  claudeOut: num(process.env.PRICE_CLAUDE_OUT, 0.5),
  // la caché: escribir cuesta 1,25× la entrada y leer 0,1×
  // voz: dólares por millón de caracteres enviados a TTS y por minuto de audio transcrito
  ttsPerMChars: num(process.env.PRICE_TTS_MCHARS, 15),
  // voz con la Realtime API (gpt-realtime-2.1-mini): dólares por millón de tokens
  vozTextIn: num(process.env.PRICE_VOZ_TEXT_IN, 0.6),
  vozTextOut: num(process.env.PRICE_VOZ_TEXT_OUT, 2.4),
  vozAudioOut: num(process.env.PRICE_VOZ_AUDIO_OUT, 20),
  sttPerMin: num(process.env.PRICE_STT_MIN, 0.006),
  // transcribir mientras se habla (gpt-live-transcribe)
  sttVivoPerMin: num(process.env.PRICE_STT_VIVO_MIN, 0.017),
  // búsqueda web: dólares por búsqueda
  search: num(process.env.PRICE_SEARCH, 0.01),
  // text-embedding-3-small
  vector: num(process.env.PRICE_VECTOR, 0.02),
};

// Otros modelos (el taller de los inventos puede usar uno más capaz): entrada, salida y caché leída.
// El de la conversación va con PRICE_CLAUDE_IN y PRICE_CLAUDE_OUT.
const MODELOS = {
  'claude-haiku-5-5': [0.1, 0.5, 0.01],
  'claude-haiku-4-5': [1, 5, 0.1],
  'claude-sonnet-5-6': [2, 10, 0.1],
  'claude-sonnet-5-5': [2, 10, 0.1],
  'claude-sonnet-5': [2, 10, 0.2],
  'claude-opus-5-6': [4, 20, 0.2],
  'claude-opus-5-5': [4, 20, 0.2],
  'claude-opus-5': [5, 25, 0.5],
  'claude-fable-5-2': [8, 40, 0.2],
};
const PROPIO = process.env.CLAUDE_MODEL || 'claude-haiku-5-5';
function precio(modelo) {
  if (!modelo || modelo === PROPIO) return [PRICES.claudeIn, PRICES.claudeOut, PRICES.claudeIn * 0.1];
  // uno que no está en la lista se cuenta como caro: mejor quedarse corto de gasto que pasarse
  return MODELOS[modelo] ?? MODELOS['claude-opus-5'];
}

export const LIMITS = {
  // presupuesto por persona y día (dólares estimados); 0 = sin límite
  sessionDaily: num(process.env.BUDGET_SESSION_DAILY, 1),
  // presupuesto total del servidor por día
  globalDaily: num(process.env.BUDGET_GLOBAL_DAILY, 20),
  // peticiones por minuto y persona
  perMinute: {
    chat: num(process.env.RATE_CHAT_MIN, 20),
    tts: num(process.env.RATE_TTS_MIN, 90),
    stt: num(process.env.RATE_STT_MIN, 30),
    diag: 30,
    // fotos de las fichas (gratis, pero cada una es una descarga del servidor)
    img: num(process.env.RATE_IMG_MIN, 240),
    precios: 6,
    avisos: 30,
    cuaderno: 20,
    memoria: 90,
    cosas: 60,
    // el estado de una herramienta se guarda según se toca
    inventos: num(process.env.RATE_INVENTOS_MIN, 300), // una compartida se manda cada poco, para que la otra persona lo vea al momento
    // compartir, unirse y conectar en directo
    juntos: num(process.env.RATE_JUNTOS_MIN, 60),
    // montar o cambiar una
    taller: num(process.env.RATE_TALLER_MIN, 6),
  },
};

const today = () => new Date().toISOString().slice(0, 10);

function emptyDay() {
  return { day: today(), usd: 0, claudeIn: 0, claudeOut: 0, cacheRead: 0, cacheWrite: 0, ttsChars: 0, sttSec: 0, searches: 0, chats: 0, tts: 0, stt: 0 };
}

const global = { ...emptyDay(), sessions: new Set() };
/** Métricas de producto (sin contenido): contadores por nombre. */
const features = new Map();

function dayOf(persona) {
  const d = persona.data;
  if (!d.usage || d.usage.day !== today()) d.usage = emptyDay();
  return d.usage;
}

function rollGlobal() {
  if (global.day !== today()) Object.assign(global, emptyDay(), { sessions: new Set() });
}

function add(persona, fields) {
  rollGlobal();
  const u = dayOf(persona);
  for (const [k, v] of Object.entries(fields)) {
    u[k] = (u[k] ?? 0) + v;
    global[k] = (global[k] ?? 0) + v;
  }
  global.sessions.add(persona.id);
  guardaUso();
  guardaPersona(persona);
}

const guardaUso = () => guardaEstado('uso', () => ({ ...global, sessions: [...global.sessions], funciones: [...features] }), 1000);

/** Al arrancar: sigue contando donde se quedó. */
export async function cargaUso() {
  const g = await leeEstado('uso');
  if (!g) return;
  const { funciones = [], sessions = [], ...dia } = g;
  for (const [k, n] of funciones) features.set(k, n);
  if (dia.day === today()) Object.assign(global, dia, { sessions: new Set(sessions) });
}

export function recordClaude(persona, usage = {}, modelo = '') {
  const [entrada, salida, leida] = precio(modelo);
  const inp = usage.input_tokens ?? 0;
  const out = usage.output_tokens ?? 0;
  const cr = usage.cache_read_input_tokens ?? 0;
  const cw = usage.cache_creation_input_tokens ?? 0;
  const searches = usage.server_tool_use?.web_search_requests ?? 0;
  const usd = (inp * entrada + cw * entrada * 1.25 + cr * leida + out * salida) / 1e6 + searches * PRICES.search;
  add(persona, { claudeIn: inp, claudeOut: out, cacheRead: cr, cacheWrite: cw, searches, usd });
}

/** Voz: con `usage` (Realtime API) se cuenta por tokens reales; si no, por caracteres. */
export function recordTts(persona, chars, usage) {
  const out = usage?.output_token_details;
  const usd = out
    ? ((usage.input_tokens ?? 0) * PRICES.vozTextIn + (out.text_tokens ?? 0) * PRICES.vozTextOut + (out.audio_tokens ?? 0) * PRICES.vozAudioOut) / 1e6
    : (chars * PRICES.ttsPerMChars) / 1e6;
  add(persona, { ttsChars: chars, tts: 1, usd });
}

/** Vectores para la memoria: dólares por millón de tokens. */
export function recordVector(persona, tokens) {
  add(persona, { usd: (tokens * PRICES.vector) / 1e6 });
}

export function recordStt(persona, seconds) {
  add(persona, { sttSec: seconds, stt: 1, usd: (seconds / 60) * PRICES.sttPerMin });
}

export function recordSttVivo(persona, seconds) {
  add(persona, { sttSec: seconds, stt: 1, usd: (seconds / 60) * PRICES.sttVivoPerMin });
}

export function recordChat(persona) {
  add(persona, { chats: 1 });
}

export function recordFeature(name) {
  const k = String(name).slice(0, 40);
  features.set(k, (features.get(k) ?? 0) + 1);
  guardaUso();
}

/** ¿Puede esta persona gastar más hoy? Devuelve el motivo si no. */
export function overBudget(persona) {
  rollGlobal();
  if (LIMITS.globalDaily > 0 && global.usd >= LIMITS.globalDaily) return 'global';
  if (LIMITS.sessionDaily > 0 && dayOf(persona).usd >= LIMITS.sessionDaily) return 'sesion';
  return null;
}

/** Ventana deslizante de 1 minuto por persona y tipo. true si se permite. */
export function allowRate(persona, kind) {
  const max = LIMITS.perMinute[kind];
  if (!max) return true;
  const d = persona.data;
  d.rate ??= {};
  const now = Date.now();
  const arr = (d.rate[kind] ??= []).filter((t) => now - t < 60_000);
  d.rate[kind] = arr;
  if (arr.length >= max) return false;
  arr.push(now);
  return true;
}

/** Middleware: límite de ritmo y de presupuesto para una ruta de pago. */
export function guard(kind) {
  return (req, res, next) => {
    const s = req.persona;
    if (!allowRate(s, kind)) {
      res.setHeader('Retry-After', '20');
      return res.status(429).json({ error: 'Vas muy rápido. Espera unos segundos.', code: 'ritmo' });
    }
    const over = overBudget(s);
    if (over) {
      return res.status(429).json({
        error: over === 'global' ? 'Hoy el servicio ha llegado a su límite. Vuelve mañana.' : 'Has llegado al límite de uso de hoy. Vuelve mañana.',
        code: over === 'global' ? 'presupuesto_global' : 'presupuesto',
      });
    }
    next();
  };
}

const round = (n, d = 4) => Math.round(n * 10 ** d) / 10 ** d;

/** Uso de la persona hoy (lo puede ver el propio usuario). */
export function sessionUsage(persona) {
  const u = dayOf(persona);
  const lim = LIMITS.sessionDaily;
  return {
    dia: u.day,
    usd: round(u.usd),
    limite: lim,
    restante: lim > 0 ? Math.max(0, round(1 - u.usd / lim, 3)) : 1,
    mensajes: u.chats,
    frasesVoz: u.tts,
    audiosTranscritos: u.stt,
  };
}

/** Resumen global para el dueño (sin contenido de nadie). */
export function globalUsage() {
  rollGlobal();
  const { sessions, ...g } = global;
  return {
    ...g,
    usd: round(g.usd),
    sesiones: sessions.size,
    limiteDiario: LIMITS.globalDaily,
    funciones: Object.fromEntries([...features.entries()].sort((a, b) => b[1] - a[1])),
  };
}

/** Para las pruebas. */
export function _resetUsage() {
  Object.assign(global, emptyDay(), { sessions: new Set() });
  features.clear();
}
