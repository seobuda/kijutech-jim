// La oca, de 2 a 4: 63 casillas y un dado. De oca a oca, de puente a puente y de dado a dado se vuelve a tirar; posada (un turno),
// pozo (hasta que pase otro o tres turnos), laberinto (a la 30), cárcel (dos turnos), calavera (a la 1) y meta justa, con rebote.
import { OCAS } from './casillas.js';
import { entre, no, siguiente } from './comun.js';

const COLORES = ['amarillo', 'azul', 'rojo', 'verde'];
const donde = (c) => (c === 0 ? 'en la salida' : c === 63 ? 'en la meta' : `en la ${c}`);

export default {
  bandos: COLORES,
  dado: true,
  // p: casilla de cada uno · w: turnos que le quedan sin tirar
  nueva: (n) => ({ t: 0, p: Array(n).fill(0), w: Array(n).fill(0), d: 0, u: [] }),
  valida: (e) => [e.p, e.w].every((x) => Array.isArray(x) && x.length === e.n && x.every((v) => Number.isInteger(v) && v >= 0 && v <= 63)) && e.t < e.n && Array.isArray(e.u),
  cuadra: ([j, d, de, cae, fin, que, libra], e) => entre(j, 0, e.n - 1) && entre(d, 1, 6) && [de, cae, fin].every((c) => entre(c, 0, 63)) && ['', 'oca', 'puente', 'dados', 'laberinto', 'calavera', 'posada', 'carcel', 'pozo'].includes(que) && entre(libra, -1, e.n - 1),
  tocaTirar: (e) => e.f === null,
  tira(e0) {
    const e = { ...e0, p: e0.p.slice(), w: e0.w.slice() };
    const [v, a] = siguiente(e.a);
    const [j, de] = [e.t, e.p[e.t]];
    e.a = a;
    e.d = 1 + Math.floor(v * 6);
    const cae = de + e.d > 63 ? 126 - de - e.d : de + e.d;
    let [fin, que, repite] = [cae, '', false];
    if (cae < 63 && OCAS.includes(cae)) [fin, que, repite] = [OCAS.find((x) => x > cae), 'oca', true];
    else if (cae === 6 || cae === 12) [fin, que, repite] = [18 - cae, 'puente', true];
    else if (cae === 26 || cae === 53) [fin, que, repite] = [79 - cae, 'dados', true];
    else if (cae === 42) [fin, que] = [30, 'laberinto'];
    else if (cae === 58) [fin, que] = [1, 'calavera'];
    else if (cae === 19) [que, e.w[j]] = ['posada', 1];
    else if (cae === 52) [que, e.w[j]] = ['carcel', 2];
    else if (cae === 31) [que, e.w[j]] = ['pozo', 3];
    e.p[j] = fin;
    // quien pasa por el pozo saca al que estaba dentro
    const libra = e.p.findIndex((c, i) => i !== j && c === 31 && e.w[i] > 0 && de < 31 && Math.max(de + e.d, fin) >= 31);
    if (libra >= 0) e.w[libra] = 0;
    e.u = [j, e.d, de, cae, fin, que, libra, repite && fin !== 63 ? 1 : 0];
    if (fin === 63) e.f = j;
    else if (!repite) {
      do {
        e.t = (e.t + 1) % e.n;
        if (!e.w[e.t]) break;
        e.w[e.t]--;
      } while (true);
    }
    return e;
  },
  fichas: (e) => e.p.map((c, j) => ({ id: j, n: 0, de: j, c, nombre: `ficha ${COLORES[j]}` })),
  jugadas: () => [],
  juega: () => null,
  ultimo(e, J) {
    if (!e.u.length) return { texto: '', pasos: [], marca: [], aviso: -1 };
    const [j, d, de, cae, fin, que, libra, repite] = e.u;
    const por = [];
    for (let k = 0; k <= d; k++) por.push(de + k > 63 ? 126 - de - k : de + k);
    const dicho = {
      '': `va a la ${fin}`, oca: `de oca a oca, a la ${fin}`, puente: `de puente a puente, a la ${fin}`, dados: `de dado a dado, a la ${fin}`, laberinto: 'se pierde en el laberinto y vuelve a la 30',
      calavera: 'cae en la calavera y vuelve a la 1', posada: 'a la posada: un turno sin tirar', carcel: 'a la cárcel: dos turnos sin tirar', pozo: 'al pozo: hasta que pase otro, o tres turnos',
    }[que];
    return {
      texto: `${J.nombre(j)}: un ${d}; ${fin === 63 ? 'llega a la meta' : dicho}${repite ? ' y vuelve a tirar' : ''}${libra >= 0 ? `. Del pozo sale la ficha ${J.de(libra)}` : ''}`,
      pasos: [{ ficha: j, por }, ...(fin !== cae ? [{ ficha: j, por: [cae, fin], salta: true }] : [])], marca: [fin], aviso: -1, rodado: true,
    };
  },
  suena: (e) => (['laberinto', 'calavera', 'carcel', 'pozo'].includes(e.u[5]) ? 'mal' : e.u[7] ? 'bien' : 'toque'),
  notas: (e) => e.p.map((c, i) => (e.w[i] ? `${c}, espera ${e.w[i]}` : c === 0 ? 'salida' : `${c}`)),
  va(e, J) {
    const m = Math.max(...e.p);
    const ps = e.p.flatMap((x, i) => (x === m ? [i] : []));
    return ps.length > 1 ? 'Van igualados' : `${J.va(ps[0])}, ${donde(m)}`;
  },
  describe: (e, J) => e.p.map((c, j) => `${J.nombre(j)} (${COLORES[j]}) está ${donde(c)}${e.w[j] ? `, sin tirar ${e.w[j]} ${e.w[j] === 1 ? 'turno' : 'turnos'}` : ''}`),
  piensa: () => '',
  entiende: () => no('En la oca solo se tira el dado: la ficha se mueve sola'),
};
