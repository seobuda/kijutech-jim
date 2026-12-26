// El taller sin red: la guía, los ejemplos, el ensayo y el circuito con un Claude de mentira.
import test from 'node:test';
import assert from 'node:assert/strict';
import { EJEMPLOS, GUIA } from '../../server/taller-guia.js';
import { TALLER, aplicaCambios, construye, leeJson, ponAjustes, prueba } from '../../server/taller.js';
import { ensaya } from '../../shared/inventos/ensayo.js';
import { compila, estadoInicial, lee, toca, vista } from '../../shared/inventos/motor.js';
import { aplana } from '../../shared/inventos/ensayo.js';

const sin = ({ como_se_usa, ...spec }) => spec;
/** Un cliente que contesta lo que se le diga, letra a letra. */
const claude = (...respuestas) => {
  const pedidas = [];
  return { pedidas, messages: { stream(params) {
    pedidas.push(structuredClone(params));
    const texto = respuestas.shift();
    const oyentes = [];
    return { on: (que, fn) => que === 'text' && oyentes.push(fn), async finalMessage() {
      for (const t of texto.match(/[\s\S]{1,9}/g)) oyentes.forEach((fn) => fn(t));
      return { stop_reason: 'end_turn', content: [{ type: 'text', text: texto }], usage: { output_tokens: 1 } };
    } };
  } } };
};
const DADO = { nombre: 'Dado', icono: '🎲', datos: { n: 1 }, acciones: { tirar: [{ pon: 'n', valor: 'azar(1, 6)' }] }, pantalla: [{ tipo: 'cifra', valor: 'n' }, { tipo: 'boton', texto: 'Tirar', haz: 'tirar' }] };

test('los ejemplos de la guía pasan la comprobación y el ensayo', () => {
  for (const e of EJEMPLOS) assert.deepEqual(ensaya(sin(e.invento)), [], e.invento.nombre);
  assert.ok(!/\$\{|undefined|\[object/.test(GUIA));
});

test('el ejemplo de los gastos dice bien quién debe a quién', () => {
  const inv = compila(sin(EJEMPLOS[0].invento)).invento;
  let e = estadoInicial(inv);
  const form = aplana(vista(inv, e).piezas).find((p) => p.tipo === 'formulario');
  for (const [que, euros, paga] of [['Hotel', 90, 'Ana'], ['Cena', 30, 'Luis']]) {
    const r = toca(inv, e, form.clave, { que: 'envia', valores: { que, euros, paga } });
    assert.ok(r.ok, r.error);
    e = r.estado;
  }
  assert.deepEqual(e.datos.pagos, [{ de: 'Marta', a: 'Ana', cuanto: 40 }, { de: 'Luis', a: 'Ana', cuanto: 10 }]);
  assert.ok(lee(inv, e).some((l) => /Marta le da a Ana · 40 €/.test(l)));
});

test('lo que ha dicho la persona siempre se puede cambiar', () => {
  const spec = { nombre: 'V', icono: 'x', datos: { viaje: '2027-02-14', total: 3000, interno: 7, a: 5 }, pantalla: [{ tipo: 'cifra', valor: 'total + interno + dias_entre(hoy(), viaje)' }, { tipo: 'contador', dato: 'a' }] };
  const r = ponAjustes(spec, 'reparte 3.000 euros para el 14 de febrero, 5');
  assert.deepEqual(r.pantalla.at(-1).piezas.map((p) => [p.dato, p.formato, p.etiqueta]), [['viaje', 'fecha', 'Viaje'], ['total', 'numero', 'Total']]);
  assert.deepEqual(ponAjustes(r, 'reparte 3.000 euros'), r);
  assert.deepEqual(ensaya(r), []);
});

test('una acción que nadie puede llamar se quita sin gastar otra vuelta', () => {
  const spec = { ...structuredClone(DADO), datos: { n: 1, g: [{ q: 'a' }] } };
  spec.acciones.suelta = [{ quita: 'g', fila: 'fila' }];
  assert.deepEqual([prueba(spec).errores, Object.keys(spec.acciones)], [[], ['tirar']]);
});

test('al cambiar, los valores de partida nuevos entran sin pisar lo apuntado', () => {
  const pantalla = [{ tipo: 'cifra', valor: 'meta - suma(g, n)' }, { tipo: 'lista', de: 'g', texto: '{q} {n}' }, { tipo: 'lista', de: 'c', texto: '{fila}' }];
  const v1 = { nombre: 'B', icono: 'x', datos: { meta: 400, g: [{ q: 'Rita', n: 0 }, { q: 'Sam', n: 0 }], c: ['pan'] }, pantalla };
  const v2 = { ...v1, datos: { meta: 450, g: [{ q: 'Marga', n: 0 }, { q: 'Sam', n: 0 }], c: ['pan', 'leche'] } };
  const con = (datos, ahora) => prueba(structuredClone(v2), { actual: { spec: v1, estado: { datos, cronos: {} } }, ahora }).estado.datos;
  assert.deepEqual(con({ meta: 400, g: [{ q: 'Rita', n: 5 }, { q: 'Sam', n: 0 }], c: ['pan'] }), { meta: 450, g: [{ q: 'Marga', n: 5 }, { q: 'Sam', n: 0 }], c: ['pan', 'leche'] });
  assert.deepEqual(con({ meta: 400, g: [], c: ['pan', 'sal'] }).c, ['pan', 'sal', 'leche']);
  // lo que la persona cambió se queda, y lo que ponen los pasos no se hace dos veces
  assert.deepEqual(con({ meta: 500, g: [], c: ['pan'] }, [{ anade: 'c', valor: "'leche'" }]), { meta: 500, g: [], c: ['pan', 'leche'] });
});

test('el ensayo encuentra lo que la comprobación no ve', () => {
  const con = (o) => ensaya({ nombre: 'X', icono: 'x', ...o }).map((e) => e.mensaje).join('\n');
  assert.match(con({ datos: { a: [{ x: 1 }], b: [{ w: 2 }] }, pantalla: [{ tipo: 'cifra', valor: 'suma(a, w)' }] }), /«w» en una fila que no lo tiene/);
  assert.match(con({ datos: { a: ['uno'], b: [{ nombre: 'z' }] }, pantalla: [{ tipo: 'lista', de: 'a', texto: '{nombre}' }] }), /valores sueltos/);
  assert.match(con({ datos: { n: 0 }, pantalla: [{ tipo: 'cifra', valor: '10 / n' }] }), /Protégelo/);
  assert.match(con({ datos: { a: [{ q: 'Ana' }] }, pantalla: [{ tipo: 'cifra', valor: "cuenta(filtra(a, fila == 'Ana'))" }] }), /la de fuera es «fuera»/);
  // si fuera hay un texto suelto, se entiende que «fila» es ese
  assert.equal(con({ datos: { a: [{ q: 'Ana' }], b: ['Ana'] }, pantalla: [{ tipo: 'lista', de: 'b', texto: '{posicion(a, q == fila)}' }] }), '');
  assert.match(con({ datos: { n: 0 }, acciones: { a: [{ pon: 'n', valor: 'n' }] }, pantalla: [{ tipo: 'boton', texto: 'Suma', haz: 'a' }] }), /«Suma» no hace nada/);
  assert.match(con({ datos: { n: 0 }, pantalla: [{ tipo: 'texto', texto: 'nunca', si: 'n > 0' }] }), /no se ve nada/);
  assert.match(con({ datos: { n: 2 }, pantalla: [{ tipo: 'texto', texto: "{n > 1 ? 'x = {num(n, 1)}' : 'nada'}" }] }), /llaves no hacen nada/);
  assert.match(con({ datos: { gana: '' }, pantalla: [{ tipo: 'texto', texto: "Gana: {gana}" }] }), /nada lo cambia nunca/);
  const canciones = (de) => con({ datos: { c: [] }, pantalla: [{ tipo: 'formulario', en: 'c', campos: [{ id: 'q', etiqueta: 'Q' }, { id: 'min', etiqueta: 'M', tipo: 'numero' }] }, { tipo: 'lista', de: 'c', texto: de }] });
  assert.match(canciones('{q}'), /no se usa ni se enseña/);
  assert.equal(canciones('{q} {min}'), '');
  assert.equal(con(DADO), '');
});

test('se lee el JSON aunque venga con adornos', () => {
  assert.deepEqual(leeJson('Aquí va:\n```json\n{"a": [1, 2,], "b": "x,]",}\n```'), { a: [1, 2], b: 'x,]' });
  assert.deepEqual(leeJson('{"a":"dos\nlíneas"}'), { a: 'dos\nlíneas' });
  // llaves de más o de menos
  assert.deepEqual(leeJson('{"p":[{"a":[1,2]},{"b":"]}"}]},"c":1}'), { p: [{ a: [1, 2] }, { b: ']}' }], c: 1 });
  assert.deepEqual(leeJson('{"p":[{"a":[{"x":1}],"c":1},{"b":2}]}}'), { p: [{ a: [{ x: 1 }], c: 1 }, { b: 2 }] });
  assert.deepEqual(leeJson('{"p":[{"a":[{"x":1]},{"b":2}]}'), { p: [{ a: [{ x: 1 }] }, { b: 2 }] });
  assert.throws(() => leeJson('nada'), SyntaxError);
  assert.throws(() => leeJson('{"a": }'), SyntaxError);
});

test('los cambios se juntan por nombres y null borra', () => {
  const a = { nombre: 'A', datos: { x: 1, y: 2 }, pantalla: [1] };
  assert.deepEqual(aplicaCambios(a, { datos: { y: null, z: 3 }, pantalla: [2] }), { nombre: 'A', datos: { x: 1, z: 3 }, pantalla: [2] });
  assert.deepEqual(a, { nombre: 'A', datos: { x: 1, y: 2 }, pantalla: [1] });
});

test('monta, dice el nombre enseguida, y arregla lo que falla', async () => {
  const fases = [];
  const mala = { ...DADO, como_se_usa: 'Toca tirar.', acciones: { tirar: [{ pon: 'm', valor: '1' }] } };
  const c = claude(JSON.stringify(mala), JSON.stringify({ acciones: DADO.acciones }));
  const usos = [];
  const r = await construye({ peticion: 'un dado' }, { client: c, onFase: (f) => fases.push(f), onUso: (u, m) => usos.push(m) });
  assert.equal(r.ok, true);
  assert.deepEqual([r.intentos, r.comoSeUsa, r.spec.acciones], [2, 'Toca tirar.', DADO.acciones]);
  assert.deepEqual(fases.map((f) => f.fase), ['piensa', 'monta', 'monta', 'prueba', 'arregla', 'prueba']);
  assert.deepEqual(fases[2], { fase: 'monta', nombre: 'Dado', icono: '🎲' });
  assert.equal(usos.length, 2);
  assert.match(c.pedidas[1].messages[2].content, /No existe el dato «m»/);
  assert.deepEqual(c.pedidas[0].system, c.pedidas[1].system);
});

test('lo que no funciona no se entrega, y lo imposible se dice', async () => {
  const r = await construye({ peticion: 'x' }, { client: claude('{}', 'nada', '{"pantalla":[]}') });
  assert.equal(r.ok, false);
  assert.match(r.error, /No he conseguido/);
  assert.deepEqual(await construye({ peticion: 'x' }, { client: claude('{"imposible":"No puedo llamar a tu madre."}') }), { ok: false, error: 'No puedo llamar a tu madre.' });
});

test('al cambiar se conserva lo apuntado', async () => {
  const actual = { spec: DADO, estado: { datos: { n: 5 }, cronos: {} } };
  const pide = (o) => construye({ peticion: 'x', actual }, { client: claude(JSON.stringify(o), '{}', '{}') });
  const r = await pide({ datos: { veces: 0 }, pantalla: [...DADO.pantalla, { tipo: 'cifra', valor: 'veces' }], ahora: [{ pon: 'veces', valor: 'n + 1' }] });
  assert.deepEqual([r.ok, r.estado.datos, r.spec.nombre], [true, { n: 5, veces: 6 }, 'Dado']);
  // envuelto en «cambios» también cuenta: si no, diría que lo ha hecho sin tocar nada
  assert.equal((await pide({ cambios: { nombre: 'Dado de Eva' } })).spec.nombre, 'Dado de Eva');
  // un campo nuevo en filas que ya estaban, y un nombre sin comillas
  const lista = { nombre: 'L', icono: 'x', datos: { g: [] }, pantalla: [{ tipo: 'formulario', campos: [{ id: 'q', etiqueta: 'Q' }], en: 'g' }, { tipo: 'lista', de: 'g', texto: '{q}' }] };
  const con = { ...lista, pantalla: [{ tipo: 'formulario', campos: [{ id: 'q', etiqueta: 'Q' }, { id: 'e', etiqueta: 'E', tipo: 'numero' }], en: 'g' }, { tipo: 'cifra', valor: 'suma(g, e)' }] };
  const p = prueba(con, { actual: { spec: lista, estado: { datos: { g: [{ q: 'pan' }] }, cronos: {} } }, ahora: [{ anade: 'g', fila: { q: 'Pedro', e: 2 } }] });
  assert.deepEqual([p.errores, p.estado.datos.g], [[], [{ q: 'pan', e: 0 }, { q: 'Pedro', e: 2 }]]);
  assert.match(prueba({ ...DADO, datos: { n: 'uno' } }, { actual }).errores[0].mensaje, /se perdería lo apuntado/);
  assert.equal((await pide({ ahora: [{ pon: 'nada_', valor: '1' }] })).ok, false);
});

test('si piensa demasiado se pide otra a la vez, y se sigue con la primera que empieza', async () => {
  const [lento, directa] = [TALLER.otraMs, TALLER.directaMs];
  TALLER.otraMs = 20;
  try {
    // cada llamada: cuánto tarda en empezar a escribir y qué da
    const cliente = (llamadas) => {
      const hechas = [];
      return { hechas, messages: { stream(_, { signal }) {
        const { ms, falla } = llamadas[hechas.length];
        const oye = {};
        const yo = { cortada: false };
        hechas.push(yo);
        const final = new Promise((si, no) => {
          setTimeout(() => oye.streamEvent?.({ type: 'message_start', message: { usage: { input_tokens: 10, output_tokens: 1 } } }), 1);
          const t = setTimeout(() => {
            const texto = JSON.stringify(DADO);
            oye.text?.(texto);
            setTimeout(() => (falla ? no(new Error(falla)) : si({ stop_reason: 'end_turn', content: [{ type: 'text', text: texto }], usage: { input_tokens: 10, output_tokens: 5 } })), 5);
          }, ms);
          signal.addEventListener('abort', () => { clearTimeout(t); yo.cortada = true; no(new Error('cortada')); });
        });
        return { on: (que, fn) => (oye[que] = fn), finalMessage: () => final };
      } } };
    };
    const con = async (llamadas) => {
      const client = cliente(llamadas);
      const usos = [];
      const r = await construye({ peticion: 'un dado' }, { client, onUso: (u) => usos.push(u) }).catch((e) => e);
      return [r.ok ?? r.message, client.hechas.map((x) => x.cortada), usos.length];
    };
    assert.deepEqual(await con([{ ms: 5 }]), [true, [false], 1]); // rápida: una sola
    assert.deepEqual(await con([{ ms: 500 }, { ms: 5 }]), [true, [true, false], 2]); // se corta la lenta, y se cuenta su gasto
    TALLER.directaMs = 40;
    assert.deepEqual(await con([{ ms: 500 }, { ms: 500 }, { ms: 5 }]), [true, [true, true, false], 3]); // y si ni así, sin pensar
    TALLER.directaMs = directa;
    assert.deepEqual(await con([{ ms: 45 }, { ms: 500 }]), [true, [false, true], 2]);
    assert.deepEqual(await con([{ ms: 500 }, { ms: 5, falla: 'averia' }]), ['averia', [true, false], 2]);
  } finally {
    Object.assign(TALLER, { otraMs: lento, directaMs: directa });
  }
});
