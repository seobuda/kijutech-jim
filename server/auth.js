// Autenticación por PIN con sesiones en memoria (cookie httpOnly).
import crypto from 'node:crypto';

const COOKIE = 'mark_sid';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 días
const MAX_FAILS = 5;
const LOCK_MS = 60 * 1000;
// límite global: un PIN corto no aguanta un ataque repartido entre muchas IP
const GLOBAL_MAX_FAILS = Number(process.env.PIN_GLOBAL_MAX_FAILS) || 30;
const GLOBAL_WINDOW_MS = 10 * 60 * 1000;
const MAX_SESSIONS = Number(process.env.MAX_SESSIONS) || 5000;

/** Sesiones activas: id -> { id, created, data } (data guarda la conversación y el uso). */
export const sessions = new Map();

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
  const s = sessions.get(sid);
  if (!s) return null;
  if (Date.now() - s.created > SESSION_TTL_MS) {
    sessions.delete(sid);
    return null;
  }
  return s;
}

/** Borra sesiones caducadas y, si hay demasiadas, las más antiguas. */
export function sweepSessions(now = Date.now()) {
  let removed = 0;
  for (const [sid, s] of sessions) {
    if (now - s.created > SESSION_TTL_MS) {
      sessions.delete(sid);
      removed++;
    }
  }
  // Map conserva el orden de inserción: las primeras son las más antiguas
  for (const sid of sessions.keys()) {
    if (sessions.size <= MAX_SESSIONS) break;
    sessions.delete(sid);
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
    sessions.set(sid, { id: sid, created: Date.now(), data: {} });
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
  function logout(req, res) {
    const sid = parseCookies(req.headers.cookie)[COOKIE];
    if (sid) sessions.delete(sid);
    res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
    res.json({ ok: true });
  }

  return { login, session, require, logout };
}
