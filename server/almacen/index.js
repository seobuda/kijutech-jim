// El almacén: herramientas ya hechas y probadas. Sacar una de aquí no pasa por el taller: es al momento y no cuesta.
// Cada archivo de esta carpeta es una categoría. Cómo se escribe una: docs/inventos/almacen.md
import fs from 'node:fs';
import '../../shared/inventos/juegos/todos.js';
import { camposDe, compila, completa, estadoInicial, vista } from '../../shared/inventos/motor.js';
import { llena } from '../bancos/index.js';

const ZONA = process.env.SEARCH_TIMEZONE || 'Europe/Madrid';
const esObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export const CATEGORIAS = {};
// ALMACEN_SOLO=viajes,cocina: solo esas (para escribir una categoría sin que moleste otra a medias)
const solo = process.env.ALMACEN_SOLO?.split(',');
const aqui = new URL('./', import.meta.url);
for (const f of fs.readdirSync(aqui).filter((x) => x.endsWith('.js') && x !== 'index.js' && (!solo || solo.includes(x.slice(0, -3)))).sort()) {
  const m = await import(new URL(f, aqui));
  CATEGORIAS[f.slice(0, -3)] = { titulo: m.titulo, icono: m.icono, plantillas: m.default };
}
export const PLANTILLAS = Object.entries(CATEGORIAS).flatMap(([categoria, c]) => c.plantillas.map((p) => ({ ...p, categoria })));
const porId = new Map(PLANTILLAS.map((p) => [p.id, p]));
export const plantilla = (id) => porId.get(id) ?? null;

// ---------- ponerle los datos de la persona ----------
const hoyMas = (n) => new Date(Date.now() + n * 86_400_000).toLocaleDateString('en-CA', { timeZone: ZONA });
/** «$hoy», «$hoy+7» y «$hoy-3» en los datos de una plantilla: la fecha de cuando se saca. */
export const fechas = (v) =>
  typeof v === 'string' ? v.replace(/^\$hoy([+-]\d+)?$/, (_, n) => hoyMas(Number(n ?? 0)))
  : Array.isArray(v) ? v.map(fechas)
  : esObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fechas(x)]))
  : v;
const clase = (v) => (Array.isArray(v) ? 'lista' : v === null ? 'nada' : typeof v);

/**
 * La plantilla con los datos de la persona. Solo se cambia lo que la plantilla deja cambiar (`ajusta`) y si es de la
 * misma clase. → { ok, spec, comoSeUsa, puestos } | { ok: false, error }
 */
export function viste(p, { datos = {}, nombre = '' } = {}) {
  const { como_se_usa: comoSeUsa = '', ...resto } = structuredClone(p.invento);
  const spec = { ...resto, datos: fechas(resto.datos ?? {}) };
  const puestos = [];
  const sobran = [];
  for (const [k, v] of Object.entries(esObj(datos) ? datos : {})) {
    if (v === null || v === undefined) continue;
    if (!Object.hasOwn(p.ajusta ?? {}, k) || !Object.hasOwn(spec.datos, k)) {
      sobran.push(k);
      continue;
    }
    const antes = spec.datos[k];
    let nuevo = v;
    if (typeof antes === 'number' && typeof v === 'string' && v.trim() && Number.isFinite(Number(v.replace(',', '.')))) nuevo = Number(v.replace(',', '.'));
    if (typeof antes === 'string' && typeof v === 'number') nuevo = String(v);
    // «["Paco","yo"]» donde va el nombre de una pareja
    if (typeof antes === 'string' && Array.isArray(v) && v.length && v.every((x) => typeof x === 'string')) nuevo = new Intl.ListFormat('es').format(v);
    if (clase(nuevo) !== clase(antes)) return { ok: false, error: `${k}: tenía que ser ${clase(antes)}` };
    if (Array.isArray(antes)) {
      // un desplegable no se deja sin opciones: es que no ha dicho cuáles quiere
      if (!nuevo.length && antes.length && new RegExp(`"opciones":"${k}[."]`).test(JSON.stringify(spec.pantalla))) continue;
      const modelo = camposDe(spec, k);
      if (Object.keys(modelo).length) {
        const [primero] = Object.keys(modelo);
        // «["Ana","Luis"]» donde van filas: el texto es su primer campo
        nuevo = nuevo.map((f) => (esObj(f) ? f : { [primero]: f }));
        const sobra = nuevo.flatMap((f) => Object.keys(f)).find((c) => !Object.hasOwn(modelo, c));
        if (sobra) return { ok: false, error: `${k}: el campo ${sobra} no existe` };
        for (const f of nuevo) for (const [c, x] of Object.entries(f)) if (typeof modelo[c] === 'number' && typeof x === 'string') f[c] = Number(x.replace(',', '.')) || 0;
        completa(nuevo, modelo);
      } else if (nuevo.some(esObj)) return { ok: false, error: `${k}: son valores sueltos` };
    }
    spec.datos[k] = fechas(nuevo);
    puestos.push(k);
  }
  const sinBanco = llena(spec.datos);
  if (sinBanco) return { ok: false, error: sinBanco };
  const t = String(nombre ?? '').replace(/\s+/g, ' ').trim();
  if (t && t.length <= 40) spec.nombre = t;
  const c = compila(spec);
  if (!c.ok) return { ok: false, error: `${c.errores[0].donde}: ${c.errores[0].mensaje}` };
  const { fallos } = vista(c.invento, estadoInicial(c.invento), { zona: ZONA });
  if (fallos.length) return { ok: false, error: fallos[0] };
  return { ok: true, spec, comoSeUsa, puestos, sobran };
}

// ---------- buscar, sin gastar ----------
const VACIAS = new Set('a al algo ante aqui asi con como cual cuando cuanto de del desde donde el ella ellos en entre era eres es esa ese eso esta estamos estas este esto estoy fue ha haces hacer haz hazme hago hay he herramienta hola la las le les lo los mas me mi mis monta montame necesito no nos o os para pero ponme por porque pues que quien quiero se sea ser si sin sobre solo son su sus te tengo ti tiene tu tus un una uno unos unas va vale vamos voy y ya yo app dame crea creame prepara preparame ayudame ayuda gustaria puedes podrias quisiera favor'.split(' '));
export const palabras = (t) =>
  String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z]+|\d+/g)?.filter((w) => !VACIAS.has(w) && (w.length > 1)).map(raiz) ?? [];
/** Raíz de andar por casa: basta con que «gastos», «gasto» y «gastar» caigan juntas. */
function raiz(w) {
  if (w.length < 5) return w.replace(/s$/, '');
  return w.replace(/(mente|aciones|acion|adores|ador|iendo|ando|arnos|arme|arlo|arla|idos|idas|ados|adas|ares|ales|ido|ida|ado|ada|amos|emos|imos|eres|ar|er|ir|es|os|as|an|en|o|a|e|s)$/, (m) => (w.length - m.length >= 3 ? '' : m));
}

/** Índice BM25 de unas fichas { id, frases: [[texto, peso]] }. */
export function indice(fichas) {
  const docs = fichas.map((f) => {
    const veces = new Map();
    let largo = 0;
    for (const [t, peso] of f.frases) for (const w of palabras(t)) {
      veces.set(w, (veces.get(w) ?? 0) + peso);
      largo += peso;
    }
    return { f, veces, largo };
  });
  const medio = docs.reduce((a, d) => a + d.largo, 0) / (docs.length || 1);
  const en = new Map();
  for (const d of docs) for (const w of d.veces.keys()) en.set(w, (en.get(w) ?? 0) + 1);
  return (peticion, cuantas = 6) => {
    const pide = [...new Set(palabras(peticion))];
    return docs
      .map((d) => {
        let punto = 0;
        for (const w of pide) {
          const n = d.veces.get(w);
          if (n) punto += Math.log(1 + (docs.length - en.get(w) + 0.5) / (en.get(w) + 0.5)) * ((n * 2.2) / (n + 1.2 * (0.4 + (0.6 * d.largo) / medio)));
        }
        return { ...d.f, punto };
      })
      .filter((x) => x.punto > 0)
      .sort((a, b) => b.punto - a.punto)
      .slice(0, cuantas);
  };
}
export const ficha = (p) => ({ id: p.id, frases: [...p.pide.map((t) => [t, 1]), [p.invento.nombre, 2], [p.invento.resumen, 1], [p.para ?? '', 0.5]] });
const buscaEn = indice(PLANTILLAS.map(ficha));
/** Las que más se parecen a lo que se pide: [{ id, punto }]. */
export const busca = (peticion, cuantas) => buscaEn(peticion, cuantas).map(({ id, punto }) => ({ id, punto }));
