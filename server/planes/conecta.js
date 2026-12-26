// Lo que une las herramientas de un plan. Todo son funciones puras: entran los datos de cada herramienta y salen los que
// hay que cambiar. Quien llama (sincro.js) los lee y los guarda.
//
// Cómo funciona: de cada herramienta se recuerda lo último que se vio de cada dato común (`visto`). Lo que ahora sea
// distinto es lo que ha cambiado la persona ahí: solo esa diferencia pasa a lo común y de ahí a las demás. Por eso no hay
// bucles (lo que se escribe queda visto) y nadie pisa lo que otra herramienta tenía de más.
//
// Un enlace: { dato, clase, clave, campo?, … }. Cómo se escriben, en enlaces.js.
import { camposDe, completa } from '../../shared/inventos/motor.js';

const DIA = 86_400_000;
export const MAX_SIN_NOMBRE = 12; // con más gente no se apunta a «Persona 9»: basta con el número
const esObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const llanos = new Map(); // se comparan todos con todos: con listas largas, sin esto se nota
export const llano = (t) => {
  let r = llanos.get(t);
  if (r === undefined) {
    r = String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
    if (llanos.size > 4000) llanos.clear();
    llanos.set(t, r);
  }
  return r;
};
const esFecha = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
/** '' si se sale de los años que se pueden escribir. */
const suma = (fecha, dias) => {
  const f = new Date(Date.parse(fecha) + dias * DIA).toISOString().slice(0, 10);
  return esFecha(f) ? f : '';
};
const entre = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DIA);
export const sinNombre = (t) => /^(persona|jugador|opcion|companero|conductor|concursante)( \d+)?$/.test(llano(t));
const esta = (nombres, n) => nombres.some((x) => llano(x) === llano(n));
const unicos = (nombres) => {
  const ya = new Set(['']);
  return nombres.filter((x) => !ya.has(llano(x)) && ya.add(llano(x)));
};
const DIAS_MAX = 3660;

// ---------- leer y escribir un dato de una herramienta ----------

const nombresDe = (l, xs) => xs.map((f) => (l.campo ? (esObj(f) ? f[l.campo] : '') : f)).map((x) => (typeof x === 'string' ? x.trim() : ''));
/** Lo que hay ahora en ese dato; undefined si ya no está, no es de esa clase o está a medio escribir. */
export function lee(l, datos) {
  if (!Object.hasOwn(datos, l.dato)) return undefined;
  const v = datos[l.dato];
  switch (l.clase) {
    case 'texto': return typeof v === 'string' ? v.trim() : undefined;
    case 'numero': return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : undefined;
    case 'fecha': return v === '' || esFecha(v) ? v : undefined;
    case 'nombres': return Array.isArray(v) ? unicos(nombresDe(l, v)) : undefined;
    case 'filas': return Array.isArray(v) ? v.filter(esObj).map((f) => l.campos.map((c) => f[c] ?? null)) : undefined;
    default: return undefined;
  }
}
const vacio = (v) => v === undefined || v === null || v === '' || v === 0 || (Array.isArray(v) && !v.length);
/** Una herramienta que está a medias de algo no admite cambios en ese dato (un sorteo ya hecho). */
const quieta = (l, datos) => !!l.quieto && !vacio(datos[l.quieto]);

function filaNueva(l, p, nombre) {
  if (!l.campo) return nombre;
  const f = { [l.campo]: nombre, ...l.nueva };
  return completa([f], camposDe({ datos: p.spec.datos, pantalla: p.spec.pantalla ?? [], acciones: p.spec.acciones ?? {}, cronos: p.spec.cronos ?? {} }, l.dato))[0];
}
/** Quita a alguien de su lista. Los nombres se sacan una vez: con listas largas se nota. */
function sin(l, p, nombre) {
  const [xs, n] = [nombresDe(l, p.datos[l.dato]), llano(nombre)];
  p.datos[l.dato] = p.datos[l.dato].filter((_, i) => llano(xs[i]) !== n);
}
const refs = (l) => l.ref ?? [];
/** ¿Tiene esa persona algo apuntado aquí? Entonces no se la quita. */
export function apuntado(l, p, nombre) {
  const n = llano(nombre);
  if (refs(l).some((r) => r.ata && (p.datos[r.lista] ?? []).some((f) => esObj(f) && llano(f[r.campo]) === n))) return true;
  if (!l.campo) return false;
  const nueva = filaNueva(l, p, '');
  return p.datos[l.dato].some((f) => esObj(f) && llano(f[l.campo]) === n && Object.entries(f).some(([k, v]) => k !== l.campo && !(l.pierde ?? []).includes(k) && !igual(v, nueva[k]) && !vacio(v) && v !== false));
}

/** Cambia un nombre en su lista y en todas partes donde se le menciona. */
function renombraEn(l, p, de, a) {
  const n = llano(de);
  const pon = (lista, campo) => {
    if (!Array.isArray(p.datos[lista])) return;
    p.datos[lista] = p.datos[lista].map((f) => (campo ? (esObj(f) && typeof f[campo] === 'string' && llano(f[campo]) === n ? { ...f, [campo]: a } : f) : typeof f === 'string' && llano(f) === n ? a : f));
  };
  if (l.clase === 'nombres') pon(l.dato, l.campo);
  for (const r of refs(l)) pon(r.lista, r.campo);
}

// ---------- lo común, cuadrado consigo mismo ----------

/** Salida, vuelta y días van juntos; y cuántos son, con quiénes. `tocadas`: las claves que han cambiado; se le añaden las
 *  que cambian de rebote. `antes`: lo común antes del cambio. */
export function cuadra(comun, tocadas, claves, antes = {}) {
  const hay = (k) => claves.includes(k);
  const pon = (k, v) => {
    if (!hay(k) || igual(comun[k], v)) return;
    comun[k] = v;
    tocadas.add(k);
  };
  const [t, { salida, vuelta }] = [(k) => tocadas.has(k), comun];
  const dias = comun.dias <= DIAS_MAX ? comun.dias : 0; // con más no se echan cuentas de fechas
  if (t('salida') || t('vuelta') || t('dias')) {
    const enOrden = salida && vuelta && vuelta >= salida;
    // tocar las dos fechas, una detrás de otra, puede dejar la vuelta antes que la ida un momento: no se inventan días
    const aMedias = antes.salida && antes.vuelta && antes.vuelta < antes.salida;
    if (enOrden && (t('vuelta') || (aMedias && t('salida') && !t('dias')))) pon('dias', entre(salida, vuelta) + 1);
    else if (t('vuelta') && vuelta && !salida && dias > 0) pon('salida', suma(vuelta, 1 - Math.round(dias)));
    else if (salida && dias > 0 && (t('dias') || t('salida'))) pon('vuelta', suma(salida, Math.round(dias) - 1));
    else if (enOrden && t('salida')) pon('dias', entre(salida, vuelta) + 1);
  }
  if (hay('capital') && !t('capital') && (t('precio') || t('entrada')) && comun.precio > 0) pon('capital', Math.max(0, comun.precio - (comun.entrada ?? 0)));
  if (hay('personas') && (t('gente') || t('personas'))) {
    const n = comun.gente?.length ?? 0;
    if (!t('personas')) pon('personas', Math.max((antes.personas || 0) + n - (antes.gente?.length ?? 0), n));
    else if (hay('gente') && Number.isInteger(comun.personas)) {
      const xs = [...(comun.gente ?? [])];
      while (xs.length > comun.personas && xs.some(sinNombre)) xs.splice(xs.findLastIndex(sinNombre), 1);
      if (comun.personas > 1 && comun.personas <= MAX_SIN_NOMBRE) for (let i = 1; xs.length < comun.personas; i++) if (i > xs.length && !esta(xs, `Persona ${i}`)) xs.push(`Persona ${i}`);
      pon('gente', xs);
    }
  }
  return comun;
}

// ---------- pasar los cambios de unas a otras ----------

/** Qué ha cambiado en una lista de nombres. Solo es un cambio de nombre si está claro; si no, se va uno y llega otro:
 *  los gastos de Ana nunca pasan a ser de Luis por parecerse el momento. */
function difNombres(antes, ahora) {
  const quita = antes.filter((x) => !esta(ahora, x));
  const pon = ahora.filter((x) => !esta(antes, x));
  const renombra = ahora.flatMap((x) => antes.filter((y) => llano(y) === llano(x) && y !== x).map((y) => [y, x]));
  if (quita.length === 1 && pon.length === 1 && antes.length === ahora.length && antes.indexOf(quita[0]) === ahora.indexOf(pon[0])) {
    const [a, b] = [llano(quita[0]), llano(pon[0])];
    // «Persona 3» que ya tiene nombre, o un nombre que se está terminando de escribir
    if (sinNombre(a) || (Math.min(a.length, b.length) >= 2 && (a.startsWith(b) || b.startsWith(a)))) return { renombra: [...renombra, [quita[0], pon[0]]], quita: [], pon: [] };
  }
  return { renombra, quita, pon };
}
/** Qué ha cambiado en una lista de apuntes compartidos (cada uno, sus campos comunes). */
function difFilas(antes, ahora) {
  if (antes.length === ahora.length) {
    const i = antes.flatMap((x, j) => (igual(x, ahora[j]) ? [] : [j]));
    if (i.length === 1) return { cambia: [[antes[i[0]], ahora[i[0]]]], quita: [], pon: [] };
  }
  const quedan = ahora.map((x) => JSON.stringify(x));
  const quita = antes.filter((x) => {
    const j = quedan.indexOf(JSON.stringify(x));
    if (j >= 0) quedan.splice(j, 1);
    return j < 0;
  });
  return { cambia: [], quita, pon: quedan.map((x) => JSON.parse(x)) };
}

function escribeFilas(l, p, d) {
  const tuya = (f, x) => esObj(f) && igual(l.campos.map((c) => f[c] ?? null), x);
  const conCampos = (x) => Object.fromEntries(l.campos.map((c, i) => [c, x[i]]));
  const xs = [...p.datos[l.dato]];
  for (const [de, a] of d.cambia) {
    const i = xs.findIndex((f) => tuya(f, de));
    if (i >= 0) xs[i] = { ...xs[i], ...conCampos(a) };
  }
  for (const x of d.quita) {
    const i = xs.findIndex((f) => tuya(f, x));
    if (i >= 0) xs.splice(i, 1);
  }
  if (l.entra !== false) for (const x of d.pon) xs.push({ ...filaNueva({ ...l, campo: l.campos[0] }, p, ''), ...conCampos(x) });
  p.datos[l.dato] = xs;
}

/**
 * Lleva a todas lo que haya cambiado en alguna.
 * `piezas`: [{ id, spec, datos, enlaces }] · `visto`: { [id]: { [clave]: valor } } · `claves`: las que tiene el plan.
 * `orden`: cambios pedidos directamente sobre lo común: { pon: { clave: valor }, gente: { clave, anade, quita, renombra } }.
 * → { comun, visto, cambios: { [id]: datos }, tocadas: [claves], quedan: [{ id, nombre }] } (no toca lo que recibe)
 */
export function conecta({ comun, visto, piezas, claves, orden = {} }) {
  const antes = structuredClone(comun ?? {});
  comun = structuredClone(antes);
  visto = structuredClone(visto ?? {});
  const ps = piezas.map((p) => ({ ...p, antes: p.datos, datos: { ...p.datos } }));
  const tocadas = new Set();
  const nombres = new Map(); // clave -> { renombra, quita, pon }
  const filas = []; // { clave, de: id, d }
  const pide = (k) => nombres.get(k) ?? nombres.set(k, { renombra: [], quita: [], pon: [], ocupa: [] }).get(k);

  // 1. qué ha cambiado, y dónde
  for (const p of ps) {
    const v = (visto[p.id] ??= {});
    for (const l of p.enlaces) {
      const ahora = lee(l, p.datos);
      if (ahora === undefined || l.clase === 'menciona') continue;
      if (v[l.clave] === undefined || igual(v[l.clave], ahora)) continue; // nueva aquí: aún no opina
      if (l.clase === 'filas') filas.push({ clave: l.clave, de: p.id, d: difFilas(v[l.clave], ahora) });
      else if (l.clase === 'nombres') {
        const d = difNombres(v[l.clave], ahora);
        for (const que of ['renombra', 'quita', 'pon']) pide(l.clave)[que].push(...d[que]);
      } else if (!igual(comun[l.clave], ahora) && !(l.lleno && ahora === '')) {
        comun[l.clave] = ahora;
        tocadas.add(l.clave);
      }
    }
  }
  for (const [k, v] of Object.entries(orden.pon ?? {})) if (!igual(comun[k], v)) {
    comun[k] = v;
    tocadas.add(k);
  }
  if (orden.gente) {
    const d = pide(orden.gente.clave);
    d.renombra.push(...(orden.gente.renombra ?? []));
    d.quita.push(...(orden.gente.quita ?? []));
    d.pon.push(...(orden.gente.anade ?? []));
  }

  // 2. los nombres, en lo común
  for (const [k, d] of nombres) {
    let xs = [...(comun[k] ?? [])];
    d.renombra = d.renombra.filter(([de, a]) => llano(a) && (llano(de) === llano(a) || !esta(xs, a)));
    for (const [de, a] of d.renombra) xs = xs.map((x) => (llano(x) === llano(de) ? a : x));
    xs = xs.filter((x) => !esta(d.quita, x));
    for (const x of unicos(d.pon)) {
      if (esta(xs, x)) continue;
      // quien llega ocupa el sitio de «Persona 4», si es que nadie ha apuntado nada a su nombre
      const hueco = xs.findIndex((y) => sinNombre(y) && !sinNombre(x) && !ps.some((p) => p.enlaces.some((l) => l.clave === k && l.clase === 'nombres' && Array.isArray(p.datos[l.dato]) && apuntado(l, p, y))));
      if (hueco >= 0) d.ocupa.push([xs.splice(hueco, 1, x.trim())[0], x.trim()]);
      else xs.push(x.trim());
    }
    if (!igual(xs, comun[k] ?? [])) {
      comun[k] = xs;
      tocadas.add(k);
    }
  }
  const conocidos = structuredClone(comun);
  cuadra(comun, tocadas, claves, antes);
  // lo que cambia de rebote en la gente («somos cinco») también son altas y bajas
  for (const k of tocadas) if (Array.isArray(comun[k]) && !igual(conocidos[k], comun[k])) {
    pide(k).quita.push(...(conocidos[k] ?? []).filter((x) => !esta(comun[k], x)));
    pide(k).pon.push(...comun[k].filter((x) => !esta(conocidos[k] ?? [], x)));
  }

  // 3. a cada una, lo suyo
  const quedan = [];
  for (const p of ps) {
    for (const l of p.enlaces) {
      if (l.clase === 'menciona') {
        for (const [de, a] of nombres.get(l.clave)?.renombra ?? []) renombraEn(l, p, de, a);
        continue;
      }
      if (lee(l, p.datos) === undefined && !(l.clase === 'numero' && Object.hasOwn(p.datos, l.dato) && p.datos[l.dato] === null && tocadas.has(l.clave))) continue;
      if (quieta(l, p.datos)) continue;
      if (l.clase === 'filas') {
        for (const f of filas) if (f.clave === l.clave && f.de !== p.id) escribeFilas(l, p, f.d);
      } else if (l.clase === 'nombres') {
        const d = nombres.get(l.clave);
        if (!d) continue;
        for (const [de, a] of d.renombra) renombraEn(l, p, de, a);
        for (const [de, a] of d.ocupa) {
          if (esta(lee(l, p.datos), a)) sin(l, p, de);
          else renombraEn(l, p, de, a);
        }
        for (const x of unicos(d.quita)) {
          if (esta(comun[l.clave] ?? [], x) || !esta(lee(l, p.datos), x)) continue;
          if (apuntado(l, p, x)) quedan.push({ id: p.id, nombre: x });
          else sin(l, p, x);
        }
        const faltan = (comun[l.clave] ?? []).filter((x) => esta(d.pon, x) && !esta(lee(l, p.datos), x));
        if (faltan.length) p.datos[l.dato] = [...p.datos[l.dato], ...faltan.map((x) => filaNueva(l, p, x))];
      } else if (tocadas.has(l.clave)) {
        const v = comun[l.clave];
        if (!igual(lee(l, p.datos), v) && !(l.lleno && vacio(v))) p.datos[l.dato] = v;
      }
    }
  }

  // 4. con lo que se queda cada una es con lo que se comparará la próxima vez
  const cambios = {};
  const vistoYa = {};
  for (const p of ps) {
    vistoYa[p.id] = { ...visto[p.id] };
    for (const l of p.enlaces) {
      if (l.clase === 'menciona') continue;
      const v = lee(l, p.datos);
      if (v !== undefined) vistoYa[p.id][l.clave] = v;
      // ese dato ya no está (la han cambiado): si vuelve, no se toma por un cambio de la persona
      else if (!Object.hasOwn(p.datos, l.dato) || (['nombres', 'filas'].includes(l.clase) && !Array.isArray(p.datos[l.dato]))) delete vistoYa[p.id][l.clave];
    }
    if (!igual(p.antes, p.datos)) cambios[p.id] = p.datos;
  }
  return { comun, visto: vistoYa, cambios, tocadas: [...tocadas], quedan };
}

/** Mete una herramienta recién sacada: coge lo común y, si ella trae algo que el plan no sabía (`puestos`), lo cuenta.
 *  Devuelve lo mismo que `conecta`, con ella ya dentro de `cambios` si hace falta. */
export function estrenaEn({ comun, visto, piezas, claves }, nueva, puestos = []) {
  const p = { ...nueva, datos: structuredClone(nueva.datos) };
  const v = {};
  for (const l of p.enlaces) {
    if (l.clase === 'menciona') continue;
    const suyo = lee(l, p.datos);
    if (suyo === undefined) continue;
    const [sabe, trae] = [comun[l.clave], puestos.includes(l.dato) && !vacio(suyo)];
    if (l.clase === 'nombres') {
      const filas = trae || (l.conserva && vacio(sabe)) ? p.datos[l.dato] : [];
      const ya = nombresDe(l, filas);
      p.datos[l.dato] = [...filas, ...(sabe ?? []).filter((x) => !esta(ya, x)).map((x) => filaNueva(l, p, x))];
      // las partes de un reparto, a partes iguales
      if (l.reparte && !trae && sabe?.length) p.datos[l.dato] = p.datos[l.dato].map((f, i, xs) => ({ ...f, [l.reparte]: Math.floor(100 / xs.length) + (i < 100 % xs.length ? 1 : 0) }));
      v[l.clave] = trae ? (sabe ?? []) : lee(l, p.datos);
    } else if (l.clase === 'filas') {
      if (trae) v[l.clave] = [];
      else {
        const otra = piezas.flatMap((x) => x.enlaces.filter((m) => m.clase === 'filas' && m.clave === l.clave).map((m) => lee(m, x.datos) ?? [])).sort((a, b) => b.length - a.length)[0];
        p.datos[l.dato] = [];
        if (otra?.length) escribeFilas(l, p, { cambia: [], quita: [], pon: otra });
        v[l.clave] = lee(l, p.datos);
      }
    } else if (trae && !igual(sabe, suyo)) v[l.clave] = sabe ?? (typeof suyo === 'number' ? -1 : ' ');
    else {
      if (!vacio(sabe)) p.datos[l.dato] = sabe;
      else if (l.clase === 'fecha' && !l.lleno) p.datos[l.dato] = ''; // nada de «dentro de un mes» si no lo ha dicho
      v[l.clave] = lee(l, p.datos);
    }
  }
  const r = conecta({ comun, visto: { ...visto, [p.id]: v }, piezas: [...piezas, p], claves });
  if (!igual(r.cambios[p.id] ?? p.datos, nueva.datos)) r.cambios[p.id] ??= p.datos;
  return r;
}

/**
 * Llega de un móvil un estado viejo: no sabe lo último que se ha puesto aquí desde otra herramienta. Lo suyo vale, pero en
 * lo común no puede borrar ni devolver a como estaba: solo añadir.
 */
export function alDia(enlaces, guardado, llega, spec) {
  const datos = { ...llega };
  for (const l of enlaces) {
    const [mio, suyo] = [lee(l, guardado), lee(l, llega)];
    if (l.clase === 'menciona' || mio === undefined) continue;
    if (suyo === undefined || !['nombres', 'filas'].includes(l.clase)) datos[l.dato] = guardado[l.dato];
    else if (l.clase === 'nombres') {
      const n = nombresDe(l, guardado[l.dato]);
      const faltan = guardado[l.dato].filter((_, i) => n[i] && !esta(suyo, n[i]));
      // un nombre que cambió aquí mientras tanto no vuelve con el de antes, salvo que allí tenga algo apuntado
      const p = { spec, datos: llega };
      const sobra = nombresDe(l, llega[l.dato]).map((x) => !!x && !esta(mio, x) && sinNombre(x) && !apuntado(l, p, x));
      datos[l.dato] = [...llega[l.dato].filter((_, i) => !sobra[i]), ...faltan];
    } else {
      const d = difFilas(mio, suyo);
      const faltan = [...d.quita, ...d.cambia.map(([de]) => de)];
      const usadas = new Set();
      const vuelven = faltan.map((x) => guardado[l.dato].find((f, i) => esObj(f) && !usadas.has(i) && igual(l.campos.map((c) => f[c] ?? null), x) && usadas.add(i))).filter(Boolean);
      datos[l.dato] = [...llega[l.dato], ...vuelven];
    }
  }
  return datos;
}
