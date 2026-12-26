// Cocina: cantidades, tiempos y recetas. Cómo se escribe una herramienta: docs/inventos/almacen.md

export const titulo = 'Cocina';
export const icono = '🍳';

/** Botones de una cuenta atrás: empezar, pausa, de cero y el recordatorio por si se bloquea el móvil. */
const mandos = (crono, aviso, que = 'Empezar') => [
  { tipo: 'fila', piezas: [
    { tipo: 'boton', texto: que, haz: 'empezar', estilo: 'principal', si: `no en_marcha(${crono})` },
    { tipo: 'boton', texto: 'Pausa', haz: 'parar', si: `en_marcha(${crono})` },
    { tipo: 'boton', texto: 'De cero', haz: 'de_cero', estilo: 'suave' },
  ] },
  { tipo: 'boton', texto: 'Avísame aunque cierre el móvil', haz: [{ avisa: aviso, minutos: `quedan(${crono}) / 60` }], estilo: 'suave', si: `en_marcha(${crono})` },
];
const ordenes = (crono) => ({
  empezar: [{ crono, orden: 'empieza' }],
  parar: [{ crono, orden: 'para' }],
  de_cero: [{ crono, orden: 'reinicia' }],
});

/** Una receta con sus ingredientes para N y los pasos de uno en uno, cada cual con su tiempo. */
function receta({ id, pide, para, nombre, icono: emoji, resumen, raciones, unidad = 'Personas', ingredientes, pasos, pruebas }) {
  return {
    id, pide, para,
    ajusta: { personas: `para cuántas raciones, un número (de partida, ${raciones})` },
    invento: {
      nombre, icono: emoji, resumen,
      datos: {
        personas: raciones, receta_para: raciones, paso: 0,
        ingredientes: ingredientes.map(([que, cantidad, medida]) => ({ que, cantidad, medida, listo: false })),
        pasos: pasos.map(([texto, minutos = 0]) => ({ texto, minutos })),
      },
      calculos: {
        factor: 'personas / receta_para', total: 'cuenta(pasos)', minutos_paso: 'pasos[paso].minutos',
      },
      cronos: { fuego: { segundos: 'minutos_paso * 60', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'Tiempo cumplido.' }] } },
      acciones: {
        siguiente: [{ si: 'paso < total - 1', haz: [{ pon: 'paso', valor: 'paso + 1' }, { crono: 'fuego', orden: 'reinicia' }, { si: 'paso == total - 1', haz: [{ suena: 'bien' }] }] }],
        anterior: [{ si: 'paso > 0', haz: [{ pon: 'paso', valor: 'paso - 1' }, { crono: 'fuego', orden: 'reinicia' }] }],
        desde_el_principio: [{ pon: 'paso', valor: '0' }, { crono: 'fuego', orden: 'reinicia' }, { cada: 'ingredientes', haz: [{ pon: 'ingredientes', fila: 'indice', campo: 'listo', valor: 'falso' }] }],
        ...ordenes('fuego'),
      },
      cuerpo: { forma: 'emoji', emoji },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Ingredientes', piezas: [
            { tipo: 'contador', dato: 'personas', etiqueta: unidad, min: '1', max: '30' },
            { tipo: 'lista', de: 'ingredientes', texto: '{que}', marca: 'listo',
              derecha: "{cantidad == 0 ? 'al gusto' : medida == '' ? num(max(0.5, redondea(cantidad * factor * 2) / 2)) : (medida == 'g' o medida == 'ml') y cantidad * factor >= 1000 ? num(cantidad * factor / 1000) + (medida == 'g' ? ' kg' : ' l') : cantidad * factor >= 20 ? num(redondea(cantidad * factor / 5) * 5) + ' ' + medida : num(max(0.5, redondea(cantidad * factor * 2) / 2)) + ' ' + medida}" },
          ] },
          { titulo: 'Cocinar', piezas: [
            { tipo: 'texto', texto: 'Paso {paso + 1} de {total}', estilo: 'nota' },
            { tipo: 'texto', texto: '{pasos[paso].texto}', estilo: 'titulo' },
            { tipo: 'crono', crono: 'fuego', botones: false, si: 'minutos_paso > 0' },
            { tipo: 'fila', si: 'minutos_paso > 0', piezas: [
              { tipo: 'boton', texto: 'Poner el tiempo', haz: 'empezar', si: 'no en_marcha(fuego)' },
              { tipo: 'boton', texto: 'Pausa', haz: 'parar', si: 'en_marcha(fuego)' },
              { tipo: 'boton', texto: 'Avísame', haz: [{ avisa: `${nombre}: tiempo cumplido`, minutos: 'quedan(fuego) / 60' }], estilo: 'suave', si: 'en_marcha(fuego)' },
            ] },
            { tipo: 'fila', piezas: [
              { tipo: 'boton', texto: 'Anterior', haz: 'anterior', estilo: 'suave', activo: 'paso > 0' },
              { tipo: 'boton', texto: 'Siguiente', haz: 'siguiente', estilo: 'principal', activo: 'paso < total - 1' },
            ] },
            { tipo: 'boton', texto: 'Empezar otra vez', haz: 'desde_el_principio', estilo: 'suave', si: 'paso == total - 1' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime para cuántos y ve tachando ingredientes. En «Cocinar» vas paso a paso.',
    },
    pruebas,
  };
}

export default [
  // ---------- cantidades ----------
  {
    id: 'escalar_receta',
    pide: [
      'Tengo una receta para cuatro y somos siete', 'Pásame las cantidades a más personas', 'Ajusta los ingredientes para seis comensales',
      'La receta es para ocho y solo cenamos dos, cuánto pongo de cada cosa', 'Una regla de tres para cocinar', 'Duplicar una receta', 'Reduce esta receta a la mitad', 'Adaptar una receta de 4 a 10 personas: 200 gramos de harina y 2 huevos',
    ],
    para: 'Cambiar las cantidades de una receta que ya tiene la persona a otro número de comensales. No trae recetas hechas.',
    ajusta: {
      receta_para: 'para cuántas personas está escrita la receta', somos: 'para cuántas la quiere',
      ingredientes: 'lo que lleva: [{"que":"Harina","cantidad":250,"medida":"g"}]; cantidad 0 si es al gusto; medida "" si son unidades',
    },
    invento: {
      nombre: 'Receta a medida', icono: '⚖️', resumen: 'Cambia las cantidades de una receta a los que seáis',
      datos: { receta_para: 4, somos: 6, ingredientes: [] },
      calculos: { factor: 'receta_para > 0 ? somos / receta_para : 1' },
      cuerpo: { forma: 'texto', texto: '×{num(factor)}' },
      pantalla: [
        { tipo: 'contador', dato: 'receta_para', etiqueta: 'La receta es para', min: '1', max: '100' },
        { tipo: 'contador', dato: 'somos', etiqueta: 'La quiero para', min: '1', max: '200' },
        { tipo: 'lista', de: 'ingredientes', texto: '{que}', detalle: "{cantidad > 0 ? 'En la receta, ' + num(cantidad) + ' ' + medida : ''}", derecha: "{cantidad > 0 ? num(cantidad * factor >= 20 ? redondea(cantidad * factor) : redondea(cantidad * factor, 1)) + ' ' + medida : 'al gusto'}", quitar: true, vacia: 'Apunta aquí lo que lleva la receta' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Ingrediente' }, { id: 'cantidad', etiqueta: 'Cantidad', tipo: 'numero', obligatorio: false }, { id: 'medida', etiqueta: 'Medida', tipo: 'opciones', opciones: [{ texto: 'g', valor: 'g' }, { texto: 'ml', valor: 'ml' }, { texto: 'uds.', valor: 'uds.' }, { texto: 'cdas.', valor: 'cdas.' }], inicial: "'g'" }], boton: 'Añadir', en: 'ingredientes' },
      ],
      como_se_usa: 'Dime los ingredientes de la receta y te digo cuánto poner de cada uno.',
    },
    pruebas: [
      { con: { receta_para: 4, somos: 7, ingredientes: [{ que: 'Harina', cantidad: 250, medida: 'g' }, { que: 'Huevos', cantidad: 2, medida: '' }, { que: 'Sal', cantidad: 0, medida: '' }] },
        lee: ['438 g', '3,5', 'al gusto'],
        pasos: [{ pon: 'La quiero para', valor: 2 }, { lee: ['125 g', '1', 'En la receta, 250 g'] }] },
      { con: {}, lee: ['Apunta aquí'], pasos: [{ envia: 'Añadir', valores: { que: 'Leche', cantidad: 500, medida: 'ml' } }, { lee: ['750 ml'] }, { envia: 'Añadir', valores: { que: 'Pimienta', cantidad: null } }, { lee: ['al gusto'] }, { quita: 'Leche' }, { lee: [{ no: '750 ml' }] }] },
    ],
  },
  {
    id: 'tazas_a_gramos',
    pide: [
      'Cuántos gramos son dos tazas de harina', 'Pasar tazas a gramos', 'Receta americana que viene en cups', 'Cuánto pesa una cucharada de azúcar',
      'No tengo báscula, cómo mido la harina', 'Conversor de medidas de cocina', 'Media taza de mantequilla en gramos', 'Equivalencias de cucharadas y cucharaditas',
    ],
    para: 'Pasar tazas (cups), cucharadas y cucharaditas a gramos según el ingrediente.',
    ajusta: {
      cantidad: 'cuántas, un número (0.5 si es media)', medida: '"Tazas", "Cucharadas" o "Cucharaditas"',
      cosa: 'el ingrediente, uno de: Harina, Azúcar, Azúcar moreno, Azúcar glas, Mantequilla, Aceite, Leche, Agua, Arroz, Avena, Cacao, Maicena, Miel, Yogur, Pan rallado, Almendra molida, Sal',
    },
    invento: {
      nombre: 'Tazas a gramos', icono: '🥣', resumen: 'Cuánto pesan las tazas y las cucharadas',
      datos: {
        cantidad: 1, medida: 'Tazas', cosa: 'Harina',
        pesos: [['Harina', 125], ['Azúcar', 200], ['Azúcar moreno', 215], ['Azúcar glas', 120], ['Mantequilla', 227], ['Aceite', 218], ['Leche', 245], ['Agua', 240], ['Arroz', 190], ['Avena', 90], ['Cacao', 85], ['Maicena', 128], ['Miel', 340], ['Yogur', 245], ['Pan rallado', 110], ['Almendra molida', 96], ['Sal', 288]].map(([nombre, taza]) => ({ nombre, taza })),
      },
      calculos: {
        trozo_taza: "medida == 'Tazas' ? 1 : medida == 'Cucharadas' ? 1 / 16 : 1 / 48",
        gramos: 'cantidad * trozo_taza * busca(pesos, nombre == cosa).taza',
        ml: 'cantidad * trozo_taza * 240',
      },
      cuerpo: { forma: 'texto', texto: '{num(gramos >= 20 ? redondea(gramos) : redondea(gramos, 1))} g' },
      pantalla: [
        { tipo: 'contador', dato: 'cantidad', etiqueta: 'Cuántas', min: '0', max: '50', paso: 0.25 },
        { tipo: 'opciones', dato: 'medida', opciones: ['Tazas', 'Cucharadas', 'Cucharaditas'] },
        { tipo: 'opciones', dato: 'cosa', opciones: 'pesos.nombre', etiqueta: 'De qué' },
        { tipo: 'texto', texto: 'Son {num(redondea(ml))} ml. Tazas de 240 ml y cucharadas rasas.', estilo: 'nota' },
      ],
      como_se_usa: 'Dime cuántas tazas o cucharadas y de qué, por ejemplo «dos tazas de harina».',
    },
    pruebas: [
      { con: { cantidad: 2, medida: 'Tazas', cosa: 'Harina' }, lee: ['250 g', '480 ml'], pasos: [{ pon: 'De qué', valor: 'Azúcar' }, { lee: ['400 g'] }, { pon: 'Cuántas', valor: 0 }, { lee: ['0 g'] }] },
      { con: { cantidad: 1, medida: 'Cucharadas', cosa: 'Azúcar' }, lee: ['12,5 g', '15 ml'] },
    ],
  },
  {
    id: 'arroz_por_persona',
    pide: [
      'Cuánto arroz pongo para cinco', 'Cuánta agua lleva el arroz blanco', 'Proporción de caldo para un arroz', 'Arroz integral, cuánto tiempo y cuánta agua',
      'Somos seis a comer arroz', 'Hacer arroz basmati para dos', 'Cuántos gramos de arroz por cabeza', 'Medidas para un arroz caldoso',
    ],
    para: 'Cuánto arroz, cuánta agua o caldo y cuántos minutos según el tipo y las personas. No es la receta de la paella.',
    ajusta: { personas: 'cuántos comen', arroz: 'cuál: Blanco, Basmati, Integral, Paella, Meloso, Caldoso o Sushi', por_cabeza: 'gramos por persona (lo normal, 80)' },
    invento: {
      nombre: 'Arroz en su punto', icono: '🍚', resumen: 'Arroz, agua y minutos según los que seáis',
      datos: {
        personas: 4, por_cabeza: 80, arroz: 'Blanco',
        tipos: [['Blanco', 2, 18], ['Basmati', 1.5, 12], ['Integral', 2.5, 35], ['Paella', 3, 18], ['Meloso', 4, 18], ['Caldoso', 5, 18], ['Sushi', 1.2, 12]].map(([nombre, veces, minutos]) => ({ nombre, veces, minutos })),
      },
      calculos: { este: 'busca(tipos, nombre == arroz)', gramos: 'personas * por_cabeza', agua: 'gramos * este.veces' },
      cronos: { cocer: { segundos: 'este.minutos * 60', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'El arroz ya está. Apaga y déjalo reposar cinco minutos.' }] } },
      acciones: ordenes('cocer'),
      cuerpo: { forma: 'montones', de: "['Arroz', 'Agua o caldo']", valor: "fila == 'Arroz' ? gramos : agua", etiqueta: '{fila}', texto: "{fila == 'Arroz' ? num(gramos) + ' g' : agua >= 1000 ? num(agua / 1000) + ' l' : num(agua) + ' ml'}" },
      pantalla: [
        { tipo: 'contador', dato: 'personas', etiqueta: 'Personas', min: '1', max: '60' },
        { tipo: 'opciones', dato: 'arroz', opciones: 'tipos.nombre', al_cambiar: 'de_cero' },
        { tipo: 'crono', crono: 'cocer', etiqueta: 'Desde que hierve', botones: false },
        ...mandos('cocer', 'El arroz ya está'),
        { tipo: 'contador', dato: 'por_cabeza', etiqueta: 'Gramos por persona', min: '30', max: '200', paso: 10 },
      ],
      como_se_usa: 'Dime cuántos sois y qué arroz es, y dale a empezar cuando hierva.',
    },
    pruebas: [
      { con: { personas: 5, arroz: 'Blanco' }, lee: ['400 g', '800 ml', '18:00'], pasos: [{ pulsa: 'Empezar' }, { espera: 1080 }, { lee: ['00:00', { efecto: 'suena' }] }] },
      { con: { personas: 3, arroz: 'Integral', por_cabeza: 90 }, lee: ['270 g', '675 ml', '35:00'], pasos: [{ pon: 'Personas', valor: 6 }, { lee: ['540 g', '1,35 l'] }] },
    ],
  },
  {
    id: 'pasta_por_persona',
    pide: [
      'Cuánta pasta echo para tres', 'Cuántos espaguetis por persona', 'Agua y sal para cocer macarrones', 'Vamos a comer pasta seis, cuánto pongo',
      'Tiempo de cocción de la pasta', 'Avísame cuando la pasta esté al dente', 'Cuántos gramos de tallarines frescos necesito', 'Siempre hago demasiada pasta',
    ],
    para: 'Cuánta pasta, agua y sal según las personas, y el tiempo para que quede al dente.',
    ajusta: { personas: 'cuántos comen', minutos: 'los minutos que pone el paquete', clase: '"Seca" o "Fresca"', plato: '"Único", "Primero" o "Guarnición"' },
    invento: {
      nombre: 'Pasta al dente', icono: '🍝', resumen: 'Pasta, agua, sal y minutos para los que seáis',
      datos: { personas: 4, clase: 'Seca', plato: 'Único', minutos: 10 },
      calculos: {
        por_cabeza: "(plato == 'Único' ? 100 : plato == 'Primero' ? 80 : 50) * (clase == 'Fresca' ? 1.25 : 1)",
        gramos: 'personas * por_cabeza', litros: 'gramos / 100',
      },
      cronos: { cocer: { segundos: 'minutos * 60', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'La pasta está. Escúrrela ya.' }] } },
      acciones: ordenes('cocer'),
      cuerpo: { forma: 'reloj', crono: 'cocer' },
      pantalla: [
        { tipo: 'fila', piezas: [
          { tipo: 'cifra', etiqueta: 'Pasta', valor: "num(redondea(gramos)) + ' g'", tono: 'luz' },
          { tipo: 'cifra', etiqueta: 'Agua', valor: "num(redondea(litros, 1)) + ' l'" },
          { tipo: 'cifra', etiqueta: 'Sal', valor: "num(redondea(litros * 10)) + ' g'" },
        ] },
        { tipo: 'crono', crono: 'cocer', botones: false },
        ...mandos('cocer', 'La pasta está al dente'),
        { tipo: 'contador', dato: 'personas', etiqueta: 'Personas', min: '1', max: '60' },
        { tipo: 'contador', dato: 'minutos', etiqueta: 'Minutos del paquete', min: '1', max: '30' },
        { tipo: 'opciones', dato: 'clase', opciones: ['Seca', 'Fresca'], etiqueta: 'La pasta es' },
        { tipo: 'opciones', dato: 'plato', opciones: ['Único', 'Primero', 'Guarnición'], etiqueta: 'Va de plato' },
      ],
      como_se_usa: 'Dime cuántos sois. Cuando eches la pasta, dale a empezar.',
    },
    pruebas: [
      { con: { personas: 3, minutos: 9 }, lee: ['300 g', '3 l', '30 g', '09:00'], pasos: [{ pon: 'La pasta es', valor: 'Fresca' }, { lee: ['375 g', '3,8 l', '38 g'] }, { pulsa: 'Empezar' }, { espera: 540 }, { lee: [{ efecto: 'di' }] }] },
      { con: { personas: 1, plato: 'Guarnición' }, lee: ['50 g', '0,5 l', '5 g'] },
    ],
  },
  {
    id: 'cafe_perfecto',
    pide: [
      'Cuánto café echo para cuatro tazas', 'Proporción de agua y café', 'Café en prensa francesa', 'Cómo hago el café en la italiana', 'Quiero un V60 bien hecho',
      'Gramos de café por taza', 'Preparar cold brew', 'Temporizador para el café de filtro',
    ],
    para: 'Gramos de café, agua y tiempo según la cafetera y las tazas.',
    ajusta: { tazas: 'cuántas tazas', metodo: 'Filtro, Prensa, Italiana, Espresso o Frío (cold brew)', ml_taza: 'mililitros por taza' },
    invento: {
      nombre: 'Café a tu medida', icono: '☕', resumen: 'Cuánto café, cuánta agua y cuánto tiempo',
      datos: {
        tazas: 2, ml_taza: 200, metodo: 'Filtro',
        metodos: [
          { nombre: 'Filtro', partes: 16, segundos: 180, ml: 200, truco: 'Molienda media. Moja el café, espera 30 segundos y echa el resto del agua despacio.' },
          { nombre: 'Prensa', partes: 15, segundos: 240, ml: 200, truco: 'Molienda gruesa. Agua recién hervida, espera y baja el émbolo despacio.' },
          { nombre: 'Italiana', partes: 8, segundos: 300, ml: 50, truco: 'Agua hasta la válvula, café sin apretar y fuego medio-bajo. Retírala en cuanto borbotee.' },
          { nombre: 'Espresso', partes: 3.5, segundos: 27, ml: 30, truco: 'Molienda fina y bien prensada.' },
          { nombre: 'Frío', partes: 8, segundos: 50400, ml: 200, truco: 'Molienda gruesa y agua fría. A la nevera 14 horas y luego se cuela.' },
        ],
      },
      calculos: { este: 'busca(metodos, nombre == metodo)', agua: 'tazas * ml_taza', cafe: 'agua / este.partes' },
      cronos: { hacer: { segundos: 'este.segundos', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'El café está listo.' }] } },
      acciones: { ...ordenes('hacer'), otro_metodo: [{ crono: 'hacer', orden: 'reinicia' }, { pon: 'ml_taza', valor: 'este.ml' }] },
      cuerpo: { forma: 'reloj', crono: 'hacer' },
      pantalla: [
        { tipo: 'fila', piezas: [
          { tipo: 'cifra', etiqueta: 'Café molido', valor: "num(redondea(cafe, cafe < 20 ? 1 : 0)) + ' g'", tono: 'luz' },
          { tipo: 'cifra', etiqueta: 'Agua', valor: "agua >= 1000 ? num(agua / 1000) + ' l' : num(agua) + ' ml'" },
        ] },
        { tipo: 'opciones', dato: 'metodo', opciones: 'metodos.nombre', al_cambiar: 'otro_metodo' },
        { tipo: 'contador', dato: 'tazas', etiqueta: 'Tazas', min: '1', max: '20' },
        { tipo: 'crono', crono: 'hacer', botones: false },
        ...mandos('hacer', 'El café está listo'),
        { tipo: 'texto', texto: '{este.truco}', estilo: 'nota' },
        { tipo: 'contador', dato: 'ml_taza', etiqueta: 'Mililitros por taza', min: '20', max: '500', paso: 10 },
      ],
      como_se_usa: 'Dime qué cafetera tienes y cuántas tazas, y dale a empezar al echar el agua.',
    },
    pruebas: [
      { con: { tazas: 4, metodo: 'Prensa' }, lee: ['53 g', '800 ml', '04:00'], pasos: [{ accion: 'empezar' }, { espera: 240 }, { lee: [{ efecto: 'suena' }] }] },
      { con: { tazas: 1 }, lee: ['12,5 g', '200 ml', '03:00'], pasos: [{ pon: 'Tazas', valor: 6 }, { lee: ['75 g', '1,2 l'] }] },
    ],
  },
  {
    id: 'barbacoa_cantidades',
    pide: [
      'Cuánta carne compro para una barbacoa de doce', 'Hacemos una parrillada el sábado', 'Lista de la compra de la barbacoa', 'Cuánto chorizo y panceta por persona',
      'Una carnacada con los amigos, qué cantidades', 'Cuánto carbón hace falta', 'Calcula la comida de la barbacoa para ocho adultos y tres niños',
    ],
    para: 'Cuánto comprar para una barbacoa según los adultos y niños, con la lista para tachar.',
    ajusta: { adultos: 'cuántos adultos', ninos: 'cuántos niños (cuentan la mitad)', compra: 'qué se compra y cuánto por adulto: [{"que":"Chuletas","por":200,"medida":"g"}]; medida "g", "ml" o "uds."' },
    invento: {
      nombre: 'Barbacoa sin sobras', icono: '🍖', resumen: 'Cuánto comprar según los que vengáis',
      datos: {
        adultos: 8, ninos: 0,
        compra: [['Costillas y panceta', 200, 'g'], ['Pollo o pinchos', 150, 'g'], ['Chorizo', 1, 'uds.'], ['Morcilla', 0.5, 'uds.'], ['Ensalada y verdura', 200, 'g'], ['Pan', 120, 'g'], ['Bebida', 1000, 'ml'], ['Hielo', 500, 'g'], ['Carbón', 500, 'g']].map(([que, por, medida]) => ({ que, por, medida, comprado: false })),
      },
      calculos: { bocas: 'adultos + ninos / 2' },
      cuerpo: { forma: 'emoji', emoji: '🍖' },
      pantalla: [
        { tipo: 'contador', dato: 'adultos', etiqueta: 'Adultos', min: '0', max: '200' },
        { tipo: 'contador', dato: 'ninos', etiqueta: 'Niños', min: '0', max: '200' },
        { tipo: 'lista', de: 'compra', texto: '{que}', marca: 'comprado', quitar: true, vacia: 'Añade lo que vayáis a hacer',
          derecha: "{medida == 'uds.' ? num(techo(por * bocas)) + ' uds.' : por * bocas >= 1000 ? num(redondea(por * bocas / 1000, 1)) + (medida == 'ml' ? ' l' : ' kg') : num(redondea(por * bocas)) + ' ' + medida}" },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué más' }, { id: 'por', etiqueta: 'Por adulto', tipo: 'numero' }, { id: 'medida', etiqueta: 'Medida', tipo: 'opciones', opciones: ['g', 'ml', 'uds.'], inicial: "'g'" }], boton: 'Añadir', al_enviar: [{ anade: 'compra', fila: { que: 'que', por: 'por', medida: 'medida', comprado: 'falso' } }] },
      ],
      como_se_usa: 'Dime cuántos adultos y niños sois, y ve tachando lo que compres.',
    },
    pruebas: [
      { con: { adultos: 8, ninos: 3 }, lee: ['1,9 kg', '1,4 kg', '10 uds.', '5 uds.', '9,5 l', '4,8 kg'], pasos: [{ envia: 'Añadir', valores: { que: 'Gambas', por: 100, medida: 'g' } }, { lee: ['950 g'] }, { marca: 'Chorizo' }, { lee: ['[x] Chorizo'] }] },
      { con: { adultos: 0, ninos: 0 }, lee: ['0 uds.', '0 g'] },
    ],
  },
  // ---------- tiempos ----------
  {
    id: 'temporizadores_cocina',
    pide: [
      'Varios temporizadores a la vez', 'Un tiempo para el horno y otro para el arroz', 'Tengo tres cosas al fuego', 'Pon diez minutos para la pasta y veinticinco para el pollo',
      'Controlar varios fuegos al mismo tiempo', 'Temporizadores de cocina con nombre', 'Minuteros para cada olla',
    ],
    para: 'Hasta cinco cuentas atrás a la vez, cada una con su nombre. Si solo es una cosa, sobra.',
    ajusta: { fuegos: 'cada cosa y sus minutos, de 1 a 5: [{"nombre":"Arroz","minutos":18},{"nombre":"Horno","minutos":40}]' },
    invento: {
      nombre: 'Temporizadores', icono: '⏲️', resumen: 'Varias cuentas atrás a la vez, cada una con su nombre',
      datos: { fuegos: [{ nombre: 'Fuego 1', minutos: 10 }, { nombre: 'Fuego 2', minutos: 20 }, { nombre: 'Horno', minutos: 40 }] },
      cronos: Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`t${i + 1}`, { segundos: `cuenta(fuegos) > ${i} ? fuegos[${i}].minutos * 60 : 0`, al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: `{fuegos[${i}].nombre}: tiempo.` }] }])),
      acciones: {
        parar_todos: [1, 2, 3, 4, 5].map((n) => ({ crono: `t${n}`, orden: 'reinicia' })),
        avisar_en_el_movil: [0, 1, 2, 3, 4].map((i) => ({ si: `en_marcha(t${i + 1})`, haz: [{ avisa: `{fuegos[${i}].nombre}: tiempo`, minutos: `quedan(t${i + 1}) / 60` }] })),
      },
      cuerpo: { forma: 'montones', de: 'fuegos', valor: '[quedan(t1), quedan(t2), quedan(t3), quedan(t4), quedan(t5)][indice]', etiqueta: '{nombre}', texto: '{duracion(techo([quedan(t1), quedan(t2), quedan(t3), quedan(t4), quedan(t5)][indice]))}' },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'En marcha', piezas: [
            ...[0, 1, 2, 3, 4].map((i) => ({ tipo: 'fila', si: `cuenta(fuegos) > ${i}`, piezas: [
              { tipo: 'boton', texto: `{en_marcha(t${i + 1}) ? 'Parar' : 'Empezar'} {minusculas(trozo(fuegos[${i}].nombre, 0, 1)) + trozo(fuegos[${i}].nombre, 1)}`, haz: [{ crono: `t${i + 1}`, orden: 'alterna' }], tono: `en_marcha(t${i + 1}) ? 'luz' : 'normal'` },
              { tipo: 'boton', texto: 'De cero', haz: [{ crono: `t${i + 1}`, orden: 'reinicia' }], estilo: 'suave' },
            ] })),
            { tipo: 'boton', texto: 'Avísame aunque cierre el móvil', haz: 'avisar_en_el_movil', estilo: 'suave', activo: 'en_marcha(t1) o en_marcha(t2) o en_marcha(t3) o en_marcha(t4) o en_marcha(t5)' },
          ] },
          { titulo: 'Cambiar', piezas: [
            { tipo: 'repite', de: 'fuegos', piezas: [{ tipo: 'campo', dato: 'fila.nombre', etiqueta: 'Nombre' }, { tipo: 'contador', dato: 'fila.minutos', etiqueta: 'Minutos', min: '1', max: '600' }] },
            { tipo: 'fila', piezas: [
              { tipo: 'boton', texto: 'Uno más', haz: [{ anade: 'fuegos', fila: { nombre: "'Fuego ' + (cuenta(fuegos) + 1)", minutos: '10' } }], activo: 'cuenta(fuegos) < 5' },
              { tipo: 'boton', texto: 'Uno menos', haz: [{ quita: 'fuegos', fila: '-1' }], estilo: 'suave', activo: 'cuenta(fuegos) > 1' },
            ] },
          ] },
        ] },
      ],
      como_se_usa: 'Toca el que quieras poner en marcha. Van todos a la vez.',
    },
    pruebas: [
      { con: { fuegos: [{ nombre: 'Pasta', minutos: 10 }, { nombre: 'Pollo', minutos: 25 }] }, lee: ['Pasta 10:00', 'Pollo 25:00', { no: 'Horno' }],
        pasos: [{ pulsa: 'Empezar pasta' }, { pulsa: 'Empezar pollo' }, { espera: 300 }, { lee: ['Pasta 05:00', 'Pollo 20:00'] }, { espera: 300 }, { lee: ['Pasta 00:00', 'Pollo 15:00', { efecto: 'di' }] }] },
      { con: {}, lee: ['Horno 40:00'], pasos: [{ pulsa: 'Uno más' }, { lee: ['Fuego 4 10:00'] }, { pulsa: 'Uno menos' }, { lee: [{ no: 'Fuego 4' }] }] },
    ],
  },
  {
    id: 'hora_de_empezar',
    pide: [
      'A qué hora me pongo a cocinar para comer a las dos y media', 'Quiero cenar a las nueve, cuándo meto el pollo en el horno', 'Organiza los tiempos de la comida de Navidad',
      'Que todos los platos salgan a la vez', 'Cuándo tengo que empezar con cada plato', 'El asado tarda dos horas y el arroz veinte minutos, a qué hora los pongo', 'Planifica el horario de la cena',
    ],
    para: 'Dice a qué hora hay que empezar cada plato para comer a una hora. No es un temporizador.',
    ajusta: { comer: 'la hora de comer, "14:30"', platos: 'cada plato y sus minutos: [{"que":"Asado","minutos":120}]' },
    invento: {
      nombre: 'A la mesa', icono: '🕑', resumen: 'Cuándo empezar cada plato para comer a tu hora',
      datos: { comer: '14:30', platos: [] },
      calculos: { orden: 'ordena(platos, -minutos)', empiezo: 'suma_minutos(comer, -max(platos, minutos))' },
      cuerpo: { forma: 'texto', texto: '{empiezo}' },
      pantalla: [
        { tipo: 'texto', texto: "{cuenta(platos) > 0 ? 'Empieza por ' + minusculas(trozo(orden[0].que, 0, 1)) + trozo(orden[0].que, 1) : 'Apunta los platos y te digo cuándo empezar'}", estilo: 'titulo' },
        { tipo: 'campo', dato: 'comer', formato: 'hora', etiqueta: 'Comemos a las' },
        { tipo: 'lista', de: 'orden', texto: '{que}', detalle: "{minutos >= 60 ? suelo(minutos / 60) + ' h' + (resto(minutos, 60) > 0 ? ' ' + resto(minutos, 60) + ' min' : '') : num(minutos) + ' min'}", derecha: '{suma_minutos(comer, -minutos)}', quitar: true, vacia: 'Todavía no hay platos' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Plato' }, { id: 'minutos', etiqueta: 'Minutos', tipo: 'numero' }], boton: 'Añadir', en: 'platos' },
        { tipo: 'boton', texto: 'Avísame a cada hora de empezar', haz: [{ cada: 'platos', haz: [{ si: 'suma_minutos(comer, -minutos) > hora()', haz: [{ avisa: 'Ponte con: {que}', minutos: 'minutos_entre(hora(), suma_minutos(comer, -minutos))' }] }] }, { di: 'Hecho, te iré avisando.' }], estilo: 'suave', si: 'cuenta(platos) > 0 y empiezo > hora()' },
      ],
      como_se_usa: 'Dime la hora de comer y lo que tarda cada plato.',
    },
    pruebas: [
      { con: { comer: '15:00', platos: [{ que: 'Arroz', minutos: 20 }, { que: 'Asado', minutos: 135 }] }, lee: ['12:45', 'Empieza por asado', '2 h 15 min', '14:40'],
        pasos: [{ pon: 'Comemos a las', valor: '14:00' }, { lee: ['11:45', '13:40'] }, { quita: 'Asado' }, { lee: ['13:40', 'Empieza por arroz'] }] },
      { con: {}, lee: ['14:30', 'Todavía no hay platos'], pasos: [{ envia: 'Añadir', valores: { que: 'Pollo', minutos: 60 } }, { lee: ['13:30', '1 h'] }, { pulsa: 'Avísame a cada hora de empezar' }, { lee: [{ efecto: 'avisa' }] }] },
    ],
  },
  {
    id: 'huevos_cocidos',
    pide: [
      'Cuánto tiempo cuezo los huevos', 'Quiero los huevos con la yema líquida', 'Huevos duros para la ensaladilla', 'Avísame cuando estén los huevos', 'Huevos pasados por agua',
      'Minutos para un huevo mollet', 'Cocer huevos talla L',
    ],
    para: 'Minutos para cocer huevos según cómo guste la yema y el tamaño, con cuenta atrás.',
    ajusta: { yema: 'cómo la quiere: Líquida (pasado por agua), Mollet, Cremosa o Dura', talla: '"S", "M", "L" o "XL"' },
    invento: {
      nombre: 'Huevos en su punto', icono: '🥚', resumen: 'Los minutos justos según cómo te guste la yema',
      datos: {
        yema: 'Dura', talla: 'M',
        puntos: [['Líquida', 4, 'Pasado por agua: para mojar pan'], ['Mollet', 6, 'Clara cuajada y yema que cae'], ['Cremosa', 8, 'Yema hecha por fuera y jugosa por dentro'], ['Dura', 10, 'Duro, para ensaladilla o rellenos']].map(([nombre, minutos, como]) => ({ nombre, minutos, como })),
      },
      calculos: { este: 'busca(puntos, nombre == yema)', minutos_total: "este.minutos + (talla == 'S' ? -0.5 : talla == 'L' ? 0.5 : talla == 'XL' ? 1 : 0)" },
      cronos: { cocer: { segundos: 'minutos_total * 60', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'Los huevos están. Pásalos a agua fría.' }] } },
      acciones: ordenes('cocer'),
      cuerpo: { forma: 'reloj', crono: 'cocer' },
      pantalla: [
        { tipo: 'crono', crono: 'cocer', etiqueta: '{este.como}', botones: false },
        { tipo: 'opciones', dato: 'yema', opciones: 'puntos.nombre', etiqueta: 'La yema', al_cambiar: 'de_cero' },
        { tipo: 'opciones', dato: 'talla', opciones: ['S', 'M', 'L', 'XL'], etiqueta: 'Tamaño', al_cambiar: 'de_cero' },
        ...mandos('cocer', 'Los huevos están'),
        { tipo: 'texto', texto: 'De la nevera al agua ya hirviendo, y luego a agua fría.', estilo: 'nota' },
      ],
      como_se_usa: 'Elige cómo te gusta la yema y dale a empezar al meterlos en el agua hirviendo.',
    },
    pruebas: [
      { con: { yema: 'Líquida', talla: 'L' }, lee: ['04:30', 'Pasado por agua'], pasos: [{ pulsa: 'Empezar' }, { espera: 270 }, { lee: ['00:00', { efecto: 'di' }] }] },
      { con: {}, lee: ['10:00'], pasos: [{ pon: 'La yema', valor: 'Mollet' }, { lee: ['06:00'] }, { pon: 'Tamaño', valor: 'S' }, { lee: ['05:30'] }] },
    ],
  },
  {
    id: 'legumbres_olla',
    pide: [
      'Cuánto tardan los garbanzos en la olla rápida', 'Tiempos de la olla a presión', 'Cuántas horas pongo en remojo las alubias', 'Cocer lentejas, cuánto rato',
      'Patatas en la olla exprés, minutos', 'Tengo que dejar los garbanzos en agua esta noche', 'Tabla de cocción de legumbres',
    ],
    para: 'Remojo y minutos de legumbres, verduras y carnes, en olla rápida o en cazuela, con cuenta atrás.',
    ajusta: { cosa: 'qué cuece: Garbanzos, Alubias blancas, Alubias negras, Lentejas, Patatas, Judías verdes, Alcachofas, Pollo, Ternera de guiso o Pulpo', olla: '"Olla rápida" o "Cazuela"' },
    invento: {
      nombre: 'Olla y cazuela', icono: '🍲', resumen: 'Remojo y minutos de cada cosa, con su cuenta atrás',
      datos: {
        cosa: 'Garbanzos', olla: 'Olla rápida',
        tiempos: [['Garbanzos', 12, 25, 120], ['Alubias blancas', 12, 20, 90], ['Alubias negras', 8, 18, 90], ['Lentejas', 0, 12, 40], ['Patatas', 0, 8, 25], ['Judías verdes', 0, 4, 15], ['Alcachofas', 0, 6, 20], ['Pollo', 0, 12, 40], ['Ternera de guiso', 0, 25, 120], ['Pulpo', 0, 15, 40]].map(([nombre, remojo, rapida, cazuela]) => ({ nombre, remojo, rapida, cazuela })),
      },
      calculos: { este: 'busca(tiempos, nombre == cosa)', minutos: "olla == 'Cazuela' ? este.cazuela : este.rapida" },
      cronos: { cocer: { segundos: 'minutos * 60', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'Apaga el fuego: {minusculas(cosa)} a punto.' }] } },
      acciones: ordenes('cocer'),
      cuerpo: { forma: 'reloj', crono: 'cocer' },
      pantalla: [
        { tipo: 'crono', crono: 'cocer', etiqueta: "{olla == 'Cazuela' ? 'Desde que hierve' : 'Desde que coge presión'}", botones: false },
        { tipo: 'texto', texto: "{este.remojo > 0 ? 'Antes, ' + este.remojo + ' horas en remojo' : 'No hace falta remojo'}", tono: "este.remojo > 0 ? 'azul' : 'suave'" },
        { tipo: 'opciones', dato: 'olla', opciones: ['Olla rápida', 'Cazuela'], al_cambiar: 'de_cero' },
        { tipo: 'opciones', dato: 'cosa', opciones: 'tiempos.nombre', etiqueta: 'Qué cueces', al_cambiar: 'de_cero' },
        ...mandos('cocer', 'Apaga el fuego: {minusculas(cosa)}'),
        { tipo: 'boton', texto: 'Pongo el remojo ahora: avísame', haz: [{ avisa: 'Ya puedes cocer: {minusculas(cosa)}', minutos: 'este.remojo * 60' }], estilo: 'suave', si: 'este.remojo > 0' },
        { tipo: 'texto', texto: 'Los tiempos son orientativos: cambian con la olla, el agua y lo viejo que sea el grano.', estilo: 'nota' },
      ],
      como_se_usa: 'Dime qué vas a cocer y dale a empezar cuando la olla coja presión.',
    },
    pruebas: [
      { con: { cosa: 'Garbanzos', olla: 'Olla rápida' }, lee: ['25:00', '12 horas en remojo'], pasos: [{ pulsa: 'Pongo el remojo ahora: avísame' }, { lee: [{ efecto: 'avisa' }] }, { pon: 'Qué cueces', valor: 'Lentejas' }, { lee: ['12:00', 'No hace falta remojo'] }] },
      { con: { cosa: 'Garbanzos', olla: 'Cazuela' }, lee: ['2:00:00', 'Desde que hierve'] },
    ],
  },
  {
    id: 'freidora_aire',
    pide: [
      'Cuánto pongo las patatas en la freidora de aire', 'Tiempos de la air fryer', 'A qué temperatura hago el pollo en la airfryer', 'Alitas en la freidora sin aceite',
      'Salmón en la air fryer, minutos', 'Avísame para dar la vuelta a la comida', 'Croquetas congeladas en la freidora de aire', 'Cosri temperatura y minutos',
    ],
    para: 'Temperatura y minutos en la freidora de aire, con aviso a la mitad para darle la vuelta.',
    ajusta: { cosa: 'qué se hace: Patatas fritas, Patatas congeladas, Alitas, Pechuga de pollo, Muslos de pollo, Croquetas, Nuggets, Salmón, Merluza, Verduras, Hamburguesa, Chuleta de cerdo, Pan o Huevos' },
    invento: {
      nombre: 'Freidora de aire', icono: '🍟', resumen: 'Temperatura y minutos, y te avisa para darle la vuelta',
      datos: {
        cosa: 'Patatas fritas', extra: 0,
        tiempos: [['Patatas fritas', 190, 22], ['Patatas congeladas', 200, 16], ['Alitas', 200, 22], ['Pechuga de pollo', 180, 16], ['Muslos de pollo', 190, 25], ['Croquetas', 200, 10], ['Nuggets', 200, 10], ['Salmón', 190, 9], ['Merluza', 180, 10], ['Verduras', 180, 14], ['Hamburguesa', 190, 10], ['Chuleta de cerdo', 200, 12], ['Pan', 180, 4], ['Huevos', 150, 12]].map(([nombre, grados, minutos]) => ({ nombre, grados, minutos })),
      },
      calculos: { este: 'busca(tiempos, nombre == cosa)', total: 'max(1, este.minutos + extra)' },
      cronos: {
        hacer: { segundos: 'total * 60', al_terminar: [{ suena: 'fanfarria' }, { vibra: true }, { di: 'Listo. Comprueba que esté hecho por dentro.' }] },
        mitad: { segundos: 'total * 30', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'Dale la vuelta o agita la cesta.' }] },
      },
      acciones: {
        empezar: [{ crono: 'hacer', orden: 'empieza' }, { si: 'quedan(mitad) > 0', haz: [{ crono: 'mitad', orden: 'empieza' }] }],
        parar: [{ crono: 'hacer', orden: 'para' }, { crono: 'mitad', orden: 'para' }],
        de_cero: [{ crono: 'hacer', orden: 'reinicia' }, { crono: 'mitad', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'reloj', crono: 'hacer' },
      pantalla: [
        { tipo: 'fila', piezas: [
          { tipo: 'cifra', etiqueta: 'Temperatura', valor: "este.grados + ' º'", tono: 'coral' },
          { tipo: 'crono', crono: 'hacer', etiqueta: 'Tiempo', botones: false },
        ] },
        { tipo: 'opciones', dato: 'cosa', opciones: 'tiempos.nombre', al_cambiar: [{ pon: 'extra', valor: '0' }, { haz: 'de_cero' }] },
        ...mandos('hacer', 'La freidora ha terminado: {minusculas(cosa)}'),
        { tipo: 'contador', dato: 'extra', etiqueta: 'Minutos de más o de menos', min: '-15', max: '30', al_cambiar: 'de_cero' },
        { tipo: 'texto', texto: 'Orientativo: cada freidora es un mundo. El pollo y la carne picada, bien hechos por dentro: el pollo, a 74º.', estilo: 'nota' },
      ],
      como_se_usa: 'Elige qué vas a hacer y dale a empezar. A la mitad te aviso para darle la vuelta.',
    },
    pruebas: [
      { con: { cosa: 'Salmón' }, lee: ['190 º', '09:00'], pasos: [{ pulsa: 'Empezar' }, { espera: 270 }, { lee: ['04:30', { efecto: 'di' }] }, { espera: 270 }, { lee: ['00:00', { efecto: 'suena' }] }] },
      { con: {}, lee: ['22:00'], pasos: [{ pon: 'Minutos de más o de menos', valor: 3 }, { lee: ['25:00'] }] },
    ],
  },
  // ---------- masas ----------
  {
    id: 'masa_pan',
    pide: [
      'Quiero hacer pan con medio kilo de harina', 'Calcula la hidratación de la masa', 'Porcentaje panadero', 'Cuánta agua le pongo al pan para que quede al 75 %',
      'Pan con masa madre, cantidades', 'Cuánta levadura y sal para un kilo de harina', 'Fórmula de una hogaza',
    ],
    para: 'Agua, sal y levadura (o masa madre) para hacer pan según la harina y la hidratación. Para pizza y para alimentar la masa madre hay otras.',
    ajusta: { harina: 'gramos de harina', hidratacion: 'porcentaje de agua', sal: 'porcentaje de sal', fermento: '"Levadura fresca", "Levadura seca" o "Masa madre"' },
    invento: {
      nombre: 'Masa de pan', icono: '🍞', resumen: 'Agua, sal y levadura según la harina que pongas',
      datos: { harina: 500, hidratacion: 70, sal: 2, fermento: 'Levadura fresca' },
      calculos: {
        madre: "fermento == 'Masa madre' ? harina * 0.2 : 0",
        agua: '(harina + madre / 2) * hidratacion / 100 - madre / 2',
        gramos_sal: '(harina + madre / 2) * sal / 100',
        gramos_fermento: "fermento == 'Masa madre' ? madre : fermento == 'Levadura seca' ? harina * 0.007 : harina * 0.02",
        masa: 'harina + agua + gramos_sal + gramos_fermento',
      },
      cuerpo: { forma: 'medidor', valor: 'hidratacion', max: '100', texto: '{num(hidratacion)} % de agua' },
      pantalla: [
        { tipo: 'lista', de: "['Harina', 'Agua', 'Sal', fermento]", texto: '{fila}', derecha: "{num(redondea(fila == 'Harina' ? harina : fila == 'Agua' ? agua : fila == 'Sal' ? gramos_sal : gramos_fermento, fila == 'Harina' o fila == 'Agua' ? 0 : 1))} g" },
        { tipo: 'contador', dato: 'harina', etiqueta: 'Gramos de harina', min: '50', max: '20000', paso: 50 },
        { tipo: 'deslizador', dato: 'hidratacion', min: '50', max: '95', paso: 1, etiqueta: 'Hidratación', valor: "{hidratacion < 62 ? 'Masa firme' : hidratacion < 72 ? 'Masa normal' : hidratacion < 80 ? 'Masa blanda' : 'Muy húmeda'}" },
        { tipo: 'opciones', dato: 'fermento', opciones: [{ texto: 'Fresca', valor: 'Levadura fresca' }, { texto: 'Seca', valor: 'Levadura seca' }, { texto: 'Masa madre', valor: 'Masa madre' }], etiqueta: 'Levadura' },
        { tipo: 'contador', dato: 'sal', etiqueta: 'Sal, por ciento', min: '0', max: '4', paso: 0.1 },
        { tipo: 'texto', texto: 'Salen {num(redondea(masa))} g de masa: {fermento == \'Masa madre\' ? \'fermenta 4 o 5 horas y una noche de nevera\' : \'fermenta 1 o 2 horas, dale forma y otra hora\'}. Horno a 230 º.', estilo: 'nota' },
      ],
      como_se_usa: 'Dime cuánta harina tienes y mueve la hidratación a tu gusto.',
    },
    pruebas: [
      { con: { harina: 1000, hidratacion: 75 }, lee: ['750 g', '20 g', '1790 g'], pasos: [{ pon: 'Gramos de harina', valor: 400 }, { lee: ['300 g', '8 g'] }] },
      { con: { harina: 500, hidratacion: 70, fermento: 'Masa madre' }, lee: ['335 g', '11 g', '100 g', '946 g'] },
    ],
  },
  {
    id: 'masa_madre',
    pide: [
      'Cuándo tengo que dar de comer a la masa madre', 'Refrescar la masa madre', 'Necesito 200 gramos de masa madre, cuánto pongo de cada', 'Refresco uno dos dos',
      'Se me olvida alimentar la masa madre', 'Apunta que he refrescado la masa madre hoy', 'Proporción del refresco',
    ],
    para: 'Cantidades para refrescar la masa madre y cuándo le toca otra vez. No calcula la masa del pan.',
    ajusta: { necesito: 'gramos de masa madre que hacen falta', veces: 'proporción de harina y agua: 1, 2, 3, 5 (un refresco 1:2:2 es 2)', cada_dias: 'cada cuántos días se refresca', refrescos: 'refrescos ya hechos: [{"dia":"2026-12-20","a_las":"09:00"}]' },
    invento: {
      nombre: 'Masa madre', icono: '🫙', resumen: 'Cuánto poner en el refresco y cuándo le toca otra vez',
      datos: { necesito: 200, veces: 2, cada_dias: 7, refrescos: [] },
      calculos: {
        vieja: 'necesito / (1 + 2 * veces)', nueva: 'vieja * veces',
        ultimo: "cuenta(refrescos) > 0 ? el_mayor(refrescos, dia + ' ' + a_las).dia : ''",
        faltan: "ultimo == '' ? 0 : dias_entre(hoy(), suma_dias(ultimo, cada_dias))",
      },
      acciones: { refrescada: [{ anade: 'refrescos', fila: { dia: 'hoy()', a_las: 'hora()' } }, { suena: 'bien' }] },
      cuerpo: { forma: 'montones', de: "['Masa madre', 'Harina', 'Agua']", valor: "fila == 'Masa madre' ? vieja : nueva", etiqueta: '{fila}', texto: "{num(redondea(fila == 'Masa madre' ? vieja : nueva))} g" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{ultimo == '' ? 'Todavía no has apuntado ningún refresco' : faltan > 1 ? 'Le toca dentro de ' + faltan + ' días' : faltan == 1 ? 'Le toca mañana' : faltan == 0 ? 'Le toca hoy' : 'Le tocaba hace ' + (-faltan) + (faltan == -1 ? ' día' : ' días')}", tono: "ultimo != '' y faltan <= 0 ? 'coral' : 'normal'" },
        { tipo: 'boton', texto: 'La acabo de refrescar', haz: 'refrescada', estilo: 'principal' },
        { tipo: 'contador', dato: 'necesito', etiqueta: 'Quiero tener (g)', min: '20', max: '5000', paso: 10 },
        { tipo: 'opciones', dato: 'veces', opciones: [{ texto: '1:1:1', valor: 1 }, { texto: '1:2:2', valor: 2 }, { texto: '1:3:3', valor: 3 }, { texto: '1:5:5', valor: 5 }], etiqueta: 'Proporción' },
        { tipo: 'contador', dato: 'cada_dias', etiqueta: 'Refrescar cada (días)', min: '1', max: '30' },
        { tipo: 'lista', de: 'invierte(refrescos)', texto: '{fecha(dia)}', derecha: '{a_las}', quitar: true, vacia: 'Aquí irán saliendo los refrescos' },
      ],
      como_se_usa: 'Dime cuánta necesitas y toca el botón cada vez que la refresques.',
    },
    pruebas: [
      { con: { necesito: 200, veces: 2 }, lee: ['40 g', '80 g', 'ningún refresco'], pasos: [{ pulsa: 'La acabo de refrescar' }, { lee: ['dentro de 7 días', '12:00'] }, { pon: 'Proporción', valor: 1 }, { lee: ['67 g'] }] },
      { con: { refrescos: [{ dia: '$hoy-9', a_las: '10:00' }] }, lee: ['Le tocaba hace 2 días'], pasos: [{ pon: 'Refrescar cada (días)', valor: 10 }, { lee: ['Le toca mañana'] }] },
    ],
  },
  {
    id: 'masa_pizza',
    pide: [
      'Masa para cuatro pizzas', 'Cuánta harina para hacer pizza en casa', 'Bolas de 250 gramos, pizza napolitana', 'Pizza con fermentación de 24 horas en la nevera',
      'Vamos a hacer pizzas esta noche, qué cantidades', 'Levadura para la masa de pizza', 'Quiero hacer la masa de la pizza hoy para mañana',
    ],
    para: 'Harina, agua, sal y levadura para las pizzas que se quieran hacer, según el reposo.',
    ajusta: { pizzas: 'cuántas', bola: 'gramos de cada bola (250 la fina, 300 la gruesa)', hidratacion: 'porcentaje de agua', reposo: '"2 horas", "8 horas", "24 h en nevera" o "48 h en nevera"' },
    invento: {
      nombre: 'Masa de pizza', icono: '🍕', resumen: 'Harina, agua, sal y levadura para tus pizzas',
      datos: {
        pizzas: 4, bola: 250, hidratacion: 62, reposo: '2 horas',
        reposos: [['2 horas', 1.5, 'Reposa hora y media en bloque, haz las bolas y espera media hora más.'], ['8 horas', 0.4, 'Reposa 6 horas en bloque, haz las bolas y espera 2 horas más.'], ['24 h en nevera', 0.4, 'Una hora fuera, 20 en la nevera, haz las bolas y sácalas 3 horas antes.'], ['48 h en nevera', 0.2, 'Una hora fuera, 44 en la nevera, haz las bolas y sácalas 3 horas antes.']].map(([nombre, levadura, plan]) => ({ nombre, levadura, plan })),
      },
      calculos: { este: 'busca(reposos, nombre == reposo)', harina: 'pizzas * bola / (1 + hidratacion / 100 + 0.025 + este.levadura / 100)' },
      cuerpo: { forma: 'emoji', emoji: '🍕' },
      pantalla: [
        { tipo: 'contador', dato: 'pizzas', etiqueta: 'Pizzas', min: '1', max: '50' },
        { tipo: 'lista', de: "['Harina', 'Agua', 'Sal', 'Levadura fresca']", texto: '{fila}', detalle: "{fila == 'Levadura fresca' ? 'Si es seca, ' + num(redondea(harina * este.levadura / 300, 1)) + ' g' : ''}", derecha: "{num(fila == 'Harina' ? redondea(harina) : fila == 'Agua' ? redondea(harina * hidratacion / 100) : redondea(harina * (fila == 'Sal' ? 2.5 : este.levadura) / 100, 1))} g" },
        { tipo: 'opciones', dato: 'reposo', opciones: [{ texto: '2 h', valor: '2 horas' }, { texto: '8 h', valor: '8 horas' }, { texto: '24 h frío', valor: '24 h en nevera' }, { texto: '48 h frío', valor: '48 h en nevera' }], etiqueta: 'Reposo' },
        { tipo: 'texto', texto: '{este.plan}', estilo: 'nota' },
        { tipo: 'contador', dato: 'bola', etiqueta: 'Gramos por bola', min: '150', max: '600', paso: 10 },
        { tipo: 'contador', dato: 'hidratacion', etiqueta: 'Agua, por ciento', min: '50', max: '85' },
      ],
      como_se_usa: 'Dime cuántas pizzas son y para cuándo, y te doy las cantidades.',
    },
    pruebas: [
      // 4 × 250 = 1000 g; 1000 / (1 + 0,62 + 0,025 + 0,015) = 602,4
      { con: { pizzas: 4 }, lee: ['602 g', '373 g', '15,1 g', '9 g', 'es seca, 3 g'], pasos: [{ pon: 'Pizzas', valor: 2 }, { lee: ['301 g'] }] },
      // 280 / (1 + 0,65 + 0,025 + 0,004) = 166,8
      { con: { pizzas: 1, bola: 280, hidratacion: 65, reposo: '24 h en nevera' }, lee: ['167 g', '108 g', '4,2 g', '0,7 g', 'en la nevera'] },
    ],
  },
  // ---------- organizarse ----------
  {
    id: 'menu_semanal',
    pide: [
      'Hazme el menú de la semana', 'Qué comemos y cenamos cada día', 'Planificar las comidas de lunes a domingo', 'Organiza las cenas de los niños esta semana',
      'Nunca sé qué poner de comer, un planning', 'Tabla con comidas y cenas', 'Apunta que el martes hay lentejas', 'Menú semanal sano',
    ],
    para: 'Comidas y cenas de los siete días, escritas a mano o rellenadas con ideas. Para una sola cena de hoy hay otra.',
    ajusta: { dias: 'los siete días con lo que ya se sepa: [{"dia":"Lunes","comida":"Lentejas","cena":""}, … hasta Domingo]' },
    invento: {
      nombre: 'Menú de la semana', icono: '📅', resumen: 'Comidas y cenas de lunes a domingo',
      datos: {
        dias: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'].map((dia) => ({ dia, comida: '', cena: '' })),
        elegido: 'Lunes',
        comidas: ['Lentejas con verduras', 'Macarrones con tomate', 'Pollo asado con patatas', 'Arroz con pollo', 'Garbanzos con espinacas', 'Merluza al horno', 'Paella', 'Ensalada de pasta', 'Albóndigas en salsa', 'Judías verdes con patata', 'Salmón con arroz', 'Alubias estofadas', 'Pavo a la plancha con pisto', 'Fideuá'],
        cenas: ['Tortilla francesa y ensalada', 'Crema de calabacín', 'Tortilla de patatas', 'Pescado a la plancha', 'Sopa de fideos', 'Revuelto de setas', 'Ensalada completa', 'Pizza casera', 'Hamburguesas caseras', 'Verduras al horno con huevo', 'Sándwich mixto y fruta', 'Crema de verduras', 'Fajitas de pollo', 'Tostas de atún y tomate'],
      },
      calculos: { puestas: "cuenta(dias, comida != '') + cuenta(dias, cena != '')" },
      acciones: {
        rellenar_huecos: [{ cada: 'dias', haz: [
          { si: "comida == ''", haz: [{ pon: 'dias', fila: 'indice', campo: 'comida', valor: 'elige(filtra(comidas, no contiene(dias.comida, fila)))' }] },
          { si: "cena == ''", haz: [{ pon: 'dias', fila: 'indice', campo: 'cena', valor: 'elige(filtra(cenas, no contiene(dias.cena, fila)))' }] },
        ] }, { suena: 'bien' }],
        empezar_otra_semana: [{ cada: 'dias', haz: [{ pon: 'dias', fila: 'indice', campo: 'comida', valor: "''" }, { pon: 'dias', fila: 'indice', campo: 'cena', valor: "''" }] }],
      },
      cuerpo: { forma: 'pequeno' },
      pantalla: [
        { tipo: 'tabla', de: 'dias', columnas: [{ titulo: 'Día', texto: '{trozo(dia, 0, 3)}' }, { titulo: 'Comida', texto: "{comida == '' ? '·' : comida}" }, { titulo: 'Cena', texto: "{cena == '' ? '·' : cena}" }], toca: [{ pon: 'elegido', valor: 'dia' }] },
        { tipo: 'boton', texto: 'Rellena los huecos con ideas', haz: 'rellenar_huecos', estilo: 'principal', si: 'puestas < 14' },
        { tipo: 'texto', texto: 'Toca un día de la tabla para cambiarlo.', estilo: 'nota' },
        { tipo: 'repite', de: 'filtra(dias, dia == elegido)', piezas: [{ tipo: 'campo', dato: 'fila.comida', etiqueta: '{dia}, comida' }, { tipo: 'campo', dato: 'fila.cena', etiqueta: '{dia}, cena' }] },
        { tipo: 'boton', texto: 'Empezar otra semana', haz: 'empezar_otra_semana', estilo: 'suave', activo: 'puestas > 0' },
      ],
      como_se_usa: 'Dime «el martes, lentejas», o toca el botón y relleno los huecos con ideas.',
    },
    pruebas: [
      { con: { dias: [{ dia: 'Lunes', comida: 'Cocido', cena: '' }, { dia: 'Martes', comida: '', cena: 'Gazpacho' }] }, lee: ['Cocido', 'Gazpacho'], pasos: [{ pulsa: 'Rellena los huecos con ideas' }, { lee: ['Cocido', 'Gazpacho', { no: '·' }] }] },
      { con: {}, lee: ['Lun', 'Dom'], pasos: [{ toca: 'Vie' }, { pon: 'Viernes, cena', valor: 'Croquetas' }, { lee: ['Vie | · | Croquetas'] }, { pulsa: 'Empezar otra semana' }, { lee: [{ no: 'Croquetas' }] }] },
    ],
  },
  {
    id: 'que_ceno_hoy',
    pide: [
      'Qué ceno hoy', 'No sé qué hacer de cenar', 'Dame ideas para una cena rápida', 'Elige tú la cena', 'Una cena ligera sin complicarme', 'Algo vegetariano para esta noche',
      'Sorpréndeme con la cena', 'Ruleta de cenas',
    ],
    para: 'Propone una cena para hoy, y otra si no convence. Para toda la semana hay un menú semanal.',
    ajusta: { gusto: '"Lo que sea", "Rápida", "Ligera", "Sin carne" o "Capricho"', cenas: 'solo si da sus propios platos: [{"plato":"Croquetas","dibujo":"🧆","minutos":20,"clase":"Capricho"}]' },
    invento: {
      nombre: 'Qué ceno hoy', icono: '🌙', resumen: 'Una idea para la cena, y otra si no te convence',
      datos: {
        gusto: 'Lo que sea', elegida: '',
        cenas: [
          ['Tortilla francesa con tomate', '🍳', 10, 'Rápida'], ['Quesadillas de jamón y queso', '🫓', 10, 'Rápida'], ['Tosta de aguacate y huevo', '🥑', 10, 'Rápida'], ['Sándwich mixto y ensalada', '🥪', 10, 'Rápida'], ['Gulas al ajillo con huevo', '🦐', 10, 'Rápida'], ['Pasta con ajo y guindilla', '🍝', 15, 'Rápida'], ['Montaditos de lomo', '🥖', 15, 'Rápida'],
          ['Crema de calabacín', '🥣', 25, 'Ligera'], ['Merluza a la plancha con limón', '🐟', 15, 'Ligera'], ['Ensalada de atún y huevo', '🥗', 15, 'Ligera'], ['Pechuga de pavo con espárragos', '🍗', 15, 'Ligera'], ['Sopa de verduras', '🍲', 25, 'Ligera'], ['Salmón con brócoli', '🥦', 20, 'Ligera'],
          ['Revuelto de setas', '🍄', 15, 'Sin carne'], ['Garbanzos salteados con espinacas', '🥬', 15, 'Sin carne'], ['Berenjena al horno con queso', '🍆', 35, 'Sin carne'], ['Tortilla de patatas', '🥔', 45, 'Sin carne'], ['Ensalada caprese con pan', '🍅', 10, 'Sin carne'], ['Pisto con huevo', '🫑', 35, 'Sin carne'], ['Arroz tres delicias sin jamón', '🍚', 25, 'Sin carne'],
          ['Pizza casera', '🍕', 40, 'Capricho'], ['Hamburguesa con patatas', '🍔', 30, 'Capricho'], ['Fajitas de pollo', '🌮', 25, 'Capricho'], ['Huevos rotos con jamón', '🥓', 30, 'Capricho'], ['Tabla de quesos y embutidos', '🧀', 10, 'Capricho'], ['Sushi o poke casero', '🍣', 40, 'Capricho'],
        ].map(([plato, dibujo, minutos, clase]) => ({ plato, dibujo, minutos, clase })),
      },
      calculos: {
        valen: "filtra(cenas, gusto == 'Lo que sea' o clase == gusto)",
        // sin tocar nada ya hay una idea, distinta cada día
        esta: 'contiene(valen.plato, elegida) ? busca(valen, plato == elegida) : cuenta(valen) > 0 ? valen[resto(dia_mes(hoy()) * 7 + mes(hoy()), cuenta(valen))] : nada',
      },
      acciones: { otra_idea: [{ pon: 'elegida', valor: 'cuenta(valen) > 1 ? elige(filtra(valen, plato != esta.plato)).plato : elegida' }, { suena: 'toque' }] },
      cuerpo: { forma: 'emoji', emoji: "{cuenta(valen) > 0 ? esta.dibujo : '🍽️'}" },
      pantalla: [
        { tipo: 'texto', texto: "{cuenta(valen) > 0 ? esta.plato + ', en ' + esta.minutos + ' minutos' : 'No hay ninguna de esa clase'}", estilo: 'grande' },
        { tipo: 'boton', texto: 'Dime otra', haz: 'otra_idea', estilo: 'principal', activo: 'cuenta(valen) > 1' },
        { tipo: 'opciones', dato: 'gusto', opciones: ['Lo que sea', 'Rápida', 'Ligera', 'Sin carne', 'Capricho'], etiqueta: 'Me apetece' },
        { tipo: 'grupo', titulo: 'Añade las tuyas', piezas: [
          { tipo: 'formulario', campos: [{ id: 'plato', etiqueta: 'Plato' }, { id: 'minutos', etiqueta: 'Minutos', tipo: 'numero', inicial: '20' }, { id: 'clase', etiqueta: 'Clase', tipo: 'opciones', opciones: ['Rápida', 'Ligera', 'Sin carne', 'Capricho'], inicial: "'Rápida'" }], boton: 'Añadir', al_enviar: [{ anade: 'cenas', fila: { plato: 'plato', dibujo: "'🍽️'", minutos: 'minutos', clase: 'clase' } }] },
        ] },
      ],
      como_se_usa: 'Ahí tienes una idea. Si no te convence, dime «otra».',
    },
    pruebas: [
      { con: { cenas: [{ plato: 'Cachopo', dibujo: '🥩', minutos: 30, clase: 'Capricho' }, { plato: 'Gazpacho', dibujo: '🍅', minutos: 10, clase: 'Ligera' }], gusto: 'Ligera' }, lee: ['Gazpacho', '10 minutos'], pasos: [{ pon: 'Me apetece', valor: 'Capricho' }, { lee: ['Cachopo'] }, { pon: 'Me apetece', valor: 'Rápida' }, { lee: ['No hay ninguna'] }] },
      { con: { cenas: ['Cachopo', 'Gazpacho'] }, lee: ['Cachopo|Gazpacho'], pasos: [{ pulsa: 'Dime otra' }, { lee: ['Cachopo|Gazpacho'] }] },
    ],
  },
  {
    id: 'congelador',
    pide: [
      'Qué tengo en el congelador', 'Apunta que he congelado croquetas', 'Lista de lo congelado con fechas', 'Hasta cuándo aguanta el pollo congelado', 'Inventario del congelador',
      'Se me olvidan las cosas en el congelador', 'Avísame de lo que lleva mucho tiempo congelado',
    ],
    para: 'Lo que hay en el congelador, desde cuándo y hasta cuándo conviene comérselo.',
    ajusta: { cosas: 'lo que hay: [{"que":"Croquetas","tipo":"Platos hechos","congelado":"$hoy"}]; tipo: Carne, Carne picada, Pollo, Pescado blanco, Pescado azul, Marisco, Verdura, Fruta, Pan, Platos hechos o Helado' },
    invento: {
      nombre: 'Mi congelador', icono: '🧊', resumen: 'Qué hay dentro y hasta cuándo conviene comérselo',
      datos: {
        cosas: [],
        clases: [['Carne', 9], ['Carne picada', 3], ['Pollo', 9], ['Pescado blanco', 6], ['Pescado azul', 3], ['Marisco', 3], ['Verdura', 10], ['Fruta', 10], ['Pan', 3], ['Platos hechos', 3], ['Helado', 2]].map(([nombre, meses]) => ({ nombre, meses })),
      },
      calculos: {
        plazos: 'mapa(cosas, dias_entre(hoy(), suma_meses(congelado, contiene(clases.nombre, tipo) ? busca(clases, nombre == fuera.tipo).meses : 6)))',
      },
      cuerpo: { forma: 'montones', de: "['Cómetelo ya', 'Este mes', 'Sin prisa']", valor: "cuenta(plazos, fuera == 'Cómetelo ya' ? fila < 0 : fuera == 'Este mes' ? fila >= 0 y fila <= 31 : fila > 31)", etiqueta: '{fila}' },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué congelas' }, { id: 'tipo', etiqueta: 'Qué es', tipo: 'opciones', opciones: 'clases.nombre', inicial: "'Platos hechos'" }, { id: 'congelado', etiqueta: 'Desde', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Al congelador', en: 'cosas' },
        { tipo: 'lista', de: 'ordena(cosas, suma_meses(congelado, contiene(clases.nombre, tipo) ? busca(clases, nombre == fuera.tipo).meses : 6))', texto: '{que}', detalle: 'Dentro desde el {fecha(congelado)}',
          derecha: "{fecha(suma_meses(congelado, contiene(clases.nombre, tipo) ? busca(clases, nombre == fuera.tipo).meses : 6))}",
          tono: "suma_meses(congelado, contiene(clases.nombre, tipo) ? busca(clases, nombre == fuera.tipo).meses : 6) < hoy() ? 'coral' : 'normal'", quitar: true, vacia: 'El congelador está vacío' },
        { tipo: 'texto', texto: 'La fecha de la derecha es hasta cuándo está en su mejor momento.', estilo: 'nota', si: 'cuenta(cosas) > 0' },
      ],
      como_se_usa: 'Dime «he congelado lentejas» y te digo hasta cuándo aguantan.',
    },
    pruebas: [
      { con: { cosas: [{ que: 'Pavo', tipo: 'Pollo', congelado: '$hoy' }, { que: 'Sardinas', tipo: 'Pescado azul', congelado: '$hoy-120' }] }, lee: ['Cómetelo ya 1', 'Sin prisa 1', 'Pavo', '1. Sardinas'], pasos: [{ quita: 'Sardinas' }, { lee: ['Cómetelo ya 0', '1. Pavo'] }] },
      { con: {}, lee: ['El congelador está vacío'], pasos: [{ envia: 'Al congelador', valores: { que: 'Croquetas' } }, { lee: ['Croquetas', 'Sin prisa 1'] }] },
    ],
  },
  {
    id: 'coste_por_racion',
    pide: [
      'Cuánto me cuesta cada ración', 'Precio por persona de un plato', 'Escandallo de una receta', 'Cuánto me sale hacer una tarta', 'Calcular lo que cuesta cocinar unas lentejas',
      'A cuánto vendo las magdalenas que hago', 'Sale más barato hacerlo en casa',
    ],
    para: 'Lo que cuesta un plato por ración, con lo que se usa de cada ingrediente y su precio.',
    ajusta: { raciones: 'cuántas salen', lleva: 'ingredientes: [{"que":"Harina","usas":250,"se_mide":"Gramos o ml","precio":1.2}]; precio del kilo o litro, o de cada unidad si se_mide es "Unidades"', ganancia: 'margen de ganancia, en tanto por ciento sobre el coste (0 si no se vende)' },
    invento: {
      nombre: 'Coste por ración', icono: '🧾', resumen: 'Lo que te cuesta un plato, ración a ración',
      datos: { raciones: 4, lleva: [], ganancia: 0 },
      calculos: { coste: "suma(lleva, se_mide == 'Unidades' ? usas * precio : usas / 1000 * precio)", por_racion: 'raciones > 0 ? coste / raciones : 0' },
      cuerpo: { forma: 'texto', texto: '{euros(por_racion)}' },
      pantalla: [
        { tipo: 'fila', piezas: [
          { tipo: 'cifra', etiqueta: 'Todo el plato', valor: 'euros(coste)', tono: 'luz' },
          { tipo: 'cifra', etiqueta: 'Vende la ración a', valor: 'euros(por_racion * (1 + ganancia / 100))', si: 'ganancia > 0' },
        ] },
        { tipo: 'contador', dato: 'raciones', etiqueta: 'Raciones', min: '1', max: '500' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Ingrediente' }, { id: 'usas', etiqueta: 'Cuánto usas', tipo: 'numero' }, { id: 'precio', etiqueta: 'Precio kilo, litro o unidad', tipo: 'numero' }, { id: 'se_mide', etiqueta: 'Va por', tipo: 'opciones', opciones: ['Gramos o ml', 'Unidades'], inicial: "'Gramos o ml'" }], boton: 'Añadir', en: 'lleva' },
        { tipo: 'lista', de: 'lleva', texto: '{que}', detalle: "{se_mide == 'Unidades' ? num(usas) + ' × ' + euros(precio) : num(usas) + ' g o ml, a ' + euros(precio)}", derecha: "{euros(se_mide == 'Unidades' ? usas * precio : usas / 1000 * precio)}", quitar: true, vacia: 'Añade el primer ingrediente' },
        { tipo: 'contador', dato: 'ganancia', etiqueta: 'Ganancia si lo vendes', min: '0', max: '500', paso: 10 },
      ],
      como_se_usa: 'Dime qué lleva y a cuánto está: «250 gramos de harina a 1,20 el kilo».',
    },
    pruebas: [
      // 0,30 + 1,00 + 1,70 = 3,00 €
      { con: { raciones: 8, lleva: [{ que: 'Harina', usas: 250, se_mide: 'Gramos o ml', precio: 1.2 }, { que: 'Huevos', usas: 4, se_mide: 'Unidades', precio: 0.25 }, { que: 'Mantequilla', usas: 170, se_mide: 'Gramos o ml', precio: 10 }] }, lee: ['3 €', '0,38 €', '1,70 €', '0,30 €'],
        pasos: [{ pon: 'Ganancia si lo vendes', valor: 100 }, { lee: ['0,75 €'] }, { pon: 'Raciones', valor: 6 }, { lee: ['0,50 €', '1 €'] }] },
      { con: {}, lee: ['0 €', 'Añade el primer ingrediente'], pasos: [{ envia: 'Añadir', valores: { que: 'Aceite', usas: 100, precio: 9.5 } }, { lee: ['0,95 €', '0,24 €'] }, { quita: 'Aceite' }, { lee: ['0 €'] }] },
    ],
  },
  {
    id: 'mi_recetario',
    pide: [
      'Guárdame las recetas de mi madre', 'Quiero tener mis recetas apuntadas', 'Un recetario para ir escribiendo', 'Apunta cómo hago yo las albóndigas', 'Cuaderno de recetas de la familia',
      'Dónde escribo mis platos y sus ingredientes', 'Libro de cocina propio',
    ],
    para: 'Guardar recetas propias, con sus ingredientes y pasos, y volver a leerlas. Vacío al empezar.',
    ajusta: { recetas: 'las que ya cuente: [{"nombre":"Albóndigas","lleva":"Carne picada, huevo, pan","pasos":"Amasar, freír y a la salsa"}]' },
    invento: {
      nombre: 'Mis recetas', icono: '📖', resumen: 'Tu cuaderno de recetas, para leerlas cuando cocines',
      datos: { recetas: [], abierta: '' },
      calculos: { hay: 'contiene(recetas.nombre, abierta)', esta: 'busca(recetas, nombre == abierta)' },
      cuerpo: { forma: 'emoji', emoji: '📖' },
      pantalla: [
        { tipo: 'grupo', titulo: '{abierta}', si: 'hay', piezas: [
          { tipo: 'texto', texto: "{esta.lleva == '' ? 'Sin ingredientes apuntados' : esta.lleva}", tono: 'luz' },
          { tipo: 'texto', texto: "{esta.pasos == '' ? 'Sin pasos apuntados' : esta.pasos}" },
          { tipo: 'boton', texto: 'Cerrar la receta', haz: [{ pon: 'abierta', valor: "''" }], estilo: 'suave' },
        ] },
        { tipo: 'lista', de: 'ordena(recetas, minusculas(nombre))', texto: '{nombre}', toca: [{ pon: 'abierta', valor: 'nombre' }], quitar: true, vacia: 'Escribe tu primera receta' },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre del plato' }, { id: 'lleva', etiqueta: 'Ingredientes', tipo: 'largo' }, { id: 'pasos', etiqueta: 'Cómo se hace', tipo: 'largo' }], boton: 'Guardar receta', en: 'recetas', al_enviar: [{ suena: 'bien' }] },
      ],
      como_se_usa: 'Díctame una receta y la guardo. Luego tócala en la lista para leerla.',
    },
    pruebas: [
      { con: { recetas: [{ nombre: 'Flan', lleva: 'Leche, huevos y azúcar', pasos: 'Al baño maría 40 minutos' }] }, lee: ['Flan', { no: 'baño maría' }], pasos: [{ toca: 'Flan' }, { lee: ['Leche, huevos', 'baño maría'] }, { pulsa: 'Cerrar la receta' }, { lee: [{ no: 'baño maría' }] }] },
      { con: {}, lee: ['Escribe tu primera receta'], pasos: [{ envia: 'Guardar receta', valores: { nombre: 'Torrijas' } }, { toca: 'Torrijas' }, { lee: ['Sin ingredientes apuntados'] }, { quita: 'Torrijas' }, { lee: ['Escribe tu primera receta'] }] },
    ],
  },
  // ---------- saber ----------
  {
    id: 'horno_equivalencias',
    pide: [
      'A cuántos grados son 350 Fahrenheit en el horno', 'La receta dice gas 4', 'Pasar la temperatura del horno a grados', 'Con ventilador, bajo la temperatura',
      'A qué temperatura horneo un pollo', 'Temperaturas de horno para cada cosa', 'Horno a 200 con aire, cuánto es sin aire',
    ],
    para: 'Pasar temperaturas de horno entre grados, Fahrenheit, gas y ventilador, y a cuánto se hace cada plato.',
    ajusta: { pone: 'el número que pone la receta', en_que: '"Grados", "Con aire", "Fahrenheit" o "Gas"' },
    invento: {
      nombre: 'Grados del horno', icono: '🌡️', resumen: 'Pasa la temperatura de la receta a la de tu horno',
      datos: {
        pone: 180, en_que: 'Grados',
        platos: [['Bizcocho', 180, '35-45 min'], ['Magdalenas', 200, '15-18 min'], ['Galletas', 180, '10-12 min'], ['Tarta de queso', 200, '40 min'], ['Pizza', 250, '8-10 min'], ['Pan', 230, '35-45 min'], ['Pollo entero', 190, '75-90 min'], ['Muslos de pollo', 200, '40-45 min'], ['Pescado entero', 190, '20-30 min'], ['Lomos de salmón', 200, '12-15 min'], ['Patatas asadas', 200, '45-60 min'], ['Verduras', 200, '30-40 min'], ['Lasaña', 190, '30-35 min'], ['Cordero', 170, '2-3 h']].map(([plato, grados, rato]) => ({ plato, grados, rato })),
      },
      calculos: { c: "en_que == 'Con aire' ? pone + 20 : en_que == 'Fahrenheit' ? (pone - 32) * 5 / 9 : en_que == 'Gas' ? 121 + pone * 14 : pone", redondo: 'redondea(c / 5) * 5' },
      cuerpo: { forma: 'texto', texto: '{redondo}º' },
      pantalla: [
        { tipo: 'fila', piezas: [
          { tipo: 'cifra', etiqueta: 'Con aire', valor: "(redondo - 20) + ' º'", tono: 'luz' },
          { tipo: 'cifra', etiqueta: 'Fahrenheit', valor: "redondea((c * 9 / 5 + 32) / 5) * 5 + ' F'" },
          { tipo: 'cifra', etiqueta: 'Gas', valor: "c < 130 ? '½' : limita(redondea((c - 121) / 14), 1, 10)" },
        ] },
        { tipo: 'campo', dato: 'pone', formato: 'numero', etiqueta: 'La receta pone' },
        { tipo: 'opciones', dato: 'en_que', opciones: [{ texto: '°C', valor: 'Grados' }, { texto: '°C aire', valor: 'Con aire' }, { texto: '°F', valor: 'Fahrenheit' }, { texto: 'Gas', valor: 'Gas' }] },
        { tipo: 'tabla', de: 'platos', columnas: [{ titulo: 'Plato', texto: '{plato}' }, { titulo: 'Grados', texto: '{grados} º' }, { titulo: 'Tiempo', texto: '{rato}' }], toca: [{ pon: 'pone', valor: 'grados' }, { pon: 'en_que', valor: "'Grados'" }] },
      ],
      como_se_usa: 'Dime lo que pone la receta, como «350 Fahrenheit» o «gas 4».',
    },
    pruebas: [
      { con: { pone: 350, en_que: 'Fahrenheit' }, lee: ['175º', '155 º', '350 F', '4'], pasos: [{ toca: 'Pizza' }, { lee: ['250º', '230 º', '480 F', '9'] }] },
      { con: { pone: 4, en_que: 'Gas' }, lee: ['175º', '4'], pasos: [{ pon: 'La receta pone', valor: 200 }, { pon: '', valor: 'Con aire' }, { lee: ['220º', '200 º', '430 F', '7'] }] },
    ],
  },
  {
    id: 'cocteles_en_casa',
    pide: [
      'Cómo se hace un mojito', 'Cócteles para seis personas', 'Medidas de un gin tonic', 'Qué lleva un margarita', 'Quiero preparar copas en casa', 'Un cóctel sin alcohol',
      'Hacer sangría para la fiesta', 'Receta de aperol spritz',
    ],
    para: 'Medidas y pasos de los cócteles más conocidos, para las copas que sean.',
    ajusta: { copas: 'cuántas', coctel: 'cuál: Mojito, Gin-tonic, Margarita, Aperol Spritz, Piña colada, Negroni, Daiquiri, Caipiriña, Cosmopolitan, Moscow Mule, Sangría, Tinto de verano, Rebujito, San Francisco (sin alcohol) o Mojito sin alcohol' },
    invento: {
      nombre: 'Cócteles en casa', icono: '🍹', resumen: 'Qué lleva cada uno y cuánto poner para todos',
      datos: {
        copas: 2, coctel: 'Mojito',
        carta: [
          ['Mojito', '🍹', 'ron blanco 50 ml|zumo de lima 25 ml|azúcar 2 cdtas.|hierbabuena 8 hojas|soda 60 ml', 'Machaca suave la hierbabuena con azúcar y lima, echa hielo picado y ron, y acaba con soda.'],
          ['Gin-tonic', '🍸', 'ginebra 50 ml|tónica 200 ml|piel de limón 1 tira', 'Copa llena de hielo, ginebra y la tónica despacio. Un solo giro con la cuchara.'],
          ['Margarita', '🍸', 'tequila 50 ml|triple seco 20 ml|zumo de lima 15 ml', 'Moja el borde en lima y sal. Agita todo con hielo y cuela.'],
          ['Aperol Spritz', '🥂', 'prosecco 90 ml|Aperol 60 ml|soda 30 ml|naranja 1 rodaja', 'En copa con mucho hielo: prosecco, Aperol y soda. Remueve una vez.'],
          ['Piña colada', '🍍', 'ron blanco 50 ml|crema de coco 30 ml|zumo de piña 50 ml', 'Bate todo con hielo hasta que quede cremoso.'],
          ['Negroni', '🥃', 'ginebra 30 ml|Campari 30 ml|vermut rojo 30 ml', 'Directo en vaso bajo con hielo grande. Remueve y pon piel de naranja.'],
          ['Daiquiri', '🍸', 'ron blanco 60 ml|zumo de lima 20 ml|azúcar 2 cdtas.', 'Agita con mucho hielo y cuela en copa fría.'],
          ['Caipiriña', '🍹', 'cachaza 60 ml|lima 1 ud.|azúcar 4 cdtas.', 'Machaca la lima en trozos con el azúcar, añade hielo y cachaza.'],
          ['Cosmopolitan', '🍸', 'vodka cítrico 40 ml|triple seco 15 ml|zumo de lima 15 ml|zumo de arándanos 30 ml', 'Agita con hielo y cuela en copa de cóctel.'],
          ['Moscow Mule', '🫚', 'vodka 45 ml|cerveza de jengibre 120 ml|zumo de lima 10 ml', 'Vaso con hielo, vodka y jengibre. Al final, la lima.'],
          ['Sangría', '🍷', 'vino tinto 150 ml|zumo de naranja 40 ml|gaseosa 40 ml|azúcar 1 cdta.|fruta troceada 40 g', 'Mezcla todo menos la gaseosa y dos horas a la nevera. La gaseosa, al servir.'],
          ['Tinto de verano', '🍷', 'vino tinto 100 ml|gaseosa o limón 100 ml|limón 1 rodaja', 'Vaso con mucho hielo, mitad y mitad.'],
          ['Rebujito', '🥂', 'manzanilla o fino 70 ml|gaseosa de lima-limón 140 ml|hierbabuena 3 hojas', 'En jarra con mucho hielo: una parte de vino y dos de refresco.'],
          ['San Francisco', '🧃', 'zumo de naranja 60 ml|zumo de piña 60 ml|zumo de melocotón 60 ml|zumo de limón 15 ml|granadina 15 ml', 'Sin alcohol. Agita los zumos con hielo y deja caer la granadina al final.'],
          ['Mojito sin alcohol', '🌿', 'zumo de lima 25 ml|azúcar 2 cdtas.|hierbabuena 8 hojas|soda 150 ml', 'Machaca suave la hierbabuena con azúcar y lima, hielo picado y soda.'],
        ].map(([nombre, dibujo, lleva, modo]) => ({ nombre, dibujo, modo, lleva: lleva.split('|').map((x) => { const [, que, cuanto, mide] = /^(.+) ([\d.]+) (\S+)$/.exec(x); return { que: que[0].toUpperCase() + que.slice(1), cuanto: Number(cuanto), mide }; }) })),
      },
      calculos: { este: 'busca(carta, nombre == coctel)' },
      cuerpo: { forma: 'emoji', emoji: '{este.dibujo}' },
      pantalla: [
        { tipo: 'opciones', dato: 'coctel', opciones: 'carta.nombre' },
        { tipo: 'contador', dato: 'copas', etiqueta: 'Copas', min: '1', max: '100' },
        { tipo: 'lista', de: 'este.lleva', texto: '{que}', derecha: "{mide == 'ml' y cuanto * copas >= 1000 ? num(cuanto * copas / 1000) + ' l' : num(cuanto * copas) + ' ' + mide}" },
        { tipo: 'texto', texto: '{este.modo}' },
      ],
      como_se_usa: 'Dime qué cóctel y para cuántos, y te digo las medidas.',
    },
    pruebas: [
      { con: { copas: 6, coctel: 'Margarita' }, lee: ['Tequila', '300 ml', '120 ml', '90 ml'], pasos: [{ pon: 'Copas', valor: 1 }, { lee: ['50 ml', '15 ml'] }] },
      { con: { copas: 10, coctel: 'Sangría' }, lee: ['1,5 l', '400 ml', '10 cdta.'], pasos: [{ pon: '', valor: 'Gin-tonic' }, { lee: ['2 l', 'Ginebra'] }] },
    ],
  },
  {
    id: 'fruta_de_temporada',
    pide: [
      'Qué fruta está de temporada', 'Verduras de este mes', 'Qué compro ahora en la frutería', 'Cuándo es la temporada de las cerezas', 'Calendario de frutas y verduras', 'Qué pescado es de temporada en junio',
      'Productos de temporada en España',
    ],
    para: 'Frutas, verduras y pescados de temporada en España en cada mes.',
    ajusta: { mes_elegido: 'el mes, del 1 al 12; 0 es este mes' },
    invento: {
      nombre: 'De temporada', icono: '🍒', resumen: 'Lo que está en su mejor momento cada mes',
      datos: {
        mes_elegido: 0, clase: 'Fruta',
        meses: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
        // desde y hasta: el mes en que empieza y en el que acaba (puede dar la vuelta al año)
        cosas: Object.entries({
          Fruta: 'Naranja 11 5|Mandarina 10 2|Limón 1 12|Plátano 1 12|Manzana 9 2|Kiwi 11 4|Chirimoya 10 3|Aguacate 10 5|Fresa 2 6|Níspero 4 6|Cereza 5 7|Albaricoque 5 7|Melocotón 6 9|Nectarina 6 9|Ciruela 6 9|Sandía 6 9|Melón 6 9|Pera 7 12|Higo 8 10|Uva 8 12|Granada 10 1|Caqui 10 12',
          Verdura: 'Zanahoria 1 12|Alcachofa 10 5|Acelga 10 4|Espinaca 10 4|Brócoli 10 4|Coliflor 10 3|Repollo 10 3|Puerro 10 4|Calçot 12 3|Cardo 11 2|Calabaza 9 2|Boniato 10 2|Setas 10 12|Espárrago 3 6|Guisante 3 6|Haba 3 6|Judía verde 5 10|Calabacín 5 10|Pepino 5 9|Tomate 6 10|Pimiento 6 10|Berenjena 6 10',
          Pescado: 'Merluza 1 12|Caballa 2 5|Boquerón 4 9|Sardina 6 10|Bonito 6 9|Calamar 7 11|Dorada 9 12|Mejillón 9 2|Besugo 11 1|Lubina 10 2',
        }).flatMap(([grupo, t]) => t.split('|').map((x) => { const [, nombre, desde, hasta] = /^(.+) (\d+) (\d+)$/.exec(x); return { nombre, grupo, desde: Number(desde), hasta: Number(hasta) }; })),
      },
      calculos: {
        m: 'mes_elegido > 0 ? mes_elegido : mes(hoy())',
        hay: 'filtra(cosas, grupo == clase y (desde <= hasta ? m >= desde y m <= hasta : m >= desde o m <= hasta))',
      },
      acciones: { mes_siguiente: [{ pon: 'mes_elegido', valor: 'resto(m, 12) + 1' }], mes_anterior: [{ pon: 'mes_elegido', valor: 'resto(m - 2, 12) + 1' }], este_mes: [{ vacia: 'mes_elegido' }] },
      cuerpo: { forma: 'texto', texto: '{mayusculas(trozo(meses[m - 1], 0, 3))}' },
      pantalla: [
        { tipo: 'opciones', dato: 'clase', opciones: ['Fruta', 'Verdura', 'Pescado'] },
        { tipo: 'fila', piezas: [{ tipo: 'boton', texto: '← {meses[resto(m - 2, 12)]}', haz: 'mes_anterior', estilo: 'suave' }, { tipo: 'boton', texto: '{meses[resto(m, 12)]} →', haz: 'mes_siguiente', estilo: 'suave' }] },
        { tipo: 'rejilla', de: 'hay', columnas: '3', texto: '{nombre}', tono: "desde == 1 y hasta == 12 ? 'suave' : hasta == m ? 'amarillo' : 'verde'" },
        { tipo: 'texto', texto: 'En amarillo, lo que se acaba en {minusculas(meses[m - 1])}. En gris, lo de todo el año.', estilo: 'nota' },
      ],
      como_se_usa: 'Esto es lo de este mes. Dime otro mes o cambia a verdura o pescado.',
    },
    pruebas: [
      { con: { mes_elegido: 6 }, lee: ['JUN', 'Cereza', 'Sandía', { no: 'Mandarina' }], pasos: [{ pon: '', valor: 'Verdura' }, { lee: ['Tomate', { no: 'Alcachofa' }] }] },
      { con: { mes_elegido: 12 }, lee: ['DIC', 'Mandarina', 'Caqui', 'Granada', { no: 'Sandía' }], pasos: [{ accion: 'mes_siguiente' }, { lee: ['ENE', 'Granada', { no: 'Caqui' }] }, { accion: 'mes_anterior' }, { accion: 'mes_anterior' }, { lee: ['NOV'] }] },
    ],
  },
  // ---------- recetas paso a paso ----------
  receta({
    id: 'receta_tortilla', nombre: 'Tortilla de patatas', icono: '🥘', raciones: 4, resumen: 'La receta paso a paso, para los que seáis',
    pide: ['Cómo se hace la tortilla de patatas', 'Receta de tortilla española', 'Voy a hacer una tortilla con cebolla', 'Cuántos huevos y patatas para una tortilla', 'Guíame para hacer tortilla de patata', 'Tortilla jugosa paso a paso', 'Quiero cuajar bien la tortilla'],
    para: 'Receta de la tortilla de patatas con sus cantidades, pasos y tiempos.',
    ingredientes: [['Patatas', 600, 'g'], ['Huevos', 6, ''], ['Cebolla', 1, ''], ['Aceite de oliva suave', 300, 'ml'], ['Sal', 0, '']],
    pasos: [['Pela las patatas y córtalas en láminas finas. Corta la cebolla en tiras. Sala.'], ['Echa todo en la sartén con el aceite templado. Fuego medio, que se haga sin dorarse.', 25], ['Escurre bien patata y cebolla. Guarda el aceite, que vale para otra vez.'], ['Bate los huevos con sal, mezcla con la patata y deja que repose.', 10], ['Sartén muy caliente con una cucharada de aceite. Echa la mezcla y baja a fuego medio.', 3], ['Dale la vuelta con un plato y cuaja el otro lado. Menos rato si la quieres jugosa.', 2], ['Al plato. Deja que se asiente antes de cortarla. ¡Buen provecho!', 5]],
    pruebas: [{ con: { personas: 6 }, lee: ['900 g', '9', '1,5', '450 ml', 'al gusto', 'Paso 1 de 7'], pasos: [{ marca: 'Patatas' }, { pulsa: 'Siguiente' }, { lee: ['Paso 2 de 7', '25:00'] }, { pulsa: 'Poner el tiempo' }, { espera: 1500 }, { lee: [{ efecto: 'di' }, '00:00'] }] }, { con: { personas: 1 }, lee: ['150 g', '1,5', '0,5', '75 ml'], pasos: [{ accion: 'siguiente' }, { accion: 'anterior' }, { lee: ['Paso 1 de 7'] }] }],
  }),
  receta({
    id: 'receta_paella', nombre: 'Paella valenciana', icono: '🥘', raciones: 4, resumen: 'La de pollo y conejo, paso a paso',
    pide: ['Cómo se hace una paella', 'Receta de paella valenciana', 'Vamos a hacer paella el domingo para ocho', 'Qué lleva la paella de pollo y conejo', 'Ayúdame con la paella, que nunca me sale', 'Paella para diez, ingredientes y pasos', 'Cuándo se echa el arroz en la paella'],
    para: 'Receta de la paella valenciana con cantidades, pasos y tiempos. Para solo saber agua y arroz hay otra.',
    ingredientes: [['Arroz bomba', 400, 'g'], ['Pollo troceado', 600, 'g'], ['Conejo troceado', 400, 'g'], ['Judía verde plana', 200, 'g'], ['Garrofón', 150, 'g'], ['Tomate rallado', 100, 'g'], ['Aceite de oliva', 100, 'ml'], ['Agua', 2000, 'ml'], ['Pimentón dulce', 1, 'cdta.'], ['Azafrán y romero', 0, ''], ['Sal', 0, '']],
    pasos: [['Calienta el aceite y dora la carne con sal, a fuego medio y sin prisa.', 20], ['Aparta la carne a los lados y rehoga las verduras en el centro.', 5], ['Sofríe el tomate, y cuando oscurezca echa el pimentón. Remueve rápido, que no se queme.', 3], ['Añade el agua y el azafrán. Que cueza hasta que quede algo menos de tres partes de caldo por una de arroz. Prueba de sal.', 30], ['Reparte el arroz por toda la paella. Desde ahora no se remueve. Fuego fuerte.', 8], ['Baja el fuego y pon el romero encima.', 10], ['Si quieres socarrat, sube el fuego un minuto y escucha cómo chisporrotea.', 1], ['Apaga y deja que repose. ¡A la mesa!', 5]],
    pruebas: [{ con: { personas: 8 }, lee: ['800 g', '1,2 kg', '4 l', '2 cdta.', '20:00'], pasos: [{ pulsa: 'Siguiente' }, { lee: ['Paso 2 de 8', '05:00'] }] }, { con: { personas: 2 }, lee: ['200 g', '0,5 cdta.'], pasos: [{ accion: 'anterior' }, { lee: ['Paso 1 de 8'] }] }],
  }),
  receta({
    id: 'receta_bizcocho', nombre: 'Bizcocho de yogur', icono: '🍰', raciones: 8, unidad: 'Raciones', resumen: 'El de toda la vida, medido con el vasito',
    pide: ['Cómo se hace un bizcocho', 'Bizcocho de yogur de limón', 'El bizcocho del uno dos tres', 'Quiero hornear algo fácil con los niños', 'Receta de bizcocho esponjoso', 'Un dulce casero para desayunar', 'Bizcocho para la merienda, ingredientes'],
    para: 'Receta del bizcocho de yogur con cantidades, pasos y tiempo de horno.',
    ingredientes: [['Yogur natural o de limón', 125, 'g'], ['Aceite de girasol', 120, 'ml'], ['Azúcar', 220, 'g'], ['Harina', 210, 'g'], ['Huevos', 3, ''], ['Levadura química', 16, 'g'], ['Limón, la ralladura', 1, '']],
    pasos: [['Enciende el horno a 180 grados, arriba y abajo. Engrasa y enharina el molde.'], ['Bate los huevos con el azúcar hasta que blanqueen.', 4], ['Añade el yogur, el aceite y la ralladura. Mezcla.'], ['Tamiza la harina con la levadura y ve echándola. Mueve lo justo.'], ['Al molde y al horno, a media altura. No abras la puerta.', 35], ['Pincha con un palillo: si sale limpio, está. Si no, cinco minutos más.', 5], ['Deja que se temple antes de sacarlo del molde.', 10]],
    pruebas: [{ con: { personas: 16 }, lee: ['250 g', '240 ml', '440 g', '420 g', '6', '2'], pasos: [{ pulsa: 'Siguiente' }, { lee: ['Paso 2 de 7', '04:00'] }] }, { con: { personas: 4 }, lee: ['65 g', '110 g', '105 g', '1,5', '8 g'], pasos: [{ accion: 'desde_el_principio' }, { lee: ['Paso 1 de 7'] }] }],
  }),
  receta({
    id: 'receta_croquetas', nombre: 'Croquetas de jamón', icono: '🧆', raciones: 4, resumen: 'Cremosas, de las de casa, paso a paso',
    pide: ['Cómo se hacen las croquetas', 'Croquetas de jamón caseras', 'La bechamel de las croquetas me queda con grumos', 'Masa para croquetas, cantidades', 'Hacer croquetas como las de mi abuela', 'Receta de croquetas cremosas', 'Cuánta leche y harina llevan las croquetas'],
    para: 'Receta de croquetas de jamón con cantidades, pasos y tiempos.',
    ingredientes: [['Leche entera', 1000, 'ml'], ['Jamón serrano picado', 150, 'g'], ['Mantequilla', 90, 'g'], ['Harina', 100, 'g'], ['Cebolla', 0.5, ''], ['Huevos', 2, ''], ['Pan rallado', 200, 'g'], ['Nuez moscada y sal', 0, ''], ['Aceite para freír', 500, 'ml']],
    pasos: [['Pica la cebolla muy fina y póchala en la mantequilla, sin que coja color.', 8], ['Echa el jamón, dale unas vueltas y añade la harina. Tuéstala sin parar de mover.', 3], ['Ve echando la leche caliente poco a poco, siempre removiendo.'], ['Sigue removiendo a fuego bajo hasta que la masa se despegue. Nuez moscada, y sal con cuidado.', 20], ['A una fuente, con film pegado a la masa. Cuando temple, a la nevera.', 240], ['Forma las croquetas y pásalas por pan, huevo y pan otra vez.'], ['Fríelas en aceite muy caliente, pocas cada vez, hasta que doren.', 2], ['Escurre en papel y a la mesa. ¡Las que sobren, crudas al congelador!']],
    pruebas: [{ con: { personas: 6 }, lee: ['1,5 l', '225 g', '135 g', '150 g', '3', '08:00'], pasos: [{ pulsa: 'Siguiente' }, { pulsa: 'Siguiente' }, { lee: ['Paso 3 de 8', { no: 'Poner el tiempo' }] }] }, { con: { personas: 2 }, lee: ['500 ml', '0,5', '1'], pasos: [{ marca: 'Harina' }, { lee: ['[x] Harina'] }] }],
  }),
  receta({
    id: 'receta_gazpacho', nombre: 'Gazpacho andaluz', icono: '🍅', raciones: 4, resumen: 'Fresco y paso a paso, para los que seáis',
    pide: ['Cómo se hace el gazpacho', 'Receta de gazpacho andaluz', 'Tengo muchos tomates maduros', 'Gazpacho para seis, qué lleva', 'Una sopa fría para el verano', 'Cuánto vinagre y aceite le pongo al gazpacho', 'Gazpacho casero con pepino y pimiento'],
    para: 'Receta del gazpacho con cantidades y pasos.',
    ingredientes: [['Tomate maduro', 1000, 'g'], ['Pimiento verde', 1, ''], ['Pepino', 0.5, ''], ['Ajo, dientes', 1, ''], ['Pan del día anterior', 80, 'g'], ['Aceite de oliva virgen', 80, 'ml'], ['Vinagre de Jerez', 30, 'ml'], ['Sal', 0, '']],
    pasos: [['Lava y trocea el tomate, el pimiento y el pepino. Al ajo, quítale el germen.'], ['Mezcla todo con el pan, el vinagre y la sal, y deja que repose.', 15], ['Tritura a máxima potencia hasta que quede muy fino.', 3], ['Con la batidora en marcha, echa el aceite en hilo.'], ['Cuélalo si lo quieres fino. Prueba de sal y vinagre.'], ['A la nevera, bien tapado. Se sirve muy frío.', 120]],
    pruebas: [{ con: { personas: 6 }, lee: ['1,5 kg', '1,5', '120 g', '120 ml', '45 ml'], pasos: [{ pulsa: 'Siguiente' }, { lee: ['15:00'] }, { accion: 'siguiente' }, { accion: 'siguiente' }, { accion: 'siguiente' }, { accion: 'siguiente' }, { lee: ['Paso 6 de 6', '2:00:00', 'Empezar otra vez'] }] }],
  }),
];
