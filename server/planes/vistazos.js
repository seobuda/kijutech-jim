// Lo importante de cada herramienta en una línea, para la portada de un plan. Son fórmulas de la propia herramienta; si no
// tiene la suya aquí, o se la han cambiado y ya no sale, se lee de su cuerpo.
// [texto, parte hecha de 0 a 1 (opcional)]
import { ejecuta, vista } from '../../shared/inventos/motor.js';

const hechas = (lista, campo = 'hecho', nada = "'Nada apuntado'") => [
  `cuenta(${lista}) == 0 ? ${nada} : cuenta(${lista}, ${campo}) == cuenta(${lista}) ? 'Todo hecho' : cuenta(${lista}, no ${campo}) == 1 ? 'Queda 1 por hacer' : 'Quedan ' + cuenta(${lista}, no ${campo}) + ' por hacer'`,
  `cuenta(${lista}) == 0 ? 0 : cuenta(${lista}, ${campo}) / cuenta(${lista})`,
];
const lista = (dato, una, varias, nada) => [`cuenta(${dato}) == 0 ? '${nada}' : cuenta(${dato}) == 1 ? '1 ${una}' : cuenta(${dato}) + ' ${varias}'`];
const dias = (n) => `(${n} == 0 ? 'hoy' : ${n} == 1 ? 'mañana' : 'en ' + ${n} + ' días')`;

export const VISTAZOS = {
  gastos_viaje: ["cuenta(gastos) == 0 ? 'Nadie ha pagado nada' : cuenta(pagos) == 0 ? euros(total) + ', en paz' : euros(total) + '. ' + pagos[0].de + ' debe ' + euros(pagos[0].cuanto)"],
  presupuesto_viaje: ["tope == 0 ? (gastado == 0 ? 'Sin tope puesto' : euros(gastado) + ' gastados') : queda < 0 ? 'Te has pasado ' + euros(-queda) : 'Quedan ' + euros(queda)", 'tope > 0 ? gastado / tope : 0'],
  itinerario: ["cuenta(planes) == 0 ? (dias == 1 ? '1 día por llenar' : dias + ' días por llenar') : cuenta(planes) == 1 ? '1 cosa pensada' : cuenta(planes) + ' cosas pensadas'"],
  maleta: ["dentro == 0 ? 'Todo por meter' : dentro == total ? 'Lista' : 'Faltan ' + (total - dentro) + ' cosas'", 'total > 0 ? dentro / total : 0'],
  cuenta_atras_vacaciones: ["salida == '' ? 'Sin fecha' : faltan > 1 ? 'Faltan ' + faltan + ' días' : faltan == 1 ? 'Mañana' : faltan == 0 ? 'Es hoy' : de_viaje ? 'Estás de viaje' : 'Ya pasó'"],
  reservas_viaje: [`cuenta(reservas) == 0 ? 'Ninguna apuntada' : siguiente == nada ? cuenta(reservas) + ' guardadas' : siguiente.que + ', ' + ${dias('quedan_dias')}`],
  documentos_viaje: ["cuenta(malos) > 0 ? malos[0].que + ' no te vale' : cuenta(con_fecha) == 0 ? 'Mira cuándo caducan' : 'Todo en regla'"],
  reparto_habitaciones: ["cuenta(gente) == 0 ? 'Falta la gente' : sin_sitio == 0 ? 'Todos con cama' : 'Sin cama: ' + sin_sitio", 'cuenta(gente) == 0 ? 0 : 1 - sin_sitio / cuenta(gente)'],
  lista_camping: ["faltan == 0 ? 'Todo listo' : 'Faltan ' + faltan + ' cosas'"],
  coche_a_punto: ["faltan == 0 ? 'A punto' : 'Faltan ' + faltan + ' cosas'"],
  sitios_por_visitar: ["cuenta(sitios) == 0 ? 'Ninguno apuntado' : vistos + ' de ' + cuenta(sitios) + ' vistos'", 'cuenta(sitios) == 0 ? 0 : vistos / cuenta(sitios)'],
  camino_santiago: ["salida == '' ? ruta : ruta + ', ' + fecha(salida)"],
  bote_comun: ["metido == 0 ? 'Vacío' : queda < 0 ? 'Faltan ' + euros(-queda) : 'Quedan ' + euros(queda)"],
  presupuesto_boda: ["tope == 0 ? 'Previsto: ' + euros(total) : total > tope ? 'Os pasáis ' + euros(total - tope) : 'Libre: ' + euros(tope - total)", 'tope > 0 ? total / tope : 0'],
  invitados: ["cuenta(invitados) == 0 ? 'Nadie apuntado' : dudosos == 0 ? 'Vienen ' + vienen : (vienen == 1 ? 'Viene 1, ' : 'Vienen ' + vienen + ', ') + dudosos + ' sin contestar'", 'total == 0 ? 0 : (total - dudosos) / total'],
  mesas_banquete: ["cuenta(gente) == 0 ? 'Falta la gente' : cuenta(de_pie) == 0 ? 'Todos sentados' : 'Sin mesa: ' + cuenta(de_pie)", 'cuenta(gente) == 0 ? 0 : cuenta(sentados) / cuenta(gente)'],
  preparar_ceremonia: ["hechas == total ? 'Todo hecho' : ahora == nada ? 'Quedan ' + (total - hechas) : 'Toca: ' + minusculas(trozo(ahora.que, 0, 1)) + trozo(ahora.que, 1, 60)", 'total > 0 ? hechas / total : 0'],
  horario_celebracion: ["'De ' + empieza + ' a ' + acaba"],
  canciones_fiesta: lista('canciones', 'canción', 'canciones', 'Sin canciones'),
  tareas_fiesta: ["hechas == todas_son ? 'Todo hecho' : 'Quedan ' + (todas_son - hechas) + ' cosas'", 'todas_son > 0 ? hechas / todas_son : 0'],
  comida_por_invitado: ["adultos + ninos == 0 ? '¿Cuántos sois?' : 'Para ' + (adultos + ninos) + (adultos + ninos == 1 ? ' persona' : ' personas')"],
  quien_trae_que: ["cuenta(huerfanas) == 0 ? 'Todo repartido' : 'Sin dueño: ' + cuenta(huerfanas)", 'cuenta(cosas) == 0 ? 0 : cuenta(puestas) / cuenta(cosas)'],
  colecta_regalo: ["cuenta(gente) == 0 ? 'Falta la gente' : faltan == 0 ? 'Todos han puesto' : faltan == 1 ? 'Falta 1 por poner' : 'Faltan ' + faltan + ' por poner'", 'cuenta(gente) == 0 ? 0 : pagan / cuenta(gente)'],
  amigo_invisible: ["hecho ? 'Sorteado' : n == 0 ? 'Falta la gente' : n < 3 ? 'Faltan nombres' : n + ', sin sortear'"],
  regalos_pendientes: ["cuenta(regalos) == 0 ? 'Ninguno pensado' : listos + ' de ' + cuenta(regalos) + ' comprados'", 'cuenta(regalos) == 0 ? 0 : listos / cuenta(regalos)'],
  comidas_navidad: ["cuenta(platos) == 0 ? 'Sin platos' : cuenta(platos, no hecho) == 0 ? 'Todo hecho' : cuenta(platos, no hecho) + ' platos por hacer'"],
  carta_reyes: ["cuenta(pedidos) == 0 ? 'Sin cartas' : cuenta(pedidos, comprado) + ' de ' + cuenta(pedidos) + ' comprados'", 'cuenta(pedidos) == 0 ? 0 : cuenta(pedidos, comprado) / cuenta(pedidos)'],
  loteria_navidad: ["cuenta(decimos) == 0 ? 'Sin décimos' : 'Juegas ' + euros(jugado)"],
  mudanza_cajas: ["cuenta(cajas) == 0 ? 'Ninguna caja cerrada' : cuenta(cajas) == 1 ? '1 caja cerrada' : cuenta(cajas) + ' cajas cerradas'"],
  presupuesto_partidas: ["tope == 0 ? (total == 0 ? 'Sin precios' : euros(total) + ' previstos') : total > tope ? 'Te pasas ' + euros(total - tope) : 'Libre: ' + euros(tope - total)", 'tope > 0 ? total / tope : 0'],
  primera_casa: ["cuenta(cosas, no hecho) == 0 ? 'Todo listo' : 'Faltan ' + cuenta(cosas, no hecho) + ' cosas'", 'cuenta(cosas) == 0 ? 0 : cuenta(cosas, hecho) / cuenta(cosas)'],
  telefonos_utiles: ["cuenta(mios) == 0 ? 'Apunta los tuyos' : cuenta(mios) == 1 ? '1 tuyo' : cuenta(mios) + ' tuyos'"],
  comparar_opciones: ["cuenta(notas) == 0 ? (cuenta(opciones) < 2 ? 'Faltan opciones' : 'Sin puntuar') : cuenta(ganan) > 1 ? 'Empate' : 'Gana ' + ganan[0].nombre"],
  cuota_prestamo: ["capital == 0 ? 'Falta el precio' : euros(cuota) + ' al mes'"],
  alquilar_o_comprar: ["precio == 0 o alquiler == 0 ? 'Faltan los precios' : 'Sale mejor ' + (comprar < alquilar ? 'comprar' : 'alquilar')"],
  averias_casa: ["cuenta(averias, como_va != 'Arreglado') == 0 ? 'Nada roto' : cuenta(averias, como_va != 'Arreglado') + ' por arreglar'"],
  piso_compartido: ["total == 0 ? 'Faltan los recibos' : faltan == 0 ? 'Todos han pagado' : euros(parte_de) + ' cada uno, faltan ' + faltan", 'total == 0 o cuenta(gente) == 0 ? 0 : 1 - faltan / cuenta(gente)'],
  turnos_casa: ["hay == 0 ? 'Falta la gente' : 'Esta semana, ' + faenas[0] + ': ' + personas[resto(semana_n, hay)]"],
  lista_compra: ["cuenta(cosas) == 0 ? 'Vacía' : faltan == 0 ? 'Todo comprado' : faltan == 1 ? 'Falta 1 cosa' : 'Faltan ' + faltan + ' cosas'", 'cuenta(cosas) == 0 ? 0 : cogidas / cuenta(cosas)'],
  lista_marcar: hechas('cosas'),
  lista_tareas: hechas('tareas', 'hecha', "'Nada pendiente'"),
  tareas_plazo: ["cuenta(tareas) == 0 ? 'Nada apuntado' : cuenta(pendientes) == 0 ? 'Todo hecho' : pendientes[0].tarea + (vacio(pendientes[0].plazo) ? '' : ', ' + fecha(pendientes[0].plazo))", 'cuenta(tareas) == 0 ? 0 : cuenta(hechas) / cuenta(tareas)'],
  cuenta_atras_fecha: ["vacio(fecha) ? 'Sin fecha' : dias == 0 ? 'Es hoy' : dias == 1 ? 'Mañana' : dias > 1 ? 'Faltan ' + dias + ' días' : 'Fue hace ' + lejos + (lejos == 1 ? ' día' : ' días')"],
  plan_temario: ["hechos == 0 ? 'Sin empezar' : quedan_t == 0 ? 'Temario terminado' : hechos + ' de ' + temas + ' temas'", 'temas > 0 ? hechos / temas : 0'],
  pomodoro_estudio: ["hechos == 0 ? 'Sin empezar' : hechos == 1 ? '1 rato hecho' : hechos + ' ratos hechos'"],
  tarjetas_memoria: lista('tarjetas', 'tarjeta', 'tarjetas', 'Sin tarjetas'),
  simulacro_examen: ["preguntas + ' preguntas en ' + minutos + ' minutos'"],
  calendario_examenes: [`no hay ? 'Ninguno a la vista' : vienen[0].que + ', ' + ${dias('faltan')}`],
  trabajos_entregar: ["cuenta(trabajos, va < 100) == 0 ? 'Nada pendiente' : cuenta(trabajos, va < 100) == 1 ? '1 pendiente' : cuenta(trabajos, va < 100) + ' pendientes'"],
  horario_clases: ["cuenta(clases) == 0 ? 'Sin clases puestas' : ahora != nada ? 'Ahora, ' + ahora.que : luego != nada ? luego.que + ' a las ' + luego.empieza : cuenta(clases) + ' clases a la semana'"],
  nota_media: ["cuenta(notas) == 0 ? 'Sin notas' : cuenta(notas) == 1 ? '1 nota puesta' : cuenta(notas) + ' notas puestas'"],
  mochila_cole: ["lista_ya ? 'Lista' : 'Faltan ' + (cuenta(tocan) - dentro) + ' cosas'", 'cuenta(tocan) == 0 ? 0 : dentro / cuenta(tocan)'],
  menu_cole: ["cuenta(dias, comida != '') == 0 ? 'Sin menú puesto' : cuenta(dias, comida != '') + ' días puestos'"],
  tallas_familia: ["cuenta(gente) == 0 ? 'Sin tallas' : cuenta(gente, pie != '' o arriba != '' o abajo != '') + ' de ' + cuenta(gente) + ' puestas'"],
  citas_medicas: [`no hay ? 'Ninguna a la vista' : proximas[0].que + ', ' + ${dias('dias')}`],
  vacunas_puestas: ["cuenta(vacunas) == 0 ? 'Ninguna apuntada' : cuenta(esperan) > 0 ? esperan[0].vacuna + ', ' + fecha(esperan[0].siguiente) : cuenta(vacunas) + ' puestas'"],
  crecimiento_ninos: ["hay ? num(ultima.altura) + ' cm' : 'Sin medidas'"],
  preguntas_al_medico: ["cuenta(dudas) == 0 ? 'Sin preguntas' : cuenta(dudas, no hecha) == 0 ? 'Todas hechas' : cuenta(dudas, no hecha) + ' por preguntar'"],
  diario_bebe: ["cuenta(tomas) == 0 ? 'Sin tomas apuntadas' : 'Última toma hace ' + (hace < 60 ? hace + ' min' : suelo(hace / 60) + ' h')"],
  contracciones: lista('apuntes', 'apuntada', 'apuntadas', 'Para cuando toque'),
  mi_peso: ["hay ? num(ahora_peso) + ' kg' : 'Sin apuntar'"],
  agua_diaria: ["hoy_van + ' de ' + meta + ' vasos hoy'", 'meta > 0 ? hoy_van / meta : 0'],
  diario_entrenos: ["dias_ + ' de ' + meta + ' días esta semana'", 'meta > 0 ? dias_ / meta : 0'],
  rutina_fuerza: ["'Día ' + dia + ': ' + series_hechas + ' de ' + series_total + ' series'", 'series_total > 0 ? series_hechas / series_total : 0'],
  habitos_semana: ["previstas == 0 ? 'Sin hábitos' : cumplidas + ' de ' + previstas + ' esta semana'", 'previstas > 0 ? cumplidas / previstas : 0'],
  menu_semanal: ["puestas == 0 ? 'Sin planear' : puestas + ' comidas puestas'", 'puestas / 14'],
  ahorro_meta: ["meta == 0 ? '¿Cuánto quieres juntar?' : listo ? 'Conseguido' : euros(ahorrado) + ' de ' + euros(meta)", 'meta > 0 ? ahorrado / meta : 0'],
  presupuesto_mes: ["previsto == 0 ? 'Sin topes puestos' : queda < 0 ? 'Te pasas ' + euros(-queda) : 'Quedan ' + euros(queda)", 'previsto > 0 ? gastado / previsto : 0'],
  gastos_categorias: ["total == 0 ? 'Nada este mes' : euros(total) + ' este mes'"],
  suscripciones: ["cuenta(cuotas) == 0 ? 'Ninguna apuntada' : euros(al_ano / 12) + ' al mes'"],
  lista_caprichos: ["'Para pensarlo unos días'"],
  lanzar_campana: ["hechos == cuenta(puntos) ? 'Todo revisado' : faltan_claves > 0 ? 'Importantes sin mirar: ' + faltan_claves : 'Faltan ' + (cuenta(puntos) - hechos)", 'cuenta(puntos) == 0 ? 0 : hechos / cuenta(puntos)'],
  reparto_presupuesto: ["total == 0 ? 'Sin presupuesto' : euros(total) + ' en ' + cuenta(canales) + ' canales'"],
  ritmo_gasto: ["presupuesto == 0 ? 'Sin presupuesto' : euros(gastado) + ' de ' + euros(presupuesto)", 'presupuesto > 0 ? gastado / presupuesto : 0'],
  objetivo_leads: ["meta == 0 ? (llevo == 0 ? 'Sin objetivo puesto' : llevo + ' leads') : llevo + ' de ' + meta", 'meta > 0 ? llevo / meta : 0'],
  textos_anuncios: lista('textos', 'texto', 'textos', 'Sin textos'),
  enlaces_utm: lista('guardados', 'enlace', 'enlaces', 'Sin enlaces'),
  calendario_editorial: ["cuenta(posts) == 0 ? 'Nada previsto' : tarde > 0 ? tarde + ' con retraso' : cuenta(posts, no hecho) + ' por publicar'"],
  informe_mensual: ["con_datos == 0 ? 'Sin datos' : mejoran + ' de ' + con_datos + ' mejoran'"],
  alta_cliente: ["acabado ? 'Todo hecho' : hechos + ' de ' + cuenta(pasos) + ' pasos'", 'cuenta(pasos) == 0 ? 0 : hechos / cuenta(pasos)'],
  tablero_tareas: ["cuenta(tareas) == 0 ? 'Sin tareas' : cuenta(tareas, estado == 'Hecho') + ' de ' + cuenta(tareas) + ' hechas'", "cuenta(tareas) == 0 ? 0 : cuenta(tareas, estado == 'Hecho') / cuenta(tareas)"],
  plazos_entregas: [`cuenta(vivas) == 0 ? 'Al día' : vivas[0].que + ', ' + (faltan < 0 ? 'con retraso' : ${dias('faltan')})`],
  matriz_responsables: ["cuenta(tareas) == 0 ? 'Sin tareas' : cuenta(tareas) == 1 ? '1 tarea repartida' : cuenta(tareas) + ' tareas repartidas'"],
  matriz_riesgos: lista('riesgos', 'riesgo', 'riesgos', 'Ninguno apuntado'),
  acta_acuerdos: ["cuenta(acuerdos) == 0 ? 'Sin acuerdos' : cuenta(acuerdos, no hecho) + ' acuerdos por cumplir'"],
  checklist_entrega: ["cuenta(cosas, no hecho) == 0 ? 'Todo revisado' : 'Quedan ' + cuenta(cosas, no hecho) + ' por revisar'", 'cuenta(cosas) == 0 ? 0 : cuenta(cosas, hecho) / cuenta(cosas)'],
  reunion_orden_dia: ["cuenta(puntos) + ' partes, ' + suma(puntos, minutos) + ' minutos'"],
  seguimiento_propuestas: ["cuenta(propuestas, estado == 'Esperando') == 0 ? 'Ninguna esperando' : cuenta(propuestas, estado == 'Esperando') + ' esperando'"],
  facturas_cobros: ["cuenta(facturas, no cobrada) == 0 ? 'Nada por cobrar' : 'Por cobrar: ' + euros(suma(filtra(facturas, no cobrada), importe))"],
  facturas_vencen: ["cuenta(pagos, no pagado) == 0 ? 'Nada pendiente' : 'Por pagar: ' + euros(suma(filtra(pagos, no pagado), euros))"],
  precio_hora_autonomo: ["limpio == 0 ? '¿Cuánto quieres ganar?' : 'Para ganar ' + euros(limpio) + ' al mes'"],
  factura_autonomo: ["'Con su IVA y su IRPF'"],
  mascota: ["cuenta(filtra(citas, fecha >= hoy())) == 0 ? 'Sin citas' : ordena(filtra(citas, fecha >= hoy()), fecha)[0].cita + ', ' + fecha(ordena(filtra(citas, fecha >= hoy()), fecha)[0].fecha)"],
  racion_pienso: ["'Los gramos de cada toma'"],
  recordatorios_repetidos: ["cuenta(cosas) == 0 ? 'Nada apuntado' : tocan == 0 ? 'Al día' : tocan == 1 ? 'Toca 1' : 'Tocan ' + tocan"],
  cuadro_torneo: ["cuenta(gente) == 0 ? 'Falta la gente' : campeon != '' ? 'Gana ' + campeon : cuenta(ganados) == 0 ? cuenta(gente) + ', sin empezar' : cuenta(ganados) + ' partidos jugados'"],
  liguilla: ["cuenta(equipos) == 0 ? 'Falta la gente' : cuenta(resultados) == 0 ? cuenta(equipos) + ', sin empezar' : cuenta(resultados) + ' partidos jugados'"],
  wifi_visitas: ["'Para las visitas'"],
  notas_rapidas: lista('notas', 'nota', 'notas', 'Sin notas'),
};

const corta = (t, n) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
const formula = (inv, estado, f, op) => {
  const r = ejecuta(inv, estado, [{ pon: 'v_', valor: f }], op);
  return r.ok ? r.estado.datos.v_ : undefined;
};
/** { texto, parte } de una herramienta. `parte`, de 0 a 1, o null si no va de completar algo. */
export function vistazo(origen, inv, estado, op = {}) {
  const [f, p] = VISTAZOS[origen] ?? [];
  const texto = f && formula(inv, estado, f, op);
  if (typeof texto === 'string' && texto.trim()) {
    const parte = p === undefined ? null : Number(formula(inv, estado, p, op));
    return { texto: corta(texto.replace(/\s+/g, ' ').trim(), 60), parte: Number.isFinite(parte) && parte !== null ? Math.min(1, Math.max(0, Math.round(parte * 100) / 100)) : null };
  }
  const c = vista(inv, estado, op).cuerpo;
  return { texto: corta(('texto' in c && c.texto) || inv.resumen, 60), parte: c.forma === 'medidor' ? Math.min(1, Math.max(0, Number(c.parte) || 0)) : null };
}
