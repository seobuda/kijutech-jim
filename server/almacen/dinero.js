// Dinero: cuentas del día a día. Cómo se escribe una herramienta: docs/inventos/almacen.md
export const titulo = 'Dinero';
export const icono = '💶';

const numero = (dato, etiqueta) => ({ tipo: 'campo', dato, etiqueta, formato: 'numero' });
const cifra = (etiqueta, valor, tono) => ({ tipo: 'cifra', etiqueta, valor, ...(tono && { tono }) });
/** Billetes y monedas: [dato, euros, cómo se lee]. */
const EFECTIVO = [
  ['b500', 500, '500 €'], ['b200', 200, '200 €'], ['b100', 100, '100 €'], ['b50', 50, '50 €'], ['b20', 20, '20 €'], ['b10', 10, '10 €'], ['b5', 5, '5 €'],
  ['m2', 2, '2 €'], ['m1', 1, '1 €'], ['c50', 0.5, '50 cént.'], ['c20', 0.2, '20 cént.'], ['c10', 0.1, '10 cént.'], ['c5', 0.05, '5 cént.'], ['c2', 0.02, '2 cént.'], ['c1', 0.01, '1 cént.'],
];
const deDosEnDos = (xs) => xs.flatMap((x, i) => (i % 2 ? [] : [{ tipo: 'fila', piezas: xs.slice(i, i + 2).map(([dato, , etiqueta]) => ({ tipo: 'contador', dato, etiqueta, min: 0, max: 9999 })) }]));
const fila = (...piezas) => ({ tipo: 'fila', piezas });

export default [
  {
    id: 'presupuesto_mes',
    pide: [
      'Hazme un presupuesto mensual', 'Quiero controlar lo que gasto al mes con un tope para cada cosa', 'Cobro 1800 al mes, ayúdame a repartirlo',
      'Ponme 300 euros de tope para comida y 100 para ocio', 'Que me diga si me estoy pasando del presupuesto', 'Cuánto me queda este mes para gastar en cada partida',
      'Organiza mi sueldo por partidas',
    ],
    para: 'Presupuesto del mes con un tope por partida (casa, comida, ocio) y cuánto queda de cada una. Para solo apuntar gastos sin topes, gastos_categorias; para saber cuánto gastar al día hasta cobrar, hasta_cobrar.',
    ajusta: { ingresos: 'lo que entra al mes, en euros', partidas: 'las partidas y su tope mensual: [{"nombre":"Comida","tope":300}]', gastos: 'lo que ya ha gastado: [{"que":"Cena","euros":30,"partida":"Comida"}]' },
    invento: {
      nombre: 'Presupuesto del mes', icono: '📊', resumen: 'Un tope para cada cosa y lo que te queda',
      datos: {
        ingresos: 0, gastos: [],
        partidas: [{ nombre: 'Casa', tope: 0 }, { nombre: 'Comida', tope: 0 }, { nombre: 'Transporte', tope: 0 }, { nombre: 'Ocio', tope: 0 }, { nombre: 'Otros', tope: 0 }],
      },
      calculos: { previsto: 'suma(partidas, tope)', gastado: 'suma(gastos, euros)', queda: 'previsto - gastado', libre: 'ingresos - previsto' },
      acciones: { empezar_mes: [{ vacia: 'gastos' }] },
      cuerpo: { forma: 'medidor', valor: 'gastado', max: 'previsto', texto: "{previsto > 0 ? euros(gastado) + ' de ' + euros(previsto) : euros(gastado) + ' gastados'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{previsto == 0 ? 'Pon tus topes en la última pestaña' : queda < 0 ? 'Te has pasado ' + euros(-queda) : 'Te quedan ' + euros(queda)}", tono: "previsto > 0 y queda < 0 ? 'coral' : 'luz'" },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Apuntar', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }, { id: 'partida', etiqueta: 'De qué partida', tipo: 'opciones', opciones: 'partidas.nombre' }], boton: 'Apuntar', en: 'gastos' },
            { tipo: 'lista', de: 'invierte(gastos)', texto: '{que}', detalle: '{partida}', derecha: '{euros(euros)}', quitar: true, vacia: 'Aún no hay gastos este mes' },
          ] },
          { titulo: 'Cómo voy', piezas: [
            { tipo: 'repite', de: 'partidas', piezas: [{ tipo: 'progreso', valor: 'suma(filtra(gastos, partida == nombre), euros)', max: 'tope', etiqueta: "{nombre}: {euros(suma(filtra(gastos, partida == nombre), euros))}{tope > 0 ? ' de ' + euros(tope) : ', sin tope'}", tono: "tope > 0 y suma(filtra(gastos, partida == nombre), euros) > tope ? 'coral' : 'verde'" }], vacia: 'Añade una partida en «Topes»' },
            { tipo: 'boton', texto: 'Empezar mes nuevo', haz: 'empezar_mes', estilo: 'suave', activo: 'cuenta(gastos) > 0' },
          ] },
          { titulo: 'Topes', piezas: [
            numero('ingresos', 'Lo que entra al mes'),
            { tipo: 'texto', estilo: 'nota', si: 'ingresos > 0', texto: "{libre >= 0 ? 'Sin repartir: ' + euros(libre) : 'Has repartido ' + euros(-libre) + ' de más'}", tono: "libre < 0 ? 'coral' : 'suave'" },
            { tipo: 'repite', de: 'partidas', piezas: [fila({ tipo: 'campo', dato: 'fila.tope', etiqueta: '{nombre}', formato: 'numero' })] },
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Partida nueva' }, { id: 'tope', etiqueta: 'Tope', tipo: 'numero' }], boton: 'Añadir partida', en: 'partidas' },
            { tipo: 'grupo', titulo: 'Quitar partidas', piezas: [{ tipo: 'lista', de: 'partidas', texto: '{nombre}', quitar: true, vacia: 'No hay partidas' }] },
          ] },
        ] },
      ],
      como_se_usa: 'Pon el tope de cada partida y dime «he gastado 40 en comida».',
    },
    pruebas: [
      {
        con: { partidas: [{ nombre: 'Comida', tope: 300 }, { nombre: 'Ocio', tope: 100 }], ingresos: 1800 },
        lee: ['0 € de 400 €', 'Te quedan 400 €', 'Sin repartir: 1400 €', { no: 'Transporte' }],
        pasos: [
          { envia: 'Apuntar', valores: { que: 'Súper', euros: 45.5, partida: 'Comida' } }, { lee: ['Te quedan 354,50 €', 'Comida: 45,50 € de 300 €', 'Ocio: 0 € de 100 €'] },
          { envia: 'Apuntar', valores: { que: 'Concierto', euros: 400, partida: 'Ocio' } }, { lee: ['Te has pasado 45,50 €'] },
          { pulsa: 'Empezar mes nuevo' }, { lee: ['Te quedan 400 €', 'Aún no hay gastos'] },
        ],
      },
      { lee: ['0 € gastados', 'Pon tus topes'], pasos: [{ envia: 'Apuntar', valores: { que: 'Bus', euros: 1.4, partida: 'Transporte' } }, { lee: ['1,40 € gastados', 'Transporte: 1,40 €, sin tope'] }] },
    ],
  },
  {
    id: 'ahorro_meta',
    pide: [
      'Quiero ahorrar 3000 euros para un viaje', 'Una hucha para ver cuánto llevo ahorrado', 'Cuánto tengo que ahorrar cada mes para llegar a 5000 en diciembre',
      'Ponme una meta de ahorro', 'Estoy guardando dinero para comprarme un coche', 'Lleva la cuenta de lo que voy metiendo en la hucha', 'Ayúdame a ahorrar para la boda',
    ],
    para: 'Ahorrar hasta una cantidad para algo: cuánto llevas, cuánto falta y cuánto toca al mes. No es para el reto de las 52 semanas ni para calcular intereses.',
    ajusta: { motivo: 'para qué se ahorra, corto: «Japón»', meta: 'cuánto quiere juntar', tengo: 'lo que ya tiene ahorrado', limite: 'para cuándo, AAAA-MM-DD' },
    invento: {
      nombre: 'Mi hucha', icono: '🐷', resumen: 'Lo que llevas ahorrado y lo que falta para tu meta',
      datos: { motivo: '', meta: 1000, tengo: 0, limite: '', apuntes: [] },
      calculos: {
        ahorrado: "tengo + suma(apuntes, tipo == 'Saco' ? -euros : euros)", falta: 'max(0, meta - ahorrado)',
        dias: 'vacio(limite) ? 0 : dias_entre(hoy(), limite)', meses: 'max(1, redondea(dias / 30.44))', listo: 'meta > 0 y ahorrado >= meta',
      },
      acciones: {
        apuntar: [
          { anade: 'apuntes', al_principio: true, fila: { euros: 'euros', tipo: 'tipo', dia: 'hoy()' } },
          { si: "listo y tipo == 'Meto' y ahorrado - euros < meta", haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Conseguido! Ya tienes {euros(ahorrado)}.' }] },
        ],
      },
      cuerpo: { forma: 'medidor', valor: 'ahorrado', max: 'meta', texto: '{euros(ahorrado)} de {euros(meta)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{listo ? '¡Conseguido!' : 'Te faltan ' + euros(falta)}{vacio(motivo) ? '' : ' para ' + motivo}", tono: "listo ? 'verde' : 'luz'" },
        { tipo: 'texto', si: 'dias > 0 y no listo', texto: "{dias < 45 ? 'Guarda ' + euros(techo(falta / dias * 100) / 100) + ' al día hasta el ' + fecha(limite) : 'Guarda ' + euros(techo(falta / meses * 100) / 100) + ' al mes hasta el ' + fecha(limite)}" },
        { tipo: 'formulario', campos: [{ id: 'euros', etiqueta: 'Euros', tipo: 'numero' }, { id: 'tipo', etiqueta: 'Qué haces', tipo: 'opciones', opciones: ['Meto', 'Saco'], inicial: "'Meto'" }], boton: 'Apuntar', al_enviar: 'apuntar' },
        { tipo: 'lista', de: 'apuntes', texto: "{tipo == 'Saco' ? 'Sacado' : 'Guardado'}", detalle: '{fecha(dia)}', derecha: "{tipo == 'Saco' ? '-' : '+'}{euros(euros)}", quitar: true, vacia: 'Apunta lo primero que guardes' },
        { tipo: 'grupo', titulo: 'Tu meta', piezas: [
          fila(numero('meta', 'Cuánto quieres'), numero('tengo', 'Ya tenías')),
          fila({ tipo: 'campo', dato: 'motivo', etiqueta: 'Para qué' }, { tipo: 'campo', dato: 'limite', etiqueta: 'Para cuándo', formato: 'fecha' }),
        ] },
      ],
      como_se_usa: 'Dime «meto 50 en la hucha» y te digo cuánto falta.',
    },
    pruebas: [
      { con: { motivo: 'Japón', meta: 3000, tengo: 500 }, lee: ['500 € de 3000 €', 'Te faltan 2500 € para Japón'], pasos: [{ envia: 'Apuntar', valores: { euros: 250 } }, { lee: ['750 € de 3000 €', 'Te faltan 2250 €'] }, { envia: 'Apuntar', valores: { euros: 50.5, tipo: 'Saco' } }, { lee: ['699,50 € de 3000 €', '-50,50 €'] }] },
      { con: { meta: 1200, limite: '$hoy+365' }, lee: ['Guarda 100 € al mes'], pasos: [{ envia: 'Apuntar', valores: { euros: 1200 } }, { lee: [{ efecto: 'celebra' }, '¡Conseguido!', { no: 'al mes' }] }] },
      { con: { meta: 100, limite: '$hoy+10' }, lee: ['Guarda 10 € al día'] },
    ],
  },
  {
    id: 'deudas_amigos',
    pide: [
      'Apunta que Juan me debe 20 euros', 'Quién me debe dinero y a quién le debo yo', 'Lleva la cuenta de lo que he prestado a mis amigos', 'Le debo 15 euros a mi hermana',
      'Mis deudas con la gente', 'Que no se me olvide lo que me tienen que devolver', 'He dejado dinero a varios colegas y quiero apuntarlo',
    ],
    para: 'Dinero que te deben y que debes tú, persona a persona, y tacharlo al devolverlo. No reparte gastos de un grupo (gastos_viaje) ni es para objetos prestados (cosas_prestadas).',
    ajusta: { deudas: 'lo pendiente: [{"quien":"Juan","euros":20,"sentido":"Me debe","motivo":"la cena"}]; sentido es «Me debe» o «Le debo»' },
    invento: {
      nombre: 'Me deben y debo', icono: '🤝', resumen: 'Quién te debe dinero y a quién se lo debes',
      datos: { deudas: [] },
      calculos: {
        vivas: 'filtra(deudas, no saldada)', cerradas: 'filtra(deudas, saldada)',
        me_deben: "suma(filtra(vivas, sentido != 'Le debo'), euros)", debo: "suma(filtra(vivas, sentido == 'Le debo'), euros)",
      },
      cuerpo: { forma: 'balanza', izquierda: 'me_deben', derecha: 'debo', nombre_izquierda: 'Me deben', nombre_derecha: 'Debo' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{me_deben == debo ? 'Estás en paz' : me_deben > debo ? 'A tu favor: ' + euros(me_deben - debo) : 'En contra: ' + euros(debo - me_deben)}", tono: "me_deben > debo ? 'verde' : me_deben < debo ? 'coral' : 'normal'" },
        { tipo: 'formulario', campos: [{ id: 'quien', etiqueta: 'Quién' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }, { id: 'sentido', etiqueta: 'Quién debe a quién', tipo: 'opciones', opciones: ['Me debe', 'Le debo'], inicial: "'Me debe'" }, { id: 'motivo', etiqueta: 'De qué', obligatorio: false }], boton: 'Apuntar', al_enviar: [{ anade: 'deudas', fila: { quien: 'quien', euros: 'euros', sentido: 'sentido', motivo: 'motivo', saldada: 'falso' } }] },
        { tipo: 'lista', de: 'vivas', texto: '{quien}', detalle: "{sentido == 'Le debo' ? 'Le debo' : 'Me debe'}{vacio(motivo) ? '' : ' · ' + motivo}", derecha: '{euros(euros)}', tono: "sentido == 'Le debo' ? 'coral' : 'verde'", marca: 'saldada', quitar: true, vacia: 'No hay nada pendiente' },
        { tipo: 'grupo', titulo: 'Ya devuelto', si: 'cuenta(cerradas) > 0', piezas: [{ tipo: 'lista', de: 'cerradas', texto: '{quien}', detalle: '{motivo}', derecha: '{euros(euros)}', marca: 'saldada', quitar: true }] },
      ],
      como_se_usa: 'Dime «Juan me debe 20» y tócalo cuando te lo devuelva.',
    },
    pruebas: [
      { con: { deudas: [{ quien: 'Juan', euros: 20, sentido: 'Me debe', motivo: 'la cena' }, { quien: 'Inés', euros: 7.5, sentido: 'Le debo' }] }, lee: ['Juan', 'Inés', 'A tu favor: 12,50 €', 'la cena'], pasos: [{ marca: 'Juan' }, { lee: ['En contra: 7,50 €', 'Ya devuelto'] }, { envia: 'Apuntar', valores: { quien: 'Leo', euros: 7.5 } }, { lee: ['Estás en paz', 'Leo'] }] },
      { lee: ['Estás en paz', 'No hay nada pendiente'] },
    ],
  },
  {
    id: 'propina_cuenta',
    pide: [
      'Divide la cuenta entre 4', 'Cuánto pagamos cada uno en la cena', 'Calcula la propina', 'Son 87,50 entre cinco con un 10 por ciento de propina',
      'Pagar a escote en el restaurante', 'A cuánto tocamos por cabeza', 'Hemos comido seis y la cuenta es de 142 euros',
    ],
    para: 'Una sola cuenta a partes iguales, con o sin propina. Si cada uno paga lo que ha tomado, cuenta_por_platos.',
    ajusta: { importe: 'el total de la cuenta en euros', personas: 'entre cuántos', propina: 'porcentaje de propina' },
    invento: {
      nombre: 'Dividir la cuenta', icono: '🍽️', resumen: 'A cuánto toca cada uno, con propina o sin ella',
      datos: { importe: 0, personas: 2, propina: 0 },
      calculos: { extra: 'redondea(importe * propina / 100, 2)', total: 'importe + extra', cada_uno: 'personas > 0 ? techo(total / personas * 100) / 100 : 0' },
      cuerpo: { forma: 'texto', texto: '{euros(cada_uno)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{importe > 0 ? (personas == 1 ? 'Pagas tú' : 'Paga cada uno de los ' + personas) : 'Pon cuánto es la cuenta'}", tono: 'luz' },
        fila(numero('importe', 'La cuenta'), { tipo: 'contador', dato: 'personas', etiqueta: 'Personas', min: 1, max: 99 }),
        { tipo: 'deslizador', dato: 'propina', etiqueta: 'Propina', min: 0, max: 25, valor: '{pct(propina)}' },
        fila(cifra('De propina', 'euros(extra)'), cifra('Total', 'euros(total)')),
        { tipo: 'texto', estilo: 'nota', si: 'cada_uno > suelo(cada_uno) y personas > 1', texto: 'Si ponéis {euros(techo(cada_uno))} cada uno, sobran {euros(techo(cada_uno) * personas - total)}.' },
      ],
      como_se_usa: 'Dime «la cuenta son 87 entre cinco» y te digo a cuánto tocáis.',
    },
    pruebas: [
      { con: { importe: 87.5, personas: 4, propina: 10 }, lee: ['24,07 €', '8,75 €', '96,25 €', 'sobran 3,75 €'], pasos: [{ pon: 'Personas', valor: 5 }, { lee: ['19,25 €'] }, { pon: 'Propina', valor: 0 }, { lee: ['17,50 €'] }] },
      { lee: ['0 €', 'Pon cuánto es la cuenta'], pasos: [{ pon: 'La cuenta', valor: 30 }, { pon: 'Personas', valor: 1 }, { lee: ['30 €', 'Pagas tú'] }] },
    ],
  },
  {
    id: 'calcula_iva',
    pide: [
      'Calcula el IVA de 100 euros', 'Cuánto es sin IVA', 'Quítale el IVA a este precio', 'Súmale el 21 por ciento de IVA', 'Precio con impuestos incluidos', 'Cuál es la base imponible de 121 euros',
      'IVA reducido del 10 por ciento',
    ],
    para: 'Poner o quitar el IVA a un precio. Si además hay retención de IRPF (facturas de autónomo), factura_autonomo.',
    ajusta: { importe: 'el precio', iva: 'el tipo: 21, 10, 4 (o 7 de IGIC)', precio_es: '«Sin IVA» para sumárselo o «Con IVA» para quitárselo' },
    invento: {
      nombre: 'Con y sin IVA', icono: '🧾', resumen: 'Pon o quita el IVA a cualquier precio',
      datos: { importe: 100, iva: 21, precio_es: 'Sin IVA' },
      calculos: {
        base: "precio_es == 'Sin IVA' ? importe : redondea(importe / (1 + iva / 100), 2)",
        cuota: "precio_es == 'Sin IVA' ? redondea(importe * iva / 100, 2) : importe - base", sale: "precio_es == 'Sin IVA' ? base + cuota : base",
      },
      cuerpo: { forma: 'texto', texto: '{euros(sale)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{precio_es == 'Sin IVA' ? 'Con el IVA puesto' : 'Sin el IVA'}", tono: 'luz' },
        fila(numero('importe', 'Precio'), cifra('IVA', 'euros(cuota)')),
        { tipo: 'opciones', dato: 'precio_es', etiqueta: 'Ese precio es', opciones: ['Sin IVA', 'Con IVA'] },
        { tipo: 'opciones', dato: 'iva', etiqueta: 'Tipo', opciones: [{ texto: '21 %', valor: 21 }, { texto: '10 %', valor: 10 }, { texto: '4 %', valor: 4 }, { texto: 'IGIC 7 %', valor: 7 }] },
        { tipo: 'texto', estilo: 'nota', texto: "{iva == 21 ? 'General: ropa, tecnología, muebles, casi todo.' : iva == 10 ? 'Reducido: bares, hoteles, transporte y la mayoría de alimentos.' : iva == 4 ? 'Superreducido: pan, leche, huevos, fruta, verdura, libros y medicinas.' : iva == 7 ? 'El general de Canarias, que no tiene IVA.' : 'Al ' + pct(iva)}" },
      ],
      como_se_usa: 'Escribe un precio y di si lleva ya el IVA.',
    },
    pruebas: [
      { con: { importe: 121, precio_es: 'Con IVA' }, lee: ['100 €', '21 €', 'Sin el IVA'], pasos: [{ pon: 'Tipo', valor: 10 }, { lee: ['110 €', '11 €'] }, { pon: 'Precio', valor: 0 }, { lee: ['0 €'] }] },
      { con: { importe: '59,90', iva: 10 }, lee: ['65,89 €', '5,99 €', 'Con el IVA puesto'], pasos: [{ pon: 'Ese precio es', valor: 'Con IVA' }, { lee: ['54,45 €', '5,45 €'] }] },
    ],
  },
  {
    id: 'calcula_descuento',
    pide: [
      'Cuánto se queda con un 30 por ciento de descuento', 'Calculadora de rebajas', 'Vale 80 euros y está rebajado un 25', 'Qué precio tiene con el descuento y el cupón',
      'Cuánto me ahorro en las rebajas', 'Un 20 por ciento menos y luego otro 10', 'Precio final de unas zapatillas en el Black Friday',
    ],
    para: 'Precio final con un descuento (y un segundo cupón encima). Para 3x2 o segunda unidad, comparar_ofertas; para saber qué porcentaje ha subido o bajado un precio, variacion_precio.',
    ajusta: { precio: 'precio antes de rebajar', descuento: 'porcentaje de descuento', cupon: 'segundo descuento que se aplica encima, en %' },
    invento: {
      nombre: 'Rebajas', icono: '🏷️', resumen: 'El precio final con el descuento puesto',
      datos: { precio: 50, descuento: 20, cupon: 0 },
      calculos: { final: 'redondea(precio * (1 - descuento / 100) * (1 - cupon / 100), 2)', ahorro: 'precio - final', real: '100 - (100 - descuento) * (100 - cupon) / 100' },
      cuerpo: { forma: 'texto', texto: '{euros(final)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: 'Te ahorras {euros(ahorro)}', tono: 'verde' },
        numero('precio', 'Precio de antes'),
        { tipo: 'deslizador', dato: 'descuento', etiqueta: 'Descuento', min: 0, max: 100, valor: '{pct(descuento)}' },
        { tipo: 'deslizador', dato: 'cupon', etiqueta: 'Cupón encima', min: 0, max: 50, valor: '{pct(cupon)}' },
        { tipo: 'texto', estilo: 'nota', si: 'cupon > 0 y descuento > 0', texto: 'Un {pct(descuento)} y luego un {pct(cupon)} son un {pct(real)} en total, no un {pct(descuento + cupon)}.' },
      ],
      como_se_usa: 'Escribe el precio y mueve el descuento.',
    },
    pruebas: [
      { con: { precio: 80, descuento: 25 }, lee: ['60 €', 'Te ahorras 20 €'], pasos: [{ pon: 'Cupón encima', valor: 10 }, { lee: ['54 €', 'Te ahorras 26 €', '32,5 % en total, no un 35 %'] }] },
      { con: { precio: 19.99, descuento: 30 }, lee: ['13,99 €', '6 €'], pasos: [{ pon: 'Descuento', valor: 100 }, { lee: ['0 €', '19,99 €'] }] },
    ],
  },
  {
    id: 'cuota_prestamo',
    pide: [
      'Cuánto pagaría de hipoteca al mes', 'Simulador de préstamo', 'Una hipoteca de 180000 a 30 años al 2,5', 'Qué cuota se me queda si pido 12000 euros para el coche',
      'Cuántos intereses voy a pagar al banco', 'Si financio la reforma a cinco años cuánto sale al mes', 'Calcula la letra del piso',
    ],
    para: 'Cuota mensual e intereses de una hipoteca o préstamo a interés fijo. Para una deuda de tarjeta pagando una cantidad fija, salir_de_deuda.',
    ajusta: { capital: 'cuánto se pide', anos: 'a cuántos años (18 meses son 1.5)', interes: 'interés anual en %' },
    invento: {
      nombre: 'Hipoteca y préstamos', icono: '🏠', resumen: 'La cuota de cada mes y los intereses que pagas',
      datos: { capital: 100000, anos: 25, interes: 3 },
      calculos: {
        meses: 'max(1, redondea(anos * 12))', mensual: 'max(0, interes) / 1200', crece: '(1 + mensual) ^ meses',
        cuota: 'mensual > 0 ? capital * mensual * crece / (crece - 1) : capital / meses', total: 'cuota * meses', intereses: 'total - capital',
      },
      cuerpo: { forma: 'texto', texto: '{euros(cuota)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: 'al mes, durante {meses} meses', tono: 'luz' },
        fila(numero('capital', 'Cuánto pides'), numero('interes', 'Interés anual (%)')),
        { tipo: 'contador', dato: 'anos', etiqueta: 'Años', min: 0.5, max: 40 },
        fila(cifra('Intereses', 'euros(redondea(intereses))', 'coral'), cifra('Pagas en total', 'euros(redondea(total))')),
        { tipo: 'grupo', titulo: 'Lo que queda por pagar cada año', piezas: [
          { tipo: 'grafico', forma: 'linea', de: 'rango(0, techo(meses / 12))', etiqueta: '{fila}', valor: 'redondea(max(0, mensual > 0 ? capital * (crece - (1 + mensual) ^ min(meses, fila * 12)) / (crece - 1) : capital * (1 - min(meses, fila * 12) / meses)))', texto: '{euros(redondea(max(0, mensual > 0 ? capital * (crece - (1 + mensual) ^ min(meses, fila * 12)) / (crece - 1) : capital * (1 - min(meses, fila * 12) / meses))))}' },
        ] },
        { tipo: 'texto', estilo: 'nota', texto: 'A interés fijo y sin contar seguros ni gastos de abrirlo.' },
      ],
      como_se_usa: 'Cambia la cantidad, los años o el interés y mira la cuota.',
    },
    pruebas: [
      { con: { capital: 100000, anos: 25, interes: 3 }, lee: ['474,21 €', 'durante 300 meses', '42.263 €', '142.263 €'], pasos: [{ pon: 'Interés anual (%)', valor: 0 }, { lee: ['333,33 €', 'Intereses: 0 €'] }] },
      { con: { capital: 12000, anos: 1, interes: 0 }, lee: ['1000 €', '12 meses'], pasos: [{ pon: 'Cuánto pides', valor: 0 }, { lee: ['0 €'] }] },
    ],
  },
  {
    id: 'interes_compuesto',
    pide: [
      'Calcula el interés compuesto', 'Si invierto 200 euros al mes cuánto tendré en 20 años', 'Cuánto dinero juntaría metiendo mis ahorros en un fondo al 5 por ciento',
      'Cómo crecen mis ahorros con los años', 'Simular una inversión a largo plazo', 'Plan de jubilación: qué capital tendría', 'Qué pasa si dejo 10000 euros en una cuenta remunerada',
    ],
    para: 'Cuánto se junta con el tiempo ahorrando o invirtiendo con una rentabilidad anual. No dice en qué invertir ni sigue la bolsa.',
    ajusta: { capital: 'con cuánto empieza', aporte: 'cuánto añade cada mes', anos: 'durante cuántos años', interes: 'rentabilidad anual en %' },
    invento: {
      nombre: 'Ahorro que crece', icono: '🌱', resumen: 'Cuánto tendrás si dejas crecer tus ahorros',
      datos: { capital: 1000, aporte: 100, anos: 10, interes: 4 },
      calculos: {
        mensual: 'interes / 1200', meses: 'anos * 12', crece: '(1 + mensual) ^ meses', final: 'capital * crece + aporte * (mensual > 0 ? (crece - 1) / mensual : meses)',
        puesto: 'capital + aporte * meses', gana: 'final - puesto',
      },
      cuerpo: { forma: 'texto', texto: '{euros(redondea(final))}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "dentro de {anos} {anos == 1 ? 'año' : 'años'}", tono: 'luz' },
        fila(numero('capital', 'Empiezas con'), numero('aporte', 'Añades al mes')),
        fila({ tipo: 'contador', dato: 'anos', etiqueta: 'Años', min: 1, max: 50 }, { tipo: 'contador', dato: 'interes', etiqueta: 'Interés (%)', min: 0, max: 20, paso: 0.5 }),
        fila(cifra('Pones tú', 'euros(redondea(puesto))'), cifra('Ganas', 'euros(redondea(gana))', 'verde')),
        { tipo: 'grupo', titulo: 'Año a año', piezas: [{ tipo: 'grafico', forma: 'linea', de: 'rango(0, anos)', etiqueta: '{fila}', valor: 'redondea(capital * (1 + mensual) ^ (fila * 12) + aporte * (mensual > 0 ? ((1 + mensual) ^ (fila * 12) - 1) / mensual : fila * 12))', texto: '{euros(redondea(capital * (1 + mensual) ^ (fila * 12) + aporte * (mensual > 0 ? ((1 + mensual) ^ (fila * 12) - 1) / mensual : fila * 12)))}' }] },
        { tipo: 'texto', estilo: 'nota', texto: 'Es una cuenta, no una promesa: no descuenta impuestos, comisiones ni la subida de precios.' },
      ],
      como_se_usa: 'Dime cuánto pones al mes y durante cuántos años.',
    },
    pruebas: [
      { con: { capital: 1000, aporte: 0, anos: 1, interes: 12 }, lee: ['1127 €', 'dentro de 1 año', 'Ganas: 127 €'] },
      { con: { capital: 1000, aporte: 100, anos: 1, interes: 0 }, lee: ['2200 €', 'Ganas: 0 €'], pasos: [{ pon: 'Años', valor: 2 }, { lee: ['3400 €', 'dentro de 2 años'] }] },
    ],
  },
  {
    id: 'suscripciones',
    pide: [
      'Cuánto me gasto en suscripciones', 'Apunta Netflix 13,99, Spotify 11,99 y el gimnasio 35', 'Todos mis pagos mensuales de plataformas', 'Quiero darme de baja de cosas, ayúdame a ver cuánto ahorro',
      'Control de las cuotas que pago cada mes y cada año', 'Qué me cuestan al año las apps que tengo contratadas',
    ],
    para: 'Suscripciones y cuotas que se repiten: cuánto suman al mes y al año, y cuánto se ahorra quitando algunas. Para facturas con fecha de vencimiento, facturas_vencen.',
    ajusta: { cuotas: 'las suscripciones: [{"que":"Netflix","euros":13.99,"cada":"Mes"}]; cada es Semana, Mes, Trimestre o Año' },
    invento: {
      nombre: 'Mis suscripciones', icono: '🔁', resumen: 'Lo que pagas en cuotas, al mes y al año',
      datos: { cuotas: [] },
      calculos: {
        todas_ano: "mapa(cuotas, fuera_ ? 0 : euros * (cada == 'Semana' ? 52 : cada == 'Trimestre' ? 4 : cada == 'Año' ? 1 : 12))", al_ano: 'suma(todas_ano)',
        ahorro: "suma(filtra(cuotas, fuera_), euros * (cada == 'Semana' ? 52 : cada == 'Trimestre' ? 4 : cada == 'Año' ? 1 : 12))",
      },
      cuerpo: { forma: 'texto', texto: '{euros(al_ano / 12)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: 'al mes, que son {euros(al_ano)} al año', tono: 'luz' },
        { tipo: 'texto', si: 'ahorro > 0', texto: 'Sin las tachadas te ahorras {euros(ahorro)} al año.', tono: 'verde' },
        { tipo: 'lista', de: "ordena(cuotas, -euros * (cada == 'Semana' ? 52 : cada == 'Trimestre' ? 4 : cada == 'Año' ? 1 : 12))", texto: '{que}', detalle: "{cada == 'Semana' ? 'Cada semana' : cada == 'Trimestre' ? 'Cada tres meses' : cada == 'Año' ? 'Una vez al año' : 'Cada mes'}", derecha: '{euros(euros)}', marca: 'fuera_', quitar: true, vacia: 'Apunta tu primera suscripción' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Cuál' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }, { id: 'cada', etiqueta: 'Se paga cada', tipo: 'opciones', opciones: ['Semana', 'Mes', 'Trimestre', 'Año'], inicial: "'Mes'" }], boton: 'Añadir', al_enviar: [{ anade: 'cuotas', fila: { que: 'que', euros: 'euros', cada: 'cada', fuera_: 'falso' } }] },
      ],
      como_se_usa: 'Dime «añade Netflix, 13,99 al mes» y tacha las que quitarías para ver cuánto ahorras.',
    },
    pruebas: [
      { con: { cuotas: [{ que: 'Música', euros: 10, cada: 'Mes' }, { que: 'Dominio', euros: 24, cada: 'Año' }, { que: 'Gimnasio', euros: 90, cada: 'Trimestre' }] }, lee: ['Música', 'Dominio', '42 €', '504 € al año'], pasos: [{ marca: 'Gimnasio' }, { lee: ['12 €', '144 € al año', 'te ahorras 360 € al año'] }, { envia: 'Añadir', valores: { que: 'Periódico', euros: 1.5, cada: 'Semana' } }, { lee: ['18,50 €', '222 € al año'] }] },
      { con: { cuotas: [{ que: 'Cine', euros: '9,99' }] }, lee: ['9,99 €', 'Cada mes'] },
      { lee: ['0 €', 'Apunta tu primera'] },
    ],
  },
  {
    id: 'sueldo_hora',
    pide: [
      'Cuánto cobro por hora', 'A cuánto me sale la hora de trabajo', 'Gano 1500 euros netos en 14 pagas, cuánto es la hora', 'Cuántas horas tengo que trabajar para comprarme un móvil',
      'Mi salario por hora trabajando 30 horas a la semana', 'Cuánto tiempo de curro cuesta un capricho de 200 euros',
    ],
    para: 'Lo que se gana por hora a partir del sueldo neto, y cuántas horas de trabajo cuesta comprar algo. No calcula el neto a partir del bruto.',
    ajusta: { sueldo: 'lo que cobra en cada paga, neto', pagas: '12 o 14', horas: 'horas a la semana', capricho: 'precio de lo que quiere comprar' },
    invento: {
      nombre: 'Mi hora de trabajo', icono: '⏳', resumen: 'Lo que ganas por hora y lo que te cuestan las cosas',
      datos: { sueldo: 1500, pagas: 14, horas: 40, capricho: 100 },
      calculos: { por_ano: 'sueldo * pagas', por_hora: 'horas > 0 ? por_ano / (horas * 52) : 0', cuesta: 'por_hora > 0 ? capricho / por_hora : 0', jornadas: 'horas > 0 ? cuesta / (horas / 5) : 0' },
      cuerpo: { forma: 'texto', texto: '{euros(por_hora)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: 'ganas cada hora', tono: 'luz' },
        fila(numero('sueldo', 'Neto en cada paga'), { tipo: 'contador', dato: 'horas', etiqueta: 'Horas/semana', min: 1, max: 80 }),
        { tipo: 'opciones', dato: 'pagas', etiqueta: 'Pagas al año', opciones: [12, 14, 15, 16] },
        { tipo: 'grupo', titulo: '¿Cuánto trabajo cuesta?', piezas: [
          fila(numero('capricho', 'Precio'), { tipo: 'cifra', etiqueta: 'Son', valor: "num(redondea(cuesta, 1)) + ' h'", tono: 'coral' }),
          { tipo: 'texto', estilo: 'nota', si: 'jornadas >= 1', texto: "Unos {num(redondea(jornadas, 1))} días de trabajo." },
        ] },
      ],
      como_se_usa: 'Pon lo que cobras y te digo a cuánto sale tu hora.',
    },
    pruebas: [
      { con: { sueldo: 1560, pagas: 12, horas: 40, capricho: 90 }, lee: ['9 €', '10 h', '1,3 días'], pasos: [{ pon: 'Precio', valor: 9 }, { lee: ['1 h', { no: 'días de trabajo' }] }, { pon: 'Horas/semana', valor: 20 }, { lee: ['18 €', '0,5 h'] }] },
      { con: { sueldo: 0 }, lee: ['0 €', '0 h'] },
    ],
  },
  {
    id: 'comparar_ofertas',
    pide: [
      'Qué sale mejor, 3x2 o la segunda unidad al 70', 'Compara dos ofertas del súper', 'Me conviene el 2x1 o el 30 por ciento de descuento', 'Cuánto pago si llevo 4 con la segunda a mitad de precio',
      'Calculadora de promociones', 'Cuál es la mejor oferta para comprar seis unidades',
    ],
    para: 'Qué promoción interesa más sobre el mismo producto: 2x1, 3x2, segunda unidad o descuento directo. Para comparar envases de distinto tamaño, precio_por_kilo.',
    ajusta: { precio: 'precio de una unidad', unidades: 'cuántas se quieren', oferta_a: 'la primera, escrita como en ofertas: «3x2», «2ª al -70 %», «Sin oferta»…', oferta_b: 'la segunda, igual', directo: 'el porcentaje de «Descuento»' },
    invento: {
      nombre: 'Qué oferta gana', icono: '⚖️', resumen: 'Compara dos promociones y mira cuál te sale mejor',
      datos: {
        precio: 10, unidades: 3, oferta_a: '3x2', oferta_b: '2ª al -70 %', directo: 25,
        ofertas: [{ nombre: 'Sin oferta', lleva: 1, paga: 1 }, { nombre: '2x1', lleva: 2, paga: 1 }, { nombre: '3x2', lleva: 3, paga: 2 }, { nombre: '4x3', lleva: 4, paga: 3 }, { nombre: '2ª al -50 %', lleva: 2, paga: 1.5 }, { nombre: '2ª al -70 %', lleva: 2, paga: 1.3 }, { nombre: 'Descuento', lleva: 1, paga: 0 }],
      },
      calculos: {
        precios: "mapa(ofertas, precio * (nombre == 'Descuento' ? unidades * (1 - directo / 100) : suelo(unidades / lleva) * paga + resto(unidades, lleva)))",
        coste_a: 'redondea(precios[posicion(ofertas, nombre == oferta_a)], 2)', coste_b: 'redondea(precios[posicion(ofertas, nombre == oferta_b)], 2)',
      },
      cuerpo: { forma: 'balanza', izquierda: 'coste_a', derecha: 'coste_b', nombre_izquierda: '{oferta_a}', nombre_derecha: '{oferta_b}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{coste_a == coste_b ? 'Te da igual: ' + euros(coste_a) : (coste_a < coste_b ? 'Mejor ' + oferta_a : 'Mejor ' + oferta_b) + ': ahorras ' + euros(abs(coste_a - coste_b))}", tono: 'verde' },
        fila(numero('precio', 'Precio de uno'), { tipo: 'contador', dato: 'unidades', etiqueta: 'Te llevas', min: 1, max: 99 }),
        { tipo: 'opciones', dato: 'oferta_a', etiqueta: 'Esta oferta', opciones: 'ofertas.nombre' },
        { tipo: 'opciones', dato: 'oferta_b', etiqueta: 'O esta otra', opciones: 'ofertas.nombre' },
        { tipo: 'contador', dato: 'directo', etiqueta: 'Descuento (%)', min: 0, max: 100, paso: 5, si: "oferta_a == 'Descuento' o oferta_b == 'Descuento'" },
      ],
      como_se_usa: 'Elige las dos ofertas y cuántas unidades te llevas.',
    },
    pruebas: [
      { con: { precio: 10, unidades: 3, oferta_a: '3x2', oferta_b: '2ª al -70 %' }, lee: ['20 23', 'Mejor 3x2: ahorras 3 €'], pasos: [{ pon: 'Te llevas', valor: 2 }, { lee: ['20 13', 'Mejor 2ª al -70 %: ahorras 7 €'] }, { pon: 'Te llevas', valor: 1 }, { lee: ['Te da igual: 10 €'] }] },
      { con: { precio: 4, unidades: 4, oferta_a: '2x1', oferta_b: 'Descuento', directo: 30 }, lee: ['8 11.2', 'Mejor 2x1: ahorras 3,20 €'] },
    ],
  },
  {
    id: 'gastos_categorias',
    pide: [
      'En qué se me va el dinero, mis gastos por categoría', 'Quiero apuntar mis gastos del día a día', 'Un registro de gastos por categorías', 'Apunta que he gastado 20 en gasolina', 'Cuánto llevo gastado este mes',
      'Hazme una gráfica de mis gastos personales', 'Lleva la contabilidad de la casa',
    ],
    para: 'Apuntar los gastos propios por categoría y ver en qué se va el dinero cada mes. Sin topes (eso es presupuesto_mes) y para una sola persona o casa.',
    ajusta: { categorias: 'solo si dice cuáles quiere: ["Comida","Coche"]', gastos: 'los que ya diga: [{"que":"Gasolina","euros":20,"categoria":"Transporte","dia":"$hoy"}]' },
    invento: {
      nombre: 'Mis gastos', icono: '💸', resumen: 'Apunta tus gastos y mira en qué se te va el dinero',
      datos: { categorias: ['Súper', 'Casa', 'Transporte', 'Bares', 'Ropa', 'Salud', 'Ocio', 'Otros'], gastos: [], cuando: 'Este mes' },
      calculos: {
        mes_visto: "trozo(cuando == 'Mes pasado' ? suma_meses(hoy(), -1) : hoy(), 0, 7)", vistos: "filtra(gastos, cuando == 'Todo' o trozo(vacio(dia) ? hoy() : dia, 0, 7) == mes_visto)",
        total: 'suma(vistos, euros)', con_gasto: 'ordena(filtra(unicos(vistos.categoria), suma(vistos, categoria == fuera.fila ? euros : 0) > 0), -suma(vistos, categoria == fuera.fila ? euros : 0))',
      },
      cuerpo: { forma: 'texto', texto: '{euros(total)}' },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Apuntar', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }, { id: 'categoria', etiqueta: 'Categoría', tipo: 'opciones', opciones: 'categorias' }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Apuntar', en: 'gastos' },
          ] },
          { titulo: 'En qué se va', piezas: [
            { tipo: 'opciones', dato: 'cuando', opciones: ['Este mes', 'Mes pasado', 'Todo'] },
            { tipo: 'grafico', forma: 'tarta', de: 'con_gasto', etiqueta: '{fila}', valor: 'suma(vistos, categoria == fuera.fila ? euros : 0)', texto: '{euros(suma(vistos, categoria == fuera.fila ? euros : 0))}', si: 'total > 0' },
            { tipo: 'lista', de: "ordena(filtra(gastos, cuando == 'Todo' o trozo(vacio(dia) ? hoy() : dia, 0, 7) == mes_visto), -dias_entre('2000-01-01', vacio(dia) ? hoy() : dia))", texto: '{que}', detalle: '{categoria} · {fecha(vacio(dia) ? hoy() : dia)}', derecha: '{euros(euros)}', quitar: true, vacia: 'No hay gastos apuntados' },
          ] },
          { titulo: 'Categorías', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nueva', etiqueta: 'Categoría nueva' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(categorias, nueva)', haz: [{ anade: 'categorias', valor: 'nueva' }] }] },
            { tipo: 'lista', de: 'categorias', texto: '{fila}', quitar: true },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «he gastado 12 en el súper» y lo apunto.',
    },
    pruebas: [
      { con: { gastos: [{ que: 'Gasolina', euros: 20, categoria: 'Transporte' }] }, lee: ['20 €', 'Transporte 20 €', 'Gasolina'], pasos: [{ envia: 'Apuntar', valores: { que: 'Fruta', euros: 12.4, categoria: 'Súper' } }, { envia: 'Apuntar', valores: { que: 'Metro', euros: 2.6, categoria: 'Transporte' } }, { lee: ['35 €', 'Transporte 22,60 €, Súper 12,40 €'] }, { quita: 'Gasolina' }, { lee: ['15 €', 'Súper 12,40 €, Transporte 2,60 €'] }, { pon: '', valor: 'Mes pasado' }, { lee: ['0 €', 'No hay gastos apuntados'] }] },
      { con: { categorias: ['Perro', 'Coche'] }, lee: ['Perro', 'Coche', { no: 'Bares' }], pasos: [{ envia: 'Añadir', valores: { nueva: 'Huerto' } }, { lee: ['Huerto'] }] },
    ],
  },
  {
    id: 'paga_ninos',
    pide: [
      'La paga semanal de los niños', 'Lleva la hucha de mis hijos', 'Cuánto dinero tiene ahorrado cada niño', 'Le doy 5 euros a la semana a Leo y 3 a Vera, apúntalo',
      'Mi hija se ha gastado 4 euros de su paga', 'Un banco para los peques de la casa',
    ],
    para: 'La paga de los hijos: cuánto recibe cada uno, cuánto ha gastado y cuánto le queda guardado.',
    ajusta: { ninos: 'los hijos, su paga y lo que ya tienen: [{"nombre":"Leo","paga":5,"hucha":0}]' },
    invento: {
      nombre: 'La paga de los peques', icono: '🧒', resumen: 'La paga y la hucha de cada niño',
      datos: { ninos: [{ nombre: 'Peque 1', paga: 5, hucha: 0 }, { nombre: 'Peque 2', paga: 5, hucha: 0 }], apuntes: [] },
      acciones: {
        dar_la_paga: [{ cada: 'ninos', haz: [{ anade: 'apuntes', al_principio: true, fila: { quien: 'nombre', euros: 'paga', que: "'La paga'", dia: 'hoy()' } }, { pon: 'ninos', fila: 'indice', campo: 'hucha', valor: 'hucha + paga' }] }, { suena: 'bien' }],
        apuntar: [
          { anade: 'apuntes', al_principio: true, fila: { quien: 'quien', euros: "tipo == 'Gasta' ? -euros : euros", que: "vacio(que) ? tipo : que", dia: 'hoy()' } },
          { pon: 'ninos', fila: 'posicion(ninos, nombre == quien)', campo: 'hucha', valor: 'busca(ninos, nombre == quien).hucha + apuntes[0].euros' },
        ],
      },
      cuerpo: { forma: 'montones', de: 'ninos', valor: 'hucha', etiqueta: '{nombre}', texto: '{euros(hucha)}' },
      pantalla: [
        { tipo: 'boton', texto: 'Dar la paga a todos', haz: 'dar_la_paga', estilo: 'principal', activo: 'suma(ninos, paga) > 0' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Apuntar', piezas: [
            { tipo: 'formulario', campos: [{ id: 'quien', etiqueta: 'Quién', tipo: 'opciones', opciones: 'ninos.nombre' }, { id: 'tipo', etiqueta: 'Qué ha hecho', tipo: 'opciones', opciones: ['Gasta', 'Recibe'], inicial: "'Gasta'" }, { id: 'que', etiqueta: 'En qué', obligatorio: false }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }], boton: 'Apuntar', al_enviar: 'apuntar' },
          ] },
          { titulo: 'Historial', piezas: [{ tipo: 'lista', de: 'apuntes', texto: '{quien}: {que}', detalle: '{fecha(dia)}', derecha: "{euros > 0 ? '+' : ''}{euros(euros)}", al_quitar: [{ pon: 'ninos', fila: 'posicion(ninos, nombre == quien)', campo: 'hucha', valor: 'busca(ninos, nombre == quien).hucha - euros' }, { quita: 'apuntes', fila: 'indice' }], vacia: 'Aún no hay nada apuntado' }] },
          { titulo: 'Niños', piezas: [
            { tipo: 'repite', de: 'ninos', piezas: [fila({ tipo: 'campo', dato: 'fila.nombre', etiqueta: 'Nombre' }, { tipo: 'campo', dato: 'fila.paga', etiqueta: 'Su paga', formato: 'numero' }), { tipo: 'boton', texto: 'Quitar a {nombre}', haz: [{ quita: 'ninos', fila: 'indice' }], estilo: 'suave' }], vacia: 'Añade a un niño' },
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otro niño' }, { id: 'paga', etiqueta: 'Su paga', tipo: 'numero', inicial: '5' }], boton: 'Añadir', al_enviar: [{ anade: 'ninos', fila: { nombre: 'nombre', paga: 'paga', hucha: '0' } }] },
          ] },
        ] },
      ],
      como_se_usa: 'Toca dar la paga cada semana, o dime «Leo se ha gastado 4 euros en cromos».',
    },
    pruebas: [
      { con: { ninos: [{ nombre: 'Leo', paga: 5 }, { nombre: 'Vera', paga: 3, hucha: 10 }] }, lee: ['Leo 0 €', 'Vera 10 €'], pasos: [{ pulsa: 'Dar la paga a todos' }, { lee: ['Leo 5 €', 'Vera 13 €'] }, { envia: 'Apuntar', valores: { quien: 'Leo', euros: 1.5, que: 'Cromos' } }, { lee: ['Leo 3,50 €', 'Leo: Cromos', '-1,50 €'] }, { quita: 'Cromos' }, { lee: ['Leo 5 €'] }, { envia: 'Apuntar', valores: { quien: 'Vera', tipo: 'Recibe', euros: 20 } }, { lee: ['Vera 33 €'] }] },
    ],
  },
  {
    id: 'bote_comun',
    pide: [
      'Un bote común para la peña', 'Ponemos 20 euros cada uno en el fondo', 'Cuánto queda en el bote', 'Lleva las cuentas del fondo del grupo', 'Quién falta por poner dinero en el bote', 'Vamos a salir de tapas con bote',
    ],
    para: 'Un bote al que todos ponen dinero y del que se paga: cuánto queda y cuánto ha puesto cada uno. Si paga cada vez uno distinto y luego se ajustan cuentas, gastos_viaje.',
    ajusta: { gente: 'quiénes ponen: [{"nombre":"Ana","puesto":0}]', cuota: 'cuánto pone cada uno en cada ronda', gastos: 'lo ya pagado del bote: [{"que":"Cena","euros":30}]' },
    invento: {
      nombre: 'El bote', icono: '🫙', resumen: 'Lo que pone cada uno y lo que queda',
      datos: { gente: [{ nombre: 'Persona 1', puesto: 0 }, { nombre: 'Persona 2', puesto: 0 }, { nombre: 'Persona 3', puesto: 0 }], cuota: 20, gastos: [] },
      calculos: { metido: 'suma(gente, puesto)', gastado: 'suma(gastos, euros)', queda: 'metido - gastado' },
      acciones: { ponen_todos: [{ cada: 'gente', haz: [{ pon: 'gente', fila: 'indice', campo: 'puesto', valor: 'puesto + cuota' }] }, { suena: 'bien' }] },
      cuerpo: { forma: 'medidor', valor: 'queda', max: 'metido', texto: "{queda < 0 ? 'Faltan ' + euros(-queda) : 'Quedan ' + euros(queda)}" },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Poner', piezas: [
            { tipo: 'contador', dato: 'cuota', etiqueta: 'Cada uno pone', min: 1, max: 1000, paso: 5 },
            { tipo: 'boton', texto: 'Ponen todos {euros(cuota)}', haz: 'ponen_todos', estilo: 'principal', activo: 'cuenta(gente) > 0' },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', detalle: 'Toca si pone {euros(cuota)}', derecha: '{euros(puesto)}', toca: [{ pon: 'gente', fila: 'indice', campo: 'puesto', valor: 'puesto + cuota' }], quitar: true, vacia: 'Añade a la gente en la última pestaña' },
          ] },
          { titulo: 'Gastar', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué se paga' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }], boton: 'Pagar del bote', en: 'gastos' },
            { tipo: 'lista', de: 'gastos', texto: '{que}', derecha: '{euros(euros)}', quitar: true, vacia: 'Aún no se ha gastado nada' },
          ] },
          { titulo: 'Gente', piezas: [
            { tipo: 'texto', si: 'queda > 0 y cuenta(gente) > 0', texto: 'Si se reparte lo que queda, a cada uno le tocan {euros(suelo(queda / cuenta(gente) * 100) / 100)}.' },
            { tipo: 'repite', de: 'gente', piezas: [fila({ tipo: 'campo', dato: 'fila.nombre', etiqueta: 'Nombre' }, { tipo: 'campo', dato: 'fila.puesto', etiqueta: 'Ha puesto', formato: 'numero' })] },
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Alguien más' }], boton: 'Añadir', al_enviar: [{ anade: 'gente', fila: { nombre: 'nombre', puesto: '0' } }] },
          ] },
        ] },
      ],
      como_se_usa: 'Toca «Ponen todos» y luego dime lo que se va pagando.',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Leo', 'Eva'], cuota: 20 }, lee: ['Quedan 0 €', 'Ana'], pasos: [{ pulsa: 'Ponen todos 20 €' }, { lee: ['Quedan 60 €', '20 €'] }, { envia: 'Pagar del bote', valores: { que: 'Tapas', euros: 35.5 } }, { lee: ['Quedan 24,50 €', 'le tocan 8,16 €'] }, { toca: 'Ana' }, { lee: ['Quedan 44,50 €', '40 €'] }, { envia: 'Pagar del bote', valores: { que: 'Taxi', euros: 50 } }, { lee: ['Faltan 5,50 €'] }] },
    ],
  },
  {
    id: 'piso_compartido',
    pide: [
      'Gastos del piso compartido', 'Repartir el alquiler y las facturas entre los compañeros', 'Somos tres en el piso y pagamos 900 de alquiler más luz e internet', 'Quién ha pagado ya su parte del alquiler este mes',
      'Cuánto le toca a cada compi de piso', 'Las cuentas de la casa con mis compañeros',
    ],
    para: 'Los gastos fijos de un piso cada mes, cuánto toca a cada compañero y quién ha pagado ya su parte. Para gastos sueltos que adelanta uno u otro, gastos_viaje.',
    ajusta: { gente: 'los compañeros: [{"nombre":"Ana"}]', recibos: 'los gastos del mes: [{"que":"Alquiler","euros":900}]' },
    invento: {
      nombre: 'El piso', icono: '🏘️', resumen: 'Lo que toca pagar a cada compañero este mes',
      datos: { gente: [{ nombre: 'Compi 1', pagado: false }, { nombre: 'Compi 2', pagado: false }, { nombre: 'Compi 3', pagado: false }], recibos: [{ que: 'Alquiler', euros: 0 }, { que: 'Luz', euros: 0 }, { que: 'Agua', euros: 0 }, { que: 'Internet', euros: 0 }] },
      calculos: { total: 'suma(recibos, euros)', parte_de: 'cuenta(gente) > 0 ? techo(total / cuenta(gente) * 100) / 100 : 0', faltan: 'cuenta(gente, no pagado)' },
      acciones: { mes_nuevo: [{ cada: 'gente', haz: [{ pon: 'gente', fila: 'indice', campo: 'pagado', valor: 'falso' }] }] },
      cuerpo: { forma: 'texto', texto: '{euros(parte_de)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{total == 0 ? 'Pon los recibos del mes' : faltan == 0 ? 'Todos han pagado' : 'cada uno, de ' + euros(total) + ' en total'}", tono: "total > 0 y faltan == 0 ? 'verde' : 'luz'" },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Recibos', piezas: [
            { tipo: 'repite', de: 'recibos', piezas: [{ tipo: 'fila', piezas: [{ tipo: 'campo', dato: 'fila.euros', etiqueta: '{que}', formato: 'numero' }, { tipo: 'boton', texto: 'Quitar', haz: [{ quita: 'recibos', fila: 'indice' }], estilo: 'suave' }] }], vacia: 'No hay recibos' },
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otro recibo' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }], boton: 'Añadir recibo', en: 'recibos' },
          ] },
          { titulo: 'Quién ha pagado', piezas: [
            { tipo: 'lista', de: 'gente', texto: '{nombre}', derecha: '{euros(parte_de)}', marca: 'pagado', quitar: true, vacia: 'Añade a tus compañeros' },
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Compañero nuevo' }], boton: 'Añadir', al_enviar: [{ anade: 'gente', fila: { nombre: 'nombre', pagado: 'falso' } }] },
            { tipo: 'boton', texto: 'Empezar mes nuevo', haz: 'mes_nuevo', estilo: 'suave', activo: 'alguna(gente, pagado)' },
          ] },
        ] },
      ],
      como_se_usa: 'Pon los recibos del mes y toca a cada uno cuando pague.',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Leo', 'Eva'], recibos: [{ que: 'Alquiler', euros: 900 }, { que: 'Luz', euros: 70 }] }, lee: ['323,34 €', '970 € en total', 'Ana'], pasos: [{ marca: 'Ana' }, { marca: 'Leo' }, { marca: 'Eva' }, { lee: ['Todos han pagado'] }, { pulsa: 'Empezar mes nuevo' }, { lee: ['cada uno, de 970 €'] }, { envia: 'Añadir recibo', valores: { que: 'Internet', euros: 50 } }, { lee: ['340 €'] }] },
      { lee: ['0 €', 'Pon los recibos'] },
    ],
  },
  {
    id: 'facturas_vencen',
    pide: [
      'Avísame de las facturas que tengo que pagar', 'Recibos y fechas de vencimiento', 'Tengo que pagar el seguro el día 15, apúntalo', 'Qué pagos me vienen pronto', 'Calendario de pagos de impuestos y recibos', 'Que no se me pase pagar el IBI',
    ],
    para: 'Lo que tengo que pagar yo, con fecha límite: qué vence pronto, con aviso el día antes, y qué está pagado. Lo que me deben los clientes, facturas_cobros; cuotas de plataformas y cuánto suman, suscripciones.',
    ajusta: { pagos: 'los pagos: [{"que":"Seguro","euros":320,"vence":"AAAA-MM-DD","repite_":"No"}]; repite_ es No, Cada mes o Cada año' },
    invento: {
      nombre: 'Pagos con fecha', icono: '📅', resumen: 'Lo que tienes que pagar y cuándo vence',
      datos: { pagos: [] },
      calculos: { pendientes: "ordena(filtra(pagos, no pagado), vacio(vence) ? '9999' : vence)", hechos: 'filtra(pagos, pagado)', debe: 'suma(pendientes, euros)', primero: 'cuenta(pendientes) > 0 ? pendientes[0] : nada' },
      acciones: {
        apuntar: [
          { anade: 'pagos', fila: { que: 'que', euros: 'euros', vence: 'vence', repite_: 'repite_', pagado: 'falso' } },
          { si: 'dias_entre(hoy(), vence) >= 2 y dias_entre(hoy(), vence) <= 30', haz: [{ avisa: 'Mañana vence {que}: {euros(euros)}', minutos: '(dias_entre(hoy(), vence) - 1) * 1440' }] },
        ],
        pagar: [
          { pon: 'pagos', fila: 'fila', campo: 'pagado', valor: 'verdadero' },
          { si: "repite_ == 'Cada mes' o repite_ == 'Cada año'", haz: [{ anade: 'pagos', fila: { que: 'que', euros: 'euros', vence: "suma_meses(vence, repite_ == 'Cada mes' ? 1 : 12)", repite_: 'repite_', pagado: 'falso' } }] },
          { suena: 'bien' },
        ],
      },
      cuerpo: { forma: 'texto', texto: '{euros(debe)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(pendientes) == 0 ? 'No tienes nada por pagar' : 'por pagar. Lo primero: ' + primero.que}", tono: 'luz' },
        { tipo: 'lista', de: 'pendientes', texto: '{que}', detalle: "{vacio(vence) ? 'Sin fecha' : vence < hoy() ? 'Venció el ' + fecha(vence) : vence == hoy() ? 'Vence hoy' : fecha(vence) + ', en ' + dias_entre(hoy(), vence) + (dias_entre(hoy(), vence) == 1 ? ' día' : ' días')}", derecha: '{euros(euros)}', tono: "vacio(vence) ? 'normal' : dias_entre(hoy(), vence) < 0 ? 'coral' : dias_entre(hoy(), vence) <= 7 ? 'amarillo' : 'normal'", toca: 'pagar', quitar: true, vacia: 'Apunta el próximo pago' },
        { tipo: 'texto', estilo: 'nota', si: 'cuenta(pendientes) > 0', texto: 'Cuando pagues algo, tócalo.' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué hay que pagar' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }, { id: 'vence', etiqueta: 'Vence el', tipo: 'fecha' }, { id: 'repite_', etiqueta: 'Se repite', tipo: 'opciones', opciones: ['No', 'Cada mes', 'Cada año'], inicial: "'No'" }], boton: 'Apuntar', al_enviar: 'apuntar' },
        { tipo: 'grupo', titulo: 'Pagado', si: 'cuenta(hechos) > 0', piezas: [{ tipo: 'lista', de: 'invierte(hechos)', texto: '{que}', detalle: '{fecha(vence)}', derecha: '{euros(euros)}', quitar: true }] },
      ],
      como_se_usa: 'Dime qué hay que pagar y qué día. Te aviso el día antes si falta menos de un mes.',
    },
    pruebas: [
      { con: { pagos: [{ que: 'Seguro', euros: 320, vence: '$hoy+20' }, { que: 'Luz', euros: 61.3, vence: '$hoy+3', repite_: 'Cada mes' }] }, lee: ['381,30 €', 'Lo primero: Luz', 'en 3 días', 'en 20 días'], pasos: [{ toca: 'Seguro' }, { lee: ['61,30 €', 'Pagado'] }, { toca: 'Luz' }, { lee: ['61,30 €', 'Lo primero: Luz', { no: 'en 3 días' }] }] },
      { con: { pagos: [{ que: 'Multa', euros: 100, vence: '$hoy-2' }] }, lee: ['Venció el'] },
      { lee: ['0 €', 'No tienes nada por pagar'], pasos: [{ envia: 'Apuntar', valores: { que: 'IBI', euros: 210, vence: '2020-01-01' } }, { lee: ['210 €', 'Venció el 1 ene 2020'] }] },
    ],
  },
  {
    id: 'cambio_divisas',
    pide: [
      'Cambia de euros a dólares', 'Conversor de divisas', 'Cuánto son 5000 yenes en euros si el cambio está a 160', 'Estoy en Londres, pásame las libras a euros', 'Calculadora de moneda para el viaje', 'A cuánto me sale en euros con la comisión de la tarjeta', 'El euro está a 1,08, calcula', 'Una chuleta de precios en coronas, que me lío con los de allí',
    ],
    para: 'Pasar de euros a otra moneda y al revés con el cambio apuntado a mano. No sabe el cambio de hoy.',
    ajusta: { moneda: 'nombre de la moneda en plural: «dólares»', cambio: 'cuántas unidades dan por 1 euro (si dice cuántos euros vale la moneda, 1 dividido por eso); 0 si no lo dice', importe: 'cuánto quiere pasar', desde: '«A euros» si tiene la otra moneda y quiere saber cuántos euros son; «Desde euros» al revés', comision: 'comisión del banco en %' },
    invento: {
      nombre: 'Cambio de moneda', icono: '💱', resumen: 'Pasa a euros, y al revés, con el cambio que pongas',
      datos: { moneda: 'dólares', cambio: 0, importe: 10, desde: 'A euros', comision: 0 },
      calculos: { quita: '1 - comision / 100', sale: "cambio > 0 ? (desde == 'A euros' ? importe / cambio * (1 + comision / 100) : importe * cambio * quita) : 0" },
      cuerpo: { forma: 'texto', texto: "{desde == 'A euros' ? euros(sale) : num(redondea(sale, 2))}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cambio > 0 ? (desde == 'A euros' ? num(importe) + ' ' + moneda + ' en euros' : euros(importe) + ' en ' + moneda) : 'Pon a cuánto está el cambio'}", tono: 'luz' },
        fila(numero('importe', 'Cantidad'), numero('cambio', '1 € son')),
        { tipo: 'opciones', dato: 'desde', opciones: ['A euros', 'Desde euros'] },
        { tipo: 'tabla', de: "mapa([5, 10, 20, 50, 100], fila * (desde == 'A euros' y cambio >= 10 ? 10 ^ suelo(logaritmo(cambio, 10)) : 1))", si: 'cambio > 0', columnas: [{ titulo: "Precio", texto: "{desde == 'A euros' ? num(fila) + ' ' + moneda : euros(fila)}" }, { titulo: 'Son', texto: "{desde == 'A euros' ? euros(fila / cambio * (1 + comision / 100)) : num(fila * cambio * quita, 2) + ' ' + moneda}" }] },
        fila({ tipo: 'campo', dato: 'moneda', etiqueta: 'Moneda' }, numero('comision', 'Comisión (%)')),
      ],
      como_se_usa: 'Mira a cuánto está hoy el cambio, ponlo y ya puedes convertir. Yo no lo sé en directo.',
    },
    pruebas: [
      { con: { moneda: 'yenes', cambio: 160, importe: 5000 }, lee: ['31,25 €', '5000 yenes en euros', '1000 yenes'], pasos: [{ pon: 'Comisión (%)', valor: 2 }, { lee: ['31,88 €'] }, { pon: '', valor: 'Desde euros' }, { pon: 'Cantidad', valor: 10 }, { lee: ['1568', '10 € en yenes'] }] },
      { lee: ['0 €', 'Pon a cuánto está'], pasos: [{ pon: '1 € son', valor: '1,25' }, { lee: ['8 €', '10 dólares en euros'] }] },
    ],
  },
  {
    id: 'reto_52_semanas',
    pide: [
      'El reto de ahorro de las 52 semanas', 'Ahorrar un euro más cada semana durante un año', 'Un juego para ahorrar poco a poco', 'Quiero el reto ese de tachar casillas y guardar dinero', 'Reto de ahorro anual con casillas', 'Ahorrar 1378 euros en un año',
    ],
    para: 'El reto de las 52 semanas: 52 casillas, cada una con su cantidad, para tachar en el orden que se quiera. Para ahorrar hacia una meta propia, ahorro_meta.',
    ajusta: { paso: 'euros por casilla: con 1, van de 1 a 52 € (1378 en total); con 2, el doble', hechas: 'casillas ya tachadas, por su número: [1, 2, 3]' },
    invento: {
      nombre: 'Reto 52 semanas', icono: '🎯', resumen: 'Tacha una casilla cada semana y guarda ese dinero',
      datos: { paso: 1, hechas: [] },
      calculos: { llevo: 'suma(hechas) * paso', total: '1378 * paso' },
      acciones: {
        tachar: [
          { si: 'contiene(hechas, fila)', haz: [{ quita: 'hechas', fila: 'posicion(hechas, fila == fuera)' }], sino: [
            { anade: 'hechas', valor: 'fila' }, { suena: 'bien' },
            { si: 'cuenta(hechas) == 52', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Reto completado! Has ahorrado {euros(total)}.' }] },
          ] },
        ],
        empezar_de_nuevo: [{ vacia: 'hechas' }],
      },
      cuerpo: { forma: 'medidor', valor: 'llevo', max: 'total', texto: '{euros(llevo)} de {euros(total)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(hechas) == 52 ? '¡Reto completado!' : cuenta(hechas) == 0 ? 'Toca la cantidad que guardas' : 'Te quedan ' + (52 - cuenta(hechas)) + ' semanas'}", tono: 'luz' },
        { tipo: 'rejilla', de: 'rango(1, 52)', columnas: 7, texto: '{num(fila * paso)}', tono: "contiene(hechas, fila) ? 'verde' : 'suave'", toca: 'tachar' },
        { tipo: 'opciones', dato: 'paso', etiqueta: 'Dificultad', opciones: [{ texto: '689 €', valor: 0.5 }, { texto: '1378 €', valor: 1 }, { texto: '2756 €', valor: 2 }] },
        { tipo: 'boton', texto: 'Empezar de nuevo', haz: 'empezar_de_nuevo', estilo: 'suave', activo: 'cuenta(hechas) > 0' },
      ],
      como_se_usa: 'Cada semana, guarda una de las cantidades y toca su casilla. Puedes empezar por la que quieras.',
    },
    pruebas: [
      { lee: ['0 € de 1378 €', 'Toca la cantidad'], pasos: [{ casilla: 0 }, { casilla: 51 }, { lee: ['53 € de 1378 €', 'Te quedan 50 semanas'] }, { casilla: 0 }, { lee: ['52 € de 1378 €'] }, { pon: 'Dificultad', valor: 0.5 }, { lee: ['26 € de 689 €'] }] },
      { con: { paso: 2, hechas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51] }, lee: ['2652 € de 2756 €'], pasos: [{ casilla: 51 }, { lee: ['2756 € de 2756 €', '¡Reto completado!', { efecto: 'celebra' }] }] },
    ],
  },
  {
    id: 'salir_de_deuda',
    pide: [
      'Cuándo acabo de pagar la tarjeta', 'Tengo 3000 euros de deuda y pago 100 al mes', 'Salir de una tarjeta revolving', 'Cuánto tardo en quitarme el crédito', 'Qué pasa si pago un poco más cada mes de lo que debo al banco', 'Plan para liquidar mis deudas',
    ],
    para: 'Cuánto se tarda en quitar una deuda con intereses (tarjeta, crédito rápido) pagando una cantidad fija al mes. Para la cuota de una hipoteca, cuota_prestamo.',
    ajusta: { deuda: 'cuánto debe', interes: 'interés anual (TIN) en %', pago: 'cuánto paga al mes', mas: 'cuánto más podría pagar' },
    invento: {
      nombre: 'Adiós, deuda', icono: '✂️', resumen: 'Cuándo terminas de pagar y cuánto te cuesta',
      datos: { deuda: 1000, interes: 20, pago: 50, mas: 20 },
      calculos: {
        i: 'max(0, interes) / 1200', alcanza: 'pago > deuda * i y pago > 0', con_mas: 'pago + max(0, mas)', alcanza_mas: 'con_mas > deuda * i y con_mas > 0',
        meses: 'no alcanza ? 0 : i > 0 ? techo(-logaritmo(1 - deuda * i / pago) / logaritmo(1 + i)) : techo(deuda / pago)',
        meses_mas: 'no alcanza_mas ? 0 : i > 0 ? techo(-logaritmo(1 - deuda * i / con_mas) / logaritmo(1 + i)) : techo(deuda / con_mas)',
        pagado: 'meses < 1 ? 0 : i > 0 ? pago * (meses - 1) + (deuda * (1 + i) ^ (meses - 1) - pago * ((1 + i) ^ (meses - 1) - 1) / i) * (1 + i) : deuda',
        pagado_mas: 'meses_mas < 1 ? 0 : i > 0 ? con_mas * (meses_mas - 1) + (deuda * (1 + i) ^ (meses_mas - 1) - con_mas * ((1 + i) ^ (meses_mas - 1) - 1) / i) * (1 + i) : deuda',
      },
      cuerpo: { forma: 'texto', texto: "{deuda <= 0 ? '¡Libre!' : alcanza ? meses + (meses == 1 ? ' mes' : ' meses') : 'Nunca'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{deuda <= 0 ? 'No debes nada' : alcanza ? 'Acabas en ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][mes(suma_meses(hoy(), meses)) - 1] + ' de ' + ano(suma_meses(hoy(), meses)) : 'Así no baja: paga más de ' + euros(deuda * i) + ' al mes'}", tono: "alcanza o deuda <= 0 ? 'luz' : 'coral'" },
        fila(numero('deuda', 'Debes'), numero('interes', 'Interés anual (%)')),
        fila(numero('pago', 'Pagas al mes'), cifra('Intereses', "alcanza ? euros(max(0, pagado - deuda)) : 'sin fin'", 'coral')),
        { tipo: 'grupo', titulo: '¿Y si pagas algo más?', piezas: [
          { tipo: 'contador', dato: 'mas', etiqueta: 'Euros más al mes', min: 0, max: 5000, paso: 10 },
          { tipo: 'texto', si: 'alcanza_mas y deuda > 0 y mas > 0', tono: 'verde', texto: "{alcanza ? 'Tardas ' + meses_mas + (meses_mas == 1 ? ' mes' : ' meses') + ' y te ahorras ' + euros(max(0, pagado - pagado_mas)) + '.' : 'Entonces sí: acabas en ' + meses_mas + ' meses.'}" },
        ] },
      ],
      como_se_usa: 'Pon lo que debes, el interés y lo que pagas al mes.',
    },
    pruebas: [
      { con: { deuda: 1000, interes: 24, pago: 100, mas: 0 }, lee: ['12 meses', '127,03 €'], pasos: [{ pon: 'Interés anual (%)', valor: 0 }, { lee: ['10 meses', 'Intereses: 0 €'] }, { pon: 'Euros más al mes', valor: 100 }, { lee: ['Tardas 5 meses'] }] },
      { con: { deuda: 3000, interes: 24, pago: 60 }, lee: ['Nunca', 'paga más de 60 €', 'sin fin'], pasos: [{ pon: 'Debes', valor: 0 }, { lee: ['¡Libre!', 'No debes nada'] }] },
    ],
  },
  {
    id: 'cuenta_por_platos',
    pide: [
      'Que cada uno pague lo que ha tomado', 'Yo solo he comido una ensalada, divide la cuenta por platos', 'Cuánto debe cada uno según lo que ha pedido', 'Ana el solomillo de 22 y Luis la pasta de 12, y el vino a medias', 'Repartir el ticket del bar por consumiciones', 'Pagar cada cual lo suyo en la cena',
    ],
    para: 'Una cuenta de restaurante en la que cada persona paga lo suyo y lo compartido se reparte. Si es a partes iguales, propina_cuenta.',
    ajusta: { gente: 'quiénes son: [{"nombre":"Ana"}]', platos: 'lo pedido: [{"que":"Vino","precio":18,"quien":"Entre todos"}]; quien es un nombre o «Entre todos»' },
    invento: {
      nombre: 'Cada uno lo suyo', icono: '🍕', resumen: 'Lo que paga cada uno según lo que ha tomado',
      datos: { gente: [{ nombre: 'Persona 1' }, { nombre: 'Persona 2' }], platos: [] },
      calculos: { a_medias: "cuenta(gente) > 0 ? suma(filtra(platos, posicion(gente, nombre == quien) < 0), precio) / cuenta(gente) : 0", total: 'suma(platos, precio)' },
      cuerpo: { forma: 'montones', de: 'gente', valor: 'suma(filtra(platos, quien == nombre), precio) + a_medias', etiqueta: '{nombre}', texto: '{euros(suma(filtra(platos, quien == nombre), precio) + a_medias)}' },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Lo pedido', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'precio', etiqueta: 'Euros', tipo: 'numero' }, { id: 'quien', etiqueta: 'Para quién', tipo: 'opciones', opciones: "une('Entre todos', gente.nombre)", inicial: "'Entre todos'" }], boton: 'Añadir', en: 'platos' },
            { tipo: 'texto', si: 'total > 0', texto: 'La cuenta suma {euros(total)}.', tono: 'luz' },
            { tipo: 'lista', de: 'platos', texto: '{que}', detalle: "{posicion(gente, nombre == quien) < 0 ? 'Entre todos' : quien}", derecha: '{euros(precio)}', quitar: true, vacia: 'Apunta lo primero que habéis pedido' },
          ] },
          { titulo: 'Gente', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir persona', en: 'gente' },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', quitar: true, vacia: 'Añade a la primera persona' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «Ana, una pizza de 11» o «el vino, entre todos».',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Luis'], platos: [{ que: 'Solomillo', precio: 22, quien: 'Ana' }, { que: 'Pasta', precio: 12, quien: 'Luis' }] }, lee: ['Ana 22 €', 'Luis 12 €', 'La cuenta suma 34 €'], pasos: [{ envia: 'Añadir', valores: { que: 'Vino', precio: 15 } }, { lee: ['Ana 29,50 €', 'Luis 19,50 €', 'suma 49 €'] }, { envia: 'Añadir persona', valores: { nombre: 'Eva' } }, { lee: ['Ana 27 €', 'Luis 17 €', 'Eva 5 €'] }, { quita: 'Vino' }, { lee: ['Eva 0 €'] }] },
    ],
  },
  {
    id: 'factura_autonomo',
    pide: [
      'Calcula una factura con IVA e IRPF', 'Soy autónomo, cuánto cobro de una factura de 1000 euros', 'Factura con retención del 15 por ciento', 'Qué base tengo que poner para cobrar 500 limpios', 'Cuánto tengo que guardar para el IVA del trimestre de esta factura', 'Honorarios con la retención del 7',
    ],
    para: 'Una factura de autónomo: base, IVA, retención de IRPF y lo que se cobra. Solo IVA de un precio, calcula_iva.',
    ajusta: { importe: 'la base, o lo que quiere cobrar', partida_de: '«La base» o «Lo que cobro»', iva: '21, 10, 4 o 0', irpf: '15, 7 o 0' },
    invento: {
      nombre: 'Factura de autónomo', icono: '📄', resumen: 'La base, el IVA, el IRPF y lo que vas a cobrar',
      datos: { importe: 1000, partida_de: 'La base', iva: 21, irpf: 15 },
      calculos: {
        base: "partida_de == 'La base' ? importe : redondea(importe / (1 + iva / 100 - irpf / 100), 2)", cuota: 'redondea(base * iva / 100, 2)', retenido: 'redondea(base * irpf / 100, 2)', cobras: 'base + cuota - retenido',
      },
      cuerpo: { forma: 'texto', texto: '{euros(cobras)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: 'es el total de la factura', tono: 'luz' },
        fila(cifra('Base', 'euros(base)'), cifra('+ IVA', 'euros(cuota)'), cifra('- IRPF', 'euros(retenido)', 'coral')),
        numero('importe', 'Importe'),
        { tipo: 'opciones', dato: 'partida_de', etiqueta: 'Ese importe es', opciones: ['La base', 'Lo que cobro'] },
        { tipo: 'opciones', dato: 'iva', etiqueta: 'IVA', opciones: [{ texto: '21 %', valor: 21 }, { texto: '10 %', valor: 10 }, { texto: '4 %', valor: 4 }, { texto: 'Sin IVA', valor: 0 }] },
        { tipo: 'opciones', dato: 'irpf', etiqueta: 'Retención', opciones: [{ texto: '15 %', valor: 15 }, { texto: '7 %', valor: 7 }, { texto: 'Sin IRPF', valor: 0 }] },
        { tipo: 'texto', estilo: 'nota', texto: 'El IVA no es tuyo: guárdalo para el trimestre. El 7 % es para quien empieza, el primer año y los dos siguientes. A particulares no se les pone retención.' },
      ],
      como_se_usa: 'Escribe la base y mira lo que vas a cobrar.',
    },
    pruebas: [
      { con: { importe: 1000 }, lee: ['1060 €', '210 €', '150 €'], pasos: [{ pon: 'Retención', valor: 7 }, { lee: ['1140 €', '70 €'] }, { pon: 'Ese importe es', valor: 'Lo que cobro' }, { pon: 'Importe', valor: 570 }, { lee: ['500 €', '105 €', '35 €'] }] },
      { con: { importe: 333.33, irpf: 0, iva: 0 }, lee: ['333,33 €', '+ IVA: 0 €', '- IRPF: 0 €'] },
    ],
  },
  {
    id: 'contar_efectivo',
    pide: [
      'Contar monedas y billetes', 'Cuánto hay en la hucha', 'Hacer caja al cerrar', 'Arqueo de la caja del bar', 'Tengo 3 billetes de 20 y 12 monedas de 2 euros, cuánto es', 'Suma el dinero suelto que tengo',
    ],
    para: 'Contar dinero en metálico por billetes y monedas: hucha, caja de una tienda. No apunta ahorros ni gastos.',
    ajusta: { ...Object.fromEntries(EFECTIVO.map(([d, , t]) => [d, `cuántos hay de ${t}`])), debe_haber: 'lo que tendría que haber en la caja' },
    invento: {
      nombre: 'Contar dinero', icono: '🪙', resumen: 'Suma billetes y monedas sin equivocarte',
      datos: { ...Object.fromEntries(EFECTIVO.map(([d]) => [d, 0])), debe_haber: 0 },
      calculos: { total: `redondea(${EFECTIVO.map(([d, e]) => `${d} * ${e}`).join(' + ')}, 2)` },
      acciones: { poner_a_cero: EFECTIVO.map(([d]) => ({ vacia: d })) },
      cuerpo: { forma: 'texto', texto: '{euros(total)}' },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Billetes', piezas: deDosEnDos(EFECTIVO.slice(0, 7)) },
          { titulo: 'Monedas', piezas: deDosEnDos(EFECTIVO.slice(7)) },
          { titulo: 'Cuadrar', piezas: [
            numero('debe_haber', 'Tendría que haber'),
            { tipo: 'texto', estilo: 'titulo', si: 'debe_haber > 0', texto: "{total == debe_haber ? 'Cuadra justo' : total > debe_haber ? 'Sobran ' + euros(total - debe_haber) : 'Faltan ' + euros(debe_haber - total)}", tono: "total == debe_haber ? 'verde' : 'coral'" },
            { tipo: 'boton', texto: 'Volver a contar', haz: 'poner_a_cero', estilo: 'suave', activo: 'total > 0' },
          ] },
        ] },
      ],
      como_se_usa: 'Ve sumando billetes y monedas, o dime «tres de veinte».',
    },
    pruebas: [
      { pasos: [{ pon: '20 €', valor: 3 }, { pon: '2 €', valor: 12 }, { pon: '5 cént.', valor: 3 }, { lee: ['84,15 €'] }, { pon: 'Tendría que haber', valor: 90 }, { lee: ['Faltan 5,85 €'] }, { pulsa: 'Volver a contar' }, { lee: ['0 €'] }] },
      { con: { c10: 3, b50: 1, debe_haber: 50.3 }, lee: ['50,30 €', 'Cuadra justo'] },
    ],
  },
  {
    id: 'colecta_regalo',
    pide: [
      'Colecta para el regalo de Marta', 'Quién ha puesto dinero para el regalo', 'Somos ocho para un regalo de 120 euros', 'Recoger dinero entre los compañeros de trabajo', 'Un regalo entre todos, a cuánto tocamos y quién falta por pagar', 'Juntar dinero para el profe de fin de curso', 'Ponemos diez euros cada uno para la jubilación de Paco',
    ],
    para: 'Un regalo o compra entre varios: a cuánto toca cada uno y quién ha pagado ya. No es para llevar ideas de regalos (regalos_pendientes) ni un bote del que se va gastando (bote_comun).',
    ajusta: { regalo: 'qué es o para quién, corto', precio: 'lo que cuesta; 0 si no lo dice', cada_uno: 'si ya está fijado lo que pone cada uno, los euros; 0 si se reparte el precio', gente: 'quiénes ponen: [{"nombre":"Ana","pagado":false}]; si solo dice cuántos, «Persona 1», «Persona 2»…' },
    invento: {
      nombre: 'Regalo entre todos', icono: '🎁', resumen: 'A cuánto toca cada uno y quién falta por pagar',
      datos: { regalo: '', precio: 0, cada_uno: 0, gente: [] },
      calculos: { toca_a: 'cada_uno > 0 ? cada_uno : cuenta(gente) > 0 ? techo(precio / cuenta(gente) * 100) / 100 : precio', en_total: 'precio > 0 ? precio : cada_uno * cuenta(gente)', pagan: 'cuenta(gente, pagado)', faltan: 'cuenta(gente) - pagan', hay: 'cada_uno > 0 ? pagan * toca_a : min(en_total, pagan * toca_a)' },
      cuerpo: { forma: 'medidor', valor: 'pagan', max: 'cuenta(gente)', texto: '{euros(hay)} de {euros(en_total)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(gente) == 0 ? 'Añade a los que ponéis' : faltan == 0 ? '¡Ya está todo!' : euros(toca_a) + ' cada uno. ' + (faltan == 1 ? 'Falta 1' : 'Faltan ' + faltan)}", tono: "cuenta(gente) > 0 y faltan == 0 ? 'verde' : 'luz'" },
        { tipo: 'lista', de: 'gente', texto: '{nombre}', marca: 'pagado', quitar: true, vacia: 'Aún no hay nadie apuntado' },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Quién pone' }], boton: 'Añadir', al_enviar: [{ anade: 'gente', fila: { nombre: 'nombre', pagado: 'falso' } }] },
        { tipo: 'campo', dato: 'regalo', etiqueta: 'El regalo' },
        fila(numero('precio', 'Cuesta'), numero('cada_uno', 'O fijo por persona')),
        { tipo: 'boton', texto: 'Copiar mensaje para el grupo', haz: [{ copia: "Regalo{vacio(regalo) ? '' : ' (' + regalo + ')'}: {euros(en_total)} entre {cuenta(gente)}, tocamos a {euros(toca_a)}. {faltan > 0 ? 'Faltan: ' + junta(filtra(gente, no pagado).nombre) : 'Ya está todo pagado'}." }], estilo: 'suave', activo: 'cuenta(gente) > 0 y en_total > 0' },
      ],
      como_se_usa: 'Añade a la gente y toca a cada uno cuando pague.',
    },
    pruebas: [
      { con: { regalo: 'Reloj', precio: 100, gente: ['Ana', 'Leo', 'Eva'] }, lee: ['0 € de 100 €', '33,34 € cada uno. Faltan 3', 'Ana'], pasos: [{ marca: 'Ana' }, { lee: ['33,34 € de 100 €', 'Faltan 2'] }, { marca: 'Leo' }, { marca: 'Eva' }, { lee: ['100 € de 100 €', '¡Ya está todo!'] }, { envia: 'Añadir', valores: { nombre: 'Iker' } }, { lee: ['25 € cada uno. Falta 1'] }] },
      { con: { cada_uno: 10, gente: ['Persona 1', 'Persona 2', 'Persona 3'] }, lee: ['0 € de 30 €', '10 € cada uno'], pasos: [{ marca: 'Persona 2' }, { lee: ['10 € de 30 €'] }, { pon: 'Cuesta', valor: 25 }, { pon: 'O fijo por persona', valor: 0 }, { lee: ['8,34 € cada uno'] }] },
      { lee: ['0 € de 0 €', 'Añade a los que ponéis'] },
    ],
  },
  {
    id: 'hasta_cobrar',
    pide: [
      'Cuánto puedo gastar al día hasta que cobre', 'Me quedan 300 euros hasta fin de mes', 'Llego justo a final de mes, ayúdame a estirar el dinero', 'Presupuesto diario hasta el próximo sueldo', 'Tengo 150 euros para diez días', 'A cuánto toco por día con lo que me queda',
    ],
    para: 'Repartir el dinero que queda entre los días que faltan para cobrar. Para topes por partidas de todo el mes, presupuesto_mes.',
    ajusta: { tengo: 'lo que le queda', cobro: 'qué día cobra, AAAA-MM-DD', reserva: 'pagos fijos que aún faltan y no se pueden tocar' },
    invento: {
      nombre: 'Hasta que cobre', icono: '🗓️', resumen: 'Lo que puedes gastar cada día sin quedarte a cero',
      datos: { tengo: 0, cobro: '$hoy+15', reserva: 0, gastos: [] },
      calculos: {
        dias: 'max(1, dias_entre(hoy(), cobro))', antes: 'suma(filtra(gastos, dia < hoy()), euros)', hoy_llevo: 'suma(filtra(gastos, dia >= hoy()), euros)',
        por_dia: 'max(0, (tengo - reserva - antes) / dias)', puedo: 'suelo((por_dia - hoy_llevo) * 100) / 100', queda: 'tengo - antes - hoy_llevo',
      },
      cuerpo: { forma: 'texto', texto: '{euros(max(0, puedo))}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{tengo <= 0 ? 'Pon cuánto te queda' : puedo < 0 ? 'Hoy te has pasado ' + euros(-puedo) : 'puedes gastar hoy'}", tono: "puedo < 0 ? 'coral' : 'luz'" },
        { tipo: 'texto', si: 'tengo > 0', texto: "Te quedan {euros(queda)} y {dias == 1 ? 'falta 1 día' : 'faltan ' + dias + ' días'} para cobrar." },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'He gastado en' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }], boton: 'Apuntar', al_enviar: [{ anade: 'gastos', al_principio: true, fila: { que: 'que', euros: 'euros', dia: 'hoy()' } }] },
        fila(numero('tengo', 'Tenía'), numero('reserva', 'No tocar')),
        { tipo: 'campo', dato: 'cobro', etiqueta: 'Cobro el', formato: 'fecha' },
        { tipo: 'lista', de: 'gastos', texto: '{que}', detalle: '{fecha(dia)}', derecha: '{euros(euros)}', quitar: true, vacia: 'Aún no has apuntado gastos' },
      ],
      como_se_usa: 'Pon lo que te queda y el día que cobras, y ve diciéndome lo que gastas.',
    },
    pruebas: [
      { con: { tengo: 350, reserva: 50, cobro: '$hoy+10' }, lee: ['30 €', 'puedes gastar hoy', 'faltan 10 días'], pasos: [{ envia: 'Apuntar', valores: { que: 'Súper', euros: 12.5 } }, { lee: ['17,50 €', 'Te quedan 337,50 €'] }, { envia: 'Apuntar', valores: { que: 'Cena', euros: 20 } }, { lee: ['Hoy te has pasado 2,50 €'] }, { pon: 'Cobro el', valor: '' }, { lee: ['falta 1 día'] }] },
      { lee: ['0 €', 'Pon cuánto te queda'] },
    ],
  },
  {
    id: 'variacion_precio',
    pide: [
      'Qué porcentaje ha subido la luz', 'Me suben el alquiler de 700 a 735, cuánto es en porcentaje', 'Costaba 120 y ahora 90, qué descuento es', 'Me han subido el sueldo de 1500 a 1600', 'Calcular el tanto por ciento de diferencia entre dos precios', 'Cuánto más caro está que antes',
    ],
    para: 'El porcentaje que ha subido o bajado algo entre dos cantidades. Si ya sabe el descuento y quiere el precio final, calcula_descuento.',
    ajusta: { antes: 'lo que costaba', ahora: 'lo que cuesta', cada: 'cada cuánto se paga: «Una vez» o «Cada mes»' },
    invento: {
      nombre: 'Cuánto ha subido', icono: '📈', resumen: 'Cuánto sube o baja un precio, en porcentaje',
      datos: { antes: 100, ahora: 110, cada: 'Una vez' },
      calculos: { cambio: 'ahora - antes', por_ciento: 'antes > 0 ? cambio / antes * 100 : 0' },
      cuerpo: { forma: 'texto', texto: "{por_ciento > 0 ? '+' : ''}{pct(por_ciento)}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{antes <= 0 ? 'Pon cuánto era antes' : cambio == 0 ? 'Sigue igual' : cambio > 0 ? 'Ha subido ' + euros(cambio) : 'Ha bajado ' + euros(-cambio)}", tono: "cambio > 0 ? 'coral' : cambio < 0 ? 'verde' : 'normal'" },
        fila(numero('antes', 'Antes'), numero('ahora', 'Ahora')),
        { tipo: 'opciones', dato: 'cada', etiqueta: 'Se paga', opciones: ['Una vez', 'Cada mes'] },
        { tipo: 'texto', si: "cada == 'Cada mes' y cambio != 0", texto: "Son {euros(abs(cambio) * 12)} {cambio > 0 ? 'más' : 'menos'} al año." },
      ],
      como_se_usa: 'Escribe cuánto era antes y cuánto es ahora.',
    },
    pruebas: [
      { con: { antes: 700, ahora: 735, cada: 'Cada mes' }, lee: ['+5 %', 'Ha subido 35 €', '420 € más al año'], pasos: [{ pon: 'Ahora', valor: 525 }, { lee: ['-25 %', 'Ha bajado 175 €', '2100 € menos al año'] }, { pon: 'Antes', valor: 0 }, { lee: ['0 %', 'Pon cuánto era antes'] }] },
    ],
  },
];
