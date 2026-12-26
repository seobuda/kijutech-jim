// Hito 30: los bancos de preguntas. Bien escritos, y que cada tanda traiga otras. No gasta.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rosco, trivial } from '../../scripts/inventos/bancos.mjs';
import { plantilla, viste } from '../../server/almacen/index.js';
import { BANCOS, saca, temaDe, temasDe } from '../../server/bancos/index.js';
import { compila, ejecuta, estadoValido, estrena, LIMITES, llega } from '../../shared/inventos/motor.js';

const dado = new Map(BANCOS.trivial.map((p) => [p.q + p.r, p]));
const de = (fila) => { const [, q, r] = fila.split('|'); return dado.get(q + r); };
const veces = (xs, f) => Object.values(Object.groupBy(xs, f)).map((x) => x.length);

test('los bancos están bien escritos', () => {
  assert.deepEqual(trivial(BANCOS.trivial).mal, []);
  assert.deepEqual(rosco(BANCOS.rosco).mal, []);
  assert.ok(BANCOS.trivial.length >= 1000 && BANCOS.rosco.length >= 23);
});

test('una tanda sale repartida por temas y por dificultad', () => {
  for (let i = 0; i < 20; i++) {
    const { filas } = saca('trivial', { cuantas: 60 });
    assert.equal(new Set(filas).size, 60);
    const n = veces(filas, (f) => de(f).t);
    assert.equal(n.length, temasDe('trivial').length);
    assert.ok(Math.max(...n) - Math.min(...n) <= 1);
    const historia = saca('trivial', { cuantas: 60, temas: ['Historia'] }).filas.map(de);
    assert.ok(historia.every((p) => p.t === 'Historia'));
    const todas = BANCOS.trivial.filter((p) => p.t === 'Historia');
    for (const d of [1, 2, 3]) assert.ok(Math.abs(historia.filter((p) => p.d === d).length / 60 - todas.filter((p) => p.d === d).length / todas.length) < 0.04);
  }
});

test('no se repite ninguna hasta que han salido todas, aunque se cambie de tema', () => {
  const vistas = [];
  let van = '';
  for (const temas of [[], ['Historia'], [], ['Historia', 'Geografía'], []]) {
    const r = saca('trivial', { cuantas: 60, temas, van });
    vistas.push(...r.filas);
    van = r.van;
  }
  assert.equal(new Set(vistas).size, 300);
  assert.ok(van.length < LIMITES.texto / 2);
  // un tema entero, y vuelta a empezar
  const n = BANCOS.trivial.filter((p) => p.t === 'Historia').length;
  const [h, v] = [[], { van: '' }];
  while (h.length < n) Object.assign(v, saca('trivial', { cuantas: 60, temas: ['Historia'], van: v.van })), h.push(...v.filas);
  assert.equal(new Set(h.slice(0, n)).size, n);
  assert.equal(h[n] ?? h[0], h[0]);
  // cada persona, las suyas; y con una marca rara no se rompe
  assert.notDeepEqual(saca('trivial').filas, saca('trivial').filas);
  assert.equal(saca('trivial', { van: 'x;Historia=-3;__proto__=9;;=', cuantas: 'muchas' }).filas.length, 60);
  assert.equal(saca('no_hay'), null);
  assert.equal(saca('constructor'), null);
});

test('los temas se entienden dichos a medias, y el que no hay se dice', () => {
  assert.equal(temaDe('trivial', 'ciencia'), 'Ciencia y naturaleza');
  assert.equal(temaDe('trivial', 'geografia'), 'Geografía');
  assert.equal(temaDe('trivial', 'Harry Potter'), null);
  const v = viste(plantilla('trivial'), { datos: { temas: ['matemáticas'] } });
  assert.deepEqual(v.spec.datos.temas, ['Matemáticas y lógica']);
  assert.ok(v.spec.datos.preguntas.every((f) => f.startsWith('Matemáticas y lógica|')));
  assert.match(viste(plantilla('trivial'), { datos: { temas: ['Harry Potter'] } }).error, /no hay preguntas de «Harry Potter».*Historia/);
});

test('cabe de sobra, y lo que ve Claude al elegir no lleva el banco', () => {
  for (const id of ['trivial', 'rosco_palabras']) {
    const p = plantilla(id);
    const { spec } = viste(p);
    assert.ok(JSON.stringify(spec).length < LIMITES.json / 2, id);
    assert.ok(JSON.stringify(p.invento).length < 9000, id);
    assert.ok(JSON.stringify(p.ajusta).length < 700, id);
  }
});

test('el paso trae: pide, llega, y sigue por donde iba', () => {
  const inv = compila(viste(plantilla('trivial'), { datos: { por_jugador: 30 } }).spec).invento;
  let e = estrena(inv);
  const hace = (que) => { const r = ejecuta(inv, e, que); assert.ok(r.ok, r.error); e = r.estado; return r.efectos; };
  const dichas = [];
  hace('empezar');
  for (let ronda = 0; ronda < 6; ronda++) {
    for (let i = 0; i < 30; i++) {
      if (!e.datos.actual) {
        const f = hace('mas_preguntas').find((x) => x.tipo === 'trae');
        const r = llega(inv, e, f, saca(f.banco, f));
        assert.ok(r.ok, r.error);
        e = estadoValido(inv, JSON.parse(JSON.stringify(r.estado)));
      }
      dichas.push(e.datos.actual);
      e.datos.dicha = e.datos.respuestas[0];
      hace('seguir');
    }
    assert.equal(e.datos.jugando, false);
    hace('empezar');
  }
  assert.equal(dichas.length, 180);
  assert.equal(new Set(dichas).size, 180);
});

test('un trae mal escrito se dice', () => {
  const con = (paso) => compila({ nombre: 'x', datos: { a: 1, xs: [] }, acciones: { va: [paso] }, pantalla: [{ tipo: 'boton', texto: 'Va', haz: 'va' }] }).errores.map((x) => x.mensaje).join();
  assert.equal(con({ trae: 'xs', banco: 'trivial' }), '');
  assert.match(con({ trae: 'a', banco: 'trivial' }), /no es una lista/);
  assert.match(con({ trae: 'xs' }), /Falta «banco»/);
  assert.match(con({ trae: 'xs', banco: 'trivial', luego: 'nada_' }), /No existe la acción/);
});

test('en el rosco valen plurales, artículos, tildes y sinónimos, y no otra palabra', () => {
  const { spec } = viste(plantilla('rosco_palabras'));
  spec.datos.roscos = [['A|Avión|Vuela||aeroplano', 'B|Pez|Nada|c|', 'C|Camión|Lleva cosas||']];
  const inv = compila(spec).invento;
  const vale = (letra, respuesta) => {
    let e = ejecuta(inv, estrena(inv), 'empezar').estado;
    e.datos.van = letra;
    e = ejecuta(inv, e, 'contestar', { extra: { respuesta } }).estado;
    return e.datos.estados[letra] === 1;
  };
  for (const [l, r] of [[0, 'avion'], [0, ' El Avión '], [0, 'aviones'], [0, 'un aeroplano'], [2, 'los camiones'], [2, 'CAMION']]) assert.ok(vale(l, r), r);
  for (const [l, r] of [[0, 'ave'], [0, 'avi'], [0, 'el'], [0, 's'], [0, 'es'], [2, 'camino'], [1, 'x']]) assert.ok(!vale(l, r), r);
});
