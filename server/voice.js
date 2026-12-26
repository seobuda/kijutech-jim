// Voz con la API de OpenAI: /api/tts (texto → audio) y /api/stt (audio → texto).
import OpenAI, { toFile } from 'openai';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { recordTts, recordStt } from './usage.js';
import { calentarVoz, esLiteral, leer } from './voz-realtime.js';

// Modelos de /v1/audio/speech: OpenAI los apaga el 6-ene-2027
const RETIRADOS = /^(tts-1|gpt-4o-mini-tts)/;
const APAGADO = Date.UTC(2027, 0, 6);
const MODELO_VOZ = 'gpt-realtime-2.1-mini';
const configurado = process.env.OPENAI_TTS_MODEL || MODELO_VOZ;

export const VOICE_CONFIG = {
  // un .env antiguo puede pedir todavía un modelo que se apaga: se usa ya el sustituto
  ttsModel: RETIRADOS.test(configurado) ? MODELO_VOZ : configurado,
  ttsVoice: process.env.OPENAI_TTS_VOICE_ENTE || process.env.OPENAI_TTS_VOICE || 'ash',
  // respaldo mientras exista (si la voz nueva falla o no dice lo que tiene que decir)
  ttsFallback: 'gpt-4o-mini-tts',
  sttModel: process.env.OPENAI_STT_MODEL || 'gpt-transcribe',
};

// el ente: un compañero adulto, sereno y cercano (nada infantil)
const TTS_INSTRUCTIONS =
  'un compañero sereno y cercano que charla con un amigo, relajado, sin tono de locutor ni de lectura. ' +
  'Español de España, con acento castellano peninsular: la z y la c de «zapato» y «cinco» no suenan como s. Mantén ese acento siempre. ' +
  'Voz adulta y cálida, ritmo ágil, entonación viva pero sin exagerar ni sonar infantil.';
// voces que admite la Realtime API (los personajes de una representación hablan cada uno con la suya)
const VOCES = new Set(['alloy', 'ash', 'ballad', 'coral', 'echo', 'sage', 'shimmer', 'verse', 'marin', 'cedar']);
const VOZ_POR_DEFECTO = 'cedar';

function vozPara(pedida) {
  const v = VOCES.has(pedida) ? pedida : VOICE_CONFIG.ttsVoice;
  return VOCES.has(v) ? v : VOZ_POR_DEFECTO;
}

/** Deja lista una conexión de voz mientras Claude piensa. */
export function prepararVoz() {
  if (process.env.OPENAI_API_KEY) calentarVoz(getClient(), VOICE_CONFIG.ttsModel, vozPara());
}

const MAX_TTS_CHARS = 600;
const MAX_STT_BYTES = 6 * 1024 * 1024; // 30 s de audio como mucho (el cliente corta ahí)

let client = null;
function getClient() {
  if (!client) client = new OpenAI(); // lee OPENAI_API_KEY del entorno
  return client;
}

function openaiError(res, err, what) {
  const status = err instanceof OpenAI.APIError ? err.status : undefined;
  console.error(`[${what}] error:`, status ?? '', err?.message ?? err);
  if (res.headersSent) return res.end();
  if (status === 401) return res.status(502).json({ error: 'La clave de OpenAI no es válida' });
  if (status === 429) return res.status(429).json({ error: 'Demasiadas peticiones a OpenAI' });
  res.status(502).json({ error: `Error de OpenAI (${what})` });
}

export async function ttsHandler(req, res) {
  const texto = String(req.body?.texto ?? '').trim();
  if (!texto) return res.status(400).json({ error: 'Texto vacío' });
  if (texto.length > MAX_TTS_CHARS) return res.status(400).json({ error: 'Texto demasiado largo' });
  if (!process.env.OPENAI_API_KEY) return res.status(500).json({ error: 'Falta OPENAI_API_KEY en el servidor' });
  // si el navegador cancela (interrupción), se corta también la petición a OpenAI
  const abort = new AbortController();
  res.on('close', () => {
    if (!res.writableFinished) abort.abort();
  });
  const voice = vozPara(req.body?.voz);
  const { signal } = abort;
  // `directo`: el audio sale según se genera (PCM), sin esperar a tener la frase entera
  const suena = (b) => {
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'audio/pcm;rate=24000');
      res.setHeader('Cache-Control', 'no-store, no-transform');
    }
    res.write(b);
  };
  const alSonar = req.body?.directo === true ? suena : undefined;
  let fallo;
  // dos intentos: si no ha leído el texto tal cual, se repite antes de dar por buena una frase inventada
  for (let i = 0; i < 2 && !signal.aborted; i++) {
    try {
      const r = await leer(getClient(), { model: VOICE_CONFIG.ttsModel, voice, estilo: TTS_INSTRUCTIONS, texto, signal, alSonar });
      recordTts(req.persona, texto.length, r.usage);
      if (res.headersSent) return res.end(); // ya ha sonado
      if (!esLiteral(texto, r.dicho)) {
        fallo = new Error('la voz no ha leído el texto literal');
        console.warn('[tts] lectura no literal; repito');
        continue;
      }
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('Cache-Control', 'no-store');
      return res.end(r.audio);
    } catch (err) {
      fallo = err;
      if (res.headersSent) break; // ya se ha oído una parte: no se repite desde el principio
    }
  }
  if (res.headersSent) {
    if (!signal.aborted) console.warn('[tts] frase cortada:', fallo?.message);
    return res.end();
  }
  if (signal.aborted) return res.end();
  if (Date.now() >= APAGADO) return openaiError(res, fallo, 'tts');
  console.warn(`[tts] ${VOICE_CONFIG.ttsModel} no ha podido (${fallo?.message}); uso ${VOICE_CONFIG.ttsFallback}`);
  try {
    const audio = await getClient().audio.speech.create(
      { model: VOICE_CONFIG.ttsFallback, voice, input: texto, instructions: TTS_INSTRUCTIONS, response_format: 'mp3' },
      { signal },
    );
    recordTts(req.persona, texto.length);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    // pipeline (no .pipe) para que un corte a mitad (el usuario interrumpe y el navegador cierra) no
    // deje un 'error' sin capturar que tumbaría el servidor
    await pipeline(Readable.fromWeb(audio.body), res).catch(() => {
      if (!res.writableEnded) res.destroy();
    });
  } catch (err) {
    if (signal.aborted) return res.end();
    openaiError(res, err, 'tts');
  }
}

/** Extensión de archivo según el tipo MIME que grabó el navegador (iOS Safari graba audio/mp4). */
function extensionFor(mime) {
  const m = String(mime || '').toLowerCase();
  if (m.includes('webm')) return 'webm';
  if (m.includes('ogg')) return 'ogg';
  if (m.includes('mp4') || m.includes('m4a') || m.includes('aac')) return 'm4a';
  if (m.includes('mpeg') || m.includes('mp3')) return 'mp3';
  if (m.includes('wav')) return 'wav';
  if (m.includes('flac')) return 'flac';
  return null;
}

export async function sttHandler(req, res) {
  const mime = (req.headers['content-type'] || '').split(';')[0].trim();
  const ext = extensionFor(mime);
  if (!ext) return res.status(415).json({ error: `Formato de audio no soportado: ${mime || 'desconocido'}` });
  const body = req.body;
  if (!Buffer.isBuffer(body) || body.length < 100) return res.status(400).json({ error: 'Audio vacío' });
  if (body.length > MAX_STT_BYTES) return res.status(413).json({ error: 'Audio demasiado largo' });
  if (!process.env.OPENAI_API_KEY) return res.status(500).json({ error: 'Falta OPENAI_API_KEY en el servidor' });
  try {
    const file = await toFile(body, `voz.${ext}`, { type: mime });
    const params = { model: VOICE_CONFIG.sttModel, file };
    if (VOICE_CONFIG.sttModel === 'gpt-transcribe') params.languages = ['es'];
    else params.language = 'es';
    const result = await getClient().audio.transcriptions.create(params);
    // segundos de audio: los da la API si puede; si no, una estimación por tamaño (~16 kB/s)
    const secs = result.usage?.type === 'duration' ? Number(result.usage.seconds) || 0 : Math.max(1, body.length / 16000);
    if (req.persona) recordStt(req.persona, secs);
    res.json({ texto: String(result.text ?? '').trim() });
  } catch (err) {
    openaiError(res, err, 'stt');
  }
}
