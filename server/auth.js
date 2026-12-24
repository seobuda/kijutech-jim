// Cuentas: cada persona entra con su usuario y su clave (cookie httpOnly) y solo ve lo suyo.
//
// - La primera cuenta (quien administra) se crea con el PIN de APP_PIN. Después el PIN ya no abre nada.
// - Las demás, con un enlace de invitación de un solo uso que crea quien administra.
// - Quién es cada uno sale siempre de aquí, de la sesión: nunca de lo que diga el navegador ni Claude.
//
// Personas y sesiones están en memoria y en la base de datos: un reinicio no echa a nadie. La conversación
// en curso va con la sesión, solo en memoria (lo que se guarda de ella, en memoria.js).
import crypto from 'node:crypto';
import { consulta, guardaPronto, hayBD, olvidaPendiente, transaccion } from './db.js';

const COOKIE = 'ente_sid';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30; // 30 días
const INVITACION_MS = 1000 * 60 * 60 * 24 * 7; // 7 días
const MAX_FAILS = 5;
const MAX_FAILS_IP = 15; // una oficina entera sale por la misma dirección
const LOCK_MS = 60 * 1000;
// límite global: una clave corta no aguanta un ataque repartido entre muchas IP
const GLOBAL_MAX_FAILS = Number(process.env.PIN_GLOBAL_MAX_FAILS) || 30;
const GLOBAL_WINDOW_MS = 10 * 60 * 1000;
const MAX_SESSIONS = Number(process.env.MAX_SESSIONS) || 5000;

const resumen = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
const iguales = (a, b) => crypto.timingSafeEqual(Buffer.from(resumen(a)), Buffer.from(resumen(b)));

// ---------------------------------------------------------------------------------------------
// Claves: scrypt con unos 16 MB por intento (el contenedor tiene 512), de dos en dos como mucho
// ---------------------------------------------------------------------------------------------
const SCRYPT = { N: 2 ** 14, r: 8, p: 5 };
let calculando = 0;
const esperan = [];
/** @param sigue se mira al llegar el turno: si dice que no, no se calcula (devuelve null) */
async function deriva(clave, sal, { N, r, p } = SCRYPT, sigue = () => true) {
  if (calculando >= 2) await new Promise((ok) => esperan.push(ok));
  else calculando++;
  try {
    if (!sigue()) return null;
    return await new Promise((ok, mal) => crypto.scrypt(clave.normalize('NFKC'), sal, 32, { N, r, p, maxmem: 64 * 1024 * 1024 }, (e, k) => (e ? mal(e) : ok(k))));
  } finally {
    // el hueco pasa directamente al siguiente
    const otro = esperan.shift();
    if (otro) otro();
    else calculando--;
  }
}
async function cifraClave(clave) {
  const sal = crypto.randomBytes(16);
  const k = await deriva(clave, sal);
  return ['scrypt', SCRYPT.N, SCRYPT.r, SCRYPT.p, sal.toString('base64url'), k.toString('base64url')].join('$');
}
const DE_PEGA = `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${Buffer.alloc(16).toString('base64url')}$${Buffer.alloc(32).toString('base64url')}`;
async function claveVale(clave, guardada, sigue) {
  // si el usuario no existe se calcula igual: tardar menos diría quién tiene cuenta
  const [, N, r, p, sal, k] = (guardada ?? DE_PEGA).split('$');
  const mia = await deriva(clave, Buffer.from(sal, 'base64url'), { N: +N, r: +r, p: +p }, sigue);
  if (!mia) return null;
  return crypto.timingSafeEqual(mia, Buffer.from(k, 'base64url')) && !!guardada;
}

// ---------------------------------------------------------------------------------------------
// Personas
// ---------------------------------------------------------------------------------------------
/** id -> { id, nombre, usuario, rol, activa, ajustes, vista, data } (data: gasto de hoy y ritmo). */
export const personas = new Map();

function anota(f) {
  const p = { id: f.id, nombre: f.nombre, usuario: f.usuario, rol: f.rol, activa: f.activa, ajustes: f.ajustes ?? {}, vista: f.vista?.getTime() ?? 0, data: f.uso ? { usage: f.uso } : {} };
  personas.set(p.id, p);
  return p;
}
/** Guarda sus ajustes, su gasto de hoy y cuándo se le vio. */
export function guardaPersona(p) {
  if (!personas.has(p.id)) return;
  guardaPronto(`persona:${p.id}`, () =>
    consulta('update personas set ajustes = $2, uso = $3, vista = $4 where id = $1', [p.id, JSON.stringify(p.ajustes), p.data.usage ? JSON.stringify(p.data.usage) : null, p.vista ? new Date(p.vista) : null]));
}
const publica = (p) => ({ id: p.id, nombre: p.nombre, usuario: p.usuario, dueno: p.rol === 'dueno', ajustes: p.ajustes });

export async function cargaPersonas() {
  for (const f of await consulta('select id, nombre, usuario, rol, activa, ajustes, uso, vista from personas')) anota(f);
}

// ---------------------------------------------------------------------------------------------
// Sesiones
// ---------------------------------------------------------------------------------------------
/** id -> { id, created, persona, data } (data: la conversación en curso).
 *  El id es el resumen de la cookie: quien lea la base de datos no puede entrar con él. */
export const sessions = new Map();
export const sesionesDe = (personaId) => [...sessions.values()].filter((s) => s.persona?.id === personaId);

async function olvidaSesion(id) {
  sessions.delete(id);
  if (hayBD) await consulta('delete from sesiones where id = $1', [id]).catch((err) => console.error('[bd] sesión:', err.message));
}
const cierraSesionesDe = (personaId) => Promise.all(sesionesDe(personaId).map((s) => olvidaSesion(s.id)));

export async function cargaSesiones() {
  await consulta('delete from sesiones where creada < $1', [new Date(Date.now() - SESSION_TTL_MS)]);
  await consulta('delete from invitaciones where caduca < now()');
  for (const f of (await consulta('select id, creada, persona_id from sesiones order by creada desc limit $1', [MAX_SESSIONS])).reverse()) {
    const persona = personas.get(f.persona_id);
    if (persona) sessions.set(f.id, { id: f.id, created: f.creada.getTime(), persona, data: {} });
  }
}

function leeCookie(req) {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const i = part.indexOf('=');
    if (i > 0 && part.slice(0, i).trim() === COOKIE) return part.slice(i + 1).trim();
  }
  return '';
}

export function getSession(req) {
  const sid = leeCookie(req);
  const s = sid && sessions.get(resumen(sid));
  if (!s) return null;
  if (Date.now() - s.created > SESSION_TTL_MS || !s.persona.activa) {
    void olvidaSesion(s.id);
    return null;
  }
  return s;
}

/** Borra sesiones caducadas y, si hay demasiadas, las más antiguas. */
export function sweepSessions(now = Date.now()) {
  let removed = 0;
  for (const [id, s] of sessions) {
    if (now - s.created > SESSION_TTL_MS) {
      void olvidaSesion(id);
      removed++;
    }
  }
  // Map conserva el orden de inserción: las primeras son las más antiguas
  for (const id of sessions.keys()) {
    if (sessions.size <= MAX_SESSIONS) break;
    void olvidaSesion(id);
    removed++;
  }
  return removed;
}

async function abreSesion(req, res, persona) {
  const sid = crypto.randomBytes(24).toString('hex');
  const s = { id: resumen(sid), created: Date.now(), persona, data: {} };
  await consulta('insert into sesiones (id, creada, persona_id) values ($1, $2, $3)', [s.id, new Date(s.created), persona.id]);
  // en este navegador podía haber otra abierta
  const anterior = leeCookie(req);
  if (anterior) await olvidaSesion(resumen(anterior));
  sessions.set(s.id, s);
  if (sessions.size > MAX_SESSIONS) sweepSessions();
  persona.vista = Date.now();
  guardaPersona(persona);
  res.setHeader('Set-Cookie', `${COOKIE}=${sid}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${SESSION_TTL_MS / 1000}${req.secure ? '; Secure' : ''}`);
  res.json({ ok: true, cuenta: publica(persona) });
}

// ---------------------------------------------------------------------------------------------
// Rutas
// ---------------------------------------------------------------------------------------------
const limpia = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const validaUsuario = (u) => /^[a-z0-9][a-z0-9._-]{2,29}$/.test(u);
const usuarioDe = (v) => limpia(v, 60).toLowerCase();

/** @param alBorrar se llama con el id de una persona cuando se borra su cuenta (avisos, memoria…) */
export function createAuth(pin, alBorrar = () => undefined) {
  const fails = new Map(); // ip o usuario -> { count, at, until }
  let globalFails = []; // instantes de los fallos recientes (todas las IP)

  setInterval(() => {
    sweepSessions();
    const now = Date.now();
    for (const [k, f] of fails) if (now - f.at > LOCK_MS && f.until < now) fails.delete(k);
    globalFails = globalFails.filter((t) => now - t < GLOBAL_WINDOW_MS);
  }, 60_000).unref();

  /** Por qué no se admiten más intentos ahora, o ''. */
  function freno(claves) {
    const now = Date.now();
    if (claves.some((k) => fails.get(k)?.until > now)) return 'Demasiados intentos. Espera un minuto.';
    globalFails = globalFails.filter((t) => now - t < GLOBAL_WINDOW_MS);
    return globalFails.length >= GLOBAL_MAX_FAILS ? 'Demasiados intentos. Espera unos minutos.' : '';
  }
  function frenado(res, claves) {
    const error = freno(claves);
    if (error) res.status(429).json({ error });
    return !!error;
  }
  function fallo(claves) {
    const now = Date.now();
    for (const k of claves) {
      const f = fails.get(k);
      const count = (f && !(f.until && f.until <= now) ? f.count : 0) + 1;
      fails.set(k, { count, at: now, until: count >= (k.startsWith('ip:') ? MAX_FAILS_IP : MAX_FAILS) ? now + LOCK_MS : 0 });
    }
    globalFails.push(now);
  }
  const ipDe = (req) => `ip:${req.ip || 'desconocida'}`;

  /** POST /api/login { usuario, clave } */
  async function login(req, res) {
    const usuario = usuarioDe(req.body?.usuario);
    const claves = [ipDe(req), `u:${usuario}`];
    if (frenado(res, claves)) return;
    const f = usuario && (await consulta('select id, clave from personas where usuario = $1', [usuario]))[0];
    // el freno se vuelve a mirar cuando le toca: mil intentos a la vez no se cuelan mientras se calcula el primero
    const vale = await claveVale(String(req.body?.clave ?? '').slice(0, 200), f?.clave, () => !freno(claves));
    if (vale === null) return void frenado(res, claves);
    const p = vale && personas.get(f.id);
    if (!p) {
      fallo(claves);
      return res.status(401).json({ error: 'Usuario o clave incorrectos' });
    }
    // solo la cuenta: entrar en la propia no da más intentos contra las demás
    fails.delete(`u:${usuario}`);
    if (!p.activa) return res.status(403).json({ error: 'Esta cuenta no tiene acceso ahora mismo' });
    await abreSesion(req, res, p);
  }

  const invitacion = async (codigo, q = consulta) =>
    (await q('select i.nombre, i.persona_id, p.usuario from invitaciones i left join personas p on p.id = i.persona_id where codigo_hash = $1 and caduca > now()', [resumen(codigo)]))[0];

  /** POST /api/invitacion { codigo }: para quién es el enlace que se ha abierto. */
  async function verInvitacion(req, res) {
    if (frenado(res, [ipDe(req)])) return;
    const i = await invitacion(req.body?.codigo);
    if (!i) {
      fallo([ipDe(req)]);
      return res.status(404).json({ error: 'Este enlace ya no vale. Pide otro.' });
    }
    res.json({ nombre: i.nombre, usuario: i.usuario ?? undefined });
  }

  /** POST /api/alta { nombre, usuario, clave, pin | codigo }: crea la cuenta (o pone clave nueva) y entra. */
  async function alta(req, res) {
    const ip = [ipDe(req)];
    if (frenado(res, ip)) return;
    const { pin: dado, codigo } = req.body ?? {};
    const nombre = limpia(req.body?.nombre, 40);
    const usuario = usuarioDe(req.body?.usuario);
    const clave = String(req.body?.clave ?? '');
    const primera = !personas.size;
    let inv;
    if (primera) {
      if (!pin || !iguales(dado ?? '', pin)) {
        fallo(ip);
        return res.status(401).json({ error: 'PIN incorrecto' });
      }
    } else {
      inv = await invitacion(codigo);
      if (!inv) {
        fallo(ip);
        return res.status(401).json({ error: 'Este enlace ya no vale. Pide otro.' });
      }
    }
    if (clave.length < 8 || clave.length > 200) return res.status(400).json({ error: 'La clave necesita 8 caracteres o más' });
    if (!inv?.persona_id) {
      if (!nombre) return res.status(400).json({ error: 'Dime cómo te llamas' });
      if (!validaUsuario(usuario)) return res.status(400).json({ error: 'El usuario: de 3 a 30 letras sin tildes, números, punto o guion' });
    }
    const cifrada = await cifraClave(clave);
    let f;
    try {
      f = await transaccion(async (q) => {
        // el enlace se gasta y la cuenta se crea a la vez: si algo falla, el enlace sigue valiendo
        if (inv && !(await q('delete from invitaciones where codigo_hash = $1 and caduca > now() returning 1', [resumen(codigo)])).length) return null;
        if (inv?.persona_id) return (await q('update personas set clave = $2 where id = $1 returning *', [inv.persona_id, cifrada]))[0];
        return (await q('insert into personas (nombre, usuario, clave, rol) values ($1, $2, $3, $4) returning *', [nombre, usuario, cifrada, primera ? 'dueno' : 'persona']))[0];
      });
    } catch (err) {
      if (err.code === '23505') return res.status(409).json({ error: 'Ese usuario ya está cogido. Prueba con otro.' });
      throw err;
    }
    if (!f) return res.status(401).json({ error: 'Este enlace ya no vale. Pide otro.' });
    if (inv?.persona_id) await cierraSesionesDe(f.id); // clave nueva: fuera quien estuviera dentro
    const p = personas.get(f.id) ?? anota(f);
    if (!p.activa) return res.status(403).json({ error: 'Esta cuenta no tiene acceso ahora mismo' });
    await abreSesion(req, res, p);
  }

  /** GET /api/session: ¿hay sesión y de quién? `primera`: aún no hay ninguna cuenta. */
  function session(req, res) {
    const s = getSession(req);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: !!s, ...(s && { cuenta: publica(s.persona) }), ...(!personas.size && { primera: true }) });
  }

  function require(req, res, next) {
    const s = getSession(req);
    if (!s) return res.status(401).json({ error: 'Necesitas entrar en tu cuenta' });
    req.sesion = s;
    req.persona = s.persona;
    if (Date.now() - s.persona.vista > 600_000) {
      s.persona.vista = Date.now();
      guardaPersona(s.persona);
    }
    next();
  }
  const soloDueno = (req, res, next) => (req.persona.rol === 'dueno' ? next() : res.status(404).json({ error: 'No encontrado' }));

  /** Cierra la sesión y borra su conversación de la memoria del servidor. */
  async function logout(req, res) {
    const sid = leeCookie(req);
    if (sid) await olvidaSesion(resumen(sid));
    res.setHeader('Set-Cookie', `${COOKIE}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
    res.json({ ok: true });
  }

  /** POST /api/cuenta/borrar { clave }: la persona borra su cuenta y todo lo suyo. */
  async function borraCuenta(req, res) {
    const p = req.persona;
    if (p.rol === 'dueno') return res.status(400).json({ error: 'La cuenta que administra no se puede borrar desde aquí' });
    const claves = [ipDe(req), `u:${p.usuario}`];
    if (frenado(res, claves)) return;
    const [f] = await consulta('select clave from personas where id = $1', [p.id]);
    if (!(await claveVale(String(req.body?.clave ?? '').slice(0, 200), f?.clave))) {
      fallo(claves);
      return res.status(403).json({ error: 'La clave no es correcta' });
    }
    await borraPersona(p.id);
    res.json({ ok: true });
  }
  async function borraPersona(id) {
    sesionesDe(id).forEach((s) => sessions.delete(s.id));
    personas.delete(id);
    olvidaPendiente(`persona:${id}`);
    await alBorrar(id);
    await consulta('delete from personas where id = $1', [id]); // lo demás cae detrás
  }

  // --- quien administra: ve quién usa el ente y cuánto gasta, nunca lo que recuerda de cada uno ---
  async function lista(req, res) {
    const invitadas = await consulta('select nombre, caduca from invitaciones where persona_id is null and caduca > now() order by caduca');
    res.json({
      personas: [...personas.values()].map((p) => ({ id: p.id, nombre: p.nombre, usuario: p.usuario, dueno: p.rol === 'dueno', activa: p.activa, vista: p.vista || null, uso: p.data.usage?.day === new Date().toISOString().slice(0, 10) ? { usd: Math.round(p.data.usage.usd * 1000) / 1000, mensajes: p.data.usage.chats } : { usd: 0, mensajes: 0 } })),
      invitadas,
    });
  }
  async function invita(req, res) {
    const nombre = limpia(req.body?.nombre, 40);
    if (!nombre) return res.status(400).json({ error: '¿Para quién es?' });
    res.json({ codigo: await creaInvitacion(nombre) });
  }
  /** POST /api/personas/:id { activa } | { clave: true } (enlace para poner otra) | { borrar: true } */
  async function cambia(req, res) {
    const p = personas.get(req.params.id);
    if (!p || p.rol === 'dueno') return res.status(404).json({ error: 'No encontrado' });
    if (req.body?.clave === true) return res.json({ codigo: await creaInvitacion(p.nombre, p.id) });
    if (req.body?.borrar === true) {
      if (p.activa) return res.status(400).json({ error: 'Primero quítale el acceso' });
      await borraPersona(p.id);
      return res.json({ ok: true });
    }
    if (typeof req.body?.activa !== 'boolean') return res.status(400).json({ error: 'Petición no válida' });
    p.activa = req.body.activa;
    await consulta('update personas set activa = $2 where id = $1', [p.id, p.activa]);
    if (!p.activa) await cierraSesionesDe(p.id);
    res.json({ ok: true });
  }

  return { login, verInvitacion, alta, session, require, soloDueno, logout, borraCuenta, lista, invita, cambia };
}

/** Enlace de un solo uso para crear una cuenta o, con `personaId`, para ponerle otra clave. */
export async function creaInvitacion(nombre, personaId = null) {
  const codigo = crypto.randomBytes(24).toString('base64url');
  if (personaId) await consulta('delete from invitaciones where persona_id = $1', [personaId]);
  await consulta('insert into invitaciones (codigo_hash, nombre, persona_id, caduca) values ($1, $2, $3, $4)', [resumen(codigo), nombre, personaId, new Date(Date.now() + INVITACION_MS)]);
  return codigo;
}
