// Lo que comparten los juegos de tablero: azar que se puede repetir, casillas «a1»…«h8» y entender lo que se dice.

/** Un paso del azar: [número de 0 a 1, semilla siguiente]. La semilla va en la partida: deshacer y volver a tirar da lo mismo. */
export function siguiente(semilla) {
  const a = (semilla + 0x6d2b79f5) >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a];
}
/** Azar seguido a partir de un texto: con la misma partida, el ente hace siempre lo mismo. */
export function azarDe(texto) {
  let h = 2166136261;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 16777619);
  let s = h >>> 0;
  return () => {
    const [v, otra] = siguiente(s);
    s = otra;
    return v;
  };
}

/** Casillas del 0 (a1) al 63 (h8), por filas. */
export const nombre = (c) => 'abcdefgh'[c & 7] + ((c >> 3) + 1);
export const casilla = (t) => (/^[a-h][1-8]$/.test(t) ? 'abcdefgh'.indexOf(t[0]) + (Number(t[1]) - 1) * 8 : -1);

// una jugada en dos letras, para guardar muchas en poco sitio
const L64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
export const enDos = (de, a) => L64[de] + L64[a];
export const deDos = (t) => {
  const out = [];
  for (let i = 0; i + 1 < t.length; i += 2) out.push([L64.indexOf(t[i]), L64.indexOf(t[i + 1])]);
  return out;
};

export const llano = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const LETRA = { a: 'a', be: 'b', b: 'b', ce: 'c', c: 'c', de: 'd', d: 'd', e: 'e', efe: 'f', f: 'f', ge: 'g', g: 'g', hache: 'h', h: 'h' };
export const CIFRA = { uno: 1, una: 1, un: 1, primera: 1, primero: 1, dos: 2, segunda: 2, segundo: 2, tres: 3, tercera: 3, tercero: 3, cuatro: 4, cuarta: 4, cuarto: 4, cinco: 5, seis: 6, siete: 7, ocho: 8 };
const RE = new RegExp(`(?<![a-z0-9])(${Object.keys(LETRA).sort((a, b) => b.length - a.length).join('|')})[\\s-]*([1-8]|uno|dos|tres|cuatro|cinco|seis|siete|ocho)(?![a-z0-9])`, 'g');
/** Las casillas que se nombran, dichas o escritas: «de e2 a e4», «caballo a efe tres». */
export function casillas(dicho) {
  // «e2e4» y «Cf3» van pegados
  const t = llano(dicho).replace(/([a-h][1-8])(?=[a-h][1-8])/g, '$1 ').replace(/(?<![a-z])([rdtackqnb])x?([a-h][1-8])/g, '$1 $2');
  return [...t.matchAll(RE)].map((m) => casilla(LETRA[m[1]] + (CIFRA[m[2]] ?? m[2])));
}
export const lista = (xs, y = 'o') => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${y} ${xs.at(-1)}`);
/** Un entero de `min` a `max`. */
export const entre = (v, min, max) => Number.isInteger(v) && v >= min && v <= max;
/** Falta entender algo: se le dice a la persona tal cual. */
export const no = (m) => {
  throw Object.assign(new Error(m), { noVale: true });
};
