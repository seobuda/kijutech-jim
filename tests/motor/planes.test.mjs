// Lo que une las herramientas de un plan (server/planes/conecta.js): casos escritos a mano y miles al azar.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compila, estadoInicial, vista } from '../../shared/inventos/motor.js';
import { plantilla, viste } from '../../server/almacen/index.js';
import { alDia, apuntado, conecta, cuadra, estrenaEn, lee, llano, sinNombre } from '../../server/planes/conecta.js';
import { CLAVES, ENLACES, enlacesDe } from '../../server/planes/enlaces.js';

const pieza = (origen, claves, datos = {}) => {
  const { spec, puestos } = viste(plantilla(origen), { datos });
  return { id: origen, origen, spec, datos: structuredClone(spec.datos), enlaces: enlacesDe(origen, claves), puestos };
};
/** Un plan en miniatura: `cambia(id, fn)` toca una herramienta como la tocaría la persona. */
function plan(claves, comun, ids, sueltos = {}) {
  const p = { claves, comun: cuadra(structuredClone(comun), new Set(Object.keys(comun)), claves), visto: {}, piezas: [], ultimo: null };
  const adopta = (r) => {
    p.comun = r.comun;
    p.visto = r.visto;
    p.piezas = p.piezas.map((x) => ({ ...x, datos: r.cambios[x.id] ?? x.datos }));
    p.ultimo = r;
    return r;
  };
  p.mete = (id, datos) => {
    const n = pieza(id, claves, datos);
    const r = estrenaEn(p, n, n.puestos);
    p.piezas.push(n);
    return adopta(r);
  };
  p.de = (id) => p.piezas.find((x) => x.id === id).datos;
  p.cambia = (id, fn) => {
    const x = p.piezas.find((y) => y.id === id);
    x.datos = structuredClone(x.datos);
    fn(x.datos);
    return adopta(conecta(p));
  };
  p.ordena = (orden) => adopta(conecta({ ...p, orden }));
  for (const id of ids) p.mete(id, sueltos[id]);
  return p;
}
const VIAJE = ['destino', 'salida', 'vuelta', 'dias', 'personas', 'gente', 'presupuesto'];
const roma = () => plan(VIAJE, { destino: 'Roma', salida: '2027-03-03', vuelta: '2027-03-06', gente: ['Ana', 'Luis', 'Yo'], presupuesto: 600 }, ['itinerario', 'maleta', 'gastos_viaje', 'presupuesto_viaje', 'cuenta_atras_vacaciones', 'reparto_habitaciones', 'documentos_viaje']);
const quienes = (p, id, dato = 'gente') => p.de(id)[dato].map((x) => x.nombre ?? x);

test('una frase llena todas', () => {
  const p = roma();
  assert.equal(p.comun.dias, 4);
  assert.equal(p.comun.personas, 3);
  assert.deepEqual([p.de('itinerario').dias, p.de('maleta').dias, p.de('presupuesto_viaje').dias], [4, 4, 4]);
  assert.deepEqual([p.de('itinerario').salida, p.de('documentos_viaje').viaje], ['2027-03-03', '2027-03-06']);
  assert.deepEqual([p.de('presupuesto_viaje').tope, p.de('presupuesto_viaje').personas], [600, 3]);
  assert.deepEqual(quienes(p, 'gastos_viaje'), ['Ana', 'Luis', 'Yo']);
  assert.deepEqual(p.de('reparto_habitaciones').gente[0], { nombre: 'Ana', donde: '' });
});
test('sin decir quiénes, no queda gente inventada', () => {
  assert.deepEqual(quienes(plan(VIAJE, { destino: 'Roma' }, ['gastos_viaje']), 'gastos_viaje'), []);
  assert.deepEqual(quienes(plan(VIAJE, { personas: 3 }, ['gastos_viaje']), 'gastos_viaje'), ['Persona 1', 'Persona 2', 'Persona 3']);
});
test('quien llega a los gastos llega a todas, y somos uno más', () => {
  const p = roma();
  const r = p.cambia('gastos_viaje', (d) => d.gente.push({ nombre: 'Marta' }));
  assert.deepEqual(Object.keys(r.cambios).sort(), ['presupuesto_viaje', 'reparto_habitaciones']);
  assert.equal(p.de('presupuesto_viaje').personas, 4);
  assert.deepEqual(quienes(p, 'reparto_habitaciones'), ['Ana', 'Luis', 'Yo', 'Marta']);
});
test('quien ha pagado algo no desaparece de los gastos', () => {
  const p = roma();
  p.cambia('gastos_viaje', (d) => d.gastos.push({ que: 'Hotel', euros: 300, paga: 'Ana' }));
  const r = p.cambia('reparto_habitaciones', (d) => d.gente.shift());
  assert.deepEqual(r.quedan, [{ id: 'gastos_viaje', nombre: 'Ana' }]);
  assert.deepEqual(quienes(p, 'gastos_viaje'), ['Ana', 'Luis', 'Yo']);
  assert.deepEqual(p.comun.gente, ['Luis', 'Yo']);
  assert.equal(p.de('presupuesto_viaje').personas, 2);
  // y si vuelve, no sale dos veces
  p.cambia('reparto_habitaciones', (d) => d.gente.push({ nombre: 'Ana', donde: '' }));
  assert.deepEqual(quienes(p, 'gastos_viaje'), ['Ana', 'Luis', 'Yo']);
});
test('cambiar un nombre se lleva sus gastos; quitar a uno y poner a otro, no', () => {
  const p = roma();
  p.cambia('gastos_viaje', (d) => d.gastos.push({ que: 'Hotel', euros: 300, paga: 'Ana' }));
  p.ordena({ gente: { clave: 'gente', renombra: [['Ana', 'Ana María']] } });
  assert.equal(p.de('gastos_viaje').gastos[0].paga, 'Ana María');
  assert.equal(p.de('reparto_habitaciones').gente[0].nombre, 'Ana María');
  p.cambia('reparto_habitaciones', (d) => (d.gente[0] = { nombre: 'Bea', donde: '' }));
  assert.equal(p.de('gastos_viaje').gastos[0].paga, 'Ana María');
  assert.deepEqual(quienes(p, 'gastos_viaje'), ['Ana María', 'Luis', 'Yo', 'Bea']);
});
test('«somos cinco» añade a dos sin nombre, y quien llega después ocupa su sitio', () => {
  const p = roma();
  p.ordena({ pon: { personas: 5 } });
  assert.deepEqual(quienes(p, 'gastos_viaje'), ['Ana', 'Luis', 'Yo', 'Persona 4', 'Persona 5']);
  p.cambia('gastos_viaje', (d) => d.gente.push({ nombre: 'Marta' }));
  assert.equal(p.comun.personas, 5);
  assert.deepEqual([...quienes(p, 'gastos_viaje')].sort(), ['Ana', 'Luis', 'Marta', 'Persona 5', 'Yo']);
  p.ordena({ pon: { personas: 3 } });
  assert.deepEqual([...quienes(p, 'gastos_viaje')].sort(), ['Ana', 'Luis', 'Marta', 'Yo']); // de los que tienen nombre no se quita a nadie
  assert.equal(p.de('presupuesto_viaje').personas, 3);
});
test('las fechas van juntas', () => {
  const p = roma();
  p.ordena({ pon: { salida: '2027-03-10' } });
  assert.deepEqual([p.comun.vuelta, p.comun.dias], ['2027-03-13', 4]);
  p.cambia('itinerario', (d) => (d.dias = 6));
  assert.equal(p.de('cuenta_atras_vacaciones').vuelta, '2027-03-15');
  // adelantar el viaje tocando primero la vuelta: vale la que se ha puesto
  p.cambia('cuenta_atras_vacaciones', (d) => (d.vuelta = '2027-02-12'));
  assert.equal(p.comun.dias, 6);
  p.cambia('cuenta_atras_vacaciones', (d) => (d.salida = '2027-02-10'));
  assert.deepEqual([p.comun.vuelta, p.de('itinerario').dias], ['2027-02-12', 3]);
  p.cambia('cuenta_atras_vacaciones', (d) => (d.salida = ''));
  assert.equal(p.de('itinerario').salida, '');
});
test('un gasto se apunta una vez y sale en las dos', () => {
  const p = roma();
  p.cambia('gastos_viaje', (d) => d.gastos.push({ que: 'Hotel', euros: 300, paga: 'Ana' }));
  assert.deepEqual(p.de('presupuesto_viaje').gastos, [{ que: 'Hotel', euros: 300, tipo: 'Otros' }]);
  p.cambia('presupuesto_viaje', (d) => (d.gastos[0].tipo = 'Alojamiento'));
  p.cambia('gastos_viaje', (d) => (d.gastos[0].euros = 320));
  assert.deepEqual(p.de('presupuesto_viaje').gastos, [{ que: 'Hotel', euros: 320, tipo: 'Alojamiento' }]);
  p.cambia('presupuesto_viaje', (d) => d.gastos.push({ que: 'Imán', euros: 4, tipo: 'Compras' }));
  assert.equal(p.de('gastos_viaje').gastos.length, 1); // no se sabe quién lo ha pagado
  p.cambia('presupuesto_viaje', (d) => d.gastos.shift());
  assert.equal(p.de('gastos_viaje').gastos.length, 0);
});
test('un sorteo ya hecho no se toca', () => {
  const p = plan(['gente', 'personas'], { gente: ['Ana', 'Luis', 'Eva'] }, ['amigo_invisible', 'colecta_regalo']);
  p.cambia('amigo_invisible', (d) => (d.orden = [1, 2, 0]));
  p.cambia('colecta_regalo', (d) => d.gente.push({ nombre: 'Marta', pagado: false }));
  assert.deepEqual(quienes(p, 'amigo_invisible'), ['Ana', 'Luis', 'Eva']);
});
test('una que se añade después llega con lo del plan, y cuenta lo que traiga', () => {
  const p = roma();
  p.cambia('gastos_viaje', (d) => d.gastos.push({ que: 'Tren', euros: 50, paga: 'Luis' }));
  p.mete('bote_comun', { gente: ['Ana', 'Pedro'] });
  assert.deepEqual([...quienes(p, 'bote_comun')].sort(), ['Ana', 'Luis', 'Pedro', 'Yo']);
  assert.ok(quienes(p, 'gastos_viaje').includes('Pedro'));
  const q = plan(VIAJE, { gente: ['Ana', 'Luis'] }, ['gastos_viaje']);
  q.cambia('gastos_viaje', (d) => d.gastos.push({ que: 'Tren', euros: 50, paga: 'Luis' }));
  q.mete('presupuesto_viaje', { destino: 'Oporto' });
  assert.equal(q.comun.destino, 'Oporto');
  assert.deepEqual(q.de('presupuesto_viaje').gastos.map((x) => x.que), ['Tren']);
});
test('un móvil que trae algo viejo no borra a quien ha llegado mientras', () => {
  const p = roma();
  const viejo = structuredClone(p.de('gastos_viaje'));
  p.ordena({ gente: { clave: 'gente', anade: ['Marta'] } });
  viejo.gastos.push({ que: 'Cena', euros: 80, paga: 'Yo' });
  const x = p.piezas.find((y) => y.id === 'gastos_viaje');
  const bueno = alDia(x.enlaces, x.datos, viejo, x.spec);
  assert.deepEqual(bueno.gente.map((g) => g.nombre), ['Ana', 'Luis', 'Yo', 'Marta']);
  assert.equal(bueno.gastos.length, 1);
});
test('todos los enlaces apuntan a datos que existen', () => {
  for (const id of Object.keys(ENLACES)) {
    assert.ok(plantilla(id), id);
    for (const l of enlacesDe(id, [])) {
      const x = pieza(id, []);
      if (l.clase !== 'menciona') assert.notEqual(lee(l, x.datos), undefined, `${id}.${l.dato}`);
      for (const r of l.ref ?? []) assert.ok(Array.isArray(x.datos[r.lista]), `${id}.${r.lista}`);
      if (l.quieto) assert.ok(Object.hasOwn(x.datos, l.quieto), `${id}.${l.quieto}`);
      for (const c of (ENLACES[id].une.find((m) => m.dato === l.dato)?.clave ?? '').split('|')) assert.ok(c === 'gastos' || CLAVES[c], c);
    }
  }
});

// ---------- al azar ----------
function azar(semilla) {
  let s = semilla >>> 0;
  const n = () => ((s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9) >>> 0), ((s ^ (s >>> 13)) >>> 0) / 2 ** 32);
  const de = (xs) => xs[Math.floor(n() * xs.length)];
  return { n, de, si: (p) => n() < p, ent: (a, b) => a + Math.floor(n() * (b - a + 1)) };
}
const NOMBRES = ['Ana', 'Luis', 'Marta', 'Yo', 'Eva', 'Óscar', 'José Mari', 'Anabel', 'Mar', 'Tía Carmen'];
const FECHAS = ['2027-01-31', '2027-02-28', '2027-03-03', '2027-03-28', '2028-02-29', '2027-12-30', '2027-07-15'];
const valor = (r, clase) => (clase === 'texto' ? r.de(['Roma', 'París', 'Oporto', '']) : clase === 'fecha' ? r.de([...FECHAS, '']) : clase === 'numero' ? r.de([0, 1, 2, 3, 5, 8, 14, 40, 600]) : NOMBRES.filter(() => r.si(0.3)));
const filaDe = (p, l, nombre) => (l.campo ? { ...Object.fromEntries(Object.entries(p.datos[l.dato][0] ?? {}).map(([k, v]) => [k, typeof v === 'number' ? 0 : typeof v === 'boolean' ? false : ''])), ...l.nueva, [l.campo]: nombre } : nombre);

test('10.000 cambios al azar: nada se pierde, nada da vueltas y todas dicen lo mismo', () => {
  for (let semilla = 1; semilla <= 500; semilla++) {
    const r = azar(semilla * 7919);
    const claves = r.si(0.5) ? VIAJE : Object.keys(CLAVES).filter(() => r.si(0.5));
    const comun = Object.fromEntries(claves.filter(() => r.si(0.5)).map((k) => [k, valor(r, CLAVES[k].clase)]));
    const todos = Object.keys(ENLACES);
    const ids = [...new Set(Array.from({ length: r.ent(2, 7) }, () => r.de(r.si(0.5) ? ['gastos_viaje', 'presupuesto_viaje', 'itinerario', 'cuenta_atras_vacaciones', 'bote_comun', 'reparto_habitaciones'] : todos)))];
    const p = plan(claves, comun, ids);
    for (let paso = 0; paso < 20; paso++) {
      const x = r.de(p.piezas);
      const antes = structuredClone(Object.fromEntries(p.piezas.map((y) => [y.id, y.datos])));
      const comunAntes = structuredClone(p.comun);
      const cuento = `semilla ${semilla}, paso ${paso}, ${x.id}`;
      let puesto = null; // [enlace, valor] que ha puesto la persona con el dedo
      let filasTocadas = false;
      let apuntes = null;
      const ls = x.enlaces.filter((l) => l.clase !== 'menciona');
      const porVoz = r.si(0.2);
      if (porVoz) {
        const k = r.de(claves.length ? claves : ['fecha']);
        if (CLAVES[k].clase === 'nombres') p.ordena({ gente: { clave: k, anade: r.si(0.5) ? [r.de(NOMBRES)] : [], quita: r.si(0.4) ? [r.de(NOMBRES)] : [], renombra: r.si(0.3) && p.comun[k]?.length ? [[r.de(p.comun[k]), r.de(['Zoe', 'Iker'])]] : [] } });
        else p.ordena({ pon: { [k]: valor(r, CLAVES[k].clase) } });
      } else if (ls.length)
        p.cambia(x.id, (d) => {
          const l = r.de(ls);
          if (!Object.hasOwn(d, l.dato)) return;
          if (l.clase === 'nombres') {
            const xs = d[l.dato];
            const que = r.n();
            if (que < 0.45 || !xs.length) xs.push(filaDe(x, l, r.de(NOMBRES)));
            else if (que < 0.7) xs.splice(r.ent(0, xs.length - 1), 1);
            else if (l.campo) xs[r.ent(0, xs.length - 1)][l.campo] = r.de(NOMBRES);
            // y de paso apunta algo a nombre de alguien
            for (const f of l.ref ?? []) if (r.si(0.6) && xs.length) d[f.lista].push(f.lista === 'gastos' ? { que: r.de(['Taxi', 'Cena', 'Hotel']), euros: r.ent(1, 90), paga: xs[0][l.campo] } : { [f.campo]: l.campo ? xs[0][l.campo] : xs[0] });
            if (x.id === 'bote_comun' && xs.length && r.si(0.5)) xs[0].puesto = r.ent(0, 40);
            filasTocadas = true;
          } else if (l.clase === 'filas') {
            filasTocadas = true;
            apuntes = d[l.dato];
            const xs = d[l.dato];
            if (r.si(0.6) || !xs.length) xs.push({ que: r.de(['Taxi', 'Cena', 'Hotel']), euros: r.ent(1, 90), ...(x.id === 'gastos_viaje' ? { paga: d.gente[0]?.nombre ?? '' } : { tipo: 'Comida' }) });
            else if (r.si(0.5)) xs.splice(r.ent(0, xs.length - 1), 1);
            else xs[r.ent(0, xs.length - 1)].euros = r.ent(1, 90);
          } else {
            d[l.dato] = valor(r, l.clase);
            puesto = [l, d[l.dato]];
          }
        });
      // 1. no da vueltas: otra pasada no cambia nada
      const otra = conecta(p);
      assert.deepEqual(otra.cambios, {}, cuento);
      assert.deepEqual(otra.comun, p.comun, cuento);
      for (const y of p.piezas) {
        const era = antes[y.id];
        const suyos = new Set(y.enlaces.flatMap((l) => [l.dato, ...(l.ref ?? []).map((f) => f.lista)]));
        // 2. lo que no es común no se toca
        if (y.id !== x.id || porVoz) for (const k of Object.keys(era)) if (!suyos.has(k)) assert.deepEqual(y.datos[k], era[k], `${cuento} → ${y.id}.${k}`);
        for (const l of y.enlaces) {
          if (y.id !== x.id || porVoz) {
            // 3. nadie con algo apuntado desaparece, y los apuntes que lo nombran siguen
            if (l.clase === 'nombres') {
              // (solo puede faltar si en su misma fila hay ahora un nombre que no estaba: se lo han cambiado)
              const nombre = (f) => llano(l.campo ? f?.[l.campo] : f);
              const eran = era[l.dato].map(nombre);
              for (const n of lee(l, era)) if (apuntado(l, { ...y, datos: era }, n) && !lee(l, y.datos).some((m) => llano(m) === llano(n))) assert.ok(!eran.includes(nombre(y.datos[l.dato][eran.indexOf(llano(n))])), `${cuento} → se ha perdido ${n} en ${y.id}`);
            }
            for (const f of l.ref ?? []) if (!(l.dato === f.lista) && !filasTocadas) assert.equal(y.datos[f.lista].length, era[f.lista].length, `${cuento} → ${y.id}.${f.lista}`);
          }
          // 4. lo que ha cambiado dice lo mismo en todas
          if (l.quieto && y.datos[l.quieto]?.length) continue;
          if (['texto', 'numero', 'fecha'].includes(l.clase) && p.ultimo.tocadas.includes(l.clave) && !(l.lleno && !p.comun[l.clave])) assert.deepEqual(lee(l, y.datos), p.comun[l.clave], `${cuento} → ${y.id}.${l.dato}`);
          if (l.clase === 'nombres' && p.ultimo.tocadas.includes(l.clave)) for (const n of p.comun[l.clave]) if (!(comunAntes[l.clave] ?? []).some((m) => llano(m) === llano(n))) assert.ok(lee(l, y.datos).some((m) => llano(m) === llano(n)), `${cuento} → falta ${n} en ${y.id}`);
          // 5. nadie sale dos veces por culpa de la conexión
          if (l.clase === 'nombres' && y.id !== x.id && !porVoz) {
            const cuantos = (d) => (l.campo ? d[l.dato].map((f) => f[l.campo]) : d[l.dato]).map(llano).filter(Boolean);
            const rep = (d) => cuantos(d).length - new Set(cuantos(d)).size;
            assert.ok(rep(y.datos) <= rep(era), `${cuento} → repetido en ${y.id}: ${cuantos(y.datos)}`);
          }
        }
        // 6. y la herramienta sigue funcionando
        if (paso % 6) continue;
        const { invento } = compila(y.spec);
        assert.deepEqual(vista(invento, { ...estadoInicial(invento), datos: y.datos }).fallos, [], `${cuento} → ${y.id}`);
      }
      if (apuntes) assert.deepEqual(p.de(x.id).gastos, apuntes, cuento);
      // 7. lo que acaba de tocar la persona se queda como lo ha dejado
      if (puesto && !(puesto[0].lleno && puesto[1] === '')) assert.deepEqual(lee(puesto[0], p.de(x.id)), puesto[1], `${cuento}: ${puesto[0].dato}`);
    }
  }
});
test('estados viejos al azar: lo que ha llegado de otra no se pierde', () => {
  for (let semilla = 1; semilla <= 400; semilla++) {
    const r = azar(semilla * 104729);
    const p = roma();
    const x = p.piezas.find((y) => y.id === 'gastos_viaje');
    const viejo = structuredClone(x.datos);
    for (let i = 0; i < r.ent(1, 4); i++) {
      if (r.si(0.5)) p.ordena({ gente: { clave: 'gente', anade: [r.de(NOMBRES)] } });
      else p.ordena({ pon: { personas: r.ent(1, 7) } });
    }
    if (r.si(0.6)) viejo.gastos.push({ que: 'Cena', euros: 20, paga: 'Ana' });
    if (r.si(0.3)) viejo.gente.push({ nombre: r.de(['Zoe', 'Iker']) });
    if (r.si(0.3)) viejo.gente.shift();
    const y = p.piezas.find((z) => z.id === 'gastos_viaje');
    const eran = lee(y.enlaces[0], y.datos);
    const gastos = viejo.gastos.length;
    y.datos = alDia(y.enlaces, y.datos, viejo, y.spec);
    const r2 = conecta(p);
    for (const n of eran.filter((m) => !sinNombre(m))) assert.ok(r2.comun.gente.some((m) => llano(m) === llano(n)), `semilla ${semilla}: ${n}`);
    assert.equal(y.datos.gastos.length, gastos);
    assert.equal(new Set(y.datos.gente.map((g) => llano(g.nombre))).size, y.datos.gente.length);
  }
});
