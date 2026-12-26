// Los tipos de plan (./tipos) y cómo se arma uno: puro, sin base de datos ni Claude.
//
// Un tipo: { id, nombre, icono, para, comun, importa, herramientas, mas }
//   para: cuándo es ese plan (lo lee Claude para elegir) · comun: sus datos comunes, { clave: { etiqueta?, pregunta? } } (las
//   claves, en enlaces.js) · importa: lo que se pregunta si no se ha dicho, por orden · mas: otras que pueden venir bien
//   herramientas: [{ id (del almacén), nombre?, datos? (objeto o función de lo común), si?(comun), une? { dato: clave | null } }]
// Nada inventado: lo que no se ha dicho queda vacío o a cero, y las listas que trae un tipo son consejos, no datos.
import fs from 'node:fs';
import { compila, ejecuta, estadoInicial, estrena } from '../../shared/inventos/motor.js';
import { plantilla, viste } from '../almacen/index.js';
import { cuadra, estrenaEn } from './conecta.js';
import { CLAVES, ENLACES, enlacesDe, trasDe } from './enlaces.js';

export const MAX_EN_PLAN = 12;
const aqui = new URL('./tipos/', import.meta.url);
export const TIPOS = [];
for (const f of fs.readdirSync(aqui).filter((x) => x.endsWith('.js')).sort()) TIPOS.push(...(await import(new URL(f, aqui))).default);
const porId = new Map(TIPOS.map((t) => [t.id, t]));
export const tipoDe = (id) => porId.get(id) ?? null;
const esObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const llano = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();

const SIN_TIPO = ['gente', 'fecha', 'presupuesto'];
/** Las claves que tiene un plan: las de su tipo (sin tipo, las de casi cualquiera) y las que ya use. */
export const clavesDe = (tipo, comun = {}) => [...new Set([...(tipoDe(tipo) ? Object.keys(tipoDe(tipo).comun) : SIN_TIPO), ...Object.keys(comun)])].filter((k) => CLAVES[k]);
/** Cómo se llama y cómo se pregunta un dato en ese plan. */
export const claveEn = (tipo, k) => ({ ...CLAVES[k], ...tipoDe(tipo)?.comun?.[k], clave: k });
const suya = (tipo, origen) => tipoDe(tipo)?.herramientas.find((h) => h.id === origen);
/** Los enlaces de una herramienta en un plan. */
export const enlacesEn = (tipo, origen, claves) => enlacesDe(origen, claves, suya(tipo, origen)?.une);

const esFecha = (v) => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;
/** Un valor dicho o escrito, en la clase de su dato. undefined si no vale. */
export function valorComun(k, v) {
  const c = CLAVES[k];
  if (!c || v === null || v === undefined) return undefined;
  switch (c.clase) {
    case 'texto': return typeof v === 'string' || typeof v === 'number' ? llano(v).slice(0, 80) : undefined;
    case 'fecha': return v === '' || esFecha(v) ? v : undefined;
    case 'numero': {
      const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v.replace(/\s|€/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')) : NaN;
      return Number.isFinite(n) && n >= 0 && n < 1e10 ? (['interes'].includes(k) || c.euros ? Math.round(n * 100) / 100 : Math.round(n)) : undefined;
    }
    default: {
      const xs = (Array.isArray(v) ? v : typeof v === 'string' ? v.split(/,| y /) : []).map((x) => llano(esObj(x) ? x.nombre : x).slice(0, 40)).filter(Boolean);
      return [...new Map(xs.map((x) => [x.toLowerCase(), x])).values()].slice(0, 100);
    }
  }
}
export const comunValido = (comun, claves) => Object.fromEntries(Object.entries(esObj(comun) ? comun : {}).flatMap(([k, v]) => {
  const x = claves.includes(k) ? valorComun(k, v) : undefined;
  return x === undefined || x === '' || (Array.isArray(x) && !x.length) ? [] : [[k, x]];
}));

/** Vuelve a echar las cuentas de una herramienta a la que le han cambiado algo desde fuera. */
export function cuentas(origen, inv, estado, opciones) {
  const tras = trasDe(origen);
  if (!tras || !inv.acciones[tras]) return estado;
  const r = ejecuta(inv, estado, tras, opciones);
  return r.ok ? r.estado : estado;
}

/** Una herramienta del almacén vestida para un plan. `suyos`: los datos que ha dicho la persona. null si no se deja. */
export function saca(h, comun, suyos = {}) {
  const p = plantilla(h.id);
  if (!p) return null;
  const pone = typeof h.datos === 'function' ? h.datos(comun) : (h.datos ?? {});
  const con = (datos) => viste(p, { datos: { ...pone, ...datos }, nombre: h.nombre });
  let v = con(suyos);
  // un dato mal puesto no deja sin herramienta: se prueba de uno en uno y se quedan los buenos
  if (!v.ok) {
    suyos = Object.fromEntries(Object.entries(suyos).filter(([k, x]) => con({ [k]: x }).ok));
    v = con(suyos);
  }
  return v.ok ? { origen: p.id, spec: v.spec, comoSeUsa: v.comoSeUsa, puestos: Object.keys(suyos).filter((k) => v.puestos.includes(k)) } : null;
}

/**
 * Arma un plan. `extra`: { [herramienta]: { dato: valor } } con lo que ha dicho la persona y no es común.
 * → { comun, visto, claves, piezas: [{ id, origen, inv, spec, estado }] } (id: provisional, su puesto)
 */
export function arma({ tipo, comun = {}, extra = {}, quita = [], pone = [], herramientas }, opciones = {}) {
  const t = tipoDe(tipo);
  const claves = clavesDe(tipo, comun);
  let ya = comunValido(comun, claves);
  cuadra(ya, new Set(Object.keys(ya)), claves);
  const hs = (herramientas ?? t.herramientas).filter((h) => !quita.includes(h.id) && (pone.includes(h.id) || !h.si || h.si(ya)));
  for (const id of pone) if (!hs.some((h) => h.id === id) && plantilla(id)) hs.push({ id });
  let visto = {};
  let piezas = [];
  for (const [i, h] of hs.slice(0, MAX_EN_PLAN).entries()) {
    const s = saca(h, ya, extra[h.como ?? h.id]);
    if (!s) continue;
    const nueva = { id: String(i), origen: s.origen, spec: s.spec, datos: s.spec.datos, enlaces: enlacesEn(tipo, s.origen, claves) };
    const r = estrenaEn({ comun: ya, visto, piezas, claves }, nueva, s.puestos);
    piezas = [...piezas, nueva].map((p) => ({ ...p, datos: r.cambios[p.id] ?? p.datos }));
    ({ comun: ya, visto } = r);
  }
  return {
    comun: ya, visto, claves,
    piezas: piezas.map((p) => {
      const { invento } = compila(p.spec);
      const estado = cuentas(p.origen, invento, { ...estrena(invento, opciones), ...estadoInicial(invento), datos: { ...estrena({ ...invento, datos: p.datos }, opciones).datos } }, opciones);
      return { id: p.id, origen: p.origen, inv: invento, spec: p.spec, estado };
    }),
  };
}

/** La primera cosa importante que no se sabe: { clave, pregunta } o null. */
export function falta(tipo, comun) {
  const t = tipoDe(tipo);
  const k = t?.importa.find((x) => {
    const v = comun[x];
    return v === undefined || v === '' || v === 0 || (Array.isArray(v) && !v.length);
  });
  return k ? { clave: k, pregunta: claveEn(tipo, k).pregunta } : null;
}
export { CLAVES, ENLACES };
