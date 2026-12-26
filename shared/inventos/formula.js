// Las fórmulas de las herramientas que inventa el ente: un lenguaje pequeño, tipo hoja de cálculo.
// Se analizan a un árbol y se evalúan aquí: nunca se ejecuta código. Solo ven los datos de la herramienta.
// Mismo archivo en el servidor y en el navegador.

import { dePartida } from './tablero.js';

export class FormulaError extends Error {}

const MAX_LARGO = 1200;
const MAX_HONDO = 40;
export const MAX_LISTA = 500;
const MAX_TEXTO = 4000;
const MAX_PASOS = 150_000;

const tiene = (o, k) => o !== null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);

// ---------- análisis ----------
const RE = /\s*(?:(\d+(?:\.\d+)?)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|([\p{L}_][\p{L}\p{N}_]*)|(==|!=|<>|<=|>=|&&|\|\||[-+*/%^<>=!?:()[\],.]))/uy;

const PALABRAS = new Map([['y', '&&'], ['o', '||'], ['no', '!'], ['and', '&&'], ['or', '||'], ['not', '!']]);

function trocea(src) {
  const out = [];
  // una hora sola sin comillas (07:30) es una hora
  if (/^\s*([01]?\d|2[0-3]):[0-5]\d\s*$/.test(src)) return [{ t: 'txt', v: src.trim().padStart(5, '0') }];
  RE.lastIndex = 0;
  while (RE.lastIndex < src.length) {
    const desde = RE.lastIndex;
    if (!src.slice(desde).trim()) break;
    // 2026-12-20 sin comillas es una fecha, no una resta
    const f = /^\s*((?:19|20|21)\d\d-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01]))(?![\d.\w])/.exec(src.slice(desde, desde + 40));
    if (f && !/[\w.]$/.test(src.slice(0, desde))) {
      out.push({ t: 'txt', v: f[1] });
      RE.lastIndex = desde + f[0].length;
      continue;
    }
    const m = RE.exec(src);
    if (!m) throw new FormulaError(`No entiendo «${src.slice(desde, desde + 12).trim()}» en la fórmula`);
    if (m[1] !== undefined) out.push({ t: 'num', v: Number(m[1]) });
    else if (m[2] !== undefined) out.push({ t: 'txt', v: m[2].slice(1, -1).replace(/\\n/g, '\n').replace(/\\(.)/g, '$1') });
    else if (m[3] !== undefined) {
      const w = m[3];
      // «a > 0 e b > 0»: detrás de algo ya completo, «e» y «u» son «y» y «o»
      const antes = out.at(-1);
      const op = PALABRAS.get(w) ?? ((w === 'e' || w === 'u') && antes && (antes.t !== 'op' || antes.v === ')' || antes.v === ']') ? (w === 'e' ? '&&' : '||') : undefined);
      if (op) out.push({ t: 'op', v: op, palabra: w });
      else out.push({ t: 'id', v: w });
    } else out.push({ t: 'op', v: m[4] === '=' ? '==' : m[4] === '<>' ? '!=' : m[4] });
  }
  return out;
}

const BINARIOS = [['||'], ['&&'], ['==', '!='], ['<', '<=', '>', '>='], ['+', '-'], ['*', '/', '%']];
const cache = new Map();

/** Analiza una fórmula. Lanza FormulaError si no se entiende o usa una función que no existe. */
export function analiza(entrada) {
  if (typeof entrada === 'number' || typeof entrada === 'boolean' || entrada === null) return { k: 'lit', v: entrada };
  if (typeof entrada !== 'string') throw new FormulaError('La fórmula tiene que ser un texto');
  const listo = cache.get(entrada);
  if (listo) return listo;
  if (entrada.length > MAX_LARGO) throw new FormulaError('Fórmula demasiado larga');
  const toks = trocea(entrada);
  if (!toks.length) throw new FormulaError('Fórmula vacía');
  let i = 0;
  let hondo = 0;
  const es = (v) => toks[i]?.t === 'op' && toks[i].v === v;
  const come = (v) => {
    if (!es(v)) throw new FormulaError(`Falta «${v}» en «${entrada.slice(0, 80)}»`);
    i++;
  };
  const baja = (fn) => {
    if (++hondo > MAX_HONDO * 8) throw new FormulaError('Fórmula demasiado enrevesada');
    const r = fn();
    hondo--;
    return r;
  };
  const expr = () => baja(ternario);
  function ternario() {
    const c = binario(0);
    if (!es('?')) return c;
    i++;
    const a = expr();
    come(':');
    return { k: 'si', c, a, b: expr() };
  }
  function binario(n) {
    if (n === BINARIOS.length) return unario();
    let a = binario(n + 1);
    while (toks[i]?.t === 'op' && BINARIOS[n].includes(toks[i].v)) {
      const op = toks[i++].v;
      a = { k: 'bin', op, a, b: binario(n + 1) };
    }
    return a;
  }
  function unario() {
    if (es('-') || es('!') || es('+')) {
      const op = toks[i++].v;
      const a = baja(unario);
      return op === '+' ? a : { k: 'un', op, a };
    }
    const base = sufijos(primario());
    if (!es('^')) return base;
    i++;
    return { k: 'bin', op: '^', a: base, b: baja(unario) };
  }
  function sufijos(a) {
    for (;;) {
      if (es('.')) {
        i++;
        const t = toks[i++];
        const nombre = t?.t === 'id' ? t.v : t?.palabra;
        if (!nombre) throw new FormulaError(`Falta un nombre después del punto en «${entrada.slice(0, 80)}»`);
        a = { k: 'campo', a, nombre };
      } else if (es('[')) {
        i++;
        const x = expr();
        come(']');
        a = { k: 'indice', a, i: x };
      } else return a;
    }
  }
  function primario() {
    const t = toks[i++];
    if (!t) throw new FormulaError(`La fórmula «${entrada.slice(0, 80)}» está incompleta`);
    if (t.t === 'num' || t.t === 'txt') return { k: 'lit', v: t.v };
    if (t.t === 'id') {
      if (t.v === 'verdadero' || t.v === 'true') return { k: 'lit', v: true };
      if (t.v === 'falso' || t.v === 'false') return { k: 'lit', v: false };
      if (t.v === 'nada' || t.v === 'null') return { k: 'lit', v: null };
      if (!es('(')) return { k: 'id', v: t.v };
      i++;
      const args = [];
      while (!es(')')) {
        args.push(expr());
        if (!es(')')) come(',');
      }
      i++;
      const f = tiene(FUNCIONES, t.v) ? FUNCIONES[t.v] : null;
      if (!f) throw new FormulaError(`No existe la función «${t.v}»`);
      if (args.length < f.min || args.length > f.max) throw new FormulaError(`«${t.v}» lleva ${f.min === f.max ? f.min : `de ${f.min} a ${f.max}`} datos y hay ${args.length}`);
      return { k: 'fn', f: t.v, args };
    }
    if (t.v === '(') {
      const x = expr();
      come(')');
      return x;
    }
    if (t.v === '[') {
      const items = [];
      while (!es(']')) {
        items.push(expr());
        if (!es(']')) come(',');
      }
      i++;
      return { k: 'lista', items };
    }
    throw new FormulaError(`No esperaba «${t.v}» en «${entrada.slice(0, 80)}»`);
  }
  const ast = expr();
  if (i < toks.length) throw new FormulaError(`Sobra «${toks[i].v}» en «${entrada.slice(0, 80)}»`);
  if (cache.size > 5000) cache.clear();
  cache.set(entrada, ast);
  return ast;
}

/** Recorre el árbol (para comprobar nombres y dependencias). */
export function recorre(ast, fn) {
  fn(ast);
  for (const v of Object.values(ast)) {
    if (Array.isArray(v)) v.forEach((x) => x?.k && recorre(x, fn));
    else if (v && typeof v === 'object' && v.k) recorre(v, fn);
  }
}

// ---------- valores ----------
export function numero(v) {
  if (typeof v === 'number') return v;
  if (v === true) return 1;
  if (v === false || v === null || v === undefined || v === '') return 0;
  if (Array.isArray(v)) return v.length;
  if (typeof v === 'string') {
    const t = v.trim().replace(/\s|€|%/g, '');
    // «1.234,50» y «12,5» se escriben con coma
    const n = Number(/,/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t);
    return t === '' ? 0 : n;
  }
  return NaN;
}
export const cierto = (v) => (Array.isArray(v) ? v.length > 0 : typeof v === 'number' ? v !== 0 && !Number.isNaN(v) : !!v);
const pareceNumero = (v) => typeof v === 'number' || typeof v === 'boolean' || v === null || v === undefined;
const limpia = (n) => (Number.isFinite(n) ? Math.round(n * 1e10) / 1e10 : NaN);
const esNum = (v) => typeof v === 'string' && v.trim() !== '' && Number.isFinite(numero(v));

export function enTexto(v) {
  if (v === null || v === undefined) return '';
  if (typeof v === 'number') return Number.isFinite(v) ? cifra(v) : '—';
  if (v === true) return 'sí';
  if (v === false) return 'no';
  if (Array.isArray(v)) return v.slice(0, 50).map((x) => (x && typeof x === 'object' && !Array.isArray(x) ? enTexto(Object.values(x)[0]) : enTexto(x))).join(', ');
  if (typeof v === 'object') return enTexto(Object.values(v)[0]);
  return String(v);
}
/** Números a la española. No depende del idioma del sistema. */
export function cifra(n, dec) {
  if (!Number.isFinite(n)) return '—';
  const d = dec === undefined ? null : Math.max(0, Math.min(6, Math.round(dec) || 0));
  let s = d === null ? String(Math.round(n * 100) / 100) : (Math.round((Math.abs(n) + Number.EPSILON) * 10 ** d) / 10 ** d).toFixed(d);
  if (/e/.test(s)) return s.replace('.', ',');
  const neg = n < 0 && Number(s) !== 0;
  s = s.replace('-', '');
  const [ent, frac] = s.split('.');
  return `${neg ? '-' : ''}${ent.length > 4 ? ent.replace(/\B(?=(\d{3})+$)/g, '.') : ent}${frac ? `,${frac}` : ''}`;
}

export function igual(a, b) {
  // un sí/no que todavía no está puesto es que no: «cobrada == falso» en una factura recién apuntada
  if ((a === false && (b === null || b === undefined)) || (b === false && (a === null || a === undefined))) return true;
  if (a === b) return true;
  if (a === null || a === undefined) return b === null || b === undefined || b === '';
  if (b === null || b === undefined) return a === '';
  if (typeof a === 'object' || typeof b === 'object') return typeof a === 'object' && typeof b === 'object' && JSON.stringify(a) === JSON.stringify(b);
  if (typeof a === 'boolean' || typeof b === 'boolean') return cierto(a) === cierto(b);
  if (typeof a === 'number' || typeof b === 'number') return numero(a) === numero(b);
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}
export function compara(a, b) {
  const nums = (pareceNumero(a) || esNum(a)) && (pareceNumero(b) || esNum(b));
  if (nums) return numero(a) - numero(b);
  return enTexto(a).localeCompare(enTexto(b), 'es', { sensitivity: 'base', numeric: true });
}

// ---------- fechas: textos «AAAA-MM-DD», «HH:MM» ----------
export function reloj(ctx) {
  const zona = ctx.zona || undefined;
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date(ctx.ahora)).map((x) => [x.type, x.value]),
  );
  return { fecha: `${p.year}-${p.month}-${p.day}`, hora: `${p.hour}:${p.minute}` };
}
const DIA = 86_400_000;
function dia(v) {
  const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(v ?? ''));
  if (!m) return NaN;
  const t = Date.UTC(+m[1], +m[2] - 1, +m[3]);
  return new Date(t).getUTCMonth() === +m[2] - 1 ? t : NaN;
}
// entre los años 0 y 9999: fuera de ahí no hay fecha que valga
const aFecha = (t) => (t >= -62_167_219_200_000 && t < 253_402_300_800_000 ? new Date(t).toISOString().slice(0, 10) : null);
const minutos = (h) => {
  const m = /(\d{1,2}):(\d{2})/.exec(String(h ?? ''));
  return m ? +m[1] * 60 + +m[2] : NaN;
};
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

export function duracion(seg) {
  if (!Number.isFinite(seg)) return '—';
  const s = Math.max(0, Math.floor(seg + 1e-6));
  const dd = (n) => String(n).padStart(2, '0');
  return s >= 3600 ? `${Math.floor(s / 3600)}:${dd(Math.floor(s / 60) % 60)}:${dd(s % 60)}` : `${dd(Math.floor(s / 60))}:${dd(s % 60)}`;
}

// ---------- funciones ----------
const lista = (v) => (Array.isArray(v) ? v : v === null || v === undefined || v === '' ? [] : [v]);
/** Función que recibe los valores ya calculados. */
const f = (min, max, fn) => ({ min, max, fn });
/** Función de lista: lo que sigue a la lista se calcula fila a fila (los campos de la fila se usan por su nombre). */
const l = (min, max, fn) => ({ min, max, fn, filas: true });
const nums = (xs) => xs.map(numero).filter((n) => !Number.isNaN(n));
const variosONums = (args) => nums(args.length === 1 && Array.isArray(args[0]) ? args[0] : args.flatMap((a) => (Array.isArray(a) ? a : [a])));

export const FUNCIONES = {
  // cuentas
  redondea: f(1, 2, ([n, d = 0]) => {
    const p = 10 ** Math.max(-9, Math.min(9, Math.round(numero(d)) || 0));
    return limpia(Math.round((numero(n) + Number.EPSILON) * p) / p);
  }),
  suelo: f(1, 1, ([n]) => Math.floor(numero(n) + 1e-9)),
  techo: f(1, 1, ([n]) => Math.ceil(numero(n) - 1e-9)),
  abs: f(1, 1, ([n]) => Math.abs(numero(n))),
  raiz: f(1, 1, ([n]) => limpia(Math.sqrt(numero(n)))),
  resto: f(2, 2, ([a, b]) => ((numero(a) % numero(b)) + numero(b)) % numero(b)),
  limita: f(3, 3, ([n, a, b]) => Math.min(numero(b), Math.max(numero(a), numero(n)))),
  logaritmo: f(1, 2, ([n, b]) => limpia(b === undefined ? Math.log(numero(n)) : Math.log(numero(n)) / Math.log(numero(b)))),
  seno: f(1, 1, ([n]) => limpia(Math.sin((numero(n) * Math.PI) / 180))),
  coseno: f(1, 1, ([n]) => limpia(Math.cos((numero(n) * Math.PI) / 180))),
  tangente: f(1, 1, ([n]) => limpia(Math.tan((numero(n) * Math.PI) / 180))),
  pi: f(0, 0, () => Math.PI),
  si: { min: 2, max: 3, perezosa: true },
  vacio: f(1, 1, ([v]) => v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length)),
  numero: f(1, 1, ([v]) => numero(v)),
  // listas
  suma: l(1, 2, (xs, por) => limpia(nums(xs.map(por)).reduce((a, b) => a + b, 0))),
  media: l(1, 2, (xs, por) => {
    const n = nums(xs.map(por));
    return n.length ? limpia(n.reduce((a, b) => a + b, 0) / n.length) : NaN;
  }),
  cuenta: l(1, 2, (xs, por, hay) => (hay ? xs.filter((x, i) => cierto(por(x, i))).length : xs.length)),
  filtra: l(2, 2, (xs, por) => xs.filter((x, i) => cierto(por(x, i)))),
  mapa: l(2, 2, (xs, por) => xs.map(por)),
  ordena: l(1, 2, (xs, por) => xs.map((x, i) => [por(x, i), i, x]).sort((a, b) => compara(a[0], b[0]) || a[1] - b[1]).map((x) => x[2])),
  busca: l(2, 2, (xs, por) => xs.find((x, i) => cierto(por(x, i))) ?? null),
  posicion: l(2, 2, (xs, por) => xs.findIndex((x, i) => cierto(por(x, i)))),
  alguna: l(1, 2, (xs, por) => xs.some((x, i) => cierto(por(x, i)))),
  todas: l(1, 2, (xs, por) => xs.every((x, i) => cierto(por(x, i)))),
  el_mayor: l(1, 2, (xs, por) => xs.map((x, i) => [por(x, i), x]).reduce((a, b) => (a && compara(a[0], b[0]) >= 0 ? a : b), null)?.[1] ?? null),
  el_menor: l(1, 2, (xs, por) => xs.map((x, i) => [por(x, i), x]).reduce((a, b) => (a && compara(a[0], b[0]) <= 0 ? a : b), null)?.[1] ?? null),
  max: { min: 1, max: 20, filas: 2, fn: (xs, por) => { const n = nums(xs.map(por)); return n.length ? Math.max(...n) : 0; }, sueltos: (a) => { const n = variosONums(a); return n.length ? Math.max(...n) : 0; } },
  min: { min: 1, max: 20, filas: 2, fn: (xs, por) => { const n = nums(xs.map(por)); return n.length ? Math.min(...n) : 0; }, sueltos: (a) => { const n = variosONums(a); return n.length ? Math.min(...n) : 0; } },
  invierte: f(1, 1, ([x]) => lista(x).slice().reverse()),
  primeros: f(2, 2, ([x, n]) => lista(x).slice(0, Math.max(0, numero(n)))),
  ultimos: f(2, 2, ([x, n]) => (numero(n) > 0 ? lista(x).slice(-numero(n)) : [])),
  trozo: f(2, 3, ([x, a, b]) => (typeof x === 'string' ? x : lista(x)).slice(numero(a), b === undefined ? undefined : numero(b))),
  contiene: f(2, 2, ([x, v]) => (Array.isArray(x) ? x.some((y) => igual(y, v)) : enTexto(x).toLowerCase().includes(enTexto(v).toLowerCase()))),
  unicos: f(1, 1, ([x]) => lista(x).filter((v, i, a) => a.findIndex((y) => igual(y, v)) === i)),
  junta: f(1, 2, ([x, s = ', ']) => lista(x).map(enTexto).join(enTexto(s))),
  une: f(1, 6, (xs) => xs.flatMap(lista)),
  rango: f(2, 3, ([a, b, p = 1]) => {
    const [de, a2, paso] = [numero(a), numero(b), Math.abs(numero(p)) || 1];
    const out = [];
    if (![de, a2, paso].every(Number.isFinite)) return out;
    for (let n = de; de <= a2 ? n <= a2 + 1e-9 : n >= a2 - 1e-9; n += de <= a2 ? paso : -paso) {
      out.push(limpia(n));
      if (out.length >= MAX_LISTA) break;
    }
    return out;
  }),
  repite: f(2, 2, ([v, n]) => Array.from({ length: Math.max(0, Math.min(MAX_LISTA, Math.floor(numero(n)) || 0)) }, () => v)),
  // textos
  largo: f(1, 1, ([v]) => (Array.isArray(v) ? v.length : enTexto(v).length)),
  mayusculas: f(1, 1, ([v]) => enTexto(v).toLocaleUpperCase('es')),
  minusculas: f(1, 1, ([v]) => enTexto(v).toLocaleLowerCase('es')),
  recorta: f(1, 1, ([v]) => enTexto(v).trim()),
  parte: f(2, 2, ([v, s]) => (enTexto(s) === '' ? [...enTexto(v)] : enTexto(v).split(enTexto(s)).map((x) => x.trim())).slice(0, MAX_LISTA)),
  sustituye: f(3, 3, ([v, a, b]) => (enTexto(a) ? enTexto(v).split(enTexto(a)).join(enTexto(b)) : enTexto(v))),
  // cómo se enseña
  euros: f(1, 2, ([n, d]) => {
    const x = numero(n);
    return `${cifra(x, d === undefined ? (Math.abs(x - Math.round(x)) < 0.005 ? 0 : 2) : numero(d))} €`;
  }),
  num: f(1, 2, ([n, d]) => cifra(numero(n), d === undefined ? undefined : numero(d))),
  // sin decimales pedidos, los justos para no engañar: 21 %, 1,5 %, 0,35 %
  pct: f(1, 2, ([n, d]) => {
    const x = numero(n);
    const p = Math.abs(x) < 1 ? 100 : 10;
    return `${d === undefined ? cifra(Math.round(x * p) / p) : cifra(x, numero(d))} %`;
  }),
  duracion: f(1, 1, ([s]) => duracion(numero(s))),
  // fechas
  hoy: f(0, 0, (_, c) => reloj(c).fecha),
  hora: f(0, 0, (_, c) => reloj(c).hora),
  suma_dias: f(2, 2, ([a, n]) => aFecha(dia(a) + Math.round(numero(n)) * DIA)),
  suma_meses: f(2, 2, ([a, n]) => {
    const t = dia(a);
    if (Number.isNaN(t)) return null;
    const d = new Date(t);
    const meta = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + Math.round(numero(n)) + 1, 0));
    return aFecha(Date.UTC(meta.getUTCFullYear(), meta.getUTCMonth(), Math.min(d.getUTCDate(), meta.getUTCDate())));
  }),
  dias_entre: f(2, 2, ([a, b]) => Math.round((dia(b) - dia(a)) / DIA)),
  suma_minutos: f(2, 2, ([h, n]) => {
    const m = minutos(h);
    if (!Number.isFinite(m + numero(n))) return null;
    const t = (((m + Math.round(numero(n))) % 1440) + 1440) % 1440;
    return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
  }),
  minutos_entre: f(2, 2, ([a, b]) => {
    const d = minutos(b) - minutos(a);
    return d < 0 ? d + 1440 : d; // pasa la medianoche
  }),
  dia_semana: f(1, 1, ([a]) => DIAS[new Date(dia(a)).getUTCDay()] ?? ''),
  dia_mes: f(1, 1, ([a]) => new Date(dia(a)).getUTCDate()),
  mes: f(1, 1, ([a]) => new Date(dia(a)).getUTCMonth() + 1),
  ano: f(1, 1, ([a]) => new Date(dia(a)).getUTCFullYear()),
  // una fecha lejana lleva el año en vez del día de la semana
  fecha: f(1, 1, ([a], c) => {
    const t = dia(a);
    if (Number.isNaN(t)) return '';
    const d = new Date(t);
    if (Math.abs(t - dia(reloj(c).fecha)) > 300 * DIA) return `${d.getUTCDate()} ${MESES[d.getUTCMonth()].slice(0, 3)} ${d.getUTCFullYear()}`;
    return `${DIAS[d.getUTCDay()].slice(0, 3)} ${d.getUTCDate()} ${MESES[d.getUTCMonth()].slice(0, 3)}`;
  }),
  // azar: solo dentro de acciones
  azar: { min: 2, max: 2, azar: true, fn: ([a, b], c) => {
    const [x, y] = [Math.ceil(numero(a)), Math.floor(numero(b))];
    return Number.isFinite(x + y) ? x + Math.floor(c.azar() * (Math.max(x, y) - x + 1)) : 0;
  } },
  elige: { min: 1, max: 1, azar: true, fn: ([x], c) => (lista(x).length ? lista(x)[Math.floor(c.azar() * lista(x).length)] : null) },
  baraja: { min: 1, max: 1, azar: true, fn: ([x], c) => {
    const a = lista(x).slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(c.azar() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  } },
  // tableros: de_partida(partida, 'dado'), 'turno', 'gana', 'fin' o 'ganadas'
  de_partida: f(2, 2, ([t, que]) => dePartida(t, que)),
  // cronómetros
  quedan: { min: 1, max: 1, crono: true },
  lleva: { min: 1, max: 1, crono: true },
  en_marcha: { min: 1, max: 1, crono: true },
};

// ---------- evaluación ----------
const suelto = (v) => (typeof v === 'string' && v !== '') || typeof v === 'number';
const entera = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
/** `ctx`: { busca(nombre) → valor | undefined, crono(nombre, función), ahora, zona, azar?, gasto: {n}, pierde?(nombre, fila) } */
export function evalua(ast, ctx, filas = null) {
  if (++ctx.gasto.n > MAX_PASOS) throw new FormulaError('La herramienta tarda demasiado en calcularse');
  switch (ast.k) {
    case 'lit':
      return ast.v;
    case 'id': {
      for (let e = filas; e; e = e.fuera) if (tiene(e.v, ast.v)) return e.v[ast.v];
      const v = ctx.busca(ast.v);
      if (v === undefined) ctx.pierde?.(ast.v, filas?.v.fila);
      return v === undefined ? null : v;
    }
    case 'campo': {
      const o = evalua(ast.a, ctx, filas);
      // «fuera.fila» y «fuera.indice», aunque la de fuera sea un valor suelto
      if (ast.a.k === 'id' && ast.a.v === 'fuera' && filas?.fuera && (ast.nombre === 'fila' || ast.nombre === 'indice')) return filas.fuera.v[ast.nombre];
      if (Array.isArray(o)) return ast.nombre === 'largo' ? o.length : o.map((x) => (tiene(x, ast.nombre) ? x[ast.nombre] : null));
      if (tiene(o, ast.nombre)) return o[ast.nombre];
      if (o !== null && o !== undefined) ctx.pierde?.(ast.nombre, o);
      return null;
    }
    case 'indice': {
      const o = evalua(ast.a, ctx, filas);
      const i = evalua(ast.i, ctx, filas);
      if (Array.isArray(o) || typeof o === 'string') {
        const n = numero(i);
        return (Array.isArray(o) ? o : [...o])[n < 0 ? o.length + n : n] ?? null;
      }
      return tiene(o, String(i)) ? o[String(i)] : null;
    }
    case 'lista':
      return ast.items.map((x) => evalua(x, ctx, filas));
    case 'si':
      return evalua(cierto(evalua(ast.c, ctx, filas)) ? ast.a : ast.b, ctx, filas);
    case 'un': {
      const a = evalua(ast.a, ctx, filas);
      return ast.op === '!' ? !cierto(a) : -numero(a);
    }
    case 'bin': {
      const a = evalua(ast.a, ctx, filas);
      if (ast.op === '&&') return cierto(a) ? cierto(evalua(ast.b, ctx, filas)) : false;
      if (ast.op === '||') return cierto(a) ? true : cierto(evalua(ast.b, ctx, filas));
      const b = evalua(ast.b, ctx, filas);
      // mapa(nombres, suma(filtra(gastos, quien == fila), euros)): comparar la fila de gastos con un texto no tiene
      // sentido, así que ese «fila» es el nombre, el de fuera
      if (ast.op === '==' || ast.op === '!=') {
        const f = entera(a) && suelto(b) && ast.a.k === 'id' && ast.a.v === 'fila' ? b : entera(b) && suelto(a) && ast.b.k === 'id' && ast.b.v === 'fila' ? a : null;
        if (f !== null) for (let e = filas?.fuera; e; e = e.fuera) if (suelto(e.v.fila)) return igual(f, e.v.fila) === (ast.op === '==');
      }
      if (ctx.pierde && (ast.op === '==' || ast.op === '!=') && ((suelto(a) && entera(b)) || (suelto(b) && entera(a)))) ctx.pierde('', suelto(a) ? a : b);
      switch (ast.op) {
        case '==': return igual(a, b);
        case '!=': return !igual(a, b);
        case '<': return compara(a, b) < 0;
        case '<=': return compara(a, b) <= 0;
        case '>': return compara(a, b) > 0;
        case '>=': return compara(a, b) >= 0;
        case '+': {
          if (Array.isArray(a) || Array.isArray(b)) {
            if (Array.isArray(a) && Array.isArray(b)) return a.concat(b).slice(0, MAX_LISTA);
          }
          const texto = (v) => typeof v === 'string' && !esNum(v) && v !== '';
          return texto(a) || texto(b) || (typeof a === 'string' && typeof b === 'string') ? (enTexto(a) + enTexto(b)).slice(0, MAX_TEXTO) : limpia(numero(a) + numero(b));
        }
        case '-': return limpia(numero(a) - numero(b));
        case '*': return limpia(numero(a) * numero(b));
        case '/': return numero(b) === 0 ? NaN : limpia(numero(a) / numero(b));
        case '%': return numero(b) === 0 ? NaN : limpia(numero(a) % numero(b));
        case '^': return limpia(numero(a) ** numero(b));
      }
      break;
    }
    case 'fn': {
      const d = FUNCIONES[ast.f];
      if (d.perezosa) return cierto(evalua(ast.args[0], ctx, filas)) ? evalua(ast.args[1], ctx, filas) : ast.args[2] ? evalua(ast.args[2], ctx, filas) : null;
      if (d.crono) {
        const a = ast.args[0];
        const n = a.k === 'id' || a.k === 'lit' ? a.v : null;
        return ctx.crono(n, ast.f);
      }
      if (d.azar && !ctx.azar) throw new FormulaError(`«${ast.f}» solo se puede usar dentro de una acción`);
      if (d.filas) {
        const xs = evalua(ast.args[0], ctx, filas);
        if (d.filas === 2 && (ast.args.length !== 2 || !Array.isArray(xs))) return d.sueltos([xs, ...ast.args.slice(1).map((x) => evalua(x, ctx, filas))]);
        const por = ast.args[1];
        const v = lista(xs);
        ctx.gasto.n += v.length;
        // max(lista, 0): lo segundo es un número suelto, no un campo
        if (d.filas === 2 && por.k === 'lit') return d.sueltos([...v, por.v]);
        return d.fn(v, por ? (x, i) => evalua(por, ctx, ambito(x, i, filas)) : (x) => x, !!por);
      }
      const args = ast.args.map((x) => evalua(x, ctx, filas));
      for (const x of args) if (Array.isArray(x)) ctx.gasto.n += x.length;
      const r = d.fn(args, ctx);
      return typeof r === 'string' ? r.slice(0, MAX_TEXTO) : Array.isArray(r) ? r.slice(0, MAX_LISTA) : r;
    }
  }
  throw new FormulaError('Fórmula rota');
}

/** Lo que se ve dentro de una fila: sus campos, `fila`, `indice` (desde 0) y, si está dentro de otra, `fuera`. */
export function ambito(fila, indice, fuera = null) {
  const v = Object.create(null);
  if (fila && typeof fila === 'object' && !Array.isArray(fila)) for (const k of Object.keys(fila)) v[k] = fila[k];
  v.fila = fila;
  v.indice = indice;
  // la de fuera es la fila; si es un valor suelto (un nombre, un número), el propio valor
  if (fuera) v.fuera = entera(fuera.v.fila) ? fuera.v : fuera.v.fila;
  return { v, fuera };
}

// ---------- textos con fórmulas: «Total: {euros(total)}» ----------
const plantillas = new Map();
export function analizaTexto(t) {
  const src = String(t ?? '');
  const listo = plantillas.get(src);
  if (listo) return listo;
  const partes = [];
  let i = 0;
  while (i < src.length) {
    const a = src.indexOf('{', i);
    if (a < 0) {
      partes.push(src.slice(i));
      break;
    }
    if (a > i) partes.push(src.slice(i, a));
    // la llave que cierra, sin contar las que van entre comillas
    let j = a + 1;
    let comilla = '';
    for (; j < src.length; j++) {
      const c = src[j];
      if (comilla) {
        if (c === '\\') j++;
        else if (c === comilla) comilla = '';
      } else if (c === "'" || c === '"') comilla = c;
      else if (c === '}') break;
    }
    if (j >= src.length) throw new FormulaError(`Falta cerrar la llave en «${src.slice(a, a + 40)}»`);
    partes.push(analiza(src.slice(a + 1, j)));
    i = j + 1;
  }
  if (plantillas.size > 5000) plantillas.clear();
  plantillas.set(src, partes);
  return partes;
}
export function escribe(t, ctx, filas) {
  return analizaTexto(t).map((p) => (typeof p === 'string' ? p : enTexto(evalua(p, ctx, filas)))).join('').slice(0, MAX_TEXTO);
}
