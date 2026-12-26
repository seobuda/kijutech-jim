// El taller de los inventos: Claude describe la herramienta en JSON, aquí se comprueba y se ensaya sola, y si algo
// falla se le devuelven los fallos para que lo arregle. Lo que sale de aquí funciona, o no sale.
import { camposDe, compila, completa, ejecuta, hereda } from '../shared/inventos/motor.js';
import { cambiables, ensaya } from '../shared/inventos/ensayo.js';
import { arreglo, cambio, encargo, GUIA, repite } from './taller-guia.js';

export const TALLER = {
  model: process.env.INVENTO_MODEL || 'claude-haiku-5-5',
  effort: process.env.INVENTO_EFFORT || 'low', // por qué: docs/inventos/banco/resultados.md
  // si el rápido no acierta a la primera, lo arregla uno más capaz («no» lo quita). Para los atascos no gana tiempo: medido
  refuerzo: process.env.INVENTO_REFUERZO || 'claude-sonnet-5-6',
  maxTokens: 24_000,
  arreglos: 2,
  tiempoMs: 120_000, // en total: nadie espera más
  otraMs: Number(process.env.INVENTO_OTRA_MS) || 6000, // si a estas alturas sigue pensando, se le pide a la vez otra igual
  directaMs: Number(process.env.INVENTO_DIRECTA_MS) || 13_000, // y si ni así, una que conteste sin pensar (solo Haiku)
};
const ZONA = process.env.SEARCH_TIMEZONE || 'Europe/Madrid';
const NO_HE_PODIDO = 'No he conseguido que esa herramienta funcione bien. Prueba a pedírmela de otra manera, o más sencilla.';
const POR_NOMBRES = ['datos', 'calculos', 'cronos', 'acciones'];
const esObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const frase = (v, max) => {
  const t = String(v ?? '').replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

/** Recoloca los corchetes y las llaves que faltan o sobran (el fallo más corriente en un JSON largo). */
function cierraBien(t) {
  const abiertos = [];
  let out = '';
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '"') {
      let j = i + 1;
      while (j < t.length && t[j] !== '"') j += t[j] === '\\' ? 2 : 1;
      out += t.slice(i, j + 1);
      i = j;
    } else if (c === '{' || c === '[') {
      abiertos.push(c === '{' ? '}' : ']');
      out += c;
    } else if (c === '}' || c === ']') {
      if (!abiertos.includes(c) || (abiertos.lastIndexOf(c) === 0 && t.slice(i + 1).trim())) continue; // sobra
      while (abiertos.at(-1) !== c) out += abiertos.pop(); // faltaba cerrar lo de dentro
      out += abiertos.pop();
    } else out += c;
  }
  return out + abiertos.reverse().join('');
}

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
      try {
        return JSON.parse(cierraBien(limpio));
      } catch {
        /* no hay arreglo: que lo escriba otra vez */
      }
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

/** «Días que faltan para el 14 de febrero»: mañana será otra fecha. Lo que ha dicho la persona y no se puede cambiar, a Ajustes. */
export function ponAjustes(spec, peticion) {
  if (!esObj(spec.datos) || !Array.isArray(spec.pantalla)) return spec;
  const dichos = new Set((String(peticion).replace(/(\d)[.](?=\d{3}(?!\d))/g, '$1').replace(/(\d),(?=\d)/g, '$1.').match(/\d+(\.\d+)?/g) ?? []).map(Number));
  const ya = cambiables(spec);
  const usos = JSON.stringify([spec.calculos, spec.cuerpo, spec.pantalla, spec.cronos, spec.acciones]);
  const piezas = [];
  for (const [k, v] of Object.entries(spec.datos)) {
    const formato = typeof v === 'number' && v !== 0 && dichos.has(v) ? 'numero' : typeof v !== 'string' ? '' : /^\d{4}-\d{2}-\d{2}$/.test(v) ? 'fecha' : /^\d{2}:\d{2}$/.test(v) ? 'hora' : '';
    if (!formato || ya.has(k) || !new RegExp(`(?<![\\p{L}\\p{N}_])${k}(?![\\p{L}\\p{N}_])`, 'u').test(usos)) continue;
    const etiqueta = k.replace(/_/g, ' ');
    piezas.push({ tipo: 'campo', dato: k, formato, etiqueta: etiqueta[0].toUpperCase() + etiqueta.slice(1) });
  }
  if (!piezas.length || piezas.length > 6) return spec;
  const ultima = spec.pantalla.at(-1);
  if (ultima?.tipo === 'grupo' && /ajuste/i.test(ultima.titulo) && Array.isArray(ultima.piezas)) return { ...spec, pantalla: [...spec.pantalla.slice(0, -1), { ...ultima, piezas: [...ultima.piezas, ...piezas] }] };
  return { ...spec, pantalla: [...spec.pantalla, { tipo: 'grupo', titulo: 'Ajustes', piezas }] };
}

const HUERFANA = /esta acción no se llama desde ninguna/;
/** Pone comillas a los textos sueltos de los pasos que se indican. */
const conComillas = (v, donde, cuales) => {
  if (Array.isArray(v)) return v.map((x, i) => conComillas(x, `${donde}[${i}]`, cuales));
  if (esObj(v)) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, conComillas(x, `${donde}.${k}`, cuales)]));
  return typeof v === 'string' && cuales.has(donde) ? `'${v.replace(/[\\']/g, '\\$&')}'` : v;
};

const mismo = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** «La bici ha subido a 450»: el valor de partida nuevo entra solo donde lo guardado seguía como el de partida viejo. */
const alDia = (guardado, viejo, nuevo) => {
  if (mismo(viejo, nuevo)) return guardado;
  if (mismo(guardado, viejo)) return structuredClone(nuevo);
  if (esObj(guardado) && esObj(viejo) && esObj(nuevo)) return Object.fromEntries(Object.entries(guardado).map(([k, v]) => [k, Object.hasOwn(viejo, k) && Object.hasOwn(nuevo, k) ? alDia(v, viejo[k], nuevo[k]) : v]));
  if ([guardado, viejo, nuevo].every(Array.isArray) && nuevo.length > viejo.length) {
    // filas de más en los datos de partida: se añaden las que no estaban
    const cual = (f) => String((esObj(f) ? Object.values(f).find((x) => typeof x === 'string' && x) : f) ?? JSON.stringify(f)).toLowerCase();
    const estan = new Set([...viejo, ...guardado].map(cual));
    return [...guardado, ...structuredClone(nuevo.filter((f) => !estan.has(cual(f))))];
  }
  const filas = [guardado, viejo, nuevo].every((x) => Array.isArray(x) && x.length === guardado.length && x.every(esObj));
  return filas ? guardado.map((f, i) => alDia(f, viejo[i], nuevo[i])) : guardado;
};

/** Comprueba y ensaya. Devuelve { errores, spec, estado } (estado: lo apuntado, ya puesto en la versión nueva). */
export function prueba(spec, { actual = null, ahora = [] } = {}) {
  // a las filas que ya había les pueden faltar los campos que trae el cambio
  if (actual) for (const [k, v] of Object.entries(esObj(spec.datos) ? spec.datos : {})) if (Array.isArray(v)) completa(v, camposDe(spec, k));
  let c = compila(spec);
  // una acción que necesita una fila (o los campos de un formulario) y que nadie llama no sirve: fuera, sin otra vuelta
  if (!c.ok && c.errores.every((e) => HUERFANA.test(e.mensaje))) {
    for (const e of c.errores) delete spec.acciones[/^acciones\.([^.[]+)/.exec(e.donde)?.[1]];
    c = compila(spec);
  }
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
    // si los pasos de una vez ya tocan ese dato, mandan ellos: si no, se haría dos veces
    const pasos = JSON.stringify(ahora);
    const antes = esObj(actual.spec?.datos) ? actual.spec.datos : {};
    for (const [k, nuevo] of Object.entries(c.invento.datos)) if (Object.hasOwn(antes, k) && Object.hasOwn(actual.estado?.datos ?? {}, k) && !pasos.includes(`"${k}"`)) estado.datos[k] = alDia(estado.datos[k], antes[k], nuevo);
    if (ahora.length) {
      // los pasos de una sola vez se comprueban igual que una acción
      let conPasos;
      for (let i = 0; i < 6; i++) {
        conPasos = compila({ ...spec, acciones: { ...spec.acciones, _ahora: ahora } });
        // «añade a Pedro»: aquí un nombre suelto que no es de ningún dato es un texto
        const sueltos = conPasos.errores.filter((e) => /^No existe «[^»]*»\. Si es un texto/.test(e.mensaje) && e.donde.startsWith('acciones._ahora')).map((e) => e.donde);
        if (!sueltos.length) break;
        ahora = conComillas(ahora, 'acciones._ahora', new Set(sueltos));
      }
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
 * Una respuesta de Claude, sin quedarse esperando a la que piensa de más: si pasado un rato no ha empezado a
 * escribir, se piden a la vez las de `reserva` ([{ ms, cuerpo }]) y se sigue con la primera que empiece. Las que sobran
 * se cortan (y se cuentan).
 */
async function responde(client, cuerpo, { signal, onTexto, onUso, reserva }) {
  const llamadas = [];
  let elegida = null;
  const relojes = [];
  const paraRelojes = () => relojes.forEach(clearTimeout);
  const lanza = (cuerpo) => {
    const corta = new AbortController();
    const x = { corta, desde: Date.now() };
    llamadas.push(x);
    const stream = client.messages.stream(cuerpo, { signal: AbortSignal.any([signal, corta.signal]) });
    stream.on('streamEvent', (e) => e.type === 'message_start' && (x.uso = e.message.usage));
    stream.on('text', (t) => {
      if (!elegida) {
        elegida = x;
        paraRelojes();
        for (const y of llamadas) if (y !== x) y.corta.abort();
      }
      if (elegida === x) onTexto(t);
    });
    x.final = stream.finalMessage().then(
      (m) => {
        onUso(m.usage, cuerpo.model);
        return m;
      },
      (err) => {
        x.error = err;
        // cortada a medias no dice cuánto ha escrito: se calcula por el tiempo, a unos 230 por segundo
        if (x.uso) onUso({ ...x.uso, output_tokens: Math.round(((Date.now() - x.desde) / 1000) * 230) }, cuerpo.model);
        throw err;
      },
    );
    return x.final;
  };
  try {
    const primera = lanza(cuerpo);
    const otras = reserva.map(({ ms, cuerpo: suyo }) => new Promise((si, no) => {
      let lanzada = false;
      relojes.push(setTimeout(() => {
        if (elegida || signal.aborted) return no(new Error('ya no hace falta'));
        lanzada = true;
        lanza(suyo).then(si, no);
      }, ms));
      // si la primera acaba, bien o mal, las que no han salido ya no salen
      primera.catch(() => undefined).then(() => lanzada || no(new Error('no hizo falta')));
    }));
    return await Promise.any([primera, ...otras]);
  } catch (err) {
    // si han fallado las dos, importa por qué falló la buena, no el corte de la otra
    throw (elegida && elegida.error) || (err instanceof AggregateError ? err.errors[0] : err);
  } finally {
    paraRelojes();
    for (const y of llamadas) if (y !== elegida) y.corta.abort();
  }
}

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
  const refuerzo = model.includes('haiku') && TALLER.refuerzo !== 'no' ? TALLER.refuerzo : '';

  for (let intento = 1; intento <= TALLER.arreglos + 1; intento++) {
    let texto = '';
    let dicho = '';
    let message;
    try {
      const cuerpo = {
        model: intento > 1 && refuerzo ? refuerzo : model,
        max_tokens: TALLER.maxTokens,
        // «sin»: contesta sin pensar antes
        thinking: { type: effort === 'sin' && !(intento > 1 && refuerzo) ? 'disabled' : 'adaptive' },
        output_config: { effort: effort === 'sin' || (intento > 1 && refuerzo) ? 'low' : effort },
        system: [{ type: 'text', text: GUIA, cache_control: { type: 'ephemeral' } }],
        ...(intento > 1 && { cache_control: { type: 'ephemeral' } }),
        messages,
      };
      message = await responde(
        client,
        cuerpo,
        {
          signal: fin,
          reserva: [{ ms: TALLER.otraMs, cuerpo }, ...(cuerpo.model.includes('haiku') && effort !== 'sin' ? [{ ms: TALLER.directaMs, cuerpo: { ...cuerpo, thinking: { type: 'disabled' } } }] : [])],
          onUso,
          onTexto: (t) => {
            texto += t;
            if (intento > 1 || dicho === 'todo') return;
            const nombre = deLoEscrito(texto, 'nombre') || actual?.spec.nombre;
            const icono = deLoEscrito(texto, 'icono') || actual?.spec.icono;
            const sabe = nombre && icono ? 'todo' : nombre ? 'nombre' : '';
            if (sabe && sabe !== dicho) {
              dicho = sabe;
              onFase({ fase: 'monta', nombre: frase(nombre, 40), ...(icono && { icono: frase(icono, 16) }) });
            }
          },
        },
      );
    } catch (err) {
      if (signal?.aborted) throw err;
      if (fin.aborted) return { ok: false, error: 'He tardado demasiado en montarla. Prueba a pedírmela más sencilla.' };
      throw err;
    }
    if (message.stop_reason === 'refusal') return { ok: false, error: 'Con eso no puedo ayudarte. ¿Montamos otra cosa?' };

    let errores;
    let ilegible = false;
    let estado = null;
    try {
      if (message.stop_reason === 'max_tokens') throw new SyntaxError('Es demasiado larga y se ha cortado: hazla más sencilla');
      const dado = leeJson(message.content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
      // a veces lo envuelve en «cambios»: tal cual, no cambiaría nada y parecería hecho
      const { imposible, como_se_usa, ahora: pasos, ...parte } = esObj(dado.cambios) ? { ...dado.cambios, ...dado, cambios: undefined } : dado;
      if (parte.cambios === undefined) delete parte.cambios;
      if (imposible) return { ok: false, error: frase(imposible, 300) };
      // un dato puesto suelto, fuera de «datos»
      for (const k of Object.keys(parte)) if (spec?.datos && Object.hasOwn(spec.datos, k)) {
        parte.datos = { ...parte.datos, [k]: parte[k] };
        delete parte[k];
      }
      if (como_se_usa) comoSeUsa = frase(como_se_usa, 240);
      if (actual && pasos !== undefined) ahora = Array.isArray(pasos) ? pasos : [pasos];
      spec = ponAjustes(spec ? aplicaCambios(spec, parte) : parte, cosas.peticion);
      onFase({ fase: 'prueba', nombre: frase(spec.nombre, 40), icono: frase(spec.icono, 16) });
      ({ errores, estado = null } = prueba(spec, { actual, ahora }));
    } catch (err) {
      if (!(err instanceof SyntaxError)) throw err;
      errores = [{ donde: 'respuesta', mensaje: err.message }];
      ilegible = true;
    }
    onIntento({ intento, errores, spec, ms: Date.now() - llega });
    if (!errores.length) {
      const { invento } = compila(spec);
      return { ok: true, spec, resumen: invento.resumen, comoSeUsa, ms: Date.now() - llega, intentos: intento, ...(actual && { estado }) };
    }
    if (intento > TALLER.arreglos) break;
    onFase({ fase: 'arregla', nombre: frase(spec?.nombre, 40), icono: frase(spec?.icono, 16) });
    messages.push({ role: 'assistant', content: message.content.length ? message.content : [{ type: 'text', text: '…' }] }, { role: 'user', content: ilegible ? repite(errores[0].mensaje) : arreglo(errores) });
  }
  return { ok: false, error: NO_HE_PODIDO };
}
