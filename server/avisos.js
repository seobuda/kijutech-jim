// Avisos con la app cerrada (Web Push): recordatorios y precios vigilados.
//
// El móvil es quien manda y le pasa sus listas al servidor al cambiar
// algo y al abrir la app. Aquí solo se guardan para poder avisar cuando la app está cerrada:
// cada 30 s mira si toca un recordatorio y cada hora (configurable) comprueba los precios. Lo que avisa
// con la app cerrada queda "pendiente" y el ente lo cuenta al volver a abrirla.
//
// Persistencia: un solo valor («avisos») en la base de datos.
// Cada móvil se identifica con un id aleatorio que genera él mismo, y es de la persona que lo usa: si en
// ese móvil entra otra, empieza de cero y no recibe nada de la anterior.
import crypto from 'node:crypto';
import https from 'node:https';
import webpush from 'web-push';
import { personas } from './auth.js';
import { guardaEstado, leeEstado } from './db.js';
import { getFicha, formatPrecio, assertPublicUrl, FichaError } from './fichas.js';

const MAX_DEVICES = 50;
const MAX_REMINDERS = 30;
const MAX_WATCHES = 12;
const TICK_MS = Number(process.env.AVISOS_TICK_MS) || 30_000;
const PRICE_EVERY_MS = (Number(process.env.AVISOS_PRECIOS_MIN) || 60) * 60_000;
const PENDING_MAX = 20;

let db = { vapid: null, dispositivos: {} };
const persist = () => guardaEstado('avisos', () => db, 300);

/** Lee lo guardado y prepara las claves VAPID: de .env si están; si no, se generan una vez y se guardan. */
export async function cargaAvisos() {
  db = { ...db, ...(await leeEstado('avisos')) };
  // los de antes de las cuentas no son de nadie: cada móvil se vuelve a apuntar al entrar
  for (const [id, d] of Object.entries(db.dispositivos)) if (!d.persona) delete db.dispositivos[id];
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    db.vapid = { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  } else if (!db.vapid) {
    db.vapid = webpush.generateVAPIDKeys();
    persist();
  }
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:avisos@example.com', db.vapid.publicKey, db.vapid.privateKey);
}

/** Al salir de la cuenta en un móvil, o al borrarla: ya no se le avisa de nada. */
export function olvidaMovil(req, res) {
  if (device(req.body?.deviceId, req.persona.id)) delete db.dispositivos[req.body.deviceId];
  persist();
  res.json({ ok: true });
}
export function olvidaMovilesDe(personaId) {
  for (const [id, d] of Object.entries(db.dispositivos)) if (d.persona === personaId) delete db.dispositivos[id];
  persist();
}

const LOCAL_OK = process.env.FICHAS_LOCAL_OK === '1';
let _agent = null;
const localAgent = () => (_agent ??= new https.Agent({ rejectUnauthorized: false }));
const validId = (id) => typeof id === 'string' && /^[A-Za-z0-9-]{16,64}$/.test(id);
const short = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

function device(id, persona, create = false) {
  if (!validId(id)) return null;
  let d = db.dispositivos[id];
  if (d && d.persona !== persona) d = undefined;
  if (!d && create) {
    const ids = Object.keys(db.dispositivos);
    if (ids.length >= MAX_DEVICES && !db.dispositivos[id]) {
      // fuera el que lleva más tiempo sin dar señales
      const oldest = ids.sort((a, b) => (db.dispositivos[a].visto ?? 0) - (db.dispositivos[b].visto ?? 0))[0];
      delete db.dispositivos[oldest];
    }
    d = db.dispositivos[id] = { persona, sub: null, recordatorios: [], vigilados: [], pendientes: [], visto: Date.now(), precios: 0 };
  }
  if (d) d.visto = Date.now();
  return d;
}

// ---------------------------------------------------------------------------------------------
// Rutas
// ---------------------------------------------------------------------------------------------
export function clave(req, res) {
  res.json({ publicKey: db.vapid.publicKey });
}

export async function suscribir(req, res) {
  const { deviceId, subscription: sub } = req.body ?? {};
  const d = device(deviceId, req.persona.id, true);
  if (!d) return res.status(400).json({ error: 'Dispositivo no válido' });
  if (sub === null) {
    d.sub = null;
    persist();
    return res.json({ ok: true, activo: false });
  }
  const endpoint = String(sub?.endpoint ?? '');
  const keys = sub?.keys ?? {};
  if (!endpoint || typeof keys.p256dh !== 'string' || typeof keys.auth !== 'string' || endpoint.length > 1000) {
    return res.status(400).json({ error: 'Suscripción no válida' });
  }
  // el servidor hará peticiones a esa dirección: solo https público (en las pruebas, también localhost)
  try {
    const u = await assertPublicUrl(endpoint);
    if (u.protocol !== 'https:' && !LOCAL_OK) throw new FichaError('Solo https');
  } catch {
    return res.status(400).json({ error: 'Dirección de avisos no válida' });
  }
  d.sub = { endpoint, keys: { p256dh: keys.p256dh.slice(0, 200), auth: keys.auth.slice(0, 100) } };
  persist();
  res.json({ ok: true, activo: true });
}

/** El móvil manda sus listas; el servidor devuelve el estado de los precios (lo que él haya visto
 *  más tarde) y los avisos que se dieron con la app cerrada. */
export function sincronizar(req, res) {
  const b = req.body ?? {};
  const d = device(b.deviceId, req.persona.id, true);
  if (!d) return res.status(400).json({ error: 'Dispositivo no válido' });
  const now = Date.now();
  if (Array.isArray(b.recordatorios)) {
    const enviados = new Set(d.recordatorios.filter((r) => r.enviado).map((r) => r.id));
    d.recordatorios = b.recordatorios
      .slice(0, MAX_REMINDERS)
      .map((r) => ({ id: short(r?.id, 40), texto: short(r?.texto, 160), at: Number(r?.at), enviado: enviados.has(short(r?.id, 40)) || !!r?.hecho, ...(r?.repite === 'dia' && { repite: 'dia' }) }))
      .filter((r) => r.id && r.texto && Number.isFinite(r.at) && r.at > now - 86_400_000);
  }
  if (Array.isArray(b.vigilados)) {
    const old = new Map(d.vigilados.map((v) => [v.url, v]));
    d.vigilados = b.vigilados.slice(0, MAX_WATCHES).map((v) => {
      const prev = old.get(String(v?.url ?? ''));
      const mine = {
        url: short(v?.url, 1000),
        nombre: short(v?.nombre, 120),
        precioNum: Number.isFinite(Number(v?.precioNum)) && v?.precioNum !== null ? Number(v.precioNum) : null,
        precio: short(v?.precio, 30),
        moneda: short(v?.moneda, 3) || 'EUR',
        objetivo: Number(v?.objetivo) > 0 ? Number(v.objetivo) : 0,
        disponibilidad: short(v?.disponibilidad, 30),
        comprobado: Number(v?.comprobado) || 0,
        avisado: !!v?.avisado,
      };
      // si el servidor lo comprobó después que el móvil, manda lo del servidor
      return prev && prev.comprobado > mine.comprobado ? { ...mine, ...pick(prev) } : mine;
    });
  }
  const pendientes = d.pendientes;
  d.pendientes = [];
  persist();
  res.json({ vigilados: d.vigilados, pendientes, avisos: !!d.sub });
}
const pick = (v) => ({ precioNum: v.precioNum, precio: v.precio, disponibilidad: v.disponibilidad, comprobado: v.comprobado, avisado: v.avisado });

export async function probar(req, res) {
  const d = device(req.body?.deviceId, req.persona.id);
  if (!d?.sub) return res.status(400).json({ error: 'Este móvil no tiene los avisos activados' });
  const ok = await push(req.body.deviceId, d, { tipo: 'prueba', titulo: 'Ente', cuerpo: 'Así te llegarán los avisos.', id: `prueba-${Date.now()}` }, false);
  res.json({ ok });
}

// ---------------------------------------------------------------------------------------------
// Envío y comprobaciones
// ---------------------------------------------------------------------------------------------
export const stats = { enviados: 0, fallidos: 0, recordatorios: 0, precios: 0 };

async function push(id, d, payload, guardar = true) {
  // lo que se avisa queda pendiente para contarlo al abrir la app (si ya estaba abierta, el móvil
  // reconoce el id y no lo repite)
  if (guardar) {
    d.pendientes.push({ id: payload.id, aviso: payload.aviso, at: Date.now() });
    d.pendientes = d.pendientes.slice(-PENDING_MAX);
    persist();
  }
  if (!d.sub) return false;
  try {
    // en las pruebas el servicio de push es de mentira (https en localhost con certificado propio)
    const testAgent = LOCAL_OK && /^https:\/\/localhost[:/]/.test(d.sub.endpoint) ? { agent: localAgent() } : {};
    await webpush.sendNotification(d.sub, JSON.stringify(payload), { TTL: 6 * 3600, urgency: 'high', timeout: 10_000, ...testAgent });
    stats.enviados++;
    return true;
  } catch (err) {
    stats.fallidos++;
    // la suscripción ya no existe (app desinstalada, permiso retirado): se olvida
    if (err?.statusCode === 404 || err?.statusCode === 410) {
      d.sub = null;
      persist();
    }
    console.warn(`[avisos] envío fallido (${err?.statusCode ?? err?.message})`);
    return false;
  }
}

const fmt = (n, moneda) => formatPrecio(n, moneda);
const ZONA = process.env.SEARCH_TIMEZONE || 'Europe/Madrid';
const horaDe = (at) => new Date(at).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: ZONA });

/** El de cada día, con el móvil cerrado: al enviarlo queda puesto el siguiente, con el mismo id que le pondría el móvil. */
function siguiente(d, r, now) {
  if (r.repite !== 'dia') return;
  const serie = r.id.slice(0, r.id.lastIndexOf('.') + 1);
  let n = Number(r.id.slice(serie.length));
  let at = r.at;
  do {
    at = otroDia(at);
    n++;
  } while (at <= now);
  const id = serie + n;
  if (!d.recordatorios.some((x) => x.id === id)) d.recordatorios.push({ id, texto: r.texto, at, enviado: false, repite: 'dia' });
  // si lleva días sin abrirla, al volver solo se cuenta el último
  d.pendientes = d.pendientes.filter((p) => !p.id.startsWith(serie));
}
/** El mismo reloj, un día después (también si esa noche cambia la hora). */
function otroDia(at) {
  const reloj = (t) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', timeZone: ZONA });
  const min = (t) => Number(reloj(t).slice(0, 2)) * 60 + Number(reloj(t).slice(3));
  const t = at + 86_400_000;
  return t - ((min(t) - min(at) + 2160) % 1440 - 720) * 60_000;
}

async function tick() {
  const now = Date.now();
  for (const [id, d] of Object.entries(db.dispositivos)) {
    if (!personas.get(d.persona)?.activa) continue;
    for (const r of [...d.recordatorios]) {
      if (r.enviado || r.at > now) continue;
      r.enviado = true;
      stats.recordatorios++;
      siguiente(d, r, now);
      await push(id, d, {
        tipo: 'recordatorio',
        id: r.id,
        titulo: '⏰ Recordatorio',
        cuerpo: r.texto,
        aviso: `[Aviso automático] Recordatorio: ${r.texto} (era para las ${horaDe(r.at)}).`,
      });
    }
    // precios: solo con avisos activados (con la app abierta ya los mira el móvil)
    if (d.sub && d.vigilados.length && now - (d.precios ?? 0) > PRICE_EVERY_MS) {
      d.precios = now;
      await checkPrices(id, d);
    }
  }
  persist();
}

export async function checkPrices(id, d) {
  for (const v of d.vigilados) {
    let f;
    try {
      f = await getFicha(v.url, { maxAgeMs: 0 });
    } catch {
      continue;
    }
    stats.precios++;
    const ahora = f.precio;
    const texto = fmt(ahora, f.moneda);
    let motivo = '';
    if (ahora != null && v.objetivo && ahora <= v.objetivo && !v.avisado) {
      motivo = `ha bajado a ${texto} (el objetivo era ${fmt(v.objetivo, v.moneda)})`;
      v.avisado = true;
    } else if (ahora != null && !v.objetivo && v.precioNum != null && ahora < v.precioNum) {
      motivo = `ha bajado de ${v.precio} a ${texto}`;
    } else if (/agotado|descatalogado/.test(v.disponibilidad) && f.disponibilidad && !/agotado|descatalogado/.test(f.disponibilidad)) {
      motivo = `vuelve a estar ${f.disponibilidad}${texto ? ` a ${texto}` : ''}`;
    }
    if (ahora != null && v.objetivo && ahora > v.objetivo) v.avisado = false;
    if (ahora != null) {
      v.precioNum = ahora;
      v.precio = texto;
    }
    if (f.disponibilidad) v.disponibilidad = f.disponibilidad;
    v.comprobado = Date.now();
    if (motivo) {
      await push(id, d, {
        tipo: 'precio',
        id: `precio-${crypto.createHash('sha1').update(v.url + motivo).digest('hex').slice(0, 12)}`,
        titulo: `💸 ${v.nombre.slice(0, 60)}`,
        cuerpo: motivo.charAt(0).toUpperCase() + motivo.slice(1),
        aviso: `[Aviso automático] Precio vigilado: ${v.nombre} ${motivo}.`,
      });
    }
  }
}

let interval = null;
export function startAvisos() {
  if (interval) return;
  interval = setInterval(() => void tick().catch((e) => console.error('[avisos]', e.message)), TICK_MS);
  interval.unref?.();
}

/** Solo en las pruebas (FICHAS_LOCAL_OK=1): fuerza una vuelta ya, con comprobación de precios. */
export async function tickHandler(req, res) {
  if (!LOCAL_OK) return res.status(404).json({ error: 'No encontrado' });
  const d = device(req.body?.deviceId, req.persona.id);
  if (d && req.body?.precios) d.precios = 0;
  await tick();
  res.json({ ok: true, stats });
}
