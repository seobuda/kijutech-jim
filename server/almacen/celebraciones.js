// Celebraciones: bodas, cumpleaños, Navidad y fiestas. Cómo se escribe una herramienta: docs/inventos/almacen.md

export const titulo = 'Celebraciones';
export const icono = '🎉';

// ---------- lo que se come y se bebe: por adulto, por niño, si crece con las horas, y en qué se compra (envase 0: a peso) ----------
const racion = (que, menu, adulto, nino, horas, envase, unidad, tipo = '') => ({ que, menu, adulto, nino, horas, envase, unidad, tipo });
const RACIONES = [
  racion('Agua', 'Todo', 0.5, 0.5, false, 1.5, 'botella', ' de 1,5 l'),
  racion('Refrescos', 'Todo', 0.4, 0.5, false, 2, 'botella', ' de 2 l'),
  racion('Cerveza', 'alcohol', 0.6, 0, true, 1, 'lata'),
  racion('Vino', 'alcohol', 0.2, 0, false, 0.75, 'botella'),
  racion('Cava para el brindis', 'alcohol', 0.1, 0, false, 0.75, 'botella'),
  racion('Hielo', 'Todo', 0.4, 0.2, false, 2, 'bolsa', ' de 2 kg'),
  racion('Carne o pescado', 'Comida', 0.25, 0.15, false, 0, 'kg'),
  racion('Guarnición', 'Comida', 0.2, 0.12, false, 0, 'kg'),
  racion('Carne para la brasa', 'Barbacoa', 0.4, 0.2, false, 0, 'kg'),
  racion('Verdura para la brasa', 'Barbacoa', 0.15, 0.05, false, 0, 'kg'),
  racion('Ensalada', 'Comida Barbacoa', 0.1, 0.05, false, 0, 'kg'),
  racion('Canapés y piezas', 'Picoteo', 12, 6, false, 1, 'pieza'),
  racion('Queso y embutido', 'Picoteo', 0.08, 0.04, false, 0, 'kg'),
  racion('Patatas y frutos secos', 'Todo', 0.05, 0.05, false, 0, 'kg'),
  racion('Pan', 'Todo', 0.1, 0.06, false, 0.25, 'barra'),
  racion('Tarta', 'Todo', 0.12, 0.1, false, 0, 'kg'),
];

// ---------- tareas con los días de antelación ----------
const tarea = (que, antes, tipo) => ({ que, antes, ...(tipo && { tipo }), hecho: false });
const TAREAS = [
  tarea('Decidir día, hora y sitio', 21), tarea('Hacer la lista de invitados', 20), tarea('Avisar a los invitados', 18), tarea('Pensar la comida y la bebida', 10), tarea('Preguntar por alergias', 10), tarea('Encargar la tarta', 7),
  tarea('Preparar la lista de canciones', 5), tarea('Comprar la bebida', 3), tarea('Comprar platos, vasos y servilletas', 3), tarea('Comprar la comida', 2), tarea('Limpiar y hacer sitio', 1), tarea('Enfriar la bebida', 1), tarea('Poner la decoración', 0), tarea('Comprar hielo y pan', 0), tarea('Cargar el altavoz y el móvil', 0),
];
const CEREMONIA = [
  tarea('Fijar la fecha y el presupuesto', 365, 'Boda'), tarea('Reservar la iglesia, el juzgado o quien os case', 330, 'Boda'), tarea('Reservar el sitio del banquete', 330, 'Boda'), tarea('Contratar fotos y música', 270, 'Boda'), tarea('Elegir los trajes', 210, 'Boda'),
  tarea('Organizar el viaje de novios', 150, 'Boda'), tarea('Preparar los papeles del matrimonio', 120, 'Boda'), tarea('Enviar las invitaciones', 90, 'Boda'), tarea('Elegir los anillos', 75, 'Boda'), tarea('Probar el menú', 60, 'Boda'), tarea('Cerrar flores y autobuses', 45, 'Boda'), tarea('Última prueba del traje', 21, 'Boda'), tarea('Confirmar invitados y hacer las mesas', 15, 'Boda'), tarea('Repasar el horario con todos', 7, 'Boda'), tarea('Preparar anillos y documentos', 1, 'Boda'),
  tarea('Hablar con la parroquia y fijar el día', 270, 'Comunión'), tarea('Reservar el restaurante', 240, 'Comunión'), tarea('Elegir el traje o el vestido', 120, 'Comunión'), tarea('Hacer las fotos y los recordatorios', 75, 'Comunión'), tarea('Avisar a los invitados', 60, 'Comunión'), tarea('Encargar la tarta y los detalles', 30, 'Comunión'), tarea('Contratar la animación de los niños', 30, 'Comunión'), tarea('Confirmar cuántos vienen', 12, 'Comunión'), tarea('Ir al ensayo', 5, 'Comunión'), tarea('Comprobar zapatos, traje y peinado', 2, 'Comunión'),
  tarea('Hablar con la parroquia y fijar el día', 90, 'Bautizo'), tarea('Elegir padrinos', 90, 'Bautizo'), tarea('Llevar los papeles que pida la parroquia', 45, 'Bautizo'), tarea('Ir a la charla de preparación', 30, 'Bautizo'), tarea('Reservar dónde celebrarlo', 60, 'Bautizo'), tarea('Avisar a los invitados', 40, 'Bautizo'), tarea('Preparar la ropa del bebé', 20, 'Bautizo'), tarea('Encargar tarta, peladillas y detalles', 15, 'Bautizo'), tarea('Confirmar cuántos vienen', 8, 'Bautizo'), tarea('Preparar la concha, la vela y una muda', 1, 'Bautizo'),
];
const desmarcar = (lista, pide = '') => [{ cada: lista, haz: [{ pon: lista, fila: 'indice', campo: pide || 'hecho', valor: 'falso' }] }];

// ---------- horarios: qué y cuántos minutos ----------
const horario = (tipo, ...pasos) => pasos.map(([que, minutos], i) => ({ tipo, orden: i + 1, que, minutos }));
const HORARIOS = [
  ...horario('Boda', ['Llegan los invitados', 30], ['Ceremonia', 45], ['Felicitaciones y fotos', 45], ['Aperitivo', 75], ['Banquete', 150], ['Tarta y brindis', 20], ['Primer baile', 10], ['Fiesta', 240]),
  ...horario('Comunión', ['Llegada y fotos', 20], ['Misa', 60], ['Fotos con la familia', 30], ['Aperitivo', 45], ['Comida', 120], ['Tarta y regalos', 30], ['Juegos de los niños', 90]),
  ...horario('Cumple infantil', ['Llegan los niños', 15], ['Juegos', 45], ['Merienda', 30], ['Tarta y velas', 15], ['Regalos', 20], ['Piñata', 15], ['Juego libre y despedida', 30]),
];

const QUIEN_ES_MAS = [
  'llegar tarde a su propia boda', 'quedarse sin batería en el peor momento', 'llorar con un anuncio', 'hacerse famoso sin querer', 'perderse con el navegador puesto', 'comerse el último trozo sin preguntar',
  'contestar un mensaje tres días después', 'dormirse en el cine', 'adoptar diez gatos', 'olvidar un cumpleaños', 'ganar un concurso de la tele', 'sobrevivir en una isla desierta', 'hablar con las plantas', 'reírse cuando no toca',
  'gastarse el sueldo el primer día', 'apuntarse al gimnasio y no ir', 'cantar en la ducha a gritos', 'hacerse amigo del taxista', 'dejarlo todo y dar la vuelta al mundo', 'quemar una pizza', 'contar el final de la serie', 'ser el alma de la fiesta', 'volver a casa el último', 'pedir postre y decir que es para compartir',
];

export default [
  {
    id: 'invitados',
    pide: [
      'Lista de invitados con quién ha confirmado', 'Cuánta gente viene a la fiesta', 'Apunta que mis primos vienen cuatro', 'Quién falta por contestar a la invitación',
      'Controla las confirmaciones de la boda', 'Los que vienen y los que no', 'Invitados con sus alergias', 'Marta me ha dicho que sí, pero Luis no puede',
    ],
    para: 'Lista de invitados y quién ha confirmado, quién no viene y quién falta por contestar, con alergias. No reparte las mesas ni lo que trae cada uno.',
    ajusta: { invitados: 'los que diga: [{"nombre":"Tía Carmen","cuantos":2,"estado":"Viene","nota":"celíaca"}]; estado: "Sin contestar", "Viene" o "No viene"' },
    invento: {
      nombre: 'Invitados', icono: '💌', resumen: 'Quién viene, quién no y quién falta por contestar',
      datos: { ver: 'Todos', invitados: [] },
      calculos: {
        vienen: "suma(filtra(invitados, estado == 'Viene'), cuantos)", dudosos: "suma(filtra(invitados, estado == 'Sin contestar'), cuantos)", total: 'suma(invitados, cuantos)',
        salen: "filtra(invitados, ver == 'Todos' o estado == ver)", con_nota: "filtra(invitados, nota != '' y estado != 'No viene')",
      },
      acciones: { cambiar_respuesta: [{ pon: 'invitados', fila: 'fila', campo: 'estado', valor: "estado == 'Sin contestar' ? 'Viene' : estado == 'Viene' ? 'No viene' : 'Sin contestar'" }, { suena: 'toque' }] },
      cuerpo: { forma: 'medidor', valor: 'vienen', max: 'total', texto: "{vienen == 1 ? 'Viene 1' : 'Vienen ' + vienen}" },
      pantalla: [
        { tipo: 'fila', piezas: [{ tipo: 'cifra', valor: 'dudosos', etiqueta: 'Sin contestar', tono: 'luz' }, { tipo: 'cifra', valor: 'total - vienen - dudosos', etiqueta: 'No vienen' }] },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Invitados', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }, { id: 'cuantos', etiqueta: 'Cuántos', tipo: 'numero', inicial: '1' }], boton: 'Invitar', al_enviar: [{ anade: 'invitados', fila: { nombre: 'nombre', cuantos: 'max(1, cuantos)', estado: "'Sin contestar'", nota: "''" } }] },
            { tipo: 'opciones', dato: 'ver', opciones: ['Todos', 'Sin contestar', 'Viene', 'No viene'], si: 'cuenta(invitados) > 0' },
            { tipo: 'lista', de: 'salen', texto: "{nombre}{cuantos > 1 ? ' (' + cuantos + ')' : ''}", detalle: '{nota}', derecha: '{estado}', tono: "estado == 'Viene' ? 'verde' : estado == 'No viene' ? 'suave' : 'normal'", toca: 'cambiar_respuesta', quitar: true, vacia: "{cuenta(invitados) == 0 ? 'Añade al primer invitado' : 'Aquí no hay nadie'}" },
          ] },
          { titulo: 'Alergias', piezas: [
            { tipo: 'lista', de: 'con_nota', texto: '{nombre}', derecha: '{nota}', quitar: false, vacia: 'Nadie tiene nada apuntado' },
            { tipo: 'formulario', campos: [{ id: 'quien', etiqueta: 'Quién', tipo: 'opciones', opciones: 'invitados.nombre' }, { id: 'que', etiqueta: 'Alergia o nota', obligatorio: false }], boton: 'Apuntar', al_enviar: [{ pon: 'invitados', fila: 'posicion(invitados, nombre == quien)', campo: 'nota', valor: 'que' }] },
          ] },
        ] },
      ],
      como_se_usa: 'Añade invitados y tócalos cuando contesten: viene, no viene o sin contestar.',
    },
    pruebas: [
      { con: { invitados: [{ nombre: 'Tía Carmen', cuantos: 2, estado: 'Viene', nota: 'celíaca' }, { nombre: 'Luis', cuantos: 1, estado: 'Sin contestar' }] }, lee: ['Vienen 2', 'Sin contestar: 1', 'No vienen: 0', 'Tía Carmen · celíaca'],
        pasos: [{ toca: 'Luis' }, { lee: ['Vienen 3', 'Sin contestar: 0'] }, { toca: 'Luis' }, { lee: ['Vienen 2', 'No vienen: 1'] }, { envia: 'Apuntar', valores: { quien: 'Luis', que: 'sin marisco' } }, { lee: [{ no: 'Luis · sin marisco · sin marisco' }, '1. Tía Carmen · celíaca'] }, { pon: '', valor: 'Viene' }, { lee: [{ no: '2. Luis' }] }] },
      { lee: ['Vienen 0', 'Añade al primer invitado'], pasos: [{ envia: 'Invitar', valores: { nombre: 'Primos', cuantos: 4 } }, { lee: ['Primos (4)', 'Sin contestar: 4'] }] },
    ],
  },
  {
    id: 'mesas_banquete',
    pide: [
      'Organiza las mesas de la boda', 'Quién se sienta con quién en el banquete', 'Reparte a los invitados en mesas de ocho', 'Cuántas mesas necesito para 90 invitados',
      'Sentar a la gente en la comunión', 'Plano de mesas', 'Pon a los del trabajo en la mesa cuatro',
    ],
    para: 'Sentar a los invitados por mesas en una boda o banquete, viendo los sitios libres.',
    ajusta: { mesas: 'cuántas mesas hay', sillas: 'sitios por mesa', gente: 'los invitados: [{"nombre":"Ana","mesa":2}]; mesa 0 si no tiene sitio' },
    invento: {
      nombre: 'Mesas del banquete', icono: '🍽️', resumen: 'Quién se sienta en cada mesa',
      datos: { mesas: 6, sillas: 8, vista_mesa: 1, gente: [] },
      calculos: { ver: 'min(vista_mesa, mesas)', sentados: 'filtra(gente, mesa >= 1 y mesa <= mesas)', de_pie: 'filtra(gente, mesa < 1 o mesa > mesas)', aqui: 'filtra(gente, mesa == ver)' },
      acciones: {
        mirar_mesa: [{ pon: 'vista_mesa', valor: 'fila' }],
        sentar: [{ si: 'cuenta(aqui) < sillas', haz: [{ pon: 'gente', fila: 'fila', campo: 'mesa', valor: 'ver' }], sino: [{ di: 'La mesa {ver} está llena' }, { suena: 'mal' }] }],
        levantar: [{ pon: 'gente', fila: 'fila', campo: 'mesa', valor: '0' }],
        anadir_nombres: [{ cada: "parte(nombres, ',')", haz: [{ si: "fila != ''", haz: [{ anade: 'gente', fila: { nombre: 'fila', mesa: '0' } }] }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'cuenta(sentados)', max: 'cuenta(gente)', texto: '{cuenta(sentados)}/{cuenta(gente)} sentados' },
      pantalla: [
        { tipo: 'texto', si: 'cuenta(gente) > mesas * sillas', texto: 'Hacen falta {techo(cuenta(gente) / sillas)} mesas', tono: 'coral' },
        { tipo: 'rejilla', de: 'rango(1, mesas)', columnas: 3, texto: 'Mesa {fila}: {cuenta(gente, mesa == fuera)}/{sillas}', tono: "fila == ver ? 'luz' : cuenta(gente, mesa == fuera) >= sillas ? 'verde' : 'normal'", toca: 'mirar_mesa' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Sentar', piezas: [
            { tipo: 'lista', de: 'aqui', texto: '{nombre}', derecha: 'Mesa {ver}', toca: 'levantar', tono: 'luz', quitar: false, vacia: 'La mesa {ver} está vacía' },
            { tipo: 'grupo', titulo: 'Sin sitio', piezas: [{ tipo: 'lista', de: 'de_pie', texto: '{nombre}', derecha: 'A la mesa {ver}', toca: 'sentar', quitar: false, vacia: "{cuenta(gente) == 0 ? 'Añade a los invitados en su pestaña' : 'Todos tienen sitio'}" }] },
          ] },
          { titulo: 'Invitados', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nombres', etiqueta: 'Nombres, separados por comas' }], boton: 'Añadir', al_enviar: 'anadir_nombres' },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', derecha: "{mesa > 0 ? 'Mesa ' + mesa : ''}", quitar: true, vacia: 'Todavía no hay nadie' },
          ] },
          { titulo: 'Sala', piezas: [
            { tipo: 'contador', dato: 'mesas', etiqueta: 'Mesas', min: 1, max: 40 }, { tipo: 'contador', dato: 'sillas', etiqueta: 'Sitios por mesa', min: 1, max: 30 },
          ] },
        ] },
      ],
      como_se_usa: 'Toca una mesa y luego a quien quieras sentar en ella.',
    },
    pruebas: [
      { con: { mesas: 2, sillas: 2, gente: ['Ana', 'Luis', 'Eva', 'Teo', 'Leo'] }, lee: ['0/5 sentados', 'Hacen falta 3 mesas'],
        pasos: [{ toca: 'Ana' }, { toca: 'Luis' }, { lee: ['2/5 sentados', 'Mesa 1: 2/2', 'Ana · Mesa 1'] }, { toca: 'Eva' }, { lee: ['2/5 sentados', { efecto: 'di' }] }, { casilla: 1 }, { toca: 'Eva' }, { lee: ['Mesa 2: 1/2', 'Eva · Mesa 2'] }, { toca: 'Eva' }, { lee: ['Mesa 2: 0/2', '2/5 sentados'] }] },
      { lee: ['Añade a los invitados'], pasos: [{ envia: 'Añadir', valores: { nombres: 'Rosa, Paco,, Mila' } }, { lee: ['0/3 sentados', 'Paco'] }] },
    ],
  },
  {
    id: 'presupuesto_boda',
    pide: [
      'Presupuesto de la boda', 'Nos casamos y no queremos pasarnos de 20.000 euros', 'Cuánto cuesta el banquete con 120 invitados a 110 euros', 'Lo que llevamos pagado de la boda y lo que falta',
      'Señales y pagos del fotógrafo, el vestido y las flores', 'A cuánto sale cada invitado', 'Cuentas de la boda',
    ],
    para: 'El presupuesto de una boda por partidas: lo que costará, lo pagado y lo que falta. El banquete sale del número de invitados.',
    ajusta: { tope: 'euros que quieren gastar en total', invitados: 'cuántos invitados', cubierto: 'euros por cubierto', partidas: 'solo si da otras: [{"que":"Banquete","previsto":0,"pagado":0},{"que":"Fotos","previsto":1500,"pagado":300}]; el Banquete no se quita' },
    invento: {
      nombre: 'Presupuesto de boda', icono: '💍', resumen: 'Lo que costará, lo pagado y lo que falta',
      datos: { tope: 20000, invitados: 80, cubierto: 100, partidas: ['Banquete', 'Trajes', 'Fotos y vídeo', 'Música', 'Flores', 'Anillos', 'Invitaciones', 'Autobuses', 'Viaje', 'Otros'].map((que) => ({ que, previsto: 0, pagado: 0 })) },
      calculos: { total: "suma(partidas, que == 'Banquete' ? invitados * cubierto : previsto)", pagado_ya: 'suma(partidas, pagado)' },
      acciones: { apuntado: [
        { si: "que_es == 'Lo que cuesta'", haz: [{ pon: 'partidas', fila: 'posicion(partidas, que == partida)', campo: 'previsto', valor: 'euros' }], sino: [{ pon: 'partidas', fila: 'posicion(partidas, que == partida)', campo: 'pagado', valor: 'busca(partidas, que == partida).pagado + euros' }] },
        { si: 'total > tope', haz: [{ di: 'Os pasáis {euros(total - tope)}' }] },
      ] },
      cuerpo: { forma: 'medidor', valor: 'total', max: 'tope', texto: '{euros(total)}' },
      pantalla: [
        { tipo: 'fila', piezas: [
          { tipo: 'cifra', valor: 'euros(abs(tope - total))', etiqueta: "{total > tope ? 'Os pasáis' : 'Aún libre'}", tono: "total > tope ? 'coral' : 'verde'" },
          { tipo: 'cifra', valor: 'euros(max(0, total - pagado_ya))', etiqueta: 'Falta pagar' },
        ] },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Partidas', piezas: [
            { tipo: 'tabla', de: 'partidas', columnas: [{ titulo: 'Qué', texto: '{que}' }, { titulo: 'Cuesta', texto: "{euros(que == 'Banquete' ? invitados * cubierto : previsto)}" }, { titulo: 'Pagado', texto: '{euros(pagado)}' }] },
          ] },
          { titulo: 'Apuntar', piezas: [
            { tipo: 'formulario', campos: [{ id: 'partida', etiqueta: 'Partida', tipo: 'opciones', opciones: 'partidas.que' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }, { id: 'que_es', etiqueta: 'Es', tipo: 'opciones', opciones: ['Lo que cuesta', 'Un pago hecho'], inicial: "'Un pago hecho'" }], boton: 'Apuntar', al_enviar: 'apuntado' },
            { tipo: 'formulario', campos: [{ id: 'nueva', etiqueta: 'Otra partida' }], boton: 'Añadir partida', al_enviar: [{ si: 'no contiene(partidas.que, nueva)', haz: [{ anade: 'partidas', fila: { que: 'nueva', previsto: '0', pagado: '0' } }] }] },
          ] },
          { titulo: 'Banquete', piezas: [
            { tipo: 'contador', dato: 'invitados', etiqueta: 'Invitados', min: 0, max: 600, paso: 5 }, { tipo: 'contador', dato: 'cubierto', etiqueta: 'Euros por cubierto', min: 0, max: 500, paso: 5 },
            { tipo: 'campo', dato: 'tope', formato: 'numero', etiqueta: 'Euros en total' },
            { tipo: 'texto', si: 'invitados > 0', texto: 'La boda sale a {euros(total / invitados)} por invitado' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «las flores cuestan 800» o «hemos pagado 300 al fotógrafo».',
    },
    pruebas: [
      { con: { tope: 15000, invitados: 120, cubierto: 110 }, lee: ['13.200 €|13200 €', 'Aún libre: 1800 €|Aún libre: 1.800 €', '110 € por invitado'],
        pasos: [{ envia: 'Apuntar', valores: { partida: 'Flores', euros: 2000, que_es: 'Lo que cuesta' } }, { lee: ['Os pasáis: 200 €', { efecto: 'di' }] }, { envia: 'Apuntar', valores: { partida: 'Flores', euros: 500, que_es: 'Un pago hecho' } }, { envia: 'Apuntar', valores: { partida: 'Flores', euros: 250, que_es: 'Un pago hecho' } }, { lee: ['750 €', 'Falta pagar: 14.450 €|Falta pagar: 14450 €'] }, { pon: 'Invitados', valor: 0 }, { lee: ['Aún libre: 13.000 €|Aún libre: 13000 €', { no: 'por invitado' }] }] },
    ],
  },
  {
    id: 'cumpleanos',
    pide: [
      'Que no se me olviden los cumpleaños de la familia', 'Cuántos días faltan para el cumple de Marta', 'Mi madre cumple el 3 de febrero', 'A quién le toca cumplir años ahora',
      'Cuántos años cumple mi sobrino', 'Agenda de cumpleaños', 'Lista de fechas de nacimiento de mis amigos', 'Cuenta atrás para mi cumpleaños',
    ],
    para: 'Los cumpleaños de una o varias personas: cuál es el siguiente, cuántos días faltan y cuántos cumple.',
    ajusta: { gente: 'quiénes, con su nacimiento AAAA-MM-DD: [{"nombre":"Marta","nace":"1985-02-03"}]. Si no se sabe el año, 1900' },
    invento: {
      nombre: 'Cumpleaños', icono: '🎂', resumen: 'Quién cumple años ahora y cuánto falta',
      datos: { gente: [] },
      calculos: {
        // la primera vez que cae en hoy o después
        orden: "ordena(filtra(gente, nace != ''), dias_entre(hoy(), suma_meses(nace, 12 * (ano(hoy()) - ano(nace) + (suma_meses(nace, 12 * (ano(hoy()) - ano(nace))) < hoy() ? 1 : 0)))))",
        faltan: 'mapa(orden, dias_entre(hoy(), suma_meses(nace, 12 * (ano(hoy()) - ano(nace) + (suma_meses(nace, 12 * (ano(hoy()) - ano(nace))) < hoy() ? 1 : 0)))))',
        primero: 'orden[0]',
      },
      cuerpo: { forma: 'emoji', emoji: '🎂' },
      pantalla: [
        { tipo: 'texto', si: 'cuenta(orden) > 0', estilo: 'grande', texto: "{faltan[0] == 0 ? '¡Hoy cumple ' + primero.nombre + '!' : faltan[0] == 1 ? 'Mañana cumple ' + primero.nombre : primero.nombre + ', en ' + faltan[0] + ' días'}", tono: 'luz' },
        { tipo: 'lista', si: 'cuenta(orden) > 0', de: 'orden', texto: '{nombre}', detalle: "{fecha(suma_dias(hoy(), faltan[indice]))}{ano(nace) > 1900 y ano(suma_dias(hoy(), faltan[indice])) > ano(nace) ? ', cumple ' + (ano(suma_dias(hoy(), faltan[indice])) - ano(nace)) : ''}", derecha: "{faltan[indice] == 0 ? '¡Hoy!' : faltan[indice] == 1 ? 'Mañana' : faltan[indice] + ' días'}", quitar: true },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Quién' }, { id: 'nace', etiqueta: 'Cuándo nació', tipo: 'fecha', obligatorio: true }], boton: 'Añadir', en: 'gente' },
        { tipo: 'texto', estilo: 'nota', texto: 'Si no sabes el año, pon 1900 y no diré la edad.' },
      ],
      como_se_usa: 'Dime «Marta nació el 3 de febrero del 85» y llevo la cuenta.',
    },
    pruebas: [
      { con: { gente: [{ nombre: 'Marta', nace: '$hoy+9' }, { nombre: 'Leo', nace: '$hoy' }] }, lee: ['¡Hoy cumple Leo!', '1. Leo', '2. Marta', '9 días'], pasos: [{ quita: 'Leo' }, { quita: 'Marta' }, { lee: [{ no: 'Marta' }] }, { envia: 'Añadir', valores: { nombre: 'Sin año', nace: '1900-06-10' } }, { lee: ['Sin año', { no: 'cumple 1' }] }] },
      { con: { gente: [{ nombre: 'Ana', nace: '$hoy+1' }, { nombre: 'Ayer', nace: '$hoy-1' }] }, lee: ['Mañana cumple Ana', '1. Ana', '364 días|365 días'] },
    ],
  },
  {
    id: 'amigo_invisible',
    pide: [
      'Sortea el amigo invisible', 'Amigo invisible de la oficina con 20 euros de tope', 'Que cada uno vea a quién le tiene que regalar sin que lo vean los demás', 'Haz el sorteo del amigo secreto entre Ana, Luis, Eva y Paco',
      'El amigo invisible, pero que las parejas no se toquen', 'Santa secreto en familia', 'A quién le hago el regalo este año, por sorteo',
    ],
    para: 'Sorteo del amigo invisible: pasando el móvil, cada persona ve solo a quién le regala. No sirve para sortear un premio.',
    ajusta: { gente: 'quiénes participan: [{"nombre":"Ana"}]', tope: 'euros por regalo', juntos: 'parejas que no se pueden tocar: [{"uno":"Ana","otro":"Luis"}]' },
    invento: {
      nombre: 'Amigo invisible', icono: '🤫', resumen: 'Cada uno ve a quién regala, sin enseñar los demás',
      datos: { gente: [], tope: 20, juntos: [], vuelta: [], soy: '', viendo: false, vistos: [] },
      calculos: {
        hecho: 'cuenta(vuelta) >= 3 y cuenta(vuelta) == cuenta(gente)',
        choca: 'alguna(vuelta, contiene(mapa(juntos, uno + \'>\' + otro), fila + \'>\' + vuelta[resto(indice + 1, cuenta(vuelta))]) o contiene(mapa(juntos, otro + \'>\' + uno), fila + \'>\' + vuelta[resto(indice + 1, cuenta(vuelta))]))',
      },
      acciones: {
        sortear: [
          { vacia: 'vistos' }, { vacia: 'soy' }, { pon: 'viendo', valor: 'falso' }, { pon: 'vuelta', valor: 'baraja(gente.nombre)' },
          { cada: 'rango(1, 60)', haz: [{ si: 'choca', haz: [{ pon: 'vuelta', valor: 'baraja(gente.nombre)' }] }] },
          { si: 'choca', haz: [{ vacia: 'vuelta' }, { di: 'Con esas parejas no me sale el sorteo. Quita alguna' }], sino: [{ suena: 'fanfarria' }, { di: 'Sorteo hecho. Id pasando el móvil' }] },
        ],
        verlo: [{ si: "soy != ''", haz: [{ pon: 'viendo', valor: 'verdadero' }, { si: 'no contiene(vistos, soy)', haz: [{ anade: 'vistos', valor: 'soy' }] }] }],
        ocultar: [{ pon: 'viendo', valor: 'falso' }, { vacia: 'soy' }],
        deshacer_sorteo: [{ vacia: 'vuelta' }, { vacia: 'vistos' }, { vacia: 'soy' }, { pon: 'viendo', valor: 'falso' }],
      },
      cuerpo: { forma: 'emoji', emoji: '🎁' },
      pantalla: [
        { tipo: 'grupo', si: 'hecho y viendo', piezas: [
          { tipo: 'texto', texto: '{soy}, le regalas a' }, { tipo: 'texto', estilo: 'grande', texto: '{vuelta[resto(posicion(vuelta, fila == soy) + 1, cuenta(vuelta))]}', tono: 'luz' },
          { tipo: 'texto', texto: 'Hasta {euros(tope)}', tono: 'suave' },
          { tipo: 'boton', texto: 'Ocultar y pasar el móvil', haz: 'ocultar', estilo: 'grande' },
        ] },
        { tipo: 'grupo', si: 'hecho y no viendo', piezas: [
          { tipo: 'opciones', dato: 'soy', etiqueta: '¿Quién tiene el móvil?', opciones: 'gente.nombre' },
          { tipo: 'boton', texto: 'Ver a quién regalo', haz: 'verlo', estilo: 'principal', activo: "soy != ''" },
          { tipo: 'texto', texto: "{cuenta(vistos) >= cuenta(gente) ? 'Ya lo habéis visto todos' : 'Faltan por mirar: ' + junta(filtra(gente.nombre, no contiene(vistos, fila)))}", tono: 'suave' },
          { tipo: 'boton', texto: 'Repetir el sorteo', haz: 'deshacer_sorteo', estilo: 'suave' },
        ] },
        { tipo: 'grupo', si: 'no hecho', piezas: [
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(gente.nombre, nombre)', haz: [{ anade: 'gente', fila: { nombre: 'nombre' } }] }] },
          { tipo: 'lista', de: 'gente', texto: '{nombre}', quitar: true, vacia: 'Tenéis que ser tres o más' },
          { tipo: 'boton', texto: 'Sortear', haz: 'sortear', estilo: 'principal', activo: 'cuenta(gente) >= 3' },
          { tipo: 'contador', dato: 'tope', etiqueta: 'Euros por regalo', min: 0, max: 500, paso: 5 },
          { tipo: 'grupo', titulo: 'No se pueden tocar', piezas: [
            { tipo: 'lista', de: 'juntos', texto: '{uno} y {otro}', quitar: true, vacia: 'Por ejemplo, una pareja' },
            { tipo: 'formulario', si: 'cuenta(gente) >= 3', campos: [{ id: 'uno', etiqueta: 'Uno', tipo: 'opciones', opciones: 'gente.nombre' }, { id: 'otro', etiqueta: 'Otro', tipo: 'opciones', opciones: 'gente.nombre' }], boton: 'Que no se toquen', en: 'juntos' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime quiénes sois, dale a sortear y pasad el móvil: cada uno ve solo el suyo.',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Luis', 'Eva', 'Paco'], tope: 15, juntos: [{ uno: 'Ana', otro: 'Luis' }] }, lee: ['Ana y Luis', { no: 'le regalas a' }],
        pasos: [{ pulsa: 'Sortear' }, { lee: ['Faltan por mirar: Ana, Luis, Eva, Paco', { no: 'le regalas a' }] }, { pon: '¿Quién tiene el móvil?', valor: 'Ana' }, { pulsa: 'Ver a quién regalo' }, { lee: ['Ana, le regalas a\nEva|Ana, le regalas a\nPaco', 'Hasta 15 €'] }, { pulsa: 'Ocultar y pasar el móvil' }, { lee: ['Faltan por mirar: Luis, Eva, Paco', { no: 'le regalas a' }] }] },
      { con: { gente: ['Ana', 'Luis', 'Eva'], juntos: [{ uno: 'Ana', otro: 'Luis' }] }, pasos: [{ pulsa: 'Sortear' }, { lee: [{ efecto: 'di' }, '[Sortear]', { no: 'Faltan por mirar' }] }] },
      { lee: ['[Sortear] (apagado)'], pasos: [{ envia: 'Añadir', valores: { nombre: 'Rosa' } }, { envia: 'Añadir', valores: { nombre: 'Rosa' } }, { lee: ['1. Rosa', { no: '2. Rosa' }] }] },
    ],
  },
  {
    id: 'regalos',
    pide: [
      'Lista de regalos de Navidad con presupuesto', 'Qué le compro a cada uno y cuánto me gasto', 'Tengo 300 euros para regalos', 'Ideas de regalo para mi padre, mi hermana y los niños',
      'Qué regalos me faltan por comprar', 'Apunta un perfume para mamá, 45 euros', 'Controlar el gasto en regalos',
    ],
    para: 'Los regalos que voy a hacer yo: para quién, qué, cuánto cuesta y si está comprado. No es un regalo entre varios ni un sorteo.',
    ajusta: { tope: 'euros para todos los regalos', regalos: 'los que diga: [{"para_quien":"Mamá","idea":"Perfume","euros":45}]; idea vacía si no la sabe' },
    invento: {
      nombre: 'Regalos', icono: '🎁', resumen: 'Para quién, qué y cuánto llevas gastado',
      datos: { tope: 200, regalos: [] },
      calculos: { total: 'suma(regalos, euros)', gastado: 'suma(filtra(regalos, comprado), euros)', faltan: 'cuenta(regalos, no comprado)' },
      cuerpo: { forma: 'medidor', valor: 'total', max: 'tope', texto: '{euros(total)}' },
      pantalla: [
        { tipo: 'fila', piezas: [
          { tipo: 'cifra', valor: 'euros(abs(tope - total))', etiqueta: "{total > tope ? 'Te pasas' : 'Te quedan'}", tono: "total > tope ? 'coral' : 'luz'" },
          { tipo: 'cifra', valor: 'faltan', etiqueta: 'Por comprar' }, { tipo: 'cifra', valor: 'euros(gastado)', etiqueta: 'Ya pagado' },
        ] },
        { tipo: 'lista', si: 'cuenta(regalos) > 0', de: 'ordena(regalos, comprado ? 1 : 0)', texto: '{para_quien}', detalle: "{idea == '' ? 'Sin idea todavía' : idea}", derecha: "{euros > 0 ? euros(euros) : ''}", marca: 'comprado', quitar: true },
        { tipo: 'formulario', campos: [{ id: 'para_quien', etiqueta: 'Para quién' }, { id: 'idea', etiqueta: 'Qué', obligatorio: false }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero', inicial: '0', obligatorio: false }], boton: 'Apuntar', al_enviar: [{ anade: 'regalos', fila: { para_quien: 'para_quien', idea: 'idea', euros: 'max(0, numero(euros))', comprado: 'falso' } }] },
        { tipo: 'contador', dato: 'tope', etiqueta: 'Euros en total', min: 0, max: 10000, paso: 10 },
      ],
      como_se_usa: 'Dime «un perfume para mamá, 45 euros» y tócalo cuando lo tengas.',
    },
    pruebas: [
      { con: { tope: 100, regalos: [{ para_quien: 'Mamá', idea: 'Perfume', euros: 45 }, { para_quien: 'Leo' }] }, lee: ['Te quedan: 55 €', 'Por comprar: 2', 'Leo · Sin idea todavía'], pasos: [{ marca: 'Mamá' }, { lee: ['Por comprar: 1', 'Ya pagado: 45 €', '2. [x] Mamá'] }, { envia: 'Apuntar', valores: { para_quien: 'Papá', idea: 'Libro', euros: '60,50' } }, { lee: ['Te pasas: 5,50 €', '105,50 €'] }] },
    ],
  },
  {
    id: 'quien_trae_que',
    pide: [
      'Quién trae qué a la cena', 'Que cada uno traiga algo a la barbacoa', 'Ana pone el postre y Luis el vino', 'Repartir lo que lleva cada invitado',
      'Falta alguien que traiga el hielo', 'Comida de traje: yo traje esto, tú trajiste lo otro', 'Organiza lo que aporta cada familia en Nochebuena',
    ],
    para: 'Repartir lo que lleva cada persona a una comida o fiesta, y ver lo que nadie trae todavía.',
    ajusta: { cosas: 'lo que hace falta y quién lo trae: [{"que":"Postre","quien":"Ana"}]; quien vacío si nadie' },
    invento: {
      nombre: 'Quién trae qué', icono: '🥘', resumen: 'Lo que trae cada uno y lo que falta',
      datos: { cosas: ['Bebida', 'Hielo', 'Pan', 'Algo de picar', 'Plato principal', 'Postre', 'Vasos y platos'].map((que) => ({ que, quien: '' })) },
      calculos: { huerfanas: "filtra(cosas, recorta(quien) == '')", puestas: "ordena(filtra(cosas, recorta(quien) != ''), quien)" },
      acciones: {
        soltar: [{ pon: 'cosas', fila: 'fila', campo: 'quien', valor: "''" }],
        copiar_lista: [{ copia: "{junta(mapa(cosas, que + ': ' + (recorta(quien) == '' ? '¿quién?' : quien)), '; ')}" }, { di: 'Copiada, pégala en el grupo' }],
      },
      cuerpo: { forma: 'medidor', valor: 'cuenta(puestas)', max: 'cuenta(cosas)', texto: '{cuenta(puestas)}/{cuenta(cosas)}' },
      pantalla: [
        { tipo: 'formulario', si: 'cuenta(huerfanas) > 0', campos: [{ id: 'que_trae', etiqueta: 'Falta por repartir', tipo: 'opciones', opciones: 'huerfanas.que' }, { id: 'persona', etiqueta: 'Quién lo trae', obligatorio: true }], boton: 'Lo trae', al_enviar: [{ pon: 'cosas', fila: "posicion(cosas, que == que_trae y recorta(quien) == '')", campo: 'quien', valor: 'persona' }] },
        { tipo: 'texto', si: 'cuenta(huerfanas) == 0 y cuenta(cosas) > 0', estilo: 'grande', texto: '¡Está todo repartido!', tono: 'verde' },
        { tipo: 'lista', si: 'cuenta(puestas) > 0', de: 'puestas', texto: '{que}', derecha: '{quien}', toca: 'soltar', quitar: true },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'También hace falta' }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { que: 'que', quien: "''" } }] },
        { tipo: 'boton', texto: 'Copiar para el grupo', haz: 'copiar_lista', activo: 'cuenta(cosas) > 0' },
      ],
      como_se_usa: 'Dime «Ana trae el postre». Toca una cosa si al final no la trae.',
    },
    pruebas: [
      { con: { cosas: [{ que: 'Postre', quien: 'Ana' }, { que: 'Vino' }] }, lee: ['1/2', 'Postre · Ana', { no: 'Hielo' }], pasos: [{ envia: 'Lo trae', valores: { que_trae: 'Vino', persona: 'Luis' } }, { lee: ['2/2', 'todo repartido', 'Vino · Luis'] }, { toca: 'Postre' }, { lee: ['1/2', { no: 'Postre · Ana' }] }, { envia: 'Añadir', valores: { que: 'Velas' } }, { lee: ['1/3'] }, { pulsa: 'Copiar para el grupo' }, { lee: [{ efecto: 'copia' }] }] },
      { lee: ['0/7'] },
    ],
  },
  {
    id: 'comida_por_invitado',
    pide: [
      'Cuánta comida y bebida compro para 20 personas', 'Cuánta cerveza hace falta para la fiesta', 'Cantidades para una barbacoa de quince', 'Somos diez adultos y seis niños, ¿cuánto preparo?',
      'Cuántos canapés por persona', 'Cuánto hielo y cuántos refrescos para el cumpleaños', 'Que no falte ni sobre comida',
    ],
    para: 'Calcular cuánta comida y bebida comprar según los invitados y el tipo de fiesta.',
    ajusta: { adultos: 'cuántos adultos', ninos: 'cuántos niños', horas: 'horas que dura', menu: "'Comida', 'Picoteo' o 'Barbacoa'", alcohol: 'false si no se bebe alcohol' },
    invento: {
      nombre: 'Cuánto compro', icono: '🥂', resumen: 'Comida y bebida según los que sois',
      datos: { adultos: 10, ninos: 0, horas: 4, menu: 'Comida', alcohol: true, raciones: RACIONES },
      calculos: { tocan: "filtra(raciones, fila.menu == 'Todo' o contiene(fila.menu, menu_elegido) o (fila.menu == 'alcohol' y alcohol))", menu_elegido: 'menu', horas_fiesta: 'max(1, horas)' },
      cuerpo: { forma: 'emoji', emoji: "{menu == 'Barbacoa' ? '🍖' : menu == 'Picoteo' ? '🥂' : '🍽️'}" },
      pantalla: [
        { tipo: 'opciones', dato: 'menu', opciones: [{ texto: 'Sentados', valor: 'Comida' }, { texto: 'Picoteo', valor: 'Picoteo' }, { texto: 'Barbacoa', valor: 'Barbacoa' }] },
        { tipo: 'contador', dato: 'adultos', etiqueta: 'Adultos', min: 0, max: 500 }, { tipo: 'contador', dato: 'ninos', etiqueta: 'Niños', min: 0, max: 500 },
        { tipo: 'lista', si: 'adultos + ninos > 0', quitar: false, de: 'filtra(tocan, adultos * adulto + ninos * nino > 0)', texto: '{que}', derecha: "{envase == 0 ? num(techo((adultos * adulto + ninos * nino) * 2) / 2) + ' ' + unidad : num(techo((adultos * adulto + ninos * nino) * (fila.horas ? horas_fiesta : 1) / envase)) + ' ' + unidad + (techo((adultos * adulto + ninos * nino) * (fila.horas ? horas_fiesta : 1) / envase) == 1 ? '' : 's') + fila.tipo}" },
        { tipo: 'contador', dato: 'horas', etiqueta: 'Horas de fiesta', min: 1, max: 24 }, { tipo: 'interruptor', dato: 'alcohol', etiqueta: 'Con alcohol' },
        { tipo: 'texto', estilo: 'nota', texto: 'Son cantidades normales. Si sois de buen comer, compra un poco más.' },
      ],
      como_se_usa: 'Dime cuántos sois y si es comida, picoteo o barbacoa.',
    },
    pruebas: [
      // 20 adultos y 5 niños, 4 h: agua 12,5 l → 9 botellas; refrescos 10,5 l → 6; cerveza 48; carne 8 + 1 = 9 kg; pan 2,3 kg → 10 barras
      { con: { adultos: 20, ninos: 5, menu: 'Barbacoa' }, lee: ['Agua · 9 botellas de 1,5 l', 'Refrescos · 6 botellas', 'Cerveza · 48 latas', 'Carne para la brasa · 9 kg', 'Pan · 10 barras', { no: 'Canapés' }], pasos: [{ pon: 'Con alcohol' }, { lee: [{ no: 'Cerveza' }] }, { pon: '', valor: 'Picoteo' }, { lee: ['Canapés y piezas · 270 piezas'] }] },
      { con: { adultos: 1 }, lee: ['Carne o pescado · 0,5 kg', 'Agua · 1 botella de 1,5 l'], pasos: [{ pon: 'Adultos', valor: 0 }, { lee: [{ no: 'Agua' }] }] },
    ],
  },
  {
    id: 'tareas_fiesta',
    pide: [
      'Qué tengo que preparar para la fiesta de cumpleaños', 'Organiza una fiesta en casa para el sábado que viene', 'Cosas que hacer antes de la fiesta', 'Lista de tareas para la fiesta de fin de curso',
      'Planifica el guateque', 'Qué me falta por hacer para el cumple del niño', 'Que no se me pase nada de la fiesta sorpresa',
    ],
    para: 'Las tareas para preparar una fiesta en casa o un cumpleaños, con el día en que toca cada una. Para bodas, comuniones y bautizos hay otra.',
    ajusta: { dia_fiesta: 'día de la fiesta, AAAA-MM-DD', mias: 'tareas que haya dicho, con los días de antelación: [{"que":"Alquilar castillo hinchable","antes":10}]' },
    invento: {
      nombre: 'Preparar la fiesta', icono: '🎈', resumen: 'Todo lo que hay que hacer, y para cuándo',
      datos: { dia_fiesta: '', mias: [], tareas: TAREAS },
      calculos: { hechas: 'cuenta(tareas, hecho) + cuenta(mias, hecho)', todas_son: 'cuenta(tareas) + cuenta(mias)', faltan_dias: "dia_fiesta == '' ? 0 : dias_entre(hoy(), dia_fiesta)" },
      acciones: { empezar_otra: [...desmarcar('tareas'), ...desmarcar('mias')] },
      cuerpo: { forma: 'medidor', valor: 'hechas', max: 'todas_son', texto: '{hechas}/{todas_son}' },
      pantalla: [
        { tipo: 'texto', si: "dia_fiesta != ''", estilo: 'grande', texto: "{faltan_dias < 0 ? 'La fiesta ya pasó' : faltan_dias == 0 ? '¡Es hoy!' : faltan_dias == 1 ? '¡Es mañana!' : 'Faltan ' + faltan_dias + ' días'}", tono: 'luz' },
        { tipo: 'campo', dato: 'dia_fiesta', formato: 'fecha', etiqueta: '¿Qué día es la fiesta?' },
        ...['mias', 'tareas'].map((de) => ({ tipo: 'lista', ...(de === 'mias' && { si: 'cuenta(mias) > 0' }), de: `ordena(${de}, -antes)`, texto: '{que}', detalle: "{dia_fiesta == '' ? (antes == 0 ? 'El mismo día' : antes == 1 ? 'El día antes' : antes + ' días antes') : (no hecho y suma_dias(dia_fiesta, -antes) < hoy() ? 'Tocaba el ' : '') + fecha(suma_dias(dia_fiesta, -antes))}", marca: 'hecho', quitar: true, tono: "no hecho y dia_fiesta != '' y suma_dias(dia_fiesta, -antes) < hoy() ? 'amarillo' : 'normal'" })),
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra tarea' }, { id: 'antes', etiqueta: 'Días antes', tipo: 'numero', inicial: '1' }], boton: 'Añadir', al_enviar: [{ anade: 'mias', fila: { que: 'que', antes: 'antes', hecho: 'falso' } }] },
        { tipo: 'boton', texto: 'Preparar otra fiesta', haz: 'empezar_otra', estilo: 'suave', activo: 'hechas > 0' },
      ],
      como_se_usa: 'Dime el día de la fiesta y te digo para cuándo toca cada cosa.',
    },
    pruebas: [
      { con: { dia_fiesta: '$hoy+5', mias: [{ que: 'Hinchable', antes: 10 }] }, lee: ['Faltan 5 días', '0/16', 'Hinchable · Tocaba el'], pasos: [{ marca: 'Hinchable' }, { lee: ['1/16', { no: 'Hinchable · Tocaba el' }] }, { pulsa: 'Preparar otra fiesta' }, { lee: ['0/16'] }] },
      { lee: ['Encargar la tarta · 7 días antes', 'Limpiar y hacer sitio · El día antes'], pasos: [{ envia: 'Añadir', valores: { que: 'Piñata', antes: 0 } }, { lee: ['Piñata · El mismo día'] }] },
    ],
  },
  {
    id: 'preparar_ceremonia',
    pide: [
      'Nos casamos, ¿por dónde empezamos?', 'Preparativos de la comunión de mi hija', 'Qué hay que hacer para un bautizo', 'Calendario de la boda, mes a mes',
      'Tareas pendientes antes de casarnos', 'La niña hace la primera comunión en mayo', 'Bautizamos al bebé en septiembre, organízalo',
    ],
    para: 'Los preparativos de una boda, una comunión o un bautizo, con su calendario. No lleva el dinero.',
    ajusta: { tipo: "'Boda', 'Comunión' o 'Bautizo'", dia_grande: 'el día, AAAA-MM-DD', mias: 'tareas que haya dicho, con días de antelación: [{"que":"Contratar autobús","antes":60}]' },
    invento: {
      nombre: 'Preparativos', icono: '💒', resumen: 'Qué hay que hacer y para cuándo',
      datos: { tipo: 'Boda', dia_grande: '', mias: [], tareas: CEREMONIA },
      calculos: {
        clase: 'tipo', suyas: 'ordena(filtra(tareas, fila.tipo == clase), -antes)', hechas: 'cuenta(suyas, hecho) + cuenta(mias, hecho)', total: 'cuenta(suyas) + cuenta(mias)',
        faltan_dias: "dia_grande == '' ? 0 : dias_entre(hoy(), dia_grande)", ahora: 'busca(suyas, no hecho)',
      },
      cuerpo: { forma: 'emoji', emoji: "{tipo == 'Boda' ? '💍' : tipo == 'Comunión' ? '⛪' : '👶'}" },
      pantalla: [
        { tipo: 'opciones', dato: 'tipo', opciones: ['Boda', 'Comunión', 'Bautizo'] },
        { tipo: 'progreso', valor: 'hechas', max: 'total', etiqueta: "{dia_grande == '' ? 'Llevas ' + hechas + ' de ' + total : faltan_dias > 1 ? 'Faltan ' + num(faltan_dias) + ' días' : faltan_dias == 1 ? '¡Es mañana!' : faltan_dias == 0 ? '¡Es hoy!' : '¡Ya pasó!'}", tono: 'verde' },
        { tipo: 'campo', dato: 'dia_grande', formato: 'fecha', etiqueta: '¿Qué día es?' },
        ...['mias', 'suyas'].map((de) => ({ tipo: 'lista', ...(de === 'mias' && { si: 'cuenta(mias) > 0' }), de: de === 'mias' ? 'ordena(mias, -antes)' : 'suyas', texto: '{que}', detalle: "{dia_grande != '' ? (no hecho y suma_dias(dia_grande, -antes) < hoy() ? 'Tocaba el ' : 'Para el ') + fecha(suma_dias(dia_grande, -antes)) : antes >= 60 ? redondea(antes / 30) + ' meses antes' : antes > 1 ? antes + ' días antes' : 'El día antes'}", marca: 'hecho', quitar: true, tono: "no hecho y dia_grande != '' y suma_dias(dia_grande, -antes) < hoy() ? 'amarillo' : 'normal'" })),
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra cosa que hacer' }, { id: 'antes', etiqueta: 'Días antes', tipo: 'numero', inicial: '30' }], boton: 'Añadir', al_enviar: [{ anade: 'mias', fila: { que: 'que', antes: 'antes', hecho: 'falso' } }] },
      ],
      como_se_usa: 'Dime el día y te pongo fecha a cada preparativo.',
    },
    pruebas: [
      { con: { tipo: 'Comunión', dia_grande: '$hoy+100' }, lee: ['Faltan 100 días', 'Reservar el restaurante · Tocaba el', 'Ir al ensayo · Para el', { no: 'anillos' }], pasos: [{ marca: 'Reservar el restaurante' }, { lee: ['Reservar el restaurante · Para el'] }, { pon: '', valor: 'Bautizo' }, { lee: ['Elegir padrinos'] }] },
      { lee: ['Llevas 0 de 15', 'Enviar las invitaciones · 3 meses antes', 'Probar el menú · 2 meses antes'], pasos: [{ envia: 'Añadir', valores: { que: 'Barra libre', antes: 40 } }, { marca: 'Barra libre' }, { lee: ['Llevas 1 de 16', 'Barra libre · 40 días antes'] }] },
    ],
  },
  {
    id: 'canciones_fiesta',
    pide: [
      'Lista de canciones para la boda', 'Que la gente vote qué canción ponemos', 'Apunta la música de la fiesta', 'Canciones que no pueden faltar', 'Peticiones para el DJ',
      'Qué canción suena en el primer baile', 'Temazos para bailar en el cumpleaños',
    ],
    para: 'Apuntar las canciones de una fiesta por momentos y votarlas. No reproduce música.',
    ajusta: { momentos: 'los momentos: ["Entrada","Baile"]', canciones: 'las que diga: [{"cancion":"Paquito el chocolatero","quien":"Tío Juan","momento":"Baile"}]' },
    invento: {
      nombre: 'Música de la fiesta', icono: '🎵', resumen: 'Las canciones de cada momento, con votos',
      datos: { momentos: ['Entrada', 'Aperitivo', 'Baile', 'Despedida'], ver: 'Todas', canciones: [] },
      calculos: { salen: "ordena(filtra(canciones, ver == 'Todas' o momento == ver), -votos)" },
      acciones: {
        votar: [{ pon: 'canciones', fila: 'fila', campo: 'votos', valor: 'votos + 1' }, { suena: 'toque' }],
        copiar_lista: [{ copia: "{junta(mapa(salen, cancion + (quien == '' ? '' : ' (' + quien + ')')), '; ')}" }, { di: 'Copiada' }],
      },
      cuerpo: { forma: 'emoji', emoji: '🎵' },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'cancion', etiqueta: 'Canción' }, { id: 'quien', etiqueta: 'La pide', obligatorio: false }, { id: 'momento', etiqueta: 'Para', tipo: 'opciones', opciones: 'momentos', inicial: 'contiene(momentos, ver) ? ver : momentos[0]' }], boton: 'Añadir', al_enviar: [{ anade: 'canciones', fila: { cancion: 'cancion', quien: 'quien', momento: 'momento', votos: '0' } }] },
        { tipo: 'opciones', dato: 'ver', opciones: "une('Todas', momentos)", si: 'cuenta(canciones) > 0' },
        { tipo: 'lista', de: 'salen', texto: '{cancion}', detalle: "{momento}{quien == '' ? '' : ' · la pide ' + quien}", derecha: "{votos == 0 ? '' : votos == 1 ? '1 voto' : votos + ' votos'}", toca: 'votar', quitar: true, vacia: 'Añade la primera canción' },
        { tipo: 'texto', estilo: 'nota', si: 'cuenta(canciones) > 0', texto: 'Toca una canción para darle un voto.' },
        { tipo: 'boton', texto: 'Copiar para el DJ', haz: 'copiar_lista', si: 'cuenta(canciones) > 0' },
      ],
      como_se_usa: 'Dime la canción y para qué momento. Tócala para votarla.',
    },
    pruebas: [
      { con: { momentos: ['Primer baile', 'Fiesta'], canciones: [{ cancion: 'Paquito el chocolatero', momento: 'Fiesta', quien: 'Juan' }, { cancion: 'La flaca', momento: 'Fiesta' }] }, lee: ['1. Paquito', 'la pide Juan'], pasos: [{ toca: 'La flaca' }, { toca: 'La flaca' }, { toca: 'Paquito' }, { lee: ['1. La flaca', '2 votos', '1 voto'] }, { pon: '', valor: 'Primer baile' }, { lee: [{ no: 'La flaca' }] }, { envia: 'Añadir', valores: { cancion: 'Vals' } }, { lee: ['Vals · Primer baile'] }] },
    ],
  },
  {
    id: 'discurso',
    pide: [
      'Tengo que dar un discurso en la boda de mi hermano', 'Ensayar el brindis en tres minutos', 'Ayúdame con unas palabras para el cumpleaños de mi padre', 'Cronometra mi discurso y dime por dónde voy',
      'Guion para un brindis', 'Que no me enrolle hablando delante de todos', 'Palabras de despedida para una jubilación',
    ],
    para: 'Preparar y ensayar un brindis o discurso: qué decir en cada parte y un reloj que dice por dónde vas.',
    ajusta: { minutos: 'cuánto tiene que durar', partes: 'si da su guion: [{"que":"Saludo","peso":10,"notas":"Gracias por venir"}]; peso, en tanto por ciento' },
    invento: {
      nombre: 'Mi discurso', icono: '🎤', resumen: 'Un guion por partes y un reloj para ensayarlo',
      datos: {
        minutos: 3,
        partes: [['Saluda y da las gracias', 10, 'Buenas tardes a todos y gracias por venir.'], ['Di quién eres', 15, 'Para quien no me conozca, soy…'], ['Cuenta una anécdota', 40, 'Una sola, corta y con cariño.'], ['Di lo que admiras', 20, 'Lo que más me gusta de vosotros es…'], ['Brinda', 15, 'Levantad las copas. ¡Por…!']].map(([que, peso, notas]) => ({ que, peso, notas })),
      },
      calculos: {
        todo: 'max(1, suma(partes, peso))', llevas: '(1 - quedan(tiempo) / (max(1, minutos) * 60)) * todo',
        por: 'min(cuenta(partes) - 1, cuenta(partes, suma(primeros(partes, indice + 1), peso) <= llevas + 0.0001))',
      },
      cronos: { tiempo: { segundos: 'max(1, minutos) * 60', al_terminar: [{ vibra: true }, { suena: 'campana' }] } },
      acciones: {
        empezar: [{ si: 'quedan(tiempo) <= 0', haz: [{ crono: 'tiempo', orden: 'reinicia' }] }, { crono: 'tiempo', orden: 'empieza' }],
        parar: [{ crono: 'tiempo', orden: 'para' }], de_cero: [{ crono: 'tiempo', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'reloj', crono: 'tiempo' },
      pantalla: [
        { tipo: 'crono', crono: 'tiempo', botones: false },
        { tipo: 'texto', si: 'cuenta(partes) > 0', estilo: 'grande', texto: "{quedan(tiempo) <= 0 ? '¡Tiempo! Un aplauso' : partes[por].que}", tono: 'luz' },
        { tipo: 'texto', si: 'cuenta(partes) > 0 y quedan(tiempo) > 0', texto: '{partes[por].notas}' },
        { tipo: 'fila', piezas: [
          { tipo: 'boton', texto: 'Empezar', haz: 'empezar', estilo: 'principal', si: 'no en_marcha(tiempo)' }, { tipo: 'boton', texto: 'Parar', haz: 'parar', si: 'en_marcha(tiempo)' },
          { tipo: 'boton', texto: 'De cero', haz: 'de_cero', estilo: 'suave' },
        ] },
        { tipo: 'contador', dato: 'minutos', etiqueta: 'Minutos', min: 1, max: 30 },
        { tipo: 'grupo', titulo: 'Tu guion', piezas: [{ tipo: 'repite', de: 'partes', piezas: [{ tipo: 'campo', dato: 'fila.notas', formato: 'largo', etiqueta: '{indice + 1}. {que}' }] }] },
      ],
      como_se_usa: 'Escribe tus notas en cada parte y dale a empezar para ensayarlo.',
    },
    pruebas: [
      // 5 minutos: saludo hasta 0:30, quién eres hasta 1:15, anécdota hasta 3:15
      { con: { minutos: 5 }, lee: ['05:00', 'Saluda y da las gracias\nBuenas tardes'], pasos: [{ pon: '3. Cuenta una anécdota', valor: 'Lo de la tienda de campaña' }, { pulsa: 'Empezar' }, { espera: 60 }, { lee: ['04:00', 'Di quién eres\nPara quien'] }, { espera: 60 }, { lee: ['03:00', 'Cuenta una anécdota\nLo de la tienda'] }, { espera: 180 }, { lee: ['¡Tiempo!', '00:00', { efecto: 'suena' }] }] },
      { con: { minutos: 1, partes: [{ que: 'Brindis', peso: 100, notas: '¡Por Pepe!' }] }, lee: ['Brindis\n¡Por Pepe!', '01:00'], pasos: [{ accion: 'empezar' }, { espera: 30 }, { lee: ['00:30'] }] },
    ],
  },
  {
    id: 'uvas_nochevieja',
    pide: [
      'Las doce campanadas de Nochevieja', 'Ensayar las uvas antes de fin de año', 'Que suenen las campanadas para comernos las uvas', 'No me da tiempo a comer las uvas, quiero practicar',
      'Haz de reloj de la Puerta del Sol', 'Cuánto falta para las doce y para el año nuevo', 'Unas campanadas para los niños antes de acostarlos',
    ],
    para: 'Las doce campanadas con sus cuartos, para tomar las uvas o ensayar. No está sincronizado con la televisión.',
    ajusta: { segundos: 'segundos entre campanadas (las de verdad, 3)', cuartos: 'false para que no suenen los cuartos' },
    invento: {
      nombre: 'Las doce uvas', icono: '🍇', resumen: 'Las campanadas, con cuartos y todo',
      datos: { segundos: 3, cuartos: true, golpe: 0, sonando: false },
      calculos: { ano_nuevo: 'mes(hoy()) == 1 ? ano(hoy()) : ano(hoy()) + 1', van: 'max(0, golpe)', faltan: "minutos_entre(hora(), '00:00')" },
      cronos: { compas: { segundos: 'max(1, segundos)', repite: true, al_terminar: 'siguiente_golpe' } },
      acciones: {
        empezar_campanadas: [{ pon: 'golpe', valor: 'cuartos ? -4 : 1' }, { pon: 'sonando', valor: 'verdadero' }, { crono: 'compas', orden: 'reinicia' }, { crono: 'compas', orden: 'empieza' }, { haz: 'sonar' }],
        sonar: [{ si: 'golpe < 0', haz: [{ suena: 'tic' }], sino: [{ suena: 'campana' }, { vibra: true }] }],
        siguiente_golpe: [{ si: 'sonando', haz: [{ si: 'golpe >= 12', haz: [{ pon: 'sonando', valor: 'falso' }, { crono: 'compas', orden: 'para' }, { celebra: true }, { suena: 'fanfarria' }, { di: '¡Feliz año nuevo!' }], sino: [{ pon: 'golpe', valor: 'golpe == -1 ? 1 : golpe + 1' }, { haz: 'sonar' }] }] }],
        parar: [{ pon: 'sonando', valor: 'falso' }, { pon: 'golpe', valor: '0' }, { crono: 'compas', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'texto', texto: "{sonando ? (golpe < 0 ? 'Cuartos' : golpe) : golpe == 12 ? ano_nuevo : 'Uvas'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{sonando ? (golpe < 0 ? '¡Todavía no comas!' : golpe == 12 ? '¡La última!' : '¡Una uva!') : golpe == 12 ? '¡Feliz año nuevo!' : 'Prepara doce uvas'}", tono: 'luz' },
        { tipo: 'rejilla', de: 'rango(1, 12)', columnas: 6, texto: "{fila <= van ? '✓' : '🍇'}", tono: "fila <= van ? 'verde' : 'normal'" },
        { tipo: 'boton', texto: "{golpe == 12 ? 'Otra vez' : 'Que suenen'}", haz: 'empezar_campanadas', estilo: 'grande', si: 'no sonando' }, { tipo: 'boton', texto: 'Parar', haz: 'parar', si: 'sonando' },
        { tipo: 'texto', si: 'no sonando', texto: 'Para las doce de la noche faltan {suelo(faltan / 60)} h y {resto(faltan, 60)} min', tono: 'suave' },
        { tipo: 'contador', si: 'no sonando', dato: 'segundos', etiqueta: 'Segundos entre campanadas', min: 1, max: 15 }, { tipo: 'interruptor', si: 'no sonando', dato: 'cuartos', etiqueta: 'Con los cuartos' },
      ],
      como_se_usa: 'Dale a «Que suenen». Primero van los cuartos: no comas hasta la primera campanada.',
    },
    pruebas: [
      { lee: ['Uvas', 'faltan 12 h y 0 min'], pasos: [{ pulsa: 'Que suenen' }, { lee: ['Cuartos', '¡Todavía no comas!'] }, { espera: 9.1 }, { lee: ['Cuartos'] }, { espera: 3 }, { lee: ['texto 1', '¡Una uva!'] }, { espera: 33 }, { lee: ['texto 12', '¡La última!'] }, { espera: 3 }, { lee: ['¡Feliz año nuevo!', { efecto: 'celebra' }] }] },
      { con: { cuartos: false, segundos: 5 }, pasos: [{ accion: 'empezar_campanadas' }, { lee: ['texto 1'] }, { espera: 10.1 }, { lee: ['texto 3'] }, { pulsa: 'Parar' }, { lee: ['Prepara doce uvas'] }] },
    ],
  },
  {
    id: 'porra_amigos',
    pide: [
      'Haz una porra para el partido', 'Porra del Madrid-Barça a dos euros', 'Quién ha acertado el resultado', 'Apunta que Luis dice 2-1 y Ana 0-0',
      'Apuestas entre amigos para la final', 'Cuánto se lleva el que gane la porra', 'Una quiniela del partido con los del bar',
    ],
    para: 'Una porra entre amigos: lo que pronostica cada uno, el resultado y quién se lleva el bote.',
    ajusta: { local: 'equipo de casa', visitante: 'equipo de fuera', precio: 'euros por persona', porras: 'los pronósticos: [{"quien":"Luis","suyos":2,"otros":1}]; suyos son goles del de casa y otros los del de fuera' },
    invento: {
      nombre: 'Porra del partido', icono: '⚽', resumen: 'Los pronósticos, el bote y quién acierta',
      datos: { local: 'Local', visitante: 'Visitante', precio: 1, porras: [], goles_local: 0, goles_visitante: 0, final: false },
      calculos: { bote: 'cuenta(porras) * precio', aciertan: 'filtra(porras, suyos == goles_local y otros == goles_visitante)' },
      acciones: {
        final_del_partido: [{ pon: 'final', valor: 'verdadero' }, { si: 'cuenta(aciertan) > 0', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: 'Acierta {junta(aciertan.quien)}' }], sino: [{ di: 'No ha acertado nadie' }] }],
        gol_local: [{ pon: 'goles_local', valor: 'goles_local + 1' }], gol_visitante: [{ pon: 'goles_visitante', valor: 'goles_visitante + 1' }],
        otra_porra: [{ vacia: 'porras' }, { vacia: 'goles_local' }, { vacia: 'goles_visitante' }, { pon: 'final', valor: 'falso' }],
      },
      cuerpo: { forma: 'texto', texto: '{goles_local}-{goles_visitante}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{final ? (cuenta(aciertan) == 0 ? 'Nadie acierta: bote para la próxima' : '¡Gana ' + junta(aciertan.quien, ' y ') + '!') : local + ' - ' + visitante}", tono: 'luz' },
        { tipo: 'fila', piezas: [{ tipo: 'cifra', valor: 'euros(bote)', etiqueta: 'Bote' }, { tipo: 'cifra', valor: 'cuenta(aciertan) > 0 ? euros(bote / cuenta(aciertan)) : 0', etiqueta: "{final ? 'Para cada uno' : 'Si acaba así, a cada uno'}", si: 'cuenta(aciertan) > 0' }] },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Porras', piezas: [
            { tipo: 'formulario', si: 'no final', campos: [{ id: 'quien', etiqueta: 'Quién' }, { id: 'suyos', etiqueta: 'Local', tipo: 'numero', inicial: '0' }, { id: 'otros', etiqueta: 'Visitante', tipo: 'numero', inicial: '0' }], boton: 'Apostar', en: 'porras' },
            { tipo: 'lista', de: 'porras', texto: '{quien}', derecha: '{suyos}-{otros}', tono: "suyos == goles_local y otros == goles_visitante ? 'verde' : 'normal'", quitar: true, vacia: 'Nadie ha apostado todavía' },
          ] },
          { titulo: 'Partido', piezas: [
            { tipo: 'contador', dato: 'goles_local', etiqueta: '{local}', min: 0, max: 30 }, { tipo: 'contador', dato: 'goles_visitante', etiqueta: '{visitante}', min: 0, max: 30 },
            { tipo: 'boton', texto: 'Final del partido', haz: 'final_del_partido', estilo: 'principal', si: 'no final', activo: 'cuenta(porras) > 0' }, { tipo: 'boton', texto: 'Otra porra', haz: 'otra_porra', si: 'final' },
          ] },
          { titulo: 'Ajustes', piezas: [
            { tipo: 'fila', piezas: [{ tipo: 'campo', dato: 'local', etiqueta: 'Equipo local' }, { tipo: 'campo', dato: 'visitante', etiqueta: 'Equipo visitante' }] },
            { tipo: 'contador', dato: 'precio', etiqueta: 'Euros por persona', min: 0, max: 100 },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «Luis dice dos a uno». Al acabar, pon los goles y dale a final.',
    },
    pruebas: [
      { con: { local: 'Betis', visitante: 'Sevilla', precio: 2, porras: [{ quien: 'Luis', suyos: 2, otros: 1 }, { quien: 'Ana', suyos: 1, otros: 2 }] }, lee: ['Betis - Sevilla', 'Bote: 4 €'],
        pasos: [{ envia: 'Apostar', valores: { quien: 'Eva', suyos: 2, otros: 1 } }, { pon: 'Betis', valor: 2 }, { pon: 'Sevilla', valor: 1 }, { lee: ['texto 2-1', 'a cada uno: 3 €'] }, { pulsa: 'Final del partido' }, { lee: ['¡Gana Luis y Eva!', 'Para cada uno: 3 €', { efecto: 'celebra' }] }, { pulsa: 'Otra porra' }, { lee: ['0-0', 'Nadie ha apostado'] }] },
      { con: { porras: [{ quien: 'Leo', suyos: 0, otros: 1 }] }, pasos: [{ accion: 'final_del_partido' }, { lee: ['Nadie acierta'] }] },
    ],
  },
  {
    id: 'rifa_numeros',
    pide: [
      'Una rifa de cien números', 'Vender papeletas para el viaje de fin de curso', 'Rifamos una cesta de Navidad a dos euros el número', 'Quién ha comprado cada número',
      'Sortea el jamón entre los números vendidos', 'Papeletas de la peña, apunta quién tiene el 27', 'Talonario de números para sacar fondos',
    ],
    para: 'Una rifa con papeletas numeradas: quién compra cada número, lo recaudado y sacar el ganador.',
    ajusta: { cuantos: 'cuántos números hay (100 como mucho)', precio: 'euros por número', premio: 'qué se rifa' },
    invento: {
      nombre: 'Rifa', icono: '🎟️', resumen: 'Vende números y saca el ganador',
      datos: { cuantos: 50, precio: 1, premio: '', comprador: '', vendidos: [], gana: 0, aviso: '' },
      calculos: { ganador: 'busca(vendidos, cual == gana)' },
      acciones: {
        tocar_numero: [
          { pon: 'aviso', valor: "''" },
          { si: 'contiene(vendidos.cual, fila)', haz: [{ pon: 'aviso', valor: "'El ' + fila + ' es de ' + busca(vendidos, cual == fuera).quien" }], sino: [
            { si: "recorta(comprador) == ''", haz: [{ pon: 'aviso', valor: "'Escribe antes quién lo compra'" }], sino: [{ anade: 'vendidos', fila: { cual: 'fila', quien: 'comprador' } }, { suena: 'toque' }] },
          ] },
        ],
        sacar_ganador: [{ si: 'cuenta(vendidos) > 0', haz: [{ pon: 'gana', valor: 'elige(vendidos).cual' }, { celebra: true }, { suena: 'fanfarria' }, { di: '¡El {gana}! Gana {ganador.quien}' }] }],
        empezar_otra_rifa: [{ vacia: 'vendidos' }, { vacia: 'gana' }, { vacia: 'aviso' }, { vacia: 'comprador' }],
      },
      cuerpo: { forma: 'texto', texto: "{gana > 0 ? gana : cuenta(vendidos) + '/' + cuantos}" },
      pantalla: [
        { tipo: 'texto', si: 'gana > 0', estilo: 'grande', texto: "¡Gana {ganador == nada ? '' : ganador.quien}{premio == '' ? '' : ': ' + premio}!", tono: 'luz' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Vender', piezas: [
            { tipo: 'campo', dato: 'comprador', etiqueta: 'Quién compra', pista: 'Escribe el nombre y toca sus números' },
            { tipo: 'texto', si: "aviso != ''", texto: '{aviso}', tono: 'amarillo' },
            { tipo: 'rejilla', de: 'rango(1, limita(cuantos, 1, 100))', columnas: 8, texto: '{fila}', tono: "fila == gana ? 'luz' : contiene(vendidos.cual, fila) ? 'verde' : 'normal'", toca: 'tocar_numero' },
          ] },
          { titulo: 'Sorteo', piezas: [
            { tipo: 'cifra', valor: 'euros(cuenta(vendidos) * precio)', etiqueta: 'Recaudado' },
            { tipo: 'boton', texto: 'Sacar el ganador', haz: 'sacar_ganador', estilo: 'grande', activo: 'cuenta(vendidos) > 0' },
            { tipo: 'lista', de: 'unicos(vendidos.quien)', texto: '{fila}', detalle: 'Números {junta(filtra(vendidos, quien == fuera).cual)}', derecha: '{euros(cuenta(vendidos, quien == fuera) * precio)}', al_quitar: [{ quita: 'vendidos', donde: 'quien == fuera' }], vacia: 'Aún no has vendido ninguno' },
          ] },
          { titulo: 'Ajustes', piezas: [
            { tipo: 'campo', dato: 'premio', etiqueta: 'Qué se rifa' }, { tipo: 'contador', dato: 'cuantos', etiqueta: 'Números', min: 1, max: 100, paso: 10 }, { tipo: 'contador', dato: 'precio', etiqueta: 'Euros por número', min: 0, max: 100, paso: 0.5 },
            { tipo: 'boton', texto: 'Empezar otra rifa', haz: 'empezar_otra_rifa', estilo: 'suave' },
          ] },
        ] },
      ],
      como_se_usa: 'Escribe quién compra y toca sus números. Al final, saca el ganador.',
    },
    pruebas: [
      { con: { cuantos: 20, precio: 2, premio: 'Un jamón' }, lee: ['0/20'], pasos: [{ casilla: 6 }, { lee: ['Escribe antes quién'] }, { pon: 'Quién compra', valor: 'Rosa' }, { casilla: 6 }, { casilla: 7 }, { casilla: 6 }, { lee: ['2/20', 'El 7 es de Rosa', 'Números 7, 8', 'Recaudado: 4 €'] }, { pulsa: 'Sacar el ganador' }, { lee: ['¡Gana Rosa: Un jamón!', { efecto: 'celebra' }] }, { pulsa: 'Empezar otra rifa' }, { lee: ['0/20'] }] },
    ],
  },
  {
    id: 'sorteo_regalos',
    pide: [
      'Sortea tres regalos entre los invitados', 'Reparte los premios de la fiesta a suertes', 'Sorteo de la cesta de la empresa', 'Quién se lleva el centro de mesa',
      'Saca un ganador de entre estos nombres', 'Hay cinco regalos y veinte personas, que no repita nadie', 'Sorteo en directo con todos mirando',
    ],
    para: 'Sortear uno o varios premios entre personas, de uno en uno y sin que repita nadie. Sin números ni papeletas; tampoco es el amigo invisible.',
    ajusta: { gente: 'quiénes participan: [{"nombre":"Ana"}]', premios: 'los premios: [{"que":"Una cesta"}]' },
    invento: {
      nombre: 'Sorteo de regalos', icono: '🏆', resumen: 'Saca los premios de uno en uno, sin repetir',
      datos: { gente: [], premios: [{ que: 'Primer premio', gana: '' }] },
      calculos: { siguiente: "busca(premios, gana == '')", quedan_gente: 'filtra(gente.nombre, no contiene(premios.gana, fila))', dados: "filtra(premios, gana != '')" },
      acciones: {
        sacar: [{ si: 'siguiente != nada y cuenta(quedan_gente) > 0', haz: [
          { pon: 'premios', fila: "posicion(premios, gana == '')", campo: 'gana', valor: 'elige(quedan_gente)' }, { celebra: true }, { suena: 'fanfarria' }, { di: '{dados[-1].que} para… ¡{dados[-1].gana}!' },
        ] }],
        sortear_de_nuevo: [{ cada: 'premios', haz: [{ pon: 'premios', fila: 'indice', campo: 'gana', valor: "''" }] }],
        anadir_nombres: [{ cada: "parte(nombres, ',')", haz: [{ si: "fila != '' y no contiene(gente.nombre, fila)", haz: [{ anade: 'gente', fila: { nombre: 'fila' } }] }] }],
      },
      cuerpo: { forma: 'emoji', emoji: '🏆' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cuenta(dados) > 0 ? '¡' + dados[-1].gana + '!' : cuenta(gente) == 0 ? '¿Quién participa?' : cuenta(gente) + (cuenta(gente) == 1 ? ' participante' : ' participantes')}", tono: 'luz' },
        { tipo: 'boton', texto: "{siguiente == nada ? 'Todo sorteado' : 'Sortear: ' + siguiente.que}", haz: 'sacar', estilo: 'grande', activo: 'siguiente != nada y cuenta(quedan_gente) > 0' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Premios', piezas: [
            { tipo: 'lista', de: 'premios', texto: '{que}', derecha: '{gana}', tono: "gana == '' ? 'normal' : 'verde'", quitar: true, vacia: 'Añade un premio' },
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otro premio' }], boton: 'Añadir premio', al_enviar: [{ anade: 'premios', fila: { que: 'que', gana: "''" } }] },
            { tipo: 'boton', texto: 'Sortear de nuevo', haz: 'sortear_de_nuevo', estilo: 'suave', activo: 'cuenta(dados) > 0' },
          ] },
          { titulo: 'Participantes', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nombres', etiqueta: 'Nombres, separados por comas' }], boton: 'Añadir', al_enviar: 'anadir_nombres' },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', quitar: true, vacia: 'Todavía no hay nadie' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime quién participa y qué se sortea, y ve sacando los premios.',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Luis'], premios: ['Cesta', 'Vino', 'Planta'] }, lee: ['2 participantes', 'Sortear: Cesta'], pasos: [{ pulsa: 'Sortear: Cesta' }, { lee: ['Cesta · Ana|Cesta · Luis', { efecto: 'celebra' }] }, { pulsa: 'Sortear: Vino' }, { lee: ['Vino · Ana|Vino · Luis', '[Sortear: Planta] (apagado)'] }, { pulsa: 'Sortear de nuevo' }, { lee: ['2 participantes'] }] },
      { lee: ['¿Quién participa?'], pasos: [{ envia: 'Añadir', valores: { nombres: 'Rosa, Paco, Rosa' } }, { lee: ['2 participantes'] }] },
    ],
  },
  {
    id: 'menus_cena',
    pide: [
      'Cena de empresa, apunta quién quiere carne y quién pescado', 'Qué menú ha elegido cada uno para el restaurante', 'Cuántos menús vegetarianos hay que pedir', 'Organiza la comida de Navidad del trabajo',
      'Quién ha pagado ya la cena', 'Encargar los segundos de la cena del equipo', 'Recoger el dinero de la cena de empresa',
    ],
    para: 'Una cena de grupo con menú cerrado: qué elige cada persona, cuántos hay que pedir de cada y quién ha pagado.',
    ajusta: { menus: 'los platos entre los que se elige: [{"plato":"Solomillo"}]', precio: 'euros por persona', gente: 'quién y qué elige: [{"nombre":"Ana","elige_plato":"Pescado"}]' },
    invento: {
      nombre: 'Menús de la cena', icono: '🍷', resumen: 'Qué cena cada uno y quién ha pagado',
      datos: { menus: [{ plato: 'Carne' }, { plato: 'Pescado' }, { plato: 'Vegetariano' }], precio: 35, gente: [] },
      calculos: { pagan: 'cuenta(gente, pagado)' },
      acciones: { copiar_pedido: [{ copia: "Somos {cuenta(gente)}: {junta(mapa(menus, plato + ', ' + cuenta(gente, elige_plato == fuera.plato)), '; ')}" }, { di: 'Pedido copiado' }] },
      cuerpo: { forma: 'montones', de: 'menus', valor: 'cuenta(gente, elige_plato == fuera.plato)', etiqueta: '{plato}', texto: '{cuenta(gente, elige_plato == fuera.plato)}' },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Quién cena', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }, { id: 'elige_plato', etiqueta: 'Qué quiere', tipo: 'opciones', opciones: 'menus.plato', inicial: 'menus[0].plato' }], boton: 'Apuntar', al_enviar: [{ anade: 'gente', fila: { nombre: 'nombre', elige_plato: 'elige_plato', pagado: 'falso' } }] },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', derecha: '{elige_plato}', quitar: true, vacia: 'Apunta al primero' },
            { tipo: 'boton', texto: 'Copiar para el restaurante', haz: 'copiar_pedido', activo: 'cuenta(gente) > 0' },
          ] },
          { titulo: 'Pagos', piezas: [
            { tipo: 'fila', piezas: [{ tipo: 'cifra', valor: 'euros(pagan * precio)', etiqueta: 'Recogido', tono: 'luz' }, { tipo: 'cifra', valor: 'euros((cuenta(gente) - pagan) * precio)', etiqueta: 'Falta' }] },
            { tipo: 'lista', de: 'ordena(gente, pagado ? 1 : 0)', texto: '{nombre}', marca: 'pagado', quitar: false, vacia: 'No hay nadie apuntado' },
            { tipo: 'contador', dato: 'precio', etiqueta: 'Euros por persona', min: 0, max: 300 },
          ] },
          { titulo: 'Menús', piezas: [
            { tipo: 'formulario', campos: [{ id: 'plato', etiqueta: 'Otro menú' }], boton: 'Añadir menú', en: 'menus' }, { tipo: 'lista', de: 'menus', texto: '{plato}', quitar: true },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «Ana quiere pescado» y al final te doy el pedido para el restaurante.',
    },
    pruebas: [
      { con: { menus: ['Solomillo', 'Lubina'], precio: 40, gente: [{ nombre: 'Ana', elige_plato: 'Lubina' }] }, lee: ['Solomillo 0, Lubina 1', 'Falta: 40 €', { no: 'Vegetariano' }], pasos: [{ envia: 'Apuntar', valores: { nombre: 'Luis', elige_plato: 'Solomillo' } }, { marca: 'Luis' }, { lee: ['Solomillo 1, Lubina 1', 'Recogido: 40 €', 'Falta: 40 €'] }, { pulsa: 'Copiar para el restaurante' }, { lee: [{ efecto: 'copia' }] }] },
    ],
  },
  {
    id: 'aniversario',
    pide: [
      'Cuántos años llevamos casados', 'Cuánto falta para nuestro aniversario', 'Nos casamos el 14 de junio de 2003, ¿qué bodas toca?', 'Cuándo son las bodas de plata de mis padres',
      'Cuántos días llevamos juntos', 'Qué se celebra a los diez años de casados', 'Que no se me olvide el aniversario otra vez',
    ],
    para: 'El tiempo que lleva una pareja casada o junta, cuánto falta para el aniversario y qué bodas se celebran (plata, oro…).',
    ajusta: { desde: 'día de la boda o en que empezaron, AAAA-MM-DD' },
    invento: {
      nombre: 'Nuestro aniversario', icono: '💞', resumen: 'Lo que lleváis juntos y qué bodas tocan',
      datos: { desde: '', bodas: [[1, 'papel'], [2, 'algodón'], [3, 'cuero'], [4, 'lino'], [5, 'madera'], [6, 'hierro'], [7, 'lana'], [8, 'bronce'], [9, 'cerámica'], [10, 'aluminio'], [11, 'acero'], [12, 'seda'], [13, 'encaje'], [14, 'marfil'], [15, 'cristal'], [20, 'porcelana'], [25, 'plata'], [30, 'perlas'], [35, 'coral'], [40, 'rubí'], [45, 'zafiro'], [50, 'oro'], [55, 'esmeralda'], [60, 'diamante'], [65, 'platino']].map(([cumplen, de]) => ({ cumplen, de })) },
      calculos: {
        vale: "desde != '' y desde <= hoy()", meses_todos: "vale ? (ano(hoy()) - ano(desde)) * 12 + mes(hoy()) - mes(desde) - (suma_meses(desde, (ano(hoy()) - ano(desde)) * 12 + mes(hoy()) - mes(desde)) > hoy() ? 1 : 0) : 0",
        anos: 'suelo(meses_todos / 12)', es_hoy: 'vale y anos > 0 y suma_meses(desde, anos * 12) == hoy()', toca: 'es_hoy ? anos : anos + 1',
        cuando: 'suma_meses(desde, toca * 12)', especial: 'busca(bodas, cumplen >= toca)',
      },
      cuerpo: { forma: 'texto', texto: "{no vale ? '♥' : anos == 1 ? '1 año' : anos > 1 ? anos + ' años' : meses_todos == 1 ? '1 mes' : meses_todos + ' meses'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{no vale ? '¿Desde cuándo?' : es_hoy ? '¡Hoy es vuestro aniversario!' : 'Faltan ' + dias_entre(hoy(), cuando) + (dias_entre(hoy(), cuando) == 1 ? ' día' : ' días') + ' para el próximo'}", tono: 'luz' },
        { tipo: 'fila', si: 'vale', piezas: [{ tipo: 'cifra', valor: 'num(dias_entre(desde, hoy()))', etiqueta: 'Días juntos' }, { tipo: 'cifra', valor: 'toca', etiqueta: "{es_hoy ? 'Años que cumplís' : 'Años que vais a cumplir'}" }] },
        { tipo: 'texto', si: 'vale y especial != nada', texto: "{especial.cumplen == toca ? 'Son las bodas de ' + especial.de : 'Las siguientes con nombre, las de ' + especial.de + ', a los ' + especial.cumplen + ' años, en ' + ano(suma_meses(desde, especial.cumplen * 12))}" },
        { tipo: 'campo', dato: 'desde', formato: 'fecha', etiqueta: 'Día de la boda, o en que empezasteis' },
        { tipo: 'lista', si: 'vale', quitar: false, de: 'filtra(bodas, contiene([1, 5, 10, 25, 50, 60], cumplen))', texto: 'Bodas de {de}', detalle: "{cumplen == 1 ? '1 año' : cumplen + ' años'}", derecha: '{fecha(suma_meses(desde, cumplen * 12))}', tono: "suma_meses(desde, cumplen * 12) < hoy() ? 'suave' : 'normal'" },
      ],
      como_se_usa: 'Dime la fecha de la boda y te digo lo que lleváis y qué bodas tocan.',
    },
    pruebas: [
      { con: { desde: '$hoy' }, lee: ['0 meses', 'bodas de papel', 'Días juntos: 0'], pasos: [{ pon: 'Día de la boda, o en que empezasteis', valor: '2003-06-14' }, { lee: ['años', 'Bodas de oro · 50 años · 14 jun 2053'] }, { pon: 'Día de la boda, o en que empezasteis', valor: '2090-01-01' }, { lee: ['¿Desde cuándo?'] }] },
      { lee: ['¿Desde cuándo?'] },
    ],
  },
  {
    id: 'carta_reyes',
    pide: [
      'La carta a los Reyes Magos de los niños', 'Qué han pedido los peques y quién lo compra', 'Cuántos días faltan para los Reyes', 'Que no compremos dos veces lo mismo los abuelos y nosotros',
      'Lista de juguetes que quiere mi hija', 'La carta a Papá Noel', 'Organizar los Reyes en familia',
    ],
    para: 'Lo que pide cada niño a los Reyes o a Papá Noel y qué familiar se encarga, para no repetir.',
    ajusta: { quien_viene: "'Reyes Magos' o 'Papá Noel'", pedidos: 'lo que piden: [{"nino":"Leo","que":"Patinete","lo_trae":"Abuelos"}]; lo_trae vacío si no lo compra nadie aún' },
    invento: {
      nombre: 'Carta a los Reyes', icono: '👑', resumen: 'Lo que pide cada uno y quién se encarga',
      datos: { quien_viene: 'Reyes Magos', pedidos: [] },
      calculos: {
        fin: "quien_viene == 'Papá Noel' ? '-12-25' : '-01-06'", llega: 'ano(hoy()) + (hoy() > ano(hoy()) + fin ? 1 : 0) + fin', faltan_dias: 'dias_entre(hoy(), llega)',
      },
      cuerpo: { forma: 'emoji', emoji: "{quien_viene == 'Papá Noel' ? '🎅' : '👑'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{faltan_dias == 0 ? '¡Ya han venido!' : faltan_dias == 1 ? '¡Es esta noche!' : 'Faltan ' + faltan_dias + ' días'}", tono: 'luz' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'La carta', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué pide' }, { id: 'nino', etiqueta: 'Quién', obligatorio: true }, { id: 'lo_trae', etiqueta: 'Lo compra', obligatorio: false }], boton: 'A la carta', al_enviar: [{ anade: 'pedidos', fila: { nino: 'nino', que: 'que', lo_trae: 'lo_trae', comprado: 'falso' } }] },
            { tipo: 'lista', de: 'ordena(pedidos, nino)', texto: '{que}', detalle: "Para {nino}{lo_trae == '' ? ', sin nadie' : ', lo compra ' + lo_trae}", marca: 'comprado', quitar: true, tono: "recorta(lo_trae) == '' ? 'amarillo' : 'normal'", vacia: 'La carta está en blanco' },
          ] },
          { titulo: 'Quién compra', piezas: [
            { tipo: 'repite', de: 'pedidos', vacia: 'Primero, escribe la carta', piezas: [{ tipo: 'campo', dato: 'fila.lo_trae', etiqueta: '{que}, para {nino}', pista: 'Abuelos, tía Rosa…' }] },
          ] },
          { titulo: 'Quién viene', piezas: [{ tipo: 'opciones', dato: 'quien_viene', opciones: ['Reyes Magos', 'Papá Noel'] }] },
        ] },
      ],
      como_se_usa: 'Dime «Leo pide un patinete y lo compran los abuelos». Táchalo cuando esté escondido.',
    },
    pruebas: [
      { con: { pedidos: [{ nino: 'Leo', que: 'Patinete' }] }, lee: ['Patinete · Para Leo, sin nadie'], pasos: [{ pon: 'Patinete, para Leo', valor: 'Abuelos' }, { lee: ['lo compra Abuelos'] }, { envia: 'A la carta', valores: { que: 'Puzle', nino: 'Ana', lo_trae: 'Tía' } }, { marca: 'Puzle' }, { lee: ['1. [x] Puzle'] }] },
    ],
  },
  {
    id: 'regalo_en_comun',
    pide: [
      'Regalo entre todos para la jubilación de Carmen', 'Hacemos un bote para comprarle una bici', 'A cuánto tocamos para el regalo', 'Quién ha puesto ya su parte del regalo',
      'Recoger dinero para el detalle de la profe', 'Bote común para el regalo de boda', 'Faltan tres por pagar el regalo',
    ],
    para: 'Un regalo que se paga entre varios: a cuánto toca cada uno, quién ha pagado y quién falta.',
    ajusta: { precio: 'lo que cuesta el regalo', gente: 'quiénes ponen dinero: [{"nombre":"Ana","pagado":true}]' },
    invento: {
      nombre: 'Regalo en común', icono: '🎀', resumen: 'A cuánto tocáis y quién falta por pagar',
      datos: { precio: 50, gente: [] },
      calculos: { parte_de: 'cuenta(gente) > 0 ? techo(precio * 100 / cuenta(gente)) / 100 : 0', han: 'cuenta(gente, pagado)', recogido: 'min(precio, han * parte_de)', deben: 'filtra(gente, no pagado)' },
      acciones: { copiar_mensaje: [{ copia: "Para el regalo tocamos a {euros(parte_de)}. {cuenta(deben) == 0 ? 'Ya está todo, ¡gracias!' : 'Faltan ' + junta(deben.nombre) + '.'}" }, { di: 'Mensaje copiado' }] },
      cuerpo: { forma: 'medidor', valor: 'recogido', max: 'precio', texto: '{euros(recogido)}' },
      pantalla: [
        { tipo: 'fila', piezas: [{ tipo: 'cifra', valor: 'euros(parte_de)', etiqueta: 'Tocáis a', tono: 'luz' }, { tipo: 'cifra', valor: 'cuenta(deben)', etiqueta: 'Faltan por pagar' }] },
        { tipo: 'campo', dato: 'precio', formato: 'numero', etiqueta: 'Precio del regalo' },
        { tipo: 'lista', si: 'cuenta(gente) > 0', de: 'gente', texto: '{nombre}', marca: 'pagado', quitar: true },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Quién pone' }], boton: 'Añadir', al_enviar: [{ anade: 'gente', fila: { nombre: 'nombre', pagado: 'falso' } }] },
        { tipo: 'boton', texto: 'Copiar mensaje para el grupo', haz: 'copiar_mensaje', activo: 'cuenta(gente) > 0' },
      ],
      como_se_usa: 'Dime el precio y quiénes sois, y toca a cada uno cuando pague.',
    },
    pruebas: [
      { con: { precio: 100, gente: ['Ana', 'Luis', 'Eva'] }, lee: ['Tocáis a: 33,34 €', 'Faltan por pagar: 3', 'medidor 0 100 0 0 €'], pasos: [{ marca: 'Ana' }, { lee: ['33,34 €', 'Faltan por pagar: 2'] }, { marca: 'Luis' }, { marca: 'Eva' }, { lee: ['100 €', 'Faltan por pagar: 0'] }, { pulsa: 'Copiar mensaje para el grupo' }, { lee: [{ efecto: 'copia' }] }] },
      { con: { precio: 0 }, lee: ['Tocáis a: 0 €'] },
    ],
  },
  {
    id: 'quien_es_mas_probable',
    pide: [
      'Un juego para romper el hielo en la fiesta', 'Quién es más probable que llegue tarde', 'Preguntas para reírnos entre amigos', 'Juego de votar quién haría cada cosa',
      'Juegos para una cena con amigos', 'Quién de nosotros es más desastre', 'Algo divertido para la despedida de soltera',
    ],
    para: 'Juego de fiesta: sale una situación y se vota quién del grupo es más probable que la haga.',
    ajusta: { gente: 'quiénes juegan: [{"nombre":"Ana"}]' },
    invento: {
      nombre: '¿Quién es más…?', icono: '😂', resumen: 'Votad quién haría cada cosa',
      datos: { gente: [1, 2, 3, 4].map((n) => ({ nombre: `Jugador ${n}`, votos: 0 })), frases: QUIEN_ES_MAS, va: 0 },
      calculos: { pregunta: 'frases[resto(va, cuenta(frases))]', dados: 'suma(gente, votos)', arriba: 'filtra(gente, votos > 0 y votos == max(gente, votos))' },
      acciones: {
        votar: [{ pon: 'gente', fila: 'indice', campo: 'votos', valor: 'votos + 1' }, { suena: 'toque' }],
        siguiente_pregunta: [{ pon: 'va', valor: 'va + 1' }, { si: 'resto(va, cuenta(frases)) == 0', haz: [{ pon: 'frases', valor: 'baraja(frases)' }] }, { di: '¿A quién le pega más {pregunta}?' }],
        empezar_de_cero: [{ cada: 'gente', haz: [{ pon: 'gente', fila: 'indice', campo: 'votos', valor: '0' }] }, { pon: 'frases', valor: 'baraja(frases)' }, { pon: 'va', valor: '0' }],
      },
      cuerpo: { forma: 'montones', de: 'gente', valor: 'votos', etiqueta: '{nombre}', texto: '{votos}' },
      pantalla: [
        { tipo: 'texto', texto: '¿A quién le pega más…', tono: 'suave' },
        { tipo: 'texto', estilo: 'grande', texto: '{pregunta}?', tono: 'luz' },
        { tipo: 'rejilla', de: 'gente', columnas: 2, texto: '{nombre}', toca: 'votar' },
        { tipo: 'boton', texto: 'Siguiente', haz: 'siguiente_pregunta', estilo: 'principal' },
        { tipo: 'texto', si: 'dados > 0', texto: "En cabeza: {junta(arriba.nombre, ' y ')}" },
        { tipo: 'grupo', titulo: 'Quién juega', piezas: [
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ anade: 'gente', fila: { nombre: 'nombre', votos: '0' } }] },
          { tipo: 'lista', de: 'gente', texto: '{nombre}', quitar: true }, { tipo: 'boton', texto: 'Empezar de cero', haz: 'empezar_de_cero', estilo: 'suave' },
        ] },
      ],
      como_se_usa: 'Leed la frase, tocad a quien le pegue más y pasad a la siguiente.',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Luis'] }, lee: ['llegar tarde a su propia boda?'], pasos: [{ toca: 'Luis' }, { toca: 'Luis' }, { toca: 'Ana' }, { lee: ['Ana 1, Luis 2', 'En cabeza: Luis'] }, { pulsa: 'Siguiente' }, { lee: ['quedarse sin batería', { efecto: 'di' }] }, { pulsa: 'Empezar de cero' }, { lee: ['Ana 0, Luis 0', { no: 'En cabeza' }] }] },
    ],
  },
  {
    id: 'comidas_navidad',
    pide: [
      'Organiza las comidas de Navidad', 'Dónde cenamos en Nochebuena y qué lleva cada uno', 'Menú de Nochevieja', 'Qué hago de comer en Navidad y en Reyes',
      'Cuántos somos en cada comida de estas fiestas', 'Planificar las cenas de las fiestas con las dos familias', 'Platos para Año Nuevo',
    ],
    para: 'Las comidas de estas fiestas, de Nochebuena a Reyes: dónde es cada una, cuántos sois y qué platos hay.',
    ajusta: { ver: "'Nochebuena', 'Navidad', 'San Esteban', 'Nochevieja', 'Año Nuevo' o 'Reyes'", platos: 'lo que diga: [{"comida":"Nochebuena","que":"Cordero","quien":"Papá"}]' },
    invento: {
      nombre: 'Comidas de Navidad', icono: '🎄', resumen: 'Dónde, cuántos y qué se come cada día',
      datos: { ver: 'Nochebuena', dias: [['Nochebuena', '-12-24'], ['Navidad', '-12-25'], ['San Esteban', '-12-26'], ['Nochevieja', '-12-31'], ['Año Nuevo', '-01-01'], ['Reyes', '-01-06']].map(([cual, cae]) => ({ cual, cae, donde: '', cuantos: 0 })), platos: [] },
      calculos: { este: 'busca(dias, cual == ver)', fecha_este: "este == nada ? '' : (ano(hoy()) + (contiene(este.cae, '-01-') ? 1 : 0) - (mes(hoy()) == 1 ? 1 : 0)) + este.cae", suyos: 'filtra(platos, comida == ver)' },
      cuerpo: { forma: 'emoji', emoji: '🎄' },
      pantalla: [
        { tipo: 'opciones', dato: 'ver', opciones: 'dias.cual' },
        { tipo: 'texto', estilo: 'grande', texto: "{fecha(fecha_este)}", tono: 'luz' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Platos', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Plato' }, { id: 'quien', etiqueta: 'Lo hace', obligatorio: false }], boton: 'Añadir', al_enviar: [{ anade: 'platos', fila: { comida: 'ver', que: 'que', quien: 'quien', hecho: 'falso' } }] },
            { tipo: 'lista', de: 'suyos', texto: '{que}', derecha: '{quien}', marca: 'hecho', quitar: true, vacia: 'Aún no hay platos' },
          ] },
          { titulo: 'Dónde', piezas: [
            { tipo: 'repite', de: 'filtra(dias, cual == ver)', piezas: [{ tipo: 'campo', dato: 'fila.donde', etiqueta: 'En casa de' }, { tipo: 'contador', dato: 'fila.cuantos', etiqueta: 'Cuántos sois', min: 0, max: 60 }] },
          ] },
          { titulo: 'Todo', piezas: [
            { tipo: 'lista', quitar: false, de: 'dias', texto: "{cual}{donde == '' ? '' : ', ' + donde}", detalle: "{junta(filtra(platos, comida == fuera.cual).que)}", derecha: "{cuantos > 0 ? 'Sois ' + cuantos : ''}" },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «en Nochebuena, cordero, y lo hace papá» y lo pongo en su día.',
    },
    pruebas: [
      { con: { platos: [{ comida: 'Nochebuena', que: 'Cordero', quien: 'Papá' }] }, lee: ['Cordero · Papá', '24 dic'], pasos: [{ pon: '', valor: 'Reyes' }, { lee: ['Aún no hay platos', '6 ene'] }, { envia: 'Añadir', valores: { que: 'Roscón' } }, { pon: 'En casa de', valor: 'los abuelos' }, { pon: 'Cuántos sois', valor: 9 }, { lee: ['Reyes, los abuelos · Roscón · Sois 9', 'Nochebuena · Cordero'] }] },
    ],
  },
  {
    id: 'regalos_boda_recibidos',
    pide: [
      'Apunta los sobres de la boda', 'Qué nos ha regalado cada invitado', 'Cuánto dinero hemos recibido de regalo', 'A quién me falta dar las gracias',
      'Llevamos la cuenta de lo que nos dieron en la boda', 'Regalos de la comunión que hay que agradecer', 'Se ha pagado el banquete con los sobres',
    ],
    para: 'Los regalos y el dinero recibidos en una boda o comunión, y a quién falta darle las gracias. No es para los regalos que haces tú.',
    ajusta: { recibidos: 'los que diga: [{"quien":"Tíos de Soria","euros":200,"que":""}]', banquete: 'lo que costó el banquete' },
    invento: {
      nombre: 'Regalos recibidos', icono: '✉️', resumen: 'Quién os ha dado qué, y a quién agradecer',
      datos: { recibidos: [], banquete: 0 },
      calculos: { total: 'suma(recibidos, euros)', por_agradecer: 'cuenta(recibidos, no gracias)' },
      cuerpo: { forma: 'texto', texto: '{euros(total)}' },
      pantalla: [
        { tipo: 'fila', piezas: [
          { tipo: 'cifra', valor: 'por_agradecer', etiqueta: 'Por agradecer', tono: 'luz' }, { tipo: 'cifra', valor: 'cuenta(recibidos)', etiqueta: 'Regalos' },
          { tipo: 'cifra', si: 'banquete > 0', valor: 'pct(total / banquete * 100, 0)', etiqueta: 'Del banquete' },
        ] },
        { tipo: 'formulario', campos: [{ id: 'quien', etiqueta: 'De quién' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero', inicial: '0', obligatorio: false }, { id: 'que', etiqueta: 'O qué regalo', obligatorio: false }], boton: 'Apuntar', al_enviar: [{ anade: 'recibidos', fila: { quien: 'quien', euros: 'max(0, numero(euros))', que: 'que', gracias: 'falso' } }] },
        { tipo: 'lista', de: 'ordena(recibidos, gracias ? 1 : 0)', texto: '{quien}', detalle: '{que}', derecha: "{euros > 0 ? euros(euros) : ''}", marca: 'gracias', quitar: true, vacia: 'Apunta el primero' },
        { tipo: 'campo', dato: 'banquete', formato: 'numero', etiqueta: 'Lo que costó el banquete' },
      ],
      como_se_usa: 'Dime «los tíos de Soria, 200 euros» y táchalos al darles las gracias.',
    },
    pruebas: [
      { con: { banquete: 1000, recibidos: [{ quien: 'Tíos', euros: 200 }, { quien: 'Marta', que: 'Vajilla' }] }, lee: ['200 €', 'Por agradecer: 2', 'Del banquete: 20 %', 'Marta · Vajilla'], pasos: [{ marca: 'Tíos' }, { envia: 'Apuntar', valores: { quien: 'Jefe', euros: 50 } }, { lee: ['250 €', 'Por agradecer: 2', 'Regalos: 3', 'Del banquete: 25 %'] }] },
      { lee: ['0 €', { no: 'Del banquete' }] },
    ],
  },
  {
    id: 'horario_celebracion',
    pide: [
      'El horario del día de la boda', 'Minuto a minuto de la comunión', 'La ceremonia es a las doce, ¿a qué hora se come?', 'Organiza la tarde del cumpleaños infantil por horas',
      'A qué hora sacamos la tarta', 'Guion del día para el fotógrafo y el DJ', 'Cuándo empieza el baile si nos casamos a las seis',
    ],
    para: 'El horario de una boda, comunión o cumpleaños infantil, con la hora de cada momento según cuándo empieza y lo que dura.',
    ajusta: { tipo: "'Boda', 'Comunión' o 'Cumple infantil'", empieza: 'hora a la que llega la gente, HH:MM' },
    invento: {
      nombre: 'Horario del día', icono: '🕰️', resumen: 'A qué hora es cada cosa',
      datos: { tipo: 'Boda', empieza: '12:00', pasos: HORARIOS },
      calculos: { clase: 'tipo', plan: 'ordena(filtra(pasos, fila.tipo == clase), orden)', acaba: 'suma_minutos(empieza, suma(plan, minutos))' },
      acciones: {
        adelantar: [{ si: 'indice > 0', haz: [{ pon: 'pasos', fila: 'fila', campo: 'orden', valor: '(plan[indice - 1].orden + (indice > 1 ? plan[indice - 2].orden : plan[0].orden - 2)) / 2' }, { suena: 'toque' }] }],
        copiar_horario: [{ copia: "{junta(mapa(plan, suma_minutos(empieza, suma(primeros(plan, indice), minutos)) + ' ' + que), '; ')}" }, { di: 'Horario copiado' }],
      },
      cuerpo: { forma: 'emoji', emoji: "{tipo == 'Boda' ? '💒' : tipo == 'Comunión' ? '⛪' : '🎈'}" },
      pantalla: [
        { tipo: 'opciones', dato: 'tipo', opciones: ['Boda', 'Comunión', 'Cumple infantil'] },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Horario', piezas: [
            { tipo: 'campo', dato: 'empieza', formato: 'hora', etiqueta: 'Empieza a las' },
            { tipo: 'lista', si: "empieza != ''", quitar: false, de: 'plan', texto: '{que}', derecha: '{suma_minutos(empieza, suma(primeros(plan, indice), minutos))}' },
            { tipo: 'texto', si: "empieza != ''", texto: 'Acaba a las {acaba}', tono: 'luz' },
            { tipo: 'boton', texto: 'Copiar para enviarlo', haz: 'copiar_horario', activo: "empieza != '' y cuenta(plan) > 0" },
          ] },
          { titulo: 'Duración', piezas: [{ tipo: 'repite', de: 'plan', piezas: [{ tipo: 'contador', dato: 'fila.minutos', etiqueta: '{que}, min', min: 0, max: 600, paso: 5 }] }] },
          { titulo: 'Orden', piezas: [
            { tipo: 'texto', estilo: 'nota', texto: 'Toca un momento para adelantarlo un puesto.' },
            { tipo: 'lista', de: 'plan', texto: '{que}', toca: 'adelantar', quitar: true },
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otro momento' }, { id: 'minutos', etiqueta: 'Minutos', tipo: 'numero', inicial: '15' }], boton: 'Añadir', al_enviar: [{ anade: 'pasos', fila: { tipo: 'clase', orden: 'max(pasos, orden) + 1', que: 'que', minutos: 'max(0, minutos)' } }] },
          ] },
        ] },
      ],
      como_se_usa: 'Dime a qué hora empieza y te digo cuándo toca cada cosa.',
    },
    pruebas: [
      // 17:00 + 15 + 45 + 30 = 18:30 la tarta; en total 170 minutos, 19:50
      { con: { tipo: 'Cumple infantil', empieza: '17:00' }, lee: ['Tarta y velas · 18:30', 'Acaba a las 19:50', { no: 'Ceremonia' }], pasos: [{ pon: 'Juegos, min', valor: 30 }, { lee: ['Tarta y velas · 18:15', 'Acaba a las 19:35'] }, { envia: 'Añadir', valores: { que: 'Payaso', minutos: 40 } }, { lee: ['Payaso · 19:35', 'Acaba a las 20:15'] }, { toca: 'Payaso', cual: 0 }, { lee: ['Payaso · 19:05'] }, { toca: 'Payaso' }, { lee: ['Payaso · 18:50', 'Piñata · 19:30'] }] },
      { con: { empieza: '18:00' }, lee: ['Banquete · 21:15', 'Primer baile · 00:05'] },
    ],
  },
  {
    id: 'loteria_navidad',
    pide: [
      'Apunta los décimos de Navidad que llevo', 'Con quién comparto cada número de la lotería', 'Cuánto me toca si sale mi número', 'Participaciones de lotería de la peña y del trabajo',
      'Llevo 5 euros en el número de mi cuñado', 'Cuánto me he gastado en lotería', 'Lotería del Gordo y del Niño',
    ],
    para: 'Los décimos y participaciones de lotería: qué juegas en cada número, con quién, y lo que te toca si sale premiado. No mira los resultados.',
    ajusta: { decimos: 'los que lleve: [{"cifras":"05490","con":"Trabajo","juego":20}]; juego son los euros que juega él' },
    invento: {
      nombre: 'Mi lotería', icono: '🍀', resumen: 'Tus números, con quién van y lo que te toca',
      datos: { decimos: [], premios: [] },
      calculos: {
        jugado: 'suma(decimos, juego)',
        // de lo que pasa de 40.000 € por décimo, Hacienda se queda el 20 %
        me_toca: 'suma(decimos, suma(filtra(premios, premiado == fuera.cifras), por_decimo - max(0, por_decimo - 40000) * 0.2) * juego / 20)',
      },
      acciones: { comprobar_premio: [{ si: 'alguna(decimos, cifras == premios[-1].premiado)', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Te ha tocado! Son {euros(me_toca)}' }], sino: [{ di: 'Ese no lo llevas' }] }] },
      cuerpo: { forma: 'emoji', emoji: '🍀' },
      pantalla: [
        { tipo: 'fila', piezas: [{ tipo: 'cifra', valor: 'euros(jugado)', etiqueta: 'Juegas' }, { tipo: 'cifra', valor: 'euros(me_toca)', etiqueta: 'Te ha tocado', tono: 'luz' }] },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Mis números', piezas: [
            { tipo: 'formulario', campos: [{ id: 'cifras', etiqueta: 'Número' }, { id: 'juego', etiqueta: 'Euros', tipo: 'numero', inicial: '20' }, { id: 'con', etiqueta: 'Con quién', obligatorio: false }], boton: 'Apuntar', en: 'decimos' },
            { tipo: 'lista', de: 'decimos', texto: '{cifras}', detalle: '{con}', derecha: '{euros(juego)}', tono: "contiene(premios.premiado, cifras) ? 'verde' : 'normal'", quitar: true, vacia: 'Apunta tu primer número' },
          ] },
          { titulo: 'Premios', piezas: [
            { tipo: 'formulario', campos: [{ id: 'premiado', etiqueta: 'Número premiado' }, { id: 'por_decimo', etiqueta: 'Euros al décimo', tipo: 'numero' }], boton: '¿Me ha tocado?', en: 'premios', al_enviar: 'comprobar_premio' },
            { tipo: 'lista', de: 'premios', texto: '{premiado}', derecha: '{euros(por_decimo)}', quitar: true, vacia: 'Pon aquí los números que salgan' },
            { tipo: 'texto', estilo: 'nota', texto: 'Ya descuenta el impuesto: el 20 % de lo que pase de 40.000 € por décimo.' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «llevo cinco euros en el 05490 con los del trabajo».',
    },
    pruebas: [
      // el Gordo: 400.000 al décimo − 20 % de 360.000 = 328.000; con 5 € de 20, 82.000
      { con: { decimos: [{ cifras: '05490', con: 'Trabajo', juego: 5 }, { cifras: '72480', con: 'Mamá', juego: 20 }] }, lee: ['Juegas: 25 €', 'Te ha tocado: 0 €', '05490 · Trabajo · 5 €'], pasos: [{ envia: '¿Me ha tocado?', valores: { premiado: '05490', por_decimo: 400000 } }, { lee: ['Te ha tocado: 82.000 €', { efecto: 'celebra' }] }, { envia: '¿Me ha tocado?', valores: { premiado: '72480', por_decimo: 100 } }, { lee: ['Te ha tocado: 82.100 €'] }, { envia: '¿Me ha tocado?', valores: { premiado: '00001', por_decimo: 100 } }, { lee: ['Te ha tocado: 82.100 €', { efecto: 'di' }] }] },
    ],
  },
];
