// Herramientas para niños y para sus padres. Cómo se escribe una: docs/inventos/almacen.md
export const titulo = 'Niños';
export const icono = '🧸';

/** Botones con las respuestas: verde la buena, coral la que se ha tocado mal. */
const respuestas = (de, buena, columnas = 2) => ({
  tipo: 'rejilla', de, columnas, texto: '{fila}', activo: 'no respondida', toca: 'responder',
  tono: `no respondida ? 'normal' : fila == ${buena} ? 'verde' : fila == elegida ? 'coral' : 'suave'`,
});
/** Elegir a uno de la lista tocando su nombre (siempre hay uno elegido, aunque cambien los nombres). */
const quienEs = (lista, dato, extra = {}) => ({
  tipo: 'rejilla', de: lista, columnas: `min(3, cuenta(${lista}))`, texto: '{nombre}', tono: `indice == ${dato} ? 'luz' : 'normal'`,
  toca: [{ pon: dato, valor: 'indice' }], si: `cuenta(${lista}) > 1`, ...extra,
});
/** Cambiar, añadir y quitar nombres. */
const nombres = (lista, boton = 'Añadir', fila = null) => [
  { tipo: 'repite', de: lista, piezas: [{ tipo: 'campo', dato: 'fila.nombre' }] },
  { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Otro nombre' }], boton, al_enviar: [{ anade: lista, fila: fila ?? { nombre: 'nuevo' } }] },
  { tipo: 'boton', texto: 'Quitar el último', estilo: 'suave', activo: `cuenta(${lista}) > 1`, haz: [{ quita: lista, fila: '-1' }] },
];

export default [
  {
    id: 'tablas_multiplicar',
    pide: [
      'Quiero practicar las tablas de multiplicar', 'Pregúntame la tabla del 7', 'Mi hija tiene que aprenderse la tabla del 8', 'Repasar multiplicaciones con el niño',
      'Un juego para las tablas', 'Ponme multiplicaciones de la del 6 y la del 9', 'Tablas del cole, que me pregunte salteado', 'Cuánto es 7 por 8, hazme preguntas así',
    ],
    para: 'Pregunta las tablas de multiplicar salteadas, con cuatro respuestas, y repite las que se fallan. No es para sumas y restas.',
    ajusta: { tablas: 'qué tablas se preguntan: [7] o [6, 9]', meta: 'aciertos para ganar la ronda' },
    invento: {
      nombre: 'Tablas de multiplicar', icono: '✖️', resumen: 'Preguntas salteadas de las tablas que elijas',
      datos: { tablas: [2, 3, 4, 5], meta: 10, sorteo_a: 0, sorteo_b: 3, hueco: 1, elegida: 0, respondida: false, aciertos: 0, falladas: [] },
      calculos: {
        a: 'sorteo_a > 0 ? sorteo_a : cuenta(tablas) > 0 ? tablas[0] : 2', b: 'sorteo_b', bien: 'a * b',
        opciones: 'mapa([0, 1, 2, 3], a * (b - hueco + fila))',
      },
      acciones: {
        responder: [
          { pon: 'elegida', valor: 'fila' }, { pon: 'respondida', valor: 'verdadero' },
          { si: 'elegida == bien', haz: [{ pon: 'aciertos', valor: 'aciertos + 1' }, { si: 'aciertos >= meta', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Ronda ganada!' }], sino: [{ suena: 'bien' }] }], sino: [{ suena: 'mal' }, { anade: 'falladas', fila: { x: 'a', z: 'b' } }] },
        ],
        otra: [
          { si: 'aciertos >= meta', haz: [{ pon: 'aciertos', valor: '0' }] },
          { si: 'respondida y cuenta(falladas) > 1 y azar(1, 2) == 1', haz: [{ pon: 'sorteo_a', valor: 'falladas[0].x' }, { pon: 'sorteo_b', valor: 'falladas[0].z' }, { quita: 'falladas', fila: '0' }], sino: [
            { pon: 'sorteo_b', valor: 'elige(filtra(rango(1, 10), fila != b))' }, { pon: 'sorteo_a', valor: 'cuenta(tablas) > 0 ? elige(tablas) : azar(2, 9)' },
          ] },
          { pon: 'hueco', valor: 'azar(0, min(3, sorteo_b - 1))' }, { pon: 'respondida', valor: 'falso' },
        ],
      },
      cuerpo: { forma: 'texto', texto: '{respondida ? num(bien) : a + "×" + b}' },
      pantalla: [
        respuestas('opciones', 'bien'),
        { tipo: 'boton', texto: "{aciertos >= meta ? 'Otra ronda' : 'Siguiente'}", haz: 'otra', estilo: 'principal', activo: 'respondida' },
        { tipo: 'progreso', valor: 'aciertos', max: 'meta', etiqueta: '{aciertos} de {meta} aciertos', tono: 'verde' },
        { tipo: 'texto', estilo: 'nota', texto: "Para repasar: {junta(unicos(mapa(falladas, x + '×' + z)), ', ')}", si: 'cuenta(falladas) > 0' },
        { tipo: 'opciones', dato: 'tablas', varias: true, etiqueta: 'Tablas que entran', opciones: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], al_cambiar: 'otra' },
        { tipo: 'contador', dato: 'meta', etiqueta: 'Aciertos por ronda', min: '5', max: '50', paso: 5 },
      ],
      como_se_usa: 'Mira la multiplicación y toca el resultado.',
    },
    pruebas: [
      { con: { tablas: [7], meta: 5 }, lee: ['7×3', '14', '21', '28', '35', '0 de 5 aciertos'], pasos: [{ toca: '21' }, { lee: ['1 de 5 aciertos', { efecto: 'suena' }] }, { pulsa: 'Siguiente' }, { lee: ['7×', '1 de 5'] }] },
      { con: { tablas: [6, 9] }, lee: ['6×3'], pasos: [{ toca: '24' }, { lee: ['0 de 10 aciertos', 'Para repasar: 6×3'] }] },
    ],
  },
  {
    id: 'sumas_restas',
    pide: [
      'Sumas y restas para mi hijo de seis años', 'Practicar cálculo mental con números hasta 20', 'Ponme sumas fáciles', 'Restas hasta 100 para segundo de primaria',
      'Que el niño haga cuentas y le digas si están bien', 'Un juego de sumar para pequeños', 'Ejercicios de restar llevando', 'Fichas de sumas pero en el móvil',
    ],
    para: 'Sumas y restas al azar hasta el número que se diga; el niño escribe el resultado. No es para multiplicar.',
    ajusta: { hasta: 'el número más grande que sale: 10, 20, 50, 100…', cuentas: "'Sumas', 'Restas' o 'Las dos'", meta: 'cuentas bien hechas para ganar' },
    invento: {
      nombre: 'Sumas y restas', icono: '➕', resumen: 'Cuentas a tu nivel, una detrás de otra',
      datos: { hasta: 10, cuentas: 'Las dos', meta: 10, a: 5, b: 2, resta: false, primera: true, escrito: '', estado: '', aciertos: 0, teclas: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'] },
      calculos: { es_resta: "primera ? cuentas == 'Restas' : resta", signo: "es_resta ? '−' : '+'", bien: 'es_resta ? a - b : a + b' },
      acciones: {
        teclear: [{ si: "estado == 'mal'", haz: [{ pon: 'escrito', valor: "''" }, { pon: 'estado', valor: "''" }] }, { si: 'largo(escrito) < 4', haz: [{ pon: 'escrito', valor: 'escrito + fila' }] }],
        borrar: [{ pon: 'escrito', valor: "''" }, { pon: 'estado', valor: "''" }],
        comprobar: [{ si: "escrito != '' y estado != 'bien'", haz: [{ si: 'numero(escrito) == bien', haz: [{ pon: 'estado', valor: "'bien'" }, { pon: 'aciertos', valor: 'aciertos + 1' }, { si: 'aciertos >= meta', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Lo has conseguido!' }], sino: [{ suena: 'bien' }] }], sino: [{ pon: 'estado', valor: "'mal'" }, { suena: 'mal' }] }] }],
        otra: [
          { si: 'aciertos >= meta', haz: [{ pon: 'aciertos', valor: '0' }] },
          { pon: 'primera', valor: 'falso' }, { pon: 'escrito', valor: "''" }, { pon: 'estado', valor: "''" },
          { pon: 'resta', valor: "cuentas == 'Restas' o (cuentas == 'Las dos' y azar(1, 2) == 1)" },
          { si: 'resta', haz: [{ pon: 'a', valor: 'azar(2, hasta)' }, { pon: 'b', valor: 'azar(1, a - 1)' }], sino: [{ pon: 'a', valor: 'azar(1, hasta - 1)' }, { pon: 'b', valor: 'azar(1, hasta - a)' }] },
        ],
      },
      cuerpo: { forma: 'texto', texto: "{a}{signo}{b}{estado == 'bien' ? '=' + bien : ''}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{estado == 'bien' ? '¡Muy bien!' : estado == 'mal' ? '¡Casi! Prueba otra vez' : escrito == '' ? '¿Cuánto es?' : escrito}", tono: "estado == 'bien' ? 'verde' : estado == 'mal' ? 'coral' : 'luz'" },
        { tipo: 'rejilla', de: 'teclas', columnas: 5, texto: '{fila}', activo: "estado != 'bien'", toca: 'teclear' },
        { tipo: 'fila', piezas: [
          { tipo: 'boton', texto: 'Borrar', haz: 'borrar', si: "estado != 'bien'", activo: "escrito != ''" },
          { tipo: 'boton', texto: 'Comprobar', haz: 'comprobar', estilo: 'principal', si: "estado != 'bien'", activo: "escrito != '' y estado == ''" },
          { tipo: 'boton', texto: 'Siguiente', haz: 'otra', estilo: 'principal', si: "estado == 'bien'" },
        ] },
        { tipo: 'progreso', valor: 'aciertos', max: 'meta', etiqueta: '{aciertos} de {meta} bien', tono: 'verde' },
        { tipo: 'opciones', dato: 'cuentas', opciones: ['Sumas', 'Restas', 'Las dos'], al_cambiar: 'otra' },
        { tipo: 'contador', dato: 'hasta', etiqueta: 'Números hasta', min: '5', max: '1000', paso: 5, al_cambiar: 'otra' },
        { tipo: 'contador', dato: 'meta', etiqueta: 'Cuentas para ganar', min: '1', max: '50' },
      ],
      como_se_usa: 'Escribe el resultado con los números y dale a comprobar.',
    },
    pruebas: [
      { con: { cuentas: 'Restas', hasta: 20 }, lee: ['5−2'], pasos: [{ toca: '4' }, { pulsa: 'Comprobar' }, { lee: ['¡Casi!', '0 de 10 bien'] }, { toca: '3' }, { pulsa: 'Comprobar' }, { lee: ['5−2=3', '¡Muy bien!', '1 de 10 bien'] }] },
      { con: { cuentas: 'Sumas', meta: 1 }, lee: ['5+2'], pasos: [{ toca: '7' }, { pulsa: 'Comprobar' }, { lee: ['5+2=7', { efecto: 'celebra' }] }, { pulsa: 'Siguiente' }, { lee: ['0 de 1 bien', '¿Cuánto es?'] }] },
    ],
  },
  {
    id: 'estrellas_recompensas',
    pide: [
      'Una tabla de recompensas para mis hijos', 'Quiero darle estrellas a la niña cuando se porte bien', 'Puntos por portarse bien', 'Si junta diez estrellas vamos al cine',
      'Economía de fichas para Leo y Vera', 'Tabla de gomets', 'Premios para los niños por hacer las cosas', 'Llevar la cuenta de los puntos buenos de cada hijo',
    ],
    para: 'Estrellas que gana cada niño por lo que hace bien, hasta conseguir un premio. No reparte tareas de casa.',
    ajusta: { ninos: 'los niños: [{"nombre":"Leo"}]', meta: 'estrellas para el premio', premio: 'el premio, en pocas palabras', motivos: 'por qué se ganan: [{"que":"Hacer la cama","vale":1}]' },
    invento: {
      nombre: 'Tabla de estrellas', icono: '⭐', resumen: 'Estrellas por hacer bien las cosas, hasta el premio',
      datos: {
        ninos: [{ nombre: 'Niño 1', estrellas: 0 }, { nombre: 'Niño 2', estrellas: 0 }], cual: 0, meta: 10, premio: 'Elegir la peli del viernes', apuntes: [],
        motivos: [{ que: 'Recoger los juguetes', vale: 1 }, { que: 'Hacer los deberes', vale: 1 }, { que: 'Lavarse los dientes', vale: 1 }, { que: 'Ayudar en casa', vale: 2 }],
      },
      calculos: { actual: 'ninos[min(cual, cuenta(ninos) - 1)]', faltan: 'max(0, meta - actual.estrellas)' },
      acciones: {
        dar: [
          { pon: 'ninos', fila: 'min(cual, cuenta(ninos) - 1)', campo: 'estrellas', valor: 'actual.estrellas + vale' },
          { anade: 'apuntes', al_principio: true, fila: { quien: 'actual.nombre', por: 'que', cuantas: 'vale', dia: 'hoy()' } }, { pon: 'apuntes', valor: 'primeros(apuntes, 30)' },
          { si: 'actual.estrellas >= meta', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡{actual.nombre} ha conseguido el premio: {premio}!' }], sino: [{ suena: 'bien' }] },
        ],
        dar_premio: [{ si: 'actual.estrellas >= meta', haz: [{ pon: 'ninos', fila: 'min(cual, cuenta(ninos) - 1)', campo: 'estrellas', valor: 'actual.estrellas - meta' }, { suena: 'campana' }] }],
      },
      cuerpo: { forma: 'montones', de: 'ninos', valor: 'estrellas', etiqueta: '{nombre}', texto: '⭐ {estrellas}' },
      pantalla: [
        quienEs('ninos', 'cual'),
        { tipo: 'progreso', valor: 'actual.estrellas', max: 'meta', etiqueta: "{faltan > 0 ? (faltan == 1 ? 'Falta 1' : 'Faltan ' + faltan) + ' para: ' : '¡Conseguido! '}{premio}", tono: 'amarillo' },
        { tipo: 'boton', texto: 'Dar el premio a {actual.nombre}', haz: 'dar_premio', estilo: 'principal', tono: 'amarillo', si: 'actual.estrellas >= meta' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Dar estrellas', piezas: [{ tipo: 'rejilla', de: 'motivos', columnas: 2, texto: '{que} +{vale}', toca: 'dar' }] },
          { titulo: 'Ganadas', piezas: [{ tipo: 'lista', de: 'apuntes', texto: '{quien}: {por}', detalle: '{fecha(dia)}', derecha: '+{cuantas}', al_quitar: [{ pon: 'ninos', fila: 'posicion(ninos, nombre == fuera.quien)', campo: 'estrellas', valor: 'max(0, busca(ninos, nombre == fuera.quien).estrellas - cuantas)' }, { quita: 'apuntes', fila: 'indice' }], vacia: 'Todavía no hay estrellas' }] },
          { titulo: 'Cambiar', piezas: [
            { tipo: 'campo', dato: 'premio', etiqueta: 'Premio' }, { tipo: 'contador', dato: 'meta', etiqueta: 'Estrellas que hacen falta', min: '1', max: '200' },
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Por qué se gana' }, { id: 'vale', etiqueta: 'Estrellas', tipo: 'numero', inicial: '1' }], boton: 'Añadir motivo', en: 'motivos' },
            { tipo: 'lista', de: 'motivos', texto: '{que}', derecha: '+{vale}', quitar: true, vacia: 'Añade el primero' },
            { tipo: 'grupo', titulo: 'Niños', piezas: nombres('ninos', 'Añadir niño', { nombre: 'nuevo', estrellas: '0' }) },
          ] },
        ] },
      ],
      como_se_usa: 'Elige al niño y toca lo que ha hecho bien.',
    },
    pruebas: [
      { con: { ninos: ['Leo', 'Vera'], meta: 3, premio: 'Ir al cine' }, lee: ['Leo', 'Vera', 'Faltan 3 para: Ir al cine', { no: 'Niño 1' }],
        pasos: [{ toca: 'Vera' }, { toca: 'Ayudar en casa' }, { lee: ['Vera ⭐ 2', 'Falta 1 para', 'Vera: Ayudar en casa'] }, { toca: 'Hacer los deberes' }, { lee: ['¡Conseguido! Ir al cine', { efecto: 'celebra' }] }, { pulsa: 'Dar el premio a Vera' }, { lee: ['Vera ⭐ 0', 'Faltan 3'] }] },
      { con: { ninos: ['Leo'] }, pasos: [{ toca: 'Recoger' }, { lee: ['Leo ⭐ 1'] }, { quita: 'Leo: Recoger' }, { lee: ['Leo ⭐ 0', 'Todavía no hay estrellas'] }] },
    ],
  },
  {
    id: 'turnos_hermanos',
    pide: [
      'A quién le toca hoy elegir la tele', 'Mis hijos se pelean por ir delante en el coche', 'Turnos entre hermanos', 'Que sea justo quién se ducha primero',
      'Lleva los turnos de Hugo, Nora y Pau', 'Siempre discuten por quién va primero', 'Quién se sienta delante esta vez', 'Turnarse la consola los niños', 'Quién friega hoy, que vaya rotando',
    ],
    para: 'A qué hermano le toca cada cosa (elegir la tele, ir delante, ducharse primero) y cuántas veces le ha tocado a cada uno.',
    ajusta: { gente: 'los hermanos, por orden: [{"nombre":"Hugo"}]', cosas: 'lo que se turnan: [{"que":"Ir delante en el coche"}]' },
    invento: {
      nombre: 'Turnos entre hermanos', icono: '🙋', resumen: 'A quién le toca cada cosa, sin peleas',
      datos: { gente: [{ nombre: 'Hermano 1', veces: 0 }, { nombre: 'Hermano 2', veces: 0 }], cosas: [{ que: 'Elegir la tele', va: 0 }, { que: 'Ir delante en el coche', va: 1 }, { que: 'Ducharse primero', va: 0 }] },
      acciones: {
        reiniciar: [{ cada: 'gente', haz: [{ pon: 'gente', fila: 'indice', campo: 'veces', valor: '0' }] }],
      },
      cuerpo: { forma: 'montones', de: 'gente', valor: 'veces', etiqueta: '{nombre}', texto: "{veces == 1 ? '1 vez' : veces + ' veces'}" },
      pantalla: [
        { tipo: 'repite', de: 'cosas', vacia: 'Añade algo para turnarse', piezas: [{ tipo: 'fila', piezas: [
          { tipo: 'cifra', etiqueta: '{que}', valor: 'gente[resto(va, cuenta(gente))].nombre', tono: "['luz', 'azul', 'verde', 'rosa', 'morado', 'amarillo'][resto(resto(va, cuenta(gente)), 6)]" },
          { tipo: 'boton', texto: 'Hecho', haz: [
            { pon: 'gente', fila: 'resto(va, cuenta(gente))', campo: 'veces', valor: 'gente[resto(va, cuenta(gente))].veces + 1' }, { pon: 'cosas', fila: 'indice', campo: 'va', valor: 'va + 1' },
            { suena: 'toque' }, { di: '{que}: la próxima vez, {gente[resto(va, cuenta(gente))].nombre}' },
          ] },
        ] }] },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Qué se turna', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra cosa' }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { que: 'que', va: '0' } }] },
            { tipo: 'lista', de: 'cosas', texto: '{que}', quitar: true, vacia: 'Nada todavía' },
          ] },
          { titulo: 'Hermanos', piezas: [...nombres('gente', 'Añadir', { nombre: 'nuevo', veces: '0' }), { tipo: 'boton', texto: 'Contar las veces desde cero', haz: 'reiniciar', estilo: 'suave', activo: 'suma(gente, veces) > 0' }] },
        ] },
      ],
      como_se_usa: 'Se ve a quién le toca cada cosa. Cuando lo haga, dale a hecho y pasa al siguiente.',
    },
    pruebas: [
      { con: { gente: ['Hugo', 'Nora', 'Pau'], cosas: ['Elegir postre'] }, lee: ['Elegir postre: Hugo', 'Nora 0 veces', { no: 'Hermano 1' }],
        pasos: [{ pulsa: 'Hecho' }, { lee: ['Elegir postre: Nora', 'Hugo 1 vez'] }, { pulsa: 'Hecho' }, { pulsa: 'Hecho' }, { lee: ['Elegir postre: Hugo', 'Pau 1 vez', { efecto: 'di' }] }] },
    ],
  },
  {
    id: 'tareas_casa_ninos',
    pide: [
      'Reparte las tareas de casa entre los niños', 'Quién pone la mesa y quién saca al perro', 'Que mis hijos ayuden en casa', 'Tareas para Lola y Bruno',
      'Un cuadro de tareas para los críos', 'Rotar las tareas de la casa cada semana', 'Lista de lo que tiene que hacer cada niño en casa', 'Obligaciones de cada hijo',
    ],
    para: 'Las tareas de casa de cada niño, para tacharlas y rotarlas. No da estrellas ni premios.',
    ajusta: { gente: 'los niños: [{"nombre":"Lola"}]', tareas: 'las tareas y de quién son; turno 0 es el primer niño, 1 el segundo: [{"que":"Poner la mesa","turno":0}]' },
    invento: {
      nombre: 'Tareas de los niños', icono: '🧹', resumen: 'Qué le toca hacer en casa a cada niño',
      datos: {
        gente: [{ nombre: 'Niño 1' }, { nombre: 'Niño 2' }], cual: 0,
        tareas: [{ que: 'Poner la mesa', turno: 0, hecho: false }, { que: 'Recoger la mesa', turno: 1, hecho: false }, { que: 'Hacer la cama', turno: 0, hecho: false }, { que: 'Hacer la cama', turno: 1, hecho: false }, { que: 'Ordenar los juguetes', turno: 0, hecho: false }, { que: 'Llevar la ropa a lavar', turno: 1, hecho: false }],
      },
      calculos: { este: 'min(cual, cuenta(gente) - 1)', suyas: 'filtra(tareas, resto(turno, cuenta(gente)) == este)' },
      acciones: {
        nuevo_dia: [{ cada: 'tareas', haz: [{ pon: 'tareas', fila: 'indice', campo: 'hecho', valor: 'falso' }] }],
        rotar_tareas: [{ cada: 'tareas', haz: [{ pon: 'tareas', fila: 'indice', campo: 'turno', valor: 'resto(turno + 1, cuenta(gente))' }, { pon: 'tareas', fila: 'indice', campo: 'hecho', valor: 'falso' }] }, { suena: 'campana' }, { di: 'Tareas cambiadas' }],
      },
      cuerpo: { forma: 'montones', de: 'gente', valor: 'cuenta(tareas, resto(turno, cuenta(gente)) == fuera.indice y hecho)', etiqueta: '{nombre}', texto: '{cuenta(tareas, resto(turno, cuenta(gente)) == fuera.indice y hecho)} de {cuenta(tareas, resto(turno, cuenta(gente)) == fuera.indice)}' },
      pantalla: [
        quienEs('gente', 'cual'),
        { tipo: 'texto', estilo: 'titulo', texto: '¡{gente[este].nombre} ha terminado!', tono: 'verde', si: 'cuenta(suyas) > 0 y todas(suyas, hecho)' },
        { tipo: 'lista', de: 'suyas', texto: '{que}', marca: 'hecho', quitar: true, vacia: 'No tiene tareas' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra tarea' }], boton: 'Añadir', al_enviar: [{ anade: 'tareas', fila: { que: 'que', turno: 'este', hecho: 'falso' } }] },
        { tipo: 'fila', piezas: [{ tipo: 'boton', texto: 'Nuevo día', haz: 'nuevo_dia', activo: 'alguna(tareas, hecho)' }, { tipo: 'boton', texto: 'Rotar tareas', haz: 'rotar_tareas', activo: 'cuenta(gente) > 1 y cuenta(tareas) > 0' }] },
        { tipo: 'grupo', titulo: 'Niños', piezas: nombres('gente') },
      ],
      como_se_usa: 'Elige al niño y tacha lo que ya ha hecho. Con rotar, se cambian las tareas.',
    },
    pruebas: [
      { con: { gente: ['Lola', 'Bruno'], tareas: [{ que: 'Sacar al perro', turno: 0 }, { que: 'Bajar la basura', turno: 1 }] }, lee: ['Lola 0 de 1', 'Bruno 0 de 1', '[ ] Sacar al perro'],
        pasos: [{ marca: 'Sacar al perro' }, { lee: ['Lola 1 de 1', '¡Lola ha terminado!'] }, { pulsa: 'Rotar tareas' }, { lee: ['[ ] Bajar la basura', 'Lola 0 de 1', { no: 'ha terminado' }] }, { toca: 'Bruno' }, { lee: ['[ ] Sacar al perro'] }] },
    ],
  },
  {
    id: 'rutina_manana',
    pide: [
      'La rutina de la mañana para no llegar tarde al cole', 'Todas las mañanas vamos corriendo, ayúdame', 'Qué tiene que hacer el niño antes de salir', 'Vestirse, desayunar, dientes y mochila antes de las nueve menos cuarto',
      'Lista de cosas antes de ir al colegio', 'Cuánto queda para salir y qué falta', 'Que se prepare solo por las mañanas', 'Pasos para levantarse e irse al cole',
    ],
    para: 'Los pasos de la mañana antes de ir al cole, para tachar, con los minutos que quedan para salir. Para la hora de dormir hay otra.',
    ajusta: { pasos: 'los pasos: [{"que":"Vestirse"}]', salida: 'a qué hora se sale de casa, HH:MM' },
    invento: {
      nombre: 'Rutina de la mañana', icono: '🌞', resumen: 'Qué falta y cuánto queda para salir de casa',
      datos: { salida: '08:40', pasos: [{ que: 'Levantarse', hecho: false }, { que: 'Hacer pis y lavarse la cara', hecho: false }, { que: 'Vestirse', hecho: false }, { que: 'Desayunar', hecho: false }, { que: 'Lavarse los dientes', hecho: false }, { que: 'Coger la mochila y el abrigo', hecho: false }] },
      calculos: { hechos: 'cuenta(pasos, hecho)', minutos: 'minutos_entre(hora(), salida)', tarde: 'minutos > 720', listo: 'cuenta(pasos) > 0 y hechos == cuenta(pasos)' },
      acciones: { empezar_de_nuevo: [{ cada: 'pasos', haz: [{ pon: 'pasos', fila: 'indice', campo: 'hecho', valor: 'falso' }] }] },
      cuerpo: { forma: 'medidor', valor: 'hechos', max: 'cuenta(pasos)', texto: "{listo ? '¡Todo listo!' : hechos + ' de ' + cuenta(pasos)}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{listo ? '¡A la calle!' : tarde ? 'Ya son más de las ' + salida : minutos == 0 ? '¡Hay que salir ya!' : minutos >= 60 ? 'Se sale a las ' + salida : minutos == 1 ? 'Queda 1 minuto' : 'Quedan ' + minutos + ' minutos'}", tono: "listo ? 'verde' : minutos < 10 ? 'coral' : 'luz'" },
        { tipo: 'lista', de: 'pasos', texto: '{que}', marca: 'hecho', quitar: true, vacia: 'Añade el primer paso' },
        { tipo: 'boton', texto: 'Empezar otra mañana', haz: 'empezar_de_nuevo', activo: 'hechos > 0' },
        { tipo: 'grupo', titulo: 'Cambiar', piezas: [
          { tipo: 'campo', dato: 'salida', formato: 'hora', etiqueta: 'Salimos a las' },
          { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otro paso' }], boton: 'Añadir', al_enviar: [{ anade: 'pasos', fila: { que: 'que', hecho: 'falso' } }] },
        ] },
      ],
      como_se_usa: 'Id tachando cada paso. Arriba se ve cuánto queda para salir.',
    },
    pruebas: [
      { con: { salida: '12:25', pasos: ['Vestirse', 'Desayunar'] }, lee: ['Quedan 25 minutos', '0 de 2'], pasos: [{ marca: 'Vestirse' }, { lee: ['1 de 2'] }, { espera: 1500 }, { lee: ['¡Hay que salir ya!'] }, { espera: 60 }, { lee: ['Ya son más de las 12:25'] }, { marca: 'Desayunar' }, { lee: ['¡A la calle!', '¡Todo listo!'] }] },
      { con: { salida: '14:00' }, lee: ['Se sale a las 14:00'] },
    ],
  },
  {
    id: 'rutina_noche',
    pide: [
      'Rutina de noche para que se vaya a la cama', 'Paso a paso para acostar a los niños', 'Baño, cena, dientes, cuento y a dormir', 'Que la peque se vaya a dormir sin protestar',
      'Rutina antes de dormir para Mía', 'Pasos de la hora de acostarse', 'Un dibujo de cada cosa que toca por la noche', 'La rutina del sueño del niño',
    ],
    para: 'La rutina de antes de dormir, un paso cada vez y con su dibujo, para niños pequeños. Para las mañanas hay otra.',
    ajusta: { nombre: 'el nombre del niño', pasos: 'los pasos con su emoji: [{"que":"El baño","dibujo":"🛁"}]' },
    invento: {
      nombre: 'Rutina de noche', icono: '🌙', resumen: 'Un paso detrás de otro, hasta la cama',
      datos: { nombre: '', va: 0, pasos: [{ que: 'Recoger los juguetes', dibujo: '🧸' }, { que: 'El baño', dibujo: '🛁' }, { que: 'El pijama', dibujo: '👕' }, { que: 'La cena', dibujo: '🍲' }, { que: 'Los dientes', dibujo: '🦷' }, { que: 'Un último pis', dibujo: '🚽' }, { que: 'El cuento', dibujo: '📖' }] },
      calculos: { fin: 'va >= cuenta(pasos)', toca: 'fin ? nada : pasos[va]' },
      acciones: {
        siguiente: [{ si: 'no fin', haz: [{ pon: 'va', valor: 'va + 1' }, { si: 'fin', haz: [{ celebra: true }, { suena: 'campana' }, { di: "Buenas noches{nombre != '' ? ', ' + nombre : ''}. ¡Que sueñes cosas bonitas!" }], sino: [{ suena: 'bien' }, { di: 'Ahora, {minusculas(toca.que)}' }] }] }],
        volver: [{ pon: 'va', valor: 'max(0, va - 1)' }],
        empezar: [{ pon: 'va', valor: '0' }],
      },
      cuerpo: { forma: 'emoji', emoji: "{fin ? '😴' : toca.dibujo == '' ? '⭐' : toca.dibujo}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{fin ? 'Buenas noches' + (nombre != '' ? ', ' + nombre : '') : toca.que}", tono: "fin ? 'azul' : 'luz'" },
        { tipo: 'boton', texto: '¡Hecho!', haz: 'siguiente', estilo: 'grande', tono: 'verde', si: 'no fin' },
        { tipo: 'boton', texto: 'Empezar otra vez', haz: 'empezar', si: 'fin' },
        { tipo: 'rejilla', de: 'pasos', columnas: 'min(8, max(1, cuenta(pasos)))', texto: "{dibujo == '' ? '⭐' : dibujo}", tono: "indice < va ? 'verde' : indice == va ? 'luz' : 'normal'" },
        { tipo: 'boton', texto: 'Paso anterior', haz: 'volver', estilo: 'suave', activo: 'va > 0' },
        { tipo: 'grupo', titulo: 'Cambiar', piezas: [
          { tipo: 'campo', dato: 'nombre', etiqueta: 'Nombre del niño' },
          { tipo: 'lista', de: 'pasos', texto: '{dibujo} {que}', quitar: true, vacia: 'Añade el primer paso' },
          { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otro paso' }, { id: 'dibujo', etiqueta: 'Emoji', inicial: "'⭐'" }], boton: 'Añadir', en: 'pasos' },
        ] },
      ],
      como_se_usa: 'Haced lo que sale en el dibujo y tocad hecho para ver el siguiente.',
    },
    pruebas: [
      { con: { nombre: 'Mía', pasos: [{ que: 'La cena', dibujo: '🍲' }, { que: 'El cuento', dibujo: '📖' }] }, lee: ['La cena', '🍲'], pasos: [{ pulsa: '¡Hecho!' }, { lee: ['El cuento', { efecto: 'di' }] }, { pulsa: '¡Hecho!' }, { lee: ['Buenas noches, Mía', '😴', { efecto: 'celebra' }] }, { pulsa: 'Empezar otra vez' }, { lee: ['La cena'] }] },
    ],
  },
  {
    id: 'temporizador_dientes',
    pide: [
      'Dos minutos para lavarse los dientes', 'Temporizador de dientes para niños', 'Que se cepille bien los dientes', 'Avísame cuando haya que cambiar de lado al cepillarse',
      'Cepillado de dientes con cuenta atrás', 'Cuánto tiempo hay que cepillarse', 'Un reloj para el cepillo de dientes de mi hijo', 'Se lava los dientes en tres segundos',
    ],
    para: 'Cuenta atrás para cepillarse los dientes, que va diciendo qué parte toca.',
    ajusta: { segundos: 'cuánto dura el cepillado, en segundos (120 son dos minutos)', nombre: 'el nombre del niño' },
    invento: {
      nombre: 'A lavarse los dientes', icono: '🦷', resumen: 'Te dice qué dientes tocan hasta terminar',
      datos: { segundos: 120, nombre: '', zona: 0, acabado: false, zonas: ['Arriba, por fuera', 'Arriba, por dentro', 'Abajo, por fuera', 'Abajo, por dentro', 'Las muelas, por donde masticas', 'Y la lengua'] },
      calculos: { parte: 'techo(segundos / 6)', empezado: 'en_marcha(tiempo) o zona > 0 o lleva(tiempo) > 0' },
      cronos: { tiempo: { segundos: 'parte', al_terminar: 'cambiar_de_parte' } },
      acciones: {
        empezar: [{ si: 'acabado', haz: [{ haz: 'reiniciar' }] }, { crono: 'tiempo', orden: 'empieza' }, { di: '{zonas[zona]}' }],
        parar: [{ crono: 'tiempo', orden: 'para' }],
        reiniciar: [{ crono: 'tiempo', orden: 'reinicia' }, { pon: 'zona', valor: '0' }, { pon: 'acabado', valor: 'falso' }],
        cambiar_de_parte: [
          { crono: 'tiempo', orden: 'reinicia' },
          { si: 'zona >= 5', haz: [{ pon: 'acabado', valor: 'verdadero' }, { celebra: true }, { suena: 'fanfarria' }, { di: "¡Dientes limpios{nombre != '' ? ', ' + nombre : ''}!" }], sino: [{ pon: 'zona', valor: 'zona + 1' }, { suena: 'campana' }, { di: '{zonas[zona]}' }, { crono: 'tiempo', orden: 'empieza' }] },
        ],
      },
      cuerpo: { forma: 'reloj', crono: 'tiempo' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{acabado ? '¡Dientes limpios' + (nombre != '' ? ', ' + nombre : '') + '!' : empezado ? zonas[zona] : '¿Listo el cepillo' + (nombre != '' ? ', ' + nombre : '') + '?'}", tono: "acabado ? 'verde' : 'luz'" },
        { tipo: 'crono', crono: 'tiempo', botones: false, si: 'empezado y no acabado' },
        { tipo: 'progreso', valor: 'acabado ? 6 : zona', max: '6', etiqueta: "{acabado ? 'Terminado' : 'Parte ' + (zona + 1) + ' de 6'}", tono: 'azul' },
        { tipo: 'fila', piezas: [
          { tipo: 'boton', texto: "{acabado ? 'Otra vez' : empezado ? 'Seguir' : 'Empezar'}", haz: 'empezar', estilo: 'principal', si: 'no en_marcha(tiempo)' },
          { tipo: 'boton', texto: 'Pausa', haz: 'parar', si: 'en_marcha(tiempo)' },
          { tipo: 'boton', texto: 'De cero', haz: 'reiniciar', estilo: 'suave', activo: 'empezado o acabado' },
        ] },
        { tipo: 'deslizador', dato: 'segundos', min: '60', max: '240', paso: 30, etiqueta: 'Cuánto dura', valor: '{duracion(segundos)}', si: 'no empezado' },
        { tipo: 'campo', dato: 'nombre', etiqueta: 'Nombre del niño', si: 'no empezado' },
      ],
      como_se_usa: 'Dale a empezar y te voy diciendo qué dientes tocan.',
    },
    pruebas: [
      { con: { nombre: 'Noa', segundos: 120 }, lee: ['¿Listo el cepillo, Noa?', '02:00', 'Parte 1 de 6'], pasos: [{ pulsa: 'Empezar' }, { lee: ['Arriba, por fuera', '00:20', { efecto: 'di' }] }, { espera: 21 }, { lee: ['Arriba, por dentro', 'Parte 2 de 6'] }, { espera: 100 }, { lee: ['¡Dientes limpios, Noa!', 'Terminado', { efecto: 'celebra' }] }] },
    ],
  },
  {
    id: 'tiempo_pantalla',
    pide: [
      'Controlar el tiempo de tablet de los niños', 'Que Álex solo juegue una hora a la consola', 'Tiempo de pantalla al día', 'Cuánto le queda de tele hoy',
      'Mi hijo está todo el día con el móvil, ponle un límite', 'Avisa cuando se acabe el rato de YouTube', 'Media hora de tablet y se apaga', 'Limitar los videojuegos entre semana',
    ],
    para: 'Minutos de tablet, tele o consola que puede gastar cada niño al día, con cuenta atrás. No bloquea el aparato.',
    ajusta: { ninos: 'los niños: [{"nombre":"Álex"}]', limite: 'minutos de pantalla al día' },
    invento: {
      nombre: 'Tiempo de pantalla', icono: '📱', resumen: 'Los minutos de pantalla que le quedan hoy a cada niño',
      datos: { ninos: [{ nombre: 'Niño 1', usados: 0, extra: 0, dia: '$hoy' }], cual: 0, limite: 60 },
      calculos: {
        este: 'min(cual, cuenta(ninos) - 1)', actual: 'ninos[este]', usados_hoy: 'actual.dia == hoy() ? actual.usados : 0', extra_hoy: 'actual.dia == hoy() ? actual.extra : 0',
        quedan_min: 'max(0, limite + extra_hoy - usados_hoy)',
      },
      cronos: { rato: { segundos: 'quedan_min * 60', al_terminar: 'se_acabo' } },
      acciones: {
        encender: [{ crono: 'rato', orden: 'empieza' }],
        apagar: [{ haz: 'guardar' }],
        guardar: [
          { pon: 'ninos', fila: 'este', campo: 'usados', valor: 'redondea(usados_hoy + lleva(rato) / 60, 2)' }, { pon: 'ninos', fila: 'este', campo: 'extra', valor: 'extra_hoy' },
          { pon: 'ninos', fila: 'este', campo: 'dia', valor: 'hoy()' }, { crono: 'rato', orden: 'reinicia' },
        ],
        se_acabo: [{ haz: 'guardar' }, { suena: 'campana' }, { vibra: true }, { di: '{actual.nombre}, se ha acabado la pantalla por hoy' }],
        dar_diez_minutos: [{ si: 'en_marcha(rato)', haz: [{ haz: 'guardar' }, { pon: 'ninos', fila: 'este', campo: 'extra', valor: 'extra_hoy + 10' }, { crono: 'rato', orden: 'empieza' }], sino: [{ haz: 'guardar' }, { pon: 'ninos', fila: 'este', campo: 'extra', valor: 'extra_hoy + 10' }] }],
      },
      cuerpo: { forma: 'reloj', crono: 'rato' },
      pantalla: [
        quienEs('ninos', 'cual', { activo: 'no en_marcha(rato)', toca: [{ si: 'lleva(rato) > 0', haz: [{ haz: 'guardar' }] }, { pon: 'cual', valor: 'indice' }] }),
        { tipo: 'crono', crono: 'rato', etiqueta: "{quedan_min <= 0 ? 'Hoy ya no queda pantalla' : 'Le queda hoy a ' + actual.nombre}", botones: false },
        { tipo: 'boton', texto: 'Encender la pantalla', haz: 'encender', estilo: 'principal', si: 'no en_marcha(rato)', activo: 'quedan_min > 0' },
        { tipo: 'boton', texto: 'Apagar la pantalla', haz: 'apagar', estilo: 'principal', tono: 'coral', si: 'en_marcha(rato)' },
        { tipo: 'texto', estilo: 'nota', texto: "Hoy lleva {num(usados_hoy, 0)} min{extra_hoy > 0 ? ' · ' + extra_hoy + ' de regalo' : ''}" },
        { tipo: 'boton', texto: 'Darle 10 minutos más', haz: 'dar_diez_minutos', estilo: 'normal' },
        { tipo: 'grupo', titulo: 'Ajustes', piezas: [
          { tipo: 'contador', dato: 'limite', etiqueta: 'Minutos al día', min: '5', max: '600', paso: 5 },
          ...nombres('ninos', 'Añadir niño', { nombre: 'nuevo', usados: '0', extra: '0', dia: 'hoy()' }),
        ] },
      ],
      como_se_usa: 'Dale a encender cuando empiece y a apagar cuando lo deje. Mañana vuelve a tener el tiempo entero.',
    },
    pruebas: [
      { con: { ninos: ['Álex', 'Sara'], limite: 30 }, lee: ['Le queda hoy a Álex: 30:00', 'Sara'], pasos: [
        { pulsa: 'Encender la pantalla' }, { espera: 600 }, { lee: ['20:00', 'en marcha'] }, { pulsa: 'Apagar la pantalla' }, { lee: ['Hoy lleva 10 min', '20:00'] },
        { toca: 'Sara' }, { lee: ['Le queda hoy a Sara: 30:00', 'Hoy lleva 0 min'] }, { toca: 'Álex' }, { pulsa: 'Encender la pantalla' }, { espera: 1201 }, { lee: ['Hoy ya no queda pantalla', 'Hoy lleva 30 min', { efecto: 'di' }] },
        { pulsa: 'Darle 10 minutos más' }, { lee: ['Le queda hoy a Álex: 10:00'] },
      ] },
    ],
  },
  {
    id: 'aprender_horas',
    pide: [
      'Enseñar a mi hijo a leer el reloj', 'Aprender las horas', 'Qué hora marca el reloj de agujas', 'En punto y media para primero de primaria',
      'Practicar la hora con relojes', 'No sabe leer la hora en el reloj de agujas', 'Juego de las horas para niños',
    ],
    para: 'Aprender a leer la hora en un reloj de agujas: en punto y y media. No es una alarma ni un reloj.',
    ajusta: { nivel: "'En punto', 'Y media' o 'Las dos'", meta: 'aciertos para terminar' },
    invento: {
      nombre: 'Aprender las horas', icono: '🕒', resumen: 'Busca el reloj de agujas que marca la hora',
      datos: {
        nivel: 'En punto', meta: 10, h: 2, sorteo_media: false, primera: true, orden: [1, 0, 3, 2], respondida: false, elegida: '', aciertos: 0,
        enteras: ['🕐', '🕑', '🕒', '🕓', '🕔', '🕕', '🕖', '🕗', '🕘', '🕙', '🕚', '🕛'], medias: ['🕜', '🕝', '🕞', '🕟', '🕠', '🕡', '🕢', '🕣', '🕤', '🕥', '🕦', '🕧'],
        horas: ['La una', 'Las dos', 'Las tres', 'Las cuatro', 'Las cinco', 'Las seis', 'Las siete', 'Las ocho', 'Las nueve', 'Las diez', 'Las once', 'Las doce'],
      },
      calculos: {
        media_hora: "primera ? nivel == 'Y media' : sorteo_media", cola: "media_hora ? ' y media' : ' en punto'", bien: 'horas[h] + cola',
        opciones: 'mapa(orden, media_hora ? medias[resto(h + [0, 1, 11, 6][fila], 12)] : enteras[resto(h + [0, 1, 11, 6][fila], 12)])', aguja: 'media_hora ? medias[h] : enteras[h]',
      },
      acciones: {
        responder: [
          { pon: 'elegida', valor: 'fila' }, { pon: 'respondida', valor: 'verdadero' },
          { si: 'elegida == aguja', haz: [{ pon: 'aciertos', valor: 'aciertos + 1' }, { si: 'aciertos >= meta', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Ya sabes leer la hora!' }], sino: [{ suena: 'bien' }] }], sino: [{ suena: 'mal' }, { di: 'Ese no era. Busca el verde: {minusculas(bien)}' }] },
        ],
        otra: [
          { si: 'aciertos >= meta', haz: [{ pon: 'aciertos', valor: '0' }] },
          { pon: 'primera', valor: 'falso' }, { pon: 'h', valor: 'elige(filtra(rango(0, 11), fila != h))' }, { pon: 'sorteo_media', valor: "nivel == 'Y media' o (nivel == 'Las dos' y azar(1, 2) == 1)" },
          { pon: 'orden', valor: 'baraja([0, 1, 2, 3])' }, { pon: 'respondida', valor: 'falso' },
        ],
      },
      cuerpo: { forma: 'texto', texto: "{h + 1}{media_hora ? ':30' : ':00'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{bien}', tono: 'luz' },
        respuestas('opciones', 'aguja'),
        { tipo: 'texto', estilo: 'nota', texto: "La aguja corta dice la hora. La larga, si es en punto (arriba) o y media (abajo).", si: 'no respondida o elegida != aguja' },
        { tipo: 'boton', texto: "{aciertos >= meta ? 'Empezar otra vez' : 'Otro reloj'}", haz: 'otra', estilo: 'principal', activo: 'respondida' },
        { tipo: 'progreso', valor: 'aciertos', max: 'meta', etiqueta: '{aciertos} de {meta} aciertos', tono: 'verde' },
        { tipo: 'opciones', dato: 'nivel', opciones: ['En punto', 'Y media', 'Las dos'], al_cambiar: 'otra' },
      ],
      como_se_usa: 'Lee la hora de arriba y toca el reloj que la marca.',
    },
    pruebas: [
      { con: { nivel: 'Y media' }, lee: ['3:30', 'Las tres y media', '🕞', '🕟', '🕝', '🕤'], pasos: [{ toca: '🕞' }, { lee: ['1 de 10 aciertos'] }, { pulsa: 'Otro reloj' }, { lee: ['y media', '1 de 10'] }] },
      { con: { meta: 1 }, lee: ['3:00', 'Las tres en punto', '🕒'], pasos: [{ toca: '🕓' }, { lee: ['0 de 1', { efecto: 'di' }] }] },
    ],
  },
  {
    id: 'colores_formas',
    pide: [
      'Aprender los colores', 'Un juego de formas y colores para mi hija de dos años', 'Que aprenda el círculo, el cuadrado y el triángulo', 'Dónde está el rojo, para bebés',
      'Enseñar las figuras a un niño pequeño', 'Juego para niños de tres años', 'Toca el color que te digo', 'Los colores para la guarde',
    ],
    para: 'Para niños de 1 a 4 años: se oye un color o una forma y hay que tocarlo.',
    ajusta: { que: "'Colores' o 'Formas'" },
    invento: {
      nombre: 'Colores y formas', icono: '🎨', resumen: 'Escucha y toca el que te digo',
      datos: {
        que: 'Colores', orden: [2, 0, 3, 1], buscado: 0, acertado: false, bien: 0,
        cosas: [
          { nombre: 'rojo', dibujo: '🔴', clase: 'Colores' }, { nombre: 'azul', dibujo: '🔵', clase: 'Colores' }, { nombre: 'amarillo', dibujo: '🟡', clase: 'Colores' }, { nombre: 'verde', dibujo: '🟢', clase: 'Colores' },
          { nombre: 'naranja', dibujo: '🟠', clase: 'Colores' }, { nombre: 'morado', dibujo: '🟣', clase: 'Colores' }, { nombre: 'marrón', dibujo: '🟤', clase: 'Colores' }, { nombre: 'blanco', dibujo: '⚪', clase: 'Colores' },
          { nombre: 'círculo', dibujo: '🟢', clase: 'Formas' }, { nombre: 'cuadrado', dibujo: '🟦', clase: 'Formas' }, { nombre: 'triángulo', dibujo: '🔺', clase: 'Formas' }, { nombre: 'rombo', dibujo: '🔶', clase: 'Formas' },
          { nombre: 'corazón', dibujo: '💜', clase: 'Formas' }, { nombre: 'sol', dibujo: '🌞', clase: 'Formas' }, { nombre: 'luna', dibujo: '🌙', clase: 'Formas' }, { nombre: 'nube', dibujo: '☁️', clase: 'Formas' },
        ],
      },
      calculos: { grupo: 'filtra(cosas, clase == que)', meta: 'grupo[buscado]', opciones: 'mapa(orden, grupo[fila])' },
      acciones: {
        tocar: [{ si: 'nombre == meta.nombre', haz: [{ pon: 'acertado', valor: 'verdadero' }, { pon: 'bien', valor: 'bien + 1' }, { suena: 'bien' }, { di: '¡Sí! {meta.nombre}' }, { si: 'resto(bien, 5) == 0', haz: [{ celebra: true }] }], sino: [{ suena: 'mal' }, { di: 'Eso es {nombre}. Busca {meta.nombre}' }] }],
        otro: [{ pon: 'orden', valor: 'primeros(baraja(rango(0, cuenta(grupo) - 1)), 4)' }, { pon: 'buscado', valor: 'elige(filtra(orden, fila != buscado))' }, { pon: 'acertado', valor: 'falso' }, { di: 'Busca {meta.nombre}' }],
        repetir: [{ di: 'Busca {meta.nombre}' }],
      },
      cuerpo: { forma: 'emoji', emoji: "{acertado ? meta.dibujo : '🔍'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{acertado ? '¡Muy bien!' : 'Busca: ' + mayusculas(meta.nombre)}", tono: "acertado ? 'verde' : 'luz'" },
        { tipo: 'rejilla', de: 'opciones', columnas: 2, texto: '{dibujo}', tono: "acertado y nombre == meta.nombre ? 'verde' : 'normal'", activo: 'no acertado', toca: 'tocar' },
        { tipo: 'boton', texto: 'Otro', haz: 'otro', estilo: 'grande', tono: 'verde', si: 'acertado' },
        { tipo: 'boton', texto: 'Escuchar otra vez', haz: 'repetir', estilo: 'grande', si: 'no acertado' },
        { tipo: 'opciones', dato: 'que', opciones: ['Colores', 'Formas'], al_cambiar: 'otro' },
      ],
      como_se_usa: 'Yo digo un color y el peque lo toca. Con escuchar otra vez, lo repito.',
    },
    pruebas: [
      { lee: ['Busca: ROJO', '🔴 '], pasos: [{ toca: '🔵' }, { lee: ['Busca: ROJO', { efecto: 'di' }] }, { toca: '🔴' }, { lee: ['¡Muy bien!'] }, { pulsa: 'Otro' }, { lee: ['Busca:'] }] },
      { con: { que: 'Formas' }, lee: ['Busca: CÍRCULO', '🔺', '🟦', '🔶'], pasos: [{ toca: '🟢' }, { lee: ['¡Muy bien!'] }] },
    ],
  },
  {
    id: 'primera_letra',
    pide: [
      'Por qué letra empieza cada cosa', 'Que mi hijo aprenda las letras', 'Aprender a leer jugando', 'El abecedario para niños de cinco años',
      'Está empezando a leer y quiero que practique', 'Juego de letras con dibujos', 'Lectoescritura para infantil', 'Con qué letra empieza gato',
    ],
    para: 'Se ve un dibujo y el niño toca la letra por la que empieza. Para cuando empiezan a leer.',
    ajusta: { meta: 'palabras para terminar' },
    invento: {
      nombre: 'La primera letra', icono: '🔤', resumen: 'Mira el dibujo y toca su primera letra',
      datos: {
        cual: 0, meta: 10, letras: ['M', 'G', 'P', 'S'], respondida: false, elegida: '', aciertos: 0, vistas: [], abecedario: ['A', 'E', 'I', 'O', 'U', 'M', 'P', 'S', 'L', 'T', 'N', 'D', 'R', 'F'],
        cosas: [
          { p: 'GATO', d: '🐱' }, { p: 'PERRO', d: '🐶' }, { p: 'LEÓN', d: '🦁' }, { p: 'MONO', d: '🐵' }, { p: 'RANA', d: '🐸' }, { p: 'TIGRE', d: '🐯' }, { p: 'ELEFANTE', d: '🐘' }, { p: 'OSO', d: '🐻' }, { p: 'ABEJA', d: '🐝' }, { p: 'FOCA', d: '🦭' },
          { p: 'UVAS', d: '🍇' }, { p: 'MANZANA', d: '🍎' }, { p: 'PLÁTANO', d: '🍌' }, { p: 'FRESA', d: '🍓' }, { p: 'LIMÓN', d: '🍋' }, { p: 'TOMATE', d: '🍅' }, { p: 'SOL', d: '🌞' }, { p: 'LUNA', d: '🌙' }, { p: 'NUBE', d: '☁️' }, { p: 'ESTRELLA', d: '⭐' },
          { p: 'ÁRBOL', d: '🌳' }, { p: 'FLOR', d: '🌸' }, { p: 'CASA', d: '🏠' }, { p: 'DADO', d: '🎲' }, { p: 'ISLA', d: '🏝️' }, { p: 'IMÁN', d: '🧲' }, { p: 'UNICORNIO', d: '🦄' }, { p: 'DINOSAURIO', d: '🦕' }, { p: 'SETA', d: '🍄' }, { p: 'NARIZ', d: '👃' }, { p: 'OREJA', d: '👂' }, { p: 'RATÓN', d: '🐭' },
        ],
      },
      calculos: { cosa: 'cosas[cual]', bien: "sustituye(trozo(cosa.p, 0, 1), 'Á', 'A')" },
      acciones: {
        responder: [
          { pon: 'elegida', valor: 'fila' }, { pon: 'respondida', valor: 'verdadero' }, { di: '{minusculas(cosa.p)}' },
          { si: 'elegida == bien', haz: [{ pon: 'aciertos', valor: 'aciertos + 1' }, { si: 'aciertos >= meta', haz: [{ celebra: true }, { suena: 'fanfarria' }], sino: [{ suena: 'bien' }] }], sino: [{ suena: 'mal' }] },
        ],
        otra: [
          { si: 'aciertos >= meta', haz: [{ pon: 'aciertos', valor: '0' }] },
          { anade: 'vistas', valor: 'cual' }, { si: 'cuenta(vistas) >= cuenta(cosas)', haz: [{ pon: 'vistas', valor: '[cual]' }] },
          { pon: 'cual', valor: 'elige(filtra(rango(0, cuenta(cosas) - 1), no contiene(vistas, fila)))' },
          { pon: 'letras', valor: 'baraja(une(bien, primeros(baraja(filtra(abecedario, fila != bien)), 3)))' }, { pon: 'respondida', valor: 'falso' },
        ],
      },
      cuerpo: { forma: 'emoji', emoji: '{cosa.d}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cosa.d} {respondida ? cosa.p : '¿Por qué letra empieza?'}", tono: "no respondida ? 'normal' : elegida == bien ? 'verde' : 'luz'" },
        respuestas('letras', 'bien', 4),
        { tipo: 'boton', texto: 'Otro dibujo', haz: 'otra', estilo: 'principal', activo: 'respondida' },
        { tipo: 'progreso', valor: 'aciertos', max: 'meta', etiqueta: '{aciertos} de {meta} aciertos', tono: 'verde' },
        { tipo: 'contador', dato: 'meta', etiqueta: 'Aciertos para terminar', min: '3', max: '30' },
      ],
      como_se_usa: 'Mira el dibujo y toca la letra por la que empieza.',
    },
    pruebas: [
      { lee: ['🐱', '¿Por qué letra empieza?', { no: 'GATO' }], pasos: [{ toca: 'G' }, { lee: ['GATO', '1 de 10 aciertos'] }, { pulsa: 'Otro dibujo' }, { lee: ['¿Por qué letra empieza?', '1 de 10'] }] },
      { con: { meta: 3 }, pasos: [{ toca: 'P' }, { lee: ['GATO', '0 de 3 aciertos'] }] },
    ],
  },
  {
    id: 'animales_sonidos',
    pide: [
      'Cómo hace la vaca', 'Los sonidos de los animales para mi bebé', 'Animales de la granja', 'Qué dice el perro, qué dice el gato',
      'Algo para entretener al niño de dos años', 'Juego de animales para pequeños', 'Adivina qué animal hace muuu', 'Onomatopeyas de animales',
    ],
    para: 'Se toca un animal y se oye qué dice; también se puede jugar a adivinar cuál es. Para los más pequeños.',
    ajusta: {},
    invento: {
      nombre: 'Qué dicen los animales', icono: '🐮', resumen: 'Toca un animal y escucha qué dice',
      datos: {
        cual: 0, jugando: false, buscado: 2, acertado: false,
        animales: [
          { n: 'La vaca', d: '🐮', s: 'muuu' }, { n: 'El perro', d: '🐶', s: 'guau, guau' }, { n: 'El gato', d: '🐱', s: 'miau' }, { n: 'La oveja', d: '🐑', s: 'beee' }, { n: 'El cerdo', d: '🐷', s: 'oinc, oinc' }, { n: 'La gallina', d: '🐔', s: 'co, co, co' },
          { n: 'El pato', d: '🦆', s: 'cua, cua' }, { n: 'El caballo', d: '🐴', s: 'hiii, hiii' }, { n: 'La rana', d: '🐸', s: 'croac, croac' }, { n: 'El león', d: '🦁', s: 'groaaar' }, { n: 'La abeja', d: '🐝', s: 'bzzz, bzzz' }, { n: 'El búho', d: '🦉', s: 'uuu, uuu' },
        ],
      },
      calculos: { este: 'animales[cual]', meta: 'animales[buscado]' },
      acciones: {
        tocar: [{ si: 'jugando y no acertado', haz: [{ si: 'indice == buscado', haz: [{ pon: 'cual', valor: 'indice' }, { pon: 'acertado', valor: 'verdadero' }, { celebra: true }, { di: '¡Sí! {este.n} hace {este.s}' }], sino: [{ suena: 'mal' }, { di: '{n} hace {s}. ¿Quién hace {meta.s}?' }] }], sino: [{ pon: 'jugando', valor: 'falso' }, { pon: 'cual', valor: 'indice' }, { di: '{este.n} hace {este.s}' }] }],
        adivina_quien: [{ pon: 'buscado', valor: 'elige(filtra(rango(0, 11), fila != buscado))' }, { pon: 'jugando', valor: 'verdadero' }, { pon: 'acertado', valor: 'falso' }, { di: '¿Quién hace {meta.s}?' }],
        dejar_de_jugar: [{ pon: 'jugando', valor: 'falso' }],
      },
      cuerpo: { forma: 'emoji', emoji: "{jugando y no acertado ? '👂' : este.d}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{jugando y no acertado ? '¿Quién hace «' + meta.s + '»?' : este.n + ' hace «' + este.s + '»'}", tono: "jugando y acertado ? 'verde' : 'luz'" },
        { tipo: 'rejilla', de: 'animales', columnas: 4, texto: '{d}', tono: "no jugando y indice == cual ? 'luz' : jugando y acertado y indice == buscado ? 'verde' : 'normal'", toca: 'tocar' },
        { tipo: 'boton', texto: "{jugando y acertado ? '¡Otra!' : 'Adivina quién es'}", haz: 'adivina_quien', estilo: 'principal', si: 'no jugando o acertado' },
        { tipo: 'boton', texto: 'Dejar de jugar', haz: 'dejar_de_jugar', si: 'jugando y no acertado' },
      ],
      como_se_usa: 'Toca un animal y te digo cómo hace.',
    },
    pruebas: [
      { lee: ['La vaca hace «muuu»', '🐮'], pasos: [{ toca: '🦁' }, { lee: ['El león hace «groaaar»', { efecto: 'di' }] }, { pulsa: 'Adivina quién es' }, { lee: ['¿Quién hace', '👂'] }, { pulsa: 'Dejar de jugar' }, { lee: ['El león hace'] }] },
    ],
  },
  {
    id: 'cuento_elecciones',
    pide: [
      'Cuéntame un cuento en el que yo elijo', 'Un cuento para dormir a los niños', 'Cuento interactivo', 'Elige tu propia aventura para niños',
      'Una historia de dragones con mi hija de protagonista', 'Que el niño decida qué pasa en el cuento', 'Un cuento del espacio donde salga Teo', 'Historia con varios finales',
    ],
    para: 'Dos cuentos cortos (un dragón y el espacio) en los que el niño elige lo que pasa, con varios finales y su nombre dentro.',
    ajusta: { nombre: 'el nombre del protagonista', cuento: "'El dragón' o 'El espacio'" },
    invento: {
      nombre: 'Cuento en el que eliges', icono: '📖', resumen: 'Tú decides cómo sigue la historia',
      datos: {
        nombre: 'Chispa', cuento: 'El dragón', paso: 1, camino: [],
        hojas: [
          { c: 'El dragón', n: 1, d: '🌲', t: 'Una tarde, NOMBRE encontró en el bosque un huevo enorme, calentito y de color azul. De pronto, el huevo hizo «crac».', a: 'Acercarse', x: 2, b: 'Esconderse', z: 3 },
          { c: 'El dragón', n: 2, d: '🐲', t: 'Salió un dragón pequeñito, estornudó y le quemó un poco el flequillo a NOMBRE. Tenía mucha hambre.', a: 'Darle la merienda', x: 4, b: 'Buscar a su mamá', z: 5 },
          { c: 'El dragón', n: 3, d: '🌳', t: 'Desde detrás de un árbol, NOMBRE oyó un llanto muy flojito. Alguien se había quedado solo.', a: 'Ir a consolarlo', x: 2, b: 'Cantarle desde lejos', z: 6 },
          { c: 'El dragón', n: 4, d: '🥪', t: 'El dragón se comió el bocadillo, la servilleta y casi un zapato. Después movió las alas, muy contento.', a: 'Subirse a volar', x: 7, b: 'Enseñarle a jugar', z: 8 },
          { c: 'El dragón', n: 5, d: '⛰️', t: 'En lo alto de la montaña brillaban dos ojos grandes como lunas. Era la mamá dragona, y parecía preocupada.', a: 'Saludar con la mano', x: 9, b: 'Hacerle un regalo', z: 10 },
          { c: 'El dragón', n: 6, d: '🎵', t: 'NOMBRE cantó una nana. El llanto paró, y una vocecita empezó a cantar también. ¡Era un dragón recién nacido!', a: 'Cantar más fuerte', x: 9, b: 'Compartir la merienda', z: 4 },
          { c: 'El dragón', n: 7, d: '☁️', t: 'Volaron tan alto que tocaron las nubes: saben a algodón de azúcar. Desde ese día, NOMBRE tiene un amigo que vive en el cielo. FIN', a: '', x: 0, b: '', z: 0 },
          { c: 'El dragón', n: 8, d: '⚽', t: 'Jugaron al fútbol hasta que se puso el sol. El dragón era un portero buenísimo, pero quemó tres balones. FIN', a: '', x: 0, b: '', z: 0 },
          { c: 'El dragón', n: 9, d: '🐉', t: 'La mamá dragona sonrió y encendió mil lucecitas en el cielo para dar las gracias. Fue la fiesta más bonita del bosque. FIN', a: '', x: 0, b: '', z: 0 },
          { c: 'El dragón', n: 10, d: '🌼', t: 'NOMBRE le puso una corona de flores. La dragona le dio una escama azul que brilla cuando tienes miedo. Y ya nunca hubo noches oscuras. FIN', a: '', x: 0, b: '', z: 0 },
          { c: 'El espacio', n: 1, d: '🚀', t: 'Aquella noche había un cohete en el jardín, con la puerta abierta. Dentro, un cartel decía: «NOMBRE, te esperábamos».', a: 'Ir a la Luna', x: 2, b: 'Ir a un planeta raro', z: 3 },
          { c: 'El espacio', n: 2, d: '🌙', t: 'La Luna estaba llena de agujeros y, en uno de ellos, alguien roncaba muy fuerte.', a: 'Mirar en el agujero', x: 4, b: 'Dar saltos gigantes', z: 5 },
          { c: 'El espacio', n: 3, d: '🪐', t: 'Era un planeta de gelatina: todo temblaba. Un ser verde con tres ojos le ofreció una cuchara.', a: 'Probar el planeta', x: 6, b: 'Saludar al ser verde', z: 7 },
          { c: 'El espacio', n: 4, d: '🐻', t: 'Era un oso blanco que había subido buscando silencio. «Aquí tampoco se puede dormir», dijo, y se rascó la barriga.', a: 'Contarle un cuento', x: 8, b: 'Llevarlo a casa', z: 9 },
          { c: 'El espacio', n: 5, d: '⭐', t: 'NOMBRE saltó tan alto que cogió una estrella. Estaba tibia y hacía cosquillas en las manos.', a: 'Guardarla', x: 10, b: 'Devolverla al cielo', z: 11 },
          { c: 'El espacio', n: 6, d: '🍮', t: 'Sabía a fresa. NOMBRE comió tanta que hizo un túnel y salió por el otro lado del planeta. ¡Todos aplaudieron! FIN', a: '', x: 0, b: '', z: 0 },
          { c: 'El espacio', n: 7, d: '👽', t: 'Se llamaba Blu y nunca había visto la Tierra. NOMBRE le enseñó a decir «hola», y ahora se escriben cartas con luz. FIN', a: '', x: 0, b: '', z: 0 },
          { c: 'El espacio', n: 8, d: '💤', t: 'A mitad del cuento, el oso ya dormía. Y a NOMBRE también se le cerraron los ojos, con la Tierra azul al fondo. FIN', a: '', x: 0, b: '', z: 0 },
          { c: 'El espacio', n: 9, d: '🏠', t: 'El oso durmió debajo de la cama de NOMBRE toda la noche. Por la mañana solo quedaba una huella con polvo de luna. FIN', a: '', x: 0, b: '', z: 0 },
          { c: 'El espacio', n: 10, d: '✨', t: 'Al llegar a casa, NOMBRE puso la estrella en la mesilla. Desde entonces, su cuarto nunca está del todo oscuro. FIN', a: '', x: 0, b: '', z: 0 },
          { c: 'El espacio', n: 11, d: '🌟', t: 'La estrella dio las gracias con un guiño. Si miras por la ventana, hay una que brilla más que las demás: esa es. FIN', a: '', x: 0, b: '', z: 0 },
        ],
      },
      calculos: { hoja: 'busca(hojas, c == cuento y n == paso)', texto: "sustituye(hoja.t, 'NOMBRE', nombre)", final: "hoja.a == ''" },
      acciones: {
        leer: [{ di: '{texto}' }],
        opcion_uno: [{ si: 'no final', haz: [{ anade: 'camino', valor: 'paso' }, { pon: 'paso', valor: 'hoja.x' }, { haz: 'cuenta_hoja' }] }],
        opcion_dos: [{ si: 'no final', haz: [{ anade: 'camino', valor: 'paso' }, { pon: 'paso', valor: 'hoja.z' }, { haz: 'cuenta_hoja' }] }],
        cuenta_hoja: [{ haz: 'leer' }, { si: 'final', haz: [{ celebra: true }] }],
        pagina_anterior: [{ si: 'cuenta(camino) > 0', haz: [{ pon: 'paso', valor: 'camino[-1]' }, { quita: 'camino', fila: '-1' }] }],
        empezar: [{ pon: 'paso', valor: '1' }, { vacia: 'camino' }, { haz: 'leer' }],
      },
      cuerpo: { forma: 'emoji', emoji: '{hoja.d}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: '{texto}' },
        { tipo: 'boton', texto: '{hoja.a}', haz: 'opcion_uno', estilo: 'grande', tono: 'luz', si: 'no final' },
        { tipo: 'boton', texto: '{hoja.b}', haz: 'opcion_dos', estilo: 'grande', tono: 'azul', si: 'no final' },
        { tipo: 'boton', texto: 'Empezar de nuevo', haz: 'empezar', estilo: 'principal', si: 'final' },
        { tipo: 'fila', piezas: [{ tipo: 'boton', texto: 'Léemelo', haz: 'leer' }, { tipo: 'boton', texto: 'Página anterior', haz: 'pagina_anterior', activo: 'cuenta(camino) > 0' }] },
        { tipo: 'opciones', dato: 'cuento', opciones: ['El dragón', 'El espacio'], etiqueta: 'Cuento', al_cambiar: 'empezar' },
        { tipo: 'campo', dato: 'nombre', etiqueta: 'Protagonista' },
      ],
      como_se_usa: 'Dale a léemelo y luego elige lo que pasa.',
    },
    pruebas: [
      { con: { nombre: 'Teo', cuento: 'El espacio' }, lee: ['Teo, te esperábamos', 'Ir a la Luna', '🚀', { no: 'NOMBRE' }], pasos: [{ pulsa: 'Ir a la Luna' }, { lee: ['alguien roncaba', { efecto: 'di' }] }, { pulsa: 'Mirar en el agujero' }, { pulsa: 'Contarle un cuento' }, { lee: ['a Teo también se le cerraron los ojos', 'Empezar de nuevo', { efecto: 'celebra' }] }, { pulsa: 'Página anterior' }, { lee: ['Era un oso blanco'] }] },
      { con: { nombre: 'Alma' }, pasos: [{ pulsa: 'Esconderse' }, { pulsa: 'Cantarle desde lejos' }, { lee: ['Alma cantó una nana', '🎵'] }] },
    ],
  },
  {
    id: 'diario_bebe',
    pide: [
      'Apuntar las tomas del bebé', 'Cuándo fue la última toma', 'Diario del recién nacido: tomas, pañales y sueño', 'Llevar la cuenta de los pañales',
      'De qué pecho le toca ahora', 'Cuánto ha dormido hoy la niña', 'Biberones cada tres horas', 'Acabamos de tener un bebé y no nos acordamos de nada',
    ],
    para: 'Apuntar de un toque las tomas, los pañales y el sueño de un bebé, y ver cuánto hace de la última. No sirve para el peso ni la altura.',
    ajusta: { nombre: 'el nombre del bebé', ml: 'mililitros de cada biberón', cada: 'horas entre tomas' },
    invento: {
      nombre: 'Diario del bebé', icono: '🍼', resumen: 'Tomas, pañales y sueño, de un toque',
      datos: {
        nombre: '', ml: 120, cada: 3, antes: 0, duerme_desde: 0, apuntes: [],
        botones: [{ que: 'Pecho izquierdo', d: '🤱', clase: 'toma' }, { que: 'Pecho derecho', d: '🤱', clase: 'toma' }, { que: 'Biberón', d: '🍼', clase: 'toma' }, { que: 'Pis', d: '💧', clase: 'panal' }, { que: 'Caca', d: '💩', clase: 'panal' }, { que: 'Sueño', d: '😴', clase: 'sueno' }],
      },
      calculos: {
        ahora_min: "dias_entre('2026-01-01', hoy()) * 1440 + minutos_entre('00:00', hora())", tomas: "filtra(apuntes, clase == 'toma')", ultima: 'cuenta(tomas) > 0 ? el_mayor(tomas, momento) : nada',
        hace: 'cuenta(tomas) > 0 ? max(0, ahora_min - ultima.momento) : 0', de_hoy: 'filtra(apuntes, dia == hoy())', duerme: 'duerme_desde > 0', lleva_dormido: 'duerme ? max(0, ahora_min - duerme_desde) : 0',
        dormido_hoy: "suma(filtra(de_hoy, clase == 'sueno'), minutos)",
      },
      acciones: {
        apuntar: [
          { si: "clase == 'sueno'", haz: [
            { si: 'duerme', haz: [{ haz: 'despertar' }], sino: [{ haz: 'dormir' }] },
          ], sino: [{ anade: 'apuntes', al_principio: true, fila: { que: "que + (que == 'Biberón' ? ' · ' + ml + ' ml' : '')", clase: 'clase', d: 'd', dia: 'antes > minutos_entre(\'00:00\', hora()) ? suma_dias(hoy(), -1) : hoy()', hora: 'suma_minutos(hora(), -antes)', momento: 'ahora_min - antes', minutos: '0' } }, { suena: 'bien' }] },
          { pon: 'apuntes', valor: 'primeros(apuntes, 300)' }, { pon: 'antes', valor: '0' },
        ],
        dormir: [{ si: 'no duerme', haz: [{ pon: 'duerme_desde', valor: 'ahora_min - antes' }, { suena: 'toque' }] }],
        despertar: [{ si: 'duerme', haz: [{ anade: 'apuntes', al_principio: true, fila: { que: "'Ha dormido'", clase: "'sueno'", d: "'😴'", dia: 'hoy()', hora: 'suma_minutos(hora(), -antes)', momento: 'ahora_min - antes', minutos: 'max(0, lleva_dormido - antes)' } }, { pon: 'duerme_desde', valor: '0' }, { suena: 'bien' }] }],
      },
      cuerpo: { forma: 'emoji', emoji: "{duerme ? '😴' : '👶'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', tono: 'luz', texto: "{cuenta(tomas) == 0 ? 'Todavía no hay ninguna toma' : 'Última toma' + (nombre != '' ? ' de ' + nombre : '') + ' hace ' + (hace >= 60 ? suelo(hace / 60) + ' h ' : '') + resto(hace, 60) + ' min'}" },
        { tipo: 'texto', estilo: 'nota', si: 'cuenta(tomas) > 0', texto: "{ultima.que}. La siguiente, sobre las {suma_minutos(ultima.hora, cada * 60)}" },
        { tipo: 'rejilla', de: 'botones', columnas: 3, texto: "{d} {clase == 'sueno' ? (duerme ? 'Se despierta' : 'Se duerme') : que}", tono: "clase == 'sueno' y duerme ? 'azul' : 'normal'", toca: 'apuntar' },
        { tipo: 'contador', dato: 'antes', etiqueta: 'Ha sido hace (min)', min: '0', max: '720', paso: 5 },
        { tipo: 'fila', piezas: [
          { tipo: 'cifra', etiqueta: 'Tomas hoy', valor: "cuenta(de_hoy, clase == 'toma')" }, { tipo: 'cifra', etiqueta: 'Pañales hoy', valor: "cuenta(de_hoy, clase == 'panal')" },
          { tipo: 'cifra', etiqueta: 'Sueño hoy', valor: "suelo((dormido_hoy + lleva_dormido) / 60) + ' h ' + resto(dormido_hoy + lleva_dormido, 60)" },
        ] },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Apuntado', piezas: [{ tipo: 'lista', de: 'apuntes', texto: "{d} {que}{clase == 'sueno' ? ' ' + suelo(minutos / 60) + ' h ' + resto(minutos, 60) + ' min' : ''}", derecha: "{dia == hoy() ? hora : fecha(dia) + ' ' + hora}", quitar: true, vacia: 'Toca un botón para apuntar lo primero' }] },
          { titulo: 'Ajustes', piezas: [{ tipo: 'campo', dato: 'nombre', etiqueta: 'Nombre del bebé' }, { tipo: 'contador', dato: 'ml', etiqueta: 'Mililitros del biberón', min: '10', max: '400', paso: 10 }, { tipo: 'contador', dato: 'cada', etiqueta: 'Horas entre tomas', min: '1', max: '8', paso: 0.5 }] },
        ] },
      ],
      como_se_usa: 'Toca lo que acaba de pasar y queda apuntado con su hora.',
    },
    pruebas: [
      { con: { ml: 90, cada: 3 }, lee: ['Todavía no hay ninguna toma', 'Tomas hoy: 0'], pasos: [
        { toca: 'Biberón' }, { lee: ['Biberón · 90 ml', 'La siguiente, sobre las 15:00', 'Tomas hoy: 1'] }, { espera: 4500 }, { lee: ['Última toma hace 1 h 15 min'] },
        { toca: 'Se duerme' }, { espera: 5400 }, { lee: ['Se despierta', 'Sueño hoy: 1 h 30', '😴'] }, { toca: 'Se despierta' }, { lee: ['Ha dormido 1 h 30 min', 'Se duerme', 'Sueño hoy: 1 h 30'] },
        { pon: 'Ha sido hace (min)', valor: 30 }, { toca: 'Caca' }, { lee: ['💩 Caca · 14:15', 'Pañales hoy: 1', 'Ha sido hace (min): 0'] },
      ] },
    ],
  },
  {
    id: 'mochila_cole',
    pide: [
      'Qué tiene que llevar mañana en la mochila', 'La mochila del cole', 'Los martes gimnasia y los jueves flauta', 'Siempre se le olvida algo para el colegio',
      'Preparar la mochila cada noche', 'Material que hay que llevar cada día a clase', 'Que no se le olvide el chándal', 'Lista de lo que va en la mochila según el día',
    ],
    para: 'Lo que hay que meter en la mochila según el día de la semana, para ir tachándolo. No es el horario de clases.',
    ajusta: { cosas: 'qué lleva y qué día; dia es "Todos" o el día en minúsculas: [{"que":"Chándal","dia":"martes"}]' },
    invento: {
      nombre: 'Mochila del cole', icono: '🎒', resumen: 'Lo que hay que meter en la mochila cada día',
      datos: { elegido: '', dias: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes'], cosas: [{ que: 'Estuche', dia: 'Todos', hecho: false }, { que: 'Agenda', dia: 'Todos', hecho: false }, { que: 'Botella de agua', dia: 'Todos', hecho: false }, { que: 'Almuerzo', dia: 'Todos', hecho: false }] },
      calculos: {
        proximo: "dia_semana(hora() >= '10:00' ? suma_dias(hoy(), 1) : hoy())", para_el: "elegido != '' ? elegido : contiene(dias, proximo) ? proximo : 'lunes'",
        tocan: "filtra(cosas, dia == 'Todos' o dia == para_el)", dentro: 'cuenta(tocan, hecho)', lista_ya: 'cuenta(tocan) > 0 y dentro == cuenta(tocan)',
      },
      acciones: { vaciar_mochila: [{ cada: 'cosas', haz: [{ pon: 'cosas', fila: 'indice', campo: 'hecho', valor: 'falso' }] }] },
      cuerpo: { forma: 'emoji', emoji: "{lista_ya ? '✅' : '🎒'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{lista_ya ? '¡Mochila lista para el ' : 'Para el '}{para_el}{lista_ya ? '!' : ''}", tono: "lista_ya ? 'verde' : 'luz'" },
        { tipo: 'rejilla', de: 'dias', columnas: 5, texto: "{fila == 'miércoles' ? 'X' : mayusculas(trozo(fila, 0, 1))}", tono: "fila == para_el ? 'luz' : 'normal'", toca: [{ pon: 'elegido', valor: 'fila' }, { haz: 'vaciar_mochila' }] },
        { tipo: 'lista', de: 'tocan', texto: '{que}', detalle: "{dia == 'Todos' ? '' : 'Solo los ' + dia}", marca: 'hecho', quitar: true, vacia: 'Añade lo que lleva' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué más' }, { id: 'dia', etiqueta: 'Qué día', tipo: 'opciones', opciones: "une('Todos', dias)", inicial: "'Todos'" }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { que: 'que', dia: 'dia', hecho: 'falso' } }] },
        { tipo: 'boton', texto: 'Vaciar la mochila', haz: 'vaciar_mochila', estilo: 'suave', activo: 'alguna(cosas, hecho)' },
      ],
      como_se_usa: 'Elige el día y tacha lo que ya está dentro.',
    },
    pruebas: [
      { con: { cosas: [{ que: 'Libro de mates', dia: 'Todos' }, { que: 'Chándal', dia: 'martes' }, { que: 'Flauta', dia: 'jueves' }] }, pasos: [
        { toca: 'M' }, { lee: ['Para el martes', 'Chándal', 'Solo los martes', { no: 'Flauta' }] }, { marca: 'Chándal' }, { marca: 'Libro' }, { lee: ['¡Mochila lista para el martes!'] },
        { toca: 'J' }, { lee: ['Para el jueves', '[ ] Flauta', '[ ] Libro de mates', { no: 'Chándal' }] }, { envia: 'Añadir', valores: { que: 'Fruta', dia: 'jueves' } }, { lee: ['Fruta'] },
      ] },
    ],
  },
  {
    id: 'menu_cole',
    pide: [
      'Qué hay hoy de comer en el cole', 'Apunta el menú del comedor', 'Qué le hago de cena si ha comido lentejas', 'El menú escolar de la semana',
      'Cenas que no repitan lo del comedor', 'Los lunes come pasta y los martes pescado en el colegio', 'Ideas de cena según lo que comen los niños en el cole',
    ],
    para: 'El menú del comedor del cole de cada día y una idea de cena que lo complete. No es un planificador de comidas de toda la familia.',
    ajusta: { dias: 'el menú; grupo es Pasta o arroz, Legumbres, Carne, Pescado o Huevo: [{"dia":"lunes","comida":"Lentejas","grupo":"Legumbres"}]' },
    invento: {
      nombre: 'Menú del cole', icono: '🍽️', resumen: 'Qué comen en el cole y qué darles de cena',
      datos: {
        elegido: '', idea: 0, semana: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes'],
        dias: [{ dia: 'lunes', comida: '', grupo: '' }, { dia: 'martes', comida: '', grupo: '' }, { dia: 'miércoles', comida: '', grupo: '' }, { dia: 'jueves', comida: '', grupo: '' }, { dia: 'viernes', comida: '', grupo: '' }],
        cenas: [
          { grupo: 'Pasta o arroz', c: 'Merluza al horno con calabacín' }, { grupo: 'Pasta o arroz', c: 'Tortilla francesa y ensalada de tomate' }, { grupo: 'Pasta o arroz', c: 'Crema de calabaza y pavo a la plancha' },
          { grupo: 'Legumbres', c: 'Crema de verduras y tortilla' }, { grupo: 'Legumbres', c: 'Pescado a la plancha con judías verdes' }, { grupo: 'Legumbres', c: 'Sopa de fideos y revuelto de champiñones' },
          { grupo: 'Carne', c: 'Salmón con brócoli' }, { grupo: 'Carne', c: 'Tortilla de calabacín y ensalada' }, { grupo: 'Carne', c: 'Puré de verduras y bacalao' },
          { grupo: 'Pescado', c: 'Pollo a la plancha con zanahoria' }, { grupo: 'Pescado', c: 'Huevos revueltos con espárragos' }, { grupo: 'Pescado', c: 'Ensalada de garbanzos con tomate' },
          { grupo: 'Huevo', c: 'Pescado al vapor con patata y verdura' }, { grupo: 'Huevo', c: 'Hummus con palitos de zanahoria y sopa' }, { grupo: 'Huevo', c: 'Pavo con calabacín a la plancha' },
        ],
      },
      calculos: {
        dia_hoy: 'dia_semana(hoy())', cual: "elegido != '' ? elegido : contiene(semana, dia_hoy) ? dia_hoy : 'lunes'", menu: 'busca(dias, dia == cual)', sirven: 'filtra(cenas, grupo == menu.grupo)',
        cena: "cuenta(sirven) > 0 ? sirven[resto(idea + posicion(semana, fila == cual), cuenta(sirven))].c : ''",
      },
      acciones: { otra_cena: [{ pon: 'idea', valor: 'idea + 1' }] },
      cuerpo: { forma: 'emoji', emoji: "{menu.grupo == 'Pescado' ? '🐟' : menu.grupo == 'Carne' ? '🍗' : menu.grupo == 'Huevo' ? '🍳' : menu.grupo == 'Pasta o arroz' ? '🍝' : menu.grupo == 'Legumbres' ? '🍲' : '🍽️'}" },
      pantalla: [
        { tipo: 'rejilla', de: 'semana', columnas: 5, texto: "{fila == 'miércoles' ? 'X' : mayusculas(trozo(fila, 0, 1))}", tono: "fila == cual ? 'luz' : 'normal'", toca: [{ pon: 'elegido', valor: 'fila' }] },
        { tipo: 'repite', de: 'filtra(dias, dia == cual)', piezas: [
          { tipo: 'campo', dato: 'fila.comida', etiqueta: 'El {dia} comen en el cole', pista: 'Copia aquí el menú' },
          { tipo: 'opciones', dato: 'fila.grupo', etiqueta: 'El plato fuerte es de', opciones: ['Pasta o arroz', 'Legumbres', 'Carne', 'Pescado', 'Huevo'] },
        ] },
        { tipo: 'cifra', etiqueta: 'Para cenar', valor: 'cena', tono: 'verde', si: "cena != ''" },
        { tipo: 'boton', texto: 'Otra idea de cena', haz: 'otra_cena', si: "cena != ''" },
        { tipo: 'grupo', titulo: 'La semana', piezas: [{ tipo: 'tabla', de: 'dias', columnas: [{ titulo: 'Día', texto: '{dia}' }, { titulo: 'Comida', texto: "{comida == '' ? 'Sin apuntar' : comida}" }] }] },
      ],
      como_se_usa: 'Apunta lo que comen cada día y te doy una cena que lo complete.',
    },
    pruebas: [
      { con: { dias: [{ dia: 'lunes', comida: 'Lentejas', grupo: 'Legumbres' }, { dia: 'martes', comida: 'Pollo asado', grupo: 'Carne' }, { dia: 'miércoles', comida: 'Macarrones', grupo: 'Pasta o arroz' }] }, lee: ['Lentejas', 'Pollo asado', 'Macarrones'],
        pasos: [{ toca: 'L' }, { lee: ['El lunes comen en el cole: Lentejas', 'Para cenar: Crema de verduras y tortilla', '🍲'] }, { pulsa: 'Otra idea de cena' }, { lee: ['Pescado a la plancha con judías verdes'] }] },
      { pasos: [{ toca: 'J' }, { lee: ['El jueves', 'Sin apuntar', { no: 'Para cenar' }] }, { pon: 'El plato fuerte es de', valor: 'Pescado' }, { lee: ['Para cenar: Pollo a la plancha con zanahoria', '🐟'] }] },
    ],
  },
  {
    id: 'dictado_palabras',
    pide: [
      'Hazle un dictado a mi hijo', 'Dictado de palabras con b y v', 'Tiene muchas faltas de ortografía, que practique', 'Dicta estas palabras: huevo, jirafa y abeja',
      'Palabras difíciles para tercero de primaria', 'Practicar la ortografía oyendo palabras', 'Lee palabras en voz alta y que las escriba el niño', 'Palabras con hache',
    ],
    para: 'Dicta palabras en voz alta, una a una, y comprueba si están bien escritas. Se le pueden dar las palabras.',
    ajusta: { palabras: 'las palabras que se dictan: [{"p":"huevo"}]', regla: "'Todas', 'b y v', 'g y j', 'h' o 'll e y' (solo con las palabras que ya trae)" },
    invento: {
      nombre: 'Dictado de palabras', icono: '✏️', resumen: 'Escucha la palabra y escríbela sin faltas',
      datos: {
        regla: 'Todas', va: 0, escrito: '', estado: '', bien: 0, falladas: [],
        palabras: [
          { p: 'caballo', r: 'b y v' }, { p: 'hormiga', r: 'h' }, { p: 'gente', r: 'g y j' }, { p: 'lluvia', r: 'll e y' }, { p: 'vaca', r: 'b y v' }, { p: 'jirafa', r: 'g y j' }, { p: 'huevo', r: 'h' }, { p: 'payaso', r: 'll e y' },
          { p: 'abuelo', r: 'b y v' }, { p: 'zanahoria', r: 'h' }, { p: 'recoger', r: 'g y j' }, { p: 'silla', r: 'll e y' }, { p: 'nieve', r: 'b y v' }, { p: 'almohada', r: 'h' }, { p: 'viaje', r: 'g y j' }, { p: 'ayuda', r: 'll e y' },
          { p: 'nube', r: 'b y v' }, { p: 'hielo', r: 'h' }, { p: 'girasol', r: 'g y j' }, { p: 'amarillo', r: 'll e y' }, { p: 'primavera', r: 'b y v' }, { p: 'búho', r: 'h' }, { p: 'tijeras', r: 'g y j' }, { p: 'desayuno', r: 'll e y' },
        ],
      },
      calculos: { lista_de_hoy: "filtra(palabras, regla == 'Todas' o r == regla)", cuantas: 'cuenta(lista_de_hoy)', fin: 'va >= cuantas', actual: "fin ? '' : lista_de_hoy[va].p", reglas: "unicos(filtra(palabras.r, fila != ''))" },
      acciones: {
        dictar: [{ si: 'no fin', haz: [{ di: '{actual}' }] }],
        comprobar: [{ si: "no fin y estado == '' y recorta(escrito) != ''", haz: [{ si: 'escrito == actual', haz: [{ pon: 'estado', valor: "'bien'" }, { pon: 'bien', valor: 'bien + 1' }, { suena: 'bien' }], sino: [{ pon: 'estado', valor: "'mal'" }, { anade: 'falladas', fila: { p: 'actual', puso: 'recorta(escrito)' } }, { suena: 'mal' }] }] }],
        siguiente: [{ si: 'no fin', haz: [{ pon: 'va', valor: 'va + 1' }, { pon: 'escrito', valor: "''" }, { pon: 'estado', valor: "''" }, { si: 'fin', haz: [{ si: 'bien == cuantas', haz: [{ celebra: true }] }, { suena: 'fanfarria' }, { di: 'Has terminado. {bien} bien de {cuantas}' }], sino: [{ haz: 'dictar' }] }] }],
        empezar: [{ pon: 'va', valor: '0' }, { pon: 'bien', valor: '0' }, { vacia: 'falladas' }, { pon: 'escrito', valor: "''" }, { pon: 'estado', valor: "''" }],
      },
      cuerpo: { forma: 'emoji', emoji: "{fin ? (cuantas == 0 ? '✏️' : '🏅') : estado == 'bien' ? '✅' : estado == 'mal' ? '✏️' : '👂'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cuantas == 0 ? 'Añade tus palabras' : fin ? bien + ' bien de ' + cuantas : estado == '' ? 'Palabra ' + (va + 1) + ' de ' + cuantas : estado == 'bien' ? '¡Perfecto! ' + actual : 'Se escribe: ' + actual}", tono: "estado == 'mal' ? 'coral' : estado == 'bien' ? 'verde' : 'luz'" },
        { tipo: 'boton', texto: 'Escuchar la palabra', haz: 'dictar', estilo: 'grande', tono: 'azul', si: "no fin y estado == ''" },
        { tipo: 'campo', dato: 'escrito', etiqueta: 'Escríbela aquí', si: "no fin y estado == ''" },
        { tipo: 'boton', texto: 'Comprobar', haz: 'comprobar', estilo: 'principal', si: "no fin y estado == ''", activo: "recorta(escrito) != ''" },
        { tipo: 'boton', texto: "{va + 1 == cuantas ? 'Ver la nota' : 'Siguiente palabra'}", haz: 'siguiente', estilo: 'principal', si: "no fin y estado != ''" },
        { tipo: 'boton', texto: 'Empezar otra vez', haz: 'empezar', estilo: 'principal', si: 'fin y cuantas > 0' },
        { tipo: 'lista', de: 'falladas', texto: '{p}', detalle: 'Pusiste «{puso}»', quitar: false, vacia: 'Ninguna falta', si: 'cuantas > 0 y (fin o cuenta(falladas) > 0)' },
        { tipo: 'opciones', dato: 'regla', etiqueta: 'Palabras con', opciones: "une('Todas', reglas)", al_cambiar: 'empezar', si: 'cuenta(reglas) > 1' },
        { tipo: 'grupo', titulo: 'Tus palabras', piezas: [
          { tipo: 'formulario', campos: [{ id: 'nueva', etiqueta: 'Otra palabra' }], boton: 'Añadir', al_enviar: [{ anade: 'palabras', fila: { p: 'nueva', r: "''" } }] },
          { tipo: 'boton', texto: 'Quitarlas todas y poner las mías', haz: [{ vacia: 'palabras' }, { pon: 'regla', valor: "'Todas'" }, { haz: 'empezar' }], estilo: 'suave', activo: 'cuenta(palabras) > 0' },
        ] },
      ],
      como_se_usa: 'Dale a escuchar, escribe la palabra y comprueba.',
    },
    pruebas: [
      { con: { palabras: ['huevo', 'abeja'] }, lee: ['Palabra 1 de 2', { no: 'huevo' }], pasos: [
        { pulsa: 'Escuchar la palabra' }, { lee: [{ efecto: 'di' }] }, { pon: 'Escríbela aquí', valor: 'huebo' }, { pulsa: 'Comprobar' }, { lee: ['Se escribe: huevo', 'Pusiste «huebo»'] }, { pulsa: 'Siguiente palabra' },
        { pon: 'Escríbela aquí', valor: ' Abeja ' }, { pulsa: 'Comprobar' }, { lee: ['¡Perfecto! abeja'] }, { pulsa: 'Ver la nota' }, { lee: ['1 bien de 2', 'huevo'] }, { pulsa: 'Empezar otra vez' }, { lee: ['Palabra 1 de 2'] },
      ] },
      { con: { regla: 'h' }, lee: ['Palabra 1 de 6'] },
    ],
  },
  {
    id: 'adivinanzas',
    pide: [
      'Dime una adivinanza', 'Adivinanzas para niños', 'Oro parece, plata no es', 'Algo para el coche con los niños, que piensen',
      'Acertijos fáciles para pequeños', 'Adivina adivinanza', 'Juegos de adivinar para una niña de siete años',
    ],
    para: 'Adivinanzas clásicas para niños, con pista y solución.',
    ajusta: {},
    invento: {
      nombre: 'Adivinanzas', icono: '❓', resumen: 'Adivinanzas de toda la vida, con pista',
      datos: {
        cual: 0, pista: false, vista: false, bien: 0, vistas: [],
        lista_a: [
          { a: 'Oro parece, plata no es. El que no lo adivine, bien tonto es.', s: 'El plátano', d: '🍌' }, { a: 'Blanca por dentro, verde por fuera. Si quieres que te lo diga, espera.', s: 'La pera', d: '🍐' },
          { a: 'Agua pasa por mi casa, cate de mi corazón. Si no lo adivinas, eres un poco burrón.', s: 'El aguacate', d: '🥑' }, { a: 'Tengo agujas y no sé coser. Tengo números y no sé leer.', s: 'El reloj', d: '⏰' },
          { a: 'Una cajita chiquita, blanca como la cal: todos la saben abrir, nadie la sabe cerrar.', s: 'El huevo', d: '🥚' }, { a: 'Vuela sin alas, silba sin boca, pega sin manos y nadie lo toca.', s: 'El viento', d: '🌬️' },
          { a: 'Sube llena y baja vacía. Si no se da prisa, la sopa se enfría.', s: 'La cuchara', d: '🥄' }, { a: 'Cuanto más seca, más se moja. ¿Qué es?', s: 'La toalla', d: '🛁' },
          { a: 'De celda en celda voy, pero presa no estoy.', s: 'La abeja', d: '🐝' }, { a: 'Doy al cielo resplandores cuando deja de llover: abanico de colores que nunca podrás coger.', s: 'El arcoíris', d: '🌈' },
          { a: 'Tengo hojas y no soy árbol. Te cuento cosas y no hablo.', s: 'El libro', d: '📖' }, { a: 'En alto vive, en alto mora, en alto teje la tejedora.', s: 'La araña', d: '🕷️' },
          { a: 'Tengo famosa memoria, gran tamaño y dura piel, y la nariz más grandota que en el mundo pueda haber.', s: 'El elefante', d: '🐘' }, { a: 'No es cama y no es león, y desaparece en cualquier rincón.', s: 'El camaleón', d: '🦎' },
          { a: 'Tiene dientes y no come. Tiene cabeza y no es hombre.', s: 'El ajo', d: '🧄' }, { a: 'Siempre quietas, siempre inquietas: dormidas de día, de noche despiertas.', s: 'Las estrellas', d: '⭐' },
          { a: 'Me rascan continuamente de forma muy placentera. Mi voz es muy bien timbrada y mi cuerpo, de madera.', s: 'La guitarra', d: '🎸' }, { a: 'Fui a la plaza y la compré bella. Llegué a mi casa y lloré con ella.', s: 'La cebolla', d: '🧅' },
          { a: 'Con sus patas largas y su cuello estirado, come las hojas del árbol más elevado.', s: 'La jirafa', d: '🦒' }, { a: 'Del mar salgo, en la mesa estoy; sin mí la sopa no sabe a nada.', s: 'La sal', d: '🧂' },
          { a: 'Llevo mi casa al hombro, camino sin tener patas y voy marcando mi huella con un hilito de plata.', s: 'El caracol', d: '🐌' }, { a: 'Redondo, redondo, barril sin fondo.', s: 'El anillo', d: '💍' },
        ],
      },
      calculos: { esta: 'lista_a[cual]', nombre_corto: "parte(esta.s, ' ')[1]" },
      acciones: {
        leer: [{ di: '{esta.a}' }],
        dar_pista: [{ pon: 'pista', valor: 'verdadero' }],
        ver_solucion: [{ pon: 'vista', valor: 'verdadero' }, { di: '{esta.s}' }],
        otra: [{ anade: 'vistas', valor: 'cual' }, { si: 'cuenta(vistas) >= cuenta(lista_a)', haz: [{ pon: 'vistas', valor: '[cual]' }] }, { pon: 'cual', valor: 'elige(filtra(rango(0, cuenta(lista_a) - 1), no contiene(vistas, fila)))' }, { pon: 'pista', valor: 'falso' }, { pon: 'vista', valor: 'falso' }, { haz: 'leer' }],
        acertada: [{ si: 'no vista', haz: [{ pon: 'bien', valor: 'bien + 1' }, { pon: 'vista', valor: 'verdadero' }, { celebra: true }, { di: '¡Sí! {esta.s}' }] }],
      },
      cuerpo: { forma: 'emoji', emoji: "{vista ? esta.d : '❓'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{vista ? esta.s : esta.a}', tono: "vista ? 'verde' : 'luz'" },
        { tipo: 'texto', texto: 'Empieza por {mayusculas(trozo(nombre_corto, 0, 1))} y tiene {largo(nombre_corto)} letras', tono: 'azul', si: 'pista y no vista' },
        { tipo: 'fila', si: 'no vista', piezas: [{ tipo: 'boton', texto: 'La he acertado', haz: 'acertada', estilo: 'principal' }, { tipo: 'boton', texto: 'Me rindo', haz: 'ver_solucion' }] },
        { tipo: 'fila', si: 'no vista', piezas: [{ tipo: 'boton', texto: 'Una pista', haz: 'dar_pista', activo: 'no pista' }, { tipo: 'boton', texto: 'Escuchar', haz: 'leer' }] },
        { tipo: 'boton', texto: 'Otra adivinanza', haz: 'otra', estilo: 'principal', si: 'vista' },
        { tipo: 'texto', estilo: 'nota', texto: "{bien == 1 ? 'Llevas 1 acertada' : 'Llevas ' + bien + ' acertadas'}" },
      ],
      como_se_usa: 'Léela o escúchala. Si no sale, pide una pista.',
    },
    pruebas: [
      { lee: ['Oro parece', '❓', { no: 'El plátano' }], pasos: [{ pulsa: 'Una pista' }, { lee: ['Empieza por P y tiene 7 letras'] }, { pulsa: 'Me rindo' }, { lee: ['El plátano', '🍌', 'Llevas 0 acertadas'] }, { pulsa: 'Otra adivinanza' }, { lee: ['Una pista', { no: 'Oro parece' }] }, { pulsa: 'La he acertado' }, { lee: ['Llevas 1 acertada', { efecto: 'celebra' }] }] },
    ],
  },
  {
    id: 'crecimiento_ninos',
    pide: [
      'Apuntar cuánto mide mi hija', 'Cuánto ha crecido el niño desde el verano', 'La marca de la pared con la altura de los niños', 'Llevar la altura y el peso del peque',
      'Medidas del pediatra', 'Cuánto ha crecido en un año', 'Gráfica de crecimiento de mi hijo',
    ],
    para: 'Altura y peso de un niño a lo largo del tiempo, y cuánto ha crecido. No dice si está bien o mal: eso es del pediatra.',
    ajusta: { nombre: 'el nombre del niño', medidas: 'medidas ya tomadas, altura en cm y peso en kg: [{"dia":"2026-01-10","altura":104,"peso":17}]' },
    invento: {
      nombre: 'Cuánto ha crecido', icono: '📏', resumen: 'Altura y peso, y lo que va creciendo',
      datos: { nombre: '', medidas: [] },
      calculos: {
        orden: 'ordena(medidas, dia)', hay: 'cuenta(medidas) > 0', ultima: 'hay ? orden[-1] : nada', primera: 'hay ? orden[0] : nada', crecido: 'hay ? ultima.altura - primera.altura : 0', meses: 'hay ? redondea(dias_entre(primera.dia, ultima.dia) / 30.44) : 0',
        con_peso: 'filtra(orden, peso > 0)',
      },
      cuerpo: { forma: 'texto', texto: "{hay ? num(ultima.altura) + ' cm' : '¿? cm'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', tono: 'verde', si: 'cuenta(medidas) > 1', texto: "{nombre == '' ? 'Ha' : nombre + ' ha'} crecido {num(crecido)} cm en {meses < 24 ? (meses == 1 ? '1 mes' : meses + ' meses') : num(meses / 12, 1) + ' años'}" },
        { tipo: 'formulario', campos: [{ id: 'altura', etiqueta: 'Altura (cm)', tipo: 'numero' }, { id: 'peso', etiqueta: 'Peso (kg)', tipo: 'numero', obligatorio: false }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Apuntar', en: 'medidas' },
        { tipo: 'grafico', forma: 'linea', de: 'orden', etiqueta: '{fecha(dia)}', valor: 'altura', texto: '{num(altura)} cm', tono: 'verde', si: 'cuenta(medidas) > 1' },
        { tipo: 'lista', de: 'invierte(orden)', texto: '{num(altura)} cm', detalle: '{fecha(dia)}', derecha: "{peso > 0 ? num(peso) + ' kg' : ''}", quitar: true, vacia: 'Apunta la primera medida' },
        { tipo: 'campo', dato: 'nombre', etiqueta: 'Nombre' },
      ],
      como_se_usa: 'Apunta la altura cada vez que le midas y te digo cuánto ha crecido.',
    },
    pruebas: [
      { con: { nombre: 'Vega', medidas: [{ dia: '2026-01-10', altura: 104, peso: 17 }, { dia: '2025-01-10', altura: 97.5, peso: 15 }] }, lee: ['104 cm', 'Vega ha crecido 6,5 cm en 12 meses', '17 kg', 'Vega'], pasos: [{ envia: 'Apuntar', valores: { altura: 106, dia: '2026-02-10' } }, { lee: ['106 cm', 'crecido 8,5 cm en 13 meses'] }] },
      { lee: ['Apunta la primera medida', '¿? cm'], pasos: [{ envia: 'Apuntar', valores: { altura: 88 } }, { lee: ['88 cm', { no: 'crecido' }] }] },
    ],
  },
  {
    id: 'semaforo_emociones',
    pide: [
      'Mi hijo tiene una rabieta', 'Semáforo de las emociones', 'Que el niño diga cómo se siente', 'Está enfadado y no sabe calmarse',
      'Hablar de los sentimientos con los niños', 'El monstruo de los colores', 'Ayudar a calmar a un niño nervioso', 'Rincón de la calma',
    ],
    para: 'El niño toca cómo se siente y salen ideas para estar mejor, con unas respiraciones guiadas.',
    ajusta: { respiraciones: 'cuántas respiraciones se hacen' },
    invento: {
      nombre: 'Cómo me siento', icono: '🚦', resumen: 'Toca cómo te sientes y vemos qué hacer',
      datos: {
        cual: -1, respiraciones: 5, va: 0, dentro: true, dias: [],
        emociones: [
          { n: 'Alegre', d: '😀', t: 'verde', q: 'Cuéntale a alguien por qué. Baila tu canción favorita. Haz un dibujo de este momento.' },
          { n: 'En calma', d: '😌', t: 'verde', q: 'Es buen momento para leer, dibujar o jugar tranquilamente.' },
          { n: 'Triste', d: '😢', t: 'azul', q: 'Pide un abrazo. Llorar está bien. Cuéntale a alguien qué ha pasado.' },
          { n: 'Con miedo', d: '😨', t: 'morado', q: 'Dale la mano a alguien. Di en voz alta a qué le tienes miedo. Enciende una luz.' },
          { n: 'Nervioso', d: '😖', t: 'amarillo', q: 'Respira despacio. Aprieta un cojín muy fuerte y suéltalo. Bebe un poco de agua.' },
          { n: 'Enfadado', d: '😡', t: 'coral', q: 'Para y respira. No pegues ni grites: aprieta los puños y suéltalos. Cuando se pase, di qué te ha molestado.' },
        ],
      },
      calculos: { hay: 'cual >= 0', esta: 'hay ? emociones[cual] : nada', respirando: 'en_marcha(aire)' },
      cronos: { aire: { segundos: '4', al_terminar: 'cambiar_aire' } },
      acciones: {
        elegir: [{ haz: 'dejar_de_respirar' }, { pon: 'cual', valor: 'indice' }, { anade: 'dias', al_principio: true, fila: { n: 'n', d: 'd', dia: 'hoy()', a_las: 'hora()' } }, { pon: 'dias', valor: 'primeros(dias, 100)' }, { di: '{n}. {q}' }],
        respirar: [{ pon: 'va', valor: '1' }, { pon: 'dentro', valor: 'verdadero' }, { crono: 'aire', orden: 'reinicia' }, { crono: 'aire', orden: 'empieza' }, { di: 'Coge aire' }],
        dejar_de_respirar: [{ crono: 'aire', orden: 'reinicia' }, { pon: 'va', valor: '0' }],
        cambiar_aire: [
          { crono: 'aire', orden: 'reinicia' },
          { si: 'dentro', haz: [{ pon: 'dentro', valor: 'falso' }, { crono: 'aire', orden: 'empieza' }, { di: 'Suéltalo despacio' }], sino: [
            { si: 'va >= respiraciones', haz: [{ pon: 'va', valor: '0' }, { suena: 'campana' }, { di: 'Muy bien. ¿Estás un poco mejor?' }], sino: [{ pon: 'va', valor: 'va + 1' }, { pon: 'dentro', valor: 'verdadero' }, { crono: 'aire', orden: 'empieza' }, { di: 'Coge aire' }] },
          ] },
        ],
      },
      cuerpo: { forma: 'emoji', emoji: "{respirando ? (dentro ? '🎈' : '🌬️') : hay ? esta.d : '🚦'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{respirando ? (dentro ? 'Coge aire…' : 'Suéltalo despacio…') : hay ? esta.n : '¿Cómo te sientes?'}", tono: "respirando ? 'azul' : hay ? esta.t : 'luz'" },
        { tipo: 'texto', texto: '{respirando ? "Respiración " + va + " de " + respiraciones : esta.q}', si: 'hay o respirando' },
        { tipo: 'rejilla', de: 'emociones', columnas: 3, texto: '{d} {n}', tono: 't', toca: 'elegir', si: 'no respirando' },
        { tipo: 'boton', texto: 'Respiramos juntos', haz: 'respirar', estilo: 'principal', tono: 'azul', si: 'no respirando' },
        { tipo: 'boton', texto: 'Ya estoy mejor', haz: 'dejar_de_respirar', estilo: 'principal', si: 'respirando' },
        { tipo: 'grupo', titulo: 'Estos días', si: 'cuenta(dias) > 0', piezas: [{ tipo: 'lista', de: 'dias', texto: '{d} {n}', derecha: '{fecha(dia)} {a_las}', quitar: true }] },
        { tipo: 'contador', dato: 'respiraciones', etiqueta: 'Respiraciones', min: '1', max: '15' },
      ],
      como_se_usa: 'Que toque la cara que se parece a cómo se siente.',
    },
    pruebas: [
      { con: { respiraciones: 2 }, lee: ['¿Cómo te sientes?', '🚦'], pasos: [
        { toca: 'Enfadado' }, { lee: ['Para y respira', '😡', { efecto: 'di' }] }, { pulsa: 'Respiramos juntos' }, { lee: ['Coge aire', 'Respiración 1 de 2'] }, { espera: 4.5 }, { lee: ['Suéltalo despacio', 'Respiración 1 de 2'] },
        { espera: 4 }, { lee: ['Coge aire', 'Respiración 2 de 2'] }, { espera: 8 }, { lee: ['Enfadado', 'Respiramos juntos'] },
      ] },
    ],
  },
  {
    id: 'ingles_ninos',
    pide: [
      'Palabras en inglés para mi hija', 'Inglés para niños con dibujos', 'Cómo se dicen los animales en inglés', 'Que aprenda vocabulario de inglés jugando',
      'Los colores y la comida en inglés para primaria', 'Juego de inglés para un niño de seis años', 'Dog, cat, y esas palabras',
    ],
    para: 'Primeras palabras en inglés con un dibujo y cuatro respuestas, por temas. Para listas propias o niveles altos hay otra.',
    ajusta: { tema: "'Todo', 'Animales', 'Comida', 'Naturaleza' o 'Cosas'", meta: 'aciertos para terminar' },
    invento: {
      nombre: 'Inglés con dibujos', icono: '🐶', resumen: 'Mira el dibujo y toca cómo se dice en inglés',
      datos: {
        tema: 'Todo', meta: 10, buscado: 'dog', otras: ['bird', 'fish', 'duck'], orden: [1, 0, 3, 2], primera: true, respondida: false, elegida: '', aciertos: 0,
        cosas: [
          { e: 'dog', s: 'perro', d: '🐶', g: 'Animales' }, { e: 'cat', s: 'gato', d: '🐱', g: 'Animales' }, { e: 'bird', s: 'pájaro', d: '🐦', g: 'Animales' }, { e: 'fish', s: 'pez', d: '🐟', g: 'Animales' }, { e: 'horse', s: 'caballo', d: '🐴', g: 'Animales' }, { e: 'cow', s: 'vaca', d: '🐮', g: 'Animales' }, { e: 'duck', s: 'pato', d: '🦆', g: 'Animales' }, { e: 'frog', s: 'rana', d: '🐸', g: 'Animales' }, { e: 'bear', s: 'oso', d: '🐻', g: 'Animales' }, { e: 'monkey', s: 'mono', d: '🐵', g: 'Animales' },
          { e: 'apple', s: 'manzana', d: '🍎', g: 'Comida' }, { e: 'bread', s: 'pan', d: '🍞', g: 'Comida' }, { e: 'egg', s: 'huevo', d: '🥚', g: 'Comida' }, { e: 'cheese', s: 'queso', d: '🧀', g: 'Comida' }, { e: 'milk', s: 'leche', d: '🥛', g: 'Comida' }, { e: 'strawberry', s: 'fresa', d: '🍓', g: 'Comida' }, { e: 'carrot', s: 'zanahoria', d: '🥕', g: 'Comida' }, { e: 'ice cream', s: 'helado', d: '🍦', g: 'Comida' },
          { e: 'sun', s: 'sol', d: '🌞', g: 'Naturaleza' }, { e: 'moon', s: 'luna', d: '🌙', g: 'Naturaleza' }, { e: 'tree', s: 'árbol', d: '🌳', g: 'Naturaleza' }, { e: 'flower', s: 'flor', d: '🌸', g: 'Naturaleza' }, { e: 'cloud', s: 'nube', d: '☁️', g: 'Naturaleza' }, { e: 'fire', s: 'fuego', d: '🔥', g: 'Naturaleza' }, { e: 'star', s: 'estrella', d: '⭐', g: 'Naturaleza' }, { e: 'rainbow', s: 'arcoíris', d: '🌈', g: 'Naturaleza' },
          { e: 'house', s: 'casa', d: '🏠', g: 'Cosas' }, { e: 'car', s: 'coche', d: '🚗', g: 'Cosas' }, { e: 'book', s: 'libro', d: '📖', g: 'Cosas' }, { e: 'ball', s: 'pelota', d: '⚽', g: 'Cosas' }, { e: 'shoe', s: 'zapato', d: '👟', g: 'Cosas' }, { e: 'key', s: 'llave', d: '🔑', g: 'Cosas' }, { e: 'bed', s: 'cama', d: '🛏️', g: 'Cosas' }, { e: 'umbrella', s: 'paraguas', d: '☂️', g: 'Cosas' },
        ],
      },
      calculos: {
        grupo: "filtra(cosas, tema == 'Todo' o g == tema)", bien: 'primera ? grupo[0].e : buscado', cosa: 'busca(cosas, e == bien)', malas: "primera ? [grupo[2].e, grupo[3].e, grupo[4].e] : otras", juntas: 'une(bien, malas)', opciones: 'mapa(orden, juntas[fila])',
      },
      acciones: {
        responder: [
          { pon: 'elegida', valor: 'fila' }, { pon: 'respondida', valor: 'verdadero' },
          { si: 'elegida == bien', haz: [{ pon: 'aciertos', valor: 'aciertos + 1' }, { si: 'aciertos >= meta', haz: [{ celebra: true }, { suena: 'fanfarria' }], sino: [{ suena: 'bien' }] }], sino: [{ suena: 'mal' }] },
        ],
        otra: [
          { si: 'aciertos >= meta', haz: [{ pon: 'aciertos', valor: '0' }] },
          { pon: 'buscado', valor: 'elige(filtra(grupo, e != bien)).e' }, { pon: 'primera', valor: 'falso' }, { pon: 'otras', valor: 'primeros(baraja(filtra(grupo.e, fila != buscado)), 3)' }, { pon: 'orden', valor: 'baraja([0, 1, 2, 3])' }, { pon: 'respondida', valor: 'falso' },
        ],
      },
      cuerpo: { forma: 'emoji', emoji: '{cosa.d}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{cosa.d} {cosa.s}', tono: 'luz' },
        respuestas('opciones', 'bien'),
        { tipo: 'boton', texto: "{aciertos >= meta ? 'Empezar otra ronda' : 'Siguiente'}", haz: 'otra', estilo: 'principal', activo: 'respondida' },
        { tipo: 'progreso', valor: 'aciertos', max: 'meta', etiqueta: '{aciertos} de {meta} aciertos', tono: 'verde' },
        { tipo: 'opciones', dato: 'tema', opciones: ['Todo', 'Animales', 'Comida', 'Naturaleza', 'Cosas'], al_cambiar: 'otra' },
        { tipo: 'contador', dato: 'meta', etiqueta: 'Aciertos para terminar', min: '3', max: '30' },
      ],
      como_se_usa: 'Mira el dibujo y toca cómo se dice en inglés.',
    },
    pruebas: [
      { con: { tema: 'Comida' }, lee: ['🍎 manzana', 'apple', 'cheese', { no: 'dog' }], pasos: [{ toca: 'apple' }, { lee: ['1 de 10 aciertos'] }, { pulsa: 'Siguiente' }, { lee: ['1 de 10', { no: '🍎 manzana' }] }] },
      { con: { meta: 3 }, lee: ['🐶 perro'], pasos: [{ toca: 'fish' }, { lee: ['0 de 3 aciertos'] }] },
    ],
  },
  {
    id: 'contar_objetos',
    pide: [
      'Aprender a contar', 'Contar hasta diez con mi hijo pequeño', 'Cuántas manzanas hay', 'Los números para infantil',
      'Juego de contar cosas', 'Que aprenda los números del uno al cinco', 'Contar dibujos para una niña de cuatro años',
    ],
    para: 'Se ven unos dibujos y el niño toca cuántos hay. Para los que empiezan con los números.',
    ajusta: { hasta: 'hasta qué número se cuenta: 5, 10, 15 o 20' },
    invento: {
      nombre: 'Cuántos hay', icono: '🔢', resumen: 'Cuenta los dibujos y toca el número',
      datos: { hasta: 10, n: 4, dibujo: '🍎', hueco: 1, elegida: 0, respondida: false, seguidas: 0, dibujos: ['🍎', '🐶', '⭐', '🐸', '🎈', '🚗', '🌸', '🐟', '🍓', '⚽', '🦋', '🍪'] },
      calculos: { opciones: 'mapa([0, 1, 2], n - hueco + fila)' },
      acciones: {
        responder: [{ pon: 'elegida', valor: 'fila' }, { pon: 'respondida', valor: 'verdadero' }, { si: 'elegida == n', haz: [{ pon: 'seguidas', valor: 'seguidas + 1' }, { suena: 'bien' }, { di: '¡Sí, {n}!' }, { si: 'resto(seguidas, 5) == 0', haz: [{ celebra: true }] }], sino: [{ pon: 'seguidas', valor: '0' }, { suena: 'mal' }, { di: 'Hay {n}. Cuéntalos otra vez' }] }],
        otra: [{ pon: 'n', valor: 'elige(filtra(rango(1, hasta), fila != n))' }, { pon: 'dibujo', valor: 'elige(filtra(dibujos, fila != dibujo))' }, { pon: 'hueco', valor: 'azar(0, min(2, n - 1))' }, { pon: 'respondida', valor: 'falso' }],
      },
      cuerpo: { forma: 'texto', texto: "{respondida ? num(n) : '¿?'}" },
      pantalla: [
        { tipo: 'rejilla', de: 'repite(dibujo, n)', columnas: 5, texto: '{fila}' },
        respuestas('opciones', 'n', 3),
        { tipo: 'boton', texto: 'Otra', haz: 'otra', estilo: 'principal', activo: 'respondida' },
        { tipo: 'texto', estilo: 'nota', texto: '{seguidas} seguidas bien' , si: 'seguidas > 1' },
        { tipo: 'opciones', dato: 'hasta', etiqueta: 'Contamos hasta', opciones: [5, 10, 15, 20], al_cambiar: 'otra' },
      ],
      como_se_usa: 'Contad los dibujos y tocad el número.',
    },
    pruebas: [
      { con: { hasta: 5 }, lee: ['🍎 🍎 🍎 🍎', '3 4 5', '¿?'], pasos: [{ toca: '4' }, { lee: ['(cuerpo: texto 4)', { efecto: 'di' }] }, { pulsa: 'Otra' }, { lee: ['¿?'] }] },
      { pasos: [{ toca: '5' }, { lee: [{ efecto: 'suena' }, '(cuerpo: texto 4)'] }] },
    ],
  },
  {
    id: 'ideas_aburrimiento',
    pide: [
      'Mis hijos se aburren', 'Qué hacemos esta tarde con los niños', 'Está lloviendo y no sabemos qué hacer en casa', 'Ideas para entretener a los niños sin pantallas',
      'Mamá, me aburro', 'Planes fáciles para jugar con los peques', 'Actividades para hacer en el parque', 'Un juego para jugar sin nada',
    ],
    para: 'Ideas de juegos y actividades sin pantallas, en casa o fuera, para salir del aburrimiento.',
    ajusta: { donde: "'En casa' o 'Fuera'", con: "'Solo' o 'Con alguien'" },
    invento: {
      nombre: '¡Me aburro!', icono: '🎪', resumen: 'Una idea para jugar, sin pantallas',
      datos: {
        donde: 'En casa', con: 'Con alguien', cual: 0, hechas: [],
        ideas: [
          { t: 'Cabaña de sábanas', d: '⛺', c: 'Dos sillas, una sábana y cojines. Dentro se cuenta un secreto o se merienda.', s: 'En casa', g: 'Los dos' }, { t: 'El suelo es lava', d: '🌋', c: 'Hay que cruzar el salón sin pisar el suelo, solo por cojines.', s: 'En casa', g: 'Los dos' },
          { t: 'Búsqueda del tesoro', d: '🗺️', c: 'Uno esconde algo y dibuja un mapa con pistas. Luego se cambia.', s: 'En casa', g: 'Con alguien' }, { t: 'Teatro de sombras', d: '🔦', c: 'Una linterna, la pared y las manos: inventad una historia.', s: 'En casa', g: 'Con alguien' },
          { t: 'Barcos de papel', d: '🚢', c: 'Haz tres y mira cuál aguanta más en el lavabo.', s: 'En casa', g: 'Solo' }, { t: 'Tu propio cómic', d: '✏️', c: 'Divide una hoja en seis y cuenta la aventura de un héroe raro.', s: 'En casa', g: 'Solo' },
          { t: 'Torre imposible', d: '🏗️', c: 'La torre más alta que puedas con vasos, cajas o piezas.', s: 'En casa', g: 'Los dos' }, { t: 'Pasa la frase', d: '👂', c: 'Una frase al oído, de uno a otro. ¿Cómo llega al final?', s: 'En casa', g: 'Con alguien' },
          { t: 'Museo de los juguetes', d: '🏛️', c: 'Coloca tus juguetes, ponles un cartel y haz de guía.', s: 'En casa', g: 'Solo' }, { t: 'Mímica', d: '🎭', c: 'Uno hace un animal o una película sin hablar. Los demás adivinan.', s: 'En casa', g: 'Con alguien' },
          { t: 'Caza de colores', d: '🌈', c: 'Encuentra una cosa de cada color del arcoíris.', s: 'Fuera', g: 'Los dos' }, { t: 'Detective de hojas', d: '🍂', c: 'Recoge cinco hojas distintas y colócalas de menor a mayor.', s: 'Fuera', g: 'Solo' },
          { t: 'Pillapilla congelado', d: '❄️', c: 'Al que pillan se queda quieto hasta que otro lo toca.', s: 'Fuera', g: 'Con alguien' }, { t: 'Circuito de pruebas', d: '🏁', c: 'Salta, corre hasta el árbol, gira tres veces y vuelve. ¡Mejora tu marca!', s: 'Fuera', g: 'Los dos' },
          { t: 'Un, dos, tres, escondite inglés', d: '🙈', c: 'Uno cuenta contra la pared. Si te ve moverte, vuelves al principio.', s: 'Fuera', g: 'Con alguien' }, { t: 'Dibujos con tiza', d: '🖍️', c: 'Una rayuela o tu mascota gigante en el suelo. Luego, agua y fuera.', s: 'Fuera', g: 'Los dos' },
          { t: 'Hotel de bichos', d: '🐞', c: 'Con palitos, hojas y piedras. Mira mañana quién ha venido.', s: 'Fuera', g: 'Solo' }, { t: 'Formas en las nubes', d: '☁️', c: 'Túmbate y busca un animal, una cara y un barco.', s: 'Fuera', g: 'Los dos' },
        ],
      },
      calculos: { valen: "filtra(ideas, s == donde y (g == 'Los dos' o g == con))", idea: 'valen[resto(cual, cuenta(valen))]' },
      acciones: {
        otra_idea: [{ pon: 'cual', valor: 'resto(cual + azar(1, cuenta(valen) - 1), cuenta(valen))' }, { di: '{idea.t}. {idea.c}' }],
        hecha: [{ anade: 'hechas', al_principio: true, fila: { t: 'idea.t', d: 'idea.d' } }, { celebra: true }, { haz: 'cambia' }],
        cambia: [{ pon: 'cual', valor: 'resto(cual + azar(1, cuenta(valen) - 1), cuenta(valen))' }],
      },
      cuerpo: { forma: 'emoji', emoji: '{idea.d}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{idea.t}', tono: 'luz' },
        { tipo: 'texto', texto: '{idea.c}' },
        { tipo: 'boton', texto: 'Otra idea', haz: 'otra_idea', estilo: 'grande', tono: 'luz' },
        { tipo: 'boton', texto: '¡Lo hemos hecho!', haz: 'hecha' },
        { tipo: 'opciones', dato: 'donde', opciones: ['En casa', 'Fuera'] },
        { tipo: 'opciones', dato: 'con', opciones: ['Solo', 'Con alguien'] },
        { tipo: 'grupo', titulo: 'Ya hechas', si: 'cuenta(hechas) > 0', piezas: [{ tipo: 'lista', de: 'hechas', texto: '{d} {t}', quitar: true }] },
      ],
      como_se_usa: 'Si no os gusta la idea, pedid otra.',
    },
    pruebas: [
      { con: { donde: 'Fuera', con: 'Solo' }, lee: ['Caza de colores', '🌈'], pasos: [{ pulsa: 'Otra idea' }, { lee: [{ no: 'Caza de colores' }, { efecto: 'di' }] }] },
      { lee: ['Cabaña de sábanas', '⛺'], pasos: [{ pulsa: '¡Lo hemos hecho!' }, { lee: ['Ya hechas', 'Cabaña de sábanas', { efecto: 'celebra' }] }] },
    ],
  },
  {
    id: 'ordena_letras',
    pide: [
      'Ordenar letras para formar palabras', 'Juego de palabras desordenadas para niños', 'Letras revueltas', 'Que mi hija forme palabras',
      'Aprender a escribir palabras con letras sueltas', 'Escribir el nombre de lo que se ve en el dibujo', 'Juego para practicar la lectura en primero',
    ],
    para: 'Se ve un dibujo y sus letras revueltas; el niño las toca en orden para escribir la palabra.',
    ajusta: {},
    invento: {
      nombre: 'Letras revueltas', icono: '🔠', resumen: 'Toca las letras en orden y escribe la palabra',
      datos: {
        cual: 0, puestas: [], mal: false, bien: 0, letras: [{ l: 'T' }, { l: 'G' }, { l: 'O' }, { l: 'A' }], largas: false,
        cosas: [
          { p: 'GATO', d: '🐱' }, { p: 'OSO', d: '🐻' }, { p: 'LUNA', d: '🌙' }, { p: 'CASA', d: '🏠' }, { p: 'VACA', d: '🐮' }, { p: 'RANA', d: '🐸' }, { p: 'FLOR', d: '🌸' }, { p: 'PERA', d: '🍐' }, { p: 'PATO', d: '🦆' }, { p: 'NUBE', d: '☁️' }, { p: 'UVAS', d: '🍇' }, { p: 'PEZ', d: '🐟' },
          { p: 'PERRO', d: '🐶' }, { p: 'COCHE', d: '🚗' }, { p: 'TOMATE', d: '🍅' }, { p: 'QUESO', d: '🧀' }, { p: 'ABEJA', d: '🐝' }, { p: 'GLOBO', d: '🎈' }, { p: 'BARCO', d: '🚢' }, { p: 'FRESA', d: '🍓' }, { p: 'JIRAFA', d: '🦒' }, { p: 'CABALLO', d: '🐴' }, { p: 'CARACOL', d: '🐌' }, { p: 'ESTRELLA', d: '⭐' }, { p: 'MANZANA', d: '🍎' }, { p: 'ELEFANTE', d: '🐘' },
        ],
      },
      calculos: { cosa: 'cosas[cual]', escrito: "junta(mapa(puestas, letras[fila].l), '')", hecho: 'escrito == cosa.p', huecos: "cuenta(letras) - cuenta(puestas) > 0 ? junta(repite('_', cuenta(letras) - cuenta(puestas)), ' ') : ''" },
      acciones: {
        poner_letra: [
          { pon: 'mal', valor: 'falso' }, { anade: 'puestas', valor: 'indice' },
          { si: 'hecho', haz: [{ pon: 'bien', valor: 'bien + 1' }, { celebra: true }, { suena: 'bien' }, { di: '¡{minusculas(cosa.p)}!' }], sino: [{ si: 'cuenta(puestas) == cuenta(letras)', haz: [{ vacia: 'puestas' }, { pon: 'mal', valor: 'verdadero' }, { suena: 'mal' }] }] },
        ],
        borrar_letra: [{ si: 'no hecho', haz: [{ quita: 'puestas', fila: '-1' }] }],
        otra: [
          { pon: 'cual', valor: 'elige(filtra(rango(0, cuenta(cosas) - 1), fila != cual y (largas ? largo(cosas[fila].p) > 4 : largo(cosas[fila].p) < 5)))' }, { haz: 'mezclar' },
        ],
        mezclar: [{ vacia: 'letras' }, { cada: "baraja(parte(cosa.p, ''))", haz: [{ anade: 'letras', fila: { l: 'fila' } }] }, { si: "junta(letras.l, '') == cosa.p", haz: [{ pon: 'letras', valor: 'invierte(letras)' }] }, { vacia: 'puestas' }, { pon: 'mal', valor: 'falso' }],
      },
      cuerpo: { forma: 'emoji', emoji: '{cosa.d}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cosa.d} {mal ? '¡Casi! Otra vez' : junta(parte(escrito, ''), ' ') + ' ' + huecos}", tono: "hecho ? 'verde' : mal ? 'coral' : 'luz'" },
        { tipo: 'rejilla', de: 'letras', columnas: 'cuenta(letras) > 5 ? 4 : cuenta(letras)', texto: '{l}', activo: 'no hecho y no contiene(puestas, indice)', tono: "contiene(puestas, indice) ? 'suave' : 'normal'", toca: 'poner_letra' },
        { tipo: 'boton', texto: 'Borrar la última', haz: 'borrar_letra', si: 'no hecho', activo: 'cuenta(puestas) > 0' },
        { tipo: 'boton', texto: 'Otra palabra', haz: 'otra', estilo: 'principal', si: 'hecho' },
        { tipo: 'texto', estilo: 'nota', texto: "{bien == 1 ? '1 palabra escrita' : bien + ' palabras escritas'}", si: 'bien > 0' },
        { tipo: 'interruptor', dato: 'largas', etiqueta: 'Palabras largas', al_cambiar: 'otra' },
      ],
      como_se_usa: 'Mira el dibujo y toca sus letras en orden.',
    },
    pruebas: [
      { lee: ['🐱', '_ _ _ _', 'T G O A'], pasos: [{ toca: 'G' }, { lee: ['G _ _ _'] }, { toca: 'A' }, { toca: 'O' }, { toca: 'T' }, { lee: ['¡Casi!', '[Borrar la última] (apagado)'] }, { toca: 'G' }, { toca: 'A' }, { toca: 'T' }, { toca: 'O' }, { lee: ['G A T O', '1 palabra escrita', { efecto: 'celebra' }] }, { pulsa: 'Otra palabra' }, { lee: [{ no: 'G A T O' }, '1 palabra'] }] },
    ],
  },
];
