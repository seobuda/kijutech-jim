// El banco de los inventos: pide herramientas al taller, un juez las maneja a ciegas (solo ve la pantalla, en texto)
// y el código comprueba lo que se lee. Gasta en la API de Claude.
//   node scripts/inventos/banco.mjs [ajuste|examenA|examenB|todos] [--n=40] [--ids=a,b] [--modelo=…] [--esfuerzo=…]
//        [--salida=carpeta] [--tope=dólares] [--a-la-vez=6]
// De los exámenes solo se enseñan los totales, para no ajustar mirándolos (--ver los enseña: hazlo solo al final).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CASOS } from '../../docs/inventos/banco/catalogo.mjs';
import { compila, estadoInicial, estadoValido, lee, tic, toca, vista } from '../../shared/inventos/motor.js';
import { aplana, dado } from '../../shared/inventos/ensayo.js';
import { leeJson } from '../../server/taller.js';

const PORT = 3231;
const BASE = `http://127.0.0.1:${PORT}`;
const arg = (n, d) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const que = process.argv[2]?.startsWith('--') ? 'ajuste' : (process.argv[2] ?? 'ajuste');
const MODELO = arg('modelo');
const ESFUERZO = arg('esfuerzo');
const TOPE = Number(arg('tope', 1.5));
const SALIDA = path.resolve(arg('salida', path.join(os.tmpdir(), 'banco-inventos')));
const VER = process.argv.includes('--ver');
fs.mkdirSync(SALIDA, { recursive: true });

// dólares por millón de tokens: entrada y salida
const PRECIO = { 'claude-haiku-5-5': [0.1, 0.5], 'claude-sonnet-5-6': [2, 10] };
const cuesta = (u) => {
  const [e, s] = PRECIO[u.modelo];
  return ((u.input_tokens ?? 0) * e + (u.cache_creation_input_tokens ?? 0) * e * 1.25 + (u.cache_read_input_tokens ?? 0) * (u.modelo.includes('sonnet') ? 0.1 : e * 0.1) + (u.output_tokens ?? 0) * s) / 1e6;
};
let gasto = 0;
const pide = async (ruta, cuerpo) => {
  const r = await fetch(`${BASE}${ruta}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cuerpo) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error);
  return j;
};

// ---------- lo que ve el juez ----------
function pantalla(v) {
  const out = [`(arriba, en grande: ${Object.values(v.cuerpo).map((x) => (Array.isArray(x) ? x.map((m) => `${m.etiqueta} ${m.texto || m.valor}`).join(', ') : x)).join(' ')})`];
  const pasa = (ps, sangra) => ps.forEach((p) => {
    const e = p.etiqueta ? `${p.etiqueta}: ` : '';
    const di = (t) => out.push(`${sangra}<${p.clave}> ${t}`);
    switch (p.tipo) {
      case 'texto': return p.texto && out.push(`${sangra}${p.texto}`);
      case 'cifra': return out.push(`${sangra}${e}${p.valor}${p.detalle ? ` (${p.detalle})` : ''}`);
      case 'boton': return di(`botón «${p.texto}»${p.activo ? '' : ' (apagado)'}`);
      case 'contador': return di(`contador ${e}${p.texto} (de ${p.paso} en ${p.paso})`);
      case 'deslizador': return di(`deslizador ${e}${p.texto} (${p.min} a ${p.max})`);
      case 'campo': return di(`campo de ${p.tipoCampo} ${e}«${p.valor}»${p.pista ? ` (pista: ${p.pista})` : ''}`);
      case 'opciones': return di(`opciones ${e}${p.opciones.map((o) => `${o.elegida ? '●' : '○'} ${JSON.stringify(o.valor)}${String(o.valor) === o.texto ? '' : ` (${o.texto})`}`).join(', ')}`);
      case 'interruptor': return di(`interruptor ${e}${p.valor ? 'sí' : 'no'}`);
      case 'lista': {
        const g = [p.marcable && 'marca', p.tocable && 'toca', p.quitar && 'quita'].filter(Boolean);
        di(`lista${g.length ? ` (se puede: ${g.join(', ')})` : ''}${p.filas.length ? '' : `: ${p.vacia}`}`);
        return p.filas.forEach((f) => out.push(`${sangra}   i=${f.i}: ${p.marcable ? (f.marcada ? '[x] ' : '[ ] ') : ''}${[f.texto, f.detalle, f.derecha].filter(Boolean).join(' · ')}`));
      }
      case 'tabla':
        di(`tabla${p.tocable ? ' (se puede: toca)' : ''}: ${p.filas.length ? p.columnas.join(' | ') : p.vacia}`);
        return p.filas.forEach((f) => out.push(`${sangra}   i=${f.i}: ${f.celdas.join(' | ')}`));
      case 'rejilla': return di(`casillas en ${p.columnas} columnas${p.tocable ? ' (se puede: toca)' : ''}: ${p.casillas.map((c) => `i=${c.i} «${c.texto}»${p.tocable && !c.activa ? ' (apagada)' : ''}`).join(', ')}`);
      case 'formulario': return di(`formulario: ${p.campos.map((c) => `${c.id} = ${c.etiqueta} (${c.tipo}${c.opciones ? `: ${c.opciones.map((o) => JSON.stringify(o.valor)).join(', ')}` : ''}${c.obligatorio ? '' : ', opcional'})`).join('; ')} [${p.boton}]`);
      case 'grafico': return out.push(`${sangra}gráfico: ${p.puntos.map((x) => `${x.etiqueta} ${x.texto}`).join(', ')}`);
      case 'progreso': return out.push(`${sangra}${e}${Math.round(p.parte * 100)} %`);
      case 'crono': return p.botones ? di(`cronómetro ${e}${p.texto} ${p.enMarcha ? '(en marcha)' : '(parado)'}`) : out.push(`${sangra}cronómetro ${e}${p.texto} ${p.enMarcha ? '(en marcha)' : '(parado)'}`);
      case 'fila': return pasa(p.piezas, sangra);
      case 'grupo': return p.titulo && out.push(`${sangra}## ${p.titulo}`), pasa(p.piezas, sangra);
      case 'repite': return p.grupos.length ? p.grupos.forEach((g) => pasa(g.piezas, sangra)) : p.vacia && out.push(`${sangra}${p.vacia}`);
      case 'pestanas': return p.pestanas.forEach((s) => (out.push(`${sangra}=== pestaña ${s.titulo} ===`), pasa(s.piezas, sangra)));
    }
  });
  pasa(v.piezas, '');
  return out.join('\n');
}

const JUEZ = `Manejas una herramienta del móvil como lo haría una persona. Ves la pantalla en texto: lo que se puede tocar lleva delante su clave entre <>. Te dan un encargo y contestas solo con JSON: {"gestos":[…]} con todos los toques que hacen falta, en orden.
Gestos:
{"clave":"0.1","que":"pulsa"} un botón · {"clave":"2","que":"mas"} o "menos" un contador, o {"clave":"2","que":"pon","valor":12} para escribirlo · {"clave":"3","que":"pon","valor":"texto o número"} un campo, un deslizador o una opción (el valor tal como sale); un interruptor, valor true o false · {"clave":"4","que":"toca","i":0}, "marca" o "quita" una fila o casilla · {"clave":"5","que":"envia","valores":{"id":"…"}} un formulario entero (fechas AAAA-MM-DD, horas HH:MM) · {"clave":"6","que":"alterna"} o "reinicia" un cronómetro · {"espera":60} dejar pasar esos segundos
Las claves pueden cambiar al tocar: si un gesto cambia lo que hay en la pantalla, da solo hasta ahí y te la enseño otra vez. Cuando el encargo esté hecho, contesta {"hecho":true}. Haz exactamente el encargo, una sola vez y sin añadir nada. Si te piden un dato que el encargo no dice, pon lo que pondría cualquiera. No juzgues si las cuentas están bien: no es cosa tuya. Las cosas pueden llamarse de otra manera: poner en marcha un cronómetro es pulsar lo que lo arranque. Un botón se pulsa tantas veces como haga falta, y un límite que avisa se puede pasar: antes de rendirte, inténtalo. Si de verdad no hay manera de hacerlo con lo que hay, {"no_se_puede":"por qué"}.`;

const zona = 'Europe/Madrid';
const dia = () => new Date().toLocaleDateString('en-CA', { timeZone: zona });
const DIA = dia();
/** El juez hace un encargo. Devuelve el estado y los efectos. */
async function encarga(m, mision, effort = 'medium') {
  const messages = [];
  let aviso = '';
  const efectos = [];
  const pasos = [];
  for (let vuelta = 0; vuelta < 7; vuelta++) {
    const op = { ahora: m.t, zona, azar: m.azar };
    messages.push({ role: 'user', content: `${vuelta ? `${aviso || 'Hecho.'}\n\n` : `Hoy es ${new Date(m.t).toLocaleDateString('en-CA', { timeZone: zona })}. Encargo: ${mision}\n\n`}Pantalla:\n${pantalla(vista(m.inv, m.e, op))}` });
    const r = await pide('/juez', { system: JUEZ, messages, effort });
    m.usoJuez.push(r.uso);
    messages.push({ role: 'assistant', content: r.content });
    let j;
    try {
      j = leeJson(r.content.filter((b) => b.type === 'text').map((b) => b.text).join(''));
    } catch {
      aviso = 'No he entendido tu respuesta: solo JSON.';
      continue;
    }
    if (j.no_se_puede) return { ok: false, motivo: `el juez no puede: ${j.no_se_puede}`, efectos, pasos };
    if (j.hecho || !j.gestos?.length) return { ok: true, efectos, pasos };
    aviso = '';
    for (const g of j.gestos) {
      pasos.push(g);
      if (g.espera !== undefined) {
        // segundo a segundo no hace falta: el motor termina solo lo que toque
        m.t += Math.max(0, Number(g.espera) || 0) * 1000;
        const x = tic(m.inv, m.e, { ahora: m.t, zona, azar: m.azar });
        m.e = x.estado;
        efectos.push(...x.efectos);
        continue;
      }
      const x = toca(m.inv, m.e, String(g.clave).replace(/[<>]/g, ''), g, { ahora: m.t, zona, azar: m.azar });
      if (!x.ok) {
        aviso += `El gesto ${JSON.stringify(g)} no ha salido: ${x.error}. Los de después no se han hecho.\n`;
        pasos.push(`✗ ${x.error}`);
        break;
      }
      m.e = estadoValido(m.inv, JSON.parse(JSON.stringify(x.estado)));
      efectos.push(...x.efectos);
      m.t += 300;
    }
  }
  return { ok: true, efectos, pasos, agotado: true };
}

// ---------- comprobaciones ----------
const llano = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const numeros = (t) => [...t.matchAll(/(?<![\d:.,])-?\d+(?:\.\d{3})*(?:,\d+)?(?![\d:])/g)].map((x) => {
  const s = x[0];
  return { v: Number(s.replace(/\./g, '').replace(',', '.')), d: s.split(',')[1]?.length ?? 0 };
});
const redondo = (n, d) => Math.round((Math.abs(n) + 1e-9) * 10 ** d) / 10 ** d;
/** Lo que se lee en toda la pantalla, y también lo escrito en los campos. */
function leido(m) {
  const op = { ahora: m.t, zona, azar: m.azar };
  const v = vista(m.inv, m.e, op);
  // también las opciones que ofrecen los formularios, que se ven, y lo que hay arriba en grande
  const deForm = aplana(v.piezas).filter((p) => p.tipo === 'formulario').flatMap((p) => p.campos.flatMap((c) => c.opciones ?? [])).map((o) => o.texto);
  return [...lee(m.inv, m.e, op), ...deForm, pantalla(v).split('\n')[0]].join('\n');
}
function falla(c, m, texto, efectos, antes) {
  if (typeof c === 'number') return numeros(texto).some((n) => (n.d > 0 || Number.isInteger(c) || Math.abs(c) >= 1000) && redondo(c, n.d) === Math.abs(n.v)) ? '' : `no se lee ${c}`;
  if (typeof c === 'string') return c.split('|').some((x) => llano(texto).includes(llano(x))) ? '' : `no se lee «${c}»`;
  if (c.no) return llano(texto).includes(llano(c.no)) ? `se lee «${c.no}»` : '';
  if (c.entre) return numeros(texto).some((n) => n.v >= c.entre[0] && n.v <= c.entre[1]) || /[⚀-⚅]/u.test(texto) ? '' : `no sale un número entre ${c.entre.join(' y ')}`;
  if (c.efecto) return efectos.some((e) => c.efecto.split('|').includes(e.tipo)) ? '' : `no hace «${c.efecto}»`;
  if (c.cambia) return JSON.stringify(m.e) !== antes ? '' : 'no cambia nada';
  return 'comprobación mal escrita';
}

async function caso(c) {
  const r = { id: c.id, tipo: c.tipo, grupo: c.grupo, pide: c.pide, ok: false, fallos: [], montajes: [], pasos: [] };
  const m = { inv: null, e: null, t: Date.now(), azar: dado(c.id.length * 97 + c.pide.length), usoJuez: [] };
  const monta = async (peticion, actual) => {
    const x = await pide('/monta', { peticion, actual, model: MODELO, effort: ESFUERZO });
    if (x.averia) throw new Error(x.averia);
    const usd = x.uso.reduce((a, u) => a + cuesta(u), 0);
    gasto += usd;
    r.montajes.push({ cambio: !!actual, ok: x.ok, ms: x.ms, nombreMs: x.fases.find((f) => f.nombre)?.ms, usd, salida: x.uso.reduce((a, u) => a + u.output_tokens, 0), vueltas: x.vueltas.map((v) => ({ errores: v.errores, ms: v.ms })), error: x.error, comoSeUsa: x.comoSeUsa });
    if (x.ok) {
      m.spec = x.spec;
      m.inv = compila(x.spec).invento;
      m.e = x.estado ?? estadoInicial(m.inv);
    }
    return x;
  };
  const comprueba = (cs, efectos, antes, donde) => {
    const texto = leido(m);
    const malos = (cs ?? []).map((k) => falla(k, m, texto, efectos, antes)).filter(Boolean);
    if (malos.length) r.fallos.push(`${donde}: ${malos.join('; ')}`);
    r.pasos.push({ donde, texto });
  };
  try {
    const x = await monta(c.pide);
    const imposible = c.partes.some((p) => p.imposible);
    if (imposible) r.ok = true; // vale decir que no, o algo que funcione: lo que promete se revisa a mano en el informe
    else if (!x.ok) r.fallos.push(`no monta: ${x.error}`);
    else for (const p of c.partes) {
      if (Array.isArray(p)) {
        const antes = JSON.stringify(m.e);
        const [e0, t0] = [m.e, m.t];
        let j = await encarga(m, p[0]);
        // puede haberse equivocado el juez: otro, más atento, lo repite una vez desde el mismo punto
        if (!j.ok || (p[1] ?? []).some((k) => falla(k, m, leido(m), j.efectos, antes))) {
          Object.assign(m, { e: e0, t: t0 });
          r.repetidos = (r.repetidos ?? 0) + 1;
          j = await encarga(m, p[0], 'high');
        }
        if (!j.ok) r.fallos.push(`«${p[0]}»: ${j.motivo}`);
        comprueba(p[1], j.efectos, antes, `«${p[0]}»`);
        r.pasos.at(-1).gestos = j.pasos;
      } else if (p.cambio) {
        const y = await monta(p.cambio, { spec: m.spec, estado: m.e });
        if (!y.ok) {
          r.fallos.push(`no cambia: ${y.error}`);
          break;
        }
        comprueba(p.ini, [], '', `tras «${p.cambio}»`);
      } else comprueba(p.ini, [], '', 'al abrir');
      if (r.fallos.length) break;
    }
    if (!imposible) r.ok = !r.fallos.length;
  } catch (err) {
    r.averia = String(err.message ?? err);
    r.fallos.push(`avería: ${r.averia}`);
  }
  r.usdJuez = m.usoJuez.reduce((a, u) => a + cuesta(u), 0);
  gasto += r.usdJuez;
  r.spec = m.spec;
  return r;
}

const server = spawn(process.execPath, ['scripts/inventos/servidor.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: ['ignore', 'ignore', 'inherit'] });
try {
  for (let i = 0; ; i++) {
    if (await fetch(`${BASE}/salud`).then((r) => r.ok, () => false)) break;
    if (i > 100) throw new Error('El servidor de pruebas no arranca');
    await new Promise((r) => setTimeout(r, 100));
  }
  const ids = arg('ids')?.split(',');
  let casos = CASOS.filter((c) => (ids ? ids.includes(c.id) : que === 'todos' || c.grupo === que));
  const n = Number(arg('n', casos.length));
  if (n < casos.length) casos = casos.filter((_, i) => Math.floor((i * n) / casos.length) !== Math.floor(((i - 1) * n) / casos.length));
  const hechos = [];
  const cola = casos.slice();
  let parado = false;
  await Promise.all(Array.from({ length: Number(arg('a-la-vez', 6)) }, async () => {
    while (cola.length) {
      if (gasto > TOPE) {
        parado = true;
        return;
      }
      const r = await caso(cola.shift());
      hechos.push(r);
      if (!r.ok && (r.grupo === 'ajuste' || VER)) console.log(`✗ ${r.id} · ${r.pide.slice(0, 70)}\n    ${r.fallos.join('\n    ')}`);
    }
  }));
  const ms = hechos.flatMap((r) => r.montajes.filter((x) => !x.cambio && x.ok).map((x) => x.ms)).sort((a, b) => a - b);
  const cambios = hechos.flatMap((r) => r.montajes.filter((x) => x.cambio && x.ok).map((x) => x.ms)).sort((a, b) => a - b);
  const todosM = hechos.flatMap((r) => r.montajes);
  const p = (xs, q) => (xs.length ? +(xs[Math.min(xs.length - 1, Math.floor(xs.length * q))] / 1000).toFixed(1) : null);
  const nombre = hechos.flatMap((r) => r.montajes.map((x) => x.nombreMs)).filter(Boolean).sort((a, b) => a - b);
  const resumen = {
    que, modelo: MODELO ?? 'por defecto', esfuerzo: ESFUERZO ?? 'por defecto', casos: hechos.length, bien: hechos.filter((r) => r.ok).length,
    acierto: +((100 * hechos.filter((r) => r.ok).length) / hechos.length).toFixed(1),
    segundos: { mediana: p(ms, 0.5), p90: p(ms, 0.9), max: p(ms, 0.999) }, cambio: { mediana: p(cambios, 0.5), p90: p(cambios, 0.9) }, nombre: p(nombre, 0.5),
    aLaPrimera: +((100 * todosM.filter((x) => x.ok && x.vueltas.length === 1).length) / todosM.length).toFixed(1),
    usdPorHerramienta: +(todosM.reduce((a, x) => a + x.usd, 0) / todosM.length).toFixed(5), juezRepite: hechos.reduce((a, r) => a + (r.repetidos ?? 0), 0), usdJuez: +hechos.reduce((a, r) => a + r.usdJuez, 0).toFixed(3), usdTotal: +gasto.toFixed(3), ...(parado && { parado: 'por el tope de gasto' }),
  };
  if (dia() !== DIA) console.log('OJO: la tanda ha cruzado la medianoche; las cuentas de días del catálogo no valen y hay que repetirla');
  const archivo = path.join(SALIDA, `${que}-${MODELO ?? 'defecto'}-${ESFUERZO ?? 'defecto'}-${Date.now()}.json`);
  fs.writeFileSync(archivo, JSON.stringify({ resumen, hechos }, null, 1));
  console.log(JSON.stringify(resumen, null, 1), '\n', archivo);
} finally {
  server.kill();
}
