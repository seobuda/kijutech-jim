// Autenticación por PIN con sesiones en memoria (cookie httpOnly).
import crypto from 'node:crypto';

const COOKIE = 'mark_sid';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 días
const MAX_FAILS = 5;
const LOCK_MS = 60 * 1000;

/** Sesiones activas: id -> { created, data } (data se usará para el historial). */
export const sessions = new Map();

function parseCookies(header = '') {
  const out = {};
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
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

export function createAuth(pin) {
  const fails = new Map(); // ip -> { count, until }

  function login(req, res) {
    const ip = req.ip || 'desconocida';
    const f = fails.get(ip);
    if (f && f.until > Date.now()) {
      return res.status(429).json({ error: 'Demasiados intentos. Espera un minuto.' });
    }
    const given = String(req.body?.pin ?? '');
    if (!pin || !safeEqual(given, pin)) {
      const expiredLock = f && f.until && f.until <= Date.now();
      const count = (f && !expiredLock ? f.count : 0) + 1;
      fails.set(ip, { count, until: count >= MAX_FAILS ? Date.now() + LOCK_MS : 0 });
      return res.status(401).json({ error: 'PIN incorrecto' });
    }
    fails.delete(ip);
    const sid = crypto.randomBytes(24).toString('hex');
    sessions.set(sid, { id: sid, created: Date.now(), data: {} });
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

  return { login, session, require };
}
