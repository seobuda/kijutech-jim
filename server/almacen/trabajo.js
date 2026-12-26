// Herramientas de trabajo: horas, equipo, reuniones, clientes y cobros. Cómo se escribe una: docs/inventos/almacen.md

export const titulo = 'Trabajo';
export const icono = '💼';

// atajos para las piezas que más se repiten
const cifra = (etiqueta, valor, mas = {}) => ({ tipo: 'cifra', etiqueta, valor, ...mas });
const fila = (...piezas) => ({ tipo: 'fila', piezas });
const numero = (dato, etiqueta, mas = {}) => ({ tipo: 'campo', dato, formato: 'numero', etiqueta, ...mas });
const boton = (texto, haz, estilo = 'normal', mas = {}) => ({ tipo: 'boton', texto, haz, estilo, ...mas });
const pestanas = (o) => ({ tipo: 'pestanas', pestanas: Object.entries(o).map(([t, piezas]) => ({ titulo: t, piezas })) });
const horasMin = (m) => `{suelo((${m}) / 60)} h {suelo(resto(${m}, 60))} min`;
const SEMANA = "['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo']";
const FINDE = "['sábado', 'domingo']";
const LUNES = `suma_dias(hoy(), 0 - posicion(${SEMANA}, fila == dia_semana(hoy())))`;

export default [
  {
    id: 'fichaje_jornada',
    pide: [
      'Quiero fichar cuando entro y cuando salgo', 'Registro de jornada laboral', 'Apunta mis horas de trabajo de hoy', 'Cuántas horas llevo trabajadas esta semana',
      'Un reloj de fichar para mi jornada de 7 horas y media', 'Control horario: entrada y salida', 'He entrado a trabajar, empieza a contar', 'Dime cuánto me falta para acabar la jornada',
    ],
    para: 'Fichar la entrada y la salida de una persona y ver las horas del día y de la semana. No reparte las horas por clientes ni proyectos.',
    ajusta: { horas_dia: 'horas de jornada al día', horas_semana: 'horas a la semana', fichajes: 'jornadas ya hechas: [{"dia":"2026-12-21","entra":"09:00","sale":"17:00","minutos":480}]' },
    invento: {
      nombre: 'Fichar', icono: '⏱️', resumen: 'Ficha la entrada y la salida y suma tus horas',
      datos: { horas_dia: 8, horas_semana: 40, dentro: false, entrada: '', dia_entrada: '', fichajes: [] },
      cronos: { jornada: {} },
      calculos: {
        lunes: LUNES,
        ahora: 'dentro ? suelo(lleva(jornada) / 60) : 0',
        de_hoy: 'suma(filtra(fichajes, dia == hoy()), minutos) + ahora',
        de_semana: 'suma(filtra(fichajes, dia >= lunes), minutos) + ahora',
        falta: 'horas_dia * 60 - de_hoy',
      },
      acciones: {
        entrar: [{ si: 'no dentro', haz: [{ pon: 'entrada', valor: 'hora()' }, { pon: 'dia_entrada', valor: 'hoy()' }, { pon: 'dentro', valor: 'verdadero' }, { crono: 'jornada', orden: 'reinicia' }, { crono: 'jornada', orden: 'empieza' }, { suena: 'bien' }] }],
        salir: [{ si: 'dentro', haz: [
          { anade: 'fichajes', fila: { dia: 'dia_entrada', entra: 'entrada', sale: 'hora()', minutos: 'suelo(lleva(jornada) / 60)' } },
          { pon: 'dentro', valor: 'falso' }, { crono: 'jornada', orden: 'reinicia' }, { di: `Hoy llevas ${horasMin('de_hoy')}` },
        ] }],
      },
      cuerpo: { forma: 'medidor', valor: 'de_hoy', max: 'horas_dia * 60', texto: `Hoy ${horasMin('de_hoy')}` },
      pantalla: [
        boton('Entrar', 'entrar', 'principal', { si: 'no dentro' }),
        boton('Salir', 'salir', 'principal', { si: 'dentro' }),
        { tipo: 'texto', texto: 'Dentro desde las {entrada}', tono: "'verde'", si: 'dentro' },
        fila(
          cifra('Esta semana', 'num(redondea(de_semana / 60, 1)) + \' h\'', { detalle: 'de {horas_semana} h' }),
          cifra("{falta >= 0 ? 'Te faltan hoy' : 'Hoy de más'}", "suelo(abs(falta) / 60) + ' h ' + suelo(resto(abs(falta), 60)) + ' min'", { tono: "falta > 0 ? 'normal' : 'verde'" }),
        ),
        pestanas({
          'Fichajes': [{ tipo: 'lista', de: 'invierte(ordena(fichajes, dia + entra))', texto: '{fecha(dia)}', detalle: 'De {entra} a {sale}', derecha: horasMin('minutos'), quitar: true, vacia: 'Todavía no has fichado' }],
          'Olvidado': [{ tipo: 'formulario', campos: [{ id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }, { id: 'entra', etiqueta: 'Entrada', tipo: 'hora' }, { id: 'sale', etiqueta: 'Salida', tipo: 'hora' }], boton: 'Apuntar jornada', al_enviar: [{ anade: 'fichajes', fila: { dia: 'dia', entra: 'entra', sale: 'sale', minutos: 'minutos_entre(entra, sale)' } }] }],
          'Jornada': [{ tipo: 'contador', dato: 'horas_dia', etiqueta: 'Horas al día', min: 1, max: 16, paso: 0.5 }, { tipo: 'contador', dato: 'horas_semana', etiqueta: 'Horas a la semana', min: 1, max: 80, paso: 0.5 }],
        }),
      ],
      como_se_usa: 'Dale a entrar al empezar y a salir al parar. Si se te olvida, dime las horas y las apunto.',
    },
    pruebas: [
      { con: { horas_dia: 7.5 }, lee: ['Hoy 0 h 0 min', '7 h 30 min', 'Todavía no has fichado'], pasos: [{ pulsa: 'Entrar' }, { lee: ['Dentro desde las 12:00'] }, { espera: 10800 }, { lee: ['Hoy 3 h 0 min', '4 h 30 min'] }, { pulsa: 'Salir' }, { lee: ['De 12:00 a 15:00', '3 h 0 min', { efecto: 'di' }, { no: 'Dentro desde' }] }] },
      { pasos: [{ envia: 'Apuntar jornada', valores: { entra: '08:15', sale: '17:00' } }, { lee: ['Hoy 8 h 45 min', 'Hoy de más', '0 h 45 min', '8,8 h'] }, { quita: '08:15' }, { lee: ['Todavía no has fichado', 'Hoy 0 h 0 min'] }] },
    ],
  },
  {
    id: 'horas_clientes',
    pide: [
      'Apunta las horas que echo con cada cliente y cuánto les tengo que cobrar', 'Horas por proyecto con su importe', 'Parte de horas para facturar', 'Hoy he dedicado 3 horas a un cliente, apúntalo',
      'Cuánto llevo facturable este mes a 45 euros la hora', 'Quiero saber qué cliente se me lleva más tiempo', 'Hoja de horas del equipo por cuenta', 'Registro de tiempo por cliente',
    ],
    para: 'Apuntar a mano horas por cliente o proyecto, con precio por hora e importe a cobrar. Para medir el tiempo en directo está el cronómetro de proyectos; para fichar la jornada, otra.',
    ajusta: { clientes: 'clientes o proyectos: [{"nombre":"Café Sol","tarifa":50}] (tarifa 0: la general)', tarifa: 'precio general por hora en euros', horas: 'horas ya hechas: [{"cliente":"Café Sol","que":"Diseño","cuantas":3,"dia":"2026-12-20"}]' },
    invento: {
      nombre: 'Horas por cliente', icono: '🗂️', resumen: 'Apunta horas de cada cliente y calcula lo que hay que cobrar',
      datos: { clientes: [{ nombre: 'Cliente 1', tarifa: 0 }, { nombre: 'Cliente 2', tarifa: 0 }], tarifa: 0, horas: [], ver: 'Este mes' },
      calculos: {
        visibles: "filtra(horas, ver == 'Todo' o (mes(dia) == mes(hoy()) y ano(dia) == ano(hoy())))",
        resumen: 'mapa(clientes, suma(filtra(visibles, cliente == fuera.nombre), cuantas))',
        total_horas: 'suma(visibles, cuantas)',
        total: 'suma(clientes, resumen[indice] * (fila.tarifa > 0 ? fila.tarifa : numero(general)))',
        general: 'tarifa',
      },
      cuerpo: { forma: 'montones', de: 'clientes', valor: 'resumen[indice]', etiqueta: '{nombre}', texto: '{num(resumen[indice])} h' },
      pantalla: [
        fila(cifra('Horas', "num(total_horas) + ' h'"), cifra('A cobrar', 'euros(total)', { tono: "'luz'" })),
        pestanas({
          'Apuntar': [
            { tipo: 'formulario', campos: [{ id: 'cliente', etiqueta: 'Cliente', tipo: 'opciones', opciones: 'clientes.nombre' }, { id: 'que', etiqueta: 'En qué', obligatorio: false }, { id: 'cuantas', etiqueta: 'Horas', tipo: 'numero' }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Apuntar horas', en: 'horas' },
          ],
          'Detalle': [
            { tipo: 'opciones', dato: 'ver', opciones: ['Este mes', 'Todo'] },
            { tipo: 'lista', de: 'invierte(ordena(visibles, dia))', texto: '{cliente}', detalle: "{fecha(dia)}{que ? ' · ' + que : ''}", derecha: '{num(cuantas)} h', quitar: true, vacia: 'Sin horas apuntadas' },
          ],
          'Precios': [
            numero('tarifa', 'Euros por hora, en general'),
            { tipo: 'repite', de: 'clientes', piezas: [numero('fila.tarifa', '{nombre}: euros por hora')] },
            { tipo: 'texto', estilo: 'nota', texto: 'Con 0 se usa el precio general.' },
          ],
          'Clientes': [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir cliente', al_enviar: [{ anade: 'clientes', fila: { nombre: 'nombre', tarifa: '0' } }] },
            { tipo: 'lista', de: 'clientes', texto: '{nombre}', derecha: '{euros(resumen[indice] * (fila.tarifa > 0 ? fila.tarifa : general))}', quitar: true },
          ],
        }),
      ],
      como_se_usa: 'Dime «apunta tres horas a Café Sol» y te digo cuánto hay que cobrar.',
    },
    pruebas: [
      {
        con: { clientes: [{ nombre: 'Café Sol', tarifa: 60 }, { nombre: 'Moda Luna' }], tarifa: 45 }, lee: ['Café Sol', 'Moda Luna', '0 €', { no: 'Cliente 1' }],
        pasos: [{ envia: 'Apuntar horas', valores: { cliente: 'Café Sol', que: 'Diseño', cuantas: 1.5 } }, { envia: 'Apuntar horas', valores: { cliente: 'Moda Luna', cuantas: 2 } }, { lee: ['3,5 h', '180 €', '90 €', 'Diseño'] }, { pon: 'Moda Luna: euros por hora', valor: 30 }, { lee: ['150 €', '60 €'] }, { quita: 'Diseño' }, { lee: ['60 €', '2 h'] }],
      },
    ],
  },
  {
    id: 'cronometro_proyectos',
    pide: [
      'Un cronómetro para cada proyecto, que al tocar uno se pare el otro', 'Mide cuánto tiempo dedico a cada tarea hoy', 'Pon el contador en marcha con el proyecto de la web', 'Como Toggl, pero sencillo',
      'Quiero saber en qué se me va el día', 'Temporizador de trabajo por cliente en directo', 'Ve contando el tiempo que paso en cada cosa',
    ],
    para: 'Medir en directo el tiempo de cada proyecto o tarea, cambiando de uno a otro con un toque. Para apuntar horas a mano y cobrarlas, mejor horas por cliente.',
    ajusta: { proyectos: 'proyectos o tareas: [{"nombre":"Web nueva"}]' },
    invento: {
      nombre: 'Tiempo por proyecto', icono: '▶️', resumen: 'Toca un proyecto y cuenta su tiempo; toca otro y cambia',
      datos: { proyectos: [{ nombre: 'Proyecto 1', segundos: 0 }, { nombre: 'Proyecto 2', segundos: 0 }, { nombre: 'Proyecto 3', segundos: 0 }], en_curso: '' },
      cronos: { tramo: {} },
      calculos: { total: "suma(proyectos, segundos) + (en_curso != '' ? lleva(tramo) : 0)" },
      acciones: {
        parar: [
          { si: "en_curso != ''", haz: [{ pon: 'proyectos', fila: 'posicion(proyectos, nombre == en_curso)', campo: 'segundos', valor: 'busca(proyectos, nombre == en_curso).segundos + lleva(tramo)' }] },
          { pon: 'en_curso', valor: "''" }, { crono: 'tramo', orden: 'reinicia' },
        ],
        empezar_de_cero: [{ pon: 'en_curso', valor: "''" }, { crono: 'tramo', orden: 'reinicia' }, { cada: 'proyectos', haz: [{ pon: 'proyectos', fila: 'indice', campo: 'segundos', valor: '0' }] }],
      },
      cuerpo: { forma: 'montones', de: 'proyectos', valor: 'segundos + (en_curso == nombre ? lleva(tramo) : 0)', etiqueta: '{nombre}', texto: '{duracion(segundos + (en_curso == nombre ? lleva(tramo) : 0))}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{en_curso != '' ? 'Ahora: ' + en_curso : 'Toca un proyecto para empezar'}", tono: "en_curso != '' ? 'verde' : 'normal'" },
        { tipo: 'lista', de: 'proyectos', texto: '{nombre}', detalle: "{en_curso == nombre ? 'En marcha' : ''}", derecha: "{total > 0 ? pct(100 * (segundos + (en_curso == nombre ? lleva(tramo) : 0)) / total, 0) : ''}", tono: "en_curso == nombre ? 'verde' : 'normal'", vacia: 'Añade tu primer proyecto',
          toca: [{ si: 'en_curso == nombre', haz: [{ haz: 'parar' }], sino: [{ haz: 'parar' }, { pon: 'en_curso', valor: 'nombre' }, { crono: 'tramo', orden: 'empieza' }] }],
          al_quitar: [{ si: 'en_curso == nombre', haz: [{ haz: 'parar' }] }, { quita: 'proyectos', fila: 'indice' }] },
        fila(boton('Parar', 'parar', 'principal', { activo: "en_curso != ''" }), boton('A cero', 'empezar_de_cero', 'suave', { activo: 'total > 0' })),
        { tipo: 'texto', estilo: 'nota', texto: 'En total, {duracion(total)}', si: 'total > 0' },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otro proyecto' }], boton: 'Añadir', al_enviar: [{ anade: 'proyectos', fila: { nombre: 'nombre', segundos: '0' } }] },
      ],
      como_se_usa: 'Toca el proyecto con el que te pones. Al tocar otro, el primero se para solo.',
    },
    pruebas: [
      { con: { proyectos: ['Web', 'Logo'] }, lee: ['Web', 'Logo', 'Toca un proyecto'], pasos: [{ toca: 'Web' }, { espera: 90 }, { lee: ['Ahora: Web', '01:30', '100 %'] }, { toca: 'Logo' }, { espera: 30 }, { lee: ['Ahora: Logo', '02:00', '75 %', '25 %'] }, { pulsa: 'Parar' }, { espera: 100 }, { lee: ['02:00', { no: 'Ahora' }] }, { pulsa: 'A cero' }, { lee: ['00:00', { no: '01:30' }] }] },
    ],
  },
  {
    id: 'presupuesto_cliente',
    pide: [
      'Hazme un presupuesto para un cliente con IVA', 'Calcula una factura con IVA e IRPF', 'Cuánto le cobro en total si son 1200 euros más IVA menos retención', 'Presupuesto con conceptos, cantidades y precios',
      'Prepara la oferta económica de una web', 'Factura con varios conceptos, IVA y el 15 de retención', 'Suma estas partidas y ponles el IVA', 'Quiero pasarle un precio desglosado al cliente',
    ],
    para: 'Presupuesto o factura por conceptos, con descuento, IVA y retención de IRPF, lista para copiar. No lleva el seguimiento de si lo aceptan.',
    ajusta: { cliente: 'para quién es', lineas: 'conceptos: [{"concepto":"Diseño web","cantidad":1,"precio":1200}] (precio sin IVA)', iva: 'IVA en tanto por ciento: 21, 10, 4 o 0', irpf: 'retención de IRPF: 0, 7 o 15', descuento: 'descuento en tanto por ciento' },
    invento: {
      nombre: 'Presupuesto', icono: '🧾', resumen: 'Conceptos, descuento, IVA e IRPF, listo para copiar',
      datos: { cliente: '', lineas: [], iva: 21, irpf: 0, descuento: 0 },
      calculos: {
        bruto: 'suma(lineas, cantidad * precio)',
        base: 'redondea(bruto * (1 - descuento / 100), 2)',
        cuota_iva: 'redondea(base * iva / 100, 2)',
        retencion: 'redondea(base * irpf / 100, 2)',
        total: 'base + cuota_iva - retencion',
      },
      acciones: {
        copiar: [{ copia: "Presupuesto{cliente ? ' para ' + cliente : ''}\n{junta(mapa(lineas, concepto + ': ' + num(cantidad) + ' x ' + euros(precio) + ' = ' + euros(cantidad * precio)), '\n')}\n{descuento > 0 ? 'Descuento: ' + pct(descuento) + '\n' : ''}Base: {euros(base)}\nIVA {pct(iva)}: {euros(cuota_iva)}{irpf > 0 ? '\nIRPF ' + pct(irpf) + ': -' + euros(retencion) : ''}\nTotal: {euros(total)}" }, { di: 'Copiado' }],
      },
      cuerpo: { forma: 'texto', texto: '{euros(total)}' },
      pantalla: [
        fila(cifra('Base', 'euros(base)'), cifra('IVA', 'euros(cuota_iva)', { detalle: 'al {pct(iva)}' }), cifra('IRPF', "euros(0 - retencion)", { si: 'irpf > 0', tono: "'coral'" })),
        pestanas({
          'Conceptos': [
            { tipo: 'formulario', campos: [{ id: 'concepto', etiqueta: 'Concepto' }, { id: 'cantidad', etiqueta: 'Cantidad', tipo: 'numero', inicial: '1' }, { id: 'precio', etiqueta: 'Precio sin IVA', tipo: 'numero' }], boton: 'Añadir', en: 'lineas' },
            { tipo: 'lista', de: 'lineas', texto: '{concepto}', detalle: '{num(cantidad)} x {euros(precio)}', derecha: '{euros(cantidad * precio)}', quitar: true, vacia: 'Añade el primer concepto' },
          ],
          'Impuestos': [
            { tipo: 'opciones', dato: 'iva', etiqueta: 'IVA', opciones: [{ texto: '21 %', valor: 21 }, { texto: '10 %', valor: 10 }, { texto: '4 %', valor: 4 }, { texto: 'Sin IVA', valor: 0 }] },
            { tipo: 'opciones', dato: 'irpf', etiqueta: 'Retención de IRPF', opciones: [{ texto: 'No', valor: 0 }, { texto: '7 %', valor: 7 }, { texto: '15 %', valor: 15 }] },
            { tipo: 'contador', dato: 'descuento', etiqueta: 'Descuento (%)', min: 0, max: 100, paso: 5 },
          ],
          'Enviar': [{ tipo: 'campo', dato: 'cliente', etiqueta: 'Para quién es' }, boton('Copiar el presupuesto', 'copiar', 'principal', { activo: 'cuenta(lineas) > 0' })],
        }),
      ],
      como_se_usa: 'Dime los conceptos con su precio sin IVA y te doy el total para copiarlo.',
    },
    pruebas: [
      { con: { cliente: 'Café Sol', irpf: 15, lineas: [{ concepto: 'Web', cantidad: 1, precio: 1200 }] }, lee: ['1200 €', '252 €', '-180 €', '1272 €', 'Café Sol'], pasos: [{ envia: 'Añadir', valores: { concepto: 'Fotos', cantidad: 3, precio: 33.5 } }, { lee: ['100,50 €', '1300,50 €', '273,11 €', '-195,08 €', '1378,53 €'] }, { pulsa: 'Copiar el presupuesto' }, { lee: [{ efecto: 'copia' }] }] },
      { con: { descuento: 10 }, lee: ['0 €', { no: 'IRPF|-0' }, 'Añade el primer concepto'], pasos: [{ envia: 'Añadir', valores: { concepto: 'Logo', precio: 500 } }, { pon: 'IVA', valor: 0 }, { lee: ['450 €', { no: '94,50 €' }] }] },
    ],
  },
  {
    id: 'tablero_tareas',
    pide: [
      'Un tablero con por hacer, haciendo y hecho', 'Un kanban para el equipo', 'Como Trello, para las tareas del proyecto', 'Organiza las tareas del trabajo por estado', 'En qué tarea anda cada uno del equipo',
      'Lista de tareas del equipo con responsable', 'Tareas pendientes y las que están en marcha', 'Mueve las tareas de columna cuando avancen',
    ],
    para: 'Tareas de trabajo que pasan por tres estados: por hacer, haciendo y hecho, con quién la lleva. No las ordena por prioridad.',
    ajusta: { tareas: 'tareas: [{"que":"Enviar propuesta","quien":"Ana","estado":"Por hacer"}] (estado: Por hacer, Haciendo o Hecho)' },
    invento: {
      nombre: 'Tablero de tareas', icono: '📋', resumen: 'Tareas por hacer, en marcha y hechas',
      datos: { estados: ['Por hacer', 'Haciendo', 'Hecho'], tareas: [], ver: 'Por hacer' },
      calculos: { siguiente: "ver == 'Por hacer' ? 'Haciendo' : ver == 'Haciendo' ? 'Hecho' : 'Por hacer'" },
      acciones: {
        vaciar_hechas: [{ quita: 'tareas', donde: "estado == 'Hecho'" }],
      },
      cuerpo: { forma: 'montones', de: 'estados', valor: 'cuenta(tareas, estado == fuera.fila)', etiqueta: '{fila}', texto: '{cuenta(tareas, estado == fuera.fila)}' },
      pantalla: [
        { tipo: 'opciones', dato: 'ver', opciones: 'estados' },
        { tipo: 'lista', de: 'filtra(tareas, estado == ver)', texto: '{que}', detalle: '{quien}', derecha: "{ver == 'Hecho' ? 'Reabrir' : ver == 'Haciendo' ? 'Hecha' : 'Empezar'} ›", toca: [{ pon: 'tareas', fila: 'fila', campo: 'estado', valor: 'siguiente' }], quitar: true, vacia: "Nada en «{ver}»" },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Tarea' }, { id: 'quien', etiqueta: 'Quién (si quieres)', obligatorio: false }], boton: 'Añadir', al_enviar: [{ anade: 'tareas', fila: { que: 'que', quien: 'quien', estado: "'Por hacer'" } }, { pon: 'ver', valor: "'Por hacer'" }], si: "ver == 'Por hacer'" },
        boton('Quitar las hechas', 'vaciar_hechas', 'suave', { si: "ver == 'Hecho'", activo: "alguna(tareas, estado == 'Hecho')" }),
      ],
      como_se_usa: 'Dime las tareas y toca una para pasarla a la columna siguiente.',
    },
    pruebas: [
      { con: { tareas: [{ que: 'Enviar propuesta', quien: 'Ana', estado: 'Por hacer' }] }, lee: ['Enviar propuesta', 'Ana', 'Por hacer 1'], pasos: [{ toca: 'Enviar propuesta' }, { lee: ['Haciendo 1', 'Por hacer 0', 'Nada en «Por hacer»'] }, { envia: 'Añadir', valores: { que: 'Llamar' } }, { lee: ['Por hacer 1', 'Llamar'] }, { pon: '', valor: 'Haciendo' }, { toca: 'Enviar propuesta' }, { pon: '', valor: 'Hecho' }, { lee: ['Hecho 1', 'Enviar propuesta', 'Reabrir'] }, { pulsa: 'Quitar las hechas' }, { lee: ['Nada en «Hecho»'] }] },
    ],
  },
  {
    id: 'matriz_prioridades',
    pide: [
      'Ordena mis tareas por urgente e importante', 'Matriz de Eisenhower', 'No sé por dónde empezar, tengo demasiadas cosas', 'Qué hago primero hoy en el trabajo', 'Priorizar tareas: qué hago, qué delego y qué dejo',
      'Ayúdame a decidir qué es lo más importante', 'Separa lo urgente de lo que puede esperar',
    ],
    para: 'Decidir qué tareas van primero según sean urgentes, importantes, las dos cosas o ninguna. No reparte tareas entre personas.',
    ajusta: { tareas: 'tareas: [{"que":"Llamar al cliente","urgente":true,"importante":true}]' },
    invento: {
      nombre: 'Qué hago primero', icono: '🚦', resumen: 'Ordena las tareas por urgentes e importantes',
      datos: { cuadros: ['Hazlo ya', 'Ponle día', 'Delega', 'Déjalo'], tareas: [] },
      calculos: {
        orden: 'ordena(tareas, (hecho ? 10 : 0) + (importante ? 0 : 2) + (urgente ? 0 : 1))',
        primera: "cuenta(tareas, no hecho) > 0 ? orden[0].que : ''",
      },
      acciones: { quitar_hechas: [{ quita: 'tareas', donde: 'hecho' }] },
      cuerpo: { forma: 'montones', de: 'cuadros', valor: 'cuenta(tareas, no hecho y (importante ? 0 : 2) + (urgente ? 0 : 1) == fuera.indice)', etiqueta: '{fila}', texto: '{cuenta(tareas, no hecho y (importante ? 0 : 2) + (urgente ? 0 : 1) == fuera.indice)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: 'Empieza por: {primera}', tono: "'luz'", si: "primera != ''" },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Tarea' }, { id: 'urgente', etiqueta: 'Es urgente', tipo: 'interruptor' }, { id: 'importante', etiqueta: 'Es importante', tipo: 'interruptor' }], boton: 'Añadir', al_enviar: [{ anade: 'tareas', fila: { que: 'que', urgente: 'urgente', importante: 'importante', hecho: 'falso' } }] },
        { tipo: 'lista', de: 'orden', texto: '{que}', detalle: '{cuadros[(importante ? 0 : 2) + (urgente ? 0 : 1)]}', marca: 'hecho', quitar: true, tono: "importante y urgente ? 'coral' : importante ? 'azul' : urgente ? 'amarillo' : 'suave'", vacia: 'Suelta aquí todo lo que tienes en la cabeza' },
        boton('Quitar las hechas', 'quitar_hechas', 'suave', { si: 'alguna(tareas, hecho)' }),
      ],
      como_se_usa: 'Dime cada tarea y si es urgente o importante, y te digo por cuál empezar.',
    },
    pruebas: [
      { con: { tareas: [{ que: 'Ordenar correos', urgente: false, importante: false }, { que: 'Plan del año', importante: true }, { que: 'Caída de la web', urgente: true, importante: true }] }, lee: ['Empieza por: Caída de la web', 'Hazlo ya 1', 'Ponle día 1', 'Delega 0', 'Déjalo 1'], pasos: [{ marca: 'Caída' }, { lee: ['Empieza por: Plan del año', 'Hazlo ya 0'] }, { envia: 'Añadir', valores: { que: 'Pedir tóner', urgente: true } }, { lee: ['Delega 1', 'Empieza por: Plan del año'] }, { pulsa: 'Quitar las hechas' }, { lee: [{ no: 'Caída' }] }] },
    ],
  },
  {
    id: 'reunion_orden_dia',
    pide: [
      'Tengo una reunión de media hora con tres puntos, controla el tiempo', 'Orden del día con minutos para cada tema', 'Que la reunión no se alargue', 'Agenda de la reunión con temporizador por punto', 'Avísanos cuando se acabe el tiempo de cada tema',
      'Reparte una hora entre los puntos a tratar', 'Cronometra la reunión de equipo',
    ],
    para: 'Llevar una reunión punto por punto, con los minutos de cada tema y la hora prevista de acabar. No reparte turnos entre personas ni guarda los acuerdos.',
    ajusta: { puntos: 'temas con sus minutos: [{"que":"Resultados","minutos":10}]' },
    invento: {
      nombre: 'Orden del día', icono: '🗓️', resumen: 'La reunión, tema a tema y a su hora',
      datos: { puntos: [{ que: 'Repaso', minutos: 5 }, { que: 'Temas de hoy', minutos: 20 }, { que: 'Próximos pasos', minutos: 5 }], actual: 0 },
      calculos: {
        cuantos: 'cuenta(puntos)',
        acabada: 'cuantos > 0 y actual >= cuantos',
        tema: "actual < cuantos ? puntos[actual].que : ''",
        quedan_min: '(actual < cuantos ? quedan(tiempo) / 60 : 0) + suma(trozo(puntos, actual + 1), minutos)',
      },
      cronos: { tiempo: { segundos: 'actual < cuantos ? max(1, puntos[actual].minutos * 60) : 60', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'Se acabó el tiempo de {tema}' }] } },
      acciones: {
        empezar: [{ si: 'actual < cuantos', haz: [{ crono: 'tiempo', orden: 'empieza' }] }],
        pausa: [{ crono: 'tiempo', orden: 'para' }],
        siguiente_tema: [{ si: 'actual < cuantos', haz: [
          { pon: 'actual', valor: 'actual + 1' }, { crono: 'tiempo', orden: 'reinicia' },
          { si: 'actual < cuantos', haz: [{ crono: 'tiempo', orden: 'empieza' }, { di: 'Pasamos a {tema}' }], sino: [{ celebra: true }, { di: 'Reunión terminada' }] },
        ] }],
        de_cero: [{ pon: 'actual', valor: '0' }, { crono: 'tiempo', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'reloj', crono: 'tiempo' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cuantos == 0 ? 'Añade el primer tema' : acabada ? 'Reunión terminada' : tema}", tono: "'luz'" },
        { tipo: 'crono', crono: 'tiempo', botones: false, si: 'actual < cuantos', etiqueta: "{quedan(tiempo) <= 0 ? 'Tiempo cumplido' : 'Tema ' + (actual + 1) + ' de ' + cuantos}" },
        fila(
          boton('Empezar', 'empezar', 'principal', { si: 'no en_marcha(tiempo) y actual < cuantos y quedan(tiempo) > 0' }), boton('Pausa', 'pausa', 'normal', { si: 'en_marcha(tiempo)' }),
          boton("{actual + 1 < cuantos ? 'Siguiente' : 'Terminar'}", 'siguiente_tema', 'normal', { si: 'actual < cuantos' }), boton('De cero', 'de_cero', 'suave', { si: 'actual > 0' }),
        ),
        { tipo: 'texto', estilo: 'nota', texto: 'Quedan {techo(quedan_min)} minutos: acabaríais a las {suma_minutos(hora(), techo(quedan_min))}', si: 'cuantos > 0 y no acabada' },
        { tipo: 'lista', de: 'puntos', texto: '{que}', detalle: "{indice < actual ? 'Visto' : indice == actual ? 'Ahora' : ''}", derecha: '{num(minutos)} min', tono: "indice == actual ? 'luz' : indice < actual ? 'suave' : 'normal'",
          al_quitar: [{ si: 'indice == actual', haz: [{ crono: 'tiempo', orden: 'reinicia' }] }, { si: 'indice < actual', haz: [{ pon: 'actual', valor: 'actual - 1' }] }, { quita: 'puntos', fila: 'indice' }] },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otro tema' }, { id: 'minutos', etiqueta: 'Minutos', tipo: 'numero', inicial: '10' }], boton: 'Añadir', en: 'puntos' },
      ],
      como_se_usa: 'Dale a empezar y te aviso cuando se acabe el tiempo de cada tema.',
    },
    pruebas: [
      { con: { puntos: [{ que: 'Ventas', minutos: 10 }, { que: 'Campaña', minutos: 15 }] }, lee: ['Ventas', 'Tema 1 de 2', '10:00', 'Quedan 25 minutos', '12:25'], pasos: [{ pulsa: 'Empezar' }, { espera: 240 }, { lee: ['06:00', 'Quedan 21 minutos', '12:25'] }, { espera: 361 }, { lee: ['Tiempo cumplido', { efecto: 'di' }] }, { pulsa: 'Siguiente' }, { lee: ['Tema 2 de 2', '15:00', 'Visto'] }, { pulsa: 'Terminar' }, { lee: ['Reunión terminada', { efecto: 'celebra' }] }, { pulsa: 'De cero' }, { lee: ['Tema 1 de 2', '10:00'] }] },
      { pasos: [{ quita: 'Repaso' }, { quita: 'Temas de hoy' }, { quita: 'Próximos pasos' }, { lee: ['Añade el primer tema'] }, { envia: 'Añadir', valores: { que: 'Fotos', minutos: 3 } }, { lee: ['03:00', 'Tema 1 de 1'] }] },
    ],
  },
  {
    id: 'turno_palabra',
    pide: [
      'Que todos hablen el mismo tiempo en la reunión', 'Turnos de palabra de dos minutos', 'Somos cinco y siempre habla el mismo', 'Dale la palabra a quien menos ha hablado', 'Moderador de debate con tiempo por persona',
      'Cuánto ha hablado cada uno', 'Ronda de intervenciones con límite de tiempo',
    ],
    para: 'Dar la palabra por turnos con un tiempo máximo y ver cuánto ha hablado cada persona. No sigue los temas de la reunión.',
    ajusta: { gente: 'quiénes son: [{"nombre":"Ana"}]', minutos: 'minutos por turno (0.5 son 30 segundos)' },
    invento: {
      nombre: 'Turno de palabra', icono: '🎙️', resumen: 'Reparte la palabra y mide cuánto habla cada uno',
      datos: { gente: [{ nombre: 'Persona 1', segundos: 0, veces: 0 }, { nombre: 'Persona 2', segundos: 0, veces: 0 }, { nombre: 'Persona 3', segundos: 0, veces: 0 }], minutos: 2, habla: '' },
      cronos: { turno: { segundos: 'minutos * 60', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'Tiempo, {habla}' }] } },
      calculos: { gastado: "habla != '' ? minutos * 60 - quedan(turno) : 0", le_toca: "cuenta(gente) > 0 ? el_menor(gente, veces * 100000 + segundos).nombre : ''" },
      acciones: {
        cerrar_turno: [
          { si: "habla != ''", haz: [{ pon: 'gente', fila: 'posicion(gente, nombre == habla)', campo: 'segundos', valor: 'busca(gente, nombre == habla).segundos + gastado' }] },
          { pon: 'habla', valor: "''" }, { crono: 'turno', orden: 'reinicia' },
        ],
        siguiente: [
          { haz: 'cerrar_turno' },
          { si: 'cuenta(gente) > 0', haz: [{ pon: 'habla', valor: 'le_toca' }, { pon: 'gente', fila: 'posicion(gente, nombre == habla)', campo: 'veces', valor: 'busca(gente, nombre == habla).veces + 1' }, { crono: 'turno', orden: 'empieza' }, { di: 'Habla {habla}' }] },
        ],
        de_cero: [{ pon: 'habla', valor: "''" }, { crono: 'turno', orden: 'reinicia' }, { cada: 'gente', haz: [{ pon: 'gente', fila: 'indice', campo: 'segundos', valor: '0' }, { pon: 'gente', fila: 'indice', campo: 'veces', valor: '0' }] }],
      },
      cuerpo: { forma: 'montones', de: 'gente', valor: 'segundos + (habla == nombre ? gastado : 0)', etiqueta: '{nombre}', texto: '{duracion(segundos + (habla == nombre ? gastado : 0))}' },
      pantalla: [
        { tipo: 'crono', crono: 'turno', botones: false, etiqueta: "{habla == '' ? 'Le toca a ' + le_toca : quedan(turno) > 0 ? 'Habla ' + habla : 'Se acabó, ' + habla}" },
        fila(boton("{habla == '' ? 'Dar la palabra' : 'Siguiente'}", 'siguiente', 'principal', { activo: 'cuenta(gente) > 0' }), boton('Parar', 'cerrar_turno', 'normal', { activo: "habla != ''" })),
        { tipo: 'texto', estilo: 'nota', texto: 'O toca a quien quiera hablar:' },
        { tipo: 'rejilla', de: 'gente', columnas: 3, texto: '{nombre}', tono: "habla == nombre ? 'verde' : 'normal'", toca: [{ si: 'habla != nombre', haz: [{ haz: 'cerrar_turno' }, { pon: 'habla', valor: 'nombre' }, { pon: 'gente', fila: 'indice', campo: 'veces', valor: 'veces + 1' }, { crono: 'turno', orden: 'empieza' }] }] },
        { tipo: 'grupo', titulo: 'Ajustes', piezas: [
          { tipo: 'contador', dato: 'minutos', etiqueta: 'Minutos por turno', min: 0.5, max: 30, paso: 0.5 },
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra persona' }], boton: 'Añadir', al_enviar: [{ anade: 'gente', fila: { nombre: 'nombre', segundos: '0', veces: '0' } }] },
          { tipo: 'lista', de: 'gente', texto: '{nombre}', al_quitar: [{ si: 'habla == nombre', haz: [{ haz: 'cerrar_turno' }] }, { quita: 'gente', fila: 'indice' }] },
          boton('Empezar de cero', 'de_cero', 'suave', { activo: 'suma(gente, veces) > 0' }),
        ] },
      ],
      como_se_usa: 'Dale a dar la palabra: elijo a quien menos ha hablado y aviso cuando se acabe su tiempo.',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Luis'], minutos: 1 }, lee: ['Le toca a Ana', '01:00'], pasos: [{ pulsa: 'Dar la palabra' }, { lee: ['Habla Ana', { efecto: 'di' }] }, { espera: 25 }, { pulsa: 'Siguiente' }, { lee: ['Ana 00:25', 'Habla Luis'] }, { espera: 61 }, { lee: ['Se acabó, Luis', 'Luis 01:00', { efecto: 'suena' }] }, { pulsa: 'Siguiente' }, { lee: ['Habla Ana'] }, { casilla: 1 }, { espera: 10 }, { pulsa: 'Parar' }, { lee: ['Luis 01:10', 'Ana 00:25'] }, { pulsa: 'Empezar de cero' }, { lee: ['Luis 00:00'] }] },
    ],
  },
  {
    id: 'acta_acuerdos',
    pide: [
      'Haz el acta de la reunión con los acuerdos', 'Apunta lo que decidimos y quién se encarga', 'Tareas que salen de la reunión con responsable y fecha', 'Resumen de la reunión para mandarlo al equipo', 'Notas de la reunión con el cliente',
      'En la reunión quedamos en varias cosas, apunta quién hace cada una', 'Compromisos de la reunión de hoy',
    ],
    para: 'Apuntar los acuerdos de una reunión con su responsable y su fecha, y copiar el acta. No mide el tiempo de la reunión.',
    ajusta: { tema: 'de qué era la reunión', asistentes: 'quiénes estaban, en un texto', acuerdos: 'acuerdos: [{"que":"Enviar diseño","quien":"Ana","limite":"2026-12-30"}]' },
    invento: {
      nombre: 'Acta de la reunión', icono: '📝', resumen: 'Los acuerdos, quién los lleva y para cuándo',
      datos: { tema: '', dia: '$hoy', asistentes: '', acuerdos: [], notas: '' },
      calculos: { hechos: 'cuenta(acuerdos, hecho)', tarde: 'cuenta(acuerdos, no hecho y limite y limite < hoy())' },
      acciones: {
        copiar_acta: [{ copia: "Acta{tema ? ': ' + tema : ''} ({fecha(dia)}){asistentes ? '\nAsistentes: ' + asistentes : ''}\n\nAcuerdos:\n{junta(mapa(acuerdos, '- ' + que + (quien ? ' (' + quien + ')' : '') + (limite ? ', para el ' + fecha(limite) : '')), '\n')}{notas ? '\n\nNotas: ' + notas : ''}" }, { di: 'Acta copiada' }],
      },
      cuerpo: { forma: 'medidor', valor: 'hechos', max: 'cuenta(acuerdos)', texto: "{cuenta(acuerdos) == 0 ? 'Sin acuerdos todavía' : hechos + ' de ' + cuenta(acuerdos) + ' cumplidos'}" },
      pantalla: [
        { tipo: 'texto', texto: "{tarde == 1 ? 'Hay 1 acuerdo fuera de plazo' : 'Hay ' + tarde + ' acuerdos fuera de plazo'}", tono: "'coral'", si: 'tarde > 0' },
        pestanas({
          'Acuerdos': [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué se acuerda' }, { id: 'quien', etiqueta: 'Quién lo hace', obligatorio: false }, { id: 'limite', etiqueta: 'Para cuándo', tipo: 'fecha', obligatorio: false }], boton: 'Apuntar', al_enviar: [{ anade: 'acuerdos', fila: { que: 'que', quien: 'quien', limite: 'limite', hecho: 'falso' } }] },
            { tipo: 'lista', de: 'acuerdos', texto: '{que}', detalle: "{quien}{quien y limite ? ' · ' : ''}{limite ? fecha(limite) : ''}", marca: 'hecho', quitar: true, tono: "limite y limite < hoy() y no hecho ? 'coral' : 'normal'", vacia: 'Apunta el primer acuerdo' },
          ],
          'Reunión': [{ tipo: 'campo', dato: 'tema', etiqueta: 'Tema' }, { tipo: 'campo', dato: 'dia', etiqueta: 'Día', formato: 'fecha' }, { tipo: 'campo', dato: 'asistentes', etiqueta: 'Asistentes' }, { tipo: 'campo', dato: 'notas', etiqueta: 'Notas', formato: 'largo' }],
        }),
        boton('Copiar el acta', 'copiar_acta', 'normal', { si: 'cuenta(acuerdos) > 0' }),
      ],
      como_se_usa: 'Dime «Ana manda el diseño el viernes» y lo apunto. Al final, copias el acta.',
    },
    pruebas: [
      { con: { tema: 'Lanzamiento', acuerdos: [{ que: 'Enviar diseño', quien: 'Ana', limite: '$hoy-1' }] }, lee: ['Enviar diseño', 'Ana', '0 de 1 cumplidos', 'Hay 1 acuerdo fuera de plazo', 'Lanzamiento'], pasos: [{ marca: 'Enviar diseño' }, { lee: ['1 de 1 cumplidos', { no: 'fuera de plazo' }] }, { envia: 'Apuntar', valores: { que: 'Revisar textos' } }, { lee: ['1 de 2 cumplidos', 'Revisar textos'] }, { pulsa: 'Copiar el acta' }, { lee: [{ efecto: 'copia' }] }] },
      { lee: ['Sin acuerdos todavía', { no: 'Copiar el acta' }], pasos: [{ envia: 'Apuntar', valores: { que: 'Llamar', quien: 'Luis', limite: '2027-12-30' } }, { quita: 'Llamar' }, { lee: ['Sin acuerdos todavía'] }] },
    ],
  },
  {
    id: 'daily_equipo',
    pide: [
      'La daily del equipo', 'Qué hizo cada uno ayer, qué hace hoy y si está bloqueado', 'Reunión rápida de cada mañana', 'Standup diario', 'Ronda de seguimiento de los cinco del equipo', 'Pregunta a cada uno en qué está hoy', 'Parte diario del equipo para mandar por Slack',
    ],
    para: 'La reunión corta de cada día: qué hizo cada persona, qué hará hoy y qué la bloquea, con resumen para copiar.',
    ajusta: { equipo: 'quiénes son: [{"nombre":"Ana"}]' },
    invento: {
      nombre: 'Daily', icono: '☀️', resumen: 'Ayer, hoy y bloqueos de cada persona',
      datos: { equipo: [{ nombre: 'Persona 1', ayer: '', hara: '', bloqueo: '', listo: false }, { nombre: 'Persona 2', ayer: '', hara: '', bloqueo: '', listo: false }, { nombre: 'Persona 3', ayer: '', hara: '', bloqueo: '', listo: false }], elegida: '' },
      calculos: {
        faltan: 'filtra(equipo, no listo)', hechas: 'cuenta(equipo, listo)', bloqueadas: "filtra(equipo, listo y bloqueo != '')",
        ahora: "alguna(equipo, nombre == elegida) ? elegida : cuenta(faltan) > 0 ? faltan[0].nombre : ''",
      },
      acciones: {
        copiar_resumen: [{ copia: "Daily del {fecha(hoy())}\n{junta(mapa(filtra(equipo, listo), nombre + '\n  Ayer: ' + (ayer ? ayer : 'nada apuntado') + '\n  Hoy: ' + hara + (bloqueo ? '\n  Bloqueo: ' + bloqueo : '')), '\n')}" }, { di: 'Resumen copiado' }],
        nuevo_dia: [{ cada: 'equipo', haz: [{ pon: 'equipo', fila: 'indice', campo: 'ayer', valor: 'hara' }, { pon: 'equipo', fila: 'indice', campo: 'hara', valor: "''" }, { pon: 'equipo', fila: 'indice', campo: 'bloqueo', valor: "''" }, { pon: 'equipo', fila: 'indice', campo: 'listo', valor: 'falso' }] }, { pon: 'elegida', valor: "''" }],
      },
      cuerpo: { forma: 'medidor', valor: 'hechas', max: 'cuenta(equipo)', texto: "{cuenta(equipo) > 0 y hechas == cuenta(equipo) ? 'Todos han hablado' : 'Han hablado ' + hechas + ' de ' + cuenta(equipo)}" },
      pantalla: [
        pestanas({
          'Ronda': [
            { tipo: 'texto', estilo: 'grande', texto: 'Le toca a {ahora}', tono: "'luz'", si: "ahora != ''" },
            { tipo: 'texto', estilo: 'nota', texto: 'Ayer iba a: {busca(equipo, nombre == ahora).ayer}', si: "ahora != '' y busca(equipo, nombre == ahora).ayer != ''" },
            { tipo: 'formulario', si: "ahora != ''", campos: [{ id: 'hizo', etiqueta: 'Qué hizo ayer', obligatorio: false }, { id: 'tarea', etiqueta: 'Qué hace hoy' }, { id: 'freno', etiqueta: 'Qué le bloquea', obligatorio: false }], boton: 'Listo, el siguiente',
              al_enviar: [
                { si: "hizo != ''", haz: [{ pon: 'equipo', fila: 'posicion(equipo, nombre == ahora)', campo: 'ayer', valor: 'hizo' }] },
                { pon: 'equipo', fila: 'posicion(equipo, nombre == ahora)', campo: 'hara', valor: 'tarea' }, { pon: 'equipo', fila: 'posicion(equipo, nombre == ahora)', campo: 'bloqueo', valor: 'freno' },
                { pon: 'equipo', fila: 'posicion(equipo, nombre == ahora)', campo: 'listo', valor: 'verdadero' }, { pon: 'elegida', valor: "''" }, { si: 'cuenta(faltan) == 0', haz: [{ celebra: true }] },
              ] },
            { ...fila(boton('Copiar resumen', 'copiar_resumen', 'principal'), boton('Nuevo día', 'nuevo_dia', 'suave')), si: 'hechas > 0' },
          ],
          'Lo dicho': [{ tipo: 'lista', de: 'filtra(equipo, listo)', texto: '{nombre}: {hara}', detalle: "{bloqueo ? 'Bloqueo: ' + bloqueo : ''}", tono: "bloqueo ? 'coral' : 'normal'", toca: [{ pon: 'elegida', valor: 'nombre' }], vacia: 'Todavía no ha hablado nadie' }],
          'Equipo': [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ anade: 'equipo', fila: { nombre: 'nombre', ayer: "''", hara: "''", bloqueo: "''", listo: 'falso' } }] },
            { tipo: 'lista', de: 'equipo', texto: '{nombre}', quitar: true },
          ],
        }),
      ],
      como_se_usa: 'Cada uno dice qué hace hoy y qué le frena. Al acabar, copias el resumen.',
    },
    pruebas: [
      { con: { equipo: ['Ana', 'Luis'] }, lee: ['Le toca a Ana', 'Han hablado 0 de 2'], pasos: [{ envia: 'Listo, el siguiente', valores: { hizo: 'Banners', tarea: 'Informe', freno: 'Falta el acceso' } }, { lee: ['Le toca a Luis', 'Ana: Informe', 'Bloqueo: Falta el acceso', 'Han hablado 1 de 2'] }, { envia: 'Listo, el siguiente', valores: { tarea: 'Vídeo' } }, { lee: ['Todos han hablado', { no: 'Le toca' }, { efecto: 'celebra' }] }, { pulsa: 'Copiar resumen' }, { lee: [{ efecto: 'copia' }] }, { pulsa: 'Nuevo día' }, { lee: ['Ayer iba a: Informe', 'Han hablado 0 de 2'] }] },
    ],
  },
  {
    id: 'seguimiento_propuestas',
    pide: [
      'Lleva las propuestas que he mandado y si me han contestado', 'A qué clientes tengo que reclamar respuesta', 'Presupuestos enviados pendientes de aprobar', 'Seguimiento de ofertas comerciales', 'He enviado una propuesta de 3000 euros, apúntala', 'Cuántas propuestas gano y cuántas pierdo',
      'Avísame de las propuestas que llevan más de una semana sin respuesta',
    ],
    para: 'Propuestas o presupuestos ya enviados: cuáles esperan respuesta, a quién toca insistir y cuántas se ganan. No calcula el presupuesto ni sigue contactos por fases.',
    ajusta: { propuestas: 'propuestas: [{"cliente":"Café Sol","importe":3000,"enviada":"2026-12-15","estado":"Esperando"}] (estado: Esperando, Ganada o Perdida)', dias_aviso: 'a los cuántos días sin respuesta toca insistir' },
    invento: {
      nombre: 'Propuestas enviadas', icono: '📨', resumen: 'Qué propuestas esperan respuesta y a quién insistir',
      datos: { propuestas: [], dias_aviso: 7 },
      calculos: {
        vivas: "ordena(filtra(propuestas, estado == 'Esperando'), enviada)",
        ganadas: "filtra(propuestas, estado == 'Ganada')", cerradas: "filtra(propuestas, estado != 'Esperando')",
        insistir: 'cuenta(vivas, dias_entre(enviada, hoy()) >= dias_aviso)',
      },
      cuerpo: { forma: 'texto', texto: '{euros(suma(vivas, importe), 0)}' },
      pantalla: [
        fila(cifra('Esperan', 'cuenta(vivas)'), cifra('Toca insistir', 'insistir', { tono: "insistir > 0 ? 'coral' : 'normal'" }), cifra('Ganadas', "cuenta(cerradas) > 0 ? pct(100 * cuenta(ganadas) / cuenta(cerradas), 0) : '0 %'", { detalle: '{euros(suma(ganadas, importe), 0)}', tono: "'verde'" })),
        pestanas({
          'En el aire': [
            { tipo: 'repite', de: 'vivas', vacia: 'No hay propuestas esperando', piezas: [
              { tipo: 'texto', texto: "{cliente} · {euros(importe)} · {dias_entre(enviada, hoy()) <= 0 ? 'enviada hoy' : dias_entre(enviada, hoy()) == 1 ? 'hace 1 día' : 'hace ' + dias_entre(enviada, hoy()) + ' días'}", tono: "dias_entre(enviada, hoy()) >= dias_aviso ? 'coral' : 'normal'" },
              fila(boton('Ganada', [{ pon: 'propuestas', fila: 'fila', campo: 'estado', valor: "'Ganada'" }, { celebra: true }], 'normal', { tono: "'verde'" }), boton('Perdida', [{ pon: 'propuestas', fila: 'fila', campo: 'estado', valor: "'Perdida'" }], 'suave')),
            ] },
            { tipo: 'formulario', campos: [{ id: 'cliente', etiqueta: 'Cliente' }, { id: 'importe', etiqueta: 'Euros', tipo: 'numero' }, { id: 'enviada', etiqueta: 'Enviada el', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Apuntar propuesta', al_enviar: [{ anade: 'propuestas', fila: { cliente: 'cliente', importe: 'importe', enviada: 'enviada', estado: "'Esperando'" } }] },
          ],
          'Aviso': [
            { tipo: 'contador', dato: 'dias_aviso', etiqueta: 'Insistir a los (días)', min: 1, max: 90 },
          ],
          'Cerradas': [{ tipo: 'lista', de: 'cerradas', texto: '{cliente}', detalle: '{estado}', derecha: '{euros(importe)}', quitar: true, tono: "estado == 'Ganada' ? 'verde' : 'suave'", vacia: 'Ninguna cerrada todavía' }],
        }),
      ],
      como_se_usa: 'Dime a quién has mandado propuesta y de cuánto, y te digo cuándo insistir.',
    },
    pruebas: [
      { con: { propuestas: [{ cliente: 'Café Sol', importe: 3000, enviada: '$hoy-10', estado: 'Esperando' }, { cliente: 'Moda Luna', importe: 1500, enviada: '$hoy-2' , estado: 'Esperando' }] }, lee: ['4500 €', 'Café Sol · 3000 € · hace 10 días', 'hace 2 días', 'Toca insistir: 1'], pasos: [{ pulsa: 'Ganada' }, { lee: ['1500 €', '100 %', { efecto: 'celebra' }] }, { pulsa: 'Perdida' }, { lee: ['50 %', '0 €', 'No hay propuestas esperando', 'Moda Luna'] }, { envia: 'Apuntar propuesta', valores: { cliente: 'Taller Ruiz', importe: 800 } }, { lee: ['800 €', 'enviada hoy', 'Toca insistir: 0'] }] },
    ],
  },
  {
    id: 'embudo_ventas',
    pide: [
      'El embudo de ventas de la agencia', 'Pipeline comercial con los clientes potenciales', 'En qué fase está cada posible cliente', 'Un CRM sencillo para mis contactos', 'Previsión de ventas según la probabilidad de cerrar', 'Lleva los tratos abiertos: contacto, reunión, propuesta y cierre',
      'Cuánto puedo facturar si salen las oportunidades que tengo',
    ],
    para: 'Posibles clientes que avanzan por fases comerciales, con el valor previsto según la probabilidad de cada fase. Para el embudo de una web o de una campaña hay otro.',
    ajusta: { fases: 'fases con su probabilidad de cerrar: [{"nombre":"Reunión","prob":30}]', tratos: 'oportunidades: [{"cliente":"Café Sol","importe":2000,"paso":0}] (paso: 0 es la primera fase)' },
    invento: {
      nombre: 'Embudo de ventas', icono: '🤝', resumen: 'Posibles clientes por fase y lo que puede entrar',
      datos: { fases: [{ nombre: 'Contacto', prob: 10 }, { nombre: 'Reunión', prob: 30 }, { nombre: 'Propuesta', prob: 60 }, { nombre: 'Ganado', prob: 100 }], tratos: [] },
      calculos: { ultima: 'cuenta(fases) - 1', previsto: 'suma(tratos, importe * (fases[paso] ? fases[paso].prob : 0) / 100)' },
      cuerpo: { forma: 'montones', de: 'fases', valor: 'suma(filtra(tratos, paso == fuera.indice), importe)', etiqueta: '{nombre}', texto: '{euros(suma(filtra(tratos, paso == fuera.indice), importe), 0)}' },
      pantalla: [
        fila(cifra('Si sale todo', 'euros(suma(tratos, importe), 0)'), cifra('Lo previsible', 'euros(previsto, 0)', { tono: "'luz'" })),
        pestanas({
          'Clientes': [
            { tipo: 'texto', estilo: 'nota', texto: 'Toca uno para pasarlo de fase.', si: 'cuenta(tratos) > 0' },
            { tipo: 'lista', de: 'ordena(tratos, 0 - paso)', texto: '{cliente}', detalle: "{fases[paso] ? fases[paso].nombre : ''}", derecha: '{euros(importe)}', quitar: true, tono: "paso >= ultima ? 'verde' : 'normal'", toca: [{ si: 'paso < ultima', haz: [{ pon: 'tratos', fila: 'fila', campo: 'paso', valor: 'paso + 1' }, { si: 'fila.paso >= ultima', haz: [{ celebra: true }] }] }], vacia: 'Apunta tu primer posible cliente' },
            { tipo: 'formulario', campos: [{ id: 'cliente', etiqueta: 'Cliente' }, { id: 'importe', etiqueta: 'Euros', tipo: 'numero' }], boton: 'Añadir', al_enviar: [{ anade: 'tratos', fila: { cliente: 'cliente', importe: 'importe', paso: '0' } }] },
          ],
          'Fases': [
            { tipo: 'repite', de: 'fases', piezas: [{ tipo: 'deslizador', dato: 'fila.prob', min: 0, max: 100, paso: 5, etiqueta: '{nombre}', valor: '{pct(prob)}' }] },
            { tipo: 'texto', estilo: 'nota', texto: 'Qué probabilidad de cerrar tiene cada fase.' },
          ],
        }),
      ],
      como_se_usa: 'Apunta cada posible cliente y tócalo cuando pase de fase.',
    },
    pruebas: [
      { con: { tratos: [{ cliente: 'Café Sol', importe: 2000, paso: 1 }, { cliente: 'Moda Luna', importe: 5000 }] }, lee: ['7000 €', '1100 €', 'Café Sol · Reunión', 'Moda Luna · Contacto'], pasos: [{ toca: 'Café Sol' }, { lee: ['1700 €', 'Propuesta 2000 €'] }, { toca: 'Café Sol' }, { lee: ['2500 €', 'Café Sol · Ganado', { efecto: 'celebra' }] }, { quita: 'Moda Luna' }, { lee: ['2000 €', { no: 'Moda Luna' }] }, { envia: 'Añadir', valores: { cliente: 'Taller', importe: 100 } }, { lee: ['2010 €', '2100 €'] }] },
    ],
  },
  {
    id: 'comisiones_ventas',
    pide: [
      'Calcula las comisiones de los comerciales', 'Cuánto se lleva cada vendedor este mes', 'Comisión del 5 por ciento de lo que venda cada uno', 'Incentivos del equipo de ventas', 'Un 8 % de comisión y el 12 a partir de 10000 euros', 'Apunta las ventas de cada comercial y su comisión',
      'Mi variable según lo que facture',
    ],
    para: 'Comisión de cada vendedor según lo que vende, con un porcentaje mejor al pasar de un objetivo. No sigue clientes potenciales.',
    ajusta: { gente: 'vendedores: [{"nombre":"Ana"}]', comision: 'porcentaje de comisión', objetivo: 'ventas a partir de las que mejora la comisión (0 si no hay)', comision_extra: 'porcentaje sobre lo que pase del objetivo', ventas: 'ventas: [{"quien":"Ana","importe":1200,"que":"Web"}]' },
    invento: {
      nombre: 'Comisiones', icono: '💶', resumen: 'Lo que vende cada uno y la comisión que le toca',
      datos: { gente: [{ nombre: 'Vendedor 1' }, { nombre: 'Vendedor 2' }], comision: 5, objetivo: 0, comision_extra: 0, ventas: [] },
      calculos: {
        vendido: 'mapa(gente, suma(filtra(ventas, quien == fuera.nombre), importe))',
        ganado: 'mapa(vendido, objetivo > 0 y fila > objetivo ? redondea(objetivo * comision / 100 + (fila - objetivo) * comision_extra / 100, 2) : redondea(fila * comision / 100, 2))',
      },
      cuerpo: { forma: 'montones', de: 'gente', valor: 'ganado[indice]', etiqueta: '{nombre}', texto: '{euros(ganado[indice])}' },
      pantalla: [
        fila(cifra('Vendido', 'euros(suma(vendido))'), cifra('Comisiones', 'euros(suma(ganado))', { tono: "'luz'" })),
        pestanas({
          'Ventas': [
            { tipo: 'formulario', campos: [{ id: 'quien', etiqueta: 'Quién vende', tipo: 'opciones', opciones: 'gente.nombre' }, { id: 'que', etiqueta: 'Qué (si quieres)', obligatorio: false }, { id: 'importe', etiqueta: 'Euros', tipo: 'numero' }], boton: 'Apuntar venta', en: 'ventas' },
            { tipo: 'lista', de: 'ventas', texto: '{quien}', detalle: '{que}', derecha: '{euros(importe)}', quitar: true, vacia: 'Sin ventas todavía' },
          ],
          'Comisión': [
            { tipo: 'contador', dato: 'comision', etiqueta: 'Comisión (%)', min: 0, max: 100, paso: 0.5 },
            numero('objetivo', 'Mejora a partir de (€, 0 si no hay)'),
            { tipo: 'contador', dato: 'comision_extra', etiqueta: 'Comisión de lo que pase (%)', min: 0, max: 100, paso: 0.5, si: 'objetivo > 0' },
          ],
          'Equipo': [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir', en: 'gente' },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', derecha: 'Vende {euros(vendido[indice])}', quitar: true },
          ],
        }),
      ],
      como_se_usa: 'Dime «Ana ha vendido 1200» y le sumo su comisión.',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Luis'], comision: 8, objetivo: 10000, comision_extra: 12 }, lee: ['Ana', 'Luis', '0 €'], pasos: [{ envia: 'Apuntar venta', valores: { quien: 'Ana', importe: 12000 } }, { envia: 'Apuntar venta', valores: { quien: 'Luis', importe: 999.99, que: 'Logo' } }, { lee: ['Ana 1040 €', 'Luis 80 €', '1120 €', '12.999,99 €'] }, { quita: 'Ana' }, { lee: ['Ana 0 €', '80 €'] }] },
    ],
  },
  {
    id: 'turnos_rotativos',
    pide: [
      'Haz el cuadrante de turnos del equipo', 'Turnos de mañana y tarde que vayan rotando cada semana', 'A quién le toca la guardia esta semana', 'Quién teletrabaja la semana que viene', 'Reparte los turnos entre Ana, Luis y Marta', 'Rotación semanal para atender el teléfono',
      'Cuadrante de horarios del personal',
    ],
    para: 'Turnos de trabajo o guardias que rotan entre personas cada semana. No es para vacaciones ni para repartir tareas sueltas.',
    ajusta: { gente: 'quiénes son: [{"nombre":"Ana"}]', turnos: 'turnos en orden de rotación: ["Mañana","Tarde","Noche"] o ["Guardia","Libre","Libre"]', desde: 'fecha en la que empieza la rotación' },
    invento: {
      nombre: 'Turnos del equipo', icono: '🔄', resumen: 'Turnos que rotan solos cada semana',
      datos: { gente: [{ nombre: 'Persona 1' }, { nombre: 'Persona 2' }], turnos: ['Mañana', 'Tarde'], desde: '$hoy', adelanto: 0 },
      calculos: {
        lunes: LUNES,
        primer_lunes: `suma_dias(desde, 0 - posicion(${SEMANA}, fila == dia_semana(desde)))`,
        semana: 'dias_entre(primer_lunes, lunes) / 7 + adelanto',
        lunes_visto: 'suma_dias(lunes, adelanto * 7)',
        cuantos: 'max(1, cuenta(turnos))',
        cuadro: "mapa(gente, cuenta(turnos) > 0 ? turnos[resto(indice + semana, cuantos)] : '')",
      },
      acciones: {
        semana_siguiente: [{ pon: 'adelanto', valor: 'adelanto + 1' }], semana_anterior: [{ pon: 'adelanto', valor: 'adelanto - 1' }],
        copiar_turnos: [{ copia: "Turnos de la semana del {fecha(lunes_visto)}\n{junta(mapa(gente, nombre + ': ' + cuadro[indice]), '\n')}" }, { di: 'Turnos copiados' }],
      },
      cuerpo: { forma: 'montones', de: 'unicos(turnos)', valor: 'cuenta(cuadro, fila == fuera.fila)', etiqueta: '{fila}', texto: "{junta(filtra(gente.nombre, cuadro[indice] == fuera.fila), ', ')}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{adelanto == 0 ? 'Esta semana' : adelanto == 1 ? 'La semana que viene' : 'Semana del ' + fecha(lunes_visto)}", tono: "adelanto == 0 ? 'luz' : 'normal'" },
        fila(boton('‹ Anterior', 'semana_anterior'), boton('Siguiente ›', 'semana_siguiente')),
        { tipo: 'tabla', de: 'gente', columnas: [{ titulo: 'Quién', texto: '{nombre}' }, { titulo: 'Turno', texto: '{cuadro[indice]}' }, { titulo: 'Luego', texto: "{cuenta(turnos) > 0 ? turnos[resto(indice + semana + 1, cuantos)] : ''}" }], vacia: 'Añade a la gente' },
        boton('Copiar para mandarlo', 'copiar_turnos', 'suave', { si: 'cuenta(gente) > 0' }),
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Gente', piezas: [{ tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir persona', en: 'gente' }, { tipo: 'lista', de: 'gente', texto: '{nombre}', quitar: true }] },
          { titulo: 'Turnos', piezas: [{ tipo: 'formulario', campos: [{ id: 'cual', etiqueta: 'Turno' }], boton: 'Añadir turno', al_enviar: [{ anade: 'turnos', valor: 'cual' }] }, { tipo: 'lista', de: 'turnos', texto: '{fila}', quitar: true }, { tipo: 'campo', dato: 'desde', formato: 'fecha', etiqueta: 'La rotación empieza el' }] },
        ] },
      ],
      como_se_usa: 'Dime quiénes sois y los turnos, y cada semana van rotando solos.',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Luis', 'Marta'], turnos: ['Mañana', 'Tarde', 'Noche'] }, lee: ['Esta semana', 'Ana | Mañana | Tarde', 'Luis | Tarde | Noche', 'Marta | Noche | Mañana'], pasos: [{ pulsa: 'Siguiente ›' }, { lee: ['La semana que viene', 'Ana | Tarde', 'Marta | Mañana'] }, { pulsa: '‹ Anterior' }, { pulsa: '‹ Anterior' }, { lee: ['Ana | Noche | Mañana', 'Semana del'] }] },
      { con: { gente: ['Eva', 'Iker'], turnos: ['Guardia', 'Libre'], desde: '$hoy-7' }, lee: ['Eva | Libre | Guardia', 'Iker | Guardia | Libre'], pasos: [{ envia: 'Añadir persona', valores: { nombre: 'Noa' } }, { lee: ['Noa | Libre'] }] },
    ],
  },
  {
    id: 'vacaciones_equipo',
    pide: [
      'Controla las vacaciones del equipo', 'Cuántos días de vacaciones me quedan', 'Quién está de vacaciones y si coinciden dos', 'Tengo 22 días laborables de vacaciones, ve restando', 'Apunta que Ana se va del 3 al 14 de agosto', 'Calendario de ausencias de la oficina',
      'Días libres que ha gastado cada uno',
    ],
    para: 'Días de vacaciones del trabajo que ha pedido cada persona, los que le quedan y si coinciden. No es para planear un viaje.',
    ajusta: { gente: 'quiénes son y sus días al año: [{"nombre":"Ana","dias":22}]', tipo: '"Laborables" o "Naturales"', periodos: 'vacaciones pedidas: [{"quien":"Ana","desde":"2027-08-02","hasta":"2027-08-13"}]', festivos: 'festivos que no cuentan: ["2027-01-06"]' },
    invento: {
      nombre: 'Vacaciones', icono: '🏖️', resumen: 'Días que le quedan a cada uno y quién coincide',
      datos: { gente: [{ nombre: 'Persona 1', dias: 22 }, { nombre: 'Persona 2', dias: 22 }], tipo: 'Laborables', periodos: [], festivos: [] },
      calculos: {
        cuentan: `mapa(periodos, hasta >= desde ? cuenta(rango(0, dias_entre(desde, hasta)), tipo == 'Naturales' o no contiene(${FINDE}, dia_semana(suma_dias(desde, fila))) y no contiene(festivos, suma_dias(desde, fila))) : 0)`,
        fuera_hoy: 'unicos(filtra(periodos, desde <= hoy() y hasta >= hoy()).quien)',
      },
      cuerpo: { forma: 'montones', de: 'gente', valor: 'max(0, dias - suma(periodos, quien == fuera.nombre ? cuentan[indice] : 0))', etiqueta: '{nombre}', texto: '{num(dias - suma(periodos, quien == fuera.nombre ? cuentan[indice] : 0))}' },
      pantalla: [
        { tipo: 'texto', texto: "{cuenta(fuera_hoy) > 0 ? 'Hoy está fuera: ' + junta(fuera_hoy) : 'Días que le quedan a cada uno'}", tono: "cuenta(fuera_hoy) > 0 ? 'luz' : 'suave'" },
        pestanas({
          'Vacaciones': [
            { tipo: 'formulario', campos: [{ id: 'quien', etiqueta: 'Quién', tipo: 'opciones', opciones: 'gente.nombre' }, { id: 'desde', etiqueta: 'Primer día', tipo: 'fecha' }, { id: 'hasta', etiqueta: 'Último día', tipo: 'fecha' }], boton: 'Apuntar', al_enviar: [{ si: 'hasta < desde', haz: [{ di: 'El último día va antes que el primero' }, { suena: 'mal' }], sino: [{ anade: 'periodos', fila: { quien: 'quien', desde: 'desde', hasta: 'hasta' } }] }] },
            { tipo: 'lista', de: 'periodos', texto: '{quien}: {num(cuentan[indice])} días', detalle: "{fecha(desde)} a {fecha(hasta)}{alguna(periodos, quien != fuera.quien y desde <= fuera.hasta y hasta >= fuera.desde) ? ' · coincide con ' + junta(unicos(filtra(periodos, quien != fuera.quien y desde <= fuera.hasta y hasta >= fuera.desde).quien)) : ''}", tono: "alguna(periodos, quien != fuera.quien y desde <= fuera.hasta y hasta >= fuera.desde) ? 'amarillo' : 'normal'", quitar: true, vacia: 'Nadie ha pedido vacaciones' },
          ],
          'Equipo': [
            { tipo: 'repite', de: 'gente', piezas: [{ tipo: 'contador', dato: 'fila.dias', etiqueta: '{nombre}, días al año', min: 0, max: 60 }] },
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra persona' }, { id: 'dias', etiqueta: 'Días', tipo: 'numero', inicial: '22' }], boton: 'Añadir', en: 'gente' },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', quitar: true },
          ],
          'Días': [
            { tipo: 'opciones', dato: 'tipo', etiqueta: 'Se cuentan', opciones: ['Laborables', 'Naturales'] },
            { tipo: 'formulario', campos: [{ id: 'cuando', etiqueta: 'Festivo que no cuenta', tipo: 'fecha' }], boton: 'Añadir festivo', al_enviar: [{ anade: 'festivos', valor: 'cuando' }], si: "tipo == 'Laborables'" },
            { tipo: 'lista', de: 'festivos', texto: '{fecha(fila)}', quitar: true, vacia: 'Sin festivos apuntados', si: "tipo == 'Laborables'" },
          ],
        }),
      ],
      como_se_usa: 'Dime «Ana, del 2 al 13 de agosto» y le resto los días.',
    },
    pruebas: [
      { con: { gente: [{ nombre: 'Ana', dias: 22 }, { nombre: 'Luis', dias: 23 }], festivos: ['2027-03-19'] }, lee: ['Ana 22', 'Luis 23'], pasos: [{ envia: 'Apuntar', valores: { quien: 'Ana', desde: '2027-03-15', hasta: '2027-03-21' } }, { lee: ['Ana: 4 días', 'Ana 18', { no: 'coincide' }] }, { envia: 'Apuntar', valores: { quien: 'Luis', desde: '2027-03-18', hasta: '2027-03-22' } }, { lee: ['Luis: 2 días', 'Luis 21', 'coincide con Luis', 'coincide con Ana'] }, { pon: 'Se cuentan', valor: 'Naturales' }, { lee: ['Ana 15', 'Luis 18'] }, { envia: 'Apuntar', valores: { quien: 'Ana', desde: '2027-05-10', hasta: '2027-05-01' } }, { lee: ['Ana 15', { efecto: 'di' }] }] },
      { con: { gente: [{ nombre: 'Eva', dias: 22 }], periodos: [{ quien: 'Eva', desde: '$hoy-1', hasta: '$hoy+1' }] }, lee: ['Hoy está fuera: Eva'], pasos: [{ quita: 'Eva: ' }, { lee: ['Eva 22', 'Nadie ha pedido vacaciones'] }] },
    ],
  },
  {
    id: 'matriz_responsables',
    pide: [
      'Quién se encarga de qué en el proyecto', 'Una matriz RACI', 'Reparto de responsabilidades del equipo', 'Quién hace, quién decide y a quién hay que avisar', 'Define los responsables de cada parte del proyecto', 'Que quede claro de quién es cada cosa',
      'Quién aprueba cada tarea y quién la ejecuta',
    ],
    para: 'Dejar claro, para cada tarea del proyecto, quién la hace, quién decide, a quién consultar y a quién avisar. No lleva el avance de las tareas.',
    ajusta: { gente: 'quiénes son: [{"nombre":"Ana"}]', tareas: 'tareas: [{"que":"Textos","hace":"Ana","decide":"Luis","consulta":"","avisa":""}]' },
    invento: {
      nombre: 'Quién se encarga', icono: '🧭', resumen: 'Quién hace, quién decide y a quién avisar en cada tarea',
      datos: { gente: [{ nombre: 'Persona 1' }, { nombre: 'Persona 2' }, { nombre: 'Persona 3' }], tareas: [] },
      cuerpo: { forma: 'pequeno' },
      acciones: { copiar_reparto: [{ copia: "{junta(mapa(tareas, que + ': hace ' + hace + ', decide ' + decide + (consulta ? ', consultar a ' + consulta : '') + (avisa ? ', avisar a ' + avisa : '')), '\n')}" }, { di: 'Reparto copiado' }] },
      pantalla: [
        pestanas({
          'Tareas': [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Tarea' }, { id: 'hace', etiqueta: 'Quién la hace', tipo: 'opciones', opciones: 'gente.nombre' }, { id: 'decide', etiqueta: 'Quién decide', tipo: 'opciones', opciones: 'gente.nombre' }, { id: 'consulta', etiqueta: 'A quién consultar', obligatorio: false }, { id: 'avisa', etiqueta: 'A quién avisar', obligatorio: false }], boton: 'Añadir', en: 'tareas' },
          ],
          'Reparto': [
            { tipo: 'lista', de: 'tareas', texto: '{que}', detalle: "Decide {decide}{consulta ? ' · consultar a ' + consulta : ''}{avisa ? ' · avisar a ' + avisa : ''}", derecha: '{hace}', quitar: true, vacia: 'Añade la primera tarea' },
            boton('Copiar el reparto', 'copiar_reparto', 'normal', { si: 'cuenta(tareas) > 0' }),
          ],
          'Gente': [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir persona', en: 'gente' },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', detalle: 'Decide en {cuenta(tareas, decide == fuera.nombre)}', derecha: 'Hace {cuenta(tareas, hace == fuera.nombre)}', quitar: true },
          ],
        }),
      ],
      como_se_usa: 'Dime «los textos los hace Ana y decide Luis», y así con cada tarea.',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Luis'] }, lee: ['Ana', 'Luis', 'Añade la primera tarea'], pasos: [{ envia: 'Añadir', valores: { que: 'Textos', hace: 'Ana', decide: 'Luis', avisa: 'Cliente' } }, { envia: 'Añadir', valores: { que: 'Fotos', hace: 'Ana', decide: 'Ana' } }, { lee: ['Hace 2', 'Decide Luis · avisar a Cliente', 'Decide en 1'] }, { pulsa: 'Copiar el reparto' }, { quita: 'Fotos' }, { lee: ['Hace 1', 'Decide en 0', { no: 'Fotos' }] }] },
    ],
  },
  {
    id: 'checklist_entrega',
    pide: [
      'Lista de comprobación antes de entregar un proyecto', 'Que no se me olvide nada al entregarle el trabajo al cliente', 'Checklist de entrega de una web o un diseño', 'Repaso final antes de mandar los archivos', 'Control de calidad del proyecto', 'Qué tengo que revisar antes de dar por cerrado un encargo',
    ],
    para: 'Repaso final antes de entregar un trabajo a un cliente. Para lanzar una campaña de anuncios o revisar el SEO hay otras listas.',
    ajusta: { cosas: 'lo que hay que revisar, si da su propia lista: [{"que":"Revisar textos","parte":"Revisión"}]', partes: 'partes de la lista: ["Revisión","Archivos","Cliente"]' },
    invento: {
      nombre: 'Lista de entrega', icono: '📦', resumen: 'Todo lo que hay que revisar antes de entregar',
      datos: {
        partes: ['Revisión', 'Archivos', 'Cliente'], ver: 'Todo',
        cosas: [
          { que: 'Está todo lo que se prometió en el presupuesto', parte: 'Revisión', hecho: false }, { que: 'Textos sin faltas, leídos por otra persona', parte: 'Revisión', hecho: false },
          { que: 'Nombre, teléfono y dirección del cliente correctos', parte: 'Revisión', hecho: false }, { que: 'Probado en móvil y en ordenador', parte: 'Revisión', hecho: false },
          { que: 'Derechos de fotos, música y letras', parte: 'Revisión', hecho: false }, { que: 'Formatos finales y editables', parte: 'Archivos', hecho: false },
          { que: 'Nombres de archivo claros, sin «final2»', parte: 'Archivos', hecho: false }, { que: 'Copia guardada en la carpeta del cliente', parte: 'Archivos', hecho: false },
          { que: 'Accesos y contraseñas entregados de forma segura', parte: 'Cliente', hecho: false }, { que: 'Mensaje con lo que se entrega y cómo se usa', parte: 'Cliente', hecho: false },
          { que: 'Visto bueno del cliente por escrito', parte: 'Cliente', hecho: false }, { que: 'Factura final enviada', parte: 'Cliente', hecho: false },
        ],
      },
      calculos: { visibles: "filtra(cosas, ver == 'Todo' o parte == ver)", hechas: 'cuenta(cosas, hecho)', todo: 'cuenta(cosas)' },
      acciones: { empezar_otra_entrega: [{ cada: 'cosas', haz: [{ pon: 'cosas', fila: 'indice', campo: 'hecho', valor: 'falso' }] }, { pon: 'ver', valor: "'Todo'" }] },
      cuerpo: { forma: 'medidor', valor: 'hechas', max: 'todo', texto: "{todo > 0 y hechas == todo ? 'Listo para entregar' : 'Faltan ' + (todo - hechas)}" },
      pantalla: [
        { tipo: 'opciones', dato: 'ver', opciones: "une('Todo', partes)" },
        { tipo: 'lista', de: 'visibles', texto: '{que}', marca: 'hecho', quitar: true, vacia: 'Nada que revisar aquí' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Algo más que revisar' }, { id: 'parte', etiqueta: 'Parte', tipo: 'opciones', opciones: 'partes', inicial: 'partes[0]' }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { que: 'que', parte: 'parte', hecho: 'falso' } }] },
        boton('Empezar otra entrega', 'empezar_otra_entrega', 'suave', { activo: 'hechas > 0' }),
      ],
      como_se_usa: 'Toca cada cosa cuando esté revisada. Cuando el medidor se llena, a entregar.',
    },
    pruebas: [
      { lee: ['Faltan 12', 'Factura final enviada'], pasos: [{ marca: 'Factura' }, { lee: ['Faltan 11'] }, { pon: '', valor: 'Archivos' }, { lee: [{ no: 'Factura' }, 'Formatos finales'] }, { envia: 'Añadir', valores: { que: 'Vídeo en vertical', parte: 'Archivos' } }, { lee: ['Faltan 12', 'Vídeo en vertical'] }, { pulsa: 'Empezar otra entrega' }, { lee: ['Faltan 13', 'Factura'] }] },
      { con: { cosas: [{ que: 'Logo en vectorial', parte: 'Archivos' }] }, lee: ['Faltan 1'], pasos: [{ marca: 'Logo' }, { lee: ['Listo para entregar'] }] },
    ],
  },
  {
    id: 'votacion_ideas',
    pide: [
      'Votemos qué idea nos gusta más', 'Votación secreta en el equipo pasando el móvil', 'Tenemos cuatro propuestas y no nos ponemos de acuerdo', 'Que cada uno reparta tres votos entre las ideas', 'Elegir el nombre de la campaña entre todos', 'Votar por puntos en una lluvia de ideas',
      'Encuesta rápida en la reunión',
    ],
    para: 'Elegir entre varias ideas votando en secreto: el móvil pasa de mano en mano y al final salen los resultados. No puntúa por criterios.',
    ajusta: { ideas: 'ideas u opciones: [{"que":"Campaña de verano"}]', personas: 'cuántas personas votan', votos_cada: 'votos que tiene cada una' },
    invento: {
      nombre: 'Votación', icono: '🗳️', resumen: 'Votos secretos y el resultado al final',
      datos: { ideas: [{ que: 'Idea 1', votos: 0, mios: 0 }, { que: 'Idea 2', votos: 0, mios: 0 }, { que: 'Idea 3', votos: 0, mios: 0 }], personas: 4, votos_cada: 1, turno: 1 },
      calculos: {
        acabada: 'turno > personas', puestos: 'suma(ideas, mios)', le_quedan: 'votos_cada - puestos', mejor: 'max(ideas, votos)',
        ganan: 'filtra(ideas, votos == mejor)',
      },
      acciones: {
        siguiente_persona: [{ si: 'no acabada y puestos > 0', haz: [
          { cada: 'ideas', haz: [{ pon: 'ideas', fila: 'indice', campo: 'votos', valor: 'votos + mios' }, { pon: 'ideas', fila: 'indice', campo: 'mios', valor: '0' }] },
          { pon: 'turno', valor: 'turno + 1' },
          { si: 'acabada', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: "{cuenta(ganan) == 1 ? 'Gana ' + ganan[0].que : 'Empate entre ' + junta(ganan.que, ' y ')}" }], sino: [{ di: 'Pasa el móvil a la persona {turno}' }] },
        ] }],
        votar_de_nuevo: [{ cada: 'ideas', haz: [{ pon: 'ideas', fila: 'indice', campo: 'votos', valor: '0' }, { pon: 'ideas', fila: 'indice', campo: 'mios', valor: '0' }] }, { pon: 'turno', valor: '1' }],
      },
      cuerpo: { forma: 'montones', de: 'ideas', valor: 'acabada ? votos : 0', etiqueta: '{que}', texto: "{acabada ? votos : '?'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{acabada ? (cuenta(ganan) == 1 ? 'Gana ' + ganan[0].que : 'Empate: ' + junta(ganan.que, ' y ')) : 'Vota la persona ' + turno + ' de ' + personas}", tono: "'luz'" },
        { tipo: 'lista', si: 'no acabada', de: 'ideas', texto: '{que}', derecha: "{mios == 0 ? 'Votar' : mios == 1 ? '1 voto' : mios + ' votos'}", tono: "mios > 0 ? 'verde' : 'normal'", toca: [{ si: 'le_quedan > 0', haz: [{ pon: 'ideas', fila: 'indice', campo: 'mios', valor: 'mios + 1' }], sino: [{ pon: 'ideas', fila: 'indice', campo: 'mios', valor: '0' }] }], quitar: false, vacia: 'Añade las ideas' },
        { tipo: 'texto', estilo: 'nota', si: 'no acabada', texto: "{le_quedan == 1 ? 'Te queda 1 voto' : le_quedan > 0 ? 'Te quedan ' + le_quedan + ' votos' : 'Listo. Toca una votada para quitarle los votos'}" },
        { tipo: 'lista', si: 'acabada', de: 'ordena(ideas, 0 - votos)', texto: '{que}', derecha: "{votos == 1 ? '1 voto' : votos + ' votos'}", quitar: false },
        boton("{turno < personas ? 'Votado: que pase otro' : 'Ver el resultado'}", 'siguiente_persona', 'principal', { si: 'no acabada', activo: 'puestos > 0' }),
        boton('Votar de nuevo', 'votar_de_nuevo', 'normal', { si: 'acabada' }),
        { tipo: 'grupo', titulo: 'Preparar', si: 'turno == 1 y puestos == 0', piezas: [
          { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra idea' }], boton: 'Añadir', al_enviar: [{ anade: 'ideas', fila: { que: 'que', votos: '0', mios: '0' } }] },
          { tipo: 'contador', dato: 'personas', etiqueta: 'Personas', min: 1, max: 50 }, { tipo: 'contador', dato: 'votos_cada', etiqueta: 'Votos cada una', min: 1, max: 10 },
          { tipo: 'lista', de: 'ideas', texto: '{que}', quitar: true, vacia: 'Todavía no hay ideas' },
        ] },
      ],
      como_se_usa: 'Cada persona toca sus favoritas y pasa el móvil. Al final digo cuál gana.',
    },
    pruebas: [
      { con: { ideas: ['Verano', 'Otoño'], personas: 2, votos_cada: 2 }, lee: ['Vota la persona 1 de 2', 'Verano ?'], pasos: [{ toca: 'Verano' }, { toca: 'Otoño' }, { lee: ['Listo', 'Verano ?'] }, { pulsa: 'Votado: que pase otro' }, { lee: ['Vota la persona 2 de 2', { no: '1 voto' }] }, { toca: 'Otoño' }, { pulsa: 'Ver el resultado' }, { lee: ['Gana Otoño', 'Otoño · 2 votos', 'Verano · 1 voto', { efecto: 'celebra' }] }, { pulsa: 'Votar de nuevo' }, { lee: ['Vota la persona 1 de 2', 'Te quedan 2'] }] },
      { con: { ideas: ['Rojo', 'Azul'], personas: 2 }, pasos: [{ toca: 'Rojo' }, { toca: 'Rojo' }, { toca: 'Azul' }, { pulsa: 'Votado: que pase otro' }, { toca: 'Rojo' }, { pulsa: 'Ver el resultado' }, { lee: ['Empate: Rojo y Azul'] }] },
    ],
  },
  {
    id: 'matriz_riesgos',
    pide: [
      'Qué puede salir mal en el proyecto', 'Matriz de riesgos', 'Apunta los riesgos con su probabilidad y su impacto', 'Análisis de riesgos del lanzamiento', 'Qué problemas pueden aparecer y qué haríamos', 'Mapa de calor de riesgos',
    ],
    para: 'Riesgos de un proyecto según lo probables y graves que sean, con el plan para cada uno.',
    ajusta: { riesgos: 'riesgos: [{"que":"Se retrasa el proveedor","prob":2,"impacto":3,"plan":"Tener otro"}] (prob e impacto de 1 a 3)' },
    invento: {
      nombre: 'Mapa de riesgos', icono: '⚠️', resumen: 'Lo que puede salir mal, por probabilidad y gravedad',
      datos: { niveles: ['Baja', 'Media', 'Alta'], riesgos: [], casilla: -1 },
      calculos: {
        visibles: 'ordena(filtra(riesgos, casilla < 0 o (3 - prob) * 3 + impacto - 1 == casilla), 0 - prob * impacto)',
        
      },
      acciones: { ver_todos: [{ pon: 'casilla', valor: '-1' }] },
      cuerpo: { forma: 'montones', de: "['Leves', 'Vigilar', 'Serios']", valor: 'cuenta(riesgos, (prob * impacto >= 6 ? 2 : prob * impacto >= 3 ? 1 : 0) == fuera.indice)', etiqueta: '{fila}', texto: '{cuenta(riesgos, (prob * impacto >= 6 ? 2 : prob * impacto >= 3 ? 1 : 0) == fuera.indice)}' },
      pantalla: [
        pestanas({
          'Apuntar': [{ tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué puede pasar' }, { id: 'prob', etiqueta: 'Probabilidad', tipo: 'opciones', opciones: [{ texto: 'Baja', valor: 1 }, { texto: 'Media', valor: 2 }, { texto: 'Alta', valor: 3 }], inicial: '2' }, { id: 'impacto', etiqueta: 'Gravedad', tipo: 'opciones', opciones: [{ texto: 'Baja', valor: 1 }, { texto: 'Media', valor: 2 }, { texto: 'Alta', valor: 3 }], inicial: '2' }, { id: 'plan', etiqueta: 'Qué haríamos', obligatorio: false }], boton: 'Añadir riesgo', en: 'riesgos' }],
          'Mapa': [
            { tipo: 'rejilla', de: 'rango(0, 8)', columnas: 3, texto: "{cuenta(riesgos, (3 - prob) * 3 + impacto - 1 == fuera.fila)}", tono: "(3 - suelo(fila / 3)) * (resto(fila, 3) + 1) >= 6 ? 'coral' : (3 - suelo(fila / 3)) * (resto(fila, 3) + 1) >= 3 ? 'amarillo' : 'verde'", toca: [{ pon: 'casilla', valor: 'casilla == fila ? -1 : fila' }] },
            { tipo: 'texto', estilo: 'nota', texto: "{casilla >= 0 ? 'Probabilidad ' + minusculas(niveles[2 - suelo(casilla / 3)]) + ', gravedad ' + minusculas(niveles[resto(casilla, 3)]) : 'Arriba, lo más probable; a la derecha, lo más grave'}" },
            boton('Ver todos', 'ver_todos', 'suave', { si: 'casilla >= 0' }),
            { tipo: 'lista', de: 'visibles', texto: '{que}', detalle: "{plan ? plan : 'Sin plan'}", derecha: "{prob * impacto >= 6 ? 'Serio' : prob * impacto >= 3 ? 'Vigilar' : 'Leve'}", tono: "prob * impacto >= 6 ? 'coral' : prob * impacto >= 3 ? 'amarillo' : 'verde'", quitar: true, vacia: 'Ningún riesgo aquí' },
          ],
        }),
      ],
      como_se_usa: 'Dime qué puede salir mal, si es probable y si es grave, y lo coloco en el mapa.',
    },
    pruebas: [
      { con: { riesgos: [{ que: 'Se retrasa el proveedor', prob: 2, impacto: 3, plan: 'Tener otro' }] }, lee: ['Se retrasa el proveedor', 'Serio', 'Serios 1', 'Casillas: 0 0 0 0 0 1 0 0 0'], pasos: [{ envia: 'Añadir riesgo', valores: { que: 'Llueve', prob: 1, impacto: 1 } }, { lee: ['Leve', 'Sin plan', 'Leves 1', 'Casillas: 0 0 0 0 0 1 1 0 0'] }, { casilla: 6 }, { lee: ['Probabilidad baja, gravedad baja', 'Llueve', { no: 'Se retrasa' }] }, { pulsa: 'Ver todos' }, { lee: ['Se retrasa'] }, { quita: 'Se retrasa' }, { lee: ['Serios 0'] }] },
    ],
  },
  {
    id: 'gastos_empresa',
    pide: [
      'Apunta los gastos de empresa que tengo que pasar', 'Nota de gastos con tickets y kilometraje', 'Cuánto me debe la empresa por los kilómetros', 'He hecho 120 kilómetros para ver a un cliente', 'Dietas y desplazamientos del trabajo', 'Hoja de gastos para que me los devuelvan',
      'He pagado la comida con el cliente, 45 euros',
    ],
    para: 'Gastos que adelantas por trabajo (tickets, dietas, kilómetros) y lo que te tienen que devolver. No es para gastos de casa ni entre amigos.',
    ajusta: { precio_km: 'euros por kilómetro', gastos: 'gastos ya hechos: [{"que":"Comida","tipo":"Comida","euros":45,"dia":"2026-12-20"}]' },
    invento: {
      nombre: 'Gastos de empresa', icono: '🚗', resumen: 'Tickets y kilómetros que te tienen que devolver',
      datos: { precio_km: 0.26, gastos: [] },
      calculos: { pendiente: 'suma(filtra(gastos, no hecho), euros)', devuelto: 'suma(filtra(gastos, hecho), euros)', tipos: 'unicos(gastos.tipo)' },
      acciones: {
        copiar_gastos: [{ copia: "Gastos pendientes: {euros(pendiente)}\n{junta(mapa(filtra(gastos, no hecho), fecha(dia) + ' · ' + que + ': ' + euros(euros)), '\n')}" }, { di: 'Copiado' }],
      },
      cuerpo: { forma: 'texto', texto: '{euros(pendiente)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'nota', texto: "Te tienen que devolver{devuelto > 0 ? ' · ya devueltos ' + euros(devuelto) : ''}" },
        pestanas({
          'Ticket': [{ tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'importe', etiqueta: 'Euros', tipo: 'numero' }, { id: 'tipo', etiqueta: 'Tipo', tipo: 'opciones', opciones: ['Comida', 'Transporte', 'Hotel', 'Material', 'Otros'], inicial: "'Otros'" }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Apuntar ticket', al_enviar: [{ anade: 'gastos', fila: { que: 'que', tipo: 'tipo', euros: 'importe', dia: 'dia', hecho: 'falso' } }] }],
          'Kilómetros': [
            { tipo: 'formulario', campos: [{ id: 'viaje', etiqueta: 'A dónde' }, { id: 'km', etiqueta: 'Km', tipo: 'numero' }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Apuntar viaje', al_enviar: [{ anade: 'gastos', fila: { que: "viaje + ' (' + num(km) + ' km)'", tipo: "'Kilómetros'", euros: 'redondea(km * precio_km, 2)', dia: 'dia', hecho: 'falso' } }] },
            { tipo: 'contador', dato: 'precio_km', etiqueta: 'Euros por km', min: 0, max: 2, paso: 0.01 },
          ],
          'Lista': [
            { tipo: 'lista', de: 'gastos', texto: '{que}', detalle: '{fecha(dia)}', derecha: '{euros(euros)}', marca: 'hecho', quitar: true, vacia: 'Sin gastos apuntados' },
            { tipo: 'texto', estilo: 'nota', texto: 'Marca los que ya te hayan devuelto.', si: 'cuenta(gastos) > 0' },
            boton('Copiar los pendientes', 'copiar_gastos', 'normal', { si: 'pendiente > 0' }),
          ],
          'Por tipo': [{ tipo: 'grafico', forma: 'barras', de: 'tipos', etiqueta: '{fila}', valor: 'suma(filtra(gastos, tipo == fuera.fila), euros)', texto: '{euros(suma(filtra(gastos, tipo == fuera.fila), euros))}' }],
        }),
      ],
      como_se_usa: 'Dime «comida con cliente, 45 euros» o «120 kilómetros a Toledo» y lo voy sumando.',
    },
    pruebas: [
      { lee: ['0 €', 'Sin gastos apuntados'], pasos: [{ envia: 'Apuntar ticket', valores: { que: 'Comida con cliente', importe: 45.5, tipo: 'Comida' } }, { envia: 'Apuntar viaje', valores: { viaje: 'Toledo', km: 120 } }, { lee: ['76,70 €', 'Toledo (120 km)', '31,20 €', 'Kilómetros'] }, { marca: 'Toledo' }, { lee: ['45,50 €', 'ya devueltos 31,20 €'] }, { pulsa: 'Copiar los pendientes' }, { lee: [{ efecto: 'copia' }] }, { quita: 'Comida con cliente' }, { lee: ['0 €'] }] },
    ],
  },
  {
    id: 'precio_hora_autonomo',
    pide: [
      'Cuánto tengo que cobrar la hora como autónomo', 'Quiero ganar 2000 euros limpios al mes, a cuánto pongo la hora', 'Calcula mi tarifa por hora de freelance', 'Precio por hora según mis gastos y mis impuestos', 'Mínimo que debo facturar al mes para vivir', 'Cómo pongo precio a mi trabajo',
      'Tarifa diaria para un proyecto',
    ],
    para: 'Poner precio a tu hora de autónomo a partir de lo que quieres ganar limpio, tus gastos, los impuestos y las horas que de verdad facturas.',
    ajusta: { limpio: 'lo que quiere ganar limpio al mes', gastos: 'gastos al mes, con la cuota de autónomos', impuestos: 'porcentaje de IRPF que acabará pagando', horas: 'horas facturables a la semana', libres: 'semanas al año sin trabajar' },
    invento: {
      nombre: 'Mi precio por hora', icono: '🏷️', resumen: 'Lo que tienes que cobrar para ganar lo que quieres',
      datos: { limpio: 0, gastos: 0, impuestos: 20, horas: 25, libres: 6 },
      calculos: {
        al_ano: '(impuestos < 100 ? limpio * 12 / (1 - impuestos / 100) : 0) + gastos * 12', horas_ano: 'horas * (52 - libres)',
        precio: 'horas_ano > 0 ? al_ano / horas_ano : 0',
      },
      cuerpo: { forma: 'texto', texto: '{euros(precio)}' },
      pantalla: [
        { tipo: 'texto', texto: "{precio > 0 ? 'La hora, sin IVA' : 'Pon lo que quieres ganar y tus gastos'}", tono: "precio > 0 ? 'luz' : 'suave'" },
        fila(numero('limpio', 'Quiero ganar al mes'), numero('gastos', 'Gastos al mes')),
        { tipo: 'texto', estilo: 'nota', texto: 'Mete en los gastos la cuota de autónomos, la gestoría y los programas.' },
        fila(cifra('Facturar al mes', 'euros(al_ano / 12, 0)'), cifra('Día de 8 horas', 'euros(precio * 8, 0)')),
        { tipo: 'deslizador', dato: 'horas', min: 1, max: 50, etiqueta: 'Horas que facturas a la semana', valor: '{horas} h' },
        { tipo: 'deslizador', dato: 'impuestos', min: 0, max: 50, etiqueta: 'IRPF que acabas pagando', valor: '{pct(impuestos)}' },
        { tipo: 'contador', dato: 'libres', etiqueta: 'Semanas libres al año', min: 0, max: 40 },
      ],
      como_se_usa: 'Dime cuánto quieres ganar limpio y tus gastos al mes, y te digo a cuánto poner la hora.',
    },
    pruebas: [
      { con: { limpio: 2000, gastos: 500 }, lee: ['31,30 €', '3000 €', '250 €'], pasos: [{ pon: 'Horas que facturas a la semana', valor: 20 }, { lee: ['39,13 €'] }, { pon: 'IRPF que acabas pagando', valor: 0 }, { lee: ['32,61 €', '2500 €'] }] },
      { lee: ['Pon lo que quieres ganar', '0 €'], pasos: [{ pon: 'Gastos al mes', valor: 460 }, { lee: ['4,80 €'] }] },
    ],
  },
  {
    id: 'entrevistas_candidatos',
    pide: [
      'Puntúa a los candidatos de la entrevista', 'Estoy contratando a alguien, compara a los candidatos', 'Entrevistas de trabajo con nota por criterio', 'Tengo tres personas para un puesto y no sé a quién elegir', 'Ficha de evaluación de candidatos', 'Selección de personal: experiencia, actitud y encaje',
      'A quién contrato, a Ana o a Luis',
    ],
    para: 'Puntuar a los candidatos a un puesto con los mismos criterios y ver quién sale mejor. Para decidir entre cosas o proveedores, mejor otra.',
    ajusta: { candidatos: 'candidatos: [{"nombre":"Ana"}]', criterios: 'qué se valora: [{"nombre":"Experiencia","peso":2}] (peso de 1 a 3)' },
    invento: {
      nombre: 'Candidatos', icono: '🧑‍💼', resumen: 'Nota de cada candidato con los mismos criterios',
      datos: { candidatos: [{ nombre: 'Candidato 1', nota: 0, visto: false, comentario: '' }, { nombre: 'Candidato 2', nota: 0, visto: false, comentario: '' }], criterios: [{ nombre: 'Experiencia', peso: 2, nota: 5 }, { nombre: 'Prueba técnica', peso: 2, nota: 5 }, { nombre: 'Se explica bien', peso: 1, nota: 5 }, { nombre: 'Encaja en el equipo', peso: 1, nota: 5 }], elegido: '', comentario_nuevo: '' },
      calculos: {
        ahora: "alguna(candidatos, nombre == elegido) ? elegido : alguna(candidatos, no visto) ? busca(candidatos, no visto).nombre : cuenta(candidatos) > 0 ? candidatos[0].nombre : ''",
        media_ahora: 'suma(criterios, peso) > 0 ? redondea(suma(criterios, peso * nota) / suma(criterios, peso), 1) : 0',
        vistos: 'ordena(filtra(candidatos, visto), 0 - nota)',
      },
      acciones: {
        guardar_nota: [{ si: "ahora != ''", haz: [
          { pon: 'elegido', valor: 'ahora' },
          { pon: 'candidatos', fila: 'posicion(candidatos, nombre == elegido)', campo: 'nota', valor: 'media_ahora' }, { pon: 'candidatos', fila: 'posicion(candidatos, nombre == elegido)', campo: 'comentario', valor: 'comentario_nuevo' }, { pon: 'candidatos', fila: 'posicion(candidatos, nombre == elegido)', campo: 'visto', valor: 'verdadero' },
          { cada: 'criterios', haz: [{ pon: 'criterios', fila: 'indice', campo: 'nota', valor: '5' }] }, { pon: 'comentario_nuevo', valor: "''" }, { pon: 'elegido', valor: "''" }, { suena: 'bien' },
        ] }],
      },
      cuerpo: { forma: 'montones', de: 'candidatos', valor: 'visto ? nota : 0', etiqueta: '{nombre}', texto: "{visto ? num(nota) : '?'}" },
      pantalla: [
        pestanas({
          'Puntuar': [
            { tipo: 'opciones', dato: 'elegido', opciones: 'candidatos.nombre', si: 'cuenta(candidatos) > 1' },
            { tipo: 'texto', texto: '{ahora}: {num(media_ahora, 1)} de 10', tono: "'luz'", estilo: 'grande', si: "ahora != ''" },
            { tipo: 'repite', de: 'criterios', piezas: [{ tipo: 'deslizador', dato: 'fila.nota', min: 0, max: 10, etiqueta: '{nombre}', valor: '{nota}' }] },
            { tipo: 'campo', dato: 'comentario_nuevo', etiqueta: 'Comentario' },
            boton('Guardar la nota', 'guardar_nota', 'principal', { activo: "ahora != ''" }),
          ],
          'Clasificación': [{ tipo: 'lista', de: 'vistos', texto: '{indice + 1}. {nombre}', detalle: '{comentario}', derecha: '{num(nota, 1)}', tono: "indice == 0 ? 'verde' : 'normal'", vacia: 'Puntúa al primero', quitar: false }],
          'Ajustes': [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otro candidato' }], boton: 'Añadir', al_enviar: [{ anade: 'candidatos', fila: { nombre: 'nombre', nota: '0', visto: 'falso', comentario: "''" } }] },
            { tipo: 'lista', de: 'candidatos', texto: '{nombre}', quitar: true },
            { tipo: 'repite', de: 'criterios', piezas: [{ tipo: 'contador', dato: 'fila.peso', etiqueta: '{nombre}: cuánto pesa', min: 1, max: 3 }] },
            { tipo: 'formulario', campos: [{ id: 'criterio', etiqueta: 'Otro criterio' }], boton: 'Añadir criterio', al_enviar: [{ anade: 'criterios', fila: { nombre: 'criterio', peso: '1', nota: '5' } }] },
            { tipo: 'lista', de: 'criterios', texto: '{nombre}', quitar: true },
          ],
        }),
      ],
      como_se_usa: 'Pon una nota en cada criterio y guárdala. En la clasificación ves quién va mejor.',
    },
    pruebas: [
      { con: { candidatos: ['Ana', 'Luis'], criterios: [{ nombre: 'Inglés', peso: 3, nota: 5 }, { nombre: 'Actitud', peso: 1, nota: 5 }] }, lee: ['Ana: 5,0 de 10', 'Inglés', 'Luis ?'], pasos: [{ pon: 'Inglés', valor: 9 }, { lee: ['Ana: 8,0 de 10'] }, { pon: 'Comentario', valor: 'Muy suelta' }, { pulsa: 'Guardar la nota' }, { lee: ['1. Ana · Muy suelta · 8,0', 'Luis: 5,0 de 10'] }, { pon: 'Actitud', valor: 10 }, { pon: 'Inglés', valor: 10 }, { pulsa: 'Guardar la nota' }, { lee: ['1. Luis', '2. Ana', 'Luis 10'] }] },
    ],
  },
  {
    id: 'coste_reunion',
    pide: [
      'Cuánto nos está costando esta reunión', 'Contador de dinero que se va en la reunión', 'Somos ocho en una reunión, cuánto cuesta', 'Taxímetro para reuniones', 'Quiero que se vea el precio de las reuniones largas', 'Lo que cuesta juntar a todo el equipo una hora',
    ],
    para: 'Ver en directo el dinero que cuesta una reunión según las personas y su coste por hora. No lleva los temas ni los turnos.',
    ajusta: { personas: 'cuántas personas hay', coste_hora: 'coste medio de una persona por hora, en euros' },
    invento: {
      nombre: 'Lo que cuesta', icono: '💸', resumen: 'El taxímetro de la reunión',
      datos: { personas: 5, coste_hora: 30 },
      cronos: { reunion: {} },
      calculos: { coste: 'redondea(personas * coste_hora * lleva(reunion) / 3600, 2)' },
      acciones: {
        empezar: [{ crono: 'reunion', orden: 'empieza' }],
        parar: [{ crono: 'reunion', orden: 'para' }, { di: 'La reunión ha costado {euros(coste, 0)}' }],
        de_cero: [{ crono: 'reunion', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'texto', texto: '{euros(coste, 2)}' },
      pantalla: [
        { tipo: 'crono', crono: 'reunion', etiqueta: 'Tiempo de reunión', botones: false },
        fila(boton('Empezar', 'empezar', 'principal', { si: 'no en_marcha(reunion)' }), boton('Parar', 'parar', 'principal', { si: 'en_marcha(reunion)' }), boton('De cero', 'de_cero', 'suave', { activo: 'lleva(reunion) > 0' })),
        { tipo: 'contador', dato: 'personas', etiqueta: 'Personas', min: 1, max: 200 },
        { tipo: 'contador', dato: 'coste_hora', etiqueta: 'Coste por hora (€)', min: 1, max: 500, paso: 5 },
        cifra('Cada hora cuesta', 'euros(personas * coste_hora)', { detalle: 'Si es semanal, {euros(personas * coste_hora * 52)} al año por hora de reunión' }),
      ],
      como_se_usa: 'Pon cuántos sois y dale a empezar: verás subir la cuenta.',
    },
    pruebas: [
      { con: { personas: 8, coste_hora: 25 }, lee: ['0,00 €', '200 €', '10.400 €'], pasos: [{ pulsa: 'Empezar' }, { espera: 1800 }, { lee: ['100,00 €', '30:00'] }, { pulsa: 'Parar' }, { espera: 600 }, { lee: ['100,00 €', { no: '40:00' }] }, { pon: 'Personas', valor: 4 }, { lee: ['50,00 €'] }, { pulsa: 'De cero' }, { lee: ['0,00 €'] }] },
    ],
  },
  {
    id: 'facturas_cobros',
    pide: [
      'Qué facturas me deben', 'Controla las facturas emitidas y cuáles están cobradas', 'Qué clientes no me han pagado', 'Apunta una factura de 1500 euros a 30 días', 'Facturas vencidas sin cobrar', 'Seguimiento de cobros de los clientes',
      'Cuánto dinero tengo pendiente de cobrar',
    ],
    para: 'Facturas ya emitidas: cuáles faltan por cobrar, cuáles han vencido y cuánto suman. No calcula el IVA de una factura nueva.',
    ajusta: { facturas: 'facturas: [{"cliente":"Café Sol","importe":1500,"vence":"2027-01-20","cobrada":false}]', plazo: 'días de plazo de pago habituales' },
    invento: {
      nombre: 'Facturas por cobrar', icono: '🏦', resumen: 'Lo que te deben, lo vencido y lo cobrado',
      datos: { facturas: [], plazo: 30, tipos: ['Vencido', 'Por vencer', 'Cobrado'] },
      calculos: {
        sumas: '[suma(filtra(facturas, no cobrada y vence < hoy()), importe), suma(filtra(facturas, no cobrada y vence >= hoy()), importe), suma(filtra(facturas, cobrada), importe)]',
        vencidas: 'cuenta(facturas, no cobrada y vence < hoy())',
      },
      cuerpo: { forma: 'montones', de: 'tipos', valor: 'sumas[indice]', etiqueta: '{fila}', texto: '{euros(sumas[indice], 0)}' },
      pantalla: [
        { tipo: 'texto', texto: "{vencidas == 0 ? 'Nada vencido' : vencidas == 1 ? 'Hay 1 factura vencida que reclamar' : 'Hay ' + vencidas + ' facturas vencidas que reclamar'}", tono: "vencidas > 0 ? 'coral' : 'verde'", si: 'cuenta(facturas) > 0' },
        { tipo: 'formulario', campos: [{ id: 'cliente', etiqueta: 'Cliente' }, { id: 'importe', etiqueta: 'Euros', tipo: 'numero' }, { id: 'vence', etiqueta: 'Vence el', tipo: 'fecha', inicial: 'suma_dias(hoy(), plazo)' }], boton: 'Apuntar factura', al_enviar: [{ anade: 'facturas', fila: { cliente: 'cliente', importe: 'importe', vence: 'vence', cobrada: 'falso' } }] },
        { tipo: 'lista', de: 'ordena(facturas, (cobrada ? 1 : 0) + vence)', texto: '{cliente}', detalle: "{cobrada ? 'Cobrada' : vence < hoy() ? 'Venció hace ' + dias_entre(vence, hoy()) + (dias_entre(vence, hoy()) == 1 ? ' día' : ' días') : vence == hoy() ? 'Vence hoy' : 'Vence el ' + fecha(vence)}", derecha: '{euros(importe)}', marca: 'cobrada', quitar: true, tono: "cobrada ? 'suave' : vence < hoy() ? 'coral' : 'normal'", vacia: 'Apunta la primera factura' },
        { tipo: 'contador', dato: 'plazo', etiqueta: 'Plazo habitual (días)', min: 0, max: 180, paso: 15 },
      ],
      como_se_usa: 'Dime el cliente, el importe y cuándo vence. Cuando pague, márcala.',
    },
    pruebas: [
      { con: { facturas: [{ cliente: 'Café Sol', importe: 1500, vence: '$hoy-5' }, { cliente: 'Moda Luna', importe: 800, vence: '$hoy+10' }] }, lee: ['Vencido 1500 €', 'Por vencer 800 €', 'Cobrado 0 €', 'Venció hace 5 días', 'Hay 1 factura vencida'], pasos: [{ marca: 'Café Sol' }, { lee: ['Vencido 0 €', 'Cobrado 1500 €', 'Nada vencido'] }, { envia: 'Apuntar factura', valores: { cliente: 'Taller Ruiz', importe: 99.5 } }, { lee: ['Por vencer 900 €', '99,50 €'] }, { quita: 'Moda Luna' }, { lee: ['Por vencer 100 €'] }] },
    ],
  },
  {
    id: 'carga_equipo',
    pide: [
      'Quién del equipo va hasta arriba y quién tiene hueco', 'Carga de trabajo de cada persona', 'Reparte las horas del equipo entre proyectos', 'Capacidad del equipo esta semana', 'A quién le puedo dar este encargo de diez horas', 'Planifica las horas de la semana de cada uno',
      'Asigna trabajos sin pasarse de horas',
    ],
    para: 'Horas asignadas a cada persona frente a las que tiene, para ver quién está saturado y quién tiene hueco. No apunta horas ya hechas ni turnos.',
    ajusta: { gente: 'quiénes son y sus horas a la semana: [{"nombre":"Ana","horas":40}]', trabajos: 'encargos: [{"que":"Web Café Sol","quien":"Ana","cuantas":12}]' },
    invento: {
      nombre: 'Carga del equipo', icono: '🏋️', resumen: 'Quién va lleno y quién tiene hueco',
      datos: { gente: [{ nombre: 'Persona 1', horas: 40 }, { nombre: 'Persona 2', horas: 40 }], trabajos: [] },
      calculos: { puestas: 'mapa(gente, suma(filtra(trabajos, quien == fuera.nombre), cuantas))', hueco: "cuenta(gente) > 0 ? el_mayor(gente, horas - suma(filtra(trabajos, quien == fuera.nombre), cuantas)) : nada", libres: 'hueco ? hueco.horas - suma(filtra(trabajos, quien == hueco.nombre), cuantas) : 0' },
      cuerpo: { forma: 'montones', de: 'gente', valor: 'puestas[indice]', etiqueta: '{nombre}', texto: '{num(puestas[indice])} de {num(horas)} h' },
      pantalla: [
        { tipo: 'texto', texto: "{libres > 0 ? 'Con más hueco: ' + hueco.nombre + ', ' + num(libres) + ' h libres' : 'Nadie tiene hueco esta semana'}", tono: "libres > 0 ? 'verde' : 'coral'", si: 'cuenta(gente) > 0' },
        pestanas({
          'Asignar': [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Encargo' }, { id: 'cuantas', etiqueta: 'Horas', tipo: 'numero' }, { id: 'quien', etiqueta: 'Para quién', tipo: 'opciones', opciones: 'gente.nombre' }], boton: 'Asignar', en: 'trabajos' },
            { tipo: 'lista', de: 'trabajos', texto: '{que}', detalle: '{quien}', derecha: '{num(cuantas)} h', quitar: true, vacia: 'Nada asignado todavía' },
          ],
          'Ocupación': [{ tipo: 'repite', de: 'gente', piezas: [{ tipo: 'progreso', valor: 'puestas[indice]', max: 'horas', etiqueta: "{nombre}: {puestas[indice] > horas ? 'se pasa ' + num(puestas[indice] - horas) + ' h' : 'le quedan ' + num(horas - puestas[indice]) + ' h'}", tono: "puestas[indice] > horas ? 'coral' : puestas[indice] >= horas * 0.8 ? 'amarillo' : 'verde'" }] }],
          'Equipo': [
            { tipo: 'repite', de: 'gente', piezas: [{ tipo: 'contador', dato: 'fila.horas', etiqueta: '{nombre}, horas', min: 0, max: 60 }] },
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra persona' }, { id: 'horas', etiqueta: 'Horas', tipo: 'numero', inicial: '40' }], boton: 'Añadir', en: 'gente' },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', quitar: true },
          ],
        }),
      ],
      como_se_usa: 'Dime «doce horas de la web para Ana» y te digo quién tiene hueco.',
    },
    pruebas: [
      { con: { gente: [{ nombre: 'Ana', horas: 40 }, { nombre: 'Luis', horas: 20 }] }, lee: ['Con más hueco: Ana, 40 h', 'Luis 0 de 20 h'], pasos: [{ envia: 'Asignar', valores: { que: 'Web', cuantas: 30.5, quien: 'Ana' } }, { lee: ['Con más hueco: Luis, 20 h', 'Ana 30,5 de 40 h', 'Ana: le quedan 9,5 h'] }, { envia: 'Asignar', valores: { que: 'Vídeo', cuantas: 25, quien: 'Luis' } }, { lee: ['Luis: se pasa 5 h', 'Con más hueco: Ana'] }, { quita: 'Vídeo' }, { lee: ['Luis: le quedan 20 h'] }] },
    ],
  },
  {
    id: 'plazos_entregas',
    pide: [
      'Qué entregas tengo y cuántos días quedan', 'Fechas límite de los proyectos', 'Cuál es la próxima entrega', 'Avísame el día antes de cada entrega', 'La web de Café Sol hay que entregarla el 15 de enero', 'Deadlines de la agencia ordenados por fecha', 'Control de plazos con los clientes',
    ],
    para: 'Entregas de trabajo con su fecha límite, ordenadas por urgencia, con aviso el día antes. No es una lista de tareas por estado.',
    ajusta: { entregas: 'entregas: [{"que":"Web","cliente":"Café Sol","dia":"2027-01-15"}]' },
    invento: {
      nombre: 'Próximas entregas', icono: '⏳', resumen: 'Cuántos días quedan para cada entrega',
      datos: { entregas: [] },
      calculos: { vivas: 'ordena(filtra(entregas, no hecho), dia)', faltan: 'cuenta(vivas) > 0 ? dias_entre(hoy(), vivas[0].dia) : 0' },
      cuerpo: { forma: 'texto', texto: "{cuenta(vivas) == 0 ? 'Al día' : faltan < 0 ? 'Tarde' : faltan == 0 ? 'Hoy' : faltan == 1 ? '1 día' : faltan + ' días'}" },
      pantalla: [
        { tipo: 'texto', texto: "Para {vivas[0].que}{vivas[0].cliente ? ' (' + vivas[0].cliente + ')' : ''}", tono: "faltan <= 2 ? 'coral' : 'luz'", si: 'cuenta(vivas) > 0' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué hay que entregar' }, { id: 'cliente', etiqueta: 'Cliente (si quieres)', obligatorio: false }, { id: 'dia', etiqueta: 'Fecha límite', tipo: 'fecha' }], boton: 'Añadir', al_enviar: [{ anade: 'entregas', fila: { que: 'que', cliente: 'cliente', dia: 'dia', hecho: 'falso' } }] },
        { tipo: 'lista', de: 'ordena(entregas, (hecho ? 1 : 0) + dia)', texto: '{que}', detalle: "{fecha(dia)}{cliente ? ' · ' + cliente : ''}", derecha: "{hecho ? '' : dias_entre(hoy(), dia) < 0 ? 'Tarde' : dias_entre(hoy(), dia) == 0 ? 'Hoy' : dias_entre(hoy(), dia) + ' d'}", marca: 'hecho', quitar: true, tono: "hecho ? 'suave' : dias_entre(hoy(), dia) <= 2 ? 'coral' : dias_entre(hoy(), dia) <= 7 ? 'amarillo' : 'normal'", vacia: 'No hay entregas apuntadas',
          toca: [{ si: 'dias_entre(hoy(), dia) >= 2', haz: [{ avisa: "Mañana se entrega {que}", minutos: "(dias_entre(hoy(), dia) - 1) * 1440 + 540 - minutos_entre('00:00', hora())" }, { di: 'Te aviso el día antes a las nueve' }], sino: [{ di: 'Ya casi está aquí: queda menos de dos días' }] }] },
        { tipo: 'texto', estilo: 'nota', texto: 'Toca una y te aviso el día antes.', si: 'cuenta(vivas) > 0' },
      ],
      como_se_usa: 'Dime qué entregas tienes y para cuándo. Toca una y te aviso el día antes.',
    },
    pruebas: [
      { con: { entregas: [{ que: 'Logo', cliente: 'Moda Luna', dia: '$hoy+10' }, { que: 'Web', cliente: 'Café Sol', dia: '$hoy+3' }] }, lee: ['3 días', 'Para Web (Café Sol)', '10 d'], pasos: [{ toca: 'Logo' }, { lee: [{ efecto: 'avisa' }] }, { marca: 'Web' }, { lee: ['10 días', 'Para Logo'] }, { marca: 'Logo' }, { lee: ['Al día'] }] },
      { con: { entregas: [{ que: 'Informe', dia: '$hoy' }] }, lee: ['Hoy', 'Para Informe'], pasos: [{ quita: 'Informe' }, { lee: ['No hay entregas'] }] },
    ],
  },
];
