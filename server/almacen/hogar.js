// La casa, el coche y las aficiones. Cómo se escribe una herramienta: docs/inventos/almacen.md

// Atajos para no repetir lo mismo en cada pantalla.
const boton = (texto, haz, mas) => ({ tipo: 'boton', texto, haz, ...mas });
const cifra = (etiqueta, valor, mas) => ({ tipo: 'cifra', etiqueta, valor, ...mas });
const fila = (...piezas) => ({ tipo: 'fila', piezas });
const grupo = (titulo, ...piezas) => ({ tipo: 'grupo', titulo, piezas });
const pestanas = (o) => ({ tipo: 'pestanas', pestanas: Object.entries(o).map(([titulo, piezas]) => ({ titulo, piezas })) });
const contador = (dato, etiqueta, min, max, mas) => ({ tipo: 'contador', dato, etiqueta, min, max, ...mas });
const DIAS = "['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']";
/** «Hoy», «Mañana», «En 3 días» o «Hace 2 días». */
const cuandoEs = (f) => `(dias_entre(hoy(), ${f}) == 0 ? 'Hoy' : dias_entre(hoy(), ${f}) == 1 ? 'Mañana' : dias_entre(hoy(), ${f}) == -1 ? 'Ayer' : dias_entre(hoy(), ${f}) > 0 ? 'En ' + dias_entre(hoy(), ${f}) + ' días' : 'Hace ' + -dias_entre(hoy(), ${f}) + ' días')`;
/** Los días que le quedan a algo que se hace cada tantos; sin apuntar, ninguno. */
const LE_QUEDAN = '(vacio(ultima) ? 0 : max(0, cada - dias_entre(ultima, hoy())))';
const TONO_TOCA = "vacio(ultima) o suma_dias(ultima, cada) == hoy() ? 'luz' : suma_dias(ultima, cada) < hoy() ? 'coral' : 'normal'";
const ORDEN_TOCA = "vacio(ultima) ? '0' : suma_dias(ultima, cada)";

/** Lo que se tira en cada sitio. */
const RESIDUOS = Object.entries({
  Amarillo: ['Botellas de plástico', 'Latas de conserva y de bebida', 'Briks de leche, zumo y caldo', 'Bolsas de plástico', 'Envases de yogur', 'Bandejas de corcho blanco', 'Papel de aluminio y film', 'Aerosoles y desodorantes vacíos', 'Tapas y tapones de metal o plástico', 'Botes de champú y detergente'],
  Azul: ['Cajas de cartón plegadas', 'Periódicos y revistas', 'Folios, sobres y cuadernos', 'Bolsas y envoltorios de papel', 'Hueveras de cartón', 'Caja de pizza limpia'],
  Verde: ['Botellas de vidrio', 'Tarros y frascos de vidrio', 'Frascos de colonia'],
  Marrón: ['Restos de comida', 'Cáscaras de fruta, huevo y marisco', 'Posos de café e infusiones', 'Servilletas y papel de cocina sucios', 'Tapones de corcho', 'Flores y hojas secas', 'Cartón manchado de comida'],
  Resto: ['Pañales, compresas y tampones', 'Toallitas húmedas', 'Colillas', 'Polvo de barrer', 'Arena del gato', 'Platos y tazas rotos', 'Copas y vasos de cristal rotos', 'Tiques de la compra', 'Cepillos de dientes y cuchillas'],
  'Punto limpio': ['Pilas y baterías', 'Bombillas y fluorescentes', 'Aparatos eléctricos y móviles', 'Aceite de cocina usado', 'Pintura y disolventes', 'Muebles y colchones', 'Escombros de una obra pequeña', 'Espejos y cristal de ventana', 'Cartuchos de tinta', 'Radiografías'],
  Farmacia: ['Medicinas caducadas o que sobran', 'Cajas y envases de medicinas'],
  'Contenedor de ropa': ['Ropa, zapatos y bolsos', 'Sábanas y mantas'],
}).flatMap(([sitio, cosas]) => cosas.map((residuo) => ({ residuo, sitio })));

/** Meses de siembra (o plantación) y de recogida al aire libre en la España templada. */
const HUERTO = [
  ['Acelga', [3, 4, 5, 6, 7, 8, 9], [5, 6, 7, 8, 9, 10, 11, 12]], ['Ajo', [10, 11, 12, 1], [6, 7]], ['Albahaca', [3, 4, 5], [6, 7, 8, 9]], ['Berenjena', [2, 3, 4], [7, 8, 9, 10]],
  ['Brócoli', [5, 6, 7, 8], [10, 11, 12, 1, 2]], ['Calabacín', [4, 5, 6], [6, 7, 8, 9]], ['Calabaza', [4, 5], [9, 10, 11]], ['Cebolla', [9, 10, 2, 3], [5, 6, 7, 8]], ['Coliflor', [5, 6, 7, 8], [10, 11, 12, 1, 2]],
  ['Espinaca', [8, 9, 10, 2, 3], [10, 11, 12, 1, 2, 3, 4, 5]], ['Fresa', [9, 10], [4, 5, 6]], ['Guisante', [10, 11, 2], [3, 4, 5]], ['Haba', [10, 11], [3, 4, 5]], ['Judía verde', [4, 5, 6, 7], [6, 7, 8, 9, 10]],
  ['Lechuga', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]], ['Maíz', [4, 5], [8, 9]], ['Melón', [4, 5], [7, 8, 9]], ['Patata', [2, 3, 4, 8], [6, 7, 8, 11]], ['Pepino', [4, 5, 6], [7, 8, 9]],
  ['Perejil', [2, 3, 4, 5, 6, 7, 8, 9], [4, 5, 6, 7, 8, 9, 10, 11]], ['Pimiento', [2, 3, 4], [7, 8, 9, 10]], ['Puerro', [2, 3, 4, 5], [9, 10, 11, 12, 1, 2]], ['Rábano', [2, 3, 4, 5, 6, 7, 8, 9, 10], [3, 4, 5, 6, 7, 8, 9, 10, 11]],
  ['Remolacha', [3, 4, 5, 6, 7], [6, 7, 8, 9, 10, 11]], ['Repollo', [5, 6, 7, 8], [10, 11, 12, 1, 2, 3]], ['Sandía', [4, 5], [7, 8, 9]], ['Tomate', [2, 3, 4], [7, 8, 9]], ['Zanahoria', [2, 3, 4, 5, 6, 7, 8, 9], [5, 6, 7, 8, 9, 10, 11, 12]],
].map(([cultivo, siembra, cosecha]) => ({ cultivo, siembra, cosecha }));
const MESES = "['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']";

/** Cada acorde, de la sexta cuerda a la primera: el traste que se pisa, 0 al aire, x no se toca. */
const ACORDES = Object.entries({
  Do: 'x32010', 'Do m': 'x35543', 'Do 7': 'x32310', Re: 'xx0232', 'Re m': 'xx0231', 'Re 7': 'xx0212', Mi: '022100', 'Mi m': '022000', 'Mi 7': '020100', Fa: '133211', 'Fa m': '133111', 'Fa 7': '131211',
  Sol: '320003', 'Sol m': '355333', 'Sol 7': '320001', La: 'x02220', 'La m': 'x02210', 'La 7': 'x02020', Si: 'x24442', 'Si m': 'x24432', 'Si 7': 'x21202',
}).map(([acorde, dibujo]) => ({ acorde, dibujo }));

export const titulo = 'Casa y aficiones';
export const icono = '🏡';
export default [
  {
    id: 'riego_plantas',
    pide: ['Cuándo toca regar las plantas', 'Llevar el riego de mis macetas', 'Se me mueren las plantas porque olvido echarles agua', 'El poto cada semana y el cactus una vez al mes', 'Apunta que hoy he regado la orquídea', 'Calendario de riego', 'Qué plantas tienen sed'],
    para: 'Cada planta con los días entre riegos, para ver cuáles tienen sed. No es para el huerto ni para sembrar.',
    ajusta: { plantas: 'las plantas y cada cuántos días se riegan; ultima, en AAAA-MM-DD, o "" si no se sabe: [{"planta":"Poto","cada":7,"ultima":""}]' },
    invento: {
      nombre: 'Riego de plantas', icono: '🪴', resumen: 'Qué plantas tienen sed y cuándo regar cada una',
      datos: { plantas: [] },
      calculos: { con_sed: `filtra(plantas, ${LE_QUEDAN} == 0)` },
      acciones: { regar_las_que_tocan: [{ cada: 'con_sed', haz: [{ pon: 'plantas', fila: 'fila', campo: 'ultima', valor: 'hoy()' }] }, { suena: 'bien' }] },
      cuerpo: { forma: 'montones', de: `ordena(plantas, ${LE_QUEDAN})`, valor: LE_QUEDAN, etiqueta: '{planta}', texto: `{${LE_QUEDAN} == 0 ? 'sed' : ${LE_QUEDAN} + ' d'}` },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(con_sed) == 0 ? 'Hoy no hay que regar' : 'Riega hoy: ' + junta(con_sed.planta)}", tono: "cuenta(con_sed) == 0 ? 'verde' : 'luz'", si: 'cuenta(plantas) > 0' },
        boton('Ya las he regado', 'regar_las_que_tocan', { estilo: 'principal', si: 'cuenta(con_sed) > 0' }),
        { tipo: 'lista', de: `ordena(plantas, ${ORDEN_TOCA})`, texto: '{planta}', detalle: "{cada == 1 ? 'Cada día' : 'Cada ' + cada + ' días'} · {vacio(ultima) ? 'sin apuntar' : 'regada ' + fecha(ultima)}", derecha: `{vacio(ultima) ? '' : ${cuandoEs('suma_dias(ultima, cada)')}}`, tono: TONO_TOCA, toca: [{ pon: 'plantas', fila: 'fila', campo: 'ultima', valor: 'hoy()' }, { suena: 'toque' }], quitar: true, vacia: 'Añade tu primera planta' },
        { tipo: 'texto', estilo: 'nota', texto: 'Toca una planta cuando la riegues. En invierno casi todas piden la mitad de agua.', si: 'cuenta(plantas) > 0' },
        { tipo: 'formulario', campos: [{ id: 'planta', etiqueta: 'Planta' }, { id: 'cada', etiqueta: 'Cada (días)', tipo: 'numero', inicial: '7' }], boton: 'Añadir', al_enviar: [{ anade: 'plantas', fila: { planta: 'planta', cada: 'max(1, redondea(cada))', ultima: "''" } }] },
      ],
      como_se_usa: 'Dime qué plantas tienes y cada cuánto se riegan, y tócalas al regarlas.',
    },
    pruebas: [{
      con: { plantas: [{ planta: 'Poto', cada: 7, ultima: '$hoy-3' }, { planta: 'Orquídea', cada: 10, ultima: '$hoy-12' }, { planta: 'Cactus', cada: 30, ultima: '' }] },
      lee: ['Riega hoy: Orquídea, Cactus', 'Poto 4 d', 'Orquídea sed', '1. Cactus', 'Hace 2 días', 'En 4 días'],
      pasos: [{ toca: 'Orquídea' }, { lee: ['Riega hoy: Cactus', 'Orquídea 10 d', 'En 10 días'] }, { pulsa: 'Ya las he regado' }, { lee: ['Hoy no hay que regar', 'Cactus 30 d'] }, { envia: 'Añadir', valores: { planta: 'Helecho', cada: 3 } }, { lee: ['Riega hoy: Helecho'] }],
    }],
  },
  {
    id: 'mascota',
    pide: ['Cuidados de mi perro', 'Cuándo le tocan las vacunas al gato', 'Apunta los paseos y las comidas de Toby', 'Quién ha dado de comer a la mascota hoy', 'Desparasitar a la perra y visitas al veterinario', 'Cartilla del cachorro', 'Llevar el peso de mi conejo'],
    para: 'Una mascota: comidas y paseos de hoy, vacunas y veterinario con su fecha, y el peso.',
    ajusta: { nombre_mascota: 'cómo se llama', animal: 'un emoji: 🐶 🐱 🐰 🐦 🐹 🐢', comidas: 'comidas al día', paseos: 'paseos al día; 0 si no sale', citas: 'vacunas, desparasitar, veterinario, con fecha AAAA-MM-DD: [{"cita":"Vacuna de la rabia","fecha":"2027-03-01"}]' },
    invento: {
      nombre: 'Mi mascota', icono: '🐾', resumen: 'Comidas, paseos, vacunas y peso',
      datos: { nombre_mascota: '', animal: '🐶', comidas: 2, paseos: 3, hechos: [], citas: [], pesos: [] },
      calculos: { ha_comido: "cuenta(hechos, dia == hoy() y tipo_hecho == 'Comida')", ha_salido: "cuenta(hechos, dia == hoy() y tipo_hecho == 'Paseo')", proxima: 'ordena(filtra(citas, fecha >= hoy()), fecha)[0]' },
      acciones: {
        ha_comido_ya: [{ anade: 'hechos', fila: { tipo_hecho: "'Comida'", dia: 'hoy()', hora_hecho: 'hora()' } }, { suena: 'toque' }],
        ha_paseado: [{ anade: 'hechos', fila: { tipo_hecho: "'Paseo'", dia: 'hoy()', hora_hecho: 'hora()' } }, { suena: 'toque' }],
      },
      cuerpo: { forma: 'emoji', emoji: '{animal}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{nombre_mascota}{nombre_mascota != '' y no vacio(proxima) ? ': ' : ''}{vacio(proxima) ? '' : proxima.cita + ', ' + fecha(proxima.fecha)}", tono: 'luz', si: "nombre_mascota != '' o no vacio(proxima)" },
        pestanas({
          Hoy: [
            fila(cifra('Comidas', "ha_comido + ' de ' + comidas", { tono: "ha_comido >= comidas ? 'verde' : 'normal'" }), cifra('Paseos', "ha_salido + ' de ' + paseos", { tono: "ha_salido >= paseos ? 'verde' : 'normal'", si: 'paseos > 0' })),
            fila(boton('Ha comido', 'ha_comido_ya', { estilo: 'principal' }), boton('Ha paseado', 'ha_paseado', { estilo: 'principal', si: 'paseos > 0' })),
            { tipo: 'lista', de: 'invierte(filtra(hechos, dia == hoy()))', texto: '{tipo_hecho}', derecha: '{hora_hecho}', quitar: true, vacia: 'Hoy todavía nada' },
          ],
          Salud: [
            { tipo: 'formulario', campos: [{ id: 'cita', etiqueta: 'Vacuna, pastilla, revisión…' }, { id: 'fecha', etiqueta: 'Cuándo toca', tipo: 'fecha' }], boton: 'Apuntar', en: 'citas' },
            { tipo: 'lista', de: 'ordena(citas, fecha)', texto: '{cita}', detalle: '{fecha(fecha)}', derecha: `{${cuandoEs('fecha')}}`, tono: "fecha < hoy() ? 'suave' : fecha <= suma_dias(hoy(), 7) ? 'luz' : 'normal'", quitar: true, vacia: 'Sin citas apuntadas' },
          ],
          Peso: [
            { tipo: 'formulario', campos: [{ id: 'kilos', etiqueta: 'Peso en kilos', tipo: 'numero' }], boton: 'Apuntar peso', al_enviar: [{ anade: 'pesos', fila: { kilos: 'kilos', dia: 'hoy()' } }] },
            { tipo: 'grafico', forma: 'linea', de: 'pesos', etiqueta: '{fecha(dia)}', valor: 'kilos', texto: '{num(kilos)} kg', si: 'cuenta(pesos) > 1' },
            { tipo: 'lista', de: 'invierte(pesos)', texto: '{num(kilos)} kg', derecha: '{fecha(dia)}', quitar: true, vacia: 'Sin pesos apuntados' },
          ],
          Ficha: [
            { tipo: 'campo', dato: 'nombre_mascota', etiqueta: 'Cómo se llama' }, { tipo: 'opciones', dato: 'animal', opciones: ['🐶', '🐱', '🐰', '🐦', '🐹', '🐢'] },
            contador('comidas', 'Comidas al día', '1', '10'), contador('paseos', 'Paseos al día', '0', '10'),
          ],
        }),
      ],
      como_se_usa: 'Toca cuando coma o pasee, y dime cuándo le tocan las vacunas.',
    },
    pruebas: [
      { con: { nombre_mascota: 'Toby', comidas: 2, paseos: 3, citas: [{ cita: 'Vacuna de la rabia', fecha: '$hoy+30' }, { cita: 'Desparasitar', fecha: '$hoy+5' }] }, lee: ['Toby: Desparasitar', '0 de 2', '0 de 3', 'En 30 días'], pasos: [{ pulsa: 'Ha comido' }, { pulsa: 'Ha paseado' }, { pulsa: 'Ha comido' }, { lee: ['2 de 2', '1 de 3'] }, { quita: 'Paseo' }, { lee: ['0 de 3'] }, { envia: 'Apuntar peso', valores: { kilos: 12.4 } }, { lee: ['12,4 kg'] }, { espera: 86400 }, { lee: ['0 de 2'] }] },
      { con: { animal: '🐱', paseos: 0 }, lee: ['🐱', { no: 'Ha paseado' }], pasos: [{ pulsa: 'Ha comido' }, { lee: ['1 de 2'] }] },
    ],
  },
  {
    id: 'limpieza_zonas',
    pide: ['Plan de limpieza de la casa', 'Qué toca limpiar hoy', 'Limpiar por zonas, cocina, baño y salón', 'Cada cuánto se limpian las cosas', 'Organízame la limpieza para no hacerlo todo el sábado', 'Rutina para tener el piso limpio', 'Cuánto hace que no limpio los cristales'],
    para: 'Limpieza de la casa por zonas, con cada cuánto toca cada cosa. Para repartirla entre varios hay otra.',
    ajusta: { faenas: 'qué se limpia, dónde y cada cuántos días: [{"faena":"Fregar el suelo","zona":"Cocina","cada":7,"ultima":""}]' },
    invento: {
      nombre: 'Limpieza por zonas', icono: '🧽', resumen: 'Lo que toca limpiar en cada zona',
      datos: {
        zona_vista: 'Todas',
        faenas: [
          ['Encimera y fuegos', 'Cocina', 1], ['Fregar el suelo', 'Cocina', 4], ['Vaciar y limpiar la nevera', 'Cocina', 30], ['Horno y campana', 'Cocina', 60], ['Inodoro y lavabo', 'Baño', 3], ['Ducha y mampara', 'Baño', 7], ['Cambiar toallas', 'Baño', 4],
          ['Aspirar', 'Salón', 4], ['Quitar el polvo', 'Salón', 7], ['Sofá y cojines', 'Salón', 30], ['Cambiar las sábanas', 'Dormitorios', 10], ['Aspirar bajo las camas', 'Dormitorios', 7], ['Cristales', 'Toda la casa', 60], ['Puertas e interruptores', 'Toda la casa', 30],
        ].map(([faena, zona, cada]) => ({ faena, zona, cada, ultima: '' })),
      },
      calculos: { vistas: `ordena(filtra(faenas, zona_vista == 'Todas' o zona == zona_vista), ${ORDEN_TOCA})`, al_dia: `cuenta(vistas, ${LE_QUEDAN} > 0)` },
      cuerpo: { forma: 'medidor', valor: 'al_dia', max: 'cuenta(vistas)', texto: '{al_dia} de {cuenta(vistas)} al día' },
      pantalla: [
        { tipo: 'opciones', dato: 'zona_vista', opciones: "une('Todas', unicos(faenas.zona))" },
        { tipo: 'lista', de: 'vistas', texto: '{faena}', detalle: "{zona} · {cada == 1 ? 'cada día' : 'cada ' + cada + ' días'}", derecha: `{vacio(ultima) ? 'Por hacer' : ${cuandoEs('suma_dias(ultima, cada)')}}`, tono: `${LE_QUEDAN} > 0 ? 'verde' : vacio(ultima) ? 'normal' : 'coral'`, toca: [{ pon: 'faenas', fila: 'fila', campo: 'ultima', valor: "ultima == hoy() ? '' : hoy()" }, { suena: 'toque' }], quitar: true, vacia: 'Nada en esta zona' },
        grupo('Añadir otra', { tipo: 'formulario', campos: [{ id: 'faena', etiqueta: 'Qué' }, { id: 'zona', etiqueta: 'Zona', obligatorio: true, pista: 'Terraza' }, { id: 'cada', etiqueta: 'Cada (días)', tipo: 'numero', inicial: '7' }], boton: 'Añadir', al_enviar: [{ anade: 'faenas', fila: { faena: 'faena', zona: 'zona', cada: 'max(1, redondea(cada))', ultima: "''" } }] }),
      ],
      como_se_usa: 'Elige una zona y toca lo que vayas limpiando: ya te digo yo cuándo vuelve a tocar.',
    },
    pruebas: [
      { con: { faenas: [{ faena: 'Barrer', zona: 'Patio', cada: 2, ultima: '$hoy-5' }, { faena: 'Azulejos', zona: 'Cocina', cada: 30, ultima: '$hoy-1' }] }, lee: ['1 de 2 al día', '«Todas» / Patio / Cocina', 'Hace 3 días', 'En 29 días'], pasos: [{ toca: 'Barrer' }, { lee: ['2 de 2 al día', 'En 2 días'] }, { pon: '', valor: 'Cocina' }, { lee: ['1 de 1 al día', { no: 'Barrer' }] }, { envia: 'Añadir', valores: { faena: 'Campana', zona: 'Cocina', cada: 60 } }, { lee: ['1 de 2 al día', 'Campana'] }] },
      { lee: ['0 de 14 al día', 'Cristales', 'Dormitorios'], pasos: [{ toca: 'Cristales' }, { lee: ['1 de 14 al día'] }, { toca: 'Cristales' }, { lee: ['0 de 14 al día'] }] },
    ],
  },
  {
    id: 'turnos_casa',
    pide: ['Turnos de limpieza del piso', 'Repartir las tareas de casa y que roten cada semana', 'A quién le toca limpiar el baño esta semana', 'Cuadrante de limpieza entre compañeros de piso', 'Que cada semana friegue uno distinto', 'Rotación de tareas del hogar en pareja', 'Somos tres en casa y siempre limpia el mismo'],
    para: 'Reparto de las tareas de casa entre varias personas, que rota solo cada lunes.',
    ajusta: { personas: 'quiénes viven en casa: ["Ana","Luis"]', faenas: 'las tareas que rotan: ["Cocina","Baño"]' },
    invento: {
      nombre: 'Turnos de casa', icono: '🔄', resumen: 'Quién hace qué esta semana',
      datos: { personas: ['Persona 1', 'Persona 2', 'Persona 3'], faenas: ['Cocina', 'Baño', 'Basura', 'Suelos', 'Lavadoras'], salto: 0, hechas: [] },
      calculos: { hay: 'cuenta(personas)', semana_n: "suelo(dias_entre('2024-01-01', hoy()) / 7) + salto", empieza: `suma_dias(hoy(), -posicion(${DIAS}, fila == dia_semana(hoy())))` },
      acciones: { rotar: [{ pon: 'salto', valor: 'salto + 1' }] },
      cuerpo: { forma: 'montones', de: 'personas', valor: 'cuenta(faenas, personas[resto(indice + semana_n, hay)] == fuera)', etiqueta: '{fila}' },
      pantalla: [
        pestanas({
          'Esta semana': [
            { tipo: 'lista', de: 'faenas', texto: '{fila}', derecha: "{hay > 0 ? personas[resto(indice + semana_n, hay)] : ''}", tono: "alguna(hechas, faena_hecha == fuera y semana_hecha == empieza) ? 'verde' : 'normal'", detalle: "{alguna(hechas, faena_hecha == fuera y semana_hecha == empieza) ? 'Hecha' : ''}", toca: [{ si: 'alguna(hechas, faena_hecha == fuera y semana_hecha == empieza)', haz: [{ quita: 'hechas', donde: 'faena_hecha == fuera y semana_hecha == empieza' }], sino: [{ anade: 'hechas', fila: { faena_hecha: 'fila', semana_hecha: 'empieza' } }, { suena: 'bien' }] }], quitar: false, vacia: 'Añade las tareas en Cambiar' },
            { tipo: 'texto', estilo: 'nota', texto: 'Toca una tarea cuando esté hecha. El lunes cambian los turnos.' },
          ],
          'La que viene': [{ tipo: 'lista', de: 'faenas', texto: '{fila}', derecha: "{hay > 0 ? personas[resto(indice + semana_n + 1, hay)] : ''}", quitar: false }],
          Cambiar: [
            { tipo: 'formulario', campos: [{ id: 'persona', etiqueta: 'Persona' }], boton: 'Añadir persona', al_enviar: [{ anade: 'personas', valor: 'persona' }] }, { tipo: 'lista', de: 'personas', texto: '{fila}', quitar: true, vacia: 'Sin personas' },
            { tipo: 'formulario', campos: [{ id: 'tarea', etiqueta: 'Tarea' }], boton: 'Añadir tarea', al_enviar: [{ anade: 'faenas', valor: 'tarea' }] }, { tipo: 'lista', de: 'faenas', texto: '{fila}', quitar: true, vacia: 'Sin tareas' },
            boton('Adelantar un turno', 'rotar', { estilo: 'suave' }),
          ],
        }),
      ],
      como_se_usa: 'Dime quiénes sois y qué tareas hay. Los turnos cambian solos cada lunes.',
    },
    pruebas: [
      { con: { personas: ['Eva', 'Iker'], faenas: ['Cocina', 'Baño'] }, lee: ['Eva 1', 'Iker 1', '1. Cocina · Eva|1. Cocina · Iker', { no: 'Persona 1' }], pasos: [{ toca: 'Cocina' }, { lee: ['Hecha'] }, { envia: 'Añadir persona', valores: { persona: 'Noa' } }, { lee: ['Noa'] }] },
      { con: { personas: ['Eva'], faenas: ['Plancha', 'Compra'] }, lee: ['Eva 2', 'Plancha · Eva'], pasos: [{ accion: 'rotar' }, { lee: ['Compra · Eva'] }, { quita: 'Eva' }, { lee: ['Sin personas'] }] },
    ],
  },
  {
    id: 'averias_casa',
    pide: ['Apunta las averías de casa', 'Se ha roto la persiana y gotea el grifo', 'Reparaciones pendientes y a quién he llamado', 'Cosas por arreglar', 'Chapuzas del piso', 'Cuánto llevo gastado en arreglos', 'Lista de desperfectos para el casero o el seguro'],
    para: 'Lo que se ha roto en casa: si está por avisar, avisado o arreglado, quién viene y cuánto ha costado.',
    ajusta: { averias: 'lo que falla: [{"averia":"Gotea el grifo","quien":"Fontanero","coste":0,"como_va":"Por avisar"}]; como_va: «Por avisar», «Avisado» o «Arreglado»' },
    invento: {
      nombre: 'Averías de casa', icono: '🔧', resumen: 'Lo que hay que arreglar y cómo va',
      datos: { averias: [] },
      cuerpo: { forma: 'montones', de: "['Por avisar', 'Avisado', 'Arreglado']", valor: 'cuenta(averias, como_va == fuera)', etiqueta: '{fila}' },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'averia', etiqueta: 'Qué se ha roto' }, { id: 'quien', etiqueta: 'Quién lo arregla', obligatorio: false, pista: 'Nombre o teléfono' }], boton: 'Apuntar', al_enviar: [{ anade: 'averias', fila: { averia: 'averia', quien: 'quien', coste: '0', como_va: "'Por avisar'", dia: 'hoy()' } }] },
        { tipo: 'repite', de: "ordena(averias, posicion(['Por avisar', 'Avisado', 'Arreglado'], fila == como_va))", piezas: [
          { tipo: 'texto', texto: "{averia}{quien == '' ? '' : ' · ' + quien}", tono: "como_va == 'Arreglado' ? 'verde' : como_va == 'Avisado' ? 'azul' : 'luz'" },
          { tipo: 'opciones', dato: 'fila.como_va', opciones: ['Por avisar', 'Avisado', 'Arreglado'] },
          { tipo: 'contador', dato: 'fila.coste', etiqueta: 'Ha costado (€)', min: '0', paso: 10, si: "como_va == 'Arreglado'" },
        ], vacia: 'Nada roto, de momento' },
        { ...cifra('Gastado en arreglos', 'euros(suma(averias, coste))'), si: 'suma(averias, coste) > 0' },
        { ...grupo('Quitar alguna', { tipo: 'lista', de: 'averias', texto: '{averia}', detalle: "{vacio(dia) ? '' : 'Desde el ' + fecha(dia)}", quitar: true }), si: 'cuenta(averias) > 0' },
      ],
      como_se_usa: 'Dime qué se ha roto y ve cambiando cómo va: avisado, arreglado.',
    },
    pruebas: [{
      con: { averias: [{ averia: 'Persiana rota', quien: '', coste: 0, como_va: 'Por avisar' }, { averia: 'Gotea el grifo', quien: 'Fontanero', coste: 0, como_va: 'Avisado' }] }, lee: ['Por avisar 1', 'Avisado 1', 'Arreglado 0', 'Gotea el grifo · Fontanero'],
      pasos: [{ pon: '', valor: 'Arreglado', cual: 1 }, { lee: ['Arreglado 1'] }, { pon: 'Ha costado (€)', valor: 85.5 }, { lee: ['Gastado en arreglos: 85,50 €'] }, { envia: 'Apuntar', valores: { averia: 'Enchufe suelto' } }, { lee: ['Por avisar 2'] }, { quita: 'Persiana' }, { lee: ['Por avisar 1'] }],
    }],
  },
  {
    id: 'mantenimiento_coche',
    pide: ['Mantenimiento del coche', 'Cuándo toca cambiar el aceite', 'Revisiones por kilómetros', 'A los cuántos kilómetros cambié las ruedas', 'Llevar el libro de revisiones de la furgoneta', 'Qué le toca al coche con 90.000 kilómetros', 'Taller del coche: filtros, frenos y neumáticos'],
    para: 'Revisiones del coche o la moto por kilómetros y por meses: aceite, filtros, frenos, ruedas. No es para la ITV ni para la gasolina.',
    ajusta: { km_ahora: 'kilómetros que marca ahora', revisiones: 'cada revisión: cada cuántos km y meses (0 si no cuenta), y a cuántos km y qué fecha se hizo ("" si no se sabe): [{"revision":"Aceite","cada_km":15000,"cada_meses":12,"km_hecha":0,"fecha_hecha":""}]' },
    invento: {
      nombre: 'Mi coche', icono: '🚗', resumen: 'Qué revisión toca y cuándo',
      datos: {
        km_ahora: 0,
        revisiones: [
          ['Aceite y su filtro', 15000, 12], ['Presión de las ruedas', 0, 1], ['Filtro de aire', 30000, 24], ['Filtro del habitáculo', 15000, 12], ['Líquido de frenos', 0, 24],
          ['Pastillas de freno', 30000, 0], ['Neumáticos', 40000, 72], ['Batería', 0, 48], ['Anticongelante', 60000, 48], ['Correa de distribución', 100000, 72],
        ].map(([revision, cada_km, cada_meses]) => ({ revision, cada_km, cada_meses, km_hecha: 0, fecha_hecha: '' })),
      },
      calculos: { apuntadas: 'filtra(revisiones, no vacio(fecha_hecha))', pasadas: 'filtra(apuntadas, (cada_km > 0 y km_ahora >= km_hecha + cada_km) o (cada_meses > 0 y hoy() >= suma_meses(fecha_hecha, cada_meses)))' },
      cuerpo: { forma: 'texto', texto: "{km_ahora == 0 ? '🚗' : num(km_ahora) + ' km'}" },
      pantalla: [
        { tipo: 'campo', dato: 'km_ahora', formato: 'numero', etiqueta: 'Kilómetros que marca ahora' },
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(pasadas) > 0 ? 'Le toca: ' + junta(pasadas.revision) : 'Al día en lo apuntado'}", tono: "cuenta(pasadas) > 0 ? 'coral' : 'verde'", si: 'cuenta(apuntadas) > 0' },
        { tipo: 'lista', de: 'revisiones', texto: '{revision}', detalle: "{cada_km > 0 ? 'Cada ' + num(cada_km) + ' km' : ''}{cada_km > 0 y cada_meses > 0 ? ' o ' : cada_km > 0 ? '' : 'Cada '}{cada_meses == 0 ? '' : cada_meses == 1 ? 'mes' : cada_meses + ' meses'}", derecha: "{vacio(fecha_hecha) ? 'Sin apuntar' : alguna(pasadas, revision == fuera.revision) ? 'Ya toca' : cada_km > 0 ? 'Faltan ' + num(km_hecha + cada_km - km_ahora) + ' km' : fecha(suma_meses(fecha_hecha, cada_meses))}", tono: "vacio(fecha_hecha) ? 'suave' : alguna(pasadas, revision == fuera.revision) ? 'coral' : 'normal'", toca: [{ pon: 'revisiones', fila: 'fila', campo: 'fecha_hecha', valor: 'hoy()' }, { pon: 'revisiones', fila: 'fila', campo: 'km_hecha', valor: 'numero(km_ahora) > 0 ? km_ahora : 0' }, { suena: 'bien' }], quitar: true, vacia: 'Añade una revisión' },
        { tipo: 'texto', estilo: 'nota', texto: 'Toca una al hacerla hoy. Los plazos son orientativos: manda el manual de tu coche.' },
        grupo('Apuntar una revisión', { tipo: 'formulario', campos: [{ id: 'revision', etiqueta: 'Qué' }, { id: 'cada_km', etiqueta: 'Cada (km)', tipo: 'numero', inicial: '0' }, { id: 'cada_meses', etiqueta: 'Cada (meses)', tipo: 'numero', inicial: '12' }, { id: 'km_hecha', etiqueta: 'Hecha a los (km)', tipo: 'numero', inicial: '0' }, { id: 'fecha_hecha', etiqueta: 'Qué día', tipo: 'fecha', obligatorio: false }], boton: 'Guardar', en: 'revisiones' }),
      ],
      como_se_usa: 'Dime los kilómetros que marca y qué le has hecho, y te digo qué falta.',
    },
    pruebas: [{
      con: { km_ahora: 90000, revisiones: [{ revision: 'Aceite', cada_km: 15000, cada_meses: 12, km_hecha: 78000, fecha_hecha: '$hoy-100' }, { revision: 'Ruedas', cada_km: 40000, cada_meses: 0, km_hecha: 49000, fecha_hecha: '$hoy-900' }, { revision: 'Batería', cada_km: 0, cada_meses: 48, km_hecha: 0, fecha_hecha: '' }] },
      lee: ['90.000 km', 'Le toca: Ruedas', 'Faltan 3000 km|Faltan 3.000 km', 'Sin apuntar'],
      pasos: [{ toca: 'Ruedas' }, { lee: ['Al día en lo apuntado', 'Faltan 40.000 km'] }, { pon: 'Kilómetros que marca ahora', valor: 93000 }, { lee: ['Le toca: Aceite', 'Faltan 37.000 km'] }, { envia: 'Guardar', valores: { revision: 'Correa', cada_km: 100000, cada_meses: 0 } }, { lee: ['Correa', 'Cada 100.000 km'] }],
    }],
  },
  {
    id: 'proxima_itv',
    pide: ['Cuándo me toca pasar la ITV', 'Mi coche es de marzo de 2019, a ver cuándo tengo que llevarlo a la inspección técnica', 'Se me ha caducado la ITV', 'Cada cuánto pasa la ITV una moto', 'ITV de la furgoneta', 'Primera inspección de un coche nuevo'],
    para: 'Cuándo toca la próxima ITV según el vehículo y su matriculación, con las reglas de España. No es para revisiones de taller.',
    ajusta: { vehiculo: '«Coche», «Moto», «Ciclomotor», «Furgoneta» o «Autocaravana»', matriculado: 'fecha de matriculación, AAAA-MM-DD', caduca: 'la fecha límite de la tarjeta o la pegatina, si la sabe, AAAA-MM-DD' },
    invento: {
      nombre: 'Próxima ITV', icono: '🚙', resumen: 'Cuándo toca la inspección, según tu vehículo',
      datos: { vehiculo: 'Coche', matriculado: '', caduca: '' },
      calculos: {
        meses_itv: "vehiculo == 'Moto' ? rango(48, 720, 24) : vehiculo == 'Ciclomotor' ? rango(36, 720, 24) : vehiculo == 'Furgoneta' ? une([24, 48, 72, 84, 96, 108, 120], rango(126, 720, 6)) : une([48, 72, 96, 120], rango(132, 720, 12))",
        calculada: "vacio(matriculado) ? '' : suma_meses(matriculado, busca(meses_itv, suma_meses(matriculado, fila) >= hoy()))", cuando: 'vacio(caduca) ? calculada : caduca', faltan: 'vacio(cuando) ? 0 : dias_entre(hoy(), cuando)',
      },
      cuerpo: { forma: 'texto', texto: "{vacio(cuando) ? '🚙' : faltan < 0 ? '¡Ya!' : faltan > 99 ? suelo(faltan / 30.4) + ' meses' : faltan + (faltan == 1 ? ' día' : ' días')}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{vacio(cuando) ? 'Pon la fecha de matriculación' : faltan < 0 ? 'Caducó el ' + fecha(cuando) + '. No circules sin pasarla' : 'Tienes hasta el ' + fecha(cuando)}", tono: "vacio(cuando) ? 'normal' : faltan < 0 ? 'coral' : faltan < 30 ? 'luz' : 'verde'" },
        { tipo: 'opciones', dato: 'vehiculo', opciones: ['Coche', 'Moto', 'Ciclomotor', 'Furgoneta', 'Autocaravana'] },
        fila({ tipo: 'campo', dato: 'matriculado', formato: 'fecha', etiqueta: 'Matriculado el' }, { tipo: 'campo', dato: 'caduca', formato: 'fecha', etiqueta: 'Si lo sabes, caduca el' }),
        boton('Avísame dentro de {faltan - 20} días', [{ avisa: 'Pide cita para la ITV: tienes hasta el {fecha(cuando)}', minutos: '(faltan - 20) * 1440' }, { di: 'Te aviso con tiempo para pedir cita' }], { si: 'faltan > 20 y faltan <= 50' }),
        { tipo: 'texto', texto: "{vehiculo == 'Moto' ? 'Moto: la primera a los 4 años; después, cada 2.' : vehiculo == 'Ciclomotor' ? 'Ciclomotor: la primera a los 3 años; después, cada 2.' : vehiculo == 'Furgoneta' ? 'Furgoneta (hasta 3.500 kg): la primera a los 2 años; hasta los 6, cada 2; de 6 a 10, cada año; con más de 10, cada 6 meses.' : vehiculo + ': la primera a los 4 años; hasta los 10, cada 2; después, cada año.'}" },
        { tipo: 'texto', estilo: 'nota', texto: 'Es la fecha que sale contando desde la matriculación. Si la pasaste otro día, manda la de tu tarjeta. Puedes ir hasta un mes antes sin perder días.' },
      ],
      como_se_usa: 'Dime qué vehículo es y cuándo se matriculó.',
    },
    pruebas: [
      { con: { vehiculo: 'Coche', matriculado: '$hoy-1400' }, lee: ['Tienes hasta el', 'hasta los 10, cada 2'], pasos: [{ pon: 'Si lo sabes, caduca el', valor: '2020-05-01' }, { lee: ['¡Ya!', 'Caducó el 1 may 2020'] }, { pon: 'Si lo sabes, caduca el', valor: '' }, { lee: ['Tienes hasta el'] }] },
      { con: { vehiculo: 'Moto', caduca: '$hoy+45' }, lee: ['45 días', 'cada 2'], pasos: [{ pulsa: 'Avísame dentro de 25 días' }, { lee: [{ efecto: 'avisa' }] }] },
      { lee: ['Pon la fecha de matriculación'] },
    ],
  },
  {
    id: 'repostajes',
    pide: ['Cuánto gasta mi coche a los cien', 'Apunta lo que echo de gasolina', 'Control de repostajes', 'He echado 40 litros por 62 euros', 'Consumo real del coche', 'Libro de gasolina y kilómetros', 'Cuánto me cuesta cada kilómetro en gasoil'],
    para: 'Cada vez que se llena el depósito, para saber el consumo real y lo que cuesta. No calcula la gasolina de un viaje.',
    ajusta: { repostajes: 'los repostajes: [{"km":45200,"litros":40,"euros":62}]; km es lo que marca el coche' },
    invento: {
      nombre: 'Repostajes', icono: '⛽', resumen: 'Consumo real y gasto en combustible',
      datos: { repostajes: [] },
      calculos: {
        en_orden: 'ordena(repostajes, km)', recorrido: 'max(repostajes, km) - min(repostajes, km)', gastados: 'suma(trozo(en_orden, 1), litros)', consumo: 'recorrido > 0 ? gastados / recorrido * 100 : 0',
        por_cien: 'recorrido > 0 ? suma(trozo(en_orden, 1), euros) / recorrido * 100 : 0', total_litros: 'suma(repostajes, litros)',
      },
      cuerpo: { forma: 'texto', texto: "{consumo > 0 ? num(consumo, 1) : '⛽'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: 'litros cada 100 kilómetros', tono: 'luz', si: 'consumo > 0' },
        { tipo: 'formulario', campos: [{ id: 'km', etiqueta: 'Km que marca', tipo: 'numero' }, { id: 'litros', etiqueta: 'Litros', tipo: 'numero' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }], boton: 'Apuntar', al_enviar: [{ anade: 'repostajes', fila: { km: 'km', litros: 'litros', euros: 'euros', dia: 'hoy()' } }] },
        { ...fila(cifra('Cada 100 km', 'euros(por_cien)'), cifra('Precio del litro', "total_litros > 0 ? euros(suma(repostajes, euros) / total_litros) : '0 €'"), cifra('Total', 'euros(suma(repostajes, euros))')), si: 'cuenta(repostajes) > 1' },
        { tipo: 'grafico', forma: 'linea', de: 'trozo(en_orden, 1)', etiqueta: "{num(km)}", valor: 'km > en_orden[indice].km ? litros / (km - en_orden[indice].km) * 100 : 0', texto: '{num(km > en_orden[indice].km ? litros / (km - en_orden[indice].km) * 100 : 0, 1)}', si: 'cuenta(repostajes) > 2' },
        { tipo: 'lista', de: 'invierte(en_orden)', texto: '{num(km)} km', detalle: "{vacio(dia) ? '' : fecha(dia) + ' · '}{num(litros)} litros", derecha: '{euros(euros)}', quitar: true, vacia: 'Llena el depósito y apunta el primero' },
        { tipo: 'texto', estilo: 'nota', texto: 'Con dos llenados ya sale el consumo. Llena siempre el depósito para que sea exacto.', si: 'cuenta(repostajes) < 2' },
      ],
      como_se_usa: 'Al llenar el depósito, dime los kilómetros, los litros y lo que has pagado.',
    },
    pruebas: [
      { con: { repostajes: [{ km: 10600, litros: 36, euros: 54 }, { km: 10000, litros: 45, euros: 67.5 }] }, lee: ['6,0', '9 €', '1,50 €', '121,50 €'], pasos: [{ envia: 'Apuntar', valores: { km: 11000, litros: 30, euros: 46 } }, { lee: ['6,6', '10 €', '11.000 6,0|11.000 7,5'] }, { quita: '11.000' }, { quita: '10.600' }, { lee: ['Con dos llenados', { no: 'litros cada 100' }] }] },
    ],
  },
  {
    id: 'lectura_contador',
    pide: ['Apunta la lectura del contador de la luz', 'Cuánta agua gastamos al mes', 'Lecturas del contador del gas', 'Control del consumo de casa', 'El contador marca 12500, cuánto llevo gastado', 'Quiero comparar lo que marca el contador con la factura'],
    para: 'Lecturas de los contadores de luz, agua y gas, para saber lo que se gasta al día y al mes. Para saber cuánto gasta un aparato hay otra.',
    ajusta: { suministro_visto: '«Luz», «Agua» o «Gas»', lecturas: 'lecturas ya hechas: [{"suministro":"Luz","dia":"2026-12-01","lectura":12500}]', precios: 'precio por kWh o m³: [{"suministro":"Luz","unidad":"kWh","precio":0.15}]' },
    invento: {
      nombre: 'Contadores de casa', icono: '🔌', resumen: 'Lo que gastas de luz, agua y gas',
      datos: { suministro_visto: 'Luz', lecturas: [], precios: [{ suministro: 'Luz', unidad: 'kWh', precio: 0 }, { suministro: 'Agua', unidad: 'm³', precio: 0 }, { suministro: 'Gas', unidad: 'm³', precio: 0 }] },
      calculos: {
        vistas: 'ordena(filtra(lecturas, suministro == suministro_visto), dia)', precio_de: 'busca(precios, suministro == suministro_visto)', unidad_de: "vacio(precio_de) ? '' : precio_de.unidad",
        n_lect: 'cuenta(vistas)', gastado: 'n_lect > 1 ? vistas[-1].lectura - vistas[0].lectura : 0', dias_l: 'n_lect > 1 ? dias_entre(vistas[0].dia, vistas[-1].dia) : 0', al_mes: 'dias_l > 0 ? gastado / dias_l * 30 : 0',
      },
      cuerpo: { forma: 'texto', texto: "{n_lect > 1 ? num(redondea(gastado, 1)) + ' ' + unidad_de : suministro_visto == 'Luz' ? '💡' : suministro_visto == 'Agua' ? '💧' : '🔥'}" },
      pantalla: [
        { tipo: 'opciones', dato: 'suministro_visto', opciones: 'precios.suministro' },
        { ...fila(cifra('Al día', 'num(dias_l > 0 ? gastado / dias_l : 0, 1)', { detalle: '{unidad_de}' }), cifra('En un mes', 'num(al_mes, 0)', { detalle: "{unidad_de}{precio_de.precio > 0 ? ' · ' + euros(al_mes * precio_de.precio) : ''}", tono: 'luz' })), si: 'dias_l > 0' },
        { tipo: 'formulario', campos: [{ id: 'lectura', etiqueta: 'Qué marca', tipo: 'numero' }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Apuntar', al_enviar: [{ anade: 'lecturas', fila: { suministro: 'suministro_visto', dia: 'dia', lectura: 'lectura' } }] },
        { tipo: 'lista', de: 'invierte(vistas)', texto: '{num(lectura)} {unidad_de}', detalle: '{fecha(dia)}', derecha: "{indice < n_lect - 1 ? '+' + num(redondea(lectura - vistas[n_lect - 2 - indice].lectura, 1)) : ''}", quitar: true, vacia: 'Apunta la primera lectura' },
        { tipo: 'texto', estilo: 'nota', texto: 'Con otra lectura dentro de unos días ya sale el consumo.', si: 'n_lect == 1' },
        { tipo: 'repite', de: 'filtra(precios, suministro == suministro_visto)', piezas: [{ tipo: 'campo', dato: 'fila.precio', formato: 'numero', etiqueta: 'Euros por {unidad} (mira tu factura)' }] },
      ],
      como_se_usa: 'Dime qué marca el contador hoy, y otra vez dentro de unos días.',
    },
    pruebas: [{
      con: { suministro_visto: 'Luz', lecturas: [{ suministro: 'Luz', dia: '$hoy-20', lectura: 12500 }, { suministro: 'Luz', dia: '$hoy', lectura: 12680 }, { suministro: 'Agua', dia: '$hoy', lectura: 300 }] },
      lee: ['180 kWh', 'Al día: 9,0', 'En un mes: 270', '+180', { no: '300' }],
      pasos: [{ pon: 'Euros por kWh (mira tu factura)', valor: 0.2 }, { lee: ['54 €'] }, { pon: '', valor: 'Agua' }, { lee: ['300 m³', 'Con otra lectura'] }, { envia: 'Apuntar', valores: { lectura: 296.5, dia: '2026-01-01' } }, { lee: ['3,5 m³'] }],
    }],
  },
  {
    id: 'lavadora',
    pide: ['A qué temperatura lavo la ropa', 'Pongo una lavadora, avísame para tender', 'Cómo se lava la lana', 'Qué programa pongo para las toallas', 'Que no se me olvide la colada dentro', 'Puedo mezclar ropa blanca y de color', 'Guía para poner lavadoras'],
    para: 'Temperatura, centrifugado y consejo para cada tipo de ropa, y aviso cuando acaba la lavadora.',
    ajusta: { ropa_elegida: 'uno de: Blanca, De color, Oscura y vaqueros, Toallas y sábanas, Delicada, Lana, Deporte, De bebé, Plumas', minutos: 'minutos que dura el programa' },
    invento: {
      nombre: 'Poner la lavadora', icono: '🧺', resumen: 'Cómo lavar cada ropa, y aviso para tender',
      datos: {
        ropa_elegida: 'De color', minutos: 60,
        guia: [
          { ropa: 'Blanca', grados: 40, vueltas: 1200, consejo: 'Sola, nunca con color. Con manchas o muy sucia, a 60°.' }, { ropa: 'De color', grados: 30, vueltas: 1000, consejo: 'Lo nuevo, las dos primeras veces aparte: puede desteñir.' },
          { ropa: 'Oscura y vaqueros', grados: 30, vueltas: 800, consejo: 'Del revés y abrochados, para que no pierdan color.' }, { ropa: 'Toallas y sábanas', grados: 60, vueltas: 1200, consejo: 'Sin suavizante las toallas: les quita absorción.' },
          { ropa: 'Delicada', grados: 30, vueltas: 600, consejo: 'En una bolsa de red y con programa delicado. La seda, mejor a mano.' }, { ropa: 'Lana', grados: 30, vueltas: 400, consejo: 'Programa de lana o en frío, con su jabón. Se seca en plano, sin colgar.' },
          { ropa: 'Deporte', grados: 30, vueltas: 800, consejo: 'Del revés y sin suavizante, que tapa el tejido y deja olor.' }, { ropa: 'De bebé', grados: 40, vueltas: 1000, consejo: 'Jabón suave, sin suavizante y con doble aclarado.' },
          { ropa: 'Plumas', grados: 30, vueltas: 600, consejo: 'Con dos pelotas de tenis dentro, y sécalo del todo ahuecándolo.' },
        ],
      },
      calculos: { elegida: 'busca(guia, ropa == ropa_elegida)' },
      cronos: { lavado: { segundos: 'minutos * 60', al_terminar: [{ suena: 'fanfarria' }, { vibra: true }, { di: 'La lavadora ha acabado. ¡A tender!' }] } },
      acciones: {
        poner: [{ crono: 'lavado', orden: 'reinicia' }, { crono: 'lavado', orden: 'empieza' }, { avisa: 'La lavadora ha acabado: a tender', minutos: 'minutos' }],
        cancelar: [{ crono: 'lavado', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'texto', texto: '{elegida.grados}°' },
      pantalla: [
        { tipo: 'opciones', dato: 'ropa_elegida', opciones: 'guia.ropa' },
        { tipo: 'texto', texto: '{elegida.consejo}', tono: 'luz' },
        cifra('Centrifugado', "elegida.vueltas + ' vueltas'"),
        { tipo: 'crono', crono: 'lavado', etiqueta: 'Para tender', botones: false, si: 'en_marcha(lavado)' },
        contador('minutos', 'Minutos del programa', '10', '240', { paso: 5 }),
        fila(boton('Poner en marcha', 'poner', { estilo: 'principal', si: 'no en_marcha(lavado)' }), boton('Cancelar', 'cancelar', { si: 'en_marcha(lavado)' })),
        { tipo: 'texto', estilo: 'nota', texto: 'Si la etiqueta de la prenda dice otra cosa, manda la etiqueta.' },
      ],
      como_se_usa: 'Dime qué ropa es. Al ponerla en marcha, te aviso para tender.',
    },
    pruebas: [{ con: { ropa_elegida: 'Toallas y sábanas', minutos: 90 }, lee: ['60°', '1200 vueltas', 'Sin suavizante'], pasos: [{ pulsa: 'Poner en marcha' }, { lee: ['1:30:00', { efecto: 'avisa' }] }, { espera: 5400 }, { lee: [{ efecto: 'suena' }, { no: 'Cancelar' }] }, { pon: '', valor: 'Lana' }, { lee: ['30°', 'plano'] }] }],
  },
  {
    id: 'telefonos_utiles',
    pide: ['Teléfonos de emergencia', 'Guarda el número del fontanero y del seguro', 'Contactos útiles de casa', 'Cuál es el teléfono de toxicología', 'Números importantes para dejar a la canguro', 'A quién llamo si pasa algo', 'Agenda del presidente de la comunidad, el gas y el médico'],
    para: 'Teléfonos de emergencias de España y los propios de la casa: fontanero, seguro, médico, vecinos.',
    ajusta: { mios: 'los teléfonos propios: [{"quien":"Fontanero","telefono":"600 123 123"}]' },
    invento: {
      nombre: 'Teléfonos útiles', icono: '📞', resumen: 'Emergencias y los teléfonos de casa',
      datos: {
        mios: [],
        emergencias: [
          { quien_es: 'Emergencias', numero_tel: '112', para_que: 'Médicos, bomberos y policía, en toda España' }, { quien_es: 'Toxicología', numero_tel: '91 562 04 20', para_que: 'Intoxicaciones, a cualquier hora' }, { quien_es: 'Policía Nacional', numero_tel: '091', para_que: 'Robos y seguridad en ciudades' },
          { quien_es: 'Guardia Civil', numero_tel: '062', para_que: 'Pueblos y carreteras' }, { quien_es: 'Violencia de género', numero_tel: '016', para_que: 'Gratis; borra la llamada del registro del móvil' }, { quien_es: 'Conducta suicida', numero_tel: '024', para_que: 'Gratis y confidencial, a cualquier hora' },
          { quien_es: 'Ayuda a niños y adolescentes', numero_tel: '116 111', para_que: 'Fundación ANAR, gratis' }, { quien_es: 'Acoso escolar', numero_tel: '900 018 018', para_que: 'Para alumnos, familias y profesores' }, { quien_es: 'Estafas y seguridad en internet', numero_tel: '017', para_que: 'INCIBE, gratis' },
        ],
      },
      cuerpo: { forma: 'texto', texto: '112' },
      pantalla: [
        pestanas({
          Emergencias: [{ tipo: 'lista', de: 'emergencias', texto: '{quien_es}', detalle: '{para_que}', derecha: '{numero_tel}', toca: [{ copia: '{numero_tel}' }], quitar: false }],
          'Los míos': [
            { tipo: 'lista', de: 'ordena(mios, minusculas(quien))', texto: '{quien}', derecha: '{telefono}', toca: [{ copia: '{telefono}' }], quitar: true, vacia: 'Guarda el fontanero, el seguro, el médico…' },
            { tipo: 'formulario', campos: [{ id: 'quien', etiqueta: 'Quién' }, { id: 'telefono', etiqueta: 'Teléfono', obligatorio: true }], boton: 'Guardar', en: 'mios' },
          ],
        }),
        { tipo: 'texto', estilo: 'nota', texto: 'Toca uno para copiar el número.' },
      ],
      como_se_usa: 'Yo no puedo llamar, pero toca un número y lo copio. En una emergencia, marca el 112.',
    },
    pruebas: [{ con: { mios: [{ quien: 'Seguro del hogar', telefono: '900 111 222' }, { quien: 'Fontanero', telefono: '600 123 123' }] }, lee: ['112', '91 562 04 20', '1. Fontanero', '600 123 123'], pasos: [{ toca: 'Seguro del hogar' }, { lee: [{ efecto: 'copia' }] }, { envia: 'Guardar', valores: { quien: 'Ana, la vecina', telefono: '611 000 000' } }, { lee: ['1. Ana, la vecina'] }, { quita: 'Fontanero' }, { lee: [{ no: '600 123 123' }] }] }],
  },
  {
    id: 'donde_se_tira',
    pide: ['En qué contenedor se tira esto', 'Dónde se tiran los briks', 'Cómo reciclar bien', 'Las pilas y las bombillas, ¿a qué cubo van?', 'Qué va al contenedor amarillo', 'Tengo aceite usado, dónde lo llevo', 'Separar la basura'],
    para: 'En qué contenedor va cada residuo, con buscador. Para saber qué día se baja la basura hay otra.',
    ajusta: { buscar: 'lo que quiere tirar, en una palabra: «brik», «pilas»', sitio_visto: 'si pregunta por uno: Amarillo, Azul, Verde, Marrón, Resto, Punto limpio, Farmacia o Contenedor de ropa' },
    invento: {
      nombre: 'Dónde se tira', icono: '♻️', resumen: 'El contenedor de cada cosa',
      datos: { buscar: '', sitio_visto: 'Todos', residuos: RESIDUOS },
      calculos: { salen: "filtra(residuos, vacio(buscar) ? sitio_visto == 'Todos' o sitio == sitio_visto : contiene(residuo, buscar))", sitios_salen: 'unicos(salen.sitio)' },
      cuerpo: { forma: 'texto', texto: "{no vacio(buscar) y cuenta(sitios_salen) == 1 ? sitios_salen[0] : vacio(buscar) y sitio_visto != 'Todos' ? sitio_visto : '♻️'}" },
      pantalla: [
        { tipo: 'campo', dato: 'buscar', etiqueta: '¿Qué quieres tirar?', pista: 'brik, pilas, aceite…' },
        { tipo: 'opciones', dato: 'sitio_visto', opciones: "une('Todos', unicos(residuos.sitio))", si: 'vacio(buscar)' },
        { tipo: 'lista', de: 'salen', texto: '{residuo}', derecha: '{sitio}', tono: "sitio == 'Amarillo' ? 'amarillo' : sitio == 'Azul' ? 'azul' : sitio == 'Verde' ? 'verde' : sitio == 'Resto' ? 'suave' : sitio == 'Marrón' ? 'luz' : 'morado'", quitar: false, vacia: 'No la tengo. Prueba con otra palabra; si dudas, al de resto' },
        { tipo: 'texto', estilo: 'nota', texto: 'En algunos municipios cambia: mira lo que pone en tus contenedores. Las pilas también se dejan en muchas tiendas.' },
      ],
      como_se_usa: 'Dime qué quieres tirar y te digo dónde va.',
    },
    pruebas: [
      { con: { buscar: 'brik' }, lee: ['(cuerpo: texto Amarillo)', 'Briks de leche', { no: 'Bombillas' }], pasos: [{ pon: '¿Qué quieres tirar?', valor: 'pilas' }, { lee: ['(cuerpo: texto Punto limpio)', 'Pilas y baterías'] }, { pon: '¿Qué quieres tirar?', valor: 'dinosaurio' }, { lee: ['No la tengo'] }] },
      { con: { sitio_visto: 'Verde' }, lee: ['Botellas de vidrio', { no: 'Folios' }], pasos: [{ pon: '', valor: 'Farmacia' }, { lee: ['Medicinas caducadas'] }] },
    ],
  },
  {
    id: 'dias_basura',
    pide: ['Qué basura se baja hoy', 'Los lunes sale el plástico y los jueves el cartón', 'Calendario de recogida de basuras del pueblo', 'Recogida puerta a puerta', 'Avísame para bajar el cubo', 'Qué día pasan a recoger el orgánico'],
    para: 'Qué tipo de basura toca sacar cada día de la semana, con aviso. Para saber en qué contenedor va cada cosa hay otra.',
    ajusta: { recogidas: 'qué toca cada día, en minúsculas y con acentos: [{"dia":"lunes","residuo":"Envases"}]', hora_bajar: 'a qué hora se baja, HH:MM' },
    invento: {
      nombre: 'Basura de hoy', icono: '🗑️', resumen: 'Qué se saca cada día',
      datos: { recogidas: [], hora_bajar: '21:00' },
      calculos: { de_hoy: 'filtra(recogidas, dia == dia_semana(hoy())).residuo', de_manana: 'filtra(recogidas, dia == dia_semana(suma_dias(hoy(), 1))).residuo' },
      cuerpo: { forma: 'texto', texto: "{cuenta(recogidas) == 0 ? '🗑️' : cuenta(de_hoy) == 0 ? 'Nada' : junta(de_hoy, ' ')}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(de_hoy) == 0 ? 'Hoy no se saca nada' : 'Hoy se saca a las ' + hora_bajar}. Mañana, {cuenta(de_manana) == 0 ? 'nada' : minusculas(junta(de_manana, ' y '))}", tono: 'luz', si: 'cuenta(recogidas) > 0' },
        boton('Avísame hoy a las {hora_bajar}', [{ avisa: "Toca bajar: {minusculas(junta(de_hoy, ' y '))}", minutos: 'minutos_entre(hora(), hora_bajar)' }, { di: 'Te aviso a las {hora_bajar}' }], { estilo: 'principal', si: 'cuenta(de_hoy) > 0 y hora() < hora_bajar' }),
        { tipo: 'lista', de: `ordena(recogidas, posicion(${DIAS}, fila == fuera.dia))`, texto: '{mayusculas(trozo(dia, 0, 1))}{trozo(dia, 1)}', derecha: '{residuo}', tono: "dia == dia_semana(hoy()) ? 'luz' : 'normal'", quitar: true, vacia: 'Dime qué se recoge cada día' },
        { tipo: 'formulario', campos: [{ id: 'que_sale', etiqueta: 'Qué se saca', tipo: 'opciones', opciones: ['Orgánico', 'Envases', 'Papel', 'Vidrio', 'Resto', 'Muebles'] }, { id: 'que_dia', etiqueta: 'Qué día', tipo: 'opciones', opciones: DIAS }], boton: 'Añadir', al_enviar: [{ si: 'no alguna(recogidas, dia == que_dia y residuo == que_sale)', haz: [{ anade: 'recogidas', fila: { dia: 'que_dia', residuo: 'que_sale' } }] }] },
        { tipo: 'campo', dato: 'hora_bajar', formato: 'hora', etiqueta: 'A qué hora se baja' },
      ],
      como_se_usa: 'Dime qué se recoge cada día en tu calle.',
    },
    pruebas: [{
      con: { hora_bajar: '20:30', recogidas: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'].map((dia) => ({ dia, residuo: 'Orgánico' })) }, lee: ['Hoy se saca a las 20:30', 'Mañana, orgánico', '1. Lunes', '7. Domingo'],
      pasos: [{ pulsa: 'Avísame hoy a las 20:30' }, { lee: [{ efecto: 'avisa' }] }, { quita: 'Lunes' }, { lee: [{ no: 'Lunes' }] }, { envia: 'Añadir', valores: { que_sale: 'Vidrio', que_dia: 'lunes' } }, { lee: ['1. Lunes · Vidrio'] }],
    }],
  },
  {
    id: 'huerto_siembra',
    pide: ['Qué se siembra este mes en el huerto', 'Calendario de siembra', 'Cuándo planto los tomates', 'Qué puedo sembrar en marzo', 'Mi huerto urbano en la terraza', 'Cuándo se recogen las habas', 'Apunta lo que he plantado'],
    para: 'Qué sembrar y qué recoger cada mes en un huerto de España, y lo que se ha plantado. No es para regar macetas.',
    ajusta: { mes_visto: 'el mes que pregunta, del 1 al 12; 0, el de ahora', buscar: 'la hortaliza que pregunta: «tomate»', plantado: 'lo que ya ha plantado: [{"planta":"Tomate","dia":"2027-03-10"}]' },
    invento: {
      nombre: 'El huerto', icono: '🥕', resumen: 'Qué sembrar y qué recoger cada mes',
      datos: { mes_visto: 0, buscar: '', plantado: [], cultivos: HUERTO },
      calculos: { mes_ver: 'mes_visto > 0 ? mes_visto : mes(hoy())', nombres_mes: MESES, toca_sembrar: 'filtra(cultivos, contiene(siembra, mes_ver))', toca_coger: 'filtra(cultivos, contiene(cosecha, mes_ver))', busco: 'filtra(cultivos, no vacio(buscar) y contiene(cultivo, buscar))' },
      acciones: { mes_siguiente: [{ pon: 'mes_visto', valor: 'mes_ver == 12 ? 1 : mes_ver + 1' }], mes_anterior: [{ pon: 'mes_visto', valor: 'mes_ver == 1 ? 12 : mes_ver - 1' }] },
      cuerpo: { forma: 'texto', texto: '{nombres_mes[mes_ver - 1]}' },
      pantalla: [
        fila(boton('Mes anterior', 'mes_anterior', { estilo: 'suave' }), boton('Mes siguiente', 'mes_siguiente', { estilo: 'suave' })),
        { tipo: 'campo', dato: 'buscar', etiqueta: '¿Cuándo se siembra…?', pista: 'Tomate' },
        { ...grupo('', { tipo: 'lista', de: 'busco', texto: '{cultivo}', detalle: 'Se siembra: {minusculas(junta(mapa(siembra, nombres_mes[fila - 1])))}. Se recoge: {minusculas(junta(mapa(cosecha, nombres_mes[fila - 1])))}', quitar: false, vacia: 'No la tengo apuntada' }), si: 'no vacio(buscar)' },
        pestanas({
          Sembrar: [{ tipo: 'rejilla', de: 'toca_sembrar', columnas: '2', texto: '{cultivo}', tono: "contiene(plantado.planta, cultivo) ? 'verde' : 'normal'", toca: [{ anade: 'plantado', fila: { planta: 'cultivo', dia: 'hoy()' } }, { suena: 'bien' }] }, { tipo: 'texto', texto: 'Este mes no toca sembrar nada al aire libre.', si: 'cuenta(toca_sembrar) == 0' }, { tipo: 'texto', estilo: 'nota', texto: 'Toca uno si lo plantas. Es para clima templado: en zona fría, espera un mes más en primavera; en la costa sur, adelántate.' }],
          Recoger: [{ tipo: 'rejilla', de: 'toca_coger', columnas: '2', texto: '{cultivo}', tono: "contiene(plantado.planta, cultivo) ? 'verde' : 'normal'" }],
          'Lo mío': [
            { tipo: 'lista', de: 'invierte(plantado)', texto: '{planta}', detalle: 'Plantado el {fecha(dia)}', derecha: '{dias_entre(dia, hoy())} días', quitar: true, vacia: 'Apunta lo que plantes' },
            { tipo: 'formulario', campos: [{ id: 'planta', etiqueta: 'Qué has plantado' }, { id: 'dia', etiqueta: 'Qué día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Apuntar', en: 'plantado' },
          ],
        }),
      ],
      como_se_usa: 'Mira qué toca este mes, o pregúntame por una hortaliza.',
    },
    pruebas: [
      { con: { mes_visto: 3 }, lee: ['Marzo', 'Tomate', { no: 'Septiembre' }], pasos: [{ toca: 'Tomate' }, { lee: ['Plantado el', '0 días'] }, { pulsa: 'Mes anterior' }, { pulsa: 'Mes anterior' }, { pulsa: 'Mes anterior' }, { lee: ['Diciembre', 'Ajo'] }, { pulsa: 'Mes siguiente' }, { lee: ['Enero'] }] },
      { con: { buscar: 'haba' }, lee: ['Se siembra: octubre, noviembre', 'Se recoge: marzo, abril, mayo'], pasos: [{ pon: '¿Cuándo se siembra…?', valor: 'mango' }, { lee: ['No la tengo apuntada'] }] },
    ],
  },
  {
    id: 'libros_leidos',
    pide: ['Los libros que he leído este año', 'Lista de lecturas pendientes', 'Quiero leer un libro al mes y llevar la cuenta', 'Apunta que he terminado El Quijote y le pongo un nueve', 'Mi biblioteca con notas', 'Qué estoy leyendo ahora y qué viene después', 'Club de lectura'],
    para: 'Libros leídos, empezados y pendientes, con nota y una meta para el año. Para series y películas hay otra.',
    ajusta: { libros: 'los libros; estado: «Leído», «Leyendo» o «Pendiente»; nota de 0 a 10: [{"libro":"El Quijote","autor":"Cervantes","estado":"Leído","nota":9}]', meta_libros: 'cuántos quiere leer este año' },
    invento: {
      nombre: 'Mis libros', icono: '📚', resumen: 'Lo que has leído y lo que te espera',
      datos: { libros: [], meta_libros: 12, ver_estado: 'Leído' },
      calculos: { leidos: "filtra(libros, estado == 'Leído')", vistos: 'invierte(filtra(libros, estado == ver_estado))', leyendo: "filtra(libros, estado == 'Leyendo')" },
      cuerpo: { forma: 'medidor', valor: 'cuenta(leidos)', max: 'meta_libros', texto: '{cuenta(leidos)} de {meta_libros} libros' },
      pantalla: [
        { tipo: 'texto', texto: 'Leyendo: {junta(leyendo.libro)}', tono: 'luz', si: "cuenta(leyendo) > 0 y ver_estado != 'Leyendo'" },
        { tipo: 'opciones', dato: 'ver_estado', opciones: ['Leído', 'Leyendo', 'Pendiente'] },
        { tipo: 'repite', de: 'vistos', piezas: [
          { tipo: 'texto', texto: "{libro}{autor == '' ? '' : ', de ' + autor}" },
          { tipo: 'contador', dato: 'fila.nota', etiqueta: 'Nota', min: '0', max: '10', si: "estado == 'Leído'" },
          fila(boton('Empezar a leerlo', [{ pon: 'libros', fila: 'fila', campo: 'estado', valor: "'Leyendo'" }], { si: "estado == 'Pendiente'" }), boton('Terminado', [{ pon: 'libros', fila: 'fila', campo: 'estado', valor: "'Leído'" }, { pon: 'ver_estado', valor: "'Leído'" }, { suena: 'bien' }, { si: 'cuenta(leidos) == meta_libros', haz: [{ celebra: true }, { di: '¡Meta del año conseguida!' }] }], { estilo: 'principal', si: "estado == 'Leyendo'" }), boton('Quitar', [{ quita: 'libros', fila: 'fila' }], { estilo: 'suave' })),
        ], vacia: "{ver_estado == 'Leído' ? 'Todavía ninguno este año' : ver_estado == 'Leyendo' ? 'No tienes ninguno empezado' : 'Ninguno en espera'}" },
        grupo('Añadir un libro', { tipo: 'formulario', campos: [{ id: 'libro', etiqueta: 'Título' }, { id: 'autor', etiqueta: 'Autor', obligatorio: false }], boton: 'Añadir', al_enviar: [{ anade: 'libros', fila: { libro: 'libro', autor: 'autor', estado: 'ver_estado', nota: '0' } }] }),
        contador('meta_libros', 'Meta del año', '1', '365'),
      ],
      como_se_usa: 'Dime qué estás leyendo, y cuando lo acabes ponle nota.',
    },
    pruebas: [{
      con: { meta_libros: 2, libros: [{ libro: 'El Quijote', autor: 'Cervantes', estado: 'Leído', nota: 9 }, { libro: 'Nada', autor: 'Carmen Laforet', estado: 'Pendiente', nota: 0 }] }, lee: ['1 de 2 libros', 'El Quijote, de Cervantes', 'Nota: 9', { no: 'Laforet' }],
      pasos: [{ pon: '', valor: 'Pendiente' }, { pulsa: 'Empezar a leerlo' }, { lee: ['Ninguno en espera', 'Leyendo: Nada'] }, { pon: '', valor: 'Leyendo' }, { pulsa: 'Terminado' }, { lee: ['2 de 2 libros', { efecto: 'celebra' }] }, { envia: 'Añadir', valores: { libro: 'Patria' } }, { lee: ['3 de 2 libros', 'Patria'] }, { pulsa: 'Quitar' }, { lee: [{ no: 'Patria' }] }],
    }],
  },
  {
    id: 'series_pelis',
    pide: ['Películas que quiero ver', 'Lista de series pendientes', 'No sé qué ver esta noche, elige tú', 'Apunta las pelis que me recomiendan', 'Ponle un ocho a la serie que acabo de terminar', 'Watchlist', 'Qué vemos hoy en la tele'],
    para: 'Series y películas pendientes y vistas, con nota, y una al azar cuando no se sabe qué ver. No conoce la cartelera ni las plataformas.',
    ajusta: { titulos: 'los títulos: [{"cual":"Los otros","tipo_v":"Peli","vista":false,"nota":0}]; tipo_v: «Peli» o «Serie»' },
    invento: {
      nombre: 'Qué vemos', icono: '🍿', resumen: 'Pelis y series pendientes, y tu nota de las vistas',
      datos: { titulos: [], tipo_visto: 'Todo', elegida: '' },
      calculos: { pendientes: "filtra(titulos, no vista y (tipo_visto == 'Todo' o tipo_v == tipo_visto))", vistas: 'filtra(titulos, vista)' },
      acciones: { elige_una: [{ si: 'cuenta(pendientes) > 0', haz: [{ pon: 'elegida', valor: 'elige(pendientes).cual' }, { suena: 'fanfarria' }, { di: 'Hoy, {elegida}' }] }] },
      cuerpo: { forma: 'emoji', emoji: '🍿' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: 'Hoy, {elegida}', tono: 'luz', si: "elegida != '' y alguna(pendientes, cual == elegida)" },
        boton('Elige una por mí', 'elige_una', { estilo: 'principal', si: 'cuenta(pendientes) > 1' }),
        pestanas({
          Pendientes: [
            { tipo: 'opciones', dato: 'tipo_visto', opciones: ['Todo', 'Peli', 'Serie'] },
            { tipo: 'lista', de: 'pendientes', texto: '{cual}', detalle: '{tipo_v}', marca: 'vista', quitar: true, vacia: 'Apunta la primera' },
            { tipo: 'formulario', campos: [{ id: 'cual', etiqueta: 'Título' }, { id: 'tipo_v', etiqueta: 'Qué es', tipo: 'opciones', opciones: ['Peli', 'Serie'], inicial: "'Peli'" }], boton: 'Añadir', al_enviar: [{ anade: 'titulos', fila: { cual: 'cual', tipo_v: 'tipo_v', vista: 'falso', nota: '0' } }] },
          ],
          Vistas: [
            { tipo: 'repite', de: 'ordena(vistas, -nota)', piezas: [{ tipo: 'contador', dato: 'fila.nota', etiqueta: '{cual}', min: '0', max: '10' }], vacia: 'Tacha una pendiente cuando la veas y ponle nota' },
            { tipo: 'lista', de: 'vistas', texto: '{cual}', detalle: 'Desmárcala para volver a verla', marca: 'vista', quitar: true, vacia: ' ', si: 'cuenta(vistas) > 0' },
          ],
        }),
      ],
      como_se_usa: 'Dime los títulos que te recomienden, y si dudas, elijo yo.',
    },
    pruebas: [{
      con: { titulos: [{ cual: 'Los otros', tipo_v: 'Peli', vista: false, nota: 0 }, { cual: 'Cuéntame', tipo_v: 'Serie', vista: false, nota: 0 }] }, lee: ['Los otros', 'Cuéntame', 'Tacha una pendiente'],
      pasos: [{ pon: '', valor: 'Serie' }, { accion: 'elige_una' }, { lee: ['Hoy, Cuéntame', { no: 'Los otros' }] }, { marca: 'Cuéntame' }, { lee: ['Cuéntame: 0', 'Apunta la primera'] }, { pon: 'Cuéntame', valor: 8 }, { lee: ['Cuéntame: 8'] }],
    }],
  },
  {
    id: 'album_cromos',
    pide: ['Qué cromos me faltan', 'Álbum de cromos del niño', 'Tengo repetidos el 14 y el 32', 'Colección de estampas numeradas', 'Marcar los que ya tengo de una colección', 'Lista de faltas para cambiar en el patio'],
    para: 'Una colección numerada: cuáles se tienen, cuáles faltan y los repetidos para cambiar.',
    ajusta: { total_cromos: 'cuántos hay en total', tengo: 'los números que tiene: [1,2,5]', repes: 'los números repetidos: [14,32]' },
    invento: {
      nombre: 'Álbum de cromos', icono: '⚽', resumen: 'Los que tienes, los que faltan y los repes',
      datos: { total_cromos: 200, tengo: [], repes: [], pagina: 1, marco: 'Tengo' },
      calculos: { paginas: 'techo(total_cromos / 42)', pag: 'limita(pagina, 1, paginas)', desde: '(pag - 1) * 42 + 1', faltan: 'filtra(rango(1, total_cromos), no contiene(tengo, fila))', los_tengo: 'total_cromos - cuenta(faltan)' },
      acciones: {
        pagina_siguiente: [{ pon: 'pagina', valor: 'pag == paginas ? 1 : pag + 1' }], pagina_anterior: [{ pon: 'pagina', valor: 'pag == 1 ? paginas : pag - 1' }],
        toca_cromo: [{ si: "marco == 'Tengo'", haz: [{ si: 'contiene(tengo, fila)', haz: [{ quita: 'tengo', donde: 'fila == fuera' }], sino: [{ anade: 'tengo', valor: 'fila' }, { suena: 'toque' }, { si: 'cuenta(faltan) == 0', haz: [{ celebra: true }, { di: '¡Colección completa!' }] }] }], sino: [{ si: 'contiene(repes, fila)', haz: [{ quita: 'repes', donde: 'fila == fuera' }], sino: [{ anade: 'repes', valor: 'fila' }, { suena: 'toque' }] }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'los_tengo', max: 'total_cromos', texto: '{los_tengo} de {total_cromos}' },
      pantalla: [
        { tipo: 'opciones', dato: 'marco', opciones: [{ texto: 'Marcar los que tengo', valor: 'Tengo' }, { texto: 'Marcar repes', valor: 'Repe' }] },
        { tipo: 'rejilla', de: 'rango(desde, min(desde + 41, total_cromos))', columnas: '7', texto: '{fila}', tono: "contiene(repes, fila) ? 'luz' : contiene(tengo, fila) ? 'verde' : 'normal'", toca: 'toca_cromo' },
        { ...fila(boton('Anteriores', 'pagina_anterior', { estilo: 'suave' }), boton('Siguientes', 'pagina_siguiente', { estilo: 'suave' })), si: 'paginas > 1' },
        fila(boton('Copiar los que faltan', [{ copia: 'Me faltan: {junta(faltan)}' }], { activo: 'cuenta(faltan) > 0' }), boton('Copiar repes', [{ copia: 'Tengo repes: {junta(ordena(repes))}' }], { activo: 'cuenta(repes) > 0' })),
        { tipo: 'texto', texto: 'Repes: {junta(ordena(repes))}', tono: 'luz', si: 'cuenta(repes) > 0' },
        contador('total_cromos', 'Cuántos tiene la colección', '1', '500'),
      ],
      como_se_usa: 'Toca los números que tienes, o dime «tengo el 5 y el 18».',
    },
    pruebas: [{ con: { total_cromos: 4, tengo: [1, 2], repes: [2] }, lee: ['2 de 4', 'Repes: 2', { no: 'Siguientes' }], pasos: [{ casilla: 2 }, { lee: ['3 de 4'] }, { casilla: 2 }, { lee: ['2 de 4'] }, { casilla: 2 }, { casilla: 3 }, { lee: ['4 de 4', { efecto: 'celebra' }] }, { pon: '', valor: 'Repe' }, { casilla: 0 }, { lee: ['Repes: 1, 2'] }, { pon: 'Cuántos tiene la colección', valor: 100 }, { lee: ['4 de 100'] }, { pulsa: 'Siguientes' }, { lee: ['Casillas: 43 44'] }, { pulsa: 'Copiar repes' }, { lee: [{ efecto: 'copia' }] }] }],
  },
  {
    id: 'objetos_prestados',
    pide: ['Le he dejado un libro a Marta, que no se me olvide', 'Cosas que he prestado', 'A quién le dejé el taladro', 'Me han dejado un juego y tengo que devolverlo', 'Control de préstamos de discos y juegos', 'Quién tiene mis cosas'],
    para: 'Objetos prestados y los que han dejado a la persona: a quién, desde cuándo y si se han devuelto. No es para dinero.',
    ajusta: { prestamos: 'lo prestado; sentido: «Lo he dejado» o «Me lo han dejado»: [{"cosa":"Taladro","persona":"Luis","sentido":"Lo he dejado","desde_dia":"2026-12-01","devuelto":false}]' },
    invento: {
      nombre: 'Cosas prestadas', icono: '🤝', resumen: 'Quién tiene lo tuyo y qué tienes que devolver',
      datos: { prestamos: [] },
      calculos: { fuera_de_casa: "filtra(prestamos, no devuelto y sentido == 'Lo he dejado')", por_devolver: "filtra(prestamos, no devuelto y sentido == 'Me lo han dejado')", cerrados: 'filtra(prestamos, devuelto)' },
      cuerpo: { forma: 'balanza', izquierda: 'cuenta(fuera_de_casa)', derecha: 'cuenta(por_devolver)', nombre_izquierda: 'He dejado', nombre_derecha: 'Me han dejado' },
      pantalla: [
        { ...grupo('Lo tienen otros', { tipo: 'lista', de: 'fuera_de_casa', texto: '{cosa}', detalle: "{persona}{vacio(desde_dia) ? '' : ', desde el ' + fecha(desde_dia)}", tono: "no vacio(desde_dia) y dias_entre(desde_dia, hoy()) > 60 ? 'coral' : 'normal'", marca: 'devuelto', quitar: true }), si: 'cuenta(fuera_de_casa) > 0' },
        { ...grupo('Tienes que devolver', { tipo: 'lista', de: 'por_devolver', texto: '{cosa}', detalle: "{persona}{vacio(desde_dia) ? '' : ', desde el ' + fecha(desde_dia)}", tono: "no vacio(desde_dia) y dias_entre(desde_dia, hoy()) > 60 ? 'coral' : 'normal'", marca: 'devuelto', quitar: true }), si: 'cuenta(por_devolver) > 0' },
        { tipo: 'formulario', campos: [{ id: 'cosa', etiqueta: 'Qué cosa' }, { id: 'persona', etiqueta: 'Quién', obligatorio: true }, { id: 'sentido', etiqueta: 'Cómo ha sido', tipo: 'opciones', opciones: ['Lo he dejado', 'Me lo han dejado'], inicial: "'Lo he dejado'" }], boton: 'Apuntar', al_enviar: [{ anade: 'prestamos', fila: { cosa: 'cosa', persona: 'persona', sentido: 'sentido', desde_dia: 'hoy()', devuelto: 'falso' } }] },
        { ...grupo('Ya devueltas', { tipo: 'lista', de: 'cerrados', texto: '{cosa}', detalle: '{persona}', marca: 'devuelto', quitar: true }), si: 'cuenta(cerrados) > 0' },
      ],
      como_se_usa: 'Dime «le he dejado el taladro a Luis» y táchalo cuando vuelva.',
    },
    pruebas: [{
      con: { prestamos: [{ cosa: 'Taladro', persona: 'Luis', sentido: 'Lo he dejado', desde_dia: '$hoy-70', devuelto: false }] }, lee: ['Lo tienen otros', 'Taladro', 'Luis, desde el', { no: 'Tienes que devolver' }],
      pasos: [{ envia: 'Apuntar', valores: { cosa: 'Catan', persona: 'Marta', sentido: 'Me lo han dejado' } }, { lee: ['Tienes que devolver', 'Catan'] }, { marca: 'Taladro' }, { lee: ['Ya devueltas', { no: 'Lo tienen otros' }] }, { quita: 'Taladro' }, { lee: [{ no: 'Taladro' }] }],
    }],
  },
  {
    id: 'metronomo',
    pide: ['Un metrónomo', 'Márcame el ritmo a 90 pulsaciones', 'Compás de tres por cuatro para ensayar', 'Quiero practicar con la guitarra a tempo', 'A cuántos bpm va esta canción', 'Que suene un clic a cada pulso'],
    para: 'Marca el pulso para tocar o bailar, con su compás, y mide el de una canción dando toques. No pone música.',
    ajusta: { pulsaciones: 'pulsaciones por minuto (bpm)', compas: 'tiempos del compás: 2, 3, 4, 6; 1, sin acento' },
    invento: {
      nombre: 'Metrónomo', icono: '🎼', resumen: 'Marca el pulso a la velocidad que quieras',
      datos: { pulsaciones: 90, compas: 4, golpe: 0, toques_dados: 0, ultimo_toque: 0 },
      calculos: { aire: "pulsaciones < 60 ? 'Largo' : pulsaciones < 76 ? 'Adagio' : pulsaciones < 108 ? 'Andante' : pulsaciones < 120 ? 'Moderato' : pulsaciones < 168 ? 'Allegro' : 'Presto'" },
      cronos: { pulso: { segundos: '60 / max(30, pulsaciones)', repite: true, al_terminar: 'marca_golpe' }, medida: {} },
      acciones: {
        marca_golpe: [{ pon: 'golpe', valor: 'resto(golpe, compas) + 1' }, { si: 'golpe == 1 y compas > 1', haz: [{ suena: 'bien' }], sino: [{ suena: 'tic' }] }],
        empezar: [{ crono: 'medida', orden: 'reinicia' }, { vacia: 'toques_dados' }, { vacia: 'golpe' }, { crono: 'pulso', orden: 'reinicia' }, { haz: 'marca_golpe' }, { crono: 'pulso', orden: 'empieza' }],
        parar: [{ crono: 'pulso', orden: 'reinicia' }, { vacia: 'golpe' }],
        toque_a_ritmo: [{ si: 'toques_dados == 0 o lleva(medida) - ultimo_toque > 2.5', haz: [{ crono: 'medida', orden: 'reinicia' }, { crono: 'medida', orden: 'empieza' }, { pon: 'toques_dados', valor: '1' }, { pon: 'ultimo_toque', valor: '0' }], sino: [{ pon: 'ultimo_toque', valor: 'lleva(medida)' }, { pon: 'toques_dados', valor: 'toques_dados + 1' }, { si: 'ultimo_toque > 0', haz: [{ pon: 'pulsaciones', valor: 'limita(redondea(60 * (toques_dados - 1) / ultimo_toque), 30, 240)' }] }] }],
      },
      cuerpo: { forma: 'texto', texto: '{pulsaciones}' },
      pantalla: [
        { tipo: 'rejilla', de: 'rango(1, compas)', columnas: 'compas', texto: '{fila}', tono: "fila == golpe ? (fila == 1 ? 'luz' : 'verde') : 'normal'" },
        fila(boton('Empezar', 'empezar', { estilo: 'principal', si: 'no en_marcha(pulso)' }), boton('Parar', 'parar', { estilo: 'principal', si: 'en_marcha(pulso)' }), boton('Toca aquí a ritmo', 'toque_a_ritmo', { si: 'no en_marcha(pulso)' })),
        { tipo: 'deslizador', dato: 'pulsaciones', min: '30', max: '240', etiqueta: 'Pulsaciones por minuto', valor: '{aire}' },
        contador('pulsaciones', 'De una en una', '30', '240'),
        { tipo: 'opciones', dato: 'compas', etiqueta: 'Tiempos del compás', opciones: [{ texto: 'Sin acento', valor: 1 }, { texto: '2', valor: 2 }, { texto: '3', valor: 3 }, { texto: '4', valor: 4 }, { texto: '6', valor: 6 }], al_cambiar: [{ vacia: 'golpe' }] },
        { tipo: 'texto', estilo: 'nota', texto: 'Para saber a cuánto va una canción, dale a «Toca aquí a ritmo» unas cuantas veces.', si: 'no en_marcha(pulso)' },
      ],
      como_se_usa: 'Dale a Empezar. Si no sabes la velocidad, da toques a ritmo y la mido.',
    },
    pruebas: [{ con: { pulsaciones: 120, compas: 3 }, lee: ['(cuerpo: texto 120)', 'Allegro', 'Casillas: 1 2 3'], pasos: [{ pulsa: 'Toca aquí a ritmo' }, { espera: 1 }, { pulsa: 'Toca aquí a ritmo' }, { espera: 1 }, { pulsa: 'Toca aquí a ritmo' }, { lee: ['(cuerpo: texto 60)', 'Adagio'] }, { pulsa: 'Empezar' }, { lee: [{ efecto: 'suena' }, 'Parar'] }, { espera: 1 }, { lee: [{ efecto: 'suena' }] }, { pulsa: 'Parar' }, { lee: ['Empezar'] }] }],
  },
  {
    id: 'acordes_guitarra',
    pide: ['Cómo se pone el acorde de Fa en la guitarra', 'Acordes de guitarra', 'Estoy aprendiendo a tocar y no me sé las posturas', 'Los acordes de una canción: Do, Sol, La menor y Fa', 'Enséñame dónde van los dedos para Re menor', 'Tabla de posiciones para principiantes'],
    para: 'Dónde se pisa cada acorde de guitarra, y los de una canción seguidos. No afina ni enseña otros instrumentos.',
    ajusta: { acorde_visto: 'el acorde: «Fa», «Re m» (menor) o «Sol 7»', cancion: 'los acordes de su canción, escritos igual: ["Do","Sol","La m","Fa"]' },
    invento: {
      nombre: 'Acordes de guitarra', icono: '🎸', resumen: 'Dónde va cada dedo, acorde por acorde',
      datos: { acorde_visto: 'Do', cancion: ['Do', 'Sol', 'La m', 'Fa'], acordes: ACORDES },
      calculos: {
        dibujo_v: 'busca(acordes, acorde == acorde_visto).dibujo', dedos: "parte(vacio(dibujo_v) ? 'xxxxxx' : dibujo_v, '')", nota_v: "parte(acorde_visto, ' ')[0]", tipo_acorde: "contiene(acorde_visto, ' m') ? 'm' : contiene(acorde_visto, '7') ? '7' : ''",
        cejilla: "cuenta(dedos, fila != 'x') == cuenta(dedos, fila != 'x' y numero(fila) > 0) y cuenta(dedos, fila == min(filtra(dedos, fila != 'x' y numero(fila) > 0))) > 1 ? min(filtra(dedos, fila != 'x' y numero(fila) > 0)) : 0",
      },
      acciones: { siguiente_acorde: [{ si: 'cuenta(cancion) > 0', haz: [{ pon: 'acorde_visto', valor: 'cancion[resto(posicion(cancion, fila == acorde_visto) + 1, cuenta(cancion))]' }] }] },
      cuerpo: { forma: 'texto', texto: '{acorde_visto}' },
      pantalla: [
        { tipo: 'rejilla', de: 'rango(0, 35)', columnas: '6', texto: "{indice < 6 ? (dedos[indice] == 'x' ? '✕' : dedos[indice] == '0' ? '○' : '') : dedos[resto(indice, 6)] == suelo(indice / 6) ? '●' : ''}", tono: "indice >= 6 y dedos[resto(indice, 6)] == suelo(indice / 6) ? 'luz' : 'normal'" },
        { tipo: 'texto', estilo: 'nota', texto: "De izquierda a derecha, de la cuerda gorda a la fina; cada fila es un traste. ○ al aire, ✕ no se toca.{cejilla > 0 ? ' Con cejilla en el traste ' + cejilla + '.' : ''}" },
        { tipo: 'opciones', dato: 'acorde_visto', etiqueta: 'Los de tu canción', opciones: 'filtra(cancion, alguna(acordes, acorde == fuera))', si: 'cuenta(cancion) > 0' },
        { tipo: 'opciones', dato: 'acorde_visto', etiqueta: 'Mayores', opciones: "filtra(acordes.acorde, no contiene(fila, ' '))" }, { tipo: 'opciones', dato: 'acorde_visto', etiqueta: 'Menores', opciones: "filtra(acordes.acorde, contiene(fila, ' m'))" }, { tipo: 'opciones', dato: 'acorde_visto', etiqueta: 'De séptima', opciones: "filtra(acordes.acorde, contiene(fila, '7'))" },
        fila(boton('Añadir {acorde_visto} a la canción', [{ anade: 'cancion', valor: 'acorde_visto' }], { activo: 'no contiene(cancion, acorde_visto)' }), boton('Vaciar la canción', [{ vacia: 'cancion' }], { estilo: 'suave', activo: 'cuenta(cancion) > 0' })),
      ],
      como_se_usa: 'Dime un acorde, o los de tu canción, y te enseño dónde van los dedos.',
    },
    pruebas: [
      { con: { acorde_visto: 'Re m', cancion: ['Re m', 'La 7'] }, lee: ['(cuerpo: texto Re m)', '✕ ✕ ○ · · · · · · · · ● · · · ● · · · · · · ● ·', { no: 'cejilla' }], pasos: [{ accion: 'siguiente_acorde' }, { lee: ['(cuerpo: texto La 7)'] }, { pon: 'Mayores', valor: 'Fa' }, { lee: ['cejilla en el traste 1'] }, { pulsa: 'Añadir Fa a la canción' }, { lee: ['Re m / La 7 / «Fa»'] }] },
      { con: { acorde_visto: 'Si m' }, lee: ['cejilla en el traste 2'], pasos: [{ pulsa: 'Vaciar la canción' }, { lee: [{ no: 'Los de tu canción' }] }] },
    ],
  },
  {
    id: 'contador_punto',
    pide: ['Contador de vueltas para tejer', 'Estoy haciendo un jersey de punto y pierdo la cuenta', 'Ganchillo: avísame cada seis vueltas para aumentar', 'Llevar las filas de la bufanda', 'Cuenta las pasadas de crochet', 'El dibujo se repite cada ocho vueltas'],
    para: 'Vueltas o pasadas de punto y ganchillo, con aviso cada tantas para aumentar, menguar o repetir el dibujo.',
    ajusta: { vuelta_n: 'vuelta por la que va', cada_n: 'cada cuántas vueltas hay que hacer algo; 0, nunca', que_toca: 'qué se hace entonces: «aumentar 2 puntos»', meta_vueltas: 'vueltas en total; 0 si no se sabe' },
    invento: {
      nombre: 'Vueltas de punto', icono: '🧶', resumen: 'Lleva la cuenta de las vueltas y avisa cuando toca',
      datos: { vuelta_n: 0, cada_n: 0, que_toca: 'aumentar', meta_vueltas: 0 },
      calculos: { toca_ahora: 'cada_n > 0 y vuelta_n > 0 y resto(vuelta_n, cada_n) == 0' },
      acciones: {
        otra_vuelta: [{ pon: 'vuelta_n', valor: 'vuelta_n + 1' }, { suena: 'toque' }, { si: 'toca_ahora', haz: [{ vibra: true }, { suena: 'bien' }, { di: 'En la vuelta {vuelta_n}, {que_toca}' }] }, { si: 'meta_vueltas > 0 y vuelta_n == meta_vueltas', haz: [{ celebra: true }, { di: '¡Última vuelta!' }] }],
        quitar_vuelta: [{ si: 'vuelta_n > 0', haz: [{ pon: 'vuelta_n', valor: 'vuelta_n - 1' }] }], de_cero: [{ vacia: 'vuelta_n' }],
      },
      cuerpo: { forma: 'texto', texto: '{vuelta_n}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{toca_ahora ? 'En esta vuelta: ' + que_toca : cada_n > 0 ? 'Para ' + que_toca + (cada_n - resto(vuelta_n, cada_n) == 1 ? ' falta 1 vuelta' : ' faltan ' + (cada_n - resto(vuelta_n, cada_n)) + ' vueltas') : vuelta_n == 1 ? 'vuelta' : 'vueltas'}", tono: "toca_ahora ? 'coral' : 'luz'" },
        boton('Otra vuelta', 'otra_vuelta', { estilo: 'grande' }),
        fila(boton('Me he pasado, quita una', 'quitar_vuelta', { activo: 'vuelta_n > 0' }), boton('De cero', 'de_cero', { estilo: 'suave', activo: 'vuelta_n > 0' })),
        { tipo: 'progreso', valor: 'vuelta_n', max: 'meta_vueltas', etiqueta: 'De {meta_vueltas} vueltas', si: 'meta_vueltas > 0' },
        contador('cada_n', 'Avisar cada (vueltas)', '0', '200'),
        { tipo: 'campo', dato: 'que_toca', etiqueta: 'Qué toca entonces', si: 'cada_n > 0' },
        contador('meta_vueltas', 'Vueltas en total', '0', '2000', { paso: 10 }),
      ],
      como_se_usa: 'Toca «Otra vuelta» al acabar cada una, o dime «otra».',
    },
    pruebas: [
      { con: { vuelta_n: 5, cada_n: 6, que_toca: 'aumentar 2 puntos', meta_vueltas: 7 }, lee: ['(cuerpo: texto 5)', 'falta 1 vuelta', '71 %'], pasos: [{ pulsa: 'Otra vuelta' }, { lee: ['En esta vuelta: aumentar 2 puntos', { efecto: 'di' }] }, { pulsa: 'Otra vuelta' }, { lee: ['faltan 5 vueltas', { efecto: 'celebra' }] }, { pulsa: 'Me he pasado, quita una' }, { lee: ['(cuerpo: texto 6)'] }] },
      { lee: ['(cuerpo: texto 0)', { no: 'Qué toca' }], pasos: [{ pulsa: 'Otra vuelta' }, { lee: ['(cuerpo: texto 1)'] }] },
    ],
  },
  {
    id: 'ruta_senderismo',
    pide: ['Cuánto se tarda en una ruta de montaña de 12 kilómetros', 'Senderismo: a qué hora llegamos si salimos a las nueve', 'Calcula la duración de la excursión con 600 metros de subida', 'Qué llevo en la mochila para ir al monte', 'Vamos a hacer una caminata el domingo', 'Nos dará tiempo a volver antes de que anochezca'],
    para: 'Tiempo de una ruta a pie según distancia y desnivel, hora de llegada antes de anochecer y qué llevar. No conoce rutas ni el tiempo que hará.',
    ajusta: { km_ruta: 'kilómetros en total', subida: 'metros de subida acumulada', bajada: 'metros de bajada acumulada', paradas: 'minutos de paradas', sale: 'hora de salida, HH:MM', anochece: 'hora a la que anochece, HH:MM' },
    invento: {
      nombre: 'Ruta a pie', icono: '🥾', resumen: 'Cuánto se tarda, a qué hora se llega y qué llevar',
      datos: {
        km_ruta: 10, subida: 300, bajada: 300, paradas: 45, sale: '09:00', anochece: '18:00',
        mochila: ['Agua: litro y medio por persona', 'Comida y algo dulce', 'Ropa de abrigo e impermeable', 'Gorra y crema solar', 'Móvil cargado y batería', 'Mapa o ruta descargada', 'Botiquín y manta térmica', 'Linterna', 'Bolsa para la basura'].map((cosa) => ({ cosa, dentro: false })),
      },
      calculos: { llano: 'km_ruta / 4 * 60', cuestas: 'subida / 400 * 60 + bajada / 600 * 60', andando: 'redondea(max(llano, cuestas) + min(llano, cuestas) / 2)', en_total: 'andando + paradas', llega: 'suma_minutos(sale, en_total)', de_dia: 'minutos_entre(sale, anochece) - en_total' },
      cuerpo: { forma: 'texto', texto: "{suelo(en_total / 60)} h{resto(en_total, 60) > 0 ? ' ' + resto(en_total, 60) : ''}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "Llegas a las {llega}. {de_dia < 0 ? 'Ya será de noche: sal antes' : de_dia < 60 ? 'Vas justo de luz' : 'Te sobra luz'}", tono: "de_dia < 0 ? 'coral' : de_dia < 60 ? 'luz' : 'verde'" },
        pestanas({
          Ruta: [
            contador('km_ruta', 'Kilómetros en total', '0', '100'), contador('subida', 'Metros de subida', '0', '5000', { paso: 50 }), contador('bajada', 'Metros de bajada', '0', '5000', { paso: 50 }), contador('paradas', 'Minutos de paradas', '0', '600', { paso: 5 }),
            fila({ tipo: 'campo', dato: 'sale', formato: 'hora', etiqueta: 'Salida' }, { tipo: 'campo', dato: 'anochece', formato: 'hora', etiqueta: 'Anochece' }),
            { tipo: 'texto', estilo: 'nota', texto: 'Andando, {suelo(andando / 60)} h {resto(andando, 60)} min, a paso normal: 4 km por hora en llano, 400 metros de subida por hora y 600 de bajada. Con niños, cuenta más.' },
          ],
          Mochila: [{ tipo: 'lista', de: 'mochila', texto: '{cosa}', marca: 'dentro', quitar: true, vacia: 'Mochila vacía' }, { tipo: 'formulario', campos: [{ id: 'cosa', etiqueta: 'Otra cosa' }], boton: 'Añadir', al_enviar: [{ anade: 'mochila', fila: { cosa: 'cosa', dentro: 'falso' } }] }],
        }),
      ],
      como_se_usa: 'Dime los kilómetros y los metros de subida, y te digo a qué hora llegas.',
    },
    pruebas: [
      { con: { km_ruta: 12, subida: 600, bajada: 600, paradas: 60, sale: '09:00', anochece: '18:00' }, lee: ['5 h 15', 'Llegas a las 14:15', 'Te sobra luz', '4 h 15 min'], pasos: [{ pon: 'Salida', valor: '12:00' }, { lee: ['17:15', 'Vas justo de luz'] }, { pon: 'Metros de subida', valor: 0 }, { pon: 'Metros de bajada', valor: 0 }, { lee: ['(cuerpo: texto 4 h)', '16:00'] }, { marca: 'Linterna' }, { lee: ['[x] Linterna'] }] },
      { con: { km_ruta: 20, subida: 0, bajada: 0, paradas: 0, sale: '15:00' }, lee: ['20:00', 'Ya será de noche'], pasos: [{ pon: 'Kilómetros en total', valor: 0 }, { lee: ['(cuerpo: texto 0 h)', '15:00'] }] },
    ],
  },
  {
    id: 'exposicion_foto',
    pide: ['Qué velocidad pongo en la cámara', 'Aprender a hacer fotos en manual', 'Triángulo de exposición', 'Ajustes para fotografiar un concierto', 'Me salen las fotos movidas y oscuras', 'Apertura, ISO y obturación para un día nublado'],
    para: 'La velocidad que hace falta según la luz, el diafragma y la ISO de la cámara, y si saldrá movida. No hace fotos.',
    ajusta: { escena: 'la luz: Nieve o playa, Pleno sol, Algo nublado, Nublado o sombra, Atardecer, Interior con mucha luz, Concierto, Calle de noche, Casa de noche', diafragma: 'el número f: 1.8, 2.8, 4, 5.6, 8, 11, 16', iso: 'ISO: 100, 200, 400, 800, 1600, 3200, 6400', focal: 'milímetros del objetivo' },
    invento: {
      nombre: 'Foto en manual', icono: '📷', resumen: 'La velocidad que toca según la luz',
      datos: {
        escena: 'Pleno sol', diafragma: 8, iso: 100, focal: 50,
        luces: [['Nieve o playa', 16], ['Pleno sol', 15], ['Algo nublado', 13], ['Nublado o sombra', 12], ['Atardecer', 11], ['Concierto', 8], ['Interior con mucha luz', 8], ['Calle de noche', 7], ['Casa de noche', 5]].map(([nombre_luz, luz]) => ({ nombre_luz, luz })),
      },
      calculos: {
        segundos_foto: 'diafragma ^ 2 / (2 ^ busca(luces, nombre_luz == escena).luz * iso / 100)', parte_v: 'el_menor([8000, 4000, 2000, 1000, 500, 250, 125, 60, 30, 15, 8, 4, 2], abs(logaritmo(fila * segundos_foto, 2)))',
        velocidad: "segundos_foto >= 0.75 ? num(redondea(segundos_foto)) + ' s' : '1/' + parte_v", movida: 'segundos_foto > 1.4 / focal', quemada: 'segundos_foto < 1 / 11000',
      },
      cuerpo: { forma: 'texto', texto: '{velocidad}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{quemada ? 'Demasiada luz: cierra el diafragma o baja la ISO' : movida ? 'A pulso saldrá movida: trípode, más ISO o abre el diafragma' : 'A pulso saldrá nítida'}", tono: "quemada o movida ? 'coral' : 'verde'" },
        { tipo: 'opciones', dato: 'escena', etiqueta: 'La luz que hay', opciones: 'luces.nombre_luz' },
        { tipo: 'opciones', dato: 'diafragma', etiqueta: 'Diafragma', opciones: [1.8, 2.8, 4, 5.6, 8, 11, 16].map((f) => ({ texto: `f/${String(f).replace('.', ',')}`, valor: f })) },
        { tipo: 'opciones', dato: 'iso', etiqueta: 'ISO', opciones: [100, 200, 400, 800, 1600, 3200, 6400] },
        contador('focal', 'Objetivo (mm)', '10', '600', { paso: 5 }),
        { tipo: 'texto', estilo: 'nota', texto: 'f pequeño: entra más luz y el fondo sale borroso. ISO alta: más luz, pero más grano. Para congelar niños o deporte, 1/500 o más rápido.' },
      ],
      como_se_usa: 'Dime qué luz hay y qué diafragma e ISO tienes puestos.',
    },
    pruebas: [
      { con: { escena: 'Pleno sol', diafragma: 16, iso: 100 }, lee: ['1/125', 'nítida'], pasos: [{ pon: 'La luz que hay', valor: 'Casa de noche' }, { lee: ['8 s', 'movida'] }, { pon: 'Diafragma', valor: 1.8 }, { pon: 'ISO', valor: 3200 }, { lee: ['1/250|1/320', 'nítida'] }] },
      { con: { escena: 'Nieve o playa', diafragma: 1.8, iso: 400 }, lee: ['Demasiada luz'], pasos: [{ pon: 'Diafragma', valor: 8 }, { lee: ['1/4000', 'nítida'] }] },
    ],
  },
  {
    id: 'pintar_habitacion',
    pide: ['Cuánta pintura necesito para el salón', 'Voy a pintar una habitación de 4 por 3', 'Litros de pintura para las paredes', 'Cuántos botes compro para dos manos', 'Pintar el piso, techo incluido', 'Metros cuadrados de pared'],
    para: 'Litros y botes de pintura según las medidas de la habitación, las puertas y ventanas y las manos.',
    ajusta: { largo_m: 'largo en metros', ancho_m: 'ancho en metros', alto_m: 'altura del techo en metros', puertas: 'cuántas puertas', ventanas: 'cuántas ventanas', manos: 'manos de pintura', con_techo: 'true si pinta el techo', rinde: 'metros cuadrados que cubre un litro', bote: 'litros de cada bote' },
    invento: {
      nombre: 'Pintar la habitación', icono: '🎨', resumen: 'Los litros de pintura que hacen falta',
      datos: { largo_m: 4, ancho_m: 3, alto_m: 2.5, puertas: 1, ventanas: 1, manos: 2, con_techo: false, rinde: 10, bote: 4 },
      calculos: { metros: 'redondea(max(0, 2 * (largo_m + ancho_m) * alto_m - puertas * 1.6 - ventanas * 1.5) + (con_techo ? largo_m * ancho_m : 0), 2)', litros: 'rinde > 0 ? metros * manos / rinde : 0', botes: 'techo(redondea(litros / bote, 4))' },
      cuerpo: { forma: 'texto', texto: '{num(redondea(litros, 1))} L' },
      pantalla: [
        fila(cifra('Botes', 'botes', { detalle: 'de {num(bote)} litros', tono: 'luz' }), cifra('Superficie', "num(redondea(metros, 1)) + ' m²'", { detalle: 'cada mano' })),
        contador('largo_m', 'Largo (m)', '0', '50', { paso: 0.1 }), contador('ancho_m', 'Ancho (m)', '0', '50', { paso: 0.1 }), contador('alto_m', 'Alto (m)', '0', '10', { paso: 0.1 }),
        fila(contador('puertas', 'Puertas', '0', '20'), contador('ventanas', 'Ventanas', '0', '20')),
        { tipo: 'interruptor', dato: 'con_techo', etiqueta: 'Pintar también el techo' },
        fila(contador('manos', 'Manos', '1', '5'), contador('bote', 'Litros por bote', '1', '25')),
        contador('rinde', 'Un litro cubre (m²)', '1', '20'),
        { tipo: 'texto', estilo: 'nota', texto: 'Cada puerta quita 1,6 m² y cada ventana 1,5. Lo que cubre un litro viene en el bote: suele ser de 8 a 12 m². De un color oscuro a uno claro, cuenta una mano más.' },
      ],
      como_se_usa: 'Dime lo que mide la habitación y te digo cuánta pintura comprar.',
    },
    pruebas: [
      { con: { largo_m: 4, ancho_m: 3, alto_m: 2.5, puertas: 1, ventanas: 1 }, lee: ['6,4 L', 'Botes: 2', '31,9 m²'], pasos: [{ pon: 'Pintar también el techo' }, { lee: ['8,8 L', '43,9 m²', 'Botes: 3'] }, { pon: 'Litros por bote', valor: 15 }, { lee: ['Botes: 1'] }] },
      { con: { largo_m: 0, ancho_m: 0 }, lee: ['0 L', 'Botes: 0'], pasos: [{ pon: 'Largo (m)', valor: 5 }, { lee: ['21,9 m²'] }] },
    ],
  },
  {
    id: 'baldosas_suelo',
    pide: ['Cuántas baldosas necesito', 'Azulejos para el baño, cuántas cajas compro', 'Poner tarima en un cuarto de 12 metros', 'Suelo laminado, cuánto pido contando los recortes', 'Alicatar la cocina con piezas de 20 por 20', 'Metros de suelo que hay que comprar'],
    para: 'Piezas y cajas de baldosa, azulejo o tarima para una superficie, con lo que se pierde en cortes.',
    ajusta: { largo_m: 'largo en metros', ancho_m: 'ancho (o alto, si es pared) en metros', pieza_largo: 'largo de la pieza en centímetros', pieza_ancho: 'ancho de la pieza en centímetros', merma: 'porcentaje de más por los cortes', caja_m2: 'metros cuadrados que trae la caja; 0 si no se sabe', precio_m2: 'precio del metro cuadrado; 0 si no se sabe' },
    invento: {
      nombre: 'Suelo y azulejos', icono: '🔲', resumen: 'Las piezas y cajas que hay que comprar',
      datos: { largo_m: 4, ancho_m: 3, pieza_largo: 60, pieza_ancho: 60, merma: 10, caja_m2: 0, precio_m2: 0 },
      calculos: { superficie: 'largo_m * ancho_m', con_merma: 'redondea(superficie * (1 + merma / 100), 3)', piezas_n: 'techo(redondea(con_merma * 10000 / (pieza_largo * pieza_ancho), 4))', cajas_n: 'caja_m2 > 0 ? techo(redondea(con_merma / caja_m2, 4)) : 0' },
      cuerpo: { forma: 'texto', texto: "{caja_m2 > 0 ? cajas_n + (cajas_n == 1 ? ' caja' : ' cajas') : piezas_n + (piezas_n == 1 ? ' pieza' : ' piezas')}" },
      pantalla: [
        fila(cifra('Piezas', 'piezas_n', { tono: 'luz', si: 'caja_m2 > 0' }), cifra('Metros', "num(redondea(con_merma, 1)) + ' m²'", { detalle: 'con los cortes' }), cifra('Precio', 'euros((caja_m2 > 0 ? cajas_n * caja_m2 : con_merma) * precio_m2)', { si: 'precio_m2 > 0' })),
        fila(contador('largo_m', 'Largo (m)', '0', '100', { paso: 0.1 }), contador('ancho_m', 'Ancho (m)', '0', '100', { paso: 0.1 })),
        fila(contador('pieza_largo', 'Pieza, largo (cm)', '1', '300', { paso: 5 }), contador('pieza_ancho', 'Pieza, ancho (cm)', '1', '300', { paso: 5 })),
        contador('merma', 'De más, por los cortes (%)', '0', '50'),
        fila({ tipo: 'campo', dato: 'caja_m2', formato: 'numero', etiqueta: 'm² por caja', pista: 'Si lo sabes' }, { tipo: 'campo', dato: 'precio_m2', formato: 'numero', etiqueta: 'Euros el m²' }),
        { tipo: 'texto', estilo: 'nota', texto: 'Un 10 % de más si va recto; un 15 % en diagonal o en espiga. Guarda siempre alguna de repuesto.' },
      ],
      como_se_usa: 'Dime lo que mide el sitio y el tamaño de la pieza.',
    },
    pruebas: [
      { con: { largo_m: 4, ancho_m: 3, pieza_largo: 60, pieza_ancho: 60, merma: 10, caja_m2: 1.44, precio_m2: 20 }, lee: ['10 cajas', 'Piezas: 37', '13,2 m²', '288 €'], pasos: [{ pon: 'm² por caja', valor: 0 }, { lee: ['(cuerpo: texto 37 piezas)', '264 €'] }, { pon: 'De más, por los cortes (%)', valor: 0 }, { lee: ['34 piezas', '240 €'] }] },
      { con: { largo_m: 0 }, lee: ['0 piezas', { no: 'Precio' }, { no: 'cajas' }], pasos: [{ pon: 'Largo (m)', valor: 1 }, { pon: 'm² por caja', valor: 1.44 }, { lee: ['3 cajas', 'Piezas: 10'] }] },
    ],
  },
  {
    id: 'colgar_cuadros',
    pide: ['A qué distancia pongo los cuadros para que queden centrados', 'Colgar tres marcos en la pared del sofá', 'Dónde hago los agujeros para que quede simétrico', 'Repartir estantes o focos a la misma distancia', 'Separación igual entre láminas', 'Centrar un cuadro en la pared'],
    para: 'Dónde marcar en la pared para repartir varios cuadros, focos o baldas iguales a la misma distancia.',
    ajusta: { pared_cm: 'ancho de la pared en centímetros', cuantos_c: 'cuántos cuadros', ancho_c: 'ancho de cada cuadro en centímetros', entre_cm: 'separación entre cuadros en centímetros; 0 para repartirlos por toda la pared' },
    invento: {
      nombre: 'Colgar cuadros', icono: '🖼️', resumen: 'Dónde hacer cada agujero para que quede centrado',
      datos: { pared_cm: 300, cuantos_c: 3, ancho_c: 40, entre_cm: 0 },
      calculos: { hueco: 'entre_cm > 0 ? entre_cm : (pared_cm - cuantos_c * ancho_c) / (cuantos_c + 1)', borde: 'entre_cm > 0 ? (pared_cm - cuantos_c * ancho_c - (cuantos_c - 1) * entre_cm) / 2 : hueco', caben: 'borde >= 0 y hueco >= 0' },
      cuerpo: { forma: 'emoji', emoji: '🖼️' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{caben ? 'Deja ' + num(redondea(borde, 1)) + ' cm a cada lado' + (cuantos_c > 1 ? ' y ' + num(redondea(hueco, 1)) + ' cm entre ellos' : '') : 'No caben: faltan ' + num(redondea(entre_cm > 0 ? -borde * 2 : cuantos_c * ancho_c - pared_cm, 1)) + ' cm'}", tono: "caben ? 'luz' : 'coral'" },
        { tipo: 'tabla', de: 'rango(1, cuantos_c)', columnas: [{ titulo: 'Cuadro', texto: '{fila}' }, { titulo: 'Empieza en', texto: '{num(redondea(borde + (fila - 1) * (ancho_c + hueco), 1))} cm' }, { titulo: 'Clavo en', texto: '{num(redondea(borde + (fila - 1) * (ancho_c + hueco) + ancho_c / 2, 1))} cm' }], si: 'caben' },
        contador('pared_cm', 'Ancho de la pared (cm)', '10', '3000', { paso: 5 }),
        fila(contador('cuantos_c', 'Cuántos', '1', '12'), contador('ancho_c', 'Ancho de cada uno', '1', '500')),
        contador('entre_cm', 'Separación fija (0, repartidos)', '0', '300'),
        { tipo: 'texto', estilo: 'nota', texto: 'Mide desde la esquina izquierda. El centro del cuadro, a metro y medio del suelo; sobre el sofá, deja unos 20 cm.' },
      ],
      como_se_usa: 'Dime lo que mide la pared, cuántos cuadros son y su ancho.',
    },
    pruebas: [
      { con: { pared_cm: 300, cuantos_c: 3, ancho_c: 40 }, lee: ['Deja 45 cm a cada lado y 45 cm entre ellos', '1 | 45 cm | 65 cm', '2 | 130 cm | 150 cm', '3 | 215 cm | 235 cm'], pasos: [{ pon: 'Separación fija (0, repartidos)', valor: 10 }, { lee: ['Deja 80 cm a cada lado y 10 cm', '1 | 80 cm | 100 cm', '3 | 180 cm | 200 cm'] }, { pon: 'Ancho de cada uno', valor: 100 }, { lee: ['No caben: faltan 20 cm'] }] },
      { con: { pared_cm: 201, cuantos_c: 1, ancho_c: 60 }, lee: ['Deja 70,5 cm a cada lado', '100,5 cm', { no: 'entre ellos' }], pasos: [{ pon: 'Cuántos', valor: 4 }, { lee: ['No caben: faltan 39 cm'] }] },
    ],
  },
  {
    id: 'cajas_mudanza',
    pide: ['Nos mudamos, quiero saber qué hay en cada caja', 'Inventario de cajas de la mudanza', 'En qué caja metí los cubiertos', 'Numerar las cajas y apuntar lo que llevan', 'Organizar el trastero por cajas', 'Buscar algo entre las cajas guardadas'],
    para: 'Cajas numeradas de una mudanza o un trastero, con lo que lleva cada una y un buscador.',
    ajusta: { cajas: 'las cajas: [{"numero_caja":1,"sala":"Cocina","lleva_dentro":"Cubiertos y sartenes","abierta":false}]', salas: 'las habitaciones: ["Cocina","Salón"]' },
    invento: {
      nombre: 'Cajas de la mudanza', icono: '📦', resumen: 'Qué hay en cada caja y dónde va',
      datos: { cajas: [], salas: ['Cocina', 'Salón', 'Dormitorio', 'Baño', 'Trastero', 'Otros'], buscar: '' },
      calculos: { siguiente_n: 'max(cajas, numero_caja) + 1', vistas: 'ordena(filtra(cajas, vacio(buscar) o contiene(lleva_dentro, buscar) o contiene(sala, buscar)), numero_caja)', abiertas: 'cuenta(cajas, abierta)' },
      cuerpo: { forma: 'texto', texto: "{no vacio(buscar) y cuenta(vistas) == 1 ? 'Caja ' + vistas[0].numero_caja : cuenta(cajas) == 0 ? '📦' : cuenta(cajas) + (cuenta(cajas) == 1 ? ' caja' : ' cajas')}" },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'lleva_dentro', etiqueta: 'Qué lleva la caja nueva' }, { id: 'sala', etiqueta: 'Dónde va', tipo: 'opciones', opciones: 'salas' }], boton: 'Cerrar caja', al_enviar: [{ anade: 'cajas', fila: { numero_caja: 'siguiente_n', sala: 'sala', lleva_dentro: 'lleva_dentro', abierta: 'falso' } }, { vacia: 'buscar' }, { di: 'Es la caja {siguiente_n - 1}' }] },
        { tipo: 'campo', dato: 'buscar', etiqueta: '¿Dónde está…?', pista: 'cubiertos', si: 'cuenta(cajas) > 1' },
        { tipo: 'lista', de: 'vistas', texto: '{numero_caja}. {lleva_dentro}', detalle: '{sala}', marca: 'abierta', quitar: true, vacia: "{cuenta(cajas) == 0 ? 'Escribe el número en la caja con rotulador' : 'Eso no está en ninguna caja'}" },
        { tipo: 'progreso', valor: 'abiertas', max: 'cuenta(cajas)', etiqueta: '{abiertas} ya abiertas en la casa nueva', si: 'abiertas > 0' },
        grupo('Habitaciones', { tipo: 'formulario', campos: [{ id: 'otra_sala', etiqueta: 'Otra habitación' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(salas, otra_sala)', haz: [{ anade: 'salas', valor: 'otra_sala' }] }] }),
      ],
      como_se_usa: 'Dime qué metes en cada caja y yo le pongo número. Luego pregúntame dónde está algo.',
    },
    pruebas: [{
      con: { cajas: [{ numero_caja: 1, sala: 'Cocina', lleva_dentro: 'Cubiertos y sartenes', abierta: false }, { numero_caja: 2, sala: 'Salón', lleva_dentro: 'Libros', abierta: false }] }, lee: ['2 cajas', '1. Cubiertos y sartenes'],
      pasos: [{ envia: 'Cerrar caja', valores: { lleva_dentro: 'Lámparas', sala: 'Salón' } }, { lee: ['3 cajas', '3. Lámparas', { efecto: 'di' }] }, { pon: '¿Dónde está…?', valor: 'cubiertos' }, { lee: ['Caja 1', { no: 'Libros' }] }, { pon: '¿Dónde está…?', valor: 'gato' }, { lee: ['no está en ninguna caja'] }, { pon: '¿Dónde está…?', valor: '' }, { marca: 'Libros' }, { lee: ['1 ya abiertas', '33 %'] }],
    }],
  },
  {
    id: 'consumo_aparatos',
    pide: ['Cuánto gasta el aire acondicionado al mes', 'Qué aparato me sube más la factura de la luz', 'Consumo del radiador eléctrico cuatro horas al día', 'Cuánto cuesta poner el horno', 'Calcular el gasto eléctrico de cada electrodoméstico', 'Ahorrar en luz'],
    para: 'Lo que cuesta al mes cada aparato eléctrico según sus vatios y las horas que se usa. No lee el contador.',
    ajusta: { aparatos: 'los aparatos, con sus vatios y horas al día: [{"aparato":"Radiador","vatios":1500,"horas":4}]', precio_kwh: 'euros por kWh' },
    invento: {
      nombre: 'Gasto de los aparatos', icono: '💡', resumen: 'Lo que cuesta al mes cada aparato',
      datos: {
        aparatos: [], precio_kwh: 0.15,
        habituales: [['Aire acondicionado', 1000, 5], ['Radiador eléctrico', 1500, 4], ['Termo de agua', 1500, 2], ['Horno', 2000, 0.5], ['Vitrocerámica', 1800, 1], ['Frigorífico', 35, 24], ['Lavadora', 500, 1], ['Secadora', 1000, 1], ['Lavavajillas', 800, 1], ['Televisor', 100, 4], ['Ordenador', 150, 5], ['Microondas', 1000, 0.2]].map(([aparato_h, vatios_h, horas_h]) => ({ aparato_h, vatios_h, horas_h })),
      },
      calculos: { kwh_mes: 'suma(aparatos, vatios / 1000 * horas * 30)' },
      cuerpo: { forma: 'montones', de: 'aparatos', valor: 'vatios / 1000 * horas * 30 * precio_kwh', etiqueta: '{aparato}', texto: '{euros(vatios / 1000 * horas * 30 * precio_kwh)}' },
      pantalla: [
        { ...fila(cifra('Al mes', 'euros(kwh_mes * precio_kwh)', { tono: 'luz' }), cifra('Al año', 'euros(kwh_mes * precio_kwh / 30 * 365, 0)'), cifra('Gastan', "num(kwh_mes, 0) + ' kWh'")), si: 'cuenta(aparatos) > 0' },
        pestanas({
          'Mis aparatos': [
            { tipo: 'repite', de: 'aparatos', piezas: [{ tipo: 'contador', dato: 'fila.horas', etiqueta: '{aparato}, {num(vatios)} W: horas al día', min: '0', max: '24', paso: 0.5 }], vacia: 'Elige uno en Habituales o añade el tuyo' },
            { tipo: 'formulario', campos: [{ id: 'aparato', etiqueta: 'Aparato' }, { id: 'vatios', etiqueta: 'Vatios', tipo: 'numero' }, { id: 'horas', etiqueta: 'Horas al día', tipo: 'numero', inicial: '1' }], boton: 'Añadir', en: 'aparatos' },
            { tipo: 'lista', de: 'ordena(aparatos, -vatios * horas)', texto: '{aparato}', derecha: '{num(vatios)} W', quitar: true, vacia: ' ', si: 'cuenta(aparatos) > 0' },
          ],
          Habituales: [{ tipo: 'texto', estilo: 'nota', texto: 'Vatios orientativos: los del tuyo vienen en su etiqueta. Toca uno para añadirlo.' }, { tipo: 'lista', de: 'habituales', texto: '{aparato_h}', detalle: '{num(vatios_h)} W', derecha: '{euros(vatios_h / 1000 * precio_kwh)} la hora', toca: [{ anade: 'aparatos', fila: { aparato: 'aparato_h', vatios: 'vatios_h', horas: 'horas_h' } }, { suena: 'toque' }], quitar: false }],
          Precio: [{ tipo: 'campo', dato: 'precio_kwh', formato: 'numero', etiqueta: 'Euros por kWh' }, { tipo: 'texto', estilo: 'nota', texto: 'Está en tu factura, en «energía consumida». Con impuestos sale algo más.' }],
        }),
      ],
      como_se_usa: 'Dime qué aparato y cuántas horas lo usas al día.',
    },
    pruebas: [{
      con: { precio_kwh: 0.2, aparatos: [{ aparato: 'Radiador', vatios: 1500, horas: 4 }, { aparato: 'Tele', vatios: 100, horas: 5 }] }, lee: ['Radiador 36 €', 'Tele 3 €', 'Al mes: 39 €', '195 kWh', '475 €|474 €'],
      pasos: [{ pon: 'Radiador, 1500 W: horas al día', valor: 2 }, { lee: ['Al mes: 21 €'] }, { toca: 'Horno' }, { lee: ['Horno 6 €', 'Al mes: 27 €'] }, { quita: 'Radiador' }, { lee: ['Al mes: 9 €'] }, { pon: 'Euros por kWh', valor: 0 }, { lee: ['Al mes: 0 €'] }],
    }],
  },
];
