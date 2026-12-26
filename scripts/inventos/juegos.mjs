// Juega partidas al azar hasta el final y comprueba cada estado: node scripts/inventos/juegos.mjs [cuántas=1000] [juego]
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { dado } from '../../shared/inventos/ensayo.js';
import { SEGUROS } from '../../shared/inventos/juegos/casillas.js';
import { colores, enTablero, META } from '../../shared/inventos/juegos/parchis.js';
import { JUEGOS, tocaTablero, vistaTablero } from '../../shared/inventos/tablero.js';

const NOMBRES = ['Ana', 'Luis', 'Eva', 'Iker'];
/** Lo que no puede pasar nunca en cada juego. Devuelve el fallo, o ''. */
const IMPOSIBLE = {
  ajedrez(v) {
    for (const q of [0, 1]) {
      const suyas = v.fichas.filter((f) => f.de === q);
      if (suyas.filter((f) => f.que === 'K').length !== 1) return 'no hay un rey';
      if (suyas.length > 16 || suyas.filter((f) => f.que === 'P').length > 8) return 'demasiadas piezas';
    }
    return v.fichas.some((f) => f.que === 'P' && (f.c < 8 || f.c > 55)) ? 'peón sin coronar' : '';
  },
  damas(v) {
    if (v.fichas.some((f) => ((f.c >> 3) + (f.c & 7)) % 2 === 0)) return 'ficha en casilla oscura';
    if (v.fichas.some((f) => f.que === 'peon' && (f.de ? f.c < 8 : f.c > 55))) return 'peón sin coronar';
    return [0, 1].some((q) => v.fichas.filter((f) => f.de === q).length > 12) ? 'demasiadas fichas' : '';
  },
  parchis(v) {
    const e = JSON.parse(v.texto || '{"p":[]}');
    const en = new Map();
    e.p.forEach((fs, j) => fs.forEach((p) => {
      const c = enTablero(colores(e.n)[j], p);
      if (c) en.set(c, [...(en.get(c) ?? []), j]);
      else if (p > 64 && p < META) en.set(`${j}p${p}`, [...(en.get(`${j}p${p}`) ?? []), j]);
    }));
    for (const [c, xs] of en) {
      if (xs.length > 2) return `tres fichas en la ${c}`;
      if (xs.length === 2 && xs[0] !== xs[1] && !SEGUROS.has(c)) return `dos colores en la ${c}, que no es seguro`;
    }
    return '';
  },
  oca: (v) => (v.fichas.some((f) => [5, 42, 58].includes(f.c)) ? 'parada en una casilla de paso' : ''),
};
/** Juega una partida al azar. Devuelve { pasos, largo, p } o lanza el fallo. */
export function partida(juego, n, semilla, tope = 20_000) {
  const r = dado(semilla);
  const ns = NOMBRES.slice(0, n);
  let [texto, largo, pasos] = ['', 0, 0];
  for (;;) {
    const v = vistaTablero(juego, texto, ns, '');
    const donde = `${juego} semilla ${semilla} paso ${pasos}`;
    if (texto && v.texto !== texto) throw new Error(`${donde}: no se recupera`);
    const mal = IMPOSIBLE[juego](v);
    if (mal) throw new Error(`${donde}: ${mal} · ${texto}`);
    if (v.fin) return { pasos, largo, p: JSON.parse(texto).r, gana: v.gana, v };
    if (v.tirar === v.jugadas.length > 0) throw new Error(`${donde}: ni tira ni elige · ${texto}`);
    const ev = v.tirar ? { que: 'tira' } : { que: 'juega', valor: v.jugadas[Math.floor(r() * v.jugadas.length)].id };
    const x = tocaTablero(juego, texto, ns, '', ev, r);
    if (x.error) throw new Error(`${donde}: ${x.error}`);
    // lo que se guarda se lee igual: si no, empezaría una partida nueva
    if (vistaTablero(juego, x.texto, ns, '').fichas.length === 0) throw new Error(`${donde}: se ha perdido`);
    texto = x.texto;
    largo = Math.max(largo, texto.length);
    if (++pasos > tope) throw new Error(`${donde}: no acaba`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cuantas = Number(process.argv[2]) || 1000;
  for (const [juego, { min, max }] of Object.entries(JUEGOS)) {
    if (process.argv[3] && process.argv[3] !== juego) continue;
    const t0 = Date.now();
    const s = { pasos: 0, mas: 0, largo: 0, fines: {} };
    for (let i = 0; i < cuantas; i++) {
      const p = partida(juego, min + (i % (max - min + 1)), i + 1);
      s.pasos += p.pasos;
      s.mas = Math.max(s.mas, p.pasos);
      s.largo = Math.max(s.largo, p.largo);
      s.fines[p.p || 'gana'] = (s.fines[p.p || 'gana'] ?? 0) + 1;
    }
    console.log(`${juego}: ${cuantas} partidas acabadas en ${((Date.now() - t0) / 1000).toFixed(0)} s · ${Math.round(s.pasos / cuantas)} pasos de media, ${s.mas} la más larga · texto de ${s.largo} letras como mucho · ${JSON.stringify(s.fines)}`);
  }
}
