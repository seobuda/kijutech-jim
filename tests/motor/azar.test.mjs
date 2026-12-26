// Miles de casos inventados al azar (siempre los mismos: el azar lleva semilla). No se mira qué sale, sino lo que
// nunca puede pasar: que el motor lance o se cuelgue, que toque el estado que recibe, que se pierda algo al
// guardarlo, que se lea NaN u [object Object], que el móvil y el servidor no digan lo mismo o que se llegue a JavaScript.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { analiza, enTexto, evalua, FormulaError, FUNCIONES } from '../../shared/inventos/formula.js';
import { compila, ejecuta, estadoInicial, estadoValido, hereda, lee, LIMITES, proximo, tic, toca, vista } from '../../shared/inventos/motor.js';
import { aplana, dado, ensaya, gesto } from '../../shared/inventos/ensayo.js';
import { EJEMPLOS } from '../../server/taller-guia.js';

const AHORA = Date.UTC(2026, 11, 25, 17, 30);
const FEO = /\bNaN\b|undefined|\[object|\bInfinity\b|function|=>|native code/;
const uno = (xs, r) => xs[Math.floor(r() * xs.length)];
const copia = (v) => JSON.parse(JSON.stringify(v));

// ---------- fórmulas ----------
const DATOS = { n: 3, z: 0, neg: -2.5, t: 'Ana', vacio_: '', b: true, nada_: null, xs: [3, 1, 2], ts: ['pan', 'té', ''], g: [{ q: 'Ana', e: 30, h: true }, { q: 'Luis', e: 12.5, h: false }, { q: null, e: null }], m: [[1, 2], [3, 4]], f: '2026-12-25', h: '18:30', ob: { a: 1 }, vacia_: [] };
const LITERAL = ['0', '1', '-1', '2.5', '1000000', "''", "'a'", "'12,5'", "'2027-01-31'", "'25:99'", 'verdadero', 'falso', 'nada', '[]', '[1, 2]', "['x', 'y']"];
const NOMBRES = Object.keys(FUNCIONES).filter((k) => !['quedan', 'lleva', 'en_marcha'].includes(k));
function formula(r, hondo = 0) {
  const x = r();
  if (hondo > 4 || x < 0.25) return r() < 0.5 ? uno(LITERAL, r) : uno(Object.keys(DATOS), r);
  const mas = () => formula(r, hondo + 1);
  if (x < 0.5) return `(${mas()} ${uno(['+', '-', '*', '/', '%', '^', '==', '!=', '<', '<=', '>', '>=', 'y', 'o'], r)} ${mas()})`;
  if (x < 0.56) return `(${mas()} ? ${mas()} : ${mas()})`;
  if (x < 0.6) return `${uno(['-', 'no '], r)}(${mas()})`;
  if (x < 0.65) return `(${mas()})[${mas()}]`;
  if (x < 0.7) return `(${mas()}).${uno(['q', 'e', 'largo', 'constructor', '__proto__', 'length', 'toString'], r)}`;
  const f = uno(NOMBRES, r);
  const d = FUNCIONES[f];
  const args = Array.from({ length: d.min + Math.floor(r() * (Math.min(d.max, d.min + 2) - d.min + 1)) }, mas);
  if (d.filas && args[1] && r() < 0.7) args[1] = uno(['e', 'q', 'fila', 'indice', 'fuera', 'fila.e', 'h', 'e > 10', "q == 'Ana'"], r);
  return `${f}(${args.join(', ')})`;
}
/** Un valor que se puede guardar: ni funciones, ni objetos que no sean datos, ni textos o listas sin límite. */
function sano(v, donde, hondo = 0) {
  if (v === null || ['number', 'boolean'].includes(typeof v)) return;
  if (typeof v === 'string') return assert.ok(v.length <= 4000, `${donde}: texto sin límite`);
  assert.equal(typeof v, 'object', `${donde}: sale ${typeof v}`);
  const p = Object.getPrototypeOf(v);
  assert.ok(p === Object.prototype || p === Array.prototype || p === null, `${donde}: sale algo que no son datos`);
  if (hondo < 5) for (const x of Object.values(v)) sano(x, donde, hondo + 1);
}
const calcula = (src, r) => evalua(analiza(src), { ahora: AHORA, zona: 'Europe/Madrid', azar: r, gasto: { n: 0 }, busca: (k) => (Object.hasOwn(DATOS, k) ? DATOS[k] : undefined), crono: () => 0 });

test('20.000 fórmulas al azar: dan un dato o un FormulaError, nunca otra cosa', () => {
  const r = dado(1);
  const antes = JSON.stringify(DATOS);
  let bien = 0;
  for (let i = 0; i < 20_000; i++) {
    const src = formula(r);
    let v;
    try {
      v = calcula(src, r);
    } catch (err) {
      assert.ok(err instanceof FormulaError || err instanceof RangeError, `${src}\n${err.stack}`);
      continue;
    }
    bien++;
    sano(v, src);
    assert.ok(!FEO.test(enTexto(v)), `${src} → ${enTexto(v)}`);
  }
  assert.ok(bien > 15_000, `solo ${bien} se calculan`);
  assert.equal(JSON.stringify(DATOS), antes, 'calcular no cambia los datos');
});

test('10.000 textos rotos: el que analiza nunca se cuelga ni lanza algo raro', () => {
  const r = dado(2);
  const trozos = ['(', ')', '[', ']', '{', '}', "'", '"', '\\', ',', '.', '?', ':', '+', '-', '*', '/', '^', '%', '=', '==', '!', '<', '&&', '||', 'y', 'o', 'no', 'suma', 'filtra', 'x', '1', '1.5', '..', ' ', '\n', '`', '$', 'ñ', '🎲', 'constructor', '__proto__', '=>', ';', '0x1', '1e9'];
  for (let i = 0; i < 10_000; i++) {
    const src = Array.from({ length: 1 + Math.floor(r() * 14) }, () => uno(trozos, r)).join(r() < 0.5 ? ' ' : '');
    try {
      analiza(src);
    } catch (err) {
      assert.ok(err instanceof FormulaError || err instanceof RangeError, `${src}\n${err.stack}`);
    }
  }
});

test('las cuentas cuadran con las de JavaScript', () => {
  const r = dado(3);
  for (let i = 0; i < 3000; i++) {
    const xs = Array.from({ length: 1 + Math.floor(r() * 8) }, () => Math.round((r() * 400 - 100) * 100) / 100);
    const l = `[${xs.join(', ')}]`;
    const cerca = (src, v) => assert.ok(Math.abs(calcula(src, r) - v) < 1e-6, `${src} → ${calcula(src, r)}, y es ${v}`);
    const suma = xs.reduce((a, b) => a + b, 0);
    cerca(`suma(${l})`, suma);
    cerca(`media(${l})`, suma / xs.length);
    cerca(`max(${l})`, Math.max(...xs));
    cerca(`cuenta(${l}, fila > 0)`, xs.filter((x) => x > 0).length);
    cerca(`suma(filtra(${l}, fila < 50), fila * 2)`, xs.filter((x) => x < 50).reduce((a, b) => a + b * 2, 0));
    cerca(`posicion(${l}, fila == ${xs.at(-1)})`, xs.indexOf(xs.at(-1)));
    assert.deepEqual(calcula(`ordena(${l})`, r), xs.slice().sort((a, b) => a - b));
    assert.deepEqual(calcula(`ordena(baraja(${l}))`, r), xs.slice().sort((a, b) => a - b));
    const d = calcula('azar(1, 6)', r);
    assert.ok(Number.isInteger(d) && d >= 1 && d <= 6);
    const dias = Math.floor(r() * 4000) - 2000;
    cerca(`dias_entre(hoy(), suma_dias(hoy(), ${dias}))`, dias);
  }
});

// ---------- inventos ----------
/** Un invento al azar que casi siempre compila: datos de todas las clases y piezas de todos los tipos. */
function invento(r) {
  const F = () => (r() < 0.5 ? uno(['n', 'n + 1', 'suma(g, e)', 'cuenta(xs)', 'c1', 'media(g, e)', 'n / z', 'lleva(k)', 'quedan(d)', 'max(xs)'], r) : formula2(r));
  const enFila = () => uno(['e', 'q', 'indice', 'e * 2', "q == 'Ana'", 'suma(g, e) / e', 'fila.e'], r);
  const T = (f = F) => `${uno(['Van ', '', 'Total: '], r)}{${f()}}${uno([' ya', ''], r)}`;
  const paso = (h = 0) => uno([
    () => ({ pon: 'n', valor: F() }), () => ({ pon: 'n', valor: 'azar(1, 6)' }), () => ({ pon: 't', valor: `'x' + ${F()}` }), () => ({ pon: 'xs', fila: F(), valor: F() }),
    () => ({ pon: 'g', fila: F(), campo: uno(['q', 'e', 'nuevo'], r), valor: F() }), () => ({ anade: 'g', fila: { q: 't', e: F() }, al_principio: r() < 0.5 }), () => ({ anade: 'xs', valor: F() }),
    () => ({ quita: 'g', fila: F() }), () => ({ quita: 'xs', donde: 'fila > 2' }), () => ({ vacia: uno(['n', 't', 'xs', 'g', 'b', 'ob'], r) }), () => ({ pon: 'ob', campo: 'a', valor: F() }),
    () => ({ crono: uno(['k', 'd'], r), orden: uno(['empieza', 'para', 'reinicia', 'alterna'], r) }), () => ({ di: T() }), () => ({ avisa: T(), minutos: F() }), () => ({ celebra: true }), () => ({ pon: 'b', valor: 'no b' }),
    () => (h > 2 ? { vibra: true } : { si: F(), haz: [paso(h + 1)], sino: [paso(h + 1)] }), () => (h > 2 ? { suena: 'tic' } : { cada: uno(['g', 'xs', 'rango(1, 5)', 'xs + xs'], r), haz: [paso(h + 1)] }),
  ], r)();
  const pieza = (h = 0) => ({ ...(r() < 0.15 && { si: F() }), ...uno([
    () => ({ tipo: 'texto', texto: T() }), () => ({ tipo: 'cifra', valor: F(), etiqueta: T(), tono: uno(['coral', "b ? 'luz' : 'azul'", F()], r) }), () => ({ tipo: 'boton', texto: 'Va', haz: uno(['a1', 'a2'], r), ...(r() < 0.3 && { activo: F() }) }),
    () => ({ tipo: 'contador', dato: 'n', min: F(), max: F(), al_cambiar: [paso()] }), () => ({ tipo: 'campo', dato: uno(['t', 'n', 'f'], r), formato: uno(['texto', 'numero', 'fecha', 'hora'], r) }), () => ({ tipo: 'interruptor', dato: 'b', etiqueta: 'B' }),
    () => ({ tipo: 'opciones', dato: 't', opciones: uno([['a', 'b'], 'g.q', 'xs', 'g', F()], r) }), () => ({ tipo: 'opciones', dato: 'xs', varias: true, opciones: [1, 2, 3] }), () => ({ tipo: 'deslizador', dato: 'n', min: F(), max: F(), valor: T() }),
    () => ({ tipo: 'lista', de: 'g', texto: T(enFila), derecha: T(enFila), marca: 'hecho', quitar: true }), () => ({ tipo: 'lista', de: uno(['filtra(g, e > 5)', 'ordena(g, -e)', 'xs'], r), texto: '{fila}', toca: [{ pon: 'g', fila: 'fila', campo: 'e', valor: 'indice' }], al_quitar: [{ quita: 'g', fila: 'fila' }] }),
    () => ({ tipo: 'tabla', de: 'g', columnas: [{ titulo: 'Q', texto: T(enFila) }], toca: 'de_fila' }), () => ({ tipo: 'formulario', campos: [{ id: 'q', etiqueta: 'Q' }, { id: 'e', etiqueta: 'E', tipo: 'numero', inicial: F() }], en: 'g', al_enviar: [paso()] }),
    () => ({ tipo: 'grafico', de: 'g', etiqueta: '{q}', valor: enFila() }), () => ({ tipo: 'progreso', valor: F(), max: F() }), () => ({ tipo: 'crono', crono: uno(['k', 'd'], r) }), () => ({ tipo: 'rejilla', de: uno(['xs', 'g', 'rango(1, 9)'], r), columnas: F(), texto: T(enFila), toca: [paso()] }),
    () => (h > 2 ? { tipo: 'separador' } : { tipo: uno(['fila', 'grupo'], r), piezas: [pieza(h + 1), pieza(h + 1)] }), () => (h > 1 ? { tipo: 'separador' } : { tipo: 'pestanas', pestanas: [{ titulo: 'A', piezas: [pieza(h + 1)] }, { titulo: 'B', piezas: [pieza(h + 1)] }] }),
    () => ({ tipo: 'repite', de: 'g', piezas: [{ tipo: 'contador', dato: 'fila.e' }, { tipo: 'campo', dato: 'fila.q' }, { tipo: 'texto', texto: T(enFila) }, { tipo: 'boton', texto: 'X', haz: 'de_fila' }] }),
  ], r)() });
  const cuerpo = uno([() => ({ forma: 'texto', texto: T() }), () => ({ forma: 'medidor', valor: F(), max: F() }), () => ({ forma: 'balanza', izquierda: F(), derecha: F() }), () => ({ forma: 'montones', de: uno(['g', 'xs', F()], r), valor: 'numero(fila)', etiqueta: '{fila}' }), () => ({ forma: 'reloj', crono: uno(['k', 'd'], r) }), () => ({ forma: 'dado', valor: F() })], r)();
  return {
    nombre: 'Azar', datos: { n: 3, z: 0, t: 'Ana', b: true, f: '2026-12-25', xs: [3, 1, 2], g: [{ q: 'Ana', e: 30 }, { q: 'Luis', e: 12.5 }], ob: { a: 1 } }, calculos: { c1: 'n * 2 + suma(g, e)', c2: formula2(r) },
    cronos: { k: {}, d: { segundos: uno(['30', 'n', 'n * 10', 'c1'], r), repite: r() < 0.4, al_terminar: [paso(), paso()] } }, acciones: { a1: [paso(), paso()], a2: [paso(), paso(), paso()], de_fila: [{ pon: 'g', fila: 'indice', campo: 'e', valor: 'indice + 1' }] }, cuerpo, pantalla: [pieza(), pieza(), pieza(), pieza(), pieza()],
  };
}
/** Una fórmula al azar que solo usa nombres que existen en el invento. */
const formula2 = (r) => {
  const f = formula(r, 2);
  return /neg|vacio_|nada_|ts|\bm\b|\bh\b|vacia_|azar|elige|baraja|fuera/.test(f) ? 'n' : f.replace(/\bconstructor\b|__proto__|length|toString/g, 'e');
};
const textos = (v) => JSON.stringify(v, (k, x) => (typeof x === 'number' && !Number.isFinite(x) ? 'NaN' : x));

test('1.200 inventos al azar, manejados al azar: nada se rompe', () => {
  let compilan = 0;
  let toques = 0;
  for (let s = 0; s < 1200; s++) {
    const r = dado(1000 + s);
    const spec = invento(r);
    const { ok, invento: inv, errores } = compila(spec);
    if (!ok) {
      assert.ok(errores.length && errores.every((e) => e.donde && e.mensaje));
      continue;
    }
    compilan++;
    // compilar lo ya compilado da lo mismo: así se puede guardar cualquiera de los dos
    const otra = compila(copia(inv));
    assert.deepEqual(otra.errores, [], `semilla ${s}`);
    let e = estadoInicial(inv);
    let t = AHORA;
    for (let i = 0; i < 12; i++) {
      const op = { ahora: t, zona: 'Europe/Madrid', azar: dado(s * 31 + i) };
      const antes = JSON.stringify(e);
      const v = vista(inv, e, op);
      const donde = `semilla ${s}, paso ${i}`;
      assert.ok(!FEO.test(textos(v)), `${donde}: ${FEO.exec(textos(v))?.[0]} en ${textos(v).slice(0, 3000)}`);
      assert.ok(!FEO.test(lee(inv, e, op).join('\n')), donde);
      assert.equal(textos(vista(otra.invento, e, op)), textos(v), donde);
      const p = uno(aplana(v.piezas), r);
      const g = p && gesto(p, r, r() < 0.4);
      const x = g ? toca(inv, e, p.clave, g, op) : ejecuta(inv, e, uno(Object.keys(inv.acciones), r), op);
      assert.equal(JSON.stringify(e), antes, `${donde}: cambia el estado que recibe`);
      assert.equal(typeof x.ok, 'boolean');
      if (!x.ok) assert.ok(x.error && x.estado === e && !x.efectos.length, `${donde}: si falla, no hace nada a medias`);
      assert.ok(!FEO.test(textos(x.efectos)), `${donde}: ${textos(x.efectos)}`);
      toques++;
      // se guarda, se recupera y es lo mismo
      const vuelve = estadoValido(inv, JSON.parse(JSON.stringify(x.estado)));
      assert.deepEqual(vuelve, x.estado, donde);
      assert.ok(JSON.stringify(x.estado).length <= LIMITES.estado * 1.1, donde);
      e = vuelve;
      t += Math.floor(r() * 90_000);
      const pr = proximo(inv, e);
      assert.ok(pr === null || Number.isFinite(pr), donde);
      const y = tic(inv, e, { ...op, ahora: t });
      e = y.estado;
      assert.deepEqual(estadoValido(inv, copia(e)), e, donde);
    }
    const clase = (v) => (Array.isArray(v) ? 'lista' : typeof v);
    for (const [k, v] of Object.entries(hereda(inv, e).datos)) if (clase(e.datos[k]) === clase(inv.datos[k])) assert.deepEqual(v, e.datos[k], `semilla ${s}: heredar de uno mismo no pierde «${k}»`);
  }
  assert.ok(compilan > 500, `solo compilan ${compilan}`);
  assert.ok(toques > 5000);
});

test('basura en el sitio de un invento, de un estado o de un toque', () => {
  const r = dado(5);
  const cosas = [null, undefined, 0, -1, NaN, '', 'x', '__proto__', true, [], [null], {}, { tipo: 'lista' }, { constructor: 1 }, [[[]]], 'a'.repeat(5000), { datos: null }, JSON.parse('{"__proto__":{"x":1}}')];
  const estropea = (v, h = 0) => {
    if (h > 5 || r() < 0.06) return uno(cosas, r);
    if (Array.isArray(v)) return v.map((x) => estropea(x, h + 1));
    if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [r() < 0.02 ? uno(['__proto__', 'constructor', 'si', '', '1a'], r) : k, estropea(x, h + 1)]));
    return v;
  };
  for (let i = 0; i < 3000; i++) {
    const { como_se_usa, ...spec } = uno(EJEMPLOS, r).invento;
    const roto = estropea(spec);
    const c = compila(roto);
    if (c.ok) lee(c.invento, estadoInicial(c.invento), { ahora: AHORA });
    else assert.ok(c.errores.length);
    const bueno = compila(spec).invento;
    const e = estadoValido(bueno, estropea(estadoInicial(bueno)));
    const op = { ahora: AHORA, azar: r };
    assert.ok(!FEO.test(lee(bueno, e, op).join('\n').replace(/a{50,}/g, '')));
    tic(bueno, e, op);
    proximo(bueno, e);
    const p = uno(aplana(vista(bueno, e, op).piezas), r);
    toca(bueno, e, uno([p.clave, '', '9.9', '0:5', '-1', 'x', null, '1.0:99.0'], r), uno([{ que: 'pulsa' }, { que: 'pon', valor: uno(cosas, r) }, { que: 'envia', valores: uno(cosas, r) }, { que: 'toca', i: uno(cosas, r) }, {}, null, undefined], r), op);
  }
  assert.equal({}.x, undefined, 'nadie ha ensuciado el prototipo');
});

test('nada llega a lo que hay detrás: constructor, __proto__ y compañía', () => {
  for (const k of ['constructor', '__proto__', 'toString', 'valueOf', 'hasOwnProperty', '__defineGetter__']) {
    for (const src of [`ob.${k}`, `ob['${k}']`, `g[0].${k}`, `t.${k}`, `xs.${k}[0]`, `g.${k}[0]`, `busca(g, q == 'Ana').${k}`, `mapa(g, ${k})[0]`]) {
      let v = null;
      try {
        v = calcula(src, Math.random);
      } catch (err) {
        assert.ok(err instanceof FormulaError);
      }
      assert.ok(v === null || v === undefined, `${src} → ${String(v)}`);
    }
    assert.equal(compila({ nombre: 'x', datos: JSON.parse(`{"${k}": 1}`), pantalla: [{ tipo: 'cifra', valor: k }] }).ok && k !== 'toString' && k !== 'valueOf' && k !== 'hasOwnProperty' && k !== '__defineGetter__', false, k);
  }
  const { invento: inv } = compila({ nombre: 'x', datos: { g: [] }, pantalla: [{ tipo: 'formulario', campos: [{ id: 'q', etiqueta: 'Q' }], en: 'g' }, { tipo: 'cifra', valor: 'suma(g, toString_)' }].slice(0, 1) });
  const e = estadoValido(inv, JSON.parse('{"datos":{"g":[{"__proto__":{"malo":1},"q":"a"}],"__proto__":{"malo":1}},"cronos":{"__proto__":{}}}'));
  assert.equal(e.malo ?? e.datos.malo ?? e.datos.g[0].malo ?? {}.malo, undefined);
});

test('el ensayo aguanta cualquier invento y tarda poco', () => {
  const t0 = Date.now();
  for (let s = 0; s < 120; s++) assert.ok(Array.isArray(ensaya(invento(dado(5000 + s)), { topeMs: 150 })));
  assert.ok(Date.now() - t0 < 30_000);
});

test('el servidor y el móvil dicen lo mismo aunque tengan otro idioma y otra hora', () => {
  // el mismo guion en otro proceso con otro idioma y otra zona del sistema
  const guion = `
    import { compila, ejecuta, estadoInicial, lee, vista } from './shared/inventos/motor.js';
    const inv = compila({ nombre: 'x', datos: { n: 12345.678, f: '2026-12-25', xs: ['ñu', 'nube', 'Ábaco', 'zeta', 'árbol', 'item 10', 'item 9'] }, acciones: { a: [{ pon: 'n', valor: 'n * 1.1' }] },
      pantalla: [{ tipo: 'texto', texto: "{euros(n)} {num(n, 1)} {fecha(f)} {hoy()} {hora()} {dia_semana(f)} {junta(ordena(xs))} {mayusculas('ñandú i')}" }] }).invento;
    const op = { ahora: ${AHORA}, zona: 'Europe/Madrid', azar: () => 0.5 };
    let e = estadoInicial(inv);
    for (let i = 0; i < 5; i++) e = ejecuta(inv, e, 'a', op).estado;
    console.log(JSON.stringify([vista(inv, e, op), lee(inv, e, op), e]));`;
  const corre = (env) => spawnSync(process.execPath, ['--input-type=module', '-e', guion], { encoding: 'utf8', env: { ...process.env, ...env } }).stdout;
  const a = corre({ TZ: 'America/Los_Angeles', LANG: 'en_US.UTF-8', LC_ALL: 'en_US.UTF-8' });
  assert.ok(a.includes('€'));
  assert.equal(a, corre({ TZ: 'Asia/Tokyo', LANG: 'tr_TR.UTF-8', LC_ALL: 'tr_TR.UTF-8' }));
});
