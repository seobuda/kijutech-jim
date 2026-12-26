// Dos personas (o dos móviles) tocan la misma herramienta a la vez. Aquí se junta lo de las dos, igual en el
// servidor y en el móvil. Todo se manda como «de esto (base) a esto (mía)», y se aplica sobre lo que haya (suya):
//
// - Número que han cambiado las dos: se suman los cambios.
// - Lista: se suman las altas, las bajas y los campos cambiados, fila a fila. Lo que alguien ha escrito no se pierde.
// - Texto o sí/no que han cambiado las dos, y cronómetros: gana lo que ya estaba en el servidor.
//
// Debajo, el trato entre el móvil y el servidor para que nada se pierda ni se cuente dos veces: el móvil manda
// envíos con su número, los repite tal cual hasta que le contestan, y el servidor no hace dos veces el mismo.

const esObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const txt = (v) => JSON.stringify(v) ?? '';
export const es = (a, b) => a === b || txt(a) === txt(b);
const nulo = (v) => v === null || v === undefined || v === '';
const suma = (a, b, c) => Number((a - b + c).toPrecision(15)) || 0;

function une(base, mia, suya) {
  if (es(mia, base)) return suya;
  if (es(suya, base)) return mia;
  if ([base, mia, suya].every((v) => typeof v === 'number')) return mia === 0 && suya === 0 ? 0 : suma(mia, base, suya); // las dos lo han puesto a cero: es cero
  if ([base, mia, suya].every(Array.isArray)) return lista(base, mia, suya);
  if ([base, mia, suya].every(esObj)) return objeto(base, mia, suya);
  return suya;
}

function objeto(base, mia, suya) {
  const [b, m] = [new Map(Object.entries(base)), new Map(Object.entries(mia))];
  const out = [];
  for (const [k, v] of Object.entries(suya)) {
    if (m.has(k)) out.push([k, b.has(k) ? une(b.get(k), m.get(k), v) : v]);
    else if (!b.has(k) || !es(b.get(k), v)) out.push([k, v]);
  }
  for (const [k, v] of m) if (!Object.hasOwn(suya, k) && !b.has(k)) out.push([k, v]);
  return Object.fromEntries(out);
}

// ---------- listas ----------
const mismas = (a, b) => a.length === b.length && es(a.map(txt).sort(), b.map(txt).sort());
/** ¿Le han cambiado lo escrito? (no solo un número o una marca) */
const otroTexto = (a, b) => (esObj(a) && esObj(b) ? [...new Set([...Object.keys(a), ...Object.keys(b)])].some((k) => (typeof a[k] === 'string' || typeof b[k] === 'string') && !es(a[k], b[k])) : !es(a, b));
const escrito = (v) => (esObj(v) ? txt(Object.entries(v).filter(([, x]) => typeof x === 'string' && x !== '')) : '[]');

const NO = 3; // más que quitar una y poner la otra
/** ¿Es el mismo texto retocado? (se está escribiendo, corrigiendo una letra, rellenando o borrando) */
function seParecen(a, b) {
  if (nulo(a) || nulo(b)) return true;
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const n = Math.min(a.length, b.length);
  let i = 0;
  while (i < n && a[i] === b[i]) i++;
  let f = 0;
  while (f < n - i && a[a.length - 1 - f] === b[b.length - 1 - f]) f++;
  return (i + f) * 3 >= n * 2;
}
const filaParecida = (a, b) => Object.keys(a).some((k) => typeof (a[k] ?? b[k]) === 'string' && (nulo(a[k]) !== nulo(b[k]) || (!nulo(a[k]) && seParecen(a[k], b[k]))));

/** De qué fila de `a` sale cada una de `b`: [posición en b, o -1 si se ha quitado] para cada fila de `a`. */
function casa(a, b) {
  const [ta, tb] = [a.map(txt), b.map(txt)];
  const pareja = a.map(() => -1);
  let ini = 0;
  while (ini < a.length && ini < b.length && ta[ini] === tb[ini]) pareja[ini] = ini++;
  let [fa, fb] = [a.length, b.length];
  while (fa > ini && fb > ini && ta[fa - 1] === tb[fb - 1]) pareja[--fa] = --fb;
  const [n, m] = [fa - ini, fb - ini];
  if (n && m && n * m <= 60_000) {
    // la manera más barata de ir de una a otra. En un tablero se cambian casillas; en las demás listas, una fila en
    // la que pone otra cosa no es la misma cambiada: es que se ha quitado una y puesto otra
    const tablero = a.length >= 4 && new Set(ta).size < a.length;
    const cuesta = (i, j) => {
      if (ta[ini + i] === tb[ini + j]) return 0;
      const [x, y] = [a[ini + i], b[ini + j]];
      if (esObj(x) !== esObj(y)) return NO;
      if (esObj(x)) return !otroTexto(x, y) ? 0.5 : filaParecida(x, y) ? 1 : NO;
      return tablero || typeof x !== 'string' || typeof y !== 'string' ? 0.99 : seParecen(x, y) ? 1.01 : NO;
    };
    const w = m + 1;
    const d = new Float64Array((n + 1) * w);
    for (let i = n; i >= 0; i--)
      for (let j = m; j >= 0; j--) {
        if (i === n || j === m) d[i * w + j] = n - i + (m - j);
        else d[i * w + j] = Math.min(d[(i + 1) * w + j + 1] + cuesta(i, j), 1 + d[(i + 1) * w + j], 1 + d[i * w + j + 1]);
      }
    for (let i = 0, j = 0; i < n && j < m; ) {
      const v = d[i * w + j];
      if (Math.abs(v - d[(i + 1) * w + j + 1] - cuesta(i, j)) < 1e-9) pareja[ini + i++] = ini + j++;
      else if (Math.abs(v - 1 - d[(i + 1) * w + j]) < 1e-9) i++;
      else j++;
    }
  }
  // las que han cambiado de sitio: iguales o, si no, con lo mismo escrito
  const libres = new Set(b.keys());
  pareja.forEach((j) => libres.delete(j));
  for (const de of [txt, escrito]) {
    if (!libres.size) break;
    const sitio = new Map();
    for (const j of libres) if (de(b[j]) !== '[]') sitio.set(de(b[j]), [...(sitio.get(de(b[j])) ?? []), j]);
    pareja.forEach((p, i) => {
      const j = p < 0 ? sitio.get(de(a[i]))?.shift() : undefined;
      if (j === undefined) return;
      pareja[i] = j;
      libres.delete(j);
    });
  }
  return pareja;
}

function lista(base, mia, suya) {
  if (mismas(base, mia)) return suya; // solo la ha ordenado o barajado
  const [enMia, enSuya] = [casa(base, mia), casa(base, suya)];
  const deBase = new Map(enSuya.flatMap((j, i) => (j < 0 ? [] : [[j, i]])));
  const out = []; // { v, m: su puesto en la mía, si está }
  suya.forEach((v, j) => {
    const i = deBase.get(j);
    if (i === undefined) return void out.push({ v, m: -1 });
    const m = enMia[i];
    if (m >= 0) out.push({ v: une(base[i], mia[m], v), m });
    else if (!es(v, base[i])) out.push({ v, m: -1 }); // yo la he quitado, pero alguien acaba de corregirla
  });
  // lo que he puesto yo, detrás de lo que tenía delante; lo del final, al final. También lo que yo estaba
  // escribiendo en una fila que otra persona ha quitado: si solo la había marcado, se queda quitada
  const mias = new Set(mia.keys());
  enMia.forEach((m, i) => m >= 0 && !(enSuya[i] < 0 && otroTexto(base[i], mia[m])) && mias.delete(m));
  const viejas = [...mia.keys()].filter((m) => !mias.has(m));
  const ultima = viejas.at(-1) ?? -1;
  for (const m of [...mias].sort((x, y) => x - y)) {
    const nueva = { v: mia[m], m };
    if (m > ultima) {
      out.push(nueva);
      continue;
    }
    let antes = -1;
    let despues = -1;
    out.forEach((x, k) => {
      if (x.m < 0) return;
      if (x.m < m && (antes < 0 || x.m > out[antes].m)) antes = k;
      if (x.m > m && (despues < 0 || x.m < out[despues].m)) despues = k;
    });
    out.splice(antes >= 0 ? antes + 1 : despues >= 0 ? despues : out.length, 0, nueva);
  }
  return out.map((x) => x.v);
}

// ---------- el estado entero ----------
const esCasillas = (v) => Array.isArray(v) && v.length >= 4 && v.every((x) => typeof x === 'string');
/** Dos jugadas a la vez: las dos han puesto ficha en el mismo tablero y han pasado el mismo turno. */
function mismaJugada(base, mia, suya) {
  const ks = Object.keys(suya).filter((k) => Object.hasOwn(base, k) && Object.hasOwn(mia, k) && !es(base[k], mia[k]) && !es(base[k], suya[k]));
  return ks.some((k) => [base, mia, suya].every((x) => esCasillas(x[k]) && x[k].length === base[k].length)) && ks.some((k) => ['string', 'number'].includes(typeof mia[k]) && es(mia[k], suya[k]));
}

/** Las dos han pedido más preguntas a la vez y ha llegado la misma tanda (server/bancos): se pone una vez. */
const mismaTanda = (k, base, mia, suya) => Array.isArray(suya[k]) && typeof suya[`${k}_van`] === 'string' && suya[`${k}_van`] === mia[`${k}_van`] && suya[`${k}_van`] !== base[`${k}_van`];

/** Pone sobre `suya` lo que va de `base` a `mia`. No cambia ninguno de los tres. */
export function mezcla(base, mia, suya) {
  if (es(base, mia)) return suya;
  if (es(base, suya)) return mia;
  if (mismaJugada(base.datos, mia.datos, suya.datos)) return suya;
  const cronos = Object.fromEntries(Object.entries(suya.cronos ?? {}).map(([k, c]) => {
    const [b, m] = [base.cronos?.[k], mia.cronos?.[k]];
    return [k, m && !es(m, b) && es(c, b) ? m : c];
  }));
  const datos = objeto(base.datos, mia.datos, suya.datos);
  for (const k of Object.keys(datos)) if (mismaTanda(k, base.datos, mia.datos, suya.datos)) datos[k] = suya.datos[k];
  return { datos, cronos };
}

/** De un móvil que no sabe que se comparte y no se sabe qué veía: `base`, sin las filas que él no tiene. Así cuentan como puestas por otra persona, y no como quitadas por él. */
export const sinQuitar = (base, mia) => ({ ...base, datos: Object.fromEntries(Object.entries(base.datos).map(([k, v]) => {
  const m = mia.datos[k];
  if (!Array.isArray(v) || !Array.isArray(m) || (esCasillas(v) && v.length === m.length)) return [k, v];
  const pareja = casa(v, m);
  return [k, v.filter((_, i) => pareja[i] >= 0)];
})) });

// ---------- el trato entre el móvil y el servidor ----------
/** Lo que guarda el móvil de una compartida: `estado`, lo que se ve; `sombra`, lo mismo hasta el último envío. */
export const comun = (s) => ({ version: s.version, sombra: s.estado, estado: s.estado, envios: [] });
/** Mete en un envío lo que no se haya mandado. Sin nada que mandar, devuelve lo mismo. */
export function empaqueta(c, envio) {
  if (es(c.sombra, c.estado)) return c;
  return { ...c, sombra: c.estado, envios: [...c.envios, { envio, base: c.sombra, estado: c.estado }] };
}
/** Llega lo del servidor (`envios`: los míos que ya ha hecho): encima se pone lo que aún no sabe. */
export function recibe(c, s) {
  if (s.version < c.version) return c; // una contestación que se ha quedado atrás
  const envios = c.envios.filter((e) => !s.envios.includes(e.envio));
  const sombra = envios.reduce((e, x) => mezcla(x.base, x.estado, e), s.estado);
  return { ...c, version: s.version, envios, sombra, estado: mezcla(c.sombra, c.estado, sombra) };
}
const RECUERDA = 200; // de sobra para uno que lleva días sin red mientras otro aparato suyo sigue mandando
/** El servidor hace los envíos que no haya hecho ya. `hechos`: los de esa persona. */
export function aplica(estado, hechos, envios) {
  let e = estado;
  const ya = [...hechos];
  for (const x of envios) {
    if (ya.includes(x.envio)) continue;
    e = mezcla(x.base, x.estado, e);
    ya.push(x.envio);
  }
  return { estado: e, hechos: ya.slice(-RECUERDA) };
}

/** Azar para cuando se acaba una cuenta atrás: sale lo mismo en todos los móviles y en el servidor. */
export function suerte(estado) {
  let h = 2166136261;
  for (const c of txt(estado.cronos)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
