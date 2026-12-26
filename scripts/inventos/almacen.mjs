// Comprueba el almacén sin gastar nada: node scripts/inventos/almacen.mjs [categoría] [--id=una] [--ver]
//   --ver  enseña lo que se lee en la pantalla al abrirla y después de cada prueba
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { busca, CATEGORIAS, PLANTILLAS, palabras, viste } from '../../server/almacen/index.js';
import { saca } from '../../server/bancos/index.js';
import { aplana, dado, ensaya } from '../../shared/inventos/ensayo.js';
import { compila, ejecuta, estrena, lee, LIMITES, llega, tic, toca, vista } from '../../shared/inventos/motor.js';

const llano = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[\s\u00a0\u202f]+/g, ' ').toLowerCase();
/** Está escrito, y si es un número, entero: «9» no vale por «90». */
const esta = (todo, que) => {
  const q = llano(que).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`${/^\d/.test(q) ? '(?<![\\d.,])' : ''}${q}${/\d$/.test(q) ? '(?![\\d]|[.,]\\d)' : ''}`).test(todo);
};
const PLANOS = ['envia', 'pulsa', 'pon', 'marca', 'quita', 'toca', 'casilla', 'accion', 'espera', 'dice', 'tira', 'ente', 'otra', 'lee'];

/** Hace las pruebas de una plantilla. Devuelve los fallos y lo que se ha ido leyendo. */
export function comprueba(p) {
  const mal = [];
  const visto = [];
  const di = (t) => mal.push(t);
  for (const k of ['id', 'pide', 'para', 'invento', 'pruebas']) if (!p[k]) di(`falta «${k}»`);
  if (mal.length) return { mal, visto };
  if (!/^[a-z0-9_]{3,40}$/.test(p.id)) di('el id: minúsculas, números y _');
  if (p.pide.length < 6) di('«pide»: 6 frases como poco, dichas de formas distintas');
  if (new Set(p.pide.map((t) => palabras(t).sort().join(' '))).size < p.pide.length) di('«pide»: hay frases casi iguales');
  if (!p.pruebas.length || !p.pruebas.some((x) => x.pasos?.some((y) => !y.lee))) di('«pruebas»: al menos una tiene que usar la herramienta');
  for (const k of Object.keys(p.ajusta ?? {})) if (!Object.hasOwn(p.invento.datos ?? {}, k)) di(`«ajusta.${k}» no está en los datos`);
  if (!p.invento.como_se_usa) di('falta como_se_usa');
  if (JSON.stringify(p.invento).length > LIMITES.json / 2) di('es demasiado larga');
  const base = viste(p);
  if (!base.ok) return { mal: [...mal, base.error, ...compila({ ...p.invento, como_se_usa: undefined }).errores.map((e) => `${e.donde}: ${e.mensaje}`)], visto };
  for (const semilla of [7, 1234, 99]) for (const e of ensaya(base.spec, { semilla })) di(`${e.donde}: ${e.mensaje}`);

  p.pruebas.forEach((x, n) => {
    const v = viste(p, { datos: x.con });
    const aqui = `prueba ${n + 1}`;
    if (!v.ok) return di(`${aqui}: ${v.error}`);
    const faltan = Object.keys(x.con ?? {}).filter((k) => !v.puestos.includes(k));
    if (faltan.length) di(`${aqui}: ${faltan.join(', ')} no está en «ajusta»`);
    for (const e of ensaya(v.spec, { semilla: 5 })) di(`${aqui}: ${e.donde}: ${e.mensaje}`);
    Object.assign(v.spec.datos, x.banco); // las preguntas salen al azar: para probar, unas fijas
    const inv = compila(v.spec).invento;
    let e = estrena(inv);
    // una hora fija y cómoda: nada cambia de día a mitad de la prueba
    let t = new Date().setHours(12, 0, 0, 0);
    const azar = dado(3);
    const op = () => ({ ahora: t, zona: 'Europe/Madrid', azar });
    let efectos = [];
    const mira = (que, donde) => {
      const w = vista(inv, e, op());
      const lineas = [`(cuerpo: ${Object.values(w.cuerpo).map((y) => (Array.isArray(y) ? y.map((m) => `${m.etiqueta} ${m.texto || m.valor}`).join(', ') : y)).join(' ')})`, ...lee(inv, e, op())];
      visto.push(`— ${donde} —`, ...lineas, ...(efectos.length ? [`(efectos: ${efectos.map((f) => `${f.tipo} ${f.texto ?? f.sonido ?? ''}`.trim()).join(' · ')})`] : []));
      const todo = llano(lineas.join('\n'));
      for (const q of [].concat(que ?? [])) {
        if (q?.no !== undefined) esta(todo, q.no) && di(`${donde}: no tenía que leerse «${q.no}»`);
        else if (q?.efecto) efectos.some((f) => q.efecto.split('|').includes(f.tipo)) || di(`${donde}: tenía que haber ${q.efecto}`);
        else if (!String(q).split('|').some((o) => esta(todo, o))) di(`${donde}: tenía que leerse «${q}»`);
      }
    };
    mira(x.lee, `${aqui}, al abrir`);
    const piezas = () => aplana(vista(inv, e, op()).piezas);
    (x.pasos ?? []).forEach((s, i) => {
      const donde = `${aqui}, paso ${i + 1}`;
      const k = PLANOS.find((y) => s[y] !== undefined);
      if (!k) return di(`${donde}: no sé hacer ${JSON.stringify(s)}`);
      if (k === 'lee') return mira(s.lee, donde);
      if (k === 'espera') {
        t += s.espera * 1000;
        const r = tic(inv, e, op());
        e = r.estado;
        efectos = r.efectos;
        return;
      }
      if (k === 'accion') {
        const r = ejecuta(inv, e, s.accion, op());
        if (!r.ok) return di(`${donde}: ${r.error}`);
        e = r.estado;
        efectos = r.efectos;
        return;
      }
      const es = (a) => llano(a ?? '') === llano(s[k]);
      const contiene = (a) => llano(a ?? '').includes(llano(s[k]));
      const cual = (xs) => xs[s.cual ?? 0];
      let pieza;
      let gesto;
      if (k === 'envia') {
        pieza = cual(piezas().filter((y) => y.tipo === 'formulario' && es(y.boton)));
        gesto = pieza && { que: 'envia', valores: { ...Object.fromEntries(pieza.campos.map((c) => [c.id, c.inicial])), ...s.valores } };
      } else if (k === 'pulsa') {
        pieza = cual(piezas().filter((y) => y.tipo === 'boton' && es(y.texto)));
        if (pieza && !pieza.activo) return di(`${donde}: «${s.pulsa}» está apagado`);
        gesto = { que: 'pulsa' };
      } else if (k === 'pon') {
        pieza = cual(piezas().filter((y) => ['contador', 'campo', 'opciones', 'interruptor', 'deslizador'].includes(y.tipo) && es(y.etiqueta)));
        gesto = pieza?.tipo === 'interruptor' ? { que: 'alterna' } : { que: 'pon', valor: s.valor };
      } else if (['dice', 'tira', 'ente', 'otra'].includes(k)) {
        // en un tablero: { dice: 'caballo a f3' }, { tira: true }, { ente: true } y { otra: true }
        pieza = piezas().find((y) => y.tipo === 'tablero');
        gesto = { que: k, ...(k === 'dice' && { valor: s.dice }) };
      } else if (k === 'casilla') {
        pieza = cual(piezas().filter((y) => y.tipo === 'rejilla').slice(s.rejilla ?? 0));
        gesto = { que: 'toca', i: s.casilla };
      } else {
        const lista = piezas().filter((y) => ['lista', 'tabla', 'rejilla'].includes(y.tipo)).flatMap((y) => (y.filas ?? y.casillas).filter((f) => contiene([f.texto, f.detalle, f.derecha, ...(f.celdas ?? [])].join(' '))).map((f) => ({ pieza: y, i: f.i })))
          .filter(({ pieza: y }) => (k === 'marca' ? y.marcable : k === 'quita' ? y.quitar : y.tocable));
        const f = cual(lista);
        pieza = f?.pieza;
        gesto = { que: k, i: f?.i };
      }
      if (!pieza) return di(`${donde}: no encuentro «${s[k]}» para ${k}`);
      const r = toca(inv, e, pieza.clave, gesto, op());
      if (!r.ok) return di(`${donde}: ${r.error}`);
      e = r.estado;
      efectos = r.efectos;
      for (const f of efectos.filter((y) => y.tipo === 'trae')) {
        const s2 = llega(inv, e, f, saca(f.banco, f), op());
        if (!s2.ok) return di(`${donde}: ${s2.error}`);
        e = s2.estado;
        efectos = [...efectos, ...s2.efectos];
      }
    });
    if (x.pasos?.length && !x.pasos.at(-1).lee) mira([], `${aqui}, al final`);
  });
  return { mal: [...new Set(mal)], visto };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cat = process.argv[2]?.startsWith('--') ? '' : process.argv[2];
  const id = process.argv.find((a) => a.startsWith('--id='))?.slice(5);
  if (cat && !CATEGORIAS[cat]) throw new Error(`No está server/almacen/${cat}.js`);
  const estas = PLANTILLAS.filter((p) => (!cat || p.categoria === cat) && (!id || p.id === id));
  let mal = 0;
  const vistos = new Map();
  for (const p of PLANTILLAS) vistos.set(p.id, (vistos.get(p.id) ?? 0) + 1);
  for (const p of estas) {
    const r = comprueba(p);
    if (vistos.get(p.id) > 1) r.mal.push('ese id está repetido');
    // cada frase tiene que encontrar su herramienta entre las seis primeras
    for (const f of p.pide) if (!busca(f, 6).some((x) => x.id === p.id)) r.mal.push(`«${f}» no la encuentra: salen ${busca(f, 3).map((x) => x.id).join(', ')}`);
    if (r.mal.length) mal++;
    if (r.mal.length) console.log(`✗ ${p.id}\n    ${r.mal.slice(0, 12).join('\n    ')}`);
    if (process.argv.includes('--ver')) console.log(`== ${p.id}\n${r.visto.join('\n')}\n`);
  }
  console.log(`${estas.length - mal} de ${estas.length} bien`);
  process.exitCode = mal ? 1 : 0;
}
