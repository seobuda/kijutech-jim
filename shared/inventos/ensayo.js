// El ensayo: antes de dar por bueno un invento se maneja solo, como lo haría una persona (y como lo haría una
// persona con prisa): se tocan todas las piezas y acciones, con valores normales y raros, y pasa el tiempo.
// Devuelve fallos escritos para que quien lo ha montado sepa corregirlos.
import { analiza, analizaTexto, recorre } from './formula.js';
import { compila, ejecuta, estadoInicial, estadoValido, lee, proximo, tic, toca, vista } from './motor.js';
import './juegos/todos.js';

/** Azar que se puede repetir. */
export function dado(semilla = 1) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const uno = (xs, r) => xs[Math.floor(r() * xs.length)];
const TOCABLES = new Set(['boton', 'contador', 'campo', 'opciones', 'interruptor', 'deslizador', 'lista', 'tabla', 'rejilla', 'formulario', 'crono', 'tablero']);

/** Todas las piezas de una vista, en orden, también las que van dentro de otras. */
export function aplana(piezas, out = []) {
  for (const p of piezas) {
    out.push(p);
    if (p.piezas) aplana(p.piezas, out);
    for (const g of p.grupos ?? p.pestanas ?? []) aplana(g.piezas, out);
  }
  return out;
}

const RARO = { texto: ['', '   ', 'constructor', '__proto__', "l'àvia <b>«x»</b> {y}", '🎲', 'a'.repeat(3000)], numero: ['', '0', '-3', '1.234,50', '999999999', 'mucho', null], fecha: ['', 'mañana', '2027-02-30'], hora: ['', '25:99', 'tarde'] };
const NORMAL = { texto: ['Ana', 'Luis', 'Marta', 'pan', 'una cosa'], numero: [1, 2, 3, 5, 10, 12.5, 40], fecha: ['2026-12-28', '2027-01-15', '2027-06-01'], hora: ['08:00', '17:30', '23:15'] };
function valorPara(tipo, r, raro) {
  const t = tipo === 'largo' || !NORMAL[tipo] ? 'texto' : tipo;
  return uno((raro ? RARO : NORMAL)[t], r);
}
/** Algo que se puede hacer con una pieza de la vista, o null si ahora no hay nada que tocar. */
export function gesto(p, r, raro = false) {
  switch (p.tipo) {
    case 'boton': return p.activo ? { que: 'pulsa' } : null;
    case 'contador': return raro && r() < 0.5 ? { que: 'pon', valor: valorPara('numero', r, true) } : { que: r() < 0.7 ? 'mas' : 'menos' };
    case 'campo': return { que: 'pon', valor: valorPara(p.tipoCampo, r, raro) };
    case 'opciones': return p.opciones.length ? { que: 'pon', valor: uno(p.opciones, r).valor } : null;
    case 'interruptor': return { que: 'pon', valor: !p.valor };
    case 'deslizador': return { que: 'pon', valor: raro ? valorPara('numero', r, true) : Math.round(p.min + r() * (p.max - p.min)) };
    case 'lista': {
      const ops = [p.marcable && 'marca', p.tocable && 'toca', p.quitar && r() < 0.3 && 'quita'].filter(Boolean);
      return p.filas.length && ops.length ? { que: uno(ops, r), i: Math.floor(r() * p.filas.length) } : null;
    }
    case 'tabla': return p.tocable && p.filas.length ? { que: 'toca', i: Math.floor(r() * p.filas.length) } : null;
    case 'rejilla': {
      const libres = p.casillas.filter((c) => c.activa);
      return p.tocable && libres.length ? { que: 'toca', i: uno(libres, r).i } : null;
    }
    case 'formulario':
      return { que: 'envia', valores: Object.fromEntries(p.campos.map((c) => [c.id, c.tipo === 'opciones' ? (c.opciones.length ? uno(c.opciones, r).valor : null) : c.tipo === 'interruptor' ? r() < 0.5 : valorPara(c.tipo, r, raro && r() < 0.6)])) };
    case 'tablero': return p.falta ? null : p.fin ? { que: 'otra' } : p.juegaEnte ? { que: 'ente' } : p.tirar ? { que: 'tira' } : p.jugadas.length ? { que: 'juega', valor: raro && r() < 0.3 ? 'z9' : uno(p.jugadas, r).id } : null;
    case 'crono': return { que: r() < 0.85 ? 'alterna' : 'reinicia' };
    default: return null;
  }
}
// contestaciones normales a un toque que no toca: no son fallos de la herramienta
const DISCULPA = /^(Falta |Ahora no|Esa |Eso |Ya no caben|No se puede)|eso no es un número/;

/**
 * Maneja el invento de punta a punta. `estado`: el que tenía (al editar). Devuelve [{ donde, mensaje }].
 */
/** Los datos que algo puede cambiar: una acción, una pieza o un formulario. */
export function cambiables(spec) {
  const out = new Set();
  JSON.stringify([spec.acciones, spec.cronos, spec.pantalla], (k, v) => {
    if (typeof v === 'string' && ['pon', 'vacia', 'dato', 'anade', 'quita', 'en', 'trae'].includes(k)) out.add(v);
    // un «repite» o una lista cambian las filas de donde salen
    return v;
  });
  return out;
}

export function ensaya(spec, { estado = null, ahora = Date.now(), zona = 'Europe/Madrid', semilla = 7, topeMs = 700 } = {}) {
  const c = compila(spec);
  if (!c.ok) return c.errores;
  const inv = c.invento;
  const fallos = new Map();
  const mal = (donde, mensaje) => fallos.size < 12 && fallos.set(`${donde}|${mensaje}`, { donde, mensaje });
  const json = JSON.stringify(spec);
  const limite = Date.now() + topeMs;

  // campos que pueden no estar todavía en la fila porque los pone una marca o una acción
  const nacen = new Set();
  JSON.stringify(spec, (k, v) => {
    if ((k === 'marca' || k === 'campo') && typeof v === 'string') nacen.add(v);
    if (k === 'dato' && typeof v === 'string' && v.startsWith('fila.')) nacen.add(v.slice(5));
    return v;
  });
  /** Las fórmulas donde puede estar el fallo, para que quien lo arregle no tenga que buscarlas. */
  const donde = (que) => {
    const re = que instanceof RegExp ? que : new RegExp(`(?<![\\p{L}\\p{N}_])${que}(?![\\p{L}\\p{N}_])`, 'u');
    const out = new Set();
    JSON.stringify(spec, (k, v) => {
      if (typeof v === 'string' && re.test(v) && /[({.]/.test(v)) out.add(`«${v.slice(0, 120)}»`);
      return v;
    });
    return [...out].slice(0, 3).join(' o ') || 'fórmulas';
  };
  // 'x = {num(x, 2)}' dentro de una fórmula: las llaves saldrían tal cual en la pantalla
  const literal = (ast, v) => recorre(ast, (n) => n.k === 'lit' && typeof n.v === 'string' && /\{[^{}]*[\p{L}_][^{}]*\}/u.test(n.v) && mal(`«${v.slice(0, 120)}»`, 'Dentro de una fórmula las llaves no hacen nada: junta los trozos con +, como \'x = \' + num(x, 2)'));
  JSON.stringify(spec, (k, v) => {
    if (typeof v === 'string' && /'[^']*\{[^']*'/.test(v)) {
      try {
        const t = ['texto', 'detalle', 'derecha', 'etiqueta', 'di', 'avisa', 'copia', 'titulo', 'pregunta', 'vacia'].includes(k) ? analizaTexto(v) : [analiza(v)];
        for (const a of t) if (a && typeof a === 'object') literal(a, v);
      } catch {
        /* no es una fórmula */
      }
    }
    return v;
  });
  // un dato que empieza vacío, se usa y nada lo cambia: algo se ha quedado sin hacer («ganador» que nadie pone)
  const cambian = cambiables(spec);
  for (const [k, inicial] of Object.entries(inv.datos)) {
    const v = estado?.datos?.[k] ?? inicial;
    if (!(v === '' || v === 0 || v === false || v === null || (Array.isArray(v) && !v.length)) || cambian.has(k)) continue;
    const usado = donde(k);
    if (usado !== 'fórmulas' || new RegExp(`"${k}"`).test(JSON.stringify([spec.calculos, spec.cuerpo, spec.pantalla]))) mal(`datos.${k}`, `Empieza vacío y nada lo cambia nunca (se usa en ${usado}). Si se puede calcular, va en calculos; si no, falta la acción o la pieza que lo cambie; si sobra, quítalo`);
  }
  // un número que se pide y luego ni se usa ni se enseña («minutos», y solo se suman los segundos)
  const pedidos = [];
  JSON.stringify(spec.pantalla, (k, v) => {
    if (v?.tipo === 'formulario' && Array.isArray(v.campos)) for (const c of v.campos) if (c?.tipo === 'numero' && typeof c.id === 'string') pedidos.push(c.id);
    return v;
  });
  if (pedidos.length) {
    const dichas = [];
    JSON.stringify(spec, (k, v) => {
      if (typeof v === 'string' && !['id', 'etiqueta', 'pista', 'nombre', 'resumen'].includes(k)) dichas.push(v);
      return v;
    });
    const todo = dichas.join('\n');
    // con «valor» no se sabe cuál es: se deja pasar
    for (const id of pedidos) if (!new RegExp(`(?<![\\p{L}\\p{N}_])(${id}|valor)(?![\\p{L}\\p{N}_])`, 'u').test(todo)) mal(`formulario, campo ${id}`, `Se pide «${id}» y luego no se usa ni se enseña en ninguna parte: úsalo en las cuentas y en la lista, o quita el campo`);
  }
  const pierde = (nombre, fila) => {
    if (nombre === '') return mal(donde(/\bfila\b/), `Se compara una fila entera con «${String(fila).slice(0, 20)}», y eso nunca es igual. Compara su campo (fila.nombre). Y ojo: dentro de filtra, busca, posicion… «fila» es la de dentro; la de fuera es «fuera»`);
    if (fila === null || fila === undefined || nacen.has(nombre)) return;
    if (Array.isArray(fila)) return mal(donde(nombre), `Se usa «${nombre}» en una fila que es una lista [${fila.slice(0, 4).join(', ')}]: usa fila[0], fila[1]…`);
    if (typeof fila !== 'object') return mal(donde(nombre), `Se usa «${nombre}» en una lista de valores sueltos (como «${String(fila).slice(0, 20)}»): ahí el valor es «fila», o guarda filas con campos`);
    const tiene = Object.keys(fila);
    if (tiene.length) mal(donde(nombre), `Se usa «${nombre}» en una fila que no lo tiene (tiene: ${tiene.join(', ')}). Todas las filas de una lista llevan los mismos campos`);
  };

  const mira = (e, op, cuando) => {
    const v = vista(inv, e, op);
    for (const f of v.fallos) mal('pantalla', `${f} (${cuando})`);
    return v;
  };
  const nombreDe = (p) => p.texto || p.etiqueta || p.boton || p.crono || p.tipo;
  const cuenta = new Map(); // por pieza: { veces, cambios, nombre }
  const apunta = (clave, nombre, cambia) => {
    const k = clave.replace(/:\d+/g, ':');
    const x = cuenta.get(k) ?? { veces: 0, cambios: 0, nombre };
    x.veces++;
    if (cambia) x.cambios++;
    cuenta.set(k, x);
  };

  const inicial = estadoInicial(inv);
  {
    const op = { ahora, zona, pierde };
    const v = mira(inicial, op, 'al abrirla');
    if (!json.includes('—')) {
      const rota = lee(inv, inicial, op).find((l) => l.includes('—') && !l.startsWith('— '));
      if (rota) mal('pantalla', `Nada más abrirla se lee «${rota.slice(0, 60)}»: el «—» sale al dividir por cero o de una fecha vacía. Protégelo: total > 0 ? a / total : 0`);
    }
    for (const p of aplana(v.piezas)) if (p.tipo === 'boton' && !p.texto.trim()) mal('pantalla', 'Hay un botón sin texto');
    if (!aplana(v.piezas).some((p) => !['separador', 'fila', 'grupo', 'pestanas'].includes(p.tipo))) mal('pantalla', 'Al abrirla no se ve nada');
  }

  const paseos = [
    { base: inicial, raro: false }, { base: inicial, raro: false }, { base: inicial, raro: true },
    ...(estado ? [{ base: estadoValido(inv, estado), raro: false }] : []),
  ];
  paseos.forEach(({ base, raro }, n) => {
    const r = dado(semilla + n * 101);
    let e = base;
    let t = ahora;
    const op = () => ({ ahora: t, zona, azar: r, pierde });
    const avanza = (seg) => {
      t += seg * 1000;
      const x = tic(inv, e, op());
      e = x.estado;
    };
    const uso = (res, donde) => {
      if (res.ok) {
        // lo que se guarda se tiene que poder recuperar igual
        const limpio = JSON.stringify(res.estado);
        if (JSON.stringify(estadoValido(inv, JSON.parse(limpio))) !== limpio) mal(donde, 'Lo que guarda no se puede recuperar');
        e = res.estado;
      } else if (!DISCULPA.test(res.error)) mal(donde, res.error);
      return res;
    };
    for (let vuelta = 0; vuelta < 7 && Date.now() < limite; vuelta++) {
      // una vuelta: cada pieza que hay ahora en la pantalla, una vez
      const hechas = new Set();
      for (let i = 0; i < 60 && Date.now() < limite; i++) {
        const v = mira(e, op(), raro ? 'con datos raros' : 'al usarla');
        const quedan = aplana(v.piezas).filter((p) => TOCABLES.has(p.tipo) && !hechas.has(p.clave.replace(/:\d+/g, ':')));
        if (!quedan.length) break;
        const p = n === 1 ? uno(quedan, r) : quedan[0];
        hechas.add(p.clave.replace(/:\d+/g, ':'));
        const g = gesto(p, r, raro);
        if (!g) continue;
        const donde = `pantalla · ${p.tipo} «${String(nombreDe(p)).slice(0, 30)}»`;
        const antes = JSON.stringify(e);
        const res = uso(toca(inv, e, p.clave, g, op()), donde);
        if (p.tipo === 'boton') apunta(p.clave, p.texto, res.ok && (res.efectos.length > 0 || JSON.stringify(res.estado) !== antes));
        if (r() < 0.3) avanza(uno([1, 5, 45, 400], r));
      }
      // las mismas acciones, por voz
      for (const a of Object.keys(inv.acciones)) if (r() < 0.4 && Date.now() < limite) uso(ejecuta(inv, e, a, { ...op(), pierde: undefined }), `acciones.${a}`);
      const fin = proximo(inv, e);
      if (fin) avanza(Math.max(0, (fin - t) / 1000) + 1);
    }
    mira(e, op(), 'después de usarla un rato');
  });
  for (const x of cuenta.values()) if (x.veces >= 5 && !x.cambios) mal('pantalla', `El botón «${x.nombre.slice(0, 30)}» no hace nada: revisa su acción (y apágalo con «activo» cuando no toque)`);
  return [...fallos.values()];
}
