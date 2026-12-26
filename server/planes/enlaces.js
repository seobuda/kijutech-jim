// Qué dato de cada herramienta del almacén es cada dato común de un plan. Vale para todos los planes; si en uno significa
// otra cosa, su tipo lo dice en `une`. Lo comprueba `node scripts/inventos/planes.mjs`.
//
// `clave` puede llevar varias, de más a menos: «vuelta|fecha» es la vuelta si el plan tiene vuelta, y si no, su fecha.
//   lleno: esa herramienta no funciona sin ese dato; no se le quita · avisa: mientras no se sepa, en la portada se dice
//   campo: la columna que lleva el nombre (sin ella, la lista es de textos sueltos)
//   nueva: con qué empieza quien llega · pierde: columnas que no cuentan como apuntado (dónde se sienta)
//   ref: dónde más sale ese nombre; con ata, quien salga ahí no se quita (ha pagado algo)
//   quieto: mientras haya algo en ese dato, no se le toca la gente · conserva: sin nada común, se quedan los que trae
//   entra: false si aquí no se apunta lo que se apunta en otra (falta saber algo: quién lo paga)
const ref = (lista, campo, ata = false) => ({ lista, campo, ata });
const texto = (dato, clave = dato) => ({ dato, clave, clase: 'texto' });
const numero = (dato, clave = dato, mas) => ({ dato, clave, clase: 'numero', ...mas });
const fecha = (dato, clave = dato, mas) => ({ dato, clave, clase: 'fecha', ...mas });
const nombres = (dato, campo, clave = 'gente', mas) => ({ dato, clave, clase: 'nombres', ...(campo && { campo }), ...mas });
const menciona = (clave, ...refs) => ({ dato: refs[0].lista, clave, clase: 'menciona', ref: refs });
const gastos = (mas) => ({ dato: 'gastos', clave: 'gastos', clase: 'filas', campos: ['que', 'euros'], ...mas });

export const ENLACES = {
  // viajes
  gastos_viaje: { une: [nombres('gente', 'nombre', 'gente', { ref: [ref('gastos', 'paga', true)] }), gastos({ entra: false })], tras: 'cuentas' },
  presupuesto_viaje: { une: [texto('destino'), numero('personas'), numero('tope', 'presupuesto'), numero('dias'), gastos({ nueva: { tipo: 'Otros' } })] },
  itinerario: { une: [texto('destino'), numero('dias'), fecha('salida', 'salida|fecha')] },
  maleta: { une: [texto('destino'), numero('dias')] },
  cuenta_atras_vacaciones: { une: [fecha('salida'), fecha('vuelta'), texto('destino')] },
  documentos_viaje: { une: [fecha('viaje', 'vuelta')] },
  reparto_habitaciones: { une: [nombres('gente', 'nombre', 'gente', { pierde: ['donde'] })] },
  gasolina_viaje: { une: [numero('personas')] },
  bote_comun: { une: [nombres('gente', 'nombre')] },
  camino_santiago: { une: [fecha('salida')] },
  // celebraciones
  presupuesto_boda: { une: [numero('tope', 'presupuesto'), numero('invitados')] },
  invitados: { une: [nombres('invitados', 'nombre', 'lista', { nueva: { cuantos: 1, estado: 'Sin contestar' } })] },
  mesas_banquete: { une: [nombres('gente', 'nombre', 'lista', { pierde: ['mesa'] })] },
  preparar_ceremonia: { une: [fecha('dia_grande', 'fecha')] },
  tareas_fiesta: { une: [fecha('dia_fiesta', 'fecha')] },
  comida_por_invitado: { une: [numero('adultos', 'adultos|personas|invitados'), numero('ninos')] },
  quien_trae_que: { une: [menciona('lista|gente', ref('cosas', 'quien'))] },
  colecta_regalo: { une: [nombres('gente', 'nombre')] },
  amigo_invisible: { une: [nombres('gente', 'nombre', 'gente', { quieto: 'orden', ref: [ref('vetos', 'a'), ref('vetos', 'b')] })] },
  sorteo_regalos: { une: [nombres('gente', 'nombre', 'gente|lista', { ref: [ref('premios', 'gana', true)] })] },
  comidas_navidad: { une: [menciona('gente', ref('platos', 'quien'))] },
  menus_cena: { une: [nombres('gente', 'nombre', 'gente|lista')] },
  regalos_pendientes: { une: [numero('tope', 'presupuesto')] },
  // casa
  mudanza_cajas: { une: [fecha('fecha_', 'fecha')] },
  presupuesto_partidas: { une: [numero('tope', 'presupuesto')] },
  piso_compartido: { une: [nombres('gente', 'nombre')] },
  turnos_casa: { une: [nombres('personas')] },
  reparto_tareas_justo: { une: [nombres('gente', 'nombre', 'gente', { ref: [ref('tareas', 'de')] })] },
  comparar_opciones: { une: [nombres('opciones', 'nombre', 'opciones', { conserva: true, ref: [ref('notas', 'opcion', true)] })] },
  sitios_por_visitar: { une: [nombres('sitios', 'nombre', 'opciones|sitios', { nueva: { tipo: 'Ver' } })] },
  alquilar_o_comprar: { une: [numero('precio'), numero('entrada'), numero('interes'), numero('plazo')] },
  cuota_prestamo: { une: [numero('capital'), numero('interes'), numero('anos', 'plazo')] },
  // tiempo, estudio y salud
  cuenta_atras_fecha: { une: [fecha('fecha', 'fecha|salida')] },
  plan_temario: { une: [fecha('examen', 'fecha', { lleno: true, avisa: true })] },
  pomodoro_estudio: { une: [nombres('asignaturas', 'nombre', 'asignaturas', { conserva: true })] },
  ahorro_meta: { une: [numero('meta', 'meta|presupuesto'), fecha('limite', 'fecha|salida')] },
  diario_bebe: { une: [texto('nombre', 'bebe')] },
  crecimiento_ninos: { une: [texto('nombre', 'bebe')] },
  mascota: { une: [texto('nombre_mascota', 'mascota')] },
  racion_pienso: { une: [texto('nombre_', 'mascota')] },
  tallas_familia: { une: [nombres('gente', 'nombre')] },
  // trabajo
  alta_cliente: { une: [texto('cliente')] },
  informe_mensual: { une: [texto('cliente')] },
  lanzar_campana: { une: [texto('campana', 'campana|cliente')] },
  enlaces_utm: { une: [texto('campana')] },
  presupuesto_cliente: { une: [texto('cliente')] },
  objetivo_leads: { une: [numero('meta', 'leads'), fecha('fin', 'vuelta|fecha', { lleno: true }), nombres('canales', 'nombre', 'canales', { conserva: true })] },
  ritmo_gasto: { une: [numero('presupuesto'), fecha('desde', 'salida', { lleno: true }), fecha('hasta', 'vuelta', { lleno: true })] },
  reparto_presupuesto: { une: [numero('total', 'presupuesto'), numero('dias'), nombres('canales', 'nombre', 'canales', { conserva: true, reparte: 'parte' })] },
  matriz_responsables: { une: [nombres('gente', 'nombre', 'gente', { ref: ['hace', 'decide', 'consulta', 'avisa'].map((c) => ref('tareas', c, true)) })] },
  tablero_tareas: { une: [menciona('gente', ref('tareas', 'quien'))] },
  pasar_lista: { une: [nombres('gente', 'nombre', 'gente', { ref: [ref('venidas', 'quien', true)] })] },
  coste_reunion: { une: [numero('personas')] },
  // juegos
  marcador_varios: { une: [nombres('jugadores', 'nombre', 'gente')] },
  liguilla: { une: [nombres('equipos', 'nombre', 'gente', { quieto: 'resultados' })] },
  cuadro_torneo: { une: [nombres('gente', 'nombre', 'gente', { quieto: 'ganados' })] },
  equipos_azar: { une: [nombres('gente', 'nombre', 'gente', { quieto: 'reparto' })] },
};

/** Los enlaces de una herramienta (por la del almacén de la que salió) en un plan que tiene esas claves. */
export function enlacesDe(origen, claves, une = {}) {
  return (ENLACES[origen]?.une ?? []).flatMap((l) => {
    const clave = Object.hasOwn(une, l.dato) ? une[l.dato] : l.clave;
    if (!clave) return [];
    const cs = clave.split('|');
    return [{ ...l, clave: cs.find((c) => claves.includes(c)) ?? cs[0] }];
  });
}
/** La acción que vuelve a echar las cuentas de una herramienta cuando algo cambia desde fuera. */
export const trasDe = (origen) => ENLACES[origen]?.tras ?? '';

// Los datos comunes, tal como se le enseñan a la persona. Un tipo de plan puede cambiarles el nombre.
export const CLAVES = {
  destino: { etiqueta: 'A dónde', clase: 'texto', pregunta: '¿A dónde?' },
  cliente: { etiqueta: 'Cliente', clase: 'texto', pregunta: '¿Para qué cliente?' },
  campana: { etiqueta: 'Campaña', clase: 'texto', pregunta: '¿Cómo se llama la campaña?' },
  bebe: { etiqueta: 'El bebé', clase: 'texto', pregunta: '¿Cómo se llama?' },
  mascota: { etiqueta: 'Cómo se llama', clase: 'texto', pregunta: '¿Cómo se llama?' },
  salida: { etiqueta: 'Salida', clase: 'fecha', pregunta: '¿Qué día salís?' },
  vuelta: { etiqueta: 'Vuelta', clase: 'fecha', pregunta: '¿Qué día volvéis?' },
  dias: { etiqueta: 'Días', clase: 'numero', pregunta: '¿Cuántos días?' },
  fecha: { etiqueta: 'Fecha', clase: 'fecha', pregunta: '¿Qué día es?' },
  personas: { etiqueta: 'Cuántos sois', clase: 'numero', pregunta: '¿Cuántos sois?' },
  gente: { etiqueta: 'Quiénes', clase: 'nombres', pregunta: '¿Quiénes sois?' },
  adultos: { etiqueta: 'Adultos', clase: 'numero', pregunta: '¿Cuántos adultos?' },
  ninos: { etiqueta: 'Niños', clase: 'numero', pregunta: '¿Cuántos niños?' },
  invitados: { etiqueta: 'Invitados', clase: 'numero', pregunta: '¿Cuántos invitados?' },
  lista: { etiqueta: 'Lista de invitados', clase: 'nombres', pregunta: '¿A quiénes invitas?' },
  presupuesto: { etiqueta: 'Presupuesto', clase: 'numero', euros: true, pregunta: '¿Cuánto te quieres gastar?' },
  meta: { etiqueta: 'Meta', clase: 'numero', euros: true, pregunta: '¿Cuánto quieres juntar?' },
  precio: { etiqueta: 'Precio', clase: 'numero', euros: true, pregunta: '¿Qué precio tiene?' },
  entrada: { etiqueta: 'Entrada', clase: 'numero', euros: true, pregunta: '¿Cuánto das de entrada?' },
  capital: { etiqueta: 'Lo que pides al banco', clase: 'numero', euros: true, pregunta: '¿Cuánto pides al banco?' },
  interes: { etiqueta: 'Interés (%)', clase: 'numero', pregunta: '¿A qué interés?' },
  plazo: { etiqueta: 'Años', clase: 'numero', pregunta: '¿A cuántos años?' },
  leads: { etiqueta: 'Leads', clase: 'numero', pregunta: '¿Cuántos leads quieres?' },
  opciones: { etiqueta: 'Opciones', clase: 'nombres', pregunta: '¿Cuáles tienes vistas?' },
  sitios: { etiqueta: 'Sitios', clase: 'nombres', pregunta: '¿Qué sitios quieres ver?' },
  asignaturas: { etiqueta: 'Asignaturas', clase: 'nombres', pregunta: '¿Qué asignaturas son?' },
  canales: { etiqueta: 'Canales', clase: 'nombres', pregunta: '¿En qué canales?' },
};
