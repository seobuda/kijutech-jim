// El taller de los inventos: Claude describe la herramienta en JSON, aquí se comprueba y se ensaya sola, y si algo
// falla se le devuelven los fallos para que lo arregle. Lo que sale de aquí funciona, o no sale.
import { compila, ejecuta, hereda } from '../shared/inventos/motor.js';
import { ensaya } from '../shared/inventos/ensayo.js';
import { arreglo, cambio, encargo, GUIA } from './taller-guia.js';

export const TALLER = {
  model: process.env.INVENTO_MODEL || 'claude-haiku-5-5',
  effort: process.env.INVENTO_EFFORT || 'low',
  maxTokens: 24_000,
  arreglos: 2,
  tiempoMs: 120_000, // en total: nadie espera más
};
const ZONA = process.env.SEARCH_TIMEZONE || 'Europe/Madrid';
const NO_HE_PODIDO = 'No he conseguido que esa herramienta funcione bien. Prueba a pedírmela de otra manera, o más sencilla.';
const POR_NOMBRES = ['datos', 'calculos', 'cronos', 'acciones'];
const esObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const frase = (v, max) => {
  const t = String(v ?? '').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

/** El JSON de la respuesta, aunque venga envuelto. Lanza SyntaxError si no se entiende. */
export function leeJson(texto) {
  const a = texto.indexOf('{');
  const b = texto.lastIndexOf('}');
  if (a < 0 || b < a) throw new SyntaxError('No hay ningún objeto JSON');
  const t = texto.slice(a, b + 1);
  try {
    return JSON.parse(t);
  } catch (err) {
    // lo más corriente: comas de más y saltos de línea dentro de un texto
    const limpio = t.replace(/"(?:[^"\\]|\\.)*"|,(\s*[}\]])/g, (m, cierre) => (cierre !== undefined ? cierre : m.replace(/\n/g, '\\n').replace(/\t/g, ' ')));
    try {
      return JSON.parse(limpio);
    } catch {
      const n = Number(/position (\d+)/.exec(err.message)?.[1]);
      throw new SyntaxError(`El JSON no se puede leer${Number.isFinite(n) ? ` cerca de «${t.slice(Math.max(0, n - 60), n + 20)}»` : ''}`);
    }
  }
}

/** Junta una herramienta con sus cambios (null borra). No toca la que recibe. */
export function aplicaCambios(spec, parche) {
  const out = structuredClone(spec);
  for (const [k, v] of Object.entries(parche)) {
    if (v === undefined) continue;
    if (POR_NOMBRES.includes(k) && esObj(v)) {
      out[k] = { ...(esObj(out[k]) ? out[k] : {}) };
      for (const [n, x] of Object.entries(v)) {
        if (x === null && !(k === 'datos' && !Object.hasOwn(out[k], n))) delete out[k][n];
        else out[k][n] = x;
      }
    } else if (v !== null) out[k] = v;
  }
  return out;
}

const clase = (v) => (Array.isArray(v) ? 'una lista' : v === null ? 'nada' : { number: 'un número', string: 'un texto', boolean: 'un sí/no', object: 'un objeto' }[typeof v]);

/** Comprueba y ensaya. Devuelve { errores, spec, estado } (estado: lo apuntado, ya puesto en la versión nueva). */
export function prueba(spec, { actual = null, ahora = [] } = {}) {
  const c = compila(spec);
  if (!c.ok) return { errores: c.errores };
  let estado = null;
  if (actual) {
    const errores = [];
    for (const [k, v] of Object.entries(actual.estado?.datos ?? {})) {
      const nuevo = c.invento.datos[k];
      if (nuevo !== undefined && nuevo !== null && v !== null && clase(v) !== clase(nuevo)) errores.push({ donde: `datos.${k}`, mensaje: `Era ${clase(v)} y ahora es ${clase(nuevo)}: se perdería lo apuntado. Déjalo como estaba y usa otro nombre para lo nuevo` });
    }
    if (errores.length) return { errores };
    estado = hereda(c.invento, actual.estado);
    if (ahora.length) {
      // los pasos de una sola vez se comprueban igual que una acción
      const conPasos = compila({ ...spec, acciones: { ...spec.acciones, _ahora: ahora } });
      if (!conPasos.ok) return { errores: conPasos.errores.map((e) => ({ ...e, donde: e.donde.replace('acciones._ahora', 'ahora') })) };
      const r = ejecuta(conPasos.invento, estado, '_ahora', { zona: ZONA });
      if (!r.ok) return { errores: [{ donde: 'ahora', mensaje: r.error }] };
      estado = r.estado;
    }
  }
  return { errores: ensaya(spec, { estado, zona: ZONA }), estado };
}

/** Lo que se sabe del invento mientras se escribe. */
const deLoEscrito = (texto, campo) => {
  const m = new RegExp(`"${campo}"\\s*:\\s*("(?:[^"\\\\]|\\\\.)*")`).exec(texto.slice(0, 600));
  try {
    return m ? JSON.parse(m[1]) : '';
  } catch {
    return '';
  }
};

/**
 * Monta un invento (o cambia el que hay) y lo prueba antes de darlo por bueno.
 * → { ok: true, spec, resumen, comoSeUsa, ms, intentos, estado? } | { ok: false, error }
 * Al cambiar uno, `estado` es lo apuntado, ya puesto en la versión nueva.
 */
export async function construye({ peticion, datos = '', actual = null }, { client, signal, onFase = () => {}, onUso = () => {}, model = TALLER.model, effort = TALLER.effort, onIntento = () => {} } = {}) {
  const llega = Date.now();
  const fecha = new Date().toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: ZONA });
  const fin = AbortSignal.any([...(signal ? [signal] : []), AbortSignal.timeout(TALLER.tiempoMs)]);
  const cosas = { peticion: frase(peticion, 2000), datos: String(datos ?? '').slice(0, 6000), fecha };
  let spec = actual?.spec ?? null;
  let ahora = [];
  let comoSeUsa = '';
  const messages = [{ role: 'user', content: actual ? cambio({ ...cosas, spec, estado: JSON.stringify(actual.estado?.datos ?? {}).slice(0, 8000) }) : encargo(cosas) }];
  onFase({ fase: 'piensa' });

  for (let intento = 1; intento <= TALLER.arreglos + 1; intento++) {
    let texto = '';
    let dicho = '';
    let message;
    try {
      const stream = client.messages.stream(
        {
          model,
          max_tokens: TALLER.maxTokens,
          thinking: { type: 'adaptive' },
          output_config: { effort },
          system: [{ type: 'text', text: GUIA, cache_control: { type: 'ephemeral' } }],
          ...(intento > 1 && { cache_control: { type: 'ephemeral' } }),
          messages,
        },
        { signal: fin },
      );
      stream.on('text', (t) => {
        texto += t;
        if (intento > 1 || dicho === 'todo') return;
        const nombre = deLoEscrito(texto, 'nombre') || actual?.spec.nombre;
        const icono = deLoEscrito(texto, 'icono') || actual?.spec.icono;
        const sabe = nombre && icono ? 'todo' : nombre ? 'nombre' : '';
        if (sabe && sabe !== dicho) {
          dicho = sabe;
          onFase({ fase: 'monta', nombre: frase(nombre, 40), ...(icono && { icono: frase(icono, 16) }) });
        }
      });
      message = await stream.finalMessage();
    } catch (err) {
      if (signal?.aborted) throw err;
      if (fin.aborted) return { ok: false, error: 'He tardado demasiado en montarla. Prueba a pedírmela más sencilla.' };
      throw err;
    }
    onUso(message.usage, model);
    if (message.stop_reason === 'refusal') return { ok: false, error: 'Con eso no puedo ayudarte. ¿Montamos otra cosa?' };

    let errores;
    let estado = null;
    try {
      if (message.stop_reason === 'max_tokens') throw new SyntaxError('Es demasiado larga y se ha cortado: hazla más sencilla');
      const { imposible, como_se_usa, ahora: pasos, ...parte } = leeJson(message.content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
      if (imposible) return { ok: false, error: frase(imposible, 300) };
      if (como_se_usa) comoSeUsa = frase(como_se_usa, 240);
      if (actual && pasos !== undefined) ahora = Array.isArray(pasos) ? pasos : [pasos];
      spec = spec ? aplicaCambios(spec, parte) : parte;
      onFase({ fase: 'prueba', nombre: frase(spec.nombre, 40), icono: frase(spec.icono, 16) });
      ({ errores, estado = null } = prueba(spec, { actual, ahora }));
    } catch (err) {
      if (!(err instanceof SyntaxError)) throw err;
      errores = [{ donde: 'respuesta', mensaje: err.message }];
    }
    onIntento({ intento, errores, spec, ms: Date.now() - llega });
    if (!errores.length) {
      const { invento } = compila(spec);
      return { ok: true, spec, resumen: invento.resumen, comoSeUsa, ms: Date.now() - llega, intentos: intento, ...(actual && { estado }) };
    }
    if (intento > TALLER.arreglos) break;
    onFase({ fase: 'arregla', nombre: frase(spec?.nombre, 40), icono: frase(spec?.icono, 16) });
    messages.push({ role: 'assistant', content: message.content.length ? message.content : [{ type: 'text', text: '…' }] }, { role: 'user', content: arreglo(errores) });
  }
  return { ok: false, error: NO_HE_PODIDO };
}
