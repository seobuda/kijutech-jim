// Servidor de Mark: sirve el frontend compilado y expone /api/*.
// Las claves de API solo viven aquí (cargadas desde .env).
import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createAuth, cargaSesiones, sessions } from './auth.js';
import { abreBD, bdResponde, cierraBD, hayBD } from './db.js';
import { chatHandler, resetHandler, CONFIG as CHAT_CONFIG } from './chat.js';
import { ttsHandler, sttHandler, VOICE_CONFIG } from './voice.js';
import { guard, allowRate, sessionUsage, globalUsage, cargaUso, LIMITS } from './usage.js';
import { imgHandler, preciosHandler } from './fichas.js';
import { apuntaDiag, apuntaPeticion, borrarHandler, permisoHandler, startCuaderno, terminaCuaderno } from './cuaderno.js';
import { clave, suscribir, sincronizar, probar, tickHandler, cargaAvisos, startAvisos } from './avisos.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT) || 3000;
const STARTED = Date.now();

if (!process.env.APP_PIN) {
  console.warn('[mark] AVISO: APP_PIN no está definido en .env. Nadie podrá entrar.');
}

const app = express();
// Solo nos fiamos del proxy local (cloudflared/nginx en la misma máquina). Con `true`, cualquiera
// podría inventarse X-Forwarded-For y saltarse el bloqueo de intentos del PIN.
app.set('trust proxy', process.env.TRUST_PROXY || 'loopback');
app.disable('x-powered-by');

// Desde internet, siempre cifrado: el PIN no puede viajar por http. (En local no hay proxy ni cabecera.)
app.use((req, res, next) => {
  if (req.get('x-forwarded-proto') !== 'http') return next();
  res.redirect(308, `https://${req.get('host')}${req.originalUrl}`);
});

// Cabeceras de seguridad. La cámara y el micrófono solo para esta web; sin recursos de terceros.
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'wasm-unsafe-eval'", // wasm de MediaPipe
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self' blob: data:",
  "worker-src 'self' blob:",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), screen-wake-lock=(self), geolocation=(), payment=(), usb=()');
  if (req.secure) res.setHeader('Strict-Transport-Security', 'max-age=15552000');
  next();
});
// cuerpos pequeños por defecto; solo /api/chat (con PIN) admite una foto
const jsonSmall = express.json({ limit: '16kb' });
const jsonPhoto = express.json({ limit: '4mb' });
app.use((req, res, next) => (req.path === '/api/chat' ? next() : jsonSmall(req, res, next)));

const auth = createAuth(process.env.APP_PIN || '');

// --- API pública (sin PIN) ---
app.get('/api/health', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const bd = await bdResponde(); // null: sin base de datos configurada
  res.status(bd === false ? 503 : 200).json({
    ok: bd !== false,
    bd,
    uptimeS: Math.round((Date.now() - STARTED) / 1000),
    claude: !!process.env.ANTHROPIC_API_KEY,
    voz: !!process.env.OPENAI_API_KEY,
    pin: !!process.env.APP_PIN,
  });
});
app.post('/api/login', auth.login);
app.get('/api/session', auth.session);
app.post('/api/logout', auth.logout);

// Panel del dueño: uso y coste del día de todo el servidor (sin contenido). Solo con ADMIN_TOKEN.
app.get('/api/admin/uso', (req, res) => {
  const token = process.env.ADMIN_TOKEN || '';
  const given = String(req.headers['x-admin-token'] ?? '');
  const ok = token.length >= 12 && given.length === token.length && crypto.timingSafeEqual(Buffer.from(given), Buffer.from(token));
  if (!ok) return res.status(404).json({ error: 'No encontrado' });
  res.json({ ...globalUsage(), sesionesEnMemoria: sessions.size, limites: LIMITS });
});

// --- A partir de aquí, todo /api/* exige PIN ---
app.use('/api', auth.require);

app.get('/api/ping', (req, res) => res.json({ ok: true }));
app.get('/api/uso', (req, res) => res.json(sessionUsage(req.markSession)));

// registro breve de las peticiones de voz y chat (sin contenido) para diagnosticar desde el PC
app.use('/api', (req, res, next) => {
  if (!/^\/(tts|stt|chat)$/.test(req.path)) return next();
  const start = Date.now();
  const ruta = req.path;
  res.on('finish', () => {
    const ms = Date.now() - start;
    console.log(`[api] ${req.method} ${ruta} ${res.statusCode} ${ms} ms`);
    apuntaPeticion(req.markSession, ruta, res.statusCode, ms);
  });
  next();
});

// diagnóstico enviado por el navegador (estado del audio, errores…)
app.post('/api/diag', guard('diag'), (req, res) => {
  const sid = String(req.markSession?.id ?? '').slice(0, 4);
  const e = String(req.body?.e ?? '').slice(0, 40);
  const d = JSON.stringify(req.body?.d ?? '').slice(0, 400);
  console.log(`[diag ${sid}] ${e} ${d}`);
  apuntaDiag(req.markSession, e, req.body?.d);
  res.status(204).end();
});
app.post('/api/chat', guard('chat'), jsonPhoto, chatHandler);
app.post('/api/chat/reset', resetHandler);
// cuaderno de uso: permiso de la persona para guardar su texto, y borrarlo
const ritmoCuaderno = (req, res, next) => (allowRate(req.markSession, 'cuaderno') ? next() : res.status(429).json({ error: 'Espera un poco' }));
app.post('/api/cuaderno', ritmoCuaderno, permisoHandler);
app.post('/api/cuaderno/borrar', ritmoCuaderno, borrarHandler);
// fotos de las fichas de producto (solo las que ha firmado el propio servidor)
app.get('/api/img', (req, res, next) => (allowRate(req.markSession, 'img') ? next() : res.status(429).end()), imgHandler);
// avisos con la app cerrada (Web Push): clave pública, suscripción y listas del móvil
app.get('/api/avisos/clave', clave);
app.post('/api/avisos/suscribir', suscribir);
app.post('/api/avisos/sincronizar', (req, res, next) => (allowRate(req.markSession, 'avisos') ? next() : res.status(429).json({ error: 'Espera un poco' })), sincronizar);
app.post('/api/avisos/probar', (req, res, next) => (allowRate(req.markSession, 'precios') ? next() : res.status(429).json({ error: 'Espera un poco' })), probar);
app.post('/api/avisos/_tick', tickHandler); // solo responde en las pruebas
// precios vigilados (los guarda el móvil; aquí solo se comprueban)
app.post('/api/precios', (req, res, next) => (allowRate(req.markSession, 'precios') ? next() : res.status(429).json({ error: 'Espera un poco' })), preciosHandler);
app.post('/api/tts', guard('tts'), ttsHandler);
app.post('/api/stt', guard('stt'), express.raw({ type: ['audio/*', 'video/mp4', 'video/webm', 'application/octet-stream'], limit: '6mb' }), sttHandler);

app.use('/api', (req, res) => res.status(404).json({ error: 'No encontrado' }));

// --- Frontend compilado ---
// el service worker nunca se cachea: así una versión nueva llega en la siguiente visita
app.get('/sw.js', (req, res, next) => {
  res.setHeader('Cache-Control', 'no-cache');
  next();
});
app.use('/assets', express.static(path.join(DIST, 'assets'), { immutable: true, maxAge: '365d' }));
app.use('/models', express.static(path.join(DIST, 'models'), { maxAge: '30d' }));
app.use(express.static(DIST, { index: false }));
// detector de caras del ente (MediaPipe): sus archivos wasm, servidos desde node_modules
app.use('/mediapipe', express.static(path.resolve(__dirname, '..', 'node_modules', '@mediapipe', 'tasks-vision', 'wasm'), { maxAge: '7d' }));
// el ente vivía en /ente: los enlaces e iconos antiguos siguen valiendo
app.get(/^\/ente(\/debug)?\/?$/, (req, res) => {
  res.setHeader('Cache-Control', 'no-cache');
  res.redirect(302, req.originalUrl.replace(/^\/ente\/?/, '/'));
});
app.get(/.*/, (req, res) => {
  // /mark (y /mark/debug): Mark; /privacidad: la política; el resto, el ente (con /debug para pruebas)
  const page = /^\/mark(\/|$)/.test(req.path) ? 'index.html' : /^\/privacidad\/?$/.test(req.path) ? 'privacidad.html' : 'ente.html';
  const index = path.join(DIST, page);
  if (!fs.existsSync(index)) {
    return res.status(500).send('Falta compilar el frontend: ejecuta "npm run build".');
  }
  res.setHeader('Cache-Control', 'no-cache');
  res.sendFile(index);
});

// errores no previstos (JSON mal formado, cuerpo demasiado grande…): respuesta corta, sin trazas
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err?.status || err?.statusCode || 500;
  if (status >= 500) console.error('[mark] error:', err?.message ?? err);
  res.status(status).json({ error: status === 413 ? 'Demasiado grande' : status < 500 ? 'Petición no válida' : 'Error del servidor' });
});

// primero lo guardado; hasta entonces no se atiende a nadie
try {
  await abreBD();
  await cargaSesiones();
  await cargaUso();
  await cargaAvisos();
} catch (err) {
  console.error('[mark]', err.message);
  process.exit(1);
}
if (!hayBD) console.warn('[mark] AVISO: sin DATABASE_URL. Todo queda en memoria y se pierde al parar.');
startAvisos();
startCuaderno();
const server = app.listen(PORT, () => {
  console.log(`[mark] Servidor escuchando en http://localhost:${PORT}`);
  console.log(`[mark] Claude: ${CHAT_CONFIG.model} (effort ${CHAT_CONFIG.effort}, búsqueda ${CHAT_CONFIG.webSearch})`);
  console.log(`[mark] Voz: ${VOICE_CONFIG.ttsModel}/${VOICE_CONFIG.ttsVoice} · STT: ${VOICE_CONFIG.sttModel}`);
  console.log(`[mark] Límites: ${LIMITS.sessionDaily} $/sesión/día, ${LIMITS.globalDaily} $/día en total`);
});

// apagado limpio: deja terminar las respuestas en curso (máx. 8 s) y guarda lo que quede
for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    console.log(`[mark] ${sig}: cerrando…`);
    const adios = async () => {
      await terminaCuaderno();
      await cierraBD().catch((err) => console.error('[bd]', err.message));
      process.exit(0);
    };
    server.close(() => void adios());
    server.closeIdleConnections();
    setTimeout(() => void adios(), 8000).unref();
  });
}
