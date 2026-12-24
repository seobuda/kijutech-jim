// Cuaderno de uso: lo que pasa al usar el ente, guardado en este ordenador para sacar mejoras.
//
// - Con permiso de la persona: lo que dice, lo que contesta el ente, qué herramientas usa y cuánto tarda.
// - Sin permiso (o sin haber contestado): solo lo técnico, sin texto y sin saber de quién es.
// - Nunca: audio, fotos, PIN, claves ni la línea de contexto (listas, favoritos…).
//
// Un archivo por día en data/uso/AAAA-MM-DD.jsonl (una línea = un suceso). Se borra solo a los 90 días.
// Se lee con `npm run uso`.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const USO_DIR = path.resolve(process.env.USO_DIR || path.resolve(__dirname, '..', 'data', 'uso'));
const DIAS = Number(process.env.USO_DIAS) || 90;
const ACTIVO = process.env.USO_REGISTRO !== 'off';
const ES_DIA = /^\d{4}-\d{2}-\d{2}\.jsonl$/;

const corta = (v, n) => String(v ?? '').slice(0, n);

// escrituras y borrados, de uno en uno: borrar no puede pisar una línea que se esté añadiendo
let cola = Promise.resolve();
function enCola(fn) {
  const p = cola.then(fn);
  cola = p.catch((err) => console.error('[cuaderno]', err.message));
  return p;
}

const quien = (session) => (session?.data.cuaderno?.permiso ? session.data.cuaderno.id : undefined);
export const conPermiso = (session) => !!quien(session);

function apunta(session, tipo, datos) {
  if (!ACTIVO) return;
  const ahora = new Date().toISOString();
  const linea = JSON.stringify({ t: ahora, tipo, persona: quien(session), ...datos }) + '\n';
  void enCola(async () => {
    await fs.promises.mkdir(USO_DIR, { recursive: true });
    await fs.promises.appendFile(path.join(USO_DIR, `${ahora.slice(0, 10)}.jsonl`), linea);
  }).catch(() => undefined);
}

/** Sigue un turno de chat: se le pasan los eventos que van al navegador y al final se apunta. */
export function sigueTurno(session, { cuerpo, texto, foto }) {
  const inicio = Date.now();
  // el permiso se mira al empezar: vale el que había cuando la persona habló
  const permiso = conPermiso(session);
  let primera = 0;
  let respuesta = '';
  let error;
  const herramientas = [];
  const busquedas = [];
  const ayudantes = [];
  return {
    evento(e) {
      if (e.type === 'text') {
        primera ||= Date.now() - inicio;
        respuesta += e.text;
      } else if (e.type === 'tool') herramientas.push({ nombre: e.name, entrada: e.input });
      else if (e.type === 'search') busquedas.push(corta(e.query, 200));
      else if (e.type === 'error') error = corta(e.message, 200);
      else if (e.type === 'corro' && ['hecho', 'fallo', 'mensaje'].includes(e.fase)) {
        ayudantes.push({ fase: e.fase, de: e.de ?? e.id, a: e.a, texto: corta(e.texto, 400) });
      }
    },
    fallo(nombre, motivo) {
      herramientas.push({ nombre, fallo: corta(motivo, 200) });
    },
    fin(como) {
      // si quitó el permiso a mitad de la respuesta, tampoco se guarda el texto
      const conTexto = permiso && conPermiso(session);
      apunta(session, 'turno', {
        cuerpo,
        fin: como,
        foto: foto || undefined,
        automatico: texto.startsWith('[Aviso automático]') || undefined,
        msPrimera: primera || undefined,
        ms: Date.now() - inicio,
        busquedas: conTexto ? busquedas : busquedas.length,
        ...(conTexto
          ? { dice: texto, responde: corta(respuesta, 4000), error, herramientas: herramientas.map((h) => ({ ...h, entrada: h.entrada && corta(JSON.stringify(h.entrada), 800) })), ayudantes }
          : { herramientas: herramientas.map((h) => ({ nombre: h.nombre, fallo: h.fallo ? true : undefined })), error: error ? true : undefined }),
      });
    },
  };
}

/** Peticiones de voz y chats rechazados: solo ruta, código y tiempo. */
export function apuntaPeticion(session, ruta, estado, ms) {
  if (ruta === '/chat' && estado < 400) return; // ya va en el turno
  apunta(session, 'peticion', { ruta, estado, ms });
}

/** Sucesos técnicos del móvil (errores, fluidez, audio). El modelo de móvil, solo con permiso. */
export function apuntaDiag(session, e, d) {
  let datos = d && typeof d === 'object' && !Array.isArray(d) ? { ...d } : undefined;
  if (datos && !conPermiso(session)) delete datos.ua;
  if (datos && JSON.stringify(datos).length > 600) datos = undefined;
  apunta(session, 'movil', { suceso: e, datos });
}

/** POST /api/cuaderno { id, permiso }: lo que ha elegido la persona en este móvil. */
export function permisoHandler(req, res) {
  const id = String(req.body?.id ?? '');
  if (!/^[a-f0-9]{32}$/.test(id) || typeof req.body?.permiso !== 'boolean') return res.status(400).json({ error: 'Petición no válida' });
  req.markSession.data.cuaderno = { id, permiso: req.body.permiso };
  res.json({ ok: true, permiso: req.body.permiso });
}

/** POST /api/cuaderno/borrar { id }: borra todo lo guardado de este móvil. */
export async function borrarHandler(req, res) {
  const id = String(req.body?.id ?? '');
  if (!/^[a-f0-9]{32}$/.test(id)) return res.status(400).json({ error: 'Petición no válida' });
  try {
    res.json({ ok: true, borradas: await enCola(() => borraDe(id)) });
  } catch {
    res.status(500).json({ error: 'No se ha podido borrar' });
  }
}

async function archivos() {
  try {
    return (await fs.promises.readdir(USO_DIR)).filter((f) => ES_DIA.test(f)).sort();
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function borraDe(id) {
  let borradas = 0;
  for (const f of await archivos()) {
    const ruta = path.join(USO_DIR, f);
    const lineas = (await fs.promises.readFile(ruta, 'utf8')).split('\n').filter(Boolean);
    const quedan = lineas.filter((l) => !l.includes(`"persona":"${id}"`));
    if (quedan.length === lineas.length) continue;
    borradas += lineas.length - quedan.length;
    if (quedan.length) {
      await fs.promises.writeFile(`${ruta}.tmp`, quedan.join('\n') + '\n');
      await fs.promises.rename(`${ruta}.tmp`, ruta);
    } else await fs.promises.unlink(ruta);
  }
  return borradas;
}

/** Borra los días que ya han caducado: al arrancar y cada 12 horas. */
export function limpiaCuaderno(ahora = Date.now()) {
  const limite = new Date(ahora - DIAS * 86_400_000).toISOString().slice(0, 10);
  return enCola(async () => {
    for (const f of await archivos()) if (f.slice(0, 10) < limite) await fs.promises.unlink(path.join(USO_DIR, f));
  });
}
export function startCuaderno() {
  if (!ACTIVO) return;
  void limpiaCuaderno().catch(() => undefined);
  setInterval(() => void limpiaCuaderno().catch(() => undefined), 12 * 3_600_000).unref();
}
