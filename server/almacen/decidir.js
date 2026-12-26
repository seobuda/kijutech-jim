// Decidir, votar y repartir. Cómo se escribe una herramienta: docs/inventos/almacen.md
export const titulo = 'Decidir';
export const icono = '⚖️';

const num = (dato, etiqueta, mas = {}) => ({ tipo: 'campo', dato, formato: 'numero', etiqueta, ...mas });
const DEL_1_AL_5 = [1, 2, 3, 4, 5];

export default [
  {
    id: 'pros_contras',
    pide: [
      'Hazme una lista de pros y contras', 'Quiero pesar lo bueno y lo malo de mudarme de ciudad', 'No sé si dejar la carrera, ayúdame a poner razones a favor y en contra',
      'Ventajas e inconvenientes de tener perro', 'Una balanza para decidirme', 'Apunta motivos para hacerlo y motivos para no hacerlo', 'Pros y contras con pesos',
    ],
    para: 'Una sola decisión de hacerlo o no hacerlo, con razones a favor y en contra que pesan más o menos. Para elegir entre varias cosas, comparar_opciones.',
    ajusta: { decision: 'lo que se está decidiendo', razones: 'las que ya haya dicho: [{"texto":"Está cerca","lado":"A favor","peso":3}]; lado es «A favor» o «En contra»; peso, de 1 a 5' },
    invento: {
      nombre: 'Pros y contras', icono: '⚖️', resumen: 'Pon razones en cada lado y mira hacia dónde se inclina',
      datos: { decision: '', razones: [] },
      calculos: {
        favor: "suma(filtra(razones, lado != 'En contra'), peso > 0 ? peso : 3)",
        contra: "suma(filtra(razones, lado == 'En contra'), peso > 0 ? peso : 3)",
        veredicto: "vacio(razones) ? 'Apunta la primera razón' : favor == contra ? 'Está igualado' : favor > contra ? (favor >= contra * 2 ? 'Claramente, sí' : 'Se inclina hacia el sí') : contra >= favor * 2 ? 'Claramente, no' : 'Se inclina hacia el no'",
      },
      acciones: { quitar_todas: [{ vacia: 'razones' }] },
      cuerpo: { forma: 'balanza', izquierda: 'favor', derecha: 'contra', nombre_izquierda: 'A favor', nombre_derecha: 'En contra' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{decision != '' ? decision + ': ' + minusculas(veredicto) : veredicto}", tono: "favor > contra ? 'verde' : contra > favor ? 'coral' : 'normal'" },
        { tipo: 'formulario', campos: [
          { id: 'texto', etiqueta: 'Razón', pista: 'Está más cerca del trabajo' },
          { id: 'lado', etiqueta: 'De qué lado', tipo: 'opciones', opciones: ['A favor', 'En contra'], inicial: "'A favor'" },
          { id: 'peso', etiqueta: 'Cuánto pesa', tipo: 'opciones', opciones: DEL_1_AL_5, inicial: '3' },
        ], boton: 'Apuntar', en: 'razones' },
        { tipo: 'lista', de: 'ordena(razones, -peso)', texto: '{texto}', detalle: "{lado == 'En contra' ? 'En contra' : 'A favor'}", derecha: '{peso > 0 ? peso : 3}', tono: "lado == 'En contra' ? 'coral' : 'verde'", quitar: true, vacia: 'Aquí irán tus razones' },
        { tipo: 'campo', dato: 'decision', etiqueta: 'Qué estás decidiendo', pista: 'Cambiar de piso' },
      ],
      como_se_usa: 'Dime una razón a favor o en contra y cuánto pesa, del uno al cinco.',
    },
    pruebas: [
      {
        con: { decision: 'Mudarme a Valencia', razones: [{ texto: 'Hay playa', lado: 'A favor', peso: 4 }, { texto: 'Lejos de mi madre', lado: 'En contra', peso: 5 }] },
        lee: ['Mudarme a Valencia', 'Hay playa', 'Se inclina hacia el no', '4 5 A favor'],
        pasos: [
          { envia: 'Apuntar', valores: { texto: 'Alquiler barato', lado: 'A favor', peso: 1 } }, { lee: ['Está igualado'] },
          { envia: 'Apuntar', valores: { texto: 'Más sol', lado: 'A favor', peso: 5 } }, { lee: ['Claramente, sí'] },
          { quita: 'Lejos de mi madre' }, { lee: [{ no: 'Lejos de mi madre' }] },
        ],
      },
      { con: { razones: ['Es caro'] }, lee: ['A favor', 'Claramente, sí'], pasos: [{ quita: 'Es caro' }, { lee: ['Apunta la primera razón'] }] },
    ],
  },
  {
    id: 'comparar_opciones',
    pide: [
      'Ayúdame a elegir entre tres pisos según precio, zona y tamaño', 'Compara estas opciones con varios criterios', 'Una tabla para puntuar cada opción y ver cuál gana', '¿Qué universidad elijo? Quiero valorar varias cosas de cada una',
      'Comparador con criterios que pesan más o menos', 'Estoy entre dos ofertas y quiero ponerles nota en cada aspecto', 'Matriz de decisión',
    ],
    para: 'Elegir entre varias opciones poniéndoles nota en varios criterios, unos más importantes que otros. Si solo hay precio y calidad, calidad_precio; si es un sí o un no, pros_contras.',
    ajusta: { opciones: 'entre qué se elige: [{"nombre":"Piso del centro"}]', criterios: 'en qué se fija: [{"nombre":"Precio","peso":2}]; peso: 1 poco, 2 normal, 3 mucho' },
    invento: {
      nombre: 'Comparar opciones', icono: '🏆', resumen: 'Pon estrellas a cada opción y mira cuál gana',
      datos: { opciones: [{ nombre: 'Opción 1' }, { nombre: 'Opción 2' }], criterios: [{ nombre: 'Precio', peso: 2 }, { nombre: 'Calidad', peso: 2 }, { nombre: 'Comodidad', peso: 2 }], notas: [], viendo: '' },
      calculos: {
        actual: 'contiene(opciones.nombre, viendo) ? viendo : opciones[0].nombre',
        pesos: 'mapa(criterios, peso > 0 ? peso : 2)',
        puntos: 'mapa(opciones, suma(filtra(notas, opcion == fuera.nombre), nota * pesos[posicion(criterios, nombre == criterio)]) / max(1, suma(filtra(notas, opcion == fuera.nombre), pesos[posicion(criterios, nombre == criterio)])))',
        mejor: 'max(puntos)',
        ganan: 'filtra(opciones, puntos[indice] == mejor)',
        completa: 'cuenta(notas) >= cuenta(opciones) * cuenta(criterios)',
      },
      acciones: {
        borrar_estrellas: [{ vacia: 'notas' }],
      },
      cuerpo: { forma: 'montones', de: 'opciones', valor: 'puntos[indice]', etiqueta: '{nombre}', texto: "{puntos[indice] > 0 ? num(puntos[indice], 1) : '–'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{mejor == 0 ? 'Toca las estrellas de cada opción' : cuenta(ganan) > 1 ? 'Empatan ' + junta(ganan.nombre, ' y ') : (completa ? 'Gana ' : 'De momento gana ') + ganan[0].nombre}", tono: "completa y cuenta(ganan) == 1 ? 'luz' : 'normal'" },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Estrellas', piezas: [
            { tipo: 'rejilla', de: 'opciones', columnas: 'min(3, max(2, cuenta(opciones)))', texto: '{nombre}', tono: "nombre == actual ? 'luz' : 'normal'", toca: [{ pon: 'viendo', valor: 'nombre' }] },
            { tipo: 'repite', de: 'criterios', piezas: [
              { tipo: 'texto', texto: "{nombre}{peso == 3 ? ' · importa mucho' : peso == 1 ? ' · importa poco' : ''}" },
              { tipo: 'rejilla', de: 'rango(1, 5)', columnas: 5, texto: "{busca(notas, opcion == actual y criterio == nombre).nota >= fila ? '★' : '☆'}", tono: "busca(notas, opcion == actual y criterio == nombre).nota >= fila ? 'luz' : 'normal'", toca: [
                { quita: 'notas', donde: 'opcion == actual y criterio == nombre' }, { anade: 'notas', fila: { opcion: 'actual', criterio: 'nombre', nota: 'fila' } },
              ] },
            ], vacia: 'Añade en qué te fijas, en la última pestaña' },
          ] },
          { titulo: 'Opciones', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra opción' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(opciones.nombre, nombre)', haz: [{ anade: 'opciones', fila: { nombre: 'nombre' } }] }] },
            { tipo: 'lista', de: 'opciones', texto: '{nombre}', al_quitar: [{ quita: 'notas', donde: 'opcion == fuera.nombre' }, { quita: 'opciones', fila: 'indice' }], vacia: 'Añade lo que quieres comparar' },
          ] },
          { titulo: 'En qué me fijo', piezas: [
            { tipo: 'repite', de: 'criterios', piezas: [{ tipo: 'opciones', dato: 'fila.peso', etiqueta: '{nombre}', opciones: [{ texto: 'Poco', valor: 1 }, { texto: 'Normal', valor: 2 }, { texto: 'Mucho', valor: 3 }] }] },
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra cosa en la que te fijas', pista: 'Garantía' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(criterios.nombre, nombre)', haz: [{ anade: 'criterios', fila: { nombre: 'nombre', peso: '2' } }] }] },
            { tipo: 'lista', de: 'criterios', texto: '{nombre}', al_quitar: [{ quita: 'notas', donde: 'criterio == fuera.nombre' }, { quita: 'criterios', fila: 'indice' }] },
          ] },
        ] },
      ],
      como_se_usa: 'Elige una opción y ponle estrellas en cada cosa.',
    },
    pruebas: [
      {
        con: { opciones: ['Centro', 'Playa'], criterios: [{ nombre: 'Precio', peso: 3 }, { nombre: 'Tamaño', peso: 1 }] },
        lee: ['Centro', 'Playa', 'Precio', 'Tamaño', 'Toca las estrellas'],
        // Centro: (2·3 + 5·1) / 4 = 2,75 → 2,8. Playa: (4·3 + 1·1) / 4 = 3,25 → 3,3
        pasos: [
          { casilla: 1, rejilla: 1 }, { casilla: 4, rejilla: 2 }, { lee: ['Centro 2,8', 'De momento gana Centro'] },
          { casilla: 1 }, { casilla: 3, rejilla: 1 }, { casilla: 0, rejilla: 2 }, { lee: ['Playa 3,3', 'Gana Playa', { no: 'De momento' }] },
          { quita: 'Playa' }, { lee: ['Gana Centro', { no: 'Playa' }] },
        ],
      },
    ],
  },
  {
    id: 'votacion',
    pide: [
      'Haz una votación a mano alzada', 'Vamos a votar qué cenamos: pizza, sushi o hamburguesa', 'Cuenta los votos de cada opción', 'Encuesta rápida entre los amigos',
      'Recuento de votos de la clase', 'Somos siete y hay que decidir por mayoría', 'A ver qué película sale más votada',
    ],
    para: 'Contar votos a la vista de todos, uno por persona. Si nadie tiene que ver lo que votan los demás, voto_secreto; si se eligen varias por orden, votacion_puntos.',
    ajusta: { pregunta: 'qué se vota', opciones: 'entre qué: [{"nombre":"Pizza"}]' },
    invento: {
      nombre: 'Votación', icono: '🙋', resumen: 'Toca una opción por cada voto',
      datos: { pregunta: '', opciones: [{ nombre: 'Sí', votos: 0 }, { nombre: 'No', votos: 0 }], ultimos: [] },
      calculos: { total: 'suma(opciones, votos)', mas: 'max(opciones, votos)', ganan: 'filtra(opciones, votos == mas)' },
      acciones: {
        vota: [{ pon: 'opciones', fila: 'fila', campo: 'votos', valor: 'votos + 1' }, { anade: 'ultimos', valor: 'nombre' }, { suena: 'toque' }],
        quitar_ultimo_voto: [{ si: 'cuenta(ultimos) > 0', haz: [{ pon: 'opciones', fila: 'posicion(opciones, nombre == ultimos[-1])', campo: 'votos', valor: 'max(0, busca(opciones, nombre == ultimos[-1]).votos - 1)' }, { quita: 'ultimos', fila: '-1' }] }],
        empezar_de_nuevo: [{ cada: 'opciones', haz: [{ pon: 'opciones', fila: 'indice', campo: 'votos', valor: '0' }] }, { vacia: 'ultimos' }],
        decir_ganador: [{ si: 'total == 0', haz: [{ di: 'Todavía no hay votos' }], sino: [{ si: 'cuenta(ganan) > 1', haz: [{ di: "Empate entre {junta(ganan.nombre, ' y ')}" }], sino: [{ celebra: true }, { suena: 'fanfarria' }, { di: 'Gana {ganan[0].nombre}, con {mas} de {total}' }] }] }],
      },
      cuerpo: { forma: 'montones', de: 'opciones', valor: 'votos', etiqueta: '{nombre}', texto: '{votos}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{pregunta}', si: "pregunta != ''" },
        { tipo: 'rejilla', de: 'opciones', columnas: 'cuenta(opciones) > 4 ? 3 : 2', texto: '{nombre}', tono: "total > 0 y votos == mas ? 'luz' : 'normal'", toca: 'vota' },
        { tipo: 'texto', texto: "{total == 0 ? 'Un toque, un voto' : cuenta(ganan) > 1 ? 'Empate · ' + total + ' votos' : 'Va ganando ' + ganan[0].nombre + ' · ' + pct(mas / total * 100, 0) + ' de ' + total + (total == 1 ? ' voto' : ' votos')}" },
        { tipo: 'fila', piezas: [
          { tipo: 'boton', texto: 'Quitar el último', haz: 'quitar_ultimo_voto', activo: 'cuenta(ultimos) > 0' },
          { tipo: 'boton', texto: '¿Quién gana?', haz: 'decir_ganador', estilo: 'principal', activo: 'total > 0' },
        ] },
        { tipo: 'grupo', titulo: 'Preparar la votación', piezas: [
          { tipo: 'campo', dato: 'pregunta', etiqueta: 'Qué se vota', pista: '¿Qué cenamos?' },
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra opción' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(opciones.nombre, nombre)', haz: [{ anade: 'opciones', fila: { nombre: 'nombre', votos: '0' } }] }] },
          { tipo: 'lista', de: 'opciones', texto: '{nombre}', al_quitar: [{ quita: 'ultimos', donde: 'fila == fuera.nombre' }, { quita: 'opciones', fila: 'indice' }], vacia: 'Añade las opciones' },
          { tipo: 'boton', texto: 'Votar otra vez desde cero', haz: 'empezar_de_nuevo', estilo: 'suave', activo: 'total > 0' },
        ] },
      ],
      como_se_usa: 'Toca una opción por cada mano levantada, o dime «un voto para la pizza».',
    },
    pruebas: [
      {
        con: { pregunta: '¿Qué cenamos?', opciones: ['Pizza', 'Sushi', 'Tacos'] },
        lee: ['¿Qué cenamos?', 'Pizza', 'Sushi', 'Tacos', 'Un toque, un voto'],
        pasos: [
          { casilla: 1 }, { lee: ['Va ganando Sushi · 100 % de 1 voto'] }, { casilla: 1 }, { casilla: 0 }, { lee: ['Va ganando Sushi · 67 % de 3 votos', 'Sushi 2'] },
          { pulsa: '¿Quién gana?' }, { lee: [{ efecto: 'celebra' }] }, { pulsa: 'Quitar el último' }, { pulsa: 'Quitar el último' }, { casilla: 0 }, { lee: ['Empate · 2 votos'] },
          { quita: 'Sushi' }, { lee: ['Va ganando Pizza', { no: 'Sushi' }] },
        ],
      },
    ],
  },
  {
    id: 'votacion_puntos',
    pide: [
      'Votación por puntos: tres al primero, dos al segundo y uno al tercero', 'Que cada uno elija sus tres favoritas y sume puntos', 'Votar como en Eurovisión', 'Queremos elegir el nombre del grupo votando por orden de preferencia',
      'Cada persona ordena sus preferidos y vemos cuál suma más', 'Concurso de tortillas: puntos para el podio', 'Votación con puntuación',
    ],
    para: 'Cada persona elige sus favoritas por orden y suman más o menos puntos. Si cada uno vota solo una, votacion.',
    ajusta: { opciones: 'lo que se vota: [{"nombre":"Tortilla de Ana"}]', puestos: 'cuántas elige cada persona; con 3, reparte 3, 2 y 1' },
    invento: {
      nombre: 'Votación por puntos', icono: '🥇', resumen: 'Cada uno toca sus favoritas, de la mejor a la peor',
      datos: { opciones: [{ nombre: 'Opción 1', puntos: 0 }, { nombre: 'Opción 2', puntos: 0 }, { nombre: 'Opción 3', puntos: 0 }, { nombre: 'Opción 4', puntos: 0 }], puestos: 3, elegidas: [], han_votado: 0 },
      calculos: { caben: 'min(puestos, cuenta(opciones))', lista_ya: 'caben > 0 y cuenta(elegidas) >= caben', mas: 'max(opciones, puntos)', ganan: 'filtra(opciones, puntos == mas)' },
      acciones: {
        elige: [{ si: 'contiene(elegidas, nombre)', haz: [{ quita: 'elegidas', donde: 'fila == fuera.nombre' }], sino: [{ si: 'no lista_ya', haz: [{ anade: 'elegidas', valor: 'nombre' }] }] }],
        apuntar_voto: [{ si: 'lista_ya', haz: [
          { cada: 'elegidas', haz: [{ pon: 'opciones', fila: 'posicion(opciones, nombre == fuera)', campo: 'puntos', valor: 'busca(opciones, nombre == fuera).puntos + caben - indice' }] },
          { vacia: 'elegidas' }, { pon: 'han_votado', valor: 'han_votado + 1' }, { suena: 'bien' },
        ] }],
        empezar_de_nuevo: [{ cada: 'opciones', haz: [{ pon: 'opciones', fila: 'indice', campo: 'puntos', valor: '0' }] }, { vacia: 'elegidas' }, { vacia: 'han_votado' }],
      },
      cuerpo: { forma: 'montones', de: 'opciones', valor: 'puntos', etiqueta: '{nombre}', texto: '{puntos}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{lista_ya ? 'Listo: apunta el voto' : cuenta(elegidas) == 0 ? 'Voto ' + (han_votado + 1) + ': toca tu favorita' : 'Ahora, tu número ' + (cuenta(elegidas) + 1)}" },
        { tipo: 'rejilla', de: 'opciones', columnas: 2, texto: "{contiene(elegidas, nombre) ? (posicion(elegidas, fila == fuera.nombre) + 1) + '.º ' : ''}{nombre}", tono: "contiene(elegidas, nombre) ? 'luz' : 'normal'", toca: 'elige' },
        { tipo: 'boton', texto: 'Apuntar el voto', haz: 'apuntar_voto', estilo: 'principal', activo: 'lista_ya' },
        { tipo: 'texto', si: 'han_votado > 0', texto: "{cuenta(ganan) > 1 ? 'Empatan ' + junta(ganan.nombre, ' y ') : 'Va ganando ' + ganan[0].nombre}" },
        { tipo: 'grupo', titulo: 'Preparar la votación', piezas: [
          { tipo: 'contador', dato: 'puestos', etiqueta: 'Cuántas elige cada uno', min: 1, max: 10 },
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra opción' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(opciones.nombre, nombre)', haz: [{ anade: 'opciones', fila: { nombre: 'nombre', puntos: '0' } }] }] },
          { tipo: 'lista', de: 'opciones', texto: '{nombre}', al_quitar: [{ quita: 'elegidas', donde: 'fila == fuera.nombre' }, { quita: 'opciones', fila: 'indice' }], vacia: 'Añade lo que se vota' },
          { tipo: 'boton', texto: 'Empezar de cero', haz: 'empezar_de_nuevo', estilo: 'suave', activo: 'han_votado > 0' },
        ] },
      ],
      como_se_usa: 'Que cada uno toque sus favoritas por orden y apunte su voto.',
    },
    pruebas: [
      {
        con: { opciones: ['Rojo', 'Verde', 'Azul', 'Negro'] },
        lee: ['Rojo', 'Negro', 'Voto 1: toca tu favorita'],
        pasos: [
          { casilla: 2 }, { casilla: 0 }, { lee: ['1.º Azul', '2.º Rojo', 'Ahora, tu número 3'] }, { casilla: 1 }, { pulsa: 'Apuntar el voto' }, { lee: ['Azul 3', 'Rojo 2', 'Verde 1', 'Negro 0', 'Va ganando Azul', 'Voto 2'] },
          { casilla: 0 }, { casilla: 3 }, { casilla: 1 }, { pulsa: 'Apuntar el voto' }, { lee: ['Rojo 5', 'Azul 3', 'Va ganando Rojo'] },
        ],
      },
      { con: { opciones: ['A', 'B'], puestos: 3 }, pasos: [{ casilla: 1 }, { casilla: 0 }, { accion: 'apuntar_voto' }, { lee: ['B 2', 'A 1'] }] },
    ],
  },
  {
    id: 'voto_secreto',
    pide: [
      'Votación secreta pasando el móvil', 'Queremos votar sin que nadie vea lo que vota el otro', 'Una urna para votar en secreto', 'Somos cinco y hay que elegir delegado con voto secreto',
      'Que cada uno vote a escondidas y al final salga el resultado', 'Voto anónimo entre los de la mesa', 'Votar en privado si vamos o no de viaje',
    ],
    para: 'Cada persona vota a escondidas en el mismo móvil y el resultado sale al final. Si no hace falta secreto, votacion.',
    ajusta: { pregunta: 'qué se vota', opciones: 'entre qué: ["Sí","No"]', personas: 'cuántos votan' },
    invento: {
      nombre: 'Voto secreto', icono: '🗳️', resumen: 'Pasad el móvil: nadie ve los votos hasta el final',
      datos: { pregunta: '', opciones: ['Sí', 'No'], personas: 4, votos: [], tapado: true, abierta: false },
      calculos: {
        faltan: 'max(0, personas - cuenta(votos))', acabado: 'faltan == 0',
        recuento: 'mapa(opciones, cuenta(votos, fila == fuera))', mas: 'max(recuento)', ganan: 'filtra(opciones, recuento[indice] == mas)',
      },
      acciones: {
        votar: [{ si: 'no acabado y no tapado', haz: [{ anade: 'votos', valor: 'fila' }, { pon: 'tapado', valor: 'verdadero' }, { suena: 'toque' }] }],
        me_toca: [{ si: 'no acabado', haz: [{ pon: 'tapado', valor: 'falso' }] }],
        abrir_la_urna: [{ si: 'acabado', haz: [{ pon: 'abierta', valor: 'verdadero' }, { suena: 'fanfarria' }, { si: 'cuenta(ganan) == 1', haz: [{ celebra: true }, { di: 'Ha ganado {ganan[0]}' }], sino: [{ di: "Empate entre {junta(ganan, ' y ')}" }] }], sino: [{ di: 'Todavía faltan votos' }] }],
        votar_otra_vez: [{ vacia: 'votos' }, { pon: 'tapado', valor: 'verdadero' }, { pon: 'abierta', valor: 'falso' }],
      },
      cuerpo: { forma: 'emoji', emoji: "{abierta ? '🎉' : acabado ? '🗳️' : tapado ? '🔒' : '🤫'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: '{pregunta}', si: "pregunta != ''" },
        { tipo: 'texto', estilo: 'grande', texto: "{abierta ? (cuenta(ganan) == 1 ? 'Gana ' + ganan[0] : 'Empate: ' + junta(ganan, ' y ')) : acabado ? 'Han votado todos' : tapado ? 'Pasa el móvil a la persona ' + (cuenta(votos) + 1) : 'Vota: nadie te ve'}", tono: "abierta ? 'luz' : 'normal'" },
        { tipo: 'boton', texto: 'Soy yo, voy a votar', haz: 'me_toca', estilo: 'grande', si: 'tapado y no acabado' },
        { tipo: 'rejilla', de: 'opciones', columnas: 2, texto: '{fila}', toca: 'votar', si: 'no tapado y no acabado' },
        { tipo: 'boton', texto: 'Abrir la urna', haz: 'abrir_la_urna', estilo: 'grande', si: 'acabado y no abierta' },
        { tipo: 'grafico', forma: 'barras', de: 'opciones', etiqueta: '{fila}', valor: 'recuento[indice]', si: 'abierta' },
        { tipo: 'progreso', valor: 'cuenta(votos)', max: 'personas', etiqueta: "{acabado ? 'Todos los votos dentro' : faltan == 1 ? 'Falta 1 voto' : 'Faltan ' + faltan + ' votos'}", si: 'no abierta' },
        { tipo: 'boton', texto: 'Votar otra vez', haz: 'votar_otra_vez', estilo: 'suave', si: 'abierta' },
        { tipo: 'grupo', titulo: 'Preparar la votación', si: 'vacio(votos) y tapado', piezas: [
          { tipo: 'contador', dato: 'personas', etiqueta: 'Cuántos votáis', min: 2, max: 60 },
          { tipo: 'campo', dato: 'pregunta', etiqueta: 'Qué se vota', pista: '¿Nos vamos de viaje?' },
          { tipo: 'formulario', campos: [{ id: 'opcion', etiqueta: 'Otra opción' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(opciones, opcion)', haz: [{ anade: 'opciones', valor: 'opcion' }] }] },
          { tipo: 'lista', de: 'opciones', texto: '{fila}', quitar: true, vacia: 'Añade las opciones' },
        ] },
      ],
      como_se_usa: 'Id pasando el móvil; cuando voten todos, abrid la urna.',
    },
    pruebas: [
      {
        con: { pregunta: '¿Playa o monte?', opciones: ['Playa', 'Monte'], personas: 3 },
        lee: ['¿Playa o monte?', 'Pasa el móvil a la persona 1', 'Faltan 3 votos', 'Playa', 'Monte'],
        pasos: [
          { pulsa: 'Soy yo, voy a votar' }, { casilla: 1 }, { lee: ['Pasa el móvil a la persona 2', { no: 'Gana' }, { no: 'Casillas' }] },
          { pulsa: 'Soy yo, voy a votar' }, { casilla: 0 }, { pulsa: 'Soy yo, voy a votar' }, { casilla: 1 }, { lee: ['Han votado todos'] },
          { pulsa: 'Abrir la urna' }, { lee: ['Gana Monte', 'Playa 1, Monte 2', { efecto: 'celebra' }] }, { pulsa: 'Votar otra vez' }, { lee: ['Pasa el móvil a la persona 1'] },
        ],
      },
      { con: { personas: 2 }, pasos: [{ accion: 'me_toca' }, { casilla: 0 }, { accion: 'me_toca' }, { casilla: 1 }, { accion: 'abrir_la_urna' }, { lee: ['Empate: Sí y No', { efecto: 'di' }] }] },
    ],
  },
  {
    id: 'elegir_al_azar',
    pide: [
      'Elige tú por mí entre estas cosas', 'Escoge al azar entre pizza, chino o kebab', 'Una ruleta con mis opciones', 'Que decida la suerte', 'No me decido, sácame una al azar', 'Sorteo entre varias opciones', 'Ruleta para ver qué hacemos esta tarde',
    ],
    para: 'Saca una opción al azar de una lista. Para un simple sí o no, si_o_no; para repartir el orden de personas, sorteo_turnos.',
    ajusta: { opciones: 'entre qué se elige: ["Pizza","Chino"]', sin_repetir: 'true si lo que sale ya no vuelve a salir' },
    invento: {
      nombre: 'Que decida la suerte', icono: '🎡', resumen: 'Saca una opción al azar',
      datos: { opciones: [], salida: '', ya: [], sin_repetir: false },
      calculos: { quedan_por_salir: 'sin_repetir ? filtra(opciones, no contiene(ya, fila)) : opciones' },
      acciones: {
        elegir: [{ si: 'cuenta(quedan_por_salir) > 0', haz: [{ pon: 'salida', valor: 'elige(quedan_por_salir)' }, { anade: 'ya', valor: 'salida' }, { suena: 'bien' }, { celebra: true }, { di: '{salida}' }] }],
        empezar_de_nuevo: [{ vacia: 'salida' }, { vacia: 'ya' }],
      },
      cuerpo: { forma: 'orbe' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{salida != '' ? salida : vacio(opciones) ? 'Escribe entre qué elijo' : '¿Listo?'}", tono: "salida != '' ? 'luz' : 'normal'" },
        { tipo: 'boton', texto: "{salida == '' ? 'Elegir' : 'Otra vez'}", haz: 'elegir', estilo: 'grande', si: 'cuenta(opciones) > 0', activo: 'cuenta(quedan_por_salir) > 0' },
        { tipo: 'lista', de: 'opciones', texto: '{fila}', derecha: "{contiene(ya, fila) ? (cuenta(ya, fila == fuera) == 1 ? 'ha salido' : 'ha salido ' + cuenta(ya, fila == fuera) + ' veces') : ''}", tono: "sin_repetir y contiene(ya, fila) ? 'suave' : 'normal'", al_quitar: [{ quita: 'ya', donde: 'fila == fuera' }, { quita: 'opciones', fila: 'indice' }], vacia: 'Por ejemplo: cine, bolera, paseo' },
        { tipo: 'formulario', campos: [{ id: 'opcion', etiqueta: 'Otra opción' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(opciones, opcion)', haz: [{ anade: 'opciones', valor: 'opcion' }] }] },
        { tipo: 'interruptor', dato: 'sin_repetir', etiqueta: 'Lo que sale ya no vuelve a salir', al_cambiar: 'empezar_de_nuevo' },
      ],
      como_se_usa: 'Dime las opciones y toca «Elegir».',
    },
    pruebas: [
      {
        con: { opciones: ['Cine', 'Bolera'], sin_repetir: true }, lee: ['Cine', 'Bolera', '¿Listo?'],
        pasos: [{ pulsa: 'Elegir' }, { lee: ['ha salido', { efecto: 'celebra' }] }, { pulsa: 'Otra vez' }, { lee: ['[Otra vez] (apagado)'] }, { accion: 'empezar_de_nuevo' }, { lee: ['¿Listo?', { no: 'ha salido' }] }],
      },
      { con: {}, lee: ['Escribe entre qué elijo', { no: '[Elegir]' }], pasos: [{ envia: 'Añadir', valores: { opcion: 'Paella' } }, { pulsa: 'Elegir' }, { pulsa: 'Otra vez' }, { lee: ['ha salido 2 veces'] }] },
    ],
  },
  {
    id: 'ordenar_preferencias',
    pide: [
      'Ayúdame a ordenar mis destinos favoritos de mejor a peor', 'Pregúntame de dos en dos cuál prefiero', 'Haz un ranking de mis películas', 'Duelos para saber qué me gusta más', 'Quiero saber cuál es mi favorito de verdad',
      '¿Esto o lo otro? Y al final me das la lista ordenada', 'Ordena estos nombres de bebé según lo que vaya eligiendo',
    ],
    para: 'Una sola persona ordena una lista eligiendo entre dos cada vez. No es para votar entre varios.',
    ajusta: { cosas: 'lo que se ordena: ["Roma","París","Lisboa"]' },
    invento: {
      nombre: 'Esto o lo otro', icono: '🥊', resumen: 'Elige entre dos cada vez y sale tu lista ordenada',
      datos: { cosas: [], orden: [], van: 1, bajo: 0, alto: 1 },
      calculos: {
        ya: 'vacio(orden) ? primeros(cosas, 1) : orden', acabado: 'van >= cuenta(cosas)', medio: 'suelo((bajo + alto) / 2)',
        nueva: "acabado ? '' : cosas[van]", rival: "acabado ? '' : ya[medio]",
      },
      acciones: {
        prefiero_la_primera: [{ si: 'no acabado', haz: [{ pon: 'alto', valor: 'medio' }, { haz: 'coloca' }] }],
        prefiero_la_segunda: [{ si: 'no acabado', haz: [{ pon: 'bajo', valor: 'medio + 1' }, { haz: 'coloca' }] }],
        coloca: [{ si: 'no acabado y bajo >= alto', haz: [
          { pon: 'orden', valor: 'une(primeros(ya, bajo), [nueva], trozo(ya, bajo))' }, { pon: 'van', valor: 'van + 1' }, { pon: 'bajo', valor: '0' }, { pon: 'alto', valor: 'cuenta(orden)' },
          { si: 'acabado', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: 'Tu favorita: {orden[0]}' }] },
        ] }],
        empezar_de_nuevo: [{ vacia: 'orden' }, { pon: 'van', valor: '1' }, { pon: 'bajo', valor: '0' }, { pon: 'alto', valor: '1' }],
      },
      cuerpo: { forma: 'medidor', valor: 'cuenta(cosas) > 1 ? min(van, cuenta(cosas)) : 0', max: 'max(2, cuenta(cosas))', texto: "{cuenta(cosas) > 1 ? min(van, cuenta(cosas)) + ' de ' + cuenta(cosas) : ''}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cuenta(cosas) < 2 ? 'Escribe lo que quieres ordenar' : acabado ? 'Tu favorita: ' + ya[0] : '¿Cuál prefieres?'}", tono: "acabado y cuenta(cosas) > 1 ? 'luz' : 'normal'" },
        { tipo: 'boton', texto: '{nueva}', haz: 'prefiero_la_primera', estilo: 'grande', tono: 'luz', si: 'no acabado' },
        { tipo: 'boton', texto: '{rival}', haz: 'prefiero_la_segunda', estilo: 'grande', tono: 'ente', si: 'no acabado' },
        { tipo: 'lista', de: 'ya', texto: '{indice + 1}. {fila}', tono: "indice == 0 ? 'luz' : 'normal'", si: 'acabado y cuenta(cosas) > 1' },
        { tipo: 'formulario', campos: [{ id: 'cosa', etiqueta: 'Otra cosa para ordenar' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(cosas, cosa)', haz: [{ anade: 'cosas', valor: 'cosa' }] }] },
        { tipo: 'lista', de: 'cosas', texto: '{fila}', al_quitar: [{ quita: 'cosas', fila: 'indice' }, { haz: 'empezar_de_nuevo' }], si: 'no acabado o cuenta(cosas) == 1' },
        { tipo: 'boton', texto: 'Volver a elegir', haz: 'empezar_de_nuevo', estilo: 'suave', si: 'acabado y cuenta(cosas) > 1' },
      ],
      como_se_usa: 'Toca la que prefieras de las dos, hasta que salga tu lista.',
    },
    pruebas: [
      {
        con: { cosas: ['Roma', 'París', 'Lisboa'] }, lee: ['¿Cuál prefieres?', '[París]', '[Roma]', 'Lisboa', '1 de 3'],
        // París gana a Roma; Lisboa se mide con Roma (gana) y con París (pierde): París, Lisboa, Roma
        pasos: [{ pulsa: 'París' }, { lee: ['[Lisboa]', '[Roma]', '2 de 3'] }, { pulsa: 'Lisboa' }, { lee: ['[París]'] }, { pulsa: 'París' }, { lee: ['1. París', '2. Lisboa', '3. Roma', 'Tu favorita: París', { efecto: 'celebra' }] }, { envia: 'Añadir', valores: { cosa: 'Oslo' } }, { lee: ['¿Cuál prefieres?', '[Oslo]', '[Lisboa]'] }],
      },
      { con: {}, lee: ['Escribe lo que quieres ordenar'], pasos: [{ envia: 'Añadir', valores: { cosa: 'Té' } }, { lee: ['Escribe lo que quieres ordenar', 'Té'] }, { envia: 'Añadir', valores: { cosa: 'Café' } }, { pulsa: 'Té' }, { lee: ['1. Té', '2. Café'] }] },
    ],
  },
  {
    id: 'si_o_no',
    pide: [
      'Dime sí o no', '¿Le escribo o no le escribo? Decide tú', 'Contéstame con un sí o un no al azar', 'No me decido, échalo a suertes: sí o no', 'Un botón que diga sí o no', 'Sí o no al mejor de tres', 'Que el azar conteste mi pregunta',
    ],
    para: 'Un sí o un no al azar, de una vez o al mejor de tres o de cinco. Para sacar una entre varias cosas, elegir_al_azar; para respuestas graciosas, bola_magica.',
    ajusta: { pregunta: 'lo que duda', mejor_de: 'cuántas tiradas: 1, 3 o 5' },
    invento: {
      nombre: 'Sí o no', icono: '🪙', resumen: 'Pregunta y toca: sale sí o no',
      datos: { pregunta: '', mejor_de: 1, sies: 0, noes: 0 },
      calculos: { hacen_falta: 'techo(mejor_de / 2)', acabado: 'sies >= hacen_falta o noes >= hacen_falta', respuesta: "sies >= hacen_falta ? 'SÍ' : noes >= hacen_falta ? 'NO' : ''" },
      acciones: {
        preguntar: [
          { si: 'acabado', haz: [{ haz: 'borrar' }] },
          { si: 'azar(0, 1) == 1', haz: [{ pon: 'sies', valor: 'sies + 1' }], sino: [{ pon: 'noes', valor: 'noes + 1' }] },
          { si: 'acabado', haz: [{ suena: 'campana' }, { vibra: true }, { di: '{minusculas(respuesta)}' }], sino: [{ suena: 'toque' }] },
        ],
        borrar: [{ vacia: 'sies' }, { vacia: 'noes' }],
      },
      cuerpo: { forma: 'texto', texto: "{acabado ? respuesta : mejor_de > 1 ? sies + '-' + noes : '?'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{pregunta}', si: "pregunta != ''" },
        { tipo: 'boton', texto: "{acabado ? 'Preguntar otra vez' : sies + noes > 0 ? 'Otra tirada' : 'Preguntar'}", haz: 'preguntar', estilo: 'grande' },
        { tipo: 'texto', estilo: 'nota', texto: 'Síes: {sies} · Noes: {noes}', si: 'mejor_de > 1 y sies + noes > 0' },
        { tipo: 'opciones', dato: 'mejor_de', etiqueta: 'Cuántas tiradas', opciones: [{ texto: 'Una', valor: 1 }, { texto: 'Mejor de 3', valor: 3 }, { texto: 'Mejor de 5', valor: 5 }], al_cambiar: 'borrar' },
        { tipo: 'campo', dato: 'pregunta', etiqueta: 'Tu pregunta', pista: '¿Salgo esta noche?', al_cambiar: 'borrar' },
      ],
      como_se_usa: 'Haz tu pregunta y toca el botón.',
    },
    pruebas: [
      { con: { pregunta: '¿Le escribo?' }, lee: ['¿Le escribo?', 'texto ?'], pasos: [{ pulsa: 'Preguntar' }, { lee: ['texto SÍ|texto NO', 'Preguntar otra vez', { efecto: 'di' }] }, { pulsa: 'Preguntar otra vez' }, { lee: ['texto SÍ|texto NO'] }] },
      { con: { mejor_de: 3 }, lee: ['texto 0-0'], pasos: [{ pulsa: 'Preguntar' }, { lee: ['texto 1-0|texto 0-1', 'Otra tirada'] }, { pon: 'Cuántas tiradas', valor: 1 }, { lee: ['texto ?'] }] },
    ],
  },
  {
    id: 'bola_magica',
    pide: ['La bola 8 mágica', 'Quiero una bola de cristal que me conteste', 'Una bola mágica de las respuestas', 'Adivina mi futuro', 'Oráculo para hacerle preguntas', 'Como la bola negra de las películas que responde cosas', 'Juego de adivino para reírnos'],
    para: 'Respuestas misteriosas y graciosas al azar, como la bola 8. Para un sí o no limpio, si_o_no.',
    ajusta: { pregunta: 'lo que quiere saber' },
    invento: {
      nombre: 'Bola mágica', icono: '🔮', resumen: 'Piensa una pregunta y agita la bola',
      datos: {
        pregunta: '', dicho: -1,
        respuestas: [
          { frase: 'Es seguro', tono: 'verde' }, { frase: 'Definitivamente, sí', tono: 'verde' }, { frase: 'Sin ninguna duda', tono: 'verde' }, { frase: 'Puedes contar con ello', tono: 'verde' }, { frase: 'Como yo lo veo, sí', tono: 'verde' },
          { frase: 'Lo más probable', tono: 'verde' }, { frase: 'Tiene buena pinta', tono: 'verde' }, { frase: 'Sí', tono: 'verde' }, { frase: 'Todo apunta a que sí', tono: 'verde' }, { frase: 'Está escrito que sí', tono: 'verde' },
          { frase: 'Lo veo borroso, prueba otra vez', tono: 'amarillo' }, { frase: 'Pregúntame más tarde', tono: 'amarillo' }, { frase: 'Mejor no te lo digo ahora', tono: 'amarillo' }, { frase: 'Ahora no lo puedo predecir', tono: 'amarillo' }, { frase: 'Concéntrate y vuelve a preguntar', tono: 'amarillo' },
          { frase: 'No cuentes con ello', tono: 'coral' }, { frase: 'Mi respuesta es no', tono: 'coral' }, { frase: 'Mis fuentes dicen que no', tono: 'coral' }, { frase: 'No tiene muy buena pinta', tono: 'coral' }, { frase: 'Lo dudo mucho', tono: 'coral' },
        ],
      },
      acciones: {
        agitar_la_bola: [{ pon: 'dicho', valor: 'azar(0, cuenta(respuestas) - 1)' }, { vibra: true }, { suena: 'campana' }, { di: '{respuestas[dicho].frase}' }],
        callar: [{ pon: 'dicho', valor: '0 - 1' }],
      },
      cuerpo: { forma: 'orbe' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{dicho >= 0 ? respuestas[dicho].frase : 'Piensa tu pregunta…'}", tono: "dicho >= 0 ? respuestas[dicho].tono : 'normal'" },
        { tipo: 'campo', dato: 'pregunta', etiqueta: 'Tu pregunta, si quieres escribirla', pista: '¿Me tocará la lotería?', al_cambiar: 'callar' },
        { tipo: 'boton', texto: "{dicho >= 0 ? 'Agitar otra vez' : 'Agitar la bola'}", haz: 'agitar_la_bola', estilo: 'grande' },
      ],
      como_se_usa: 'Haz tu pregunta en voz alta y agita la bola.',
    },
    pruebas: [{ con: { pregunta: '¿Lloverá?' }, lee: ['¿Lloverá?', 'Piensa tu pregunta'], pasos: [{ pulsa: 'Agitar la bola' }, { lee: ['Agitar otra vez', { efecto: 'di' }, { no: 'Piensa tu pregunta' }] }, { pon: 'Tu pregunta, si quieres escribirla', valor: '¿Y mañana?' }, { lee: ['Piensa tu pregunta', '¿Y mañana?'] }] }],
  },
  {
    id: 'regla_10_10_10',
    pide: [
      'La regla del 10 10 10', '¿Cómo me sentiré con esto dentro de diez años?', 'Ayúdame a ver esta decisión a corto y a largo plazo', 'Qué pensaré en diez minutos, diez meses y diez años', 'Quiero decidir sin dejarme llevar por el momento', 'Es un impulso o de verdad me conviene',
    ],
    para: 'Mirar una decisión a tres plazos: cómo sienta en 10 minutos, 10 meses y 10 años. Si lo que pesa es el miedo a arrepentirse, arrepentimiento.',
    ajusta: { decision: 'lo que se plantea hacer' },
    invento: {
      nombre: 'Regla 10-10-10', icono: '⏳', resumen: 'Cómo te sentirás en diez minutos, diez meses y diez años',
      datos: { decision: '', minutos: 0, meses: 0, anos: 0 },
      calculos: {
        luego: 'meses + 2 * anos', tocado: 'minutos != 0 o meses != 0 o anos != 0',
        consejo: "no tocado ? 'Mueve las tres barras' : luego > 0 ? (minutos < 0 ? 'Cuesta ahora, pero compensa' : 'Adelante: te sentará bien') : luego < 0 ? (minutos > 0 ? 'Es un impulso: te pesará' : 'Mejor que no') : 'A la larga te dará igual'",
        caras: "['😭', '😢', '😟', '🙁', '😕', '😐', '🙂', '😊', '😀', '😄', '🤩']",
      },
      cuerpo: { forma: 'emoji', emoji: "{no tocado ? '⏳' : luego > 0 ? '😊' : luego < 0 ? '🙁' : '😐'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{consejo}', tono: "luego > 0 ? 'verde' : luego < 0 ? 'coral' : 'normal'" },
        { tipo: 'deslizador', dato: 'minutos', etiqueta: 'En 10 minutos', min: -5, max: 5, valor: '{caras[minutos + 5]}' },
        { tipo: 'deslizador', dato: 'meses', etiqueta: 'En 10 meses', min: -5, max: 5, valor: '{caras[meses + 5]}' },
        { tipo: 'deslizador', dato: 'anos', etiqueta: 'En 10 años', min: -5, max: 5, valor: '{caras[anos + 5]}' },
        { tipo: 'campo', dato: 'decision', etiqueta: 'Si lo haces…', pista: 'Dejar el trabajo' },
      ],
      como_se_usa: 'Imagina que lo haces y mueve cada barra según cómo te sentirías.',
    },
    pruebas: [
      { con: { decision: 'Aprender piano' }, lee: ['Aprender piano', 'Mueve las tres barras'], pasos: [{ pon: 'En 10 minutos', valor: -2 }, { pon: 'En 10 meses', valor: 1 }, { pon: 'En 10 años', valor: 4 }, { lee: ['Cuesta ahora, pero compensa'] }, { pon: 'En 10 años', valor: -3 }, { lee: ['Mejor que no'] }, { pon: 'En 10 minutos', valor: 5 }, { lee: ['Es un impulso: te pesará', '🤩'] }] },
      // 10 meses: -2; 10 años: 1 por dos → se compensan
      { con: {}, pasos: [{ pon: 'En 10 meses', valor: -2 }, { pon: 'En 10 años', valor: 1 }, { lee: ['A la larga te dará igual'] }] },
    ],
  },
  {
    id: 'arrepentimiento',
    pide: [
      '¿De qué me arrepentiré más, de hacerlo o de no hacerlo?', 'Me da miedo lanzarme y luego lamentarlo', 'Cuando sea viejo, ¿me pesará no haberlo intentado?', 'Medir el riesgo de arrepentirme', 'Quiero montar un negocio pero me da miedo que salga mal', 'Atreverse o quedarse como estoy',
    ],
    para: 'Comparar cuánto pesaría intentarlo y que salga mal con no haberlo intentado nunca. Para sopesar razones, pros_contras.',
    ajusta: { decision: 'lo que se plantea', riesgo: 'probabilidad de que salga mal, de 0 a 100' },
    invento: {
      nombre: '¿Me arrepentiré?', icono: '🌅', resumen: 'Qué te pesará más: hacerlo o no hacerlo',
      datos: { decision: '', riesgo: 50, si_falla: 5, si_no: 5 },
      calculos: {
        hacerlo: 'redondea(riesgo / 100 * si_falla, 1)', no_hacerlo: 'redondea((100 - riesgo) / 100 * si_no, 1)',
        consejo: "abs(hacerlo - no_hacerlo) < 0.5 ? 'Te pesaría parecido' : no_hacerlo > hacerlo ? 'Te pesaría más no intentarlo' : 'Te pesaría más haberlo hecho'",
      },
      cuerpo: { forma: 'balanza', izquierda: 'hacerlo', derecha: 'no_hacerlo', nombre_izquierda: 'Hacerlo', nombre_derecha: 'No hacerlo' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{consejo}', tono: "abs(hacerlo - no_hacerlo) < 0.5 ? 'normal' : no_hacerlo > hacerlo ? 'verde' : 'coral'" },
        { tipo: 'deslizador', dato: 'riesgo', etiqueta: 'Que salga mal', min: 0, max: 100, paso: 5, valor: '{pct(riesgo)}' },
        { tipo: 'deslizador', dato: 'si_falla', etiqueta: 'Si sale mal, me pesará', min: 0, max: 10, valor: '{si_falla} de 10' },
        { tipo: 'deslizador', dato: 'si_no', etiqueta: 'No haberlo intentado, me pesará', min: 0, max: 10, valor: '{si_no} de 10' },
        { tipo: 'campo', dato: 'decision', etiqueta: 'Qué te estás planteando', pista: 'Irme a vivir fuera' },
      ],
      como_se_usa: 'Imagínate dentro de muchos años y mueve las tres barras.',
    },
    pruebas: [
      // 30 % de 6 = 1,8; 70 % de 8 = 5,6
      { con: { decision: 'Montar un bar', riesgo: 30 }, lee: ['Montar un bar', '30 %'], pasos: [{ pon: 'Si sale mal, me pesará', valor: 6 }, { pon: 'No haberlo intentado, me pesará', valor: 8 }, { lee: ['Te pesaría más no intentarlo', '1,8 5,6|1.8 5.6'] }, { pon: 'Que salga mal', valor: 100 }, { lee: ['Te pesaría más haberlo hecho', '6 0'] }] },
      { con: {}, lee: ['Te pesaría parecido'], pasos: [{ pon: 'Si sale mal, me pesará', valor: 0 }, { pon: 'No haberlo intentado, me pesará', valor: 0 }, { lee: ['Te pesaría parecido'] }] },
    ],
  },
  {
    id: 'coste_oportunidad',
    pide: [
      'Cuánto me gasto en café al cabo de los años', 'Si guardo cincuenta euros al mes, ¿qué tendría en diez años?', 'Coste de oportunidad de fumar un paquete al día', 'Lo que me cuesta de verdad este gasto pequeño de cada día', 'Qué pasaría si en vez de gastarlo lo ahorro', 'Los gastos hormiga a la larga', 'Cuánto dejo de ganar por no invertir ese dinero',
    ],
    para: 'Un gasto que se repite cada día, semana o mes: cuánto suma en años y cuánto habría si se guardara con intereses. Para una compra suelta, me_lo_compro.',
    ajusta: { que: 'en qué se gasta', cantidad: 'euros cada vez', cada: '«Día», «Semana» o «Mes»', anos: 'cuántos años', interes: 'interés anual en %, si lo guarda' },
    invento: {
      nombre: 'Gasto a la larga', icono: '☕', resumen: 'Lo que suma un gasto pequeño y lo que tendrías guardándolo',
      datos: { que: '', cantidad: 3, cada: 'Día', anos: 10, interes: 3 },
      calculos: {
        al_mes: "cantidad * (cada == 'Mes' ? 1 : cada == 'Semana' ? 52 / 12 : 365 / 12)", gastado: 'al_mes * 12 * anos', i: 'interes / 1200',
        guardado: 'i > 0 ? al_mes * ((1 + i) ^ (12 * anos) - 1) / i : gastado',
      },
      cuerpo: { forma: 'montones', de: "['Gastado', 'Si lo guardas']", valor: 'indice == 0 ? gastado : guardado', etiqueta: '{fila}', texto: '{euros(indice == 0 ? gastado : guardado, 0)}' },
      pantalla: [
        { tipo: 'fila', piezas: [num('cantidad', 'Euros cada vez'), { tipo: 'campo', dato: 'que', etiqueta: 'En qué', pista: 'Café' }] },
        { tipo: 'opciones', dato: 'cada', etiqueta: 'Cada', opciones: ['Día', 'Semana', 'Mes'] },
        { tipo: 'deslizador', dato: 'anos', etiqueta: 'Durante', min: 1, max: 40, valor: "{anos} {anos == 1 ? 'año' : 'años'}" },
        { tipo: 'deslizador', dato: 'interes', etiqueta: 'Interés si lo guardas', min: 0, max: 10, paso: 0.5, valor: '{pct(interes)} al año' },
        { tipo: 'fila', piezas: [{ tipo: 'cifra', etiqueta: 'Al mes', valor: 'euros(al_mes)' }, { tipo: 'cifra', etiqueta: 'Al año', valor: 'euros(al_mes * 12, 0)' }] },
      ],
      como_se_usa: 'Dime cuánto gastas y cada cuánto, y mueve los años.',
    },
    pruebas: [
      // 3 € al día: 91,25 al mes, 1.095 al año, 10.950 en diez años; al 3 %, 91,25 · (1,0025^120 − 1) / 0,0025 = 12.751
      { con: { que: 'Café', cantidad: 3, cada: 'Día', anos: 10 }, lee: ['Café', '91,25 €', '1095 €', '10.950 €', '12.751 €'], pasos: [{ pon: 'Interés si lo guardas', valor: 0 }, { lee: ['Si lo guardas 10.950 €'] }] },
      { con: { cantidad: 50, cada: 'Mes', anos: 1, interes: 0 }, lee: ['600 €', '1 año'], pasos: [{ pon: 'Cada', valor: 'Semana' }, { lee: ['2600 €', '216,67 €'] }, { pon: 'Euros cada vez', valor: '' }, { lee: ['0 €'] }] },
    ],
  },
  {
    id: 'me_lo_compro',
    pide: [
      '¿Me lo compro?', 'Cuántas horas tengo que trabajar para pagar esto', 'Quiero comprarme unas zapatillas de 120 euros y gano 1400 al mes', '¿Merece la pena este capricho?', 'Dime si me puedo permitir un móvil nuevo', 'Pasar el precio de las cosas a horas de mi trabajo',
      'Me quiero dar un capricho, frénale los pies a mi cartera',
    ],
    para: 'Una compra suelta: las horas de trabajo que cuesta, lo que sale cada uso y unas preguntas para no comprar por impulso. Para dejar caprichos en espera, lista_caprichos.',
    ajusta: { que: 'lo que quiere comprar', precio: 'euros', sueldo: 'lo que cobra al mes, neto', horas: 'horas que trabaja a la semana', usos: 'cuántas veces lo usará' },
    invento: {
      nombre: '¿Me lo compro?', icono: '🛍️', resumen: 'Las horas de trabajo que te cuesta',
      datos: { que: '', precio: 100, sueldo: 1500, horas: 40, usos: 50, falta: false, repetido: false, holgado: false, semana: false },
      calculos: {
        por_hora: 'horas > 0 ? sueldo * 12 / 52 / horas : 0', trabajo: 'por_hora > 0 ? precio / por_hora : 0',
        buenas: 'numero(falta) + numero(no repetido) + numero(holgado) + numero(semana)',
        contestado: 'falta o repetido o holgado o semana',
        consejo: "no contestado ? 'Contesta y te digo' : buenas == 4 ? 'Cómpralo tranquilo' : no holgado ? 'Ahora no: va justo de dinero' : buenas >= 3 ? 'Adelante, tiene sentido' : 'Espera una semana y lo ves'",
      },
      cuerpo: { forma: 'texto', texto: '{num(trabajo, trabajo < 10 ? 1 : 0)} h' },
      pantalla: [
        { tipo: 'fila', piezas: [num('precio', 'Precio en euros'), num('sueldo', 'Cobras al mes')] },
        { tipo: 'texto', texto: "Son {num(trabajo, 1)} horas de tu trabajo{sueldo > 0 ? ', el ' + pct(precio / sueldo * 100) + ' del sueldo' : ''}{usos > 0 ? '. Si lo usas ' + usos + ' veces, cada una sale a ' + euros(precio / usos) : ''}." },
        { tipo: 'interruptor', dato: 'falta', etiqueta: 'Me hace falta de verdad' },
        { tipo: 'interruptor', dato: 'repetido', etiqueta: 'Ya tengo algo parecido' },
        { tipo: 'interruptor', dato: 'holgado', etiqueta: 'Lo pago sin apretarme' },
        { tipo: 'interruptor', dato: 'semana', etiqueta: 'Dentro de una semana lo querré igual' },
        { tipo: 'texto', estilo: 'titulo', texto: '{consejo}', tono: "no contestado ? 'suave' : holgado y buenas >= 3 ? 'verde' : 'coral'" },
        { tipo: 'grupo', titulo: 'Afinar', piezas: [
          { tipo: 'campo', dato: 'que', etiqueta: 'Qué es', pista: 'Unas zapatillas' },
          { tipo: 'fila', piezas: [num('horas', 'Horas a la semana'), num('usos', 'Veces que lo usarás')] },
        ] },
      ],
      como_se_usa: 'Pon el precio y tu sueldo, y contesta a las cuatro preguntas.',
    },
    pruebas: [
      // 1500 · 12 / 52 / 40 = 8,6538 €/h; 120 / 8,6538 = 13,87 h; 8 % del sueldo; 120 / 60 = 2 €
      { con: { que: 'Zapatillas', precio: 120, sueldo: 1500, usos: 60 }, lee: ['Zapatillas', '13,9 horas', '14 h', '8 %', 'sale a 2 €', 'Contesta y te digo'], pasos: [{ pon: 'Lo pago sin apretarme' }, { pon: 'Me hace falta de verdad' }, { lee: ['Adelante, tiene sentido'] }, { pon: 'Dentro de una semana lo querré igual' }, { lee: ['Cómpralo tranquilo'] }, { pon: 'Lo pago sin apretarme' }, { lee: ['Ahora no: va justo de dinero'] }] },
      { con: { sueldo: 0, usos: 0 }, lee: ['0 horas|0,0 horas'], pasos: [{ pon: 'Horas a la semana', valor: 0 }, { lee: [{ no: 'NaN' }, { no: '—' }] }] },
    ],
  },
  {
    id: 'lista_caprichos',
    pide: [
      'Lista de caprichos en espera', 'Apunta lo que quiero comprar y que no lo compre hasta dentro de un mes', 'La regla de los treinta días antes de comprar', 'Controlar las compras por impulso', 'Guarda mis antojos y ya decidiré', 'Quiero dejar de comprar por comprar, apúntame las tentaciones',
    ],
    para: 'Varios caprichos apuntados que esperan unos días antes de decidir si se compran, y lo ahorrado al descartarlos. Para pensar una sola compra ahora, me_lo_compro.',
    ajusta: { caprichos: 'los que ya quiere: [{"que":"Auriculares","precio":80,"desde":"$hoy"}]', dias: 'cuántos días de espera' },
    invento: {
      nombre: 'Caprichos en espera', icono: '🧊', resumen: 'Apunta el capricho, deja pasar los días y luego decides',
      datos: { caprichos: [], dias: 30, ahorrado: 0 },
      calculos: { en_orden: 'ordena(caprichos, desde)', listos: "cuenta(caprichos, dias_entre(desde == '' ? hoy() : desde, hoy()) >= dias)" },
      acciones: {
        ya_no_lo_quiero: [{ pon: 'ahorrado', valor: 'ahorrado + precio' }, { quita: 'caprichos', fila: 'fila' }, { suena: 'bien' }, { di: 'Bien hecho: {euros(ahorrado)} que no has gastado' }],
      },
      cuerpo: { forma: 'texto', texto: '{euros(ahorrado, 0)}' },
      pantalla: [
        { tipo: 'texto', texto: "{ahorrado > 0 ? 'Eso llevas ahorrado en caprichos que ya no quieres' : 'Aquí subirá lo que te ahorres'}", tono: "ahorrado > 0 ? 'luz' : 'suave'" },
        { tipo: 'repite', de: 'en_orden', piezas: [
          { tipo: 'cifra', etiqueta: '{que}', valor: 'euros(precio)', detalle: "{dias_entre(desde == '' ? hoy() : desde, hoy()) >= dias ? 'Ya puedes decidir' : 'Faltan ' + (dias - dias_entre(desde == '' ? hoy() : desde, hoy())) + ' días'}", tono: "dias_entre(desde == '' ? hoy() : desde, hoy()) >= dias ? 'verde' : 'normal'" },
          { tipo: 'fila', piezas: [
            { tipo: 'boton', texto: 'Ya no lo quiero', haz: 'ya_no_lo_quiero' },
            { tipo: 'boton', texto: 'Lo he comprado', haz: [{ quita: 'caprichos', fila: 'fila' }], estilo: 'suave' },
          ] },
        ] },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué te apetece' }, { id: 'precio', etiqueta: 'Euros', tipo: 'numero' }], boton: 'Poner en espera', al_enviar: [{ anade: 'caprichos', fila: { que: 'que', precio: 'precio', desde: 'hoy()' } }] },
        { tipo: 'contador', dato: 'dias', etiqueta: 'Días de espera', min: 1, max: 365 },
      ],
      como_se_usa: 'Dime qué te apetece y cuánto cuesta, y lo dejo en espera.',
    },
    pruebas: [
      {
        con: { caprichos: [{ que: 'Auriculares', precio: 80, desde: '$hoy-30' }, { que: 'Bolso', precio: 45.5, desde: '$hoy-10' }] }, lee: ['Auriculares: 80 € (Ya puedes decidir)', 'Bolso: 45,50 € (Faltan 20 días)'],
        pasos: [{ pulsa: 'Ya no lo quiero', cual: 1 }, { lee: ['texto 46 €', { no: 'Bolso' }, 'Auriculares', { efecto: 'di' }] }, { pulsa: 'Lo he comprado' }, { lee: ['texto 46 €', { no: 'Auriculares' }] }, { envia: 'Poner en espera', valores: { que: 'Reloj', precio: 200 } }, { lee: ['Reloj: 200 € (Faltan 30 días)'] }],
      },
    ],
  },
  {
    id: 'alquilar_o_comprar',
    pide: [
      '¿Alquilar o comprar piso?', 'Me sale mejor pagar hipoteca o seguir de alquiler', 'Compara comprar una casa de 180000 con un alquiler de 800 al mes', 'Dudo entre comprarme una vivienda o alquilar', 'Quiero saber si me compensa meterme en una hipoteca', 'Cuánto pierdo al año pagando alquiler',
    ],
    para: 'Comparar lo que cuesta de verdad comprar una vivienda con hipoteca y vivir de alquiler los mismos años. No es para calcular solo la cuota.',
    ajusta: { precio: 'precio de la vivienda', entrada: 'euros que pone de entrada', interes: 'interés de la hipoteca, % al año', plazo: 'años de hipoteca', alquiler: 'euros de alquiler al mes', anos: 'años que piensa vivir allí' },
    invento: {
      nombre: 'Alquilar o comprar', icono: '🏠', resumen: 'Lo que te cuesta de verdad cada opción',
      datos: { precio: 200000, entrada: 40000, interes: 3, plazo: 30, alquiler: 900, anos: 10, gastos: 10, mantener: 150, sube: 2, renta: 2 },
      calculos: {
        presta: 'max(0, precio - entrada)', i: 'interes / 1200', n: 'max(1, plazo * 12)', k: 'min(anos * 12, n)',
        cuota: 'i > 0 ? presta * i / (1 - (1 + i) ^ (-n)) : presta / n',
        deuda: 'i > 0 ? max(0, presta * (1 + i) ^ k - cuota * ((1 + i) ^ k - 1) / i) : max(0, presta - cuota * k)',
        pone: 'min(entrada, precio) + precio * gastos / 100', valdra: 'precio * (1 + sube / 100) ^ anos',
        comprar: 'pone + cuota * k + mantener * 12 * anos + deuda - valdra',
        da_guardado: 'pone * ((1 + renta / 100) ^ anos - 1)',
        alquilar: 'suma(rango(1, max(1, anos)), alquiler * 12 * (1 + sube / 100) ^ (fila - 1)) - da_guardado',
        diferencia: 'abs(comprar - alquilar)',
      },
      cuerpo: { forma: 'montones', de: "['Comprar', 'Alquilar']", valor: 'max(0, indice == 0 ? comprar : alquilar)', etiqueta: '{fila}', texto: '{euros(indice == 0 ? comprar : alquilar, 0)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{diferencia < 1000 ? 'Sale casi igual' : (comprar < alquilar ? 'Comprar' : 'Alquilar') + ' te ahorra ' + euros(redondea(diferencia, -2), 0)}", tono: "'luz'" },
        { tipo: 'deslizador', dato: 'anos', etiqueta: 'Vivirás allí', min: 1, max: 40, valor: "{anos} {anos == 1 ? 'año' : 'años'}" },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Comprar', piezas: [
            { tipo: 'fila', piezas: [num('precio', 'Precio'), num('entrada', 'Entrada')] },
            { tipo: 'fila', piezas: [num('interes', 'Interés (%)'), num('plazo', 'Años de hipoteca')] },
            { tipo: 'fila', piezas: [{ tipo: 'cifra', etiqueta: 'Cuota al mes', valor: 'euros(cuota, 0)' }, { tipo: 'cifra', etiqueta: 'Necesitas de entrada', valor: 'euros(pone, 0)', detalle: 'con impuestos y gastos' }] },
          ] },
          { titulo: 'Alquilar', piezas: [num('alquiler', 'Alquiler al mes'), { tipo: 'texto', texto: 'De alquiler, los {euros(pone, 0)} de la entrada seguirían guardados y te darían {euros(da_guardado, 0)}.' }] },
          { titulo: 'Supuestos', piezas: [
            num('gastos', 'Impuestos y gastos de comprar (%)'), num('mantener', 'Comunidad, IBI y arreglos al mes'),
            num('sube', 'Suben al año casa y alquiler (%)'), num('renta', 'Te da el dinero guardado al año (%)'),
          ] },
        ] },
        { tipo: 'texto', estilo: 'nota', texto: 'Comprar descuenta lo que valdrá la casa al irte. Es una estimación.' },
      ],
      como_se_usa: 'Pon el precio, el alquiler y los años que vivirás allí.',
    },
    pruebas: [
      // sin intereses ni subidas: comprar = 20.000 + 80.000·60/120 (40.000) + 0 + deuda 40.000 − 100.000 = 0 + gastos 10 % (10.000) + 150·12·5 (9.000) = 19.000
      { con: { precio: 100000, entrada: 20000, interes: 0, plazo: 10, alquiler: 500, anos: 5 }, lee: ['667 €', '30.000 €'], pasos: [{ pon: 'Suben al año casa y alquiler (%)', valor: 0 }, { pon: 'Te da el dinero guardado al año (%)', valor: 0 }, { lee: ['Comprar 19.000 €, Alquilar 30.000 €', 'Comprar te ahorra 11.000 €'] }] },
      // cuota de 160.000 al 3 % a 30 años: 674,57
      { con: {}, lee: ['675 €', '60.000 €'], pasos: [{ pon: 'Precio', valor: 0 }, { pon: 'Entrada', valor: 0 }, { pon: 'Alquiler al mes', valor: 0 }, { lee: ['Cuota al mes: 0 €', 'Necesitas de entrada: 0 €'] }] },
    ],
  },
  {
    id: 'cambiar_coche',
    pide: [
      '¿Cambio de coche o aguanto con el viejo?', 'Me compensa comprarme un coche nuevo', 'El coche me gasta mucho en averías, no sé si cambiarlo', 'Cuándo recupero lo que cuesta un coche eléctrico', 'Seguir arreglando el coche o venderlo', 'Comparar el gasto de mi coche con uno que gaste menos',
    ],
    para: 'Comparar seguir con el coche que se tiene o cambiarlo por otro, contando compra, venta y gasto de cada año. No es para apuntar gasolina ni averías.',
    ajusta: { precio: 'lo que cuesta el otro coche', dan: 'lo que dan por el viejo', gasta_viejo: 'euros al año del viejo (combustible, seguro, averías)', gasta_nuevo: 'euros al año del nuevo', anos: 'años que piensa tenerlo' },
    invento: {
      nombre: '¿Cambio de coche?', icono: '🚗', resumen: 'Lo que cuesta cambiar y lo que cuesta seguir igual',
      datos: { precio: 18000, dan: 3000, gasta_viejo: 3500, gasta_nuevo: 2000, anos: 10, valdra: 4000 },
      calculos: {
        cambio: 'precio - dan', ahorro: 'gasta_viejo - gasta_nuevo', cambiar: 'cambio + gasta_nuevo * anos - valdra', seguir: 'gasta_viejo * anos',
        recupera: 'ahorro > 0 y cambio > 0 ? cambio / ahorro : 0', diferencia: 'abs(cambiar - seguir)',
      },
      cuerpo: { forma: 'montones', de: "['Seguir igual', 'Cambiar']", valor: 'max(0, indice == 0 ? seguir : cambiar)', etiqueta: '{fila}', texto: '{euros(indice == 0 ? seguir : cambiar, 0)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{diferencia < 1 ? 'Cuesta lo mismo' : (cambiar < seguir ? 'Cambiar' : 'Seguir igual') + ' te ahorra ' + euros(diferencia, 0)}", tono: "'luz'" },
        { tipo: 'deslizador', dato: 'anos', etiqueta: 'Lo tendrás', min: 1, max: 20, valor: "{anos} {anos == 1 ? 'año' : 'años'}" },
        { tipo: 'texto', texto: "{ahorro <= 0 ? 'El otro no gasta menos: solo cambiaría por gusto o por seguridad.' : cambio <= 0 ? 'Cambiar sale a cuenta desde el primer día.' : 'Cada año gastas ' + euros(ahorro, 0) + ' menos: recuperas el cambio en ' + redondea(recupera, 1) + ' años.'}" },
        { tipo: 'fila', piezas: [num('precio', 'Precio del otro'), num('dan', 'Te dan por el tuyo')] },
        { tipo: 'fila', piezas: [num('gasta_viejo', 'Gasto al año, el tuyo'), num('gasta_nuevo', 'Gasto al año, el otro')] },
        num('valdra', 'Lo que valdrá el otro al final'),
        { tipo: 'texto', estilo: 'nota', texto: 'En el gasto del año entra todo: combustible, seguro, impuestos, taller.' },
      ],
      como_se_usa: 'Pon el precio del coche y lo que gasta cada uno al año.',
    },
    pruebas: [
      // cambiar: 20.000 − 2.000 + 1.500·8 − 4.000 = 26.000; seguir: 3.500·8 = 28.000; 18.000 / 2.000 = 9 años
      { con: { precio: 20000, dan: 2000, gasta_viejo: 3500, gasta_nuevo: 1500, anos: 8 }, lee: ['Cambiar te ahorra 2000 €', 'en 9 años', 'Seguir igual 28.000 €, Cambiar 26.000 €'], pasos: [{ pon: 'Lo tendrás', valor: 5 }, { lee: ['Seguir igual te ahorra 4000 €'] }, { pon: 'Gasto al año, el otro', valor: 4000 }, { lee: ['El otro no gasta menos'] }] },
      { con: { precio: 0, dan: 0 }, lee: ['desde el primer día'], pasos: [{ pon: 'Gasto al año, el tuyo', valor: '' }, { lee: ['El otro no gasta menos'] }] },
    ],
  },
  {
    id: 'cambiar_trabajo',
    pide: [
      '¿Cambio de trabajo?', 'Me han hecho una oferta de empleo y no sé si aceptarla', 'Compara mi trabajo con el nuevo: sueldo, horas y viaje', 'Gano más pero está más lejos, ¿me compensa?', 'Cuánto gano de verdad por hora contando el transporte', 'Quedarme en mi empresa o irme a otra',
    ],
    para: 'Comparar el trabajo de ahora con una oferta: sueldo, horas, tiempo de viaje y lo que gusta cada uno, en euros por hora de verdad.',
    ajusta: {
      sueldo_a: 'sueldo neto al mes del de ahora', sueldo_b: 'sueldo neto al mes del nuevo', horas_a: 'horas a la semana, el de ahora', horas_b: 'horas a la semana, el nuevo',
      viaje_a: 'minutos al día de ida y vuelta, el de ahora', viaje_b: 'minutos al día de ida y vuelta, el nuevo', dias_a: 'días a la semana que va, el de ahora', dias_b: 'días a la semana que va, el nuevo',
    },
    invento: {
      nombre: '¿Cambio de trabajo?', icono: '💼', resumen: 'Lo que ganas de verdad por cada hora, con el viaje incluido',
      datos: { sueldo_a: 1500, horas_a: 40, viaje_a: 60, dias_a: 5, gusto_a: 3, sueldo_b: 1700, horas_b: 40, viaje_b: 60, dias_b: 5, gusto_b: 3 },
      calculos: {
        total_a: 'horas_a + viaje_a * dias_a / 60', total_b: 'horas_b + viaje_b * dias_b / 60',
        hora_a: 'total_a > 0 ? redondea(sueldo_a * 12 / 52 / total_a, 2) : 0', hora_b: 'total_b > 0 ? redondea(sueldo_b * 12 / 52 / total_b, 2) : 0',
        puntos: '(sueldo_b > sueldo_a ? 1 : sueldo_b < sueldo_a ? -1 : 0) + (hora_b > hora_a ? 1 : hora_b < hora_a ? -1 : 0) + (total_b < total_a ? 1 : total_b > total_a ? -1 : 0) + (gusto_b > gusto_a ? 1 : gusto_b < gusto_a ? -1 : 0)',
      },
      cuerpo: { forma: 'balanza', izquierda: 'hora_a', derecha: 'hora_b', nombre_izquierda: '€/hora, ahora', nombre_derecha: '€/hora, el nuevo' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{puntos >= 3 ? 'Todo a favor de cambiar' : puntos > 0 ? 'Gana el nuevo' : puntos == 0 ? 'Está igualado' : puntos > -3 ? 'Gana quedarte' : 'Mejor quédate'}", tono: "puntos > 0 ? 'verde' : puntos < 0 ? 'coral' : 'normal'" },
        { tipo: 'texto', texto: "Con el nuevo, {sueldo_b == sueldo_a ? 'cobras lo mismo' : euros(abs(sueldo_b - sueldo_a)) + (sueldo_b > sueldo_a ? ' más al mes' : ' menos al mes')} y {total_b == total_a ? 'el mismo tiempo libre' : num(abs(total_b - total_a)) + (total_b < total_a ? ' horas libres más a la semana' : ' horas libres menos a la semana')}." },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'El nuevo', piezas: [
            { tipo: 'fila', piezas: [num('sueldo_b', 'Sueldo neto al mes'), num('horas_b', 'Horas a la semana')] },
            { tipo: 'fila', piezas: [num('viaje_b', 'Minutos de viaje al día'), num('dias_b', 'Días que irías')] },
            { tipo: 'opciones', dato: 'gusto_b', etiqueta: 'Cuánto te gusta', opciones: DEL_1_AL_5 },
          ] },
          { titulo: 'El de ahora', piezas: [
            { tipo: 'fila', piezas: [num('sueldo_a', 'Cobras al mes'), num('horas_a', 'Horas por semana')] },
            { tipo: 'fila', piezas: [num('viaje_a', 'Minutos de ida y vuelta'), num('dias_a', 'Días que vas')] },
            { tipo: 'opciones', dato: 'gusto_a', etiqueta: 'Te gusta', opciones: DEL_1_AL_5 },
          ] },
        ] },
      ],
      como_se_usa: 'Pon los datos de cada trabajo en su pestaña.',
    },
    pruebas: [
      // ahora: 40 + 30·5/60 = 42,5 h; 1500·12/52/42,5 = 8,14. nuevo: 40 + 120·5/60 = 50 h; 1700·12/52/50 = 7,85
      { con: { sueldo_a: 1500, sueldo_b: 1700, viaje_a: 30, viaje_b: 120 }, lee: ['200 € más al mes', '7,5 horas libres menos', 'Gana quedarte', '8.14 7.85'], pasos: [{ pon: 'Cuánto te gusta', valor: 5 }, { lee: ['Está igualado'] }, { pon: 'Días que irías', valor: 0 }, { lee: ['2,5 horas libres más', 'Todo a favor de cambiar', '9.81'] }] },
      { con: { sueldo_b: 1500, horas_a: 0, viaje_a: 0, horas_b: 0, viaje_b: 0 }, lee: ['Está igualado', 'cobras lo mismo'], pasos: [{ pon: 'Te gusta', valor: 1 }, { lee: ['Gana el nuevo'] }] },
    ],
  },
  {
    id: 'prioridades_vida',
    pide: [
      'Qué es lo importante en mi vida y a qué le dedico tiempo', 'La rueda de la vida', 'Ver si estoy cuidando mis prioridades', 'Siento que no tengo equilibrio entre el trabajo y lo demás', 'Quiero saber qué tengo descuidado', 'Ordenar mis prioridades: familia, salud, trabajo, amigos',
    ],
    para: 'Comparar lo que importa cada parte de la vida con lo que se le dedica y ver cuál está más descuidada. No es una lista de tareas.',
    ajusta: { areas: 'las partes de su vida: [{"nombre":"Salud","importa":3,"dedico":3}]; las dos notas, de 1 a 5' },
    invento: {
      nombre: 'Mis prioridades', icono: '🧭', resumen: 'Lo que te importa frente a lo que le dedicas',
      datos: { areas: [{ nombre: 'Salud', importa: 3, dedico: 3 }, { nombre: 'Familia', importa: 3, dedico: 3 }, { nombre: 'Pareja', importa: 3, dedico: 3 }, { nombre: 'Amigos', importa: 3, dedico: 3 }, { nombre: 'Trabajo', importa: 3, dedico: 3 }, { nombre: 'Ocio', importa: 3, dedico: 3 }] },
      calculos: { peor: 'el_mayor(areas, importa - dedico)', sobra: 'el_menor(areas, importa - dedico)', hueco: 'max(areas, importa - dedico)', exceso: 'min(areas, importa - dedico)' },
      cuerpo: { forma: 'montones', de: 'areas', valor: 'dedico', etiqueta: '{nombre}', texto: '{dedico}/{importa}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{vacio(areas) ? 'Añade las partes de tu vida' : todas(areas, importa == 3 y dedico == 3) ? 'Puntúa cada parte de tu vida' : hueco > 0 ? 'Lo más descuidado: ' + peor.nombre : 'Le das a cada cosa lo que te importa'}", tono: "hueco > 0 ? 'coral' : todas(areas, importa == 3 y dedico == 3) ? 'normal' : 'verde'" },
        { tipo: 'texto', texto: 'Podrías sacar tiempo de {minusculas(sobra.nombre)}.', si: 'hueco > 0 y exceso < 0' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Me importa', piezas: [{ tipo: 'repite', de: 'areas', piezas: [{ tipo: 'contador', dato: 'fila.importa', etiqueta: '{nombre}', min: 1, max: 5 }] }] },
          { titulo: 'Le dedico', piezas: [{ tipo: 'repite', de: 'areas', piezas: [{ tipo: 'contador', dato: 'fila.dedico', etiqueta: '{nombre}: tiempo y ganas', min: 1, max: 5 }] }] },
          { titulo: 'Cambiar', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra parte de tu vida', pista: 'Estudios' }], boton: 'Añadir', al_enviar: [{ anade: 'areas', fila: { nombre: 'nombre', importa: '3', dedico: '3' } }] },
            { tipo: 'lista', de: 'areas', texto: '{nombre}', quitar: true },
          ] },
        ] },
      ],
      como_se_usa: 'Puntúa del uno al cinco lo que te importa y luego lo que le dedicas.',
    },
    pruebas: [
      { con: {}, lee: ['Puntúa cada parte de tu vida'], pasos: [{ pon: 'Salud', valor: 5 }, { pon: 'Trabajo: tiempo y ganas', valor: 5 }, { lee: ['Lo más descuidado: Salud', 'sacar tiempo de trabajo', 'Salud 3/5'] }, { quita: 'Salud' }, { lee: ['Le das a cada cosa', { no: 'descuidado' }] }] },
      { con: { areas: [{ nombre: 'Música', importa: 4, dedico: 1 }] }, lee: ['Lo más descuidado: Música', 'Música 1/4'], pasos: [{ quita: 'Música' }, { lee: ['Añade las partes de tu vida'] }] },
    ],
  },
  {
    id: 'reparto_tareas_justo',
    pide: [
      'Reparte las tareas de casa de forma justa entre los dos', 'Quién hace qué, pero que nadie cargue con más', 'Somos tres compañeros de piso y hay que repartirse la limpieza', 'Divide el trabajo del grupo a partes iguales', 'Un reparto equilibrado de faenas según lo que cuestan', 'Asigna las tareas para que quede justo',
    ],
    para: 'Repartir una lista de tareas entre varias personas para que todas carguen lo mismo, contando que unas cuestan más. Para sortear solo el orden, sorteo_turnos.',
    ajusta: { gente: 'quiénes son: [{"nombre":"Ana"}]', tareas: 'qué hay que hacer: [{"que":"Cocinar","pesa":4}]; pesa: del 1, se hace enseguida, al 5, un rollo' },
    invento: {
      nombre: 'Reparto justo', icono: '🤝', resumen: 'Reparte las tareas para que todos carguen lo mismo',
      datos: {
        gente: [{ nombre: 'Persona 1' }, { nombre: 'Persona 2' }],
        tareas: [{ que: 'Cocinar', pesa: 5, de: '' }, { que: 'Limpiar el baño', pesa: 4, de: '' }, { que: 'Hacer la compra', pesa: 4, de: '' }, { que: 'Pasar la aspiradora', pesa: 3, de: '' }, { que: 'Poner lavadoras', pesa: 3, de: '' }, { que: 'Fregar los platos', pesa: 2, de: '' }, { que: 'Sacar la basura', pesa: 1, de: '' }],
      },
      calculos: { cargas: 'mapa(gente, suma(filtra(tareas, de == fuera.nombre), pesa > 0 ? pesa : 3))', repartido: 'alguna(tareas, contiene(gente.nombre, de))' },
      acciones: {
        repartir: [
          { cada: 'tareas', haz: [{ pon: 'tareas', fila: 'indice', campo: 'de', valor: "''" }] },
          { cada: 'ordena(baraja(tareas), pesa > 0 ? -pesa : -3)', haz: [{ pon: 'tareas', fila: 'fila', campo: 'de', valor: 'el_menor(baraja(gente), suma(filtra(tareas, de == fuera.nombre), pesa > 0 ? pesa : 3)).nombre' }] },
          { suena: 'bien' },
        ],
        pasar_a_otro: [{ si: 'cuenta(gente) > 0', haz: [{ pon: 'tareas', fila: 'fila', campo: 'de', valor: 'gente[resto(posicion(gente, nombre == fuera.de) + 1, cuenta(gente))].nombre' }] }],
      },
      cuerpo: { forma: 'montones', de: 'gente', valor: 'cargas[indice]', etiqueta: '{nombre}', texto: '{cargas[indice]}' },
      pantalla: [
        { tipo: 'boton', texto: "{repartido ? 'Repartir de otra manera' : 'Repartir'}", haz: 'repartir', estilo: 'principal', activo: 'cuenta(gente) > 0 y cuenta(tareas) > 0' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Tareas', piezas: [
            { tipo: 'lista', de: 'tareas', texto: '{que}', detalle: 'Cuesta {pesa > 0 ? pesa : 3} de 5', derecha: "{contiene(gente.nombre, de) ? de : 'Sin repartir'}", toca: 'pasar_a_otro', quitar: true, vacia: 'Añade la primera tarea' },
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra tarea' }, { id: 'pesa', etiqueta: 'Cuánto cuesta', tipo: 'opciones', opciones: DEL_1_AL_5, inicial: '3' }], boton: 'Añadir', al_enviar: [{ anade: 'tareas', fila: { que: 'que', pesa: 'pesa', de: "''" } }] },
          ] },
          { titulo: 'Gente', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir persona', al_enviar: [{ si: 'no contiene(gente.nombre, nombre)', haz: [{ anade: 'gente', fila: { nombre: 'nombre' } }] }] },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', quitar: true, vacia: 'Añade quiénes sois' },
          ] },
        ] },
      ],
      como_se_usa: 'Toca «Repartir»; si algo no os cuadra, toca la tarea y pasa a otra persona.',
    },
    pruebas: [
      {
        // 4, 3, 2 y 1: de mayor a menor, al que menos lleva → 4+1 y 3+2
        con: { gente: ['Ana', 'Luis'], tareas: [{ que: 'Cocinar', pesa: 4 }, { que: 'Baño', pesa: 3 }, { que: 'Compra', pesa: 2 }, { que: 'Basura', pesa: 1 }] }, lee: ['Ana 0', 'Luis 0', 'Cocinar', 'Sin repartir'],
        pasos: [{ pulsa: 'Repartir' }, { lee: ['Ana 5', 'Luis 5', { no: 'Sin repartir' }] }, { toca: 'Basura' }, { lee: ['Ana 4, Luis 6|Ana 6, Luis 4'] }, { quita: 'Cocinar' }, { pulsa: 'Repartir de otra manera' }, { lee: ['Ana 3', 'Luis 3'] }],
      },
    ],
  },
  {
    id: 'sorteo_turnos',
    pide: [
      'Sortea quién empieza', 'Pon a la gente en orden al azar', 'Turnos para exponer en clase', 'Quién va primero de los cinco', 'Sorteo de turnos para la ducha', 'Haz una lista de orden aleatorio con estos nombres', 'A quién le toca ahora',
    ],
    para: 'Barajar unos nombres para sacar el orden de los turnos e ir pasando de uno a otro. Para sacar solo a uno, elegir_al_azar.',
    ajusta: { gente: 'los nombres: ["Ana","Luis"]' },
    invento: {
      nombre: 'Sorteo de turnos', icono: '🎟️', resumen: 'Sortea el orden y ve pasando el turno',
      datos: { gente: ['Persona 1', 'Persona 2', 'Persona 3'], orden: [], va: 0 },
      calculos: { hay: 'cuenta(orden) > 0', ahora_va: "hay ? orden[resto(va, cuenta(orden))] : ''" },
      acciones: {
        sortear: [{ pon: 'orden', valor: 'baraja(gente)' }, { pon: 'va', valor: '0' }, { suena: 'fanfarria' }, { si: 'hay', haz: [{ di: 'Empieza {orden[0]}' }] }],
        siguiente: [{ si: 'hay', haz: [{ pon: 'va', valor: 'resto(va + 1, cuenta(orden))' }, { suena: 'campana' }, { di: 'Le toca a {ahora_va}' }] }],
      },
      cuerpo: { forma: 'emoji', emoji: '🎟️' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{hay ? 'Le toca a ' + ahora_va : '¿Quién empieza?'}", tono: "hay ? 'luz' : 'normal'" },
        { tipo: 'fila', piezas: [
          { tipo: 'boton', texto: 'Siguiente', haz: 'siguiente', estilo: 'principal', si: 'hay' },
          { tipo: 'boton', texto: 'Sortear', haz: 'sortear', estilo: 'principal', activo: 'cuenta(gente) > 1', si: 'no hay' },
          { tipo: 'boton', texto: 'Sortear otra vez', haz: 'sortear', activo: 'cuenta(gente) > 1', si: 'hay' },
        ] },
        { tipo: 'lista', de: 'orden', texto: '{indice + 1}. {fila}', derecha: "{indice == va ? 'ahora' : ''}", tono: "indice == va ? 'luz' : 'normal'", quitar: false, si: 'hay' },
        { tipo: 'grupo', titulo: 'Quiénes sois', piezas: [
          { tipo: 'lista', de: 'gente', texto: '{fila}', quitar: true, vacia: 'Añade los nombres' },
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otro nombre' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(gente, nombre)', haz: [{ anade: 'gente', valor: 'nombre' }] }] },
        ] },
      ],
      como_se_usa: 'Dime los nombres y toca «Sortear».',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Leo'] }, lee: ['Ana', 'Leo', '¿Quién empieza?', { no: 'Persona' }], pasos: [{ pulsa: 'Sortear' }, { lee: ['1. Ana|1. Leo', '2. Ana|2. Leo', 'Le toca a', { efecto: 'di' }] }, { pulsa: 'Siguiente' }, { pulsa: 'Siguiente' }, { lee: ['ahora'] }, { quita: 'Leo' }, { lee: ['[Sortear otra vez] (apagado)'] }] },
    ],
  },
  {
    id: 'descartar_por_rondas',
    pide: [
      'Vamos descartando opciones hasta que quede una', 'Cada uno quita una por turnos y nos quedamos con la última', 'No nos ponemos de acuerdo en la película, que cada uno tache una', 'Eliminar restaurantes de la lista por turnos', 'Decidir por eliminación', 'Ir quitando nombres hasta que quede el definitivo',
    ],
    para: 'Decidir entre varios quitando una opción por turnos hasta que queda una. Para que cada uno vote a favor, votacion.',
    ajusta: { opciones: 'entre qué: ["Cine","Bolos","Cena"]', gente: 'quiénes descartan: ["Ana","Luis"]' },
    invento: {
      nombre: 'La última que quede', icono: '❌', resumen: 'Por turnos, cada uno quita una hasta que queda la ganadora',
      datos: { opciones: [], gente: ['Persona 1', 'Persona 2'], quitadas: [] },
      calculos: { quedan_vivas: 'filtra(opciones, no contiene(quitadas, fila))', gana: "cuenta(opciones) > 1 y cuenta(quedan_vivas) == 1 ? quedan_vivas[0] : ''", le_toca: "cuenta(gente) > 0 ? gente[resto(cuenta(quitadas), cuenta(gente))] : 'quien quiera'" },
      acciones: {
        descartar: [{ si: "gana == '' y cuenta(quedan_vivas) > 1 y no contiene(quitadas, fila)", haz: [{ anade: 'quitadas', valor: 'fila' }, { suena: 'tic' }, { si: "gana != ''", haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: 'Nos quedamos con {gana}' }] }] }],
        recuperar_la_ultima: [{ si: 'cuenta(quitadas) > 0', haz: [{ quita: 'quitadas', fila: '-1' }] }],
        empezar_de_nuevo: [{ vacia: 'quitadas' }],
      },
      cuerpo: { forma: 'texto', texto: "{gana != '' ? '¡1!' : cuenta(quedan_vivas)}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cuenta(opciones) < 2 ? 'Escribe entre qué elegís' : gana != '' ? gana : 'Le toca a ' + le_toca + ': quita una'}", tono: "gana != '' ? 'luz' : 'normal'" },
        { tipo: 'rejilla', de: 'opciones', columnas: 2, texto: "{contiene(quitadas, fila) ? '✕' : fila}", tono: "contiene(quitadas, fila) ? 'suave' : fila == gana ? 'luz' : 'normal'", toca: 'descartar', activo: "gana == '' y no contiene(quitadas, fila)", si: 'cuenta(opciones) > 0' },
        { tipo: 'fila', si: 'cuenta(quitadas) > 0', piezas: [{ tipo: 'boton', texto: 'Recuperar la última', haz: 'recuperar_la_ultima' }, { tipo: 'boton', texto: 'De nuevo', haz: 'empezar_de_nuevo', estilo: 'suave' }] },
        { tipo: 'formulario', campos: [{ id: 'opcion', etiqueta: 'Otra opción' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(opciones, opcion)', haz: [{ anade: 'opciones', valor: 'opcion' }] }], si: 'vacio(quitadas)' },
        { tipo: 'grupo', titulo: 'Quiénes elegís', si: 'vacio(quitadas)', piezas: [
          { tipo: 'lista', de: 'gente', texto: '{fila}', quitar: true, vacia: 'Añade los nombres' },
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otro nombre' }], boton: 'Añadir persona', al_enviar: [{ si: 'no contiene(gente, nombre)', haz: [{ anade: 'gente', valor: 'nombre' }] }] },
          { tipo: 'boton', texto: 'Borrar las opciones', haz: [{ vacia: 'opciones' }], estilo: 'suave', activo: 'cuenta(opciones) > 0' },
        ] },
      ],
      como_se_usa: 'Por turnos, tocad la que queréis quitar.',
    },
    pruebas: [
      { con: { opciones: ['Cine', 'Bolos', 'Cena'], gente: ['Ana', 'Luis'] }, lee: ['Le toca a Ana', 'Cine', 'Bolos', 'Cena', 'texto 3'], pasos: [{ casilla: 1 }, { lee: ['Le toca a Luis', 'texto 2', { no: 'Bolos' }] }, { casilla: 0 }, { lee: ['¡1!', 'Cena', { no: 'Cine' }, { efecto: 'celebra' }] }, { pulsa: 'Recuperar la última' }, { lee: ['Le toca a Luis', 'Cine'] }] },
      { con: {}, lee: ['Escribe entre qué elegís'], pasos: [{ envia: 'Añadir', valores: { opcion: 'Mus' } }, { casilla: 0 }, { lee: ['Mus', 'Escribe entre qué elegís'] }] },
    ],
  },
  {
    id: 'calidad_precio',
    pide: [
      '¿Cuál tiene mejor relación calidad precio?', 'Barato o bueno, no sé cuál coger', 'Comparar tres portátiles por precio y nota', 'Lo mejor que me puedo permitir con 500 euros', 'Presupuesto o calidad', 'Tengo varios presupuestos de reforma y quiero ver cuál compensa', 'Vale la pena pagar más por el bueno',
    ],
    para: 'Comparar productos o presupuestos solo por precio y calidad, con un tope de dinero. Con más criterios, comparar_opciones.',
    ajusta: { cosas: 'lo que se compara: [{"nombre":"Portátil A","precio":600,"nota":7}]; nota de 0 a 10', tope: 'lo máximo que quiere gastar; 0 si no hay tope' },
    invento: {
      nombre: 'Calidad y precio', icono: '💎', resumen: 'La mejor que puedes pagar y la que más da por tu dinero',
      datos: { cosas: [], tope: 0 },
      calculos: { caben: 'filtra(cosas, tope <= 0 o precio <= tope)', buena: 'ordena(ordena(caben, precio), -nota)[0]', chollo: 'ordena(caben, precio > 0 ? -nota / precio : -9999)[0]' },
      cuerpo: { forma: 'montones', de: 'cosas', valor: 'nota', etiqueta: '{nombre}', texto: '{num(nota)}' },
      pantalla: [
        { tipo: 'texto', texto: "{vacio(cosas) ? 'Apunta lo que estás comparando' : 'Ninguna entra en tu presupuesto'}", tono: "vacio(cosas) ? 'suave' : 'coral'", si: 'vacio(caben)' },
        { tipo: 'fila', si: 'cuenta(caben) > 0', piezas: [
          { tipo: 'cifra', etiqueta: 'La mejor que puedes pagar', valor: 'buena.nombre', detalle: 'nota {num(buena.nota)}, {euros(buena.precio)}', tono: 'luz' },
          { tipo: 'cifra', etiqueta: 'La que más da por euro', valor: 'chollo.nombre', detalle: 'nota {num(chollo.nota)}, {euros(chollo.precio)}', tono: 'ente' },
        ] },
        { tipo: 'texto', texto: 'La mejor cuesta {euros(buena.precio - chollo.precio)} más por {num(buena.nota - chollo.nota)} puntos de calidad.', si: 'cuenta(caben) > 0 y buena.nombre != chollo.nombre y buena.precio > chollo.precio' },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Qué es' }, { id: 'precio', etiqueta: 'Precio', tipo: 'numero' }, { id: 'nota', etiqueta: 'Calidad, de 0 a 10', tipo: 'numero', inicial: '7' }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { nombre: 'nombre', precio: 'max(0, precio)', nota: 'limita(nota, 0, 10)' } }] },
        { tipo: 'lista', de: 'ordena(cosas, precio)', texto: '{nombre}', detalle: 'Calidad {num(nota)}', derecha: '{euros(precio)}', tono: "tope > 0 y precio > tope ? 'suave' : 'normal'", quitar: true, si: 'cuenta(cosas) > 0' },
        num('tope', 'Tope de gasto (0, sin tope)'),
      ],
      como_se_usa: 'Dime cada cosa con su precio y qué nota le das.',
    },
    pruebas: [
      {
        // por euro: A 6/300 = 0,020; B 9/600 = 0,015; C 9,5/1000 = 0,0095
        con: { cosas: [{ nombre: 'A', precio: 300, nota: 6 }, { nombre: 'B', precio: 600, nota: 9 }, { nombre: 'C', precio: 1000, nota: 9.5 }], tope: 700 },
        lee: ['La mejor que puedes pagar: B', 'La que más da por euro: A', '300 € más por 3 puntos'],
        pasos: [{ pon: 'Tope de gasto (0, sin tope)', valor: 0 }, { lee: ['La mejor que puedes pagar: C', '3,5 puntos'] }, { pon: 'Tope de gasto (0, sin tope)', valor: 100 }, { lee: ['Ninguna entra en tu presupuesto'] }, { envia: 'Añadir', valores: { nombre: 'D', precio: 50, nota: 12 } }, { lee: ['La mejor que puedes pagar: D', 'nota 10'] }],
      },
      { con: {}, lee: ['Apunta lo que estás comparando'], pasos: [{ envia: 'Añadir', valores: { nombre: 'Gratis', precio: 0, nota: 5 } }, { lee: ['Gratis', { no: '—' }] }] },
    ],
  },
  {
    id: 'acuerdo_dos',
    pide: [
      'Mi pareja y yo no nos ponemos de acuerdo', 'Que nos guste a los dos', 'Buscar algo que nos apetezca a ambos para el fin de semana', 'Cada uno puntúa en secreto y sale en qué coincidimos', 'Qué serie vemos los dos', 'Elegir destino de vacaciones en pareja', 'Punto medio entre lo que quiere ella y lo que quiero yo',
    ],
    para: 'Dos personas puntúan lo mismo por separado y sale lo que mejor les va a las dos, sin que ninguna salga perdiendo. Con más gente, votacion_puntos o voto_secreto.',
    ajusta: { opciones: 'entre qué: [{"nombre":"Playa"}]', uno: 'nombre de una persona', otro: 'nombre de la otra' },
    invento: {
      nombre: 'Que guste a los dos', icono: '💞', resumen: 'Puntuad por separado y veréis en qué coincidís',
      datos: { opciones: [], uno: 'Persona 1', otro: 'Persona 2', paso: 1 },
      calculos: { puntuadas: 'todas(opciones, paso == 1 ? a > 0 : b > 0)', clasificadas: 'ordena(ordena(opciones, -(a + b)), -min(a, b))' },
      acciones: {
        pasar_el_movil: [{ si: 'cuenta(opciones) > 1 y puntuadas', haz: [{ pon: 'paso', valor: 'min(3, paso + 1)' }, { si: 'paso == 3', haz: [{ celebra: true }, { di: 'Lo que mejor os va es {clasificadas[0].nombre}' }], sino: [{ suena: 'bien' }] }] }],
        empezar_de_nuevo: [{ cada: 'opciones', haz: [{ pon: 'opciones', fila: 'indice', campo: 'a', valor: '0' }, { pon: 'opciones', fila: 'indice', campo: 'b', valor: '0' }] }, { pon: 'paso', valor: '1' }],
      },
      cuerpo: { forma: 'emoji', emoji: "{paso == 3 ? '💞' : '🤫'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cuenta(opciones) < 2 ? 'Escribe entre qué dudáis' : paso == 3 ? clasificadas[0].nombre : 'Puntúa ' + (paso == 1 ? uno : otro)}", tono: "paso == 3 ? 'luz' : 'normal'" },
        { tipo: 'repite', de: 'opciones', si: 'paso == 1', piezas: [{ tipo: 'opciones', dato: 'fila.a', etiqueta: '{nombre}', opciones: DEL_1_AL_5 }] },
        { tipo: 'repite', de: 'opciones', si: 'paso == 2', piezas: [{ tipo: 'opciones', dato: 'fila.b', etiqueta: '{nombre}', opciones: DEL_1_AL_5 }] },
        { tipo: 'boton', texto: "{paso == 1 ? 'Ya está: pasa el móvil' : 'Ver en qué coincidimos'}", haz: 'pasar_el_movil', estilo: 'principal', activo: 'puntuadas', si: 'paso < 3 y cuenta(opciones) > 1' },
        { tipo: 'lista', de: 'clasificadas', texto: '{indice + 1}. {nombre}', detalle: '{uno}, {a} · {otro}, {b}', tono: "indice == 0 ? 'luz' : 'normal'", quitar: false, si: 'paso == 3' },
        { tipo: 'boton', texto: 'Puntuar otra vez', haz: 'empezar_de_nuevo', estilo: 'suave', si: 'paso == 3' },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra opción' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(opciones.nombre, nombre)', haz: [{ anade: 'opciones', fila: { nombre: 'nombre', a: '0', b: '0' } }] }], si: 'paso == 1' },
        { tipo: 'grupo', titulo: 'Quiénes sois', si: 'paso == 1', piezas: [
          { tipo: 'fila', piezas: [{ tipo: 'campo', dato: 'uno', etiqueta: 'Empieza' }, { tipo: 'campo', dato: 'otro', etiqueta: 'Sigue' }] },
          { tipo: 'boton', texto: 'Borrar las opciones', haz: [{ vacia: 'opciones' }], estilo: 'suave', activo: 'cuenta(opciones) > 0' },
        ] },
      ],
      como_se_usa: 'Escribid las opciones y que cada uno las puntúe sin que el otro mire.',
    },
    pruebas: [
      {
        // Playa 5 y 1, Monte 3 y 4, Ciudad 3 y 3: gana la que peor nota tiene más alta (3) y más suma (7): Monte
        con: { opciones: ['Playa', 'Monte', 'Ciudad'], uno: 'Eva', otro: 'Iker' }, lee: ['Puntúa Eva', 'Playa', 'Monte', 'Ciudad', '[Ya está: pasa el móvil] (apagado)'],
        pasos: [
          { pon: 'Playa', valor: 5 }, { pon: 'Monte', valor: 3 }, { pon: 'Ciudad', valor: 3 }, { pulsa: 'Ya está: pasa el móvil' }, { lee: ['Puntúa Iker', { no: '«5»' }] },
          { pon: 'Playa', valor: 1 }, { pon: 'Monte', valor: 4 }, { pon: 'Ciudad', valor: 3 }, { pulsa: 'Ver en qué coincidimos' },
          { lee: ['1. Monte · Eva, 3 · Iker, 4', '3. Playa · Eva, 5 · Iker, 1', { efecto: 'celebra' }] }, { pulsa: 'Puntuar otra vez' }, { lee: ['Puntúa Eva', { no: '«5»' }] },
        ],
      },
      { con: {}, lee: ['Escribe entre qué dudáis'], pasos: [{ envia: 'Añadir', valores: { nombre: 'Peli' } }, { lee: ['Escribe entre qué dudáis', 'Peli'] }] },
    ],
  },
];
