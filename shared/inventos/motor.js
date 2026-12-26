// Motor de los inventos: las herramientas que el ente monta al momento. Un invento es una descripción
// (datos, cálculos, cronómetros, acciones, pantalla y cuerpo), nunca código. Este archivo la comprueba,
// la hace funcionar y dice qué hay que pintar. No toca la pantalla ni la red: devuelve «efectos».
// Es el mismo en el servidor y en el navegador. El lenguaje se explica en docs/inventos/lenguaje.md.
import { ambito, analiza, analizaTexto, cierto, compara, duracion, enTexto, escribe, evalua, FormulaError, FUNCIONES, igual, MAX_LISTA, numero, recorre } from './formula.js';
import { JUEGOS, leeTablero, tocaTablero, vistaTablero } from './tablero.js';

export { duracion, enTexto, numero, FormulaError };

export const LIMITES = { datos: 40, calculos: 40, acciones: 40, cronos: 8, piezas: 90, pasos: 400, filas: MAX_LISTA, texto: 2000, estado: 120_000, json: 40_000 };
export const TONOS = ['normal', 'luz', 'ente', 'coral', 'suave', 'verde', 'azul', 'morado', 'rosa', 'amarillo'];
/** Colores que se piden por su nombre y aquí se llaman de otra manera. */
const OTROS_TONOS = { rojo: 'coral', naranja: 'amarillo', ambar: 'amarillo', ámbar: 'amarillo', dorado: 'amarillo', gris: 'suave', blanco: 'normal', negro: 'normal', lila: 'morado', violeta: 'morado', celeste: 'azul' };
const elTono = (t) => (typeof t === 'string' && t.includes(' ') ? elTono(t.trim().split(/\s+/)[0]) : TONOS.includes(t) ? t : Object.hasOwn(OTROS_TONOS, t) ? OTROS_TONOS[t] : 'normal');
/** En los datos los textos van tal cual; si llegan con comillas de fórmula ("'2027-02-14'"), sobran. */
const sinComillas = (v) => {
  if (typeof v === 'string') return /^'[^']*'$/.test(v) ? v.slice(1, -1) : v;
  if (Array.isArray(v)) return v.map(sinComillas);
  return esObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sinComillas(x)])) : v;
};
export const CUERPOS = ['pequeno', 'texto', 'emoji', 'balanza', 'montones', 'medidor', 'reloj', 'dado', 'orbe'];
const ID = /^[\p{L}_][\p{L}\p{N}_]{0,31}$/u;
const RESERVADOS = new Set(['y', 'o', 'no', 'and', 'or', 'not', 'si', 'verdadero', 'falso', 'nada', 'true', 'false', 'null', 'fila', 'indice', 'fuera', 'constructor', 'prototype', '__proto__']);
const DE_JS = new Set(['constructor', 'prototype', '__proto__']);
const esObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const copia = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
const corto = (v, n = 60) => {
  const s = typeof v === 'string' ? v : JSON.stringify(v) ?? '';
  return s.length > n ? `${s.slice(0, n - 1)}…` : s;
};

// ---------- qué lleva cada pieza ----------
// E = fórmula · T = texto con {fórmulas} · D = nombre de un dato · L = fórmula que da una lista · C = cronómetro
// P = pasos (o nombre de una acción) · X = texto fijo · N = número fijo · B = sí/no fijo · H = piezas hijas
const PIEZAS = {
  texto: { texto: 'T!', estilo: ['normal', 'titulo', 'grande', 'nota'], tono: 'E' },
  cifra: { valor: 'E!', etiqueta: 'T', detalle: 'T', tono: 'E' },
  boton: { texto: 'T!', haz: 'P!', estilo: ['normal', 'principal', 'suave', 'grande'], activo: 'E', tono: 'E' },
  contador: { dato: 'D!', etiqueta: 'T', min: 'E', max: 'E', paso: 'N', al_cambiar: 'P' },
  campo: { dato: 'D!', formato: ['texto', 'numero', 'fecha', 'hora', 'largo'], etiqueta: 'T', pista: 'X', al_cambiar: 'P' },
  opciones: { dato: 'D!', opciones: 'O!', etiqueta: 'T', varias: 'B', al_cambiar: 'P' },
  interruptor: { dato: 'D!', etiqueta: 'T!', al_cambiar: 'P' },
  deslizador: { dato: 'D!', min: 'E!', max: 'E!', paso: 'N', etiqueta: 'T', valor: 'T', al_cambiar: 'P' },
  lista: { de: 'L!', texto: 'T!', detalle: 'T', derecha: 'T', marca: 'X', tono: 'E', toca: 'P', quitar: 'B', al_quitar: 'P', vacia: 'T' },
  tabla: { de: 'L!', columnas: 'K!', toca: 'P', vacia: 'T' },
  formulario: { campos: 'F!', boton: 'T', al_enviar: 'P', en: 'X' },
  grafico: { forma: ['barras', 'linea', 'tarta'], de: 'L!', etiqueta: 'T', valor: 'E!', texto: 'T', tono: 'E' },
  progreso: { valor: 'E!', max: 'E!', etiqueta: 'T', tono: 'E' },
  crono: { crono: 'C!', etiqueta: 'T', botones: 'B' },
  // G = juego de tablero (sus reglas, en juegos/): la partida entera va en un dato de texto
  tablero: { juego: 'G!', dato: 'D!', jugadores: 'E!', nivel: 'E', al_cambiar: 'P' },
  rejilla: { de: 'L!', columnas: 'E', texto: 'T', tono: 'E', toca: 'P', activo: 'E' },
  fila: { piezas: 'H!' },
  grupo: { titulo: 'T', piezas: 'H!' },
  repite: { de: 'L!', piezas: 'H!', vacia: 'T' },
  pestanas: { pestanas: 'S!' },
  separador: {},
};
export const TIPOS_PIEZA = Object.keys(PIEZAS);
const PASOS = ['pon', 'anade', 'quita', 'vacia', 'si', 'cada', 'haz', 'di', 'celebra', 'suena', 'vibra', 'crono', 'avisa', 'no_avises', 'pregunta', 'copia', 'trae'];
const SONIDOS = ['toque', 'bien', 'mal', 'campana', 'fanfarria', 'tic'];
/** Lo que solo es aspecto: si una pieza no lo tiene, se deja pasar sin más. */
const ADORNOS = new Set(['tono', 'estilo', 'vacia']);
const DE_FILAS = new Set(['lista', 'tabla', 'rejilla', 'repite', 'grafico']);

/** Valor inicial de cada campo de un formulario según su tipo. */
const vacioDe = (c) => (c.tipo === 'numero' ? null : c.tipo === 'interruptor' ? false : '');

// ---------- compilar ----------
/**
 * Comprueba un invento y lo deja listo. Devuelve { ok, invento, errores } con errores que sirven para corregirlo.
 * Es tolerante con lo que no cambia el sentido (un número donde va una fórmula) y estricto con lo que lo rompería.
 */
export function compila(entrada) {
  const errores = [];
  const mal = (donde, mensaje) => errores.length < 25 && errores.push({ donde, mensaje });
  if (!esObj(entrada)) return { ok: false, invento: null, errores: [{ donde: 'invento', mensaje: 'Tiene que ser un objeto' }] };
  let json;
  try {
    json = JSON.stringify(entrada);
  } catch {
    json = '';
  }
  if (!json || json.length > LIMITES.json) return { ok: false, invento: null, errores: [{ donde: 'invento', mensaje: `Demasiado grande (máximo ${LIMITES.json} caracteres)` }] };
  const e = JSON.parse(json);
  const inv = {
    v: 1,
    nombre: String(e.nombre ?? '').trim().slice(0, 40),
    icono: String(e.icono ?? '').trim().slice(0, 16),
    resumen: String(e.resumen ?? '').trim().slice(0, 200),
    datos: esObj(e.datos) ? sinComillas(e.datos) : {},
    calculos: esObj(e.calculos) ? e.calculos : {},
    cronos: {},
    acciones: {},
    cuerpo: null,
    pantalla: [],
  };
  if (!inv.nombre) mal('nombre', 'Falta el nombre');

  // --- nombres ---
  const usados = new Map();
  const nombra = (id, que) => {
    // las acciones solo se nombran entre comillas: ahí no estorba ninguna palabra
    if (!ID.test(id) || (que === 'acciones' ? DE_JS : RESERVADOS).has(id)) return mal(`${que}.${id}`, 'Nombre no válido: solo letras, números y _, sin palabras reservadas (y, o, no, si, fila, indice, fuera, verdadero, falso, nada)');
    if (que !== 'acciones') {
      if (usados.has(id)) return mal(`${que}.${id}`, `Ya hay ${usados.get(id)}.${id}: usa otro nombre`);
      usados.set(id, que);
    }
  };
  const tope = (o, n, que) => Object.keys(o).length > n && mal(que, `Demasiados: máximo ${n}`);
  tope(inv.datos, LIMITES.datos, 'datos');
  tope(inv.calculos, LIMITES.calculos, 'calculos');
  for (const k of Object.keys(inv.datos)) nombra(k, 'datos');
  for (const k of Object.keys(inv.calculos)) nombra(k, 'calculos');
  const cronos = esObj(e.cronos) ? e.cronos : {};
  tope(cronos, LIMITES.cronos, 'cronos');
  for (const k of Object.keys(cronos)) nombra(k, 'cronos');
  const acciones = esObj(e.acciones) ? e.acciones : {};
  tope(acciones, LIMITES.acciones, 'acciones');
  for (const k of Object.keys(acciones)) nombra(k, 'acciones');

  // todos los campos que puede tener una fila: los de los datos, los que añaden las acciones y los de los formularios
  const campos = new Set();
  const mira = (v, dentro) => {
    if (Array.isArray(v)) v.forEach((x) => mira(x, true));
    else if (esObj(v)) for (const [k, x] of Object.entries(v)) {
      if (dentro) campos.add(k);
      mira(x, true);
    }
  };
  for (const v of Object.values(inv.datos)) mira(v, false);
  for (const v of Object.values(inv.datos)) if (esObj(v)) Object.keys(v).forEach((k) => campos.add(k));
  const buscaCampos = (v) => {
    if (Array.isArray(v)) return v.forEach(buscaCampos);
    if (!esObj(v)) return;
    if (typeof v.anade === 'string' && esObj(v.fila)) Object.keys(v.fila).forEach((k) => campos.add(k));
    if (typeof v.pon === 'string' && typeof v.campo === 'string') campos.add(v.campo);
    if (v.tipo === 'formulario' && Array.isArray(v.campos)) v.campos.forEach((c) => c?.id && campos.add(String(c.id)));
    if (v.tipo === 'lista' && typeof v.marca === 'string') campos.add(v.marca);
    Object.values(v).forEach(buscaCampos);
  };
  buscaCampos([e.acciones, e.pantalla, e.cronos]);

  // --- fórmulas ---
  /** `en`: { filas: bool (se ve una fila), extra: nombres de más, azar: bool } */
  const nombres = (ast, donde, en) => {
    const visita = (n, dentro) => {
      if (n.k === 'id') {
        const id = n.v;
        if (usados.has(id)) {
          if (usados.get(id) === 'cronos') mal(donde, `«${id}» es un cronómetro: usa quedan(${id}), lleva(${id}) o en_marcha(${id})`);
          return;
        }
        if (en.extra?.has(id)) return;
        if (dentro && (id === 'fila' || id === 'indice' || id === 'fuera' || campos.has(id))) return;
        mal(donde, !dentro && (campos.has(id) || id === 'fila' || id === 'indice') ? `«${id}» solo se ve dentro de una fila${/^acciones/.test(donde) ? ', y esta acción no se llama desde ninguna: ponla en el «toca» de una lista o en un botón dentro de «repite», o quítala' : ''}` : `No existe «${id}». Si es un texto, va entre comillas simples: '${id}'`);
        return;
      }
      if (n.k === 'fn') {
        const d = FUNCIONES[n.f];
        if (d.azar && !en.azar) mal(donde, `«${n.f}» solo se puede usar en una acción: guarda el resultado en un dato`);
        if (d.crono) {
          const a = n.args[0];
          if ((a.k !== 'id' && a.k !== 'lit') || usados.get(String(a.v)) !== 'cronos') mal(donde, `«${n.f}» necesita el nombre de un cronómetro`);
          return;
        }
        n.args.forEach((a, i) => visita(a, dentro || (!!d.filas && i > 0)));
        return;
      }
      for (const v of Object.values(n)) {
        if (Array.isArray(v)) v.forEach((x) => x?.k && visita(x, dentro));
        else if (v?.k) visita(v, dentro);
      }
    };
    visita(ast, !!en.filas);
  };
  const formula = (v, donde, en = {}) => {
    // [1, 2] u objetos literales: valen tal cual
    if (Array.isArray(v)) v = `[${v.map((x) => (typeof x === 'string' ? `'${x.replace(/[\\']/g, '\\$&')}'` : JSON.stringify(x))).join(', ')}]`;
    try {
      const ast = analiza(v);
      nombres(ast, donde, en);
      return typeof v === 'string' ? v : v === null ? 'nada' : String(v);
    } catch (err) {
      mal(donde, err instanceof FormulaError ? err.message : 'Fórmula no válida');
      return '0';
    }
  };
  /** Un texto que en realidad es una fórmula sin llaves («dias > 0 ? 'Faltan' : 'Ya'») o que trae comillas de fórmula. */
  const conLlaves = (t) => {
    if (/^\s*'[^'{}]*'\s*$/.test(t)) return t.trim().slice(1, -1);
    // el nombre de un cálculo, tal cual («estado_total»): nadie quiere leer eso
    if (/^\s*\p{L}[\p{L}\p{N}]*_[\p{L}\p{N}_]*\s*$/u.test(t) && usados.has(t.trim())) return `{${t.trim()}}`;
    if (t.includes('{') || !/[(?]/.test(t)) return t;
    try {
      const ast = analiza(t);
      let hace = ast.k !== 'id' && ast.k !== 'lit';
      let conoce = false;
      recorre(ast, (n) => {
        if (n.k !== 'id') return;
        if (usados.has(n.v) || campos.has(n.v) || n.v === 'fila') conoce = true;
        else if (n.v !== 'indice' && n.v !== 'fuera') hace = false;
      });
      return hace && conoce ? `{${t}}` : t;
    } catch {
      return t; // un texto corriente
    }
  };
  const plantilla = (v, donde, en = {}) => {
    if (typeof v !== 'string' && typeof v !== 'number') return mal(donde, 'Tiene que ser un texto'), '';
    const t = conLlaves(String(v).slice(0, LIMITES.texto));
    try {
      for (const p of analizaTexto(t)) if (typeof p !== 'string') nombres(p, donde, en);
    } catch (err) {
      mal(donde, err instanceof FormulaError ? err.message : 'Texto no válido');
      return '';
    }
    return t;
  };

  // --- cálculos, en el orden en que dependen unos de otros ---
  for (const [k, v] of Object.entries(inv.calculos)) inv.calculos[k] = formula(v, `calculos.${k}`);
  {
    const visto = new Map();
    const orden = [];
    const visita = (k, camino) => {
      if (visto.get(k) === 2) return;
      if (visto.get(k) === 1) return mal(`calculos.${k}`, `Se necesita a sí mismo (${[...camino, k].join(' → ')})`);
      visto.set(k, 1);
      try {
        recorre(analiza(inv.calculos[k]), (n) => n.k === 'id' && Object.hasOwn(inv.calculos, n.v) && visita(n.v, [...camino, k]));
      } catch {
        /* ya apuntado */
      }
      visto.set(k, 2);
      orden.push(k);
    };
    Object.keys(inv.calculos).forEach((k) => visita(k, []));
    inv.calculos = Object.fromEntries(orden.map((k) => [k, inv.calculos[k]]));
  }

  // --- pasos ---
  let nPasos = 0;
  const pasos = (v, donde, en, hondo = 0) => {
    if (v === '' || v === '[]' || (['nada', 'ninguna', 'ninguno'].includes(v) && !Object.hasOwn(acciones, v))) return [];
    // los pasos metidos en un texto
    if (typeof v === 'string' && v.startsWith('[{')) {
      try {
        v = JSON.parse(v);
      } catch {
        /* se dirá que esa acción no existe */
      }
    }
    if (typeof v === 'string') {
      if (!Object.hasOwn(acciones, v)) mal(donde, `No existe la acción «${v}»`);
      return [{ haz: v }];
    }
    const arr = Array.isArray(v) ? v : esObj(v) ? [v] : null;
    if (!arr) return mal(donde, 'Tiene que ser una lista de pasos o el nombre de una acción'), [];
    if (hondo > 8) return mal(donde, 'Demasiados pasos unos dentro de otros'), [];
    return arr.map((p, i) => paso(p, `${donde}[${i}]`, en, hondo)).filter(Boolean);
  };
  const datoDe = (id, donde, quiere) => {
    if (usados.get(id) !== 'datos') return mal(donde, usados.has(id) ? `«${id}» es ${usados.get(id) === 'calculos' ? 'un cálculo' : 'un cronómetro'}: no se puede cambiar` : `No existe el dato «${id}»`);
    if (quiere === 'lista' && !Array.isArray(inv.datos[id])) mal(donde, `«${id}» no es una lista`);
  };
  const paso = (p, donde, en, hondo) => {
    if (++nPasos > LIMITES.pasos) return void (nPasos === LIMITES.pasos + 1 && mal(donde, `Demasiados pasos: máximo ${LIMITES.pasos}`));
    if (typeof p === 'string') return Object.hasOwn(acciones, p) ? { haz: p } : void mal(donde, `No existe la acción «${p}»`);
    if (!esObj(p)) return void mal(donde, 'Cada paso es un objeto');
    // «si» lleva «haz» dentro: se mira primero
    const tipo = ['si', 'cada', ...PASOS].find((k) => Object.hasOwn(p, k));
    const conAzar = { ...en, azar: true };
    const F = (v, d) => formula(v, `${donde}.${d}`, conAzar);
    switch (tipo) {
      case 'pon': {
        datoDe(p.pon, `${donde}.pon`);
        if (!Object.hasOwn(p, 'valor')) return void mal(donde, 'Falta «valor»');
        const o = { pon: String(p.pon) };
        if (p.fila !== undefined) {
          datoDe(p.pon, `${donde}.pon`, 'lista');
          o.fila = F(p.fila, 'fila');
        }
        if (p.campo !== undefined) {
          if (!ID.test(String(p.campo))) mal(`${donde}.campo`, 'Nombre de campo no válido');
          else if (o.fila === undefined && !esObj(inv.datos[p.pon])) mal(`${donde}.campo`, `Para cambiar un campo de «${p.pon}» hace falta «fila» (la posición, desde 0)`);
          o.campo = String(p.campo);
        }
        o.valor = F(p.valor, 'valor');
        return o;
      }
      case 'anade': {
        datoDe(p.anade, `${donde}.anade`, 'lista');
        const o = { anade: String(p.anade), al_principio: p.al_principio === true };
        if (esObj(p.fila)) {
          o.fila = {};
          for (const [k, v] of Object.entries(p.fila)) {
            if (!ID.test(k) || RESERVADOS.has(k)) mal(`${donde}.fila.${k}`, 'Nombre de campo no válido');
            else o.fila[k] = F(v, `fila.${k}`);
          }
        } else if (p.valor !== undefined) o.valor = F(p.valor, 'valor');
        else return void mal(donde, 'Falta «fila» (con sus campos) o «valor»');
        return o;
      }
      case 'quita':
        datoDe(p.quita, `${donde}.quita`, 'lista');
        if (p.fila === undefined && p.donde === undefined) return void mal(donde, 'Falta «fila» (la posición, desde 0) o «donde» (una condición)');
        return p.donde !== undefined ? { quita: String(p.quita), donde: formula(p.donde, `${donde}.donde`, { ...conAzar, filas: true }) } : { quita: String(p.quita), fila: F(p.fila, 'fila') };
      case 'vacia':
        datoDe(p.vacia, `${donde}.vacia`);
        return { vacia: String(p.vacia) };
      case 'si':
        if (p.haz === undefined && p.sino === undefined) return void mal(donde, 'Falta «haz»');
        return { si: F(p.si, 'si'), haz: p.haz === undefined ? [] : pasos(p.haz, `${donde}.haz`, en, hondo + 1), sino: p.sino === undefined ? [] : pasos(p.sino, `${donde}.sino`, en, hondo + 1) };
      case 'cada':
        if (p.haz === undefined) return void mal(donde, 'Falta «haz»');
        return { cada: F(p.cada, 'cada'), haz: pasos(p.haz, `${donde}.haz`, { ...en, filas: true }, hondo + 1) };
      case 'haz':
        if (!Object.hasOwn(acciones, String(p.haz))) return void mal(donde, `No existe la acción «${corto(p.haz)}»`);
        return { haz: String(p.haz) };
      case 'di':
      case 'pregunta':
      case 'copia':
        return { [tipo]: plantilla(p[tipo], `${donde}.${tipo}`, conAzar) };
      case 'celebra':
      case 'vibra':
        return { [tipo]: true };
      case 'suena':
        return { suena: SONIDOS.includes(p.suena) ? p.suena : 'toque' };
      case 'crono':
        if (usados.get(p.crono) !== 'cronos') return void mal(donde, `No existe el cronómetro «${corto(p.crono)}»`);
        if (!['empieza', 'para', 'reinicia', 'alterna'].includes(p.orden)) return void mal(donde, '«orden» tiene que ser empieza, para, reinicia o alterna');
        return { crono: String(p.crono), orden: p.orden };
      case 'avisa':
        if (p.minutos === undefined) return void mal(donde, 'Falta «minutos»: dentro de cuánto avisa');
        return { avisa: plantilla(p.avisa, `${donde}.avisa`, conAzar), minutos: F(p.minutos, 'minutos'), ...(p.cada_dia === true && { cada_dia: true }) };
      case 'no_avises':
        return { no_avises: typeof p.no_avises === 'string' ? plantilla(p.no_avises, `${donde}.no_avises`, conAzar) : true };
      case 'trae':
        datoDe(p.trae, `${donde}.trae`, 'lista');
        if (typeof p.banco !== 'string') return void mal(donde, 'Falta «banco»: de cuál se trae');
        if (p.luego !== undefined && !Object.hasOwn(acciones, p.luego)) mal(`${donde}.luego`, `No existe la acción «${corto(p.luego)}»`);
        return { trae: String(p.trae), banco: p.banco, cuantas: F(p.cuantas ?? 60, 'cuantas'), temas: F(p.temas ?? '[]', 'temas'), luego: p.luego === undefined ? '' : String(p.luego) };
      default:
        return void mal(donde, `Paso desconocido (${corto(Object.keys(p).join(', '))}). Valen: ${PASOS.join(', ')}`);
    }
  };
  // acciones que se llaman desde una fila (o con «valor»): ven lo que se ve allí
  const desdeFila = new Set();
  const conExtra = new Set(['valor']);
  {
    const marca = (v, filas) => {
      if (typeof v === 'string') {
        if (!filas || desdeFila.has(v) || !Object.hasOwn(acciones, v)) return;
        desdeFila.add(v);
        return pasosDe(acciones[v], true);
      }
      pasosDe(v, filas);
    };
    const pasosDe = (v, filas) => (Array.isArray(v) ? v : [v]).forEach((p) => {
      if (typeof p === 'string') return marca(p, filas);
      if (!esObj(p)) return;
      if (p.haz !== undefined) marca(p.haz, filas || p.cada !== undefined);
      if (p.sino !== undefined) marca(p.sino, filas);
    });
    const piezasDe = (v, filas) => Array.isArray(v) && v.forEach((p) => {
      if (!esObj(p)) return;
      const f2 = filas || DE_FILAS.has(p.tipo);
      for (const k of ['toca', 'al_quitar', 'haz', 'al_cambiar', 'al_enviar']) if (p[k] !== undefined) marca(p[k], f2 || k === 'al_cambiar' || k === 'al_enviar');
      if (p.tipo === 'formulario' && Array.isArray(p.campos)) p.campos.forEach((c) => c?.id && conExtra.add(String(c.id)));
      piezasDe(p.piezas, f2);
      if (Array.isArray(p.pestanas)) p.pestanas.forEach((s) => piezasDe(s?.piezas, filas));
    });
    piezasDe(e.pantalla, false);
    for (const v of Object.values(acciones)) pasosDe(v, false);
    for (const c2 of Object.values(cronos)) if (c2?.al_terminar !== undefined) marca(c2.al_terminar, false);
  }
  for (const [k, v] of Object.entries(acciones)) inv.acciones[k] = pasos(v, `acciones.${k}`, desdeFila.has(k) ? { filas: true, extra: conExtra } : {});
  // una acción que se llama a sí misma no acabaría nunca
  {
    const llama = (ps) => ps.flatMap((p) => [...(typeof p.haz === 'string' ? [p.haz] : Array.isArray(p.haz) ? llama(p.haz) : []), ...(p.sino ? llama(p.sino) : [])]);
    const estado = new Map();
    const visita = (k, camino) => {
      if (estado.get(k) === 2 || !Object.hasOwn(inv.acciones, k)) return;
      if (estado.get(k) === 1) return mal(`acciones.${k}`, `Se llama a sí misma (${[...camino, k].join(' → ')})`);
      estado.set(k, 1);
      llama(inv.acciones[k]).forEach((x) => visita(x, [...camino, k]));
      estado.set(k, 2);
    };
    Object.keys(inv.acciones).forEach((k) => visita(k, []));
  }

  // --- cronómetros ---
  for (const [k, c] of Object.entries(cronos)) {
    if (!esObj(c)) {
      mal(`cronos.${k}`, 'Tiene que ser un objeto');
      continue;
    }
    inv.cronos[k] = {
      // sin segundos: cuenta hacia arriba
      segundos: c.segundos === undefined || c.segundos === null ? null : formula(c.segundos, `cronos.${k}.segundos`),
      repite: c.repite === true,
      al_terminar: c.al_terminar === undefined ? [] : pasos(c.al_terminar, `cronos.${k}.al_terminar`, {}),
    };
  }

  // --- pantalla ---
  let nPiezas = 0;
  /** La lista de los datos que enseña una fórmula, si son sus mismas filas (entera, filtrada, ordenada…). */
  const directa = (v, hondo = 0) => {
    try {
      let n = typeof v === 'string' ? analiza(v) : v;
      while (n?.k === 'fn' && ['filtra', 'ordena', 'invierte', 'primeros', 'ultimos'].includes(n.f)) n = n.args[0];
      if (n?.k !== 'id' || hondo > 8) return null;
      if (usados.get(n.v) === 'datos') return Array.isArray(inv.datos[n.v]) ? n.v : null;
      return usados.get(n.v) === 'calculos' ? directa(inv.calculos[n.v], hondo + 1) : null;
    } catch {
      return null;
    }
  };
  /** ¿Se apunta en esa lista sin llevar a la vez otra cuenta aparte (que al quitar se quedaría mal)? */
  const crece = (lista_) => {
    if (!lista_) return false;
    let si = false;
    let aparte = false;
    const mira_ = (v) => {
      if (Array.isArray(v)) {
        if (v.some((x) => esObj(x) && x.anade === lista_)) v.some((x) => esObj(x) && typeof x.pon === 'string' && !Array.isArray(inv.datos[x.pon]) && /[-+]/.test(String(x.valor))) ? (aparte = true) : (si = true);
        return v.forEach(mira_);
      }
      if (!esObj(v)) return;
      if (v.tipo === 'formulario' && v.en === lista_) si = true;
      Object.values(v).forEach(mira_);
    };
    mira_([e.pantalla, Object.values(acciones)]);
    return si && !aparte;
  };
  /** ¿Esos pasos hacen eso («anade», «vacia») con esa lista, aunque sea a través de otra acción? */
  const hacenEn = (v, lista_, que = 'anade', vistas = new Set()) => {
    if (Array.isArray(v)) return v.some((x) => hacenEn(x, lista_, que, vistas));
    if (typeof v === 'string') return Object.hasOwn(acciones, v) && !vistas.has(v) && hacenEn(acciones[v], lista_, que, vistas.add(v));
    return esObj(v) && (v[que] === lista_ || hacenEn(v.haz, lista_, que, vistas) || hacenEn(v.sino, lista_, que, vistas));
  };
  const piezas = (v, donde, en, hondo = 0) => {
    if (!Array.isArray(v)) return mal(donde, 'Tiene que ser una lista de piezas'), [];
    if (hondo > 6) return mal(donde, 'Demasiadas piezas unas dentro de otras'), [];
    return v.map((p, i) => pieza(p, `${donde}[${i}]`, en, hondo)).filter(Boolean);
  };
  const pieza = (p, donde, en, hondo) => {
    if (++nPiezas > LIMITES.piezas) return void (nPiezas === LIMITES.piezas + 1 && mal(donde, `Demasiadas piezas: máximo ${LIMITES.piezas}`));
    if (!esObj(p)) return void mal(donde, 'Cada pieza es un objeto con «tipo»');
    if (p.tipo === 'formulario') {
      // «al_enviar»: 'gastos', con el nombre de la lista, es querer guardarlo ahí
      if (typeof p.al_enviar === 'string' && !Object.hasOwn(acciones, p.al_enviar) && Array.isArray(inv.datos[p.al_enviar])) p = { ...p, en: p.en ?? p.al_enviar, al_enviar: undefined };
      // con la lista puesta, un nombre de acción que no existe sobra
      if (p.en && typeof p.al_enviar === 'string' && !Object.hasOwn(acciones, p.al_enviar)) p = { ...p, al_enviar: undefined };
      // si lo que se hace al enviar ya lo añade a la misma lista, «en» lo apuntaría dos veces
      // guardar y vaciar esa lista a la vez sería perder lo que se acaba de apuntar
      if (p.en && p.al_enviar && hacenEn(p.al_enviar, p.en, 'vacia')) p = { ...p, al_enviar: undefined };
      if (p.en && p.al_enviar && hacenEn(p.al_enviar, p.en)) p = { ...p, en: undefined };
    }
    // lo que se apunta se tiene que poder quitar, aunque se les haya olvidado ponerlo
    if (p.tipo === 'lista' && p.quitar === undefined && p.al_quitar === undefined && crece(directa(p.de))) p = { ...p, quitar: true };
    if (['nota', 'titulo', 'grande'].includes(p.tipo)) p = { ...p, tipo: 'texto', estilo: p.tipo };
    const def = Object.hasOwn(PIEZAS, p.tipo) ? PIEZAS[p.tipo] : null;
    if (!def) return void mal(donde, `Pieza desconocida «${corto(p.tipo)}». Valen: ${TIPOS_PIEZA.join(', ')}`);
    const o = { tipo: p.tipo };
    // lo que se escribe para cada fila ve sus campos
    const enFila = DE_FILAS.has(p.tipo) ? { ...en, filas: true } : en;
    if (p.si !== undefined) o.si = formula(p.si, `${donde}.si`, en);
    for (const k of Object.keys(p)) if (k !== 'tipo' && k !== 'si' && !Object.hasOwn(def, k) && !ADORNOS.has(k)) mal(`${donde}.${k}`, `«${p.tipo}» no tiene «${k}». Tiene: ${Object.keys(def).join(', ') || 'nada más'}`);
    for (const [k, clase] of Object.entries(def)) {
      const v = p[k];
      const d = `${donde}.${k}`;
      const falta = typeof clase === 'string' && clase.endsWith('!');
      if (v === undefined || v === null) {
        if (falta) mal(donde, `A «${p.tipo}» le falta «${k}»`);
        else if (Array.isArray(clase)) o[k] = clase[0];
        continue;
      }
      if (Array.isArray(clase)) {
        if (!clase.includes(v)) mal(d, `Tiene que ser uno de: ${clase.join(', ')}`);
        o[k] = clase.includes(v) ? v : clase[0];
        continue;
      }
      switch (clase[0]) {
        case 'E':
          // un tono suelto («coral») es un tono, no un dato
          o[k] = k === 'tono' && typeof v === 'string' && /^[a-zá-ú]+( [a-zá-ú]+)*$/.test(v) && !usados.has(v) && !campos.has(v) ? `'${elTono(v)}'` : formula(v, d, k === 'columnas' ? en : enFila);
          break;
        case 'T':
          o[k] = plantilla(v, d, k === 'vacia' ? en : enFila);
          break;
        case 'X':
          o[k] = String(v).slice(0, 80);
          if (k === 'marca' && !ID.test(o[k])) mal(d, 'Es el nombre del campo que guarda si está marcada');
          if (k === 'en') datoDe(o[k], d, 'lista');
          break;
        case 'N':
          if (!(Number(v) > 0)) mal(d, 'Tiene que ser un número mayor que 0');
          o[k] = Number(v) || 1;
          break;
        case 'B':
          o[k] = v === true;
          break;
        case 'D':
          // dentro de una lista, `dato` puede ser un campo de la fila: «fila.puntos»
          if (typeof v === 'string' && /^fila\.[\p{L}_][\p{L}\p{N}_]*$/u.test(v)) {
            if (!en.origen) mal(d, '«fila.…» solo vale dentro de «repite» sobre una lista de los datos');
            o[k] = v;
          } else {
            datoDe(v, d);
            o[k] = String(v);
          }
          break;
        case 'L':
          o[k] = formula(v, d, en);
          break;
        case 'C':
          if (usados.get(v) !== 'cronos') mal(d, `No existe el cronómetro «${corto(v)}»`);
          o[k] = String(v);
          break;
        case 'P':
          o[k] = pasos(v, d, { ...enFila, extra: new Set([...(en.extra ?? []), 'valor', ...(p.tipo === 'formulario' && Array.isArray(p.campos) ? p.campos.map((c) => String(c?.id)) : [])]) });
          break;
        case 'O':
          o[k] = opciones(v, d, en);
          break;
        case 'G':
          if (!Object.hasOwn(JUEGOS, v)) mal(d, `Tiene que ser uno de: ${Object.keys(JUEGOS).join(', ')}`);
          o[k] = String(v);
          break;
        case 'K':
          if (!Array.isArray(v) || !v.length || v.length > 6) mal(d, 'De 1 a 6 columnas');
          else o[k] = v.map((c, i) => ({ titulo: String(c?.titulo ?? '').slice(0, 30), texto: plantilla(c?.texto ?? '', `${d}[${i}].texto`, enFila) }));
          break;
        case 'F':
          if (!Array.isArray(v) || !v.length || v.length > 8) mal(d, 'De 1 a 8 campos');
          else o[k] = v.map((c, i) => campoForm(c, `${d}[${i}]`, en, i)).filter(Boolean);
          break;
        case 'S':
          if (!Array.isArray(v) || !v.length || v.length > 5) mal(d, 'De 1 a 5 pestañas');
          else o[k] = v.map((s, i) => ({ titulo: String(s?.titulo ?? `${i + 1}`).slice(0, 20), piezas: piezas(s?.piezas, `${d}[${i}].piezas`, en, hondo + 1) }));
          break;
        case 'H': {
          // «repite» sobre un dato: las piezas de dentro pueden cambiar los campos de su fila
          const origen = p.tipo === 'repite' && sale(p.de);
          o[k] = piezas(v, d, p.tipo === 'repite' ? { ...enFila, origen: origen || undefined } : en, hondo + 1);
          break;
        }
      }
    }
    if (p.tipo === 'lista' && (o.quitar || o.marca) && !sale(p.de)) mal(donde, '«quitar» y «marca» necesitan que «de» salga de una lista de los datos (entera, filtrada u ordenada)');
    if (p.tipo === 'tablero' && typeof inv.datos[o.dato] !== 'string') mal(`${donde}.dato`, 'La partida se guarda en un dato de texto que empieza vacío');
    if (p.tipo === 'formulario' && !o.al_enviar && !o.en) mal(donde, 'Falta «en» (la lista donde se guarda) o «al_enviar» (qué se hace)');
    return o;
  };
  /** ¿Sale esta fórmula, directamente o a través de cálculos, de una lista de los datos? */
  const sale = (v, vistos = new Set()) => {
    let si = false;
    try {
      recorre(analiza(v), (n) => {
        if (n.k !== 'id' || vistos.has(n.v)) return;
        vistos.add(n.v);
        if (usados.get(n.v) === 'datos') si ||= Array.isArray(inv.datos[n.v]);
        else if (usados.get(n.v) === 'calculos') si ||= sale(inv.calculos[n.v], vistos);
      });
    } catch {
      /* ya apuntado */
    }
    return si;
  };
  const opciones = (v, d, en) => {
    // lista fija de textos o de { texto, valor }, o una fórmula que da una lista
    if (typeof v === 'string') return formula(v, d, en);
    if (!Array.isArray(v) || !v.length || v.length > 40) return mal(d, 'De 1 a 40 opciones, o una fórmula que dé una lista'), [];
    return v.map((x) => (esObj(x) ? { texto: String(x.texto ?? x.valor ?? ''), valor: x.valor === undefined ? String(x.texto ?? '') : copia(x.valor) } : { texto: String(x), valor: x }));
  };
  const campoForm = (c, d, en, i) => {
    if (!esObj(c) || !ID.test(String(c.id ?? '')) || RESERVADOS.has(c.id)) return void mal(d, 'Cada campo necesita un «id» válido');
    const tipo = c.tipo ?? 'texto';
    if (!['texto', 'numero', 'fecha', 'hora', 'largo', 'opciones', 'interruptor'].includes(tipo)) return void mal(`${d}.tipo`, 'Vale texto, numero, fecha, hora, largo, opciones o interruptor');
    if (tipo === 'opciones' && c.opciones === undefined) return void mal(d, 'Faltan «opciones»');
    return {
      id: c.id,
      tipo,
      etiqueta: String(c.etiqueta ?? c.id).slice(0, 40),
      pista: String(c.pista ?? '').slice(0, 60),
      // si no se dice, un texto que no es el primero (una nota, un teléfono) se puede dejar vacío
      obligatorio: tipo !== 'interruptor' && (c.obligatorio ?? (i === 0 || !['texto', 'largo'].includes(tipo))) !== false,
      ...(tipo === 'opciones' && { opciones: opciones(c.opciones, `${d}.opciones`, en) }),
      ...(c.inicial !== undefined && { inicial: formula(c.inicial, `${d}.inicial`, en) }),
    };
  };
  if (!Array.isArray(e.pantalla) || !e.pantalla.length) mal('pantalla', 'Falta la pantalla: una lista de piezas');
  else inv.pantalla = piezas(e.pantalla, 'pantalla', {});

  // --- cuerpo: qué forma toma el ente ---
  const c = esObj(e.cuerpo) ? e.cuerpo : { forma: 'pequeno' };
  const forma = CUERPOS.includes(c.forma) ? c.forma : (mal('cuerpo.forma', `Tiene que ser uno de: ${CUERPOS.join(', ')}`), 'pequeno');
  const necesita = { texto: ['texto'], emoji: ['emoji'], balanza: ['izquierda', 'derecha'], montones: ['de', 'valor'], medidor: ['valor', 'max'], reloj: ['crono'], dado: ['valor'] }[forma] ?? [];
  inv.cuerpo = { forma };
  for (const k of necesita) if (c[k] === undefined) mal('cuerpo', `A «${forma}» le falta «${k}»`);
  for (const k of ['izquierda', 'derecha', 'valor', 'max', 'de']) if (c[k] !== undefined) inv.cuerpo[k] = formula(c[k], `cuerpo.${k}`, { filas: k === 'valor' && forma === 'montones' });
  for (const k of ['texto', 'emoji', 'nombre_izquierda', 'nombre_derecha', 'texto_izquierda', 'texto_derecha', 'etiqueta']) if (c[k] !== undefined) inv.cuerpo[k] = plantilla(c[k], `cuerpo.${k}`, { filas: forma === 'montones' });
  if (c.crono !== undefined) {
    if (usados.get(c.crono) !== 'cronos') mal('cuerpo.crono', `No existe el cronómetro «${corto(c.crono)}»`);
    inv.cuerpo.crono = String(c.crono);
  }
  return { ok: !errores.length, invento: errores.length ? null : inv, errores };
}

// ---------- estado ----------
/** El estado con el que se entrega una herramienta: el inicial y, si tiene la acción `al_estrenar`, con ella ya hecha. */
export function estrena(inv, opciones = {}) {
  const estado = estadoInicial(inv);
  if (!inv.acciones.al_estrenar) return estado;
  const r = ejecuta(inv, estado, 'al_estrenar', opciones);
  return r.ok ? r.estado : estado;
}
/** { datos, cronos: { id: { desde: ms | 0, lleva: seg acumulados, total: seg | null } } } */
export function estadoInicial(inv) {
  return { datos: copia(inv.datos), cronos: Object.fromEntries(Object.keys(inv.cronos).map((k) => [k, { desde: 0, lleva: 0, total: null }])) };
}

/** Un límite que se pueda usar: nada, si la fórmula no da un número. */
const finito = (v) => {
  const n = v === null || v === undefined || v === '' ? NaN : numero(v);
  return Number.isFinite(n) ? n : null;
};

/** De 0 a 1 sin llegar, con el azar bueno del aparato: hay herramientas que inventan contraseñas. */
const azarBueno = () => {
  const [a, b] = globalThis.crypto.getRandomValues(new Uint32Array(2));
  return (a * 2 ** 21 + (b >>> 11)) / 2 ** 53;
};

const entorno = (o = {}) => ({ ahora: o.ahora ?? Date.now(), zona: o.zona, azar: o.azar ?? azarBueno, pierde: o.pierde });

/** Lo que ven las fórmulas: datos, cálculos (cada uno se calcula una vez) y cronómetros. */
function contexto(inv, estado, ent, { azar = false, extra } = {}) {
  const hechos = new Map();
  const ctx = {
    ahora: ent.ahora,
    zona: ent.zona,
    azar: azar ? ent.azar : undefined,
    gasto: { n: 0 },
    pierde: ent.pierde, // para el ensayo: nombres que se usan en una fila que no los tiene
    busca(id) {
      if (extra && Object.hasOwn(extra, id)) return extra[id];
      if (Object.hasOwn(estado.datos, id)) return estado.datos[id];
      if (!Object.hasOwn(inv.calculos, id)) return undefined;
      if (!hechos.has(id)) {
        hechos.set(id, null);
        hechos.set(id, evalua(analiza(inv.calculos[id]), ctx));
      }
      return hechos.get(id);
    },
    crono(id, fn) {
      const c = actualDe(id);
      if (!c) return 0;
      if (fn === 'en_marcha') return !!c.desde;
      const lleva = c.lleva + (c.desde ? Math.max(0, ent.ahora - c.desde) / 1000 : 0);
      if (fn === 'lleva') return Math.round(lleva * 100) / 100;
      return Math.max(0, Math.round((totalDe(id) - lleva) * 100) / 100);
    },
    olvida: () => hechos.clear(),
  };
  const deFormula = (id) => {
    const s = inv.cronos[id]?.segundos;
    return s === null || s === undefined ? 0 : Math.max(0, numero(evalua(analiza(s), ctx)) || 0);
  };
  // una cuenta atrás terminada a la que después le cambian la duración vuelve a estar a punto
  const actualDe = (id) => {
    const c = estado.cronos[id];
    return c && !c.desde && c.total !== null && c.lleva >= c.total && deFormula(id) !== c.total ? { desde: 0, lleva: 0, total: null } : c;
  };
  // en marcha manda lo que duraba al empezar; parado y a cero, lo que diga ahora la fórmula
  const totalDe = (id) => actualDe(id).total ?? deFormula(id);
  ctx.totalDe = totalDe;
  return ctx;
}

const MINIMO = 0.1; // segundos: una cuenta atrás más corta no se nota, y si se repite no deja hacer otra cosa
const guardable = (v, hondo = 0) => {
  if (v === undefined || hondo > 6) return null;
  if (typeof v === 'number') return Number.isFinite(v) ? v || 0 : null; // tampoco -0
  if (typeof v === 'string') return v.slice(0, LIMITES.texto);
  if (Array.isArray(v)) return v.slice(0, LIMITES.filas).map((x) => guardable(x, hondo + 1));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).filter(([k]) => k !== '__proto__').slice(0, 30).map(([k, x]) => [k, guardable(x, hondo + 1)]));
  return v;
};

/**
 * Hace una lista de pasos (o una acción por su nombre). No cambia el estado que recibe: o sale todo o no sale nada.
 * Devuelve { ok, estado, efectos, error? }. Efectos: { tipo: 'di'|'celebra'|'suena'|'vibra'|'avisa'|'pregunta'|'copia'|'trae'|'crono', … }.
 */
export function ejecuta(inv, estado, que, opciones = {}) {
  const ent = entorno(opciones);
  const nuevo = copia(estado);
  // «fila» puede ser una fila de antes de copiar: cada una sabe cuál es la suya ahora (dos filas iguales no se confunden)
  const viva = new WeakMap();
  const hermana = (a, b) => {
    if (a !== null && typeof a === 'object' && b !== null && typeof b === 'object') viva.set(a, b);
  };
  for (const [k, v] of Object.entries(estado.datos)) if (Array.isArray(v)) v.forEach((x, i) => hermana(x, nuevo.datos[k][i]));
  const posicion = (xs, v) => {
    if (!Array.isArray(xs) || v === null || v === '' || typeof v === 'boolean') return -1;
    let i;
    if (typeof v === 'object') {
      let x = v;
      for (let n = 0; n < 50 && viva.has(x); n++) x = viva.get(x);
      i = xs.indexOf(x);
      if (i < 0) i = xs.findIndex((y) => igual(y, v));
    } else {
      i = numero(v);
      // en una lista de textos, «fila» es el propio texto
      if (Number.isNaN(i)) i = xs.findIndex((y) => igual(y, v));
    }
    return Number.isInteger(i) && i >= -xs.length && i < xs.length ? (i < 0 ? xs.length + i : i) : -1;
  };
  // -1 escrito tal cual es la última; si sale de una cuenta (posicion(…) que no encuentra nada), ninguna
  const cual = (xs, formula, v) => (typeof v === 'number' && v < 0 && !/^\s*-\s*\d+\s*$/.test(formula) ? -1 : posicion(xs, v));
  const efectos = [];
  const ctx = contexto(inv, nuevo, ent, { azar: true, extra: opciones.extra });
  let vueltas = 0;
  const cambia = () => ctx.olvida();
  /** Las filas en las que se está, como están ahora: cada paso ve lo que han cambiado los anteriores. */
  const alDia = (f) => {
    if (!f) return f;
    const fuera = alDia(f.fuera);
    let x = f.v.fila;
    for (let n = 0; n < 50 && x !== null && typeof x === 'object' && viva.has(x); n++) x = viva.get(x);
    return x !== null && typeof x === 'object' ? { v: Object.assign(Object.create(null), f.v, ambito(x, f.v.indice, fuera).v), fuera } : { ...f, fuera };
  };
  const corre = (ps, deFuera) => {
    for (const p of ps) {
      const filas = alDia(deFuera);
      if (++vueltas > 5000) throw new FormulaError('La acción no termina nunca');
      const ev = (x) => evalua(analiza(x), ctx, filas);
      const di = (x) => escribe(x, ctx, filas);
      if (p.pon !== undefined) {
        const v = guardable(ev(p.valor));
        const d = nuevo.datos;
        if (p.fila !== undefined) {
          const i = cual(d[p.pon], p.fila, ev(p.fila));
          if (i < 0) continue; // una fila que no existe: no hay nada que cambiar
          if (p.campo !== undefined) {
            if (!esObj(d[p.pon][i])) d[p.pon][i] = {};
            d[p.pon][i][p.campo] = v;
          } else {
            hermana(d[p.pon][i], v);
            d[p.pon][i] = v;
          }
        } else if (p.campo !== undefined) {
          if (!esObj(d[p.pon])) d[p.pon] = {};
          d[p.pon][p.campo] = v;
        } else d[p.pon] = v;
        cambia();
      } else if (p.anade !== undefined) {
        const xs = nuevo.datos[p.anade];
        if (!Array.isArray(xs)) continue;
        if (xs.length >= LIMITES.filas) throw new FormulaError(`Ya no caben más (${LIMITES.filas})`);
        const v = p.fila ? Object.fromEntries(Object.entries(p.fila).map(([k, x]) => [k, guardable(ev(x))])) : guardable(ev(p.valor));
        if (p.al_principio) xs.unshift(v);
        else xs.push(v);
        cambia();
      } else if (p.quita !== undefined) {
        const xs = nuevo.datos[p.quita];
        if (!Array.isArray(xs)) continue;
        if (p.donde !== undefined) {
          const ast = analiza(p.donde);
          nuevo.datos[p.quita] = xs.filter((x, i) => !cierto(evalua(ast, ctx, ambito(x, i, filas))));
        } else {
          const i = cual(xs, p.fila, ev(p.fila));
          if (i >= 0) xs.splice(i, 1);
        }
        cambia();
      } else if (p.vacia !== undefined) {
        const v = nuevo.datos[p.vacia];
        nuevo.datos[p.vacia] = Array.isArray(v) ? [] : typeof v === 'number' ? 0 : typeof v === 'boolean' ? false : esObj(v) ? {} : '';
        cambia();
      } else if (p.si !== undefined) corre(cierto(ev(p.si)) ? p.haz : p.sino, filas);
      else if (p.cada !== undefined) {
        const xs = ev(p.cada);
        // se recorre una foto de la lista: los pasos pueden cambiarla mientras tanto
        const foto = Array.isArray(xs) ? copia(xs) : [];
        foto.forEach((x, i) => hermana(x, xs[i]));
        foto.forEach((x, i) => corre(p.haz, ambito(x, i, filas)));
      } else if (typeof p.haz === 'string') corre(inv.acciones[p.haz] ?? [], filas);
      else if (p.di !== undefined) efectos.push({ tipo: 'di', texto: di(p.di) });
      else if (p.pregunta !== undefined) efectos.push({ tipo: 'pregunta', texto: di(p.pregunta) });
      else if (p.copia !== undefined) efectos.push({ tipo: 'copia', texto: di(p.copia) });
      else if (p.celebra) efectos.push({ tipo: 'celebra' });
      else if (p.vibra) efectos.push({ tipo: 'vibra' });
      else if (p.suena) efectos.push({ tipo: 'suena', sonido: p.suena });
      else if (p.avisa !== undefined) {
        const m = numero(ev(p.minutos));
        if (m > 0) efectos.push({ tipo: 'avisa', texto: di(p.avisa), minutos: Math.min(43_200, Math.round(m * 10) / 10), ...(p.cada_dia && { cadaDia: true }) });
      } else if (p.no_avises !== undefined) efectos.push({ tipo: 'no_avises', texto: p.no_avises === true ? '' : di(p.no_avises) });
      else if (p.trae !== undefined) efectos.push({ tipo: 'trae', dato: p.trae, banco: p.banco, cuantas: numero(ev(p.cuantas)) || 60, temas: [ev(p.temas) ?? []].flat().map(String), van: String(nuevo.datos[`${p.trae}_van`] ?? ''), luego: p.luego });
      else if (p.crono !== undefined) {
        ordenaCrono(p.crono, p.orden);
        cambia();
      }
      if (efectos.length > 40) efectos.length = 40;
    }
  };
  const ordenaCrono = (id, orden) => {
    const c = nuevo.cronos[id];
    if (!c) return;
    if (orden === 'alterna') orden = c.desde ? 'para' : 'empieza';
    if (orden === 'reinicia') Object.assign(c, { desde: 0, lleva: 0, total: null });
    else if (orden === 'para' && c.desde) Object.assign(c, { lleva: c.lleva + Math.max(0, ent.ahora - c.desde) / 1000, desde: 0 });
    else if (orden === 'empieza' && !c.desde) {
      const abajo = inv.cronos[id].segundos !== null;
      if (abajo && c.total !== null && c.lleva >= c.total) Object.assign(c, { lleva: 0, total: null });
      if (abajo) c.total = ctx.totalDe(id);
      if (abajo && !(c.total >= MINIMO)) c.total = null; // cero segundos: no hay nada que contar
      else c.desde = ent.ahora;
    }
    efectos.push({ tipo: 'crono', id, orden });
  };
  try {
    if (typeof que === 'string' && !Object.hasOwn(inv.acciones, que)) throw new FormulaError(`No existe la acción «${que}»`);
    corre(typeof que === 'string' ? inv.acciones[que] : que, opciones.filas ?? null);
    if (JSON.stringify(nuevo).length > LIMITES.estado) throw new FormulaError('La herramienta guarda demasiadas cosas');
    return { ok: true, estado: nuevo, efectos };
  } catch (err) {
    if (!(err instanceof FormulaError) && !(err instanceof RangeError)) throw err;
    return { ok: false, estado, efectos: [], error: err.message };
  }
}
/** Ha llegado lo que pedía un efecto `trae`: { filas, van } del banco. Se pone, y se hace lo de después. */
export function llega(inv, estado, efecto, { filas, van }, opciones = {}) {
  const marca = `${efecto.dato}_van`;
  return ejecuta(inv, estado, [
    { pon: efecto.dato, valor: 'filas_' }, ...(Object.hasOwn(inv.datos, marca) ? [{ pon: marca, valor: 'van_' }] : []), ...(efecto.luego ? [{ haz: efecto.luego }] : []),
  ], { ...opciones, extra: { filas_: filas, van_: van } });
}
/** Las cuentas atrás que ya tenían que haber acabado, la que antes acabó primero: [[id, cuándo], …]. */
const vencidas = (inv, estado, ahora) => Object.entries(estado.cronos)
  .filter(([id, c]) => c.desde && c.total !== null && Object.hasOwn(inv.cronos, id) && inv.cronos[id].segundos !== null)
  .map(([id, c]) => [id, c.desde + Math.max(0, c.total - c.lleva) * 1000])
  .filter(([, fin]) => fin <= ahora)
  .sort((a, b) => a[1] - b[1]);
const VUELTAS = 1000; // una noche entera de una que se repite cada medio minuto
/** Pasa el tiempo: termina las cuentas atrás que hayan llegado a cero (aunque la app estuviera cerrada). */
export function tic(inv, estado, opciones = {}) {
  const ent = entorno(opciones);
  let actual = estado;
  const efectos = [];
  // por orden de cuándo acaban: una puede poner en marcha otra, y esa volver a poner la primera
  for (let vuelta = 0; vuelta < VUELTAS; vuelta++) {
    const [[id, fin] = []] = vencidas(inv, actual, ent.ahora);
    if (!id) break;
    const def = inv.cronos[id];
    actual = copia(actual);
    Object.assign(actual.cronos[id], { desde: 0, lleva: actual.cronos[id].total });
    efectos.push({ tipo: 'fin', id, tarde: Math.round((ent.ahora - fin) / 1000) });
    // una cuenta atrás que acaba siempre se nota, aunque no se haya dicho cómo
    const r = ejecuta(inv, actual, def.al_terminar.length ? def.al_terminar : [{ suena: 'campana' }, { vibra: true }], { ...opciones, ahora: fin });
    if (r.ok) {
      actual = r.estado;
      efectos.push(...r.efectos);
    }
    if (def.repite && !actual.cronos[id].desde) {
      const s = ejecuta(inv, actual, [{ crono: id, orden: 'reinicia' }, { crono: id, orden: 'empieza' }], { ...opciones, ahora: fin });
      actual = s.estado;
    }
    if (efectos.length > 400) efectos.splice(0, efectos.length - 400);
  }
  // tan atrasada que no se pone al día: sigue desde ahora, o se queda acabada si no dura nada
  for (const [id, fin] of vencidas(inv, actual, ent.ahora)) {
    actual = copia(actual);
    const c = actual.cronos[id];
    const dura = c.total * 1000;
    Object.assign(c, dura >= MINIMO * 1000 ? { desde: ent.ahora - ((ent.ahora - fin) % dura), lleva: 0 } : { desde: 0, lleva: Math.max(0, c.total) });
  }
  return { estado: actual, efectos, cambiado: actual !== estado };
}
/** Cuándo (ms) hay que volver a llamar a tic, o null si no hay cuenta atrás en marcha. */
export function proximo(inv, estado) {
  let t = null;
  for (const [id, c] of Object.entries(estado.cronos)) {
    if (!c.desde || c.total === null || inv.cronos[id]?.segundos === null) continue;
    const fin = c.desde + Math.max(0, c.total - c.lleva) * 1000;
    if (t === null || fin < t) t = fin;
  }
  return t;
}

// ---------- lo que se ve ----------
/**
 * La pantalla ya calculada: solo textos y valores, lista para pintar. Cada pieza lleva su `clave`; lo que
 * haga la persona se manda con toca(inv, estado, clave, { que, … }).
 */
export function vista(inv, estado, opciones = {}) {
  const ent = entorno(opciones);
  const ctx = contexto(inv, estado, ent);
  const fallos = [];
  const seguro = (fn, si) => {
    try {
      return fn();
    } catch (err) {
      if (!(err instanceof FormulaError) && !(err instanceof RangeError)) throw err;
      fallos.push(err.message);
      return si;
    }
  };
  const pinta = (ps, camino, filas) => ps.map((p, i) => una(p, camino === '' ? `${i}` : `${camino}.${i}`, filas)).filter(Boolean);
  const una = (p, clave, filas) => {
    const F = (x, en = filas) => seguro(() => evalua(analiza(x), ctx, en), null);
    const T = (x, en = filas) => (x === undefined ? '' : seguro(() => escribe(x, ctx, en), '—'));
    const tono = (en = filas) => {
      const t = p.tono === undefined ? 'normal' : enTexto(F(p.tono, en));
      return elTono(t);
    };
    const filasDe = () => {
      const v = F(p.de);
      return (Array.isArray(v) ? v : []).map((x, i) => ({ x, i, en: ambito(x, i, filas) }));
    };
    if (p.si !== undefined && !cierto(F(p.si))) return null;
    const o = { clave, tipo: p.tipo };
    const dato = () => leeDato(p.dato, estado, filas);
    switch (p.tipo) {
      case 'texto':
        return { ...o, texto: T(p.texto), estilo: p.estilo, tono: tono() };
      case 'cifra': {
        const v = F(p.valor);
        return { ...o, valor: enTexto(v), numero: typeof v === 'number' ? finito(v) : null, etiqueta: T(p.etiqueta), detalle: T(p.detalle), tono: tono() };
      }
      case 'boton':
        return { ...o, texto: T(p.texto), estilo: p.estilo, activo: p.activo === undefined || cierto(F(p.activo)), tono: tono() };
      case 'contador': {
        const n = numero(dato()) || 0;
        const tope = (x) => (x === undefined ? null : finito(F(x)));
        const [min, max] = [tope(p.min), tope(p.max)];
        return { ...o, valor: n, texto: enTexto(n), etiqueta: T(p.etiqueta), min, max, paso: p.paso ?? 1, puedeMenos: min === null || n > min, puedeMas: max === null || n < max };
      }
      case 'campo':
        return { ...o, valor: dato() ?? '', tipoCampo: p.formato ?? 'texto', etiqueta: T(p.etiqueta), pista: p.pista ?? '' };
      case 'opciones': {
        const v = dato();
        return { ...o, etiqueta: T(p.etiqueta), varias: !!p.varias, opciones: lasOpciones(p.opciones, F).map((x) => ({ ...x, elegida: p.varias ? Array.isArray(v) && v.some((y) => igual(y, x.valor)) : igual(v, x.valor) && v !== '' && v !== null })) };
      }
      case 'interruptor':
        return { ...o, etiqueta: T(p.etiqueta), valor: cierto(dato()) };
      case 'deslizador': {
        const [min, max] = [numero(F(p.min)) || 0, numero(F(p.max)) || 0];
        const n = numero(dato()) || 0;
        return { ...o, valor: n, min, max: Math.max(min, max), paso: p.paso ?? 1, etiqueta: T(p.etiqueta), texto: p.valor === undefined ? enTexto(n) : T(p.valor) };
      }
      case 'lista':
        return {
          ...o, vacia: T(p.vacia) || 'Todavía no hay nada', quitar: !!p.quitar || !!p.al_quitar, marcable: !!p.marca, tocable: !!p.toca,
          filas: filasDe().map(({ x, i, en }) => ({ i, texto: T(p.texto, en), detalle: T(p.detalle, en), derecha: T(p.derecha, en), marcada: !!p.marca && cierto(esObj(x) ? x[p.marca] : null), tono: tono(en) })),
        };
      case 'tabla':
        return { ...o, vacia: T(p.vacia) || 'Todavía no hay nada', tocable: !!p.toca, columnas: p.columnas.map((c) => c.titulo), filas: filasDe().map(({ i, en }) => ({ i, celdas: p.columnas.map((c) => T(c.texto, en)) })) };
      case 'formulario':
        return { ...o, boton: T(p.boton) || 'Añadir', campos: p.campos.map((c) => ({ id: c.id, tipo: c.tipo, etiqueta: c.etiqueta, pista: c.pista, obligatorio: c.obligatorio, inicial: c.inicial === undefined ? vacioDe(c) : guardable(F(c.inicial)), ...(c.opciones && { opciones: lasOpciones(c.opciones, F) }) })) };
      case 'grafico': {
        const puntos = filasDe().slice(0, 60).map(({ en }) => {
          const v = numero(F(p.valor, en));
          const n = Number.isFinite(v) ? v : 0;
          return { etiqueta: T(p.etiqueta, en), valor: n, texto: p.texto === undefined ? enTexto(n) : T(p.texto, en), tono: tono(en) };
        });
        return { ...o, forma: p.forma ?? 'barras', puntos };
      }
      case 'progreso': {
        const [v, max] = [numero(F(p.valor)), numero(F(p.max))];
        return { ...o, etiqueta: T(p.etiqueta), parte: max > 0 && Number.isFinite(v) ? Math.max(0, Math.min(1, v / max)) : 0, tono: tono() };
      }
      case 'crono': {
        const def = inv.cronos[p.crono];
        const abajo = def.segundos !== null;
        const seg = seguro(() => ctx.crono(p.crono, abajo ? 'quedan' : 'lleva'), 0);
        const total = abajo ? seguro(() => ctx.totalDe(p.crono), 0) : null;
        // hacia abajo se redondea hacia arriba: al empezar 1:00 se lee 01:00 y llega a 00:00 justo al acabar
        return { ...o, crono: p.crono, etiqueta: T(p.etiqueta), segundos: seg, total, texto: duracion(abajo ? Math.ceil(seg) : seg), enMarcha: !!estado.cronos[p.crono].desde, terminado: abajo && total > 0 && seg <= 0, botones: p.botones !== false };
      }
      case 'rejilla':
        return { ...o, columnas: Math.max(1, Math.min(12, Math.round(numero(p.columnas === undefined ? 3 : F(p.columnas))) || 3)), tocable: !!p.toca, casillas: filasDe().map(({ x, i, en }) => ({ i, texto: p.texto === undefined ? enTexto(x) : T(p.texto, en), tono: tono(en), activa: p.activo === undefined || cierto(F(p.activo, en)) })) };
      case 'tablero':
        return { ...o, ...vistaTablero(p.juego, dato(), F(p.jugadores), p.nivel === undefined ? '' : enTexto(F(p.nivel))) };
      case 'fila':
        return { ...o, piezas: pinta(p.piezas, clave, filas) };
      case 'grupo':
        return { ...o, titulo: T(p.titulo), piezas: pinta(p.piezas, clave, filas) };
      case 'repite': {
        const fs = filasDe().slice(0, 60);
        return { ...o, vacia: fs.length ? '' : T(p.vacia), grupos: fs.map(({ x, i }) => {
          const en = ambito(x, i, filas);
          return { i, piezas: pinta(p.piezas, `${clave}:${i}`, en) };
        }) };
      }
      case 'pestanas':
        return { ...o, pestanas: p.pestanas.map((s, i) => ({ titulo: s.titulo, piezas: pinta(s.piezas, `${clave}.${i}`, filas) })) };
      default:
        return o;
    }
  };
  const c = inv.cuerpo;
  const F = (x, en) => (x === undefined ? null : seguro(() => evalua(analiza(x), ctx, en), null));
  const T = (x, en) => (x === undefined ? '' : seguro(() => escribe(x, ctx, en), ''));
  const n = (x) => {
    const v = numero(F(x));
    return Number.isFinite(v) ? v : 0;
  };
  const cuerpo = { forma: c.forma };
  if (c.forma === 'texto') cuerpo.texto = T(c.texto);
  if (c.forma === 'emoji') cuerpo.emoji = T(c.emoji);
  if (c.forma === 'balanza') Object.assign(cuerpo, { izquierda: n(c.izquierda), derecha: n(c.derecha), nombreIzquierda: T(c.nombre_izquierda), nombreDerecha: T(c.nombre_derecha), textoIzquierda: T(c.texto_izquierda), textoDerecha: T(c.texto_derecha) });
  if (c.forma === 'medidor') Object.assign(cuerpo, { valor: n(c.valor), max: n(c.max), parte: n(c.max) > 0 ? Math.max(0, Math.min(1, n(c.valor) / n(c.max))) : 0, texto: T(c.texto) });
  if (c.forma === 'dado') cuerpo.valor = n(c.valor);
  if (c.forma === 'montones') {
    const xs = F(c.de);
    cuerpo.montones = (Array.isArray(xs) ? xs : []).slice(0, 8).map((x, i) => {
      const en = ambito(x, i);
      const v = numero(F(c.valor, en));
      return { valor: Number.isFinite(v) ? Math.max(0, v) : 0, etiqueta: T(c.etiqueta, en) || enTexto(x), texto: T(c.texto, en) };
    });
  }
  if (c.forma === 'reloj') {
    const total = inv.cronos[c.crono].segundos === null ? 0 : seguro(() => ctx.totalDe(c.crono), 0);
    const quedan = total ? seguro(() => ctx.crono(c.crono, 'quedan'), 0) : 0;
    Object.assign(cuerpo, { crono: c.crono, parte: total ? quedan / total : 1, enMarcha: !!estado.cronos[c.crono].desde });
  }
  return { nombre: inv.nombre, icono: inv.icono, piezas: pinta(inv.pantalla, '', null), cuerpo, fallos };
}
const lasOpciones = (ops, F) => {
  if (Array.isArray(ops)) return ops.map((x) => ({ ...x }));
  const v = F(ops);
  return (Array.isArray(v) ? v : []).slice(0, 60).map((x) => ({ texto: enTexto(x), valor: guardable(esObj(x) ? Object.values(x)[0] : x) }));
};
function leeDato(ref, estado, filas) {
  if (!ref.startsWith('fila.')) return estado.datos[ref];
  const f = filas?.v.fila;
  return esObj(f) ? f[ref.slice(5)] : undefined;
}

/**
 * Lo que hace la persona sobre una pieza de la vista. `que`:
 *  pulsa (boton) · mas/menos (contador) · pon {valor} (campo, contador, deslizador, interruptor, opciones) ·
 *  tira · juega/dice/ente {valor} · otra (tablero, en tablero.js) ·
 *  toca {i} · marca {i} · quita {i} (lista, tabla, rejilla) · envia {valores} (formulario) · alterna/reinicia (crono)
 */
export function toca(inv, estado, clave, ev, opciones = {}) {
  const nada = (error) => ({ ok: false, estado, efectos: [], error });
  ev = esObj(ev) ? ev : {};
  // se vuelve a bajar por el mismo camino que hizo la vista, con las filas de ahora
  const ent = entorno(opciones);
  const ctx = contexto(inv, estado, ent);
  let ps = inv.pantalla;
  let filas = null;
  let p = null;
  try {
    for (const t of String(clave).split('.')) {
      const [i, fila] = t.split(':').map(Number);
      if (p?.tipo === 'pestanas') {
        ps = p.pestanas[i]?.piezas;
        p = { tipo: 'pestana', piezas: ps };
        if (!ps) return nada('Esa pestaña ya no está');
        continue;
      }
      p = ps?.[i];
      if (!p) return nada('Esa pieza ya no está');
      if (p.si !== undefined && !cierto(evalua(analiza(p.si), ctx, filas))) return nada('Esa pieza ya no está');
      if (fila !== undefined) {
        const xs = evalua(analiza(p.de), ctx, filas);
        if (!Array.isArray(xs) || fila >= xs.length) return nada('Esa fila ya no está');
        filas = ambito(xs[fila], fila, filas);
        filas.origen = deDonde(p.de, xs[fila], fila);
      }
      ps = p.piezas;
    }
  } catch (err) {
    return nada(err.message);
  }
  /** Una fila, aunque la lista esté filtrada u ordenada, vive en una lista de los datos: en cuál y dónde. */
  function deDonde(de, x, i) {
    const k = String(de).trim();
    if (Array.isArray(estado.datos[k])) return { dato: k, i };
    if (x === null || typeof x !== 'object') return null;
    for (const [dato, v] of Object.entries(estado.datos)) if (Array.isArray(v) && v.includes(x)) return { dato, i: v.indexOf(x) };
    return null;
  }
  const hazlo = (pasos, extra, en = filas) => ejecuta(inv, estado, pasos, { ...opciones, ahora: ent.ahora, filas: en, extra });
  /** Escribe el dato de la pieza y después hace su «al_cambiar». */
  const pon = (valor) => {
    const lit = guardable(valor);
    let e2;
    if (p.dato.startsWith('fila.')) {
      const o = filas?.origen;
      if (!o || !Array.isArray(estado.datos[o.dato])) return nada('Esa fila ya no está');
      e2 = copia(estado);
      if (!esObj(e2.datos[o.dato][o.i])) return nada('Esa fila ya no está');
      e2.datos[o.dato][o.i][p.dato.slice(5)] = lit;
      filas = ambito(e2.datos[o.dato][o.i], o.i, filas.fuera);
    } else {
      e2 = copia(estado);
      e2.datos[p.dato] = lit;
    }
    if (!p.al_cambiar) return { ok: true, estado: e2, efectos: [] };
    const r = ejecuta(inv, e2, p.al_cambiar, { ...opciones, ahora: ent.ahora, filas, extra: { valor: lit } });
    return r.ok ? r : { ...r, estado };
  };
  const F = (x) => evalua(analiza(x), ctx, filas);
  const acota = (n) => {
    const [min, max] = [p.min === undefined ? null : finito(F(p.min)), p.max === undefined ? null : finito(F(p.max))];
    if (min !== null) n = Math.max(min, n);
    if (max !== null) n = Math.min(max, n);
    return Math.round(n * 1e6) / 1e6;
  };
  const deFila = () => {
    const xs = F(p.de);
    const i = Number(ev.i);
    return Array.isArray(xs) && Number.isInteger(i) && i >= 0 && i < xs.length ? { x: xs[i], i, en: ambito(xs[i], i, filas) } : null;
  };
  try {
    switch (p.tipo) {
      case 'boton':
        if (p.activo !== undefined && !cierto(F(p.activo))) return nada('Ahora no se puede');
        return hazlo(p.haz);
      case 'contador': {
        const n = numero(leeDato(p.dato, estado, filas)) || 0;
        if (ev.que === 'mas' || ev.que === 'menos') return pon(acota(n + (ev.que === 'mas' ? 1 : -1) * (p.paso ?? 1)));
        const v = numero(ev.valor);
        return Number.isFinite(v) ? pon(acota(v)) : nada('Eso no es un número');
      }
      case 'deslizador': {
        const v = numero(ev.valor);
        return Number.isFinite(v) ? pon(acota(v)) : nada('Eso no es un número');
      }
      case 'campo': {
        if ((p.formato ?? 'texto') !== 'numero') return pon(String(ev.valor ?? ''));
        if (String(ev.valor ?? '').trim() === '') return pon(null);
        const v = numero(ev.valor);
        return Number.isFinite(v) ? pon(v) : nada('Eso no es un número');
      }
      case 'tablero': {
        const j = tocaTablero(p.juego, leeDato(p.dato, estado, filas), F(p.jugadores), p.nivel === undefined ? '' : enTexto(F(p.nivel)), ev, ent.azar);
        if (j.error) return nada(j.error);
        const r = pon(j.texto);
        return r.ok ? { ...r, efectos: [...j.efectos, ...r.efectos] } : r;
      }
      case 'interruptor':
        return pon(ev.valor === undefined ? !cierto(leeDato(p.dato, estado, filas)) : !!ev.valor);
      case 'opciones': {
        const op = lasOpciones(p.opciones, F).find((x) => igual(x.valor, ev.valor));
        if (!op) return nada('Esa opción no está');
        if (!p.varias) return pon(op.valor);
        const v = leeDato(p.dato, estado, filas);
        const xs = Array.isArray(v) ? v : [];
        return pon(xs.some((y) => igual(y, op.valor)) ? xs.filter((y) => !igual(y, op.valor)) : [...xs, op.valor]);
      }
      case 'lista':
      case 'tabla':
      case 'rejilla': {
        const f = deFila();
        if (!f) return nada('Esa fila ya no está');
        const o = deDonde(p.de, f.x, f.i);
        if (ev.que === 'marca' && p.marca && !o) return nada('Esa fila no se puede marcar');
        if (ev.que === 'marca' && p.marca) return hazlo([{ pon: o.dato, fila: String(o.i), campo: p.marca, valor: cierto(esObj(f.x) ? f.x[p.marca] : null) ? 'falso' : 'verdadero' }]);
        if (ev.que === 'quita') {
          if (p.al_quitar) return hazlo(p.al_quitar, undefined, f.en);
          return p.quitar && o ? hazlo([{ quita: o.dato, fila: String(o.i) }]) : nada('No se puede quitar');
        }
        if (p.activo !== undefined && !cierto(evalua(analiza(p.activo), ctx, f.en))) return nada('Ahora no se puede');
        return p.toca ? hazlo(p.toca, undefined, f.en) : nada('Eso no hace nada');
      }
      case 'formulario': {
        const valores = {};
        for (const c of p.campos) {
          let v = ev.valores?.[c.id];
          if (v === undefined) v = c.inicial === undefined ? vacioDe(c) : F(c.inicial);
          if (c.tipo === 'numero') {
            const vacio = v === null || String(v).trim() === '';
            const n = numero(v);
            if (!vacio && !Number.isFinite(n)) return nada(`${c.etiqueta}: eso no es un número`);
            v = vacio ? null : n;
          } else if (c.tipo === 'interruptor') v = cierto(v);
          else if (c.tipo === 'opciones') {
            const op = lasOpciones(c.opciones, F).find((x) => igual(x.valor, v));
            v = op ? op.valor : null;
          } else v = String(v ?? '').trim();
          if (c.obligatorio && (v === null || v === '')) return nada(`Falta ${c.etiqueta.toLowerCase()}`);
          valores[c.id] = v;
        }
        let e2 = estado;
        if (p.en) {
          if (estado.datos[p.en].length >= LIMITES.filas) return nada('Ya no caben más');
          e2 = copia(estado);
          e2.datos[p.en].push(guardable(valores));
        }
        if (!p.al_enviar) return { ok: true, estado: e2, efectos: [] };
        // «valor» en un formulario: la cantidad que se ha escrito (o lo primero, si no hay ninguna)
        const principal = p.campos.find((c) => c.tipo === 'numero') ?? p.campos[0];
        const r = ejecuta(inv, e2, p.al_enviar, { ...opciones, ahora: ent.ahora, filas, extra: { valor: valores[principal?.id] ?? null, ...valores } });
        return r.ok ? r : { ...r, estado };
      }
      case 'crono':
        return hazlo([{ crono: p.crono, orden: ev.que === 'reinicia' ? 'reinicia' : 'alterna' }]);
      default:
        return nada('Eso no se toca');
    }
  } catch (err) {
    if (!(err instanceof FormulaError) && !(err instanceof RangeError)) throw err;
    return nada(err.message);
  }
}

// ---------- para el ente: qué hay delante ----------
/** Todo lo que se lee en la pantalla, en líneas de texto. */
export function lee(inv, estado, opciones = {}) {
  const out = [];
  const pasa = (ps) => ps.forEach((p) => {
    const e = p.etiqueta ? `${p.etiqueta}: ` : '';
    switch (p.tipo) {
      case 'texto': return p.texto && out.push(p.texto);
      case 'cifra': return out.push(`${e}${p.valor}${p.detalle ? ` (${p.detalle})` : ''}`);
      case 'boton': return out.push(`[${p.texto}]${p.activo ? '' : ' (apagado)'}`);
      case 'contador': case 'deslizador': return out.push(`${e}${p.texto}`);
      case 'campo': return out.push(`${e}${enTexto(p.valor) || '(vacío)'}`);
      case 'opciones': return out.push(`${e}${p.opciones.map((x) => (x.elegida ? `«${x.texto}»` : x.texto)).join(' / ')}`);
      case 'interruptor': return out.push(`${e}${p.valor ? 'sí' : 'no'}`);
      case 'lista': return p.filas.length ? p.filas.forEach((f) => out.push(`${f.i + 1}. ${p.marcable ? (f.marcada ? '[x] ' : '[ ] ') : ''}${[f.texto, f.detalle, f.derecha].filter(Boolean).join(' · ')}`)) : out.push(p.vacia);
      case 'tabla': return p.filas.length ? (out.push(p.columnas.join(' | ')), p.filas.forEach((f) => out.push(f.celdas.join(' | ')))) : out.push(p.vacia);
      case 'formulario': return out.push(`Formulario: ${p.campos.map((c) => c.etiqueta).join(', ')} [${p.boton}]`);
      case 'grafico': return out.push(`Gráfico: ${p.puntos.map((x) => `${x.etiqueta} ${x.texto}`).join(', ')}`);
      case 'progreso': return out.push(`${e}${Math.round(p.parte * 100)} %`);
      case 'crono': return out.push(`${e}${p.texto}${p.enMarcha ? ' (en marcha)' : ''}`);
      case 'rejilla': return out.push(`Casillas: ${p.casillas.map((c) => c.texto || '·').join(' ')}`);
      case 'tablero': return out.push(...leeTablero(p));
      case 'fila': return pasa(p.piezas);
      case 'grupo': return p.titulo && out.push(p.titulo), pasa(p.piezas);
      case 'repite': return p.grupos.length ? p.grupos.forEach((g) => pasa(g.piezas)) : p.vacia && out.push(p.vacia);
      case 'pestanas': return p.pestanas.forEach((s) => (out.push(`— ${s.titulo} —`), pasa(s.piezas)));
    }
  });
  pasa(vista(inv, estado, opciones).piezas);
  return out;
}

/** Los campos que llevan las filas de una lista, con su valor vacío: por sus filas y por lo que se le añade. */
export function camposDe(inv, lista) {
  const out = {};
  const pon = (k, v) => !Object.hasOwn(out, k) && !DE_JS.has(k) && (out[k] = v);
  for (const f of inv.datos?.[lista] ?? []) if (esObj(f)) for (const [k, x] of Object.entries(f)) pon(k, typeof x === 'number' ? 0 : typeof x === 'boolean' ? false : Array.isArray(x) ? [] : '');
  const mira = (v) => {
    if (Array.isArray(v)) return v.forEach(mira);
    if (!esObj(v)) return;
    if (v.tipo === 'formulario' && v.en === lista) for (const c of v.campos ?? []) if (c?.id) pon(c.id, c.tipo === 'numero' ? 0 : c.tipo === 'interruptor' ? false : '');
    if (v.anade === lista && esObj(v.fila)) for (const [k, x] of Object.entries(v.fila)) pon(k, /^-?[\d.]+$/.test(x) ? 0 : /^(falso|verdadero|false|true)$/.test(x) ? false : '');
    Object.values(v).forEach(mira);
  };
  mira([inv.pantalla, inv.acciones, inv.cronos]);
  return out;
}
/** Pone en cada fila los campos que le falten. */
export function completa(filas, modelo) {
  if (filas.some(esObj)) for (const f of filas) if (esObj(f)) for (const [k, x] of Object.entries(modelo)) if (!Object.hasOwn(f, k)) f[k] = copia(x);
  return filas;
}
/** Una edición conserva lo apuntado: lo que se llama igual y es de la misma clase se queda. */
export function hereda(inv, estadoViejo) {
  const e = estadoInicial(inv);
  const clase = (v) => (Array.isArray(v) ? 'lista' : v === null ? 'nada' : typeof v);
  for (const [k, v] of Object.entries(estadoViejo?.datos ?? {})) {
    if (!Object.hasOwn(e.datos, k)) continue;
    const c = clase(e.datos[k]);
    if (c !== clase(v) && c !== 'nada' && clase(v) !== 'nada') continue;
    e.datos[k] = copia(v);
    // filas a las que la nueva versión les añade campos
    if (Array.isArray(e.datos[k])) completa(e.datos[k], camposDe(inv, k));
  }
  for (const [k, c] of Object.entries(estadoViejo?.cronos ?? {})) if (Object.hasOwn(e.cronos, k)) e.cronos[k] = copia(c);
  return e;
}
/** Un estado guardado (o que llega del navegador) puesto en la forma que espera el invento. */
export function estadoValido(inv, v) {
  if (!esObj(v) || !esObj(v.datos)) return estadoInicial(inv);
  const e = estadoInicial(inv);
  for (const k of Object.keys(e.datos)) if (Object.hasOwn(v.datos, k)) {
    const x = guardable(v.datos[k]);
    if (Array.isArray(e.datos[k]) && !Array.isArray(x)) continue;
    e.datos[k] = x;
  }
  for (const k of Object.keys(e.cronos)) {
    const c = v.cronos?.[k];
    if (esObj(c)) e.cronos[k] = { desde: Number(c.desde) || 0, lleva: Math.max(0, Number(c.lleva) || 0), total: Number.isFinite(c.total) ? c.total : null };
  }
  return e;
}

export { compara };
