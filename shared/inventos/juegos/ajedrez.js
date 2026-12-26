// Ajedrez entero: enroque, al paso, coronación, jaque, mate, ahogado y tablas (tres repeticiones, 50 jugadas, falta de material).
// Arriba, el motor (tablero de 128 casillas, hacer y deshacer), que sirve para las reglas y para que el ente piense; abajo, el juego.
import { azarDe, casillas, deDos, enDos, entre, lista, llano, no, nombre } from './comun.js';

const [P, N, B, R, Q, K] = [1, 2, 3, 4, 5, 6];
const LETRAS = ' PNBRQK';
const SALTOS = { [N]: [14, 18, 31, 33, -14, -18, -31, -33], [K]: [1, -1, 16, -16, 15, 17, -15, -17], [B]: [15, 17, -15, -17], [R]: [1, -1, 16, -16] };
SALTOS[Q] = SALTOS[K];
const a128 = (c) => c + (c & 56);
const a64 = (s) => (s + (s & 7)) >> 1;
/** Al moverse desde o hasta estas casillas se pierden enroques. 1: blancas corto, 2: blancas largo, 4 y 8: negras. */
const PIERDE = new Uint8Array(128).fill(15);
for (const [c, m] of [[4, 12], [0, 13], [7, 14], [0x74, 3], [0x70, 7], [0x77, 11]]) PIERDE[c] = m;

// una jugada es un número: de (7 bits), a (7), corona (3), clase (2: 1 al paso, 2 enroque, 3 peón dos pasos)
const DE = (m) => m & 127;
const A = (m) => (m >> 7) & 127;
const CORONA = (m) => (m >> 14) & 7;
const CLASE = (m) => m >> 17;
const jug = (de, a, corona = 0, clase = 0) => de | (a << 7) | (corona << 14) | (clase << 17);

// ---------- cuánto vale cada pieza y dónde está mejor (a8 primero, desde las blancas) ----------
const VALE = [0, 100, 320, 330, 500, 900, 0];
const t = (s) => s.trim().split(/\s+/).map(Number);
const SITIO = [null,
  t('0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 20 20 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -20 -20 10 10 5 0 0 0 0 0 0 0 0'),
  t('-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50'),
  t('-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20'),
  t('0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0'),
  t('-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20'),
  t('-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20'),
];
const REY_FINAL = t('-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50');
/** PUNTOS[pieza + 6][casilla de 128], con signo: positivo es bueno para las blancas. */
const PUNTOS = Array.from({ length: 13 }, (_, i) => {
  const out = new Int16Array(128);
  const p = Math.abs(i - 6);
  if (p) for (let c = 0; c < 64; c++) out[a128(c)] = i > 6 ? VALE[p] + SITIO[p][c ^ 56] : -(VALE[p] + SITIO[p][c]);
  return out;
});

export class Posicion {
  constructor(fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0') {
    this.b = new Int8Array(128);
    this.pila = [];
    const [tablero, turno, enroques, paso, reloj] = fen.split(' ');
    let [f, c] = [7, 0];
    for (const x of tablero) {
      if (x === '/') [f, c] = [f - 1, 0];
      else if (x >= '1' && x <= '8') c += Number(x);
      else this.b[f * 16 + c++] = LETRAS.indexOf(x.toUpperCase()) * (x === x.toUpperCase() ? 1 : -1);
    }
    this.turno = turno === 'b' ? -1 : 1;
    this.enroques = ['K', 'Q', 'k', 'q'].reduce((s, x, i) => s | (enroques.includes(x) ? 1 << i : 0), 0);
    this.paso = paso && paso !== '-' ? 'abcdefgh'.indexOf(paso[0]) + (Number(paso[1]) - 1) * 16 : -1;
    this.reloj = Number(reloj) || 0;
    this.rey = { 1: this.b.indexOf(K), '-1': this.b.indexOf(-K) };
    this.puntos = 0;
    for (let s = 0; s < 128; s++) if (this.b[s]) this.puntos += PUNTOS[this.b[s] + 6][s];
  }
  fen() {
    let out = '';
    for (let f = 7; f >= 0; f--) {
      let hueco = 0;
      for (let c = 0; c < 8; c++) {
        const p = this.b[f * 16 + c];
        if (!p) { hueco++; continue; }
        if (hueco) out += hueco;
        hueco = 0;
        out += p > 0 ? LETRAS[p] : LETRAS[-p].toLowerCase();
      }
      if (hueco) out += hueco;
      if (f) out += '/';
    }
    const e = ['K', 'Q', 'k', 'q'].filter((_, i) => this.enroques & (1 << i)).join('') || '-';
    return `${out} ${this.turno > 0 ? 'w' : 'b'} ${e} ${this.paso < 0 ? '-' : nombre(a64(this.paso))} ${this.reloj}`;
  }
  /** ¿Ataca el bando `de` esta casilla? */
  atacada(s, de) {
    const { b } = this;
    for (const d of [15, 17]) {
      const x = s - d * de;
      if (!(x & 0x88) && b[x] === P * de) return true;
    }
    for (const d of SALTOS[N]) if (!((s + d) & 0x88) && b[s + d] === N * de) return true;
    for (const d of SALTOS[K]) if (!((s + d) & 0x88) && b[s + d] === K * de) return true;
    for (const tipo of [B, R]) for (const d of SALTOS[tipo]) for (let x = s + d; !(x & 0x88); x += d) {
      const p = b[x];
      if (!p) continue;
      if (p === tipo * de || p === Q * de) return true;
      break;
    }
    return false;
  }
  enJaque(quien = this.turno) {
    return this.atacada(this.rey[quien], -quien);
  }
  /** Jugadas sin mirar si dejan al rey en jaque. */
  casi(soloCapturas = false) {
    const { b, turno } = this;
    const out = [];
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s] * turno;
      if (p <= 0) continue;
      if (p === P) {
        const fila = s >> 4;
        const ultima = fila === (turno > 0 ? 6 : 1);
        const pon = (a, clase = 0) => {
          if (ultima) for (const c of [Q, N, R, B]) out.push(jug(s, a, c));
          else out.push(jug(s, a, 0, clase));
        };
        const d = 16 * turno;
        if (!b[s + d] && (!soloCapturas || ultima)) {
          pon(s + d);
          if (!soloCapturas && fila === (turno > 0 ? 1 : 6) && !b[s + 2 * d]) pon(s + 2 * d, 3);
        }
        for (const l of [d - 1, d + 1]) {
          const a = s + l;
          if (a & 0x88) continue;
          if (b[a] * turno < 0) pon(a);
          else if (a === this.paso) pon(a, 1);
        }
        continue;
      }
      const largo = p === B || p === R || p === Q;
      for (const d of SALTOS[p]) for (let a = s + d; !(a & 0x88); a += d) {
        const x = b[a] * turno;
        if (x > 0) break;
        if (x < 0 || !soloCapturas) out.push(jug(s, a));
        if (x < 0 || !largo) break;
      }
      if (p === K && !soloCapturas) {
        const [corto, larg] = turno > 0 ? [1, 2] : [4, 8];
        if (this.enroques & corto && !b[s + 1] && !b[s + 2] && !this.atacada(s, -turno) && !this.atacada(s + 1, -turno)) out.push(jug(s, s + 2, 0, 2));
        if (this.enroques & larg && !b[s - 1] && !b[s - 2] && !b[s - 3] && !this.atacada(s, -turno) && !this.atacada(s - 1, -turno)) out.push(jug(s, s - 2, 0, 2));
      }
    }
    return out;
  }
  /** Hace la jugada. false (y no la hace) si deja al propio rey en jaque. */
  haz(m) {
    const { b, turno } = this;
    const [de, a, clase] = [DE(m), A(m), CLASE(m)];
    const p = b[de];
    const donde = clase === 1 ? a - 16 * turno : a;
    const comida = b[donde];
    this.pila.push(m, comida, this.enroques, this.paso, this.reloj, this.puntos);
    let pts = this.puntos - PUNTOS[p + 6][de];
    if (comida) pts -= PUNTOS[comida + 6][donde];
    b[donde] = 0;
    b[de] = 0;
    const queda = CORONA(m) ? CORONA(m) * turno : p;
    b[a] = queda;
    pts += PUNTOS[queda + 6][a];
    if (p === K * turno) this.rey[turno] = a;
    if (clase === 2) {
      const [t0, t1] = a > de ? [a + 1, a - 1] : [a - 2, a + 1];
      b[t1] = b[t0];
      b[t0] = 0;
      pts += PUNTOS[b[t1] + 6][t1] - PUNTOS[b[t1] + 6][t0];
    }
    this.puntos = pts;
    this.enroques &= PIERDE[de] & PIERDE[a];
    this.paso = clase === 3 ? (de + a) >> 1 : -1;
    this.reloj = comida || p === P * turno ? 0 : this.reloj + 1;
    this.turno = -turno;
    if (this.enJaque(turno)) {
      this.deshaz();
      return false;
    }
    return true;
  }
  deshaz() {
    const { b, pila } = this;
    this.puntos = pila.pop();
    this.reloj = pila.pop();
    this.paso = pila.pop();
    this.enroques = pila.pop();
    const comida = pila.pop();
    const m = pila.pop();
    this.turno = -this.turno;
    const { turno } = this;
    const [de, a, clase] = [DE(m), A(m), CLASE(m)];
    b[de] = CORONA(m) ? P * turno : b[a];
    b[a] = 0;
    if (comida) b[clase === 1 ? a - 16 * turno : a] = comida;
    if (b[de] === K * turno) this.rey[turno] = de;
    if (clase === 2) {
      const [t0, t1] = a > de ? [a + 1, a - 1] : [a - 2, a + 1];
      b[t0] = b[t1];
      b[t1] = 0;
    }
  }
  legales() {
    return this.casi().filter((m) => this.haz(m) && (this.deshaz(), true));
  }
  perft(n) {
    let s = 0;
    for (const m of this.casi()) if (this.haz(m)) {
      s += n > 1 ? this.perft(n - 1) : 1;
      this.deshaz();
    }
    return n ? s : 1;
  }
  /** Dos posiciones son la misma si se puede jugar lo mismo: el al paso solo cuenta si alguien puede comer así. */
  clave() {
    const paso = this.paso;
    if (paso >= 0 && !this.legales().some((m) => CLASE(m) === 1)) this.paso = -1;
    const k = this.fen().split(' ').slice(0, 4).join(' ');
    this.paso = paso;
    return k;
  }
  /** Ni con ayuda se puede dar mate: reyes solos, un caballo o alfiles todos del mismo color de casilla. */
  sinMaterial() {
    let caballos = 0;
    const alfiles = [0, 0];
    for (let s = 0; s < 128; s++) {
      const p = Math.abs(this.b[s]);
      if (!p || p === K) continue;
      if (p === N) caballos++;
      else if (p === B) alfiles[((s >> 4) + s) & 1]++;
      else return false;
    }
    return caballos ? caballos === 1 && !alfiles[0] && !alfiles[1] : !alfiles[0] || !alfiles[1];
  }
  /** Lo buena que es para quien mueve. */
  valora() {
    const { b } = this;
    let piezas = 0;
    let blancas = 0;
    let negras = 0;
    const alfiles = [0, 0];
    for (let s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      const p = b[s];
      if (!p || p === P || p === -P || p === K || p === -K) continue;
      if (p > 0) blancas += VALE[p]; else negras += VALE[-p];
      if (p === B) alfiles[0]++;
      if (p === -B) alfiles[1]++;
    }
    piezas = blancas + negras;
    let v = this.puntos + (alfiles[0] > 1 ? 30 : 0) - (alfiles[1] > 1 ? 30 : 0);
    if (piezas <= 2600) {
      const [kb, kn] = [this.rey[1], this.rey[-1]];
      v += REY_FINAL[a64(kb) ^ 56] - SITIO[K][a64(kb) ^ 56] - REY_FINAL[a64(kn)] + SITIO[K][a64(kn)];
      // para rematar: el rey que pierde, al borde, y el que gana, cerca
      const gana = v > 250 ? 1 : v < -250 ? -1 : 0;
      if (gana && (gana > 0 ? negras : blancas) === 0) {
        const p = gana > 0 ? kn : kb;
        const [f, c] = [p >> 4, p & 7];
        const lejos = Math.max(3 - f, f - 4) + Math.max(3 - c, c - 4);
        const cerca = 14 - Math.abs((kb >> 4) - (kn >> 4)) - Math.abs((kb & 7) - (kn & 7));
        v += gana * (lejos * 12 + cerca * 5);
      }
    }
    return v * this.turno;
  }
}

// ---------- pensar ----------
const MATE = 30000;
const BASTA = Symbol('basta');
/** Puntos de cada jugada legal, mirando tan hondo como den de sí `nodos` (y nunca más de `ms`). Deja `pos` a medias: no se puede seguir usando. */
export function busca(pos, { nodos, ms = 800, hondo = 30, vistas = null }) {
  let n = 0;
  const fin = Date.now() + ms;
  const historia = new Int32Array(128 * 128);
  const asesinas = [];
  const orden = (ms_, primera, ply) => {
    const { b } = pos;
    const [k1, k2] = asesinas[ply] ?? [];
    const pts = new Map();
    for (const m of ms_) {
      const come = b[A(m)];
      pts.set(m, m === primera ? 1e9 : come ? 1e7 + Math.abs(come) * 100 - Math.abs(b[DE(m)]) : CORONA(m) === Q ? 9e6 : CLASE(m) === 1 ? 1e7 : m === k1 ? 8e6 : m === k2 ? 7e6 : historia[(m & 16383)]);
    }
    return ms_.sort((x, y) => pts.get(y) - pts.get(x));
  };
  const cuenta = () => {
    if (++n >= nodos || ((n & 1023) === 0 && Date.now() > fin)) throw BASTA;
  };
  const calma = (alfa, beta, ply) => {
    cuenta();
    const v = pos.valora();
    if (v >= beta || ply > 40) return v;
    if (v > alfa) alfa = v;
    for (const m of orden(pos.casi(true), 0, 99)) {
      // comer algo que ni así llega no se mira
      if (!CORONA(m) && v + VALE[Math.abs(pos.b[A(m)]) || P] + 200 < alfa) continue;
      if (!pos.haz(m)) continue;
      const x = -calma(-beta, -alfa, ply + 1);
      pos.deshaz();
      if (x >= beta) return x;
      if (x > alfa) alfa = x;
    }
    return alfa;
  };
  const mira = (quedan, alfa, beta, ply, nula) => {
    if (pos.reloj >= 100 || pos.sinMaterial()) return 0;
    const jaque = pos.enJaque();
    if (jaque) quedan++;
    if (quedan <= 0) return calma(alfa, beta, ply);
    cuenta();
    // dejar pasar el turno: si aun así va de sobra, no hace falta mirar más
    if (nula && !jaque && quedan >= 3 && Math.abs(beta) < MATE - 100 && pos.valora() >= beta) {
      const piezas = pos.b.some((p) => p * pos.turno > P && p * pos.turno < K);
      if (piezas) {
        const { paso } = pos;
        pos.turno = -pos.turno;
        pos.paso = -1;
        let x;
        try {
          x = -mira(quedan - 3, -beta, -beta + 1, ply + 1, false);
        } finally {
          pos.turno = -pos.turno;
          pos.paso = paso;
        }
        if (x >= beta) return beta;
      }
    }
    let hay = false;
    for (const m of orden(pos.casi(), 0, ply)) {
      const callada = !pos.b[A(m)] && !CORONA(m);
      if (!pos.haz(m)) continue;
      let x;
      if (hay && quedan >= 2) {
        x = -mira(quedan - 1, -alfa - 1, -alfa, ply + 1, true);
        if (x > alfa && x < beta) x = -mira(quedan - 1, -beta, -alfa, ply + 1, true);
      } else x = -mira(quedan - 1, -beta, -alfa, ply + 1, true);
      pos.deshaz();
      hay = true;
      if (x > alfa) alfa = x;
      if (alfa >= beta) {
        if (callada) {
          historia[m & 16383] += quedan * quedan;
          if (asesinas[ply]?.[0] !== m) asesinas[ply] = [m, asesinas[ply]?.[0]];
        }
        return alfa;
      }
    }
    if (!hay) return jaque ? ply - MATE : 0;
    return alfa;
  };
  let lista_ = pos.legales().map((m) => ({ m, v: 0 }));
  try {
    for (let d = 1; d <= hondo; d++) {
      const esta = [];
      let alfa = -MATE * 2;
      for (const { m } of lista_) {
        pos.haz(m);
        let x;
        if (vistas?.has(pos.clave())) x = 0;
        else {
          x = esta.length ? -mira(d - 1, -alfa - 1, -alfa, 1, true) : -mira(d - 1, -MATE * 2, -alfa, 1, true);
          if (esta.length && x > alfa) x = -mira(d - 1, -MATE * 2, -alfa, 1, true);
        }
        pos.deshaz();
        esta.push({ m, v: x });
        if (x > alfa) alfa = x;
      }
      // las que no mejoran solo se sabe que son peores: se quedan detrás, en el orden que tenían
      lista_ = esta.map((x, i) => ({ ...x, i })).sort((x, y) => y.v - x.v || x.i - y.i);
      if (Math.abs(lista_[0].v) > MATE - 100 || lista_.length === 1) break;
    }
  } catch (err) {
    if (err !== BASTA) throw err; // se ha parado a media jugada: vale lo de la vuelta anterior
  }
  return lista_;
}

// ---------- la partida ----------
// b: la posición en la última jugada sin vuelta atrás · h: lo jugado desde entonces (dos letras cada una) · u: la última jugada
const PIEZA = [null, ['peón', 'el'], ['caballo', 'el'], ['alfil', 'el'], ['torre', 'la'], ['dama', 'la'], ['rey', 'el']];
const VARIOS = [null, 'peones', 'caballos', 'alfiles', 'torres', 'damas', 'reyes'];
const con = (p) => `${PIEZA[p][1]} ${PIEZA[p][0]}`;
const uci = (m) => nombre(a64(DE(m))) + nombre(a64(A(m))) + (CORONA(m) ? LETRAS[CORONA(m)].toLowerCase() : '');

/** La posición de ahora y las veces que ha salido cada una. */
function abre(e) {
  const pos = new Posicion(e.b);
  const vistas = new Map([[pos.clave(), 1]]);
  for (const [de, a] of deDos(e.h)) {
    const m = pos.casi().find((x) => DE(x) === a128(de) && A(x) === a128(a));
    if (!m || !pos.haz(m)) throw new Error('partida rota');
    const k = pos.clave();
    vistas.set(k, (vistas.get(k) ?? 0) + 1);
  }
  pos.pila.length = 0;
  return { pos, vistas };
}
const nombreDe = (pos, m) => {
  const p = Math.abs(pos.b[DE(m)]);
  if (CLASE(m) === 2) return A(m) > DE(m) ? 'enroque corto' : 'enroque largo';
  const come = CLASE(m) === 1 ? P : Math.abs(pos.b[A(m)]);
  return `${PIEZA[p][0]} ${come ? `por ${PIEZA[come][0]} en` : 'a'} ${nombre(a64(A(m)))}${CORONA(m) ? ` y corona ${PIEZA[CORONA(m)][0]}` : ''}`;
};

export default {
  bandos: ['blancas', 'negras'],
  nueva: () => ({ t: 0, b: new Posicion().fen(), h: '', u: [] }),
  cuadra: ([de, a, dicho, come]) => [de, a].every((c) => entre(c, 0, 63)) && entre(come, -1, 63) && typeof dicho === 'string' && dicho.length <= 80,
  valida(e) {
    if (typeof e.b !== 'string' || typeof e.h !== 'string' || e.h.length > 220) return false;
    const { pos } = abre(e);
    return pos.rey[1] >= 0 && pos.rey[-1] >= 0 && e.t === (pos.turno > 0 ? 0 : 1);
  },
  fichas(e) {
    const { pos } = abre(e);
    const out = [];
    for (let c = 0; c < 64; c++) {
      const p = pos.b[a128(c)];
      if (p) out.push({ c, que: LETRAS[Math.abs(p)], de: p > 0 ? 0 : 1, nombre: `${PIEZA[Math.abs(p)][0]} ${PIEZA[Math.abs(p)][1] === 'la' ? (p > 0 ? 'blanca' : 'negra') : p > 0 ? 'blanco' : 'negro'}` });
    }
    return out;
  },
  jugadas(e) {
    const { pos } = abre(e);
    return pos.legales().map((m) => ({ id: uci(m), de: a64(DE(m)), a: a64(A(m)), come: CLASE(m) === 1 || !!pos.b[A(m)], corona: CORONA(m) ? LETRAS[CORONA(m)] : '', nombre: nombreDe(pos, m) }));
  },
  juega(e, id) {
    const { pos, vistas } = abre(e);
    const m = pos.legales().find((x) => uci(x) === id);
    if (!m) return null;
    const antes = pos.enroques;
    const [p, dicho, come] = [Math.abs(pos.b[DE(m)]), nombreDe(pos, m), CLASE(m) === 1 ? P : Math.abs(pos.b[A(m)])];
    pos.haz(m);
    const nuevo = { ...e, t: 1 - e.t };
    // peón, captura o enroque perdido: ya no se puede volver a una posición de antes
    if (come || p === P || antes !== pos.enroques) Object.assign(nuevo, { b: pos.fen(), h: '' });
    else nuevo.h = e.h + enDos(a64(DE(m)), a64(A(m)));
    const jaque = pos.enJaque();
    nuevo.u = [a64(DE(m)), a64(A(m)), dicho, come ? (CLASE(m) === 1 ? a64(A(m) + 16 * pos.turno) : a64(A(m))) : -1, jaque ? 1 : 0, CLASE(m) === 2 ? 1 : 0];
    const veces = nuevo.h ? (vistas.get(pos.clave()) ?? 0) + 1 : 1;
    if (!pos.legales().length) Object.assign(nuevo, jaque ? { f: e.t, r: 'Jaque mate' } : { f: -1, r: 'Rey ahogado' });
    else if (pos.sinMaterial()) Object.assign(nuevo, { f: -1, r: 'No quedan piezas para dar mate' });
    else if (veces >= 3) Object.assign(nuevo, { f: -1, r: 'La misma posición por tercera vez' });
    else if (pos.reloj >= 100) Object.assign(nuevo, { f: -1, r: 'Cincuenta jugadas sin comer ni mover un peón' });
    return nuevo;
  },
  /** Lo último que ha pasado, para contarlo y para moverlo en la pantalla. */
  ultimo(e, J) {
    if (!e.u.length) return { texto: '', pasos: [], marca: [], aviso: -1 };
    const [de, a, dicho, come, jaque, enroque] = e.u;
    const { pos } = abre(e);
    return {
      texto: `${J.nombre(1 - e.t)}: ${dicho}${jaque && e.f === null ? '. Jaque' : ''}`,
      pasos: [{ por: [de, a], quita: come >= 0 ? [come] : [] }, ...(enroque ? [{ por: a > de ? [a + 1, a - 1] : [a - 2, a + 1], quita: [], junto: true }] : [])],
      marca: [de, a], aviso: jaque ? a64(pos.rey[pos.turno]) : -1,
    };
  },
  suena: (e) => (e.u[4] ? 'campana' : 'toque'),
  /** Ventaja de cada uno en puntos de piezas (peón 1, caballo y alfil 3, torre 5, dama 9). */
  notas(e) {
    const V = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
    const s = [0, 0];
    for (const f of this.fichas(e)) s[f.de] += V[f.que];
    return s.map((v, i) => (v > s[1 - i] ? `+${v - s[1 - i]}` : ''));
  },
  va(e, J) {
    const n = this.notas(e);
    const i = n.findIndex(Boolean);
    return i < 0 ? 'Van iguales en piezas' : `${J.va(i)}: ${n[i].slice(1)} ${n[i] === '+1' ? 'punto' : 'puntos'} más en piezas`;
  },
  describe(e, J) {
    const fs = this.fichas(e);
    const de = (q) => LETRAS.slice(1).split('').reverse().map((l) => {
      const xs = fs.filter((f) => f.de === q && f.que === l);
      return xs.length ? `${xs.length > 1 ? VARIOS[LETRAS.indexOf(l)] : PIEZA[LETRAS.indexOf(l)][0]} ${xs.map((f) => nombre(f.c)).join(' ')}` : '';
    }).filter(Boolean).join(', ');
    return [0, 1].map((q) => `${['Blancas', 'Negras'][q]} (${J.nombre(q)}): ${de(q)}`);
  },
  piensa(e, nivel, texto) {
    const { pos, vistas } = abre(e);
    const r = azarDe(texto);
    if (nivel === 0) {
      // despistado: ve lo que puede comer, pero no lo que le van a contestar, y a veces juega por jugar
      const ms = pos.legales();
      if (r() < 0.3) return uci(ms[Math.floor(r() * ms.length)]);
      const con_ = ms.map((m) => {
        pos.haz(m);
        const v = -pos.valora() + r() * 120;
        pos.deshaz();
        return { m, v };
      });
      return uci(con_.sort((x, y) => y.v - x.v)[0].m);
    }
    const xs = busca(pos, nivel === 1 ? { nodos: 2500, hondo: 3, vistas } : { nodos: 60_000, vistas });
    return uci(xs[0].m);
  },
  entiende(e, dicho) {
    const { pos } = abre(e);
    const todas = pos.legales();
    const t_ = llano(dicho);
    const directa = todas.filter((m) => uci(m) === t_.replace(/[\s-]/g, ''));
    if (directa.length === 1) return uci(directa[0]);
    if (/enroc|enroque|\bo-?o\b/.test(t_)) {
      const ms = todas.filter((m) => CLASE(m) === 2 && (/larg|o-?o-?o/.test(t_) ? A(m) < DE(m) : /cort/.test(t_) ? A(m) > DE(m) : true));
      return ms.length === 1 ? uci(ms[0]) : no(ms.length ? '¿Enroque corto o largo?' : 'Ahora no se puede enrocar');
    }
    // lo de después de «corona» es en qué se convierte, no qué se mueve
    const [antes, corona = ''] = t_.split(/\bcoron\w*|\bpromo\w*|=/);
    const LETRA = [[/\bpeon(es)?\b/, P], [/\bcaballos?\b/, N], [/\balfil(es)?\b/, B], [/\btorres?\b/, R], [/\b(dama|reina)s?\b/, Q], [/\brey\b/, K]];
    const quien = (s) => LETRA.map(([re, p]) => [s.search(re), p]).filter(([i]) => i >= 0).sort((x, y) => x[0] - y[0]).map(([, p]) => p);
    const corta = /(?<![a-z])([rdtackqnb])x?[a-h][1-8]/.exec(t_)?.[1];
    const [p = corta ? { r: K, d: Q, q: Q, t: R, a: B, b: B, c: N, n: N, k: K }[corta] : undefined, victima] = quien(antes);
    const cs = casillas(antes);
    const casa = (m, sin = '') => {
      const [de, a] = [a64(DE(m)), a64(A(m))];
      if (p && Math.abs(pos.b[DE(m)]) !== p) return false;
      if (sin !== 'a' && cs.length && a !== cs.at(-1)) return false;
      if (cs.length > 1 && de !== cs[0]) return false;
      if (!cs.length && !victima && !/\bcom|\bcaptur|\bpor\b/.test(t_)) return false;
      if (/\bcom[ea]|\bcaptur|\bpor\b/.test(t_) && !pos.b[A(m)] && CLASE(m) !== 1) return false;
      if (victima && Math.abs(pos.b[A(m)]) !== victima) return false;
      const col = /columna\s+(?:de\s+(?:la\s+)?)?([a-h])\b/.exec(t_)?.[1];
      return !col || 'abcdefgh'[de & 7] === col;
    };
    let ms = todas.filter((m) => casa(m));
    if (cs.length === 1 && !p) {
      // «e4», a secas, es un peón si puede; y si ahí hay una pieza suya, es la que mueve
      const peones = ms.filter((m) => Math.abs(pos.b[DE(m)]) === P);
      if (peones.length) ms = peones;
    }
    if (ms.some(CORONA)) ms = ms.filter((m) => !CORONA(m) || CORONA(m) === (quien(corona)[0] ?? Q));
    if (ms.length === 1) return uci(ms[0]);
    if (ms.length) return no(`Puede ser ${lista(ms.slice(0, 5).map((m) => `${con(Math.abs(pos.b[DE(m)]))} de ${nombre(a64(DE(m)))} a ${nombre(a64(A(m)))}`))}. Di de qué casilla sale`);
    if (!p && !cs.length) return no('Di la pieza y la casilla, como «caballo a f3»');
    const donde = cs.length ? ` a ${nombre(cs.at(-1))}` : '';
    const suyas = todas.filter((m) => casa(m, 'a') && (cs.length < 2 || a64(DE(m)) === cs[0])).map((m) => nombre(a64(A(m))));
    return no(`${p ? `${con(p)[0].toUpperCase()}${con(p).slice(1)} no puede ir${donde}` : `Nada puede ir${donde}`}${pos.enJaque() ? ': hay que salir del jaque' : ''}${p && suyas.length ? `. Puede ir a ${lista([...new Set(suyas)].slice(0, 8))}` : ''}`);
  },
};
