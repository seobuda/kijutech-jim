// Autenticación por PIN (cookie httpOnly). Las sesiones están en memoria y, sin la conversación, en la
// base de datos, para que un reinicio no eche a nadie.
import crypto from 'node:crypto';
import { consulta, guardaPronto, hayBD, olvidaPendiente } from './db.js';

const COOKIE = 'mark_sid';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 días
const MAX_FAILS = 5;
const LOCK_MS = 60 * 1000;
// límite global: un PIN corto no aguanta un ataque repartido entre muchas IP
const GLOBAL_MAX_FAILS = Number(process.env.PIN_GLOBAL_MAX_FAILS) || 30;
const GLOBAL_WINDOW_MS = 10 * 60 * 1000;
const MAX_SESSIONS = Number(process.env.MAX_SESSIONS) || 5000;

/** Sesiones activas: id -> { id, created, data } (data guarda la conversación y el uso).
 *  El id es el resumen (sha256) de la cookie: quien lea la base de datos no puede entrar con él. */
export const sessions = new Map();
const idDe = (sid) => crypto.createHash('sha256').update(sid).digest('hex');

/** Guarda la sesión: solo el uso del día y el permiso, nunca lo hablado. */
export function guardaSesion(s) {
  guardaPronto(`sesion:${s.id}`, async () => {
    if (!sessions.has(s.id)) return; // se cerró mientras tanto
    await consulta('insert into sesiones (id, creada, datos) values ($1, $2, $3) on conflict (id) do update set datos = excluded.datos', [
      s.id, new Date(s.created), JSON.stringify({ usage: s.data.usage, cuaderno: s.data.cuaderno }),
    ]);
  });
}
async function olvidaSesion(id) {
  sessions.delete(id);
  olvidaPendiente(`sesion:${id}`);
  if (hayBD) await consulta('delete from sesiones where id = $1', [id]).catch((err) => console.error('[bd] sesión:', err.message));
}
export async function cargaSesiones() {
  if (!hayBD) return;
  await consulta('delete from sesiones where creada < $1', [new Date(Date.now() - SESSION_TTL_MS)]);
  for (const f of await consulta('select id, creada, datos from sesiones order by creada desc limit $1', [MAX_SESSIONS]).then((r) => r.reverse())) {
    sessions.set(f.id, { id: f.id, created: f.creada.getTime(), data: f.datos });
  }
}

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    try {
      out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
    } catch {
      /* cookie mal codificada: se ignora */
    }
  }
  return out;
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function getSession(req) {
  const sid = parseCookies(req.headers.cookie)[COOKIE];
  if (!sid) return null;
  const s = sessions.get(idDe(sid));
  if (!s) return null;
  if (Date.now() - s.created > SESSION_TTL_MS) {
    void olvidaSesion(s.id);
    return null;
  }
  return s;
}

/** Borra sesiones caducadas y, si hay demasiadas, las más antiguas. */
export function sweepSessions(now = Date.now()) {
  let removed = 0;
  for (const [sid, s] of sessions) {
    if (now - s.created > SESSION_TTL_MS) {
      void olvidaSesion(sid);
      removed++;
    }
  }
  // Map conserva el orden de inserción: las primeras son las más antiguas
  for (const sid of sessions.keys()) {
    if (sessions.size <= MAX_SESSIONS) break;
    void olvidaSesion(sid);
    removed++;
  }
  return removed;
}

export function createAuth(pin) {
  const fails = new Map(); // ip -> { count, at, until }
  let globalFails = []; // instantes de los fallos recientes (todas las IP)

  const timer = setInterval(() => {
    sweepSessions();
    const now = Date.now();
    for (const [ip, f] of fails) if (now - f.at > LOCK_MS && f.until < now) fails.delete(ip);
    globalFails = globalFails.filter((t) => now - t < GLOBAL_WINDOW_MS);
  }, 60_000);
  timer.unref();

  function login(req, res) {
    const ip = req.ip || 'desconocida';
    const now = Date.now();
    const f = fails.get(ip);
    if (f && f.until > now) {
      return res.status(429).json({ error: 'Demasiados intentos. Espera un minuto.' });
    }
    globalFails = globalFails.filter((t) => now - t < GLOBAL_WINDOW_MS);
    if (globalFails.length >= GLOBAL_MAX_FAILS) {
      return res.status(429).json({ error: 'Demasiados intentos. Espera unos minutos.' });
    }
    const given = String(req.body?.pin ?? '');
    if (!pin || !safeEqual(given, pin)) {
      const expiredLock = f && f.until && f.until <= now;
      const count = (f && !expiredLock ? f.count : 0) + 1;
      fails.set(ip, { count, at: now, until: count >= MAX_FAILS ? now + LOCK_MS : 0 });
      globalFails.push(now);
      return res.status(401).json({ error: 'PIN incorrecto' });
    }
    fails.delete(ip);
    const sid = crypto.randomBytes(24).toString('hex');
    const s = { id: idDe(sid), created: Date.now(), data: {} };
    sessions.set(s.id, s);
    guardaSesion(s);
    if (sessions.size > MAX_SESSIONS) sweepSessions();
    const secure = req.secure ? '; Secure' : '';
    res.setHeader(
      'Set-Cookie',
      `${COOKIE}=${sid}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_MS / 1000}${secure}`,
    );
    res.json({ ok: true });
  }

  function session(req, res) {
    res.json({ ok: !!getSession(req) });
  }

  function require(req, res, next) {
    const s = getSession(req);
    if (!s) return res.status(401).json({ error: 'Necesitas el PIN' });
    req.markSession = s;
    next();
  }

  /** Cierra la sesión y borra su conversación de la memoria del servidor. */
  async function logout(req, res) {
    const sid = parseCookies(req.headers.cookie)[COOKIE];
    if (sid) await olvidaSesion(idDe(sid));
    res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
    res.json({ ok: true });
  }

  return { login, session, require, logout };
}
