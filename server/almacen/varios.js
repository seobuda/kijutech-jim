// Lo que no cabe en las demás categorías: herramientas generales, para muchas cosas distintas. Formato: docs/inventos/almacen.md
export const titulo = 'De todo un poco';
export const icono = '🧰';

const boton = (texto, haz, mas) => ({ tipo: 'boton', texto, haz, ...mas });
const cifra = (etiqueta, valor, mas) => ({ tipo: 'cifra', etiqueta, valor, ...mas });
const fila = (...piezas) => ({ tipo: 'fila', piezas });
const grupo = (titulo, ...piezas) => ({ tipo: 'grupo', titulo, piezas });
const pestanas = (o) => ({ tipo: 'pestanas', pestanas: Object.entries(o).map(([titulo, piezas]) => ({ titulo, piezas })) });
const contador = (dato, etiqueta, min, max, mas) => ({ tipo: 'contador', dato, etiqueta, min, max, ...mas });
const numero = (dato, etiqueta, mas) => ({ tipo: 'campo', dato, etiqueta, formato: 'numero', ...mas });
const campo = (dato, etiqueta, mas) => ({ tipo: 'campo', dato, etiqueta, ...mas });
const DIAS = "['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']";
const LUNES = `suma_dias(hoy(), -posicion(${DIAS}, fila == dia_semana(hoy())))`;

export default [
  // ---------- listas ----------
  {
    id: 'lista_marcar',
    pide: [
      'Checklist para lanzar una web', 'Una lista con casillas para ir marcando', 'Lista de comprobación antes de salir de casa', 'Cosas que revisar antes de abrir la tienda', 'Una checklist que pueda volver a usar mañana', 'Los pasos para darme de alta, que los vaya tachando', 'Requisitos que tengo que cumplir, uno a uno',
    ],
    para: 'Una lista de comprobación con su título, para marcar y volver a empezar cuando haga falta. Vale para cualquier cosa. Las tareas de cada día, lista_tareas; la compra, lista_compra; la maleta, maleta.',
    ajusta: { titulo_: 'de qué es la lista: «Lanzar la web»', cosas: 'lo que hay que comprobar: [{"que":"Copia de seguridad","hecho":false}]. Si solo dice para qué es, pon tú de 6 a 10 cosas habituales' },
    invento: {
      nombre: 'Lista para marcar', icono: '✅', resumen: 'Marca lo que ya está y mira lo que falta',
      datos: { titulo_: '', cosas: [] },
      calculos: { hechas: 'cuenta(cosas, hecho)', todo_listo: 'cuenta(cosas) > 0 y hechas == cuenta(cosas)' },
      acciones: { desmarcar_todo: [{ cada: 'cosas', haz: [{ pon: 'cosas', fila: 'indice', campo: 'hecho', valor: 'falso' }] }] },
      cuerpo: { forma: 'medidor', valor: 'hechas', max: 'cuenta(cosas)', texto: "{todo_listo ? '¡Listo!' : hechas + ' de ' + cuenta(cosas)}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: '{titulo_}', tono: 'luz', si: "titulo_ != ''" },
        { tipo: 'lista', de: 'cosas', texto: '{que}', marca: 'hecho', quitar: true, vacia: 'Añade lo primero que haya que comprobar' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra cosa' }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { que: 'que', hecho: 'falso' } }] },
        boton('Desmarcar todo', 'desmarcar_todo', { estilo: 'suave', activo: 'hechas > 0' }),
        campo('titulo_', 'De qué es la lista', { pista: 'Antes de salir' }),
      ],
      como_se_usa: 'Toca cada cosa cuando esté. Para usarla otra vez, desmárcalas todas.',
    },
    pruebas: [
      { con: { titulo_: 'Lanzar la web', cosas: ['Copia de seguridad', 'Formularios'] }, lee: ['Lanzar la web', '0 de 2'], pasos: [{ marca: 'Formularios' }, { lee: ['1 de 2'] }, { marca: 'Copia de seguridad' }, { lee: ['¡Listo!'] }, { pulsa: 'Desmarcar todo' }, { lee: ['0 de 2'] }, { quita: 'Formularios' }, { envia: 'Añadir', valores: { que: 'Avisar al cliente' } }, { lee: ['Avisar al cliente', '0 de 2'] }] },
    ],
  },
  {
    id: 'pasar_lista',
    pide: [
      'Pasar lista en clase', 'Apunta quién ha venido hoy al entrenamiento', 'Control de asistencia de mis alumnos', 'Quién falta hoy en el ensayo', 'Han venido Omar, Lía y Zoe', 'Asistencia del grupo, día a día', 'Cuántas veces ha faltado cada uno',
    ],
    para: 'Quién ha venido hoy de un grupo (clase, equipo, coro) y a cuántos días ha venido cada uno. Para contar mis propias faltas en la universidad, faltas_asistencia.',
    ajusta: { gente: 'los del grupo: [{"nombre":"Omar"}]', grupo_: 'qué grupo es: «Inglés de los martes»', ya_estan: 'true si dice que esos ya han venido; false si solo da la lista' },
    invento: {
      nombre: 'Pasar lista', icono: '🙋', resumen: 'Quién ha venido hoy y quién falta',
      datos: { gente: [{ nombre: 'Persona 1' }, { nombre: 'Persona 2' }, { nombre: 'Persona 3' }], grupo_: '', ya_estan: false, venidas: [], dia_ver: '' },
      calculos: { ese_dia: 'vacio(dia_ver) ? hoy() : dia_ver', han_venido: 'filtra(venidas, dia == ese_dia).quien', presentes: 'cuenta(gente, contiene(han_venido, nombre))', dias_lista: 'cuenta(unicos(venidas.dia))' },
      acciones: {
        al_estrenar: [{ si: 'ya_estan', haz: 'han_venido_todos' }],
        han_venido_todos: [{ cada: 'gente', haz: [{ si: 'no contiene(han_venido, nombre)', haz: [{ anade: 'venidas', fila: { quien: 'nombre', dia: 'ese_dia' } }] }] }],
        marcar: [{ si: 'contiene(han_venido, nombre)', haz: [{ quita: 'venidas', donde: 'quien == nombre y dia == ese_dia' }], sino: [{ anade: 'venidas', fila: { quien: 'nombre', dia: 'ese_dia' } }, { suena: 'toque' }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'presentes', max: 'cuenta(gente)', texto: '{presentes} de {cuenta(gente)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{grupo_ == '' ? '' : grupo_ + ' · '}{ese_dia == hoy() ? 'Hoy' : fecha(ese_dia)}", tono: 'luz' },
        pestanas({
          Lista: [
            { tipo: 'lista', de: 'gente', texto: '{nombre}', derecha: "{contiene(han_venido, nombre) ? 'Ha venido' : 'Falta'}", tono: "contiene(han_venido, nombre) ? 'verde' : 'suave'", toca: 'marcar', quitar: false, vacia: 'Añade a la gente en Grupo' },
            boton('Han venido todos', 'han_venido_todos', { activo: 'presentes < cuenta(gente)' }),
            campo('dia_ver', 'Otro día', { formato: 'fecha' }),
          ],
          'Cada uno': [{ tipo: 'lista', de: 'gente', texto: '{nombre}', derecha: '{cuenta(venidas, quien == fuera.nombre)} de {dias_lista}', detalle: 'Días que ha venido', quitar: false, vacia: 'Nadie en el grupo' }],
          Grupo: [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(gente.nombre, nombre)', haz: [{ anade: 'gente', fila: { nombre: 'nombre' } }] }] },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', al_quitar: [{ quita: 'venidas', donde: 'quien == fuera.nombre' }, { quita: 'gente', fila: 'indice' }], vacia: 'Nadie todavía' },
            campo('grupo_', 'Qué grupo es', { pista: 'Inglés de los martes' }),
          ],
        }),
      ],
      como_se_usa: 'Toca a cada persona cuando llegue.',
    },
    pruebas: [
      { con: { gente: ['Omar', 'Lía', 'Zoe'], grupo_: 'Coro' }, lee: ['Coro · Hoy', '0 de 3', 'Omar · Falta'], pasos: [{ toca: 'Lía' }, { lee: ['1 de 3', 'Lía · Ha venido'] }, { espera: 86400 }, { lee: ['0 de 3'] }, { pulsa: 'Han venido todos' }, { lee: ['3 de 3', '2 de 2', '1 de 2'] }, { toca: 'Zoe' }, { lee: ['2 de 3', '0 de 2'] }] },
      { con: { gente: ['Omar', 'Biel'], ya_estan: true }, lee: ['2 de 2', 'Omar · Ha venido'], pasos: [{ envia: 'Añadir', valores: { nombre: 'Ona' } }, { lee: ['2 de 3', 'Ona · Falta'] }] },
    ],
  },
  {
    id: 'cola_turnos',
    pide: [
      'Turnos para el karaoke', 'Una cola de canciones que pide la gente', 'Lista de espera de clientes', 'Quién va ahora y quién va después', 'Apunta las peticiones por orden de llegada', 'Gestionar la cola de la barbería', 'Los que esperan mesa, y voy llamando al siguiente',
    ],
    para: 'Una cola por orden de llegada: personas, canciones o peticiones. Se apuntan al final y se llama al siguiente. Para sortear el orden, sorteo_turnos.',
    ajusta: { cola: 'lo que espera, por orden: [{"que":"Ana","nota":"Bohemian Rhapsody"}]; nota puede ir vacía', titulo_: 'de qué es la cola: «Karaoke»' },
    invento: {
      nombre: 'La cola', icono: '🎤', resumen: 'Quién va ahora y quién espera',
      datos: { titulo_: '', cola: [], ahora_que: '', ahora_nota: '', pasados: 0 },
      acciones: {
        siguiente: [{ si: 'cuenta(cola) > 0', haz: [{ pon: 'ahora_que', valor: 'cola[0].que' }, { pon: 'ahora_nota', valor: "vacio(cola[0].nota) ? '' : cola[0].nota" }, { quita: 'cola', fila: '0' }, { pon: 'pasados', valor: 'pasados + 1' }, { suena: 'campana' }, { di: 'Ahora, {ahora_que}' }], sino: [{ vacia: 'ahora_que' }, { vacia: 'ahora_nota' }] }],
      },
      cuerpo: { forma: 'texto', texto: "{cuenta(cola) == 0 ? 'Sin cola' : cuenta(cola) == 1 ? 'Espera 1' : 'Esperan ' + cuenta(cola)}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{ahora_que == '' ? (titulo_ == '' ? 'Nadie ahora mismo' : titulo_) : 'Ahora, ' + ahora_que}", tono: "ahora_que == '' ? 'suave' : 'luz'" },
        { tipo: 'texto', texto: '{ahora_nota}', si: "ahora_nota != ''" },
        boton("{cuenta(cola) == 0 ? 'Terminar' : 'Que pase el siguiente'}", 'siguiente', { estilo: 'principal', activo: "cuenta(cola) > 0 o ahora_que != ''" }),
        { tipo: 'lista', de: 'cola', texto: '{que}', detalle: "{vacio(nota) ? '' : nota}", quitar: true, vacia: 'No espera nadie' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Quién o qué' }, { id: 'nota', etiqueta: 'Detalle', obligatorio: false, pista: 'La canción, cuántos son…' }], boton: 'A la cola', en: 'cola' },
        campo('titulo_', 'De qué es la cola', { pista: 'Karaoke' }),
        { tipo: 'texto', estilo: 'nota', texto: "{pasados == 1 ? 'Ha pasado 1' : 'Han pasado ' + pasados}", si: 'pasados > 0' },
      ],
      como_se_usa: 'Apunta a cada uno al llegar y dale a que pase el siguiente.',
    },
    pruebas: [
      { con: { titulo_: 'Karaoke', cola: [{ que: 'Ana', nota: 'Chiquitita' }, { que: 'Luis' }] }, lee: ['Esperan 2', 'Karaoke', 'Chiquitita'], pasos: [{ pulsa: 'Que pase el siguiente' }, { lee: ['Ahora, Ana', 'Espera 1', { efecto: 'di' }] }, { envia: 'A la cola', valores: { que: 'Eva', nota: 'Waterloo' } }, { quita: 'Luis' }, { pulsa: 'Que pase el siguiente' }, { lee: ['Ahora, Eva', 'Sin cola', 'Han pasado 2'] }, { pulsa: 'Terminar' }, { lee: [{ no: 'Ahora, Eva' }] }] },
    ],
  },
  {
    id: 'coleccion',
    pide: [
      'Los discos que tengo, con artista y año', 'Catálogo de mis vinilos', 'Mi colección de monedas', 'Apunta los juegos de mesa que tengo en casa', 'Las aves que voy viendo en el parque', 'Catalogar mis cómics y buscar si ya tengo uno', 'Lista de vinos que he probado',
    ],
    para: 'Un catálogo de lo que se tiene o se ha visto (discos, monedas, cómics, aves), con su año o detalle y un buscador. Para cromos con números, album_cromos; libros leídos, libros_leidos; objetos de valor de la casa, inventario_casa.',
    ajusta: { que_es: 'qué se colecciona: «Discos»', cosas: 'lo que hay: [{"que":"Abbey Road","de_quien":"The Beatles","cuando_":"1969"}]; los textos que no sepa, vacíos' },
    invento: {
      nombre: 'Mi colección', icono: '🗃️', resumen: 'Todo lo que tienes, y a mano para buscarlo',
      datos: { que_es: '', cosas: [], buscar: '' },
      calculos: { salen: "ordena(filtra(cosas, buscar == '' o contiene(minusculas(que + ' ' + de_quien + ' ' + cuando_), minusculas(recorta(buscar)))), minusculas(que))" },
      cuerpo: { forma: 'texto', texto: '{cuenta(cosas)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: '{que_es}', tono: 'luz', si: "que_es != ''" },
        campo('buscar', 'Buscar', { si: 'cuenta(cosas) > 3' }),
        { tipo: 'lista', de: 'salen', texto: '{que}', detalle: '{de_quien}', derecha: '{cuando_}', quitar: true, vacia: "{buscar == '' ? 'Apunta lo primero' : 'Eso no lo tienes'}" },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué es' }, { id: 'de_quien', etiqueta: 'De quién o de dónde', obligatorio: false }, { id: 'cuando_', etiqueta: 'Año, fecha o nota', obligatorio: false }], boton: 'Añadir', en: 'cosas' },
        campo('que_es', 'Qué coleccionas', { pista: 'Discos' }),
      ],
      como_se_usa: 'Dime uno a uno los que tienes, y luego búscalos por el nombre.',
    },
    pruebas: [
      { con: { que_es: 'Discos', cosas: [{ que: 'Thriller', de_quien: 'Michael Jackson', cuando_: '1982' }, { que: 'Abbey Road', de_quien: 'The Beatles', cuando_: '1969' }, { que: 'Mediterráneo', de_quien: 'Serrat', cuando_: '1971' }, { que: 'Help!', de_quien: 'The Beatles', cuando_: '1965' }] }, lee: ['Discos', 'texto 4', '1. Abbey Road'], pasos: [{ pon: 'Buscar', valor: 'beatles' }, { lee: ['1. Abbey Road', '2. Help!', { no: 'Thriller' }] }, { pon: 'Buscar', valor: 'queen' }, { lee: ['Eso no lo tienes'] }, { pon: 'Buscar', valor: '' }, { quita: 'Help!' }, { envia: 'Añadir', valores: { que: 'Jazz' } }, { lee: ['texto 4', '2. Jazz'] }] },
      { lee: ['texto 0', 'Apunta lo primero'], pasos: [{ envia: 'Añadir', valores: { que: 'Petirrojo', de_quien: 'Parque', cuando_: '3 mayo' } }, { lee: ['Petirrojo', '3 mayo'] }] },
    ],
  },
  {
    id: 'linea_tiempo',
    pide: [
      'Línea del tiempo con fechas de historia que voy apuntando', 'Ordena estos acontecimientos por año', 'La historia de mi familia por años', 'Cronología de la Segunda Guerra Mundial', 'Los años importantes de mi vida', 'Un eje cronológico para el trabajo de clase', 'Cuántos años pasaron entre un hecho y otro',
    ],
    para: 'Hechos puestos en orden por su año, con los años que pasan entre uno y otro. Los pone la persona. Para que pregunte fechas de historia, fechas_historia.',
    ajusta: { titulo_: 'de qué es', hechos: 'los hechos con su año (negativo si es antes de Cristo): [{"que":"Llegada a América","cuando_":1492}]' },
    invento: {
      nombre: 'Línea del tiempo', icono: '📜', resumen: 'Cada cosa en su año, por orden',
      datos: { titulo_: '', hechos: [] },
      calculos: { orden: 'ordena(hechos, cuando_)' },
      cuerpo: { forma: 'texto', texto: "{cuenta(orden) == 0 ? '📜' : cuenta(orden) == 1 ? orden[0].cuando_ : (orden[-1].cuando_ - orden[0].cuando_) + ' años'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: '{titulo_}', tono: 'luz', si: "titulo_ != ''" },
        { tipo: 'lista', de: 'orden', texto: '{que}', derecha: "{cuando_ < 0 ? -cuando_ + ' a. C.' : cuando_}", detalle: "{indice == 0 ? '' : cuando_ - orden[indice - 1].cuando_ == 0 ? 'El mismo año' : cuando_ - orden[indice - 1].cuando_ == 1 ? '1 año después' : (cuando_ - orden[indice - 1].cuando_) + ' años después'}", quitar: true, vacia: 'Apunta el primer hecho y su año' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué pasó' }, { id: 'cuando_', etiqueta: 'Año (con menos, antes de Cristo)', tipo: 'numero' }], boton: 'Añadir', en: 'hechos' },
        campo('titulo_', 'De qué es', { pista: 'La familia, Roma…' }),
      ],
      como_se_usa: 'Dime «en 1492, llegada a América» y lo pongo en su sitio.',
    },
    pruebas: [
      { con: { titulo_: 'España', hechos: [{ que: 'Constitución', cuando_: 1978 }, { que: 'Llegada a América', cuando_: 1492 }] }, lee: ['España', '486 años', '1. Llegada a América', '486 años después'], pasos: [{ envia: 'Añadir', valores: { que: 'Fundación de Cádiz', cuando_: -1100 } }, { lee: ['1. Fundación de Cádiz', '1100 a. C.', '2592 años después'] }, { quita: 'Constitución' }, { lee: ['texto 2592 años'] }] },
      { lee: ['Apunta el primer hecho'] },
    ],
  },
  {
    id: 'cuando_estara',
    pide: [
      'Semillas que he plantado y cuándo germinan', 'Cuándo estará listo el licor que he puesto a macerar', 'He puesto a curar las aceitunas, avísame cuando estén', 'El pan de masa madre necesita dos días, cuándo toca', 'Me llega el DNI en quince días, cuándo es eso', 'Cosas en marcha y qué día está lista cada una', 'La pintura tarda siete días en curar',
    ],
    para: 'Cosas empezadas que tardan unos días en estar (semillas, licores, conservas, trámites) y qué día está lista cada una. Para un minutero, temporizador; para una fecha sola, cuenta_atras_fecha.',
    ajusta: { cosas: 'lo que está en marcha, los días que tarda y desde cuándo (vacío si es hoy): [{"que":"Tomate","dias":8,"desde":""}]' },
    invento: {
      nombre: 'Cuándo estará', icono: '🌱', resumen: 'Lo que tienes en marcha y qué día estará listo',
      datos: { cosas: [] },
      calculos: { orden: 'ordena(cosas, suma_dias(vacio(desde) ? hoy() : desde, dias))' },
      acciones: { al_estrenar: [{ cada: 'cosas', haz: [{ si: 'vacio(desde)', haz: [{ pon: 'cosas', fila: 'indice', campo: 'desde', valor: 'hoy()' }] }] }] },
      cuerpo: { forma: 'emoji', emoji: "{alguna(cosas, no vacio(desde) y suma_dias(vacio(desde) ? hoy() : desde, dias) <= hoy()) ? '🌿' : '🌱'}" },
      pantalla: [
        { tipo: 'lista', de: 'orden', texto: '{que}', detalle: "{suma_dias(vacio(desde) ? hoy() : desde, dias) <= hoy() ? 'Listo desde el ' : 'Estará el '}{fecha(suma_dias(vacio(desde) ? hoy() : desde, dias))}", derecha: "{dias_entre(hoy(), suma_dias(vacio(desde) ? hoy() : desde, dias)) <= 0 ? '¡Ya!' : dias_entre(hoy(), suma_dias(vacio(desde) ? hoy() : desde, dias)) == 1 ? 'Mañana' : dias_entre(hoy(), suma_dias(vacio(desde) ? hoy() : desde, dias)) + ' días'}", tono: "suma_dias(vacio(desde) ? hoy() : desde, dias) <= hoy() ? 'verde' : 'normal'", quitar: true, vacia: 'Apunta lo primero que tengas en marcha' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'dias', etiqueta: 'Días que tarda', tipo: 'numero' }, { id: 'desde', etiqueta: 'Desde', tipo: 'fecha', inicial: 'hoy()' }, { id: 'avisar', etiqueta: 'Avisarme ese día', tipo: 'interruptor', inicial: 'falso' }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { que: 'que', dias: 'dias', desde: 'desde' } }, { si: 'avisar y suma_dias(desde, dias) > hoy()', haz: [{ avisa: 'Ya está: {que}', minutos: 'dias_entre(hoy(), suma_dias(desde, dias)) * 1440' }] }] },
      ],
      como_se_usa: 'Dime «he plantado tomate y tarda ocho días» y te digo qué día sale.',
    },
    pruebas: [
      { con: { cosas: [{ que: 'Tomate', dias: 8 }, { que: 'Lechuga', dias: 5 }] }, lee: ['1. Lechuga', '5 días', '8 días', '🌱'], pasos: [{ espera: 432000 }, { lee: ['¡Ya!', '3 días', '🌿'] }, { quita: 'Lechuga' }, { lee: ['1. Tomate', { no: '¡Ya!' }] }, { envia: 'Añadir', valores: { que: 'Licor', dias: 2, avisar: true } }, { lee: ['1. Licor', { efecto: 'avisa' }] }] },
      { lee: ['Apunta lo primero'] },
    ],
  },
  // ---------- cuentas ----------
  {
    id: 'repartir_igual',
    pide: [
      'Reparte 12 caramelos entre 5 niños y dime cuántos sobran', 'Dividir entre todos a partes iguales', 'A cuántas tocamos cada uno', 'Repartir 50 cromos entre 4', 'Tenemos 20 entradas para 6 clases', 'Cuántos trozos para cada uno', 'Cuántas cajas de seis salen con cien botellas y cuántas quedan sueltas',
    ],
    para: 'Repartir una cantidad de cosas a partes iguales y ver cuántas sobran. Para dinero de una cuenta, propina_cuenta; si unos se llevan más que otros por sus horas, propinas_horas.',
    ajusta: { total: 'cuántas cosas hay', entre: 'entre cuántos (o de cuántas en cuántas)', que: 'qué se reparte: «caramelos»', con_decimales: 'true si se puede partir: litros, metros, tarta' },
    invento: {
      nombre: 'Repartir', icono: '🍬', resumen: 'A cuánto toca cada uno y cuánto sobra',
      datos: { total: 10, entre: 2, que: '', con_decimales: false },
      calculos: { a_cada: 'entre > 0 ? (con_decimales ? total / entre : suelo(total / entre)) : 0', sobran: 'entre > 0 ? total - a_cada * entre : total' },
      cuerpo: { forma: 'texto', texto: '{num(a_cada)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{que == '' ? 'para cada uno' : que + ' para cada uno'}", tono: 'luz' },
        { tipo: 'texto', estilo: 'titulo', texto: "{sobran < 0.0001 ? 'No sobra nada' : sobran == 1 ? 'Y sobra 1' : 'Y sobran ' + num(sobran)}", tono: "sobran < 0.0001 ? 'verde' : 'amarillo'" },
        { tipo: 'texto', si: 'no con_decimales y sobran > 0 y a_cada > 0', texto: "{sobran == 1 ? '1 se lleva' : num(sobran) + ' se llevan'} {num(a_cada + 1)}, o faltan {num(entre - sobran)} para que toque a {num(a_cada + 1)}" },
        fila(numero('total', 'Cuánto hay'), campo('que', 'Qué es', { pista: 'caramelos' })),
        contador('entre', 'Entre cuántos', 1, 1000),
        { tipo: 'interruptor', dato: 'con_decimales', etiqueta: 'Se puede partir' },
      ],
      como_se_usa: 'Dime cuántas cosas hay y entre cuántos.',
    },
    pruebas: [
      { con: { total: 12, entre: 5, que: 'caramelos' }, lee: ['texto 2', 'caramelos para cada uno', 'Y sobran 2', 'faltan 3 para que toque a 3'], pasos: [{ pon: 'Se puede partir', valor: true }, { lee: ['texto 2,4', 'No sobra nada'] }, { pon: 'Se puede partir', valor: false }, { pon: 'Entre cuántos', valor: 4 }, { lee: ['texto 3', 'No sobra nada'] }, { pon: 'Entre cuántos', valor: 11 }, { lee: ['Y sobra 1', '1 se lleva 2'] }] },
    ],
  },
  {
    id: 'propinas_horas',
    pide: [
      'Propinas que nos llevamos los camareros según las horas de cada uno', 'Repartir 80 euros: Teo 6 horas y Ona 4', 'Reparte el bote de propinas entre el equipo', 'Propina de hoy entre tres camareros', 'Dividir un dinero según lo que ha trabajado cada uno', 'El que ha hecho más horas se lleva más', 'Reparto proporcional entre socios',
    ],
    para: 'Repartir un dinero entre varios según las horas, los días o las partes de cada uno. La propina que se deja en un restaurante, propina_cuenta; cosas sueltas a partes iguales, repartir_igual.',
    ajusta: { bote: 'el dinero que se reparte', gente: 'quiénes, con sus horas o partes (1 a todos si van igual): [{"nombre":"Teo","horas":6}]; si solo dice cuántos son, «Persona 1», «Persona 2»…' },
    invento: {
      nombre: 'Reparto por horas', icono: '🪙', resumen: 'Cada uno se lleva según lo que ha hecho',
      datos: { bote: 0, gente: [{ nombre: 'Persona 1', horas: 1 }, { nombre: 'Persona 2', horas: 1 }] },
      calculos: { total_horas: 'suma(gente, horas)', la_hora: 'total_horas > 0 ? bote / total_horas : 0' },
      cuerpo: { forma: 'montones', de: 'gente', valor: 'horas * la_hora', etiqueta: '{nombre}', texto: '{euros(horas * la_hora)}' },
      pantalla: [
        fila(numero('bote', 'Dinero a repartir'), cifra('Por cada hora', 'euros(la_hora, 2)')),
        { tipo: 'repite', de: 'gente', piezas: [{ tipo: 'contador', dato: 'fila.horas', etiqueta: 'Horas de {nombre}', min: 0, max: 1000, paso: 0.5 }], vacia: 'Añade a la gente' },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }, { id: 'horas', etiqueta: 'Horas', tipo: 'numero', inicial: '1' }], boton: 'Añadir', en: 'gente' },
        grupo('Quitar a alguien', { tipo: 'lista', de: 'gente', texto: '{nombre}', derecha: '{euros(horas * la_hora)}', quitar: true, vacia: 'No hay nadie' }),
        boton('Copiar el reparto', [{ copia: "{junta(mapa(gente, nombre + ': ' + euros(horas * la_hora)), ', ')}" }], { estilo: 'suave', activo: 'bote > 0 y total_horas > 0' }),
      ],
      como_se_usa: 'Pon el dinero y las horas de cada uno. Si van igual, deja una hora a todos.',
    },
    pruebas: [
      { con: { bote: 80, gente: [{ nombre: 'Teo', horas: 6 }, { nombre: 'Ona', horas: 4 }] }, lee: ['Teo 48 €', 'Ona 32 €', 'Por cada hora: 8,00 €'], pasos: [{ pon: 'Horas de Ona', valor: 2 }, { lee: ['Teo 60 €', 'Ona 20 €'] }, { quita: 'Teo' }, { lee: ['Ona 80 €'] }, { pulsa: 'Copiar el reparto' }, { lee: [{ efecto: 'copia' }] }] },
      { con: { bote: 45 }, lee: ['Persona 1 22,50 €'], pasos: [{ envia: 'Añadir', valores: { nombre: 'Persona 3' } }, { lee: ['Persona 3 15 €'] }] },
    ],
  },
  {
    id: 'presupuesto_partidas',
    pide: [
      'Presupuesto de cumpleaños de 150 euros: tarta 35 y globos 12', 'Presupuesto de una reforma con pintor y fontanero', 'Cuánto me va a costar todo sumando cada cosa', 'Lo que llevo gastado de los 500 que tengo para la fiesta', 'Tope de dinero y en qué se va', 'Suma lo que cuesta montar el despacho', 'Control del gasto de un proyecto pequeño',
    ],
    para: 'El presupuesto de una cosa concreta (fiesta, reforma, proyecto): lo que cuesta cada partida, lo que suma y lo que queda del tope. Para el del mes, presupuesto_mes; un viaje, presupuesto_viaje; una boda, presupuesto_boda; el que se manda a un cliente, presupuesto_cliente.',
    ajusta: { motivo: 'para qué es: «Cumpleaños de Leo»', tope: 'dinero que hay; 0 si no lo dice', partidas: 'lo que cuesta cada cosa: [{"que":"Tarta","euros":35,"pagado":false}]' },
    invento: {
      nombre: 'Presupuesto', icono: '🧾', resumen: 'Lo que cuesta cada cosa y lo que te queda',
      datos: { motivo: '', tope: 0, partidas: [] },
      calculos: { total: 'suma(partidas, euros)', falta_pagar: 'suma(filtra(partidas, no pagado), euros)' },
      cuerpo: { forma: 'medidor', valor: 'total', max: 'tope > 0 ? tope : total', texto: "{tope > 0 ? euros(total) + ' de ' + euros(tope) : euros(total)}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: '{motivo}', si: "motivo != ''", tono: 'luz' },
        { tipo: 'texto', si: 'tope > 0', texto: "{total > tope ? 'Te pasas ' + euros(total - tope) : 'Te quedan ' + euros(tope - total)}", tono: "total > tope ? 'coral' : 'verde'" },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }], boton: 'Añadir', al_enviar: [{ anade: 'partidas', fila: { que: 'que', euros: 'euros', pagado: 'falso' } }] },
        { tipo: 'lista', de: 'partidas', texto: '{que}', derecha: '{euros(euros)}', marca: 'pagado', quitar: true, vacia: 'Apunta la primera partida' },
        cifra('Falta por pagar', 'euros(falta_pagar)', { si: 'cuenta(partidas) > 0', detalle: 'Toca lo que ya hayas pagado' }),
        fila(campo('motivo', 'Para qué es', { pista: 'La reforma' }), numero('tope', 'Tope (0, sin tope)')),
      ],
      como_se_usa: 'Dime cada cosa con lo que cuesta y voy sumando.',
    },
    pruebas: [
      { con: { motivo: 'Cumple', tope: 150, partidas: [{ que: 'Tarta', euros: 35 }, { que: 'Globos', euros: 12 }] }, lee: ['Cumple', '47 € de 150 €', 'Te quedan 103 €', 'Falta por pagar: 47 €'], pasos: [{ marca: 'Tarta' }, { lee: ['Falta por pagar: 12 €'] }, { envia: 'Añadir', valores: { que: 'Mago', euros: 120.5 } }, { lee: ['Te pasas 17,50 €'] }, { quita: 'Mago' }, { lee: ['Te quedan 103 €'] }] },
      { con: { partidas: [{ que: 'Pintor', euros: 600 }, { que: 'Fontanero', euros: 350 }] }, lee: ['950 €', { no: 'Te quedan' }], pasos: [{ quita: 'Pintor' }, { lee: ['350 €'] }] },
    ],
  },
  {
    id: 'comparar_cuotas',
    pide: [
      'Compara dos ofertas de móvil: una de 20 euros al mes y otra de 200 al año', 'Me sale mejor el pago mensual o el anual', 'Qué tarifa de internet es más barata con el alta incluida', 'Suscripción mensual contra anual, cuál compensa', 'Cuota del gimnasio por meses o por trimestre', 'Comprarlo de una vez o pagarlo a plazos', 'Comparar seguros por lo que cuestan al año',
    ],
    para: 'Comparar tarifas o cuotas que se pagan cada mes, trimestre o año, o de una vez, por lo que cuestan en total en un tiempo. Para envases, precio_por_kilo; para 3x2 y descuentos, comparar_ofertas; para sumar las que ya pago, suscripciones.',
    ajusta: { ofertas: 'las ofertas: [{"nombre":"Una","euros":20,"cada":"Mes","alta":0}]; cada: Mes, Trimestre, Año o Una vez; alta: lo que cobran al empezar', meses: 'durante cuántos meses se compara (12, un año)' },
    invento: {
      nombre: 'Comparar cuotas', icono: '📱', resumen: 'Lo que cuesta de verdad cada tarifa',
      datos: { meses: 12, ofertas: [] },
      calculos: { costes: "mapa(ofertas, alta + (cada == 'Una vez' ? euros : euros * techo(meses / (cada == 'Mes' ? 1 : cada == 'Trimestre' ? 3 : 12))))", barata: 'cuenta(costes) > 0 ? min(costes) : 0', gana: 'posicion(costes, fila == barata)', cara: 'cuenta(costes) > 0 ? max(costes) : 0' },
      cuerpo: { forma: 'montones', de: 'ofertas', valor: 'costes[indice]', etiqueta: '{nombre}', texto: '{euros(costes[indice])}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(ofertas) < 2 ? 'Apunta al menos dos ofertas' : barata == cara ? 'Cuestan lo mismo' : ofertas[gana].nombre + ': ahorras ' + euros(cara - barata)}", tono: "cuenta(ofertas) < 2 ? 'normal' : 'verde'" },
        { tipo: 'lista', de: 'ofertas', texto: '{nombre}', detalle: "{euros(euros)}{cada == 'Una vez' ? ' de una vez' : cada == 'Mes' ? ' al mes' : cada == 'Trimestre' ? ' al trimestre' : ' al año'}{alta > 0 ? ', más ' + euros(alta) + ' de alta' : ''}", derecha: '{euros(costes[indice] / max(1, meses), 2)} al mes', tono: "cuenta(ofertas) > 1 y costes[indice] == barata ? 'verde' : 'normal'", quitar: true, vacia: 'Aún no hay ninguna' },
        contador('meses', 'Durante cuántos meses', 1, 240),
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Oferta' }, { id: 'euros', etiqueta: 'Cuota', tipo: 'numero' }, { id: 'cada', etiqueta: 'Se paga cada', tipo: 'opciones', opciones: ['Mes', 'Trimestre', 'Año', 'Una vez'], inicial: "'Mes'" }, { id: 'alta', etiqueta: 'Alta', tipo: 'numero', inicial: '0', obligatorio: false }], boton: 'Comparar', en: 'ofertas' },
      ],
      como_se_usa: 'Dime cada oferta: cuánto es y cada cuánto se paga.',
    },
    pruebas: [
      { con: { ofertas: [{ nombre: 'Una', euros: 20, cada: 'Mes', alta: 0 }, { nombre: 'Otra', euros: 200, cada: 'Año', alta: 0 }] }, lee: ['Una 240 €', 'Otra 200 €', 'Otra: ahorras 40 €'], pasos: [{ pon: 'Durante cuántos meses', valor: 6 }, { lee: ['Una: ahorras 80 €'] }, { envia: 'Comparar', valores: { nombre: 'Tercera', euros: 15, cada: 'Trimestre', alta: 10 } }, { lee: ['Tercera 40 €', 'Tercera: ahorras 160 €'] }, { quita: 'Tercera' }, { quita: 'Una' }, { lee: ['Apunta al menos dos'] }] },
    ],
  },
  {
    id: 'electrico_o_gasolina',
    pide: [
      'Merece la pena el coche eléctrico', 'Eléctrico contra gasolina si hago 15000 kilómetros al año', 'Cuánto ahorro con un híbrido enchufable', 'En cuántos años recupero lo que cuesta de más un eléctrico', 'Gasolina a 9 euros los cien y luz a 3, qué diferencia hay', 'Comparar dos coches por lo que gastan',
    ],
    para: 'Comparar lo que gastan al año dos coches, uno de gasolina y otro eléctrico (o los que sean), y en cuánto tiempo se recupera lo que cuesta de más. Para decidir si jubilar el coche viejo, cambiar_coche; el gasto de un trayecto, consumo_coche.',
    ajusta: { km_ano: 'kilómetros al año', cien_uno: 'euros cada 100 km del primero (gasolina: 9)', cien_dos: 'euros cada 100 km del segundo (eléctrico: 3)', cuesta_mas: 'euros de más que vale el segundo; 0 si no lo dice', uno: 'nombre del primero', dos: 'nombre del segundo' },
    invento: {
      nombre: 'Eléctrico o gasolina', icono: '🔌', resumen: 'Lo que gasta cada coche al año y lo que ahorras',
      datos: { uno: 'Gasolina', dos: 'Eléctrico', km_ano: 12000, cien_uno: 9, cien_dos: 3, cuesta_mas: 0 },
      calculos: { ano_uno: 'km_ano / 100 * cien_uno', ano_dos: 'km_ano / 100 * cien_dos', ahorro: 'ano_uno - ano_dos', tarda: 'ahorro > 0 ? cuesta_mas / ahorro : 0' },
      cuerpo: { forma: 'balanza', izquierda: 'ano_uno', derecha: 'ano_dos', nombre_izquierda: '{uno}', nombre_derecha: '{dos}', texto_izquierda: '{euros(ano_uno)}', texto_derecha: '{euros(ano_dos)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{ahorro == 0 ? 'Gastan lo mismo' : 'Con ' + (ahorro > 0 ? dos : uno) + ' ahorras ' + euros(abs(ahorro)) + ' al año'}", tono: 'luz' },
        { tipo: 'texto', si: 'cuesta_mas > 0', texto: "{ahorro > 0 ? 'Los ' + euros(cuesta_mas) + ' de más se recuperan en ' + num(redondea(tarda, 1)) + ' años' : 'Lo que cuesta de más no se recupera'}", tono: "ahorro > 0 y tarda <= 10 ? 'verde' : 'coral'" },
        numero('km_ano', 'Kilómetros al año'),
        fila(numero('cien_uno', '{uno}, € cada 100 km'), numero('cien_dos', '{dos}, € cada 100 km')),
        numero('cuesta_mas', 'Lo que cuesta de más {dos}'),
        fila(campo('uno', 'Primer coche'), campo('dos', 'Segundo coche')),
        { tipo: 'texto', estilo: 'nota', texto: 'Solo cuenta lo que gasta en moverse. Seguro, revisiones e impuestos van aparte.' },
      ],
      como_se_usa: 'Dime los kilómetros que haces al año y lo que cuesta mover cada uno.',
    },
    pruebas: [
      { con: { km_ano: 15000, cuesta_mas: 4500 }, lee: ['1350 €|1.350 €', '450 €', 'Con Eléctrico ahorras 900 € al año', 'se recuperan en 5 años'], pasos: [{ pon: 'Eléctrico, € cada 100 km', valor: 12 }, { lee: ['Con Gasolina ahorras 450 €', 'no se recupera'] }, { pon: 'Kilómetros al año', valor: 0 }, { lee: ['Gastan lo mismo'] }] },
    ],
  },
  {
    id: 'cabe_o_no',
    pide: [
      'El hueco tiene 180 y el sofá 175, a ver si cabe', 'Cabrá la nevera en la cocina', 'Medidas de los muebles y si entran por la puerta', 'Me cabe el armario en ese rincón', 'Comprobar si la lavadora entra en el hueco', 'Mide si cabe la maleta debajo de la cama',
    ],
    para: 'Saber si una cosa cabe en un hueco comparando ancho, alto y fondo, y cuánto sobra o falta. Para repartir cuadros en una pared, colgar_cuadros.',
    ajusta: { que: 'qué se quiere meter: «el sofá»', hueco_ancho: 'ancho del hueco en cm; las medidas que no diga, 0', hueco_alto: 'alto del hueco', hueco_fondo: 'fondo del hueco', mide_ancho: 'ancho de la cosa', mide_alto: 'alto de la cosa', mide_fondo: 'fondo de la cosa', holgura: 'centímetros que tienen que sobrar' },
    invento: {
      nombre: '¿Cabe o no cabe?', icono: '📐', resumen: 'Compara las medidas del hueco y del mueble',
      datos: { que: '', hueco_ancho: 0, hueco_alto: 0, hueco_fondo: 0, mide_ancho: 0, mide_alto: 0, mide_fondo: 0, holgura: 0 },
      calculos: {
        lados: "filtra([['Ancho', hueco_ancho, mide_ancho], ['Alto', hueco_alto, mide_alto], ['Fondo', hueco_fondo, mide_fondo]], fila[1] > 0 y fila[2] > 0)",
        sobra_menos: 'cuenta(lados) > 0 ? min(mapa(lados, redondea(fila[1] - fila[2] - holgura, 1))) : 0', cabe: 'cuenta(lados) > 0 y sobra_menos >= 0',
        girado: 'no cabe y hueco_ancho > 0 y hueco_fondo > 0 y mide_ancho > 0 y mide_fondo > 0 y mide_ancho + holgura <= hueco_fondo y mide_fondo + holgura <= hueco_ancho y (hueco_alto == 0 o mide_alto == 0 o mide_alto + holgura <= hueco_alto)',
      },
      cuerpo: { forma: 'texto', texto: "{cuenta(lados) == 0 ? '¿Cabe?' : cabe ? 'Cabe' : girado ? 'Girado, sí' : 'No cabe'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(lados) == 0 ? 'Pon las medidas que tengas' : girado ? 'Dándole la vuelta, entra' : cabe ? 'Sobran ' + num(sobra_menos) + ' cm donde más justo va' : 'Faltan ' + num(-sobra_menos) + ' cm'}", tono: "cuenta(lados) == 0 ? 'normal' : cabe o girado ? 'verde' : 'coral'" },
        { tipo: 'texto', estilo: 'nota', texto: 'El hueco, en centímetros' },
        fila(numero('hueco_ancho', 'Ancho'), numero('hueco_alto', 'Alto'), numero('hueco_fondo', 'Fondo')),
        { tipo: 'texto', estilo: 'nota', texto: "{que == '' ? 'Lo que quieres meter' : 'Lo que mide ' + que}" },
        fila(numero('mide_ancho', 'Ancho'), numero('mide_alto', 'Alto'), numero('mide_fondo', 'Fondo')),
        fila(campo('que', 'Qué es', { pista: 'el sofá' }), numero('holgura', 'Holgura (cm)')),
      ],
      como_se_usa: 'Pon lo que mide el hueco y lo que mide el mueble. Lo que no sepas, déjalo en cero.',
    },
    pruebas: [
      { con: { que: 'el sofá', hueco_ancho: 180, mide_ancho: 175 }, lee: ['texto Cabe', 'Sobran 5 cm', 'Lo que mide el sofá'], pasos: [{ pon: 'Holgura (cm)', valor: 8 }, { lee: ['No cabe', 'Faltan 3 cm'] }] },
      { con: { hueco_ancho: 60, hueco_fondo: 90, mide_ancho: 85, mide_fondo: 55 }, lee: ['Girado, sí', 'Dándole la vuelta'], pasos: [{ pon: 'Fondo', valor: 80, cual: 0 }, { lee: ['No cabe', 'Faltan 25 cm'] }] },
      { lee: ['¿Cabe?', 'Pon las medidas'] },
    ],
  },
  {
    id: 'racion_pienso',
    pide: [
      'Cuánto pienso le doy a mi perro', 'Son 25 gramos por kilo y pesa 12 kilos, dos veces al día', 'Ración de comida del gato', 'Cuánto me dura el saco de pienso', 'Cuántos gramos por toma le pongo al cachorro', 'Cuándo tengo que comprar más pienso',
    ],
    para: 'Los gramos de pienso al día y por toma según el peso del animal y lo que marca el saco, y cuánto dura el saco. Vacunas, paseos y veterinario, mascota.',
    ajusta: { nombre_: 'cómo se llama', peso_kg: 'lo que pesa, en kilos', por_kilo: 'gramos al día por cada kilo de peso, según el saco', tomas: 'veces al día', saco_kg: 'kilos del saco; 0 si no lo dice' },
    invento: {
      nombre: 'Ración de pienso', icono: '🦴', resumen: 'Los gramos de cada toma y lo que dura el saco',
      datos: { nombre_: '', peso_kg: 10, por_kilo: 15, tomas: 2, saco_kg: 0 },
      calculos: { al_dia: 'peso_kg * por_kilo', dura: 'al_dia > 0 ? suelo(saco_kg * 1000 / al_dia) : 0' },
      cuerpo: { forma: 'texto', texto: '{num(al_dia / max(1, tomas), 0)} g' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{nombre_ == '' ? '' : nombre_ + ': '}{tomas == 1 ? 'una vez al día' : 'en cada toma, ' + tomas + ' veces al día'}", tono: 'luz' },
        fila(cifra('Al día', "num(al_dia, 0) + ' g'"), cifra('El saco dura', "dura == 1 ? '1 día' : dura + ' días'", { si: 'saco_kg > 0', detalle: 'Hasta el {fecha(suma_dias(hoy(), dura))}' })),
        fila(numero('peso_kg', 'Pesa (kg)'), numero('por_kilo', 'Gramos por kilo')),
        contador('tomas', 'Tomas al día', 1, 6),
        fila(numero('saco_kg', 'Saco (kg)'), campo('nombre_', 'Cómo se llama')),
        { tipo: 'texto', estilo: 'nota', texto: 'Los gramos por kilo vienen en la tabla del saco y cambian con la edad. Si dudas, pregunta al veterinario.' },
      ],
      como_se_usa: 'Mira en el saco los gramos por kilo de peso y ponlos aquí.',
    },
    pruebas: [
      { con: { peso_kg: 12, por_kilo: 25, tomas: 2, nombre_: 'Toby' }, lee: ['texto 150 g', 'Al día: 300 g', 'Toby: en cada toma, 2 veces', { no: 'El saco dura' }], pasos: [{ pon: 'Saco (kg)', valor: 15 }, { lee: ['El saco dura: 50 días'] }, { pon: 'Tomas al día', valor: 3 }, { lee: ['texto 100 g'] }, { pon: 'Pesa (kg)', valor: 0 }, { lee: ['texto 0 g', '0 días'] }] },
    ],
  },
  {
    id: 'ventas_previstas',
    pide: [
      'Previsión: si el clic cuesta 0,40 y convierte un 2 por ciento, cuántas ventas saco con 1000 euros', 'Cuántos clientes consigo con ese presupuesto de anuncios', 'Qué pasa si subo la inversión al doble', 'Estimar ventas de una campaña antes de lanzarla', 'Simulador de campaña con CPC y conversión', 'A cuánto me saldrá cada venta en Google Ads',
    ],
    para: 'Antes de lanzar una campaña: clics, ventas y coste por venta que salen de un presupuesto, un coste por clic y una conversión. Si se parte del objetivo de contactos, leads_necesarios; con la campaña ya en marcha, metricas_anuncio.',
    ajusta: { inversion: 'euros que se invierten', cpc: 'coste por clic en euros', convierte: 'porcentaje de clics que compran', ticket: 'euros por venta; 0 si no lo dice' },
    invento: {
      nombre: 'Ventas previstas', icono: '🔮', resumen: 'Lo que puede dar una campaña antes de lanzarla',
      datos: { inversion: 500, cpc: 0.5, convierte: 2, ticket: 0 },
      calculos: { clics: 'cpc > 0 ? suelo(inversion / cpc + 0.000001) : 0', ventas: 'clics * convierte / 100', por_venta: 'ventas > 0 ? inversion / ventas : 0', facturado: 'ventas * ticket' },
      cuerpo: { forma: 'texto', texto: "{num(redondea(ventas, ventas < 10 ? 1 : 0))}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: 'ventas, más o menos', tono: 'luz' },
        fila(cifra('Clics', 'num(clics, 0)'), cifra('Cuesta cada venta', "ventas > 0 ? euros(por_venta) : '–'")),
        { ...fila(cifra('Facturas', 'euros(facturado)'), cifra('Por cada euro', "inversion > 0 ? euros(facturado / inversion, 2) : '–'", { tono: "facturado >= inversion ? 'verde' : 'coral'" })), si: 'ticket > 0' },
        fila(numero('inversion', 'Inversión (€)'), numero('cpc', 'Coste por clic (€)')),
        fila(numero('convierte', 'Compran (%)'), numero('ticket', 'Cada venta (€)')),
        { tipo: 'tabla', de: '[0.5, 1, 2, 3]', columnas: [{ titulo: 'Si inviertes', texto: '{euros(inversion * fila)}' }, { titulo: 'Ventas', texto: '{num(ventas * fila, 0)}' }] },
        { tipo: 'texto', estilo: 'nota', texto: 'Es una cuenta a ojo: al subir la inversión, el clic suele encarecerse.' },
      ],
      como_se_usa: 'Pon lo que inviertes, lo que cuesta el clic y cuántos de cada cien compran.',
    },
    pruebas: [
      { con: { inversion: 1000, cpc: 0.4, convierte: 2 }, lee: ['texto 50', 'Clics: 2500|Clics: 2.500', 'Cuesta cada venta: 20 €', { no: 'Facturas' }], pasos: [{ pon: 'Cada venta (€)', valor: 60 }, { lee: ['Facturas: 3000 €|Facturas: 3.000 €', 'Por cada euro: 3,00 €'] }, { pon: 'Coste por clic (€)', valor: 0 }, { lee: ['Clics: 0', 'Cuesta cada venta: –'] }] },
    ],
  },
  {
    id: 'bono_clases',
    pide: [
      'Prácticas de conducir a 32 euros, llevo 14', 'Bono de diez clases de pilates, cuántas me quedan', 'Lleva la cuenta de las clases particulares que doy', 'Cuánto llevo gastado en clases', 'Sesiones de fisio que me quedan del bono', 'Apunta que hoy he ido a clase de guitarra', 'Las veces que viene la profesora y lo que le debo',
    ],
    para: 'Contar clases, prácticas o sesiones por su precio: cuántas van, lo que suman, lo que queda del bono y lo que falta por pagar.',
    ajusta: { que: 'de qué son: «Prácticas de conducir»', precio: 'euros por clase', llevo: 'cuántas lleva ya', bono: 'cuántas entran en el bono o piensa dar; 0 si no lo dice', pagadas: 'cuántas ha pagado ya; 0 si no lo dice' },
    invento: {
      nombre: 'Clases y bonos', icono: '🎫', resumen: 'Las que llevas, lo que suman y las que quedan',
      datos: { que: '', precio: 0, llevo: 0, bono: 0, pagadas: 0, dias_: [] },
      acciones: {
        una_mas: [{ pon: 'llevo', valor: 'llevo + 1' }, { anade: 'dias_', valor: 'hoy()', al_principio: true }, { suena: 'bien' }, { si: 'bono > 0 y llevo == bono', haz: [{ di: 'Era la última' }] }],
        quitar_una: [{ pon: 'llevo', valor: 'max(0, llevo - 1)' }, { quita: 'dias_', fila: '0' }],
        pagado_todo: [{ pon: 'pagadas', valor: 'llevo' }],
      },
      cuerpo: { forma: 'texto', texto: "{bono > 0 ? llevo + ' de ' + bono : llevo}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: '{que}', si: "que != ''", tono: 'luz' },
        { tipo: 'progreso', valor: 'llevo', max: 'bono', etiqueta: "{llevo >= bono ? 'Bono terminado' : bono - llevo == 1 ? 'Queda 1' : 'Quedan ' + (bono - llevo)}", si: 'bono > 0' },
        fila(boton('Una más hoy', 'una_mas', { estilo: 'principal' }), boton('Quitar una', 'quitar_una', { activo: 'llevo > 0' })),
        { ...fila(cifra('Suman', 'euros(llevo * precio)'), cifra('Sin pagar', 'euros(max(0, llevo - pagadas) * precio)', { tono: "llevo > pagadas ? 'amarillo' : 'verde'" })), si: 'precio > 0' },
        boton('Está todo pagado', 'pagado_todo', { si: 'precio > 0 y llevo > pagadas' }),
        { tipo: 'lista', de: 'dias_', texto: '{fecha(fila)}', quitar: false, si: 'cuenta(dias_) > 0' },
        grupo('Ajustes', campo('que', 'De qué son', { pista: 'Prácticas de conducir' }), fila(numero('precio', 'Euros cada una'), numero('bono', 'Bono (0, sin bono)')), fila(numero('llevo', 'Llevo'), numero('pagadas', 'Pagadas'))),
      ],
      como_se_usa: 'Toca «Una más hoy» cada vez que vayas.',
    },
    pruebas: [
      { con: { que: 'Prácticas', precio: 32, llevo: 14 }, lee: ['texto 14', 'Prácticas', 'Suman: 448 €', { no: 'Quedan' }], pasos: [{ pulsa: 'Una más hoy' }, { lee: ['Suman: 480 €', 'Sin pagar: 480 €'] }, { pulsa: 'Está todo pagado' }, { pulsa: 'Una más hoy' }, { lee: ['Sin pagar: 32 €', 'texto 16'] }, { pulsa: 'Quitar una' }, { lee: ['texto 15', 'Sin pagar: 0 €'] }] },
      { con: { bono: 10, llevo: 8 }, lee: ['8 de 10', 'Quedan 2', { no: 'Suman' }], pasos: [{ pulsa: 'Una más hoy' }, { lee: ['Queda 1'] }, { pulsa: 'Una más hoy' }, { lee: ['Bono terminado', { efecto: 'di' }] }] },
    ],
  },
  {
    id: 'bote_multas',
    pide: [
      'Un bote de palabrotas a 50 céntimos', 'Quien llega tarde paga un euro', 'Apunta los cafés de la máquina que se toma cada uno', 'Multas del equipo por faltar a entrenar', 'Lo que debe cada uno de las cervezas de la nevera', 'Hucha de multas de la oficina', 'Un euro cada vez que alguien diga «literalmente»',
    ],
    para: 'Un bote donde cada uno paga una cantidad fija por cada vez: multas, palabrotas, cafés o bebidas. Para poner dinero e ir gastándolo, bote_comun; para un regalo, colecta_regalo.',
    ajusta: { motivo: 'por qué se paga: «Palabrotas»', precio: 'euros por cada vez', gente: 'quiénes: [{"nombre":"Ana","veces":0}]' },
    invento: {
      nombre: 'El bote', icono: '🫙', resumen: 'Cada vez que pasa, un poco más al bote',
      datos: { motivo: '', precio: 0.5, gente: [{ nombre: 'Persona 1', veces: 0 }, { nombre: 'Persona 2', veces: 0 }], ultimos: [], cobrado: 0 },
      calculos: { hay_en_bote: 'suma(gente, veces) * precio' },
      acciones: {
        una_vez: [{ pon: 'gente', fila: 'indice', campo: 'veces', valor: 'veces + 1' }, { anade: 'ultimos', valor: 'nombre' }, { suena: 'tic' }],
        quitar_ultima: [{ si: 'cuenta(ultimos) > 0 y contiene(gente.nombre, ultimos[-1])', haz: [{ pon: 'gente', fila: 'posicion(gente, nombre == ultimos[-1])', campo: 'veces', valor: 'max(0, busca(gente, nombre == ultimos[-1]).veces - 1)' }] }, { quita: 'ultimos', fila: '-1' }],
        ha_pagado: [{ pon: 'cobrado', valor: 'cobrado + veces * precio' }, { pon: 'gente', fila: 'indice', campo: 'veces', valor: '0' }, { quita: 'ultimos', donde: 'fila == fuera.nombre' }, { suena: 'bien' }],
      },
      cuerpo: { forma: 'montones', de: 'gente', valor: 'veces', etiqueta: '{nombre}', texto: '{euros(veces * precio)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{motivo == '' ? '' : motivo + ': '}{euros(precio)} cada vez", tono: 'luz' },
        { tipo: 'rejilla', de: 'gente', columnas: 2, texto: '{nombre}', toca: 'una_vez' },
        fila(cifra('Falta por cobrar', 'euros(hay_en_bote)'), cifra('En el bote', 'euros(cobrado)', { tono: 'verde' })),
        boton('Quitar la última', 'quitar_ultima', { estilo: 'suave', activo: 'cuenta(ultimos) > 0' }),
        grupo('Quién ha pagado ya', { tipo: 'lista', de: 'gente', texto: '{nombre}', detalle: "{veces == 1 ? '1 vez' : veces + ' veces'}", derecha: "{veces > 0 ? 'Cobrar ' + euros(veces * precio) : 'Al día'}", toca: 'ha_pagado', quitar: true, vacia: 'No hay nadie' }),
        grupo('Ajustes', { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(gente.nombre, nombre)', haz: [{ anade: 'gente', fila: { nombre: 'nombre', veces: '0' } }] }] }, fila(campo('motivo', 'Por qué se paga'), numero('precio', 'Euros cada vez'))),
      ],
      como_se_usa: 'Toca el nombre cada vez que le toque pagar.',
    },
    pruebas: [
      { con: { motivo: 'Palabrotas', precio: 0.5, gente: ['Ana', 'Luis'] }, lee: ['Palabrotas: 0,50 € cada vez', 'Ana 0 €'], pasos: [{ casilla: 0 }, { casilla: 0 }, { casilla: 1 }, { lee: ['Ana 1 €', 'Luis 0,50 €', 'Falta por cobrar: 1,50 €'] }, { pulsa: 'Quitar la última' }, { lee: ['Luis 0 €'] }, { toca: 'Ana', cual: 1 }, { lee: ['En el bote: 1 €', 'Falta por cobrar: 0 €'] }] },
    ],
  },
  // ---------- apuntar cada día ----------
  {
    id: 'cuenta_diaria',
    pide: [
      'Cuántas dominadas llevo este mes', 'Flauta 15 minutos al día, lleva los minutos de la semana', 'Los huevos que ponen las gallinas cada día', 'Cosecha del huerto en kilos', 'Kilómetros que ando cada día', 'Páginas escritas al día y total del mes', 'Apunta cuánto hago cada día y súmalo por semanas', 'Minutos de práctica de piano con una meta diaria', 'Hoy quiero hacer 100 flexiones, voy apuntando de poco en poco',
    ],
    para: 'Apuntar una cantidad cada día (minutos, kilos, kilómetros, repeticiones, huevos) y ver lo que suma hoy, la semana y el mes, con meta si se quiere. Para hábitos de sí o no, habitos_con_racha; pasos, pasos_diarios; para no pasarse de un tope, tope_diario.',
    ajusta: { que: 'qué se apunta: «Flauta»', unidad: 'en qué se cuenta: «minutos», «kilos», «dominadas»', meta_dia: 'meta al día; 0 si no hay', apuntes: 'lo que ya ha hecho: [{"cantidad":15,"dia":"$hoy"}]' },
    invento: {
      nombre: 'Cuenta diaria', icono: '📈', resumen: 'Lo que haces cada día y lo que va sumando',
      datos: { que: '', unidad: '', meta_dia: 0, apuntes: [] },
      calculos: {
        lunes_: LUNES, hoy_van: 'suma(filtra(apuntes, dia == hoy()), cantidad)', semana: 'suma(filtra(apuntes, dia >= lunes_ y dia <= hoy()), cantidad)',
        este_mes: 'suma(filtra(apuntes, mes(dia) == mes(hoy()) y ano(dia) == ano(hoy())), cantidad)', ultimos_siete: 'mapa(rango(-6, 0), suma_dias(hoy(), fila))',
      },
      cuerpo: { forma: 'texto', texto: "{num(hoy_van)}{meta_dia > 0 ? ' de ' + num(meta_dia) : ''}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{que == '' ? 'Hoy' : que + ', hoy'}{unidad == '' ? '' : ' · ' + unidad}{meta_dia > 0 y hoy_van >= meta_dia ? ' · ¡meta cumplida!' : ''}", tono: "meta_dia > 0 y hoy_van >= meta_dia ? 'verde' : 'luz'" },
        { tipo: 'formulario', campos: [{ id: 'cantidad', etiqueta: 'Cuánto', tipo: 'numero' }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Apuntar', al_enviar: [{ anade: 'apuntes', fila: { cantidad: 'cantidad', dia: 'dia' } }, { si: 'meta_dia > 0 y dia == hoy() y hoy_van >= meta_dia y hoy_van - cantidad < meta_dia', haz: [{ celebra: true }] }] },
        fila(cifra('Esta semana', 'num(semana)'), cifra('Este mes', 'num(este_mes)'), cifra('En total', 'num(suma(apuntes, cantidad))')),
        { tipo: 'grafico', forma: 'barras', de: 'ultimos_siete', etiqueta: '{primeros(parte(dia_semana(fila), \'\'), 1)[0]}', valor: 'suma(filtra(apuntes, dia == fuera), cantidad)', texto: '{num(suma(filtra(apuntes, dia == fuera), cantidad))}', si: 'cuenta(apuntes) > 0' },
        grupo('Lo apuntado', { tipo: 'lista', de: 'primeros(invierte(ordena(apuntes, dia)), 30)', texto: '{num(cantidad)} {unidad}', derecha: '{fecha(dia)}', quitar: true, vacia: 'Nada todavía' }),
        grupo('Ajustes', fila(campo('que', 'Qué apuntas'), campo('unidad', 'En qué', { pista: 'minutos' })), numero('meta_dia', 'Meta al día (0, sin meta)')),
      ],
      como_se_usa: 'Dime «hoy, quince» y lo voy sumando.',
    },
    pruebas: [
      { con: { que: 'Flauta', unidad: 'minutos', meta_dia: 15 }, lee: ['texto 0 de 15', 'Flauta, hoy · minutos'], pasos: [{ envia: 'Apuntar', valores: { cantidad: 10 } }, { lee: ['10 de 15', { no: 'meta cumplida' }] }, { envia: 'Apuntar', valores: { cantidad: 7.5 } }, { lee: ['17,5 de 15', '¡meta cumplida!', 'En total: 17,5', { efecto: 'celebra' }] }, { espera: 86400 }, { lee: ['texto 0 de 15', 'En total: 17,5'] }, { quita: '10 minutos' }, { lee: ['En total: 7,5'] }] },
      { con: { que: 'Huevos', apuntes: [{ cantidad: 5, dia: '$hoy-60' }, { cantidad: 4, dia: '$hoy' }] }, lee: ['texto 4', 'Esta semana: 4', 'Este mes: 4', 'En total: 9'] },
    ],
  },
  {
    id: 'tope_diario',
    pide: [
      'No quiero tomar más de tres cafés al día', 'Limitarme a dos cervezas', 'Avísame si me paso de cuatro cigarros', 'Tope diario de dulces', 'Cuántos cafés llevo hoy', 'Controlar los refrescos que bebo', 'Como mucho cinco veces al día mirar las redes',
    ],
    para: 'Contar algo que se quiere limitar cada día (cafés, cervezas, cigarros, dulces) y ver cuántos quedan hasta el tope. Para dejarlo del todo, dias_sin; para llegar a una meta, cuenta_diaria.',
    ajusta: { que: 'qué se limita, en plural: «cafés»', tope: 'máximo al día', emoji_: 'un emoji de eso: ☕ 🍺 🚬 🍫 🥤' },
    invento: {
      nombre: 'Tope del día', icono: '✋', resumen: 'Cuántos llevas hoy y cuántos te quedan',
      datos: { que: '', tope: 3, emoji_: '☕', tomados: [] },
      calculos: { llevo: 'cuenta(tomados, dia == hoy())', me_quedan: 'tope - llevo', siete_dias: 'mapa(rango(-6, 0), suma_dias(hoy(), fila))' },
      acciones: {
        uno_mas: [{ anade: 'tomados', fila: { dia: 'hoy()', a_las: 'hora()' } }, { suena: 'toque' }, { si: 'llevo == tope', haz: [{ di: 'Era el último de hoy' }] }, { si: 'llevo > tope', haz: [{ vibra: true }, { di: 'Te has pasado del tope' }] }],
        quitar_el_ultimo: [{ si: 'llevo > 0', haz: [{ quita: 'tomados', fila: '-1' }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'llevo', max: 'tope', texto: '{llevo} de {tope}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{me_quedan < 0 ? 'Te has pasado por ' + -me_quedan : me_quedan == 0 ? 'Hasta aquí por hoy' : me_quedan == 1 ? 'Te queda 1' : 'Te quedan ' + me_quedan}", tono: "me_quedan < 0 ? 'coral' : me_quedan == 0 ? 'amarillo' : 'verde'" },
        boton('{emoji_} Uno más', 'uno_mas', { estilo: 'grande' }),
        boton('Quitar el último', 'quitar_el_ultimo', { estilo: 'suave', activo: 'llevo > 0' }),
        { tipo: 'texto', texto: "Hoy, a las {junta(filtra(tomados, dia == hoy()).a_las, ', ')}", si: 'llevo > 0' },
        { tipo: 'grafico', forma: 'barras', de: 'siete_dias', etiqueta: "{primeros(parte(dia_semana(fila), ''), 1)[0]}", valor: 'cuenta(tomados, dia == fuera)', texto: '{cuenta(tomados, dia == fuera)}', si: 'alguna(tomados, dia < hoy())' },
        contador('tope', "{que == '' ? 'Máximo al día' : 'Máximo de ' + que + ' al día'}", 0, 100),
        grupo('Ajustes', campo('que', 'Qué quieres limitar', { pista: 'cafés' }), { tipo: 'opciones', dato: 'emoji_', opciones: "unicos(une(['☕', '🍺', '🚬', '🍫', '🥤', '📱'], emoji_))" }),
      ],
      como_se_usa: 'Toca el botón con cada uno y te digo cuántos te quedan.',
    },
    pruebas: [
      { con: { que: 'cafés', tope: 2 }, lee: ['0 de 2', 'Te quedan 2', 'Máximo de cafés al día: 2'], pasos: [{ accion: 'uno_mas' }, { lee: ['Te queda 1', 'Hoy, a las 12:00'] }, { accion: 'uno_mas' }, { lee: ['Hasta aquí por hoy', { efecto: 'di' }] }, { accion: 'uno_mas' }, { lee: ['Te has pasado por 1', '3 de 2'] }, { pulsa: 'Quitar el último' }, { lee: ['2 de 2'] }, { espera: 86400 }, { lee: ['0 de 2'] }] },
    ],
  },
  {
    id: 'contracciones',
    pide: [
      'Contador de contracciones, cada cuánto y cuánto duran', 'Estoy de parto, mide las contracciones', 'Cronometrar contracciones del embarazo', 'Cada cuántos minutos me vienen', 'Creo que me he puesto de parto', 'Apuntar cuándo empieza y acaba cada contracción',
    ],
    para: 'Medir las contracciones del parto, y nada más: cuánto dura cada una y cada cuánto vienen. No dice si hay que ir al hospital.',
    ajusta: {},
    invento: {
      nombre: 'Contracciones', icono: '🤰', resumen: 'Cuánto dura cada una y cada cuánto vienen',
      datos: { apuntes: [], con_dolor: false, separa: 0 },
      calculos: { recientes: 'ultimos(apuntes, 3)', separadas: 'filtra(recientes, cada_seg > 0)' },
      cronos: { esta: {}, desde_la_ultima: {} },
      acciones: {
        empieza_una: [{ si: 'no con_dolor', haz: [{ pon: 'separa', valor: 'lleva(desde_la_ultima)' }, { crono: 'desde_la_ultima', orden: 'reinicia' }, { crono: 'desde_la_ultima', orden: 'empieza' }, { crono: 'esta', orden: 'reinicia' }, { crono: 'esta', orden: 'empieza' }, { pon: 'con_dolor', valor: 'verdadero' }] }],
        ya_ha_pasado: [{ si: 'con_dolor', haz: [{ crono: 'esta', orden: 'para' }, { anade: 'apuntes', fila: { a_las: 'hora()', dura_seg: 'lleva(esta)', cada_seg: 'separa' } }, { pon: 'con_dolor', valor: 'falso' }, { crono: 'esta', orden: 'reinicia' }] }],
        borrar_todo: [{ vacia: 'apuntes' }, { pon: 'con_dolor', valor: 'falso' }, { vacia: 'separa' }, { crono: 'esta', orden: 'reinicia' }, { crono: 'desde_la_ultima', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'reloj', crono: 'esta' },
      pantalla: [
        boton('Empieza una', 'empieza_una', { estilo: 'grande', si: 'no con_dolor' }), boton('Ya ha pasado', 'ya_ha_pasado', { estilo: 'grande', si: 'con_dolor', tono: 'verde' }),
        fila(cifra('Vienen cada', "cuenta(separadas) > 0 ? duracion(media(separadas, cada_seg)) : '–'", { tono: 'luz' }), cifra('Duran', "cuenta(recientes) > 0 ? duracion(media(recientes, dura_seg)) : '–'")),
        { tipo: 'texto', estilo: 'nota', texto: 'De media, en las tres últimas. En minutos y segundos.', si: 'cuenta(apuntes) > 0' },
        { tipo: 'lista', de: 'invierte(apuntes)', texto: 'Ha durado {duracion(dura_seg)}', detalle: "{cada_seg > 0 ? duracion(cada_seg) + ' desde la anterior' : 'La primera'}", derecha: '{a_las}', quitar: true, vacia: 'Toca el botón al empezar la primera' },
        { tipo: 'texto', estilo: 'nota', texto: 'Haz caso a lo que te haya dicho tu matrona. Si rompes aguas, sangras, notas menos al bebé, no has llegado a la semana 37 o tienes dudas, llama ya o ve al hospital.' },
        boton('Borrar todo', 'borrar_todo', { estilo: 'suave', activo: 'cuenta(apuntes) > 0' }),
      ],
      como_se_usa: 'Toca el botón cuando empiece y otra vez cuando pase.',
    },
    pruebas: [
      { lee: ['Vienen cada: –', 'Toca el botón'], pasos: [{ pulsa: 'Empieza una' }, { espera: 40 }, { pulsa: 'Ya ha pasado' }, { lee: ['Duran: 00:40', 'La primera', 'Vienen cada: –'] }, { espera: 260 }, { pulsa: 'Empieza una' }, { espera: 60 }, { pulsa: 'Ya ha pasado' }, { lee: ['Vienen cada: 05:00', 'Duran: 00:50', 'Ha durado 01:00'] }, { pulsa: 'Borrar todo' }, { lee: ['Duran: –'] }] },
    ],
  },
  // ---------- tiempo ----------
  {
    id: 'llego_a_todo',
    pide: [
      'Dime si llego a todo: tengo 8 horas y las tareas duran 3, 2 y 4', 'Me da tiempo a hacer todo esto hoy', 'Tengo tres horas libres, qué me cabe', 'Sumar lo que tardo en cada tarea y ver si entra en la mañana', 'Voy justo de tiempo, calcula si acabo', 'Cuántas horas me faltan para terminarlo todo',
    ],
    para: 'Sumar lo que dura cada tarea y ver si cabe en las horas que hay, y a qué hora se acabaría. Para colocar el día hora a hora, bloques_dia.',
    ajusta: { tengo: 'horas que hay (media hora es 0.5)', tareas: 'lo que hay que hacer y sus horas: [{"que":"Informe","horas":3}]; sin nombres, «Tarea 1», «Tarea 2»' },
    invento: {
      nombre: '¿Llego a todo?', icono: '⌛', resumen: 'Lo que dura todo contra el tiempo que tienes',
      datos: { tengo: 8, tareas: [] },
      calculos: { hacen_falta: 'suma(tareas, horas)', margen: 'tengo - hacen_falta', caben: 'cuenta(tareas, suma(primeros(tareas, indice + 1), horas) <= tengo)' },
      cuerpo: { forma: 'medidor', valor: 'hacen_falta', max: 'tengo', texto: '{num(hacen_falta)} de {num(tengo)} h' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cuenta(tareas) == 0 ? 'Apunta lo que tienes que hacer' : margen >= 0 ? 'Sí, llegas' : 'No llegas'}", tono: "cuenta(tareas) == 0 ? 'normal' : margen >= 0 ? 'verde' : 'coral'" },
        { tipo: 'texto', si: 'cuenta(tareas) > 0', texto: "{margen > 0 ? 'Te sobran ' + num(margen) + ' h' : margen == 0 ? 'Justo, sin un minuto libre' : 'Te faltan ' + num(-margen) + ' h. Por orden, te da tiempo a ' + (caben == 1 ? '1 tarea' : caben + ' tareas')}. Si empiezas ahora, acabas a las {suma_minutos(hora(), hacen_falta * 60)}." },
        { tipo: 'lista', de: 'tareas', texto: '{que}', derecha: '{num(horas)} h', tono: "suma(primeros(tareas, indice + 1), horas) <= tengo ? 'normal' : 'coral'", quitar: true, vacia: 'Nada todavía' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Tarea' }, { id: 'horas', etiqueta: 'Horas', tipo: 'numero', inicial: '1' }], boton: 'Añadir', en: 'tareas' },
        contador('tengo', 'Horas que tengo', 0, 200, { paso: 0.5 }),
      ],
      como_se_usa: 'Dime cuántas horas tienes y lo que dura cada cosa.',
    },
    pruebas: [
      { con: { tengo: 8, tareas: [{ que: 'Tarea 1', horas: 3 }, { que: 'Tarea 2', horas: 2 }, { que: 'Tarea 3', horas: 4 }] }, lee: ['9 de 8 h', 'No llegas', 'Te faltan 1 h', 'te da tiempo a 2 tareas', 'acabas a las 21:00'], pasos: [{ quita: 'Tarea 2' }, { lee: ['Sí, llegas', 'Te sobran 1 h', 'acabas a las 19:00'] }, { pon: 'Horas que tengo', valor: 7 }, { lee: ['Justo'] }] },
      { lee: ['Apunta lo que tienes'], pasos: [{ envia: 'Añadir', valores: { que: 'Leer', horas: 1.5 } }, { lee: ['Te sobran 6,5 h'] }] },
    ],
  },
  {
    id: 'simulacro_examen',
    pide: [
      'Simulacro de examen: 60 minutos, 30 preguntas, cuánto me queda por pregunta', 'Controlar el tiempo de un test', 'Practicar un examen con reloj', 'Voy bien de tiempo en el examen', 'Dos horas para cinco ejercicios', 'Un cronómetro que me diga si voy retrasado con las preguntas', 'Ensayar la oposición con el tiempo de verdad',
    ],
    para: 'El reloj de un examen con sus preguntas: lo que queda, el tiempo que toca a cada una y si se va adelantado o retrasado. La nota de un test, nota_test.',
    ajusta: { minutos: 'lo que dura el examen', preguntas: 'cuántas preguntas o ejercicios tiene' },
    invento: {
      nombre: 'Simulacro de examen', icono: '📝', resumen: 'El tiempo que te queda para cada pregunta',
      datos: { minutos: 60, preguntas: 30, hechas: 0 },
      calculos: { faltan_p: 'max(0, preguntas - hechas)', por_pregunta: 'faltan_p > 0 ? quedan(examen) / faltan_p : 0', toca_ir: 'minutos > 0 ? suelo(lleva(examen) / (minutos * 60) * preguntas) : 0', empezado: 'lleva(examen) > 0 o en_marcha(examen)' },
      cronos: { examen: { segundos: 'minutos * 60', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'Se acabó el tiempo. Has hecho {hechas} de {preguntas}.' }] } },
      acciones: {
        empezar: [{ crono: 'examen', orden: 'empieza' }], pausa: [{ crono: 'examen', orden: 'para' }], de_cero: [{ crono: 'examen', orden: 'reinicia' }, { pon: 'hechas', valor: '0' }],
        pregunta_hecha: [{ si: 'faltan_p > 0', haz: [{ pon: 'hechas', valor: 'hechas + 1' }, { suena: 'toque' }, { si: 'faltan_p == 0', haz: [{ crono: 'examen', orden: 'para' }, { celebra: true }, { di: 'Terminado. Te han sobrado {suelo(quedan(examen) / 60)} minutos para repasar.' }] }] }],
        una_menos: [{ pon: 'hechas', valor: 'max(0, hechas - 1)' }],
      },
      cuerpo: { forma: 'reloj', crono: 'examen' },
      pantalla: [
        { tipo: 'crono', crono: 'examen', etiqueta: '{hechas} de {preguntas} hechas', botones: false },
        { tipo: 'texto', estilo: 'titulo', texto: "{faltan_p == 0 ? '¡Todas hechas!' : 'Te tocan ' + duracion(por_pregunta) + ' por pregunta'}", tono: "faltan_p == 0 ? 'verde' : 'luz'" },
        { tipo: 'texto', si: 'empezado y faltan_p > 0', texto: "{hechas >= toca_ir ? (hechas - toca_ir > 1 ? 'Vas ' + (hechas - toca_ir) + ' por delante' : 'Vas bien de tiempo') : 'Vas ' + (toca_ir - hechas) + ' por detrás'}", tono: "hechas >= toca_ir ? 'verde' : 'coral'" },
        boton('Pregunta hecha', 'pregunta_hecha', { estilo: 'grande', si: 'en_marcha(examen)', activo: 'faltan_p > 0' }),
        fila(boton("{empezado ? 'Seguir' : 'Empezar'}", 'empezar', { estilo: 'principal', si: 'no en_marcha(examen)', activo: 'quedan(examen) > 0' }), boton('Pausa', 'pausa', { si: 'en_marcha(examen)' }), boton('Una menos', 'una_menos', { activo: 'hechas > 0' })),
        boton('De cero', 'de_cero', { estilo: 'suave', si: 'empezado o hechas > 0' }),
        { ...grupo('Ajustes', contador('minutos', 'Minutos', 1, 600, { paso: 5 }), contador('preguntas', 'Preguntas', 1, 500)), si: 'no empezado' },
      ],
      como_se_usa: 'Dale a empezar y toca «Pregunta hecha» con cada una.',
    },
    pruebas: [
      { con: { minutos: 60, preguntas: 30 }, lee: ['0 de 30 hechas', 'Te tocan 02:00 por pregunta'], pasos: [{ pulsa: 'Empezar' }, { espera: 600 }, { lee: ['Vas 5 por detrás', 'Te tocan 01:40'] }, { pulsa: 'Pregunta hecha' }, { lee: ['Vas 4 por detrás', '1 de 30'] }, { espera: 3000 }, { lee: [{ efecto: 'di' }] }] },
      { con: { minutos: 10, preguntas: 1 }, pasos: [{ pulsa: 'Empezar' }, { pulsa: 'Pregunta hecha' }, { lee: ['¡Todas hechas!', { efecto: 'celebra' }] }, { pulsa: 'De cero' }, { lee: ['0 de 1 hechas'] }] },
    ],
  },
  {
    id: 'entreno_intervalos',
    pide: [
      'Entreno por intervalos: calentar 5 minutos, 6 veces 1 minuto fuerte y 1 suave, y enfriar 5', 'Series de correr con calentamiento y vuelta a la calma', 'Alternar andar y correr', 'Dos minutos corriendo y uno andando, ocho veces', 'Fartlek con avisos', 'Intervalos en la bici estática', 'Cambios de ritmo en la cinta con voz',
    ],
    para: 'Correr, andar o pedalear con cambios de ritmo: calentamiento, tramos fuertes y suaves, y enfriar, avisando con voz. Para ejercicios de gimnasio con descansos cortos, intervalos_hiit.',
    ajusta: { calentar: 'minutos de calentamiento; 0 si no', fuerte: 'segundos de cada tramo fuerte', suave: 'segundos de cada tramo suave', veces: 'cuántas veces', enfriar: 'minutos para enfriar; 0 si no', nombre_fuerte: '«Corre», «Fuerte»', nombre_suave: '«Anda», «Suave»' },
    invento: {
      nombre: 'Cambios de ritmo', icono: '🏃', resumen: 'Te aviso de cada cambio, de principio a fin',
      datos: { calentar: 5, fuerte: 60, suave: 60, veces: 6, enfriar: 5, nombre_fuerte: 'Fuerte', nombre_suave: 'Suave', paso_n: 0 },
      calculos: {
        ultimo: 'veces * 2 + 1', acabado: 'paso_n > ultimo', vuelta: 'suelo((paso_n + 1) / 2)',
        fase: "acabado ? '¡Hecho!' : paso_n == 0 ? 'Calienta' : paso_n == ultimo ? 'Enfría' : resto(paso_n, 2) == 1 ? nombre_fuerte : nombre_suave",
        dura_fase: 'acabado ? 0 : paso_n == 0 ? calentar * 60 : paso_n == ultimo ? enfriar * 60 : resto(paso_n, 2) == 1 ? fuerte : suave',
      },
      cronos: { tramo: { segundos: 'dura_fase', al_terminar: 'siguiente' }, total_t: {} },
      acciones: {
        empezar: [{ si: 'acabado', haz: 'de_cero' }, { si: 'paso_n == 0 y calentar == 0', haz: [{ pon: 'paso_n', valor: '1' }] }, { crono: 'tramo', orden: 'empieza' }, { crono: 'total_t', orden: 'empieza' }],
        pausa: [{ crono: 'tramo', orden: 'para' }, { crono: 'total_t', orden: 'para' }],
        de_cero: [{ crono: 'tramo', orden: 'reinicia' }, { crono: 'total_t', orden: 'reinicia' }, { pon: 'paso_n', valor: '0' }],
        siguiente: [
          { si: 'no acabado', haz: [{ crono: 'tramo', orden: 'reinicia' }, { pon: 'paso_n', valor: 'paso_n + 1' }, { si: 'paso_n == ultimo y enfriar == 0', haz: [{ pon: 'paso_n', valor: 'paso_n + 1' }] },
            { vibra: true }, { si: 'acabado', haz: [{ crono: 'total_t', orden: 'para' }, { celebra: true }, { suena: 'fanfarria' }, { di: '¡Hecho! Buen trabajo.' }], sino: [{ suena: 'campana' }, { di: '{fase}' }, { crono: 'tramo', orden: 'empieza' }] }] },
        ],
      },
      cuerpo: { forma: 'reloj', crono: 'tramo' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{fase}', tono: "acabado ? 'verde' : fase == nombre_fuerte ? 'coral' : 'azul'" },
        { tipo: 'crono', crono: 'tramo', etiqueta: "{paso_n > 0 y paso_n < ultimo ? 'Vuelta ' + vuelta + ' de ' + veces : 'Llevas ' + duracion(lleva(total_t))}", botones: false, si: 'no acabado' },
        fila(boton("{lleva(total_t) > 0 y no acabado ? 'Seguir' : 'Empezar'}", 'empezar', { estilo: 'principal', si: 'no en_marcha(tramo)' }), boton('Pausa', 'pausa', { si: 'en_marcha(tramo)' }), boton('Saltar', 'siguiente', { si: 'en_marcha(tramo)' }), boton('De cero', 'de_cero', { estilo: 'suave' })),
        cifra('En total', 'duracion(calentar * 60 + veces * (fuerte + suave) + enfriar * 60)'),
        { ...grupo('Ajustes',
          contador('veces', 'Veces', 1, 60), contador('fuerte', '{nombre_fuerte} (segundos)', 5, 3600, { paso: 5 }), contador('suave', '{nombre_suave} (segundos)', 5, 3600, { paso: 5 }),
          contador('calentar', 'Calentar (minutos)', 0, 60), contador('enfriar', 'Enfriar (minutos)', 0, 60), fila(campo('nombre_fuerte', 'Tramo fuerte'), campo('nombre_suave', 'Tramo suave'))), si: 'no en_marcha(tramo)' },
      ],
      como_se_usa: 'Dale a empezar, guarda la pantalla encendida y te digo cuándo cambiar.',
    },
    pruebas: [
      { con: { calentar: 5, fuerte: 60, suave: 30, veces: 2, enfriar: 5, nombre_fuerte: 'Corre', nombre_suave: 'Anda' }, lee: ['Calienta', 'En total: 13:00'], pasos: [{ pulsa: 'Empezar' }, { espera: 300 }, { lee: ['Corre', 'Vuelta 1 de 2', { efecto: 'di' }] }, { espera: 60 }, { lee: ['Anda', '00:30', 'Vuelta 1 de 2'] }, { espera: 30 }, { lee: ['Vuelta 2 de 2'] }, { espera: 90 }, { lee: ['Enfría'] }, { espera: 300 }, { lee: ['¡Hecho!', { efecto: 'celebra' }] }, { pulsa: 'Empezar' }, { lee: ['Calienta'] }] },
      { con: { calentar: 0, enfriar: 0, veces: 1, fuerte: 10, suave: 5 }, pasos: [{ pulsa: 'Empezar' }, { lee: ['Fuerte'] }, { pulsa: 'Saltar' }, { lee: ['Suave'] }, { pulsa: 'Saltar' }, { lee: ['¡Hecho!'] }] },
    ],
  },
  {
    id: 'repertorio',
    pide: [
      'Orden de las canciones del concierto con lo que dura cada una', 'Setlist del grupo', 'Cuánto dura el repertorio entero', 'Las canciones que vamos a tocar el sábado', 'Playlist para una hora justa, suma las duraciones', 'Repertorio del coro y a qué hora acabamos',
    ],
    para: 'Las canciones de un concierto o ensayo por orden, con lo que dura cada una, el total y a qué hora se acaba. No pone música. Canciones para los momentos de una fiesta, canciones_fiesta.',
    ajusta: { temas: 'las canciones con minutos y segundos: [{"que":"Hey Jude","minu":7,"segu":11}]', empieza: 'hora a la que empieza, HH:MM; vacío si no la dice', pausa_seg: 'segundos entre canción y canción', hueco: 'minutos que hay para tocar; 0 si no lo dice' },
    invento: {
      nombre: 'Repertorio', icono: '🎸', resumen: 'Las canciones por orden y lo que dura todo',
      datos: { temas: [], empieza: '', pausa_seg: 0, hueco: 0, va: 0 },
      calculos: { segundos_t: 'suma(temas, minu * 60 + segu) + max(0, cuenta(temas) - 1) * pausa_seg' },
      acciones: {
        siguiente: [{ pon: 'va', valor: 'min(cuenta(temas), va + 1)' }], anterior: [{ pon: 'va', valor: 'max(0, va - 1)' }],
        adelantar: [{ si: 'indice > 0', haz: [{ anade: 'temas', fila: { que: 'temas[indice - 1].que', minu: 'temas[indice - 1].minu', segu: 'temas[indice - 1].segu' } }, { pon: 'temas', fila: 'indice - 1', campo: 'que', valor: 'que' }, { pon: 'temas', fila: 'indice - 1', campo: 'minu', valor: 'minu' }, { pon: 'temas', fila: 'indice - 1', campo: 'segu', valor: 'segu' }, { pon: 'temas', fila: 'indice', campo: 'que', valor: 'temas[-1].que' }, { pon: 'temas', fila: 'indice', campo: 'minu', valor: 'temas[-1].minu' }, { pon: 'temas', fila: 'indice', campo: 'segu', valor: 'temas[-1].segu' }, { quita: 'temas', fila: '-1' }] }],
      },
      cuerpo: { forma: 'texto', texto: '{duracion(segundos_t)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{empieza == '' ? (cuenta(temas) == 1 ? '1 canción' : cuenta(temas) + ' canciones') : 'Acabáis a las ' + suma_minutos(empieza, techo(segundos_t / 60))}", tono: 'luz' },
        { tipo: 'texto', si: 'hueco > 0', texto: "{segundos_t > hueco * 60 ? 'Os pasáis ' + duracion(segundos_t - hueco * 60) : 'Os sobran ' + duracion(hueco * 60 - segundos_t)}", tono: "segundos_t > hueco * 60 ? 'coral' : 'verde'" },
        pestanas({
          Canciones: [
            { tipo: 'lista', de: 'temas', texto: '{que}', derecha: '{duracion(minu * 60 + segu)}', tono: "indice == va ? 'luz' : indice < va ? 'suave' : 'normal'", quitar: true, vacia: 'Apunta la primera' },
            fila(boton('Anterior', 'anterior', { activo: 'va > 0' }), boton('Siguiente', 'siguiente', { estilo: 'principal', activo: 'va < cuenta(temas)' })),
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Canción' }, { id: 'minu', etiqueta: 'Minutos', tipo: 'numero', inicial: '3' }, { id: 'segu', etiqueta: 'Segundos', tipo: 'numero', inicial: '0' }], boton: 'Añadir', en: 'temas' },
          ],
          Orden: [{ tipo: 'texto', estilo: 'nota', texto: 'Toca una canción para subirla un puesto.' }, { tipo: 'lista', de: 'temas', texto: '{que}', toca: 'adelantar', quitar: false, vacia: 'Sin canciones' }],
          Horario: [campo('empieza', 'Empezáis a las', { formato: 'hora' }), contador('pausa_seg', 'Segundos entre canciones', 0, 300, { paso: 5 }), contador('hueco', 'Minutos que tenéis (0, sin límite)', 0, 600, { paso: 5 })],
        }),
      ],
      como_se_usa: 'Dime cada canción con lo que dura. En el concierto, ve tocando «Siguiente».',
    },
    pruebas: [
      { con: { temas: [{ que: 'Hey Jude', minu: 7, segu: 11 }, { que: 'Help!', minu: 2, segu: 20 }], empieza: '21:00', hueco: 10 }, lee: ['texto 09:31', 'Acabáis a las 21:10', 'Os sobran 00:29'], pasos: [{ pon: 'Segundos entre canciones', valor: 60 }, { lee: ['texto 10:31', 'Os pasáis 00:31'] }, { toca: 'Help!' }, { lee: ['1. Help! · 02:20', '2. Hey Jude · 07:11'] }, { pulsa: 'Siguiente' }, { lee: ['2. Hey Jude'] }, { quita: 'Hey Jude' }, { lee: ['texto 02:20'] }] },
    ],
  },
  // ---------- palabras ----------
  {
    id: 'contar_palabras',
    pide: [
      'Contar palabras de un texto que escribo', 'Cuántos caracteres tiene este texto', 'El trabajo no puede pasar de 500 palabras', 'Contador de letras para un tuit', 'Cuánto se tarda en leer esto en voz alta', 'Contar palabras y espacios de mi redacción',
    ],
    para: 'Contar palabras y letras de un texto y lo que se tarda en leerlo, con un máximo si se quiere. Para titulares y descripciones de anuncios, textos_anuncios.',
    ajusta: { texto_: 'el texto, si lo da', maximo: 'máximo permitido; 0 si no lo hay', cuenta_en: "'Palabras' o 'Letras', para el máximo" },
    invento: {
      nombre: 'Contar palabras', icono: '🔤', resumen: 'Palabras, letras y tiempo de lectura',
      datos: { texto_: '', maximo: 0, cuenta_en: 'Palabras' },
      calculos: {
        limpio: "recorta(sustituye(sustituye(sustituye(sustituye(texto_, '\n', ' '), '   ', ' '), '  ', ' '), '  ', ' '))",
        palabras: "limpio == '' ? 0 : largo(limpio) - largo(sustituye(limpio, ' ', '')) + 1", letras: 'largo(texto_)', van: "cuenta_en == 'Palabras' ? palabras : letras",
      },
      cuerpo: { forma: 'texto', texto: "{num(van)}{maximo > 0 ? ' de ' + num(maximo) : ''}" },
      pantalla: [
        { tipo: 'texto', si: 'maximo > 0', estilo: 'titulo', texto: "{van > maximo ? 'Te sobran ' + num(van - maximo) : 'Te quedan ' + num(maximo - van)}", tono: "van > maximo ? 'coral' : 'verde'" },
        campo('texto_', 'Escribe o pega el texto', { formato: 'largo' }),
        fila(cifra('Palabras', 'num(palabras)'), cifra('Letras', 'num(letras)', { detalle: "{num(largo(sustituye(sustituye(texto_, ' ', ''), '\n', '')))} sin espacios" })),
        fila(cifra('Leerlo', 'duracion(palabras / 220 * 60)'), cifra('En voz alta', 'duracion(palabras / 140 * 60)')),
        { tipo: 'opciones', dato: 'cuenta_en', opciones: ['Palabras', 'Letras'] },
        numero('maximo', 'Máximo (0, sin límite)'),
        boton('Borrar el texto', [{ vacia: 'texto_' }], { estilo: 'suave', activo: "texto_ != ''" }),
      ],
      como_se_usa: 'Pega el texto y te digo cuántas palabras tiene.',
    },
    pruebas: [
      { con: { texto_: 'Hola,  qué tal estás', maximo: 3 }, lee: ['texto 4 de 3', 'Te sobran 1', 'Letras: 20', '17 sin espacios|16 sin espacios'], pasos: [{ pon: '', valor: 'Letras' }, { lee: ['texto 20 de 3'] }, { pulsa: 'Borrar el texto' }, { lee: ['Palabras: 0', 'Letras: 0'] }, { pon: 'Escribe o pega el texto', valor: 'uno\ndos\n\ntres' }, { lee: ['Palabras: 3'] }] },
    ],
  },
  {
    id: 'teleprompter',
    pide: [
      'Teleprompter: un texto que voy pasando', 'Leer un texto en grande mientras grabo un vídeo', 'Que el texto pase solo mientras hablo', 'Quiero leer mi guion frase a frase', 'Letra grande para leer una lectura en la boda', 'Apuntador para grabar un reel',
    ],
    para: 'Un texto seguido, en grande, frase a frase, a mano o pasando solo. Si va por partes con su tiempo, discurso_partes.',
    ajusta: { texto_: 'el texto que hay que leer, si lo da', por_minuto: 'palabras por minuto si pasa solo (130, tranquilo)' },
    invento: {
      nombre: 'Teleprompter', icono: '🎬', resumen: 'Tu texto en grande, frase a frase',
      datos: { texto_: '', por_minuto: 130, va: 0 },
      calculos: {
        frases: "filtra(parte(sustituye(sustituye(sustituye(sustituye(texto_, '. ', '.\n'), '? ', '?\n'), '! ', '!\n'), '… ', '…\n'), '\n'), recorta(fila) != '')",
        n_frases: 'cuenta(frases)', esta_frase: "n_frases > 0 ? frases[min(va, n_frases - 1)] : ''",
      },
      cronos: { ritmo: { segundos: 'max(1.5, (cuenta(parte(esta_frase, \' \')) + 1) / max(30, por_minuto) * 60)', al_terminar: 'pasa_sola' } },
      acciones: {
        siguiente: [{ crono: 'ritmo', orden: 'reinicia' }, { si: 'va + 1 < n_frases', haz: [{ pon: 'va', valor: 'va + 1' }] }],
        pasa_sola: [{ crono: 'ritmo', orden: 'reinicia' }, { si: 'va + 1 < n_frases', haz: [{ pon: 'va', valor: 'va + 1' }, { crono: 'ritmo', orden: 'empieza' }] }],
        atras: [{ crono: 'ritmo', orden: 'reinicia' }, { pon: 'va', valor: 'max(0, va - 1)' }],
        que_pase_solo: [{ crono: 'ritmo', orden: 'empieza' }], parar: [{ crono: 'ritmo', orden: 'reinicia' }], al_principio: [{ crono: 'ritmo', orden: 'reinicia' }, { vacia: 'va' }],
      },
      cuerpo: { forma: 'pequeno' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{n_frases == 0 ? 'Pega abajo tu texto' : esta_frase}", tono: 'luz' },
        { tipo: 'texto', texto: "{va + 1 < n_frases ? frases[va + 1] : 'Fin'}", tono: 'suave', si: 'n_frases > 0' },
        { ...fila(boton('Atrás', 'atras', { activo: 'va > 0' }), boton('Siguiente', 'siguiente', { estilo: 'principal', activo: 'va + 1 < n_frases' })), si: 'n_frases > 0' },
        { ...fila(boton('Que pase solo', 'que_pase_solo', { si: 'no en_marcha(ritmo)', activo: 'va + 1 < n_frases' }), boton('Parar', 'parar', { si: 'en_marcha(ritmo)' }), boton('Al principio', 'al_principio', { estilo: 'suave', activo: 'va > 0' })), si: 'n_frases > 0' },
        { tipo: 'progreso', valor: 'va + 1', max: 'n_frases', etiqueta: 'Frase {va + 1} de {n_frases}', si: 'n_frases > 0' },
        contador('por_minuto', 'Palabras por minuto', 40, 300, { paso: 10 }),
        campo('texto_', 'El texto', { formato: 'largo', al_cambiar: 'al_principio' }),
      ],
      como_se_usa: 'Pega el texto y ve tocando «Siguiente», o deja que pase solo.',
    },
    pruebas: [
      { con: { texto_: 'Hola a todos. ¿Qué tal estáis? Hoy vamos a cocinar.', por_minuto: 60 }, lee: ['Hola a todos.', 'Frase 1 de 3'], pasos: [{ pulsa: 'Siguiente' }, { lee: ['¿Qué tal estáis?', 'Frase 2 de 3'] }, { pulsa: 'Atrás' }, { pulsa: 'Que pase solo' }, { espera: 4 }, { lee: ['Frase 2 de 3'] }, { espera: 4 }, { lee: ['Frase 3 de 3', 'Fin'] }, { pulsa: 'Al principio' }, { lee: ['Frase 1 de 3'] }] },
      { lee: ['Pega abajo tu texto'], pasos: [{ pon: 'El texto', valor: 'Una línea\nOtra línea' }, { lee: ['Una línea', 'Frase 1 de 2'] }] },
    ],
  },
  {
    id: 'contrasena_segura',
    pide: [
      'Invéntame una contraseña segura', 'Contraseñas seguras, dame una', 'Generador de claves', 'Una clave de 20 caracteres con símbolos', 'Necesito una contraseña fácil de recordar pero buena', 'Un PIN de seis números al azar',
    ],
    para: 'Inventar contraseñas al azar: de letras, números y símbolos, de palabras fáciles de recordar o un PIN. No las guarda ordenadas ni recuerda las de cada sitio.',
    ajusta: { clase_: "'Letras', 'Palabras' o 'PIN'", cuantos: 'caracteres con «Letras», palabras con «Palabras» o cifras con «PIN»', con_simbolos: 'false si no quiere símbolos' },
    invento: {
      nombre: 'Contraseña segura', icono: '🔑', resumen: 'Una contraseña nueva al azar, lista para copiar',
      datos: {
        clase_: 'Letras', cuantos: 16, con_simbolos: true, clave: '', trozos: [],
        letras_: [...'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ'], cifras_: [...'23456789'], signos_: [...'!@#$%&*+-?='],
        palabras_: ['gato', 'nube', 'tren', 'limon', 'faro', 'piedra', 'violin', 'cometa', 'bosque', 'taza', 'puente', 'raton', 'lluvia', 'manta', 'globo', 'queso', 'tambor', 'isla', 'cactus', 'reloj', 'zorro', 'pan', 'volcan', 'barco', 'lapiz', 'oveja', 'jardin', 'cuchara', 'planeta', 'zapato', 'farola', 'melon', 'castillo', 'tigre', 'ventana', 'pirata', 'ladrillo', 'nieve', 'guitarra', 'erizo', 'abeja', 'martillo', 'canela', 'espejo', 'ballena', 'mochila', 'cereza', 'dragon', 'escoba', 'fuente', 'hormiga', 'iglu', 'jirafa', 'koala', 'linterna', 'mapa', 'nido', 'olivo', 'pulpo', 'rueda', 'sandia', 'trompeta', 'uva', 'yogur'],
      },
      acciones: {
        otra: [
          { vacia: 'trozos' },
          { si: "clase_ == 'Palabras'", haz: [{ cada: 'rango(1, max(3, cuantos))', haz: [{ anade: 'trozos', valor: 'elige(palabras_)' }] }, { anade: 'trozos', valor: "'' + azar(100, 999)" }, { pon: 'clave', valor: "junta(trozos, '-')" }], sino: [
            { si: "clase_ == 'PIN'", haz: [{ cada: 'rango(1, cuantos)', haz: [{ anade: 'trozos', valor: "'' + azar(0, 9)" }] }], sino: [
              { anade: 'trozos', valor: 'elige(cifras_)' }, { anade: 'trozos', valor: 'elige(cifras_)' }, { si: 'con_simbolos', haz: [{ anade: 'trozos', valor: 'elige(signos_)' }, { anade: 'trozos', valor: 'elige(signos_)' }] },
              { cada: 'rango(cuenta(trozos) + 1, max(8, cuantos))', haz: [{ anade: 'trozos', valor: 'elige(letras_)' }] },
            ] }, { pon: 'clave', valor: "junta(baraja(trozos), '')" },
          ] },
          { vacia: 'trozos' }, { suena: 'toque' },
        ],
        al_estrenar: [{ haz: 'otra' }],
        cambiar_clase: [{ pon: 'cuantos', valor: "clase_ == 'Letras' ? 16 : clase_ == 'Palabras' ? 5 : 6" }, { haz: 'otra' }],
      },
      cuerpo: { forma: 'emoji', emoji: '🔑' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{clave}', tono: 'luz' },
        fila(boton('Copiar', [{ copia: '{clave}' }], { estilo: 'principal', activo: "clave != ''" }), boton('Otra', 'otra')),
        { tipo: 'opciones', dato: 'clase_', opciones: ['Letras', 'Palabras', 'PIN'], al_cambiar: 'cambiar_clase' },
        contador('cuantos', "{clase_ == 'Letras' ? 'Caracteres' : clase_ == 'Palabras' ? 'Palabras' : 'Cifras'}", "clase_ == 'Letras' ? 8 : clase_ == 'Palabras' ? 3 : 4", "clase_ == 'Letras' ? 40 : 10", { al_cambiar: 'otra' }),
        { tipo: 'interruptor', dato: 'con_simbolos', etiqueta: 'Con símbolos', si: "clase_ == 'Letras'", al_cambiar: 'otra' },
        { tipo: 'texto', estilo: 'nota', texto: 'Usa una distinta en cada sitio y guárdala en el llavero del móvil o en un gestor de contraseñas.' },
      ],
      como_se_usa: 'Cópiala y guárdala. Si no te gusta, toca «Otra».',
    },
    pruebas: [
      { con: { clase_: 'Letras', cuantos: 20 }, lee: ['Caracteres: 20', 'Con símbolos'], pasos: [{ pulsa: 'Copiar' }, { lee: [{ efecto: 'copia' }] }, { pon: '', valor: 'PIN' }, { lee: ['Cifras: 6', { no: 'Con símbolos' }] }, { pon: '', valor: 'Palabras' }, { lee: ['Palabras: 5', '-'] }] },
    ],
  },
  {
    id: 'wifi_visitas',
    pide: [
      'Contraseña del wifi para las visitas', 'La clave del wifi en grande para enseñarla', 'Mi red es CasaNoa y la clave gato-verde-27', 'Que mis invitados copien el wifi', 'El wifi del apartamento para los huéspedes', 'Un cartel con la red y la contraseña',
    ],
    para: 'Enseñar en grande la red y la contraseña del wifi de casa a las visitas. Para inventar una contraseña, contrasena_segura.',
    ajusta: { red: 'nombre de la red, tal cual', clave: 'la contraseña, tal cual', mensaje: 'algo más que quiera poner: normas, hora de salida' },
    invento: {
      nombre: 'Wifi de casa', icono: '📶', resumen: 'La red y la clave, en grande para las visitas',
      datos: { red: '', clave: '', mensaje: '' },
      cuerpo: { forma: 'emoji', emoji: '📶' },
      pantalla: [
        { tipo: 'texto', texto: "{red == '' ? 'Pon abajo tu red y su clave' : 'Red: ' + red}" },
        { tipo: 'texto', estilo: 'grande', texto: '{clave}', tono: 'luz', si: "clave != ''" },
        fila(boton('Copiar la clave', [{ copia: '{clave}' }], { estilo: 'principal', activo: "clave != ''" }), boton('Copiar para enviar', [{ copia: 'Wifi: {red}. Contraseña: {clave}' }], { activo: "clave != ''" })),
        { tipo: 'texto', texto: '{mensaje}', si: "mensaje != ''" },
        grupo('Cambiar', campo('red', 'Red'), campo('clave', 'Contraseña'), campo('mensaje', 'Algo más', { pista: 'El router está en el salón' })),
      ],
      como_se_usa: 'Enséñales la pantalla, o copia la clave y mándasela.',
    },
    pruebas: [
      { con: { red: 'CasaNoa', clave: 'gato-verde-27' }, lee: ['Red: CasaNoa', 'gato-verde-27'], pasos: [{ pulsa: 'Copiar la clave' }, { lee: [{ efecto: 'copia' }] }, { pon: 'Contraseña', valor: 'otra-9' }, { lee: ['otra-9'] }] },
      { lee: ['Pon abajo tu red'] },
    ],
  },
  {
    id: 'donde_aparque',
    pide: [
      'Dónde he aparcado', 'Apunta que he dejado el coche en la planta 2', 'Se me olvida siempre dónde dejo el coche', 'Plaza de parking del aeropuerto', 'He aparcado en la calle Mayor, avísame antes de que caduque el tique', 'La zona azul se me acaba a las seis', 'Recuérdame dónde está la bici',
    ],
    para: 'Apuntar a mano dónde se ha dejado el coche, la moto o la bici, y avisar antes de que se acabe el tique. No lo localiza solo.',
    ajusta: { sitio: 'dónde está: «Calle Mayor, frente a la farmacia»', plaza: 'planta, plaza o color, si lo dice', hasta: 'hora a la que acaba el tique, HH:MM; vacío si no hay' },
    invento: {
      nombre: 'Dónde aparqué', icono: '🅿️', resumen: 'El sitio donde has dejado el coche',
      datos: { sitio: '', plaza: '', hasta: '', antes_min: 10 },
      calculos: { faltan_min: "hasta == '' ? 0 : minutos_entre(hora(), hasta)" },
      acciones: { ya_lo_he_cogido: [{ vacia: 'sitio' }, { vacia: 'plaza' }, { vacia: 'hasta' }, { no_avises: true }] },
      cuerpo: { forma: 'emoji', emoji: "{sitio == '' y plaza == '' ? '🅿️' : '🚗'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{sitio == '' y plaza == '' ? 'Sin apuntar' : sitio == '' ? plaza : sitio}", tono: "sitio == '' y plaza == '' ? 'suave' : 'luz'" },
        { tipo: 'texto', estilo: 'titulo', texto: '{plaza}', si: "sitio != '' y plaza != ''" },
        { tipo: 'texto', si: "hasta != ''", texto: 'El tique acaba a las {hasta}' },
        boton('Avísame {antes_min} minutos antes', [{ avisa: "Se acaba el tique del aparcamiento a las {hasta}{sitio == '' ? '' : ': ' + sitio}", minutos: 'faltan_min - antes_min' }, { di: 'Te aviso a las {suma_minutos(hasta, -antes_min)}' }], { si: "hasta != ''", activo: 'faltan_min > antes_min', estilo: 'principal' }),
        campo('sitio', 'Dónde está', { pista: 'Calle Mayor, junto a la farmacia' }),
        fila(campo('plaza', 'Planta o plaza', { pista: '-2, B14' }), campo('hasta', 'Tique hasta las', { formato: 'hora' })),
        boton('Ya lo he cogido', 'ya_lo_he_cogido', { estilo: 'suave', si: "sitio != '' o plaza != ''" }),
      ],
      como_se_usa: 'Dime dónde lo has dejado y luego me preguntas.',
    },
    pruebas: [
      { con: { sitio: 'Calle Mayor', plaza: 'Planta 2', hasta: '13:00' }, lee: ['Calle Mayor', 'Planta 2', 'acaba a las 13:00'], pasos: [{ pulsa: 'Avísame 10 minutos antes' }, { lee: [{ efecto: 'avisa' }] }, { pulsa: 'Ya lo he cogido' }, { lee: ['Sin apuntar', { no: 'Planta 2' }] }] },
      { lee: ['Sin apuntar'], pasos: [{ pon: 'Planta o plaza', valor: 'B14' }, { lee: ['B14'] }] },
    ],
  },
  // ---------- en grupo ----------
  {
    id: 'jurado_concurso',
    pide: [
      'Concurso de disfraces, puntos del 1 al 10 de tres jurados', 'Que varios jueces puntúen a cada concursante', 'Concurso de tartas con jurado', 'Puntuar actuaciones como en la tele', 'Nota media del jurado para cada grupo', 'Certamen de talentos: quién gana según los jueces',
    ],
    para: 'Varios jurados ponen nota a cada concursante y gana la suma más alta. Si el público elige a sus favoritos por orden, votacion_puntos; un voto por persona, votacion.',
    ajusta: { gente: 'los concursantes: [{"nombre":"Drácula"}]', jurados: 'cuántos jurados hay', nota_max: 'la nota más alta: 5 o 10' },
    invento: {
      nombre: 'Concurso con jurado', icono: '🎭', resumen: 'Cada jurado pone su nota y sale el ganador',
      datos: { gente: [{ nombre: 'Concursante 1' }, { nombre: 'Concursante 2' }, { nombre: 'Concursante 3' }], jurados: 3, nota_max: 10, notas: [] },
      calculos: {
        puntos: 'mapa(gente, suma(filtra(notas, quien == fuera.nombre), nota))', le_toca: 'busca(gente, cuenta(notas, quien == fuera.nombre) < jurados)', acabado: 'cuenta(gente) > 0 y vacio(le_toca)',
        juez: 'acabado o cuenta(gente) == 0 ? 0 : cuenta(notas, quien == le_toca.nombre) + 1', mejor: 'cuenta(puntos) > 0 ? max(puntos) : 0', ganan: 'filtra(gente, puntos[indice] == mejor)',
      },
      acciones: {
        poner_nota: [{ si: 'juez > 0', haz: [{ anade: 'notas', fila: { quien: 'le_toca.nombre', nota: 'fila' } }, { suena: 'toque' }, { si: 'acabado', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: "{cuenta(ganan) == 1 ? 'Gana ' + ganan[0].nombre : 'Empate entre ' + junta(ganan.nombre, ' y ')}" }] }] }],
        quitar_ultima_nota: [{ quita: 'notas', fila: '-1' }], empezar_de_nuevo: [{ vacia: 'notas' }],
      },
      cuerpo: { forma: 'montones', de: 'gente', valor: 'puntos[indice]', etiqueta: '{nombre}', texto: '{num(puntos[indice])}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cuenta(gente) == 0 ? 'Añade a los concursantes' : acabado ? (cuenta(ganan) == 1 ? '¡Gana ' + ganan[0].nombre + '!' : 'Empate: ' + junta(ganan.nombre, ' y ')) : le_toca.nombre}", tono: 'luz' },
        { tipo: 'texto', texto: 'Nota del jurado {juez} de {jurados}', si: 'juez > 0' },
        { tipo: 'rejilla', de: 'rango(1, nota_max)', columnas: 5, texto: '{fila}', toca: 'poner_nota', si: 'juez > 0' },
        fila(boton('Quitar la última', 'quitar_ultima_nota', { activo: 'cuenta(notas) > 0' }), boton('Empezar otra vez', 'empezar_de_nuevo', { estilo: 'suave', activo: 'cuenta(notas) > 0' })),
        { tipo: 'tabla', si: 'cuenta(notas) > 0', de: 'ordena(gente, -suma(filtra(notas, quien == fuera.nombre), nota))', columnas: [{ titulo: 'Quién', texto: '{nombre}' }, { titulo: 'Notas', texto: "{junta(filtra(notas, quien == fuera.nombre).nota, ' · ')}" }, { titulo: 'Media', texto: "{cuenta(notas, quien == fuera.nombre) > 0 ? num(media(filtra(notas, quien == fuera.nombre), nota), 1) : '–'}" }] },
        grupo('Preparar el concurso',
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Concursante' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(gente.nombre, nombre)', haz: [{ anade: 'gente', fila: { nombre: 'nombre' } }] }] },
          { tipo: 'lista', de: 'gente', texto: '{nombre}', al_quitar: [{ quita: 'notas', donde: 'quien == fuera.nombre' }, { quita: 'gente', fila: 'indice' }], vacia: 'Nadie todavía' },
          contador('jurados', 'Jurados', 1, 12), contador('nota_max', 'Nota más alta', 3, 20)),
      ],
      como_se_usa: 'Sale cada concursante y cada jurado toca su nota.',
    },
    pruebas: [
      { con: { gente: ['Drácula', 'Bruja'], jurados: 2 }, lee: ['Drácula', 'Nota del jurado 1 de 2'], pasos: [{ casilla: 7 }, { lee: ['Nota del jurado 2 de 2', 'Drácula 8'] }, { casilla: 5 }, { lee: ['Nota del jurado 1 de 2', 'Drácula 14'] }, { casilla: 9 }, { casilla: 5 }, { lee: ['¡Gana Bruja!', 'Bruja 16', '10 · 6', { efecto: 'celebra' }] }, { pulsa: 'Quitar la última' }, { casilla: 3 }, { lee: ['Empate: Drácula y Bruja'] }, { quita: 'Bruja' }, { lee: ['¡Gana Drácula!'] }] },
    ],
  },
  {
    id: 'sacar_carta',
    pide: [
      'Saca una carta de la baraja española', 'Una carta al azar', 'Baraja de cartas para jugar sin cartas', 'Dame una carta de póker', 'Repartir cartas de una en una', 'No tenemos baraja, saca tú las cartas', 'A la carta más alta, quién reparte',
    ],
    para: 'Sacar cartas al azar de una baraja española o francesa, sin que se repitan hasta barajar. No es ningún juego con reglas: para eso, siete_y_media.',
    ajusta: { baraja_: "'Española' o 'Francesa'", con_ocho: 'true si la española lleva ochos y nueves (48 cartas)' },
    invento: {
      nombre: 'Baraja', icono: '🃏', resumen: 'Saca cartas de una en una, sin repetir',
      datos: { baraja_: 'Española', con_ocho: false, salidas: [] },
      calculos: {
        palos: "baraja_ == 'Española' ? ['oros', 'copas', 'espadas', 'bastos'] : ['corazones', 'picas', 'diamantes', 'tréboles']", signos: "baraja_ == 'Española' ? ['🪙', '🏆', '⚔️', '🌿'] : ['♥️', '♠️', '♦️', '♣️']",
        valores: "baraja_ == 'Francesa' ? ['As', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'Jota', 'Reina', 'Rey'] : une(une(['As', '2', '3', '4', '5', '6', '7'], con_ocho ? ['8', '9'] : []), ['Sota', 'Caballo', 'Rey'])",
        por_palo: 'cuenta(valores)', cartas: 'por_palo * 4', en_el_mazo: 'filtra(rango(0, cartas - 1), no contiene(salidas, fila))',
      },
      acciones: {
        sacar_carta: [{ si: 'cuenta(en_el_mazo) > 0', haz: [{ anade: 'salidas', valor: 'elige(en_el_mazo)' }, { suena: 'toque' }, { di: '{valores[resto(salidas[-1], por_palo)]} de {palos[suelo(salidas[-1] / por_palo)]}' }] }],
        barajar: [{ vacia: 'salidas' }, { suena: 'tic' }],
      },
      cuerpo: { forma: 'emoji', emoji: "{cuenta(salidas) == 0 ? '🃏' : signos[suelo(salidas[-1] / por_palo)]}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cuenta(salidas) == 0 ? 'Baraja lista' : valores[resto(salidas[-1], por_palo)] + ' de ' + palos[suelo(salidas[-1] / por_palo)]}", tono: 'luz' },
        boton('Sacar carta', 'sacar_carta', { estilo: 'grande', activo: 'cuenta(en_el_mazo) > 0' }),
        { tipo: 'texto', texto: "{cuenta(en_el_mazo) == 0 ? 'No quedan cartas' : cuenta(en_el_mazo) == 1 ? 'Queda 1 carta' : 'Quedan ' + cuenta(en_el_mazo) + ' cartas'}" },
        boton('Barajar de nuevo', 'barajar', { activo: 'cuenta(salidas) > 0' }),
        { tipo: 'lista', de: 'primeros(invierte(salidas), 10)', texto: '{valores[resto(fila, por_palo)]} de {palos[suelo(fila / por_palo)]}', quitar: false, si: 'cuenta(salidas) > 1' },
        { tipo: 'opciones', dato: 'baraja_', opciones: ['Española', 'Francesa'], al_cambiar: 'barajar' },
        { tipo: 'interruptor', dato: 'con_ocho', etiqueta: 'Con ochos y nueves', si: "baraja_ == 'Española'", al_cambiar: 'barajar' },
      ],
      como_se_usa: 'Toca «Sacar carta», o dime «otra carta».',
    },
    pruebas: [
      { lee: ['Quedan 40 cartas', 'Baraja lista'], pasos: [{ pulsa: 'Sacar carta' }, { lee: ['Quedan 39 cartas', 'de oros|de copas|de espadas|de bastos', { efecto: 'di' }] }, { pulsa: 'Barajar de nuevo' }, { lee: ['Quedan 40 cartas'] }, { pon: 'Con ochos y nueves', valor: true }, { lee: ['Quedan 48 cartas'] }] },
      { con: { baraja_: 'Francesa' }, lee: ['Quedan 52 cartas'], pasos: [{ pulsa: 'Sacar carta' }, { lee: ['de corazones|de picas|de diamantes|de tréboles'] }] },
    ],
  },
];
