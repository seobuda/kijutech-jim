// Los bancos: miles de preguntas ya escritas y comprobadas. Una herramienta del almacén pide una tanda con
// '$banco:trivial:60' (o '$banco:trivial:60:temas', si los temas van en el dato «temas»), y al sacarla se le ponen.
// Cuando se le acaban, el paso `trae` pide otra. No se apunta en ningún sitio qué ha salido: la herramienta guarda en
// `<dato>_van` una semilla, que da el orden de sus preguntas, y por dónde va en cada tema. Así no se repite ninguna.
import fs from 'node:fs';

/** Cómo le llega a la herramienta cada cosa de un banco. */
const FILA = {
  trivial: (p) => [p.t, p.q, p.r, ...p.x].join('|'),
  rosco: (ps) => ps.map((p) => [p.l, p.r, p.d, empieza(p) ? '' : 'c', (p.v ?? []).join(',')].join('|')),
};
const llano = (t) => String(t).normalize('NFD').replace(/(?<![nN])[\u0300-\u036f]|(?<=[nN])[\u0300-\u0302\u0304-\u036f]/g, '').normalize('NFC').toLowerCase();
const empieza = (p) => llano(p.r).startsWith(llano(p.l));

/** Los bancos tal como están escritos: «trivial-a.js» y «trivial-b.js» son el mismo. */
export const BANCOS = {};
const aqui = new URL('./', import.meta.url);
for (const f of fs.readdirSync(aqui).filter((x) => x.endsWith('.js') && x !== 'index.js').sort()) {
  const nombre = f.slice(0, -3).split('-')[0];
  (BANCOS[nombre] ??= []).push(...(await import(new URL(f, aqui))).default);
}
const POR_TEMA = Object.fromEntries(Object.entries(BANCOS).map(([k, ps]) => [k, Map.groupBy(ps, (p) => p.t ?? '')]));
export const temasDe = (nombre) => [...(POR_TEMA[nombre]?.keys() ?? [])].filter(Boolean);

/** Un número fijo para cada texto y semilla: ordenar por él es barajar siempre igual. */
function huella(t, semilla) {
  let h = semilla ^ 0x811c9dc5;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 0x01000193);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return (h ^ (h >>> 15)) >>> 0;
}
/** Un tema barajado, con las fáciles y las difíciles repartidas por igual de principio a fin. */
function orden(ps, semilla) {
  const barajadas = ps.map((p) => ({ p, h: huella(p.q ?? p[0].r + p[1].r, semilla) })).sort((a, b) => a.h - b.h);
  return [...Map.groupBy(barajadas, ({ p }) => p.d ?? 0).values()]
    .flatMap((xs) => xs.map((x, i) => ({ ...x, en: (i + 0.5) / xs.length })))
    .sort((a, b) => a.en - b.en || a.h - b.h)
    .map((x) => x.p);
}

/** El tema del banco que ha querido decir: «ciencia» es «Ciencia y naturaleza». */
export function temaDe(nombre, dicho) {
  const [d, temas] = [llano(dicho).trim(), temasDe(nombre)];
  return temas.find((t) => llano(t) === d) ?? (d.length > 2 ? temas.find((t) => llano(t).split(/ y | /).includes(d) || llano(t).startsWith(d)) : null) ?? null;
}

const lee = (van) => {
  const [semilla, ...xs] = String(van ?? '').split(';');
  return { semilla: Number(semilla) >>> 0 || 1 + Math.floor(Math.random() * 1e9), por: new Map(xs.map((x) => x.split('=')).map(([t, n]) => [t, Math.max(0, Math.floor(Number(n)) || 0)])) };
};
/**
 * Una tanda: → { filas, van }. `van`: lo que devolvió la anterior ('' la primera vez). Sin temas, de todos a partes iguales.
 */
export function saca(nombre, { cuantas = 60, temas = [], van = '' } = {}) {
  if (!Object.hasOwn(POR_TEMA, nombre)) return null;
  const { semilla, por } = lee(van);
  const banco = POR_TEMA[nombre];
  const suyos = [...new Set(temas.map((t) => temaDe(nombre, t)).filter(Boolean))];
  const de = (suyos.length ? suyos : [...banco.keys()]).map((t) => ({ t, h: huella(t, semilla + [...por.values()].reduce((a, b) => a + b, 0)) })).sort((a, b) => a.h - b.h).map((x) => x.t);
  const n = Math.max(1, Math.min(150, Math.floor(Number(cuantas)) || 60));
  const filas = [];
  de.forEach((t, i) => {
    const ps = orden(banco.get(t), semilla);
    const toca = Math.min(ps.length, Math.floor(n / de.length) + (i < n % de.length ? 1 : 0));
    const desde = por.get(t) ?? 0;
    // cuando ya han salido todas las de un tema, vuelta a empezar
    for (let k = 0; k < toca; k++) filas.push(ps[(desde + k) % ps.length]);
    por.set(t, desde + toca);
  });
  return { filas: filas.map(FILA[nombre] ?? ((x) => x)), van: [semilla, ...[...por].map(([t, k]) => `${t}=${k}`)].join(';') };
}

const PIDE = /^\$banco:([a-z]+):(\d+)(?::(\w+))?$/;
/** Pone su tanda en los datos que piden una. Cambia `datos`; devuelve un error si pide un tema que no hay. */
export function llena(datos) {
  for (const [k, v] of Object.entries(datos)) {
    const [, nombre, cuantas, donde] = (typeof v === 'string' && v.match(PIDE)) || [];
    if (!nombre) continue;
    const temas = [].concat(datos[donde] ?? []);
    const falta = temas.find((t) => !temaDe(nombre, t));
    if (falta !== undefined) return `${donde}: no hay preguntas de «${falta}». Hay de: ${temasDe(nombre).join(', ')}`;
    if (donde) datos[donde] = [...new Set(temas.map((t) => temaDe(nombre, t)))];
    const { filas, van } = saca(nombre, { cuantas, temas });
    datos[k] = filas;
    datos[`${k}_van`] = van;
  }
  return '';
}

/** POST /api/bancos/:nombre { cuantas, temas, van }: otra tanda. No gasta. */
export function otraTanda(req, res) {
  const { cuantas, temas, van } = req.body ?? {};
  const r = saca(req.params.nombre, { cuantas, temas: Array.isArray(temas) ? temas.slice(0, 40).map(String) : [], van: typeof van === 'string' ? van : '' });
  return r ? res.json(r) : res.status(404).json({ error: 'No tengo preguntas de eso' });
}
