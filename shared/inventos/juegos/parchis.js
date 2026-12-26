// Parchís español, de 2 a 4: se sale con 5 (obligatorio), barreras, seguros, comer cuenta 20, llegar cuenta 10, el 6 repite
// (vale 7 con todas fuera y obliga a abrir barrera) y al tercer 6 la última ficha movida vuelve a casa.
// Lo que solo se puede hacer de una manera se hace solo; si hay varias, elige quien juega.
import { SEGUROS } from './casillas.js';
import { azarDe, CIFRA, entre, lista, llano, no, siguiente } from './comun.js';

export const COLORES = ['amarillo', 'azul', 'rojo', 'verde'];
const SALIDA = [5, 22, 39, 56];
// lo andado por cada ficha: 0 en casa, 1 su salida, 64 la última antes de su pasillo, 65 a 71 el pasillo y 72 la meta
export const META = 72;
const ULTIMA = 64;
/** Dos juegan enfrente; tres dejan libre el verde. */
export const colores = (n) => (n === 2 ? [0, 2] : [0, 1, 2, 3].slice(0, n));
/** Casilla del tablero (1 a 68) de lo andado por un color; 0 si no está en el recorrido común. */
export const enTablero = (color, p) => (p >= 1 && p <= ULTIMA ? ((SALIDA[color] - 1 + p - 1) % 68) + 1 : 0);
const colorDe = (e, j) => colores(e.n)[j];

/** Quién hay en una casilla común: [[jugador, ficha], …]. */
function hay(e, casilla) {
  const out = [];
  e.p.forEach((fs, j) => fs.forEach((p, i) => p && enTablero(colorDe(e, j), p) === casilla && out.push([j, i])));
  return out;
}
/** ¿Hay barrera ahí? Dos del mismo color. En el pasillo solo pueden ser suyas. */
function barrera(e, j, p) {
  if (p > ULTIMA) return p < META && e.p[j].filter((x) => x === p).length === 2;
  const xs = hay(e, enTablero(colorDe(e, j), p));
  return xs.length === 2 && xs[0][0] === xs[1][0];
}
/** A dónde llega la ficha `i` con `n`, o 0 si no puede. */
function llega(e, j, i, n) {
  const de = e.p[j][i];
  const a = de + n;
  if (!de || a > META) return 0;
  for (let p = de + 1; p <= a; p++) if (barrera(e, j, p)) return 0;
  if (a <= ULTIMA && hay(e, enTablero(colorDe(e, j), a)).length === 2) return 0; // dos distintas en un seguro: no cabe
  return a;
}
/** Las opciones que hay con lo que toca contar: [{ i, a }]. Dos fichas juntas son la misma opción. */
function opciones(e) {
  if (!e.m || e.f !== null) return [];
  const [j, fs] = [e.t, e.p[e.t]];
  if (e.k === 'd' && e.m === 5 && fs.includes(0) && hay(e, SALIDA[colorDe(e, j)]).filter(([q]) => q === j).length < 2) return [{ i: fs.indexOf(0), a: 1 }];
  let out = [];
  fs.forEach((de, i) => {
    const a = llega(e, j, i, e.m);
    if (a && fs.indexOf(de) === i) out.push({ i, a });
  });
  // con un seis hay que abrir la barrera, si se puede
  if (e.k === 'd' && e.d === 6) {
    const abren = out.filter(({ i }) => fs[i] <= ULTIMA && fs.filter((x) => x === fs[i]).length === 2);
    if (abren.length) out = abren;
  }
  return out;
}
const copia = (e) => ({ ...e, p: e.p.map((x) => x.slice()), q: e.q.slice(), o: e.o.slice(), u: e.u.slice() });

/** Mueve y apunta lo que pasa. `e` se cambia. */
function anda(e, i, a) {
  const j = e.t;
  const de = e.p[j][i];
  e.p[j][i] = a;
  e.l = i;
  e.o = [j * 4 + i, ...e.o.filter((x) => x !== j * 4 + i)];
  let comida = -1;
  if (a <= ULTIMA) {
    const casilla = enTablero(colorDe(e, j), a);
    const otras = hay(e, casilla).filter(([q]) => q !== j);
    const llenos = hay(e, casilla).length > 2;
    // en un seguro no se come; salvo al salir de casa si ya había dos: se va la última de las otras que llegó
    if (otras.length && (!SEGUROS.has(casilla) || (de === 0 && llenos))) {
      const orden = ([q, k]) => { const x = e.o.indexOf(q * 4 + k); return x < 0 ? 99 : x; };
      const [q, k] = otras.sort((x, y) => orden(x) - orden(y))[0];
      e.p[q][k] = 0;
      comida = q * 4 + k;
      e.q.push(20);
    }
  }
  if (a === META) e.q.push(10);
  e.u.push(['m', j, i, de, a, comida]);
  if (e.p[j].every((x) => x === META)) Object.assign(e, { f: j, q: [] });
}
/** Sigue solo hasta que haya que elegir o tirar. */
function sigue(e) {
  while (e.f === null) {
    const ops = opciones(e);
    if (ops.length > 1) return e;
    if (ops.length === 1) anda(e, ops[0].i, ops[0].a);
    else if (e.m) e.u.push(['n', e.t, e.m]);
    e.m = 0;
    if (e.f !== null) break;
    if (e.q.length) {
      e.m = e.q.shift();
      e.k = 'x';
      continue;
    }
    if (e.d !== 6 || e.s === 0) pasa(e);
    return e;
  }
  return e;
}
const pasa = (e) => Object.assign(e, { t: (e.t + 1) % e.n, s: 0, l: -1, m: 0, q: [] });

export default {
  bandos: COLORES,
  dado: true,
  colores,
  // p: lo andado · d: dado · m: lo que toca contar (k: 'd' del dado, 'x' de premio) · q: premios que esperan · s: seises · l: última movida · o: orden de llegada
  nueva: (n) => ({ t: 0, p: Array.from({ length: n }, () => [0, 0, 0, 0]), d: 0, m: 0, k: 'd', q: [], s: 0, l: -1, o: [], u: [] }),
  valida: (e) => Array.isArray(e.p) && e.p.length === e.n && e.p.every((fs) => Array.isArray(fs) && fs.length === 4 && fs.every((x) => Number.isInteger(x) && x >= 0 && x <= META)) && e.t < e.n && [e.q, e.o, e.u].every(Array.isArray) && e.q.length <= 8 && e.q.every((x) => entre(x, 1, 20)) && e.o.length <= e.n * 4 && e.o.every((x) => entre(x, 0, e.n * 4 - 1)) && entre(e.m, 0, 20) && entre(e.s, 0, 3) && entre(e.l, -1, 3),
  cuadra: (u, e) => u.length <= 24 && u.every((x) => {
    if (!Array.isArray(x) || !entre(x[1], 0, e.n - 1)) return false;
    const [q, , i, de, a, comida] = x;
    if (q === 't' || q === 'n') return entre(i, 1, 20);
    if (q === '3') return entre(i, -1, 3) && entre(de, 0, META);
    return q === 'm' && entre(i, 0, 3) && entre(de, 0, META) && entre(a, Math.max(de, 1), META) && entre(comida, -1, e.n * 4 - 1);
  }),
  tocaTirar: (e) => e.f === null && !e.m,
  tira(e0) {
    const e = copia(e0);
    const [v, a] = siguiente(e.a);
    e.a = a;
    e.d = 1 + Math.floor(v * 6);
    e.u = [['t', e.t, e.d]];
    e.s = e.d === 6 ? e.s + 1 : 0;
    if (e.s === 3) {
      const p = e.l < 0 ? 0 : e.p[e.t][e.l];
      if (p >= 1 && p <= ULTIMA) {
        e.p[e.t][e.l] = 0;
        e.u.push(['3', e.t, e.l, p]);
      } else e.u.push(['3', e.t, -1, 0]);
      return pasa(e);
    }
    e.m = e.d === 6 && !e.p[e.t].includes(0) ? 7 : e.d;
    e.k = 'd';
    return sigue(e);
  },
  fichas: (e) => e.p.flatMap((fs, j) => fs.map((p, i) => ({ id: j * 4 + i, n: i + 1, de: j, c: sitio(e, j, p), nombre: `ficha ${i + 1} ${COLORES[colorDe(e, j)]}` }))),
  jugadas: (e) => opciones(e).map(({ i, a }) => {
    const p = { ...e, p: e.p.map((x) => x.slice()), q: [], u: [], o: e.o };
    anda(p, i, a);
    const come = p.u[0][5] >= 0;
    return { id: String(i + 1), ficha: e.t * 4 + i, de: sitio(e, e.t, e.p[e.t][i]), a: sitio(e, e.t, a), come, nombre: `ficha ${i + 1}: ${come ? 'come' : a === META ? 'llega a la meta' : a > ULTIMA ? 'al pasillo' : `a la ${enTablero(colorDe(e, e.t), a)}`}` };
  }),
  juega(e0, id) {
    const op = opciones(e0).find((x) => String(x.i + 1) === id);
    if (!op) return null;
    const e = copia(e0);
    e.u = [];
    anda(e, op.i, op.a);
    e.m = 0;
    if (e.f === null && e.q.length) {
      e.m = e.q.shift();
      e.k = 'x';
      return sigue(e);
    }
    if (e.f === null && !(e.d === 6 && e.s)) pasa(e);
    return e;
  },
  ultimo(e, J) {
    const fr = [];
    const pasos = [];
    const marca = [];
    let quien = -1;
    for (const [q, j, i, de, a, comida] of e.u) {
      quien = j;
      if (q === 't') fr.push(`un ${i}`);
      if (q === 'n') fr.push(e.u.some((x) => x[0] === 'm') ? `los ${i} de premio no caben` : 'no puede mover');
      if (q === '3') {
        fr.push(i < 0 ? 'tercer seis y pierde el turno' : `tercer seis: su ficha ${i + 1} vuelve a casa`);
        if (i >= 0) pasos.push({ ficha: j * 4 + i, por: [sitio(e, j, de), sitio(e, j, 0)], vuelve: true });
      }
      if (q !== 'm') continue;
      const c = enTablero(colorDe(e, j), a);
      fr.push(`${de === 0 ? `sale la ficha ${i + 1}` : a === META ? `la ${i + 1} llega a la meta` : a > ULTIMA ? `la ${i + 1} entra en el pasillo` : `la ${i + 1} va a la ${c}`}${comida >= 0 ? ` y come una ${J.de(comida >> 2)}` : ''}`);
      pasos.push({ ficha: j * 4 + i, por: de === 0 ? [sitio(e, j, 0), sitio(e, j, 1)] : Array.from({ length: a - de + 1 }, (_, k) => sitio(e, j, de + k)), come: comida });
      marca.push(sitio(e, j, a));
    }
    return { texto: fr.length ? `${J.nombre(quien)}: ${fr.join('; ')}` : '', pasos, marca, aviso: -1, rodado: e.u[0]?.[0] === 't' };
  },
  suena: (e) => (e.u.some((x) => x[0] === '3') ? 'mal' : e.u.some((x) => x[0] === 'm' && (x[5] >= 0 || x[4] === META)) ? 'bien' : 'toque'),
  pide: (e) => (e.m ? (e.k === 'x' ? `Elige con cuál cuentas ${e.m}` : `Elige qué ficha mueve ${e.m}`) : ''),
  notas: (e) => e.p.map((fs) => `${fs.filter((x) => x === META).length} de 4`),
  va(e, J) {
    const s = e.p.map((fs) => fs.reduce((x, y) => x + y, 0));
    const m = Math.max(...s);
    const ps = s.flatMap((x, i) => (x === m ? [i] : []));
    return ps.length > 1 ? 'Van igualados' : `${J.va(ps[0])}, con ${m} casillas andadas de ${META * 4}`;
  },
  describe: (e, J) => e.p.map((fs, j) => `${J.nombre(j)} (${COLORES[colorDe(e, j)]}): ${fs.map((p, i) => `ficha ${i + 1} ${p === 0 ? 'en casa' : p === META ? 'en la meta' : p > ULTIMA ? `en el pasillo, a ${META - p} de la meta` : `en la ${enTablero(colorDe(e, j), p)}`}`).join(', ')}`),
  piensa(e, nivel, texto) {
    const r = azarDe(texto);
    const ops = opciones(e);
    if (nivel === 0 && r() < 0.6) return String(ops[Math.floor(r() * ops.length)].i + 1);
    const vale = ({ i, a }) => {
      const j = e.t;
      const x = copia(e);
      x.u = [];
      anda(x, i, a);
      let v = x.u[0][5] >= 0 ? 60 + 0.8 * e.p[x.u[0][5] >> 2][x.u[0][5] & 3] : 0;
      if (a === META) v += 45;
      const riesgo = (y) => y.p[j].reduce((s, p) => {
        const c = enTablero(colorDe(y, j), p);
        if (!c || SEGUROS.has(c) || hay(y, c).length === 2) return s;
        // cuántas tiradas de cada contrario la alcanzan
        let n_ = 0;
        y.p.forEach((fs, q) => q !== j && new Set(fs).forEach((de) => { for (const d of [1, 2, 3, 4, 5, 6, 7]) if (de && de + d <= ULTIMA && enTablero(colorDe(y, q), de + d) === c) n_++; }));
        return s + Math.min(n_, 5) * (6 + p * 0.55);
      }, 0);
      v -= riesgo(x) - riesgo(e);
      const c = enTablero(colorDe(e, j), a);
      if (c && hay(x, c).length === 2 && hay(x, c).every(([q]) => q === j)) v += 10;
      if (a > ULTIMA) v += 12;
      return v + a * 0.12 + (nivel === 1 ? r() * 25 : 0);
    };
    return String(ops.map((o) => ({ o, v: vale(o) })).sort((x, y) => y.v - x.v)[0].o.i + 1);
  },
  entiende(e, dicho) {
    const js = this.jugadas(e);
    if (!js.length) no('Primero hay que tirar el dado');
    const t = llano(dicho);
    const todas = lista(js.map((j) => j.nombre), 'o');
    const elige = (xs) => (xs.length === 1 ? xs[0].id : no(xs.length ? `Puede ser ${lista(xs.map((j) => j.nombre))}` : `Esa no se puede mover. Se puede: ${todas}`));
    const deCasilla = /(?:casilla|la)\s+(\d+)\b/.exec(t);
    // «la 2» es la ficha 2; «la de la casilla 23», la que está allí
    if (deCasilla && (Number(deCasilla[1]) > 4 || /casilla/.test(t))) return elige(js.filter((j) => j.de === `c${deCasilla[1]}` || j.a === `c${deCasilla[1]}`));
    if (/\bcom[eao]|\bmat/.test(t)) return elige(js.filter((j) => j.come));
    if (/meta|llegar?\b/.test(t)) return elige(js.filter((j) => j.a.startsWith('m')));
    if (/adelantad|mas cerca|primera de todas/.test(t)) return js.slice().sort((x, y) => e.p[e.t][Number(y.id) - 1] - e.p[e.t][Number(x.id) - 1])[0].id;
    if (/atrasad|mas lejos|retrasad/.test(t)) return js.slice().sort((x, y) => e.p[e.t][Number(x.id) - 1] - e.p[e.t][Number(y.id) - 1])[0].id;
    const n = /\b([1-4])\b/.exec(t)?.[1] ?? t.split(/[^a-z]+/).filter((w) => !['un', 'una', 'uno'].includes(w) || /ficha un|la un/.test(t)).map((w) => CIFRA[w]).find((x) => x >= 1 && x <= 4) ?? (/ultima/.test(t) ? 4 : undefined);
    if (n === undefined) return js.length === 1 ? js[0].id : no(`Di qué ficha: ${todas}`);
    // dos juntas valen igual: si dice la otra, es la misma jugada
    const p = e.p[e.t][Number(n) - 1];
    return elige(js.filter((j) => e.p[e.t][Number(j.id) - 1] === p));
  },
};
/** Nombre de cada sitio: c1…c68 el recorrido, h0…h3 las casas, p<color>_<1 a 7> los pasillos y m<color> las metas. */
export function sitio(e, j, p) {
  const c = colorDe(e, j);
  return p === 0 ? `h${c}` : p === META ? `m${c}` : p > ULTIMA ? `p${c}_${p - ULTIMA}` : `c${enTablero(c, p)}`;
}
