// Juegos: con sus reglas, hasta el final de la partida. Cómo se escribe una: docs/inventos/almacen.md
export const titulo = 'Juegos';
export const icono = '🎲';

// ---------- piezas que se repiten ----------
const suma = (dato, n = 1) => ({ pon: dato, valor: `${dato} + ${n}` });
const cero = (...ds) => ds.map((d) => ({ vacia: d }));
const boton = (texto, haz, mas = {}) => ({ tipo: 'boton', texto, haz, ...mas });
const fila = (...piezas) => ({ tipo: 'fila', piezas });
const texto = (t, mas = {}) => ({ tipo: 'texto', texto: t, ...mas });
const nota = (t, mas = {}) => ({ tipo: 'texto', estilo: 'nota', texto: t, ...mas });
const grande = (t, mas = {}) => ({ tipo: 'texto', estilo: 'grande', texto: t, ...mas });
const contador = (dato, etiqueta, min, max, paso = 1, mas = {}) => ({ tipo: 'contador', dato, etiqueta, min, max, paso, ...mas });
const cifra = (etiqueta, valor, mas = {}) => ({ tipo: 'cifra', etiqueta, valor, ...mas });
const veces = (n, paso) => Array.from({ length: n }, () => paso);
/** Azar que siempre sale igual: para preparar tableros de antemano. */
const azarFijo = (a) => () => {
  a = (a + 0x6d2b79f5) >>> 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

// ---------- tres y cuatro en raya: contra el ente o dos personas ----------
const enRaya = ({ nombre, icono, resumen, casillas, columnas, lineas, tonos, pinta, coloca, libres, jugada, como_se_usa }) => ({
  nombre, icono, resumen,
  datos: { contra_ente: true, nivel: 'Difícil', uno: 'Jugador 1', dos: 'Jugador 2', tablero: Array(casillas).fill(''), turno: 'X', empieza: 'X', gana_uno: 0, gana_dos: 0, empates: 0, lineas },
  calculos: {
    linea: `busca(lineas, tablero[fila[0]] != '' y tablero[fila[0]] == tablero[fila[1]] y tablero[fila[0]] == tablero[fila[2]]${lineas[0].length > 3 ? ' y tablero[fila[0]] == tablero[fila[3]]' : ''})`,
    gana: "vacio(linea) ? '' : tablero[linea[0]]",
    lleno: "todas(tablero, fila != '')", fin: "gana != '' o lleno",
    el_uno: "contra_ente y uno == 'Jugador 1' ? 'Tú' : uno", el_dos: "contra_ente ? 'El ente' : dos",
    libres, jugada,
  },
  acciones: {
    pon_ficha: [{ si: 'no fin y no vacio(indice)', haz: coloca }],
    juega_ente: [{ si: "contra_ente y no fin y turno == 'O'", haz: [{ pon: 'tablero', fila: "nivel == 'Fácil' ? elige(libres) : jugada", valor: "'O'" }, { haz: 'tras_jugar' }] }],
    tras_jugar: [{ si: 'fin', haz: [
      { si: "gana == 'X'", haz: [suma('gana_uno')] }, { si: "gana == 'O'", haz: [suma('gana_dos')] }, { si: "gana == ''", haz: [suma('empates')] },
      { si: "gana == ''", haz: [{ di: 'Empate' }], sino: [{ si: "contra_ente y gana == 'O'", haz: [{ suena: 'mal' }, { di: '¡Te he ganado!' }], sino: [{ celebra: true }, { suena: 'fanfarria' }, { di: "{contra_ente ? '¡Me has ganado!' : '¡Gana ' + (gana == 'X' ? uno : dos) + '!'}" }] }] },
    ], sino: [{ pon: 'turno', valor: "turno == 'X' ? 'O' : 'X'" }] }],
    limpia: [{ pon: 'tablero', valor: `repite('', ${casillas})` }, { pon: 'turno', valor: 'empieza' }, { haz: 'juega_ente' }],
    otra_partida: [{ pon: 'empieza', valor: "empieza == 'X' ? 'O' : 'X'" }, { haz: 'limpia' }],
    de_cero: [...cero('gana_uno', 'gana_dos', 'empates'), { pon: 'empieza', valor: "'X'" }, { haz: 'limpia' }],
  },
  cuerpo: { forma: 'pequeno' },
  pantalla: [
    grande("{gana == 'X' ? (el_uno == 'Tú' ? '¡Has ganado!' : '¡Gana ' + el_uno + '!') : gana == 'O' ? '¡Gana ' + (contra_ente ? 'el ente' : dos) + '!' : lleno ? 'Empate' : turno == 'X' ? (el_uno == 'Tú' ? 'Te toca' : 'Juega ' + el_uno) : 'Juega ' + (contra_ente ? 'el ente' : dos)}", { tono: `gana == 'X' o (gana == '' y no lleno y turno == 'X') ? '${tonos[0]}' : gana == '' y lleno ? 'normal' : '${tonos[1]}'` }),
    { tipo: 'rejilla', de: 'tablero', columnas, texto: pinta, tono: `fila == 'X' ? '${tonos[0]}' : fila == 'O' ? '${tonos[1]}' : 'normal'`, toca: 'pon_ficha', activo: columnas === 3 ? "fila == '' y no fin" : 'no fin y tablero[resto(indice, 7)] == \'\'' },
    boton('Otra partida', 'otra_partida', { estilo: 'principal', si: 'fin' }),
    fila(cifra('{el_uno}', 'gana_uno', { tono: tonos[0] }), cifra('Empates', 'empates'), cifra('{el_dos}', 'gana_dos', { tono: tonos[1] })),
    { tipo: 'grupo', titulo: 'Quién juega', piezas: [
      { tipo: 'opciones', dato: 'contra_ente', opciones: [{ texto: 'Contra el ente', valor: true }, { texto: 'Dos personas', valor: false }], al_cambiar: 'de_cero' },
      { tipo: 'opciones', dato: 'nivel', opciones: ['Fácil', 'Difícil'], si: 'contra_ente' },
      { ...fila({ tipo: 'campo', dato: 'uno', etiqueta: 'Empieza' }, { tipo: 'campo', dato: 'dos', etiqueta: 'Contra' }), si: 'no contra_ente' },
      boton('Empezar de cero', 'de_cero', { estilo: 'suave' }),
    ] },
  ],
  como_se_usa,
});
const LINEAS3 = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const LINEAS4 = [[0, 1], [1, 0], [1, 1], [1, -1]].flatMap(([df, dc]) => Array.from({ length: 42 }, (_, i) => i).flatMap((i) => {
  const [f, c] = [Math.floor(i / 7), i % 7];
  const [f3, c3] = [f + 3 * df, c + 3 * dc];
  return f3 < 6 && c3 >= 0 && c3 < 7 ? [[0, 1, 2, 3].map((k) => (f + k * df) * 7 + c + k * dc)] : [];
}));

// ---------- juegos de tablero: la pieza «tablero» se sabe las reglas ----------
const RIVALES = [{ texto: 'Contra el ente', valor: true }, { texto: 'Dos personas', valor: false }];
const deDos = ({ nombre, icono, resumen, juego, reglas, como_se_usa }) => ({
  nombre, icono, resumen,
  datos: { contra_ente: true, nivel: 'Normal', color: 'Blancas', uno: 'Tú', dos: '', partida: '' },
  calculos: { jugadores: "contra_ente ? (color == 'Blancas' ? [uno, 'El ente'] : ['El ente', uno]) : [uno == 'Tú' o vacio(uno) ? 'Blancas' : uno, vacio(dos) ? 'Negras' : dos]" },
  cuerpo: { forma: 'pequeno' },
  pantalla: [
    { tipo: 'tablero', juego, dato: 'partida', jugadores: 'jugadores', nivel: 'nivel' },
    { tipo: 'grupo', titulo: 'Quién juega y reglas', piezas: [
      { tipo: 'opciones', dato: 'contra_ente', opciones: RIVALES, al_cambiar: cero('partida') },
      { tipo: 'opciones', dato: 'nivel', etiqueta: 'Nivel del ente', opciones: ['Fácil', 'Normal', 'Difícil'], si: 'contra_ente' },
      { tipo: 'opciones', dato: 'color', etiqueta: 'Tus fichas', opciones: ['Blancas', 'Negras'], si: 'contra_ente', al_cambiar: cero('partida') },
      { ...fila({ tipo: 'campo', dato: 'uno', etiqueta: 'Blancas' }, { tipo: 'campo', dato: 'dos', etiqueta: 'Negras' }), si: 'no contra_ente' },
      nota(reglas),
      boton('Empezar de cero', cero('partida'), { estilo: 'suave' }),
    ] },
  ],
  como_se_usa,
});
const deVarios = ({ nombre, icono, resumen, juego, nivel, reglas, como_se_usa }) => ({
  nombre, icono, resumen,
  datos: { jugadores: [{ nombre: 'Tú' }, { nombre: 'El ente' }], ...(nivel && { nivel: 'Normal' }), partida: '' },
  cuerpo: { forma: 'dado', valor: "max(de_partida(partida, 'dado'), 1)" },
  pantalla: [
    { tipo: 'tablero', juego, dato: 'partida', jugadores: 'jugadores', ...(nivel && { nivel: 'nivel' }) },
    { tipo: 'grupo', titulo: 'Quién juega y reglas', piezas: [
      { tipo: 'lista', de: 'jugadores', texto: '{nombre}', al_quitar: [{ quita: 'jugadores', fila: 'indice' }, ...cero('partida')], vacia: 'Añade a quien juegue' },
      { tipo: 'formulario', si: 'cuenta(jugadores) < 4', campos: [{ id: 'nuevo', etiqueta: 'Otro jugador' }], boton: 'Añadir', al_enviar: [{ si: 'no vacio(nuevo) y cuenta(jugadores) < 4', haz: [{ anade: 'jugadores', fila: { nombre: 'nuevo' } }, ...cero('partida')] }] },
      boton('Que juegue el ente', [{ anade: 'jugadores', fila: { nombre: "'El ente'" } }, ...cero('partida')], { si: "cuenta(jugadores) < 4 y todas(jugadores, nombre != 'El ente')" }),
      ...(nivel ? [{ tipo: 'opciones', dato: 'nivel', etiqueta: 'Nivel del ente', opciones: ['Fácil', 'Normal', 'Difícil'], si: "alguna(jugadores, nombre == 'El ente')" }] : []),
      nota(reglas),
      boton('Empezar de cero', cero('partida'), { estilo: 'suave' }),
    ] },
  ],
  como_se_usa,
});

// ---------- hundir la flota: flotas preparadas de antemano (4, 3, 3, 2 y 2 casillas, sin tocarse, en 8×8) ----------
const FLOTAS = (() => {
  const r = azarFijo(29);
  return Array.from({ length: 36 }, () => {
    for (;;) {
      const barcos = [];
      const libre = (c) => !barcos.flat().some((b) => Math.abs((b % 8) - (c % 8)) <= 1 && Math.abs(Math.floor(b / 8) - Math.floor(c / 8)) <= 1);
      for (const largo of [4, 3, 3, 2, 2]) for (let n = 0; n < 60; n++) {
        const [x, y, tumbado] = [Math.floor(r() * 8), Math.floor(r() * 8), r() < 0.5];
        if ((tumbado ? x : y) + largo > 8) continue;
        const b = Array.from({ length: largo }, (_, i) => (y + (tumbado ? 0 : i)) * 8 + x + (tumbado ? i : 0));
        if (b.every(libre)) { barcos.push(b); break; }
      }
      if (barcos.length === 5) return barcos;
    }
  });
})();

/** Una baraja de frases que no se repiten hasta que han salido todas. */
const mazo = (frases, orden = 'orden') => [{ si: `cuenta(${orden}) == 0`, haz: [{ pon: orden, valor: `baraja(rango(0, cuenta(${frases}) - 1))` }] }];

// ---------- bancos de preguntas y frases ----------
// tema|pregunta|la buena|tres malas
const PREGUNTAS = `Geografía|¿Cuál es el río más largo de la península ibérica?|Tajo|Ebro|Duero|Guadalquivir
Geografía|¿Cuál es la capital de Australia?|Canberra|Sídney|Melbourne|Perth
Geografía|¿En qué isla está el Teide?|Tenerife|Gran Canaria|La Palma|Lanzarote
Geografía|¿Cuántas comunidades autónomas tiene España?|17|15|19|21
Geografía|¿Cuál es el país más grande del mundo?|Rusia|Canadá|China|Brasil
Geografía|¿Qué océano hay entre África y Australia?|Índico|Atlántico|Pacífico|Ártico
Geografía|¿Cuál es la capital de Turquía?|Ankara|Estambul|Esmirna|Antalya
Geografía|¿En qué provincia está el pico Mulhacén?|Granada|Almería|Huesca|León
Geografía|¿Qué dos ciudades autónomas tiene España?|Ceuta y Melilla|Ceuta y Cádiz|Melilla y Tarifa|Tarifa y Algeciras
Geografía|¿Cuál es el desierto cálido más grande?|Sáhara|Gobi|Kalahari|Atacama
Geografía|¿Qué país tiene forma de bota?|Italia|Grecia|Portugal|Croacia
Geografía|¿Por qué ciudad pasa el Támesis?|Londres|París|Dublín|Ámsterdam
Historia|¿En qué año llegó Colón a América?|1492|1478|1512|1521
Historia|¿En qué año cayó el muro de Berlín?|1989|1979|1991|1985
Historia|¿Quién fue el primer hombre en pisar la Luna?|Neil Armstrong|Buzz Aldrin|Yuri Gagarin|John Glenn
Historia|¿De qué año es la Constitución española actual?|1978|1975|1981|1931
Historia|¿Qué civilización construyó Machu Picchu?|Los incas|Los mayas|Los aztecas|Los olmecas
Historia|¿Quiénes eran los Reyes Católicos?|Isabel y Fernando|Juana y Felipe|Carlos e Isabel|Alfonso y Leonor
Historia|¿Qué emperador francés perdió en Waterloo?|Napoleón|Luis XIV|Carlomagno|Robespierre
Historia|¿En qué ciudad mataron a John F. Kennedy?|Dallas|Washington|Nueva York|Chicago
Historia|¿Qué volcán enterró Pompeya?|Vesubio|Etna|Estrómboli|Krakatoa
Historia|¿En qué año empezó la Segunda Guerra Mundial?|1939|1914|1936|1941
Historia|¿Qué pueblo levantó el acueducto de Segovia?|Los romanos|Los árabes|Los visigodos|Los íberos
Historia|¿Quién dio la primera vuelta al mundo completa?|Juan Sebastián Elcano|Cristóbal Colón|Vasco da Gama|Hernán Cortés
Ciencia|¿Cuál es el planeta más grande del sistema solar?|Júpiter|Saturno|Neptuno|La Tierra
Ciencia|¿Cuál es el símbolo químico del oro?|Au|Ag|Or|Go
Ciencia|¿Cuántos huesos tiene una persona adulta?|206|186|226|306
Ciencia|¿Qué gas toman las plantas para hacer la fotosíntesis?|Dióxido de carbono|Oxígeno|Nitrógeno|Helio
Ciencia|¿Cuál es el animal más rápido corriendo?|Guepardo|León|Galgo|Antílope
Ciencia|¿Quién propuso la teoría de la relatividad?|Einstein|Newton|Galileo|Tesla
Ciencia|¿Cuántas patas tiene una araña?|8|6|10|12
Ciencia|¿Qué órgano fabrica la insulina?|Páncreas|Hígado|Riñón|Bazo
Ciencia|¿Qué planeta está más cerca del Sol?|Mercurio|Venus|Marte|La Tierra
Ciencia|¿Quién descubrió la penicilina?|Fleming|Pasteur|Curie|Ramón y Cajal
Ciencia|¿Cuál es el metal líquido a temperatura ambiente?|Mercurio|Plomo|Estaño|Aluminio
Ciencia|¿Cuál es el mamífero más grande?|Ballena azul|Elefante africano|Cachalote|Orca
Arte y letras|¿Quién escribió Don Quijote de la Mancha?|Cervantes|Lope de Vega|Quevedo|Góngora
Arte y letras|¿Quién pintó Las meninas?|Velázquez|Goya|El Greco|Murillo
Arte y letras|¿Quién pintó el Guernica?|Picasso|Dalí|Miró|Sorolla
Arte y letras|¿En qué museo está La Gioconda?|Louvre|Prado|Uffizi|Museo Británico
Arte y letras|¿Quién diseñó la Sagrada Familia?|Gaudí|Calatrava|Moneo|Domènech i Montaner
Arte y letras|¿Quién escribió Romeo y Julieta?|Shakespeare|Dickens|Oscar Wilde|Molière
Arte y letras|¿Quién escribió La casa de Bernarda Alba?|García Lorca|Machado|Valle-Inclán|Benavente
Arte y letras|¿Quién escribió Cien años de soledad?|García Márquez|Vargas Llosa|Borges|Cortázar
Arte y letras|¿Quién pintó La noche estrellada?|Van Gogh|Monet|Gauguin|Cézanne
Arte y letras|¿Quién esculpió el David de Florencia?|Miguel Ángel|Donatello|Bernini|Rodin
Arte y letras|¿Quién creó a Sherlock Holmes?|Arthur Conan Doyle|Agatha Christie|Edgar Allan Poe|Julio Verne
Arte y letras|¿Cómo se llama el burro de Juan Ramón Jiménez?|Platero|Rucio|Rocinante|Babieca
Deporte|¿Cada cuántos años son los Juegos Olímpicos de verano?|4|2|3|5
Deporte|¿Cuántos jugadores tiene un equipo de fútbol en el campo?|11|10|9|12
Deporte|¿Quién marcó el gol de la final del Mundial de 2010?|Iniesta|Villa|Torres|Xavi
Deporte|¿En qué superficie se juega Roland Garros?|Tierra batida|Hierba|Pista dura|Moqueta
Deporte|¿Cuánto mide un maratón, más o menos?|42 km|40 km|45 km|50 km
Deporte|¿Qué ciudad española fue sede olímpica en 1992?|Barcelona|Madrid|Sevilla|Valencia
Deporte|¿Cuántos puntos vale un triple en baloncesto?|3|2|1|4
Deporte|¿De qué color es el maillot del líder del Tour?|Amarillo|Rosa|Rojo|Verde
Deporte|¿De qué país viene el sumo?|Japón|China|Corea|Mongolia
Deporte|¿Cuántos jugadores por equipo juegan al pádel?|2|1|3|4
Deporte|¿Cuántos hoyos tiene un campo de golf normal?|18|9|12|21
Deporte|¿Qué deporte practicaba Muhammad Ali?|Boxeo|Baloncesto|Atletismo|Judo
Cine y música|¿Quién dirigió Todo sobre mi madre?|Almodóvar|Amenábar|Berlanga|Bayona
Cine y música|¿De qué ciudad eran los Beatles?|Liverpool|Londres|Mánchester|Dublín
Cine y música|¿Cuántas cuerdas tiene una guitarra española?|6|4|5|12
Cine y música|¿Cómo se llama el ogro verde del pantano?|Shrek|Hulk|Yoda|Gru
Cine y música|¿Quién compuso Las cuatro estaciones?|Vivaldi|Mozart|Bach|Beethoven
Cine y música|¿Quién cantaba en Queen?|Freddie Mercury|David Bowie|Elton John|Mick Jagger
Cine y música|¿Quién dirigió Titanic?|James Cameron|Steven Spielberg|Ridley Scott|Peter Jackson
Cine y música|¿Quién dirigió Psicosis?|Hitchcock|Kubrick|Orson Welles|Billy Wilder
Cine y música|¿Qué es Nemo, el de la película?|Un pez payaso|Un delfín|Un tiburón|Una tortuga
Cine y música|¿Quién cantaba Mediterráneo?|Serrat|Sabina|Raphael|Nino Bravo
Cine y música|¿De qué país era el grupo ABBA?|Suecia|Noruega|Dinamarca|Alemania
Cine y música|¿Qué compositor se quedó sordo?|Beethoven|Mozart|Chopin|Verdi`.split('\n');
const YO_NUNCA = `me he quedado dormido en el cine
he fingido estar enfermo para no ir a clase o al trabajo
he enviado un mensaje a la persona equivocada
me he colado en una fiesta
he llorado con una película de dibujos
he perdido un vuelo o un tren
me he reído en un momento muy serio
he comido algo que se había caído al suelo
he cantado en un karaoke
he dicho «ya estoy llegando» sin haber salido de casa
he regalado algo que me habían regalado
me he olvidado del cumpleaños de alguien importante
he hecho trampas en un juego de mesa
he saludado a alguien que no me saludaba a mí
me he puesto la ropa del revés y he salido a la calle
he roto algo y no lo he confesado
he hablado mal de alguien que estaba detrás
me he bañado en el mar de noche
he visto una serie entera en un fin de semana
he buscado mi propio nombre en internet
me he caído en público
he mentido sobre mi edad
he dejado una prenda con la etiqueta para devolverla
me he perdido en una ciudad
he comido pizza fría para desayunar
me han echado de un sitio
he bailado delante de un espejo
he hablado solo por la calle
he suspendido un examen de conducir
me he quedado encerrado en un ascensor o en un baño
he roncado y lo he negado
he dormido en una tienda de campaña
he fingido que me gustaba un regalo
he leído un mensaje por encima del hombro de alguien
me he cortado el pelo yo y ha salido mal
he quemado la comida
he tenido un amor de verano
he llegado tarde a una boda
he gastado una broma por teléfono
me he inventado una excusa para no salir
he probado un plato que me daba asco
he llamado «mamá» a una profesora
me he presentado a un concurso
he dicho que sí sin haber entendido la pregunta
me he subido a una montaña rusa
he espiado el perfil de una expareja
he perdido las llaves de casa
he guardado una carta de amor
he robado comida de la nevera de otro
he llorado de risa en el último mes`.split('\n');
const VERDADES = `¿Cuál es la mentira más gorda que has contado?
¿Qué es lo que más vergüenza te ha dado en la vida?
¿A quién de aquí llamarías a las tres de la mañana?
¿Qué manía tienes que casi nadie conoce?
¿Cuál fue tu primer amor?
¿Qué canción te da vergüenza que te guste?
¿Qué es lo peor que has cocinado?
¿Qué le cambiarías a la persona de tu derecha?
¿Cuál ha sido tu peor cita?
¿Qué has roto sin confesarlo?
¿Cuál es tu mayor miedo?
¿Qué mote has tenido?
¿Cuándo lloraste por última vez y por qué?
¿Qué regalo te horrorizó?
¿Qué harías si fueras invisible un día?
¿Qué persona famosa te gusta y no lo entiende nadie?
¿Qué es lo más raro que has comido?
¿Has copiado alguna vez en un examen? ¿Cómo?
¿Cuál es tu costumbre más guarra?
¿Qué secreto de cuando eras pequeño no saben tus padres?
¿A quién de aquí le pedirías dinero?
¿Qué foto borrarías de internet?
¿Cuál es el mejor consejo que te han dado?
¿Qué trabajo no harías nunca?
¿De qué te arrepientes este año?
¿Quién de aquí te cayó mal al principio?
¿Qué excusa usas más a menudo?
¿Qué te gustaría hacer antes de morir?
¿Qué es lo más infantil que sigues haciendo?
¿Cuál es el sueño más raro que recuerdas?`.split('\n');
const RETOS = `Habla con acento de otro sitio hasta tu próximo turno
Imita a alguien de aquí hasta que acierten quién es
Canta el estribillo de tu canción favorita
Haz diez sentadillas mientras cuentas en voz alta
Baila sin música durante treinta segundos
Di un trabalenguas tres veces seguidas
Aguanta un minuto sin reírte mientras los demás lo intentan
Habla un minuto sobre los calcetines sin parar
Cuenta un chiste. Si nadie se ríe, cuenta otro
Haz de estatua hasta tu próximo turno
Di algo bonito de cada persona
Anda como un cangrejo por la habitación
Haz tu mejor imitación de un animal
Deja que te peinen como quieran
Presenta el tiempo como en la tele
Habla solo con preguntas hasta tu próximo turno
Vende el objeto que tengas más cerca como en un anuncio
Di el abecedario al revés hasta donde llegues
Haz equilibrio a la pata coja un minuto
Ponte una prenda del revés hasta el final
Cuenta una anécdota cantando
Haz de camarero y sirve a todos algo de beber
Escribe tu nombre en el aire con la cadera
Haz una mueca y que los demás le pongan título
Di cinco países con la misma letra en diez segundos
Haz un anuncio de colonia muy intenso
Choca la mano con todos de una forma distinta
Narra lo que hace otra persona como en un documental
Haz un avión de papel y que vuele tres metros
Mantén la mirada a alguien treinta segundos sin hablar`.split('\n');
/** Gira o da la vuelta a una flota según «giro» (0 a 7): de cada una salen ocho. */
const GIRA = (f) => {
  const x = '(resto(giro, 2) == 1 ? 7 - resto(fila, 8) : resto(fila, 8))';
  const y = '(resto(suelo(giro / 2), 2) == 1 ? 7 - suelo(fila / 8) : suelo(fila / 8))';
  return `mapa(${f}, mapa(fila, giro >= 4 ? ${x} * 8 + ${y} : ${y} * 8 + ${x}))`;
};

// ---------- bingo: qué huecos llevan número en el cartón (3 filas de 9, cinco números por fila, ninguna columna vacía) ----------
const CARTONES = (() => {
  const r = azarFijo(90);
  const linea = () => { const s = Array(9).fill(0); while (s.reduce((a, b) => a + b, 0) < 5) s[Math.floor(r() * 9)] = 1; return s; };
  const out = [];
  while (out.length < 24) {
    const t = [linea(), linea(), linea()];
    if (t[0].every((_, c) => { const n = t[0][c] + t[1][c] + t[2][c]; return n > 0 && n < 3; })) out.push(t.flat().join(''));
  }
  return out;
})();
/** El nombre de una carta española a partir de su número (0 a 39). */
const NAIPE = "{['1', '2', '3', '4', '5', '6', '7', 'Sota', 'Caballo', 'Rey'][resto(fila, 10)]} de {['oros', 'copas', 'espadas', 'bastos'][suelo(fila / 10)]}";
/** Para comparar respuestas: sin tildes, mayúsculas ni espacios de más. */
const LLANO = (x) => ['áa', 'ée', 'íi', 'óo', 'úu', 'üu'].reduce((f, [a, b]) => `sustituye(${f}, '${a}', '${b}')`, `minusculas(recorta(${x}))`);
// ---------- roscos: letra|palabra|definición|c si solo la contiene ----------
const ROSCOS = [`A|Abeja|Insecto que hace miel
B|Brújula|Instrumento con una aguja que señala el norte
C|Cebra|Animal parecido al caballo, con rayas blancas y negras
D|Desayuno|Primera comida del día
E|Espejo|Superficie de cristal en la que te ves
F|Farmacia|Tienda donde se compran las medicinas
G|Guitarra|Instrumento de seis cuerdas, típico del flamenco
H|Hormiga|Insecto pequeño que vive en hormigueros
I|Iglú|Casa hecha con bloques de hielo
J|Jirafa|Animal con el cuello más largo
L|Limón|Fruta amarilla y muy ácida
M|Martillo|Herramienta para clavar clavos
N|Navidad|Fiesta que se celebra el 25 de diciembre
Ñ|Araña|Animal de ocho patas que teje telas|c
O|Otoño|Estación en la que se caen las hojas
P|Paraguas|Objeto para no mojarse cuando llueve
Q|Queso|Alimento que se hace con leche cuajada
R|Reloj|Aparato que marca la hora
S|Semáforo|Señal con luces roja, ámbar y verde
T|Tortuga|Reptil lento, con caparazón
U|Uva|Fruta con la que se hace el vino
V|Volcán|Montaña que echa lava
X|Taxi|Coche con conductor que te lleva y cobra por el viaje|c
Y|Yogur|Postre de leche fermentada que se vende en vasitos
Z|Zapato|Lo que se pone en el pie, encima del calcetín`, `A|Aceite|Líquido que se saca de las aceitunas
B|Bufanda|Prenda de lana que abriga el cuello
C|Camello|Animal del desierto con dos jorobas
D|Delfín|Mamífero marino muy listo que salta fuera del agua
E|Escalera|Serie de peldaños para subir y bajar
F|Fuego|Lo que apagan los bomberos
G|Gazpacho|Sopa fría de tomate, típica de Andalucía
H|Hospital|Edificio donde se cura a los enfermos
I|Isla|Trozo de tierra rodeado de agua por todas partes
J|Jabón|Lo que usas con agua para lavarte las manos
L|Lunes|Primer día de la semana
M|Mariposa|Insecto de alas de colores que antes fue oruga
N|Nevera|Electrodoméstico que mantiene fríos los alimentos
Ñ|Montaña|Elevación grande del terreno|c
O|Oveja|Animal del que se saca la lana
P|Pirámide|Construcción en la que enterraban a los faraones
Q|Quijote|Apellido del hidalgo que luchó contra los molinos
R|Rey|En el ajedrez, la pieza a la que se da jaque mate
S|Sacacorchos|Utensilio para abrir botellas de vino
T|Tijeras|Instrumento con dos hojas que sirve para cortar papel
U|Uña|Parte dura que crece en la punta de los dedos
V|Verano|Estación más calurosa del año
X|Boxeo|Deporte en el que se pelea con guantes en un ring|c
Y|Yate|Barco de recreo, a menudo de lujo
Z|Zanahoria|Hortaliza naranja que gusta a los conejos`, `A|Ajedrez|Juego de tablero con alfiles, torres y peones
B|Bombilla|Objeto de cristal que da luz
C|Cactus|Planta con pinchos que aguanta casi sin agua
D|Dentista|Profesional que cuida los dientes
E|Eclipse|Fenómeno en el que la Luna tapa al Sol
F|Fantasma|Aparición que se dibuja con una sábana blanca
G|Girasol|Flor grande y amarilla de la que salen las pipas
H|Huevo|Lo que ponen las gallinas
I|Invierno|Estación más fría del año
J|Jamón|Pata curada del cerdo
L|Lágrima|Gota que sale de los ojos al llorar
M|Maleta|Bolsa rígida en la que se lleva la ropa de viaje
N|Nube|Masa blanca o gris del cielo de la que cae la lluvia
Ñ|Piña|Fruta tropical con corona de hojas verdes|c
O|Océano|El Atlántico o el Pacífico, por ejemplo
P|Pingüino|Ave que no vuela y vive en la Antártida
Q|Quince|Número que va después del catorce
R|Rana|Animal verde que salta y croa
S|Siesta|Rato que se duerme después de comer
T|Tenedor|Cubierto con púas para pinchar la comida
U|Universidad|Lugar donde se estudia una carrera
V|Vela|Cilindro de cera con mecha que se enciende
X|Saxofón|Instrumento de viento metálico, muy usado en el jazz|c
Y|Yema|Parte amarilla del huevo
Z|Zorro|Animal astuto, de cola larga y pelo rojizo`].map((t) => t.split('\n'));

export default [
  {
    id: 'tres_en_raya',
    pide: ['Jugamos al tres en raya', 'Echa una partida conmigo al tres en raya', 'Tres en raya para dos, Ana y Luis', 'El juego de las equis y los círculos', 'Quiero jugar contra ti a algo rápido con un tablero de nueve casillas', 'Tic tac toe', 'Tres en línea con marcador de partidas'],
    para: 'Tres en raya contra el ente o entre dos personas, con marcador de partidas.',
    ajusta: { contra_ente: 'true si juega contra ti; false si juegan dos personas', uno: 'quien empieza, con X', dos: 'el otro, con O (si son dos personas)', nivel: '«Fácil» o «Difícil»' },
    invento: enRaya({
      nombre: 'Tres en raya', icono: '⭕', resumen: 'Contra el ente o entre dos', casillas: 9, columnas: 3, lineas: LINEAS3, tonos: ['verde', 'coral'], pinta: '{fila}',
      libres: "filtra(rango(0, 8), tablero[fila] == '')",
      // gana si puede; si no, tapa; si no, la casilla con más líneas vivas (y un lado contra las dos esquinas opuestas)
      jugada: "el_mayor(libres, suma(filtra(lineas, contiene(fila, fuera)), cuenta(fila, tablero[fila] == 'O') == 2 ? 1000 : cuenta(fila, tablero[fila] == 'X') == 2 ? 100 : cuenta(fila, tablero[fila] == '') == 3 ? 2 : cuenta(fila, tablero[fila] == '') == 2 ? 4 : 0) + (cuenta(libres) == 6 y resto(fila, 2) == 1 y tablero[4] == 'O' y ((tablero[0] == 'X' y tablero[8] == 'X') o (tablero[2] == 'X' y tablero[6] == 'X')) ? 50 : 0))",
      coloca: [{ si: "tablero[indice] == ''", haz: [{ pon: 'tablero', fila: 'indice', valor: 'turno' }, { suena: 'toque' }, { haz: 'tras_jugar' }, { haz: 'juega_ente' }] }],
      como_se_usa: 'Tú llevas las equis. Toca una casilla para empezar.',
    }),
    pruebas: [
      // dos personas: X gana la fila de arriba
      { con: { contra_ente: false, uno: 'Ana', dos: 'Luis' }, lee: ['Juega Ana', 'Ana', 'Luis'], pasos: [{ casilla: 0 }, { lee: ['Juega Luis', 'X · ·'] }, { casilla: 3 }, { casilla: 1 }, { casilla: 4 }, { casilla: 2 }, { lee: ['¡Gana Ana!', 'Ana: 1', 'Luis: 0', { efecto: 'celebra' }] }, { pulsa: 'Otra partida' }, { lee: ['Juega Luis', '· · · · · · · · ·', 'Ana: 1'] }] },
      // empate: X O X / X O O / O X X
      { con: { contra_ente: false }, pasos: [0, 1, 2, 4, 3, 5, 7, 6, 8].map((i) => ({ casilla: i })).concat([{ lee: ['Empate', 'Empates: 1', { no: '¡Gana' }] }, { pulsa: 'Empezar de cero' }, { lee: ['Empates: 0'] }]) },
      // contra el ente: esquina → centro; dos esquinas opuestas → un lado; tapa y remata
      { lee: ['Te toca'], pasos: [{ casilla: 0 }, { lee: ['X · · · O · · · ·', 'Te toca'] }, { casilla: 1 }, { lee: ['X X O · O · · · ·'] }, { casilla: 8 }, { lee: ['X X O · O · O · X', '¡Gana el ente!', 'El ente: 1'] }, { pulsa: 'Otra partida' }, { lee: ['· · · · O · · · ·', 'Te toca'] }] },
    ],
  },
  {
    id: 'cuatro_en_raya',
    pide: ['Jugamos al cuatro en raya', 'Conecta cuatro contra ti', 'Cuatro en línea para dos jugadores', 'El juego de meter fichas por columnas', 'Una partida de conecta 4 entre Ana y Luis', 'Reto al ente al cuatro en raya'],
    para: 'Cuatro en raya: las fichas caen por columnas, contra el ente o entre dos personas.',
    ajusta: { contra_ente: 'true si juega contra ti; false si juegan dos personas', uno: 'quien empieza', dos: 'el otro (si son dos personas)', nivel: '«Fácil» o «Difícil»' },
    invento: enRaya({
      nombre: 'Cuatro en raya', icono: '🟡', resumen: 'Fichas que caen, contra el ente o entre dos', casillas: 42, columnas: 7, lineas: LINEAS4, tonos: ['amarillo', 'coral'], pinta: "{no vacio(linea) y contiene(linea, indice) ? '★' : ''}",
      // dónde caería la ficha en cada columna que tiene sitio
      libres: "mapa(filtra(rango(0, 6), tablero[fila] == ''), max(filtra(rango(0, 5), tablero[fila * 7 + fuera] == '')) * 7 + fila)",
      jugada: "el_mayor(libres, suma(filtra(lineas, contiene(fila, fuera)), cuenta(fila, tablero[fila] == 'O') == 3 ? 100000 : cuenta(fila, tablero[fila] == 'X') == 3 ? 9000 : cuenta(fila, tablero[fila] == 'X') == 0 ? [1, 8, 60][cuenta(fila, tablero[fila] == 'O')] : cuenta(fila, tablero[fila] == 'O') == 0 ? [0, 6, 50][cuenta(fila, tablero[fila] == 'X')] : 0) + 3 - abs(resto(fila, 7) - 3) - (fila >= 7 y alguna(lineas, contiene(fila, fuera - 7) y cuenta(fila, tablero[fila] == 'X') == 3) ? 4000 : 0) - (fila >= 7 y alguna(lineas, contiene(fila, fuera - 7) y cuenta(fila, tablero[fila] == 'O') == 3) ? 40 : 0))",
      coloca: [{ si: "tablero[resto(indice, 7)] == ''", haz: [{ pon: 'tablero', fila: "busca(libres, resto(fila, 7) == resto(fuera.indice, 7))", valor: 'turno' }, { suena: 'toque' }, { haz: 'tras_jugar' }, { haz: 'juega_ente' }] }],
      como_se_usa: 'Toca una columna y la ficha cae hasta abajo.',
    }),
    pruebas: [
      { con: { contra_ente: false, uno: 'Ana', dos: 'Luis' }, lee: ['Juega Ana'], pasos: [0, 1, 0, 1, 0, 1].map((i) => ({ casilla: i })).concat([{ lee: ['Juega Ana', { no: '★' }] }, { casilla: 35 }, { lee: ['¡Gana Ana!', '★', 'Ana: 1', { efecto: 'celebra' }] }, { pulsa: 'Otra partida' }, { lee: ['Juega Luis', { no: '★' }] }]) },
      // diagonal: 1ª col altura 1, 2ª 2, 3ª 3, 4ª 4, todas rematadas por Ana
      { con: { contra_ente: false, uno: 'Ana', dos: 'Luis' }, pasos: [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3].map((i) => ({ casilla: i })).concat([{ lee: ['¡Gana Ana!'] }]) },
      // el ente tapa: tres seguidas mías en la 1ª columna y la cuarta es suya
      { pasos: [{ casilla: 0 }, { casilla: 0 }, { casilla: 0 }, { lee: ['Te toca', { no: '¡Has ganado' }] }, { casilla: 0 }, { lee: [{ no: '¡Has ganado' }] }] },
    ],
  },
  {
    id: 'un_dado',
    pide: ['Tira un dado', 'Lanza el dado', 'Necesito un dado para el parchís, que lo hemos perdido', 'Un número del uno al seis', 'Dado de veinte caras para rol', 'Saca un dado de doce caras'],
    para: 'Un solo dado, de 6 caras o de rol. Para tirar varios a la vez, los dados y cubilete. Con turnos de parchís, el del parchís.',
    ajusta: { caras: 'cuántas caras: 6, 4, 8, 10, 12 o 20' },
    invento: {
      nombre: 'Dado', icono: '🎲', resumen: 'Tira un dado',
      datos: { caras: 6, sale: 6, tiradas: [] },
      acciones: { tirar: [{ pon: 'sale', valor: 'azar(1, caras)' }, { anade: 'tiradas', valor: 'sale', al_principio: true }, { si: 'cuenta(tiradas) > 60', haz: [{ quita: 'tiradas', fila: '-1' }] }, { suena: 'toque' }, { vibra: true }], olvidar: [{ vacia: 'tiradas' }] },
      cuerpo: { forma: 'dado', valor: 'sale' },
      pantalla: [
        boton('Tirar', 'tirar', { estilo: 'grande' }),
        texto("Han salido: {junta(primeros(tiradas, 12), '  ')}", { si: 'cuenta(tiradas) > 1' }),
        { tipo: 'opciones', dato: 'caras', etiqueta: 'Caras', opciones: [4, 6, 8, 10, 12, 20], al_cambiar: [{ pon: 'sale', valor: 'caras' }, { vacia: 'tiradas' }] },
      ],
      como_se_usa: 'Toca tirar, o dime «tira».',
    },
    pruebas: [{ pasos: [{ pulsa: 'Tirar' }, { lee: ['1|2|3|4|5|6', { efecto: 'suena' }] }, { pulsa: 'Tirar' }, { lee: ['Han salido:'] }, { pon: 'Caras', valor: 20 }, { lee: [{ no: 'Han salido' }, '«20»'] }] }, { con: { caras: 20 }, lee: ['«20»'], pasos: [{ pulsa: 'Tirar' }] }],
  },
  {
    id: 'dados_cubilete',
    pide: ['Tira cinco dados', 'Dos dados y súmalos', 'Dados para jugar a la generala', 'Un cubilete con dados, que pueda guardar los que quiera', 'Lanzar tres dados a la vez', 'Dados para el Yahtzee', 'Los dados del Monopoly'],
    para: 'Varios dados a la vez, con su suma. Se tocan los que se guardan y se vuelven a tirar los demás.',
    ajusta: { cuantos: 'cuántos dados' },
    invento: {
      nombre: 'Cubilete', icono: '🎲', resumen: 'Varios dados, con su suma y para guardar los que quieras',
      datos: { cuantos: 5, dados: [], tirada: 0 },
      calculos: { total: 'suma(dados, n)', sueltos: 'cuenta(dados, no guardado)' },
      acciones: {
        tirar: [
          { si: 'cuenta(dados) != cuantos', haz: [{ vacia: 'dados' }, { vacia: 'tirada' }, { cada: 'rango(1, cuantos)', haz: [{ anade: 'dados', fila: { n: '1', guardado: 'falso' } }] }] },
          { si: 'sueltos > 0', haz: [{ cada: 'dados', haz: [{ si: 'no guardado', haz: [{ pon: 'dados', fila: 'indice', campo: 'n', valor: 'azar(1, 6)' }] }] }, suma('tirada'), { suena: 'toque' }, { vibra: true }] },
        ],
        guardar_o_soltar: [{ si: 'no vacio(fila)', haz: [{ pon: 'dados', fila: 'fila', campo: 'guardado', valor: 'no guardado' }] }],
        soltar_todos: [{ cada: 'dados', haz: [{ pon: 'dados', fila: 'indice', campo: 'guardado', valor: 'falso' }] }, { vacia: 'tirada' }],
      },
      cuerpo: { forma: 'texto', texto: "{cuenta(dados) > 0 ? total : '¿?'}" },
      pantalla: [
        { tipo: 'rejilla', de: 'dados', columnas: 'cuantos <= 4 ? max(cuantos, 2) : cuantos <= 6 ? 3 : 4', texto: "{['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'][n - 1]}", tono: "guardado ? 'luz' : 'normal'", toca: 'guardar_o_soltar', si: 'cuenta(dados) > 0' },
        nota("{sueltos == 0 ? 'Los tienes todos guardados' : 'Tirada ' + tirada + '. Toca los dados que quieras guardar'}", { si: 'tirada > 0' }),
        boton("{tirada == 0 ? 'Tirar ' + cuantos + ' dados' : sueltos == cuantos ? 'Tirar otra vez' : 'Tirar los otros ' + sueltos}", 'tirar', { estilo: 'grande', activo: 'cuenta(dados) != cuantos o sueltos > 0' }),
        boton('Empezar turno nuevo', 'soltar_todos', { si: 'tirada > 0' }),
        contador('cuantos', 'Dados', 1, 12, 1, { al_cambiar: [{ vacia: 'dados' }, { vacia: 'tirada' }] }),
      ],
      como_se_usa: 'Toca tirar. Los dados que toques se quedan guardados para la siguiente.',
    },
    pruebas: [
      { con: { cuantos: 2 }, lee: ['¿?', 'Tirar 2 dados'], pasos: [{ pulsa: 'Tirar 2 dados' }, { lee: ['Tirada 1', 'Tirar otra vez', { no: '¿?' }] }, { casilla: 0 }, { lee: ['Tirar los otros 1'] }, { pulsa: 'Tirar los otros 1' }, { lee: ['Tirada 2'] }, { casilla: 1 }, { lee: ['Los tienes todos guardados'] }, { pulsa: 'Empezar turno nuevo' }, { lee: ['Tirar 2 dados'] }] },
    ],
  },
  {
    id: 'cara_o_cruz',
    pide: ['Cara o cruz', 'Lanza una moneda', 'Tira una moneda al aire', 'Echémoslo a cara o cruz: Ana cara y Luis cruz', 'Moneda al mejor de tres', 'Decide con una moneda quién saca'],
    para: 'Lanzar una moneda, una vez o al mejor de varias, diciendo quién es cara y quién cruz. Para elegir entre más de dos cosas, la ruleta.',
    ajusta: { cara: 'quién o qué es cara', cruz: 'quién o qué es cruz', gana_con: 'cuántas veces hay que ganar: 1, 2 (mejor de tres) o 3' },
    invento: {
      nombre: 'Cara o cruz', icono: '🪙', resumen: 'Una moneda al aire',
      datos: { cara: 'Cara', cruz: 'Cruz', gana_con: 1, sale: '', salen: [] },
      calculos: { caras: "cuenta(salen, fila == 'Cara')", cruces: "cuenta(salen, fila == 'Cruz')", gana: "caras >= gana_con ? cara : cruces >= gana_con ? cruz : ''" },
      acciones: {
        lanzar: [{ si: "gana != ''", haz: [{ vacia: 'salen' }] }, { pon: 'sale', valor: "elige(['Cara', 'Cruz'])" }, { anade: 'salen', valor: 'sale' }, { vibra: true }, { si: "gana != ''", haz: [{ suena: 'fanfarria' }, { di: "¡{sale}!{gana == sale ? '' : ' Gana ' + gana}" }], sino: [{ suena: 'toque' }] }],
        borrar: [{ vacia: 'sale' }, { vacia: 'salen' }],
      },
      cuerpo: { forma: 'texto', texto: "{sale == '' ? '¿?' : mayusculas(sale)}" },
      pantalla: [
        grande("{gana != '' ? '¡Gana ' + gana + '!' : gana_con > 1 y cuenta(salen) > 0 ? cara + ' ' + caras + ' - ' + cruces + ' ' + cruz : ''}", { tono: 'luz', si: "gana_con > 1 o cara != 'Cara' o cruz != 'Cruz'" }),
        boton("{sale == '' ? 'Lanzar' : 'Lanzar otra vez'}", 'lanzar', { estilo: 'grande' }),
        fila({ tipo: 'campo', dato: 'cara', etiqueta: 'Si sale cara' }, { tipo: 'campo', dato: 'cruz', etiqueta: 'Si sale cruz' }),
        { tipo: 'opciones', dato: 'gana_con', opciones: [{ texto: 'A una', valor: 1 }, { texto: 'Al mejor de 3', valor: 2 }, { texto: 'De 5', valor: 3 }], al_cambiar: 'borrar' },
      ],
      como_se_usa: 'Toca lanzar, o dime «lanza la moneda».',
    },
    pruebas: [
      { con: { cara: 'Ana', cruz: 'Luis' }, lee: ['¿?', 'Ana', 'Luis'], pasos: [{ pulsa: 'Lanzar' }, { lee: ['CARA|CRUZ', '¡Gana Ana!|¡Gana Luis!', { efecto: 'di' }] }] },
      { con: { cara: 'Ana', cruz: 'Luis', gana_con: 3 }, pasos: [{ pulsa: 'Lanzar' }, { lee: [{ no: '¡Gana' }, 'Ana 1 - 0 Luis|Ana 0 - 1 Luis'] }, { pulsa: 'Lanzar otra vez' }, { lee: [{ no: '¡Gana' }] }, ...veces(3, { pulsa: 'Lanzar otra vez' })] },
    ],
  },
  {
    id: 'ruleta_opciones',
    pide: ['Una ruleta para decidir', 'Elige al azar entre pizza, sushi y tacos', 'Quién friega hoy: Ana, Luis o Marta', 'Sortea a uno de nosotros', 'No sé qué peli ver, escoge tú entre estas', 'Saca un nombre al azar de la lista', 'Por qué orden salimos, sorteo de turnos', 'A quién le toca pagar'],
    para: 'Elige al azar una cosa o persona de una lista, y si se quiere va quitando las que salen para sacar un orden. Para hacer equipos, los equipos al azar.',
    ajusta: { opciones_: 'entre qué se elige: ["Pizza","Sushi"]', quitar_: 'true si la que sale ya no puede volver a salir (para un orden o varios premios)' },
    invento: {
      nombre: 'Ruleta', icono: '🎡', resumen: 'Elige al azar entre lo que quieras',
      datos: { opciones_: [], quitar_: false, sale: '', van: 0, vueltas: 0, salidas: [] },
      calculos: { quedan_: 'quitar_ ? filtra(opciones_, no contiene(salidas, fila)) : opciones_', girando: 'vueltas > 0', enseña: "girando ? quedan_[resto(van, max(cuenta(quedan_), 1))] : sale" },
      // va pasando por las opciones, cada vez más despacio, hasta la elegida
      cronos: { giro: { segundos: 'vueltas > 4 ? 0.12 : 0.55 - vueltas * 0.09', al_terminar: 'sigue' } },
      acciones: {
        girar: [{ si: 'cuenta(quedan_) > 0 y no girando', haz: [{ pon: 'van', valor: 'azar(0, cuenta(quedan_) - 1)' }, { pon: 'vueltas', valor: 'cuenta(quedan_) > 1 ? 12 : 1' }, { crono: 'giro', orden: 'reinicia' }, { crono: 'giro', orden: 'empieza' }] }],
        sigue: [{ si: 'vueltas > 0', haz: [
          { pon: 'vueltas', valor: 'vueltas - 1' }, { crono: 'giro', orden: 'reinicia' },
          { si: 'vueltas > 0', haz: [suma('van'), { suena: 'tic' }, { crono: 'giro', orden: 'empieza' }], sino: [{ pon: 'sale', valor: 'quedan_[resto(van, max(cuenta(quedan_), 1))]' }, { anade: 'salidas', valor: 'sale' }, { celebra: true }, { suena: 'fanfarria' }, { di: '¡{sale}!' }] },
        ] }],
        empezar_otra_vez: [...cero('salidas', 'sale', 'vueltas'), { crono: 'giro', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'emoji', emoji: '🎡' },
      pantalla: [
        grande("{cuenta(opciones_) == 0 ? 'Añade opciones, o dímelas' : enseña == '' ? '¿Qué saldrá?' : girando ? enseña : '¡' + enseña + '!'}", { tono: "girando ? 'normal' : 'luz'" }),
        { tipo: 'rejilla', de: 'opciones_', columnas: '2', tono: "enseña != '' y fila == enseña ? 'luz' : quitar_ y contiene(salidas, fila) ? 'suave' : 'normal'", si: 'cuenta(opciones_) > 0' },
        boton("{cuenta(quedan_) == 0 y cuenta(opciones_) > 0 ? 'Ya han salido todas' : 'Girar'}", 'girar', { estilo: 'principal', activo: 'cuenta(quedan_) > 0 y no girando' }),
        texto("Orden: {junta(salidas, ', ')}", { si: 'quitar_ y cuenta(salidas) > 0' }),
        boton('Volver a meterlas todas', 'empezar_otra_vez', { si: 'quitar_ y cuenta(salidas) > 0' }),
        { tipo: 'interruptor', dato: 'quitar_', etiqueta: 'Quitar la que vaya saliendo', al_cambiar: 'empezar_otra_vez' },
        { tipo: 'formulario', campos: [{ id: 'nueva', etiqueta: 'Otra opción' }], boton: 'Añadir', al_enviar: [{ anade: 'opciones_', valor: 'nueva' }] },
        { tipo: 'grupo', titulo: 'Quitar opciones', si: 'cuenta(opciones_) > 0', piezas: [{ tipo: 'lista', de: 'opciones_', texto: '{fila}', al_quitar: [{ quita: 'opciones_', fila: 'indice' }, { haz: 'empezar_otra_vez' }] }] },
      ],
      como_se_usa: 'Dime las opciones y toca girar.',
    },
    pruebas: [
      { con: { opciones_: ['Pizza', 'Sushi'] }, lee: ['Pizza', 'Sushi', '¿Qué saldrá?'], pasos: [{ pulsa: 'Girar' }, { espera: 10 }, { lee: ['¡Pizza!|¡Sushi!', { efecto: 'celebra' }] }] },
      { con: { opciones_: ['Ana', 'Luis'], quitar_: true }, pasos: [{ pulsa: 'Girar' }, { espera: 10 }, { pulsa: 'Girar' }, { espera: 10 }, { lee: ['Orden: Ana, Luis|Orden: Luis, Ana', 'Ya han salido todas'] }, { pulsa: 'Volver a meterlas todas' }, { lee: ['¿Qué saldrá?'] }] },
    ],
  },
  {
    id: 'piedra_papel_tijera',
    pide: ['Piedra, papel o tijera', 'Juega conmigo a piedra papel tijera', 'Echamos un piedra papel tijeras al mejor de cinco', 'Pares o nones no, mejor piedra papel tijera', 'Reto contra el móvil a tijeras papel o piedra', 'Un, dos, tres, ¡piedra!'],
    para: 'Piedra, papel o tijera contra el ente, hasta ganar tres, cinco o las que se quiera.',
    ajusta: { meta: 'a cuántas victorias se juega: 1, 2 (mejor de 3), 3 (mejor de 5), 5' },
    invento: {
      nombre: 'Piedra, papel o tijera', icono: '✌️', resumen: 'Contra el ente',
      datos: { meta: 3, tu: '', ente: '', tuyas: 0, suyas: 0 },
      calculos: { fin: 'tuyas >= meta o suyas >= meta', res: "tu == '' ? '' : tu == ente ? 'Empate' : contiene(['✊✌️', '✌️✋', '✋✊'], tu + ente) ? 'Ganas tú' : 'Gano yo'" },
      acciones: {
        sacar: [{ si: 'no vacio(fila)', haz: [
          { si: 'fin', haz: 'otra_partida' }, { pon: 'tu', valor: 'fila' }, { pon: 'ente', valor: "elige(['✊', '✋', '✌️'])" }, { vibra: true },
          { si: "res == 'Ganas tú'", haz: [suma('tuyas'), { suena: 'bien' }] }, { si: "res == 'Gano yo'", haz: [suma('suyas'), { suena: 'mal' }] },
          { si: 'tuyas >= meta', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Me has ganado!' }] }, { si: 'suyas >= meta', haz: [{ di: '¡Gano yo!' }] },
        ] }],
        otra_partida: cero('tu', 'ente', 'tuyas', 'suyas'),
      },
      cuerpo: { forma: 'emoji', emoji: "{ente == '' ? '🤔' : ente}" },
      pantalla: [
        grande("{fin ? (tuyas > suyas ? '¡Has ganado la partida!' : 'He ganado la partida') : res == '' ? '¿Qué sacas?' : tu + ' contra ' + ente + ': ' + minusculas(res)}", { tono: "res == 'Ganas tú' ? 'verde' : res == 'Gano yo' ? 'coral' : 'luz'" }),
        { tipo: 'rejilla', de: "['✊', '✋', '✌️']", columnas: 3, toca: 'sacar', activo: 'no fin' },
        boton('Otra partida', 'otra_partida', { estilo: 'principal', si: 'fin' }),
        fila(cifra('Tú', 'tuyas', { tono: 'verde' }), cifra('El ente', 'suyas', { tono: 'coral' })),
        contador('meta', 'Gana quien llegue a', 1, 20),
      ],
      como_se_usa: 'Toca piedra, papel o tijera. Yo saco a la vez.',
    },
    pruebas: [
      { con: { meta: 1 }, lee: ['¿Qué sacas?', 'Tú: 0'], pasos: [...veces(1, { casilla: 0 }), { lee: ['empate|Has ganado la partida|He ganado la partida'] }, { pon: 'Gana quien llegue a', valor: 20 }, { casilla: 1 }, { lee: ['empate|ganas tú|gano yo'] }] },
    ],
  },
  {
    id: 'adivina_numero',
    pide: ['Adivina el número', 'Piensa un número del uno al cien y yo lo acierto', 'Juego de mayor o menor', 'Más alto, más bajo', 'He de adivinar un número con pistas', 'Juguemos a acertar el número secreto en siete intentos'],
    para: 'El ente piensa un número y hay que acertarlo con pistas de más alto o más bajo.',
    ajusta: { hasta: 'el número más alto posible: 100', intentos: 'intentos como mucho; 0 sin límite' },
    invento: {
      nombre: 'Adivina el número', icono: '🔢', resumen: 'He pensado un número: acierta cuál es',
      datos: { hasta: 100, intentos: 0, secreto: 0, dichos: [], record: 0 },
      calculos: {
        ultimo: 'dichos[-1]', acierto: 'cuenta(dichos) > 0 y ultimo == secreto', sin_mas: 'no acierto y intentos > 0 y cuenta(dichos) >= intentos', fin: 'acierto o sin_mas',
        bajo: 'max(une(filtra(dichos, fila < secreto), [0])) + 1', alto: 'min(une(filtra(dichos, fila > secreto), [hasta + 1])) - 1',
      },
      acciones: {
        probar: [
          { si: 'fin', haz: 'otro_numero' }, { si: 'secreto == 0', haz: [{ pon: 'secreto', valor: 'azar(1, hasta)' }] },
          { anade: 'dichos', valor: 'redondea(numero_)' },
          { si: 'acierto', haz: [{ si: 'record == 0 o cuenta(dichos) < record', haz: [{ pon: 'record', valor: 'cuenta(dichos)' }] }, { celebra: true }, { suena: 'fanfarria' }, { di: '¡Sí! Era el {secreto}' }], sino: [{ si: 'sin_mas', haz: [{ suena: 'mal' }, { di: 'Se acabó. Era el {secreto}' }], sino: [{ suena: 'toque' }, { di: "{ultimo < secreto ? 'Más alto' : 'Más bajo'}" }] }] },
        ],
        otro_numero: [{ vacia: 'dichos' }, { pon: 'secreto', valor: 'azar(1, hasta)' }],
      },
      cuerpo: { forma: 'texto', texto: "{fin ? secreto : cuenta(dichos) == 0 ? '¿?' : ultimo < secreto ? '↑' : '↓'}" },
      pantalla: [
        grande("{acierto ? '¡Acertado en ' + cuenta(dichos) + (cuenta(dichos) == 1 ? ' intento!' : ' intentos!') : sin_mas ? 'Era el ' + secreto : cuenta(dichos) == 0 ? 'Entre 1 y ' + hasta : ultimo < secreto ? 'Más alto que ' + ultimo : 'Más bajo que ' + ultimo}", { tono: "sin_mas ? 'coral' : 'luz'" }),
        texto('Está entre {bajo} y {alto}', { si: 'cuenta(dichos) > 0 y not fin'.replace('not', 'no') }),
        { tipo: 'formulario', si: 'no fin', campos: [{ id: 'numero_', etiqueta: 'Tu número', tipo: 'numero' }], boton: 'Probar', al_enviar: 'probar' },
        boton('Otro número', 'otro_numero', { estilo: 'principal', si: 'fin' }),
        nota("{intentos > 0 ? 'Intento ' + min(cuenta(dichos) + 1, intentos) + ' de ' + intentos + '. ' : ''}Has dicho: {cuenta(dichos) > 0 ? junta(dichos) : 'nada todavía'}"),
        texto("Tu récord: {record} {record == 1 ? 'intento' : 'intentos'}", { si: 'record > 0' }),
        { tipo: 'opciones', dato: 'hasta', etiqueta: 'Hasta', opciones: [10, 50, 100, 1000], al_cambiar: [{ haz: 'otro_numero' }, { vacia: 'record' }] },
        contador('intentos', 'Intentos (0, sin límite)', 0, 30),
      ],
      como_se_usa: 'Ya he pensado el número. Dime uno y te digo si es más alto o más bajo.',
    },
    pruebas: [
      { con: { hasta: 10, intentos: 2 }, lee: ['Entre 1 y 10', 'Intento 1 de 2'], pasos: [{ envia: 'Probar', valores: { numero_: 0 } }, { lee: ['Más alto que 0', 'Está entre 1 y 10', 'Intento 2 de 2'] }, { envia: 'Probar', valores: { numero_: 11 } }, { lee: ['Era el', { no: 'Más bajo' }] }, { pulsa: 'Otro número' }, { lee: ['Entre 1 y 10', 'nada todavía'] }] },
      { con: { hasta: 10 }, pasos: [...[1, 2, 3, 4, 5].map((n) => ({ envia: 'Probar', valores: { numero_: n } })).slice(0, 1), { lee: ['Está entre 2 y 10|¡Acertado en 1 intento!'] }] },
    ],
  },
  {
    id: 'ahorcado',
    pide: ['Jugamos al ahorcado', 'El ahorcado con palabras de animales', 'Adivinar una palabra letra a letra', 'Pon una palabra secreta para que la adivinen los niños', 'Un ahorcado de países', 'Quiero adivinar palabras antes de quedarme sin vidas'],
    para: 'Ahorcado: el ente pone la palabra (animales, comida, países, oficios…) o la escribe una persona para que la adivine otra.',
    ajusta: { tema: '«Animales», «Comida», «Países», «Oficios», «Casa» o «Todo»', vidas: 'cuántos fallos se permiten (6)' },
    invento: {
      nombre: 'Ahorcado', icono: '🔤', resumen: 'Adivina la palabra letra a letra',
      datos: {
        tema: 'Todo', vidas: 6, palabra: '', de_quien: '', usadas: [], ganadas: 0, perdidas: 0, salidas: [],
        banco: Object.entries({
          Animales: 'ELEFANTE JIRAFA COCODRILO MURCIELAGO ARDILLA TIBURON PINGUINO CANGURO TORTUGA MARIPOSA RINOCERONTE CAMALEON GOLONDRINA ERIZO LAGARTIJA PULPO GORILA HIPOPOTAMO CIGÜEÑA AVESTRUZ',
          Comida: 'TORTILLA PAELLA GAZPACHO CROQUETA LENTEJAS CHOCOLATE ALBONDIGA BERENJENA ZANAHORIA MAGDALENA CHURROS CALABACIN ALCACHOFA MELOCOTON GARBANZOS EMPANADA MAYONESA MANTEQUILLA FRAMBUESA PIÑA',
          Países: 'PORTUGAL ARGENTINA NORUEGA MARRUECOS AUSTRALIA COLOMBIA FINLANDIA TAILANDIA MEXICO ISLANDIA EGIPTO DINAMARCA VENEZUELA INDONESIA GRECIA ESPAÑA URUGUAY VIETNAM KENIA BULGARIA',
          Oficios: 'BOMBERO CARPINTERO ENFERMERA PANADERO ARQUITECTO PELUQUERO ASTRONAUTA FONTANERO VETERINARIA PERIODISTA JARDINERO COCINERA ELECTRICISTA ABOGADA PESCADOR FARMACEUTICA CARTERO ZAPATERO',
          Casa: 'LAVADORA ALFOMBRA NEVERA ESCALERA CUCHARA ALMOHADA ESPEJO PARAGUAS VENTILADOR LAMPARA TENEDOR PERSIANA BAÑERA MARTILLO TELEVISOR CORTINA ESTANTERIA MICROONDAS SACACORCHOS',
        }).map(([tema_, t]) => ({ tema_, palabras: t.replace('CIGÜEÑA', 'CIGUEÑA').split(' ') })),
      },
      calculos: {
        // hasta que se dice la primera letra, la palabra sale del reloj: así se puede jugar nada más abrirla
        mazo_: "tema == 'Todo' ? une(banco[0].palabras, banco[1].palabras, banco[2].palabras, banco[3].palabras, banco[4].palabras) : busca(banco, tema_ == tema).palabras",
        secreta: "palabra != '' ? palabra : mazo_[resto(minutos_entre('00:00', hora()) * 7 + dia_mes(hoy()) * 31, cuenta(mazo_))]",
        letras: "parte(secreta, '')", fallos: 'cuenta(usadas, no contiene(letras, fila))', quedan_: 'max(vidas - fallos, 0)',
        ganado: "todas(letras, fila == ' ' o contiene(usadas, fila))", perdido: 'no ganado y fallos >= vidas', fin: 'ganado o perdido',
      },
      acciones: {
        decir_letra: [{ si: 'no fin y no vacio(fila) y no contiene(usadas, fila)', haz: [
          { si: "palabra == ''", haz: [{ pon: 'palabra', valor: 'secreta' }] }, { anade: 'usadas', valor: 'fila' },
          { si: 'ganado', haz: [suma('ganadas'), { celebra: true }, { suena: 'fanfarria' }, { di: '¡Muy bien! Era {minusculas(palabra)}' }], sino: [{ si: 'perdido', haz: [suma('perdidas'), { suena: 'mal' }, { di: 'Era {minusculas(palabra)}' }], sino: [{ si: 'contiene(letras, fila)', haz: [{ suena: 'bien' }], sino: [{ suena: 'mal' }, { vibra: true }] }] }] },
        ] }],
        otra_palabra: [{ anade: 'salidas', valor: 'secreta' }, { si: 'todas(mazo_, contiene(salidas, fila))', haz: [{ vacia: 'salidas' }] }, { pon: 'palabra', valor: 'elige(filtra(mazo_, no contiene(salidas, fila)))' }, { vacia: 'usadas' }, { vacia: 'de_quien' }],
      },
      cuerpo: { forma: 'emoji', emoji: "{ganado ? '🥳' : perdido ? '💀' : quedan_ >= vidas ? '😀' : quedan_ > vidas * 0.6 ? '🙂' : quedan_ > vidas * 0.35 ? '😟' : quedan_ > 1 ? '😨' : '😱'}" },
      pantalla: [
        { tipo: 'rejilla', de: 'letras', columnas: 'limita(cuenta(letras), 5, 12)', texto: "{fila == ' ' ? '-' : contiene(usadas, fila) o fin ? fila : ''}", tono: "perdido y fila != ' ' y no contiene(usadas, fila) ? 'coral' : ganado ? 'verde' : 'normal'" },
        texto("{ganado ? '¡La has sacado!' : perdido ? 'Te has quedado sin vidas' : (quedan_ == 1 ? 'Te queda 1 vida' : 'Te quedan ' + quedan_ + ' vidas') + (de_quien == '' ? '' : ' · palabra puesta por ti')}", { tono: "ganado ? 'verde' : perdido o quedan_ == 1 ? 'coral' : 'luz'" }),
        { tipo: 'rejilla', de: "parte('ABCDEFGHIJKLMNÑOPQRSTUVWXYZ', '')", columnas: 7, tono: "not contiene(usadas, fila) ? 'normal' : contiene(letras, fila) ? 'verde' : 'coral'".replace('not', 'no'), activo: 'no fin y no contiene(usadas, fila)', toca: 'decir_letra', si: 'no fin' },
        boton('Otra palabra', 'otra_palabra', { estilo: 'principal', si: 'fin' }),
        fila(cifra('Acertadas', 'ganadas', { tono: 'verde' }), cifra('Falladas', 'perdidas', { tono: 'coral' })),
        { tipo: 'opciones', dato: 'tema', etiqueta: 'Palabras de', opciones: ['Todo', 'Animales', 'Comida', 'Países', 'Oficios', 'Casa'], al_cambiar: 'otra_palabra' },
        contador('vidas', 'Vidas', 3, 12),
        { tipo: 'formulario', campos: [{ id: 'propia', etiqueta: 'O pon tú la palabra, sin que la vean' }], boton: 'Usar esta', al_enviar: [{ pon: 'palabra', valor: "sustituye(sustituye(sustituye(sustituye(sustituye(sustituye(mayusculas(recorta(propia)), 'Á', 'A'), 'É', 'E'), 'Í', 'I'), 'Ó', 'O'), 'Ú', 'U'), 'Ü', 'U')" }, { vacia: 'usadas' }, { pon: 'de_quien', valor: "'propia'" }] },
      ],
      como_se_usa: 'Toca las letras. Si prefieres, escribe tú una palabra para que la adivine otro.',
    },
    pruebas: [
      { con: { vidas: 3 }, lee: ['Te quedan 3 vidas'], pasos: [{ envia: 'Usar esta', valores: { propia: 'camión' } }, { lee: ['· · · · · ·'] }, { toca: 'C', cual: 0 }, { toca: 'A' }, { lee: ['C A · · · ·', 'Te quedan 3 vidas'] }, { toca: 'Z' }, { toca: 'X' }, { lee: ['Te queda 1 vida'] }, { toca: 'M' }, { toca: 'I' }, { toca: 'O' }, { toca: 'N' }, { lee: ['C A M I O N', '¡La has sacado!', 'Acertadas: 1', { efecto: 'celebra' }] }, { pulsa: 'Otra palabra' }, { lee: ['Te quedan 3 vidas', { no: 'C A M I O N' }] }] },
      { con: { vidas: 3, tema: 'Animales' }, pasos: [{ envia: 'Usar esta', valores: { propia: 'piña' } }, { toca: 'N', cual: 0 }, { toca: 'B' }, { toca: 'C' }, { lee: ['Te has quedado sin vidas', 'P I Ñ A', 'Falladas: 1'] }] },
    ],
  },
  {
    id: 'hundir_la_flota',
    pide: ['Hundir la flota contra ti', 'Jugamos a los barquitos', 'Batalla naval contra el móvil', 'Agua, tocado y hundido', 'Quiero jugar a los barcos', 'Una partida de barcos con el tablero de cuadrículas'],
    para: 'Hundir la flota contra el ente en un tablero de 8 por 8: disparas, él dispara, y gana quien hunda los cinco barcos.',
    ajusta: { nivel: '«Fácil», «Normal» o «Difícil»' },
    invento: {
      nombre: 'Hundir la flota', icono: '🚢', resumen: 'Tus barcos contra los del ente',
      datos: { nivel: 'Normal', mia: FLOTAS[0], suya: [], tiros_mios: [], tiros_suyos: [], giro: 0, ganadas: 0, perdidas: 0, flotas: FLOTAS },
      calculos: {
        mis_celdas: 'une(mia[0], mia[1], mia[2], mia[3], mia[4])', sus_celdas: 'une(suya[0], suya[1], suya[2], suya[3], suya[4])',
        mios_vivos: 'filtra(mia, alguna(fila, no contiene(tiros_suyos, fila)))', suyos_vivos: 'filtra(suya, alguna(fila, no contiene(tiros_mios, fila)))',
        gano: 'cuenta(suya) > 0 y cuenta(suyos_vivos) == 0', pierdo: 'cuenta(mios_vivos) == 0', fin: 'gano o pierdo',
        heridos: 'filtra(une(mios_vivos[0], mios_vivos[1], mios_vivos[2], mios_vivos[3], mios_vivos[4]), contiene(tiros_suyos, fila))',
        hundidos: 'filtra(mis_celdas, contiene(tiros_suyos, fila) y no contiene(heridos, fila))',
        quedan_: 'filtra(rango(0, 63), no contiene(tiros_suyos, fila))',
        // busca salteado y sin gastar tiros pegados a lo ya hundido, porque los barcos no se tocan
        caza: "filtra(quedan_, resto(resto(fila, 8) + suelo(fila / 8), 2) == 0 y no alguna(hundidos, abs(resto(fila, 8) - resto(fuera, 8)) <= 1 y abs(suelo(fila / 8) - suelo(fuera / 8)) <= 1))",
        // si ha tocado, sigue al lado; con dos seguidas, por la misma línea
        remata: "el_mayor(quedan_, suma(heridos, abs(fila - fuera) == 8 o (abs(fila - fuera) == 1 y suelo(fila / 8) == suelo(fuera / 8)) ? 1 + (contiene(heridos, 2 * fila - fuera) ? 5 : 0) : 0))",
        mi_tiro: 'tiros_mios[-1]', su_tiro: 'tiros_suyos[-1]',
        lo_mio: "cuenta(tiros_mios) == 0 ? 'Dispara tú primero' : (no contiene(sus_celdas, mi_tiro) ? 'Agua' : alguna(suyos_vivos, contiene(fila, mi_tiro)) ? '¡Tocado!' : '¡Hundido!')",
        lo_suyo: "cuenta(tiros_suyos) == 0 ? '' : 'Yo disparo a ' + 'ABCDEFGH'[resto(su_tiro, 8)] + (suelo(su_tiro / 8) + 1) + ': ' + (no contiene(mis_celdas, su_tiro) ? 'agua' : contiene(heridos, su_tiro) ? 'tocado' : 'hundido')",
      },
      acciones: {
        disparar: [{ si: 'no fin y no vacio(indice) y no contiene(tiros_mios, indice)', haz: [
          { si: 'cuenta(suya) == 0', haz: [{ pon: 'giro', valor: 'azar(0, 7)' }, { pon: 'suya', valor: 'elige(flotas)' }, { pon: 'suya', valor: GIRA('suya') }] },
          { anade: 'tiros_mios', valor: 'indice' },
          { si: 'gano', haz: [suma('ganadas'), { celebra: true }, { suena: 'fanfarria' }, { di: '¡Has hundido toda mi flota!' }], sino: [
            { suena: "toque" }, { si: 'contiene(sus_celdas, mi_tiro)', haz: [{ vibra: true }, { suena: 'bien' }] },
            { anade: 'tiros_suyos', valor: "nivel != 'Fácil' y cuenta(heridos) > 0 ? remata : nivel == 'Difícil' y cuenta(caza) > 0 ? elige(caza) : elige(quedan_)" },
            { si: 'pierdo', haz: [suma('perdidas'), { suena: 'mal' }, { di: 'He hundido tu flota' }] },
          ] },
        ] }],
        recolocar_mi_flota: [{ si: 'cuenta(tiros_mios) == 0', haz: [{ pon: 'giro', valor: 'azar(0, 7)' }, { pon: 'mia', valor: 'elige(flotas)' }, { pon: 'mia', valor: GIRA('mia') }] }],
        otra_partida: [...cero('suya', 'tiros_mios', 'tiros_suyos'), { haz: 'recolocar_mi_flota' }],
      },
      cuerpo: { forma: 'pequeno' },
      pantalla: [
        grande("{gano ? '¡Has ganado!' : pierdo ? 'Esta vez gano yo' : lo_mio}", { tono: "lo_mio == 'Agua' y not fin ? 'azul' : 'luz'".replace('not', 'no') }),
        boton('Otra partida', 'otra_partida', { estilo: 'principal', si: 'fin' }),
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Disparar', piezas: [
            { tipo: 'rejilla', de: 'rango(0, 63)', columnas: 8, texto: "{no contiene(tiros_mios, fila) ? '' : contiene(sus_celdas, fila) ? '✕' : '·'}", tono: "contiene(tiros_mios, fila) ? (no contiene(sus_celdas, fila) ? 'azul' : alguna(suyos_vivos, contiene(fila, fuera)) ? 'amarillo' : 'coral') : fin y contiene(sus_celdas, fila) ? 'suave' : 'normal'", activo: 'no fin y no contiene(tiros_mios, fila)', toca: 'disparar' },
            texto('{lo_suyo}', { si: "lo_suyo != '' y no fin" }),
            nota("Me quedan barcos de {cuenta(suya) == 0 ? '4, 3, 3, 2, 2' : junta(mapa(suyos_vivos, cuenta(fila)))} casillas", { si: 'no gano' }),
          ] },
          { titulo: 'Tu flota', piezas: [
            { tipo: 'rejilla', de: 'rango(0, 63)', columnas: 8, texto: "{no contiene(tiros_suyos, fila) ? '' : contiene(mis_celdas, fila) ? '✕' : '·'}", tono: "contiene(mis_celdas, fila) ? (contiene(tiros_suyos, fila) ? 'coral' : 'verde') : contiene(tiros_suyos, fila) ? 'azul' : 'normal'" },
            boton('Colocar de otra manera', 'recolocar_mi_flota', { si: 'cuenta(tiros_mios) == 0' }),
          ] },
          { titulo: 'Partida', piezas: [
            fila(cifra('Tus victorias', 'ganadas', { tono: 'verde' }), cifra('Las mías', 'perdidas', { tono: 'coral' })),
            { tipo: 'opciones', dato: 'nivel', etiqueta: 'Cómo juego yo', opciones: ['Fácil', 'Normal', 'Difícil'] },
            nota('Cinco barcos cada uno: de 4, 3, 3, 2 y 2 casillas. Nunca se tocan entre ellos. Un tiro por turno.'),
            boton('Empezar de nuevo', 'otra_partida'),
          ] },
        ] },
      ],
      como_se_usa: 'Toca una casilla para disparar. Yo te contesto con otro tiro.',
    },
    pruebas: [
      { lee: ['Dispara tú primero', '4, 3, 3, 2, 2'], pasos: [{ pulsa: 'Colocar de otra manera' }, { casilla: 0 }, { lee: ['Agua|¡Tocado!', 'Yo disparo a', 'agua|tocado'] }, { pulsa: 'Empezar de nuevo' }, { lee: ['Dispara tú primero'] }] },
      // disparando a todas las casillas alguien gana seguro
      { con: { nivel: 'Fácil' }, pasos: [...Array.from({ length: 20 }, (_, i) => ({ casilla: i })), { lee: ['Agua|¡Tocado!|¡Hundido!'] }] },
    ],
  },
  {
    id: 'memoria_parejas',
    pide: ['Juego de memoria de parejas', 'Memory con dibujos', 'Encontrar las cartas iguales', 'Un memorama para jugar con mi hija', 'Cartas boca abajo y buscar las parejas', 'Ejercitar la memoria con parejas de animales'],
    para: 'Memoria: cartas boca abajo y a encontrar las parejas, una persona sola o dos por turnos. Para repetir secuencias de colores, el simón.',
    ajusta: { parejas: 'cuántas parejas: 6, 8, 10 o 12', son_dos: 'true si juegan dos por turnos', uno: 'quien empieza', dos: 'el otro' },
    invento: {
      nombre: 'Memoria', icono: '🧠', resumen: 'Encuentra las parejas',
      datos: { parejas: 8, son_dos: false, uno: 'Jugador 1', dos: 'Jugador 2', cartas: [], abiertas: [], hechas: [], intentos: 0, turno: 1, a: 0, b: 0, record: 0 },
      calculos: { n: 'parejas * 2', fin: 'cuenta(hechas) > 0 y cuenta(hechas) >= n' },
      cronos: { mira_: { segundos: '1.3', al_terminar: 'tapar' } },
      acciones: {
        levantar: [{ si: 'no vacio(indice) y no contiene(hechas, indice) y no (cuenta(abiertas) == 1 y contiene(abiertas, indice)) y no fin', haz: [
          { si: 'cuenta(cartas) != n', haz: [{ pon: 'cartas', valor: "baraja(une(primeros(['🐶', '🐱', '🦊', '🐸', '🐵', '🦁', '🐼', '🐷', '🐙', '🦋', '🐢', '🦄'], parejas), primeros(['🐶', '🐱', '🦊', '🐸', '🐵', '🦁', '🐼', '🐷', '🐙', '🦋', '🐢', '🦄'], parejas)))" }] },
          { si: 'cuenta(abiertas) == 2', haz: 'tapar' },
          { anade: 'abiertas', valor: 'indice' }, { suena: 'toque' },
          { si: 'cuenta(abiertas) == 2', haz: [suma('intentos'), { si: 'cartas[abiertas[0]] == cartas[abiertas[1]]', haz: [
            { pon: 'hechas', valor: 'une(hechas, abiertas)' }, { vacia: 'abiertas' }, { suena: 'bien' }, { si: 'turno == 1', haz: [suma('a')], sino: [suma('b')] },
            { si: 'fin', haz: [{ si: 'no son_dos y (record == 0 o intentos < record)', haz: [{ pon: 'record', valor: 'intentos' }] }, { celebra: true }, { suena: 'fanfarria' }, { di: "{son_dos ? (a == b ? '¡Empate!' : '¡Gana ' + (a > b ? uno : dos) + '!') : '¡Hecho en ' + intentos + ' intentos!'}" }] },
          ], sino: [{ crono: 'mira_', orden: 'reinicia' }, { crono: 'mira_', orden: 'empieza' }] }] },
        ] }],
        tapar: [{ crono: 'mira_', orden: 'reinicia' }, { si: 'cuenta(abiertas) == 2', haz: [{ vacia: 'abiertas' }, { si: 'son_dos', haz: [{ pon: 'turno', valor: '3 - turno' }] }] }],
        otra_partida: [...cero('cartas', 'abiertas', 'hechas', 'intentos', 'a', 'b'), { pon: 'turno', valor: '1' }, { crono: 'mira_', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'pequeno' },
      pantalla: [
        grande("{fin ? (son_dos ? (a == b ? '¡Empate!' : '¡Gana ' + (a > b ? uno : dos) + '!') : '¡Hecho en ' + intentos + ' intentos!') : son_dos ? 'Juega ' + (turno == 1 ? uno : dos) : intentos == 0 ? 'Busca las parejas' : intentos == 1 ? '1 intento' : intentos + ' intentos'}", { tono: "son_dos y no fin ? (turno == 1 ? 'verde' : 'azul') : 'luz'" }),
        { tipo: 'rejilla', de: 'rango(0, n - 1)', columnas: 4, texto: "{contiene(abiertas, fila) o contiene(hechas, fila) ? cartas[fila] : ''}", tono: "contiene(hechas, fila) ? 'verde' : contiene(abiertas, fila) ? 'normal' : 'morado'", activo: 'no contiene(hechas, fila)', toca: 'levantar' },
        boton('Otra partida', 'otra_partida', { estilo: 'principal', si: 'fin' }),
        { ...fila(cifra('{uno}', 'a', { tono: 'verde' }), cifra('{dos}', 'b', { tono: 'azul' })), si: 'son_dos' },
        texto('Tu récord: {record} intentos', { si: 'no son_dos y record > 0' }),
        { tipo: 'grupo', titulo: 'La partida', piezas: [
          { tipo: 'opciones', dato: 'parejas', etiqueta: 'Parejas', opciones: [6, 8, 10, 12], al_cambiar: [{ haz: 'otra_partida' }, { vacia: 'record' }] },
          { tipo: 'interruptor', dato: 'son_dos', etiqueta: 'Jugar dos por turnos', al_cambiar: 'otra_partida' },
          { ...fila({ tipo: 'campo', dato: 'uno', etiqueta: 'Empieza' }, { tipo: 'campo', dato: 'dos', etiqueta: 'Sigue' }), si: 'son_dos' },
          boton('Barajar y empezar', 'otra_partida', { estilo: 'suave' }),
        ] },
      ],
      como_se_usa: 'Toca dos cartas. Si son iguales, se quedan levantadas.',
    },
    pruebas: [
      { con: { parejas: 6 }, lee: ['Busca las parejas', '· · · · · · · · · · · ·'], pasos: [{ casilla: 0 }, { casilla: 0 }, { lee: ['Busca las parejas'] }, { casilla: 1 }, { lee: ['1 intento'] }, { espera: 2 }, { casilla: 2 }, { pulsa: 'Barajar y empezar' }, { lee: ['Busca las parejas'] }] },
      { con: { son_dos: true, uno: 'Ana', dos: 'Eva' }, lee: ['Juega Ana', 'Eva: 0'], pasos: [{ casilla: 0 }, { casilla: 1 }, { espera: 2 }, { lee: ['Juega Eva|Ana: 1'] }] },
    ],
  },
  {
    id: 'trivial',
    pide: ['Un trivial de cultura general', 'Hazme preguntas de cultura general', 'Quiz con varias respuestas', 'Preguntas y respuestas para jugar en familia', 'Trivial entre Ana y Luis', 'Preguntas de geografía e historia', 'Concurso de preguntas por turnos', 'A ver cuánto sé: ponme a prueba'],
    para: 'Trivial de cultura general con cuatro respuestas, por turnos y con puntos: geografía, historia, ciencia, arte, deporte y cine. Para definiciones por letra, el rosco.',
    ajusta: { jugadores: 'quiénes juegan: [{"nombre":"Ana"}]', tema: '«Todo», «Geografía», «Historia», «Ciencia», «Arte y letras», «Deporte» o «Cine y música»', por_jugador: 'preguntas para cada uno' },
    invento: {
      nombre: 'Trivial', icono: '🧐', resumen: 'Preguntas de cultura general con puntos',
      datos: { jugadores: [{ nombre: 'Tú', puntos: 0 }], tema: 'Todo', por_jugador: 10, hechas: 0, actual: '', respuestas: [], dicha: '', usadas: [], jugando: false, preguntas: PREGUNTAS },
      calculos: {
        p: "parte(actual, '|')", total: 'por_jugador * max(cuenta(jugadores), 1)', turno: 'resto(hechas, max(cuenta(jugadores), 1))', quien: 'jugadores[turno].nombre',
        fin: "no jugando y hechas >= total y hechas > 0", ranking: 'ordena(jugadores, -puntos)', empate: 'cuenta(jugadores, puntos == max(jugadores, puntos)) > 1',
      },
      acciones: {
        empezar: [{ cada: 'jugadores', haz: [{ pon: 'jugadores', fila: 'indice', campo: 'puntos', valor: '0' }] }, { vacia: 'hechas' }, { pon: 'jugando', valor: 'verdadero' }, { haz: 'pregunta_nueva' }],
        pregunta_nueva: [
          { vacia: 'dicha' },
          { si: "no alguna(preguntas, (tema == 'Todo' o contiene(fila, tema + '|')) y no contiene(usadas, indice))", haz: [{ vacia: 'usadas' }] },
          { pon: 'actual', valor: "elige(filtra(preguntas, (tema == 'Todo' o contiene(fila, tema + '|')) y no contiene(usadas, indice)))" },
          { anade: 'usadas', valor: 'posicion(preguntas, fila == actual)' }, { pon: 'respuestas', valor: 'baraja(trozo(p, 2, 6))' },
        ],
        contestar: [{ si: "jugando y dicha == '' y no vacio(fila)", haz: [
          { pon: 'dicha', valor: 'fila' },
          { si: 'dicha == p[2]', haz: [{ pon: 'jugadores', fila: 'turno', campo: 'puntos', valor: 'jugadores[turno].puntos + 1' }, { suena: 'bien' }], sino: [{ suena: 'mal' }, { vibra: true }] },
        ] }],
        seguir: [{ si: "jugando y dicha != ''", haz: [suma('hechas'), { si: 'hechas >= total', haz: [{ pon: 'jugando', valor: 'falso' }, { celebra: true }, { suena: 'fanfarria' }, { di: "{cuenta(jugadores) < 2 ? 'Has acertado ' + jugadores[0].puntos + ' de ' + total : empate ? '¡Empate!' : '¡Gana ' + ranking[0].nombre + '!'}" }], sino: [{ haz: 'pregunta_nueva' }] }] }],
        dejarlo: [{ pon: 'jugando', valor: 'falso' }, { vacia: 'hechas' }],
      },
      cuerpo: { forma: 'pequeno' },
      pantalla: [
        nota("{p[0]} · {quien == 'Tú' ? 'pregunta' : quien + ', pregunta'} {suelo(hechas / max(cuenta(jugadores), 1)) + 1} de {por_jugador}", { si: 'jugando' }),
        { tipo: 'texto', estilo: 'titulo', texto: '{p[1]}', si: 'jugando' },
        { tipo: 'rejilla', de: 'respuestas', columnas: '2', tono: "dicha == '' ? 'normal' : fila == p[2] ? 'verde' : fila == dicha ? 'coral' : 'suave'", activo: "dicha == ''", toca: 'contestar', si: 'jugando' },
        boton("{hechas + 1 >= total ? 'Ver el resultado' : 'Siguiente'}", 'seguir', { estilo: 'principal', si: "jugando y dicha != ''" }),
        grande("{cuenta(jugadores) < 2 ? 'Has acertado ' + jugadores[0].puntos + ' de ' + total : empate ? '¡Empate a ' + ranking[0].puntos + '!' : '¡Gana ' + ranking[0].nombre + '!'}", { tono: 'luz', si: 'fin' }),
        { tipo: 'lista', de: 'fin ? ranking : jugadores', texto: '{nombre}', derecha: "{puntos == 1 ? '1 punto' : puntos + ' puntos'}", tono: "jugando y nombre == quien ? 'luz' : 'normal'", si: 'jugando o fin', quitar: false },
        boton("{fin ? 'Jugar otra vez' : 'Empezar'}", 'empezar', { estilo: 'grande', si: 'no jugando' }),
        boton('Dejarlo', 'dejarlo', { estilo: 'suave', si: 'jugando' }),
        { tipo: 'grupo', titulo: 'La partida', si: 'no jugando', piezas: [
          { tipo: 'opciones', dato: 'tema', etiqueta: 'Preguntas de', opciones: ['Todo', 'Geografía', 'Historia', 'Ciencia', 'Arte y letras', 'Deporte', 'Cine y música'] },
          contador('por_jugador', 'Preguntas para cada uno', 1, 30),
          { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Otro jugador' }], boton: 'Añadir', al_enviar: [{ anade: 'jugadores', fila: { nombre: 'nuevo', puntos: '0' } }, { vacia: 'hechas' }] },
          { tipo: 'lista', de: 'jugadores', texto: '{nombre}', si: 'no fin', al_quitar: [{ si: 'cuenta(jugadores) > 1', haz: [{ quita: 'jugadores', fila: 'indice' }, { vacia: 'hechas' }] }] },
        ] },
      ],
      como_se_usa: 'Toca empezar y elige la respuesta. Podéis jugar varios por turnos.',
    },
    pruebas: [
      { con: { jugadores: ['Ana', 'Luis'], por_jugador: 1, tema: 'Deporte' }, lee: ['Ana', 'Luis', 'Empezar'], pasos: [{ pulsa: 'Empezar' }, { lee: ['Deporte · Ana, pregunta 1 de 1', 'Ana · 0 puntos', { no: 'Siguiente' }] }, { casilla: 0 }, { lee: ['Siguiente'] }, { pulsa: 'Siguiente' }, { lee: ['Luis, pregunta 1 de 1'] }, { casilla: 1 }, { pulsa: 'Ver el resultado' }, { lee: ['¡Gana Ana!|¡Gana Luis!|¡Empate a', { efecto: 'celebra' }] }, { pulsa: 'Jugar otra vez' }, { lee: ['Ana, pregunta 1 de 1', 'Ana · 0 puntos'] }, { pulsa: 'Dejarlo' }, { lee: ['Empezar'] }] },
      { con: { por_jugador: 2, tema: 'Ciencia' }, pasos: [{ pulsa: 'Empezar' }, { casilla: 0 }, { pulsa: 'Siguiente' }, { casilla: 0 }, { pulsa: 'Ver el resultado' }, { lee: ['Has acertado 0 de 2|Has acertado 1 de 2|Has acertado 2 de 2'] }] },
    ],
  },
  {
    id: 'simon_colores',
    pide: ['El juego del simón', 'Simon dice con colores', 'Repetir la secuencia de luces', 'Juego de memoria con colores que se encienden', 'Cada vez una luz más y tengo que repetirlas', 'Aquel juguete de cuatro colores de los ochenta'],
    para: 'Simón: se encienden colores en orden, cada vez uno más, y hay que repetirlos. Para buscar cartas iguales, el de memoria.',
    ajusta: { velocidad: 'cómo de rápido: «Lento», «Normal» o «Rápido»' },
    invento: {
      nombre: 'Simón', icono: '🚦', resumen: 'Repite la secuencia de colores',
      datos: { velocidad: 'Normal', secuencia: [], muestra: 0, voy: 0, luce: -1, momento: 'quieto', record: 0 },
      calculos: { ritmo: "velocidad == 'Lento' ? 0.8 : velocidad == 'Rápido' ? 0.32 : 0.5", superadas: 'max(cuenta(secuencia) - 1, 0)' },
      cronos: { luz_: { segundos: "luce >= 0 ? (momento == 'mira' ? ritmo : 0.3) : momento == 'pausa' ? 0.7 : ritmo / 2", al_terminar: 'avanza' } },
      acciones: {
        empezar: [{ vacia: 'secuencia' }, { crono: 'luz_', orden: 'reinicia' }, { haz: 'otra_ronda' }],
        otra_ronda: [{ anade: 'secuencia', valor: 'azar(0, 3)' }, ...cero('muestra', 'voy'), { pon: 'luce', valor: '-1' }, { pon: 'momento', valor: "'mira'" }, { haz: 'enciende_reloj' }],
        enciende_reloj: [{ crono: 'luz_', orden: 'reinicia' }, { crono: 'luz_', orden: 'empieza' }],
        avanza: [{ si: 'luce >= 0', haz: [
          { pon: 'luce', valor: '-1' },
          { si: "momento == 'mira'", haz: [suma('muestra'), { si: 'muestra >= cuenta(secuencia)', haz: [{ pon: 'momento', valor: "'repite'" }], sino: [{ haz: 'enciende_reloj' }] }] },
          { si: "momento == 'pausa'", haz: [{ haz: 'enciende_reloj' }] },
        ], sino: [{ si: "momento == 'pausa'", haz: [{ haz: 'otra_ronda' }], sino: [{ si: "momento == 'mira'", haz: [{ pon: 'luce', valor: 'secuencia[muestra]' }, { suena: 'toque' }, { haz: 'enciende_reloj' }] }] }] }],
        tocar_color: [{ si: "momento == 'repite' y no vacio(indice)", haz: [
          { si: 'secuencia[voy] == indice', haz: [
            { pon: 'luce', valor: 'indice' }, { suena: 'toque' }, suma('voy'),
            { si: 'voy >= cuenta(secuencia)', haz: [{ pon: 'momento', valor: "'pausa'" }, { pon: 'record', valor: 'max(record, cuenta(secuencia))' }] }, { haz: 'enciende_reloj' },
          ], sino: [{ pon: 'momento', valor: "'fin'" }, { pon: 'luce', valor: 'secuencia[voy]' }, { suena: 'mal' }, { vibra: true }, { di: "{superadas == 1 ? 'Has llegado a 1 color' : 'Has llegado a ' + superadas + ' colores'}" }] },
        ] }],
      },
      cuerpo: { forma: 'texto', texto: "{momento == 'quieto' ? '¿?' : momento == 'fin' ? superadas : cuenta(secuencia)}" },
      pantalla: [
        grande("{momento == 'quieto' ? '¿Preparado?' : momento == 'mira' ? 'Mira bien' : momento == 'repite' ? 'Te toca: ' + voy + ' de ' + cuenta(secuencia) : momento == 'pausa' ? '¡Bien!' : 'Era el que está encendido'}", { tono: "momento == 'repite' ? 'luz' : momento == 'fin' ? 'coral' : 'normal'" }),
        { tipo: 'rejilla', de: "['verde', 'coral', 'amarillo', 'azul']", columnas: '2', texto: "{luce == indice ? '' : ' '}", tono: "['verde', 'coral', 'amarillo', 'azul'][indice]", activo: "momento == 'repite'", toca: 'tocar_color' },
        boton("{momento == 'fin' ? 'Otra vez' : 'Empezar'}", 'empezar', { estilo: 'principal', si: "momento == 'quieto' o momento == 'fin'" }),
        texto("Tu récord: {record} {record == 1 ? 'color' : 'colores'}", { si: 'record > 0' }),
        { tipo: 'opciones', dato: 'velocidad', opciones: ['Lento', 'Normal', 'Rápido'], si: "momento == 'quieto' o momento == 'fin'" },
      ],
      como_se_usa: 'Toca empezar, mira los colores y repítelos en el mismo orden.',
    },
    pruebas: [
      { lee: ['¿Preparado?'], pasos: [{ pulsa: 'Empezar' }, { lee: ['Mira bien'] }, { espera: 2 }, { lee: ['Te toca: 0 de 1'] }, { casilla: 0 }, { lee: ['¡Bien!|Era el que está encendido'] }, { espera: 4 }, { lee: ['Te toca: 0 de 2|Era el que está encendido'] }] },
    ],
  },
  {
    id: 'impostor',
    pide: ['Jugamos al impostor', 'El juego del impostor con palabras', 'Todos tienen la misma palabra menos uno', 'Reparte palabras y que uno sea el infiltrado', 'Un juego para la cena, somos seis: encontrar al impostor', 'Quién miente, juego de grupo pasando el móvil'],
    para: 'El impostor, para 3 o más pasando el móvil: todos ven la misma palabra menos el impostor, se dan pistas y se vota.',
    ajusta: { jugadores: 'quiénes juegan: [{"nombre":"Ana"}]', impostores: 'cuántos impostores: 1 o 2', con_pista: 'true si el impostor ve de qué tema es la palabra' },
    invento: {
      nombre: 'El impostor', icono: '🕵️', resumen: 'Todos saben la palabra menos uno',
      datos: {
        jugadores: ['1', '2', '3', '4'].map((n) => ({ nombre: `Jugador ${n}` })), impostores: 1, con_pista: true, momento: 'inicio', palabra: '', tema: '', malos: [], viendo: 0, visible: false, votado: -1, empieza: 0, usadas: [],
        banco: Object.entries({
          'Comida': 'Paella,Tortilla,Sushi,Hamburguesa,Churros,Gazpacho,Lentejas,Helado,Croquetas,Pizza', 'Lugares': 'Playa,Aeropuerto,Hospital,Supermercado,Cine,Biblioteca,Gimnasio,Iglesia,Camping,Peluquería',
          'Animales': 'Perro,Pingüino,Tiburón,Caballo,Mosquito,Elefante,Gallina,Serpiente,Delfín,Murciélago', 'Cosas de casa': 'Nevera,Sofá,Espejo,Escoba,Lavadora,Almohada,Paraguas,Mando,Sartén,Ventana',
          'Oficios': 'Bombero,Camarera,Dentista,Futbolista,Profesora,Taxista,Fontanero,Actriz,Policía,Astronauta', 'Fiestas': 'Navidad,Boda,Carnaval,Nochevieja,Cumpleaños,Feria,Reyes Magos,Halloween,Sanfermines,Semana Santa',
        }).map(([tema_, t]) => ({ tema_, palabras: t.split(',') })),
      },
      calculos: { n: 'cuenta(jugadores)', cuantos_malos: 'min(impostores, max(suelo((n - 1) / 2), 1))', soy_malo: 'contiene(malos, viendo)', nombres_malos: 'junta(mapa(malos, jugadores[fila].nombre))' },
      cronos: { debate: { segundos: '180', al_terminar: [{ suena: 'campana' }, { di: 'Tiempo. A votar' }] } },
      acciones: {
        repartir: [{ si: 'n >= 3', haz: [
          { si: 'cuenta(usadas) >= 60', haz: [{ vacia: 'usadas' }] },
          { pon: 'tema', valor: 'elige(filtra(banco, alguna(palabras, no contiene(usadas, fila)))).tema_' }, { pon: 'palabra', valor: 'elige(filtra(busca(banco, tema_ == tema).palabras, no contiene(usadas, fila)))' }, { anade: 'usadas', valor: 'palabra' },
          { pon: 'malos', valor: 'primeros(baraja(rango(0, n - 1)), cuantos_malos)' }, { pon: 'empieza', valor: 'azar(0, n - 1)' },
          ...cero('viendo', 'visible'), { pon: 'votado', valor: '-1' }, { crono: 'debate', orden: 'reinicia' }, { pon: 'momento', valor: "'reparto'" },
        ] }],
        ver_mi_palabra: [{ si: "momento == 'reparto'", haz: [{ pon: 'visible', valor: 'verdadero' }] }],
        ocultar_y_pasar: [{ si: "momento == 'reparto' y visible", haz: [{ pon: 'visible', valor: 'falso' }, suma('viendo'), { si: 'viendo >= n', haz: [{ pon: 'momento', valor: "'debate'" }, { crono: 'debate', orden: 'empieza' }, { di: 'Empieza {jugadores[empieza].nombre}. Una pista cada uno' }] }] }],
        acusar: [{ si: "momento == 'debate' y no vacio(indice)", haz: [{ pon: 'votado', valor: 'indice' }, { pon: 'momento', valor: "'final'" }, { crono: 'debate', orden: 'para' }, { si: 'contiene(malos, votado)', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Pillado! {jugadores[votado].nombre} era impostor' }], sino: [{ suena: 'mal' }, { di: '¡No era! Gana el impostor' }] }] }],
        volver_al_inicio: [{ pon: 'momento', valor: "'inicio'" }, { crono: 'debate', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'emoji', emoji: "{momento == 'final' ? (contiene(malos, votado) ? '🎉' : '😈') : momento == 'reparto' y not visible ? '🤫' : '🕵️'}".replace('not', 'no') },
      pantalla: [
        // reparto
        grande('Pásale el móvil a {jugadores[viendo].nombre}', { si: "momento == 'reparto' y no visible" }),
        boton('Ver mi palabra', 'ver_mi_palabra', { estilo: 'grande', si: "momento == 'reparto' y no visible" }),
        grande("{soy_malo ? 'Eres el impostor' : palabra}", { tono: "soy_malo ? 'coral' : 'luz'", si: "momento == 'reparto' y visible" }),
        texto("{soy_malo ? (con_pista ? 'Pista: ' + minusculas(tema) + '. Disimula.' : 'Disimula y descubre la palabra.') : 'Da pistas sin que el impostor la descubra.'}", { si: "momento == 'reparto' y visible" }),
        boton('Ocultar y pasar', 'ocultar_y_pasar', { estilo: 'grande', si: "momento == 'reparto' y visible" }),
        // debate
        grande('Empieza {jugadores[empieza].nombre}', { si: "momento == 'debate'" }),
        { tipo: 'crono', crono: 'debate', etiqueta: 'Una pista cada uno y a votar', botones: false, si: "momento == 'debate'" },
        nota('Cuando lo tengáis claro, tocad a quien acusáis', { si: "momento == 'debate'" }),
        { tipo: 'rejilla', de: 'jugadores', columnas: '2', texto: '{nombre}', toca: 'acusar', si: "momento == 'debate'" },
        // final
        grande("{contiene(malos, votado) ? '¡Pillado!' : '¡No era ' + jugadores[votado].nombre + '!'}", { tono: "contiene(malos, votado) ? 'verde' : 'coral'", si: "momento == 'final'" }),
        texto("{cuenta(malos) > 1 ? 'Impostores: ' : 'Impostor: '}{nombres_malos}. La palabra era «{palabra}».", { si: "momento == 'final'" }),
        boton("{momento == 'final' ? 'Otra ronda' : 'Repartir palabras'}", 'repartir', { estilo: 'grande', si: "momento == 'inicio' o momento == 'final'", activo: 'n >= 3' }),
        nota('Hacen falta al menos tres', { si: "momento == 'inicio' y n < 3" }),
        { tipo: 'grupo', titulo: 'Quién juega', si: "momento == 'inicio'", piezas: [
          { tipo: 'lista', de: 'jugadores', texto: '{nombre}', quitar: true, vacia: 'Añade a los jugadores' },
          { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ si: "todas(jugadores, contiene(nombre, 'Jugador '))", haz: [{ vacia: 'jugadores' }] }, { anade: 'jugadores', fila: { nombre: 'nuevo' } }] },
          contador('impostores', 'Impostores', 1, 3), { tipo: 'interruptor', dato: 'con_pista', etiqueta: 'Decirle el tema al impostor' },
        ] },
        boton('Cambiar jugadores', 'volver_al_inicio', { estilo: 'suave', si: "momento != 'inicio'" }),
      ],
      como_se_usa: 'Dime quién juega, toca repartir y id pasando el móvil.',
    },
    pruebas: [
      { con: { jugadores: ['Ana', 'Luis', 'Eva'] }, lee: ['Ana', 'Luis', 'Eva', 'Repartir palabras'], pasos: [{ pulsa: 'Repartir palabras' }, { lee: ['Pásale el móvil a Ana', { no: 'impostor' }] }, { pulsa: 'Ver mi palabra' }, { lee: ['Eres el impostor|Da pistas'] }, { pulsa: 'Ocultar y pasar' }, { lee: ['Pásale el móvil a Luis'] }, ...veces(2, 0).flatMap(() => [{ pulsa: 'Ver mi palabra' }, { pulsa: 'Ocultar y pasar' }]), { lee: ['Empieza Ana|Empieza Luis|Empieza Eva', '03:00', { efecto: 'di' }] }, { toca: 'Luis' }, { lee: ['¡Pillado!|¡No era Luis!', 'Impostor:', 'La palabra era'] }, { pulsa: 'Otra ronda' }, { lee: ['Pásale el móvil a Ana'] }] },
      { con: { jugadores: ['Ana', 'Luis'] }, lee: ['Hacen falta al menos tres'] },
    ],
  },
  {
    id: 'yo_nunca',
    pide: ['Yo nunca nunca', 'Juego de yo nunca he', 'Frases de yo nunca para jugar con amigos', 'Un juego para romper el hielo en la fiesta', 'Preguntas picantes no, un yo nunca normalito', 'Baja un dedo quien lo haya hecho'],
    para: 'Yo nunca: una frase cada vez y quien lo haya hecho pierde un dedo. Para preguntas y pruebas a una persona, verdad o reto.',
    ajusta: { jugadores: 'quiénes juegan, si quieren llevar los dedos: [{"nombre":"Ana"}]' },
    invento: {
      nombre: 'Yo nunca', icono: '🙈', resumen: 'Baja un dedo quien lo haya hecho',
      datos: { jugadores: [], orden: [], carta: 0, frases: YO_NUNCA },
      calculos: { quedan_: 'filtra(jugadores, dedos > 0)', fin: 'cuenta(jugadores) > 1 y cuenta(quedan_) <= 1' },
      acciones: {
        otra_frase: [{ si: 'cuenta(orden) == 0', haz: [{ pon: 'orden', valor: 'baraja(filtra(rango(0, cuenta(frases) - 1), fila != carta))' }] }, { pon: 'carta', valor: 'orden[0]' }, { quita: 'orden', fila: '0' }],
        baja_un_dedo: [{ si: 'no vacio(fila) y dedos > 0', haz: [{ pon: 'jugadores', fila: 'indice', campo: 'dedos', valor: 'dedos - 1' }, { suena: 'toque' }, { si: 'fin', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: "{cuenta(quedan_) == 1 ? '¡Gana ' + quedan_[0].nombre + '!' : 'Fin del juego'}" }] }] }],
        todos_con_diez: [{ cada: 'jugadores', haz: [{ pon: 'jugadores', fila: 'indice', campo: 'dedos', valor: '10' }] }],
      },
      cuerpo: { forma: 'emoji', emoji: '🙈' },
      pantalla: [
        grande('Yo nunca {frases[carta]}', { si: 'no fin' }),
        grande("¡Gana {quedan_[0].nombre}!", { tono: 'luz', si: 'fin' }),
        boton('Otra frase', 'otra_frase', { estilo: 'principal', si: 'no fin' }),
        boton('Otra partida', 'todos_con_diez', { estilo: 'principal', si: 'fin' }),
        { tipo: 'lista', de: 'jugadores', texto: '{nombre}', detalle: "{dedos == 0 ? 'Fuera' : ''}", derecha: "{dedos == 1 ? '1 dedo' : dedos + ' dedos'}", tono: "dedos == 0 ? 'suave' : 'normal'", toca: 'baja_un_dedo', al_quitar: [{ quita: 'jugadores', fila: 'indice' }], si: 'cuenta(jugadores) > 0' },
        nota('Toca a quien lo haya hecho y baja un dedo', { si: 'cuenta(jugadores) > 0 y no fin' }),
        boton('Todos con diez dedos', 'todos_con_diez', { si: 'no fin y alguna(jugadores, dedos < 10)' }),
        { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Nombre, para llevar los dedos' }], boton: 'Añadir', al_enviar: [{ anade: 'jugadores', fila: { nombre: 'nuevo', dedos: '10' } }] },
      ],
      como_se_usa: 'Leo una frase y baja un dedo quien lo haya hecho. Toca para la siguiente.',
    },
    pruebas: [
      { con: { jugadores: [{ nombre: 'Ana', dedos: 10 }, { nombre: 'Luis', dedos: 1 }] }, lee: ['Yo nunca', '10 dedos'], pasos: [{ pulsa: 'Otra frase' }, { lee: ['Yo nunca'] }, { toca: 'Ana' }, { lee: ['9 dedos'] }, { toca: 'Luis' }, { lee: ['¡Gana Ana!', 'Fuera', { efecto: 'celebra' }] }, { pulsa: 'Otra partida' }, { lee: [{ no: '¡Gana Ana!' }, 'Luis · 10 dedos'] }] },
    ],
  },
  {
    id: 'verdad_o_reto',
    pide: ['Verdad o reto', 'Verdad o atrevimiento para una fiesta', 'Retos y preguntas para jugar con los amigos', 'Prueba o verdad con los primos', 'Haznos preguntas comprometidas o pruebas por turnos', 'Juego de la botella pero con preguntas'],
    para: 'Verdad o reto por turnos, apto para todos los públicos: una pregunta sincera o una prueba divertida.',
    ajusta: { jugadores: 'quiénes juegan: [{"nombre":"Ana"}]' },
    invento: {
      nombre: 'Verdad o reto', icono: '😏', resumen: 'Por turnos: preguntas sinceras y pruebas',
      datos: { jugadores: [], turno: 0, sale: '', carta: '', orden_v: [], orden_r: [], verdades: VERDADES, retos: RETOS },
      calculos: { quien: "cuenta(jugadores) > 0 ? jugadores[resto(turno, cuenta(jugadores))].nombre : ''" },
      acciones: {
        verdad: [...mazo('verdades', 'orden_v'), { pon: 'carta', valor: 'verdades[orden_v[0]]' }, { quita: 'orden_v', fila: '0' }, { pon: 'sale', valor: "'Verdad'" }, { suena: 'toque' }, { di: '{carta}' }],
        reto: [...mazo('retos', 'orden_r'), { pon: 'carta', valor: 'retos[orden_r[0]]' }, { quita: 'orden_r', fila: '0' }, { pon: 'sale', valor: "'Reto'" }, { suena: 'campana' }, { di: '{carta}' }],
        siguiente: [{ vacia: 'sale' }, { vacia: 'carta' }, { si: 'cuenta(jugadores) > 0', haz: [{ pon: 'turno', valor: 'resto(turno + 1, cuenta(jugadores))' }] }],
        elegir_a_suertes: [{ si: 'cuenta(jugadores) > 0', haz: [{ vacia: 'sale' }, { vacia: 'carta' }, { pon: 'turno', valor: 'azar(0, cuenta(jugadores) - 1)' }, { suena: 'campana' }, { di: '¡{quien}!' }] }],
      },
      cuerpo: { forma: 'emoji', emoji: "{sale == 'Verdad' ? '😇' : sale == 'Reto' ? '😈' : '😏'}" },
      pantalla: [
        texto("{sale}{quien != '' ? ' para ' + quien : ''}", { tono: "sale == 'Verdad' ? 'azul' : 'coral'", si: "sale != ''" }),
        grande("{sale != '' ? carta : quien != '' ? quien + ', ¿verdad o reto?' : '¿Verdad o reto?'}"),
        { ...fila(boton('Verdad', 'verdad', { estilo: 'grande', tono: 'azul' }), boton('Reto', 'reto', { estilo: 'grande', tono: 'coral' })), si: "sale == ''" },
        boton("{quien != '' ? 'Siguiente persona' : 'Otra vez'}", 'siguiente', { estilo: 'principal', si: "sale != ''" }),
        boton('Que elija la suerte a quién le toca', 'elegir_a_suertes', { si: 'cuenta(jugadores) > 1' }),
        { tipo: 'grupo', titulo: 'Quién juega', piezas: [
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir', en: 'jugadores' },
          { tipo: 'lista', de: 'jugadores', texto: '{nombre}', quitar: true, vacia: 'Si añadís nombres, llevo yo los turnos' },
        ] },
      ],
      como_se_usa: 'Toca verdad o reto. Si me dices los nombres, llevo los turnos.',
    },
    pruebas: [
      { con: { jugadores: ['Ana', 'Luis'] }, lee: ['Ana, ¿verdad o reto?', 'Luis'], pasos: [{ pulsa: 'Verdad' }, { lee: ['Verdad para Ana', { efecto: 'di' }] }, { pulsa: 'Siguiente persona' }, { lee: ['Luis, ¿verdad o reto?'] }, { pulsa: 'Reto' }, { lee: ['Reto para Luis'] }, { pulsa: 'Siguiente persona' }, { pulsa: 'Que elija la suerte a quién le toca' }] },
      { lee: ['¿Verdad o reto?'], pasos: [{ pulsa: 'Reto' }, { pulsa: 'Otra vez' }, { lee: ['¿Verdad o reto?'] }] },
    ],
  },
  {
    id: 'amigo_invisible',
    pide: ['Sortea el amigo invisible', 'Amigo invisible de la familia con un máximo de 20 euros', 'Quién le regala a quién estas navidades', 'Sorteo secreto de regalos en la oficina', 'Amigo invisible sin que me toque mi pareja', 'Reparte los regalos de Reyes entre los primos', 'Papá Noel secreto'],
    para: 'Sortea quién regala a quién sin que nadie vea lo de los demás, con presupuesto y parejas que no se pueden tocar.',
    ajusta: { gente: 'quiénes participan: [{"nombre":"Ana"}]', euros_: 'euros por regalo; 0 sin tope', vetos: 'quiénes no se pueden regalar entre sí: [{"a":"Ana","b":"Luis"}]' },
    invento: {
      nombre: 'Amigo invisible', icono: '🎁', resumen: 'Cada uno mira en secreto a quién regala',
      datos: { gente: [], euros_: 20, vetos: [], orden: [], quien_mira: -1, visible: false, vistos: [] },
      calculos: {
        n: 'cuenta(gente)', hecho: 'cuenta(orden) > 0',
        // cada uno regala al siguiente del corro: nadie se toca a sí mismo
        cruces: 'mapa(orden, [gente[fila].nombre, gente[orden[resto(indice + 1, n)]].nombre])',
        choca: 'alguna(cruces, alguna(vetos, (a == fuera[0] y b == fuera[1]) o (a == fuera[1] y b == fuera[0])))',
        nombre_: "quien_mira >= 0 ? gente[quien_mira].nombre : ''", regala_a: "busca(cruces, fila[0] == nombre_)[1]",
      },
      acciones: {
        sortear: [{ si: 'n >= 3', haz: [
          { pon: 'orden', valor: 'baraja(rango(0, n - 1))' }, { cada: 'rango(1, 80)', haz: [{ si: 'choca', haz: [{ pon: 'orden', valor: 'baraja(orden)' }] }] },
          { vacia: 'vistos' }, { pon: 'quien_mira', valor: '-1' }, { vacia: 'visible' },
          { si: 'choca', haz: [{ vacia: 'orden' }, { suena: 'mal' }, { di: 'Con esas condiciones no sale. Quita alguna' }], sino: [{ suena: 'fanfarria' }, { di: 'Hecho. Que cada uno toque su nombre y mire a solas' }] },
        ] }],
        soy_yo: [{ si: 'hecho y no vacio(indice)', haz: [{ pon: 'quien_mira', valor: 'indice' }, { pon: 'visible', valor: 'falso' }] }],
        ver: [{ si: 'quien_mira >= 0', haz: [{ pon: 'visible', valor: 'verdadero' }, { si: 'no contiene(vistos, nombre_)', haz: [{ anade: 'vistos', valor: 'nombre_' }] }] }],
        ocultar: [{ pon: 'quien_mira', valor: '-1' }, { pon: 'visible', valor: 'falso' }],
        deshacer_sorteo: [{ vacia: 'orden' }, { vacia: 'vistos' }, { haz: 'ocultar' }],
      },
      cuerpo: { forma: 'emoji', emoji: '🎁' },
      pantalla: [
        grande("{visible ? nombre_ + ', regalas a ' + regala_a : '¿Eres ' + nombre_ + '? Que no mire nadie más'}", { tono: "visible ? 'luz' : 'normal'", si: 'hecho y quien_mira >= 0' }),
        boton('Ver a quién regalo', 'ver', { estilo: 'grande', si: 'hecho y quien_mira >= 0 y no visible' }),
        boton('Ocultar', 'ocultar', { estilo: 'grande', si: 'hecho y quien_mira >= 0 y visible' }),
        texto("Toca tu nombre y mira a solas{euros_ > 0 ? '. Máximo ' + euros(euros_) : ''}", { si: 'hecho y quien_mira < 0' }),
        { tipo: 'rejilla', de: 'gente', columnas: '2', texto: '{nombre}', tono: "contiene(vistos, nombre) ? 'verde' : 'normal'", toca: 'soy_yo', si: 'hecho y quien_mira < 0' },
        nota("{cuenta(vistos) == n ? 'Ya lo han visto todos' : 'Lo han visto ' + cuenta(vistos) + ' de ' + n}", { si: 'hecho y quien_mira < 0' }),
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir', en: 'gente', si: 'no hecho' },
        { tipo: 'lista', de: 'gente', texto: '{nombre}', quitar: true, vacia: 'Apunta a todos, o díctame los nombres', si: 'no hecho' },
        boton("{n < 3 ? 'Hacen falta al menos tres' : 'Sortear'}", 'sortear', { estilo: 'principal', si: 'no hecho', activo: 'n >= 3' }),
        contador('euros_', 'Euros como mucho', 0, 500, 5, { si: 'no hecho' }),
        { tipo: 'grupo', titulo: 'No se pueden tocar', si: 'no hecho y n >= 3', piezas: [
          { tipo: 'formulario', campos: [{ id: 'a', etiqueta: 'Esta persona', tipo: 'opciones', opciones: 'gente.nombre' }, { id: 'b', etiqueta: 'con esta', tipo: 'opciones', opciones: 'gente.nombre' }], boton: 'Separar', al_enviar: [{ si: 'a != b', haz: [{ anade: 'vetos', fila: { a: 'a', b: 'b' } }] }] },
          { tipo: 'lista', de: 'vetos', texto: '{a} y {b}', quitar: true, vacia: 'Por ejemplo, las parejas' },
        ] },
        boton('Sortear de nuevo', 'deshacer_sorteo', { estilo: 'suave', si: 'hecho y quien_mira < 0' }),
      ],
      como_se_usa: 'Dime los nombres y sorteo. Luego cada uno toca el suyo a solas.',
    },
    pruebas: [
      // tres, y Ana y Luis no se pueden tocar: entre tres no hay manera
      { con: { gente: ['Ana', 'Luis', 'Eva'], euros_: 15 }, lee: ['Ana', 'Euros como mucho: 15'], pasos: [{ pulsa: 'Sortear' }, { lee: ['Máximo 15 €', 'Lo han visto 0 de 3', { no: 'regalas a' }] }, { toca: 'Ana' }, { lee: ['¿Eres Ana?', { no: 'regalas a' }] }, { pulsa: 'Ver a quién regalo' }, { lee: ['Ana, regalas a Luis|Ana, regalas a Eva', { no: 'Ana, regalas a Ana' }] }, { pulsa: 'Ocultar' }, { lee: ['Lo han visto 1 de 3', { no: 'regalas a' }] }, { pulsa: 'Sortear de nuevo' }, { envia: 'Separar', valores: { a: 'Ana', b: 'Luis' } }, { pulsa: 'Sortear' }, { lee: ['Ana y Luis', { efecto: 'di' }, { no: 'Lo han visto' }] }] },
      { con: { gente: ['Ana', 'Luis', 'Eva', 'Iker'], vetos: [{ a: 'Ana', b: 'Luis' }, { a: 'Eva', b: 'Iker' }] }, pasos: [{ pulsa: 'Sortear' }, { toca: 'Luis' }, { pulsa: 'Ver a quién regalo' }, { lee: ['regalas a Eva|regalas a Iker'] }] },
      { con: { gente: ['Ana', 'Luis'] }, lee: ['Hacen falta al menos tres'] },
    ],
  },
  {
    id: 'bingo',
    pide: ['Canta los números del bingo', 'Un bingo para jugar en familia', 'Bombo de bingo de noventa bolas', 'Vamos a jugar al bingo, saca bolas', 'Dame un cartón de bingo', 'Que vaya cantando un número cada pocos segundos', 'Lotería de casa con línea y bingo'],
    para: 'Bingo de 90 bolas: canta los números a mano o solo cada pocos segundos, enseña los que han salido y da un cartón.',
    ajusta: { cada_: 'segundos entre bola y bola cuando va solo', en_alto: 'false si no quieren que los diga en voz alta' },
    invento: {
      nombre: 'Bingo', icono: '🎱', resumen: 'Bombo de noventa bolas y tu cartón',
      datos: { salidos: [], cada_: 5, en_alto: true, solo_: false, carton: [], marcados: [], linea_dada: false, dibujos: CARTONES },
      calculos: { bola: "cuenta(salidos) > 0 ? salidos[-1] : 0", quedan_: '90 - cuenta(salidos)', apodo: "bola == 15 ? ', la niña bonita' : bola == 22 ? ', los dos patitos' : bola == 33 ? ', la edad de Cristo' : bola == 90 ? ', el abuelo' : ''",
        hay_linea: 'cuenta(carton) > 0 y alguna(rango(0, 2), todas(trozo(carton, fila * 9, fila * 9 + 9), fila == 0 o contiene(marcados, fila)))', hay_bingo: 'cuenta(carton) > 0 y todas(carton, fila == 0 o contiene(marcados, fila))' },
      cronos: { bombo: { segundos: 'cada_', al_terminar: 'bola_del_bombo' } },
      acciones: {
        sacar_bola: [{ si: 'quedan_ > 0', haz: [{ anade: 'salidos', valor: 'elige(filtra(rango(1, 90), no contiene(salidos, fila)))' }, { suena: 'toque' }, { si: 'en_alto', haz: [{ di: 'El {bola}{apodo}' }] }] }],
        bola_del_bombo: [{ crono: 'bombo', orden: 'reinicia' }, { haz: 'sacar_bola' }, { si: 'solo_ y quedan_ > 0', haz: [{ crono: 'bombo', orden: 'empieza' }] }],
        ir_solo: [{ pon: 'solo_', valor: 'verdadero' }, { haz: 'bola_del_bombo' }],
        parar: [{ pon: 'solo_', valor: 'falso' }, { crono: 'bombo', orden: 'reinicia' }],
        partida_nueva: [{ haz: 'parar' }, ...cero('salidos', 'marcados', 'linea_dada')],
        carton_nuevo: [
          { pon: 'carton', valor: 'mapa(rango(0, 8), ordena(primeros(baraja(rango(max(fila * 10, 1), fila == 8 ? 90 : fila * 10 + 9)), 3)))' },
          { pon: 'carton', valor: "mapa(parte(elige(dibujos), ''), fila == 1 ? carton[resto(indice, 9)][suelo(indice / 9)] : 0)" }, { vacia: 'marcados' }, { vacia: 'linea_dada' },
        ],
        marcar: [{ si: 'no vacio(fila) y fila > 0', haz: [
          { si: 'contiene(marcados, fila)', haz: [{ quita: 'marcados', donde: 'fila == fuera' }], sino: [{ anade: 'marcados', valor: 'fila' }, { suena: 'toque' },
            { si: 'hay_bingo', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Bingo!' }], sino: [{ si: 'hay_linea y no linea_dada', haz: [{ pon: 'linea_dada', valor: 'verdadero' }, { suena: 'campana' }, { di: '¡Línea!' }] }] }] },
        ] }],
      },
      cuerpo: { forma: 'texto', texto: "{bola > 0 ? bola : '¿?'}" },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Bombo', piezas: [
            fila(boton('Sacar bola', 'sacar_bola', { estilo: 'grande', si: 'no solo_', activo: 'quedan_ > 0' }), boton('Que vaya solo', 'ir_solo', { estilo: 'grande', tono: 'azul', si: 'no solo_', activo: 'quedan_ > 0' }), boton('Parar', 'parar', { estilo: 'grande', tono: 'coral', si: 'solo_' })),
            nota("{quedan_ == 0 ? 'Han salido todas' : cuenta(salidos) < 2 ? 'Quedan ' + quedan_ + ' bolas' : 'Antes: ' + junta(trozo(invierte(salidos), 1, 6)) + '. Quedan ' + quedan_}"),
            { tipo: 'rejilla', de: 'rango(1, 90)', columnas: 10, tono: "fila == bola ? 'luz' : contiene(salidos, fila) ? 'verde' : 'suave'" },
          ] },
          { titulo: 'Mi cartón', piezas: [
            texto("{hay_bingo ? '¡Bingo!' : hay_linea ? '¡Línea!' : 'Toca los números que vayan saliendo'}", { tono: 'luz', si: 'cuenta(carton) > 0' }),
            { tipo: 'rejilla', de: 'carton', columnas: 9, texto: "{fila == 0 ? '' : fila}", tono: "contiene(marcados, fila) y fila > 0 ? 'verde' : 'normal'", activo: 'fila > 0', toca: 'marcar', si: 'cuenta(carton) > 0' },
            boton("{cuenta(carton) > 0 ? 'Otro cartón' : 'Dame un cartón'}", 'carton_nuevo'),
          ] },
          { titulo: 'Ajustes', piezas: [contador('cada_', 'Segundos entre bolas', 2, 30), { tipo: 'interruptor', dato: 'en_alto', etiqueta: 'Cantar los números en voz alta' }, boton('Partida nueva', 'partida_nueva')] },
        ] },
      ],
      como_se_usa: 'Toca sacar bola, o que vaya solo y yo las canto.',
    },
    pruebas: [
      { con: { cada_: 3 }, lee: ['¿?', 'Quedan 90 bolas'], pasos: [{ pulsa: 'Sacar bola' }, { lee: ['Quedan 89 bolas', { efecto: 'di' }] }, { pulsa: 'Que vaya solo' }, { lee: ['Quedan 88'] }, { espera: 3 }, { espera: 3 }, { lee: ['Quedan 86'] }, { pulsa: 'Parar' }, { espera: 20 }, { lee: ['Quedan 86'] }, { pulsa: 'Dame un cartón' }, { lee: ['Toca los números'] }, { pulsa: 'Partida nueva' }, { lee: ['Quedan 90 bolas'] }, { pulsa: 'Otro cartón' }, { lee: ['Toca los números'] }] },
      { con: { en_alto: false }, pasos: [...veces(90, { pulsa: 'Sacar bola' }), { lee: ['Han salido todas'] }] },
    ],
  },
  {
    id: 'reloj_ajedrez',
    pide: ['Un reloj de ajedrez', 'Reloj para dos jugadores, cinco minutos cada uno', 'Partida rápida de ajedrez de 3 más 2', 'Cronómetro doble por turnos', 'Reloj de ajedrez de diez minutos con incremento', 'Tiempo para cada jugador en el Scrabble'],
    para: 'Reloj doble por turnos: el tiempo de cada jugador solo corre en el suyo, con segundos de más por jugada.',
    ajusta: { minutos: 'minutos para cada uno', extra: 'segundos que se suman por jugada', uno: 'quien empieza (blancas)', dos: 'el otro (negras)' },
    invento: {
      nombre: 'Reloj de ajedrez', icono: '♟️', resumen: 'El tiempo de cada jugador, por turnos',
      datos: { minutos: 10, extra: 0, uno: 'Blancas', dos: 'Negras', q_uno: 600, q_dos: 600, turno: 0, jugadas: 0, pierde: 0, dado_: false },
      calculos: { corre: 'en_marcha(reloj_uno) o en_marcha(reloj_dos)' },
      cronos: { reloj_uno: { segundos: 'dado_ ? q_uno : minutos * 60', al_terminar: [{ pon: 'pierde', valor: '1' }, { haz: 'se_acabo' }] }, reloj_dos: { segundos: 'dado_ ? q_dos : minutos * 60', al_terminar: [{ pon: 'pierde', valor: '2' }, { haz: 'se_acabo' }] } },
      acciones: {
        se_acabo: [{ crono: 'reloj_uno', orden: 'para' }, { crono: 'reloj_dos', orden: 'para' }, { suena: 'fanfarria' }, { vibra: true }, { di: 'Se acabó el tiempo. Gana {pierde == 1 ? dos : uno}' }],
        empezar: [{ si: 'pierde == 0 y no corre', haz: [
          { si: 'turno == 0', haz: [{ pon: 'q_uno', valor: 'minutos * 60' }, { pon: 'q_dos', valor: 'minutos * 60' }, { pon: 'dado_', valor: 'verdadero' }, { pon: 'turno', valor: '1' }] },
          { si: 'turno == 1', haz: [{ crono: 'reloj_uno', orden: 'empieza' }], sino: [{ crono: 'reloj_dos', orden: 'empieza' }] },
        ] }],
        ya_he_jugado: [{ si: 'corre y pierde == 0', haz: [
          { si: 'turno == 1', haz: [{ pon: 'q_uno', valor: 'quedan(reloj_uno) + extra' }, { crono: 'reloj_uno', orden: 'reinicia' }, { pon: 'turno', valor: '2' }, { crono: 'reloj_dos', orden: 'empieza' }],
            sino: [{ pon: 'q_dos', valor: 'quedan(reloj_dos) + extra' }, { crono: 'reloj_dos', orden: 'reinicia' }, { pon: 'turno', valor: '1' }, { crono: 'reloj_uno', orden: 'empieza' }] },
          suma('jugadas'), { suena: 'tic' },
        ] }],
        pausa: [{ crono: 'reloj_uno', orden: 'para' }, { crono: 'reloj_dos', orden: 'para' }],
        a_cero: [...cero('turno', 'jugadas', 'pierde', 'dado_'), { crono: 'reloj_uno', orden: 'reinicia' }, { crono: 'reloj_dos', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'texto', texto: "{duracion(turno == 2 ? techo(quedan(reloj_dos)) : techo(quedan(reloj_uno)))}" },
      pantalla: [
        grande("{pierde > 0 ? '¡Gana ' + (pierde == 1 ? dos : uno) + '!' : turno == 0 ? 'Empieza ' + uno : 'Juega ' + (turno == 1 ? uno : dos)}", { tono: "pierde > 0 ? 'luz' : turno == 2 ? 'azul' : 'verde'" }),
        boton("{corre ? 'Ya he jugado' : turno == 0 ? 'Empezar' : 'Seguir'}", [{ si: 'corre', haz: 'ya_he_jugado', sino: 'empezar' }], { estilo: 'grande', si: 'pierde == 0', tono: "turno == 2 ? 'azul' : 'verde'" }),
        boton('Otra partida', 'a_cero', { estilo: 'principal', si: 'pierde > 0' }),
        fila({ tipo: 'crono', crono: 'reloj_uno', etiqueta: '{uno}', botones: false }, { tipo: 'crono', crono: 'reloj_dos', etiqueta: '{dos}', botones: false }),
        fila(boton('Pausa', 'pausa', { activo: 'corre' }), boton('A cero', 'a_cero', { activo: 'turno > 0' })),
        { tipo: 'grupo', titulo: 'La partida', si: 'turno == 0', piezas: [
          contador('minutos', 'Minutos para cada uno', 1, 180), contador('extra', 'Segundos más por jugada', 0, 60),
          fila({ tipo: 'campo', dato: 'uno', etiqueta: 'Empieza' }, { tipo: 'campo', dato: 'dos', etiqueta: 'Contra' }),
        ] },
        nota("{jugadas == 1 ? '1 jugada' : jugadas + ' jugadas'}", { si: 'jugadas > 0' }),
      ],
      como_se_usa: 'Toca el botón grande cada vez que acabes tu jugada.',
    },
    pruebas: [
      { con: { minutos: 3, extra: 2, uno: 'Ana', dos: 'Luis' }, lee: ['Empieza Ana', 'Ana: 03:00', 'Luis: 03:00'],
        pasos: [{ pulsa: 'Empezar' }, { espera: 10 }, { pulsa: 'Ya he jugado' }, { lee: ['Ana: 02:52', 'Luis: 03:00 (en marcha)', 'Juega Luis'] }, { espera: 60 }, { pulsa: 'Ya he jugado' }, { lee: ['Luis: 02:02', 'Ana: 02:52 (en marcha)', '2 jugadas'] }, { pulsa: 'Pausa' }, { espera: 100 }, { lee: ['Ana: 02:52', 'Seguir'] }, { pulsa: 'Seguir' }, { espera: 172 }, { lee: ['¡Gana Luis!', { efecto: 'di' }] }, { pulsa: 'Otra partida' }, { lee: ['Empieza Ana', 'Luis: 03:00'] }] },
    ],
  },
  {
    id: 'tanteo_mus',
    pide: ['Lleva el tanteo del mus', 'Apunta las piedras y amarracos', 'Partida de mus a cuarenta', 'Marcador de mus al mejor de tres juegos', 'Contar piedras del mus entre nosotros y ellos', 'Órdago: apunta que ganamos el juego'],
    para: 'Tanteo del mus: piedras, amarracos, juegos y órdago entre dos parejas, a 40 o a 30.',
    ajusta: { uno: 'una pareja', dos: 'la otra', meta: 'piedras de cada juego: 40 o 30', juegos: 'juegos para ganar la partida' },
    invento: {
      nombre: 'Tanteo de mus', icono: '🃏', resumen: 'Piedras, amarracos y juegos',
      datos: { uno: 'Nosotros', dos: 'Ellos', meta: 40, juegos: 2, a: 0, b: 0, ja: 0, jb: 0, apuntes: [] },
      calculos: { gana_juego: 'a >= meta ? 1 : b >= meta ? 2 : 0', gana: 'ja >= juegos ? 1 : jb >= juegos ? 2 : 0', cual_: "gana_juego == 1 ? uno : dos" },
      acciones: {
        piedras_primero: [{ si: 'gana_juego == 0 y no vacio(fila)', haz: [{ anade: 'apuntes', fila: { de: '1', van: 'a' } }, { pon: 'a', valor: 'min(a + fila, meta)' }, { haz: 'mira' }] }],
        piedras_segundo: [{ si: 'gana_juego == 0 y no vacio(fila)', haz: [{ anade: 'apuntes', fila: { de: '2', van: 'b' } }, { pon: 'b', valor: 'min(b + fila, meta)' }, { haz: 'mira' }] }],
        ordago_primero: [{ si: 'gana_juego == 0', haz: [{ anade: 'apuntes', fila: { de: '1', van: 'a' } }, { pon: 'a', valor: 'meta' }, { haz: 'mira' }] }],
        ordago_segundo: [{ si: 'gana_juego == 0', haz: [{ anade: 'apuntes', fila: { de: '2', van: 'b' } }, { pon: 'b', valor: 'meta' }, { haz: 'mira' }] }],
        mira: [{ si: 'gana_juego == 1', haz: [suma('ja')] }, { si: 'gana_juego == 2', haz: [suma('jb')] }, { si: 'gana_juego > 0', haz: [{ suena: 'fanfarria' }, { si: 'gana > 0', haz: [{ celebra: true }] }, { di: "{gana > 0 ? '¡Partida para ' : 'Juego para '}{cual_}" }] }],
        deshacer: [{ si: 'cuenta(apuntes) > 0', haz: [
          { si: 'gana_juego == 1', haz: [{ pon: 'ja', valor: 'max(ja - 1, 0)' }] }, { si: 'gana_juego == 2', haz: [{ pon: 'jb', valor: 'max(jb - 1, 0)' }] },
          { si: 'apuntes[-1].de == 1', haz: [{ pon: 'a', valor: 'apuntes[-1].van' }], sino: [{ pon: 'b', valor: 'apuntes[-1].van' }] }, { quita: 'apuntes', fila: '-1' },
        ] }],
        siguiente_juego: [{ si: 'gana > 0', haz: cero('ja', 'jb') }, ...cero('a', 'b', 'apuntes')],
        de_cero: cero('a', 'b', 'ja', 'jb', 'apuntes'),
      },
      cuerpo: { forma: 'texto', texto: '{a}-{b}' },
      pantalla: [
        grande("{gana > 0 ? '¡Partida para ' + cual_ + '!' : 'Juego para ' + cual_}", { tono: 'luz', si: 'gana_juego > 0' }),
        boton("{gana > 0 ? 'Otra partida' : 'Siguiente juego'}", 'siguiente_juego', { estilo: 'principal', si: 'gana_juego > 0' }),
        ...[['uno', 'a', 'primero', 'verde'], ['dos', 'b', 'segundo', 'azul']].flatMap(([n, x, q, tono]) => [
          texto(`{${n}}: {suelo(${x} / 5) == 1 ? '1 amarraco' : suelo(${x} / 5) + ' amarracos'} y {resto(${x}, 5) == 1 ? '1 piedra' : resto(${x}, 5) + ' piedras'}`, { tono, si: 'gana_juego == 0' }),
          { tipo: 'rejilla', de: '[1, 2, 3, 4, 5, 6]', columnas: 6, texto: '+{fila}', tono: `'${tono}'`, toca: `piedras_${q}`, si: 'gana_juego == 0' },
        ]),
        { ...fila(boton('Órdago {uno}', 'ordago_primero'), boton('Órdago {dos}', 'ordago_segundo')), si: 'gana_juego == 0' },
        fila(cifra('Juegos {uno}', 'ja', { tono: 'verde' }), cifra('Juegos {dos}', 'jb', { tono: 'azul' })),
        boton('Deshacer lo último', 'deshacer', { activo: 'cuenta(apuntes) > 0' }),
        { tipo: 'grupo', titulo: 'La partida', piezas: [
          fila({ tipo: 'campo', dato: 'uno', etiqueta: 'Una pareja' }, { tipo: 'campo', dato: 'dos', etiqueta: 'La otra' }),
          { tipo: 'opciones', dato: 'meta', etiqueta: 'Piedras por juego', opciones: [30, 40] }, contador('juegos', 'Juegos para ganar', 1, 5), boton('Empezar de cero', 'de_cero', { estilo: 'suave' }),
        ] },
      ],
      como_se_usa: 'Suma piedras a cada pareja. Yo las paso a amarracos.',
    },
    pruebas: [
      { con: { juegos: 2 }, lee: ['Nosotros: 0 amarracos y 0 piedras', 'Órdago Ellos'], pasos: [{ casilla: 5 }, { casilla: 1 }, { lee: ['8-0', 'Nosotros: 1 amarraco y 3 piedras'] }, { casilla: 4, rejilla: 1 }, { lee: ['8-5', 'Ellos: 1 amarraco y 0 piedras'] }, { pulsa: 'Deshacer lo último' }, { lee: ['8-0'] }, { pulsa: 'Órdago Ellos' }, { lee: ['Juego para Ellos', 'Juegos Ellos: 1', '8-40'] }, { pulsa: 'Deshacer lo último' }, { lee: ['8-0', 'Juegos Ellos: 0'] }, { pulsa: 'Órdago Ellos' }, { pulsa: 'Siguiente juego' }, { lee: ['0-0', 'Juegos Ellos: 1'] }, { pulsa: 'Órdago Ellos' }, { lee: ['¡Partida para Ellos!', { efecto: 'celebra' }] }, { pulsa: 'Otra partida' }, { lee: ['Juegos Ellos: 0'] }] },
      { con: { meta: 30 }, pasos: [...veces(5, { casilla: 5 }), { lee: ['30-0', 'Juego para Nosotros'] }] },
    ],
  },
  {
    id: 'tanteo_brisca_tute',
    pide: ['Apunta las manos de la brisca', 'Tanteo del tute con las cuarenta y las veinte', 'Partida de brisca entre Ana y Luis', 'Cuenta los puntos del tute', 'Llevar la cuenta jugando a la baraja española', 'Brisca al mejor de cinco', 'He hecho 70 en la brisca, ¿quién gana?'],
    para: 'Brisca o tute entre dos jugadores o parejas: pones lo que suma uno y calcula lo del otro, con cantes y diez de últimas en el tute.',
    ajusta: { juego: '«Brisca» o «Tute»', uno: 'un jugador o pareja', dos: 'el otro', meta: 'manos ganadas para llevarse la partida' },
    invento: {
      nombre: 'Brisca y tute', icono: '🃏', resumen: 'Manos ganadas, cantes y diez de últimas',
      datos: { juego: 'Brisca', uno: 'Nosotros', dos: 'Ellos', meta: 3, cartas: 60, ultimas: 1, canta_a: 0, canta_b: 0, manos: [] },
      calculos: {
        ta: "cartas + (juego == 'Tute' ? canta_a + (ultimas == 1 ? 10 : 0) : 0)", tb: "120 - cartas + (juego == 'Tute' ? canta_b + (ultimas == 2 ? 10 : 0) : 0)",
        ma: 'cuenta(manos, ma_ > mb_)', mb: 'cuenta(manos, mb_ > ma_)', gana: 'ma >= meta ? 1 : mb >= meta ? 2 : 0',
      },
      acciones: {
        apuntar_mano: [{ si: 'gana == 0', haz: [{ anade: 'manos', fila: { ma_: 'ta', mb_: 'tb' } }, { pon: 'cartas', valor: '60' }, ...cero('canta_a', 'canta_b'), { si: 'gana > 0', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Gana {gana == 1 ? uno : dos}!' }], sino: [{ suena: 'bien' }] }] }],
        otra_partida: [...cero('manos', 'canta_a', 'canta_b'), { pon: 'cartas', valor: '60' }],
      },
      cuerpo: { forma: 'balanza', izquierda: 'gana > 0 ? ma : ta', derecha: 'gana > 0 ? mb : tb', nombre_izquierda: '{uno}', nombre_derecha: '{dos}' },
      pantalla: [
        grande('¡Gana {gana == 1 ? uno : dos}!', { tono: 'luz', si: 'gana > 0' }),
        boton('Otra partida', 'otra_partida', { estilo: 'principal', si: 'gana > 0' }),
        { tipo: 'deslizador', dato: 'cartas', min: 0, max: 120, etiqueta: 'Cartas de {uno}', valor: '{cartas}', si: 'gana == 0' },
        contador('cartas', 'Afinar', 0, 120, 1, { si: 'gana == 0' }),
        { tipo: 'opciones', dato: 'ultimas', etiqueta: 'Diez de últimas para', opciones: [{ texto: 'Los primeros', valor: 1 }, { texto: 'Los segundos', valor: 2 }], si: "gana == 0 y juego == 'Tute'" },
        { ...fila(contador('canta_a', 'Canta {uno}', 0, 100, 20), contador('canta_b', 'Canta {dos}', 0, 100, 20)), si: "gana == 0 y juego == 'Tute'" },
        boton("{ta == tb ? 'Apuntar empate' : 'Apuntar mano para ' + (ta > tb ? uno : dos)}", 'apuntar_mano', { estilo: 'principal', si: 'gana == 0' }),
        fila(cifra('Manos de {uno}', 'ma', { tono: 'verde' }), cifra('Manos de {dos}', 'mb', { tono: 'azul' })),
        { tipo: 'lista', de: 'invierte(manos)', texto: "{ma_ == mb_ ? 'Empate' : ma_ > mb_ ? uno : dos}", derecha: '{ma_} a {mb_}', quitar: true, vacia: 'Mueve los puntos y apunta la mano' },
        { tipo: 'grupo', titulo: 'La partida', piezas: [
          { tipo: 'opciones', dato: 'juego', opciones: ['Brisca', 'Tute'] }, fila({ tipo: 'campo', dato: 'uno', etiqueta: 'Unos' }, { tipo: 'campo', dato: 'dos', etiqueta: 'Otros' }), contador('meta', 'Manos para ganar', 1, 10),
          nota('As, 11. Tres, 10. Rey, 4. Caballo, 3. Sota, 2. En total, 120.'),
        ] },
      ],
      como_se_usa: 'Pon lo que suman tus cartas; lo de los otros sale solo.',
    },
    pruebas: [
      { con: { uno: 'Ana', dos: 'Luis', meta: 2 }, lee: ['Ana', 'Luis', 'Apuntar empate'], pasos: [{ pon: 'Afinar', valor: 72 }, { lee: ['(cuerpo: balanza 72 48', 'Apuntar mano para Ana'] }, { pulsa: 'Apuntar mano para Ana' }, { lee: ['72 a 48', 'Manos de Ana: 1'] }, { pulsa: 'Apuntar empate' }, { lee: ['60 a 60', 'Manos de Ana: 1', 'Manos de Luis: 0'] }, { pon: 'Afinar', valor: 61 }, { pulsa: 'Apuntar mano para Ana' }, { lee: ['¡Gana Ana!', { efecto: 'celebra' }] }, { quita: '61 a 59' }, { lee: [{ no: '¡Gana' }] }] },
      // tute: 50 + 40 = 90; los otros 70 + 10 = 80
      { con: { juego: 'Tute' }, pasos: [{ pon: 'Afinar', valor: 50 }, { pon: 'Canta Nosotros', valor: 40 }, { pon: 'Diez de últimas para', valor: 2 }, { lee: ['balanza 90 80', 'Apuntar mano para Nosotros'] }] },
    ],
  },
  {
    id: 'puntos_uno',
    pide: ['Puntos del UNO', 'Lleva la cuenta de las partidas de UNO', 'Jugamos al uno hasta 500 puntos', 'Suma las cartas que les quedan a los demás en el UNO', 'Cuánto valen los comodines del uno', 'Marcador para el juego de cartas UNO'],
    para: 'Puntos del UNO: quien se queda sin cartas suma las de los demás, hasta 500.',
    ajusta: { jugadores: 'quiénes juegan: [{"nombre":"Ana"}]', meta: 'puntos para ganar (500)' },
    invento: {
      nombre: 'Puntos del UNO', icono: '🟥', resumen: 'Quien acaba suma las cartas de los demás',
      datos: { jugadores: [{ nombre: 'Jugador 1' }, { nombre: 'Jugador 2' }, { nombre: 'Jugador 3' }], meta: 500, rondas: [], numeros: 0, de_veinte: 0, de_cincuenta: 0 },
      calculos: {
        vale_: 'numeros + de_veinte * 20 + de_cincuenta * 50',
        tabla_: 'mapa(jugadores, [nombre, suma(filtra(rondas, quien == fuera.nombre), puntos)])', lider: 'el_mayor(tabla_, fila[1])', fin: 'cuenta(tabla_) > 0 y lider[1] >= meta',
      },
      acciones: {
        gana_la_ronda: [{ si: 'no fin y no vacio(fila) y vale_ > 0', haz: [{ anade: 'rondas', fila: { quien: 'fila.nombre', puntos: 'vale_' } }, ...cero('numeros', 'de_veinte', 'de_cincuenta'), { si: 'fin', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Gana {lider[0]}!' }], sino: [{ suena: 'bien' }] }] }],
        otra_partida: cero('rondas', 'numeros', 'de_veinte', 'de_cincuenta'),
      },
      cuerpo: { forma: 'montones', de: 'tabla_', valor: 'fila[1]', etiqueta: '{fila[0]}', texto: '{fila[1]}' },
      pantalla: [
        grande('¡Gana {lider[0]}!', { tono: 'luz', si: 'fin' }),
        boton('Otra partida', 'otra_partida', { estilo: 'principal', si: 'fin' }),
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Ronda', piezas: [
            nota("{fin ? 'Partida terminada en ' + cuenta(rondas) + ' rondas' : 'Cartas que les quedan a los demás'}"),
            contador('numeros', 'Los números suman', 0, 500, 1, { si: 'no fin' }), contador('de_veinte', 'Roba dos, salta, cambio', 0, 30, 1, { si: 'no fin' }), contador('de_cincuenta', 'Comodines', 0, 10, 1, { si: 'no fin' }),
            texto("{vale_ > 0 ? 'Son ' + vale_ + ' puntos. ¿Quién ha acabado?' : 'Pon las cartas y toca a quien ha acabado'}", { tono: 'luz', si: 'no fin' }),
            { tipo: 'rejilla', de: 'jugadores', columnas: '2', texto: '{nombre}', activo: 'vale_ > 0', toca: 'gana_la_ronda', si: 'no fin' },
          ] },
          { titulo: 'Rondas', piezas: [{ tipo: 'lista', de: 'invierte(rondas)', texto: '{quien}', derecha: '{puntos}', quitar: true, vacia: 'Todavía no hay rondas' }] },
          { titulo: 'Jugadores', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ si: "todas(jugadores, contiene(nombre, 'Jugador '))", haz: [{ vacia: 'jugadores' }] }, { anade: 'jugadores', fila: { nombre: 'nuevo' } }] },
            { tipo: 'lista', de: 'jugadores', texto: '{nombre}', quitar: true }, contador('meta', 'Puntos para ganar', 50, 2000, 50),
          ] },
        ] },
      ],
      como_se_usa: 'Suma lo que les queda a los demás y toca a quien se ha quedado sin cartas.',
    },
    pruebas: [
      { con: { jugadores: ['Ana', 'Luis'], meta: 200 }, lee: ['Ana 0', 'Luis 0'], pasos: [{ pon: 'Los números suman', valor: 17 }, { pon: 'Roba dos, salta, cambio', valor: 2 }, { pon: 'Comodines', valor: 1 }, { lee: ['Son 107 puntos'] }, { toca: 'Ana' }, { lee: ['Ana 107', 'Ana · 107'] }, { pon: 'Comodines', valor: 2 }, { toca: 'Ana' }, { lee: ['¡Gana Ana!', 'Ana 207', { efecto: 'celebra' }] }, { quita: '100' }, { lee: ['Ana 107', { no: '¡Gana' }] }] },
    ],
  },
  ...[
    {
      id: 'continental', nombre: 'Continental', icono: '🎴', resumen: 'Las siete rondas y los puntos de cada uno',
      pide: ['Tanteo del continental', 'Jugamos al continental, apunta los puntos por ronda', 'Qué toca en cada ronda del continental: tríos y escaleras', 'Marcador de cartas de siete rondas donde gana quien menos tiene', 'Lleva las rondas de la carioca o continental', 'Puntos del rummy continental'],
      para: 'Continental: qué hay que hacer en cada una de las siete rondas y los puntos de cada uno; gana quien tenga menos.',
      extra: { ajusta: {}, datos: {} }, mas: [], al_deshacer: (haz) => haz,
      fin: 'ronda > 7',
      toca_: "['Dos tríos', 'Un trío y una escalera', 'Dos escaleras', 'Tres tríos', 'Dos tríos y una escalera', 'Un trío y dos escaleras', 'Tres escaleras'][min(ronda, 7) - 1]",
      arriba: { tono: 'luz', si: 'no fin', t: 'Ronda {ronda} de 7: {minusculas(toca_)}' },
      ajustes: [nota('Cada uno suma las cartas que le quedan en la mano; quien cierra, cero. Trío: tres iguales. Escalera: cuatro seguidas del mismo palo.')],
      vivos: 'jugadores', ganador: 'el_menor(jugadores, total).nombre', como_se_usa: 'Al acabar la ronda, pon los puntos de cada uno y ciérrala.',
      pruebas: [
        { con: { jugadores: ['Ana', 'Luis', 'Eva'] }, lee: ['Ronda 1 de 7: dos tríos', 'Ana'], pasos: [{ pon: 'Ana', valor: 25 }, { pon: 'Luis', valor: 10 }, { pulsa: 'Cerrar ronda' }, { lee: ['Ronda 2 de 7: un trío y una escalera', 'Ana 25', 'Luis 10', 'Eva 0'] }, { pulsa: 'Deshacer ronda' }, { lee: ['Ronda 1 de 7', 'Ana 0'] }, ...veces(6, 0).flatMap(() => [{ pon: 'Eva', valor: 5 }, { pon: 'Ana', valor: 20 }, { pulsa: 'Cerrar ronda' }]), { pon: 'Luis', valor: 31 }, { lee: ['Ronda 7 de 7: tres escaleras'] }, { pulsa: 'Cerrar ronda' }, { lee: ['¡Gana Eva!', 'Ana 120', 'Luis 31', 'Eva 30', { efecto: 'celebra' }] }, { pulsa: 'Otra partida' }, { lee: ['Ronda 1 de 7', 'Ana 0'] }] },
      ],
    },
    {
      id: 'chinchon', nombre: 'Chinchón', icono: '🍶', resumen: 'Quien pasa del límite, fuera',
      pide: ['Puntos del chinchón', 'Jugamos al chinchón hasta cien', 'Tanteo del chinchón con eliminados', 'Quien pase de cien queda fuera, apunta las cartas', 'Menos diez para el que cierra, lleva la cuenta', 'He hecho chinchón'],
      para: 'Chinchón: puntos por ronda, menos diez al cerrar con todo ligado, y quien pasa del límite queda eliminado.',
      extra: { ajusta: { limite: 'puntos a los que se elimina (100)' }, datos: { limite: 100, campeon: '' } },
      mas: [{ tipo: 'formulario', si: 'no fin y cuenta(vivos) > 0', campos: [{ id: 'quien', etiqueta: '¿Alguien ha hecho chinchón?', tipo: 'opciones', opciones: 'vivos.nombre', inicial: 'vivos[0].nombre' }], boton: '¡Chinchón!', al_enviar: [{ pon: 'campeon', valor: 'quien' }, { celebra: true }, { suena: 'fanfarria' }, { di: '¡Chinchón! Gana {campeon}' }] }],
      al_deshacer: (haz) => [{ si: "campeon != ''", haz: [{ vacia: 'campeon' }], sino: haz }],
      fin: "campeon != '' o (cuenta(jugadores) > 1 y ronda > 1 y cuenta(vivos) <= 1)",
      toca_: "''", arriba: { tono: 'luz', si: 'no fin', t: 'Ronda {ronda}. Al pasar de {limite}, fuera' },
      ajustes: [contador('limite', 'Fuera al pasar de', 25, 200, 25), nota('Quien cierra con las siete cartas ligadas se apunta -10. Con chinchón, siete seguidas del mismo palo, se gana la partida.')],
      vivos: 'filtra(jugadores, total <= limite)', ganador: "campeon != '' ? campeon : (cuenta(vivos) > 0 ? vivos[0] : el_menor(jugadores, total)).nombre", como_se_usa: 'Pon los puntos de cada uno al acabar la ronda. Quien cierra bien, menos diez.',
      pruebas: [
        { con: { jugadores: ['Ana', 'Luis', 'Eva'], limite: 50 }, lee: ['Al pasar de 50, fuera'], pasos: [{ pon: 'Ana', valor: -10 }, { pon: 'Luis', valor: 51 }, { pon: 'Eva', valor: 50 }, { pulsa: 'Cerrar ronda' }, { lee: ['Luis fuera', 'Ana -10', 'Eva 50', { no: '¡Gana' }] }, { pon: 'Eva', valor: 1 }, { pulsa: 'Cerrar ronda' }, { lee: ['¡Gana Ana!', { efecto: 'celebra' }] }, { pulsa: 'Deshacer ronda' }, { lee: ['Ronda 2', { no: '¡Gana' }] }, { envia: '¡Chinchón!', valores: { quien: 'Eva' } }, { lee: ['¡Gana Eva!', { efecto: 'di' }] }, { pulsa: 'Deshacer ronda' }, { lee: ['Ronda 2', { no: '¡Gana' }] }, { envia: '¡Chinchón!', valores: { quien: 'Eva' } }, { pulsa: 'Otra partida' }, { lee: ['Ronda 1.', 'Ana 0'] }] },
      ],
    },
  ].map((x) => ({
    id: x.id, pide: x.pide, para: x.para, ajusta: { jugadores: 'quiénes juegan: [{"nombre":"Ana"}]', ...x.extra.ajusta },
    invento: {
      nombre: x.nombre, icono: x.icono, resumen: x.resumen,
      datos: { jugadores: ['1', '2', '3'].map((n) => ({ nombre: `Jugador ${n}`, total: 0, puntos: 0 })), ronda: 1, historia: [], ...x.extra.datos },
      calculos: { vivos: x.vivos, fin: x.fin, ...(x.toca_ !== "''" && { toca_: x.toca_ }), ganador: x.ganador },
      acciones: {
        cerrar_ronda: [{ si: 'no fin y cuenta(jugadores) > 0', haz: [
          { anade: 'historia', valor: 'mapa(jugadores, total)' }, { cada: 'jugadores', haz: [{ pon: 'jugadores', fila: 'indice', campo: 'total', valor: 'total + puntos' }, { pon: 'jugadores', fila: 'indice', campo: 'puntos', valor: '0' }] }, suma('ronda'),
          { si: 'fin', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Gana {ganador}!' }], sino: [{ suena: 'bien' }] },
        ] }],
        deshacer_ronda: x.al_deshacer([{ si: 'cuenta(historia) > 0', haz: [{ cada: 'jugadores', haz: [{ pon: 'jugadores', fila: 'indice', campo: 'total', valor: 'numero(historia[-1][indice])' }] }, { quita: 'historia', fila: '-1' }, { pon: 'ronda', valor: 'max(ronda - 1, 1)' }] }]),
        otra_partida: [{ cada: 'jugadores', haz: [{ pon: 'jugadores', fila: 'indice', campo: 'total', valor: '0' }, { pon: 'jugadores', fila: 'indice', campo: 'puntos', valor: '0' }] }, { vacia: 'historia' }, { pon: 'ronda', valor: '1' }, ...(x.id === 'chinchon' ? [{ vacia: 'campeon' }] : [])],
      },
      cuerpo: { forma: 'montones', de: 'jugadores', valor: 'total', etiqueta: '{nombre}', texto: x.id === 'chinchon' ? "{total > limite ? 'fuera' : total}" : '{total}' },
      pantalla: [
        grande('¡Gana {ganador}!', { tono: 'luz', si: 'fin' }),
        texto(x.arriba.t, { tono: x.arriba.tono, si: x.arriba.si }),
        boton('Cerrar ronda', 'cerrar_ronda', { estilo: 'principal', si: 'no fin', activo: 'cuenta(jugadores) > 0' }),
        boton('Otra partida', 'otra_partida', { estilo: 'principal', si: 'fin' }),
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Puntos', piezas: [
            { tipo: 'repite', de: 'vivos', vacia: 'Añade a los jugadores', si: 'no fin', piezas: [{ tipo: 'contador', dato: 'fila.puntos', etiqueta: '{nombre}', min: '-50', max: '500', paso: 5 }] },
            { tipo: 'formulario', si: 'no fin y cuenta(vivos) > 0', campos: [{ id: 'quien', etiqueta: 'O escríbelos: a', tipo: 'opciones', opciones: 'vivos.nombre', inicial: 'vivos[0].nombre' }, { id: 'cuantos', etiqueta: 'Puntos', tipo: 'numero' }], boton: 'Poner', al_enviar: [{ pon: 'jugadores', fila: 'posicion(jugadores, nombre == quien)', campo: 'puntos', valor: 'cuantos' }] },
            ...x.mas,
            boton('Deshacer ronda', 'deshacer_ronda', { activo: x.id === 'chinchon' ? "cuenta(historia) > 0 o campeon != ''" : 'cuenta(historia) > 0' }),
          ] },
          { titulo: 'Jugadores', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ si: "todas(jugadores, contiene(nombre, 'Jugador ')) y ronda == 1", haz: [{ vacia: 'jugadores' }] }, { anade: 'jugadores', fila: { nombre: 'nuevo', total: '0', puntos: '0' } }] },
            { tipo: 'lista', de: 'jugadores', texto: '{nombre}', quitar: true, vacia: 'Sin jugadores' },
          ] },
          { titulo: 'Reglas', piezas: [...x.ajustes, boton('Empezar de cero', 'otra_partida', { estilo: 'suave' })] },
        ] },
      ],
      como_se_usa: x.como_se_usa,
    },
    pruebas: x.pruebas,
  })),
  {
    id: 'turnos_parchis',
    pide: ['Dado y turnos para el parchís', 'Tenemos el tablero del parchís, lleva los turnos', 'A quién le toca en el parchís', 'Tira el dado del parchís y avísame si repito', 'Parchís con tres seises a casa', 'Hemos perdido el dado y somos cuatro al parchís'],
    para: 'Solo dado y turnos, para jugar al parchís con el tablero de casa: avisa del cinco, del seis que repite y de los tres seises. No trae tablero: para jugar aquí, el parchís.',
    ajusta: { jugadores: 'quiénes juegan, en orden: [{"nombre":"Ana"}]' },
    invento: {
      nombre: 'Turnos de parchís', icono: '🎲', resumen: 'El dado, los turnos y las reglas del seis',
      datos: { jugadores: ['Amarillo', 'Azul', 'Rojo', 'Verde'].map((nombre) => ({ nombre, fuera_: false })), turno: 0, sale: 5, seises: 0, tiro: '', dice: '' },
      calculos: { quien: 'jugadores[turno].nombre' },
      acciones: {
        tirar: [{ si: 'cuenta(jugadores) > 0', haz: [
          { pon: 'sale', valor: 'azar(1, 6)' }, { pon: 'tiro', valor: 'quien' }, { suena: 'toque' }, { vibra: true },
          { si: 'sale == 6', haz: [suma('seises'), { si: 'seises >= 3', haz: [{ pon: 'dice', valor: "'Tercer seis: tu última ficha movida vuelve a casa'" }, { suena: 'mal' }, { di: '¡Tres seises, {quien}! A casa' }, { haz: 'pasar_turno' }], sino: [{ pon: 'dice', valor: "(jugadores[turno].fuera_ ? 'Cuenta siete' : 'Mueve seis') + ' y vuelve a tirar'" }] }],
            sino: [{ pon: 'dice', valor: "sale == 5 ? 'Saca ficha si te queda alguna en casa; si no, mueve cinco' : 'Mueve ' + ['una', 'dos', 'tres', 'cuatro'][sale - 1]" }, { haz: 'pasar_turno' }] },
        ] }],
        pasar_turno: [{ vacia: 'seises' }, { pon: 'turno', valor: 'resto(turno + 1, max(cuenta(jugadores), 1))' }],
        empezar_de_cero: cero('turno', 'seises', 'tiro', 'dice'),
      },
      cuerpo: { forma: 'dado', valor: 'sale' },
      pantalla: [
        texto('{tiro}: {dice}', { si: "tiro != ''", tono: "contiene(dice, 'vuelve a') ? 'luz' : 'normal'" }),
        grande("{cuenta(jugadores) == 0 ? 'Añade a los jugadores' : seises > 0 ? 'Repite ' + quien : 'Le toca a ' + quien}", { tono: "['amarillo', 'azul', 'coral', 'verde'][resto(turno, 4)]" }),
        boton('Tirar', 'tirar', { estilo: 'grande', activo: 'cuenta(jugadores) > 0' }),
        nota('Comer ficha, cuenta veinte. Llegar a la meta, cuenta diez.'),
        boton('Saltar turno', 'pasar_turno', { activo: 'cuenta(jugadores) > 1' }),
        { tipo: 'grupo', titulo: 'Quién juega', piezas: [
          { tipo: 'repite', de: 'jugadores', piezas: [{ tipo: 'interruptor', dato: 'fila.fuera_', etiqueta: '{nombre}: todas las fichas fuera' }] },
          { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Otro jugador' }], boton: 'Añadir', al_enviar: [{ anade: 'jugadores', fila: { nombre: 'nuevo', fuera_: 'falso' } }] },
          { tipo: 'lista', de: 'jugadores', texto: '{nombre}', al_quitar: [{ quita: 'jugadores', fila: 'indice' }, { haz: 'empezar_de_cero' }] },
        ] },
      ],
      como_se_usa: 'Toca tirar. Te digo qué hacer y a quién le toca.',
    },
    pruebas: [
      { con: { jugadores: ['Ana', 'Luis'] }, lee: ['Le toca a Ana', 'Luis'], pasos: [{ pulsa: 'Tirar' }, { lee: ['Ana: Mueve|Ana: Saca ficha', 'Le toca a Luis|Repite Ana', { efecto: 'suena' }] }, { pulsa: 'Saltar turno' }, { lee: ['Le toca a Ana|Le toca a Luis'] }] },
    ],
  },
  {
    id: 'ajedrez',
    pide: ['Jugamos al ajedrez', 'Échame una partida de ajedrez', 'Un tablero de ajedrez para dos', 'Ajedrez contra el ente en fácil', 'Quiero darte jaque mate', 'Enséñame a mover las piezas del ajedrez'],
    para: 'Ajedrez completo con su tablero, contra el ente en tres niveles o entre dos personas: enroque, al paso, coronación, jaque mate y tablas. El reloj de ajedrez, con el tablero de casa, es otra.',
    ajusta: { contra_ente: 'verdadero contra el ente; falso, dos personas', nivel: 'Fácil, Normal o Difícil', color: 'Blancas o Negras, las de la persona', uno: 'la persona; si son dos, las blancas', dos: 'si son dos, las negras' },
    invento: deDos({
      nombre: 'Ajedrez', icono: '♟️', juego: 'ajedrez', resumen: 'Con todas las reglas, contra el ente o entre dos',
      reglas: 'Son tablas solas: la misma posición tres veces, cincuenta jugadas sin comer ni mover peón, o no tener con qué dar mate.',
      como_se_usa: 'Toca una pieza y luego dónde va, o dímelo: caballo a efe tres.',
    }),
    pruebas: [
      { lee: ['Te toca'], pasos: [{ dice: 'peón a e4' }, { lee: ['Juega el ente'] }, { ente: true }, { lee: ['Te toca'] }, { dice: 'caballo a efe tres' }, { ente: true }, { lee: ['Te toca'] }] },
      { con: { contra_ente: false, uno: 'Ana', dos: 'Luis' }, lee: ['Le toca a Ana'], pasos: [{ dice: 'f3' }, { dice: 'e5' }, { dice: 'g4' }, { dice: 'dama a h4' }, { lee: ['¡Gana Luis!', 'Jaque mate', 'Luis 1', 'Otra partida', { efecto: 'celebra' }] }, { otra: true }, { lee: ['Le toca a Ana', 'Luis 1'] }] },
      { con: { color: 'Negras', nivel: 'Fácil' }, lee: ['Juega el ente'], pasos: [{ ente: true }, { lee: ['Te toca'] }] },
    ],
  },
  {
    id: 'damas',
    pide: ['Jugamos a las damas', 'Una partida de damas españolas', 'Un tablero de damas para dos personas', 'Las damas contra el ente', 'Damas con captura obligatoria', 'Echamos unas damas'],
    para: 'Damas españolas con su tablero, contra el ente en tres niveles o entre dos personas: comer es obligatorio, lo máximo posible, y la dama vuela.',
    ajusta: { contra_ente: 'verdadero contra el ente; falso, dos personas', nivel: 'Fácil, Normal o Difícil', color: 'Blancas o Negras, las de la persona', uno: 'la persona; si son dos, las blancas', dos: 'si son dos, las negras' },
    invento: deDos({
      nombre: 'Damas', icono: '⚪', juego: 'damas', resumen: 'Damas españolas, contra el ente o entre dos',
      reglas: 'Damas españolas: es obligatorio comer, y lo más y mejor posible. El peón solo come hacia delante. Quien no puede mover, pierde.',
      como_se_usa: 'Toca una ficha y luego dónde va, o dímelo: de de tres a e cuatro.',
    }),
    pruebas: [
      { lee: ['Te toca'], pasos: [{ dice: 'de d3 a e4' }, { lee: ['Juega el ente'] }, { ente: true }, { lee: ['Te toca'] }] },
      { con: { contra_ente: false }, lee: ['Juegan blancas'], pasos: [{ dice: 'd3 e4' }, { lee: ['Juegan negras'] }] },
    ],
  },
  {
    id: 'parchis',
    pide: ['Jugamos al parchís', 'Un parchís con tablero', 'Parchís para cuatro', 'Echamos un parchís contra el ente', 'Quiero comer ficha y contar veinte', 'El tablero del parchís con dado y fichas'],
    para: 'Parchís español completo, con tablero, dado y fichas, de 2 a 4 jugadores, con el ente si quieren: cinco para salir, barreras, seguros, comer cuenta veinte, meta diez y tercer seis a casa.',
    ajusta: { jugadores: 'quiénes juegan, de 2 a 4: [{"nombre":"Ana"}]; el ente se llama «El ente»', nivel: 'Fácil, Normal o Difícil' },
    invento: deVarios({
      nombre: 'Parchís', icono: '🎲', juego: 'parchis', nivel: true, resumen: 'El de siempre, de 2 a 4 jugadores',
      reglas: 'Con cinco se sale. El seis repite, y vale siete con todas fuera; el tercero manda la última ficha a casa. Comer cuenta veinte, también al salir, y llegar a la meta, diez.',
      como_se_usa: 'Toca tirar y luego la ficha que quieras mover. También vale decirlo.',
    }),
    pruebas: [
      { con: { jugadores: ['Ana', 'Luis'] }, lee: ['Le toca a Ana', 'Luis'], pasos: [{ tira: true }, { lee: ['Ana', { efecto: 'suena' }] }] },
      { lee: ['Te toca'], pasos: [{ pulsa: 'Empezar de cero' }, { tira: true }] },
      { con: { jugadores: ['Ana'] }, lee: ['Hacen falta de 2 a 4 jugadores'], pasos: [{ pulsa: 'Que juegue el ente' }, { lee: ['Le toca a Ana'] }] },
    ],
  },
  {
    id: 'juego_oca',
    pide: ['Jugamos a la oca', 'De oca a oca y tiro porque me toca', 'El juego de la oca para Ana y Luis', 'Un juego de tablero para los niños', 'La oca con tablero y dado', 'Una partida de oca en familia'],
    para: 'El juego de la oca completo, con tablero, dado y fichas, de 2 a 4 jugadores, con el ente si quieren: ocas, puentes, posada, pozo, laberinto, cárcel y calavera.',
    ajusta: { jugadores: 'quiénes juegan, de 2 a 4: [{"nombre":"Ana"}]; el ente se llama «El ente»' },
    invento: deVarios({
      nombre: 'La oca', icono: '🦢', juego: 'oca', resumen: 'De oca a oca, con todas las casillas',
      reglas: 'Posada, un turno sin tirar. Cárcel, dos. Pozo, hasta que pase otro o tres turnos. Laberinto, a la 30. Calavera, a la 1. Hay que caer justo en la 63.',
      como_se_usa: 'Toca tirar y la ficha se mueve sola. Yo me sé las reglas.',
    }),
    pruebas: [
      { con: { jugadores: ['Ana', 'Luis'] }, lee: ['Le toca a Ana'], pasos: [{ tira: true }, { lee: ['Ana', { efecto: 'suena' }] }] },
      { lee: ['Te toca'], pasos: [{ tira: true }] },
    ],
  },
  {
    id: 'rosco_palabras',
    pide: ['El rosco de Pasapalabra', 'Un rosco con la A, con la B, con la C', 'Juego de definiciones por letras', 'Adivinar palabras de la A a la Z contra el reloj', 'Pasapalabra', 'Ponme un rosco de palabras'],
    para: 'Un rosco: una definición por cada letra, con tiempo, aciertos, fallos y pasar palabra. Para elegir entre respuestas, el trivial.',
    ajusta: { segundos: 'segundos para todo el rosco (150)' },
    invento: {
      nombre: 'El rosco', icono: '⭕', resumen: 'Una palabra por letra, de la A a la Z',
      datos: { segundos: 150, cual: 0, estados: [], van: 0, jugando: false, ultima: '', roscos: ROSCOS },
      calculos: {
        lista_: 'mapa(roscos[cual], parte(fila, \'|\'))', n: 'cuenta(lista_)', p: 'lista_[van]', bien: 'cuenta(estados, fila == 1)', mal_: 'cuenta(estados, fila == 2)',
        pendientes: 'cuenta(estados, fila == 0)', fin: 'cuenta(estados) > 0 y no jugando',
      },
      cronos: { tiempo: { segundos: 'segundos', al_terminar: 'se_acabo' } },
      acciones: {
        empezar: [{ si: 'no jugando', haz: [{ si: 'fin', haz: [{ pon: 'cual', valor: 'resto(cual + 1, cuenta(roscos))' }] }, { pon: 'estados', valor: 'repite(0, n)' }, ...cero('van', 'ultima'), { pon: 'jugando', valor: 'verdadero' }, { crono: 'tiempo', orden: 'reinicia' }, { crono: 'tiempo', orden: 'empieza' }] }],
        contestar: [{ si: "jugando y recorta(respuesta) != ''", haz: [
          { si: `${LLANO('respuesta')} == ${LLANO('p[1]')}`, haz: [{ pon: 'estados', fila: 'van', valor: '1' }, { pon: 'ultima', valor: "'¡Sí! ' + p[1]" }, { suena: 'bien' }], sino: [{ pon: 'estados', fila: 'van', valor: '2' }, { pon: 'ultima', valor: "'No. Era ' + p[1]" }, { suena: 'mal' }] },
          { haz: 'siguiente_letra' },
        ] }],
        pasapalabra: [{ si: 'jugando', haz: [{ vacia: 'ultima' }, { haz: 'siguiente_letra' }] }],
        siguiente_letra: [{ si: 'pendientes == 0', haz: 'se_acabo', sino: [{ pon: 'van', valor: 'busca(rango(van + 1, van + n), estados[resto(fila, n)] == 0)' }, { pon: 'van', valor: 'resto(van, n)' }] }],
        se_acabo: [{ pon: 'jugando', valor: 'falso' }, { crono: 'tiempo', orden: 'para' }, { suena: 'fanfarria' }, { si: 'bien == n', haz: [{ celebra: true }] }, { di: "{bien == n ? '¡Rosco completo!' : 'Has acertado ' + bien + ' de ' + n}" }],
      },
      cuerpo: { forma: 'texto', texto: "{jugando ? p[0] : cuenta(estados) == 0 ? 'A-Z' : bien + '/' + n}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{p[3] == 'c' ? 'Contiene la ' + p[0] + ': ' : ''}{p[2]}", si: 'jugando' },
        { tipo: 'formulario', si: 'jugando', campos: [{ id: 'respuesta', etiqueta: 'Tu respuesta' }], boton: 'Contestar', al_enviar: 'contestar' },
        boton('Pasapalabra', 'pasapalabra', { si: 'jugando' }),
        texto('{ultima}', { tono: "contiene(ultima, '¡Sí!') ? 'verde' : 'coral'", si: "jugando y ultima != ''" }),
        grande("{bien == n ? '¡Rosco completo!' : bien + ' bien, ' + mal_ + ' mal'}", { tono: 'luz', si: 'fin' }),
        boton("{fin ? 'Otro rosco' : 'Empezar'}", 'empezar', { estilo: 'grande', si: 'no jugando' }),
        { tipo: 'crono', crono: 'tiempo', botones: false, si: 'jugando' },
        { tipo: 'rejilla', de: 'lista_', columnas: 9, texto: '{fila[0]}', tono: "estados[indice] == 1 ? 'verde' : estados[indice] == 2 ? 'coral' : jugando y indice == van ? 'luz' : 'normal'" },
        { tipo: 'lista', de: 'lista_', texto: '{fila[1]}', detalle: '{fila[2]}', derecha: "{estados[indice] == 1 ? 'Bien' : estados[indice] == 2 ? 'Mal' : 'Sin decir'}", si: 'fin' },
        contador('segundos', 'Segundos', 30, 600, 30, { si: 'no jugando' }),
      ],
      como_se_usa: 'Toca empezar. Dime la palabra, o di «pasapalabra».',
    },
    pruebas: [
      { con: { segundos: 60 }, lee: ['A-Z', 'Empezar'], pasos: [{ pulsa: 'Empezar' }, { lee: ['Insecto que hace miel', '01:00'] }, { envia: 'Contestar', valores: { respuesta: 'abeja' } }, { lee: ['¡Sí! Abeja', 'texto B'] }, { envia: 'Contestar', valores: { respuesta: 'ballena' } }, { lee: ['No. Era Brújula'] }, { pulsa: 'Pasapalabra' }, { lee: ['texto D'] }, { espera: 60 }, { lee: ['1 bien, 1 mal', '1/25', 'Sin decir', { efecto: 'di' }] }, { pulsa: 'Otro rosco' }, { lee: ['texto A', { no: 'Insecto que hace miel' }] }] },
      { con: {}, pasos: [{ pulsa: 'Empezar' }, ...veces(25, { envia: 'Contestar', valores: { respuesta: 'x' } }), { lee: ['0 bien, 25 mal'] }] },
    ],
  },
  {
    id: 'mimica',
    pide: ['Juego de mímica por equipos', 'Películas para adivinar con gestos', 'Palabras para jugar al Pictionary', 'Dame cosas para representar sin hablar', 'Adivinar palabras por equipos con tiempo', 'Un juego de gestos para la familia', 'Palabras para dibujar y que las acierten'],
    para: 'Mímica o dibujo por equipos: una palabra o película, un minuto y punto por cada acierto.',
    ajusta: { uno: 'un equipo', dos: 'el otro', segundos: 'segundos por turno', tema: '«Todo», «Películas», «Acciones», «Animales» o «Objetos»', rondas: 'turnos de cada equipo' },
    invento: {
      nombre: 'Mímica', icono: '🎭', resumen: 'Gestos o dibujos por equipos, contra el reloj',
      datos: {
        uno: 'Equipo 1', dos: 'Equipo 2', segundos: 60, rondas: 4, tema: 'Todo', turno: 0, a: 0, b: 0, carta: '', momento: 'espera', dichas: [], aciertos: 0,
        mazos: Object.entries({
          'Películas': 'Titanic,El rey león,Tiburón,King Kong,Spiderman,Harry Potter,Star Wars,Buscando a Nemo,La sirenita,Indiana Jones,Frozen,Rocky,Avatar,Pinocho,El señor de los anillos,Los pájaros,Cars,Dumbo,Piratas del Caribe,Solo en casa,Mary Poppins,Superman,Los cazafantasmas,Forrest Gump,Aladdín',
          'Acciones': 'Freír un huevo,Cambiar un pañal,Planchar,Conducir un autobús,Pescar,Hacer una maleta,Montar a caballo,Poner una lavadora,Tocar el violín,Tender la ropa,Escalar,Hacerse un selfi,Ordeñar una vaca,Poner gasolina,Bailar flamenco,Torear,Patinar sobre hielo,Montar un mueble,Hacer yoga,Colgar un cuadro,Pelar gambas,Buscar las llaves,Remar,Pasear al perro,Comer espaguetis',
          'Animales': 'Canguro,Pingüino,Cangrejo,Gorila,Flamenco,Serpiente,Caracol,Elefante,Mosquito,Gallina,Pulpo,Perezoso,Jirafa,Rana,Camello,Pavo real,Tortuga,Murciélago,Oso,Conejo',
          'Objetos': 'Paraguas,Tostadora,Tijeras,Bicicleta,Ascensor,Cepillo de dientes,Cafetera,Semáforo,Mando de la tele,Aspiradora,Paracaídas,Yoyó,Sacacorchos,Hamaca,Guitarra,Lavadora,Escalera,Patinete,Balanza,Ventilador',
        }).map(([tema_, t]) => ({ tema_, cartas: t.split(',') })),
      },
      calculos: { quien: 'resto(turno, 2) == 0 ? uno : dos', fin: 'turno >= rondas * 2', disponibles: "tema == 'Todo' ? une(mazos[0].cartas, mazos[1].cartas, mazos[2].cartas, mazos[3].cartas) : busca(mazos, tema_ == tema).cartas" },
      cronos: { tiempo: { segundos: 'segundos', al_terminar: 'tiempo_cumplido' } },
      acciones: {
        sacar_carta: [{ si: 'todas(disponibles, contiene(dichas, fila))', haz: [{ vacia: 'dichas' }] }, { pon: 'carta', valor: 'elige(filtra(disponibles, no contiene(dichas, fila)))' }, { anade: 'dichas', valor: 'carta' }],
        empezar_turno: [{ si: "momento == 'espera' y no fin", haz: [{ vacia: 'aciertos' }, { haz: 'sacar_carta' }, { pon: 'momento', valor: "'juega'" }, { crono: 'tiempo', orden: 'reinicia' }, { crono: 'tiempo', orden: 'empieza' }] }],
        acertada: [{ si: "momento == 'juega'", haz: [{ si: 'resto(turno, 2) == 0', haz: [suma('a')], sino: [suma('b')] }, suma('aciertos'), { suena: 'bien' }, { haz: 'sacar_carta' }] }],
        pasar: [{ si: "momento == 'juega'", haz: [{ haz: 'sacar_carta' }] }],
        tiempo_cumplido: [{ si: "momento == 'juega'", haz: [{ pon: 'momento', valor: "'espera'" }, { crono: 'tiempo', orden: 'reinicia' }, suma('turno'), { suena: 'campana' }, { vibra: true }, { si: 'fin', haz: [{ celebra: true }, { di: "{a == b ? '¡Empate!' : '¡Gana ' + (a > b ? uno : dos) + '!'}" }], sino: [{ di: '¡Tiempo! Ahora, {quien}' }] }] }],
        otra_partida: [...cero('turno', 'a', 'b', 'aciertos'), { pon: 'momento', valor: "'espera'" }, { crono: 'tiempo', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'texto', texto: '{a}-{b}' },
      pantalla: [
        grande("{fin ? (a == b ? '¡Empate!' : '¡Gana ' + (a > b ? uno : dos) + '!') : momento == 'juega' ? carta : 'Turno de ' + quien}", { tono: "fin o momento == 'juega' ? 'luz' : resto(turno, 2) == 0 ? 'verde' : 'azul'" }),
        nota("{turno > 0 ? 'Último turno: ' + aciertos + (aciertos == 1 ? ' acierto. ' : ' aciertos. ') : ''}Que mire la pantalla solo quien hace los gestos", { si: "momento == 'espera' y no fin" }),
        { tipo: 'crono', crono: 'tiempo', etiqueta: '{quien}', botones: false, si: "momento == 'juega'" },
        { ...fila(boton('Acertada', 'acertada', { estilo: 'grande', tono: 'verde' }), boton('Pasar', 'pasar', { estilo: 'grande', tono: 'amarillo' })), si: "momento == 'juega'" },
        boton('Empezar turno', 'empezar_turno', { estilo: 'grande', si: "momento == 'espera' y no fin" }),
        boton('Otra partida', 'otra_partida', { estilo: 'grande', si: 'fin' }),
        { tipo: 'grupo', titulo: 'La partida', si: "momento == 'espera'", piezas: [
          { tipo: 'opciones', dato: 'tema', opciones: ['Todo', 'Películas', 'Acciones', 'Animales', 'Objetos'] },
          contador('segundos', 'Segundos por turno', 15, 180, 15), contador('rondas', 'Turnos de cada equipo', 1, 10), fila({ tipo: 'campo', dato: 'uno', etiqueta: 'Un equipo' }, { tipo: 'campo', dato: 'dos', etiqueta: 'El otro' }), boton('Empezar de cero', 'otra_partida', { estilo: 'suave' }),
        ] },
      ],
      como_se_usa: 'Uno mira la palabra y hace gestos. Toca acertada cada vez que la saquen.',
    },
    pruebas: [
      { con: { uno: 'Chicos', dos: 'Chicas', rondas: 1, segundos: 30, tema: 'Animales' }, lee: ['Turno de Chicos', '0-0'], pasos: [{ pulsa: 'Empezar turno' }, { lee: ['00:30', 'Acertada'] }, { pulsa: 'Acertada' }, { pulsa: 'Pasar' }, { pulsa: 'Acertada' }, { lee: ['2-0'] }, { espera: 30 }, { lee: ['Turno de Chicas', 'Último turno: 2 aciertos', { efecto: 'di' }] }, { pulsa: 'Empezar turno' }, { pulsa: 'Acertada' }, { espera: 30 }, { lee: ['¡Gana Chicos!', '2-1', { efecto: 'celebra' }] }, { pulsa: 'Otra partida' }, { lee: ['0-0', 'Turno de Chicos'] }] },
    ],
  },
  {
    id: 'siete_y_media',
    pide: ['Jugamos a las siete y media', 'Siete y media contra ti', 'Un juego de cartas de plantarse sin pasarse', 'Me planto o pido carta', 'Cartas españolas contra el ente', 'Una partida rápida de cartas'],
    para: 'Las siete y media con baraja española contra el ente, que hace de banca. Sin dinero.',
    ajusta: {},
    invento: {
      nombre: 'Siete y media', icono: '🃏', resumen: 'Contra la banca, con baraja española',
      datos: { mazo: [], tuyas: [], suyas: [], momento: 'inicio', ganadas: 0, perdidas: 0 },
      calculos: {
        // cada carta es un número del 0 al 39: el palo son las decenas; de sota a rey, media
        tu_: 'suma(tuyas, resto(fila, 10) < 7 ? resto(fila, 10) + 1 : 0.5)', su_: 'suma(suyas, resto(fila, 10) < 7 ? resto(fila, 10) + 1 : 0.5)',
        gana_: "tu_ > 7.5 ? 'banca' : su_ > 7.5 o tu_ > su_ ? 'tu' : 'banca'",
      },
      acciones: {
        repartir: [{ pon: 'mazo', valor: 'baraja(rango(0, 39))' }, { pon: 'tuyas', valor: '[mazo[0]]' }, { quita: 'mazo', fila: '0' }, { vacia: 'suyas' }, { pon: 'momento', valor: "'juega'" }, { suena: 'toque' }],
        carta: [{ si: "momento == 'juega'", haz: [{ anade: 'tuyas', valor: 'mazo[0]' }, { quita: 'mazo', fila: '0' }, { suena: 'toque' }, { si: 'tu_ > 7.5', haz: 'acaba', sino: [{ si: 'tu_ == 7.5', haz: 'me_planto' }] }] }],
        me_planto: [{ si: "momento == 'juega'", haz: [{ cada: 'rango(1, 14)', haz: [{ si: 'su_ < tu_ y su_ < 7.5', haz: [{ anade: 'suyas', valor: 'mazo[0]' }, { quita: 'mazo', fila: '0' }] }] }, { haz: 'acaba' }] }],
        acaba: [{ pon: 'momento', valor: "'fin'" }, { si: "gana_ == 'tu'", haz: [suma('ganadas'), { celebra: true }, { suena: 'fanfarria' }, { di: '¡Ganas tú!' }], sino: [suma('perdidas'), { suena: 'mal' }, { di: "{tu_ > 7.5 ? 'Te has pasado' : 'Gana la banca'}" }] }],
      },
      cuerpo: { forma: 'texto', texto: "{momento == 'inicio' ? '7½' : num(tu_)}" },
      pantalla: [
        grande("{momento == 'fin' ? (tu_ > 7.5 ? 'Te has pasado' : gana_ == 'tu' ? (su_ > 7.5 ? '¡Ganas! Me he pasado con ' + num(su_) : '¡Ganas! Yo tengo ' + num(su_)) : 'Gana la banca con ' + num(su_)) : momento == 'juega' ? '¿Carta o te plantas?' : 'Acércate a siete y media sin pasarte'}", { tono: "momento != 'fin' ? 'luz' : gana_ == 'tu' ? 'verde' : 'coral'" }),
        { tipo: 'rejilla', de: 'tuyas', columnas: '3', texto: NAIPE, tono: "['amarillo', 'coral', 'azul', 'verde'][suelo(fila / 10)]", si: "momento != 'inicio'" },
        { ...fila(boton('Carta', 'carta', { estilo: 'grande', tono: 'verde' }), boton('Me planto', 'me_planto', { estilo: 'grande', tono: 'coral' })), si: "momento == 'juega'" },
        boton("{momento == 'fin' ? 'Otra mano' : 'Repartir'}", 'repartir', { estilo: 'grande', si: "momento != 'juega'" }),
        texto('Mis cartas', { si: "momento == 'fin' y cuenta(suyas) > 0" }),
        { tipo: 'rejilla', de: 'suyas', columnas: '3', texto: NAIPE, tono: "['amarillo', 'coral', 'azul', 'verde'][suelo(fila / 10)]", si: "momento == 'fin' y cuenta(suyas) > 0" },
        fila(cifra('Tú', 'ganadas', { tono: 'verde' }), cifra('La banca', 'perdidas', { tono: 'coral' })),
        nota('Del uno al siete, lo que marcan. Sota, caballo y rey, media. Si empatamos, gana la banca.'),
      ],
      como_se_usa: 'Toca repartir. Pide carta o plántate, sin pasarte de siete y media.',
    },
    pruebas: [
      { lee: ['7½', 'Repartir'], pasos: [{ pulsa: 'Repartir' }, { lee: ['¿Carta o te plantas?', 'de oros|de copas|de espadas|de bastos'] }, { pulsa: 'Me planto' }, { lee: ['¡Ganas!|Gana la banca', 'Mis cartas', 'Otra mano'] }, { pulsa: 'Otra mano' }, { lee: ['¿Carta o te plantas?', { no: 'Mis cartas' }] }] },
    ],
  },
  {
    id: 'stop_letras',
    pide: ['Jugamos al stop', 'Tutti frutti, saca una letra', 'Nombre, animal, cosa y ciudad con una letra', 'Letra al azar para jugar al basta', 'El juego de escribir palabras que empiecen por una letra', 'Alto el lápiz con puntos y tiempo'],
    para: 'Stop o tutti frutti: sale una letra, categorías, tiempo y puntos de cada uno. Cada cual escribe en su papel.',
    ajusta: { jugadores: 'quiénes juegan: [{"nombre":"Ana"}]', categorias: 'categorías: ["Nombre","Animal"]', segundos: 'segundos por ronda; 0 sin tiempo' },
    invento: {
      nombre: 'Stop', icono: '✍️', resumen: 'Una letra, varias categorías y a correr',
      datos: { jugadores: [{ nombre: 'Jugador 1', puntos: 0 }, { nombre: 'Jugador 2', puntos: 0 }], categorias: ['Nombre', 'Animal', 'Comida', 'Ciudad o país', 'Objeto', 'Oficio'], segundos: 90, letra: '', letras: [], escribiendo: false },
      calculos: { libres: "filtra(parte('ABCDEFGHIJLMNOPRSTV', ''), no contiene(letras, fila))", lider: 'el_mayor(jugadores, puntos)' },
      cronos: { tiempo: { segundos: 'segundos', al_terminar: 'stop' } },
      acciones: {
        otra_letra: [{ si: 'cuenta(libres) == 0', haz: [{ vacia: 'letras' }] }, { pon: 'letra', valor: 'elige(libres)' }, { anade: 'letras', valor: 'letra' }, { pon: 'escribiendo', valor: 'verdadero' }, { crono: 'tiempo', orden: 'reinicia' }, { crono: 'tiempo', orden: 'empieza' }, { suena: 'campana' }, { di: 'Con la {letra}. ¡Ya!' }],
        stop: [{ si: 'escribiendo', haz: [{ pon: 'escribiendo', valor: 'falso' }, { crono: 'tiempo', orden: 'para' }, { suena: 'fanfarria' }, { vibra: true }, { di: '¡Stop! Lápices arriba' }] }],
        partida_nueva: [{ cada: 'jugadores', haz: [{ pon: 'jugadores', fila: 'indice', campo: 'puntos', valor: '0' }] }, ...cero('letra', 'letras', 'escribiendo'), { crono: 'tiempo', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'texto', texto: "{letra == '' ? '¿?' : letra}" },
      pantalla: [
        { tipo: 'crono', crono: 'tiempo', botones: false, si: 'escribiendo y segundos > 0' },
        boton('¡Stop!', 'stop', { estilo: 'grande', tono: 'coral', si: 'escribiendo' }),
        boton("{letra == '' ? 'Sacar letra' : 'Otra letra'}", 'otra_letra', { estilo: 'grande', si: 'no escribiendo' }),
        { tipo: 'rejilla', de: 'categorias', columnas: '2', si: 'escribiendo o letra == \'\'' },
        { tipo: 'grupo', titulo: "Puntos", si: "no escribiendo y letra != ''", piezas: [
          nota('Diez por palabra buena, cinco si la tiene alguien más'),
          { tipo: 'repite', de: 'jugadores', piezas: [{ tipo: 'contador', dato: 'fila.puntos', etiqueta: '{nombre}', min: 0, paso: 5 }] },
          texto('Va ganando {lider.nombre}', { tono: 'luz', si: 'cuenta(jugadores, puntos == lider.puntos) == 1' }),
        ] },
        { tipo: 'grupo', titulo: 'La partida', si: 'no escribiendo', piezas: [
          { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Otro jugador' }], boton: 'Añadir jugador', al_enviar: [{ si: "todas(jugadores, contiene(nombre, 'Jugador ') y puntos == 0)", haz: [{ vacia: 'jugadores' }] }, { anade: 'jugadores', fila: { nombre: 'nuevo', puntos: '0' } }] },
          { tipo: 'lista', de: 'jugadores', texto: '{nombre}', quitar: true },
          { tipo: 'formulario', campos: [{ id: 'otra_', etiqueta: 'Otra categoría' }], boton: 'Añadir categoría', al_enviar: [{ anade: 'categorias', valor: 'otra_' }] },
          { tipo: 'lista', de: 'categorias', texto: '{fila}', quitar: true },
          contador('segundos', 'Segundos (0, sin tiempo)', 0, 300, 15), boton('Partida nueva', 'partida_nueva', { estilo: 'suave' }),
        ] },
      ],
      como_se_usa: 'Saco una letra y cada uno escribe en su papel. Quien acabe grita stop.',
    },
    pruebas: [
      { con: { jugadores: ['Ana', 'Luis'], segundos: 60, categorias: ['Marca', 'Río'] }, lee: ['¿?', 'Marca', 'Río'], pasos: [{ pulsa: 'Sacar letra' }, { lee: ['01:00', '¡Stop!', 'Marca', { efecto: 'di' }] }, { pulsa: '¡Stop!' }, { pon: 'Ana', valor: 20 }, { pon: 'Luis', valor: 15 }, { lee: ['Va ganando Ana'] }, { pulsa: 'Otra letra' }, { espera: 60 }, { lee: ['Otra letra', 'Ana: 20', { efecto: 'suena' }] }, { pulsa: 'Partida nueva' }, { lee: ['¿?', { no: 'Va ganando' }] }] },
    ],
  },
];
