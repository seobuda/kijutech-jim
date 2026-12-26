// Pruebas del motor de los inventos, sin navegador ni red: node --test "tests/motor/*.test.mjs"
import test from 'node:test';
import assert from 'node:assert/strict';
import { analiza, escribe, evalua } from '../../shared/inventos/formula.js';
import { compila, ejecuta, estrena, estadoInicial, estadoValido, hereda, lee, proximo, tic, toca, vista } from '../../shared/inventos/motor.js';

const AHORA = Date.UTC(2026, 11, 25, 17, 30); // viernes 25-dic-2026, 18:30 en Madrid
const op = { ahora: AHORA, zona: 'Europe/Madrid', azar: () => 0 };
const f = (src, datos = {}) => evalua(analiza(src), { ahora: AHORA, zona: 'Europe/Madrid', azar: () => 0, gasto: { n: 0 }, busca: (k) => datos[k], crono: () => 0 });
const monta = (o) => {
  const r = compila(o);
  assert.deepEqual(r.errores, []);
  return { inv: r.invento, e: estadoInicial(r.invento) };
};
const bien = (r) => (assert.equal(r.ok, true, r.error), r.estado);
const minimo = { nombre: 'X', pantalla: [{ tipo: 'texto', texto: 'hola' }] };

test('cuentas', () => {
  const xs = { g: [{ q: 'Ana', e: 30 }, { q: 'Luis', e: 12.5 }, { q: 'Ana', e: 7.5 }], gente: [{ nombre: 'Ana' }, { nombre: 'Luis' }], n: 5, t: "l'agua" };
  for (const [src, quiero] of [
    ['1 + 2 * 3', 7], ['(1 + 2) * 3', 9], ['2 ^ 3 ^ 2', 512], ['-2 ^ 2', -4], ['10 % 4', 2], ['0.1 + 0.2', 0.3], ['5 / 0', NaN],
    ['suma(g, e)', 50], ['redondea(media(g, e), 2)', 16.67], ['cuenta(g)', 3], ["cuenta(g, q == 'ana')", 2], ['max(g, e)', 30], ['min(g, e)', 7.5], ['max(3, n, 1)', 5], ['max([1, 9, 2])', 9],
    ["suma(filtra(g, q = 'Ana'), e)", 37.5], ['mapa(gente, suma(filtra(g, q == nombre), e))', [37.5, 12.5]], ['el_mayor(g, e).q', 'Ana'], ['ordena(g, -e)[0].e', 30],
    ['n > 3 ? \'sí\' : \'no\'', 'sí'], ['n > 3 y n < 5', false], ['n > 3 o n < 5', true], ['no (n > 3)', false], ['si(n == 5, 1, 2)', 1],
    ["'a' + 1", 'a1'], ["'5' + 1", 6], ["contiene('Hola', 'ho')", true], ['rango(1, 4)', [1, 2, 3, 4]], ['rango(3, 1)', [3, 2, 1]], ["junta(g.q, ' y ')", 'Ana y Luis y Ana'], ['cuenta(unicos(g.q))', 2],
    ['euros(1234.5)', '1234,50 €'], ['euros(12345.5)', '12.345,50 €'], ['euros(20)', '20 €'], ['num(3.14159, 2)', '3,14'], ['pct(12.5, 1)', '12,5 %'], ['pct(1.5)', '1,5 %'], ['pct(21)', '21 %'], ['pct(0.35)', '0,35 %'], ['n > 3 and not (n > 5)', true], ['n > 3 e n < 9', true], ['cuenta(g, cobrada == falso)', 3], ['cuenta(g, cobrada != falso)', 0], ['nada == 0', false], ["mapa(['Ana', 'z'], cuenta(g, q == fuera))", [2, 0]], ['mapa([1, 2], cuenta(g, indice < fuera))', [1, 2]], ["mapa(['Ana'], cuenta(g, q == fuera.fila))", [2]], ['duracion(3725)', '1:02:05'], ['duracion(65)', '01:05'], ['redondea(2.345, 2)', 2.35],
    ['hoy()', '2026-12-25'], ['hora()', '18:30'], ["dias_entre(hoy(), '2027-01-01')", 7], ["suma_dias('2026-12-31', 1)", '2027-01-01'], ["suma_meses('2027-01-31', 1)", '2027-02-28'], ['dia_semana(hoy())', 'viernes'], ["minutos_entre('23:30', '07:00')", 450], ["suma_minutos('23:50', 15)", '00:05'], ["fecha('2026-12-25')", 'vie 25 dic'], ['2026-12-20', '2026-12-20'], ['dias_entre(2026-12-20, 2026-12-25)', 5], ['7:30', '07:30'], ["suma_dias('2026-12-20', 99999999)", null], ['2026-12', 2014], ['3000-10-20', 2970], ["fecha('2027-01-02')", 'sáb 2 ene'], ["fecha('1492-10-12')", '12 oct 1492'],
    ['g[1].q', 'Luis'], ['g[-1].e', 7.5], ['g[99].q', null], ['vacio(filtra(g, e > 100))', true], ['mapa(g.q, suma(filtra(g, q == fila), e))', [37.5, 12.5, 37.5]], ['posicion(g, q == \'Luis\')', 1], ["numero('1.234,50')", 1234.5], ['resto(-1, 5)', 4], ['limita(12, 0, 10)', 10], ['baraja([1,2,3])', [2, 3, 1]], ['azar(1, 6)', 1],
  ]) assert.deepEqual(f(src, xs), quiero, src);
});

test('fórmulas peligrosas o rotas', () => {
  for (const s of ['1 +', 'noexiste(1)', '(1', "'a", '1 2', 'suma()', '', 'a..b', '{}', '`x`', 'a => a', 'x = = 2']) assert.throws(() => analiza(s), undefined, s);
  // nada que venga del propio JavaScript
  for (const s of ['x.constructor', 'x.__proto__', "x['constructor']", 'x.toString', 'g.length', "'a'.length"]) assert.equal(f(s, { x: { a: 1 }, g: {} }), null, s);
  assert.throws(() => f('suma(mapa(rango(1,500), suma(mapa(rango(1,500), suma(rango(1,500))))))'), /demasiado/);
  assert.throws(() => analiza('('.repeat(900)));
});

test('textos con fórmulas', () => {
  const c = { ahora: AHORA, gasto: { n: 0 }, busca: (k) => ({ n: 3, q: 'Ana' })[k], crono: () => 0 };
  assert.equal(escribe('{q} lleva {n * 2} {n == 1 ? \'punto\' : \'puntos\'}', c), 'Ana lleva 6 puntos');
  assert.equal(escribe("{'llave } dentro'}", c), 'llave } dentro');
});

test('marcador: botones, condiciones y celebración', () => {
  const { inv, e } = monta({
    nombre: 'Marcador', icono: '🏓', datos: { a: 0, b: 0, meta: 2 }, calculos: { gana: "a >= meta ? 'Ana' : b >= meta ? 'Luis' : ''" },
    acciones: { punto_a: [{ pon: 'a', valor: 'a + 1' }, { si: "gana != ''", haz: [{ celebra: true }, { di: 'Gana {gana}' }] }], otra: [{ vacia: 'a' }, { vacia: 'b' }] },
    cuerpo: { forma: 'texto', texto: '{a}-{b}' },
    pantalla: [{ tipo: 'fila', piezas: [{ tipo: 'boton', texto: 'Ana', haz: 'punto_a', activo: "gana == ''" }, { tipo: 'contador', dato: 'b', min: 0, max: 'meta' }] }, { tipo: 'texto', texto: 'Gana {gana}', si: "gana != ''", tono: 'luz' }],
  });
  let s = bien(toca(inv, e, '0.0', { que: 'pulsa' }, op));
  assert.equal(vista(inv, s, op).cuerpo.texto, '1-0');
  const r = toca(inv, s, '0.0', { que: 'pulsa' }, op);
  assert.deepEqual(r.efectos, [{ tipo: 'celebra' }, { tipo: 'di', texto: 'Gana Ana' }]);
  s = r.estado;
  assert.equal(vista(inv, s, op).piezas.at(-1).texto, 'Gana Ana');
  assert.equal(toca(inv, s, '0.0', { que: 'pulsa' }, op).ok, false);
  s = bien(toca(inv, s, '0.1', { que: 'mas' }, op));
  s = bien(toca(inv, s, '0.1', { que: 'pon', valor: 99 }, op));
  assert.equal(s.datos.b, 2);
  assert.deepEqual(bien(ejecuta(inv, s, 'otra', op)).datos, { a: 0, b: 0, meta: 2 });
  assert.deepEqual(e.datos, { a: 0, b: 0, meta: 2 }, 'el estado de partida no se toca');
});

test('gastos compartidos: formulario, listas, filas que se cambian', () => {
  const { inv, e } = monta({
    nombre: 'Cuentas', datos: { gente: [{ nombre: 'Ana', vino: true }, { nombre: 'Luis', vino: true }], gastos: [] },
    calculos: { total: 'suma(gastos, euros_)', parte: 'total / cuenta(gente)' },
    cuerpo: { forma: 'montones', de: 'gente', valor: 'suma(filtra(gastos, quien == nombre), euros_)', etiqueta: '{nombre}' },
    pantalla: [
      { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'euros_', etiqueta: 'Euros', tipo: 'numero' }, { id: 'quien', etiqueta: 'Quién', tipo: 'opciones', opciones: 'gente.nombre' }], en: 'gastos' },
      { tipo: 'lista', de: 'gastos', texto: '{que}', derecha: '{euros(euros_)}', quitar: true },
      { tipo: 'repite', de: 'gente', piezas: [{ tipo: 'interruptor', dato: 'fila.vino', etiqueta: '{nombre} bebió' }, { tipo: 'texto', texto: '{nombre}: {euros(suma(filtra(gastos, quien == nombre), euros_) - parte)}' }] },
      { tipo: 'grafico', de: 'gente', etiqueta: '{nombre}', valor: 'suma(filtra(gastos, quien == nombre), euros_)' },
    ],
  });
  assert.match(toca(inv, e, '0', { que: 'envia', valores: { que: 'Cena' } }, op).error, /euros/);
  assert.match(toca(inv, e, '0', { que: 'envia', valores: { que: 'Cena', euros_: 'mucho', quien: 'Ana' } }, op).error, /número/);
  let s = bien(toca(inv, e, '0', { que: 'envia', valores: { que: 'Cena', euros_: '30,50', quien: 'ana' } }, op));
  s = bien(toca(inv, s, '0', { que: 'envia', valores: { que: 'Taxi', euros_: 9.5, quien: 'Luis' } }, op));
  const v = vista(inv, s, op);
  assert.deepEqual(v.fallos, []);
  assert.deepEqual(v.cuerpo.montones.map((m) => m.valor), [30.5, 9.5]);
  assert.equal(v.piezas[2].grupos[0].piezas[1].texto, 'Ana: 10,50 €');
  s = bien(toca(inv, s, v.piezas[2].grupos[1].piezas[0].clave, { que: 'pon', valor: false }, op));
  assert.equal(s.datos.gente[1].vino, false);
  s = bien(toca(inv, s, '1', { que: 'quita', i: 0 }, op));
  assert.equal(s.datos.gastos.length, 1);
  assert.ok(lee(inv, s, op).includes('1. Taxi · 9,50 €'));
});

test('dos filas iguales no se confunden, y una fila sigue siendo la suya después de cambiarla', () => {
  const { inv, e } = monta({
    nombre: 'X', datos: { t: [{ m: '' }, { m: '' }, { m: '' }], sitios: ['Cocina', 'Baño'] }, acciones: { juega: [{ pon: 't', fila: 'fila', campo: 'm', valor: "'X'" }, { pon: 't', fila: 'fila', campo: 'veces', valor: '1' }], todas: [{ cada: 'filtra(t, m == \'\')', haz: [{ pon: 't', fila: 'fila', campo: 'm', valor: "'O' + indice" }] }] },
    pantalla: [{ tipo: 'rejilla', de: 't', toca: 'juega' }, { tipo: 'lista', de: 'filtra(t, m != \'\')', texto: '{m}', al_quitar: [{ quita: 't', fila: 'fila' }] }, { tipo: 'lista', de: 'sitios', texto: '{fila}', al_quitar: [{ quita: 'sitios', fila: 'fila' }] }],
  });
  let s = bien(toca(inv, e, '0', { que: 'toca', i: 1 }, op));
  assert.deepEqual(s.datos.t, [{ m: '' }, { m: 'X', veces: 1 }, { m: '' }]);
  assert.deepEqual(bien(ejecuta(inv, s, 'todas', op)).datos.t.map((x) => x.m), ['O0', 'X', 'O1']);
  s = bien(toca(inv, s, '1', { que: 'quita', i: 0 }, op));
  assert.deepEqual(s.datos.t, [{ m: '' }, { m: '' }]);
  assert.deepEqual(bien(toca(inv, s, '2', { que: 'quita', i: 1 }, op)).datos.sitios, ['Cocina']);
});

test('un formulario no apunta dos veces lo mismo, y «al_enviar» puede ser el nombre de la lista', () => {
  const campos = [{ id: 'q', etiqueta: 'Q' }];
  const { inv, e } = monta({
    nombre: 'X', datos: { xs: [], ys: [], f: "'2027-02-14'" }, acciones: { mete: [{ si: 'verdadero', haz: [{ anade: 'xs', fila: { q: 'q' } }] }] },
    pantalla: [{ tipo: 'formulario', campos, en: 'xs', al_enviar: 'mete' }, { tipo: 'formulario', campos, al_enviar: 'ys' }],
  });
  assert.equal(e.datos.f, '2027-02-14');
  const v = monta({ nombre: 'X', datos: { xs: [] }, acciones: { limpia: [{ vacia: 'xs' }] }, pantalla: [{ tipo: 'formulario', campos, en: 'xs', al_enviar: 'limpia' }] });
  assert.deepEqual(bien(toca(v.inv, v.e, '0', { que: 'envia', valores: { q: 'a' } }, op)).datos.xs, [{ q: 'a' }]);
  const s = bien(toca(inv, bien(toca(inv, e, '0', { que: 'envia', valores: { q: 'a' } }, op)), '1', { que: 'envia', valores: { q: 'b' } }, op));
  assert.deepEqual([s.datos.xs, s.datos.ys], [[{ q: 'a' }], [{ q: 'b' }]]);
});

test('lo apuntado se puede quitar aunque no se diga, menos si hay una cuenta aparte', () => {
  const form = { tipo: 'formulario', campos: [{ id: 'n', etiqueta: 'N', tipo: 'numero' }] };
  const con = (acciones, f) => vista(...Object.values(monta({ nombre: 'X', datos: { xs: [{ n: 1 }], t: 1 }, calculos: { ord: 'ordena(xs, n)' }, ...(acciones && { acciones }), pantalla: [f, { tipo: 'lista', de: 'ord', texto: '{n}' }] })), op).piezas[1].quitar;
  assert.equal(con(null, { ...form, en: 'xs' }), true);
  assert.equal(con({ mete: [{ anade: 'xs', fila: { n: 'n' } }, { pon: 't', valor: 't + n' }] }, { ...form, al_enviar: 'mete' }), false);
  assert.equal(vista(...Object.values(monta({ nombre: 'X', datos: { xs: [{ n: 1 }] }, pantalla: [{ tipo: 'lista', de: 'xs', texto: '{n}' }] })), op).piezas[0].quitar, false);
  const v = monta({ nombre: 'X', datos: { xs: [] }, acciones: { mete: [{ anade: 'xs', valor: 'valor' }] }, pantalla: [{ ...form, campos: [{ id: 'q', etiqueta: 'Q' }, ...form.campos], al_enviar: 'mete' }] });
  assert.deepEqual(bien(toca(v.inv, v.e, '0', { que: 'envia', valores: { q: 'a', n: 120 } }, op)).datos.xs, [120]);
});

test('cada paso ve la fila como ha quedado, un texto con fórmula sin llaves se calcula y una cuenta atrás siempre se nota', () => {
  const { inv, e } = monta({
    nombre: 'X', datos: { j: [{ n: 'Paco', t: 90, r: 20, fuera_: false }, { n: 'Lola', t: 1, r: 2, fuera_: false }] }, cronos: { c: { segundos: '5' } },
    acciones: { cierra: [{ cada: 'j', haz: [{ pon: 'j', fila: 'fila', campo: 't', valor: 'fila.t + r' }, { pon: 'j', fila: 'fila', campo: 'fuera_', valor: 'fila.t > 100 y t > 100' }] }] },
    pantalla: [{ tipo: 'lista', de: 'j', texto: '{n}', derecha: "fuera_ ? 'Eliminado' : num(t) + ' puntos'", detalle: 'Total (t)' }, { tipo: 'crono', crono: 'c' }],
  });
  const s = bien(ejecuta(inv, e, 'cierra', op));
  assert.deepEqual(s.datos.j.map((x) => [x.t, x.fuera_]), [[110, true], [3, false]]);
  assert.deepEqual(vista(inv, s, op).piezas[0].filas.map((f) => [f.derecha, f.detalle]), [['Eliminado', 'Total (t)'], ['3 puntos', 'Total (t)']]);
  const r = tic(inv, bien(toca(inv, s, '1', { que: 'alterna' }, op)), { ...op, ahora: AHORA + 6000 });
  assert.ok(r.efectos.some((x) => x.tipo === 'suena'));
});

test('una posición que no se encuentra no toca ninguna fila', () => {
  const { inv, e } = monta({ ...minimo, datos: { xs: [{ q: 'a' }, { q: 'b' }] }, acciones: { mal: [{ pon: 'xs', fila: "posicion(xs, q == 'z')", campo: 'q', valor: "'roto'" }, { quita: 'xs', fila: "posicion(xs, q == 'z')" }], ultima: [{ quita: 'xs', fila: '-1' }] } });
  assert.deepEqual(bien(ejecuta(inv, e, 'mal', op)).datos, e.datos);
  assert.deepEqual(bien(ejecuta(inv, e, 'ultima', op)).datos.xs, [{ q: 'a' }]);
});

test('una lista filtrada u ordenada también se marca, se quita y se cambia', () => {
  const { inv, e } = monta({
    nombre: 'X', datos: { xs: [{ q: 'b', n: 1 }, { q: 'a', n: 2 }, { q: 'c', n: 3 }] }, calculos: { orden: 'ordena(xs, q)' },
    pantalla: [{ tipo: 'lista', de: 'orden', texto: '{q}', marca: 'hecho', quitar: true }, { tipo: 'repite', de: 'filtra(orden, n > 1)', piezas: [{ tipo: 'contador', dato: 'fila.n' }] }],
  });
  let s = bien(toca(inv, e, '0', { que: 'marca', i: 0 }, op));
  assert.deepEqual(s.datos.xs.map((x) => !!x.hecho), [false, true, false]);
  s = bien(toca(inv, s, '1:1.0', { que: 'mas' }, op));
  assert.deepEqual(s.datos.xs.map((x) => x.n), [1, 2, 4]);
  assert.deepEqual(bien(toca(inv, s, '0', { que: 'quita', i: 1 }, op)).datos.xs.map((x) => x.q), ['a', 'c']);
  assert.match(compila({ ...minimo, pantalla: [{ tipo: 'lista', de: 'rango(1, 3)', texto: 'x', quitar: true }] }).errores[0].mensaje, /salga de una lista/);
});

test('una cuenta atrás terminada vuelve a estar a punto si le cambian la duración', () => {
  const { inv, e } = monta({ nombre: 'X', datos: { s: 60 }, cronos: { c: { segundos: 's' } }, pantalla: [{ tipo: 'crono', crono: 'c' }, { tipo: 'contador', dato: 's' }] });
  let s = tic(inv, bien(toca(inv, e, '0', { que: 'alterna' }, op)), { ...op, ahora: AHORA + 61_000 }).estado;
  assert.equal(vista(inv, s, op).piezas[0].texto, '00:00');
  s = bien(toca(inv, s, '1', { que: 'pon', valor: 90 }, op));
  assert.equal(vista(inv, s, op).piezas[0].texto, '01:30');
  assert.equal(proximo(inv, bien(toca(inv, s, '0', { que: 'alterna' }, op))), AHORA + 90_000);
});

test('tablero: una acción con nombre, llamada desde una casilla, ve su casilla', () => {
  const { inv, e } = monta({
    nombre: 'Tres en raya', datos: { t: ['', '', '', '', '', '', '', '', ''], turno: 'X' },
    calculos: { gana: "alguna([[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]], t[fila[0]] != '' y t[fila[0]] == t[fila[1]] y t[fila[1]] == t[fila[2]])" },
    acciones: { juega: [{ pon: 't', fila: 'indice', valor: 'turno' }, { si: 'gana', haz: [{ di: 'Gana {turno}' }], sino: [{ pon: 'turno', valor: "turno == 'X' ? 'O' : 'X'" }] }] },
    pantalla: [{ tipo: 'rejilla', de: 't', columnas: 3, texto: '{fila}', activo: "fila == '' y no gana", toca: 'juega' }],
  });
  let s = e;
  for (const i of [0, 3, 1, 4]) s = bien(toca(inv, s, '0', { que: 'toca', i }, op));
  assert.equal(toca(inv, s, '0', { que: 'toca', i: 0 }, op).ok, false);
  const r = toca(inv, s, '0', { que: 'toca', i: 2 }, op);
  assert.deepEqual(r.efectos, [{ tipo: 'di', texto: 'Gana X' }]);
  assert.equal(toca(inv, r.estado, '0', { que: 'toca', i: 8 }, op).ok, false);
});

test('cronómetros: series y descansos, con la app cerrada entre medias', () => {
  const { inv, e } = monta({
    nombre: 'Series', datos: { serie: 1, trabajo: true }, cronos: { c: { segundos: 'trabajo ? 40 : 20', al_terminar: [{ suena: 'campana' }, { si: 'no trabajo', haz: [{ pon: 'serie', valor: 'serie + 1' }] }, { pon: 'trabajo', valor: 'no trabajo' }, { si: 'serie <= 3', haz: [{ crono: 'c', orden: 'empieza' }] }] }, libre: {} },
    cuerpo: { forma: 'reloj', crono: 'c' }, pantalla: [{ tipo: 'crono', crono: 'c' }, { tipo: 'crono', crono: 'libre' }],
  });
  let s = bien(toca(inv, e, '0', { que: 'alterna' }, op));
  assert.equal(proximo(inv, s), AHORA + 40_000);
  const a = (seg) => ({ ...op, ahora: AHORA + seg * 1000 });
  assert.equal(vista(inv, s, a(10.4)).piezas[0].texto, '00:30');
  assert.equal(tic(inv, s, a(39)).cambiado, false);
  let t = tic(inv, s, a(41));
  assert.deepEqual([t.estado.datos.trabajo, t.efectos.map((x) => x.tipo)], [false, ['fin', 'suena', 'crono']]);
  assert.equal(vista(inv, t.estado, a(41)).piezas[0].texto, '00:19');
  t = tic(inv, s, a(125)); // 40+20 dos veces y 5 s de la tercera
  assert.deepEqual(t.estado.datos, { serie: 3, trabajo: true });
  t = tic(inv, s, a(10_000));
  assert.equal(proximo(inv, t.estado), null);
  // en pausa no corre
  s = bien(toca(inv, s, '0', { que: 'alterna' }, a(10)));
  assert.equal(vista(inv, s, a(500)).piezas[0].segundos, 30);
  s = bien(toca(inv, s, '1', { que: 'alterna' }, a(0)));
  assert.equal(vista(inv, s, a(75)).piezas[1].texto, '01:15');
});

test('errores que sirven para corregir', () => {
  const errores = (o) => compila({ ...minimo, ...o }).errores.map((x) => `${x.donde}: ${x.mensaje}`).join('\n');
  assert.match(errores({ datos: { a: 1 }, calculos: { b: 'a + zeta' } }), /calculos\.b: No existe «zeta»/);
  assert.match(errores({ calculos: { a: 'b', b: 'a' } }), /Se necesita a sí mismo/);
  assert.match(errores({ calculos: { a: 'azar(1, 6)' } }), /solo se puede usar en una acción/);
  assert.match(errores({ pantalla: [{ tipo: 'botón' }] }), /Pieza desconocida/);
  assert.match(errores({ pantalla: [{ tipo: 'boton', texto: 'x', haz: 'nada_' }] }), /No existe la acción/);
  assert.match(errores({ pantalla: [{ tipo: 'boton', haz: [] }] }), /le falta «texto»/);
  assert.match(errores({ datos: { a: 1 }, acciones: { x: [{ anade: 'a', valor: 1 }] } }), /no es una lista/);
  assert.match(errores({ calculos: { c: '1' }, acciones: { x: [{ pon: 'c', valor: 1 }] } }), /es un cálculo/);
  assert.match(errores({ acciones: { a: [{ haz: 'b' }], b: [{ haz: 'a' }] } }), /Se llama a sí misma/);
  assert.equal(errores({ datos: { suma: 1, hora: '' }, calculos: { media: 'suma + 1' } }), ''); // un dato se puede llamar como una función
  assert.match(errores({ datos: { xs: [{ n: 1 }] }, pantalla: [{ tipo: 'texto', texto: '{n}' }] }), /solo se ve dentro de una fila/);
  assert.match(errores({ cuerpo: { forma: 'balanza' } }), /le falta «izquierda»/);
  for (const x of [null, [], 'x', 3, {}, { nombre: 'x', pantalla: [null, 3, {}] }, { nombre: 'x', datos: [], pantalla: {} }]) assert.equal(compila(x).ok, false);
});

test('al editar se conserva lo apuntado', () => {
  const a = monta({ ...minimo, datos: { xs: [], n: 0, viejo: 'x' } });
  const s = bien(ejecuta(a.inv, { ...a.e, datos: { xs: [{ t: 'uno' }], n: 4, viejo: 'y' } }, [], op));
  const b = monta({ ...minimo, datos: { xs: [{ t: '', precio: 1 }], n: 'ahora es texto', nuevo: 7 } });
  assert.deepEqual(hereda(b.inv, s).datos, { xs: [{ t: 'uno', precio: 0 }], n: 'ahora es texto', nuevo: 7 });
  assert.deepEqual(estadoValido(b.inv, { datos: { xs: 'roto', nuevo: 9, ajeno: 1 } }).datos, { xs: [{ t: '', precio: 1 }], n: 'ahora es texto', nuevo: 9 });
});

test('el nombre de un cálculo puesto como texto enseña su valor', () => {
  const { inv, e } = monta({ ...minimo, datos: { n: 2 }, calculos: { estado_total: "n > 1 ? 'Bien' : 'Mal'" }, pantalla: [{ tipo: 'cifra', valor: 'n', detalle: 'estado_total' }, { tipo: 'texto', texto: 'otra_cosa' }] });
  assert.deepEqual(vista(inv, e, op).piezas.map((p) => p.detalle ?? p.texto), ['Bien', 'otra_cosa']);
});

test('sale estrenada: con las cuentas hechas; y los avisos se repiten y se quitan', () => {
  const { inv } = monta({ ...minimo, datos: { xs: [3, 4], t: 0 }, acciones: { al_estrenar: [{ pon: 't', valor: 'suma(xs)' }], pon_aviso: [{ avisa: 'Toma {t}', minutos: '5', cada_dia: true }], fuera_avisos: [{ no_avises: true }], uno_menos: [{ no_avises: 'Toma {t}' }] }, cuerpo: { forma: 'balanza', izquierda: 't', derecha: '1', texto_izquierda: '{euros(t)}' } });
  const e = estrena(inv, op);
  assert.equal(e.datos.t, 7);
  assert.deepEqual(ejecuta(inv, e, 'pon_aviso', op).efectos, [{ tipo: 'avisa', texto: 'Toma 7', minutos: 5, cadaDia: true }]);
  assert.deepEqual(ejecuta(inv, e, 'fuera_avisos', op).efectos, [{ tipo: 'no_avises', texto: '' }]);
  assert.deepEqual(ejecuta(inv, e, 'uno_menos', op).efectos, [{ tipo: 'no_avises', texto: 'Toma 7' }]);
  assert.match(vista(inv, e, op).cuerpo.textoIzquierda, /7.€/);
});
