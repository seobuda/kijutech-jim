// Lo que encontró el repaso del hito 30, para que no vuelva: cuentas atrás imposibles, partidas falsas y listas largas en un plan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { conecta, cuadra } from '../../server/planes/conecta.js';
import { dado } from '../../shared/inventos/ensayo.js';
import ajedrez from '../../shared/inventos/juegos/ajedrez.js';
import damas from '../../shared/inventos/juegos/damas.js';
import oca from '../../shared/inventos/juegos/oca.js';
import parchis from '../../shared/inventos/juegos/parchis.js';
import { compila, estadoValido, estrena, lee, tic, vista } from '../../shared/inventos/motor.js';
import { JUEGOS, tocaTablero, vistaTablero } from '../../shared/inventos/tablero.js';

const AHORA = Date.UTC(2026, 11, 26, 9);
const crea = (spec) => {
  const c = compila({ nombre: 'Prueba', pantalla: [{ tipo: 'texto', texto: 'Hola' }], ...spec });
  assert.ok(c.ok, JSON.stringify(c.errores));
  return c.invento;
};
const REPITE = (segundos, repite = true) => crea({ datos: { n: 0, dura: segundos }, cronos: { c: { segundos: 'dura', repite, al_terminar: [{ pon: 'n', valor: 'n + 1' }] } } });
const con = (inv, cronos, datos = {}) => {
  const e = estrena(inv);
  return { datos: { ...e.datos, ...datos }, cronos: { ...e.cronos, ...cronos } };
};
/** Llama a tic hasta que no cambie nada, como el servidor cada vez que avisa de que ha escrito. */
const hastaQuePare = (inv, e, ahora, tope = 5) => {
  for (let veces = 0; veces <= tope; veces++) {
    const r = tic(inv, e, { ahora });
    if (!r.cambiado) return { e, veces };
    e = r.estado;
  }
  return assert.fail('no para nunca');
};

// ---------- 1. cuentas atrás ----------

test('una cuenta atrás imposible se arregla de una vez, sin quedarse dando vueltas', () => {
  const inv = REPITE(5);
  for (const desde of [1, -1, 0.5, -1e300, 1e12, -Infinity, AHORA - 4e11])
    for (const total of [5, 0, -3, 0.001, 1e-9, 1e300])
      for (const lleva of [0, 3, 1e300, Infinity]) {
        const donde = JSON.stringify([String(desde), total, String(lleva)]);
        const { e, veces } = hastaQuePare(inv, estadoValido(inv, con(inv, { c: { desde, lleva, total } })), AHORA);
        assert.ok(veces <= 1, `${donde}: ${veces} veces`);
        const { c } = e.cronos;
        // o está parada, o le queda algo por delante
        assert.ok(!c.desde || c.desde + (c.total - c.lleva) * 1000 > AHORA, `${donde}: ${JSON.stringify(c)}`);
        assert.ok(Number.isFinite(e.datos.n), donde);
      }
});

test('una que se repite sin durar nada no deja escribiendo al servidor sin parar', () => {
  for (const dura of [0, 0.001, 0.01, 0.05, 0.09]) {
    const inv = REPITE(dura);
    let e = con(inv, { c: { desde: AHORA - 5, lleva: 0, total: dura } });
    let escrituras = 0;
    // cada escritura avisa a los demás, y leer otra vez cuesta unos milisegundos
    for (let i = 0; i < 500; i++) {
      const r = tic(inv, e, { ahora: AHORA + 200 + i * 5 });
      if (r.cambiado) escrituras++;
      e = r.estado;
    }
    assert.ok(escrituras <= 2, `${dura} s: ${escrituras} escrituras en 2,5 segundos`);
  }
});

test('dos que se ponen en marcha la una a la otra, lo mismo', () => {
  const cadena = (a, b) => crea({ datos: { n: 0, m: 0 }, cronos: {
    a: { segundos: a, al_terminar: [{ pon: 'n', valor: 'n + 1' }, { crono: 'b', orden: 'empieza' }] },
    b: { segundos: b, al_terminar: [{ pon: 'm', valor: 'm + 1' }, { crono: 'a', orden: 'empieza' }] },
  } });
  for (const [a, b] of [['25', '5'], ['0.01', '0.01'], ['1', '0.3']])
    assert.ok(hastaQuePare(cadena(a, b), con(cadena(a, b), { a: { desde: 1, lleva: 0, total: 25 } }), AHORA).veces <= 1, `${a} y ${b}`);
  // y de verdad: pomodoro de 25 y 5 minutos, con el móvil dormido toda la mañana (3 h y 10 min)
  const inv = cadena('25 * 60', '5 * 60');
  const r = tic(inv, con(inv, { a: { desde: AHORA - 190 * 60_000, lleva: 0, total: 1500 } }), { ahora: AHORA });
  assert.deepEqual(r.estado.datos, { n: 6, m: 6 });
  assert.equal(r.estado.cronos.a.desde, AHORA - 10 * 60_000); // el séptimo, por el minuto diez
  assert.equal(r.estado.cronos.b.desde, 0);
  assert.equal(tic(inv, r.estado, { ahora: AHORA }).cambiado, false);
});

test('una que se repite cuenta igual despierta que dormida', () => {
  for (const [dura, horas] of [[1, 0.25], [30, 8], [2.5, 0.5], [1500, 48]]) {
    const inv = REPITE(dura);
    const desde = AHORA - horas * 3600_000;
    const inicio = con(inv, { c: { desde, lleva: 0, total: dura } });
    const deUna = tic(inv, inicio, { ahora: AHORA }).estado;
    let e = inicio;
    for (let t = desde; t <= AHORA; t += dura * 370) e = tic(inv, e, { ahora: t }).estado; // casi tres veces por vuelta
    e = tic(inv, e, { ahora: AHORA }).estado;
    assert.equal(deUna.datos.n, Math.floor((horas * 3600) / dura), `${dura} s, ${horas} h`);
    assert.deepEqual(deUna, e, `${dura} s, ${horas} h`);
    // el compás no se pierde
    assert.equal((AHORA - deUna.cronos.c.desde) % (dura * 1000), (AHORA - desde) % (dura * 1000));
  }
  // tanto tiempo que ya no se cuenta de una en una: sigue a compás
  const inv = REPITE(1);
  const r = tic(inv, con(inv, { c: { desde: AHORA - 30 * 86_400_000 - 400, lleva: 0, total: 1 } }), { ahora: AHORA });
  assert.equal(r.estado.cronos.c.desde, AHORA - 400);
  assert.ok(r.estado.datos.n >= 1000);
  assert.ok(r.efectos.length <= 400);
  // con dos en marcha, cada una con lo suyo; y la que no se repite acaba una vez
  const dos = crea({ datos: { uno: 0, dos: 0 }, cronos: { a: { segundos: '60', repite: true, al_terminar: [{ pon: 'uno', valor: 'uno + 1' }] }, b: { segundos: '100', al_terminar: [{ pon: 'dos', valor: 'dos + 1' }] } } });
  const s = tic(dos, con(dos, { a: { desde: AHORA - 600_000, lleva: 0, total: 60 }, b: { desde: AHORA - 600_000, lleva: 0, total: 100 } }), { ahora: AHORA });
  assert.deepEqual(s.estado.datos, { uno: 10, dos: 1 });
  assert.deepEqual(s.estado.cronos.b, { desde: 0, lleva: 100, total: 100 });
});

test('estados malos al azar: nada se rompe', () => {
  const r = dado(41);
  const uno = (xs) => xs[Math.floor(r() * xs.length)];
  const malo = () => uno([0, 1, -1, 0.2, 1e300, -1e300, Infinity, -Infinity, NaN, '7', 'x', null, undefined, [], {}, true, AHORA - 1000, AHORA + 1e6]);
  const inv = crea({ datos: { n: 0, dura: 3 }, calculos: { q: 'quedan(c)' }, cronos: { c: { segundos: 'dura', repite: true, al_terminar: [{ pon: 'n', valor: 'n + 1' }, { crono: 'd', orden: 'alterna' }] }, d: { segundos: 'dura / 2', al_terminar: [{ crono: 'c', orden: 'reinicia' }, { crono: 'c', orden: 'empieza' }] }, k: {} }, pantalla: [{ tipo: 'crono', crono: 'c' }, { tipo: 'crono', crono: 'd' }, { tipo: 'crono', crono: 'k' }, { tipo: 'texto', texto: '{q}' }] });
  for (let i = 0; i < 1500; i++) {
    const cronos = Object.fromEntries(['c', 'd', 'k'].map((k) => [k, uno([malo(), { desde: malo(), lleva: malo(), total: malo() }, { desde: malo(), lleva: malo(), total: malo() }])]));
    let e = estadoValido(inv, uno([malo(), { datos: malo(), cronos }, { datos: { n: malo(), dura: malo() }, cronos: malo() }, { datos: { n: malo(), dura: malo() }, cronos }, { datos: { n: 1, dura: 3 }, cronos }]));
    e = hastaQuePare(inv, e, AHORA).e;
    vista(inv, e, { ahora: AHORA });
    lee(inv, JSON.parse(JSON.stringify(e)), { ahora: AHORA });
  }
});

// ---------- 5. partidas de tablero ----------

const REGLAS = { ajedrez, damas, oca, parchis };
const NOMBRES = ['Ana', 'Luis', 'Eva', 'Iker'];
/** Una partida al azar; `mira(texto, vista)` en cada paso. */
function juega(juego, n, semilla, mira, tope = 3000) {
  const r = dado(semilla);
  const ns = NOMBRES.slice(0, n);
  let texto = '';
  for (let i = 0; i < tope; i++) {
    const v = vistaTablero(juego, texto, ns, '');
    if (texto) mira(texto, v);
    if (v.fin) return true;
    const x = tocaTablero(juego, texto, ns, '', v.tirar ? { que: 'tira' } : { que: 'juega', valor: v.jugadas[Math.floor(r() * v.jugadas.length)].id }, r);
    assert.equal(x.error, undefined, `${juego} semilla ${semilla} paso ${i}`);
    texto = x.texto;
  }
  return false;
}

const CUANTAS = Number(process.env.PARTIDAS) || 0; // PARTIDAS=5000 para insistir
test('ninguna jugada de verdad se toma por falsa', () => {
  for (const [juego, { min, max }] of Object.entries(JUEGOS)) {
    const cuantas = CUANTAS || { ajedrez: 15, damas: 150, parchis: 60, oca: 600 }[juego];
    for (let s = 1; s <= cuantas; s++) {
      const acaba = juega(juego, min + (s % (max - min + 1)), 7000 + s, (texto, v) => {
        // si algo no cuadrara, no se sabría qué se ha movido; y si no valiera, empezaría otra partida
        const e = JSON.parse(texto);
        assert.ok(REGLAS[juego].valida(e) && REGLAS[juego].cuadra(e.u, e), `${juego} semilla ${7000 + s}: ${texto}`);
        assert.ok(v.detalle, texto);
        assert.equal(v.turno, e.t);
        assert.equal(v.dado, e.d ?? 0);
        if (juego === 'parchis') assert.equal(v.fichas.filter((f) => /^h/.test(f.c)).length, e.p.flat().filter((p) => p === 0).length);
        if (juego === 'oca') assert.deepEqual(v.fichas.map((f) => f.c), e.p);
      });
      assert.ok(acaba, `${juego} semilla ${7000 + s}: no acaba`);
    }
  }
});

test('un «u» falso no rompe nada: se quita y la partida sigue donde estaba', () => {
  const MALOS = [[5e6, 5e6, 5e6], [null], [['m', 0, 0, -5e6, 72, -1]], [['m', 0, 0, 0, 5e6, -1]], [['m', 9, 9, 1, 2, 99]], [['m']], [{}], [[], [], ''], [[0], [], 'x'], [[0, 'x'], [], 'x'], ['a', 'b', 'c', 'd'], [0, 5e6, 0, 5, 5, '', -1, 0], [0, 6, -5e6, 5, 5, '', -1, 0], [0, 3, 1, 4, 4, 'otra', -1], [0, 8, { length: 5e6 }, -1], [0, 8, 'x'.repeat(1500), -1], [0, 8, 'peón', 64], Array(500).fill(['t', 0, 1])];
  for (const [juego, { min, max }] of Object.entries(JUEGOS)) for (const n of new Set([min, max])) {
    const pasos = [];
    juega(juego, n, 11, (t) => pasos.push(t), 40);
    const bueno = pasos.at(-1);
    const ns = NOMBRES.slice(0, n);
    const v0 = vistaTablero(juego, bueno, ns, '');
    for (const u of MALOS) {
      const texto = JSON.stringify({ ...JSON.parse(bueno), u });
      const v = vistaTablero(juego, texto, ns, '');
      assert.deepEqual([v.fichas, v.turno, v.pasos], [v0.fichas, v0.turno, []], `${juego}: ${JSON.stringify(u).slice(0, 80)}`);
    }
  }
});

test('partidas estropeadas al azar: se ven, se tocan y se piensan sin romperse ni tardar', () => {
  const r = dado(5);
  const uno = (xs) => xs[Math.floor(r() * xs.length)];
  const malo = () => uno([0, 1, -1, 2, 5, 63, 64, 99, 1.5, 3e6, -3e6, null, '', 'x', 'AAAA', '9'.repeat(200), 'nnnnNNNNBBBBbbbbnnnnNNNNBBBBbbbb', 'n.n.nn.n.n.nn.n.n.nn.n.n.nn.n.nB', '8/8/8/8/8/8/8/8 w - - 0', 'k7/8/8/8/8/8/8/K7 b KQkq z9 -5', 'qqqqqqqq/qqqqqqqq/qqqqkqqq/QQQQQQQQ/QQQQQQQQ/QQQKQQQQ/QQQQQQQQ/QQQQQQQQ w KQkq e9 0', '/////////K w', [], [1], [[1]], {}, true, [0, 0], [0, 0, 0, 0], Array(400).fill(1), [[72, 72, 72, 72], [0, 0, 0, 0]]]);
  const cambia = (v) => {
    if (Array.isArray(v) && v.length && r() < 0.7) return v.map((x, i) => (i === Math.floor(r() * v.length) ? cambia(x) : x));
    if (typeof v === 'string' && v && r() < 0.6) return v.slice(0, Math.floor(r() * v.length)) + uno(['q', 'K', '8', '/', 'n', 'B', '.', 'A', '-', ' ']) + v.slice(1 + Math.floor(r() * v.length));
    if (typeof v === 'number' && r() < 0.5) return v + uno([1, -1, 2, 7]);
    return malo();
  };
  for (const [juego, { min, max }] of Object.entries(JUEGOS)) {
    const pasos = [];
    const n = r() < 0.5 ? min : max;
    juega(juego, n, 23, (t) => pasos.push(t), 400);
    const ns = NOMBRES.slice(0, n);
    const inv = crea({ datos: { partida: '', js: ns }, calculos: { a: "de_partida(partida, 'dado')", b: "de_partida(partida, 'ganadas')", c: "de_partida(partida, 'gana')", d: "de_partida(partida, 'turno')" }, pantalla: [{ tipo: 'tablero', juego, dato: 'partida', jugadores: 'js' }, { tipo: 'texto', texto: '{a} {b} {c} {d}' }] });
    for (let i = 0; i < 1200; i++) {
      const e = JSON.parse(uno(pasos));
      for (let k = 0; k < 1 + r() * 2; k++) {
        const c = uno(Object.keys(e));
        e[c] = cambia(e[c]);
      }
      const texto = r() < 0.03 ? uno(['null', '[]', '7', '"x"', '{', '{"j":"oca"}']) : JSON.stringify(e);
      const donde = `${juego}: ${texto}`;
      const t0 = performance.now();
      try {
        const v = vistaTablero(juego, texto, ns, '');
        assert.ok(JSON.stringify(v).length < 200_000, 'enorme');
        vista(inv, { datos: { partida: texto, js: ns }, cronos: {} });
        assert.ok(v.fin || v.tirar || v.jugadas.length, 'parada');
        const ev = v.tirar ? { que: 'tira' } : v.jugadas.length ? { que: 'juega', valor: uno(v.jugadas).id } : { que: 'otra' };
        const x = tocaTablero(juego, texto, ns, '', ev, r);
        if (x.texto) vistaTablero(juego, x.texto, ns, '');
        tocaTablero(juego, texto, ns, '', { que: 'dice', valor: 'caballo a f3 o la ficha 2 de d3 a e4' }, r);
        if (!v.fin && i % 10 === 0) assert.equal(tocaTablero(juego, texto, ns.map((x, j) => (j === v.turno ? 'El ente' : x)), 'normal', { que: 'ente' }, r).error, undefined);
      } catch (err) {
        throw new Error(`${donde}\n${err.stack}`);
      }
      assert.ok(performance.now() - t0 < 3000, `${donde} tarda ${performance.now() - t0} ms`);
    }
  }
});

// ---------- 6. planes ----------

test('días enormes o fechas en el borde no dan fechas imposibles', () => {
  const claves = ['salida', 'vuelta', 'dias'];
  const buena = (v) => v === undefined || v === '' || (/^\d{4}-\d\d-\d\d$/.test(v) && new Date(v).toISOString().slice(0, 10) === v);
  for (const dias of [0, 1, 4, 3660, 3661, 5e6, 1e8, 9.9e9, 1e300, 0.4])
    for (const fecha of ['2027-03-03', '9999-12-31', '0000-01-01', '0001-01-01'])
      for (const k of ['salida', 'vuelta'])
        for (const toca of [[k], ['dias'], [k, 'dias']]) {
          const c = cuadra({ [k]: fecha, dias }, new Set(toca), claves);
          assert.ok(buena(c.salida) && buena(c.vuelta), JSON.stringify([fecha, k, dias, c]));
          assert.equal(c[k], fecha);
        }
  assert.equal(cuadra({ salida: '2027-03-03', dias: 4 }, new Set(['dias']), claves).vuelta, '2027-03-06');
  assert.equal(cuadra({ vuelta: '2027-03-06', dias: 4 }, new Set(['vuelta']), claves).salida, '2027-03-03');
});

test('quinientos nombres largos: entran, cambian y se van sin parar el servidor', () => {
  const spec = { datos: { gente: [{ nombre: 'Ana', pagado: 0 }] }, pantalla: [] };
  const enlaces = [{ dato: 'gente', clase: 'nombres', clave: 'gente', campo: 'nombre', nueva: { pagado: 0 } }];
  const nombres = (fn) => Array.from({ length: 500 }, (_, i) => fn(`${'Ñandú óptimo '.repeat(12)}${i}`));
  const filas = (xs) => xs.map((nombre) => ({ nombre, pagado: 0 }));
  const antes = nombres((x) => x);
  for (const [que, de, a] of [['entran', [], antes], ['se van', antes, []], ['llegan otros', antes, nombres((x) => `Z${x}`)], ['en mayúsculas', antes, nombres((x) => x.toUpperCase())]]) {
    const piezas = Array.from({ length: 6 }, (_, i) => ({ id: `h${i}`, spec, enlaces, datos: { gente: filas(i ? de : a) } }));
    const t0 = performance.now();
    const r = conecta({ comun: { gente: de }, visto: Object.fromEntries(piezas.map((p) => [p.id, { gente: de }])), piezas, claves: ['gente', 'personas'] });
    const ms = performance.now() - t0;
    assert.deepEqual(r.comun.gente, a, que);
    for (const p of piezas.slice(1)) assert.deepEqual(r.cambios[p.id].gente.map((f) => f.nombre), a, que);
    assert.ok(ms < 1800, `${que}: ${Math.round(ms)} ms`);
  }
});
