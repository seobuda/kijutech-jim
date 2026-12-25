// Hito 28, la pantalla: el ente se convierte en la herramienta y funciona. Los inventos están escritos a
// mano y el servidor se simula, así que estas pruebas no gastan nada.
import { expect, test, type Page } from '@playwright/test';
import { compila, estadoInicial, type Estado } from '../shared/inventos/motor.js';
import { bdVacia } from '../scripts/bd.mjs';
import { TEST_PORT } from '../playwright.config';
import { COMPRA, GASTOS, JUGADORES, RUTINA } from './taller-doble.mjs';
import { abreBandeja, entraEnte, persona, servidor, SHOTS, watchErrors } from './helpers';

type Spec = Record<string, unknown>;
const INVENTOS: Record<string, Spec> = {
  balanza: {
    nombre: 'Cambiar de trabajo', icono: '⚖️', resumen: 'Pesa lo bueno y lo malo de irte',
    datos: { razones: [{ que: 'Mejor sueldo', peso: 4, lado: 'Me voy' }, { que: 'Mis compañeros', peso: 3, lado: 'Me quedo' }, { que: 'Teletrabajo tres días', peso: 3, lado: 'Me voy' }] },
    calculos: { ir: "suma(filtra(razones, lado == 'Me voy'), peso)", quedo: "suma(filtra(razones, lado == 'Me quedo'), peso)" },
    acciones: {},
    cuerpo: { forma: 'balanza', izquierda: 'ir', derecha: 'quedo', nombre_izquierda: 'Me voy', nombre_derecha: 'Me quedo' },
    pantalla: [
      { tipo: 'lista', de: 'razones', texto: '{que}', detalle: '{lado}', derecha: '{peso}', quitar: true, vacia: 'Apunta la primera razón', tono: "lado == 'Me voy' ? 'luz' : 'normal'" },
      { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Razón', tipo: 'texto', obligatorio: true, pista: 'Por ejemplo, el horario' }, { id: 'lado', etiqueta: 'A favor de', tipo: 'opciones', opciones: ['Me voy', 'Me quedo'], obligatorio: true }, { id: 'peso', etiqueta: 'Cuánto pesa', tipo: 'opciones', opciones: [1, 2, 3, 4, 5], inicial: 3 }], boton: 'Ponerla en la balanza', en: 'razones' },
    ],
  },
  cena: {
    nombre: 'Cena del viernes', icono: '🍽️', resumen: 'Quién ha pagado y quién debe a quién',
    datos: { gente: [{ nombre: 'Ana', pagado: 84.5 }, { nombre: 'Luis', pagado: 12 }, { nombre: 'Marta', pagado: 30 }, { nombre: 'Iker', pagado: 0 }], propina: 5 },
    calculos: { cuenta: 'suma(gente.pagado)', total: 'cuenta * (1 + propina / 100)', cada: 'total / max(1, largo(gente))' },
    acciones: { copiar: [{ copia: 'Cada uno pone {euros(cada)}' }] },
    cuerpo: { forma: 'montones', de: 'gente', valor: 'pagado', etiqueta: '{nombre}', texto: '{euros(pagado)}' },
    pantalla: [
      { tipo: 'fila', piezas: [{ tipo: 'cifra', valor: 'euros(total)', etiqueta: 'Total' }, { tipo: 'cifra', valor: 'euros(cada)', etiqueta: 'Cada uno', tono: 'luz' }] },
      { tipo: 'deslizador', dato: 'propina', min: 0, max: 20, paso: 1, etiqueta: 'Propina', valor: '{propina} %' },
      { tipo: 'repite', de: 'gente', piezas: [{ tipo: 'fila', piezas: [{ tipo: 'texto', texto: '{nombre}' }, { tipo: 'campo', dato: 'fila.pagado', formato: 'numero', pista: 'Euros' }] }] },
      { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra persona', tipo: 'texto', obligatorio: true }, { id: 'pagado', etiqueta: 'Ha pagado', tipo: 'numero', inicial: 0 }], boton: 'Añadir', en: 'gente' },
      { tipo: 'boton', texto: 'Copiar lo que toca', haz: 'copiar', estilo: 'principal' },
    ],
  },
  marcador: {
    nombre: 'Marcador de ping-pong', icono: '🏓', resumen: 'A 11 con diferencia de 2',
    datos: { ana: 0, luis: 0, juegos: [] },
    calculos: { gana: "max(ana, luis) >= 11 y abs(ana - luis) >= 2 ? (ana > luis ? 'Ana' : 'Luis') : ''" },
    acciones: {
      punto_ana: [{ pon: 'ana', valor: 'ana + 1' }, { haz: 'mira_final' }],
      punto_luis: [{ pon: 'luis', valor: 'luis + 1' }, { haz: 'mira_final' }],
      mira_final: [{ si: "gana != ''", haz: [{ celebra: true }, { di: 'Gana {gana}' }], sino: [{ di: '{ana} a {luis}' }] }],
      otro: [{ anade: 'juegos', fila: { a: 'ana', b: 'luis' } }, { pon: 'ana', valor: '0' }, { pon: 'luis', valor: '0' }],
    },
    cuerpo: { forma: 'texto', texto: '{ana}-{luis}' },
    pantalla: [
      { tipo: 'texto', texto: "{gana != '' ? 'Gana ' + gana : (ana + luis) % 4 < 2 ? 'Saca Ana' : 'Saca Luis'}", estilo: 'grande' },
      { tipo: 'fila', piezas: [{ tipo: 'boton', texto: 'Ana', haz: 'punto_ana', estilo: 'grande', activo: "gana == ''", tono: 'ente' }, { tipo: 'boton', texto: 'Luis', haz: 'punto_luis', estilo: 'grande', activo: "gana == ''", tono: 'luz' }] },
      { tipo: 'boton', texto: 'Otro juego', haz: 'otro', estilo: 'normal' },
      { tipo: 'tabla', si: 'largo(juegos) > 0', de: 'juegos', columnas: [{ titulo: 'Juego', texto: '{indice + 1}' }, { titulo: 'Ana', texto: '{a}' }, { titulo: 'Luis', texto: '{b}' }] },
    ],
  },
  tres: {
    nombre: 'Tres en raya', icono: '⭕', resumen: 'Para dos, por turnos',
    datos: { tablero: ['', '', '', '', '', '', '', '', ''], turno: 'X' },
    calculos: {
      lineas: '[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]',
      gana: "alguna(lineas, tablero[fila[0]] != '' y tablero[fila[0]] == tablero[fila[1]] y tablero[fila[1]] == tablero[fila[2]])",
      lleno: "todas(tablero, fila != '')",
    },
    acciones: { jugar: [{ pon: 'tablero', fila: 'indice', valor: 'turno' }, { si: 'gana', haz: [{ celebra: true }, { di: 'Ganan las {turno}' }], sino: [{ pon: 'turno', valor: "turno == 'X' ? 'O' : 'X'" }] }], otra: [{ pon: 'tablero', valor: "repite('', 9)" }, { pon: 'turno', valor: "'X'" }] },
    cuerpo: { forma: 'pequeno' },
    pantalla: [
      { tipo: 'texto', texto: "{gana ? 'Ganan las ' + turno : lleno ? 'Empate' : 'Turno de las ' + turno}", estilo: 'grande' },
      { tipo: 'rejilla', de: 'tablero', columnas: 3, texto: '{fila}', tono: "fila == 'X' ? 'luz' : fila == 'O' ? 'ente' : 'normal'", toca: 'jugar', activo: "fila == '' y no gana" },
      { tipo: 'boton', texto: 'Otra partida', haz: 'otra', estilo: 'normal' },
    ],
  },
  rutina: {
    nombre: 'Estiramientos', icono: '🧘', resumen: 'Tres series con descansos',
    datos: { serie: 1, series: 3, seg: 4 },
    calculos: {},
    cronos: { ejercicio: { segundos: 'seg', al_terminar: [{ si: 'serie < series', haz: [{ pon: 'serie', valor: 'serie + 1' }, { suena: 'campana' }, { di: 'Cambia de lado' }], sino: [{ celebra: true }, { di: 'Has terminado' }] }] } },
    acciones: {},
    cuerpo: { forma: 'reloj', crono: 'ejercicio' },
    pantalla: [
      { tipo: 'texto', texto: 'Serie {serie} de {series}', estilo: 'grande' },
      { tipo: 'crono', crono: 'ejercicio', etiqueta: 'Mantén la postura', botones: true },
      { tipo: 'fila', piezas: [{ tipo: 'contador', dato: 'series', etiqueta: 'Series', min: 1, max: 10 }, { tipo: 'contador', dato: 'seg', etiqueta: 'Segundos', min: 2, max: 300, paso: 5 }] },
    ],
  },
  presupuesto: {
    nombre: 'Presupuesto del piso en Bilbao', icono: '🏠', resumen: 'En qué se va el dinero este mes',
    datos: { limite: 1500, gastos: [{ que: 'Alquiler', tipo: 'Casa', euros: 720, dia: '2026-12-01' }, { que: 'Supermercado', tipo: 'Comida', euros: 186.4, dia: '2026-12-05' }, { que: 'Cena con Marta', tipo: 'Ocio', euros: 42, dia: '2026-12-09' }, { que: 'Bono del metro', tipo: 'Transporte', euros: 34.5, dia: '2026-12-11' }, { que: 'Luz y gas', tipo: 'Casa', euros: 91, dia: '2026-12-15' }] },
    calculos: { gastado: 'suma(gastos.euros)', tipos: 'unicos(gastos.tipo)', por_tipo: 'mapa(tipos, suma(filtra(gastos, tipo == fuera.fila), euros))' },
    acciones: {},
    cuerpo: { forma: 'medidor', valor: 'gastado', max: 'limite', texto: 'Quedan {euros(limite - gastado)}' },
    pantalla: [
      { tipo: 'progreso', valor: 'gastado', max: 'limite', etiqueta: 'Gastado', tono: "gastado > limite ? 'coral' : 'normal'" },
      { tipo: 'pestanas', pestanas: [
        { titulo: 'Apuntar', piezas: [{ tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Gasto', tipo: 'texto', obligatorio: true, pista: 'Qué has pagado' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero', obligatorio: true }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: "'2026-12-20'" }, { id: 'tipo', etiqueta: 'De qué', tipo: 'opciones', opciones: ['Casa', 'Comida', 'Ocio', 'Transporte'], obligatorio: true }], boton: 'Apuntar gasto', en: 'gastos' }] },
        { titulo: 'Gráficos', piezas: [{ tipo: 'grafico', forma: 'tarta', de: 'gastos', etiqueta: '{que}', valor: 'euros', texto: '{euros(euros)}' }, { tipo: 'separador' }, { tipo: 'grafico', forma: 'barras', de: 'gastos', etiqueta: '{que}', valor: 'euros', texto: '{euros(euros)}' }, { tipo: 'grafico', forma: 'linea', de: 'gastos', etiqueta: '{fecha(dia)}', valor: 'euros', texto: '{euros(euros)}' }] },
        { titulo: 'Todos', piezas: [{ tipo: 'tabla', de: 'gastos', columnas: [{ titulo: 'Gasto', texto: '{que}' }, { titulo: 'Tipo', texto: '{tipo}' }, { titulo: 'Euros', texto: '{num(euros, 2)}' }] }] },
      ] },
    ],
  },
  dado: {
    nombre: 'Dado', icono: '🎲', resumen: 'Tira y apunta',
    datos: { sale: 0, tiradas: [] },
    calculos: {},
    acciones: { tirar: [{ pon: 'sale', valor: 'azar(1, 6)' }, { anade: 'tiradas', valor: 'sale', al_principio: true }, { suena: 'toque' }] },
    cuerpo: { forma: 'dado', valor: 'sale' },
    pantalla: [
      { tipo: 'texto', texto: "{largo(tiradas) == 0 ? 'Toca el dado o el botón' : 'Últimas: ' + junta(primeros(tiradas, 8), '  ')}", estilo: 'nota' },
      { tipo: 'fila', piezas: [{ tipo: 'cifra', valor: 'suma(tiradas)', etiqueta: 'Suma' }, { tipo: 'cifra', valor: "largo(tiradas) ? num(media(tiradas), 1) : '—'", etiqueta: 'Media' }, { tipo: 'cifra', valor: 'largo(tiradas)', etiqueta: 'Tiradas' }] },
      { tipo: 'boton', texto: 'Tirar', haz: 'tirar', estilo: 'grande' },
    ],
  },
  habitos: {
    nombre: 'Mis hábitos', icono: '🌱', resumen: 'Lo de cada día',
    datos: { habitos: [{ que: 'Beber dos litros de agua', hecho: true, racha: 4 }, { que: 'Leer veinte minutos', hecho: false, racha: 11 }, { que: 'Caminar', hecho: false, racha: 2 }, { que: 'Acostarme antes de las doce', hecho: false, racha: 0 }], avisar: true, hora: '21:30' },
    calculos: { hechos: 'cuenta(habitos, hecho)' },
    acciones: { avisa: [{ avisa: 'Repasa tus hábitos', minutos: '45' }] },
    cuerpo: { forma: 'medidor', valor: 'hechos', max: 'largo(habitos)', texto: '{hechos} de {largo(habitos)}' },
    pantalla: [
      { tipo: 'lista', de: 'habitos', texto: '{que}', detalle: 'Racha de {racha} días', marca: 'hecho' },
      { tipo: 'interruptor', dato: 'avisar', etiqueta: 'Recordármelo por la noche' },
      { tipo: 'campo', dato: 'hora', formato: 'hora', etiqueta: 'Hora', si: 'avisar' },
      { tipo: 'boton', texto: 'Avísame en un rato', haz: 'avisa' },
    ],
  },
  inventario: {
    nombre: 'Inventario del almacén', icono: '📦', resumen: 'Cien referencias',
    datos: { cosas: Array.from({ length: 100 }, (_, i) => ({ que: i === 3 ? 'Tornillo autorroscante de acero inoxidable de cabeza avellanada, caja de doscientas unidades' : `Referencia ${i + 1}`, hay: (i * 7) % 23, falta: false })), filtro: 'Todo' },
    calculos: { bajos: 'cuenta(cosas, hay < 3)' },
    acciones: {},
    cuerpo: { forma: 'emoji', emoji: '📦' },
    pantalla: [
      { tipo: 'cifra', valor: 'bajos', etiqueta: 'Por debajo del mínimo', detalle: 'de {largo(cosas)} referencias', tono: 'coral' },
      { tipo: 'opciones', dato: 'filtro', opciones: ['Todo', 'Poco', 'Agotado'] },
      { tipo: 'lista', de: 'cosas', texto: '{que}', derecha: '{hay}', marca: 'falta', quitar: true, tono: "hay < 3 ? 'coral' : 'normal'" },
    ],
  },
  quiz: {
    nombre: 'Capitales de Europa', icono: '🗺️', resumen: 'Cinco preguntas',
    datos: { i: 0, aciertos: 0, elegida: '', preguntas: [{ p: '¿Cuál es la capital de Eslovenia?', o: ['Liubliana', 'Bratislava', 'Zagreb', 'Sarajevo'], r: 'Liubliana' }, { p: '¿Y la de Letonia?', o: ['Vilna', 'Riga', 'Tallin', 'Minsk'], r: 'Riga' }] },
    calculos: { q: 'preguntas[i]', fin: 'i >= largo(preguntas)' },
    acciones: { responder: [{ si: "elegida == ''", haz: [{ pon: 'elegida', valor: 'fila' }, { si: 'elegida == q.r', haz: [{ pon: 'aciertos', valor: 'aciertos + 1' }, { suena: 'bien' }], sino: [{ suena: 'mal' }, { vibra: true }] }] }], sigue: [{ pon: 'i', valor: 'i + 1' }, { pon: 'elegida', valor: "''" }], charla: [{ pregunta: '¿Me cuentas algo de {q.r}?' }] },
    cuerpo: { forma: 'pequeno' },
    pantalla: [
      { tipo: 'texto', si: 'no fin', texto: '{q.p}', estilo: 'grande' },
      { tipo: 'rejilla', si: 'no fin', de: 'fin ? [] : q.o', columnas: 2, texto: '{fila}', toca: 'responder', activo: "elegida == ''", tono: "elegida == '' ? 'normal' : fila == q.r ? 'verde' : fila == elegida ? 'coral' : 'suave'" },
      { tipo: 'boton', si: "elegida != ''", texto: 'Cuéntame más', haz: 'charla', estilo: 'suave' },
      { tipo: 'boton', si: "elegida != ''", texto: 'Siguiente', haz: 'sigue', estilo: 'principal' },
      { tipo: 'cifra', si: 'fin', valor: "aciertos + ' de ' + largo(preguntas)", etiqueta: 'Aciertos' },
    ],
  },
  diario: {
    nombre: 'Diario de peso', icono: '⚖️', resumen: 'Un dato al día',
    datos: { peso: 72.4, nota: '', animo: 'Bien', cosas: ['Agua'], medidas: Array.from({ length: 24 }, (_, i) => ({ dia: `2026-12-${String(i + 1).padStart(2, '0')}`, kg: 74 - i * 0.07 + Math.sin(i) * 0.4 })), fecha: '2026-12-25' },
    calculos: {},
    acciones: { apuntar: [{ anade: 'medidas', fila: { dia: 'fecha', kg: 'peso' } }, { suena: 'bien' }] },
    cuerpo: { forma: 'orbe' },
    pantalla: [
      { tipo: 'grafico', forma: 'linea', de: 'medidas', etiqueta: '{fecha(dia)}', valor: 'kg', texto: '{num(kg, 1)} kg' },
      { tipo: 'fila', piezas: [{ tipo: 'campo', dato: 'peso', formato: 'numero', etiqueta: 'Hoy' }, { tipo: 'campo', dato: 'fecha', formato: 'fecha', etiqueta: 'Día' }] },
      { tipo: 'opciones', dato: 'animo', etiqueta: 'Cómo estoy', opciones: ['Fatal', 'Regular', 'Bien', 'Genial'] },
      { tipo: 'opciones', dato: 'cosas', varias: true, etiqueta: 'He cumplido con', opciones: ['Agua', 'Ejercicio', 'Dormir ocho horas', 'Sin azúcar'] },
      { tipo: 'campo', dato: 'nota', formato: 'largo', etiqueta: 'Nota', pista: 'Lo que quieras recordar' },
      { tipo: 'boton', texto: 'Apuntar', haz: 'apuntar', estilo: 'principal' },
      { tipo: 'grupo', titulo: 'Los últimos veinticuatro días', piezas: [{ tipo: 'grafico', forma: 'barras', de: 'medidas', etiqueta: '{dia_mes(dia)}', valor: 'kg', texto: '{num(kg, 1)} kg' }] },
    ],
  },
  calculadora: {
    nombre: 'Calculadora de recetas para muchos', icono: '🥘', resumen: 'Ajusta las cantidades',
    datos: { personas: 6, plato: 'Paella', ingredientes: [{ que: 'Arroz bomba', g: 100 }, { que: 'Caldo de pescado', g: 300 }, { que: 'Gambas', g: 80 }] },
    calculos: {},
    acciones: { mas_uno: [{ pon: 'personas', valor: 'personas + 1' }] },
    cuerpo: { forma: 'texto', texto: '{plato} para {personas}' },
    pantalla: [
      { tipo: 'contador', dato: 'personas', etiqueta: 'Personas', min: 1, max: 60 },
      { tipo: 'opciones', dato: 'plato', etiqueta: 'Plato', opciones: ['Paella', 'Fideuá', 'Cocido', 'Lentejas', 'Gazpacho', 'Salmorejo', 'Marmitako', 'Fabada', 'Migas', 'Pisto', 'Tortilla'] },
      { tipo: 'tabla', de: 'ingredientes', columnas: [{ titulo: 'Ingrediente', texto: '{que}' }, { titulo: 'Cantidad', texto: '{num(g * personas)} g' }], toca: 'mas_uno' },
      { tipo: 'texto', texto: 'Con {personas} personas sale una paellera de las grandes.', estilo: 'nota' },
    ],
  },
  tablero: {
    nombre: 'Hundir la flota', icono: '🚢', resumen: 'Tablero de diez por diez',
    datos: { mar: Array.from({ length: 100 }, (_, i) => (i % 13 === 0 ? '×' : i % 7 === 0 ? '·' : '')) },
    calculos: {},
    acciones: { tiro: [{ pon: 'mar', fila: 'indice', valor: "'·'" }] },
    cuerpo: { forma: 'pequeno' },
    pantalla: [{ tipo: 'rejilla', de: 'mar', columnas: 10, texto: '{fila}', tono: "fila == '×' ? 'coral' : 'normal'", toca: 'tiro' }, { tipo: 'texto', texto: 'Toca una casilla para disparar', estilo: 'nota' }],
  },
};

test.use({ locale: 'es-ES' });

// los que usan las pruebas del servidor: escritos por otra mano
Object.assign(INVENTOS, { compra: COMPRA, gastos: GASTOS, jugadores: JUGADORES, rutina2: RUTINA });

interface Servidor {
  guardados: { id: string; estado: Estado }[];
  mensajes: { mensaje: string; invento?: { id: string; estado: Estado } }[];
  hechos: string[];
  bolsillo: { id: string; nombre: string; icono: string; resumen: string; fijado: boolean }[];
  /** eventos con los que responde el próximo mensaje */
  responde: object[];
  tarda: number;
  caido: boolean;
}
const traida = (k: string, estado?: Estado) => {
  const spec = INVENTOS[k];
  const r = compila(spec);
  expect(r.errores, k).toEqual([]);
  return { id: k, nombre: spec.nombre as string, icono: spec.icono as string, spec, estado: estado ?? estadoInicial(r.invento!) };
};

/** Un servidor de mentira para los inventos y la conversación. */
async function simula(page: Page): Promise<Servidor> {
  const s: Servidor = { guardados: [], mensajes: [], hechos: [], bolsillo: [], responde: [], tarda: 0, caido: false };
  await page.route('**/api/tts', (r) => r.fulfill({ status: 200, contentType: 'audio/pcm', body: Buffer.alloc(9600) }));
  await page.route('**/api/chat', async (r) => {
    s.mensajes.push(r.request().postDataJSON() as Servidor['mensajes'][0]);
    if (s.tarda) await new Promise((ok) => setTimeout(ok, s.tarda));
    const ev = [...s.responde, { type: 'done' }];
    s.responde = [];
    await r.fulfill({ contentType: 'text/event-stream', body: ev.map((e) => `data: ${JSON.stringify(e)}\n\n`).join('') }).catch(() => undefined);
  });
  await page.route(/\/api\/inventos(\/.*)?$/, async (r) => {
    if (s.caido) return r.abort();
    const [, id, que] = new URL(r.request().url()).pathname.match(/inventos\/?([^/]*)\/?(.*)$/)!;
    const m = r.request().method();
    if (!id) return r.fulfill({ json: { inventos: s.bolsillo } });
    if (que === 'estado') {
      s.guardados.push({ id, estado: (r.request().postDataJSON() as { estado: Estado }).estado });
      return r.fulfill({ status: 204 });
    }
    if (m === 'GET') return INVENTOS[id] ? r.fulfill({ json: { ...traida(id, s.guardados.filter((g) => g.id === id).at(-1)?.estado), fijado: false } }) : r.fulfill({ status: 404, json: { error: 'No está' } });
    s.hechos.push(`${m} ${id} ${r.request().postData() ?? ''}`.trim());
    if (m === 'DELETE') s.bolsillo = s.bolsillo.filter((x) => x.id !== id);
    return r.fulfill({ json: { ok: true } });
  });
  return s;
}
const abre = async (page: Page, k: string) => {
  await page.evaluate((t) => void window.__ente.inventosCtl.abre(t), traida(k));
  await expect(page.locator('#ente-invento .inv-dentro')).toBeVisible();
};
const inv = <T>(page: Page, f: string) => page.evaluate((c) => new Function('i', `return ${c}`)(window.__ente.invento) as unknown, f) as Promise<T>;
const foto = (page: Page, n: string) => page.screenshot({ path: `${SHOTS}/h28-${n}.png` });

/** Nada cortado, tapado ni pequeño en lo que se ve. */
const revisa = (page: Page) =>
  page.evaluate(() => {
    const mal: string[] = [];
    const W = innerWidth;
    const pantalla = document.querySelector('.inv-pantalla')!.getBoundingClientRect();
    const cuerpo = window.__ente.invento.zona;
    if (cuerpo.h < 60) mal.push(`cuerpo de ${cuerpo.h}`);
    if (Math.abs(cuerpo.y + cuerpo.h - pantalla.top) > 2) mal.push('la pantalla no sigue al cuerpo');
    for (const e of document.querySelectorAll<HTMLElement>('#ente-invento *, #bottom *')) {
      const r = e.getBoundingClientRect();
      if (!r.width || !r.height || e.closest('svg')) continue;
      const suyo = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
      const cs = getComputedStyle(e);
      const n = `${e.tagName}.${e.className} «${(e.textContent ?? '').slice(0, 24)}»`;
      if (suyo && parseFloat(cs.fontSize) < 15) mal.push(`letra de ${cs.fontSize}: ${n}`);
      if (!e.closest('.inv-tabla-caja, .inv-pestanas-lista') && (r.left < -1 || r.right > W + 1)) mal.push(`se sale: ${n}`);
      if (e.matches('button, input, select, textarea') && (r.height < 43.5 || r.width < (e.closest('.inv-rejilla') ? 28 : 43.5)) && !e.closest('.inv-rejilla')) mal.push(`diana de ${Math.round(r.width)}x${Math.round(r.height)}: ${n}`);
      if (suyo && e.scrollWidth > e.clientWidth + 1 && cs.overflow === 'hidden' && cs.textOverflow !== 'ellipsis') mal.push(`cortado: ${n}`);
    }
    const p = document.querySelector('.inv-pantalla')!;
    if (p.scrollWidth > p.clientWidth + 1) mal.push('scroll de lado');
    return mal;
  });

for (const [w, h] of [[390, 844], [360, 640]] as const) {
  test(`todas las herramientas se ven enteras a ${w}x${h}`, async ({ page }) => {
    test.setTimeout(180_000);
    await page.setViewportSize({ width: w, height: h });
    const errores = watchErrors(page);
    await simula(page);
    await entraEnte(page);
    const mal: Record<string, string[]> = {};
    for (const k of Object.keys(INVENTOS)) {
      await abre(page, k);
      expect(await inv<string[]>(page, 'i.vista.fallos'), k).toEqual([]);
      if (k === 'dado') await page.locator('.inv-boton').last().click();
      await page.waitForTimeout(1900);
      const m = await revisa(page);
      if (m.length) mal[k] = m;
      await foto(page, `${w}-${k}`);
      if (await page.evaluate(() => { const p = document.querySelector('.inv-pantalla')!; p.scrollTop = 1e6; return p.scrollTop > 40; })) {
        await page.waitForTimeout(150);
        await foto(page, `${w}-${k}-abajo`);
      }
      if (k === 'presupuesto')
        for (const t of ['Gráficos', 'Todos']) {
          await page.getByRole('tab', { name: t }).click();
          await page.waitForTimeout(700);
          await foto(page, `${w}-${k}-${t[0].toLowerCase()}`);
        }
    }
    expect(mal).toEqual({});
    expect(errores).toEqual([]);
  });
}

test('funciona de verdad: se toca, se deshace, se guarda y sigue ahí al recargar', async ({ page }) => {
  const errores = watchErrors(page);
  const s = await simula(page);
  await entraEnte(page);
  await abre(page, 'marcador');
  expect(await page.evaluate(() => window.__ente.shape)).toBe('invento');
  const ana = page.getByRole('button', { name: 'Ana', exact: true });
  for (let i = 0; i < 3; i++) await ana.click();
  await page.getByRole('button', { name: 'Luis', exact: true }).click();
  expect(await inv(page, 'i.estado.datos')).toMatchObject({ ana: 3, luis: 1 });
  expect(await inv(page, 'i.vista.cuerpo.texto')).toBe('3-1');
  await expect(page.locator('.ente-canvas').first()).toHaveAttribute('aria-label', /3-1/);
  // lo que dice la herramienta se ve (y suena) sin pasar por la conversación
  await expect(page.locator('#subtitulo')).toHaveText('3 a 1');
  // cada toque se puede deshacer, y se sube agrupado
  await page.getByRole('button', { name: 'Deshacer' }).click();
  expect(await inv(page, 'i.estado.datos.luis')).toBe(0);
  await expect.poll(() => s.guardados.at(-1)?.estado.datos.ana).toBe(3);
  await expect.poll(() => s.guardados.at(-1)?.estado.datos.luis).toBe(0);
  expect(s.guardados.length).toBeLessThan(5);
  await page.reload();
  await page.locator('#pin-btn').click();
  await expect(page.locator('.inv-cabeza h2')).toContainText('Marcador de ping-pong');
  expect(await inv(page, 'i.estado.datos')).toMatchObject({ ana: 3, luis: 0 });
  // y al ganar, lo celebra
  for (let i = 0; i < 8; i++) await ana.click();
  await expect(page.locator('.inv-texto').first()).toHaveText('Gana Ana');
  await expect(ana).toBeDisabled();
  expect(await inv(page, 'i.efectos')).toContain('celebra');
  expect(s.mensajes).toEqual([]);
  expect(errores).toEqual([]);
});

test('sin red nada se pierde: se queda en cola y sube al volver', async ({ page }) => {
  const s = await simula(page);
  await entraEnte(page);
  await abre(page, 'dado');
  s.caido = true;
  await page.getByRole('button', { name: 'Tirar' }).click();
  await expect.poll(() => inv(page, 'i.fallos')).toBeTruthy();
  await expect.poll(() => page.evaluate(() => localStorage.getItem('ente-inventos-cola') ?? ''), { timeout: 8000 }).toContain('tiradas');
  expect(s.guardados).toEqual([]);
  await page.reload();
  await page.locator('#pin-btn').click();
  await expect.poll(() => inv(page, 'i.estado?.datos.tiradas.length')).toBe(1);
  s.caido = false;
  await page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => (s.guardados.at(-1)?.estado.datos.tiradas as unknown[])?.length).toBe(1);
  await expect.poll(() => inv<string[]>(page, 'i.pendientes')).toEqual([]);
});

test('el foco, lo escrito, la pestaña y el scroll aguantan los cambios', async ({ page }) => {
  const errores = watchErrors(page);
  await simula(page);
  await entraEnte(page);
  // con un cronómetro en marcha se repinta sin parar: escribir no se resiente
  const spec = {
    nombre: 'Prueba', icono: '⏱️', resumen: 'x', datos: { n: 0, filas: [] as unknown[], nota: '' }, calculos: {}, acciones: { suma: [{ pon: 'n', valor: 'n + 1' }] },
    cronos: { c: {} }, cuerpo: { forma: 'medidor', valor: 'lleva(c)', max: '60', texto: '{duracion(lleva(c))}' },
    pantalla: [
      { tipo: 'crono', crono: 'c', botones: true },
      { tipo: 'pestanas', pestanas: [{ titulo: 'Uno', piezas: [{ tipo: 'texto', texto: 'n vale {n}' }] }, { titulo: 'Dos', piezas: [{ tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué', tipo: 'texto', obligatorio: true }, { id: 'cuanto', etiqueta: 'Cuánto', tipo: 'numero', obligatorio: true }], boton: 'Añadir', en: 'filas' }, { tipo: 'campo', dato: 'nota', etiqueta: 'Nota' }, { tipo: 'lista', de: 'filas', texto: '{que}', derecha: '{num(cuanto, 1)}' }] }] },
      { tipo: 'boton', texto: 'Suma', haz: 'suma' },
    ],
  };
  const r = compila(spec);
  expect(r.errores).toEqual([]);
  await page.evaluate((t) => void window.__ente.inventosCtl.abre(t), { id: 'p', spec, estado: estadoInicial(r.invento!) });
  await page.getByRole('button', { name: 'Empezar' }).click();
  await page.getByRole('tab', { name: 'Dos' }).click();
  const que = page.getByLabel('Qué');
  await que.click();
  await page.keyboard.type('Pan de cen');
  await page.keyboard.press('ArrowLeft');
  await page.waitForTimeout(700);
  await page.keyboard.type('X');
  await expect(que).toHaveValue('Pan de ceXn');
  await expect(que).toBeFocused();
  // otra pieza cambia un dato: el formulario sigue como estaba
  await page.evaluate(() => window.__ente.inventosCtl.usa({ id: 'p', estado: { ...window.__ente.invento.estado!, datos: { ...window.__ente.invento.estado!.datos, n: 5 } } }));
  await expect(que).toHaveValue('Pan de ceXn');
  await expect(page.getByRole('tab', { name: 'Dos' })).toHaveAttribute('aria-selected', 'true');
  // falta un dato: se dice y el foco va a él; lo escrito no se pierde
  await page.getByRole('button', { name: 'Añadir' }).click();
  await expect(page.locator('.inv-formulario .inv-error')).not.toBeEmpty();
  await expect(page.locator('.inv-formulario [aria-invalid=true]')).toBeFocused();
  await expect(page.getByLabel('Cuánto')).toBeFocused();
  await expect(que).toHaveValue('Pan de ceXn');
  await page.keyboard.type('12,5');
  await page.keyboard.press('Enter');
  await expect(page.locator('.inv-lista li')).toHaveText(/Pan de ceXn12,5/);
  await expect(que).toHaveValue('');
  // escribir en un campo es un solo paso de deshacer
  await page.getByLabel('Nota').click();
  await page.keyboard.type('hola que tal', { delay: 15 });
  expect(await inv(page, 'i.estado.datos.nota')).toBe('hola que tal');
  await page.getByRole('button', { name: 'Deshacer' }).click();
  expect(await inv(page, 'i.estado.datos.nota')).toBe('');
  expect(await inv(page, 'i.estado.datos.filas.length')).toBe(1);

  await abre(page, 'inventario');
  const p = page.locator('.inv-pantalla');
  await p.evaluate((e) => (e.scrollTop = 1500));
  await page.locator('.inv-lista li').nth(30).getByRole('checkbox').click();
  const y = await p.evaluate((e) => e.scrollTop);
  expect(Math.abs(y - 1500)).toBeLessThan(900); // Playwright acerca la fila; lo que importa es que no vuelva arriba
  expect(y).toBeGreaterThan(600);
  await expect(page.locator('.inv-lista li').nth(30).getByRole('checkbox')).toHaveAttribute('aria-checked', 'true');
  await page.locator('.inv-lista li').nth(30).getByRole('button', { name: /Quitar/ }).click();
  await expect(page.locator('.inv-lista li')).toHaveCount(99);
  expect(await p.evaluate((e) => e.scrollTop)).toBeGreaterThan(600);
  expect(errores).toEqual([]);
});

test('los cronómetros acaban a su hora, también si la app estaba dormida', async ({ page }) => {
  await simula(page);
  await entraEnte(page);
  await abre(page, 'rutina');
  await page.getByRole('button', { name: 'Empezar' }).click();
  const t0 = Date.now();
  const vistos = new Set<string>();
  const cuerpos: number[] = [];
  while (Date.now() - t0 < 3000) {
    vistos.add((await page.locator('.inv-crono .inv-valor').textContent())!);
    cuerpos.push(await inv<number>(page, 'i.vista.cuerpo.parte'));
    await page.waitForTimeout(120);
  }
  expect(vistos.size).toBeGreaterThanOrEqual(3);
  expect(cuerpos.at(-1)!).toBeLessThan(0.45);
  await foto(page, '390-rutina-en-marcha');
  await expect.poll(() => inv(page, 'i.estado.datos.serie'), { timeout: 4000, intervals: [50] }).toBe(2);
  expect(Date.now() - t0).toBeGreaterThan(3600);
  expect(Date.now() - t0).toBeLessThan(5200);
  await expect(page.locator('#subtitulo')).toHaveText('Cambia de lado');
  expect(await page.evaluate(() => window.__ente.sfx.last)).toBe('bell');
  // tocar el cuerpo también lo pone en marcha
  const z = await inv<{ y: number; h: number }>(page, 'i.zona');
  await page.mouse.click(195, z.y + z.h / 2);
  await expect(page.getByRole('button', { name: 'Parar' })).toBeVisible();
  // terminó hace un minuto con el móvil bloqueado: lo cuenta una vez, sin fiesta
  await page.evaluate(() => {
    const e = structuredClone(window.__ente.invento.estado!);
    e.cronos.ejercicio.desde = Date.now() - 60_000;
    window.__ente.inventosCtl.usa({ id: 'rutina', estado: e });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect(page.locator('#subtitulo')).toContainText('Terminó hace');
  expect(await inv(page, 'i.estado.datos.serie')).toBe(3);
});

test('se ve cómo la monta, y llega hecha', async ({ page }) => {
  const errores = watchErrors(page);
  const s = await simula(page);
  await entraEnte(page);
  const ev = (e: object) => page.evaluate((x) => window.__ente.inventosCtl.evento(x as never), e);
  await ev({ fase: 'piensa' });
  await expect(page.locator('.inv-obra h2')).toHaveText('Tu herramienta');
  await page.waitForTimeout(1500);
  await foto(page, '390-taller-1');
  await ev({ fase: 'monta', nombre: 'Marcador de ping-pong', icono: '🏓' });
  await expect(page.locator('.inv-obra h2')).toHaveText('Marcador de ping-pong');
  await page.waitForTimeout(1200);
  await foto(page, '390-taller-2');
  await ev({ fase: 'prueba' });
  await page.waitForTimeout(1200);
  await foto(page, '390-taller-3');
  await page.evaluate(() => window.__ente.inventosCtl.finObra());
  await expect(page.locator('#ente-invento')).toBeHidden();
  await expect.poll(() => page.evaluate(() => window.__ente.shape)).toBe('orbe');

  // por la conversación, de principio a fin
  const di = async (t: string) => {
    await abreBandeja(page);
    await page.locator('#texto').fill(t);
    await page.locator('#enviar').click();
    await expect.poll(() => page.evaluate(() => window.__ente.busy)).toBe(false);
  };
  s.responde = [{ type: 'text', text: 'Voy a ello. ' }, { type: 'taller', fase: 'piensa' }, { type: 'taller', fase: 'monta', nombre: 'Dado', icono: '🎲' }, { type: 'tool', name: 'crear_herramienta', input: traida('dado') }, { type: 'text', text: 'Aquí tienes tu dado.' }];
  await di('Hazme un dado');
  await expect(page.locator('.inv-cabeza h2')).toContainText('Dado');
  expect(s.mensajes[0].invento).toBeUndefined();
  // tocar el cuerpo lo tira
  const z = await inv<{ y: number; h: number }>(page, 'i.zona');
  await page.waitForTimeout(700);
  await page.mouse.click(195, z.y + z.h / 2);
  await expect.poll(() => inv(page, 'i.estado.datos.tiradas.length')).toBe(1);
  // con cada mensaje va lo último que se ha tocado
  const estado = await inv<Estado>(page, 'i.estado');
  estado.datos.sale = 6;
  estado.datos.tiradas = [6, 1];
  s.responde = [{ type: 'tool', name: 'usar_herramienta', input: { id: 'dado', estado, efectos: [{ tipo: 'celebra' }, { tipo: 'di', texto: 'Un seis' }] } }];
  await di('Tira otra vez');
  expect(s.mensajes[1].invento).toMatchObject({ id: 'dado', estado: { datos: { tiradas: [expect.any(Number)] } } });
  expect(await inv(page, 'i.vista.cuerpo.valor')).toBe(6);
  await expect(page.locator('#subtitulo')).toHaveText('Un seis');
  s.responde = [{ type: 'tool', name: 'usar_herramienta', input: { id: 'dado', deshacer: true, efectos: [] } }];
  await di('Deshaz eso');
  expect(await inv(page, 'i.estado.datos.tiradas.length')).toBe(1);
  // cambiarla hablando no la quita de la vista
  const cambiada = traida('dado', await inv<Estado>(page, 'i.estado'));
  s.responde = [{ type: 'taller', fase: 'monta' }, { type: 'tool', name: 'cambiar_herramienta', input: { ...cambiada, nombre: 'Dado de la suerte', spec: { ...cambiada.spec, nombre: 'Dado de la suerte' } } }];
  await di('Llámalo dado de la suerte');
  await expect(page.locator('.inv-cabeza h2')).toContainText('Dado de la suerte');
  expect(await inv(page, 'i.estado.datos.tiradas.length')).toBe(1);
  // si no sale, sigue lo que hubiera
  s.responde = [{ type: 'taller', fase: 'monta' }, { type: 'taller', fase: 'falla' }, { type: 'text', text: 'No me ha salido.' }];
  await di('Ponle ocho caras');
  await expect(page.locator('.cambiando')).toHaveCount(0);
  await expect(page.locator('.inv-boton').last()).toBeVisible();
  // pedir otra cosa la recoge sin perderla
  s.responde = [{ type: 'tool', name: 'transformarse', input: { emoji: '🐶' } }];
  await di('Hazte un perro');
  await expect(page.locator('#ente-invento')).toBeHidden();
  s.responde = [{ type: 'tool', name: 'volver_a_forma', input: {} }];
  await di('Vuelve a tu forma');
  await page.getByRole('button', { name: 'Volver a Dado de la suerte' }).click();
  await expect(page.locator('.inv-cabeza h2')).toContainText('Dado de la suerte');
  // un documento sale encima y, al cerrarlo, la herramienta sigue
  s.responde = [{ type: 'tool', name: 'mostrar_documento', input: { titulo: 'Reglas', texto: 'Se tira una vez.' } }];
  await di('Escríbeme las reglas');
  await expect(page.locator('#ente-hoja')).toBeVisible();
  await page.locator('#ente-hoja .hoja-cerrar').click();
  await expect(page.locator('.inv-dentro')).toBeVisible();
  expect(await inv(page, 'i.visible')).toBe(true);
  expect(errores).toEqual([]);
});

test('el bolsillo: vacío invita; con cosas se abren, se guardan, se renombran y se borran', async ({ page }) => {
  const errores = watchErrors(page);
  const s = await simula(page);
  await entraEnte(page);
  await foto(page, '390-reposo');
  await page.locator('#fichas').getByRole('button', { name: 'Herramientas' }).click();
  const hoja = page.getByRole('dialog', { name: 'Tus herramientas' });
  await expect(hoja.locator('.idea')).toHaveCount(5);
  await page.waitForTimeout(400);
  await foto(page, '390-bolsillo-vacio');
  await hoja.locator('.idea').first().click();
  await expect.poll(() => s.mensajes[0]?.mensaje ?? '').toContain('un marcador para jugar al ping-pong');
  await expect.poll(() => page.evaluate(() => window.__ente.busy)).toBe(false);

  s.bolsillo = ['cena', 'dado', 'tres', 'presupuesto', 'calculadora'].map((id, i) => ({ id, nombre: INVENTOS[id].nombre as string, icono: INVENTOS[id].icono as string, resumen: INVENTOS[id].resumen as string, fijado: i === 0 }));
  await abreBandeja(page);
  await foto(page, '390-bandeja');
  await page.locator('#herramientas').click();
  await expect(hoja.locator('.bolsillo-una')).toHaveCount(5);
  await hoja.getByRole('button', { name: 'Más opciones de Dado' }).click();
  await page.waitForTimeout(300);
  await foto(page, '390-bolsillo');
  await hoja.getByRole('button', { name: 'Guardar', exact: true }).click();
  await expect.poll(() => s.hechos).toContain('POST dado {"fijado":true}');
  await hoja.getByRole('button', { name: 'Más opciones de Dado' }).click();
  await hoja.getByRole('button', { name: 'Renombrar' }).click();
  await hoja.getByLabel('Nombre nuevo').fill('Dado de mesa');
  await foto(page, '390-bolsillo-renombrar');
  await page.keyboard.press('Enter');
  await expect(hoja.locator('.bolsillo-nombre').nth(1)).toHaveText('Dado de mesa');
  await hoja.getByRole('button', { name: 'Más opciones de Tres en raya' }).click();
  await hoja.getByRole('button', { name: 'Borrar' }).click();
  await expect(hoja.getByRole('button', { name: /Seguro/ })).toBeVisible();
  expect(s.hechos.some((h) => h.startsWith('DELETE'))).toBe(false);
  await hoja.getByRole('button', { name: /Seguro/ }).click();
  await expect(hoja.locator('.bolsillo-una')).toHaveCount(4);
  expect(s.hechos.at(-1)).toBe('DELETE tres');
  await hoja.locator('.bolsillo-abre').first().click();
  await expect(hoja).toBeHidden();
  await expect(page.locator('.inv-cabeza h2')).toContainText('Cena del viernes');
  await page.getByRole('button', { name: 'Guardar en el bolsillo' }).click();
  await expect(page.getByRole('button', { name: 'Quitar de las guardadas' })).toHaveAttribute('aria-pressed', 'true');
  // por voz también
  await page.evaluate(() => window.__ente.inventosCtl.bolsilloHace({ hacer: 'ver', inventos: [] }));
  await expect(hoja.locator('.idea')).toHaveCount(5);
  await page.evaluate(() => window.__ente.inventosCtl.bolsilloHace({ hacer: 'cerrar' }));
  await expect(page.locator('#ente-invento')).toBeHidden();
  await expect(page.locator('#fichas button').first()).toContainText('Volver a Cena');
  await page.waitForTimeout(1500);
  await foto(page, '390-recogida');
  expect(errores).toEqual([]);
});

test('efectos: copiar, avisar, preguntar y no pisar a nadie', async ({ page }) => {
  const s = await simula(page);
  await entraEnte(page);
  await abre(page, 'cena');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: (t: string) => ((window as unknown as { copiado: string }).copiado = t, Promise.resolve()) } }));
  await page.getByRole('button', { name: 'Copiar lo que toca' }).click();
  await expect(page.locator('#subtitulo')).toHaveText('Copiado');
  expect(await page.evaluate(() => (window as unknown as { copiado: string }).copiado)).toBe('Cada uno pone 33,21 €');
  // si el móvil no deja, se ofrece el texto para copiarlo a mano
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('no')) } }));
  await page.getByRole('button', { name: 'Copiar lo que toca' }).click();
  await page.waitForTimeout(300);
  await foto(page, '390-no-copia');
  await page.locator('.inv-aviso button').click();
  await expect(page.locator('#ente-hoja')).toContainText('Cada uno pone');
  await page.locator('#ente-hoja .hoja-cerrar').click();

  await abre(page, 'habitos');
  await page.getByRole('button', { name: 'Avísame en un rato' }).click();
  await expect(page.locator('#subtitulo')).toContainText('Te aviso a las');
  expect(await page.evaluate(() => window.__ente.recordatorios.list.map((r) => r.texto))).toEqual(['Repasa tus hábitos']);

  await abre(page, 'quiz');
  await page.getByRole('button', { name: /Liubliana/ }).click();
  await page.waitForTimeout(500);
  await foto(page, '390-quiz-acierto');
  s.responde = [{ type: 'text', text: 'Liubliana tiene un dragón en su puente.' }];
  await page.getByRole('button', { name: 'Cuéntame más' }).click();
  await expect.poll(() => s.mensajes.at(-1)?.mensaje).toBe('[Aviso automático] La herramienta «Capitales de Europa» te pregunta: ¿Me cuentas algo de Liubliana?');
  expect(s.mensajes.at(-1)!.invento!.id).toBe('quiz');

  // si está respondiendo, lo que dice la herramienta espera a que acabe
  await expect.poll(() => page.evaluate(() => window.__ente.busy)).toBe(false);
  await abre(page, 'marcador');
  s.tarda = 1200;
  s.responde = [{ type: 'text', text: 'Empieza Ana.' }];
  await page.evaluate(() => {
    const w = window as unknown as { frases: string[] };
    w.frases = [];
    new MutationObserver(() => w.frases.push(document.getElementById('subtitulo')!.textContent!)).observe(document.getElementById('subtitulo')!, { childList: true, characterData: true, subtree: true });
    void window.__ente.talk.send('¿Quién empieza?');
  });
  await page.getByRole('button', { name: 'Ana', exact: true }).click();
  await page.getByRole('button', { name: 'Ana', exact: true }).click();
  await expect(page.locator('#subtitulo')).toHaveText('2 a 0');
  const frases = await page.evaluate(() => (window as unknown as { frases: string[] }).frases.filter((f) => f && f !== 'Déjame ver'));
  expect(frases).toEqual(['Empieza Ana.', '2 a 0']);
  // y si se toca mientras el ente anota otra cosa, valen las dos
  const estado = await inv<Estado>(page, 'i.estado');
  estado.datos.luis = 1;
  s.responde = [{ type: 'tool', name: 'usar_herramienta', input: { id: 'marcador', estado, efectos: [] } }];
  await page.evaluate(() => void window.__ente.talk.send('Punto de Luis'));
  await expect.poll(() => page.evaluate(() => window.__ente.busy)).toBe(true);
  await page.getByRole('button', { name: 'Ana', exact: true }).click();
  await expect.poll(() => inv(page, 'i.estado.datos.luis')).toBe(1);
  expect(await inv(page, 'i.estado.datos.ana')).toBe(3);
});

test('el cuerpo se mueve con los datos, sin saltos y con sus dos ojos', async ({ page }) => {
  await simula(page);
  await entraEnte(page);
  await abre(page, 'balanza');
  await page.waitForTimeout(1500);
  const din = () => page.evaluate(() => ({ ...(window.__ente.entity as unknown as { din: { ang: number; nivel: number; montones: number[] } }).din }));
  const antes = (await din()).ang;
  expect(antes).toBeGreaterThan(0.05); // pesa más la izquierda: su lado baja
  await page.locator('.inv-lista li').first().getByRole('button').click();
  await page.locator('.inv-lista li').nth(1).getByRole('button').click();
  const pasos: number[] = [];
  for (let i = 0; i < 14; i++) {
    pasos.push((await din()).ang);
    if (i === 3 || i === 8) await foto(page, `390-balanza-t${i}`);
    await page.waitForTimeout(90);
  }
  await page.waitForTimeout(1200);
  expect((await din()).ang).toBeLessThan(-0.05);
  // pasa por en medio: no salta de un lado al otro
  expect(pasos.some((a) => a < antes - 0.02 && a > -0.15)).toBe(true);

  await abre(page, 'dado');
  await page.waitForTimeout(1200);
  await foto(page, '390-dado-sin-tirar');
  await page.getByRole('button', { name: 'Tirar' }).click();
  for (const t of [1, 2, 3]) {
    await page.waitForTimeout(110);
    await foto(page, `390-dado-rueda-${t}`);
  }
  // si el servidor de gráficos no está, también hay cuerpo
  await page.goto('/?sin3d');
  await page.locator('#pin-btn').click();
  await expect.poll(() => page.evaluate(() => window.__ente.authenticated)).toBe(true);
  for (const k of ['balanza', 'cena', 'presupuesto', 'rutina']) {
    await abre(page, k);
    await page.waitForTimeout(1300);
    await foto(page, `390-2d-${k}`);
  }
});

test('con movimiento reducido y tocando con el teclado', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await simula(page);
  await entraEnte(page);
  await abre(page, 'balanza');
  await page.waitForTimeout(600);
  const ang = await page.evaluate(() => (window.__ente.entity as unknown as { din: { ang: number } }).din.ang);
  await page.locator('.inv-lista li').first().getByRole('button').click();
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => (window.__ente.entity as unknown as { din: { ang: number } }).din.ang)).not.toBe(ang);
  // con el teclado abierto (Android encoge la página) se sigue viendo lo que se escribe
  await page.getByLabel('Razón').click();
  await page.setViewportSize({ width: 390, height: 480 });
  await page.waitForTimeout(700);
  await foto(page, '390-teclado');
  await expect(page.getByLabel('Razón')).toBeInViewport({ ratio: 0.9 });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  expect(await revisa(page)).toEqual([]);
});

test('con el servidor de verdad: se pide hablando, se toca, se maneja por voz y sigue en el bolsillo', async ({ page, context }) => {
  test.setTimeout(150_000);
  // Claude y el servidor son los de verdad; solo el taller es un doble, para no gastar
  const { base, parar } = await servidor(TEST_PORT + 4, await bdVacia(`ente_prueba_${TEST_PORT + 4}`), { TALLER_DOBLE: 'tests/taller-doble.mjs' });
  try {
    const errores = watchErrors(page);
    await page.route('**/api/tts', (r) => r.fulfill({ status: 200, contentType: 'audio/pcm', body: Buffer.alloc(9600) }));
    const ana = await persona('Ana', base);
    await context.addCookies(ana.cookie.split('; ').map((c) => ({ name: c.split('=')[0], value: c.slice(c.indexOf('=') + 1), url: base })));
    await page.goto(base);
    await page.locator('#pin-btn').click();
    await expect.poll(() => page.evaluate(() => window.__ente.authenticated)).toBe(true);
    const di = async (t: string) => {
      await page.evaluate((x) => window.__ente.talk.send(x).then(() => undefined), t);
      console.log(`> ${t}\n  ${await page.evaluate(() => { const r = window.__ente.replies.at(-1)!; return `${r.text} ${r.error ?? ''} [${r.tools.map((x) => x.name)}]`; })}`);
    };
    await di('Hazme un marcador de ping-pong para Ana y Luis, a 11 puntos');
    await expect(page.locator('.inv-cabeza h2')).toContainText('Marcador');
    await page.getByRole('button', { name: 'Punto de Ana' }).click();
    await page.getByRole('button', { name: 'Punto de Ana' }).click();
    await di('Punto de Luis');
    expect(await inv(page, 'i.estado.datos')).toMatchObject({ ana: 2, luis: 1 });
    await page.waitForTimeout(1200);
    await foto(page, '390-real');
    await page.reload();
    await page.locator('#pin-btn').click();
    await expect.poll(() => inv(page, 'i.estado?.datos.luis')).toBe(1);
    await page.getByRole('button', { name: 'Cerrar la herramienta' }).click();
    await page.getByRole('button', { name: 'Herramientas' }).first().click();
    await page.locator('.bolsillo-abre').first().click();
    await expect(page.locator('.inv-cabeza h2')).toContainText('Marcador');
    expect(await inv(page, 'i.estado.datos')).toMatchObject({ ana: 2, luis: 1 });
    expect(errores).toEqual([]);
  } finally {
    parar();
  }
});
