// La pieza «tablero»: una partida entera en un solo dato de texto. Aquí está lo que comparten todos los juegos (de quién es el
// turno, el ente que juega, las partidas ganadas, cómo se cuenta); las reglas de cada uno están en juegos/<juego>.js y solo se
// cargan si hacen falta: en el servidor, todas (juegos/todos.js); en el móvil, la que se abre.

/** Los que hay, sin cargar sus reglas. */
export const JUEGOS = {
  ajedrez: { nombre: 'ajedrez', min: 2, max: 2 },
  damas: { nombre: 'damas españolas', min: 2, max: 2 },
  parchis: { nombre: 'parchís', min: 2, max: 4 },
  oca: { nombre: 'la oca', min: 2, max: 4 },
};
const reglas = new Map();
export const registra = (id, juego) => void reglas.set(id, juego);
export const cargado = (id) => reglas.has(id);

const llano = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
/** Quien se llama «El ente» lo juega el ente. */
export const esEnte = (nombre) => /^(el )?ente( \d)?$/.test(llano(nombre));
const NIVELES = { facil: 0, normal: 1, media: 1, medio: 1, dificil: 2 };

/** Nombres dentro de una frase, sin «de El ente» ni «come una de Tú». */
const gente = (nombres) => {
  const tu = (i) => llano(nombres[i]) === 'tu';
  const n = (i) => nombres[i].replace(/^El (?=ente)/, 'el ');
  // «Blancas» y «Negras»: dos personas que no han dicho cómo se llaman
  const bando = (i) => (/^(blancas|negras)$/.test(llano(nombres[i])) ? llano(nombres[i]) : '');
  return {
    nombre: (i) => nombres[i],
    de: (i) => (tu(i) ? 'tuya' : bando(i) ? `de ${bando(i)}` : `de ${n(i)}`.replace('de el ', 'del ')),
    va: (i) => (tu(i) ? 'Vas tú por delante' : bando(i) ? `Van por delante las ${bando(i)}` : `Va por delante ${n(i)}`),
    toca: (i) => (tu(i) ? 'Te toca' : bando(i) ? `Juegan ${bando(i)}` : esEnte(nombres[i]) ? `Juega ${n(i)}` : `Le toca a ${nombres[i]}`),
    gana: (i) => (tu(i) ? '¡Has ganado!' : bando(i) ? `¡Ganan ${bando(i)}!` : `¡Gana ${n(i)}!`),
  };
};

// ---------- el texto de la partida ----------
// j: juego · n: cuántos · t: a quién le toca · f: null, quién ha ganado o -1 (tablas) · r: por qué · v: ganadas · x: tablas · a: azar
const empieza = (juego, n, a, antes) => ({ j: juego, n, f: null, r: '', v: antes?.v ?? Array(n).fill(0), x: antes?.x ?? 0, a, ...reglas.get(juego).nueva(n) });
const entero = (v) => Number.isInteger(v) && v >= 0;
const leidas = new Map();
/** La partida que hay en un texto. Si está vacío, estropeado o es de otro juego o de otra gente: una nueva. */
function lee(juego, texto, n) {
  const k = `${juego}|${n}|${texto}`;
  const hecha = leidas.get(k);
  if (hecha) return hecha;
  let [e, js] = [null, null];
  try {
    const g = reglas.get(juego);
    const x = JSON.parse(texto);
    const sana = x?.j === juego && x.n === n && Number.isInteger(x.t) && x.t >= 0 && x.t < n && (x.f === null || (Number.isInteger(x.f) && x.f >= -1 && x.f < n)) && Array.isArray(x.v) && x.v.length === n && Number.isInteger(x.a) && Array.isArray(x.u);
    if (sana && x.v.every(entero) && (x.d === undefined || (entero(x.d) && x.d <= 6)) && typeof x.r === 'string' && entero(x.x) && g.valida(x)) {
      // lo último que se ha jugado solo es para contarlo: si no cuadra, se quita y la partida sigue
      if (x.u.length && !g.cuadra(x.u, x)) x.u = [];
      js = x.f === null ? g.jugadas(x) : [];
      // sin acabar y sin nada que hacer no puede estar: se quedaría parada para siempre
      if (x.f !== null || js.length || (g.dado && g.tocaTirar(x))) e = x;
    }
  } catch {
    /* no es una partida */
  }
  const r = { e: e ?? empieza(juego, n, 1), nueva: !e, js: e && js };
  if (leidas.size > 12) leidas.delete(leidas.keys().next().value);
  leidas.set(k, r);
  return r;
}
const jugadas = (r, g) => (r.js ??= r.e.f === null ? g.jugadas(r.e) : []);

/** Para las fórmulas: de_partida(partida, 'dado'). No necesita las reglas. */
export function dePartida(texto, que) {
  let e;
  try {
    e = JSON.parse(texto);
  } catch {
    e = null;
  }
  switch (que) {
    case 'dado': return e?.d ?? 0;
    case 'turno': return e?.t ?? 0;
    case 'gana': return e?.f ?? null;
    case 'fin': return typeof e?.f === 'number';
    case 'ganadas': return e?.v ?? [];
    default: return null;
  }
}

/** Los jugadores que da la fórmula (nombres o filas con `nombre`), en texto. */
const nombresDe = (v) => (Array.isArray(v) ? v : []).map((x) => String((x !== null && typeof x === 'object' ? x.nombre ?? Object.values(x)[0] : x) ?? '').trim().slice(0, 24)).filter(Boolean);
const faltan = (juego, ns) => {
  const { min, max } = JUEGOS[juego];
  return ns.length >= min && ns.length <= max ? '' : min === max ? `Hacen falta ${min} jugadores` : `Hacen falta de ${min} a ${max} jugadores`;
};

// ---------- lo que se ve ----------
export function vistaTablero(juego, texto, jugadores, nivel) {
  const ns = nombresDe(jugadores);
  const falta = faltan(juego, ns);
  const base = { juego, titulo: JUEGOS[juego].nombre, texto: String(texto ?? ''), nivel: NIVELES[llano(nivel)] ?? 1, listo: cargado(juego), falta, mensaje: falta, detalle: '', jugadores: [], turno: 0, juegaEnte: false, fin: false, gana: null, tirar: false, pide: '', dado: 0, fichas: [], jugadas: [], pasos: [], rodado: false, marca: [], aviso: -1, abajo: 0, va: '', lineas: [] };
  if (falta || !base.listo) return base;
  const g = reglas.get(juego);
  const J = gente(ns);
  const r = lee(juego, base.texto, ns.length);
  const { e } = r;
  const { texto: ultimo, ...u } = g.ultimo(e, J);
  const notas = g.notas(e);
  const fin = e.f !== null;
  const personas = ns.flatMap((x, i) => (esEnte(x) ? [] : [i]));
  const pide = !fin && g.pide ? g.pide(e) : '';
  const bandos = g.colores ? g.colores(e.n).map((c) => g.bandos[c]) : g.bandos;
  return {
    ...base, ...u,
    mensaje: fin ? (e.f < 0 ? 'Tablas' : J.gana(e.f)) : J.toca(e.t),
    detalle: fin && e.r ? e.r : pide && !esEnte(ns[e.t]) ? [ultimo, pide].filter(Boolean).join('. ') : ultimo,
    jugadores: ns.map((nombre, i) => ({ nombre, ente: esEnte(nombre), bando: bandos[i], nota: notas[i], ganadas: e.v[i] })),
    tablas: e.x, turno: e.t, juegaEnte: !fin && esEnte(ns[e.t]), fin, gana: e.f, dado: e.d ?? 0,
    tirar: !fin && !!g.dado && g.tocaTirar(e), pide,
    fichas: g.fichas(e), jugadas: jugadas(r, g),
    // si solo juega una persona, sus fichas van abajo
    abajo: personas.length === 1 ? personas[0] : 0,
    va: fin ? '' : g.va(e, J), lineas: g.describe(e, J),
  };
}
/** Lo mismo, contado para el ente y para las pruebas. */
export function leeTablero(v) {
  if (v.falta || !v.listo) return [v.falta || `Tablero de ${v.titulo}`];
  const ganadas = v.jugadores.some((j) => j.ganadas) || v.tablas;
  return [
    `${v.mensaje}${v.juegaEnte ? ' (juega solo, en la pantalla, en un momento)' : v.tirar ? ' y tira el dado' : ''}`, v.detalle, ...v.lineas, v.va,
    ganadas && `Partidas ganadas: ${v.jugadores.map((j) => `${j.nombre} ${j.ganadas}`).join(', ')}${v.tablas ? `, tablas ${v.tablas}` : ''}`,
    v.fin && '[Otra partida]', v.tirar && !v.juegaEnte && '[Tirar]',
  ].filter(Boolean);
}

// ---------- lo que se hace ----------
/**
 * `ev`: tira · juega {valor: id de la jugada} · dice {valor: lo que ha dicho} · otra · ente {valor?: la jugada que ha pensado}.
 * `sobre`: el texto sobre el que se ha decidido; si ya es otro, no vale. → { texto, efectos } o { error }.
 */
export function tocaTablero(juego, texto, jugadores, nivel, ev, azar) {
  const g = reglas.get(juego);
  if (!g) return { error: 'Ahora no: el tablero se está preparando' };
  const ns = nombresDe(jugadores);
  const falta = faltan(juego, ns);
  if (falta) return { error: falta };
  texto = String(texto ?? '');
  if (ev.sobre !== undefined && ev.sobre !== texto) return { error: 'Ahora no: la partida ha cambiado' };
  const r = lee(juego, texto, ns.length);
  const e = r.nueva ? { ...r.e, a: Math.floor(azar() * 4294967296) } : r.e;
  const di = (nuevo, efectos) => ({ texto: JSON.stringify(nuevo), efectos });
  if (ev.que === 'otra') {
    const n = empieza(juego, ns.length, e.a, e);
    // con dado, cada partida empieza uno distinto
    if (g.dado) n.t = (e.v.reduce((a, b) => a + b, 0) + e.x) % ns.length;
    return di(n, [{ tipo: 'suena', sonido: 'toque' }]);
  }
  if (e.f !== null) return { error: 'Ahora no: la partida ha terminado' };
  const ente = esEnte(ns[e.t]);
  if (ente !== (ev.que === 'ente')) return { error: ente ? 'Ahora no: le toca al ente' : 'Ahora no: no le toca al ente' };
  let nuevo = null;
  try {
    if (ev.que === 'tira') {
      if (!g.dado) return { error: 'Eso no lleva dado' };
      if (!g.tocaTirar(e)) return { error: `Ahora no: ${g.pide(e).toLowerCase()}` };
      nuevo = g.tira(e);
    } else if (ev.que === 'juega') nuevo = g.juega(e, String(ev.valor));
    else if (ev.que === 'dice') nuevo = g.juega(e, g.entiende(e, String(ev.valor ?? '')));
    else if (ev.que === 'ente') {
      if (g.dado && g.tocaTirar(e)) nuevo = g.tira(e);
      else nuevo = (ev.valor && g.juega(e, String(ev.valor))) || g.juega(e, piensa(juego, JSON.stringify(e), NIVELES[llano(nivel)] ?? 1));
    } else return { error: 'Eso no se toca' };
  } catch (err) {
    if (!err?.noVale) throw err;
    return { error: err.message };
  }
  if (!nuevo) return { error: 'Ahora no: esa jugada no vale' };
  if (nuevo.f === null) return di(nuevo, [{ tipo: 'suena', sonido: g.suena(nuevo) }]);
  if (nuevo.f < 0) return di({ ...nuevo, x: e.x + 1 }, [{ tipo: 'suena', sonido: 'campana' }, { tipo: 'di', texto: 'Tablas' }]);
  nuevo = { ...nuevo, v: e.v.map((x, i) => x + (i === nuevo.f ? 1 : 0)) };
  if (esEnte(ns[nuevo.f])) return di(nuevo, [{ tipo: 'suena', sonido: 'mal' }, { tipo: 'di', texto: `${nuevo.r ? `${nuevo.r}. ` : ''}¡Gana ${ns[nuevo.f].replace(/^El /, 'el ')}!` }]);
  return di(nuevo, [{ tipo: 'celebra' }, { tipo: 'suena', sonido: 'fanfarria' }, { tipo: 'di', texto: `${nuevo.r ? `¡${nuevo.r}! ` : ''}${gente(ns).gana(nuevo.f)}` }]);
}
/** La jugada del ente. En el móvil se llama desde un hilo aparte, para que nada se pare. */
export const piensa = (juego, texto, nivel) => reglas.get(juego).piensa(JSON.parse(texto), nivel, texto);
