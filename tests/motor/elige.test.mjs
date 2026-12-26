// Hito 29: lo que ha dicho la persona y se queda fuera de la herramienta lo vigila el código. No gasta.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { plantilla, viste } from '../../server/almacen/index.js';
import { dichos, perdidos } from '../../server/elige.js';

test('los números dichos con palabras se entienden', () => {
  const de = (t) => dichos(t).map(([n]) => Math.round(n * 100) / 100);
  assert.deepEqual(de('ciento ochenta y seis con veinte'), [186.2]);
  assert.deepEqual(de('a cero quince'), [0.15]);
  assert.deepEqual(de('setenta y nueve noventa'), [79.9]);
  assert.deepEqual(de('dos coma ocho'), [2.8]);
  assert.deepEqual(de('cuarenta y ocho mil doscientos quince'), [48215]);
  assert.deepEqual(de('trescientos veinte, Quique la compra, noventa y cinco'), [320, 95]);
  assert.deepEqual(de('doscientas diez a las siete y media'), [210]);
  assert.deepEqual(de('una de las dos, cada dos por tres'), []);
});

test('se nota lo que falta y no lo que está', () => {
  const dicho = 'Bea ha pagado trescientos veinte, Quique noventa y cinco y Marta 45';
  const con = (gastos) => perdidos(dicho, viste(plantilla('gastos_viaje'), { datos: { gente: ['Bea', 'Quique', 'Marta'], ...(gastos && { gastos }) } }).spec);
  assert.deepEqual(con(null).sort(), [320, 45, 95]);
  assert.deepEqual(con([{ que: 'Casa', euros: 320, paga: 'Bea' }, { que: 'Compra', euros: 95, paga: 'Quique' }, { que: 'Gasolina', euros: 45, paga: 'Marta' }]), []);
});

test('dos números de una lista son dos números', () => {
  assert.deepEqual(perdidos('la del 7 y la del 8', viste(plantilla('tablas_multiplicar'), { datos: { tablas: [7, 8] } }).spec), []);
});

test('una pareja dicha como lista vale como texto', () => {
  assert.equal(viste(plantilla('tanteo_mus'), { datos: { uno: ['Paco', 'yo'] } }).spec.datos.uno, 'Paco y yo');
});

test('un dato que no existe se dice, y un desplegable no se queda sin opciones', () => {
  const v = viste(plantilla('gastos_categorias'), { datos: { categorias: [], colores: ['rojo'] } });
  assert.equal(v.ok, true);
  assert.deepEqual(v.sobran, ['colores']);
  assert.ok(v.spec.datos.categorias.length > 3);
});
