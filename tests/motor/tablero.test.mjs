// Los juegos de tablero, sin navegador: reglas, partidas enteras, el ente jugando y lo que se dice. node --test "tests/motor/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { partida } from '../../scripts/inventos/juegos.mjs';
import { compila, estrena, lee, toca, vista } from '../../shared/inventos/motor.js';
import { dado } from '../../shared/inventos/ensayo.js';
import ajedrez, { Posicion } from '../../shared/inventos/juegos/ajedrez.js';
import damas, { leeTablero, legales } from '../../shared/inventos/juegos/damas.js';
import { nombre } from '../../shared/inventos/juegos/comun.js';
import oca from '../../shared/inventos/juegos/oca.js';
import parchis from '../../shared/inventos/juegos/parchis.js';
import { dePartida, JUEGOS, tocaTablero, vistaTablero } from '../../shared/inventos/tablero.js';

const DOS = ['Ana', 'Luis'];
const ve = (j, t, ns = DOS, nivel = '') => vistaTablero(j, t, ns, nivel);
const haz = (j, t, ev, ns = DOS, nivel = '', azar = () => 0.5) => tocaTablero(j, t, ns, nivel, ev, azar);
const bien = (r) => (assert.equal(r.error, undefined, r.error), r.texto);
const dice = (j, t, ...xs) => xs.reduce((y, x) => bien(haz(j, y, { que: 'dice', valor: x })), t);
const falla = (j, t, dicho, re) => assert.match(haz(j, t, { que: 'dice', valor: dicho }).error ?? 'ha valido', re, dicho);
/** Una partida empezada con lo que haga falta cambiado. */
const con = (j, n, cambios) => JSON.stringify({ j, n, f: null, r: '', v: Array(n).fill(0), x: 0, a: 7, ...{ ajedrez, damas, parchis, oca }[j].nueva(n), ...cambios });

test('ajedrez: perft en cinco posiciones conocidas', () => {
  for (const [fen, ...ns] of [
    ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 20, 400, 8902, 197281],
    ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', 48, 2039, 97862],
    ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', 14, 191, 2812, 43238],
    ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', 6, 264, 9467],
    ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', 44, 1486, 62379],
  ]) ns.forEach((n, i) => assert.equal(new Posicion(fen).perft(i + 1), n, `${fen} a ${i + 1}`));
});

test('ajedrez: finales y jugadas raras', () => {
  const pos = (fen, h = '') => con('ajedrez', 2, { b: fen, h, t: / w /.test(fen) ? 0 : 1 });
  // mate del loco
  let v = ve('ajedrez', dice('ajedrez', '', 'f3', 'e5', 'g4', 'dama a h4'));
  assert.deepEqual([v.fin, v.gana, v.detalle, v.jugadores[1].ganadas], [true, 1, 'Jaque mate', 1]);
  // ahogado
  v = ve('ajedrez', dice('ajedrez', pos('7k/8/5KQ1/8/8/8/8/8 w - - 0 1'), 'dama a f7'));
  assert.deepEqual([v.fin, v.gana, v.detalle, v.tablas], [true, -1, 'Rey ahogado', 1]);
  // al paso: solo en la jugada siguiente
  const t = dice('ajedrez', '', 'e4', 'a6', 'e5', 'd5');
  const paso = ve('ajedrez', t).jugadas.find((j) => j.id === 'e5d6');
  assert.ok(paso?.come);
  v = ve('ajedrez', dice('ajedrez', t, 'peón por d6'));
  assert.equal(v.fichas.length, 31);
  assert.equal(ve('ajedrez', dice('ajedrez', t, 'h3', 'h6')).jugadas.some((j) => j.id === 'e5d6'), false);
  // enroques: los dos, y no a través de un jaque
  const enr = ve('ajedrez', pos('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1')).jugadas.map((j) => j.id);
  assert.ok(enr.includes('e1g1') && enr.includes('e1c1'));
  assert.equal(ve('ajedrez', pos('r3k2r/8/8/8/8/8/5r2/R3K2R w KQkq - 0 1')).jugadas.some((j) => j.id === 'e1g1'), false);
  v = ve('ajedrez', dice('ajedrez', pos('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1'), 'enroque largo'));
  assert.deepEqual([v.fichas.find((f) => f.c === 2)?.que, v.fichas.find((f) => f.c === 3)?.que, v.pasos.length], ['K', 'R', 2]);
  // coronar: dama si no se dice otra cosa
  const c = pos('8/P6k/8/8/8/8/8/K7 w - - 0 1');
  assert.equal(ve('ajedrez', dice('ajedrez', c, 'a8')).fichas.find((f) => f.c === 56).que, 'Q');
  assert.equal(ve('ajedrez', dice('ajedrez', c, 'peón a a8 y corona caballo')).fichas.find((f) => f.c === 56).que, 'N');
  // tres veces la misma posición
  v = ve('ajedrez', dice('ajedrez', '', ...['Cf3', 'Cf6', 'Cg1', 'Cg8', 'Cf3', 'Cf6', 'Cg1']));
  assert.equal(v.fin, false);
  v = ve('ajedrez', dice('ajedrez', v.texto, 'Cg8'));
  assert.deepEqual([v.gana, v.detalle], [-1, 'La misma posición por tercera vez']);
  // cincuenta jugadas, y el mate en la última vale
  v = ve('ajedrez', dice('ajedrez', pos('7k/8/8/8/8/8/R7/K7 w - - 99 80'), 'torre a a3'));
  assert.match(v.detalle, /Cincuenta/);
  v = ve('ajedrez', dice('ajedrez', pos('7k/8/6K1/8/8/8/R7/8 w - - 99 80'), 'torre a a8'));
  assert.equal(v.gana, 0);
  // sin material
  assert.match(ve('ajedrez', dice('ajedrez', pos('7k/8/8/8/8/8/1p6/K7 w - - 0 1'), 'rey por b2')).detalle, /No quedan piezas/);
  assert.equal(ve('ajedrez', dice('ajedrez', pos('7k/8/8/8/8/8/1p5R/K7 w - - 0 1'), 'rey por b2')).fin, false);
});

/** Otra forma de sacar las capturas, sin nada en común con la del juego: todas las secuencias, y luego las leyes. */
function capturasAparte(b, turno) {
  const todas = [];
  const en = (f, c) => (f < 0 || f > 7 || c < 0 || c > 7 ? null : b[f * 8 + c]);
  const sigue = (de, f, c, dama, come) => {
    for (const df of [1, -1]) for (const dc of [1, -1]) {
      if (!dama && df !== turno) continue;
      const lleno = (y, x) => (y * 8 + x === de ? 0 : en(y, x));
      let [y, x] = [f + df, c + dc];
      while (dama && lleno(y, x) === 0) [y, x] = [y + df, x + dc];
      const p = lleno(y, x);
      if (!p || Math.sign(p) === turno || come.includes(y * 8 + x)) continue;
      const presa = y * 8 + x;
      for ([y, x] = [y + df, x + dc]; lleno(y, x) === 0; [y, x] = [y + df, x + dc]) {
        todas.push({ de, a: y * 8 + x, come: [...come, presa] });
        sigue(de, y, x, dama, [...come, presa]);
        if (!dama) break;
      }
    }
  };
  b.forEach((p, i) => p * turno > 0 && sigue(i, i >> 3, i & 7, Math.abs(p) === 2, []));
  const n = Math.max(0, ...todas.map((m) => m.come.length));
  const damas_ = (m) => m.come.filter((c) => Math.abs(b[c]) === 2).length;
  const largas = todas.filter((m) => m.come.length === n);
  const d = Math.max(0, ...largas.map(damas_));
  return [...new Set(largas.filter((m) => damas_(m) === d).map((m) => `${m.de}>${m.a}:${m.come.slice().sort((x, y) => x - y)}`))].sort();
}
test('damas: las capturas, contra otra forma de calcularlas en 20.000 posiciones', () => {
  const r = dado(5);
  let conCaptura = 0;
  for (let k = 0; k < 20_000; k++) {
    const lleno = 0.15 + r() * 0.4;
    const t = Array.from({ length: 32 }, (_, i) => {
      if (r() > lleno) return '.';
      const x = r();
      if (x < 0.15) return 'B';
      if (x < 0.3) return 'N';
      return x < 0.65 ? (i < 28 ? 'b' : '.') : i > 3 ? 'n' : '.';
    }).join('');
    const b = leeTablero(t);
    for (const turno of [1, -1]) {
      const suyas = capturasAparte([...b], turno);
      const js = legales(b, turno);
      const mias = js[0]?.come.length ? [...new Set(js.map((m) => `${m.por[0]}>${m.por.at(-1)}:${m.come.slice().sort((x, y) => x - y)}`))].sort() : [];
      assert.deepEqual(mias, suyas, `${t} ${turno}`);
      if (suyas.length) conCaptura++;
    }
  }
  assert.ok(conCaptura > 5000);
});
test('damas: casos sueltos', () => {
  // el tablero como un dibujo de casillas ocupadas
  const con_ = (fs, cambios = {}) => con('damas', 2, { b: Array.from({ length: 64 }, (_, c) => c).filter((c) => ((c >> 3) + (c & 7)) % 2).map((c) => fs[nombre(c)] ?? '.').join(''), ...cambios });
  assert.equal(ve('damas', '').fichas.length, 24);
  assert.equal(ve('damas', '').jugadas.length, 7);
  // el peón no come hacia atrás
  assert.equal(ve('damas', con_({ d5: 'b', c4: 'n', h7: 'n' })).jugadas.some((j) => j.come), false);
  // cantidad: hay que comer las dos
  let v = ve('damas', con_({ b3: 'b', c4: 'n', c6: 'n', f3: 'b', g4: 'n' }));
  assert.deepEqual(v.jugadas.map((j) => [j.id, j.quita.length]), [['b3-d5-b7', 2]]);
  // calidad: a igual número, la dama
  v = ve('damas', con_({ b3: 'b', c4: 'n', f3: 'b', g4: 'N' }));
  assert.deepEqual(v.jugadas.map((j) => j.id), ['f3-h5']);
  // corona al llegar, y la dama vuela
  v = ve('damas', dice('damas', con_({ b7: 'b', g2: 'n' }), 'de b7 a a8'));
  assert.ok(v.fichas.some((f) => f.que === 'dama'));
  assert.match(v.detalle, /corona dama/);
  assert.equal(ve('damas', con_({ h1: 'B', a4: 'n' })).jugadas.length, 7);
  // bloqueado, pierde
  v = ve('damas', dice('damas', con_({ a4: 'n', b3: 'b', d1: 'b' }), 'd1 c2'));
  assert.deepEqual([v.gana, v.detalle], [0, 'Sin jugadas posibles']);
  // tres damas contra una, con la calle: tablas a las doce
  v = ve('damas', dice('damas', con_({ h1: 'B', b1: 'B', a2: 'B', a6: 'N' }, { r3: 23 }), 'de h1 a g2'));
  assert.match(v.detalle, /Tres damas/);
  falla('damas', '', 'de d3 a d4', /no se puede.*c4 o e4/);
  falla('damas', con_({ b3: 'b', c4: 'n', h1: 'b' }), 'de h1 a g2', /obligatorio comer/);
});

test('parchís: casos de las reglas', () => {
  // p: lo andado por cada ficha; amarillo sale en la 5 (andado 1), rojo en la 39
  const pon = (p, mas = {}) => con('parchis', p.length, { p, ...mas });
  /** La semilla que saca ese número. */
  const saca = (n) => { for (let a = 0; ; a++) if (ve('parchis', bien(haz('parchis', pon([[0, 0, 0, 0], [0, 0, 0, 0]], { a }), { que: 'tira' }))).dado === n) return a; };
  const S = [0, 1, 2, 3, 4, 5, 6].map((n) => (n ? saca(n) : 0));
  const tira = (n, p, mas) => JSON.parse(bien(haz('parchis', pon(p, { ...mas, a: S[n] }), { que: 'tira' }, DOS.concat('Eva', 'Iker').slice(0, p.length))));
  const op = (e) => ve('parchis', JSON.stringify(e), DOS.concat('Eva', 'Iker').slice(0, e.n)).jugadas.map((j) => j.nombre);
  // con cinco se sale, y es obligatorio
  assert.deepEqual(tira(5, [[0, 0, 0, 20], [0, 0, 0, 0]]).p[0], [1, 0, 0, 20]);
  // sin cinco, con todas en casa, pasa el turno
  let e = tira(3, [[0, 0, 0, 0], [0, 0, 0, 0]]);
  assert.deepEqual([e.t, e.p[0]], [1, [0, 0, 0, 0]]);
  // si la salida ya tiene dos suyas, el cinco se cuenta con otra
  assert.deepEqual(op(tira(5, [[1, 1, 0, 20], [0, 0, 0, 0]])), ['ficha 1: a la 10', 'ficha 4: a la 29']);
  // la barrera de otro no se pasa (roja en la 26 y 26: andado 56)
  e = tira(4, [[20, 0, 0, 0], [56, 56, 0, 0]]);
  assert.deepEqual([e.p[0][0], e.t], [20, 1]);
  // el seis abre la barrera propia
  e = tira(6, [[10, 10, 30, 0], [0, 0, 0, 0]]);
  assert.deepEqual([e.p[0], e.t], [[16, 10, 30, 0], 0]);
  // con todas fuera, el seis vale siete
  e = tira(6, [[10, 20, 30, 40], [0, 0, 0, 0]]);
  assert.equal(e.m, 7);
  // comer: veinte (amarilla en la 24 come a la roja de la 27)
  e = tira(3, [[20, 72, 72, 72], [57, 0, 0, 0]]);
  assert.deepEqual([e.p[0][0], e.p[1][0], e.t], [43, 0, 1]);
  // en un seguro no se come, y caben dos distintas
  e = tira(5, [[20, 72, 72, 72], [59, 0, 0, 0]]);
  assert.deepEqual([e.p[0][0], e.p[1][0]], [25, 59]);
  // donde ya hay dos distintas no se cae, pero sí se pasa
  assert.equal(tira(5, [[20, 72, 72, 72], [59, 0, 0, 0], [42, 0, 0, 0]].map((x, i) => (i === 2 ? [0, 0, 0, 0] : x))).p[0][0], 25);
  // tres colores: azul (sale en la 22) y roja en el seguro 29
  const tres = [[20, 72, 72, 72], [8, 0, 0, 0], [59, 0, 0, 0]];
  assert.deepEqual(tira(5, tres).p[0][0], 20);
  assert.deepEqual(tira(6, tres).p[0][0], 27);
  // al salir con la salida llena se come a la última que llegó
  e = tira(5, [[0, 0, 0, 0], [35, 0, 0, 0], [1, 0, 0, 0]].map((x, i) => (i === 1 ? [52, 0, 0, 0] : i === 2 ? [35, 0, 0, 0] : x)), { o: [4, 8] });
  assert.deepEqual([e.p[0], e.p[1][0], e.p[2][0]], [[21, 0, 0, 0], 0, 35]);
  // llegar a la meta: justo, y diez con otra
  e = tira(2, [[70, 20, 0, 0], [0, 0, 0, 0]].map((x, i) => (i ? x : [70, 71, 20, 72])));
  assert.deepEqual(op(e).length > 0 || e.p[0][0] === 72, true);
  e = tira(2, [[70, 72, 72, 30], [0, 0, 0, 0]]);
  assert.deepEqual(op(e), ['ficha 1: llega a la meta', 'ficha 4: a la 36']);
  e = JSON.parse(bien(haz('parchis', JSON.stringify(e), { que: 'dice', valor: 'la primera' })));
  assert.deepEqual([e.p[0], e.t], [[72, 72, 72, 40], 1]);
  assert.equal(tira(4, [[70, 72, 72, 72], [0, 0, 0, 0]]).p[0][0], 70);
  // y con la última, gana
  e = tira(2, [[70, 72, 72, 72], [0, 0, 0, 0]]);
  assert.deepEqual([e.f, e.v], [0, [1, 0]]);
  // tercer seis: la última movida, a casa; en el pasillo se salva
  e = tira(6, [[10, 20, 0, 0], [0, 0, 0, 0]], { s: 2, l: 1 });
  assert.deepEqual([e.p[0], e.t, e.s], [[10, 0, 0, 0], 1, 0]);
  e = tira(6, [[10, 66, 0, 0], [0, 0, 0, 0]], { s: 2, l: 1 });
  assert.deepEqual([e.p[0], e.t], [[10, 66, 0, 0], 1]);
  // un seis que come: cuenta veinte y vuelve a tirar
  e = tira(6, [[20, 0, 72, 72], [60, 0, 0, 0]]);
  assert.deepEqual([e.p[0][0], e.t, e.m], [46, 0, 0]);
});

test('oca: cada casilla', () => {
  const saca = (n) => { for (let a = 0; ; a++) if (ve('oca', bien(haz('oca', con('oca', 2, { a }), { que: 'tira' }))).dado === n) return a; };
  const S = [0, 1, 2, 3, 4, 5, 6].map((n) => (n ? saca(n) : 0));
  const va = (de, n, mas = {}) => { const e = JSON.parse(bien(haz('oca', con('oca', 2, { p: [de, 0], ...mas, a: S[n] }), { que: 'tira' }))); return [e.p[0], e.t, e.w[0], e.f]; };
  assert.deepEqual(va(0, 5), [9, 0, 0, null]);
  assert.deepEqual(va(0, 6), [12, 0, 0, null]);
  assert.deepEqual(va(10, 2), [6, 0, 0, null]);
  assert.deepEqual(va(20, 6), [53, 0, 0, null]);
  assert.deepEqual(va(50, 3), [26, 0, 0, null]);
  assert.deepEqual(va(15, 4), [19, 1, 1, null]);
  assert.deepEqual(va(29, 2), [31, 1, 3, null]);
  assert.deepEqual(va(40, 2), [30, 1, 0, null]);
  assert.deepEqual(va(49, 3), [52, 1, 2, null]);
  assert.deepEqual(va(56, 2), [1, 1, 0, null]);
  assert.deepEqual(va(60, 3), [63, 0, 0, 0]);
  assert.deepEqual(va(61, 5), [60, 1, 0, null]);
  assert.deepEqual(va(57, 2), [63, 0, 0, 0]);
  // la otra espera en el pozo: con dos turnos por delante sigue tirando esta; si la pasa, la saca
  assert.deepEqual(JSON.parse(bien(haz('oca', con('oca', 2, { p: [0, 31], w: [0, 2], a: S[1] }), { que: 'tira' }))).w, [0, 1]);
  assert.deepEqual(JSON.parse(bien(haz('oca', con('oca', 2, { p: [29, 31], w: [0, 3], a: S[4] }), { que: 'tira' }))), { ...JSON.parse(bien(haz('oca', con('oca', 2, { p: [29, 31], w: [0, 3], a: S[4] }), { que: 'tira' }))), t: 1, w: [0, 0] });
});

test('partidas al azar: todas acaban, sin estados imposibles y en menos de 2000 letras', () => {
  for (const [j, n] of [['ajedrez', 40], ['damas', 400], ['parchis', 150], ['oca', 600]]) for (let i = 0; i < n; i++) {
    const { min, max } = JUEGOS[j];
    assert.ok(partida(j, min + (i % (max - min + 1)), 90_000 + i).largo < 2000);
  }
});

/** Juegan dos niveles del ente. Devuelve los puntos del primero (1 gana, 0,5 tablas) y lo que más ha tardado. */
function duelo(j, a, b, cuantas) {
  let [puntos, lento] = [0, 0];
  for (let i = 0; i < cuantas; i++) {
    const suyo = i % 2;
    const r = dado(500 + i);
    let t = con(j, 2, { a: i * 977 + 1 });
    let v = ve(j, t, ['El ente', 'El ente 2']);
    for (let n = 0; !v.fin && n < 3000; n++) {
      const nivel = v.turno === suyo ? a : b;
      const t0 = performance.now();
      if (nivel === 'azar' && v.jugadas.length) t = bien(haz(j, t, { que: 'ente', valor: v.jugadas[Math.floor(r() * v.jugadas.length)].id }, ['El ente', 'El ente 2']));
      else t = bien(haz(j, t, { que: 'ente' }, ['El ente', 'El ente 2'], nivel));
      lento = Math.max(lento, performance.now() - t0);
      v = ve(j, t, ['El ente', 'El ente 2']);
    }
    assert.ok(v.fin);
    puntos += v.gana < 0 ? 0.5 : v.gana === suyo ? 1 : 0;
  }
  return { puntos, lento };
}
test('el ente: cada nivel juega mejor que el anterior, y fácil se puede ganar', () => {
  // en ajedrez «Normal» pasa por alguien que mira un poco: si gana a «Fácil», se puede
  for (const [j, n, min] of [['ajedrez', 10, 8.5], ['damas', 20, 15]]) {
    const d = duelo(j, 'Normal', 'Fácil', n);
    assert.ok(d.puntos >= min, `${j}: Normal a Fácil, ${d.puntos} de ${n}`);
    const e = duelo(j, 'Fácil', 'azar', n);
    assert.ok(e.puntos >= n * 0.6, `${j}: Fácil al azar, ${e.puntos} de ${n}`);
  }
  assert.ok(duelo('damas', 'Difícil', 'Normal', 10).puntos >= 6);
  const p = duelo('parchis', 'Difícil', 'Fácil', 200).puntos;
  assert.ok(p > 110 && p < 190, `parchís: ${p} de 200`);
});

test('un tablero dentro de una herramienta', () => {
  const spec = (mas = {}, datos = {}) => ({ nombre: 'X', datos: { partida: '', gente: ['Ana', 'El ente'], ...datos }, pantalla: [{ tipo: 'tablero', juego: 'ajedrez', dato: 'partida', jugadores: 'gente', ...mas }] });
  assert.equal(compila(spec()).ok, true);
  for (const mal of [spec({ juego: 'mus' }), spec({ juego: undefined }), spec({ jugadores: undefined }), spec({ dato: undefined }), spec({ dato: 'nada' }), spec({}, { partida: 3 }), spec({ juego: 'constructor' })]) assert.equal(compila(mal).ok, false);
  const inv = compila(spec()).invento;
  const op = { ahora: 1e12, zona: 'Europe/Madrid', azar: () => 0.3 };
  let e = estrena(inv);
  const da = (ev) => toca(inv, e, '0', ev, op);
  assert.equal(da({ que: 'juega', valor: 'e2e5' }).ok, false);
  assert.match(da({ que: 'ente' }).error, /no le toca al ente/);
  let r = da({ que: 'juega', valor: 'e2e4', sobre: '' });
  assert.equal(r.ok, true);
  assert.match(da({ que: 'juega', valor: 'e2e4', sobre: 'otra cosa' }).error, /ha cambiado/);
  const primera = e;
  e = r.estado;
  assert.match(da({ que: 'juega', valor: 'e7e5' }).error, /le toca al ente/);
  r = da({ que: 'ente' });
  // el mismo turno, dos veces, da la misma jugada
  assert.deepEqual(r.estado, da({ que: 'ente' }).estado);
  assert.ok(lee(inv, e, op).some((l) => /juega solo/.test(l)));
  assert.equal(vista(inv, primera, op).piezas[0].texto, '');
  // un texto estropeado no rompe nada: partida nueva
  for (const t of ['{', '[]', '{"j":"ajedrez"}', con('ajedrez', 2, { b: 'nada' }), con('damas', 2, {}), con('ajedrez', 2, { t: 9 })]) assert.equal(ve('ajedrez', t).jugadas.length, 20, t);
  assert.equal(ve('parchis', con('parchis', 3, {}), DOS).fichas.length, 8);
  assert.match(ve('ajedrez', '', ['Ana']).falta, /2 jugadores/);
  assert.deepEqual([dePartida('', 'dado'), dePartida(con('oca', 2, { d: 4 }), 'dado')], [0, 4]);
});

test('lo que se dice', () => {
  falla('ajedrez', '', 'caballo a e4', /El caballo no puede ir a e4/);
  falla('ajedrez', '', 'enroque', /no se puede enrocar/);
  falla('ajedrez', '', 'mueve algo', /Di la pieza/);
  const t = dice('ajedrez', '', 'mueve el caballo a f3', 'mueve peón de e7 a e5', 'mueve caballo por e5', 'saca el caballo a c 6');
  assert.equal(ve('ajedrez', t).fichas.length, 31);
  falla('parchis', '', 'mueve la segunda ficha', /tirar el dado/);
  const p = con('parchis', 2, { p: [[10, 20, 30, 40], [0, 0, 0, 0]], d: 3, m: 3 });
  assert.equal(JSON.parse(dice('parchis', p, 'mueve la segunda ficha')).p[0][1], 23);
  assert.equal(JSON.parse(dice('parchis', p, 'mueve 3')).p[0][2], 33);
  assert.equal(JSON.parse(dice('parchis', p, 'la más adelantada')).p[0][3], 43);
  falla('parchis', p, 'mueve', /Di qué ficha/);
  assert.match(haz('parchis', p, { que: 'tira' }).error, /elige/);
  falla('oca', '', 'mueve la ficha', /solo se tira/);
});
