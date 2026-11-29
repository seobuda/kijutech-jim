// Voz con la API de OpenAI: /api/tts (texto → audio) y /api/stt (audio → texto).
import OpenAI, { toFile } from 'openai';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { recordTts, recordStt } from './usage.js';

export const VOICE_CONFIG = {
  ttsModel: process.env.OPENAI_TTS_MODEL || 'gpt-4o-mini-tts',
  ttsVoice: process.env.OPENAI_TTS_VOICE || 'ash',
  // mp3: lo decodifica bien Safari (iOS) y pesa ~5 veces menos que wav por datos móviles
  ttsFormat: 'mp3',
  sttModel: process.env.OPENAI_STT_MODEL || 'gpt-transcribe',
};

const TTS_INSTRUCTIONS =
  'Eres Mark, un personaje de dibujos animados joven, simpático y lleno de energía. ' +
  'Habla en español de España, con tono alegre, cálido y expresivo, ritmo ágil y natural, ' +
  'como en una serie infantil. Pronuncia con claridad.';

// el ente: un compañero adulto, sereno y cercano (nada infantil)
const TTS_INSTRUCTIONS_ENTE =
  'Eres un compañero digital sereno y cercano. Habla en español de España, con voz adulta, cálida y tranquila, ' +
  'ritmo natural y ágil, sin exagerar la entonación ni sonar infantil. Pronuncia con claridad.';
const ENTE_VOICE = process.env.OPENAI_TTS_VOICE_ENTE || '';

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
  const ente = req.body?.cuerpo === 'ente';
  // si el navegador cancela (interrupción), se corta también la petición a OpenAI
  const abort = new AbortController();
  res.on('close', () => {
    if (!res.writableFinished) abort.abort();
  });
  try {
    const audio = await getClient().audio.speech.create(
      {
        model: VOICE_CONFIG.ttsModel,
        voice: (ente && ENTE_VOICE) || VOICE_CONFIG.ttsVoice,
        input: texto,
        instructions: VOICE_CONFIG.ttsModel.startsWith('tts-1') ? undefined : ente ? TTS_INSTRUCTIONS_ENTE : TTS_INSTRUCTIONS,
        response_format: VOICE_CONFIG.ttsFormat,
      },
      { signal: abort.signal },
    );
    if (req.markSession) recordTts(req.markSession, texto.length);
    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Cache-Control', 'no-store');
    // el audio llega por partes (chunked): lo reenviamos según llega. pipeline (no .pipe) para que
    // un corte a mitad (el usuario interrumpe y el navegador cierra) no deje un 'error' sin capturar
    // que tumbaría el servidor
    await pipeline(Readable.fromWeb(audio.body), res).catch(() => {
      if (!res.writableEnded) res.destroy();
    });
  } catch (err) {
    if (abort.signal.aborted) return res.end();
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
    if (req.markSession) recordStt(req.markSession, secs);
    res.json({ texto: String(result.text ?? '').trim() });
  } catch (err) {
    openaiError(res, err, 'stt');
  }
}
