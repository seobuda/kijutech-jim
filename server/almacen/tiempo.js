// Tiempo, tareas y organización. Cómo se escribe una herramienta: docs/inventos/almacen.md

// Atajos para no repetir lo mismo en cada pantalla.
const boton = (texto, haz, mas) => ({ tipo: 'boton', texto, haz, ...mas });
const cifra = (etiqueta, valor, mas) => ({ tipo: 'cifra', etiqueta, valor, ...mas });
const fila = (...piezas) => ({ tipo: 'fila', piezas });
const grupo = (titulo, ...piezas) => ({ tipo: 'grupo', titulo, piezas });
const pestanas = (o) => ({ tipo: 'pestanas', pestanas: Object.entries(o).map(([titulo, piezas]) => ({ titulo, piezas })) });
const contador = (dato, etiqueta, min, max, mas) => ({ tipo: 'contador', dato, etiqueta, min, max, ...mas });
/** Empezar o pausa, según esté el crono. */
const marcha = (crono, ...mas) => fila(
  boton('Empezar', [{ crono, orden: 'empieza' }], { estilo: 'principal', si: `no en_marcha(${crono})` }),
  boton('Pausa', [{ crono, orden: 'para' }], { si: `en_marcha(${crono})` }),
  ...mas,
);
/** La próxima vez que toca una fecha: si se repite cada año, el aniversario que viene. */
const VEZ = 'suma_meses(fecha, 12 * (ano(hoy()) - ano(fecha)))';
const PROXIMA = `(cada_ano y fecha < hoy() ? (${VEZ} >= hoy() ? ${VEZ} : suma_meses(fecha, 12 * (ano(hoy()) - ano(fecha) + 1))) : fecha)`;

/** El lunes de una semana: 0 es esta, 1 la que viene, -1 la pasada. */
const DIAS = "['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']";
const LETRAS = "['L', 'M', 'X', 'J', 'V', 'S', 'D']";
const lunes = (semana = '0') => `suma_dias(hoy(), 7 * (${semana}) - posicion(${DIAS}, fila == dia_semana(hoy())))`;
/** Minutos dichos en horas: «1 h 20 min». */
const enHoras = (m) => `(redondea(${m}) >= 60 ? suelo(redondea(${m}) / 60) + ' h' : '') + (redondea(${m}) >= 60 y resto(redondea(${m}), 60) > 0 ? ' ' : '') + (redondea(${m}) < 60 o resto(redondea(${m}), 60) > 0 ? resto(redondea(${m}), 60) + ' min' : '')`;
/** «hoy», «mañana», «en 3 días» o «hace 2 días». */
const cuandoEs = (f) => `(dias_entre(hoy(), ${f}) == 0 ? 'Hoy' : dias_entre(hoy(), ${f}) == 1 ? 'Mañana' : dias_entre(hoy(), ${f}) == -1 ? 'Ayer' : dias_entre(hoy(), ${f}) > 0 ? 'En ' + dias_entre(hoy(), ${f}) + ' días' : 'Hace ' + -dias_entre(hoy(), ${f}) + ' días')`;
/** Horas de diferencia de una ciudad del reloj mundial con la hora de aquí. */
const DIF = "(utc + (verano == 'como aquí' ? verano_aqui : verano == 'como EE. UU.' ? verano_eeuu : 0) - aqui)";

export const titulo = 'Tiempo y tareas';
export const icono = '⏰';
export default [
  {
    id: 'temporizador',
    pide: ['Ponme un temporizador de diez minutos', 'Avísame cuando pasen 20 minutos', 'Cuenta atrás de 3 minutos para el té', 'Quiero una alarma para dentro de un cuarto de hora', 'Un reloj de cocina', 'Minutero', 'Cronometra cinco minutos y pita al acabar', 'Temporizador de la lavadora que además cuente las que llevo', 'Recuérdame en 30 minutos que saque la basura'],
    para: 'Un solo temporizador de minutos y segundos que suena al acabar y, si se quiere, cuenta las veces que se ha hecho. No es para varios pasos seguidos ni para medir cuánto tarda algo.',
    ajusta: { minutos: 'minutos', segundos: 'segundos sueltos, además de los minutos', motivo: 'para qué es: «el té»', contar: 'true si quiere que cuente cuántas veces lo hace: tés, lavadoras' },
    invento: {
      nombre: 'Temporizador', icono: '⏲️', resumen: 'Cuenta atrás que suena al acabar',
      datos: { minutos: 5, segundos: 0, motivo: '', contar: false, veces: [] },
      cronos: { cuenta_atras: { segundos: 'minutos * 60 + segundos', al_terminar: [{ si: 'contar', haz: [{ anade: 'veces', valor: 'hoy()' }] }, { suena: 'fanfarria' }, { vibra: true }, { di: "¡Tiempo!{motivo != '' ? ' Ya está: ' + motivo + '.' : ''}" }] } },
      acciones: {
        empezar: [{ crono: 'cuenta_atras', orden: 'empieza' }], pausa: [{ crono: 'cuenta_atras', orden: 'para' }],
        de_cero: [{ crono: 'cuenta_atras', orden: 'reinicia' }],
        elegido: [{ vacia: 'segundos' }, { haz: 'de_cero' }],
      },
      cuerpo: { forma: 'reloj', crono: 'cuenta_atras' },
      pantalla: [
        { tipo: 'crono', crono: 'cuenta_atras', etiqueta: '{motivo}', botones: false },
        marcha('cuenta_atras', boton('De cero', 'de_cero', { estilo: 'suave' })),
        { ...fila(cifra('Hoy llevas', 'cuenta(veces, fila == hoy())', { tono: 'verde' }), cifra('En total', 'cuenta(veces)'), boton('Quitar una', [{ quita: 'veces', fila: '-1' }], { estilo: 'suave', activo: 'cuenta(veces) > 0' })), si: 'contar' },
        { tipo: 'opciones', dato: 'minutos', etiqueta: 'Minutos rápidos', opciones: [1, 3, 5, 10, 15, 20, 30, 45], al_cambiar: 'elegido' },
        fila(contador('minutos', 'Minutos', '0', '600', { al_cambiar: 'de_cero' }), contador('segundos', 'Segundos', '0', '59', { paso: 5, al_cambiar: 'de_cero' })),
        { tipo: 'campo', dato: 'motivo', etiqueta: 'Para qué es', pista: 'El té, la siesta…' },
        { tipo: 'interruptor', dato: 'contar', etiqueta: 'Contar las veces que lo hago' },
      ],
      como_se_usa: 'Dale a Empezar y te aviso cuando acabe.',
    },
    pruebas: [
      { con: { minutos: 3, motivo: 'el té' }, lee: ['03:00', 'el té'], pasos: [{ pulsa: 'Empezar' }, { espera: 60 }, { lee: ['02:00'] }, { pulsa: 'Pausa' }, { espera: 30 }, { lee: ['02:00'] }, { pulsa: 'Empezar' }, { espera: 121 }, { lee: ['00:00', { efecto: 'suena' }, { efecto: 'di' }] }] },
      { con: { minutos: 3, motivo: 'el té', contar: true }, lee: ['Hoy llevas: 0'], pasos: [{ pulsa: 'Empezar' }, { espera: 181 }, { lee: ['Hoy llevas: 1', 'En total: 1'] }, { pulsa: 'De cero' }, { pulsa: 'Empezar' }, { espera: 181 }, { lee: ['Hoy llevas: 2'] }, { pulsa: 'Quitar una' }, { lee: ['En total: 1'] }] },
      { con: { minutos: 1, segundos: 30 }, lee: ['01:30', { no: 'Hoy llevas' }], pasos: [{ pon: 'Minutos rápidos', valor: 10 }, { lee: ['10:00'] }] },
    ],
  },
  {
    id: 'cronometro',
    pide: ['Un cronómetro', 'Cuánto tardo en hacer algo', 'Pon a correr el crono', 'Mide el tiempo que tardo en recoger la casa', 'Cronometra cuánto dura esto', 'Un cronómetro normal, de los que cuentan hacia arriba', 'Cronometrar el camino al trabajo'],
    para: 'Medir hacia arriba cuánto se tarda en cualquier cosa del día a día, con parciales si se quiere. No es una cuenta atrás (temporizador). Para deporte, con metros por vuelta y velocidad, cronometro_vueltas.',
    ajusta: { motivo: 'qué se mide: «recoger la casa»' },
    invento: {
      nombre: 'Cronómetro', icono: '⏱️', resumen: 'Mide cuánto tardas en algo',
      datos: { vueltas: [], motivo: '' },
      calculos: { mejor: 'min(vueltas, parcial)', peor: 'max(vueltas, parcial)', ultima: 'cuenta(vueltas) > 0 ? vueltas[-1].total : 0' },
      cronos: { tiempo: {} },
      acciones: {
        empezar: [{ crono: 'tiempo', orden: 'empieza' }], parar: [{ crono: 'tiempo', orden: 'para' }],
        vuelta: [{ si: 'lleva(tiempo) > ultima', haz: [{ anade: 'vueltas', fila: { numero_vuelta: 'cuenta(vueltas) + 1', parcial: 'lleva(tiempo) - ultima', total: 'lleva(tiempo)' } }, { suena: 'toque' }] }],
        de_cero: [{ crono: 'tiempo', orden: 'reinicia' }, { vacia: 'vueltas' }],
      },
      cuerpo: { forma: 'reloj', crono: 'tiempo' },
      pantalla: [
        { tipo: 'crono', crono: 'tiempo', etiqueta: "{motivo}{motivo != '' y cuenta(vueltas) > 0 ? ' · ' : ''}{cuenta(vueltas) > 0 ? 'Vuelta ' + (cuenta(vueltas) + 1) : ''}", botones: false },
        fila(
          boton('Empezar', 'empezar', { estilo: 'principal', si: 'no en_marcha(tiempo)' }), boton('Vuelta', 'vuelta', { estilo: 'principal', si: 'en_marcha(tiempo)' }),
          boton('Parar', 'parar', { si: 'en_marcha(tiempo)' }), boton('De cero', 'de_cero', { estilo: 'suave', si: 'no en_marcha(tiempo)', activo: 'lleva(tiempo) > 0' }),
        ),
        { ...fila(cifra('La más rápida', "duracion(mejor) + ',' + resto(suelo(mejor * 10), 10)", { tono: 'verde' }), cifra('De media', "duracion(media(vueltas, parcial)) + ',' + resto(suelo(media(vueltas, parcial) * 10), 10)")), si: 'cuenta(vueltas) > 1' },
        { tipo: 'lista', de: 'invierte(vueltas)', texto: 'Vuelta {numero_vuelta}', detalle: 'En total, {duracion(total)}', derecha: "{duracion(parcial)},{resto(suelo(parcial * 10), 10)}", tono: "cuenta(vueltas) > 1 y parcial == mejor ? 'verde' : cuenta(vueltas) > 1 y parcial == peor ? 'coral' : 'normal'", quitar: false, vacia: 'Toca Vuelta para marcar un parcial' },
        { tipo: 'campo', dato: 'motivo', etiqueta: 'Qué mides', pista: 'Ir al trabajo' },
      ],
      como_se_usa: 'Dale a Empezar, y a Parar cuando acabes.',
    },
    pruebas: [{
      con: { motivo: 'Recoger la casa' }, lee: ['00:00', 'Recoger la casa'],
      pasos: [{ pulsa: 'Empezar' }, { espera: 62.5 }, { pulsa: 'Vuelta' }, { lee: ['Vuelta 1', '01:02,5'] }, { espera: 58 }, { pulsa: 'Vuelta' }, { lee: ['00:58,0', '02:00', '01:00,2'] }, { pulsa: 'Parar' }, { espera: 100 }, { lee: ['02:00'] }, { pulsa: 'De cero' }, { lee: ['00:00', { no: 'Vuelta 1' }] }],
    }],
  },
  {
    id: 'pomodoro',
    pide: ['Un pomodoro', 'Trabajar 25 minutos y descansar 5', 'Quiero concentrarme por ratos con descansos', 'Técnica pomodoro para estudiar', 'Ponme bloques de 50 minutos de estudio con 10 de pausa', 'Ayúdame a no distraerme mientras trabajo', 'Sesiones de concentración'],
    para: 'Ratos de concentración seguidos de descansos, que van cambiando solos. No es para ejercicio físico ni para una sola cuenta atrás.',
    ajusta: { trabajo: 'minutos de concentración', descanso: 'minutos de descanso corto', descanso_largo: 'minutos de descanso largo', cada: 'cada cuántos ratos toca el largo', tarea: 'en qué se va a trabajar' },
    invento: {
      nombre: 'Pomodoro', icono: '🍅', resumen: 'Ratos de concentración con sus descansos',
      datos: { trabajo: 25, descanso: 5, descanso_largo: 15, cada: 4, tarea: '', hechos: 0, descansando: false },
      calculos: { toca_largo: 'hechos > 0 y resto(hechos, cada) == 0', minutos_ahora: 'descansando ? (toca_largo ? descanso_largo : descanso) : trabajo' },
      cronos: { rato: { segundos: 'minutos_ahora * 60', al_terminar: 'termina_rato' } },
      acciones: {
        empezar: [{ crono: 'rato', orden: 'empieza' }], pausa: [{ crono: 'rato', orden: 'para' }],
        termina_rato: [{ si: 'no descansando', haz: [{ pon: 'hechos', valor: 'hechos + 1' }] }, { haz: 'cambia' }],
        cambia: [
          { crono: 'rato', orden: 'reinicia' }, { pon: 'descansando', valor: 'no descansando' }, { suena: 'campana' }, { vibra: true },
          { di: "{descansando ? 'Descansa ' + minutos_ahora + ' minutos' : 'A concentrarse'}" }, { crono: 'rato', orden: 'empieza' },
        ],
        empezar_de_cero: [{ vacia: 'hechos' }, { pon: 'descansando', valor: 'falso' }, { crono: 'rato', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'reloj', crono: 'rato' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{descansando ? (toca_largo ? 'Descanso largo' : 'Descanso') : tarea != '' ? tarea : 'A concentrarse'}", tono: "descansando ? 'azul' : 'luz'" },
        { tipo: 'crono', crono: 'rato', botones: false },
        marcha('rato', boton("{descansando ? 'Volver ya' : 'Descansar ya'}", 'cambia', { estilo: 'suave' })),
        { tipo: 'progreso', valor: 'hechos > 0 y resto(hechos, cada) == 0 ? cada : resto(hechos, cada)', max: 'cada', etiqueta: "{hechos == 1 ? '1 rato hecho' : hechos + ' ratos hechos'} · cada {cada}, descanso largo" },
        grupo('Ajustes',
          { tipo: 'campo', dato: 'tarea', etiqueta: 'En qué vas a trabajar' },
          fila(contador('trabajo', 'Concentración', '1', '180', { paso: 5 }), contador('descanso', 'Descanso', '1', '60')),
          fila(contador('descanso_largo', 'Descanso largo', '1', '90', { paso: 5 }), contador('cada', 'Largo cada', '1', '12')),
          boton('Empezar de cero', 'empezar_de_cero', { estilo: 'suave' }),
        ),
      ],
      como_se_usa: 'Dale a Empezar y te aviso cuando toque descansar y cuando toque volver.',
    },
    pruebas: [
      { con: { trabajo: 50, descanso: 10, tarea: 'Mates' }, lee: ['Mates', '50:00', '0 ratos hechos'], pasos: [{ pulsa: 'Empezar' }, { espera: 3000 }, { lee: ['Descanso', '10:00', '1 rato hecho', { efecto: 'di' }] }, { espera: 600 }, { lee: ['Mates', '50:00'] }, { pulsa: 'Descansar ya' }, { lee: ['1 rato hecho', '10:00'] }] },
      { con: { trabajo: 10, cada: 1 }, pasos: [{ pulsa: 'Empezar' }, { espera: 600 }, { lee: ['Descanso largo', '15:00'] }] },
    ],
  },
  {
    id: 'rutina_pasos',
    pide: ['Rutina de la mañana con tiempos', 'Voy a hacer varios pasos seguidos, cada uno con sus minutos', 'Guíame paso a paso: ducha 10 minutos, desayuno 15 y vestirme 5', 'Rutina de noche para irme a dormir', 'Avísame cuando toque cambiar de tarea', 'Que me vaya diciendo qué toca ahora y qué viene después', 'Temporizadores encadenados'],
    para: 'Pasos seguidos, cada uno con sus minutos, que avisan al cambiar. Los pasos son los que diga la persona. No es para series iguales de ejercicio.',
    ajusta: { pasos: 'los pasos en orden, con sus minutos: [{"paso":"Ducha","minutos":10}]' },
    invento: {
      nombre: 'Rutina por pasos', icono: '🪜', resumen: 'Un paso detrás de otro, cada uno con su tiempo',
      datos: { pasos: [{ paso: 'Beber agua y estirarse', minutos: 3 }, { paso: 'Ducha', minutos: 10 }, { paso: 'Vestirse', minutos: 5 }, { paso: 'Desayunar', minutos: 15 }, { paso: 'Dientes y peinarse', minutos: 5 }, { paso: 'Preparar la bolsa', minutos: 5 }], va_por: 0 },
      calculos: { hay: 'cuenta(pasos)', acabada: 'hay > 0 y va_por >= hay', ahora_toca: "va_por < hay ? pasos[va_por].paso : ''", quedan_min: 'quedan(tiempo) / 60 + suma(trozo(pasos, va_por + 1), minutos)' },
      cronos: { tiempo: { segundos: 'va_por < hay ? pasos[va_por].minutos * 60 : 0', al_terminar: 'siguiente' } },
      acciones: {
        empezar: [{ si: 'acabada', haz: 'de_cero' }, { si: 'hay > 0', haz: [{ di: '{ahora_toca}' }] }, { crono: 'tiempo', orden: 'empieza' }],
        pausa: [{ crono: 'tiempo', orden: 'para' }],
        siguiente: [
          { crono: 'tiempo', orden: 'reinicia' }, { si: 'va_por < hay', haz: [{ pon: 'va_por', valor: 'va_por + 1' }] },
          { si: 'acabada', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Rutina terminada!' }], sino: [{ suena: 'campana' }, { vibra: true }, { di: 'Ahora, {ahora_toca}' }, { crono: 'tiempo', orden: 'empieza' }] },
        ],
        de_cero: [{ vacia: 'va_por' }, { crono: 'tiempo', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'reloj', crono: 'tiempo' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{acabada ? '¡Rutina terminada!' : hay == 0 ? 'Añade el primer paso' : ahora_toca}", tono: 'luz' },
        { tipo: 'crono', crono: 'tiempo', etiqueta: "{va_por + 1 < hay ? 'Luego, ' + minusculas(pasos[va_por + 1].paso) : 'Es el último paso'}", botones: false, si: 'hay > 0 y no acabada' },
        fila(
          boton("{va_por == 0 ? 'Empezar' : acabada ? 'Otra vez' : 'Seguir'}", 'empezar', { estilo: 'principal', si: 'no en_marcha(tiempo)', activo: 'hay > 0' }), boton('Pausa', 'pausa', { si: 'en_marcha(tiempo)' }),
          boton('Hecho, siguiente', 'siguiente', { activo: 'hay > 0 y no acabada' }),
        ),
        { tipo: 'texto', estilo: 'nota', texto: 'Si sigues ahora, acabas a las {suma_minutos(hora(), techo(quedan_min))}', si: 'hay > 0 y no acabada' },
        { tipo: 'lista', de: 'pasos', texto: '{paso}', derecha: "{indice < va_por ? 'Hecho' : num(minutos) + ' min'}", tono: "indice == va_por ? 'luz' : indice < va_por ? 'verde' : 'normal'", al_quitar: [{ quita: 'pasos', fila: 'indice' }, { haz: 'de_cero' }], vacia: 'Todavía no hay pasos' },
        { tipo: 'formulario', campos: [{ id: 'paso', etiqueta: 'Paso' }, { id: 'minutos', etiqueta: 'Minutos', tipo: 'numero', inicial: '5' }], boton: 'Añadir paso', en: 'pasos' },
        boton('Volver al principio', 'de_cero', { estilo: 'suave', activo: 'va_por > 0' }),
      ],
      como_se_usa: 'Dale a Empezar y te voy diciendo qué toca. Dime tus pasos y sus minutos si quieres otra rutina.',
    },
    pruebas: [
      { con: { pasos: [{ paso: 'Ducha', minutos: 10 }, { paso: 'Desayuno', minutos: 15 }] }, lee: ['Ducha', '10:00', 'Luego, desayuno', '12:25', { no: 'Vestirse' }], pasos: [{ pulsa: 'Empezar' }, { espera: 600 }, { lee: ['Desayuno', '15:00', 'último paso', { efecto: 'di' }] }, { pulsa: 'Hecho, siguiente' }, { lee: ['¡Rutina terminada!', { efecto: 'celebra' }] }, { pulsa: 'Otra vez' }, { lee: ['10:00', 'en marcha'] }] },
      { con: { pasos: [] }, lee: ['Añade el primer paso'], pasos: [{ envia: 'Añadir paso', valores: { paso: 'Leer', minutos: 20 } }, { lee: ['Leer', '20:00'] }] },
    ],
  },
  {
    id: 'cuenta_atras_fecha',
    pide: ['Cuántos días faltan para mi boda', 'Cuenta atrás hasta el 15 de agosto', 'Cuánto queda para las vacaciones', 'Días que faltan para Navidad', 'Quiero ver cuánto falta para que nazca el bebé', 'Los días que me quedan para el examen'],
    para: 'Cuánto falta para una sola fecha. Para varias fechas o cumpleaños hay otra.',
    ajusta: { motivo: 'para qué es la cuenta: «la boda», «Navidad»', fecha: 'el día, en AAAA-MM-DD' },
    invento: {
      nombre: 'Cuánto falta', icono: '📆', resumen: 'Los días que faltan para una fecha',
      datos: { motivo: '', fecha: '$hoy+30' },
      calculos: { dias: 'vacio(fecha) ? 0 : dias_entre(hoy(), fecha)', lejos: 'abs(dias)', cosa: "motivo == '' ? 'el ' + fecha(fecha) : motivo" },
      cuerpo: { forma: 'texto', texto: "{vacio(fecha) ? '📆' : dias == 0 ? '¡Hoy!' : lejos}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{vacio(fecha) ? 'Elige qué día es' : dias == 0 ? 'Hoy es ' + cosa : (lejos == 1 ? 'día ' : 'días ') + (dias > 0 ? 'para ' : 'desde ') + cosa}", tono: 'luz' },
        { ...fila(cifra('Semanas', "suelo(lejos / 7)", { detalle: "{resto(lejos, 7) == 0 ? 'justas' : resto(lejos, 7) == 1 ? 'y 1 día' : 'y ' + resto(lejos, 7) + ' días'}" }), cifra('Fines de semana', "suelo((dias - 1 + posicion(['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], fila == dia_semana(hoy()))) / 7)", { si: 'dias > 0', detalle: 'antes del día' })), si: 'dias != 0' },
        { tipo: 'campo', dato: 'motivo', etiqueta: 'Qué esperas', pista: 'La boda, el viaje…' },
        { tipo: 'campo', dato: 'fecha', formato: 'fecha', etiqueta: 'Qué día es' },
        { tipo: 'texto', estilo: 'nota', texto: 'Cae en {dia_semana(fecha)}', si: 'no vacio(fecha)' },
      ],
      como_se_usa: 'Dime qué día es y para qué, y te digo cuánto falta.',
    },
    pruebas: [
      { con: { motivo: 'la boda', fecha: '$hoy+45' }, lee: ['45', 'días para la boda', 'Semanas: 6', 'y 3 días'], pasos: [{ pon: 'Qué día es', valor: '' }, { lee: ['Elige qué día es', { no: '¡Hoy!' }] }] },
      { con: { motivo: 'el examen', fecha: '$hoy+1' }, lee: ['día para el examen'], pasos: [{ pon: 'Qué esperas', valor: 'la nota' }, { lee: ['día para la nota'] }] },
      { con: { motivo: 'la fiesta', fecha: '$hoy' }, lee: ['¡Hoy!', 'Hoy es la fiesta', { no: 'Semanas' }], pasos: [{ pon: 'Qué esperas', valor: 'el concierto' }, { lee: ['Hoy es el concierto'] }] },
      { con: { motivo: 'dejar de fumar', fecha: '$hoy-10' }, lee: ['10', 'días desde dejar de fumar', 'Semanas: 1', 'y 3 días', { no: 'Fines de semana' }] },
    ],
  },
  {
    id: 'fechas_importantes',
    pide: ['Apunta los cumpleaños de la familia y dime cuál es el próximo', 'Lista de cumpleaños', 'Varias cuentas atrás a la vez', 'Aniversarios y fechas que no quiero olvidar', 'Cuánto falta para cada uno de mis viajes y exámenes', 'Que me ordene los eventos por el que llega antes', 'Santos y cumples de los amigos'],
    para: 'Varias fechas con los días que faltan para cada una; las que se repiten cada año, como los cumpleaños, vuelven solas.',
    ajusta: { fechas: 'las fechas: [{"evento":"Cumple de Ana","fecha":"1990-05-12","cada_ano":true}]; cada_ano, si se repite todos los años' },
    invento: {
      nombre: 'Fechas importantes', icono: '🎂', resumen: 'Cumpleaños y fechas, con lo que falta para cada una',
      datos: { fechas: [] },
      calculos: { vienen: `ordena(filtra(fechas, ${PROXIMA} >= hoy()), ${PROXIMA})`, pasadas: `filtra(fechas, ${PROXIMA} < hoy())`, falta: `cuenta(vienen) > 0 ? min(vienen, dias_entre(hoy(), ${PROXIMA})) : 0` },
      cuerpo: { forma: 'texto', texto: "{cuenta(vienen) == 0 ? '🎂' : falta == 0 ? '¡Hoy!' : falta}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{falta == 0 ? '' : falta == 1 ? 'día para ' : 'días para '}{vienen[0].evento}", tono: 'luz', si: 'cuenta(vienen) > 0' },
        { tipo: 'lista', de: 'vienen', texto: '{evento}', detalle: `{fecha(${PROXIMA})}{cada_ano y ano(${PROXIMA}) > ano(fecha) ? ' · ' + (ano(${PROXIMA}) - ano(fecha)) + ' años' : ''}`, derecha: `{dias_entre(hoy(), ${PROXIMA}) == 0 ? '¡Hoy!' : dias_entre(hoy(), ${PROXIMA}) == 1 ? 'Mañana' : dias_entre(hoy(), ${PROXIMA}) + ' días'}`, tono: `dias_entre(hoy(), ${PROXIMA}) <= 7 ? 'luz' : 'normal'`, quitar: true, vacia: 'Apunta la primera fecha' },
        { tipo: 'formulario', campos: [{ id: 'evento', etiqueta: 'Qué se celebra' }, { id: 'fecha', etiqueta: 'Fecha', tipo: 'fecha' }, { id: 'cada_ano', etiqueta: 'Se repite cada año', tipo: 'interruptor', inicial: 'verdadero' }], boton: 'Apuntar', en: 'fechas' },
        { ...grupo('Ya han pasado', { tipo: 'lista', de: 'pasadas', texto: '{evento}', derecha: '{fecha(fecha)}', tono: 'suave', quitar: true }), si: 'cuenta(pasadas) > 0' },
      ],
      como_se_usa: 'Dime «el cumple de Ana es el 12 de mayo» y lo apunto. Con el año, también sale cuántos cumple.',
    },
    pruebas: [
      { con: { fechas: [{ evento: 'Viaje a Roma', fecha: '$hoy+20', cada_ano: false }, { evento: 'Examen', fecha: '$hoy+3', cada_ano: false }, { evento: 'Mudanza', fecha: '$hoy-5', cada_ano: false }] }, lee: ['3', 'días para Examen', '20 días', 'Ya han pasado', 'Mudanza'], pasos: [{ quita: 'Examen' }, { lee: ['días para Viaje a Roma', { no: 'Examen' }] }] },
      { con: { fechas: [{ evento: 'Cumple de Ana', fecha: '2000-01-01', cada_ano: true }] }, lee: ['Cumple de Ana', '1 ene', 'años', { no: 'Ya han pasado' }], pasos: [{ envia: 'Apuntar', valores: { evento: 'Santo', fecha: '2026-12-26' } }, { lee: ['Santo'] }] },
      { lee: ['Apunta la primera fecha'] },
    ],
  },
  {
    id: 'lista_tareas',
    pide: ['Lista de tareas', 'Cosas que tengo que hacer hoy', 'Apunta mis pendientes para ir tachándolos', 'Una lista para marcar lo que voy haciendo', 'Tengo que ir al banco, llamar a mamá y comprar pilas', 'To do list', 'Recados de la mañana'],
    para: 'Lista sencilla de cosas por hacer, para tachar, sin fechas. Con plazos hay otra. No es la lista de la compra.',
    ajusta: { titulo_: 'de qué es la lista, si lo dice: «El sábado»', tareas: 'las cosas por hacer: ["Ir al banco","Llamar a mamá"]' },
    invento: {
      nombre: 'Cosas por hacer', icono: '✅', resumen: 'Lo que tienes pendiente, para ir tachando',
      datos: { titulo_: '', tareas: [] },
      calculos: { hechas: 'cuenta(tareas, hecha)', todas_ya: 'cuenta(tareas) > 0 y hechas == cuenta(tareas)' },
      acciones: { quitar_hechas: [{ quita: 'tareas', donde: 'hecha' }] },
      cuerpo: { forma: 'medidor', valor: 'hechas', max: 'cuenta(tareas)', texto: "{cuenta(tareas) == 0 ? '' : hechas + '/' + cuenta(tareas)}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{titulo_}{titulo_ != '' y todas_ya ? ': ' : ''}{todas_ya ? '¡Todo hecho!' : ''}", tono: "todas_ya ? 'verde' : 'luz'", si: "todas_ya o titulo_ != ''" },
        { tipo: 'lista', de: 'ordena(tareas, hecha)', texto: '{tarea}', marca: 'hecha', quitar: true, vacia: 'No tienes nada pendiente' },
        { tipo: 'formulario', campos: [{ id: 'tarea', etiqueta: 'Qué hay que hacer' }], boton: 'Añadir', al_enviar: [{ anade: 'tareas', fila: { tarea: 'tarea', hecha: 'falso' } }] },
        { tipo: 'campo', dato: 'titulo_', etiqueta: 'De qué es la lista', pista: 'El sábado' },
        boton('Quitar las hechas', 'quitar_hechas', { estilo: 'suave', si: 'hechas > 0' }),
      ],
      como_se_usa: 'Dime lo que tienes que hacer y toca cada cosa cuando esté.',
    },
    pruebas: [{ con: { tareas: ['Ir al banco', 'Comprar pilas'] }, lee: ['0/2', 'Ir al banco', 'Comprar pilas'], pasos: [{ marca: 'banco' }, { lee: ['1/2'] }, { envia: 'Añadir', valores: { tarea: 'Llamar a mamá' } }, { lee: ['1/3', 'Llamar a mamá'] }, { pulsa: 'Quitar las hechas' }, { lee: ['0/2', { no: 'banco' }] }, { marca: 'pilas' }, { marca: 'mamá' }, { lee: ['¡Todo hecho!'] }] }],
  },
  {
    id: 'tareas_plazo',
    pide: ['Tareas con fecha límite', 'Qué tengo que entregar y para cuándo', 'Apunta mis trámites con su plazo', 'Avísame de lo que se me está pasando de fecha', 'Tengo que renovar el DNI antes del día 10 y pagar el seguro el 20', 'Ordena mis pendientes por urgencia', 'Entregas de la universidad'],
    para: 'Cosas por hacer que tienen un plazo, ordenadas por fecha y con lo atrasado en rojo.',
    ajusta: { tareas: 'las tareas con su plazo en AAAA-MM-DD: [{"tarea":"Renovar el DNI","plazo":"2027-01-10"}]; sin plazo, ""' },
    invento: {
      nombre: 'Tareas con plazo', icono: '🗓️', resumen: 'Lo pendiente, por orden de fecha',
      datos: { tareas: [] },
      calculos: { pendientes: "ordena(filtra(tareas, no hecha), vacio(plazo) ? '9999' : plazo)", hechas: 'filtra(tareas, hecha)' },
      acciones: { quitar_hechas: [{ quita: 'tareas', donde: 'hecha' }] },
      cuerpo: { forma: 'montones', de: "['Tarde', 'Hoy', '7 días', 'Después']", valor: "cuenta(pendientes, (vacio(plazo) ? 'Después' : plazo < hoy() ? 'Tarde' : plazo == hoy() ? 'Hoy' : plazo <= suma_dias(hoy(), 7) ? '7 días' : 'Después') == fuera)", etiqueta: '{fila}' },
      pantalla: [
        { tipo: 'lista', de: 'pendientes', texto: '{tarea}', detalle: "{vacio(plazo) ? 'Sin fecha' : fecha(plazo)}", derecha: `{vacio(plazo) ? '' : ${cuandoEs('plazo')}}`, tono: "vacio(plazo) ? 'normal' : plazo < hoy() ? 'coral' : plazo == hoy() ? 'luz' : 'normal'", marca: 'hecha', quitar: true, vacia: 'No tienes nada pendiente' },
        { tipo: 'formulario', campos: [{ id: 'tarea', etiqueta: 'Qué' }, { id: 'plazo', etiqueta: 'Para cuándo', tipo: 'fecha', obligatorio: false }], boton: 'Añadir', al_enviar: [{ anade: 'tareas', fila: { tarea: 'tarea', plazo: 'plazo', hecha: 'falso' } }] },
        { ...grupo('Hechas', { tipo: 'lista', de: 'hechas', texto: '{tarea}', marca: 'hecha', quitar: true }, boton('Quitar las hechas', 'quitar_hechas', { estilo: 'suave' })), si: 'cuenta(hechas) > 0' },
      ],
      como_se_usa: 'Dime qué tienes que hacer y para cuándo, y te lo ordeno.',
    },
    pruebas: [{
      con: { tareas: [{ tarea: 'Pagar el seguro', plazo: '$hoy+20' }, { tarea: 'Renovar el DNI', plazo: '$hoy-2' }, { tarea: 'Entregar el trabajo', plazo: '$hoy' }, { tarea: 'Ordenar fotos', plazo: '' }] },
      lee: ['Tarde 1', 'Hoy 1', '7 días 0', 'Después 2', '1. [ ] Renovar el DNI', 'Hace 2 días', '2. [ ] Entregar el trabajo', '3. [ ] Pagar el seguro', '4. [ ] Ordenar fotos', 'Sin fecha'],
      pasos: [{ marca: 'DNI' }, { lee: ['Tarde 0', 'Hechas', '1. [ ] Entregar'] }, { envia: 'Añadir', valores: { tarea: 'Dentista', plazo: '2020-01-01' } }, { lee: ['Tarde 1', '1. [ ] Dentista'] }, { pulsa: 'Quitar las hechas' }, { lee: [{ no: 'DNI' }] }],
    }],
  },
  {
    id: 'objetivos_ano',
    pide: ['Objetivos del año', 'Mis propósitos de año nuevo', 'Quiero leer 20 libros y correr 500 kilómetros este año, lleva la cuenta', 'Seguimiento de metas', 'Cómo voy con lo que me propuse en enero', 'Ver si llego a mis objetivos a este ritmo'],
    para: 'Metas para todo el año que se pueden contar, con lo que se lleva y lo que tocaría llevar ya. No es para hábitos de cada día.',
    ajusta: { objetivos: 'las metas: [{"objetivo":"Leer libros","meta":20,"llevo":3}]' },
    invento: {
      nombre: 'Objetivos del año', icono: '🎯', resumen: 'Tus metas del año y cómo vas con cada una',
      datos: { objetivos: [] },
      calculos: { parte_ano: "dias_entre(ano(hoy()) + '-01-01', hoy()) / dias_entre(ano(hoy()) + '-01-01', ano(hoy()) + '-12-31')", de_media: 'cuenta(objetivos) > 0 ? media(objetivos, meta > 0 ? limita(llevo / meta, 0, 1) : 0) * 100 : 0' },
      cuerpo: { forma: 'medidor', valor: 'de_media', max: '100', texto: "{cuenta(objetivos) > 0 ? pct(redondea(de_media)) : ''}" },
      pantalla: [
        { tipo: 'progreso', valor: 'parte_ano', max: '1', etiqueta: 'Del año ya ha pasado', tono: 'suave' },
        { tipo: 'repite', de: 'objetivos', piezas: [
          { tipo: 'contador', dato: 'fila.llevo', etiqueta: '{objetivo}', min: '0', al_cambiar: [{ si: 'llevo == meta', haz: [{ celebra: true }, { di: '¡Objetivo cumplido: {objetivo}!' }] }] },
          { tipo: 'progreso', valor: 'llevo', max: 'meta', etiqueta: "{llevo >= meta ? '¡Conseguido!' : 'De ' + num(meta) + ' · hoy tocaría llevar ' + num(meta * parte_ano, 0)}", tono: "llevo >= meta ? 'verde' : llevo >= suelo(meta * parte_ano) ? 'luz' : 'coral'" },
        ], vacia: 'Añade tu primer objetivo' },
        grupo('Nuevo objetivo', { tipo: 'formulario', campos: [{ id: 'objetivo', etiqueta: 'Qué quieres conseguir', pista: 'Leer libros' }, { id: 'meta', etiqueta: 'Cuántos', tipo: 'numero' }], boton: 'Añadir', al_enviar: [{ anade: 'objetivos', fila: { objetivo: 'objetivo', meta: 'max(1, meta)', llevo: '0' } }] }),
        { ...grupo('Quitar alguno', { tipo: 'lista', de: 'objetivos', texto: '{objetivo}', derecha: 'Meta: {num(meta)}', quitar: true }), si: 'cuenta(objetivos) > 0' },
      ],
      como_se_usa: 'Dime qué quieres conseguir y cuántos, y ve sumando.',
    },
    pruebas: [
      { con: { objetivos: [{ objetivo: 'Leer libros', meta: 20, llevo: 19 }, { objetivo: 'Excursiones', meta: 10, llevo: 0 }] }, lee: ['Leer libros: 19', '95 %', '47,5 %|48 %', 'De 10'], pasos: [{ pon: 'Leer libros', valor: 20 }, { lee: ['¡Conseguido!', '50 %', { efecto: 'celebra' }] }, { envia: 'Añadir', valores: { objetivo: 'Kilómetros', meta: 500 } }, { lee: ['De 500', '33 %'] }, { quita: 'Excursiones' }, { lee: [{ no: 'Excursiones' }] }] },
      { lee: ['Añade tu primer objetivo'] },
    ],
  },
  {
    id: 'en_que_se_va',
    pide: ['En qué se me va el tiempo', 'Registra cuánto dedico a cada cosa', 'Quiero saber cuántas horas paso con el móvil, trabajando y con la familia', 'Apunta mis actividades del día', 'Controla a qué dedico las horas', 'Cuando te diga que empiezo a trabajar, cuenta hasta que cambie'],
    para: 'Apunta cuánto rato se dedica a cada actividad: se toca una al empezar y otra al cambiar. No es un horario para planear ni para fichar en el trabajo.',
    ajusta: { actividades: 'las actividades, 8 como mucho: ["Trabajo","Familia","Móvil"]' },
    invento: {
      nombre: 'Mi tiempo', icono: '🕰️', resumen: 'Cuánto rato dedicas a cada cosa',
      datos: { actividades: ['Trabajo', 'Casa', 'Familia', 'Móvil', 'Ocio'], registro: [], haciendo: '', desde: '', ver: 'Hoy' },
      calculos: { visto: "filtra(registro, dia >= (ver == 'Hoy' ? hoy() : suma_dias(hoy(), -6)))", total_visto: 'suma(visto, minutos)' },
      acciones: {
        cierra: [{ si: "haciendo != ''", haz: [{ si: 'minutos_entre(desde, hora()) > 0', haz: [{ anade: 'registro', fila: { actividad: 'haciendo', minutos: 'minutos_entre(desde, hora())', dia: 'hoy()' } }] }, { vacia: 'haciendo' }] }],
        cambia: [{ si: 'haciendo == fila', haz: 'cierra', sino: [{ haz: 'cierra' }, { pon: 'haciendo', valor: 'fila' }, { pon: 'desde', valor: 'hora()' }] }],
      },
      cuerpo: { forma: 'montones', de: 'actividades', valor: 'suma(filtra(visto, actividad == fuera), minutos)', etiqueta: '{fila}', texto: `{suma(filtra(visto, actividad == fuera), minutos) == 0 ? '' : suma(filtra(visto, actividad == fuera), minutos) < 60 ? suma(filtra(visto, actividad == fuera), minutos) + ' min' : num(suma(filtra(visto, actividad == fuera), minutos) / 60, 1) + ' h'}` },
      pantalla: [
        { tipo: 'texto', texto: "{haciendo == '' ? '¿Qué empiezas ahora?' : haciendo + ', desde las ' + desde}", estilo: 'titulo', tono: "haciendo == '' ? 'normal' : 'luz'" },
        { tipo: 'rejilla', de: 'actividades', columnas: '3', texto: '{fila}', tono: "fila == haciendo ? 'luz' : 'normal'", toca: 'cambia' },
        boton('Terminar {minusculas(haciendo)}', 'cierra', { estilo: 'principal', si: "haciendo != ''" }),
        pestanas({
          Resumen: [
            { tipo: 'opciones', dato: 'ver', opciones: ['Hoy', 'Siete días'] },
            { tipo: 'lista', de: 'ordena(filtra(actividades, suma(filtra(visto, actividad == fuera), minutos) > 0), -suma(filtra(visto, actividad == fuera), minutos))', texto: '{fila}', detalle: '{pct(redondea(suma(filtra(visto, actividad == fuera), minutos) / total_visto * 100))} del tiempo', derecha: `{${enHoras('suma(filtra(visto, actividad == fuera), minutos)')}}`, vacia: 'Todavía no hay nada apuntado' },
          ],
          'Apuntar a mano': [
            { tipo: 'formulario', campos: [{ id: 'actividad', etiqueta: 'Actividad', tipo: 'opciones', opciones: 'actividades' }, { id: 'minutos', etiqueta: 'Minutos', tipo: 'numero' }], boton: 'Apuntar', al_enviar: [{ si: 'minutos > 0', haz: [{ anade: 'registro', fila: { actividad: 'actividad', minutos: 'minutos', dia: 'hoy()' } }] }] },
            { tipo: 'lista', de: 'invierte(visto)', texto: '{actividad}', detalle: '{fecha(dia)}', derecha: `{${enHoras('minutos')}}`, quitar: true, vacia: 'Nada apuntado' },
          ],
          Actividades: [
            { tipo: 'formulario', campos: [{ id: 'nueva', etiqueta: 'Otra actividad' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(actividades, nueva)', haz: [{ anade: 'actividades', valor: 'nueva' }] }] },
            { tipo: 'lista', de: 'actividades', texto: '{fila}', quitar: true },
          ],
        }),
      ],
      como_se_usa: 'Toca lo que empiezas a hacer, y otra cosa cuando cambies.',
    },
    pruebas: [{
      con: { actividades: ['Trabajo', 'Móvil', 'Niños'] }, lee: ['Trabajo', 'Móvil', 'Niños', { no: 'Ocio' }, '¿Qué empiezas ahora?'],
      pasos: [{ casilla: 0 }, { lee: ['Trabajo, desde las 12:00'] }, { espera: 5400 }, { casilla: 1 }, { lee: ['Trabajo 1,5 h', '100 % del tiempo', '1 h 30 min', 'Móvil, desde las 13:30'] }, { espera: 1800 }, { pulsa: 'Terminar móvil' }, { lee: ['30 min', '75 % del tiempo', '25 % del tiempo'] }, { envia: 'Apuntar', valores: { actividad: 'Niños', minutos: 120 } }, { lee: ['2 h', '50 % del tiempo'] }],
    }],
  },
  {
    id: 'bloques_dia',
    pide: ['Planifica mi día por bloques', 'Mi horario de hoy por horas', 'De 9 a 11 estudiar, de 11 a 12 gimnasio y luego comida', 'Organiza mi jornada', 'Dime qué me toca hacer ahora según mi horario', 'Time blocking', 'Agenda del día por franjas'],
    para: 'Horario de un día por franjas de hora, que dice qué toca ahora y qué viene después. No es para toda la semana.',
    ajusta: { bloques: 'las franjas: [{"de_hora":"09:00","a_hora":"11:00","plan":"Estudiar"}]' },
    invento: {
      nombre: 'Mi día por bloques', icono: '🧱', resumen: 'Tu día por franjas y lo que toca ahora',
      datos: { bloques: [] },
      calculos: {
        en_orden: 'ordena(bloques, de_hora)', ahora_b: 'busca(en_orden, minutos_entre(de_hora, hora()) < minutos_entre(de_hora, a_hora))', luego_b: 'busca(en_orden, de_hora > hora())',
        planeado: 'suma(bloques, minutos_entre(de_hora, a_hora))',
      },
      cuerpo: { forma: 'texto', texto: "{cuenta(bloques) == 0 ? '☀️' : vacio(ahora_b) ? 'Libre' : ahora_b.plan}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{vacio(ahora_b) ? 'Ahora no tienes nada' : 'Te quedan ' + minutos_entre(hora(), ahora_b.a_hora) + ' minutos'}{vacio(luego_b) ? '' : '. A las ' + luego_b.de_hora + ', ' + luego_b.plan}", tono: 'luz', si: 'cuenta(bloques) > 0' },
        { tipo: 'lista', de: 'en_orden', texto: '{plan}', detalle: `{de_hora} a {a_hora}`, derecha: `{${enHoras('minutos_entre(de_hora, a_hora)')}}`, tono: "fila == ahora_b ? 'luz' : a_hora <= hora() y a_hora > de_hora ? 'suave' : 'normal'", quitar: true, vacia: 'Pon la primera franja' },
        { tipo: 'formulario', campos: [{ id: 'plan', etiqueta: 'Qué' }, { id: 'de_hora', etiqueta: 'Desde', tipo: 'hora', inicial: "cuenta(en_orden) > 0 ? en_orden[-1].a_hora : '09:00'" }, { id: 'a_hora', etiqueta: 'Hasta', tipo: 'hora', inicial: "suma_minutos(cuenta(en_orden) > 0 ? en_orden[-1].a_hora : '09:00', 60)" }], boton: 'Añadir', en: 'bloques' },
        { ...cifra('Tiempo planeado', enHoras('planeado')), si: 'planeado > 0' },
      ],
      como_se_usa: 'Dime «de nueve a once, estudiar» y te voy diciendo qué toca.',
    },
    pruebas: [{
      con: { bloques: [{ de_hora: '13:00', a_hora: '14:15', plan: 'Comida' }, { de_hora: '11:00', a_hora: '12:30', plan: 'Estudiar' }] },
      lee: ['Estudiar', 'Te quedan 30 minutos', 'A las 13:00, Comida', '1. Estudiar', '1 h 30 min', '1 h 15 min', '2 h 45 min'],
      pasos: [{ espera: 2400 }, { lee: ['Libre', 'Ahora no tienes nada'] }, { envia: 'Añadir', valores: { plan: 'Dormir', de_hora: '23:00', a_hora: '07:00' } }, { lee: ['8 h', '10 h 45 min'] }, { quita: 'Comida' }, { lee: [{ no: 'Comida' }] }],
    }],
  },
  {
    id: 'habitos_semana',
    pide: ['Hábitos de la semana', 'Quiero marcar cada día si he leído, meditado y salido a andar', 'Control de hábitos', 'Ir al gimnasio tres veces por semana, a ver si lo cumplo', 'Tabla para marcar los días que hago cada cosa', 'Habit tracker', 'Ayúdame a coger la costumbre de beber agua y estirar'],
    para: 'Varias costumbres, con una casilla por día de la semana y las veces que se quiere hacer cada una.',
    ajusta: { habitos: 'las costumbres y las veces por semana: [{"habito":"Leer","veces":5}]; todos los días, 7' },
    invento: {
      nombre: 'Hábitos de la semana', icono: '🌱', resumen: 'Marca cada día lo que has cumplido',
      datos: { habitos: [], semana: 0 },
      calculos: { inicio: lunes('semana'), los_dias: 'mapa(rango(0, 6), suma_dias(inicio, fila))', cumplidas: 'suma(habitos, limita(cuenta(filtra(dias_hechos, contiene(los_dias, fila))), 0, veces))', previstas: 'suma(habitos, veces)' },
      acciones: {
        semana_anterior: [{ pon: 'semana', valor: 'semana - 1' }], semana_siguiente: [{ si: 'semana < 0', haz: [{ pon: 'semana', valor: 'semana + 1' }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'cumplidas', max: 'previstas', texto: "{previstas > 0 ? cumplidas + '/' + previstas : ''}" },
      pantalla: [
        { tipo: 'repite', de: 'habitos', piezas: [
          { tipo: 'texto', texto: "{habito} · {cuenta(filtra(dias_hechos, contiene(los_dias, fila)))} de {veces}", tono: "cuenta(filtra(dias_hechos, contiene(los_dias, fila))) >= veces ? 'verde' : 'normal'" },
          { tipo: 'rejilla', de: 'los_dias', columnas: '7', texto: `{${LETRAS}[indice]}`, tono: "contiene(fuera.dias_hechos, fila) ? 'verde' : fila == hoy() ? 'luz' : 'suave'", activo: 'fila <= hoy()', toca: [{ pon: 'habitos', fila: 'fuera.indice', campo: 'dias_hechos', valor: 'contiene(fuera.dias_hechos, fila) ? filtra(fuera.dias_hechos, fila != fuera.fila) : une(fuera.dias_hechos, [fila])' }] },
        ], vacia: 'Añade tu primer hábito' },
        { ...fila(boton('Semana anterior', 'semana_anterior', { estilo: 'suave' }), boton('Siguiente', 'semana_siguiente', { estilo: 'suave', activo: 'semana < 0' })), si: 'cuenta(habitos) > 0' },
        { tipo: 'texto', estilo: 'nota', texto: 'Semana del {fecha(inicio)}', si: 'semana < 0' },
        { tipo: 'formulario', campos: [{ id: 'habito', etiqueta: 'Hábito' }, { id: 'veces', etiqueta: 'Días por semana', tipo: 'numero', inicial: '7' }], boton: 'Añadir', al_enviar: [{ anade: 'habitos', fila: { habito: 'habito', veces: 'limita(veces, 1, 7)', dias_hechos: '[]' } }] },
        { ...grupo('Quitar alguno', { tipo: 'lista', de: 'habitos', texto: '{habito}', quitar: true }), si: 'cuenta(habitos) > 0' },
      ],
      como_se_usa: 'Toca el día cada vez que cumplas. La semana nueva empieza sola el lunes.',
    },
    pruebas: [
      { con: { habitos: [{ habito: 'Leer', veces: 2 }, { habito: 'Andar', veces: 7 }] }, lee: ['0/9', 'Leer · 0 de 2', 'Andar · 0 de 7', 'L M X J V S D'], pasos: [{ pulsa: 'Semana anterior' }, { casilla: 0 }, { casilla: 1 }, { casilla: 2 }, { lee: ['Leer · 3 de 2', '2/9'] }, { casilla: 0, rejilla: 1 }, { lee: ['Andar · 1 de 7', '3/9'] }, { casilla: 1 }, { lee: ['Leer · 2 de 2'] }, { pulsa: 'Siguiente' }, { lee: ['0/9', 'Leer · 0 de 2'] }] },
      { con: { habitos: ['Meditar'] }, pasos: [{ envia: 'Añadir', valores: { habito: 'Estirar', veces: 3 } }, { lee: ['Estirar · 0 de 3'] }] },
    ],
  },
  {
    id: 'discurso_partes',
    pide: ['Teleprompter para mi discurso', 'Tengo que hacer una presentación de diez minutos, ayúdame a no pasarme', 'Discurso para la boda por partes', 'Quiero ensayar una charla con el tiempo de cada parte', 'Que me vaya enseñando el guion mientras hablo', 'Exposición oral de clase', 'Controlar el tiempo de mi ponencia', 'Ensayar el brindis en tres minutos', 'Guion de una presentación con introducción, desarrollo y conclusión', 'Ensayar la defensa del TFG', 'Palabras de despedida para una jubilación'],
    para: 'Hablar en público (discurso, brindis, exposición, ponencia): enseña el guion parte por parte, con el tiempo de cada una y si se va bien de hora. Para leer un texto seguido en grande, teleprompter.',
    ajusta: { dura: 'minutos que tiene que durar en total; se reparten entre las partes', partes: 'solo si da las partes: su nombre, su guion y sus minutos: [{"parte":"Saludo","guion":"Buenos días a todos…","minutos":1}]' },
    invento: {
      nombre: 'Mi discurso', icono: '🎤', resumen: 'Tu guion por partes, con su tiempo',
      datos: {
        partes: [
          { parte: 'Arranque', guion: 'Empieza con una pregunta, un dato que sorprenda o una historia corta. Saluda después.', minutos: 1 },
          { parte: 'De qué vas a hablar', guion: 'Di quién eres, qué vas a contar y por qué les importa a ellos.', minutos: 1 },
          { parte: 'La idea principal', guion: 'Una sola idea, con palabras sencillas. Dila, explícala y vuelve a decirla.', minutos: 3 },
          { parte: 'Un ejemplo', guion: 'Cuenta un caso real, con nombres y detalles. Es lo que más se recuerda.', minutos: 2 },
          { parte: 'Cierre', guion: 'Resume en una frase, di qué quieres que hagan y da las gracias.', minutos: 1 },
        ],
        va_por: 0, dura: 0,
      },
      calculos: { hay: 'cuenta(partes)', total_min: 'suma(partes, minutos)', ajuste: 'dura > 0 y total_min > 0 ? dura / total_min : 1', debe_ir: 'redondea(suma(primeros(partes, va_por + 1), minutos) * 60 * ajuste)', se_pasa: 'lleva(charla) - debe_ir' },
      cronos: { charla: {} },
      acciones: {
        empezar: [{ crono: 'charla', orden: 'empieza' }], pausa: [{ crono: 'charla', orden: 'para' }],
        siguiente: [{ si: 'va_por < hay - 1', haz: [{ pon: 'va_por', valor: 'va_por + 1' }] }], anterior: [{ si: 'va_por > 0', haz: [{ pon: 'va_por', valor: 'va_por - 1' }] }],
        de_cero: [{ crono: 'charla', orden: 'reinicia' }, { vacia: 'va_por' }],
      },
      cuerpo: { forma: 'pequeno' },
      pantalla: [
        pestanas({
          Hablar: [
            fila(cifra('Llevas', 'duracion(lleva(charla))', { tono: "se_pasa > 0 ? 'coral' : 'normal'", detalle: "{se_pasa > 0 ? 'Vas ' + duracion(se_pasa) + ' tarde' : 'Vas bien'}" }), cifra('Parte {min(va_por + 1, hay)} de {hay}', "duracion(max(0, debe_ir - lleva(charla)))", { detalle: 'le quedan' })),
            { tipo: 'texto', estilo: 'titulo', texto: "{hay > 0 ? partes[va_por].parte : 'Añade tu primera parte'}", tono: 'luz' },
            { tipo: 'texto', estilo: 'grande', texto: "{partes[va_por].guion}", si: 'hay > 0' },
            fila(boton('Atrás', 'anterior', { activo: 'va_por > 0' }), boton('Siguiente parte', 'siguiente', { estilo: 'principal', activo: 'va_por < hay - 1' })),
            fila(boton('Empezar', 'empezar', { si: 'no en_marcha(charla)' }), boton('Pausa', 'pausa', { si: 'en_marcha(charla)' }), boton('De cero', 'de_cero', { estilo: 'suave' })),
          ],
          Guion: [
            { tipo: 'texto', estilo: 'nota', texto: 'En total, {num(dura > 0 ? dura : total_min)} minutos' },
            contador('dura', 'Que dure en total (0, lo que sumen)', '0', '240'),
            { tipo: 'repite', de: 'partes', piezas: [{ tipo: 'campo', dato: 'fila.guion', formato: 'largo', etiqueta: '{indice + 1}. {parte}' }, { tipo: 'contador', dato: 'fila.minutos', etiqueta: 'Minutos', min: '0', max: '120', si: 'dura <= 0' }] },
          ],
          Partes: [
            { tipo: 'formulario', campos: [{ id: 'parte', etiqueta: 'Parte' }, { id: 'minutos', etiqueta: 'Minutos', tipo: 'numero', inicial: '2' }, { id: 'guion', etiqueta: 'Qué vas a decir', tipo: 'largo', obligatorio: false }], boton: 'Añadir', en: 'partes' },
            { tipo: 'lista', de: 'partes', texto: '{parte}', derecha: '{num(redondea(minutos * ajuste, 1))} min', al_quitar: [{ quita: 'partes', fila: 'indice' }, { vacia: 'va_por' }] },
          ],
        }),
      ],
      como_se_usa: 'Cambia el guion por el tuyo, dale a Empezar y pasa de parte cuando acabes cada una.',
    },
    pruebas: [{
      con: { partes: [{ parte: 'Saludo', guion: 'Buenos días a todos', minutos: 1 }, { parte: 'Brindis', guion: 'Por los novios', minutos: 2 }] },
      lee: ['Parte 1 de 2: 01:00', 'Buenos días a todos', 'Vas bien', 'En total, 3 minutos', { no: 'Un ejemplo' }],
      pasos: [{ pulsa: 'Empezar' }, { espera: 75 }, { lee: ['01:15', 'Vas 00:15 tarde', '00:00'] }, { pulsa: 'Siguiente parte' }, { lee: ['Por los novios', 'Parte 2 de 2: 01:45', 'Vas bien'] }, { pulsa: 'De cero' }, { lee: ['Parte 1 de 2: 01:00'] }],
    }, {
      // las de siempre suman 8 minutos: en 4, la primera se queda en 30 segundos
      con: { dura: 4 }, lee: ['Parte 1 de 5: 00:30', 'En total, 4 minutos', 'La idea principal · 1,5 min'], pasos: [{ pulsa: 'Siguiente parte' }, { pulsa: 'Siguiente parte' }, { lee: ['Parte 3 de 5: 02:30'] }, { pon: 'Que dure en total (0, lo que sumen)', valor: 0 }, { lee: ['Parte 3 de 5: 05:00', 'En total, 8 minutos'] }],
    }],
  },
  {
    id: 'reloj_mundial',
    pide: ['Qué hora es en Nueva York', 'Reloj mundial', 'Diferencia horaria con México', 'Si aquí son las seis, qué hora es en Tokio', 'A qué hora puedo llamar a mi primo que vive en Argentina', 'La hora en varias ciudades del mundo', 'Husos horarios'],
    para: 'La hora en varias ciudades a la vez, o en cualquiera aunque sea pequeña, y la diferencia con España, ahora o a la hora que se diga. Para una sola de las grandes y cuándo llamar allí, diferencia_horaria.',
    ajusta: {
      ciudades: 'las ciudades, con sus horas respecto a UTC en invierno y si cambian la hora («como aquí», «como EE. UU.» o «no cambia»): [{"ciudad":"Lima","utc":-5,"verano":"no cambia"}]',
      hora_aqui: 'la hora de aquí que se pregunta, en HH:MM; vacía, ahora', canarias: 'true si está en Canarias',
    },
    invento: {
      nombre: 'Reloj mundial', icono: '🌍', resumen: 'La hora en otras ciudades',
      datos: {
        ciudades: [
          { ciudad: 'Londres', utc: 0, verano: 'como aquí' }, { ciudad: 'Nueva York', utc: -5, verano: 'como EE. UU.' }, { ciudad: 'Ciudad de México', utc: -6, verano: 'no cambia' },
          { ciudad: 'Bogotá', utc: -5, verano: 'no cambia' }, { ciudad: 'Buenos Aires', utc: -3, verano: 'no cambia' }, { ciudad: 'Tokio', utc: 9, verano: 'no cambia' },
        ],
        hora_aqui: '', canarias: false,
      },
      calculos: {
        base: 'vacio(hora_aqui) ? hora() : hora_aqui',
        verano_aqui: "hoy() >= suma_dias(ano(hoy()) + '-03-31', -resto(dias_entre('2023-01-01', ano(hoy()) + '-03-31'), 7)) y hoy() < suma_dias(ano(hoy()) + '-10-31', -resto(dias_entre('2023-01-01', ano(hoy()) + '-10-31'), 7)) ? 1 : 0",
        verano_eeuu: "hoy() >= suma_dias(ano(hoy()) + '-03-14', -resto(dias_entre('2023-01-01', ano(hoy()) + '-03-14'), 7)) y hoy() < suma_dias(ano(hoy()) + '-11-07', -resto(dias_entre('2023-01-01', ano(hoy()) + '-11-07'), 7)) ? 1 : 0",
        aqui: '(canarias ? 0 : 1) + verano_aqui',
      },
      cuerpo: { forma: 'texto', texto: '{base}' },
      pantalla: [
        { tipo: 'lista', de: 'ciudades', texto: '{ciudad}', detalle: `{${DIF} == 0 ? 'La misma hora' : num(abs(${DIF})) + (abs(${DIF}) == 1 ? ' hora ' : ' horas ') + (${DIF} > 0 ? 'más' : 'menos')}{minutos_entre('00:00', base) + ${DIF} * 60 < 0 ? ' · ayer' : minutos_entre('00:00', base) + ${DIF} * 60 >= 1440 ? ' · mañana' : ''}`, derecha: `{suma_minutos(base, ${DIF} * 60)}`, quitar: true, vacia: 'Añade una ciudad' },
        fila({ tipo: 'campo', dato: 'hora_aqui', formato: 'hora', etiqueta: 'Si aquí son las…' }, boton('Ahora', [{ vacia: 'hora_aqui' }], { activo: 'no vacio(hora_aqui)' })),
        grupo('Otra ciudad', { tipo: 'formulario', campos: [{ id: 'ciudad', etiqueta: 'Ciudad' }, { id: 'horas_mas', etiqueta: 'Horas de más (o de menos, con −)', tipo: 'numero' }, { id: 'verano', etiqueta: 'Cambia la hora en verano', tipo: 'opciones', opciones: ['como aquí', 'como EE. UU.', 'no cambia'], inicial: "'no cambia'" }], boton: 'Añadir', al_enviar: [{ anade: 'ciudades', fila: { ciudad: 'ciudad', utc: "horas_mas + aqui - (verano == 'como aquí' ? verano_aqui : verano == 'como EE. UU.' ? verano_eeuu : 0)", verano: 'verano' } }] }),
        { tipo: 'interruptor', dato: 'canarias', etiqueta: 'Estoy en Canarias' },
      ],
      como_se_usa: 'Dime una ciudad, o «si aquí son las seis, ¿qué hora es en Tokio?».',
    },
    pruebas: [
      { con: { hora_aqui: '20:00', ciudades: [{ ciudad: 'Londres', utc: 0, verano: 'como aquí' }, { ciudad: 'Berlín', utc: 1, verano: 'como aquí' }] }, lee: ['19:00', '1 hora menos', 'Berlín', 'La misma hora', '20:00'], pasos: [{ envia: 'Añadir', valores: { ciudad: 'Sídney', horas_mas: 10, verano: 'no cambia' } }, { lee: ['10 horas más · mañana', '06:00'] }, { envia: 'Añadir', valores: { ciudad: 'Los Ángeles', horas_mas: -9, verano: 'como EE. UU.' } }, { lee: ['9 horas menos', '11:00'] }, { pon: 'Estoy en Canarias', valor: true }, { lee: ['1 hora más', '21:00'] }, { pulsa: 'Ahora' }, { lee: ['(cuerpo: texto 12:00)'] }] },
      { con: { hora_aqui: '01:30', ciudades: [{ ciudad: 'Londres', utc: 0, verano: 'como aquí' }, { ciudad: 'Lisboa', utc: 0, verano: 'como aquí' }] }, lee: ['00:30', { no: 'ayer' }], pasos: [{ pon: 'Si aquí son las…', valor: '00:15' }, { lee: ['23:15', 'ayer'] }] },
    ],
  },
  {
    id: 'hora_dormir',
    pide: ['A qué hora me tengo que acostar', 'Si me levanto a las siete, cuándo me voy a dormir', 'Calcula mis horas de sueño', 'Quiero dormir ocho horas, dime a qué hora meterme en la cama', 'Ciclos de sueño', 'Si me duermo ahora cuánto descanso', 'Me acuesto a las doce, cuándo pongo el despertador', 'Mañana madrugo, a qué hora me voy a la cama'],
    para: 'A qué hora acostarse según la hora de levantarse y las horas que se quieren dormir, también por ciclos, o a qué hora poner el despertador si se acuesta a una hora. No es un registro de lo dormido.',
    ajusta: { despertar: 'hora de levantarse, en HH:MM', horas: 'horas que quiere dormir', dormirse: 'minutos que tarda en dormirse', me_acuesto: 'si dice a qué hora se acuesta y quiere saber cuándo levantarse, esa hora en HH:MM' },
    invento: {
      nombre: 'Hora de acostarse', icono: '🌙', resumen: 'A qué hora irte a la cama para descansar bien',
      datos: { despertar: '07:00', horas: 8, dormirse: 15, me_acuesto: '' },
      calculos: { acostarse: 'suma_minutos(despertar, -(horas * 60 + dormirse))', si_ahora: 'max(0, minutos_entre(hora(), despertar) - dormirse)', aviso: 'minutos_entre(hora(), suma_minutos(acostarse, -30))' },
      cuerpo: { forma: 'texto', texto: "{me_acuesto == '' ? acostarse : suma_minutos(me_acuesto, horas * 60 + dormirse)}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{me_acuesto == '' ? 'Acuéstate' : 'Pon el despertador'} a esa hora y dormirás {num(horas)} horas", tono: 'luz' },
        fila({ tipo: 'campo', dato: 'despertar', formato: 'hora', etiqueta: 'Me levanto a las', si: "me_acuesto == ''" }, { tipo: 'campo', dato: 'me_acuesto', formato: 'hora', etiqueta: "{me_acuesto == '' ? 'O me acuesto a las' : 'Me acuesto a las'}" }),
        boton('Mejor, dime cuándo acostarme', [{ vacia: 'me_acuesto' }], { estilo: 'suave', si: "me_acuesto != ''" }),
        { tipo: 'deslizador', dato: 'horas', min: '4', max: '12', paso: 0.5, etiqueta: 'Quiero dormir', valor: '{num(horas)} h' },
        boton('Avísame media hora antes', [{ avisa: 'En media hora, a la cama', minutos: 'aviso' }, { di: 'Te aviso a las {suma_minutos(acostarse, -30)}' }], { activo: 'aviso > 0', si: "me_acuesto == ''" }),
        grupo('Por ciclos de hora y media', { tipo: 'tabla', de: '[6, 5, 4, 3]', columnas: [{ titulo: 'Ciclos', texto: '{fila}' }, { titulo: 'Duermes', texto: `{${enHoras('fila * 90')}}` }, { titulo: 'A las', texto: "{me_acuesto == '' ? suma_minutos(despertar, -(fila * 90 + dormirse)) : suma_minutos(me_acuesto, fila * 90 + dormirse)}" }] }),
        cifra('Si te acuestas ahora, duermes', enHoras('si_ahora'), { si: "me_acuesto == ''" }),
        contador('dormirse', 'Minutos hasta dormirte', '0', '120', { paso: 5 }),
        { tipo: 'texto', estilo: 'nota', texto: 'Lo recomendado: adultos, de 7 a 9 horas; adolescentes, de 8 a 10; niños de 6 a 12 años, de 9 a 12.' },
      ],
      como_se_usa: 'Dime a qué hora te levantas y cuántas horas quieres dormir.',
    },
    pruebas: [
      { con: { despertar: '06:30', horas: 7.5 }, lee: ['22:45', 'dormirás 7,5 horas', '6 | 9 h | 21:15', '4 | 6 h | 00:15', '18 h 15 min'], pasos: [{ pon: 'Minutos hasta dormirte', valor: 0 }, { lee: ['23:00', '18 h 30 min'] }, { pulsa: 'Avísame media hora antes' }, { lee: [{ efecto: 'avisa' }] }] },
      // 23:30 más 8 horas y 15 minutos; cinco ciclos son 7 h 30 min
      { con: { me_acuesto: '23:30' }, lee: ['texto 07:45', 'Pon el despertador', '5 | 7 h 30 min | 07:15', { no: 'Me levanto a las' }], pasos: [{ pulsa: 'Mejor, dime cuándo acostarme' }, { lee: ['texto 22:45', 'Me levanto a las'] }] },
      { con: { despertar: '08:00', horas: 7, dormirse: 0 }, lee: ['01:00'], pasos: [{ pon: 'Quiero dormir', valor: 10 }, { lee: ['22:00'] }] },
    ],
  },
  {
    id: 'recordatorios_repetidos',
    pide: ['Recuérdame cambiar el filtro cada tres meses', 'Cosas que se hacen cada cierto tiempo', 'Llamar a la abuela cada semana, cambiar las sábanas cada quince días', 'Cuándo fue la última vez que limpié el horno', 'Avisos que se repiten', 'Tareas periódicas', 'Que me diga lo que ya toca hacer otra vez'],
    para: 'Cosas que se repiten cada tantos días: cuándo se hicieron por última vez y cuándo vuelven a tocar. Para plantas o el coche hay otras.',
    ajusta: { cosas: 'qué se repite y cada cuántos días; ultima, en AAAA-MM-DD, o "" si no se sabe: [{"cosa":"Cambiar sábanas","cada":15,"ultima":""}]', con_aviso: 'false si no quiere avisos en el móvil' },
    invento: {
      nombre: 'Lo que se repite', icono: '🔁', resumen: 'Cada cuánto toca cada cosa y cuándo fue la última vez',
      datos: { cosas: [], con_aviso: true },
      calculos: { tocan: "cuenta(cosas, vacio(ultima) o suma_dias(ultima, cada) <= hoy())" },
      acciones: {
        hecha_hoy: [{ si: 'ultima != hoy()', haz: [{ pon: 'cosas', fila: 'fila', campo: 'ultima', valor: 'hoy()' }, { suena: 'bien' }, { si: 'con_aviso y cada <= 30', haz: [{ avisa: 'Hoy toca: {cosa}', minutos: 'cada * 1440' }] }] }],
      },
      cuerpo: { forma: 'texto', texto: "{cuenta(cosas) == 0 ? '⏰' : tocan == 0 ? 'Al día' : tocan}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{tocan == 1 ? 'cosa que toca ya' : 'cosas que tocan ya'}", tono: 'luz', si: 'tocan > 0' },
        { tipo: 'lista', de: "ordena(cosas, vacio(ultima) ? '0' : suma_dias(ultima, cada))", texto: '{cosa}', detalle: "{cada == 1 ? 'Cada día' : 'Cada ' + cada + ' días'} · {vacio(ultima) ? 'sin apuntar' : 'última, ' + fecha(ultima)}", derecha: `{vacio(ultima) ? 'Sin fecha' : ${cuandoEs('suma_dias(ultima, cada)')}}`, tono: "vacio(ultima) o suma_dias(ultima, cada) == hoy() ? 'luz' : suma_dias(ultima, cada) < hoy() ? 'coral' : 'normal'", toca: 'hecha_hoy', quitar: true, vacia: 'Apunta algo que se repita' },
        { tipo: 'texto', estilo: 'nota', texto: 'Toca una cuando la hagas y vuelve a contar.', si: 'cuenta(cosas) > 0' },
        { tipo: 'formulario', campos: [{ id: 'cosa', etiqueta: 'Qué' }, { id: 'cada', etiqueta: 'Cada (días)', tipo: 'numero', inicial: '7' }, { id: 'ultima', etiqueta: 'Última vez', tipo: 'fecha', obligatorio: false }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { cosa: 'cosa', cada: 'max(1, redondea(cada))', ultima: 'ultima' } }] },
        { tipo: 'interruptor', dato: 'con_aviso', etiqueta: 'Avisarme en el móvil cuando toque' },
      ],
      como_se_usa: 'Dime qué se repite y cada cuánto, y toca cada cosa cuando la hagas.',
    },
    pruebas: [{
      con: { cosas: [{ cosa: 'Cambiar sábanas', cada: 15, ultima: '$hoy-10' }, { cosa: 'Limpiar el horno', cada: 30, ultima: '$hoy-34' }, { cosa: 'Llamar a la abuela', cada: 7, ultima: '' }] },
      lee: ['2', 'cosas que tocan ya', '1. Llamar a la abuela', 'sin apuntar', '2. Limpiar el horno', 'Hace 4 días', '3. Cambiar sábanas', 'En 5 días'],
      pasos: [{ toca: 'horno' }, { lee: ['En 30 días', 'cosa que toca ya', { efecto: 'avisa' }] }, { toca: 'abuela' }, { lee: ['Al día', 'En 7 días'] }, { envia: 'Añadir', valores: { cosa: 'Filtro del agua', cada: 90 } }, { lee: ['Cada 90 días'] }],
    }],
  },
  {
    id: 'diario_linea',
    pide: ['Un diario de una frase al día', 'Quiero escribir cada noche qué ha pasado hoy', 'Mi diario personal', 'Apuntar una línea por día y poder ver los meses', 'Escribe en mi diario que hoy hemos ido a la playa', 'Diario íntimo', 'Qué hice tal día del mes pasado'],
    para: 'Diario de una frase por día, con calendario para volver a leerlo. No es para notas sueltas ni para el agradecimiento.',
    invento: {
      nombre: 'Diario de una línea', icono: '📖', resumen: 'Una frase cada día, para releerla después',
      datos: { lineas: [], ver_dia: '', mes_ver: 0 },
      calculos: {
        primero: 'suma_meses(suma_dias(hoy(), 1 - dia_mes(hoy())), mes_ver)', casillas: `une(repite('', posicion(${DIAS}, fila == dia_semana(primero))), mapa(rango(1, dias_entre(primero, suma_meses(primero, 1))), suma_dias(primero, fila - 1)))`,
        elegido: 'vacio(ver_dia) ? hoy() : ver_dia', otros_anos: "filtra(lineas, dia != elegido y dia_mes(dia) == dia_mes(elegido) y mes(dia) == mes(elegido))",
        nombre_mes: "['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'][mes(primero) - 1] + (ano(primero) == ano(hoy()) ? '' : ' ' + ano(primero))",
      },
      acciones: { mes_anterior: [{ pon: 'mes_ver', valor: 'mes_ver - 1' }], mes_siguiente: [{ si: 'mes_ver < 0', haz: [{ pon: 'mes_ver', valor: 'mes_ver + 1' }] }] },
      cuerpo: { forma: 'emoji', emoji: '📖' },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'linea', etiqueta: '¿Qué quieres recordar?', tipo: 'largo' }], boton: 'Guardar', al_enviar: [{ anade: 'lineas', fila: { linea: 'linea', dia: 'elegido' } }] },
        { tipo: 'lista', de: 'filtra(lineas, dia == elegido)', texto: '{linea}', detalle: '{fecha(dia)}', quitar: true, vacia: "{elegido == hoy() ? 'Hoy todavía no has escrito' : 'Ese día no escribiste'}" },
        fila(boton('‹', 'mes_anterior', { estilo: 'suave' }), { tipo: 'texto', texto: '{nombre_mes}' }, boton('›', 'mes_siguiente', { estilo: 'suave', activo: 'mes_ver < 0' })),
        { tipo: 'rejilla', de: 'casillas', columnas: '7', texto: "{fila == '' ? '' : dia_mes(fila)}", tono: "fila == '' ? 'normal' : fila == elegido ? 'luz' : contiene(lineas.dia, fila) ? 'verde' : 'suave'", activo: "fila != '' y fila <= hoy()", toca: [{ pon: 'ver_dia', valor: 'fila' }] },
        { ...grupo('Tal día como este', { tipo: 'lista', de: 'otros_anos', texto: '{linea}', detalle: '{ano(dia)}', quitar: false }), si: 'cuenta(otros_anos) > 0' },
      ],
      como_se_usa: 'Dime la frase de hoy y la guardo. Toca un día del calendario para releerlo o escribir en él.',
    },
    pruebas: [{ lee: ['Hoy todavía no has escrito', '1 2 3'], pasos: [{ envia: 'Guardar', valores: { linea: 'Primer día de playa' } }, { lee: ['Primer día de playa', { no: 'todavía' }] }, { pulsa: '‹' }, { toca: '15' }, { lee: ['Ese día no escribiste', { no: 'playa' }] }, { envia: 'Guardar', valores: { linea: 'Cena con todos' } }, { lee: ['Cena con todos', '15'] }, { quita: 'Cena con todos' }, { lee: ['Ese día no escribiste'] }] }],
  },
  {
    id: 'gratitud',
    pide: ['Diario de gratitud', 'Tres cosas buenas de hoy', 'Quiero apuntar por qué doy gracias cada día', 'Algo para ver el lado bueno de las cosas', 'Bote de momentos felices', 'Recuérdame cosas bonitas cuando esté de bajón'],
    para: 'Tres cosas buenas de cada día y, cuando haga falta, una al azar de las guardadas.',
    ajusta: { cuantas: 'cuántas cosas al día' },
    invento: {
      nombre: 'Cosas buenas', icono: '💛', resumen: 'Las cosas buenas de cada día',
      datos: { buenas: [], cuantas: 3, recuerdo: '' },
      calculos: { de_hoy: 'filtra(buenas, dia == hoy())', de_antes: 'invierte(filtra(buenas, dia < hoy()))' },
      acciones: {
        guarda_cosa: [{ anade: 'buenas', fila: { que_cosa: 'que_cosa', dia: 'hoy()' } }, { si: 'cuenta(de_hoy) == cuantas', haz: [{ celebra: true }, { di: '¡Ya tienes las de hoy!' }] }],
        recuerdame_una: [{ si: 'cuenta(buenas) > 0', haz: [{ pon: 'recuerdo', valor: 'elige(buenas).que_cosa' }, { di: '{recuerdo}' }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'cuenta(de_hoy)', max: 'cuantas', texto: '{cuenta(de_hoy)} de {cuantas} hoy' },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'que_cosa', etiqueta: 'Algo bueno de hoy', pista: 'Por pequeño que sea' }], boton: 'Guardar', al_enviar: 'guarda_cosa' },
        { tipo: 'lista', de: 'de_hoy', texto: '{que_cosa}', quitar: true, vacia: 'Empieza por una, la que sea' },
        boton('Recuérdame una', 'recuerdame_una', { si: 'cuenta(buenas) > 0' }),
        { tipo: 'texto', estilo: 'grande', texto: '«{recuerdo}»', tono: 'amarillo', si: "recuerdo != ''" },
        { ...grupo('Otros días', { tipo: 'lista', de: 'de_antes', texto: '{que_cosa}', derecha: '{fecha(dia)}', quitar: true }), si: 'cuenta(de_antes) > 0' },
        contador('cuantas', 'Cuántas al día', '1', '10'),
      ],
      como_se_usa: 'Cuéntame algo bueno de hoy, por pequeño que sea.',
    },
    pruebas: [{ con: { cuantas: 2 }, lee: ['0 de 2 hoy', 'Empieza por una'], pasos: [{ envia: 'Guardar', valores: { que_cosa: 'Café con Marta' } }, { lee: ['1 de 2 hoy', 'Café con Marta'] }, { pulsa: 'Recuérdame una' }, { lee: ['«Café con Marta»', { efecto: 'di' }] }, { envia: 'Guardar', valores: { que_cosa: 'Ha salido el sol' } }, { lee: ['2 de 2 hoy', { efecto: 'celebra' }] }, { espera: 86400 }, { lee: ['0 de 2 hoy', 'Otros días'] }] }],
  },
  {
    id: 'plan_semanal',
    pide: ['Planificador semanal', 'Qué tengo cada día de la semana', 'El lunes inglés, el martes fútbol y el jueves dentista', 'Organiza la semana de los niños con sus extraescolares', 'Horario semanal de clases', 'Un cuadrante con lo de lunes a domingo', 'Agenda de la semana'],
    para: 'Lo que hay cada día de una semana, de lunes a domingo, con hora si la tiene. No es para un solo día por franjas ni para menús.',
    ajusta: { planes: 'lo de cada día, en minúsculas y con acentos; hora, "" si no tiene: [{"dia":"lunes","plan":"Inglés","hora_plan":"17:00"}]' },
    invento: {
      nombre: 'Mi semana', icono: '📅', resumen: 'Lo que toca cada día de la semana',
      datos: { planes: [], dia_visto: '' },
      calculos: { dia_ver: 'vacio(dia_visto) ? dia_semana(hoy()) : dia_visto' },
      acciones: { vaciar_semana: [{ vacia: 'planes' }] },
      cuerpo: { forma: 'texto', texto: '{mayusculas(trozo(dia_ver, 0, 1))}{trozo(dia_ver, 1)}' },
      pantalla: [
        { tipo: 'rejilla', de: DIAS, columnas: '7', texto: `{${LETRAS}[indice]}`, tono: "fila == dia_ver ? 'luz' : contiene(planes.dia, fila) ? 'normal' : 'suave'", toca: [{ pon: 'dia_visto', valor: 'fila' }] },
        pestanas({
          'Ese día': [
            { tipo: 'lista', de: "ordena(filtra(planes, dia == dia_ver), vacio(hora_plan) ? '99' : hora_plan)", texto: '{plan}', derecha: '{hora_plan}', quitar: true, vacia: 'Nada para el {dia_ver}' },
            { tipo: 'formulario', campos: [{ id: 'plan', etiqueta: 'Qué hay' }, { id: 'hora_plan', etiqueta: 'Hora', tipo: 'hora', obligatorio: false }], boton: 'Añadir', al_enviar: [{ anade: 'planes', fila: { dia: 'dia_ver', plan: 'plan', hora_plan: 'hora_plan' } }] },
          ],
          'Toda la semana': [
            { tipo: 'repite', de: DIAS, piezas: [{ tipo: 'texto', texto: "{mayusculas(trozo(fila, 0, 1))}{trozo(fila, 1)}: {cuenta(planes, dia == fuera) == 0 ? 'libre' : junta(mapa(ordena(filtra(planes, dia == fuera), vacio(hora_plan) ? '99' : hora_plan), (vacio(hora_plan) ? '' : hora_plan + ' ') + plan), ' · ')}", tono: "cuenta(planes, dia == fuera) == 0 ? 'suave' : fila == dia_ver ? 'luz' : 'normal'" }] },
            boton('Vaciar la semana', 'vaciar_semana', { estilo: 'suave', activo: 'cuenta(planes) > 0' }),
          ],
        }),
      ],
      como_se_usa: 'Dime «el martes a las cinco, fútbol» o toca un día y añádelo.',
    },
    pruebas: [{
      con: { planes: [{ dia: 'lunes', plan: 'Inglés', hora_plan: '17:00' }, { dia: 'lunes', plan: 'Piscina', hora_plan: '09:30' }, { dia: 'miércoles', plan: 'Fútbol', hora_plan: '' }] },
      lee: ['Lunes: 09:30 Piscina · 17:00 Inglés', 'Miércoles: Fútbol', 'Domingo: libre'],
      pasos: [{ casilla: 0 }, { lee: ['1. Piscina', '2. Inglés'] }, { casilla: 6 }, { lee: ['Nada para el domingo'] }, { envia: 'Añadir', valores: { plan: 'Paella', hora_plan: '14:00' } }, { lee: ['Domingo: 14:00 Paella'] }, { quita: 'Paella' }, { lee: ['Domingo: libre'] }],
    }],
  },
  {
    id: 'revision_semanal',
    pide: ['Revisión de la semana', 'Quiero pararme los domingos a pensar cómo ha ido', 'Repaso semanal con preguntas', 'Hazme preguntas para hacer balance', 'Balance de lo bueno y lo malo de estos días', 'Weekly review', 'Reflexión antes de empezar la semana que viene'],
    para: 'Preguntas para hacer balance de la semana, de una en una, y guardar las respuestas. No es para planear cada día.',
    ajusta: { preguntas: 'las preguntas, si quiere otras: [{"pregunta":"¿Qué ha salido bien?"}]' },
    invento: {
      nombre: 'Balance de la semana', icono: '🧭', resumen: 'Unas preguntas para ver cómo ha ido la semana',
      datos: {
        preguntas: [
          { pregunta: '¿Qué ha salido bien?', respuesta: '' }, { pregunta: '¿Qué se ha torcido, y por qué?', respuesta: '' }, { pregunta: '¿Qué has aprendido?', respuesta: '' },
          { pregunta: '¿Qué se ha quedado a medias?', respuesta: '' }, { pregunta: '¿Qué es lo más importante de la semana que viene?', respuesta: '' }, { pregunta: '¿Qué vas a hacer para cuidarte?', respuesta: '' },
        ],
        va_por: 0, guardadas: [],
      },
      calculos: { respondidas: 'filtra(preguntas, no vacio(respuesta))' },
      acciones: {
        siguiente: [{ si: 'va_por < cuenta(preguntas) - 1', haz: [{ pon: 'va_por', valor: 'va_por + 1' }] }], anterior: [{ si: 'va_por > 0', haz: [{ pon: 'va_por', valor: 'va_por - 1' }] }],
        guardar: [{ si: 'cuenta(respondidas) > 0', haz: [
          { anade: 'guardadas', fila: { dia: 'hoy()', texto_dia: "junta(mapa(respondidas, pregunta + ' ' + respuesta), ' · ')" }, al_principio: true },
          { cada: 'preguntas', haz: [{ pon: 'preguntas', fila: 'indice', campo: 'respuesta', valor: "''" }] }, { vacia: 'va_por' }, { celebra: true }, { di: 'Guardado. ¡Buena semana!' },
        ] }],
      },
      cuerpo: { forma: 'medidor', valor: 'cuenta(respondidas)', max: 'cuenta(preguntas)', texto: '{cuenta(respondidas)}/{cuenta(preguntas)}' },
      pantalla: [
        { tipo: 'repite', de: 'filtra(preguntas, indice == va_por)', piezas: [{ tipo: 'texto', estilo: 'titulo', texto: '{pregunta}', tono: 'luz' }, { tipo: 'campo', dato: 'fila.respuesta', formato: 'largo', pista: 'Escríbelo o dímelo' }] },
        fila(boton('Atrás', 'anterior', { activo: 'va_por > 0' }), boton('Siguiente', 'siguiente', { estilo: 'principal', si: 'va_por < cuenta(preguntas) - 1' }), boton('Guardar', 'guardar', { estilo: 'principal', si: 'va_por >= cuenta(preguntas) - 1', activo: 'cuenta(respondidas) > 0' })),
        grupo('Semanas anteriores', { tipo: 'lista', de: 'guardadas', texto: '{fecha(dia)}', detalle: '{texto_dia}', quitar: true, vacia: 'Aquí se irán guardando' }),
      ],
      como_se_usa: 'Contesta una pregunta y pasa a la siguiente. Al acabar, se guarda.',
    },
    pruebas: [{
      con: { preguntas: ['¿Qué tal la dieta?', '¿Has dormido bien?'] }, lee: ['0/2', '¿Qué tal la dieta?', { no: '¿Has dormido bien?' }],
      pasos: [{ pon: '', valor: 'Regular' }, { lee: ['1/2'] }, { pulsa: 'Siguiente' }, { lee: ['¿Has dormido bien?'] }, { pon: '', valor: 'Sí' }, { pulsa: 'Guardar' }, { lee: ['0/2', '¿Qué tal la dieta? Regular · ¿Has dormido bien? Sí', { efecto: 'celebra' }] }],
    }],
  },
  {
    id: 'notas_rapidas',
    pide: ['Toma nota de una cosa suelta', 'Bloc de notas', 'Guárdame esta idea', 'Un sitio donde ir soltando ideas y buscarlas luego', 'Notas por temas', 'Apúntame que la matrícula es 1234 BCD', 'Libreta para anotar cosas sueltas'],
    para: 'Notas sueltas, con tema si se quiere, y un buscador. No es para tareas de tachar ni para un diario.',
    ajusta: { notas: 'notas que ya ha dicho: [{"nota":"La clave del portal es…","tema":"Casa"}]' },
    invento: {
      nombre: 'Notas', icono: '📝', resumen: 'Tus notas, para encontrarlas luego',
      datos: { notas: [], buscar: '', ver_tema: 'Todas' },
      calculos: { temas: "unicos(filtra(notas.tema, fila != ''))", vistas: "invierte(filtra(notas, (ver_tema == 'Todas' o tema == ver_tema) y (vacio(buscar) o contiene(nota, buscar) o contiene(tema, buscar))))" },
      cuerpo: { forma: 'pequeno' },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'nota', etiqueta: 'Nota', tipo: 'largo' }, { id: 'tema', etiqueta: 'Tema', obligatorio: false, pista: 'Si quieres' }], boton: 'Guardar', al_enviar: [{ anade: 'notas', fila: { nota: 'nota', tema: 'tema', dia: 'hoy()' } }, { vacia: 'buscar' }, { pon: 'ver_tema', valor: "'Todas'" }] },
        { tipo: 'opciones', dato: 'ver_tema', opciones: "une('Todas', temas)", si: 'cuenta(temas) > 0' },
        { tipo: 'campo', dato: 'buscar', etiqueta: 'Buscar', si: 'cuenta(notas) > 3' },
        { tipo: 'lista', de: 'vistas', texto: '{nota}', detalle: "{tema}{tema != '' y no vacio(dia) ? ' · ' : ''}{vacio(dia) ? '' : fecha(dia)}", toca: [{ copia: '{nota}' }], quitar: true, vacia: "{cuenta(notas) == 0 ? 'Escribe la primera' : 'No encuentro ninguna'}" },
        { tipo: 'texto', estilo: 'nota', texto: 'Toca una nota para copiarla.', si: 'cuenta(vistas) > 0' },
      ],
      como_se_usa: 'Dime lo que quieras y lo apunto. Luego pídeme que lo busque.',
    },
    pruebas: [{
      con: { notas: [{ nota: 'El portal es el 14', tema: 'Casa' }, { nota: 'Regalar un libro a Luis', tema: 'Ideas' }, { nota: 'Plaza de garaje 32', tema: 'Casa' }, { nota: 'Talla de pie 38', tema: '' }] },
      lee: ['1. Talla de pie 38', '«Todas» / Casa / Ideas'],
      pasos: [{ pon: 'Buscar', valor: 'GARAJE' }, { lee: ['Plaza de garaje 32', { no: 'portal' }] }, { pon: 'Buscar', valor: 'barco' }, { lee: ['No encuentro ninguna'] }, { envia: 'Guardar', valores: { nota: 'Comprar velas' } }, { lee: ['1. Comprar velas', 'El portal'] }, { pon: '', valor: 'Ideas' }, { lee: ['Regalar un libro', { no: 'velas' }] }, { toca: 'libro' }, { lee: [{ efecto: 'copia' }] }],
    }],
  },
  {
    id: 'pausas_pantalla',
    pide: ['Avísame cada 20 minutos para descansar la vista', 'Regla 20-20-20', 'Paso muchas horas delante del ordenador, recuérdame levantarme', 'Que me diga cada hora que estire las piernas', 'Se me cansan los ojos con la pantalla', 'Pausas activas en la oficina'],
    para: 'Aviso cada tantos minutos para parar unos segundos: mirar lejos, levantarse o estirar. No es para organizar el trabajo por ratos.',
    ajusta: { cada_min: 'cada cuántos minutos', pausa_seg: 'cuántos segundos dura la pausa' },
    invento: {
      nombre: 'Descansa la vista', icono: '👀', resumen: 'Te avisa para apartar los ojos de la pantalla',
      datos: { cada_min: 20, pausa_seg: 20, pausando: false, pausas: 0, ideas: ['Mira algo que esté a más de seis metros', 'Levántate y estira los brazos', 'Parpadea despacio diez veces', 'Gira los hombros hacia atrás', 'Ve a por un vaso de agua', 'Estira el cuello hacia cada lado'] },
      cronos: { ritmo: { segundos: 'pausando ? pausa_seg : cada_min * 60', al_terminar: 'cambia' } },
      acciones: {
        cambia: [
          { crono: 'ritmo', orden: 'reinicia' },
          { si: 'pausando', haz: [{ pon: 'pausando', valor: 'falso' }, { pon: 'pausas', valor: 'pausas + 1' }, { suena: 'bien' }, { di: 'Ya puedes seguir' }], sino: [{ pon: 'pausando', valor: 'verdadero' }, { suena: 'campana' }, { vibra: true }, { di: '{ideas[resto(pausas, cuenta(ideas))]}' }] },
          { crono: 'ritmo', orden: 'empieza' },
        ],
      },
      cuerpo: { forma: 'reloj', crono: 'ritmo' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{pausando ? ideas[resto(pausas, cuenta(ideas))] : 'Para la próxima pausa'}", tono: "pausando ? 'azul' : 'normal'" },
        { tipo: 'crono', crono: 'ritmo', botones: false },
        marcha('ritmo', boton("{pausando ? 'Seguir ya' : 'Parar ahora'}", 'cambia', { estilo: 'suave' })),
        cifra('Pausas hechas', 'pausas', { tono: 'verde' }),
        fila(contador('cada_min', 'Cada (minutos)', '1', '180', { paso: 5 }), contador('pausa_seg', 'Pausa (segundos)', '5', '600', { paso: 5 })),
      ],
      como_se_usa: 'Dale a Empezar y sigue a lo tuyo: te aviso cuando toque parar.',
    },
    pruebas: [{ con: { cada_min: 60, pausa_seg: 90 }, lee: ['1:00:00', 'Pausas hechas: 0'], pasos: [{ pulsa: 'Empezar' }, { espera: 3600 }, { lee: ['01:30', 'más de seis metros', { efecto: 'di' }] }, { espera: 90 }, { lee: ['1:00:00', 'Pausas hechas: 1'] }, { pulsa: 'Parar ahora' }, { lee: ['Levántate'] }] }],
  },
  {
    id: 'entre_fechas',
    pide: ['Cuántos días hay entre dos fechas', 'Cuántos días laborables quedan hasta fin de mes', 'Qué fecha será dentro de 90 días', 'Suma 45 días a una fecha', 'En qué cae el 3 de mayo', 'Cuánto tiempo ha pasado desde que nos conocimos', 'Calculadora de fechas'],
    para: 'Días, semanas, meses y días laborables entre dos fechas, o qué fecha sale al sumar o restar tiempo.',
    ajusta: { modo: '«Entre dos fechas» o «Sumar tiempo»', desde: 'primera fecha, AAAA-MM-DD', hasta: 'segunda fecha, AAAA-MM-DD', suma: 'cuánto se suma; negativo, restar', unidad: '«días», «semanas» o «meses»' },
    invento: {
      nombre: 'Calcular fechas', icono: '🗓️', resumen: 'Tiempo entre dos fechas, o qué día será',
      datos: { modo: 'Entre dos fechas', desde: '$hoy', hasta: '$hoy+30', suma: 30, unidad: 'días' },
      calculos: {
        entre: "modo == 'Entre dos fechas'", valen: 'no vacio(desde) y no vacio(hasta)', antes: 'desde <= hasta ? desde : hasta', despues: 'desde <= hasta ? hasta : desde', n_dias: 'valen ? dias_entre(antes, despues) : 0',
        meses_a: 'valen ? 12 * (ano(despues) - ano(antes)) + mes(despues) - mes(antes) : 0', meses: 'valen y suma_meses(antes, meses_a) > despues ? meses_a - 1 : meses_a', sobran: 'valen ? dias_entre(suma_meses(antes, meses), despues) : 0',
        laborables: "suelo(n_dias / 7) * 5 + (resto(n_dias, 7) > 0 ? cuenta(rango(1, resto(n_dias, 7)), no contiene(['sábado', 'domingo'], dia_semana(suma_dias(antes, fila)))) : 0)",
        sale: "vacio(desde) ? hoy() : unidad == 'meses' ? suma_meses(desde, suma) : suma_dias(desde, suma * (unidad == 'semanas' ? 7 : 1))",
      },
      cuerpo: { forma: 'texto', texto: "{entre ? n_dias + (n_dias == 1 ? ' día' : ' días') : fecha(sale)}" },
      pantalla: [
        { tipo: 'opciones', dato: 'modo', opciones: ['Entre dos fechas', 'Sumar tiempo'] },
        { ...fila({ tipo: 'campo', dato: 'desde', formato: 'fecha', etiqueta: 'Desde' }, { tipo: 'campo', dato: 'hasta', formato: 'fecha', etiqueta: 'Hasta', si: 'entre' }) },
        { ...fila(cifra('Laborables', 'laborables', { detalle: 'sin quitar festivos', tono: 'luz' }), cifra('Semanas', 'suelo(n_dias / 7)', { detalle: "y {resto(n_dias, 7)} {resto(n_dias, 7) == 1 ? 'día' : 'días'}" })), si: 'entre' },
        { ...cifra('En meses', "(meses >= 12 ? suelo(meses / 12) + (meses < 24 ? ' año, ' : ' años, ') : '') + resto(meses, 12) + (resto(meses, 12) == 1 ? ' mes y ' : ' meses y ') + sobran + (sobran == 1 ? ' día' : ' días')"), si: 'entre' },
        { tipo: 'contador', dato: 'suma', etiqueta: 'Cuánto sumas (o restas)', min: '-5000', max: '5000', si: 'no entre' },
        { tipo: 'opciones', dato: 'unidad', opciones: ['días', 'semanas', 'meses'], si: 'no entre' },
        { tipo: 'texto', estilo: 'titulo', texto: 'Cae en {dia_semana(entre ? hasta : sale)}', si: 'no entre o no vacio(hasta)' },
        { tipo: 'texto', estilo: 'nota', texto: 'No se cuenta el primer día, y sí el último.', si: 'entre' },
      ],
      como_se_usa: 'Dime dos fechas, o una fecha y cuánto le sumas.',
    },
    pruebas: [
      { con: { desde: '2026-03-02', hasta: '2026-04-05' }, lee: ['34 días', 'Laborables: 24', 'Semanas: 4', 'y 6 días', '1 mes y 3 días', 'Cae en domingo'], pasos: [{ pon: 'Hasta', valor: '2026-03-02' }, { lee: ['0 días', 'Laborables: 0', '0 meses y 0 días'] }, { pon: 'Hasta', valor: '2024-02-29' }, { lee: ['2 años, 0 meses y 2 días'] }] },
      { con: { modo: 'Sumar tiempo', desde: '2026-01-31', suma: 1, unidad: 'meses' }, lee: ['28 feb', 'Cae en sábado', { no: 'Laborables' }], pasos: [{ pon: '', valor: 'semanas', cual: 1 }, { lee: ['7 feb', 'Cae en sábado'] }, { pon: 'Cuánto sumas (o restas)', valor: -2 }, { lee: ['17 ene'] }] },
    ],
  },
];
