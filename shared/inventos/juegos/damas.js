// Damas españolas: el peón anda y come solo hacia delante, la dama vuela, comer es obligatorio y hay que comer lo más
// posible (ley de la cantidad) y, a igual número, más damas (ley de la calidad). Quien no puede mover, pierde.
import { azarDe, casillas, deDos, enDos, entre, lista, llano, no, nombre } from './comun.js';

// se juega en las casillas claras: la calle (la diagonal grande) acaba a la derecha de cada uno
const JUEGA = Array.from({ length: 64 }, (_, c) => c).filter((c) => ((c >> 3) + (c & 7)) % 2 === 1);
const CALLE = [7, 14, 21, 28, 35, 42, 49, 56];
const LETRA = { 0: '.', 1: 'b', 2: 'B', '-1': 'n', '-2': 'N' };
const DE_LETRA = { '.': 0, b: 1, B: 2, n: -1, N: -2 };
/** VA[dirección][casilla]: las casillas que hay desde ahí en esa diagonal. 0 y 1 suben (blancas); 2 y 3 bajan. */
const VA = [[1, -1], [1, 1], [-1, -1], [-1, 1]].map(([df, dc]) => Array.from({ length: 64 }, (_, c) => {
  const out = [];
  for (let f = (c >> 3) + df, k = (c & 7) + dc; f >= 0 && f < 8 && k >= 0 && k < 8; f += df, k += dc) out.push(f * 8 + k);
  return out;
}));
const [TODAS, SUBE, BAJA] = [[0, 1, 2, 3], [0, 1], [2, 3]];

export const leeTablero = (t) => {
  const b = new Int8Array(64);
  JUEGA.forEach((c, i) => (b[c] = DE_LETRA[t[i]] ?? 0));
  return b;
};
const escribeTablero = (b) => JUEGA.map((c) => LETRA[b[c]]).join('');

/** Las jugadas legales de `turno` (1 o -1): { por: [casillas donde se apoya], come: [casillas comidas] }. */
export function legales(b, turno) {
  let mejores = [];
  let [mas, masDamas] = [1, 0];
  const camino = [];
  const comidas = [];
  const sigue = (c, dama, damas) => {
    let puede = false;
    for (const d of dama ? TODAS : turno > 0 ? SUBE : BAJA) {
      const raya = VA[d][c];
      let i = 0;
      if (dama) while (i < raya.length && !b[raya[i]]) i++;
      const presa = raya[i];
      // lo comido se retira al acabar: mientras tanto estorba, y no se puede saltar dos veces
      if (presa === undefined || b[presa] * turno >= 0 || comidas.includes(presa)) continue;
      for (let k = i + 1; k < raya.length && !b[raya[k]]; k++) {
        puede = true;
        comidas.push(presa);
        camino.push(raya[k]);
        sigue(raya[k], dama, damas + (Math.abs(b[presa]) === 2 ? 1 : 0));
        camino.pop();
        comidas.pop();
        if (!dama) break;
      }
    }
    if (puede || !comidas.length || comidas.length < mas || (comidas.length === mas && damas < masDamas)) return;
    if (comidas.length > mas || damas > masDamas) mejores = [];
    [mas, masDamas] = [comidas.length, damas];
    mejores.push({ por: camino.slice(), come: comidas.slice() });
  };
  for (const c of JUEGA) if (b[c] * turno > 0) {
    const p = b[c];
    b[c] = 0;
    camino.push(c);
    sigue(c, Math.abs(p) === 2, 0);
    camino.pop();
    b[c] = p;
  }
  if (mejores.length) {
    // dos caminos que acaban en el mismo sitio y comen lo mismo son la misma jugada
    const vistas = new Set();
    return mejores.filter((m) => {
      const k = `${m.por[0]} ${m.por.at(-1)} ${m.come.slice().sort()}`;
      return !vistas.has(k) && vistas.add(k);
    });
  }
  for (const c of JUEGA) if (b[c] * turno > 0) {
    const dama = Math.abs(b[c]) === 2;
    for (const d of dama ? TODAS : turno > 0 ? SUBE : BAJA) for (const a of VA[d][c]) {
      if (b[a]) break;
      mejores.push({ por: [c, a], come: [] });
      if (!dama) break;
    }
  }
  return mejores;
}
/** Hace la jugada en una copia del tablero. */
export function mueve(b, m) {
  const n = b.slice();
  const [de, a] = [m.por[0], m.por.at(-1)];
  const p = n[de];
  n[de] = 0;
  for (const c of m.come) n[c] = 0;
  n[a] = p === 1 && a > 55 ? 2 : p === -1 && a < 8 ? -2 : p;
  return n;
}

// ---------- pensar ----------
const GANA = 20000;
const BASTA = Symbol('basta');
function valora(b, turno) {
  let v = 0;
  let [pb, pn, db, dn] = [0, 0, 0, 0];
  for (const c of JUEGA) {
    const p = b[c];
    if (!p) continue;
    const f = c >> 3;
    const centro = (c & 7) > 1 && (c & 7) < 6 ? 3 : 0;
    if (p === 1) { pb++; v += 100 + f * 4 + (f === 0 ? 10 : 0) + centro; }
    else if (p === -1) { pn++; v -= 100 + (7 - f) * 4 + (f === 7 ? 10 : 0) + centro; }
    else if (p === 2) { db++; v += 330 + centro * 2; }
    else { dn++; v -= 330 + centro * 2; }
  }
  // la calle con dama no se pierde, y quien va ganando prefiere cambiar piezas
  if (db + dn) for (const c of CALLE) if (Math.abs(b[c]) === 2) v += b[c] * 15;
  const [tb, tn] = [pb + 3 * db, pn + 3 * dn];
  if (tb !== tn) v += Math.round(((tb - tn) * 60) / (tb + tn));
  return v * turno;
}
export function busca(b, turno, { nodos, ms = 800, hondo = 40, vistas = null }) {
  let n = 0;
  const fin = Date.now() + ms;
  const mira = (t_, q, quedan, alfa, beta, ply) => {
    if (++n >= nodos || ((n & 511) === 0 && Date.now() > fin)) throw BASTA;
    const js = legales(t_, q);
    if (!js.length) return ply - GANA;
    // con algo que comer no se para a valorar: es obligatorio
    if (quedan <= 0 && (!js[0].come.length || ply > 30)) return valora(t_, q);
    for (const m of js) {
      const v = -mira(mueve(t_, m), -q, js.length === 1 ? quedan : quedan - 1, -beta, -alfa, ply + 1);
      if (v > alfa) alfa = v;
      if (alfa >= beta) break;
    }
    return alfa;
  };
  let xs = legales(b, turno).map((m) => ({ m, v: 0 }));
  try {
    for (let d = 1; d <= hondo && xs.length > 1; d++) {
      const esta = [];
      let alfa = -GANA * 2;
      for (const { m } of xs) {
        const b2 = mueve(b, m);
        const v = vistas?.has(escribeTablero(b2) + -turno) ? 0 : -mira(b2, -turno, d - 1, -GANA * 2, -alfa, 1);
        esta.push({ m, v });
        if (v > alfa) alfa = v;
      }
      xs = esta.map((x, i) => ({ ...x, i })).sort((x, y) => y.v - x.v || x.i - y.i);
      if (Math.abs(xs[0].v) > GANA - 100) break;
    }
  } catch (err) {
    if (err !== BASTA) throw err;
  }
  return xs;
}

// ---------- la partida ----------
// b: el tablero en la última jugada sin vuelta atrás · h: jugadas de dama desde entonces · r3: jugadas de tres damas contra una
const signo = (e) => (e.t ? -1 : 1);
function abre(e) {
  let b = leeTablero(e.b);
  let turno = signo(e) * (e.h.length % 4 ? -1 : 1);
  const vistas = new Map([[escribeTablero(b) + turno, 1]]);
  for (const [de, a] of deDos(e.h)) {
    b = mueve(b, { por: [de, a], come: [] });
    turno = -turno;
    const k = escribeTablero(b) + turno;
    vistas.set(k, (vistas.get(k) ?? 0) + 1);
  }
  return { b, vistas };
}
const id = (m) => m.por.map(nombre).join('-');
const nombreDe = (b, m) => `${Math.abs(b[m.por[0]]) === 2 ? 'dama' : 'peón'} de ${nombre(m.por[0])} a ${nombre(m.por.at(-1))}${m.come.length ? (m.come.length > 1 ? ` y come ${m.come.length}` : ' y come una') : ''}`;
function tresContraUna(b) {
  const n = { 1: 0, 2: 0, '-1': 0, '-2': 0, 0: 0 };
  for (const c of JUEGA) n[b[c]]++;
  if (n[1] || n[-1]) return false;
  const fuerte = n[2] === 3 && n[-2] === 1 ? 2 : n[-2] === 3 && n[2] === 1 ? -2 : 0;
  return !!fuerte && CALLE.some((c) => b[c] === fuerte);
}

export default {
  bandos: ['blancas', 'negras'],
  nueva: () => ({ t: 0, b: 'b'.repeat(12) + '.'.repeat(8) + 'n'.repeat(12), h: '', r3: 0, u: [] }),
  valida: (e) => typeof e.b === 'string' && /^[.bBnN]{32}$/.test(e.b) && typeof e.h === 'string' && e.h.length <= 90 && Number.isInteger(e.r3),
  cuadra: ([por, come, dicho]) => [por, come].every((x) => Array.isArray(x) && x.length <= 14 && x.every((c) => entre(c, 0, 63))) && por.length > 1 && typeof dicho === 'string' && dicho.length <= 80,
  fichas(e) {
    const { b } = abre(e);
    return JUEGA.filter((c) => b[c]).map((c) => ({ c, que: Math.abs(b[c]) === 2 ? 'dama' : 'peon', de: b[c] > 0 ? 0 : 1, nombre: Math.abs(b[c]) === 2 ? `dama ${b[c] > 0 ? 'blanca' : 'negra'}` : `peón ${b[c] > 0 ? 'blanco' : 'negro'}` }));
  },
  jugadas(e) {
    const { b } = abre(e);
    return legales(b, signo(e)).map((m) => ({ id: id(m), de: m.por[0], a: m.por.at(-1), pasa: m.por.slice(1, -1), quita: m.come, come: m.come.length > 0, nombre: nombreDe(b, m) }));
  },
  juega(e, cual) {
    const { b, vistas } = abre(e);
    const m = legales(b, signo(e)).find((x) => id(x) === cual);
    if (!m) return null;
    const dama = Math.abs(b[m.por[0]]) === 2;
    const b2 = mueve(b, m);
    const nuevo = { ...e, t: 1 - e.t, u: [m.por, m.come, nombreDe(b, m), !dama && Math.abs(b2[m.por.at(-1)]) === 2 ? 1 : 0] };
    if (m.come.length || !dama) Object.assign(nuevo, { b: escribeTablero(b2), h: '' });
    else nuevo.h = e.h + enDos(m.por[0], m.por[1]);
    nuevo.r3 = tresContraUna(b2) ? (tresContraUna(b) ? e.r3 + 1 : 0) : 0;
    const veces = nuevo.h ? (vistas.get(escribeTablero(b2) + signo(nuevo)) ?? 0) + 1 : 1;
    if (!legales(b2, signo(nuevo)).length) Object.assign(nuevo, { f: e.t, r: b2.some((p) => p * signo(nuevo) > 0) ? 'Sin jugadas posibles' : 'Sin piezas' });
    else if (veces >= 3) Object.assign(nuevo, { f: -1, r: 'La misma posición por tercera vez' });
    else if (nuevo.r3 >= 24) Object.assign(nuevo, { f: -1, r: 'Tres damas contra una y doce jugadas sin comerla' });
    else if (nuevo.h.length >= 80) Object.assign(nuevo, { f: -1, r: 'Veinte jugadas cada uno sin comer ni mover un peón' });
    return nuevo;
  },
  ultimo(e, J) {
    if (!e.u.length) return { texto: '', pasos: [], marca: [], aviso: -1 };
    const [por, come, dicho, corona] = e.u;
    return { texto: `${J.nombre(1 - e.t)}: ${dicho}${corona ? ' y corona dama' : ''}`, pasos: [{ por, quita: come }], marca: [por[0], por.at(-1)], aviso: -1 };
  },
  suena: (e) => (e.u[3] ? 'bien' : 'toque'),
  notas(e) {
    const n = [0, 0];
    for (const f of this.fichas(e)) n[f.de]++;
    return n.map((x) => `${x} ${x === 1 ? 'pieza' : 'piezas'}`);
  },
  va(e, J) {
    const n = [0, 0];
    for (const f of this.fichas(e)) n[f.de] += f.que === 'dama' ? 3 : 1;
    return n[0] === n[1] ? 'Van iguales' : `${J.va(n[0] > n[1] ? 0 : 1)}, contando cada dama como tres peones`;
  },
  describe(e, J) {
    const fs = this.fichas(e);
    const de = (q, que) => fs.filter((f) => f.de === q && f.que === que).map((f) => nombre(f.c)).join(' ');
    return [0, 1].map((q) => `${['Blancas', 'Negras'][q]} (${J.nombre(q)}): peones ${de(q, 'peon') || 'ninguno'}${de(q, 'dama') ? `, damas ${de(q, 'dama')}` : ''}`)
      .concat(e.f === null && this.jugadas(e)[0]?.come ? [`Es obligatorio comer: ${this.jugadas(e).slice(0, 6).map((j) => j.nombre).join('; ')}`] : []);
  },
  piensa(e, nivel, texto) {
    const { b, vistas } = abre(e);
    const js = legales(b, signo(e));
    const r = azarDe(texto);
    if (nivel === 0) return id(r() < 0.4 ? js[Math.floor(r() * js.length)] : busca(b, signo(e), { nodos: 200, hondo: 1 })[0].m);
    return id(busca(b, signo(e), nivel === 1 ? { nodos: 1500, hondo: 4, vistas } : { nodos: 30_000, vistas })[0].m);
  },
  entiende(e, dicho) {
    const { b } = abre(e);
    const js = legales(b, signo(e));
    const t = llano(dicho);
    const cs = casillas(dicho);
    const casa = (m) => {
      const [de, a] = [m.por[0], m.por.at(-1)];
      if (/\bpeon/.test(t) && Math.abs(b[de]) !== 1) return false;
      if (/\bdama/.test(t) && Math.abs(b[de]) !== 2) return false;
      if (!cs.length) return m.come.length > 0 && /\bcom[eao]|\bcaptur|\bmat/.test(t);
      if (cs.length === 1) return de === cs[0] || a === cs[0];
      return de === cs[0] && a === cs.at(-1) && cs.slice(1, -1).every((c) => m.por.includes(c) || m.come.includes(c));
    };
    const ms = js.filter(casa);
    if (ms.length === 1) return id(ms[0]);
    if (ms.length) return no(`Puede ser ${lista(ms.slice(0, 6).map((m) => (m.por.length > 2 ? m.por.map(nombre).join(', ') : `de ${nombre(m.por[0])} a ${nombre(m.por.at(-1))}`)))}`);
    if (!cs.length) return no('Di de qué casilla a cuál, como «de d3 a e4»');
    if (js[0]?.come.length) return no(`Es obligatorio comer${js[0].come.length > 1 ? ', y lo más posible' : ''}: ${lista(js.slice(0, 5).map((m) => `de ${nombre(m.por[0])} a ${nombre(m.por.at(-1))}`))}`);
    const suyas = js.filter((m) => m.por[0] === cs[0]).map((m) => nombre(m.por[1]));
    return no(`Esa jugada no se puede${suyas.length ? `. Desde ${nombre(cs[0])} puede ir a ${lista(suyas)}` : ''}`);
  },
};
