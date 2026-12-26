// Salud: apuntar, contar y recordar. Nunca diagnostica ni decide dosis. Cómo se escribe una: docs/inventos/almacen.md

export const titulo = 'Salud';
export const icono = '❤️';

/** Los últimos siete días, de hace seis a hoy, para una gráfica de barras: suma «campo» de las filas de cada día. */
const semana = (lista, campo) => ({
  tipo: 'grafico', forma: 'barras', de: 'mapa(rango(-6, 0), suma_dias(hoy(), fila))',
  etiqueta: "{fila == hoy() ? 'hoy' : trozo(dia_semana(fila), 0, 3)}", valor: `suma(filtra(${lista}, dia == fuera), ${campo})`, tono: "fila == hoy() ? 'luz' : 'ente'", si: `suma(${lista}, ${campo}) > 0`,
});
const mandos = (crono) => [
  { tipo: 'boton', texto: 'Empezar', haz: 'empezar', estilo: 'principal', si: `no en_marcha(${crono})` },
  { tipo: 'boton', texto: 'Pausa', haz: 'parar', si: `en_marcha(${crono})` },
  { tipo: 'boton', texto: 'De cero', haz: 'de_cero', estilo: 'suave' },
];
/** «2 h 15 min» a partir de unos minutos. */
const horas = (m) => `(suelo((${m}) / 60) + ' h' + (resto(${m}, 60) > 0 ? ' ' + redondea(resto(${m}, 60)) + ' min' : ''))`;

export default [
  // ---------- cada día ----------
  {
    id: 'agua_diaria',
    pide: [
      'Quiero beber más agua', 'Cuenta los vasos de agua que bebo', 'Apunta que me he bebido un vaso', 'Llevar la cuenta del agua, ocho vasos al día', 'Dos litros de agua al día',
      'Recuérdame beber', 'Cuánta agua llevo hoy', 'Contador de hidratación',
    ],
    para: 'Contar los vasos de agua del día hacia una meta, con la semana.',
    ajusta: { meta: 'vasos al día', ml: 'mililitros de cada vaso (dos litros con vasos de 250 son 8)' },
    invento: {
      nombre: 'Vasos de agua', icono: '💧', resumen: 'Los vasos que llevas hoy y los de la semana',
      datos: { meta: 8, ml: 250, dias: [] },
      calculos: { hoy_van: 'suma(filtra(dias, dia == hoy()), vasos)' },
      acciones: {
        beber_vaso: [
          { si: 'alguna(dias, dia == hoy())', haz: [{ pon: 'dias', fila: 'posicion(dias, dia == hoy())', campo: 'vasos', valor: 'hoy_van + 1' }], sino: [{ anade: 'dias', fila: { dia: 'hoy()', vasos: '1' } }] },
          { si: 'hoy_van == meta', haz: [{ celebra: true }, { di: '¡Meta del agua cumplida!' }], sino: [{ suena: 'toque' }] },
        ],
        quitar_vaso: [{ si: 'hoy_van > 0', haz: [{ pon: 'dias', fila: 'posicion(dias, dia == hoy())', campo: 'vasos', valor: 'hoy_van - 1' }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'hoy_van', max: 'meta', texto: '{hoy_van} de {meta} vasos' },
      pantalla: [
        { tipo: 'boton', texto: 'Me he bebido uno', haz: 'beber_vaso', estilo: 'grande' },
        { tipo: 'fila', piezas: [
          { tipo: 'boton', texto: 'Quitar uno', haz: 'quitar_vaso', estilo: 'suave', activo: 'hoy_van > 0' },
          { tipo: 'boton', texto: 'Avísame en 1 h', haz: [{ avisa: 'Un vaso de agua', minutos: '60' }], estilo: 'suave' },
        ] },
        { tipo: 'cifra', etiqueta: 'Hoy llevas', valor: "num(hoy_van * ml / 1000) + ' l'" },
        semana('dias', 'vasos'),
        { tipo: 'contador', dato: 'meta', etiqueta: 'Vasos al día', min: '1', max: '30' },
        { tipo: 'contador', dato: 'ml', etiqueta: 'Mililitros por vaso', min: '100', max: '1000', paso: 50 },
      ],
      como_se_usa: 'Toca el botón cada vez que bebas, o dime «otro vaso».',
    },
    pruebas: [
      { con: { meta: 2, ml: 500 }, lee: ['0 de 2 vasos', '0 l'], pasos: [{ pulsa: 'Me he bebido uno' }, { lee: ['1 de 2 vasos', '0,5 l'] }, { accion: 'beber_vaso' }, { lee: ['2 de 2', '1 l', { efecto: 'celebra' }] }, { pulsa: 'Me he bebido uno' }, { lee: ['3 de 2'] }, { pulsa: 'Quitar uno' }, { lee: ['2 de 2'] }] },
    ],
  },
  {
    id: 'pastillas_del_dia',
    pide: [
      'Recuérdame tomar las pastillas', 'No me acuerdo de si me he tomado la medicación', 'Pastillero con las horas de cada una', 'Apunta que ya me he tomado la de la tensión',
      'Control de la medicación de mi madre', 'Tengo que tomar el antibiótico cada ocho horas', 'Lista de medicinas de la mañana y la noche',
    ],
    para: 'Tachar las tomas de medicinas de cada día a sus horas. Las horas y cantidades las pone la persona como le hayan recetado.',
    ajusta: { tomas: 'una fila por toma, como se la han recetado: [{"medicina":"Antibiótico","a_las":"08:00","nota":"con comida"}]; cada 8 horas son tres filas' },
    invento: {
      nombre: 'Mis pastillas', icono: '💊', resumen: 'Las tomas de hoy, para saber cuáles llevas',
      datos: { tomas: [], hechas: [] },
      calculos: { de_hoy: 'filtra(hechas, dia == hoy())', van: 'cuenta(tomas, alguna(de_hoy, cual == fuera.medicina y toca_a == fuera.a_las))', total: 'cuenta(tomas)' },
      acciones: {
        marcar_toma: [{ si: 'alguna(de_hoy, cual == fuera.medicina y toca_a == fuera.a_las)', haz: [{ quita: 'hechas', donde: 'dia == hoy() y cual == fuera.medicina y toca_a == fuera.a_las' }], sino: [
          { anade: 'hechas', fila: { dia: 'hoy()', cual: 'medicina', toca_a: 'a_las', tomada: 'hora()' } }, { suena: 'bien' },
        ] }],
        avisarme_hoy: [{ cada: 'filtra(tomas, a_las > hora())', haz: [{ avisa: 'Toca: {medicina}', minutos: 'minutos_entre(hora(), a_las)' }] }, { di: 'Te aviso de las que quedan hoy.' }],
      },
      cuerpo: { forma: 'medidor', valor: 'van', max: 'total', texto: "{total > 0 ? van + ' de ' + total + ' tomadas' : 'Ninguna toma puesta'}" },
      pantalla: [
        { tipo: 'lista', de: 'ordena(tomas, a_las)', texto: '{a_las}  {medicina}', detalle: '{nota}',
          derecha: "{alguna(de_hoy, cual == fuera.medicina y toca_a == fuera.a_las) ? '✓ ' + busca(de_hoy, cual == fuera.medicina y toca_a == fuera.a_las).tomada : 'Sin tomar'}",
          tono: "alguna(de_hoy, cual == fuera.medicina y toca_a == fuera.a_las) ? 'verde' : 'normal'", toca: 'marcar_toma', quitar: true, vacia: 'Añade la primera, como te la han recetado' },
        { tipo: 'texto', texto: 'Toca cada una cuando te la tomes.', estilo: 'nota', si: 'total > 0' },
        { tipo: 'boton', texto: 'Avísame de las de hoy', haz: 'avisarme_hoy', si: 'alguna(tomas, a_las > hora())' },
        { tipo: 'formulario', campos: [{ id: 'medicina', etiqueta: 'Medicina' }, { id: 'a_las', etiqueta: 'A las', tipo: 'hora', inicial: "'09:00'" }, { id: 'nota', etiqueta: 'Nota', pista: 'Con comida, en ayunas…' }], boton: 'Añadir toma', en: 'tomas' },
      ],
      como_se_usa: 'Dime qué tomas y a qué hora. Luego toca cada una al tomarla.',
    },
    pruebas: [
      { con: { tomas: [{ medicina: 'Jarabe', a_las: '21:00', nota: '' }, { medicina: 'Hierro', a_las: '08:00', nota: 'en ayunas' }] }, lee: ['0 de 2 tomadas', '1. 08:00 Hierro', '2. 21:00 Jarabe'],
        pasos: [{ toca: 'Hierro' }, { lee: ['1 de 2 tomadas', '✓ 12:00'] }, { pulsa: 'Avísame de las de hoy' }, { lee: [{ efecto: 'avisa' }] }, { toca: 'Hierro' }, { lee: ['0 de 2'] }] },
      { con: {}, lee: ['Ninguna toma puesta'], pasos: [{ envia: 'Añadir toma', valores: { medicina: 'Vitamina D' } }, { lee: ['0 de 1', '09:00 Vitamina D'] }, { quita: 'Vitamina' }, { lee: ['Añade la primera'] }] },
    ],
  },
  {
    id: 'habitos_con_racha',
    pide: [
      'Quiero crear un hábito', 'Seguimiento de hábitos con racha', 'Leer, meditar y andar todos los días', 'Cuántos días seguidos llevo haciendo ejercicio', 'Tachar cada día lo que me he propuesto',
      'Ayúdame a ser constante', 'Propósitos de año nuevo día a día',
    ],
    para: 'Marcar cada día los hábitos y ver cuántos días seguidos se llevan. Para dejar de hacer algo hay otra.',
    ajusta: { habitos: 'los hábitos: [{"nombre":"Leer"},{"nombre":"Andar"}]; racha, si dice que ya lleva días seguidos hasta ayer: {"nombre":"Leer","racha":5,"ultimo":"$hoy-1"}' },
    invento: {
      nombre: 'Mis hábitos', icono: '🔥', resumen: 'Marca lo de cada día y mira tu racha',
      datos: { habitos: [] },
      acciones: {
        marcar_hoy: [{ si: 'ultimo == hoy()', haz: [
          { pon: 'habitos', fila: 'fila', campo: 'racha', valor: 'racha - 1' },
          { pon: 'habitos', fila: 'fila', campo: 'ultimo', valor: "racha > 0 ? suma_dias(hoy(), -1) : ''" },
        ], sino: [
          { pon: 'habitos', fila: 'fila', campo: 'racha', valor: 'ultimo == suma_dias(hoy(), -1) ? racha + 1 : 1' },
          { pon: 'habitos', fila: 'fila', campo: 'ultimo', valor: 'hoy()' },
          { si: 'resto(racha, 7) == 0', haz: [{ celebra: true }, { di: '¡{racha} días seguidos con {minusculas(nombre)}!' }], sino: [{ suena: 'bien' }] },
        ] }],
      },
      cuerpo: { forma: 'montones', de: 'habitos', valor: 'ultimo >= suma_dias(hoy(), -1) ? racha : 0', etiqueta: '{nombre}', texto: '{ultimo >= suma_dias(hoy(), -1) ? racha : 0}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(habitos) == 0 ? 'Añade tu primer hábito' : todas(habitos, ultimo == hoy()) ? '¡Hoy está todo hecho!' : 'Hoy te falta' + (cuenta(habitos, ultimo != hoy()) == 1 ? ' uno' : 'n ' + cuenta(habitos, ultimo != hoy()))}" },
        { tipo: 'lista', de: 'habitos', texto: '{nombre}', detalle: "{ultimo >= suma_dias(hoy(), -1) y racha > 0 ? racha + (racha == 1 ? ' día seguido' : ' días seguidos') : 'Empieza hoy'}", derecha: "{ultimo == hoy() ? '✓ Hecho' : 'Marcar'}", tono: "ultimo == hoy() ? 'verde' : 'normal'", toca: 'marcar_hoy', quitar: true, vacia: 'Leer, andar, estirar…' },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Hábito nuevo' }], boton: 'Añadir', al_enviar: [{ anade: 'habitos', fila: { nombre: 'nombre', racha: '0', ultimo: "''" } }] },
      ],
      como_se_usa: 'Dime tus hábitos y toca cada uno cuando lo hagas.',
    },
    pruebas: [
      { con: { habitos: [{ nombre: 'Leer', racha: 6, ultimo: '$hoy-1' }, { nombre: 'Andar', racha: 4, ultimo: '$hoy-3' }] }, lee: ['Leer 6', 'Andar 0', 'Hoy te faltan 2'],
        pasos: [{ toca: 'Leer' }, { lee: ['Leer 7', '7 días seguidos', 'Hoy te falta uno', { efecto: 'celebra' }] }, { toca: 'Leer' }, { lee: ['Leer 6'] }, { toca: 'Andar' }, { lee: ['Andar 1', '1 día seguido'] }, { toca: 'Andar' }, { lee: ['Andar 0'] }] },
      { con: { habitos: ['Meditar'] }, lee: ['Meditar 0', 'Empieza hoy'], pasos: [{ envia: 'Añadir', valores: { nombre: 'Correr' } }, { toca: 'Correr' }, { toca: 'Meditar' }, { lee: ['todo hecho'] }] },
    ],
  },
  {
    id: 'dias_sin',
    pide: [
      'Cuántos días llevo sin beber alcohol', 'Quiero dejar el azúcar', 'Contador de días sin comerme las uñas', 'Días sin redes sociales', 'Llevo desde el lunes sin refrescos',
      'Dejar un mal hábito y contar los días', 'Enero sin alcohol',
    ],
    para: 'Contar los días sin hacer algo que se quiere dejar: alcohol, azúcar, uñas, móvil. Para el tabaco hay una propia con el ahorro.',
    ajusta: { cosas: 'qué se deja y desde cuándo: [{"nombre":"Alcohol","desde":"$hoy-3"}]' },
    invento: {
      nombre: 'Días sin…', icono: '🌱', resumen: 'Los días que llevas sin aquello que quieres dejar',
      datos: { cosas: [] },
      acciones: { empezar_de_nuevo: [{ pon: 'cosas', fila: 'fila', campo: 'mejor', valor: 'max(mejor, dias_entre(desde, hoy()))' }, { pon: 'cosas', fila: 'fila', campo: 'desde', valor: 'hoy()' }, { di: 'No pasa nada. Hoy empieza otra vez.' }] },
      cuerpo: { forma: 'montones', de: 'cosas', valor: 'dias_entre(desde, hoy())', etiqueta: '{nombre}', texto: '{max(0, dias_entre(desde, hoy()))}' },
      pantalla: [
        { tipo: 'repite', de: 'cosas', vacia: 'Pon qué quieres dejar y desde cuándo', piezas: [
          { tipo: 'texto', texto: 'Sin {minusculas(nombre)}', estilo: 'titulo' },
          { tipo: 'texto', texto: "Desde el {fecha(desde)}{mejor > 0 ? '. Tu mejor marca: ' + mejor + (mejor == 1 ? ' día' : ' días') : ''}", estilo: 'nota' },
          { tipo: 'fila', piezas: [{ tipo: 'boton', texto: 'Empiezo otra vez', haz: 'empezar_de_nuevo', estilo: 'suave' }, { tipo: 'boton', texto: 'Quitar', haz: [{ quita: 'cosas', fila: 'fila' }], estilo: 'suave' }] },
        ] },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Días sin…' }, { id: 'desde', etiqueta: 'Desde', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { nombre: 'nombre', desde: 'desde', mejor: '0' } }] },
      ],
      como_se_usa: 'Dime qué quieres dejar y desde cuándo, y voy contando los días.',
    },
    pruebas: [
      { con: { cosas: [{ nombre: 'Alcohol', desde: '$hoy-12' }] }, lee: ['Alcohol 12', 'Sin alcohol'], pasos: [{ pulsa: 'Empiezo otra vez' }, { lee: ['Alcohol 0', 'mejor marca: 12 días'] }, { envia: 'Añadir', valores: { nombre: 'Azúcar' } }, { lee: ['Azúcar 0', 'Sin azúcar'] }, { pulsa: 'Quitar' }, { lee: [{ no: 'alcohol' }] }] },
    ],
  },
  {
    id: 'dejar_de_fumar',
    pide: [
      'Quiero dejar de fumar', 'Cuánto llevo ahorrado sin fumar', 'Lo dejé el día uno, cuántos cigarros no me he fumado', 'Ayúdame, tengo ganas de un cigarro', 'Días sin tabaco',
      'Fumaba un paquete al día y lo he dejado', 'Motívame para no volver al tabaco',
    ],
    para: 'Días sin fumar, dinero ahorrado y cigarros no fumados, con una ayuda para las ganas.',
    ajusta: { desde: 'el día que lo dejó', al_dia: 'cigarros que fumaba al día', precio: 'euros del paquete' },
    invento: {
      nombre: 'Sin tabaco', icono: '🚭', resumen: 'Los días, el dinero y los cigarros que te has ahorrado',
      datos: {
        desde: '$hoy', al_dia: 20, precio: 5.5,
        mejoras: [[1, 'El monóxido de carbono de la sangre vuelve a lo normal'], [3, 'Se nota que respiras mejor; las ganas empiezan a bajar'], [14, 'Mejora la circulación'], [30, 'Menos tos y menos fatiga'], [90, 'Los pulmones funcionan mejor'], [365, 'El riesgo de infarto por el tabaco baja a la mitad']].map(([a_los, que]) => ({ a_los, que })),
      },
      calculos: { dias: 'max(0, dias_entre(desde, hoy()))' },
      cronos: { ganas: { segundos: '300', al_terminar: [{ celebra: true }, { di: 'Cinco minutos. Las ganas pasan, y tú has podido.' }] } },
      acciones: { tengo_ganas: [{ crono: 'ganas', orden: 'reinicia' }, { crono: 'ganas', orden: 'empieza' }, { di: 'Aguanta cinco minutos conmigo. Bebe agua, muévete un poco y respira hondo.' }], he_fumado: [{ pon: 'desde', valor: 'hoy()' }, { di: 'Un tropiezo no borra lo que has hecho. Seguimos desde hoy.' }] },
      cuerpo: { forma: 'texto', texto: "{dias} {dias == 1 ? 'día' : 'días'}" },
      pantalla: [
        { tipo: 'fila', piezas: [{ tipo: 'cifra', etiqueta: 'Ahorrado', valor: 'euros(dias * al_dia / 20 * precio)', tono: 'luz' }, { tipo: 'cifra', etiqueta: 'Cigarros menos', valor: 'dias * al_dia' }] },
        { tipo: 'boton', texto: 'Tengo ganas de fumar', haz: 'tengo_ganas', estilo: 'principal', si: 'no en_marcha(ganas)' },
        { tipo: 'crono', crono: 'ganas', etiqueta: 'Aguanta un poco: suele pasarse', botones: false, si: 'en_marcha(ganas)' },
        { tipo: 'lista', de: 'mejoras', texto: '{que}', detalle: "{a_los == 1 ? 'Al día' : a_los == 365 ? 'Al año' : 'A los ' + a_los + ' días'}", derecha: "{dias >= a_los ? '✓' : ''}", tono: "dias >= a_los ? 'verde' : 'suave'" },
        { tipo: 'campo', dato: 'desde', formato: 'fecha', etiqueta: 'Lo dejé el' },
        { tipo: 'contador', dato: 'al_dia', etiqueta: 'Fumaba al día', min: '1', max: '80' },
        { tipo: 'contador', dato: 'precio', etiqueta: 'Precio del paquete', min: '1', max: '20', paso: 0.1 },
        { tipo: 'boton', texto: 'He fumado: empezar desde hoy', haz: 'he_fumado', estilo: 'suave', activo: 'dias > 0' },
        { tipo: 'texto', texto: 'Tu centro de salud ayuda a dejarlo, y con ayuda es más fácil.', estilo: 'nota' },
      ],
      como_se_usa: 'Dime qué día lo dejaste y cuánto fumabas. Si te entran ganas, toca el botón.',
    },
    pruebas: [
      { con: { desde: '$hoy-10', al_dia: 10, precio: 6 }, lee: ['10 días', '30 €', '100'], pasos: [{ pulsa: 'Tengo ganas de fumar' }, { lee: ['05:00'] }, { espera: 300 }, { lee: [{ efecto: 'celebra' }] }, { pulsa: 'He fumado: empezar desde hoy' }, { lee: ['0 días', '0 €'] }] },
    ],
  },
  {
    id: 'pasos_diarios',
    pide: [
      'Apuntar los pasos que hago al día', 'Hoy he andado siete mil pasos', 'Llegar a diez mil pasos', 'Cuántos pasos llevo esta semana', 'Reto de caminar más', 'Media de pasos diarios',
    ],
    para: 'Apuntar a mano los pasos de cada día y ver la semana. No los cuenta sola.',
    ajusta: { meta: 'pasos al día', apuntes: 'los que ya diga: [{"dia":"$hoy","pasos":7000}]' },
    invento: {
      nombre: 'Mis pasos', icono: '👟', resumen: 'Los pasos de hoy y de la semana',
      datos: { meta: 8000, apuntes: [] },
      calculos: {
        hoy_van: 'suma(filtra(apuntes, dia == hoy()), pasos)', ultimos: 'filtra(apuntes, dia > suma_dias(hoy(), -7) y dia <= hoy())',
        media_semana: 'cuenta(unicos(ultimos.dia)) > 0 ? suma(ultimos, pasos) / cuenta(unicos(ultimos.dia)) : 0',
      },
      acciones: { apuntar: [{ anade: 'apuntes', fila: { dia: 'cuando', pasos: 'cuantos' } }, { si: 'cuando == hoy() y hoy_van >= meta y hoy_van - cuantos < meta', haz: [{ celebra: true }, { di: '¡Meta de pasos cumplida!' }] }] },
      cuerpo: { forma: 'medidor', valor: 'hoy_van', max: 'meta', texto: '{num(hoy_van)} de {num(meta)} pasos' },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'cuantos', etiqueta: 'Pasos', tipo: 'numero' }, { id: 'cuando', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Sumar', al_enviar: 'apuntar' },
        semana('apuntes', 'pasos'),
        { tipo: 'cifra', etiqueta: 'Media de esta semana', valor: 'num(redondea(media_semana))', detalle: 'de los días apuntados', si: 'media_semana > 0' },
        { tipo: 'contador', dato: 'meta', etiqueta: 'Meta al día', min: '1000', max: '50000', paso: 500 },
        { tipo: 'lista', de: 'invierte(ordena(apuntes, dia))', texto: '{num(pasos)} pasos', derecha: '{fecha(dia)}', quitar: true, vacia: 'Mira en el móvil o el reloj cuántos llevas' },
      ],
      como_se_usa: 'Dime cuántos pasos llevas, mirándolo en el móvil o en el reloj.',
    },
    pruebas: [
      { con: { meta: 10000, apuntes: [{ dia: '$hoy-1', pasos: 9000 }] }, lee: ['0 de 10.000 pasos', '9000'], pasos: [{ envia: 'Sumar', valores: { cuantos: 7000 } }, { lee: ['7000 de 10.000', '8000'] }, { envia: 'Sumar', valores: { cuantos: 3500 } }, { lee: ['10.500 de 10.000', '9750', { efecto: 'celebra' }] }] },
    ],
  },
  {
    id: 'calorias_apuntadas',
    pide: [
      'Apunta las calorías que como', 'Cuántas calorías llevo hoy', 'Contador de calorías con un tope de 1800', 'He comido una manzana y un yogur', 'Controlar la comida para no pasarme de calorías',
      'Diario de comidas con kcal', 'Cuántas calorías tiene un café con leche',
    ],
    para: 'Apuntar lo que se come con sus calorías aproximadas y ver las del día. No propone dietas.',
    ajusta: { referencia: 'calorías al día que se ha marcado la persona o su dietista', comido: 'lo que ya diga: [{"que":"Manzana","kcal":80,"dia":"$hoy"}]' },
    invento: {
      nombre: 'Calorías de hoy', icono: '🍎', resumen: 'Lo que has comido hoy y sus calorías',
      datos: {
        referencia: 2000, comido: [],
        frecuentes: [['Café con leche', 60], ['Tostada con aceite', 220], ['Fruta', 80], ['Yogur', 75], ['Huevo', 80], ['Pan, una rebanada', 80], ['Plato de pasta', 450], ['Legumbres', 400], ['Carne o pescado', 250], ['Ensalada', 150], ['Refresco', 140], ['Caña', 90]].map(([nombre, aprox]) => ({ nombre, aprox })),
      },
      calculos: { de_hoy: 'filtra(comido, dia == hoy())', van: 'suma(de_hoy, kcal)' },
      cuerpo: { forma: 'medidor', valor: 'van', max: 'referencia', texto: '{num(van)} de {num(referencia)} kcal' },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Hoy', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué has comido' }, { id: 'kcal', etiqueta: 'Kcal', tipo: 'numero' }], boton: 'Apuntar', al_enviar: [{ anade: 'comido', fila: { que: 'que', kcal: 'kcal', dia: 'hoy()' } }] },
            { tipo: 'lista', de: 'invierte(de_hoy)', texto: '{que}', derecha: '{num(kcal)} kcal', quitar: true, vacia: 'Hoy todavía no has apuntado nada' },
          ] },
          { titulo: 'De siempre', piezas: [
            { tipo: 'rejilla', de: 'frecuentes', columnas: '3', texto: '{nombre} {aprox}', toca: [{ anade: 'comido', fila: { que: 'nombre', kcal: 'aprox', dia: 'hoy()' } }, { suena: 'toque' }] },
            { tipo: 'texto', texto: 'Tócalo y se apunta. Son calorías aproximadas de una ración normal.', estilo: 'nota' },
          ] },
          { titulo: 'Semana', piezas: [semana('comido', 'kcal'), { tipo: 'contador', dato: 'referencia', etiqueta: 'Referencia al día', min: '1200', max: '6000', paso: 50 }, { tipo: 'texto', texto: 'La cifra que te conviene, mejor con tu médico o dietista.', estilo: 'nota' }] },
        ] },
      ],
      como_se_usa: 'Dime lo que comes y sus calorías, o toca uno de los de siempre.',
    },
    pruebas: [
      { con: { referencia: 1800 }, lee: ['0 de 1800 kcal'], pasos: [{ envia: 'Apuntar', valores: { que: 'Bocadillo', kcal: 420 } }, { casilla: 2 }, { lee: ['500 de 1800', 'Bocadillo', 'Fruta'] }, { quita: 'Bocadillo' }, { lee: ['80 de 1800'] }] },
      { con: { comido: [{ que: 'Tarta', kcal: 400, dia: '$hoy-1' }] }, lee: ['0 de 2000', { no: 'Tarta' }], pasos: [{ casilla: 0 }, { lee: ['60 de 2000'] }] },
    ],
  },
  // ---------- medidas ----------
  {
    id: 'tension_arterial',
    pide: [
      'Apuntar la tensión', 'Me ha dado 13 y 8', 'Registro de la tensión arterial para el médico', 'Llevar el control de la presión', 'La tensión de mi padre mañana y noche', 'Media de la tensión de esta semana',
      'Apunta 128 82 y 70 pulsaciones',
    ],
    para: 'Apuntar la tensión y el pulso, ver la media y copiarlo para el médico. No dice si está bien o mal.',
    ajusta: { medidas: 'las que ya diga: [{"alta":128,"baja":82,"pulso":70,"dia":"$hoy","a_las":"09:00"}]; «13 y 8» son 130 y 80' },
    invento: {
      nombre: 'Mi tensión', icono: '🩺', resumen: 'Tus medidas, la media y todo listo para el médico',
      datos: { medidas: [] },
      calculos: { orden: "ordena(medidas, dia + ' ' + a_las)", semana: 'filtra(medidas, dia > suma_dias(hoy(), -7))', hay: 'cuenta(medidas) > 0' },
      acciones: { copiar_para_el_medico: [{ copia: "Tensión arterial\n{junta(mapa(orden, fecha(dia) + ' ' + a_las + ': ' + alta + '/' + baja + (pulso > 0 ? ', pulso ' + pulso : '')), '\n')}" }] },
      cuerpo: { forma: 'texto', texto: "{hay ? orden[-1].alta + '/' + orden[-1].baja : 'Tensión'}" },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'alta', etiqueta: 'Alta', tipo: 'numero', pista: '120' }, { id: 'baja', etiqueta: 'Baja', tipo: 'numero', pista: '80' }, { id: 'pulso', etiqueta: 'Pulso', tipo: 'numero', obligatorio: false }], boton: 'Apuntar', al_enviar: [{ anade: 'medidas', fila: { alta: 'alta < 30 ? alta * 10 : alta', baja: 'baja < 30 ? baja * 10 : baja', pulso: 'pulso', dia: 'hoy()', a_las: 'hora()' } }, { suena: 'bien' }] },
        { tipo: 'cifra', etiqueta: 'Media de los últimos 7 días', valor: "redondea(media(semana, alta)) + '/' + redondea(media(semana, baja))", detalle: "{cuenta(semana)} {cuenta(semana) == 1 ? 'medida' : 'medidas'}", si: 'cuenta(semana) > 0' },
        { tipo: 'grafico', forma: 'linea', de: 'ultimos(orden, 14)', etiqueta: '{dia_mes(dia)}', valor: 'alta', si: 'cuenta(medidas) > 1' },
        { tipo: 'lista', de: 'invierte(orden)', texto: '{alta}/{baja}', detalle: '{fecha(dia)}, {a_las}', derecha: "{pulso > 0 ? pulso + ' ppm' : ''}", quitar: true, vacia: 'Siéntate cinco minutos antes de medirte' },
        { tipo: 'boton', texto: 'Copiar para el médico', haz: 'copiar_para_el_medico', estilo: 'suave', si: 'hay' },
      ],
      como_se_usa: 'Dime las cifras, como «128 82 y 70 de pulso». Qué significan, mejor con tu médico.',
    },
    pruebas: [
      { con: { medidas: [{ alta: 130, baja: 80, pulso: 70, dia: '$hoy-1', a_las: '09:00' }, { alta: 150, baja: 95, pulso: 0, dia: '$hoy-20', a_las: '09:00' }] }, lee: ['130/80', '1 medida', '70 ppm'],
        pasos: [{ envia: 'Apuntar', valores: { alta: 12, baja: 7 } }, { lee: ['120/70', '125/75', '2 medidas'] }, { pulsa: 'Copiar para el médico' }, { lee: [{ efecto: 'copia' }] }] },
      { con: {}, lee: ['Tensión'], pasos: [{ envia: 'Apuntar', valores: { alta: 128, baja: 82, pulso: 66 } }, { lee: ['128/82', '66 ppm'] }, { quita: '128/82' }, { lee: ['Tensión'] }] },
    ],
  },
  {
    id: 'mi_peso',
    pide: [
      'Quiero llevar el control de mi peso', 'Hoy peso 72 kilos', 'Gráfica del peso', 'Cuánto he adelgazado desde enero', 'Apunta el peso cada semana', 'Me falta poco para llegar a los 68', 'Seguimiento para ganar peso',
    ],
    para: 'Apuntar el peso, verlo en una gráfica y lo que falta hasta la meta que se ponga la persona.',
    ajusta: { meta: 'kilos a los que quiere llegar; 0 si no hay meta', pesos: 'los que ya diga: [{"kilos":72.4,"dia":"$hoy"}]' },
    invento: {
      nombre: 'Mi peso', icono: '⚖️', resumen: 'Cómo va tu peso con los días',
      datos: { meta: 0, pesos: [] },
      calculos: { orden: 'ordena(pesos, dia)', hay: 'cuenta(pesos) > 0', ahora_peso: 'hay ? orden[-1].kilos : 0', cambio: 'hay ? ahora_peso - orden[0].kilos : 0' },
      cuerpo: { forma: 'texto', texto: "{hay ? num(ahora_peso) + ' kg' : 'Peso'}" },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'kilos', etiqueta: 'Kilos', tipo: 'numero' }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Apuntar', en: 'pesos' },
        { tipo: 'fila', si: 'hay', piezas: [
          { tipo: 'cifra', etiqueta: 'Desde el {fecha(orden[0].dia)}', valor: "(cambio > 0 ? '+' : '') + num(cambio) + ' kg'" },
          { tipo: 'cifra', etiqueta: 'Hasta tu meta', valor: "ahora_peso == meta ? '¡Llegaste!' : num(abs(ahora_peso - meta)) + ' kg'", tono: 'luz', si: 'meta > 0' },
        ] },
        { tipo: 'grafico', forma: 'linea', de: 'ultimos(orden, 20)', etiqueta: '{dia_mes(dia)}/{mes(dia)}', valor: 'kilos', si: 'cuenta(pesos) > 1' },
        { tipo: 'contador', dato: 'meta', etiqueta: "{meta > 0 ? 'Mi meta (kg)' : 'Mi meta (0, sin meta)'}", min: '0', max: '250', paso: 0.5 },
        { tipo: 'lista', de: 'invierte(orden)', texto: '{num(kilos)} kg', derecha: '{fecha(dia)}', quitar: true, vacia: 'Mejor siempre a la misma hora' },
      ],
      como_se_usa: 'Dime cuánto pesas y lo voy apuntando.',
    },
    pruebas: [
      { con: { meta: 68, pesos: [{ kilos: 74, dia: '$hoy-30' }, { kilos: 72.4, dia: '$hoy-7' }] }, lee: ['72,4 kg', '-1,6 kg', '4,4 kg'], pasos: [{ envia: 'Apuntar', valores: { kilos: 68 } }, { lee: ['68 kg', '-6 kg', '¡Llegaste!'] }] },
      { con: {}, lee: ['(cuerpo: texto Peso)'], pasos: [{ envia: 'Apuntar', valores: { kilos: '70,5' } }, { lee: ['70,5 kg', '0 kg', { no: 'Hasta tu meta' }] }] },
    ],
  },
  {
    id: 'imc_calculadora',
    pide: [
      'Calcula mi índice de masa corporal', 'Mido 1,75 y peso 80, qué IMC tengo', 'IMC', 'Estoy en mi peso según mi altura', 'Qué peso va con mi altura', 'Masa corporal midiendo 160',
    ],
    para: 'El índice de masa corporal de un adulto con su altura y peso, y la franja de la OMS. Es orientativo, no un diagnóstico.',
    ajusta: { altura: 'centímetros', peso: 'kilos' },
    invento: {
      nombre: 'Índice de masa corporal', icono: '📏', resumen: 'Tu IMC y la franja que usa la OMS',
      datos: { altura: 170, peso: 70 },
      calculos: { metros2: '(altura / 100) ^ 2', imc: 'redondea(peso / metros2, 1)', franja: "imc < 18.5 ? 'Por debajo de 18,5' : imc < 25 ? 'Entre 18,5 y 25' : imc < 30 ? 'Entre 25 y 30' : 'Por encima de 30'" },
      cuerpo: { forma: 'texto', texto: '{num(imc, 1)}' },
      pantalla: [
        { tipo: 'contador', dato: 'altura', etiqueta: 'Altura (cm)', min: '120', max: '230' },
        { tipo: 'contador', dato: 'peso', etiqueta: 'Peso (kg)', min: '30', max: '300', paso: 0.5 },
        { tipo: 'tabla', de: "['Por debajo de 18,5', 'Entre 18,5 y 25', 'Entre 25 y 30', 'Por encima de 30']", columnas: [{ titulo: 'IMC', texto: "{fila == franja ? '▶ ' : ''}{fila}" }, { titulo: 'La OMS lo llama', texto: "{['Peso bajo', 'Peso normal', 'Sobrepeso', 'Obesidad'][indice]}" }] },
        { tipo: 'cifra', etiqueta: 'Entre 18,5 y 25, con tu altura', valor: "num(redondea(18.5 * metros2)) + ' a ' + num(redondea(24.9 * metros2)) + ' kg'" },
        { tipo: 'texto', texto: 'Solo para adultos y orientativo: no distingue músculo de grasa. Para saber cómo estás, tu médico.', estilo: 'nota' },
      ],
      como_se_usa: 'Dime cuánto mides y cuánto pesas.',
    },
    pruebas: [
      // 80 / 1,75² = 26,12; 18,5 × 3,0625 = 56,7; 24,9 × 3,0625 = 76,3
      { con: { altura: 175, peso: 80 }, lee: ['26,1', '▶ Entre 25 y 30', '57 a 76 kg'], pasos: [{ pon: 'Peso (kg)', valor: 70 }, { lee: ['22,9', '▶ Entre 18,5 y 25'] }, { pon: 'Peso (kg)', valor: 50 }, { lee: ['16,3', '▶ Por debajo'] }] },
    ],
  },
  {
    id: 'fiebre_registro',
    pide: [
      'El niño tiene fiebre, apunta la temperatura', 'Tiene 38 y medio', 'Registro de la fiebre', 'A qué hora le di el último antitérmico', 'Controlar la temperatura cada cuatro horas', 'Llevo dos días con fiebre',
    ],
    para: 'Apuntar la temperatura y lo que se ha tomado, con las horas que han pasado. No dice qué dar ni cuánto.',
    ajusta: { medidas: 'las que ya diga: [{"grados":38.5,"toma":"Paracetamol","dia":"$hoy","a_las":"10:00"}]; toma "" si nada', avisar_en: 'horas para volver a mirar' },
    invento: {
      nombre: 'Control de la fiebre', icono: '🤒', resumen: 'La temperatura, lo que ha tomado y a qué hora',
      datos: { medidas: [], avisar_en: 4 },
      calculos: {
        orden: "ordena(medidas, dia + ' ' + a_las)", hay: 'cuenta(medidas) > 0', con_toma: "filtra(orden, toma != '')",
        hace: "cuenta(con_toma) > 0 ? dias_entre(con_toma[-1].dia, hoy()) * 1440 + (minutos_entre('00:00', hora()) - minutos_entre('00:00', con_toma[-1].a_las)) : 0",
      },
      cuerpo: { forma: 'texto', texto: "{hay ? num(orden[-1].grados, 1) + 'º' : 'Fiebre'}" },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'grados', etiqueta: 'Temperatura', tipo: 'numero', pista: '37,5' }, { id: 'toma', etiqueta: 'Ha tomado', pista: 'Nada, o qué' }], boton: 'Apuntar ahora', al_enviar: [{ anade: 'medidas', fila: { grados: 'grados', toma: 'toma', dia: 'hoy()', a_las: 'hora()' } }, { suena: 'bien' }] },
        { tipo: 'cifra', etiqueta: 'Última toma: {con_toma[-1].toma}', valor: `'hace ' + ${horas('max(0, hace)')}`, detalle: '{fecha(con_toma[-1].dia)}, {con_toma[-1].a_las}', tono: 'luz', si: 'cuenta(con_toma) > 0' },
        { tipo: 'boton', texto: 'Avísame en {avisar_en} horas para mirarla', haz: [{ avisa: 'Toca mirar la temperatura', minutos: 'avisar_en * 60' }] },
        { tipo: 'grafico', forma: 'linea', de: 'ultimos(orden, 12)', etiqueta: '{a_las}', valor: 'grados', si: 'cuenta(medidas) > 1' },
        { tipo: 'lista', de: 'invierte(orden)', texto: '{num(grados, 1)}º', detalle: "{toma == '' ? '' : 'Tomó ' + minusculas(toma)}", derecha: '{fecha(dia)}, {a_las}', quitar: true, vacia: 'Apunta la primera temperatura' },
        { tipo: 'contador', dato: 'avisar_en', etiqueta: 'Avisar cada (horas)', min: '1', max: '12' },
        { tipo: 'texto', texto: 'Qué dar y cada cuánto, lo que diga el médico o el prospecto. Bebés de menos de 3 meses con fiebre, a urgencias. Si te preocupa, llama al 112.', estilo: 'nota' },
      ],
      como_se_usa: 'Dime la temperatura y si ha tomado algo, y guardo la hora.',
    },
    pruebas: [
      { con: { medidas: [{ grados: 38.5, toma: 'Apiretal', dia: '$hoy', a_las: '09:30' }] }, lee: ['38,5º', 'hace 2 h 30 min'], pasos: [{ envia: 'Apuntar ahora', valores: { grados: 37.4 } }, { lee: ['37,4º', 'Última toma: Apiretal', 'hace 2 h 30 min'] }, { pulsa: 'Avísame en 4 horas para mirarla' }, { lee: [{ efecto: 'avisa' }] }] },
      { con: { medidas: [{ grados: 39, toma: 'Jarabe', dia: '$hoy-1', a_las: '23:00' }] }, lee: ['hace 13 h'], pasos: [{ quita: '39,0' }, { lee: ['Fiebre', { no: 'hace' }] }] },
    ],
  },
  {
    id: 'glucosa_registro',
    pide: [
      'Apuntar el azúcar en sangre', 'Glucosa en ayunas 105', 'Diario de glucemias para el endocrino', 'Soy diabético y quiero anotar mis controles', 'Media de azúcar antes de comer', 'Registro de glucemia después de cenar',
    ],
    para: 'Apuntar la glucosa según el momento del día, con sus medias, para enseñárselo al médico. No calcula insulina.',
    ajusta: { controles: 'los que ya diga: [{"valor_mg":105,"momento":"Ayunas","dia":"$hoy","a_las":"08:00"}]; momento: Ayunas, Antes de comer, Después de comer o Al acostarse' },
    invento: {
      nombre: 'Mi glucosa', icono: '🩸', resumen: 'Tus controles y la media de cada momento del día',
      datos: { controles: [], momentos: ['Ayunas', 'Antes de comer', 'Después de comer', 'Al acostarse'] },
      calculos: { orden: "ordena(controles, dia + ' ' + a_las)", mes_pasado: 'filtra(controles, dia > suma_dias(hoy(), -30))' },
      acciones: { copiar_para_el_medico: [{ copia: "Glucosa (mg/dl)\n{junta(mapa(orden, fecha(dia) + ' ' + a_las + ' ' + minusculas(momento) + ': ' + valor_mg), '\n')}" }] },
      cuerpo: { forma: 'texto', texto: "{cuenta(orden) > 0 ? orden[-1].valor_mg : 'Azúcar'}" },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'valor_mg', etiqueta: 'mg/dl', tipo: 'numero' }, { id: 'momento', etiqueta: 'Cuándo', tipo: 'opciones', opciones: 'momentos', inicial: "hora() < '11:00' ? 'Ayunas' : hora() < '14:30' ? 'Antes de comer' : hora() < '22:30' ? 'Después de comer' : 'Al acostarse'" }], boton: 'Apuntar', al_enviar: [{ anade: 'controles', fila: { valor_mg: 'valor_mg', momento: 'momento', dia: 'hoy()', a_las: 'hora()' } }, { suena: 'bien' }] },
        { tipo: 'tabla', de: 'momentos', columnas: [{ titulo: 'Últimos 30 días', texto: '{fila}' }, { titulo: 'Media', texto: "{alguna(mes_pasado, momento == fuera) ? redondea(media(filtra(mes_pasado, momento == fuera), valor_mg)) : '·'}" }, { titulo: 'Veces', texto: '{cuenta(mes_pasado, momento == fuera)}' }] },
        { tipo: 'lista', de: 'invierte(orden)', texto: '{valor_mg} mg/dl', detalle: '{momento}', derecha: '{fecha(dia)}, {a_las}', quitar: true, vacia: 'Apunta tu primer control' },
        { tipo: 'boton', texto: 'Copiar para el médico', haz: 'copiar_para_el_medico', estilo: 'suave', si: 'cuenta(controles) > 0' },
      ],
      como_se_usa: 'Dime el valor y cuándo ha sido. Qué hacer con él, lo que te haya dicho tu médico.',
    },
    pruebas: [
      { con: { controles: [{ valor_mg: 100, momento: 'Ayunas', dia: '$hoy-1', a_las: '08:00' }, { valor_mg: 111, momento: 'Ayunas', dia: '$hoy', a_las: '08:00' }, { valor_mg: 300, momento: 'Ayunas', dia: '$hoy-40', a_las: '08:00' }] }, lee: ['111', 'Ayunas | 106 | 2', 'Al acostarse | · | 0'],
        pasos: [{ envia: 'Apuntar', valores: { valor_mg: 140, momento: 'Después de comer' } }, { lee: ['140 mg/dl', 'Después de comer | 140 | 1'] }, { pulsa: 'Copiar para el médico' }, { lee: [{ efecto: 'copia' }] }] },
    ],
  },
  // ---------- dormir y descansar ----------
  {
    id: 'diario_de_sueno',
    pide: [
      'Cuántas horas he dormido', 'Llevar la cuenta de lo que duermo', 'Me acosté a las doce y me he levantado a las siete', 'Diario de sueño', 'Duermo fatal, quiero apuntarlo', 'Media de horas de sueño de la semana',
    ],
    para: 'Apuntar a qué hora se acuesta y se levanta y ver las horas y la media. Para saber a qué hora acostarse hay otra.',
    ajusta: { meta: 'horas que quiere dormir', noches: 'las que ya diga: [{"dia":"$hoy","acostado":"00:00","en_pie":"07:00","que_tal":"Bien"}]; dia es el día en que se levanta' },
    invento: {
      nombre: 'Cómo he dormido', icono: '😴', resumen: 'Tus horas de sueño y la media de la semana',
      datos: { meta: 8, noches: [] },
      calculos: {
        orden: 'ordena(noches, dia)', semana: 'filtra(noches, dia > suma_dias(hoy(), -7))', hay: 'cuenta(noches) > 0',
        ultima: 'hay ? minutos_entre(orden[-1].acostado, orden[-1].en_pie) : 0', media_min: 'cuenta(semana) > 0 ? redondea(media(semana, minutos_entre(acostado, en_pie))) : 0',
      },
      cuerpo: { forma: 'medidor', valor: 'ultima / 60', max: 'meta', texto: `{hay ? ${horas('ultima')} + ' la última noche' : 'Sin apuntar todavía'}` },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'acostado', etiqueta: 'Me dormí a las', tipo: 'hora', inicial: "'23:30'" }, { id: 'en_pie', etiqueta: 'Me desperté a las', tipo: 'hora', inicial: "'07:00'" }, { id: 'que_tal', etiqueta: '¿Qué tal?', tipo: 'opciones', opciones: ['Mal', 'Regular', 'Bien'], inicial: "'Bien'" }], boton: 'Apuntar esta noche', al_enviar: [{ quita: 'noches', donde: 'dia == hoy()' }, { anade: 'noches', fila: { dia: 'hoy()', acostado: 'acostado', en_pie: 'en_pie', que_tal: 'que_tal' } }, { suena: 'bien' }] },
        { tipo: 'cifra', etiqueta: 'Media de la semana', valor: horas('media_min'), tono: 'luz', si: 'media_min > 0' },
        { tipo: 'grafico', forma: 'barras', de: 'ultimos(orden, 7)', etiqueta: '{trozo(dia_semana(dia), 0, 3)}', valor: 'redondea(minutos_entre(acostado, en_pie) / 60, 1)', tono: "que_tal == 'Mal' ? 'coral' : que_tal == 'Regular' ? 'amarillo' : 'ente'", si: 'cuenta(noches) > 1' },
        { tipo: 'contador', dato: 'meta', etiqueta: 'Quiero dormir (horas)', min: '4', max: '12', paso: 0.5 },
        { tipo: 'lista', de: 'invierte(orden)', texto: '{fecha(dia)}', detalle: '{acostado} a {en_pie} · {que_tal}', derecha: `{${horas('minutos_entre(acostado, en_pie)')}}`, quitar: true, vacia: 'Apúntalo al levantarte' },
      ],
      como_se_usa: 'Dime a qué hora te dormiste y a qué hora te has despertado.',
    },
    pruebas: [
      { con: { noches: [{ dia: '$hoy-1', acostado: '00:00', en_pie: '07:00', que_tal: 'Mal' }] }, lee: ['7 h la última noche', '7 h'], pasos: [{ envia: 'Apuntar esta noche', valores: { acostado: '23:15', en_pie: '07:45' } }, { lee: ['8 h 30 min la última noche', '7 h 45 min'] }, { envia: 'Apuntar esta noche', valores: { acostado: '01:00', en_pie: '06:00' } }, { lee: ['5 h la última noche', '6 h'] }] },
      { con: {}, lee: ['Sin apuntar todavía'], pasos: [{ envia: 'Apuntar esta noche' }, { lee: ['7 h 30 min'] }, { quita: '23:30' }, { lee: ['Sin apuntar todavía'] }] },
    ],
  },
  {
    id: 'hora_de_acostarse',
    pide: [
      'Me levanto a las siete, a qué hora me acuesto', 'A qué hora me tengo que dormir', 'Ciclos de sueño de 90 minutos', 'Si me duermo ahora, cuándo pongo el despertador', 'Quiero dormir ocho horas y madrugo', 'Calculadora de sueño',
    ],
    para: 'A qué hora acostarse para levantarse a una hora, o a qué hora poner el despertador. No apunta lo dormido.',
    ajusta: { modo: '"Me levanto" o "Me acuesto"', a_las: 'la hora, "07:00"', tardo: 'minutos que tarda en dormirse' },
    invento: {
      nombre: 'Hora de acostarse', icono: '🛏️', resumen: 'Cuándo acostarte para despertarte descansado',
      datos: { modo: 'Me levanto', a_las: '07:00', tardo: 15 },
      calculos: { signo: "modo == 'Me levanto' ? -1 : 1" },
      cuerpo: { forma: 'texto', texto: '{suma_minutos(a_las, signo * (5 * 90 + tardo))}' },
      pantalla: [
        { tipo: 'opciones', dato: 'modo', opciones: [{ texto: 'Me levanto a las', valor: 'Me levanto' }, { texto: 'Me acuesto a las', valor: 'Me acuesto' }] },
        { tipo: 'campo', dato: 'a_las', formato: 'hora' },
        { tipo: 'lista', de: '[6, 5, 4]', texto: "{modo == 'Me levanto' ? 'Acuéstate' : 'Despertador'} a las {suma_minutos(a_las, signo * (fila * 90 + tardo))}", detalle: "{num(fila * 1.5)} horas durmiendo{fila == 5 ? ', lo más normal' : fila == 4 ? ', solo si no hay otra' : ''}", tono: "fila == 5 ? 'luz' : 'normal'" },
        { tipo: 'contador', dato: 'tardo', etiqueta: 'Tardo en dormirme (min)', min: '0', max: '120', paso: 5 },
        { tipo: 'boton', texto: 'Avísame media hora antes', haz: [{ avisa: 'En media hora, a la cama', minutos: 'max(1, minutos_entre(hora(), suma_minutos(a_las, -(5 * 90 + tardo))) - 30)' }], estilo: 'suave', si: "modo == 'Me levanto'" },
        { tipo: 'texto', texto: 'Cuenta ciclos de hora y media, que es lo que duran más o menos. A un adulto le van bien entre 7 y 9 horas.', estilo: 'nota' },
      ],
      como_se_usa: 'Dime a qué hora te levantas y te digo cuándo acostarte.',
    },
    pruebas: [
      { con: { a_las: '07:00' }, lee: ['23:15', '21:45', '00:45'], pasos: [{ pon: 'Tardo en dormirme (min)', valor: 0 }, { lee: ['23:30', '22:00', '01:00'] }, { pulsa: 'Avísame media hora antes' }, { lee: [{ efecto: 'avisa' }] }] },
      { con: { modo: 'Me acuesto', a_las: '23:30', tardo: 30 }, lee: ['07:30', '09:00', '06:00', 'Despertador'], pasos: [{ pon: '', valor: 'Me levanto' }, { lee: ['15:30'] }] },
    ],
  },
  {
    id: 'respiracion_guiada',
    pide: [
      'Ayúdame a respirar, estoy nervioso', 'Ejercicio de respiración 4 7 8', 'Respiración cuadrada', 'Necesito calmarme un momento', 'Guíame para respirar despacio', 'Tengo ansiedad, algo para relajarme', 'Respirar antes de dormir',
    ],
    para: 'Guía la respiración por fases (coger, aguantar, soltar) durante unas vueltas. Para estar en silencio con un tiempo, la meditación.',
    ajusta: { tecnica: '"Calma" (4-6), "Cuadrada" (4-4-4-4) o "4-7-8"', vueltas: 'cuántas respiraciones' },
    invento: {
      nombre: 'Respira conmigo', icono: '🌬️', resumen: 'Te guío la respiración, fase a fase',
      datos: {
        tecnica: 'Calma', vueltas: 10, vuelta: 1, fase: 0, acabado: false, voz: false,
        tecnicas: [{ nombre: 'Calma', tiempos: [4, 0, 6, 0] }, { nombre: 'Cuadrada', tiempos: [4, 4, 4, 4] }, { nombre: '4-7-8', tiempos: [4, 7, 8, 0] }],
        fases: ['Coge aire', 'Aguanta', 'Suelta', 'Espera'],
      },
      calculos: { tiempos: 'busca(tecnicas, nombre == tecnica).tiempos' },
      cronos: { ritmo: { segundos: 'tiempos[fase]', al_terminar: 'cambia_fase' } },
      acciones: {
        empezar: [{ si: 'acabado', haz: 'de_cero' }, { crono: 'ritmo', orden: 'empieza' }, { si: 'voz', haz: [{ di: '{fases[fase]}' }] }],
        parar: [{ crono: 'ritmo', orden: 'para' }],
        de_cero: [{ crono: 'ritmo', orden: 'reinicia' }, { pon: 'fase', valor: '0' }, { pon: 'vuelta', valor: '1' }, { pon: 'acabado', valor: 'falso' }],
        cambia_fase: [
          { crono: 'ritmo', orden: 'reinicia' }, { pon: 'fase', valor: 'fase + 1' },
          { si: 'fase == 1 y tiempos[1] == 0', haz: [{ pon: 'fase', valor: '2' }] },
          { si: 'fase == 3 y tiempos[3] == 0', haz: [{ pon: 'fase', valor: '4' }] },
          { si: 'fase >= 4', haz: [{ pon: 'fase', valor: '0' }, { si: 'vuelta >= vueltas', haz: [{ pon: 'acabado', valor: 'verdadero' }, { suena: 'campana' }, { di: 'Muy bien. ¿Mejor?' }], sino: [{ pon: 'vuelta', valor: 'vuelta + 1' }] }] },
          { si: 'no acabado', haz: [{ vibra: true }, { si: 'voz', haz: [{ di: '{fases[fase]}' }], sino: [{ suena: 'toque' }] }, { crono: 'ritmo', orden: 'empieza' }] },
        ],
      },
      cuerpo: { forma: 'reloj', crono: 'ritmo' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{acabado ? 'Hecho' : fases[fase]}", tono: "fase == 0 ? 'azul' : fase == 2 ? 'verde' : 'luz'" },
        { tipo: 'crono', crono: 'ritmo', etiqueta: "{acabado ? 'Quédate así un momento' : 'Respiración ' + vuelta + ' de ' + vueltas}", botones: false },
        { tipo: 'fila', piezas: mandos('ritmo') },
        { tipo: 'opciones', dato: 'tecnica', opciones: 'tecnicas.nombre', al_cambiar: 'de_cero' },
        { tipo: 'contador', dato: 'vueltas', etiqueta: 'Respiraciones', min: '1', max: '60' },
        { tipo: 'interruptor', dato: 'voz', etiqueta: 'Decírtelo en voz alta' },
        { tipo: 'texto', texto: 'Si te mareas, para y respira normal.', estilo: 'nota' },
      ],
      como_se_usa: 'Ponte cómodo, dale a empezar y sígueme.',
    },
    pruebas: [
      { con: { tecnica: 'Cuadrada', vueltas: 1 }, lee: ['Coge aire', 'Respiración 1 de 1', '00:04'], pasos: [{ pulsa: 'Empezar' }, { espera: 4 }, { lee: ['Aguanta'] }, { espera: 4 }, { espera: 4 }, { lee: ['Espera'] }, { espera: 4 }, { lee: ['Hecho', { efecto: 'suena' }] }, { pulsa: 'Empezar' }, { lee: ['Coge aire'] }] },
      { con: { vueltas: 2 }, lee: ['1 de 2'], pasos: [{ pulsa: 'Empezar' }, { espera: 4 }, { lee: ['Suelta', '00:06'] }, { espera: 6 }, { lee: ['Coge aire', '2 de 2'] }] },
    ],
  },
  {
    id: 'meditacion_silencio',
    pide: [
      'Quiero meditar diez minutos', 'Temporizador para meditar con campana', 'Una meditación corta', 'Ponme un rato de silencio', 'Cuánto he meditado esta semana', 'Empezar a meditar', 'Mindfulness cinco minutos',
    ],
    para: 'Un tiempo de meditación en silencio, con campana cada pocos minutos y las sesiones hechas.',
    ajusta: { minutos: 'cuánto dura', campana_cada: 'minutos entre campanas; 0, solo al final' },
    invento: {
      nombre: 'Meditar', icono: '🧘', resumen: 'Silencio, una campana suave y tus sesiones',
      datos: { minutos: 10, campana_cada: 0, sesiones: [] },
      calculos: { total: 'suma(filtra(sesiones, dia > suma_dias(hoy(), -7)), duro)' },
      cronos: {
        silencio: { segundos: 'minutos * 60', al_terminar: [{ crono: 'medio', orden: 'reinicia' }, { suena: 'campana' }, { vibra: true }, { anade: 'sesiones', fila: { dia: 'hoy()', duro: 'minutos' } }, { di: 'Vuelve poco a poco. Abre los ojos cuando quieras.' }] },
        medio: { segundos: 'campana_cada * 60', repite: true, al_terminar: [{ suena: 'campana' }] },
      },
      acciones: {
        empezar: [{ si: 'lleva(silencio) == 0 o quedan(silencio) == 0', haz: [{ suena: 'campana' }] }, { crono: 'silencio', orden: 'empieza' }, { crono: 'medio', orden: 'empieza' }],
        parar: [{ crono: 'silencio', orden: 'para' }, { crono: 'medio', orden: 'para' }],
        de_cero: [{ crono: 'silencio', orden: 'reinicia' }, { crono: 'medio', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'orbe' },
      pantalla: [
        { tipo: 'crono', crono: 'silencio', botones: false },
        { tipo: 'fila', piezas: mandos('silencio') },
        { tipo: 'contador', dato: 'minutos', etiqueta: 'Minutos', min: '1', max: '120', al_cambiar: 'de_cero' },
        { tipo: 'opciones', dato: 'campana_cada', opciones: [{ texto: 'Solo al final', valor: 0 }, { texto: '1 min', valor: 1 }, { texto: '5 min', valor: 5 }], etiqueta: 'Campana cada', al_cambiar: 'de_cero' },
        { tipo: 'cifra', etiqueta: 'Esta semana', valor: "total + ' min'", detalle: "{cuenta(sesiones)} {cuenta(sesiones) == 1 ? 'sesión' : 'sesiones'} en total", si: 'cuenta(sesiones) > 0' },
      ],
      como_se_usa: 'Siéntate cómodo y dale a empezar. La campana te avisa al final.',
    },
    pruebas: [
      { con: { minutos: 2, campana_cada: 1 }, lee: ['02:00'], pasos: [{ pulsa: 'Empezar' }, { espera: 60 }, { lee: ['01:00', { efecto: 'suena' }] }, { espera: 60 }, { lee: ['00:00', '2 min', '1 sesión', { efecto: 'di' }] }] },
    ],
  },
  {
    id: 'pausa_para_la_vista',
    pide: [
      'Me canso los ojos con el ordenador', 'Regla 20 20 20', 'Avísame para descansar la vista', 'Recuérdame mirar lejos cada veinte minutos', 'Paso muchas horas delante de la pantalla', 'Pausas para los ojos en el trabajo',
    ],
    para: 'Cada 20 minutos de pantalla, avisa para mirar lejos 20 segundos, y vuelta a empezar solo.',
    ajusta: { cada: 'minutos de pantalla entre pausas', descanso: 'segundos mirando lejos' },
    invento: {
      nombre: 'Descansa la vista', icono: '👀', resumen: 'Cada rato de pantalla, unos segundos mirando lejos',
      datos: { cada: 20, descanso: 20, mirando: false, pausas: [] },
      calculos: { de_hoy: 'cuenta(pausas, dia == hoy())' },
      cronos: { turno: { segundos: 'mirando ? descanso : cada * 60', al_terminar: 'cambia' } },
      acciones: {
        cambia: [{ crono: 'turno', orden: 'reinicia' }, { si: 'mirando', haz: [{ anade: 'pausas', fila: { dia: 'hoy()' } }, { pon: 'mirando', valor: 'falso' }, { suena: 'bien' }], sino: [{ pon: 'mirando', valor: 'verdadero' }, { suena: 'campana' }, { vibra: true }, { di: 'Mira algo lejano, a unos seis metros, y parpadea.' }] }, { crono: 'turno', orden: 'empieza' }],
        empezar: [{ crono: 'turno', orden: 'empieza' }], parar: [{ crono: 'turno', orden: 'para' }],
        de_cero: [{ crono: 'turno', orden: 'reinicia' }, { pon: 'mirando', valor: 'falso' }],
      },
      cuerpo: { forma: 'reloj', crono: 'turno' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{mirando ? 'Mira lejos' : 'Rato de pantalla'}", tono: "mirando ? 'verde' : 'normal'" },
        { tipo: 'crono', crono: 'turno', etiqueta: "Hoy, {de_hoy} {de_hoy == 1 ? 'pausa' : 'pausas'}", botones: false },
        { tipo: 'fila', piezas: mandos('turno') },
        { tipo: 'contador', dato: 'cada', etiqueta: 'Cada (minutos)', min: '5', max: '120', paso: 5 },
        { tipo: 'contador', dato: 'descanso', etiqueta: 'Mirar lejos (segundos)', min: '10', max: '300', paso: 10 },
        { tipo: 'texto', texto: 'Deja el móvil a la vista, con la pantalla encendida, y te voy avisando.', estilo: 'nota' },
      ],
      como_se_usa: 'Dale a empezar y sigue a lo tuyo: yo te aviso.',
    },
    pruebas: [
      { con: { cada: 20, descanso: 30 }, lee: ['20:00', 'Hoy, 0 pausas'], pasos: [{ pulsa: 'Empezar' }, { espera: 1200 }, { lee: ['Mira lejos', '00:30', { efecto: 'di' }] }, { espera: 30 }, { lee: ['Rato de pantalla', '20:00', 'Hoy, 1 pausa'] }] },
    ],
  },
  {
    id: 'estiramientos_guiados',
    pide: [
      'Estiramientos para el cuello', 'Me duele la espalda de estar sentado, unos estiramientos', 'Rutina para estirar las piernas después de correr', 'Estirar al levantarme', 'Cinco minutos de estiramientos en la oficina', 'Ejercicios suaves para la espalda cargada',
    ],
    para: 'Rutinas cortas de estiramientos guiadas con su tiempo: cuello, espalda o piernas. No sustituye al fisio.',
    ajusta: { zona: '"Cuello", "Espalda" o "Piernas"', segundos: 'cuánto dura cada estiramiento' },
    invento: {
      nombre: 'Estiramientos', icono: '🤸', resumen: 'Te guío uno a uno, con su tiempo',
      datos: {
        zona: 'Cuello', segundos: 25, cual: 0, acabado: false,
        todos: [
          ['Cuello', 'Oreja al hombro derecho', 'Espalda recta y hombros abajo. Sin forzar.'], ['Cuello', 'Oreja al hombro izquierdo', 'Lo mismo hacia el otro lado.'], ['Cuello', 'Barbilla al pecho', 'Deja caer la cabeza y nota la nuca.'], ['Cuello', 'Mira por encima del hombro derecho', 'Gira despacio hasta donde llegues.'], ['Cuello', 'Mira por encima del hombro izquierdo', 'Gira despacio, sin tirones.'], ['Cuello', 'Hombros arriba, atrás y abajo', 'Círculos lentos y grandes.'],
          ['Espalda', 'Gato y vaca', 'A cuatro patas, arquea y redondea la espalda despacio.'], ['Espalda', 'Postura del niño', 'Siéntate en los talones y estira los brazos delante.'], ['Espalda', 'Rodillas al pecho', 'Boca arriba, abraza las dos rodillas.'], ['Espalda', 'Giro a la derecha', 'Boca arriba, rodillas dobladas hacia la derecha.'], ['Espalda', 'Giro a la izquierda', 'Rodillas hacia la izquierda, hombros en el suelo.'], ['Espalda', 'Brazos al techo', 'De pie, entrelaza las manos y crece.'],
          ['Piernas', 'Gemelo derecho', 'Manos en la pared, pierna derecha atrás y talón en el suelo.'], ['Piernas', 'Gemelo izquierdo', 'Cambia de pierna.'], ['Piernas', 'Cuádriceps derecho', 'De pie, talón derecho al glúteo. Sujétate si hace falta.'], ['Piernas', 'Cuádriceps izquierdo', 'Talón izquierdo al glúteo, rodillas juntas.'], ['Piernas', 'Parte de atrás del muslo', 'Sentado, piernas estiradas, lleva las manos a los pies.'], ['Piernas', 'Mariposa', 'Sentado, plantas de los pies juntas y rodillas abajo.'],
        ].map(([parte_de, nombre, como]) => ({ parte_de, nombre, como })),
      },
      calculos: { rutina: 'filtra(todos, parte_de == zona)', total: 'cuenta(rutina)' },
      cronos: { tiempo: { segundos: 'segundos', al_terminar: 'siguiente' } },
      acciones: {
        empezar: [{ si: 'acabado', haz: 'de_cero' }, { crono: 'tiempo', orden: 'empieza' }], parar: [{ crono: 'tiempo', orden: 'para' }],
        de_cero: [{ crono: 'tiempo', orden: 'reinicia' }, { pon: 'cual', valor: '0' }, { pon: 'acabado', valor: 'falso' }],
        siguiente: [{ crono: 'tiempo', orden: 'reinicia' }, { si: 'cual < total - 1', haz: [{ pon: 'cual', valor: 'cual + 1' }, { suena: 'campana' }, { di: '{rutina[cual].nombre}' }, { crono: 'tiempo', orden: 'empieza' }], sino: [{ si: 'no acabado', haz: [{ pon: 'acabado', valor: 'verdadero' }, { celebra: true }, { di: '¡Hecho! Seguro que ya te notas más suelto.' }] }] }],
      },
      cuerpo: { forma: 'reloj', crono: 'tiempo' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{acabado ? '¡Hecho!' : rutina[cual].nombre}" },
        { tipo: 'texto', texto: '{rutina[cual].como}', si: 'no acabado' },
        { tipo: 'crono', crono: 'tiempo', etiqueta: '{cual + 1} de {total}', botones: false, si: 'no acabado' },
        { tipo: 'fila', piezas: [...mandos('tiempo').slice(0, 2), { tipo: 'boton', texto: 'Siguiente', haz: 'siguiente', estilo: 'suave', activo: 'no acabado' }] },
        { tipo: 'opciones', dato: 'zona', opciones: ['Cuello', 'Espalda', 'Piernas'], al_cambiar: 'de_cero' },
        { tipo: 'contador', dato: 'segundos', etiqueta: 'Segundos cada uno', min: '10', max: '120', paso: 5 },
        { tipo: 'texto', texto: 'Tiene que tirar, no doler. Si duele, para.', estilo: 'nota' },
      ],
      como_se_usa: 'Elige zona y dale a empezar. Te aviso de cada cambio.',
    },
    pruebas: [
      { con: { zona: 'Piernas', segundos: 30 }, lee: ['Gemelo derecho', '1 de 6', '00:30'], pasos: [{ pulsa: 'Empezar' }, { espera: 30 }, { lee: ['Gemelo izquierdo', '2 de 6', { efecto: 'di' }] }, { espera: 120 }, { lee: ['Mariposa', '6 de 6'] }, { espera: 30 }, { lee: ['¡Hecho!', { efecto: 'celebra' }] }, { pulsa: 'Empezar' }, { lee: ['Gemelo derecho'] }] },
    ],
  },
  {
    id: 'cepillado_de_dientes',
    pide: [
      'Dos minutos para lavarse los dientes', 'Que el niño se cepille bien los dientes', 'Cronómetro de cepillado', 'Avísame para cambiar de lado al cepillarme', 'Lavarnos los dientes como un juego', 'Cuánto tiempo hay que cepillarse',
    ],
    para: 'Dos minutos de cepillado, avisando para cambiar de zona de la boca. Vale para niños.',
    ajusta: { segundos: 'segundos por zona (30 son dos minutos en total)' },
    invento: {
      nombre: 'Dientes limpios', icono: '🪥', resumen: 'Dos minutos, zona a zona',
      datos: { segundos: 30, cual: 0, acabado: false, zonas: ['Arriba a la derecha', 'Arriba a la izquierda', 'Abajo a la izquierda', 'Abajo a la derecha'] },
      cronos: { cepillo: { segundos: 'segundos', al_terminar: [{ crono: 'cepillo', orden: 'reinicia' }, { si: 'cual < 3', haz: [{ pon: 'cual', valor: 'cual + 1' }, { suena: 'campana' }, { di: '{zonas[cual]}' }, { crono: 'cepillo', orden: 'empieza' }], sino: [{ pon: 'acabado', valor: 'verdadero' }, { celebra: true }, { di: '¡Dientes relucientes!' }] }] } },
      acciones: {
        empezar: [{ si: 'acabado', haz: 'de_cero' }, { crono: 'cepillo', orden: 'empieza' }], parar: [{ crono: 'cepillo', orden: 'para' }],
        de_cero: [{ crono: 'cepillo', orden: 'reinicia' }, { pon: 'cual', valor: '0' }, { pon: 'acabado', valor: 'falso' }],
      },
      cuerpo: { forma: 'emoji', emoji: "{acabado ? '😁' : '🦷'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{acabado ? '¡Relucientes!' : zonas[cual]}", tono: "acabado ? 'verde' : 'luz'" },
        { tipo: 'crono', crono: 'cepillo', botones: false, si: 'no acabado' },
        { tipo: 'progreso', valor: 'acabado ? 4 : cual', max: '4', etiqueta: '{acabado ? 4 : cual} de 4 zonas', tono: 'verde' },
        { tipo: 'fila', piezas: mandos('cepillo') },
        { tipo: 'contador', dato: 'segundos', etiqueta: 'Segundos por zona', min: '10', max: '60', paso: 5 },
      ],
      como_se_usa: 'Pasta en el cepillo y dale a empezar. Te digo cuándo cambiar de lado.',
    },
    pruebas: [
      { con: { segundos: 30 }, lee: ['Arriba a la derecha', '0 de 4 zonas'], pasos: [{ pulsa: 'Empezar' }, { espera: 30 }, { lee: ['Arriba a la izquierda', '1 de 4'] }, { espera: 90 }, { lee: ['¡Relucientes!', '4 de 4', { efecto: 'celebra' }] }, { pulsa: 'De cero' }, { lee: ['0 de 4'] }] },
    ],
  },
  // ---------- diarios ----------
  {
    id: 'diario_de_animo',
    pide: [
      'Quiero apuntar cómo me siento cada día', 'Diario de ánimo', 'Hoy estoy regular', 'Registro de emociones con caritas', 'Ver cómo ha ido mi humor este mes', 'Llevo una racha mala y quiero seguirla', 'Mood tracker',
    ],
    para: 'Apuntar el ánimo del día con una carita y por qué, y ver cómo va el mes.',
    ajusta: { dias: 'los que ya diga: [{"dia":"$hoy","animo":4,"nota":"Buen día en el trabajo"}]; animo del 1 (fatal) al 5 (genial)' },
    invento: {
      nombre: 'Cómo estoy', icono: '🙂', resumen: 'Una carita al día, y cómo va el mes',
      datos: { dias: [], caras: ['😢', '😕', '😐', '🙂', '😄'] },
      calculos: { orden: 'ordena(dias, dia)', de_hoy: 'busca(dias, dia == hoy())', puesto: 'alguna(dias, dia == hoy())', mes_ultimo: 'filtra(orden, dia > suma_dias(hoy(), -30))' },
      acciones: {
        elegir_cara: [{ si: 'puesto', haz: [{ pon: 'dias', fila: 'posicion(dias, dia == hoy())', campo: 'animo', valor: 'indice + 1' }], sino: [{ anade: 'dias', fila: { dia: 'hoy()', animo: 'indice + 1', nota: "''" } }] }, { suena: 'toque' }],
      },
      cuerpo: { forma: 'emoji', emoji: "{puesto ? caras[de_hoy.animo - 1] : '💭'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{puesto ? ['Día muy malo', 'Día flojo', 'Día normal', 'Buen día', 'Día genial'][de_hoy.animo - 1] : '¿Cómo estás hoy?'}" },
        { tipo: 'rejilla', de: 'caras', columnas: '5', texto: '{fila}', tono: "puesto y de_hoy.animo == indice + 1 ? 'luz' : 'normal'", toca: 'elegir_cara' },
        { tipo: 'repite', de: 'filtra(dias, dia == hoy())', piezas: [{ tipo: 'campo', dato: 'fila.nota', etiqueta: '¿Por qué?', pista: 'Si te apetece' }] },
        { tipo: 'grafico', forma: 'linea', de: 'mes_ultimo', etiqueta: '{dia_mes(dia)}', valor: 'animo', texto: '{caras[animo - 1]}', si: 'cuenta(mes_ultimo) > 1' },
        { tipo: 'lista', de: 'filtra(invierte(orden), dia != hoy())', texto: '{caras[animo - 1]}  {fecha(dia)}', detalle: '{nota}', quitar: true, vacia: 'Aquí irán saliendo tus días' },
        { tipo: 'texto', texto: 'Si llevas muchos días mal, cuéntaselo a alguien. El 024 atiende a cualquier hora, gratis.', estilo: 'nota', si: 'cuenta(ultimos(orden, 7), animo <= 2) >= 4' },
      ],
      como_se_usa: 'Toca la carita de hoy. Si quieres, cuéntame por qué.',
    },
    pruebas: [
      { con: { dias: [{ dia: '$hoy-1', animo: 2, nota: 'Mal dormido' }] }, lee: ['¿Cómo estás hoy?', '💭', 'Mal dormido'], pasos: [{ casilla: 4 }, { lee: ['Día genial', '😄'] }, { pon: '¿Por qué?', valor: 'Paseo largo' }, { casilla: 3 }, { lee: ['Buen día', 'Paseo largo'] }] },
      { con: { dias: [{ dia: '$hoy-3', animo: 1 }, { dia: '$hoy-2', animo: 2 }, { dia: '$hoy-1', animo: 1 }] }, lee: [{ no: '024' }], pasos: [{ casilla: 0 }, { lee: ['024', 'Día muy malo'] }] },
    ],
  },
  {
    id: 'dolor_de_cabeza',
    pide: [
      'Apuntar cuándo me duele la cabeza', 'Diario de migrañas', 'Otra vez migraña, apúntalo', 'Cuántos días me ha dolido la cabeza este mes', 'Saber qué me provoca las jaquecas', 'Registro del dolor para el neurólogo',
    ],
    para: 'Apuntar cada dolor de cabeza con su fuerza y posible causa, y contar los días del mes. No diagnostica.',
    ajusta: { dolores: 'los que ya diga: [{"dia":"$hoy","fuerza":6,"por":"Dormir mal","tome":""}]; fuerza del 1 al 10', causas: 'sus posibles causas, lista de textos' },
    invento: {
      nombre: 'Dolor de cabeza', icono: '🤕', resumen: 'Cuándo te duele, cuánto y qué lo provoca',
      datos: { dolores: [], causas: ['No lo sé', 'Dormir mal', 'Estrés', 'Pantallas', 'Comida o alcohol', 'La regla', 'El tiempo'] },
      calculos: { mes_ultimo: 'filtra(dolores, dia > suma_dias(hoy(), -30) y dia <= hoy())', dias_mes: 'cuenta(unicos(mes_ultimo.dia))', vistas: 'filtra(causas, alguna(mes_ultimo, por == fuera))' },
      acciones: { copiar_para_el_medico: [{ copia: "Dolores de cabeza\n{junta(mapa(ordena(dolores, dia), fecha(dia) + ': ' + fuerza + ' de 10, ' + minusculas(por) + (tome == '' ? '' : ', tomé ' + tome)), '\n')}" }] },
      cuerpo: { forma: 'medidor', valor: 'dias_mes', max: '30', texto: "{dias_mes} {dias_mes == 1 ? 'día' : 'días'} de los últimos 30" },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'fuerza', etiqueta: 'Fuerza, 1 a 10', tipo: 'numero', inicial: '5' }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }, { id: 'por', etiqueta: 'Puede ser por', tipo: 'opciones', opciones: 'causas', inicial: 'causas[0]' }, { id: 'tome', etiqueta: 'Qué tomé', pista: 'Si tomaste algo' }], boton: 'Me duele', al_enviar: [{ anade: 'dolores', fila: { dia: 'dia', fuerza: 'limita(fuerza, 1, 10)', por: 'por', tome: 'tome' } }] },
        { tipo: 'grafico', forma: 'barras', de: 'ordena(vistas, -cuenta(mes_ultimo, por == fuera))', etiqueta: '{fila}', valor: 'cuenta(mes_ultimo, por == fuera)', si: 'cuenta(mes_ultimo) > 1' },
        { tipo: 'lista', de: 'invierte(ordena(dolores, dia))', texto: '{fecha(dia)}', detalle: "{por}{tome == '' ? '' : ' · tomé ' + tome}", derecha: '{fuerza}/10', tono: "fuerza >= 8 ? 'coral' : 'normal'", quitar: true, vacia: 'Ojalá esto se quede vacío' },
        { tipo: 'boton', texto: 'Copiar para el médico', haz: 'copiar_para_el_medico', estilo: 'suave', si: 'cuenta(dolores) > 0' },
        { tipo: 'texto', texto: 'Si es repentino y muy fuerte, o distinto a todos los demás, llama al 112.', estilo: 'nota' },
      ],
      como_se_usa: 'Dime «me duele, un seis» y lo apunto con la fecha.',
    },
    pruebas: [
      { con: { dolores: [{ dia: '$hoy-2', fuerza: 8, por: 'Estrés', tome: 'ibuprofeno' }, { dia: '$hoy-50', fuerza: 4, por: 'Pantallas', tome: '' }] }, lee: ['1 día de los últimos 30', '8/10', 'tomé ibuprofeno'], pasos: [{ envia: 'Me duele', valores: { fuerza: 15, por: 'Estrés' } }, { lee: ['2 días de los últimos 30', '10/10', 'Estrés 2'] }, { envia: 'Me duele' }, { lee: ['2 días de los últimos 30', '5/10', 'No lo sé 1'] }] },
    ],
  },
  {
    id: 'ciclo_menstrual',
    pide: [
      'Cuándo me tiene que bajar la regla', 'Apuntar la regla', 'Calendario menstrual', 'Me ha venido la regla hoy', 'Cada cuántos días tengo el periodo', 'En qué día del ciclo estoy',
    ],
    para: 'Apuntar cuándo empieza la regla, el día del ciclo y cuándo se espera la siguiente. No sirve como anticonceptivo.',
    ajusta: { reglas: 'los días en que empezó: [{"empezo":"$hoy-10"}]', dura_ciclo: 'días de su ciclo, si lo sabe (28 lo habitual)' },
    invento: {
      nombre: 'Mi ciclo', icono: '🌸', resumen: 'El día del ciclo y cuándo se espera la próxima',
      datos: { reglas: [], dura_ciclo: 28 },
      calculos: {
        orden: 'ordena(reglas, empezo)', hay: 'cuenta(reglas) > 0', varias: 'cuenta(reglas) > 1',
        cada: 'varias ? redondea(dias_entre(orden[0].empezo, orden[-1].empezo) / (cuenta(reglas) - 1)) : dura_ciclo',
        dia_ciclo: 'hay ? dias_entre(orden[-1].empezo, hoy()) + 1 : 0', proxima: 'hay ? suma_dias(orden[-1].empezo, cada) : hoy()', faltan: 'dias_entre(hoy(), proxima)',
      },
      acciones: { empieza_hoy: [{ si: 'no alguna(reglas, empezo == hoy())', haz: [{ anade: 'reglas', fila: { empezo: 'hoy()' } }, { suena: 'bien' }] }] },
      cuerpo: { forma: 'medidor', valor: 'dia_ciclo', max: 'cada', texto: "{hay ? 'Día ' + dia_ciclo + ' del ciclo' : 'Sin apuntar'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', si: 'hay', texto: "{faltan > 1 ? 'Se espera en ' + faltan + ' días' : faltan == 1 ? 'Se espera mañana' : faltan == 0 ? 'Se espera hoy' : 'Se esperaba hace ' + (-faltan) + (faltan == -1 ? ' día' : ' días')}" },
        { tipo: 'cifra', etiqueta: 'La próxima, más o menos', valor: 'fecha(proxima)', detalle: "{varias ? 'Tu ciclo suele ser de ' + cada + ' días' : ''}", tono: 'rosa', si: 'hay' },
        { tipo: 'boton', texto: 'Me ha venido hoy', haz: 'empieza_hoy', estilo: 'principal', activo: 'no alguna(reglas, empezo == hoy())' },
        { tipo: 'formulario', campos: [{ id: 'otro_dia', etiqueta: 'O empezó otro día', tipo: 'fecha', inicial: 'suma_dias(hoy(), -1)' }], boton: 'Apuntar', al_enviar: [{ si: 'no alguna(reglas, empezo == otro_dia)', haz: [{ anade: 'reglas', fila: { empezo: 'otro_dia' } }] }] },
        { tipo: 'contador', dato: 'dura_ciclo', etiqueta: 'Días de mi ciclo', min: '15', max: '60', si: 'no varias' },
        { tipo: 'lista', de: 'invierte(orden)', texto: '{fecha(empezo)}', quitar: true, vacia: 'Apunta cuándo empezó la última' },
        { tipo: 'texto', texto: 'Es una estimación: no vale como anticonceptivo.', estilo: 'nota' },
      ],
      como_se_usa: 'Dime cuándo te vino la última y te digo cuándo se espera la próxima.',
    },
    pruebas: [
      { con: { reglas: [{ empezo: '$hoy-10' }] }, lee: ['Día 11 del ciclo', 'Se espera en 18 días'], pasos: [{ pulsa: 'Me ha venido hoy' }, { lee: ['Día 1 del ciclo', 'ciclo suele ser de 10 días'] }] },
      { con: { reglas: [{ empezo: '$hoy-60' }, { empezo: '$hoy-31' }] }, lee: ['Día 32 del ciclo', 'Se esperaba hace 2 días', 'de 29 días'], pasos: [{ quita: '' }, { lee: ['Se esperaba hace 32 días'] }] },
      { con: { dura_ciclo: 30 }, lee: ['Sin apuntar'], pasos: [{ envia: 'Apuntar', valores: {} }, { lee: ['Día 2 del ciclo', 'Se espera en 29 días'] }] },
    ],
  },
  {
    id: 'ayuno_intermitente',
    pide: [
      'Ayuno intermitente 16 8', 'He terminado de cenar a las nueve, cuándo puedo comer', 'Cuántas horas llevo de ayuno', 'Contador de ayuno', 'Empiezo a ayunar ahora', 'Ventana de comida de ocho horas',
    ],
    para: 'Contar las horas de ayuno desde la última comida y decir a qué hora se acaba.',
    ajusta: { horas_ayuno: 'horas de ayuno (12, 14, 16…)', desde_dia: 'día en que empezó: "$hoy" o "$hoy-1"', desde_hora: 'hora de la última comida, "21:00"', ayunando: 'true si ya ha empezado' },
    invento: {
      nombre: 'Ayuno', icono: '⏳', resumen: 'Las horas que llevas y cuándo puedes comer',
      datos: { horas_ayuno: 14, desde_dia: '$hoy', desde_hora: '21:00', ayunando: false },
      calculos: {
        van: "ayunando ? max(0, dias_entre(desde_dia, hoy()) * 1440 + minutos_entre('00:00', hora()) - minutos_entre('00:00', desde_hora)) : 0",
        faltan: 'horas_ayuno * 60 - van', acaba: 'suma_minutos(desde_hora, horas_ayuno * 60)',
      },
      acciones: {
        empiezo_ahora: [{ pon: 'desde_dia', valor: 'hoy()' }, { pon: 'desde_hora', valor: 'hora()' }, { pon: 'ayunando', valor: 'verdadero' }, { avisa: 'Ya has cumplido tus horas de ayuno', minutos: 'horas_ayuno * 60' }],
        ya_he_comido: [{ si: 'ayunando y faltan <= 0', haz: [{ celebra: true }] }, { pon: 'ayunando', valor: 'falso' }],
      },
      cuerpo: { forma: 'medidor', valor: 'van', max: 'horas_ayuno * 60', texto: `{ayunando ? 'Llevas ' + ${horas('van')} : 'Sin empezar'}` },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', si: 'ayunando', texto: `{faltan > 0 ? 'Te quedan ' + ${horas('faltan')} : '¡Cumplido! Ya puedes comer'}`, tono: "faltan > 0 ? 'normal' : 'verde'" },
        { tipo: 'cifra', etiqueta: "{ayunando ? 'Puedes comer a las' : 'Si acabas de cenar a las ' + desde_hora}", valor: 'acaba', tono: 'luz' },
        { tipo: 'boton', texto: 'Empiezo ahora', haz: 'empiezo_ahora', estilo: 'principal', si: 'no ayunando' },
        { tipo: 'boton', texto: 'Ya he comido', haz: 'ya_he_comido', estilo: 'principal', si: 'ayunando' },
        { tipo: 'contador', dato: 'horas_ayuno', etiqueta: 'Horas de ayuno', min: '8', max: '20' },
        { tipo: 'campo', dato: 'desde_hora', formato: 'hora', etiqueta: 'Última comida a las' },
        { tipo: 'boton', texto: 'Empecé anoche a esa hora', haz: [{ pon: 'desde_dia', valor: 'suma_dias(hoy(), -1)' }, { pon: 'ayunando', valor: 'verdadero' }], estilo: 'suave', si: 'no ayunando' },
        { tipo: 'texto', texto: 'No es para todo el mundo: con diabetes, embarazo, medicación o problemas con la comida, antes el médico.', estilo: 'nota' },
      ],
      como_se_usa: 'Toca «Empiezo ahora» al acabar de cenar, o dime a qué hora terminaste.',
    },
    pruebas: [
      { con: { horas_ayuno: 16, desde_dia: '$hoy-1', desde_hora: '21:30', ayunando: true }, lee: ['Llevas 14 h 30 min', 'Te quedan 1 h 30 min', '13:30'], pasos: [{ pon: 'Horas de ayuno', valor: 14 }, { lee: ['¡Cumplido!'] }, { pulsa: 'Ya he comido' }, { lee: ['Sin empezar', { efecto: 'celebra' }] }] },
      { con: {}, lee: ['Sin empezar', '11:00'], pasos: [{ pulsa: 'Empiezo ahora' }, { lee: ['Llevas 0 h', 'Te quedan 14 h', '02:00', { efecto: 'avisa' }] }] },
    ],
  },
  // ---------- médico ----------
  {
    id: 'citas_medicas',
    pide: [
      'Apunta que tengo dentista el martes', 'Mis citas del médico', 'Cuándo tengo la revisión del oculista', 'Llevar las citas médicas de toda la familia', 'Tengo análisis el día doce a las ocho', 'Próximas consultas y pruebas',
    ],
    para: 'Las citas médicas, ordenadas, con los días que faltan y aviso el día antes. Para vacunas hay otra.',
    ajusta: { citas: 'las citas: [{"que":"Dentista","dia":"2027-01-12","a_las":"10:00","donde":""}]; donde es el sitio o de quién es' },
    invento: {
      nombre: 'Citas médicas', icono: '🏥', resumen: 'Tus próximas citas y los días que faltan',
      datos: { citas: [] },
      calculos: { proximas: "ordena(filtra(citas, dia >= hoy()), dia + ' ' + a_las)", pasadas: 'invierte(ordena(filtra(citas, dia < hoy()), dia))', hay: 'cuenta(proximas) > 0', dias: 'hay ? dias_entre(hoy(), proximas[0].dia) : 0' },
      acciones: { apuntar: [{ anade: 'citas', fila: { que: 'que', dia: 'dia', a_las: 'a_las', donde: 'donde' } }, { si: 'dias_entre(hoy(), dia) >= 1 y dias_entre(hoy(), dia) <= 30', haz: [{ avisa: 'Mañana: {que}, a las {a_las}', minutos: "dias_entre(hoy(), dia) * 1440 - 300 - minutos_entre('00:00', hora())" }] }] },
      cuerpo: { forma: 'texto', texto: "{no hay ? '0 citas' : dias == 0 ? 'Hoy' : dias == 1 ? 'Mañana' : dias + ' días'}" },
      pantalla: [
        { tipo: 'lista', de: 'proximas', texto: '{que}', tono: "indice == 0 ? 'luz' : 'normal'", detalle: "{fecha(dia)}, {a_las}{donde == '' ? '' : ' · ' + donde}", derecha: "{dias_entre(hoy(), dia) == 0 ? 'hoy' : dias_entre(hoy(), dia) == 1 ? 'mañana' : dias_entre(hoy(), dia) + ' días'}", quitar: true, vacia: 'No tienes ninguna cita apuntada' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué', pista: 'Dentista, análisis…' }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'suma_dias(hoy(), 7)' }, { id: 'a_las', etiqueta: 'Hora', tipo: 'hora', inicial: "'09:00'" }, { id: 'donde', etiqueta: 'Dónde o de quién' }], boton: 'Apuntar', al_enviar: 'apuntar' },
        { tipo: 'grupo', titulo: 'Ya pasadas', si: 'cuenta(pasadas) > 0', piezas: [{ tipo: 'lista', de: 'pasadas', texto: '{que}', derecha: '{fecha(dia)}', quitar: true, tono: 'suave' }] },
      ],
      como_se_usa: 'Dime «dentista el martes a las diez» y la apunto con su aviso.',
    },
    pruebas: [
      { con: { citas: [{ que: 'Oculista', dia: '$hoy+20', a_las: '10:00', donde: '' }, { que: 'Análisis', dia: '$hoy+1', a_las: '08:00', donde: 'Centro de salud' }, { que: 'Fisio', dia: '$hoy-5', a_las: '17:00', donde: '' }] }, lee: ['Mañana', '1. Análisis', '20 días', 'Ya pasadas', 'Fisio'],
        pasos: [{ quita: 'Análisis' }, { lee: ['1. Oculista'] }, { envia: 'Apuntar', valores: { que: 'Dentista' } }, { lee: ['1. Dentista', '7 días', { efecto: 'avisa' }] }] },
      { con: {}, lee: ['0 citas', 'ninguna cita apuntada'], pasos: [{ envia: 'Apuntar', valores: { que: 'Revisión', dia: '2020-01-01' } }, { lee: ['0 citas', 'Ya pasadas', 'Revisión'] }] },
    ],
  },
  {
    id: 'vacunas_puestas',
    pide: [
      'Apuntar las vacunas de los niños', 'Cartilla de vacunación', 'Cuándo me toca la del tétanos', 'Me he puesto la de la gripe hoy', 'Qué vacunas llevo puestas', 'Recordar la siguiente dosis de la vacuna', 'Vacunas del perro',
    ],
    para: 'Apuntar las vacunas de cada uno y cuándo toca la siguiente, con la fecha que diga el centro de salud.',
    ajusta: { vacunas: 'las puestas: [{"vacuna":"Gripe","de":"Ana","puesta":"$hoy","siguiente":""}]; siguiente es una fecha o ""' },
    invento: {
      nombre: 'Vacunas', icono: '💉', resumen: 'Las que lleváis puestas y cuándo toca otra',
      datos: { vacunas: [] },
      calculos: { esperan: "ordena(filtra(vacunas, siguiente != ''), siguiente)" },
      cuerpo: { forma: 'emoji', emoji: '💉' },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Apuntar', piezas: [
            { tipo: 'formulario', campos: [{ id: 'vacuna', etiqueta: 'Vacuna' }, { id: 'de', etiqueta: 'De quién' }, { id: 'puesta', etiqueta: 'Puesta el', tipo: 'fecha', inicial: 'hoy()' }, { id: 'siguiente', etiqueta: 'La siguiente (si hay)', tipo: 'fecha', obligatorio: false }], boton: 'Apuntar', en: 'vacunas', al_enviar: [{ suena: 'bien' }] },
          ] },
          { titulo: 'Puestas', piezas: [{ tipo: 'lista', de: 'invierte(ordena(vacunas, puesta))', texto: '{vacuna}', detalle: '{de}', derecha: '{fecha(puesta)}', quitar: true, vacia: 'Aún no hay ninguna' }] },
          { titulo: 'Pendientes', piezas: [{ tipo: 'lista', de: 'esperan', texto: '{vacuna}', detalle: '{de}', derecha: '{fecha(siguiente)}', tono: "siguiente < hoy() ? 'coral' : siguiente <= suma_dias(hoy(), 30) ? 'amarillo' : 'normal'", toca: [{ pon: 'vacunas', fila: 'fila', campo: 'siguiente', valor: "''" }, { anade: 'vacunas', fila: { vacuna: 'vacuna', de: 'de', puesta: 'hoy()', siguiente: "''" } }, { suena: 'bien' }], vacia: 'No hay ninguna pendiente' }, { tipo: 'texto', texto: 'Tócala cuando os la pongan.', estilo: 'nota', si: 'cuenta(esperan) > 0' }] },
        ] },
        { tipo: 'texto', si: 'cuenta(esperan) > 0', texto: "{esperan[0].siguiente < hoy() ? 'Pendiente desde el ' : 'La siguiente, el '}{fecha(esperan[0].siguiente)}: {esperan[0].vacuna}{esperan[0].de == '' ? '' : ', ' + esperan[0].de}", tono: "esperan[0].siguiente < hoy() ? 'coral' : 'luz'" },
      ],
      como_se_usa: 'Dime qué vacuna, de quién y cuándo, y la guardo en la cartilla.',
    },
    pruebas: [
      { con: { vacunas: [{ vacuna: 'Hepatitis B', de: 'Leo', puesta: '$hoy-60', siguiente: '$hoy-2' }] }, lee: ['Hepatitis B', 'Pendiente desde el', 'Leo'], pasos: [{ toca: 'Hepatitis' }, { lee: ['No hay ninguna pendiente', { no: 'Pendiente desde' }] }, { envia: 'Apuntar', valores: { vacuna: 'Gripe', de: 'Eva' } }, { lee: ['Gripe', 'Eva'] }] },
    ],
  },
  {
    id: 'preguntas_al_medico',
    pide: [
      'Qué le tengo que preguntar al médico', 'Apunta mis dudas para la consulta', 'Preparar la visita al especialista', 'Siempre se me olvida lo que quería decirle a la doctora', 'Lista de preguntas para el pediatra', 'Anotar lo que me diga el médico',
    ],
    para: 'Preparar las dudas para una consulta y apuntar lo que conteste el médico.',
    ajusta: { dudas: 'las preguntas: [{"pregunta":"¿Cuánto dura el tratamiento?"}]' },
    invento: {
      nombre: 'Para la consulta', icono: '📋', resumen: 'Tus dudas para el médico y lo que te conteste',
      datos: { dudas: [], ideas: ['¿Qué tengo exactamente?', '¿Qué opciones hay?', '¿Cuánto dura el tratamiento?', '¿Tiene efectos secundarios?', '¿Qué hago si empeoro?', '¿Cuándo tengo que volver?'] },
      calculos: { faltan: 'cuenta(dudas, no hecha)' },
      acciones: { copiar_todo: [{ copia: "{junta(mapa(dudas, pregunta + (respuesta == '' ? '' : ': ' + respuesta)), '\n')}" }] },
      cuerpo: { forma: 'pequeno' },
      pantalla: [
        { tipo: 'lista', de: 'dudas', texto: '{pregunta}', detalle: '{respuesta}', marca: 'hecha', quitar: true, vacia: 'Escribe tus dudas o toca una de abajo' },
        { tipo: 'formulario', campos: [{ id: 'nueva', etiqueta: 'Quiero preguntar o contarle' }], boton: 'Añadir', al_enviar: [{ anade: 'dudas', fila: { pregunta: 'nueva', hecha: 'falso', respuesta: "''" } }] },
        { tipo: 'grupo', titulo: 'Suele venir bien', si: 'alguna(ideas, no contiene(dudas.pregunta, fila))', piezas: [{ tipo: 'lista', de: 'filtra(ideas, no contiene(dudas.pregunta, fila))', texto: '{fila}', derecha: '+', toca: [{ anade: 'dudas', fila: { pregunta: 'fila', hecha: 'falso', respuesta: "''" } }], quitar: false }] },
        { tipo: 'grupo', titulo: 'Lo que me ha dicho', si: 'cuenta(dudas) > 0', piezas: [{ tipo: 'repite', de: 'dudas', piezas: [{ tipo: 'campo', dato: 'fila.respuesta', formato: 'largo', etiqueta: '{pregunta}' }] }, { tipo: 'boton', texto: 'Copiar todo', haz: 'copiar_todo', estilo: 'suave' }] },
      ],
      como_se_usa: 'Dime lo que quieres preguntar. En la consulta, ve tachando.',
    },
    pruebas: [
      { con: { dudas: ['¿Puedo conducir?'] }, lee: ['¿Puedo conducir?', 'Suele venir bien'], pasos: [{ toca: '¿Qué opciones hay?' }, { lee: ['2. [ ] ¿Qué opciones hay?'] }, { marca: '¿Puedo conducir?' }, { pon: '¿Puedo conducir?', valor: 'Sí, desde el lunes' }, { lee: ['[x] ¿Puedo conducir? · Sí, desde el lunes'] }, { pulsa: 'Copiar todo' }, { lee: [{ efecto: 'copia' }] }] },
    ],
  },
  {
    id: 'ejercicios_del_fisio',
    pide: [
      'Los ejercicios que me ha mandado el fisio', 'Rehabilitación de la rodilla, tres series de diez', 'Llevar la cuenta de las series de rehabilitación', 'No se me olvide hacer los ejercicios de la espalda', 'Tabla de recuperación diaria', 'Tachar las series que voy haciendo',
    ],
    para: 'Los ejercicios que ya ha mandado un fisio o médico, contando las series de cada día. No receta ejercicios.',
    ajusta: { ejercicios: 'los que le han mandado: [{"nombre":"Puente de glúteo","series":3,"veces":"10 repeticiones"}]' },
    invento: {
      nombre: 'Ejercicios del fisio', icono: '🦵', resumen: 'Las series de cada día, para no saltarte ninguna',
      datos: { ejercicios: [], hechas: [] },
      calculos: { de_hoy: 'filtra(hechas, dia == hoy())', total: 'suma(ejercicios, series)', van: 'suma(ejercicios, min(series, cuenta(de_hoy, cual == fuera.nombre)))' },
      acciones: {
        hacer_serie: [{ anade: 'hechas', fila: { dia: 'hoy()', cual: 'nombre' } }, { si: 'van == total y cuenta(de_hoy) == total', haz: [{ celebra: true }, { di: '¡Todos los ejercicios de hoy hechos!' }], sino: [{ suena: 'bien' }] }],
        borrar_lo_de_hoy: [{ quita: 'hechas', donde: 'dia == hoy()' }],
      },
      cuerpo: { forma: 'medidor', valor: 'van', max: 'total', texto: "{total > 0 ? van + ' de ' + total + ' series' : 'Sin ejercicios'}" },
      pantalla: [
        { tipo: 'lista', de: 'ejercicios', texto: '{nombre}', detalle: '{veces}', derecha: '{cuenta(de_hoy, cual == fuera.nombre)} de {series}', tono: "cuenta(de_hoy, cual == fuera.nombre) >= series ? 'verde' : 'normal'", toca: 'hacer_serie', quitar: true, vacia: 'Añade los que te hayan mandado' },
        { tipo: 'texto', texto: 'Toca un ejercicio cada vez que acabes una serie.', estilo: 'nota', si: 'total > 0' },
        { tipo: 'boton', texto: 'Borrar lo de hoy', haz: 'borrar_lo_de_hoy', estilo: 'suave', si: 'cuenta(de_hoy) > 0' },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Ejercicio' }, { id: 'series', etiqueta: 'Series', tipo: 'numero', inicial: '3' }, { id: 'veces', etiqueta: 'Cuánto', pista: '10 repeticiones, 30 segundos…' }], boton: 'Añadir', en: 'ejercicios' },
      ],
      como_se_usa: 'Dime los que te han mandado y toca cada uno al acabar una serie.',
    },
    pruebas: [
      { con: { ejercicios: [{ nombre: 'Puente', series: 2, veces: '10 repeticiones' }, { nombre: 'Sentadilla', series: 1, veces: '' }] }, lee: ['0 de 3 series', '0 de 2'], pasos: [{ toca: 'Puente' }, { toca: 'Puente' }, { lee: ['2 de 3 series', '2 de 2'] }, { toca: 'Sentadilla' }, { lee: ['3 de 3 series', { efecto: 'celebra' }] }, { pulsa: 'Borrar lo de hoy' }, { lee: ['0 de 3 series'] }] },
      { con: {}, lee: ['Sin ejercicios'], pasos: [{ envia: 'Añadir', valores: { nombre: 'Plancha', veces: '30 segundos' } }, { lee: ['0 de 3 series', '30 segundos'] }] },
    ],
  },
];
