// Tocar la misma herramienta dos a la vez. Miles de casos al azar (con semilla: siempre los mismos): nada se
// pierde, nada se cuenta dos veces y, cuando todo ha llegado, todos los móviles ven lo mismo que el servidor.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aplica, comun, empaqueta, es, mezcla, recibe, suerte } from '../../shared/inventos/mezcla.js';
import { compila, estadoInicial, estadoValido, tic, toca, vista } from '../../shared/inventos/motor.js';
import { aplana, dado, gesto } from '../../shared/inventos/ensayo.js';
import { EJEMPLOS } from '../../server/taller-guia.js';
import { CATEGORIAS } from '../../server/almacen/index.js';

const E = (datos, cronos = {}) => ({ datos, cronos });
const junta = (b, m, s) => mezcla(E({ x: b }), E({ x: m }), E({ x: s })).datos.x;
const copia = (v) => JSON.parse(JSON.stringify(v));
const uno = (xs, r) => xs[Math.floor(r() * xs.length)];

test('las reglas, una a una', () => {
  assert.equal(junta(3, 4, 5), 6); // un punto y dos puntos: tres más
  assert.equal(junta(0.1, 0.3, 0.2), 0.4);
  assert.equal(junta(7, 0, 0), 0); // las dos han empezado de nuevo
  assert.equal(junta('a', 'b', 'c'), 'c');
  assert.equal(junta('a', 'b', 'a'), 'b');
  assert.equal(junta(true, false, true), false);
  assert.deepEqual(junta(['pan'], ['pan', 'leche'], ['pan', 'té']), ['pan', 'té', 'leche']);
  assert.deepEqual(junta(['pan', 'té', 'sal'], ['té', 'sal'], ['pan', 'té', 'sal', 'ajo']), ['té', 'sal', 'ajo']);
  assert.deepEqual(junta(['a', 'b'], ['b', 'c'], ['a']), ['c']); // cada una ha quitado una, y la nueva no se pierde
  assert.deepEqual(junta(['pan'], ['leche'], []), ['leche']);
  // filas iguales
  const [q, h] = [{ q: 'pan', h: false }, { q: 'pan', h: true }];
  assert.deepEqual(junta([q, q], [q, q, q], [q, q, q]), [q, q, q, q]);
  assert.deepEqual(junta([q, q, q], [q, q], [q, q, q]), [q, q]);
  assert.deepEqual(junta([q, q, q], [h, q, q], [q, q, h]), [h, q, h]);
  // campos distintos de la misma fila
  assert.deepEqual(junta([{ q: 'pan', n: 1, h: false }], [{ q: 'pan', n: 1, h: true }], [{ q: 'pan', n: 3, h: false }]), [{ q: 'pan', n: 3, h: true }]);
  // quitar y corregir a la vez: la corrección se queda; marcar una que ya no está no la trae de vuelta
  assert.deepEqual(junta([q], [], [{ q: 'pan de molde', h: false }]), [{ q: 'pan de molde', h: false }]);
  assert.deepEqual(junta([q], [h], []), []);
  // ordenarla o barajarla no estropea lo que haga la otra
  assert.deepEqual(junta([1, 2, 3, 4], [4, 2, 1, 3], [1, 2, 3, 4, 5]), [1, 2, 3, 4, 5]);
  assert.deepEqual(junta([1, 2, 3, 4], [4, 2, 1, 3], [2, 1, 4, 3]), [2, 1, 4, 3]);
  assert.deepEqual(junta([{ q: 'b', n: 1 }, { q: 'a', n: 2 }], [{ q: 'b', n: 5 }, { q: 'a', n: 2 }], [{ q: 'a', n: 2 }, { q: 'b', n: 1 }]), [{ q: 'a', n: 2 }, { q: 'b', n: 5 }]);
  // lo del principio, al principio
  assert.deepEqual(junta(['a', 'b'], ['z', 'a', 'b'], ['a', 'b', 'c']), ['z', 'a', 'b', 'c']);
  // cronómetros: enteros
  const [c0, c1, c2] = [{ desde: 0, lleva: 0, total: null }, { desde: 5, lleva: 0, total: 60 }, { desde: 9, lleva: 0, total: 60 }];
  assert.deepEqual(mezcla(E({}, { c: c0, d: c0 }), E({}, { c: c1, d: c1 }), E({}, { c: c2, d: c0 })).cronos, { c: c2, d: c1 });
});

test('tableros: a la vez en casillas distintas valen las dos; en la misma, o con el mismo turno, la primera', () => {
  const v = Array(9).fill('');
  const con = (i, t, b = v) => b.map((x, k) => (k === i ? t : x));
  assert.deepEqual(junta(v, con(4, 'X'), con(7, 'O')), con(4, 'X', con(7, 'O')));
  assert.deepEqual(junta(v, con(4, 'X'), con(4, 'O')), con(4, 'O'));
  const [b, m, s] = [E({ t: v, turno: 'X', n: 0 }), E({ t: con(1, 'X'), turno: 'O', n: 1 }), E({ t: con(2, 'X'), turno: 'O', n: 1 })];
  assert.deepEqual(mezcla(b, m, s), s);
  // una partida guardada en un solo texto no se mezcla
  assert.equal(junta('e2e4', 'e2e4 e7e5', 'e2e4 c7c5'), 'e2e4 c7c5');
});

test('20.000 listas a la vez, comparadas con la cuenta hecha a mano', () => {
  const r = dado(11);
  for (let n = 0; n < 20_000; n++) {
    const base = Array.from({ length: Math.floor(r() * 9) }, (_, i) => ({ que: `f${i}`, n: Math.floor(r() * 5), h: r() < 0.5 }));
    // cada una: quita, suma, marca y apunta. Se lleva la cuenta de qué ha hecho en qué fila
    const lado = (quien) => {
      const hecho = base.map(() => ({ quita: r() < 0.15, n: r() < 0.25 ? 1 + Math.floor(r() * 3) : 0, h: r() < 0.25 }));
      const filas = base.flatMap((x, i) => (hecho[i].quita ? [] : [{ ...x, n: x.n + hecho[i].n, h: hecho[i].h ? !x.h : x.h }]));
      const altas = Array.from({ length: Math.floor(r() * 3) }, (_, i) => ({ que: `${quien}${i}`, n: 0, h: false }));
      for (const a of altas) filas.splice(r() < 0.6 ? filas.length : Math.floor(r() * (filas.length + 1)), 0, a);
      return { hecho, filas, altas };
    };
    const [m, s] = [lado('m'), lado('s')];
    const antes = JSON.stringify([base, m.filas, s.filas]);
    const sale = junta(base, m.filas, s.filas);
    assert.equal(JSON.stringify([base, m.filas, s.filas]), antes, 'no toca lo que recibe');
    const caso = `${antes}\n${JSON.stringify(sale)}`;
    const por = new Map(sale.map((x) => [x.que, x]));
    assert.equal(por.size, sale.length, `algo sale dos veces\n${caso}`);
    base.forEach((x, i) => {
      const [a, b] = [m.hecho[i], s.hecho[i]];
      const queda = !b.quita && (!a.quita || b.n > 0 || b.h);
      assert.equal(por.has(x.que), queda, `${x.que}\n${caso}`);
      if (queda) assert.deepEqual(por.get(x.que), { que: x.que, n: x.n + (a.quita ? 0 : a.n) + b.n, h: (!a.quita && a.h) || b.h ? !x.h : x.h }, caso);
    });
    for (const x of [...m.altas, ...s.altas]) assert.deepEqual(por.get(x.que), x, `se pierde ${x.que}\n${caso}`);
    // lo que ya estaba en el servidor sigue en su orden
    const orden = s.filas.map((x) => x.que).filter((q) => por.has(q));
    assert.deepEqual(sale.map((x) => x.que).filter((q) => orden.includes(q)), orden, caso);
  }
});

test('10.000 listas con filas iguales: cuadra cuántas quedan de cada una', () => {
  const r = dado(12);
  const cuenta = (xs, x) => xs.filter((y) => es(x, y)).length;
  for (let n = 0; n < 10_000; n++) {
    const clases = r() < 0.5 ? ['a', 'b', ''] : [{ q: 'a', n: 1 }, { q: 'b', n: 1 }];
    const base = Array.from({ length: Math.floor(r() * 7) }, () => uno(clases, r));
    const pon = () => {
      const xs = [...base];
      for (let i = Math.floor(r() * 3); i > 0; i--) xs.splice(Math.floor(r() * (xs.length + 1)), 0, uno(clases, r));
      return xs;
    };
    const [m, s] = [pon(), pon()];
    const sale = junta(base, m, s);
    // si alguna se ha entendido como barajar no puede ser: solo se añade
    for (const c of clases) assert.equal(cuenta(sale, c), cuenta(m, c) + cuenta(s, c) - cuenta(base, c), JSON.stringify([base, m, s, sale]));
    // quitando solo una, solo falta esa
    if (base.length) {
      const menos = base.filter((_, i) => i !== Math.floor(base.length / 2));
      assert.equal(junta(base, menos, s).length, s.length - 1);
      assert.equal(junta(base, s, menos).length, s.length - 1);
    }
  }
});

/** Un servidor y varios móviles con una red mala: envíos que no llegan, contestaciones que se pierden o se retrasan. */
function red(r, estado, cuantos) {
  const srv = { estado, version: 1, hechos: Array.from({ length: cuantos }, () => []) };
  const foto = (i) => copia({ estado: srv.estado, version: srv.version, envios: srv.hechos[i] });
  const moviles = Array.from({ length: cuantos }, (_, i) => ({ i, c: comun(foto(i)), llegan: [] }));
  let n = 0;
  const manda = (m, seguro = false) => {
    if (!m.c.envios.length || (r() < 0.2 && !seguro)) m.c = empaqueta(m.c, `e${n++}`);
    // a veces van varios juntos (al hablar), y siempre se repite tal cual lo que no se sabe si llegó
    const van = r() < 0.3 || seguro ? m.c.envios : m.c.envios.slice(0, 1);
    if (!van.length || (!seguro && r() < 0.25)) return;
    const s = aplica(srv.estado, srv.hechos[m.i], copia(van));
    if (!es(s.estado, srv.estado)) srv.version++;
    srv.estado = s.estado;
    srv.hechos[m.i] = s.hechos;
    if (seguro || r() < 0.7) m.llegan.push(foto(m.i));
    for (const o of moviles) if (o !== m && r() < 0.6) o.llegan.push(foto(o.i));
  };
  const oye = (m) => {
    // también desordenadas
    if (m.llegan.length) m.c = recibe(m.c, m.llegan.splice(Math.floor(r() * m.llegan.length), 1)[0]);
  };
  const acaba = () => {
    for (let v = 0; v < 6; v++)
      for (const m of moviles) {
        manda(m, true);
        while (m.llegan.length) oye(m);
      }
    for (const m of moviles) m.c = recibe(m.c, foto(m.i));
    for (const m of moviles) {
      assert.deepEqual(m.c.envios, []);
      assert.deepEqual(m.c.estado, srv.estado, 'un móvil no ve lo mismo que el servidor');
      assert.deepEqual(m.c.sombra, srv.estado);
    }
  };
  return { srv, moviles, manda, oye, acaba };
}

test('5.000 ratos con mala red: puntos y apuntes salen una vez, y todos acaban igual', () => {
  const r = dado(13);
  for (let n = 0; n < 5000; n++) {
    const k = 2 + Math.floor(r() * 2);
    const { srv, moviles, manda, oye, acaba } = red(r, E({ puntos: 0, gente: [{ q: 'Ana', p: 0 }, { q: 'Luis', p: 0 }], cosas: [], nota: '' }), k);
    let [total, deAna, cosas] = [0, 0, []];
    for (let paso = 0; paso < 25; paso++) {
      const m = uno(moviles, r);
      const x = r();
      if (x < 0.45) {
        const e = copia(m.c.estado);
        const y = r();
        if (y < 0.35) total += ((e.datos.puntos += 1), 1);
        else if (y < 0.6) deAna += ((e.datos.gente[0].p += 2), 2);
        else if (y < 0.9) {
          const c = { que: `c${n}-${paso}`, h: false };
          e.datos.cosas.push(c);
          cosas.push(c.que);
        } else e.datos.nota = `n${paso}`;
        m.c = { ...m.c, estado: e };
      } else if (x < 0.75) manda(m);
      else oye(m);
    }
    acaba();
    assert.equal(srv.estado.datos.puntos, total);
    assert.equal(srv.estado.datos.gente[0].p, deAna);
    assert.deepEqual(srv.estado.datos.cosas.map((c) => c.que).sort(), cosas.sort());
  }
});

test('herramientas de verdad tocadas al azar por dos: nada se rompe y acaban igual', () => {
  const r = dado(14);
  const todas = [...EJEMPLOS.map((e) => e.spec ?? e.invento ?? e), ...Object.values(CATEGORIAS).flatMap((c) => c.plantillas.map((p) => p.invento))].map((s) => compila(s)).filter((c) => c.ok).map((c) => c.invento);
  assert.ok(todas.length > 100, `solo hay ${todas.length}`);
  let toques = 0;
  for (const inv of todas) {
    const { srv, moviles, manda, oye, acaba } = red(r, estadoInicial(inv), 2);
    for (let paso = 0; paso < 30; paso++) {
      const m = uno(moviles, r);
      const x = r();
      if (x < 0.6) {
        const p = uno(aplana(vista(inv, m.c.estado).piezas), r);
        const g = p && gesto(p, r, r() < 0.1);
        const t = g && toca(inv, m.c.estado, p.clave, g, { azar: r });
        if (t?.ok) m.c = { ...m.c, estado: copia(t.estado) };
        toques += t?.ok ? 1 : 0;
      } else if (x < 0.85) manda(m);
      else oye(m);
    }
    acaba();
    assert.deepEqual(estadoValido(inv, srv.estado), srv.estado, `${inv.nombre}: lo mezclado no vale`);
    assert.deepEqual(vista(inv, srv.estado).fallos, vista(inv, estadoInicial(inv)).fallos, inv.nombre);
  }
  assert.ok(toques > 1000, `solo ${toques} toques`);
});

test('una cuenta atrás que se acaba en los dos móviles cuenta una vez', () => {
  const { invento } = compila({
    nombre: 'R', datos: { serie: 1, sale: 0 }, cronos: { c: { segundos: '10', al_terminar: [{ pon: 'serie', valor: 'serie + 1' }, { pon: 'sale', valor: 'azar(1, 1000000)' }] } },
    acciones: { va: [{ crono: 'c', orden: 'empieza' }] }, pantalla: [{ tipo: 'boton', texto: 'Va', haz: 'va' }],
  });
  const e = estadoInicial(invento);
  e.cronos.c = { desde: 1000, lleva: 0, total: 10 };
  const acaba = (x, ahora) => tic(invento, x, { ahora, azar: suerte(x) }).estado;
  const [a, b] = [acaba(e, 11_200), acaba(e, 15_000)];
  assert.equal(a.datos.serie, 2);
  assert.deepEqual(a, b, 'con el mismo azar en todas partes');
  // el móvil la ha acabado antes que el servidor: no lo manda como suyo
  let c = { ...comun({ version: 1, estado: e }), estado: a, sombra: a };
  assert.equal(empaqueta(c, 'e1'), c);
  c = recibe(c, { version: 2, estado: b, envios: [] });
  assert.equal(c.estado.datos.serie, 2);
});

test('una lista larga no se atasca', () => {
  const base = Array.from({ length: 500 }, (_, i) => ({ q: `fila ${i % 50}`, n: i }));
  const m = base.map((x, i) => (i % 3 ? x : { ...x, n: x.n + 1000 }));
  const s = base.filter((_, i) => i % 7).reverse();
  const t = Date.now();
  for (let i = 0; i < 5; i++) junta(base, m, s);
  assert.ok(Date.now() - t < 2500, `${Date.now() - t} ms`);
});

test('dos móviles piden más preguntas a la vez: la tanda se pone una vez y los aciertos de los dos cuentan', () => {
  const e = (preguntas, van, aciertos) => ({ datos: { preguntas, preguntas_van: van, aciertos }, cronos: {} });
  const base = e(['a', 'b'], '7;x=2', 3);
  const r = mezcla(base, e(['c', 'd'], '7;x=4', 4), e(['c', 'd'], '7;x=4', 5));
  assert.deepEqual(r, e(['c', 'd'], '7;x=4', 6));
});
