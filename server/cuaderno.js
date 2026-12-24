// Cuaderno de uso: lo que pasa al usar el ente, guardado en nuestra base de datos para sacar mejoras.
//
// - Con permiso de la persona: lo que dice, lo que contesta el ente, qué herramientas usa y cuánto tarda.
// - Sin permiso (o sin haber contestado): solo lo técnico, sin texto y sin saber de quién es.
// - Nunca: audio, fotos, claves ni la línea de contexto (listas, favoritos…).
//
// Una fila por suceso en la tabla `sucesos`. Se borra solo a los 90 días.
// Se lee con `npm run uso`.
import { guardaPersona } from './auth.js';
import { consulta, hayBD } from './db.js';

const DIAS = Number(process.env.USO_DIAS) || 90;
const ACTIVO = process.env.USO_REGISTRO !== 'off' && hayBD;

const corta = (v, n) => String(v ?? '').slice(0, n);

// escrituras y borrados, de uno en uno: borrar no puede cruzarse con un suceso que se esté apuntando
let cola = Promise.resolve();
function enCola(fn) {
  const p = cola.then(fn);
  cola = p.catch((err) => console.error('[cuaderno]', err.message));
  return p;
}

export const conPermiso = (persona) => persona?.ajustes?.cuaderno === true;

function apunta(persona, tipo, datos) {
  if (!ACTIVO) return;
  const t = new Date();
  const id = conPermiso(persona) ? persona.id : null;
  void enCola(() => consulta('insert into sucesos (t, tipo, persona_id, datos) values ($1, $2, $3, $4)', [t, tipo, id, JSON.stringify(datos)])).catch(() => undefined);
}

/** Sigue un turno de chat: se le pasan los eventos que van al navegador y al final se apunta. */
export function sigueTurno(persona, { texto, foto }) {
  const inicio = Date.now();
  // el permiso se mira al empezar: vale el que había cuando la persona habló
  const permiso = conPermiso(persona);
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
    /** @param privado ha pedido olvidar algo: de lo que ha dicho no queda nada */
    fin(como, privado = false) {
      // si quitó el permiso a mitad de la respuesta, tampoco se guarda el texto
      const conTexto = !privado && permiso && conPermiso(persona);
      apunta(persona, 'turno', {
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
export function apuntaPeticion(persona, ruta, estado, ms) {
  if (ruta === '/chat' && estado < 400) return; // ya va en el turno
  apunta(persona, 'peticion', { ruta, estado, ms });
}

/** Sucesos técnicos del móvil (errores, fluidez, audio). El modelo de móvil, solo con permiso. */
export function apuntaDiag(persona, e, d) {
  let datos = d && typeof d === 'object' && !Array.isArray(d) ? { ...d } : undefined;
  if (datos && !conPermiso(persona)) delete datos.ua;
  if (datos && JSON.stringify(datos).length > 600) datos = undefined;
  apunta(persona, 'movil', { suceso: e, datos });
}

/** POST /api/cuaderno { permiso, movil? }: lo que ha elegido la persona. `movil` es el código con el que se
 *  guardaba antes de haber cuentas: lo de ese móvil pasa a ser suyo (y así lo puede borrar). */
export async function permisoHandler(req, res) {
  if (typeof req.body?.permiso !== 'boolean') return res.status(400).json({ error: 'Petición no válida' });
  const movil = String(req.body?.movil ?? '');
  if (movil && !/^[a-f0-9]{32}$/.test(movil)) return res.status(400).json({ error: 'Petición no válida' });
  const p = req.persona;
  if (movil && ACTIVO) await enCola(() => consulta('update sucesos set persona_id = $1, persona = null where persona = $2', [p.id, movil]));
  p.ajustes.cuaderno = req.body.permiso;
  guardaPersona(p);
  res.json({ ok: true, permiso: req.body.permiso });
}

/** POST /api/cuaderno/borrar: borra todo lo apuntado de esta persona. */
export async function borrarHandler(req, res) {
  const borra = () => consulta('with b as (delete from sucesos where persona_id = $1 returning 1) select count(*)::int as n from b', [req.persona.id]);
  res.json({ ok: true, borradas: ACTIVO ? (await enCola(borra))[0].n : 0 });
}

/** Borra los sucesos caducados: al arrancar y cada 12 horas. */
export function limpiaCuaderno(ahora = Date.now()) {
  return enCola(() => consulta('delete from sucesos where t < $1', [new Date(ahora - DIAS * 86_400_000)]));
}
/** Al apagar: espera a lo que se esté apuntando. */
export const terminaCuaderno = () => cola;
export function startCuaderno() {
  if (!ACTIVO) return;
  void limpiaCuaderno().catch(() => undefined);
  setInterval(() => void limpiaCuaderno().catch(() => undefined), 12 * 3_600_000).unref();
}
