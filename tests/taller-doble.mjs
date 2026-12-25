// Un taller de mentira para las pruebas del servidor: monta al momento y sin gastar una de estas herramientas.
// Se usa con TALLER_DOBLE=tests/taller-doble.mjs (solo vale en las pruebas, ver server/inventos.js).
import { hereda, compila } from '../shared/inventos/motor.js';

export const MARCADOR = {
  nombre: 'Marcador de ping-pong', icono: '🏓', resumen: 'Partida a 11 entre Ana y Luis',
  datos: { ana: 0, luis: 0, meta: 11 },
  calculos: { gana: "max(ana, luis) >= meta y abs(ana - luis) >= 2 ? (ana > luis ? 'Ana' : 'Luis') : ''" },
  acciones: {
    punto_ana: [{ pon: 'ana', valor: 'ana + 1' }, { haz: 'mira' }],
    punto_luis: [{ pon: 'luis', valor: 'luis + 1' }, { haz: 'mira' }],
    mira: [{ si: "gana != ''", haz: [{ celebra: true }, { di: '¡Gana {gana}!' }] }],
    nueva_partida: [{ vacia: 'ana' }, { vacia: 'luis' }],
  },
  cuerpo: { forma: 'texto', texto: '{ana}-{luis}' },
  pantalla: [
    { tipo: 'fila', piezas: [{ tipo: 'cifra', etiqueta: 'Ana', valor: 'ana' }, { tipo: 'cifra', etiqueta: 'Luis', valor: 'luis' }] },
    { tipo: 'texto', texto: '¡Gana {gana}!', si: "gana != ''" },
    { tipo: 'fila', piezas: [{ tipo: 'boton', texto: 'Punto de Ana', haz: 'punto_ana', activo: "gana == ''" }, { tipo: 'boton', texto: 'Punto de Luis', haz: 'punto_luis', activo: "gana == ''" }] },
    { tipo: 'boton', texto: 'Nueva partida', haz: 'nueva_partida', estilo: 'suave' },
    { tipo: 'contador', dato: 'meta', etiqueta: 'Puntos para ganar', min: 1, max: 99 },
  ],
};
export const GASTOS = {
  nombre: 'Gastos del viaje', icono: '🧳', resumen: 'Apunta lo que paga cada uno y echa las cuentas',
  datos: { gente: [{ nombre: 'Ana' }, { nombre: 'Luis' }, { nombre: 'Marta' }], gastos: [] },
  calculos: { total: 'suma(gastos, euros)', parte: 'cuenta(gente) > 0 ? total / cuenta(gente) : 0' },
  cuerpo: { forma: 'montones', de: 'gente', valor: 'suma(filtra(gastos, paga == nombre), euros)', etiqueta: '{nombre}' },
  pantalla: [
    { tipo: 'cifra', etiqueta: 'Total', valor: 'euros(total)' }, { tipo: 'cifra', etiqueta: 'Por persona', valor: 'euros(parte)' },
    { tipo: 'pestanas', pestanas: [
      { titulo: 'Gastos', piezas: [
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }, { id: 'paga', etiqueta: 'Quién paga', tipo: 'opciones', opciones: 'gente.nombre' }, { id: 'tipo', etiqueta: 'Tipo', tipo: 'opciones', opciones: ['Comida', 'Transporte', 'Otros'], inicial: "'Otros'" }], boton: 'Apuntar', en: 'gastos' },
        { tipo: 'lista', de: 'gastos', texto: '{que}', detalle: 'Paga {paga}', derecha: '{euros(euros)}', quitar: true, vacia: 'Apunta el primer gasto' },
      ] },
      { titulo: 'Quién debe', piezas: [{ tipo: 'lista', de: 'gente', texto: '{nombre}', derecha: '{euros(suma(filtra(gastos, paga == nombre), euros) - parte)}' }] },
      { titulo: 'Gente', piezas: [{ tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir', en: 'gente' }, { tipo: 'lista', de: 'gente', texto: '{nombre}', quitar: true }] },
    ] },
  ],
};
export const COMPRA = {
  nombre: 'Lista de la compra', icono: '🛒', resumen: 'Lo que hay que comprar, para ir tachando',
  datos: { cosas: [{ que: 'Leche', cuantos: 2, hecho: false }, { que: 'Pan', cuantos: 1, hecho: false }, { que: 'Huevos', cuantos: 12, hecho: false }] },
  calculos: { faltan: 'cuenta(cosas, no hecho)' },
  acciones: { quitar_tachados: [{ quita: 'cosas', donde: 'hecho' }] },
  pantalla: [
    { tipo: 'cifra', valor: 'faltan', etiqueta: 'Faltan' },
    { tipo: 'lista', de: 'cosas', texto: '{que}', derecha: '{cuantos}', marca: 'hecho', quitar: true, vacia: 'No falta nada' },
    { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'cuantos', etiqueta: 'Cuántos', tipo: 'numero', inicial: '1' }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { que: 'que', cuantos: 'cuantos', hecho: 'falso' } }] },
    { tipo: 'boton', texto: 'Quitar lo tachado', haz: 'quitar_tachados', activo: 'alguna(cosas, hecho)' },
  ],
};
export const RUTINA = {
  nombre: 'Series de plancha', icono: '💪', resumen: '4 series de 40 segundos con 20 de descanso',
  datos: { series: 4, trabajo: 40, descanso: 20, serie: 1, descansando: false },
  cronos: { tiempo: { segundos: 'descansando ? descanso : trabajo', al_terminar: 'siguiente' } },
  acciones: {
    empezar: [{ crono: 'tiempo', orden: 'empieza' }], parar: [{ crono: 'tiempo', orden: 'para' }],
    reiniciar: [{ pon: 'serie', valor: '1' }, { pon: 'descansando', valor: 'falso' }, { crono: 'tiempo', orden: 'reinicia' }],
    siguiente: [{ crono: 'tiempo', orden: 'reinicia' }, { si: 'descansando', haz: [{ pon: 'serie', valor: 'serie + 1' }] }, { pon: 'descansando', valor: 'no descansando' }, { crono: 'tiempo', orden: 'empieza' }],
  },
  cuerpo: { forma: 'reloj', crono: 'tiempo' },
  pantalla: [
    { tipo: 'texto', estilo: 'grande', texto: "{descansando ? 'Descanso' : 'Plancha'}" }, { tipo: 'crono', crono: 'tiempo', etiqueta: 'Serie {serie} de {series}', botones: false },
    { tipo: 'fila', piezas: [{ tipo: 'boton', texto: 'Empezar', haz: 'empezar', si: 'no en_marcha(tiempo)' }, { tipo: 'boton', texto: 'Parar', haz: 'parar', si: 'en_marcha(tiempo)' }, { tipo: 'boton', texto: 'Siguiente', haz: 'siguiente' }] },
    { tipo: 'contador', dato: 'series', etiqueta: 'Series', min: 1, max: 20 }, { tipo: 'deslizador', dato: 'trabajo', etiqueta: 'Trabajo', min: '10', max: '180', paso: 5, valor: '{trabajo} s' }, { tipo: 'deslizador', dato: 'descanso', etiqueta: 'Descanso', min: '5', max: '120', paso: 5, valor: '{descanso} s' },
  ],
};
export const RAYA = {
  nombre: 'Tres en raya', icono: '⭕', resumen: 'Para jugar dos', datos: { tablero: ['', '', '', '', '', '', '', '', ''], turno: 'X' },
  acciones: { juega: [{ pon: 'tablero', fila: 'indice', valor: 'turno' }, { pon: 'turno', valor: "turno == 'X' ? 'O' : 'X'" }], otra: [{ cada: 'rango(0, 8)', haz: [{ pon: 'tablero', fila: 'fila', valor: "''" }] }, { pon: 'turno', valor: "'X'" }] },
  pantalla: [{ tipo: 'texto', texto: 'Turno de {turno}' }, { tipo: 'rejilla', de: 'tablero', columnas: 3, texto: '{fila}', activo: "fila == ''", toca: 'juega' }, { tipo: 'boton', texto: 'Otra partida', haz: 'otra' }],
};
export const JUGADORES = {
  nombre: 'Puntos de mus', icono: '🃏', resumen: 'Puntos de cada uno',
  datos: { jugadores: [{ nombre: 'Ana', puntos: 0 }, { nombre: 'Luis', puntos: 0 }, { nombre: 'Marta', puntos: 0 }] },
  calculos: { primero: 'el_mayor(jugadores, puntos).nombre' },
  pantalla: [
    { tipo: 'texto', texto: 'Va ganando {primero}', si: 'max(jugadores, puntos) > 0' },
    { tipo: 'repite', de: 'jugadores', piezas: [{ tipo: 'contador', dato: 'fila.puntos', etiqueta: '{nombre}', min: 0, max: 40 }, { tipo: 'boton', texto: 'Sumar 5', haz: [{ pon: 'jugadores', fila: 'indice', campo: 'puntos', valor: 'puntos + 5' }] }] },
  ],
};

const espera = (ms, signal) => new Promise((ok, no) => {
  const t = setTimeout(ok, ms);
  signal?.addEventListener('abort', () => (clearTimeout(t), no(new Error('abortado'))), { once: true });
});

export async function construye({ peticion, datos = '', actual = null }, { signal, onFase = () => {}, onUso = () => {} } = {}) {
  const p = `${peticion} ${datos}`.toLowerCase();
  onFase({ fase: 'piensa' });
  if (p.includes('fregona')) await espera(6000, signal); // la lenta, para interrumpir
  if (p.includes('imposible')) return { ok: false, error: 'Eso no lo puedo hacer' };
  onUso({ input_tokens: 1000, output_tokens: 500 }, 'claude-haiku-5-5');
  const base = actual?.spec ?? (/gasto|cena|viaje|pagad|cuentas/.test(p) ? GASTOS : /compra|tachar|maleta|tareas/.test(p) ? COMPRA : /serie|rutina|descans|estiram/.test(p) ? RUTINA : /raya/.test(p) ? RAYA : MARCADOR);
  const spec = structuredClone(base);
  // un cambio cualquiera: apunta en la pantalla qué se ha pedido
  if (actual) Object.assign(spec, { datos: { ...spec.datos, nota: '' }, pantalla: [...spec.pantalla, { tipo: 'campo', dato: 'nota', etiqueta: 'Nota' }] });
  spec.encargo = { peticion, datos }; // el motor no lo mira: es para que las pruebas vean qué se ha pedido
  onFase({ fase: 'monta', nombre: spec.nombre, icono: spec.icono });
  const { invento } = compila(spec);
  return { ok: true, spec, resumen: spec.resumen, comoSeUsa: 'Toca los botones o dímelo.', ms: 1, intentos: 1, ...(actual && { estado: hereda(invento, actual.estado) }) };
}
