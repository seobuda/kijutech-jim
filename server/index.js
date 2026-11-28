// Servidor de Mark: sirve el frontend compilado y expone /api/*.
// Las claves de API solo viven aquí (cargadas desde .env).
import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createAuth } from './auth.js';
import { chatHandler, resetHandler, CONFIG as CHAT_CONFIG } from './chat.js';
import { ttsHandler, sttHandler, VOICE_CONFIG } from './voice.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 3000;

if (!process.env.APP_PIN) {
  console.warn('[mark] AVISO: APP_PIN no está definido en .env. Nadie podrá entrar.');
}

const app = express();
app.set('trust proxy', true); // detrás del túnel de cloudflared
app.disable('x-powered-by');
app.use(express.json({ limit: '4mb' })); // admite una foto (visión del ente)

const auth = createAuth(process.env.APP_PIN || '');

// --- API pública (sin PIN) ---
app.post('/api/login', auth.login);
app.get('/api/session', auth.session);

// --- A partir de aquí, todo /api/* exige PIN ---
app.use('/api', auth.require);

app.get('/api/ping', (req, res) => res.json({ ok: true }));

// registro breve de las peticiones de voz y chat (sin contenido) para diagnosticar desde el PC
app.use('/api', (req, res, next) => {
  if (!/^\/(tts|stt|chat)$/.test(req.path)) return next();
  const start = Date.now();
  res.on('finish', () => console.log(`[api] ${req.method} ${req.path} ${res.statusCode} ${Date.now() - start} ms`));
  next();
});

// diagnóstico enviado por el navegador (estado del audio, errores…)
app.post('/api/diag', (req, res) => {
  const sid = String(req.markSession?.id ?? '').slice(0, 4);
  const e = String(req.body?.e ?? '').slice(0, 40);
  const d = JSON.stringify(req.body?.d ?? '').slice(0, 400);
  console.log(`[diag ${sid}] ${e} ${d}`);
  res.status(204).end();
});
app.post('/api/chat', chatHandler);
app.post('/api/chat/reset', resetHandler);
app.post('/api/tts', ttsHandler);
app.post('/api/stt', express.raw({ type: ['audio/*', 'video/mp4', 'video/webm', 'application/octet-stream'], limit: '26mb' }), sttHandler);

app.use('/api', (req, res) => res.status(404).json({ error: 'No encontrado' }));

// --- Frontend compilado ---
app.use(express.static(DIST, { index: false }));
// detector de caras del ente (MediaPipe): sus archivos wasm, servidos desde node_modules
app.use('/mediapipe', express.static(path.resolve(__dirname, '..', 'node_modules', '@mediapipe', 'tasks-vision', 'wasm'), { maxAge: '7d' }));
app.get(/.*/, (req, res) => {
  // /ente (y /ente/debug): el ente de código; el resto, Mark
  const page = /^\/ente(\/|$)/.test(req.path) ? 'ente.html' : 'index.html';
  const index = path.join(DIST, page);
  if (!fs.existsSync(index)) {
    return res.status(500).send('Falta compilar el frontend: ejecuta "npm run build".');
  }
  res.sendFile(index);
});

app.listen(PORT, () => {
  console.log(`[mark] Servidor escuchando en http://localhost:${PORT}`);
  console.log(`[mark] Claude: ${CHAT_CONFIG.model} (effort ${CHAT_CONFIG.effort}, búsqueda ${CHAT_CONFIG.webSearch})`);
  console.log(`[mark] Voz: ${VOICE_CONFIG.ttsModel}/${VOICE_CONFIG.ttsVoice} · STT: ${VOICE_CONFIG.sttModel}`);
});
