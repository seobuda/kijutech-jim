// Deporte: marcadores con sus reglas, torneos y entrenos. Cómo se escribe una: docs/inventos/almacen.md
export const titulo = 'Deporte';
export const icono = '🏅';

// ---------- piezas que se repiten ----------
const suma = (dato, n = 1) => ({ pon: dato, valor: `${dato} + ${n}` });
const cero = (...ds) => ds.map((d) => ({ vacia: d }));
const boton = (texto, haz, mas = {}) => ({ tipo: 'boton', texto, haz, ...mas });
const fila = (...piezas) => ({ tipo: 'fila', piezas });
const nota = (texto, mas = {}) => ({ tipo: 'texto', estilo: 'nota', texto, ...mas });
const grande = (texto, mas = {}) => ({ tipo: 'texto', estilo: 'grande', texto, ...mas });
const contador = (dato, etiqueta, min, max, paso = 1, mas = {}) => ({ tipo: 'contador', dato, etiqueta, min, max, paso, ...mas });
const nombres = (a, b) => fila({ tipo: 'campo', dato: 'uno', etiqueta: a }, { tipo: 'campo', dato: 'dos', etiqueta: b });
/** Guardar cómo estaba todo antes de cada punto, para poder deshacerlo. */
const guarda = (campos) => [{ anade: 'historia', fila: Object.fromEntries(campos.map((c) => [`h_${c}`, c])) }, { si: 'cuenta(historia) > 25', haz: [{ quita: 'historia', fila: '0' }] }];
const deshaz = (campos) => [{ si: 'cuenta(historia) > 0', haz: [...campos.map((c) => ({ pon: c, valor: `historia[-1].h_${c}` })), { quita: 'historia', fila: '-1' }] }];
const GANA = "gana == 1 ? uno : gana == 2 ? dos : ''";

// ---------- pádel y tenis ----------
const RAQUETA = ['pa', 'pb', 'ja', 'jb', 'sa', 'sb', 'saca', 'parciales'];
/** Puntos, juegos y sets con todas las reglas: ventaja o punto de oro, desempate a 7 y súper desempate a 10. */
const raqueta = ({ nombre, icono, resumen, uno, dos, sets, oro, etiquetas, como_se_usa }) => ({
  nombre, icono, resumen,
  datos: { uno, dos, pa: 0, pb: 0, ja: 0, jb: 0, sa: 0, sb: 0, saca: 1, parciales: [], sets_para_ganar: sets, punto_de_oro: oro, super_desempate: false, historia: [] },
  calculos: {
    gana: 'sa >= sets_para_ganar ? 1 : sb >= sets_para_ganar ? 2 : 0',
    ganador: GANA,
    super_ahora: 'super_desempate y sa == sets_para_ganar - 1 y sb == sets_para_ganar - 1',
    desempate: 'super_ahora o (ja == 6 y jb == 6)',
    iguales: 'no desempate y pa >= 3 y pa == pb',
    juego_hecho: 'desempate ? max(pa, pb) >= (super_ahora ? 10 : 7) y abs(pa - pb) >= 2 : max(pa, pb) >= 4 y (abs(pa - pb) >= 2 o punto_de_oro)',
    tanto_a: "desempate ? pa : pa > 3 ? (pa > pb ? 'V' : 40) : [0, 15, 30, 40][pa]",
    tanto_b: "desempate ? pb : pb > 3 ? (pb > pa ? 'V' : 40) : [0, 15, 30, 40][pb]",
    al_saque: 'desempate y resto(suelo((pa + pb + 1) / 2), 2) == 1 ? 3 - saca : saca',
    aviso: "gana > 0 ? '' : super_ahora ? 'Súper desempate a 10' : desempate ? 'Desempate a 7' : iguales y punto_de_oro ? '¡Punto de oro!' : iguales ? 'Iguales' : max(pa, pb) > 3 ? 'Ventaja ' + (pa > pb ? uno : dos) : pa + pb == 0 y resto(ja + jb, 2) == 1 ? 'Cambio de lado' : ''",
  },
  acciones: {
    punto_primero: [{ si: 'gana == 0', haz: [...guarda(RAQUETA), suma('pa'), { haz: 'mira_juego' }] }],
    punto_segundo: [{ si: 'gana == 0', haz: [...guarda(RAQUETA), suma('pb'), { haz: 'mira_juego' }] }],
    mira_juego: [{ si: 'juego_hecho', haz: [{ si: 'desempate', haz: 'cierra_desempate', sino: 'cierra_juego' }] }],
    cierra_juego: [
      { si: 'pa > pb', haz: [suma('ja')], sino: [suma('jb')] }, ...cero('pa', 'pb'), { pon: 'saca', valor: '3 - saca' },
      { si: 'max(ja, jb) >= 6 y abs(ja - jb) >= 2', haz: [{ anade: 'parciales', fila: { a: 'ja', b: 'jb' } }, { haz: 'cierra_set' }], sino: [{ suena: 'bien' }] },
    ],
    cierra_desempate: [
      { anade: 'parciales', fila: { a: 'super_ahora ? pa : pa > pb ? 7 : 6', b: 'super_ahora ? pb : pb > pa ? 7 : 6' } },
      ...cero('pa', 'pb'), { pon: 'saca', valor: '3 - saca' }, { haz: 'cierra_set' },
    ],
    cierra_set: [
      { si: 'parciales[-1].a > parciales[-1].b', haz: [suma('sa')], sino: [suma('sb')] }, ...cero('ja', 'jb'),
      { si: 'gana > 0', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Partido para {ganador}!' }], sino: [{ suena: 'campana' }, { di: 'Set para {parciales[-1].a > parciales[-1].b ? uno : dos}' }] },
    ],
    deshacer: deshaz(RAQUETA),
    nuevo_partido: [...cero('pa', 'pb', 'ja', 'jb', 'sa', 'sb', 'parciales', 'historia'), { pon: 'saca', valor: '1' }],
    cambiar_saque: [{ pon: 'saca', valor: '3 - saca' }],
  },
  cuerpo: { forma: 'texto', texto: "{gana > 0 ? sa + '-' + sb : tanto_a + '-' + tanto_b}" },
  pantalla: [
    grande('¡Gana {ganador}!', { tono: 'luz', si: 'gana > 0' }),
    { tipo: 'texto', texto: '{aviso}', tono: 'luz', si: "aviso != ''" },
    { tipo: 'tabla', de: '[1, 2]', columnas: [{ titulo: 'Saca 🎾', texto: "{(fila == 1 ? uno : dos) + (gana == 0 y al_saque == fila ? ' 🎾' : '')}" }, { titulo: 'Anteriores', texto: "{cuenta(parciales) > 0 ? junta(fila == 1 ? parciales.a : parciales.b, '  ') : '·'}" }, { titulo: 'Sets', texto: '{fila == 1 ? sa : sb}' }, { titulo: 'Juegos', texto: '{fila == 1 ? ja : jb}' }] },
    { ...fila(boton('Punto {uno}', 'punto_primero', { estilo: 'grande', tono: 'verde' }), boton('Punto {dos}', 'punto_segundo', { estilo: 'grande', tono: 'azul' })), si: 'gana == 0' },
    boton('Otro partido', 'nuevo_partido', { estilo: 'principal', si: 'gana > 0' }),
    fila(boton('Deshacer punto', 'deshacer', { activo: 'cuenta(historia) > 0' }), boton('Cambiar saque', 'cambiar_saque', { si: 'gana == 0 y pa + pb == 0' })),
    { tipo: 'grupo', titulo: 'El partido', piezas: [
      nombres(...etiquetas),
      { tipo: 'opciones', dato: 'sets_para_ganar', etiqueta: 'Se juega', opciones: [{ texto: '1 set', valor: 1 }, { texto: 'Mejor de 3', valor: 2 }, { texto: 'Mejor de 5', valor: 3 }] },
      { tipo: 'interruptor', dato: 'punto_de_oro', etiqueta: 'Punto de oro (sin ventajas)' },
      { tipo: 'interruptor', dato: 'super_desempate', etiqueta: 'Último set a un súper desempate' },
      boton('Empezar de cero', 'nuevo_partido', { estilo: 'suave' }),
    ] },
  ],
  como_se_usa,
});
const veces = (n, paso) => Array.from({ length: n }, () => paso);
const [A, B] = [{ accion: 'punto_primero' }, { accion: 'punto_segundo' }];
const juegos = (letras) => [...letras].flatMap((x) => veces(4, x === 'a' ? A : B));

// ---------- ping-pong y voleibol ----------
const PUNTOS = ['pa', 'pb', 'sa', 'sb', 'saca', 'parciales'];
/** Sets a tantos puntos con dos de diferencia. `saque`: quién saca ahora (1 o 2). `corto`: puntos del último set. */
const aSets = ({ nombre, icono, resumen, uno, dos, meta, corto, sets, saque, alPunto = [], alSet = [], etiquetas, extra = [], datos = {}, acciones = {}, aviso = "''", reinicia = [], como_se_usa, ajustes = [], opcionesSets }) => ({
  nombre, icono, resumen,
  datos: { uno, dos, pa: 0, pb: 0, sa: 0, sb: 0, saca: 1, parciales: [], puntos_por_set: meta, ...(corto && { puntos_ultimo_set: corto }), sets_para_ganar: sets, ...datos, historia: [] },
  calculos: {
    gana: 'sa >= sets_para_ganar ? 1 : sb >= sets_para_ganar ? 2 : 0',
    ganador: GANA,
    a_cuanto: corto ? 'sets_para_ganar > 1 y sa + sb == 2 * sets_para_ganar - 2 ? puntos_ultimo_set : puntos_por_set' : 'puntos_por_set',
    set_hecho: 'max(pa, pb) >= a_cuanto y abs(pa - pb) >= 2',
    al_saque: saque,
    bola: 'gana > 0 o max(pa, pb) < a_cuanto - 1 o pa == pb ? 0 : pa > pb ? 1 : 2',
    aviso: `gana > 0 ? '' : bola == 1 ? ((sa == sets_para_ganar - 1 ? 'Punto de partido para ' : 'Punto de set para ') + uno) : bola == 2 ? ((sb == sets_para_ganar - 1 ? 'Punto de partido para ' : 'Punto de set para ') + dos) : pa == pb y pa >= a_cuanto - 1 ? 'Iguales: hay que ganar de dos' : ${aviso}`,
  },
  acciones: {
    punto_primero: [{ si: 'gana == 0', haz: [...guarda(PUNTOS), suma('pa'), ...alPunto.map((x) => x(1)), { haz: 'mira_set' }] }],
    punto_segundo: [{ si: 'gana == 0', haz: [...guarda(PUNTOS), suma('pb'), ...alPunto.map((x) => x(2)), { haz: 'mira_set' }] }],
    mira_set: [{ si: 'set_hecho', haz: [
      { anade: 'parciales', fila: { a: 'pa', b: 'pb' } }, { si: 'pa > pb', haz: [suma('sa')], sino: [suma('sb')] },
      ...alSet,
      { si: 'gana > 0', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Gana {ganador}!' }], sino: [{ suena: 'campana' }, { di: 'Set para {pa > pb ? uno : dos}' }] },
      ...cero('pa', 'pb'),
    ] }],
    deshacer: deshaz(PUNTOS),
    nuevo_partido: [...cero('pa', 'pb', 'sa', 'sb', 'parciales', 'historia'), { pon: 'saca', valor: '1' }, ...reinicia],
    ...acciones,
  },
  cuerpo: { forma: 'texto', texto: "{gana > 0 ? sa + '-' + sb : pa + '-' + pb}" },
  pantalla: [
    grande('¡Gana {ganador}!', { tono: 'luz', si: 'gana > 0' }),
    { tipo: 'texto', texto: '{aviso}', tono: 'luz', si: "aviso != ''" },
    { tipo: 'tabla', de: '[1, 2]', columnas: [{ titulo: 'Saca {ico}'.replace('{ico}', icono), texto: `{(fila == 1 ? uno : dos) + (gana == 0 y al_saque == fila ? ' ${icono}' : '')}` }, { titulo: 'Anteriores', texto: "{cuenta(parciales) > 0 ? junta(fila == 1 ? parciales.a : parciales.b, '  ') : '·'}" }, { titulo: 'Sets', texto: '{fila == 1 ? sa : sb}' }] },
    { ...fila(boton('Punto {uno}', 'punto_primero', { estilo: 'grande', tono: 'verde' }), boton('Punto {dos}', 'punto_segundo', { estilo: 'grande', tono: 'azul' })), si: 'gana == 0' },
    boton('Otro partido', 'nuevo_partido', { estilo: 'principal', si: 'gana > 0' }),
    ...extra,
    fila(boton('Deshacer punto', 'deshacer', { activo: 'cuenta(historia) > 0' }), boton('Cambiar saque', [{ pon: 'saca', valor: '3 - saca' }], { si: 'pa + pb + sa + sb == 0' })),
    { tipo: 'grupo', titulo: 'El partido', piezas: [
      nombres(...etiquetas),
      { tipo: 'opciones', dato: 'sets_para_ganar', etiqueta: 'Se juega', opciones: opcionesSets },
      ...ajustes,
      boton('Empezar de cero', 'nuevo_partido', { estilo: 'suave' }),
    ] },
  ],
  como_se_usa,
});

// ---------- dardos: con qué cerrar cada número (acabando en doble), con los menos dardos posibles ----------
const CIERRES = (() => {
  const tiros = [...[20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1].flatMap((n, i) => [[n, `${n}`, i], [n * 3, `triple ${n}`, 4 + i * 2]]), [25, '25', 30], [50, 'diana', 40]];
  // los dobles, del más buscado al menos
  const dobles = [...[20, 16, 18, 12, 10, 8, 14, 4, 6, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1].map((n, i) => [n * 2, `doble ${n}`, i * 2]), [50, 'diana', 38]];
  return Array.from({ length: 171 }, (_, falta) => {
    for (const antes of [[[]], tiros.map((t) => [t]), tiros.flatMap((t, i) => tiros.slice(i).map((u) => [t, u]))]) {
      let mejor = null;
      for (const a of antes) for (const d of dobles) if (a.reduce((x, t) => x + t[0], d[0]) === falta) {
        const coste = a.reduce((x, t) => x + t[2], d[2]);
        if (!mejor || coste < mejor.coste) mejor = { coste, texto: [...a].sort((x, y) => y[0] - x[0]).concat([d]).map((t) => t[1]).join(', ') };
      }
      if (mejor) return mejor.texto;
    }
    return '';
  });
})();

// ---------- de cero a 5 km: segundos de cada tramo; empieza y acaba andando, y se va alternando ----------
const SESIONES_5K = (() => {
  const s = (t) => [300, ...t.split(' ').map((x) => Number(x) * 60), 300];
  const igual3 = (t) => [s(t), s(t), s(t)];
  const rep = (n, corre, anda) => Array(n).fill(corre).join(` ${anda} `);
  return [
    ...igual3(rep(8, 1, 1.5)), ...igual3(rep(6, 1.5, 2)), ...igual3('1.5 1.5 3 3 1.5 1.5 3'), ...igual3('3 1.5 5 2.5 3 1.5 5'),
    s('5 3 5 3 5'), s('8 5 8'), s('20'), s('5 3 8 3 5'), s('10 3 10'), s('25'), ...igual3('25'), ...igual3('28'), ...igual3('30'),
  ];
})();

export default [
  {
    id: 'marcador_padel',
    pide: ['Lleva el marcador del partido de pádel', 'Vamos a jugar al pádel, apunta los puntos', 'Marcador de pádel con punto de oro', 'Somos Ana y Luis contra Marta y Pedro al pádel', 'Cuenta quince, treinta, cuarenta y los sets de pádel', 'Partido de pádel al mejor de tres sets', 'Un tanteador para la pista de pádel'],
    para: 'Marcador de un partido de pádel entre dos parejas: puntos, juegos, sets, saque, punto de oro y desempates. Para varios partidos con parejas que cambian, el americano de pádel.',
    ajusta: { uno: 'la primera pareja: «Ana y Luis»', dos: 'la segunda pareja', sets_para_ganar: 'sets para ganar: 1, 2 (mejor de 3) o 3', punto_de_oro: 'true con punto de oro, false con ventajas', super_desempate: 'true si el último set es un súper desempate a 10' },
    invento: raqueta({ nombre: 'Marcador de pádel', icono: '🎾', resumen: 'Puntos, juegos y sets de un partido de pádel', uno: 'Pareja 1', dos: 'Pareja 2', sets: 2, oro: true, etiquetas: ['Una pareja', 'La otra'], como_se_usa: 'Toca quién ha ganado el punto y yo llevo los juegos, los sets y el saque.' }),
    pruebas: [
      { con: { uno: 'Ana y Luis', dos: 'Marta y Pedro' }, lee: ['0-0', 'Punto Ana y Luis', 'Punto Marta y Pedro', 'Ana y Luis 🎾'],
        pasos: [A, { lee: ['15-0'] }, A, A, B, B, { lee: ['40-30', { no: '¡Punto de oro' }] }, B, { lee: ['40-40', '¡Punto de oro!'] }, B, { lee: ['0-0', 'Pareja 2 🎾|Marta y Pedro 🎾 | · | 0 | 1', 'Ana y Luis | · | 0 | 0', 'Cambio de lado'] }, { pulsa: 'Deshacer punto' }, { lee: ['40-40', 'Marta y Pedro | · | 0 | 0'] }] },
      // 6-0 y 6-0
      { con: { uno: 'Rojos', dos: 'Azules' }, pasos: [...juegos('aaaaaa'), { lee: ['Rojos 🎾 | 6 | 1 | 0', 'Azules | 0 | 0 | 0'] }, ...juegos('aaaaaa'), { lee: ['¡Gana Rojos!', '2-0', { efecto: 'celebra' }, { efecto: 'di' }] }, A, { lee: ['2-0'] }, { pulsa: 'Otro partido' }, { lee: ['0-0', { no: 'Gana' }] }] },
      // 5-5, 6-6 y desempate; luego súper desempate
      { con: { super_desempate: true, uno: 'Rojos', dos: 'Azules' }, pasos: [...juegos('ababababab'), ...juegos('a'), { lee: ['Rojos | · | 0 | 6', 'Azules 🎾 | · | 0 | 5'] }, ...juegos('b'), { lee: ['Desempate a 7', 'Rojos 🎾 | · | 0 | 6'] }, A, { lee: ['Azules 🎾', '1-0'] }, B, { lee: ['Azules 🎾', '1-1'] }, A, { lee: ['Rojos 🎾'] }, ...veces(4, A), { lee: ['6-1'] }, ...veces(5, B), { lee: ['6-6'] }, A, { lee: ['7-6'] }, A, { lee: ['Rojos | 7 | 1 | 0', 'Azules 🎾 | 6 | 0 | 0'] },
        ...juegos('bbbbbb'), { lee: ['Súper desempate a 10'] }, ...veces(9, B), ...veces(8, A), { lee: ['8-9'] }, B, { lee: ['¡Gana Azules!', '1-2', 'Azules | 6 6 10 | 2 | 0|Azules | 6 6 10 | 2'] }] },
    ],
  },
  {
    id: 'marcador_tenis',
    pide: ['Marcador de tenis', 'Lleva la cuenta del partido de tenis contra Carlos', 'Juego un partido de tenis con ventajas y tie-break', 'Apunta los juegos y sets de tenis', 'Tenis al mejor de cinco sets', 'Quién saca y cómo vamos en el tenis', 'Haz de juez de silla'],
    para: 'Marcador de un partido de tenis, individual o dobles, con ventajas, desempate y saque. Para pádel, el de pádel.',
    ajusta: { uno: 'el primer jugador (o «Yo»)', dos: 'el rival', sets_para_ganar: 'sets para ganar: 1, 2 (mejor de 3) o 3 (mejor de 5)', punto_de_oro: 'true si se juega sin ventajas', super_desempate: 'true si el último set es un súper desempate a 10' },
    invento: raqueta({ nombre: 'Marcador de tenis', icono: '🎾', resumen: 'Puntos, juegos y sets de un partido de tenis', uno: 'Jugador 1', dos: 'Jugador 2', sets: 2, oro: false, etiquetas: ['Un jugador', 'El otro'], como_se_usa: 'Toca quién gana cada punto. Yo canto los sets y llevo el saque y las ventajas.' }),
    pruebas: [
      { con: { uno: 'Yo', dos: 'Carlos' }, lee: ['Yo 🎾', 'Carlos'],
        pasos: [A, A, A, B, B, B, { lee: ['40-40', 'Iguales'] }, A, { lee: ['V-40', 'Ventaja Yo'] }, B, { lee: ['40-40'] }, B, { lee: ['40-V', 'Ventaja Carlos'] }, B, { lee: ['Carlos 🎾 | · | 0 | 1'] }, { pulsa: 'Cambiar saque' }, { lee: ['Yo 🎾'] }] },
      // 7-5 y gana a un set
      { con: { sets_para_ganar: 1, uno: 'Yo', dos: 'Carlos' }, pasos: [...juegos('ababababab'), ...juegos('a'), { lee: [{ no: 'Gana' }] }, ...juegos('a'), { lee: ['¡Gana Yo!', 'Yo | 7 | 1', 'Carlos | 5 | 0'] }, { pulsa: 'Deshacer punto' }, { lee: ['40-0', { no: 'Gana' }] }] },
      { con: { sets_para_ganar: 3 }, pasos: [...juegos('aaaaaaaaaaaa'), { lee: ['Jugador 1 🎾 | 6 6 | 2 | 0', { no: 'Gana' }] }] },
    ],
  },
  {
    id: 'marcador_ping_pong',
    pide: ['Marcador de ping-pong', 'Partida de tenis de mesa a once puntos', 'Echamos un ping pong, tú cuentas', 'Pimpón al mejor de cinco', 'Lleva los puntos y el saque del ping pong entre Ana y Luis', 'Ping-pong a 21', 'Contador de puntos para la mesa de ping pong'],
    para: 'Marcador de ping-pong o tenis de mesa: sets a 11 o a 21 con dos de diferencia y avisa de quién saca.',
    ajusta: { uno: 'un jugador', dos: 'el otro', puntos_por_set: 'puntos de cada set: 11 o 21', sets_para_ganar: 'sets para ganar: 1, 2 (mejor de 3), 3 (mejor de 5) o 4' },
    invento: aSets({ nombre: 'Marcador de ping-pong', icono: '🏓', resumen: 'Sets, puntos y saque de un partido de ping-pong', uno: 'Jugador 1', dos: 'Jugador 2', meta: 11, sets: 3, etiquetas: ['Un jugador', 'El otro'],
      // cada dos puntos (cada cinco si es a 21) y, desde el 10-10, a cada punto; cada set empieza sacando el otro
      saque: '1 + resto(saca - 1 + sa + sb + (min(pa, pb) >= puntos_por_set - 1 ? pa + pb : suelo((pa + pb) / (puntos_por_set >= 21 ? 5 : 2))), 2)',
      opcionesSets: [{ texto: '1 set', valor: 1 }, { texto: 'De 3', valor: 2 }, { texto: 'De 5', valor: 3 }, { texto: 'De 7', valor: 4 }],
      ajustes: [{ tipo: 'opciones', dato: 'puntos_por_set', etiqueta: 'Puntos por set', opciones: [11, 21] }],
      como_se_usa: 'Toca quién gana el punto. El saque cambia solo cada dos puntos.' }),
    pruebas: [
      { con: { uno: 'Ana', dos: 'Luis' }, lee: ['Ana 🏓', 'Luis'], pasos: [A, { lee: ['1-0', 'Ana 🏓'] }, A, { lee: ['Luis 🏓'] }, ...veces(8, A), { lee: ['10-0', 'Punto de set para Ana'] }, ...veces(10, B), { lee: ['10-10', 'Iguales: hay que ganar de dos', 'Ana 🏓'] }, A, { lee: ['11-10', 'Luis 🏓'] }, A, { lee: ['0-0', 'Ana | 12 | 1', 'Luis 🏓 | 10 | 0'] }, { pulsa: 'Deshacer punto' }, { lee: ['11-10'] }] },
      { con: { sets_para_ganar: 1, puntos_por_set: 21, dos: 'Eva' }, pasos: [...veces(20, B), { lee: ['0-20', 'Punto de partido para Eva'] }, B, { lee: ['¡Gana Eva!', { efecto: 'celebra' }] }, { pulsa: 'Otro partido' }, { lee: ['0-0'] }] },
    ],
  },
  {
    id: 'marcador_voleibol',
    pide: ['Marcador de voleibol', 'Vamos a jugar al vóley, lleva los puntos', 'Partido de vóley playa a 21', 'Sets de voleibol a veinticinco con el quinto a quince', 'Quién saca y cuándo hay que rotar en voleibol', 'Tanteador para el partido de volei del cole', 'Cuenta los tiempos muertos del voley'],
    para: 'Marcador de voleibol o vóley playa: sets a 25 (o 21) con dos de diferencia, último set corto, saque, rotación y tiempos muertos.',
    ajusta: { uno: 'un equipo', dos: 'el otro', puntos_por_set: 'puntos de cada set: 25, o 21 en vóley playa', puntos_ultimo_set: 'puntos del último set: 15', sets_para_ganar: 'sets para ganar: 1, 2 o 3 (mejor de 5)' },
    invento: aSets({ nombre: 'Marcador de voleibol', icono: '🏐', resumen: 'Sets, saque, rotación y tiempos muertos', uno: 'Local', dos: 'Visitante', meta: 25, corto: 15, sets: 3, etiquetas: ['Un equipo', 'El otro'],
      saque: 'saca', datos: { rota: 0, tiempos_a: 0, tiempos_b: 0 },
      alPunto: [(n) => ({ si: `saca != ${n}`, haz: [{ pon: 'saca', valor: `${n}` }, { pon: 'rota', valor: `${n}` }], sino: [{ vacia: 'rota' }] })],
      alSet: cero('rota', 'tiempos_a', 'tiempos_b'), reinicia: cero('rota', 'tiempos_a', 'tiempos_b'),
      aviso: "rota > 0 ? 'Rota ' + (rota == 1 ? uno : dos) : ''",
      extra: [fila(contador('tiempos_a', 'Tiempos {uno}', 0, 2), contador('tiempos_b', 'Tiempos {dos}', 0, 2))],
      opcionesSets: [{ texto: '1 set', valor: 1 }, { texto: 'Mejor de 3', valor: 2 }, { texto: 'Mejor de 5', valor: 3 }],
      ajustes: [{ tipo: 'opciones', dato: 'puntos_por_set', etiqueta: 'Puntos por set', opciones: [{ texto: '25', valor: 25 }, { texto: '21 (playa)', valor: 21 }, { texto: '15', valor: 15 }] }, contador('puntos_ultimo_set', 'Puntos del último set', 5, 25)],
      como_se_usa: 'Toca el equipo que gana el punto y te digo quién saca y quién rota.' }),
    pruebas: [
      { con: { uno: 'Leones', dos: 'Osos' }, lee: ['Leones 🏐', 'Osos'], pasos: [A, { lee: [{ no: 'Rota' }] }, B, { lee: ['1-1', 'Rota Osos', 'Osos 🏐'] }, ...veces(23, B), { lee: ['1-24', 'Punto de set para Osos'] }, B, { lee: ['0-0', 'Osos 🏐 | 25 | 1'] }] },
      { con: { uno: 'Leones', dos: 'Osos', sets_para_ganar: 2, puntos_por_set: 21 }, pasos: [...veces(21, A), ...veces(21, B), { lee: ['0-0'] }, ...veces(14, A), { lee: ['14-0', 'Punto de partido para Leones'] }, A, { lee: ['¡Gana Leones!', '21 0 15|21  0  15', '2-1'] }] },
    ],
  },
  {
    id: 'marcador_baloncesto',
    pide: ['Marcador de baloncesto', 'Partido de basket con canastas de uno, dos y tres', 'Lleva los puntos y las faltas del partido de baloncesto', 'Cuatro cuartos de diez minutos de básquet', 'Apunta las canastas del partido de mi hija', 'Pachanga de baloncesto entre Rojos y Azules', 'Reloj y tanteo para la cancha de basket'],
    para: 'Marcador de baloncesto: canastas de 1, 2 y 3, faltas de equipo con bonus, reloj por cuartos y prórroga.',
    ajusta: { uno: 'un equipo', dos: 'el otro', cuartos: 'cuántos cuartos se juegan', minutos: 'minutos de cada cuarto' },
    invento: {
      nombre: 'Marcador de baloncesto', icono: '🏀', resumen: 'Canastas, faltas y reloj por cuartos',
      datos: { uno: 'Local', dos: 'Visitante', a: 0, b: 0, cuarto: 1, cuartos: 4, minutos: 10, faltas_a: 0, faltas_b: 0, final: false, jugadas: [] },
      calculos: { ganador: "a == b ? 'Empate' : '¡Gana ' + (a > b ? uno : dos) + '!'", titulo_cuarto: "cuarto > cuartos ? 'Prórroga' + (cuarto > cuartos + 1 ? ' ' + (cuarto - cuartos) : '') : 'Cuarto ' + cuarto + ' de ' + cuartos" },
      cronos: { reloj: { segundos: 'cuarto > cuartos ? 300 : minutos * 60', al_terminar: 'fin_de_cuarto' } },
      acciones: {
        ...Object.fromEntries(['a', 'b'].flatMap((x) => [1, 2, 3].map((n) => [`suma_${n}_${x === 'a' ? 'primero' : 'segundo'}`, [{ si: 'no final', haz: [suma(x, n), { anade: 'jugadas', fila: { equipo: `'${x}'`, puntos: `${n}` } }, { si: 'cuenta(jugadas) > 40', haz: [{ quita: 'jugadas', fila: '0' }] }] }]]))),
        deshacer: [{ si: 'cuenta(jugadas) > 0', haz: [{ si: "jugadas[-1].equipo == 'a'", haz: [{ pon: 'a', valor: 'max(a - jugadas[-1].puntos, 0)' }], sino: [{ pon: 'b', valor: 'max(b - jugadas[-1].puntos, 0)' }] }, { quita: 'jugadas', fila: '-1' }] }],
        reloj_en_marcha_o_parado: [{ si: 'no final', haz: [{ crono: 'reloj', orden: 'alterna' }] }],
        fin_de_cuarto: [{ crono: 'reloj', orden: 'para' }, { suena: 'campana' }, { si: 'cuarto >= cuartos y a != b', haz: [{ pon: 'final', valor: 'verdadero' }, { celebra: true }, { di: 'Final del partido. {ganador}' }], sino: [{ di: "{cuarto >= cuartos ? 'Empate: hay prórroga' : 'Fin del cuarto'}" }, suma('cuarto'), ...cero('faltas_a', 'faltas_b'), { crono: 'reloj', orden: 'reinicia' }] }],
        nuevo_partido: [...cero('a', 'b', 'faltas_a', 'faltas_b', 'jugadas', 'final'), { pon: 'cuarto', valor: '1' }, { crono: 'reloj', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'texto', texto: '{a}-{b}' },
      pantalla: [
        grande('{ganador}', { tono: 'luz', si: 'final' }),
        { ...fila({ tipo: 'crono', crono: 'reloj', etiqueta: '{titulo_cuarto}', botones: false }, boton("{en_marcha(reloj) ? 'Parar el reloj' : 'Poner el reloj'}", 'reloj_en_marcha_o_parado')), si: 'no final' },
        ...[['a', 'uno', 'primero', 'verde'], ['b', 'dos', 'segundo', 'azul']].flatMap(([x, n, v, tono]) => [
          { tipo: 'texto', texto: `{${n} + (faltas_${x} >= 5 ? ' · en bonus' : '')}`, tono, si: 'no final' },
          { ...fila(...[1, 2, 3].map((p) => boton(`+${p}`, `suma_${p}_${v}`, { tono }))), si: 'no final' },
        ]),
        boton('Otro partido', 'nuevo_partido', { estilo: 'principal', si: 'final' }),
        { ...fila(contador('faltas_a', 'Faltas {uno}', 0, 20), contador('faltas_b', 'Faltas {dos}', 0, 20)), si: 'no final' },
        fila(boton('Deshacer canasta', 'deshacer', { activo: 'cuenta(jugadas) > 0 y no final' }), boton("{cuarto >= cuartos ? 'Acabar' : 'Siguiente cuarto'}", 'fin_de_cuarto', { si: 'no final' })),
        { tipo: 'grupo', titulo: 'El partido', piezas: [nombres('Un equipo', 'El otro'), contador('cuartos', 'Cuartos', 1, 4), contador('minutos', 'Minutos por cuarto', 1, 20), boton('Empezar de cero', 'nuevo_partido', { estilo: 'suave' })] },
      ],
      como_se_usa: 'Toca más uno, más dos o más tres en cada equipo, y pon el reloj en marcha al sacar.',
    },
    pruebas: [
      { con: { uno: 'Rojos', dos: 'Azules', cuartos: 1, minutos: 5 }, lee: ['Rojos', 'Azules', '05:00', 'Cuarto 1 de 1'],
        pasos: [{ pulsa: '+3' }, { pulsa: '+2', cual: 1 }, { pulsa: '+1', cual: 1 }, { lee: ['3-3'] }, { pulsa: 'Poner el reloj' }, { espera: 60 }, { lee: ['04:00'] }, { espera: 240 }, { lee: ['Prórroga', '05:00', { efecto: 'di' }] }, { pulsa: '+2' }, { pulsa: '+1' }, { pulsa: 'Deshacer canasta' }, { lee: ['5-3'] }, { pulsa: 'Acabar' }, { lee: ['¡Gana Rojos!', { efecto: 'celebra' }] }, { pulsa: 'Otro partido' }, { lee: ['0-0', 'Cuarto 1 de 1', '05:00'] }] },
      { con: { uno: 'Rojos' }, pasos: [{ pon: 'Faltas Rojos', valor: 5 }, { lee: ['Rojos · en bonus'] }, { pulsa: 'Siguiente cuarto' }, { lee: ['Cuarto 2 de 4', { no: 'en bonus' }] }] },
    ],
  },
  {
    id: 'marcador_futbol',
    pide: ['Marcador de fútbol', 'Partido de fútbol sala con dos partes de veinte minutos', 'Apunta los goles y quién los mete', 'Pachanga de futbito, dos tiempos de 25', 'Lleva el resultado y el tiempo del partido de los niños', 'Cuenta los goles del Betis contra el Sevilla', 'Fútbol siete con descanso'],
    para: 'Marcador de un partido de fútbol, fútbol sala o fútbol 7: goles con su minuto y su goleador, y el tiempo de cada parte. No da resultados en directo.',
    ajusta: { uno: 'un equipo', dos: 'el otro', minutos: 'minutos de cada parte: 45, 25, 20…', partes: 'cuántas partes o cuartos' },
    invento: {
      nombre: 'Marcador de fútbol', icono: '⚽', resumen: 'Goles, goleadores y tiempo de cada parte',
      datos: { uno: 'Local', dos: 'Visitante', minutos: 45, partes: 2, parte_: 1, final: false, goles: [] },
      calculos: { a: 'cuenta(goles, equipo == 1)', b: 'cuenta(goles, equipo == 2)', minuto: 'min(minutos * parte_, minutos * (parte_ - 1) + suelo((minutos * 60 - quedan(reloj)) / 60) + 1)', resultado: "a == b ? 'Empate a ' + a : '¡Gana ' + (a > b ? uno : dos) + '!'" },
      cronos: { reloj: { segundos: 'minutos * 60', al_terminar: 'fin_de_parte' } },
      acciones: {
        gol_primero: [{ si: 'no final', haz: [{ anade: 'goles', fila: { equipo: '1', min: 'minuto', quien: "''" } }, { suena: 'fanfarria' }, { di: '¡Gol! {uno} {a}, {dos} {b}' }] }],
        gol_segundo: [{ si: 'no final', haz: [{ anade: 'goles', fila: { equipo: '2', min: 'minuto', quien: "''" } }, { suena: 'fanfarria' }, { di: '¡Gol! {uno} {a}, {dos} {b}' }] }],
        reloj_en_marcha_o_parado: [{ si: 'no final', haz: [{ crono: 'reloj', orden: 'alterna' }] }],
        fin_de_parte: [{ crono: 'reloj', orden: 'para' }, { suena: 'campana' }, { si: 'parte_ >= partes', haz: [{ pon: 'final', valor: 'verdadero' }, { si: 'a != b', haz: [{ celebra: true }] }, { di: 'Final del partido. {resultado}' }], sino: [suma('parte_'), { crono: 'reloj', orden: 'reinicia' }, { di: 'Descanso' }] }],
        anular_ultimo_gol: [{ quita: 'goles', fila: '-1' }],
        nuevo_partido: [...cero('goles', 'final'), { pon: 'parte_', valor: '1' }, { crono: 'reloj', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'texto', texto: '{a}-{b}' },
      pantalla: [
        grande('{resultado}', { tono: 'luz', si: 'final' }),
        { ...fila({ tipo: 'crono', crono: 'reloj', etiqueta: "{partes == 2 ? (parte_ == 1 ? 'Primera parte' : 'Segunda parte') : 'Parte ' + parte_ + ' de ' + partes}", botones: false }, boton("{en_marcha(reloj) ? 'Parar el reloj' : 'Poner el reloj'}", 'reloj_en_marcha_o_parado')), si: 'no final' },
        { ...fila(boton('Gol {uno}', 'gol_primero', { estilo: 'grande', tono: 'verde' }), boton('Gol {dos}', 'gol_segundo', { estilo: 'grande', tono: 'azul' })), si: 'no final' },
        boton('Otro partido', 'nuevo_partido', { estilo: 'principal', si: 'final' }),
        { tipo: 'repite', de: 'goles', vacia: 'Todavía no hay goles', piezas: [{ tipo: 'campo', dato: 'fila.quien', etiqueta: "Minuto {min} · {equipo == 1 ? uno : dos}", pista: 'Quién lo ha marcado' }] },
        fila(boton('Anular último gol', 'anular_ultimo_gol', { activo: 'cuenta(goles) > 0' }), boton("{parte_ >= partes ? 'Acabar' : 'Acabar esta parte'}", 'fin_de_parte', { si: 'no final' })),
        { tipo: 'grupo', titulo: 'El partido', piezas: [nombres('Un equipo', 'El otro'), contador('minutos', 'Minutos por parte', 1, 60), contador('partes', 'Partes', 1, 4), boton('Empezar de cero', 'nuevo_partido', { estilo: 'suave' })] },
      ],
      como_se_usa: 'Pon el reloj en marcha y toca el equipo que marque: apunto el minuto.',
    },
    pruebas: [
      { con: { uno: 'Betis', dos: 'Sevilla', minutos: 20 }, lee: ['Betis', 'Sevilla', '20:00', 'Primera parte'],
        pasos: [{ pulsa: 'Gol Betis' }, { lee: ['1-0', 'Minuto 1 · Betis'] }, { pulsa: 'Poner el reloj' }, { espera: 600 }, { pulsa: 'Gol Sevilla' }, { lee: ['1-1', 'Minuto 11 · Sevilla'] }, { espera: 600 }, { lee: ['Segunda parte', '20:00', { efecto: 'di' }] }, { pulsa: 'Poner el reloj' }, { espera: 1140 }, { pulsa: 'Gol Sevilla' }, { lee: ['Minuto 40 · Sevilla', '1-2'] }, { espera: 60 }, { lee: ['¡Gana Sevilla!', { efecto: 'celebra' }] }, { pulsa: 'Anular último gol' }, { lee: ['Empate a 1'] }, { pulsa: 'Otro partido' }, { lee: ['0-0', 'Todavía no hay goles'] }] },
    ],
  },
  {
    id: 'marcador_varios',
    pide: ['Un marcador para varios jugadores', 'Lleva los puntos de cada uno', 'Somos cinco jugando, apunta el tanteo', 'Contador de puntos para un juego de mesa', 'Quién va ganando entre Ana, Luis y Marta', 'Suma y resta puntos a cada equipo', 'Tanteador general para lo que sea', 'Marcador a 100 puntos para cuatro', 'Los puntos del Scrabble', 'Las vidas de Magic, empezando en 20'],
    para: 'Marcador para cualquier juego o deporte, de dos a muchos jugadores: se suman puntos sueltos o de golpe. Si es un deporte o un juego de cartas con reglas propias, mejor el suyo.',
    ajusta: { jugadores: 'quiénes juegan: [{"nombre":"Ana"}]', meta: 'puntos para ganar; 0 si no hay meta', gana_menos: 'true si gana quien tenga menos puntos' },
    invento: {
      nombre: 'Marcador para todos', icono: '🏆', resumen: 'Los puntos de cada uno, en cualquier juego',
      datos: { jugadores: [{ nombre: 'Jugador 1', puntos: 0 }, { nombre: 'Jugador 2', puntos: 0 }, { nombre: 'Jugador 3', puntos: 0 }], meta: 0, gana_menos: false },
      calculos: {
        lider: "cuenta(jugadores) == 0 ? '' : gana_menos ? el_menor(jugadores, puntos).nombre : el_mayor(jugadores, puntos).nombre",
        mejor: 'gana_menos ? min(jugadores, puntos) : max(jugadores, puntos)',
        empatan: 'cuenta(jugadores, puntos == mejor)',
        hay_final: 'meta > 0 y max(jugadores, puntos) >= meta',
        como_va: "cuenta(jugadores) < 2 ? '' : hay_final ? (empatan > 1 ? 'Empate en cabeza: desempatad' : '¡Gana ' + lider + '!') : todas(jugadores, puntos == 0) ? '' : empatan > 1 ? 'Van empatados en cabeza' : 'Va ganando ' + lider",
      },
      acciones: {
        mira: [{ si: 'hay_final y empatan == 1', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Gana {lider}!' }] }],
        a_cero: [{ cada: 'jugadores', haz: [{ pon: 'jugadores', fila: 'indice', campo: 'puntos', valor: '0' }] }],
      },
      cuerpo: { forma: 'montones', de: 'jugadores', valor: 'puntos', etiqueta: '{nombre}', texto: '{puntos}' },
      pantalla: [
        { tipo: 'texto', texto: '{como_va}', tono: 'luz', si: "como_va != ''" },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Puntos', piezas: [
            { tipo: 'repite', de: 'jugadores', vacia: 'Añade a los jugadores', piezas: [{ tipo: 'contador', dato: 'fila.puntos', etiqueta: '{nombre}', al_cambiar: 'mira' }] },
            { tipo: 'formulario', campos: [{ id: 'quien', etiqueta: 'De golpe, a', tipo: 'opciones', opciones: 'jugadores.nombre', inicial: 'jugadores[0].nombre' }, { id: 'cuantos', etiqueta: 'Puntos', tipo: 'numero' }], boton: 'Sumar', al_enviar: [{ pon: 'jugadores', fila: 'posicion(jugadores, nombre == quien)', campo: 'puntos', valor: 'busca(jugadores, nombre == quien).puntos + cuantos' }, { haz: 'mira' }] },
          ] },
          { titulo: 'Jugadores', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ si: "todas(jugadores, contiene(nombre, 'Jugador ') y puntos == 0)", haz: [{ vacia: 'jugadores' }] }, { anade: 'jugadores', fila: { nombre: 'nuevo', puntos: '0' } }] },
            { tipo: 'lista', de: 'jugadores', texto: '{nombre}', quitar: true, vacia: 'Sin jugadores' },
          ] },
          { titulo: 'Partida', piezas: [contador('meta', 'Puntos para ganar (0, sin meta)', 0, 10000, 5), { tipo: 'interruptor', dato: 'gana_menos', etiqueta: 'Gana quien tenga menos' }, boton('Poner todo a cero', 'a_cero')] },
        ] },
      ],
      como_se_usa: 'Suma con los botones, o dime «cinco puntos para Ana».',
    },
    pruebas: [
      { con: { jugadores: ['Ana', 'Luis', 'Eva'], meta: 20 }, lee: ['Ana 0', 'Eva', { no: 'Jugador 1' }, { no: '¡Gana' }],
        pasos: [{ pon: 'Ana', valor: 7 }, { lee: ['Va ganando Ana', 'Ana 7'] }, { envia: 'Sumar', valores: { quien: 'Luis', cuantos: 7 } }, { lee: ['Van empatados en cabeza'] }, { envia: 'Sumar', valores: { quien: 'Luis', cuantos: 13 } }, { lee: ['¡Gana Luis!', 'Luis 20', { efecto: 'celebra' }] }, { pulsa: 'Poner todo a cero' }, { lee: ['Luis 0', { no: '¡Gana' }] }] },
      { con: { jugadores: ['Ana', 'Luis'], gana_menos: true }, pasos: [{ envia: 'Sumar', valores: { quien: 'Ana', cuantos: 30 } }, { lee: ['Va ganando Luis'] }, { envia: 'Sumar', valores: { quien: 'Ana', cuantos: -30 } }, { lee: ['Ana 0'] }] },
    ],
  },
  {
    id: 'liguilla',
    pide: ['Una liguilla entre seis equipos', 'Hazme el calendario de una liga con clasificación', 'Todos contra todos: quién juega con quién y la tabla', 'Liga de pádel entre amigos con puntos', 'Clasificación del torneo del barrio', 'Campeonato de la play a ida y vuelta', 'Apunta los resultados de la liga y dime quién va primero', 'Somos Ana, Luis, Marta y Pedro y queremos hacer una liga'],
    para: 'Liga de todos contra todos con su calendario por jornadas, resultados y clasificación. Para eliminatorias, el cuadro de torneo.',
    ajusta: { equipos: 'quiénes juegan: [{"nombre":"Ana"}]', ida_y_vuelta: 'true si se juega ida y vuelta', por_ganar: 'puntos por ganar (3)', por_empatar: 'puntos por empatar (1)' },
    invento: {
      nombre: 'Liguilla', icono: '🏆', resumen: 'Calendario, resultados y clasificación',
      datos: { equipos: ['1', '2', '3', '4'].map((n) => ({ nombre: `Equipo ${n}` })), ida_y_vuelta: false, por_ganar: 3, por_empatar: 1, resultados: [] },
      calculos: {
        n: 'cuenta(equipos)', m: 'n + resto(n, 2)', tot: '(m - 1) * m / 2',
        // el método del círculo: el primero se queda quieto y los demás van girando
        cruces: 'n < 2 ? [] : mapa(rango(0, tot * (ida_y_vuelta ? 2 : 1) - 1), [suelo(fila / (m / 2)) + 1, resto(fila, m / 2) == 0 ? 0 : resto(resto(fila, m / 2) - 1 + suelo(fila / (m / 2)), m - 1) + 1, resto(m - 2 - resto(fila, m / 2) + suelo(fila / (m / 2)), m - 1) + 1, fila >= tot])',
        calendario: 'mapa(filtra(cruces, fila[1] < n y fila[2] < n), [fila[0], equipos[fila[3] ? fila[2] : fila[1]].nombre, equipos[fila[3] ? fila[1] : fila[2]].nombre])',
        pendientes: 'filtra(calendario, no alguna(resultados, local == fuera[1] y visitante == fuera[2]))',
        tabla_: 'mapa(equipos, [nombre, cuenta(resultados, local == fuera.nombre o visitante == fuera.nombre), suma(resultados, local == fuera.nombre ? tantos_local - tantos_visitante : visitante == fuera.nombre ? tantos_visitante - tantos_local : 0), suma(resultados, local == fuera.nombre ? tantos_local : visitante == fuera.nombre ? tantos_visitante : 0), suma(resultados, local != fuera.nombre y visitante != fuera.nombre ? 0 : tantos_local == tantos_visitante ? por_empatar : (tantos_local > tantos_visitante) == (local == fuera.nombre) ? por_ganar : 0)])',
        clasificacion: 'ordena(tabla_, -(fila[4] * 1000000 + fila[2] * 1000 + fila[3]))',
        acabada: 'cuenta(calendario) > 0 y cuenta(pendientes) == 0',
      },
      acciones: {
        apuntar: [
          { quita: 'resultados', donde: "local + ' - ' + visitante == partido" },
          { anade: 'resultados', fila: { local: "busca(calendario, fila[1] + ' - ' + fila[2] == partido)[1]", visitante: "busca(calendario, fila[1] + ' - ' + fila[2] == partido)[2]", tantos_local: 'a', tantos_visitante: 'b' } },
          { si: 'acabada', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Liga terminada! Gana {clasificacion[0][0]}' }] },
        ],
        borrar_resultados: [{ vacia: 'resultados' }],
      },
      cuerpo: { forma: 'montones', de: 'primeros(clasificacion, 5)', valor: 'fila[4]', etiqueta: '{fila[0]}', texto: '{fila[4]}' },
      pantalla: [
        grande('¡Campeón: {clasificacion[0][0]}!', { tono: 'luz', si: 'acabada' }),
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Partidos', piezas: [
            { tipo: 'formulario', si: 'cuenta(pendientes) > 0', campos: [{ id: 'partido', etiqueta: 'Partido', tipo: 'opciones', opciones: "mapa(pendientes, fila[1] + ' - ' + fila[2])", inicial: "pendientes[0][1] + ' - ' + pendientes[0][2]" }, { id: 'a', etiqueta: 'Primero', tipo: 'numero' }, { id: 'b', etiqueta: 'Segundo', tipo: 'numero' }], boton: 'Apuntar resultado', al_enviar: 'apuntar' },
            { tipo: 'lista', de: 'calendario', texto: '{fila[1]} - {fila[2]}', detalle: 'Jornada {fila[0]}', derecha: "{alguna(resultados, local == fuera[1] y visitante == fuera[2]) ? busca(resultados, local == fuera[1] y visitante == fuera[2]).tantos_local + '-' + busca(resultados, local == fuera[1] y visitante == fuera[2]).tantos_visitante : ''}", vacia: 'Hacen falta al menos dos equipos' },
          ] },
          { titulo: 'Tabla', piezas: [
            { tipo: 'tabla', de: 'clasificacion', columnas: [{ titulo: '', texto: '{indice + 1}' }, { titulo: 'Equipo', texto: '{fila[0]}' }, { titulo: 'Jug.', texto: '{fila[1]}' }, { titulo: 'Dif.', texto: '{fila[2]}' }, { titulo: 'Puntos', texto: '{fila[4]}' }] },
            nota('A igualdad de puntos manda la diferencia de tantos, y después los tantos a favor.'),
          ] },
          { titulo: 'Equipos', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ si: "todas(equipos, contiene(nombre, 'Equipo ')) y cuenta(resultados) == 0", haz: [{ vacia: 'equipos' }] }, { anade: 'equipos', fila: { nombre: 'nuevo' } }] },
            { tipo: 'lista', de: 'equipos', texto: '{nombre}', al_quitar: [{ quita: 'resultados', donde: 'local == fuera.nombre o visitante == fuera.nombre' }, { quita: 'equipos', fila: 'indice' }] },
            { tipo: 'interruptor', dato: 'ida_y_vuelta', etiqueta: 'Ida y vuelta' }, contador('por_ganar', 'Puntos por ganar', 1, 5), contador('por_empatar', 'Puntos por empatar', 0, 3),
            boton('Borrar los resultados', 'borrar_resultados', { estilo: 'suave', activo: 'cuenta(resultados) > 0' }),
          ] },
        ] },
      ],
      como_se_usa: 'Elige el partido, pon el resultado y la tabla se ordena sola.',
    },
    pruebas: [
      { con: { equipos: ['Ana', 'Luis', 'Eva'] }, lee: ['Ana - Eva', 'Ana - Luis', 'Luis - Eva|Eva - Luis', 'Jornada 3', { no: 'Jornada 4' }],
        pasos: [{ envia: 'Apuntar resultado', valores: { partido: 'Ana - Luis', a: 3, b: 1 } }, { lee: ['3-1', '1 | Ana | 1 | 2 | 3', '3 | Luis | 1 | -2 | 0'] }, { envia: 'Apuntar resultado', valores: { partido: 'Ana - Eva', a: 0, b: 0 } }, { lee: ['1 | Ana | 2 | 2 | 4', '2 | Eva | 1 | 0 | 1'] }, { envia: 'Apuntar resultado', valores: { a: 1, b: 1 } }, { lee: ['¡Campeón: Ana!', '2 | Eva | 2 | 0 | 2', '3 | Luis | 2 | -2 | 1', { efecto: 'celebra' }] }, { pulsa: 'Borrar los resultados' }, { lee: [{ no: 'Campeón' }, '1 | Ana | 0 | 0 | 0'] }] },
      { con: { equipos: ['A', 'B'], ida_y_vuelta: true }, lee: ['A - B', 'B - A', 'Jornada 2', { no: 'Jornada 3' }], pasos: [{ quita: 'B', cual: 0 }, { lee: ['Hacen falta al menos dos equipos'] }] },
    ],
  },
  {
    id: 'cuadro_torneo',
    pide: ['Un cuadro de torneo de ocho jugadores', 'Eliminatorias con cuartos, semifinal y final', 'Organiza un torneo de futbolín eliminatorio', 'Sortea los cruces del campeonato', 'Quien pierde se va a casa, haz las eliminatorias', 'Torneo de FIFA entre Ana, Luis, Marta, Pedro y Eva', 'Bracket para el torneo de ping pong'],
    para: 'Torneo por eliminatorias de 2 a 16 participantes: sorteo, cruces, quién pasa y campeón. Para que jueguen todos contra todos, la liguilla.',
    ajusta: { gente: 'quiénes participan: [{"nombre":"Ana"}]' },
    invento: {
      nombre: 'Cuadro de torneo', icono: '🥇', resumen: 'Eliminatorias hasta la final',
      datos: { gente: ['1', '2', '3', '4'].map((n) => ({ nombre: `Jugador ${n}` })), ganados: [] },
      calculos: {
        n: 'min(cuenta(gente), 16)', tam: 'n > 8 ? 16 : n > 4 ? 8 : n > 2 ? 4 : 2',
        // si no son 2, 4, 8 o 16, los primeros pasan de ronda sin jugar
        r1: "n < 2 ? [] : mapa(rango(0, tam / 2 - 1), [gente[fila].nombre, tam - 1 - fila < n ? gente[tam - 1 - fila].nombre : '', fila, tam / 2])",
        ...Object.fromEntries([1, 2, 3, 4].flatMap((r) => [
          [`g${r}`, `mapa(r${r}, ${r === 1 ? "fila[1] == '' ? fila[0] : " : ''}contiene([fila[0], fila[1]], busca(ganados, ronda == ${r === 1 ? 'tam / 2' : `cuenta(r${r})`} y partido == fuera[2]).quien) ? busca(ganados, ronda == ${r === 1 ? 'tam / 2' : `cuenta(r${r})`} y partido == fuera[2]).quien : '')`],
          ...(r < 4 ? [[`r${r + 1}`, `cuenta(g${r}) < 2 ? [] : mapa(rango(0, cuenta(g${r}) / 2 - 1), [g${r}[fila * 2], g${r}[fila * 2 + 1], fila, cuenta(g${r}) / 2])`]] : []),
        ])),
        campeon: "n < 2 ? '' : tam == 2 ? g1[0] : tam == 4 ? g2[0] : tam == 8 ? g3[0] : g4[0]",
        todos: "filtra(une(r1, r2, r3, r4), fila[0] != '' o fila[1] != '')",
        resueltos: "mapa(une(g1, g2, g3, g4), fila)",
        por_jugar: "filtra(todos, fila[0] != '' y fila[1] != '' y no alguna(ganados, ronda == fuera[3] y partido == fuera[2] y contiene([fuera[0], fuera[1]], quien)))",
      },
      acciones: {
        sortear: [{ pon: 'gente', valor: 'baraja(gente)' }, { vacia: 'ganados' }, { suena: 'campana' }],
        deshacer_ultimo: [{ quita: 'ganados', fila: '-1' }],
        volver_a_empezar: [{ vacia: 'ganados' }],
        mira: [{ si: "campeon != ''", haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡{campeon} gana el torneo!' }] }],
        gana_el_primero: [{ si: 'no vacio(fila)', haz: [{ anade: 'ganados', fila: { ronda: 'fila[3]', partido: 'fila[2]', quien: 'fila[0]' } }, { haz: 'mira' }] }],
        gana_el_segundo: [{ si: 'no vacio(fila)', haz: [{ anade: 'ganados', fila: { ronda: 'fila[3]', partido: 'fila[2]', quien: 'fila[1]' } }, { haz: 'mira' }] }],
      },
      cuerpo: { forma: 'emoji', emoji: '🏆' },
      pantalla: [
        grande('¡Campeón: {campeon}!', { tono: 'luz', si: "campeon != ''" }),
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Jugar', piezas: [
            nota('Toca quién gana cada partido', { si: 'cuenta(por_jugar) > 0' }),
            { tipo: 'repite', de: 'por_jugar', vacia: "{n < 2 ? 'Hacen falta al menos dos participantes' : 'Torneo terminado'}", piezas: [
              { tipo: 'texto', texto: "{fila[3] == 1 ? 'Final' : fila[3] == 2 ? 'Semifinal' : fila[3] == 4 ? 'Cuartos de final' : 'Octavos de final'}", estilo: 'nota' },
              fila(boton('{fila[0]}', 'gana_el_primero'), boton('{fila[1]}', 'gana_el_segundo')),
            ] },
            fila(boton('Sortear cruces', 'sortear', { si: 'cuenta(ganados) == 0', activo: 'n > 1' }), boton('Deshacer el último', 'deshacer_ultimo', { si: 'cuenta(ganados) > 0' }), boton('Otra vez', 'volver_a_empezar', { si: 'cuenta(ganados) > 0' })),
          ] },
          { titulo: 'Cuadro', piezas: [
            { tipo: 'lista', de: 'todos', texto: "{(fila[0] == '' ? '¿?' : fila[0]) + (fila[1] == '' y fila[3] * 2 == tam ? ' pasa sin jugar' : ' - ' + (fila[1] == '' ? '¿?' : fila[1]))}", detalle: "{fila[3] == 1 ? 'Final' : fila[3] == 2 ? 'Semifinal' : fila[3] == 4 ? 'Cuartos de final' : 'Octavos de final'}", derecha: "{alguna(ganados, ronda == fuera[3] y partido == fuera[2] y contiene([fuera[0], fuera[1]], quien)) ? 'Gana ' + busca(ganados, ronda == fuera[3] y partido == fuera[2]).quien : ''}" },
          ] },
          { titulo: 'Gente', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ si: "todas(gente, contiene(nombre, 'Jugador '))", haz: [{ vacia: 'gente' }] }, { anade: 'gente', fila: { nombre: 'nuevo' } }, { vacia: 'ganados' }] },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', al_quitar: [{ quita: 'gente', fila: 'indice' }, { vacia: 'ganados' }], vacia: 'Apunta a los participantes' },
            nota('Caben hasta 16. Si cambias la gente, el torneo empieza otra vez.'),
          ] },
        ] },
      ],
      como_se_usa: 'Sortea los cruces y ve tocando quién gana cada partido.',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Luis', 'Eva', 'Iker', 'Noa'] }, lee: ['Iker', 'Noa', 'Ana pasa sin jugar', 'Cuartos de final'],
        // cinco: cuadro de ocho. Ana-—, Luis-—, Eva-—, Iker-Noa → semis Ana-Luis y Eva-(Iker o Noa)
        pasos: [{ pulsa: 'Noa' }, { lee: ['Gana Noa', 'Eva - Noa', 'Ana - Luis'] }, { pulsa: 'Luis' }, { pulsa: 'Eva' }, { lee: ['Luis - Eva', { no: 'Campeón' }] }, { pulsa: 'Eva' }, { lee: ['¡Campeón: Eva!', 'Torneo terminado', { efecto: 'celebra' }] }, { pulsa: 'Deshacer el último' }, { lee: [{ no: 'Campeón' }] }, { pulsa: 'Otra vez' }, { pulsa: 'Sortear cruces' }, { lee: ['Ana', 'Luis', 'Eva', 'Iker', 'Noa'] }] },
      { con: { gente: ['Ana', 'Luis'] }, lee: ['Final', { no: 'Semifinal' }], pasos: [{ pulsa: 'Luis' }, { lee: ['¡Campeón: Luis!'] }] },
      { con: { gente: Array.from({ length: 16 }, (_, i) => `J${i + 1}`) }, lee: ['Octavos de final'], pasos: [...[1, 2, 3, 4, 5, 6, 7, 8, 1, 3, 5, 7, 1, 5, 1].map((i) => ({ pulsa: `J${i}` })), { lee: ['¡Campeón: J1!', 'J1 - J5'] }] },
    ],
  },
  {
    id: 'equipos_azar',
    pide: ['Haz equipos al azar', 'Repártenos en dos equipos para la pachanga', 'Somos diez, sortea los equipos', 'Divide la clase en grupos de cuatro', 'Quién va con quién: Ana, Luis, Marta, Pedro, Eva y Juan', 'Parejas aleatorias para jugar', 'Mezcla a la gente en tres equipos iguales'],
    para: 'Reparte a la gente en equipos, grupos o parejas al azar. Para el orden de turno o elegir a una persona, la ruleta.',
    ajusta: { gente: 'los nombres: [{"nombre":"Ana"}]', equipos: 'cuántos equipos (si piden parejas: gente entre 2)' },
    invento: {
      nombre: 'Equipos al azar', icono: '🎽', resumen: 'Reparte a la gente en equipos iguales',
      datos: { gente: [], equipos: 2, reparto: [] },
      calculos: { hacen: 'min(equipos, cuenta(gente))', grupos: 'cuenta(reparto) == 0 ? [] : mapa(rango(1, max(1, min(equipos, cuenta(reparto)))), filtra(reparto, resto(indice, equipos) == fuera - 1))' },
      acciones: { repartir: [{ pon: 'reparto', valor: 'baraja(gente.nombre)' }, { suena: 'fanfarria' }], cambia: [{ vacia: 'reparto' }] },
      cuerpo: { forma: 'emoji', emoji: '🎽' },
      pantalla: [
        { tipo: 'lista', si: 'cuenta(reparto) > 0', de: 'grupos', texto: "{junta(fila, ', ')}", detalle: 'Equipo {indice + 1}', derecha: '{cuenta(fila)}', tono: "['verde', 'azul', 'coral', 'amarillo', 'morado', 'rosa'][resto(indice, 6)]" },
        { tipo: 'formulario', si: 'cuenta(reparto) == 0', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ anade: 'gente', fila: { nombre: 'nombre' } }, { haz: 'cambia' }] },
        { tipo: 'contador', dato: 'equipos', etiqueta: 'Equipos', min: 2, max: 20, al_cambiar: 'cambia' },
        { tipo: 'lista', si: 'cuenta(reparto) == 0', de: 'gente', texto: '{nombre}', al_quitar: [{ quita: 'gente', fila: 'indice' }, { haz: 'cambia' }], vacia: 'Apunta a la gente, o díctame los nombres' },
        boton("{cuenta(reparto) > 0 ? 'Repartir otra vez' : 'Repartir'}", 'repartir', { estilo: 'principal', activo: 'cuenta(gente) > 1' }),
        boton('Cambiar la gente', 'cambia', { estilo: 'suave', si: 'cuenta(reparto) > 0' }),
      ],
      como_se_usa: 'Dime los nombres y toca repartir.',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Luis', 'Eva', 'Iker', 'Noa'], equipos: 2 }, lee: ['Ana', 'Noa', { no: 'Equipo 1' }], pasos: [{ pulsa: 'Repartir' }, { lee: ['Equipo 1 · 3', 'Equipo 2 · 2', 'Ana', 'Luis', 'Eva', 'Iker', 'Noa', { no: 'Equipo 3' }] }, { pon: 'Equipos', valor: 3 }, { pulsa: 'Repartir' }, { lee: ['Equipo 3 · 1', 'Equipo 2 · 2'] }] },
      { con: { gente: ['Ana', 'Luis'], equipos: 4 }, pasos: [{ pulsa: 'Repartir' }, { lee: ['Equipo 1 · 1', 'Equipo 2 · 1', { no: 'Equipo 3' }] }] },
    ],
  },
  {
    id: 'americano_padel',
    pide: ['Un americano de pádel para ocho', 'Pádel con parejas que van cambiando', 'Somos cinco para jugar al pádel, organiza quién juega y quién descansa', 'Torneo de pádel rotando de compañero', 'Todos con todos al pádel', 'Partidos de pádel a 24 puntos cambiando de pareja', 'Mexicano o americano de pádel'],
    para: 'Americano de pádel: las parejas cambian en cada ronda y cada uno suma sus puntos. De 4 a 8 personas, o 12. Para un solo partido, el marcador de pádel.',
    ajusta: { gente: 'quiénes juegan, de 4 a 8, o 12: [{"nombre":"Ana"}]', puntos: 'puntos que se reparten en cada partido (24)' },
    invento: {
      nombre: 'Americano de pádel', icono: '🎾', resumen: 'Rondas cambiando de pareja y puntos de cada uno',
      datos: { gente: ['1', '2', '3', '4'].map((n) => ({ nombre: `Jugador ${n}` })), puntos: 24, resultados: [] },
      calculos: {
        n: 'cuenta(gente)', vale: 'n >= 4 y n <= 8 o n == 12', rondas: 'n == 4 ? 3 : n == 8 ? 7 : n == 12 ? 11 : n',
        // 99 es el que no gira; las parejas y los rivales se reparten por igual
        base: 'n == 4 ? [[99, 0, 1, 2]] : n == 5 ? [[1, 4, 2, 3]] : n == 6 ? [[0, 1, 2, 4]] : n == 7 ? [[0, 3, 5, 6]] : n == 8 ? [[99, 0, 1, 3], [2, 6, 4, 5]] : [[99, 0, 4, 5], [1, 10, 2, 8], [3, 7, 6, 9]]',
        pistas: 'cuenta(base)',
        partidos: 'vale ? mapa(rango(0, rondas * pistas - 1), [suelo(fila / pistas) + 1, resto(fila, pistas) + 1, mapa(base[resto(fila, pistas)], gente[fila == 99 ? n - 1 : resto(fila + suelo(fuera / pistas), rondas)].nombre)]) : []',
        faltan: 'filtra(partidos, no alguna(resultados, ronda == fuera[0] y pista == fuera[1]))',
        ronda_: 'cuenta(faltan) > 0 ? faltan[0][0] : rondas',
        ahora_: 'filtra(faltan, fila[0] == ronda_)',
        juegan: 'une(ahora_[0][2], ahora_[1][2], ahora_[2][2])',
        descansan: "filtra(gente.nombre, no contiene(juegan, fila))",
        ranking: 'ordena(mapa(gente, [nombre, suma(resultados, contiene(una, fuera.nombre) ? pa : contiene(otra, fuera.nombre) ? pb : 0), cuenta(resultados, contiene(una, fuera.nombre) o contiene(otra, fuera.nombre))]), -fila[1])',
        acabado: 'vale y cuenta(faltan) == 0',
      },
      acciones: {
        apuntar: [
          { anade: 'resultados', fila: { ronda: 'ronda_', pista: 'cuenta(ahora_) == 1 ? ahora_[0][1] : pista_', una: 'primeros((cuenta(ahora_) == 1 ? ahora_[0] : busca(ahora_, fila[1] == pista_))[2], 2)', otra: 'ultimos((cuenta(ahora_) == 1 ? ahora_[0] : busca(ahora_, fila[1] == pista_))[2], 2)', pa: 'limita(pa_, 0, puntos)', pb: 'puntos - limita(pa_, 0, puntos)' } },
          { si: 'acabado', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Gana {ranking[0][0]}!' }] },
        ],
        deshacer_ultimo: [{ quita: 'resultados', fila: '-1' }],
        volver_a_empezar: [{ vacia: 'resultados' }],
      },
      cuerpo: { forma: 'montones', de: 'primeros(ranking, 6)', valor: 'fila[1]', etiqueta: '{fila[0]}', texto: '{fila[1]}' },
      pantalla: [
        grande('¡Gana {ranking[0][0]}!', { tono: 'luz', si: 'acabado' }),
        { tipo: 'texto', tono: 'coral', si: 'no vale', texto: 'Hacen falta de 4 a 8 personas, o 12. Ahora sois {n}.' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Ronda', piezas: [
            { tipo: 'lista', si: 'cuenta(ahora_) > 0', de: 'ahora_', texto: '{fila[2][0]} y {fila[2][1]} contra {fila[2][2]} y {fila[2][3]}', detalle: "Ronda {fila[0]} de {rondas}{pistas > 1 ? ' · pista ' + fila[1] : ''}" },
            nota("Descansan: {junta(descansan)}", { si: 'cuenta(ahora_) == pistas y cuenta(descansan) > 0' }),
            { tipo: 'formulario', si: 'cuenta(ahora_) > 1', campos: [{ id: 'pista_', etiqueta: 'Pista', tipo: 'opciones', opciones: 'mapa(ahora_, fila[1])', inicial: 'ahora_[0][1]' }, { id: 'pa_', etiqueta: 'Puntos de la primera pareja', tipo: 'numero' }], boton: 'Apuntar', al_enviar: 'apuntar' },
            { tipo: 'formulario', si: 'cuenta(ahora_) == 1', campos: [{ id: 'pa_', etiqueta: 'Puntos de la primera pareja', tipo: 'numero' }], boton: 'Apuntar', al_enviar: 'apuntar' },
            fila(boton('Deshacer el último', 'deshacer_ultimo', { activo: 'cuenta(resultados) > 0' }), boton('Empezar otra vez', 'volver_a_empezar', { activo: 'cuenta(resultados) > 0' })),
          ] },
          { titulo: 'Clasificación', piezas: [{ tipo: 'tabla', de: 'ranking', columnas: [{ titulo: '', texto: '{indice + 1}' }, { titulo: 'Jugador', texto: '{fila[0]}' }, { titulo: 'Partidos', texto: '{fila[2]}' }, { titulo: 'Puntos', texto: '{fila[1]}' }] }] },
          { titulo: 'Gente', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Nombre' }], boton: 'Añadir', al_enviar: [{ si: "todas(gente, contiene(nombre, 'Jugador '))", haz: [{ vacia: 'gente' }] }, { anade: 'gente', fila: { nombre: 'nuevo' } }, { vacia: 'resultados' }] },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', al_quitar: [{ quita: 'gente', fila: 'indice' }, { vacia: 'resultados' }] },
            { tipo: 'opciones', dato: 'puntos', etiqueta: 'Puntos de cada partido', opciones: [16, 21, 24, 32] },
          ] },
        ] },
      ],
      como_se_usa: 'Pon los puntos de la primera pareja: el resto son de la otra.',
    },
    pruebas: [
      { con: { gente: ['Ana', 'Luis', 'Eva', 'Iker'] }, lee: ['Iker y Ana contra Luis y Eva', 'Ronda 1 de 3'],
        pasos: [{ envia: 'Apuntar', valores: { pa_: 15 } }, { lee: ['Iker y Luis contra Eva y Ana', 'Ana 15', 'Eva 9'] }, { envia: 'Apuntar', valores: { pa_: 10 } }, { lee: ['1 | Ana | 2 | 29', '| Iker | 2 | 25', '| Eva | 2 | 23', '| Luis | 2 | 19'] }, { envia: 'Apuntar', valores: { pa_: 30 } }, { lee: ['¡Gana Iker!', '1 | Iker | 3 | 49', '| Eva | 3 | 47', '| Ana | 3 | 29', { efecto: 'celebra' }] }, { pulsa: 'Empezar otra vez' }, { lee: ['Ronda 1 de 3'] }] },
      { con: { gente: ['A1', 'A2', 'A3', 'A4', 'A5'] }, lee: ['Descansan: A1', 'A2 y A5 contra A3 y A4'], pasos: [{ envia: 'Apuntar', valores: { pa_: 12 } }, { lee: ['Descansan: A2'] }] },
      { con: { gente: ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'A8'] }, lee: ['A8 y A1 contra A2 y A4', 'A3 y A7 contra A5 y A6', { no: 'Descansan' }], pasos: [{ envia: 'Apuntar', valores: { pista_: 2, pa_: 20 } }, { lee: ['A8 y A1 contra A2 y A4', { no: 'A3 y A7 contra A5 y A6' }, 'A3 20'] }] },
      { con: { gente: ['Ana', 'Luis', 'Eva'] }, lee: ['Ahora sois 3'] },
    ],
  },
  {
    id: 'dardos_501',
    pide: ['Marcador de dardos 501', 'Vamos a jugar a los dardos, resta los puntos', 'Dardos a 301', 'Cuánto me queda y con qué cierro en los dardos', 'Partida de dardos entre Ana y Luis acabando en doble', 'Lleva la diana, quinientos uno'],
    para: 'Dardos a 501, 301 o 701: resta cada tirada, avisa si te pasas y propone con qué cerrar.',
    ajusta: { jugadores: 'quiénes juegan: [{"nombre":"Ana"}]', inicio: 'de cuánto se parte: 301, 501 o 701', en_doble: 'true si hay que acabar en doble' },
    invento: {
      nombre: 'Dardos', icono: '🎯', resumen: 'Resta las tiradas y propone el cierre',
      datos: { jugadores: [{ nombre: 'Jugador 1', ganadas: 0 }, { nombre: 'Jugador 2', ganadas: 0 }], inicio: 501, en_doble: true, turno: 0, tiradas: [], ganador: -1, cierres: CIERRES },
      calculos: {
        quien: 'jugadores[turno].nombre', queda: 'inicio - suma(filtra(tiradas, de == turno), valen)',
        cierre: "en_doble y queda >= 2 y queda <= 170 ? cierres[queda] : ''",
      },
      acciones: {
        tirada_de: [{ si: 'ganador < 0 y cuenta(jugadores) > 0 y no vacio(puntos_) y puntos_ >= 0 y puntos_ <= 180', haz: [
          { si: 'puntos_ > queda o (en_doble y queda - puntos_ == 1)', haz: [{ anade: 'tiradas', fila: { de: 'turno', tira: 'puntos_', valen: '0' } }, { suena: 'mal' }, { di: 'Te has pasado, {quien}' }, { haz: 'pasa' }], sino: [
            { anade: 'tiradas', fila: { de: 'turno', tira: 'puntos_', valen: 'puntos_' } },
            { si: 'queda == 0', haz: [{ pon: 'ganador', valor: 'turno' }, { pon: 'jugadores', fila: 'turno', campo: 'ganadas', valor: 'jugadores[turno].ganadas + 1' }, { celebra: true }, { suena: 'fanfarria' }, { di: '¡{quien} gana la partida!' }], sino: [{ haz: 'pasa' }] },
          ] },
        ] }],
        pasa: [{ pon: 'turno', valor: 'resto(turno + 1, max(cuenta(jugadores), 1))' }],
        deshacer: [{ si: 'cuenta(tiradas) > 0', haz: [{ si: 'ganador >= 0', haz: [{ pon: 'jugadores', fila: 'ganador', campo: 'ganadas', valor: 'max(jugadores[ganador].ganadas - 1, 0)' }, { pon: 'ganador', valor: '-1' }] }, { pon: 'turno', valor: 'tiradas[-1].de' }, { quita: 'tiradas', fila: '-1' }] }],
        nueva_partida: [{ vacia: 'tiradas' }, { pon: 'turno', valor: 'ganador >= 0 ? resto(ganador + 1, max(cuenta(jugadores), 1)) : 0' }, { pon: 'ganador', valor: '-1' }],
        de_cero: [{ vacia: 'tiradas' }, { vacia: 'turno' }, { pon: 'ganador', valor: '-1' }],
      },
      cuerpo: { forma: 'texto', texto: '{queda}' },
      pantalla: [
        grande("{ganador >= 0 ? '¡Gana ' + quien + '!' : 'Tira ' + quien}", { tono: "ganador >= 0 ? 'luz' : 'normal'", si: 'cuenta(jugadores) > 0' }),
        { tipo: 'texto', tono: 'luz', si: "ganador < 0 y cierre != ''", texto: 'Para cerrar: {cierre}' },
        { tipo: 'formulario', si: 'ganador < 0', campos: [{ id: 'puntos_', etiqueta: 'Los tres dardos suman', tipo: 'numero' }], boton: 'Apuntar', al_enviar: 'tirada_de' },
        boton('Otra partida', 'nueva_partida', { estilo: 'principal', si: 'ganador >= 0' }),
        { tipo: 'tabla', de: 'jugadores', columnas: [{ titulo: 'Jugador', texto: '{nombre}' }, { titulo: 'Quedan', texto: '{inicio - suma(filtra(tiradas, de == fuera.indice), valen)}' }, { titulo: 'Media', texto: '{alguna(tiradas, de == fuera.indice) ? num(media(filtra(tiradas, de == fuera.indice), valen), 1) : 0}' }, { titulo: 'Ganadas', texto: '{ganadas}' }] },
        boton('Deshacer tirada', 'deshacer', { activo: 'cuenta(tiradas) > 0' }),
        { tipo: 'grupo', titulo: 'La partida', piezas: [
          { tipo: 'opciones', dato: 'inicio', etiqueta: 'Se empieza en', opciones: [301, 501, 701], al_cambiar: 'de_cero' },
          { tipo: 'interruptor', dato: 'en_doble', etiqueta: 'Acabar en doble' },
          { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Otro jugador' }], boton: 'Añadir', al_enviar: [{ si: "todas(jugadores, contiene(nombre, 'Jugador ')) y cuenta(tiradas) == 0", haz: [{ vacia: 'jugadores' }] }, { anade: 'jugadores', fila: { nombre: 'nuevo', ganadas: '0' } }] },
          { tipo: 'lista', de: 'jugadores', texto: '{nombre}', al_quitar: [{ quita: 'jugadores', fila: 'indice' }, { haz: 'de_cero' }], vacia: 'Añade a alguien para jugar' },
        ] },
      ],
      como_se_usa: 'Suma los tres dardos y dime cuánto. Yo resto y paso el turno.',
    },
    pruebas: [
      { con: { jugadores: ['Ana', 'Luis'], inicio: 301 }, lee: ['Tira Ana', '301', 'Luis'],
        pasos: [{ envia: 'Apuntar', valores: { puntos_: 180 } }, { lee: ['Tira Luis', 'Ana | 121 | 180 | 0|Ana | 121 | 180,0 | 0'] }, { envia: 'Apuntar', valores: { puntos_: 60 } }, { lee: ['Para cerrar:', '121'] }, { envia: 'Apuntar', valores: { puntos_: 120 } }, { lee: ['Tira Luis', 'Ana | 121', { efecto: 'di' }] }, { envia: 'Apuntar', valores: { puntos_: 0 } }, { envia: 'Apuntar', valores: { puntos_: 81 } }, { envia: 'Apuntar', valores: { puntos_: 41 } }, { lee: ['(cuerpo: texto 40)', 'Para cerrar: doble 20'] }, { envia: 'Apuntar', valores: { puntos_: 40 } }, { lee: ['¡Gana Ana!', '| 1', { efecto: 'celebra' }] }, { pulsa: 'Deshacer tirada' }, { lee: ['Tira Ana', { no: '¡Gana' }] }, { envia: 'Apuntar', valores: { puntos_: 40 } }, { pulsa: 'Otra partida' }, { lee: ['Tira Luis', 'Ana | 301 | 0 | 1'] }] },
      { con: { jugadores: ['Ana'], en_doble: false }, pasos: [{ envia: 'Apuntar', valores: { puntos_: 500 } }, { lee: ['501'] }, { envia: 'Apuntar', valores: { puntos_: 180 } }, { envia: 'Apuntar', valores: { puntos_: 180 } }, { envia: 'Apuntar', valores: { puntos_: 140 } }, { lee: ['(cuerpo: texto 1)'] }, { envia: 'Apuntar', valores: { puntos_: 1 } }, { lee: ['¡Gana Ana!'] }] },
    ],
  },
  {
    id: 'petanca',
    pide: ['Marcador de petanca', 'Echamos una petanca, lleva los puntos', 'Partida de petanca a trece', 'Cuenta las manos de la petanca entre los del pueblo y los de fuera', 'Tanteo para las bolas del parque', 'Quién va ganando a la petanca'],
    para: 'Petanca entre dos equipos: en cada mano puntúa solo uno, de 1 a 6, hasta 13.',
    ajusta: { uno: 'un equipo', dos: 'el otro', meta: 'puntos para ganar: 13 (u 11)' },
    invento: {
      nombre: 'Petanca', icono: '🥏', resumen: 'Las manos de la partida, hasta 13',
      datos: { uno: 'Equipo 1', dos: 'Equipo 2', meta: 13, manos: [], victorias_uno: 0, victorias_dos: 0 },
      calculos: { a: 'min(suma(filtra(manos, equipo == 1), puntos), meta)', b: 'min(suma(filtra(manos, equipo == 2), puntos), meta)', gana: 'a >= meta ? 1 : b >= meta ? 2 : 0', ganador: GANA },
      acciones: {
        mano_del_primero: [{ si: 'gana == 0 y no vacio(fila)', haz: [{ anade: 'manos', fila: { equipo: '1', puntos: 'fila' } }, { haz: 'mira' }] }],
        mano_del_segundo: [{ si: 'gana == 0 y no vacio(fila)', haz: [{ anade: 'manos', fila: { equipo: '2', puntos: 'fila' } }, { haz: 'mira' }] }],
        mira: [{ si: 'gana == 1', haz: [suma('victorias_uno')] }, { si: 'gana == 2', haz: [suma('victorias_dos')] }, { si: 'gana > 0', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Gana {ganador}!' }] }],
        deshacer: [{ si: 'gana == 1', haz: [{ pon: 'victorias_uno', valor: 'max(victorias_uno - 1, 0)' }] }, { si: 'gana == 2', haz: [{ pon: 'victorias_dos', valor: 'max(victorias_dos - 1, 0)' }] }, { quita: 'manos', fila: '-1' }],
        otra_partida: [{ vacia: 'manos' }],
      },
      cuerpo: { forma: 'texto', texto: '{a}-{b}' },
      pantalla: [
        grande('¡Gana {ganador}!', { tono: 'luz', si: 'gana > 0' }),
        { tipo: 'texto', texto: "{cuenta(manos) == 0 ? 'Mano 1. Sortead quién lanza el boliche' : 'Mano ' + (cuenta(manos) + 1) + '. Lanza el boliche ' + (manos[-1].equipo == 1 ? uno : dos)}", si: 'gana == 0' },
        ...[['uno', 'mano_del_primero', 'verde'], ['dos', 'mano_del_segundo', 'azul']].flatMap(([n, haz, tono]) => [
          { tipo: 'texto', texto: `Puntos para {${n}}`, tono, si: 'gana == 0' }, { tipo: 'rejilla', de: '[1, 2, 3, 4, 5, 6]', columnas: 6, tono: `'${tono}'`, toca: haz, si: 'gana == 0' },
        ]),
        boton('Otra partida', 'otra_partida', { estilo: 'principal', si: 'gana > 0' }),
        boton('Deshacer la última mano', 'deshacer', { activo: 'cuenta(manos) > 0' }),
        { ...fila({ tipo: 'cifra', etiqueta: 'Partidas de {uno}', valor: 'victorias_uno' }, { tipo: 'cifra', etiqueta: 'Partidas de {dos}', valor: 'victorias_dos' }), si: 'victorias_uno + victorias_dos > 0' },
        { tipo: 'grupo', titulo: 'La partida', piezas: [nombres('Un equipo', 'El otro'), contador('meta', 'Puntos para ganar', 5, 21), boton('Empezar de cero', 'otra_partida', { estilo: 'suave' })] },
      ],
      como_se_usa: 'Al acabar cada mano, toca cuántos puntos se lleva el equipo que la gana.',
    },
    pruebas: [
      { con: { uno: 'Pueblo', dos: 'Forasteros' }, lee: ['Pueblo', 'Forasteros', 'Sortead'], pasos: [{ casilla: 5 }, { lee: ['6-0', 'Mano 2. Lanza el boliche Pueblo'] }, { casilla: 2, rejilla: 1 }, { lee: ['6-3', 'boliche Forasteros'] }, { casilla: 5 }, { lee: ['12-3'] }, { casilla: 2 }, { lee: ['13-3', '¡Gana Pueblo!', 'Partidas de Pueblo: 1', { efecto: 'celebra' }] }, { pulsa: 'Deshacer la última mano' }, { lee: ['12-3', { no: 'Partidas de' }] }, { casilla: 0 }, { pulsa: 'Otra partida' }, { lee: ['0-0', 'Partidas de Pueblo: 1'] }] },
    ],
  },
  {
    id: 'porra_partido',
    pide: ['Haz una porra para el partido', 'Porra del Madrid contra el Barça a dos euros', 'Apunta lo que apuesta cada uno al resultado', 'Quién ha acertado el resultado del partido', 'Quiniela entre amigos para la final', 'La porra de la oficina', 'Cada uno dice un marcador y el que acierte se lleva el bote'],
    para: 'Porra entre amigos para un partido: el resultado que dice cada uno, el bote y quién acierta. El resultado se pone a mano.',
    ajusta: { uno: 'el equipo de casa', dos: 'el otro equipo', precio: 'euros que pone cada uno', porras: 'lo que dice cada uno: [{"nombre":"Ana","a":2,"b":1}]' },
    invento: {
      nombre: 'Porra del partido', icono: '🔮', resumen: 'Pronósticos, bote y quién acierta',
      datos: { uno: 'Local', dos: 'Visitante', precio: 2, porras: [], goles_a: 0, goles_b: 0, acabado: false },
      calculos: {
        bote: 'cuenta(porras) * precio',
        exactos: 'filtra(porras, a == goles_a y b == goles_b)',
        signo: 'goles_a > goles_b ? 1 : goles_a < goles_b ? -1 : 0',
        cerca: 'filtra(porras, (a > b ? 1 : a < b ? -1 : 0) == signo)',
        distancia: 'min(cerca, abs(a - goles_a) + abs(b - goles_b))',
        ganan: 'cuenta(exactos) > 0 ? exactos : filtra(cerca, abs(a - goles_a) + abs(b - goles_b) == distancia)',
      },
      acciones: { ver_quien_gana: [{ pon: 'acabado', valor: 'verdadero' }, { si: 'cuenta(ganan) > 0', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Gana {junta(ganan.nombre)}!' }], sino: [{ suena: 'mal' }] }], abrir_otra_vez: [{ pon: 'acabado', valor: 'falso' }], otra_porra: cero('porras', 'goles_a', 'goles_b', 'acabado') },
      cuerpo: { forma: 'texto', texto: "{acabado ? goles_a + '-' + goles_b : euros(bote)}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', tono: 'luz', si: 'acabado', texto: "{cuenta(ganan) == 0 ? 'No acierta nadie' : cuenta(ganan) == 1 ? '¡Gana ' + ganan[0].nombre + '!' : '¡Ganan ' + junta(ganan.nombre) + '!'}" },
        { tipo: 'texto', si: 'acabado', texto: "{cuenta(ganan) == 0 ? 'Cada uno recupera sus ' + euros(precio) : (cuenta(exactos) > 0 ? 'Resultado exacto. ' : 'Nadie dijo el exacto: gana lo más parecido. ') + (cuenta(ganan) > 1 ? 'Tocan a ' + euros(bote / cuenta(ganan)) + ' cada uno' : 'Se lleva ' + euros(bote))}" },
        { tipo: 'texto', estilo: 'titulo', texto: '{uno} - {dos}', si: 'no acabado' },
        { tipo: 'formulario', si: 'no acabado', campos: [{ id: 'nombre', etiqueta: 'Quién' }, { id: 'a', etiqueta: 'Goles del primero', tipo: 'numero' }, { id: 'b', etiqueta: 'Goles del segundo', tipo: 'numero' }], boton: 'Apuntar', en: 'porras' },
        { tipo: 'lista', de: 'porras', texto: '{nombre}', derecha: '{a}-{b}', tono: "acabado y contiene(ganan.nombre, nombre) ? 'luz' : 'normal'", quitar: true, vacia: 'Nadie ha apostado todavía' },
        { tipo: 'grupo', titulo: 'Resultado final', si: 'cuenta(porras) > 0', piezas: [fila(contador('goles_a', '{uno}', 0, 30), contador('goles_b', '{dos}', 0, 30)), boton('Ver quién gana', 'ver_quien_gana', { estilo: 'principal', si: 'no acabado' }), fila(boton('Corregir', 'abrir_otra_vez', { si: 'acabado' }), boton('Otra porra', 'otra_porra', { si: 'acabado' }))] },
        { tipo: 'grupo', titulo: 'La porra', si: 'no acabado', piezas: [nombres('Juega en casa', 'Contra'), contador('precio', 'Euros por persona', 0, 100)] },
      ],
      como_se_usa: 'Dime «Ana dice dos a uno» y, cuando acabe el partido, pon el resultado.',
    },
    pruebas: [
      { con: { uno: 'Madrid', dos: 'Barça', precio: 5 }, lee: ['Madrid - Barça', '0 €'],
        pasos: [{ envia: 'Apuntar', valores: { nombre: 'Ana', a: 2, b: 1 } }, { envia: 'Apuntar', valores: { nombre: 'Luis', a: 0, b: 0 } }, { envia: 'Apuntar', valores: { nombre: 'Eva', a: 3, b: 0 } }, { lee: ['15 €'] }, { pon: 'Madrid', valor: 2 }, { pon: 'Barça', valor: 1 }, { pulsa: 'Ver quién gana' }, { lee: ['¡Gana Ana!', 'Resultado exacto', 'Se lleva 15 €', { efecto: 'celebra' }] },
          // 3-1: nadie exacto; Ana a 1 gol y Eva a 1 gol
          { pon: 'Madrid', valor: 3 }, { lee: ['¡Ganan Ana, Eva!', '7,50 € cada uno'] }, { pon: 'Barça', valor: 4 }, { lee: ['No acierta nadie', 'recupera sus 5 €'] }, { pulsa: 'Otra porra' }, { lee: ['Nadie ha apostado todavía'] }] },
    ],
  },
  {
    id: 'intervalos_hiit',
    pide: ['Un temporizador Tabata', 'Entreno HIIT de 30 segundos y 15 de descanso', 'Avísame de cada cambio: 20 segundos fuerte, 10 suave, 8 rondas', 'Circuito en casa de burpees, sentadillas y plancha', 'Temporizador de intervalos para entrenar', 'Series con descanso y que vaya cantando los ejercicios', 'Diez minutos de cardio intenso por rondas', 'Asaltos de boxeo de tres minutos'],
    para: 'Temporizador por rondas de trabajo y descanso (HIIT, Tabata, circuitos, asaltos), con los ejercicios si se quiere. No apunta pesos.',
    ajusta: { trabajo: 'segundos de trabajo', descanso: 'segundos de descanso', rondas: 'cuántas rondas', ejercicios: 'ejercicios en orden, si los dicen: ["Burpees","Sentadillas"]' },
    invento: {
      nombre: 'Intervalos', icono: '🔥', resumen: 'Rondas de trabajo y descanso con avisos',
      datos: { trabajo: 20, descanso: 10, rondas: 8, ejercicios: [], ronda: 1, fase: 'listo' },
      calculos: {
        toca_: "cuenta(ejercicios) > 0 ? ejercicios[resto(ronda - 1, cuenta(ejercicios))] : 'Dale fuerte'",
        luego: "cuenta(ejercicios) > 0 ? ejercicios[resto(ronda, cuenta(ejercicios))] : ''",
        titulo_: "fase == 'listo' ? 'Prepárate' : fase == 'fin' ? '¡Terminado!' : fase == 'descanso' ? 'Descansa' : toca_",
        total: 'rondas * trabajo + (rondas - 1) * descanso',
      },
      cronos: { tiempo: { segundos: "fase == 'descanso' ? descanso : fase == 'listo' ? 5 : trabajo", al_terminar: 'siguiente' } },
      acciones: {
        empezar: [{ si: "fase == 'fin'", haz: 'de_cero' }, { crono: 'tiempo', orden: 'empieza' }],
        pausar: [{ crono: 'tiempo', orden: 'para' }],
        de_cero: [{ pon: 'fase', valor: "'listo'" }, { pon: 'ronda', valor: '1' }, { crono: 'tiempo', orden: 'reinicia' }],
        siguiente: [
          { crono: 'tiempo', orden: 'reinicia' },
          { si: "fase == 'trabajo' y ronda >= rondas", haz: [{ pon: 'fase', valor: "'fin'" }, { celebra: true }, { suena: 'fanfarria' }, { di: '¡Terminado! Buen trabajo' }], sino: [
            { si: "fase == 'fin'", haz: [], sino: [
              { si: "fase == 'trabajo' y descanso > 0", haz: [{ pon: 'fase', valor: "'descanso'" }, { di: "Descansa{luego != '' ? '. Luego, ' + luego : ''}" }], sino: [{ si: "fase != 'listo'", haz: [suma('ronda')] }, { pon: 'fase', valor: "'trabajo'" }, { di: '{toca_}' }] },
              { suena: 'campana' }, { vibra: true }, { crono: 'tiempo', orden: 'empieza' },
            ] },
          ] },
        ],
      },
      cuerpo: { forma: 'reloj', crono: 'tiempo' },
      pantalla: [
        grande('{titulo_}', { tono: "fase == 'descanso' ? 'azul' : 'luz'" }),
        { tipo: 'crono', crono: 'tiempo', etiqueta: 'Ronda {ronda} de {rondas}', botones: false, si: "fase != 'fin'" },
        nota('Luego, {luego}', { si: "fase == 'descanso' y luego != ''" }),
        fila(boton("{fase == 'fin' ? 'Otra vez' : 'Empezar'}", 'empezar', { estilo: 'principal', si: 'no en_marcha(tiempo)' }), boton('Pausa', 'pausar', { estilo: 'principal', si: 'en_marcha(tiempo)' }), boton('Saltar', 'siguiente', { activo: "fase != 'fin'" }), boton('De cero', 'de_cero')),
        { tipo: 'grupo', titulo: 'Entreno de {duracion(total)}', piezas: [
          contador('trabajo', 'Segundos de trabajo', 5, 600, 5), contador('descanso', 'Segundos de descanso', 0, 300, 5), contador('rondas', 'Rondas', 1, 50),
          { tipo: 'lista', de: 'ejercicios', texto: '{fila}', quitar: true, vacia: 'Si quieres que cante los ejercicios, añádelos' },
          { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Ejercicio' }], boton: 'Añadir', al_enviar: [{ anade: 'ejercicios', valor: 'nuevo' }] },
        ] },
      ],
      como_se_usa: 'Dale a empezar y te voy cantando cada cambio.',
    },
    pruebas: [
      { con: { trabajo: 30, descanso: 15, rondas: 2, ejercicios: ['Burpees', 'Plancha'] }, lee: ['Prepárate', 'Ronda 1 de 2', 'Entreno de 01:15', 'Burpees'],
        pasos: [{ pulsa: 'Empezar' }, { espera: 5 }, { lee: ['Burpees', '00:30', { efecto: 'suena' }] }, { espera: 30 }, { lee: ['Descansa', '00:15', 'Luego, Plancha'] }, { espera: 15 }, { lee: ['Plancha', 'Ronda 2 de 2'] }, { espera: 30 }, { lee: ['¡Terminado!', { efecto: 'celebra' }] }, { pulsa: 'Otra vez' }, { lee: ['Prepárate', 'Ronda 1 de 2'] }] },
      { con: { descanso: 0, rondas: 2 }, pasos: [{ pulsa: 'Empezar' }, { espera: 25 }, { lee: ['Ronda 2 de 2', { no: 'Descansa' }] }] },
    ],
  },
  {
    id: 'pesas_progresion',
    pide: ['Apunta los pesos que levanto en el gimnasio', 'Cuánto peso me toca hoy en press de banca', 'Llevar la progresión de sentadilla y peso muerto', 'Registro de mis marcas en el gym', 'Quiero ir subiendo peso poco a poco', 'La última vez hice 60 kilos por 8, ¿cuánto pongo hoy?', 'Diario de pesas por ejercicio'],
    para: 'Registro de kilos y repeticiones por ejercicio que dice cuánto poner la próxima vez. Para calcular el máximo a una repetición, el de fuerza máxima.',
    ajusta: { ejercicios: 'ejercicios que hace: ["Press de banca","Sentadilla"]', marcas: 'lo que ya ha hecho: [{"que":"Sentadilla","kilos":60,"reps":8}]', ver: 'ejercicio del que habla', reps_max: 'repeticiones a las que se sube el peso', salto: 'kilos que se suben cada vez' },
    invento: {
      nombre: 'Progresión de pesas', icono: '🏋️', resumen: 'Lo que levantas y cuánto te toca la próxima vez',
      datos: { ejercicios: ['Sentadilla', 'Press de banca', 'Peso muerto', 'Press militar', 'Remo'], ver: 'Sentadilla', marcas: [], reps_min: 8, reps_max: 12, salto: 2.5 },
      calculos: {
        suyas: 'filtra(marcas, que == ver)', ultima: 'suyas[-1]', hay: 'cuenta(suyas) > 0',
        sube: 'hay y ultima.reps >= reps_max',
        toca_kilos: 'hay ? ultima.kilos + (sube ? salto : 0) : 0', toca_reps: 'hay ? (sube ? reps_min : ultima.reps + 1) : reps_min',
      },
      cuerpo: { forma: 'texto', texto: "{hay ? num(toca_kilos) + ' kg' : '¿Kg?'}" },
      pantalla: [
        { tipo: 'opciones', dato: 'ver', opciones: 'ejercicios' },
        { tipo: 'texto', tono: 'luz', texto: "{no hay ? 'Apunta tu primera serie y te digo cuánto poner la próxima vez' : sube ? 'Hoy toca subir: ' + num(toca_kilos) + ' kg, al menos ' + toca_reps + ' repeticiones' : 'Hoy, los mismos ' + num(toca_kilos) + ' kg y a por ' + toca_reps + ' repeticiones'}" },
        { tipo: 'formulario', campos: [{ id: 'kilos', etiqueta: 'Kilos', tipo: 'numero' }, { id: 'reps', etiqueta: 'Repeticiones', tipo: 'numero' }], boton: 'Apuntar', al_enviar: [{ si: 'kilos > max(suyas, kilos) y hay', haz: [{ celebra: true }, { di: '¡Récord en {ver}!' }] }, { anade: 'marcas', fila: { que: 'ver', kilos: 'max(kilos, 0)', reps: 'max(reps, 0)', dia: 'hoy()' } }] },
        { tipo: 'grafico', forma: 'linea', de: 'suyas', etiqueta: '{fecha(dia)}', valor: 'kilos', texto: '{num(kilos)} kg', si: 'cuenta(suyas) > 1' },
        { tipo: 'lista', de: 'invierte(suyas)', texto: '{num(kilos)} kg × {reps}', detalle: "{fecha(dia)}", quitar: true, vacia: 'Aún no hay nada de {ver}' },
        { tipo: 'grupo', titulo: 'Cómo subes', piezas: [
          contador('reps_min', 'Repeticiones al subir peso', 1, 30), contador('reps_max', 'Subo al llegar a', 1, 50), { tipo: 'opciones', dato: 'salto', etiqueta: 'Kilos que subo', opciones: [{ texto: '1', valor: 1 }, { texto: '2,5', valor: 2.5 }, { texto: '5', valor: 5 }, { texto: '10', valor: 10 }] },
          { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Otro ejercicio' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(ejercicios, nuevo)', haz: [{ anade: 'ejercicios', valor: 'nuevo' }] }, { pon: 'ver', valor: 'nuevo' }] },
        ] },
      ],
      como_se_usa: 'Dime «sentadilla, 60 kilos por 8» y te digo qué toca la próxima vez.',
    },
    pruebas: [
      { con: { ver: 'Press de banca' }, lee: ['Apunta tu primera serie'], pasos: [{ envia: 'Apuntar', valores: { kilos: 60, reps: 8 } }, { lee: ['60 kg', 'a por 9 repeticiones', '60 kg × 8'] }, { envia: 'Apuntar', valores: { kilos: 60, reps: 12 } }, { lee: ['62,5 kg', 'Hoy toca subir', 'al menos 8 repeticiones'] }, { envia: 'Apuntar', valores: { kilos: 62.5, reps: 8 } }, { lee: [{ efecto: 'celebra' }] }, { pon: '', valor: 'Remo' }, { lee: ['Aún no hay nada de Remo'] }] },
      { con: { marcas: [{ que: 'Sentadilla', kilos: 100, reps: 12 }], salto: 5 }, lee: ['105 kg', 'Hoy toca subir'], pasos: [{ quita: '100 kg' }, { lee: ['Apunta tu primera serie'] }] },
    ],
  },
  {
    id: 'fuerza_maxima',
    pide: ['Calcula mi 1RM', 'Cuál es mi máximo en press de banca si hago 80 kilos por 5', 'Repetición máxima', 'Porcentajes del máximo para entrenar', 'Qué discos pongo en la barra', 'Cuánto es el 80 por ciento de mi máximo en sentadilla'],
    para: 'Calcula la fuerza máxima (1RM) a partir de un peso y sus repeticiones, con la tabla de porcentajes y los discos. No guarda entrenos.',
    ajusta: { kilos: 'kilos levantados', reps: 'repeticiones hechas', barra: 'lo que pesa la barra' },
    invento: {
      nombre: 'Tu fuerza máxima', icono: '💪', resumen: 'Tu máximo estimado y los pesos para entrenar',
      datos: { kilos: 60, reps: 5, barra: 20 },
      calculos: { maximo: 'reps <= 1 ? kilos : kilos * (1 + reps / 30)' },
      cuerpo: { forma: 'texto', texto: '{num(redondea(maximo * 2) / 2)} kg' },
      pantalla: [
        nota('Lo que podrías levantar una sola vez, aproximadamente'),
        contador('kilos', 'Kilos', 1, 500, 2.5), contador('reps', 'Repeticiones que haces', 1, 12),
        { tipo: 'tabla', de: '[[95, 2], [90, 4], [85, 6], [80, 8], [75, 10], [70, 12], [60, 20]]', columnas: [{ titulo: 'Parte', texto: '{fila[0]} %' }, { titulo: 'Kilos', texto: '{num(redondea(maximo * fila[0] / 250) * 2.5)}' }, { titulo: 'Veces', texto: '{fila[1]}' }, { titulo: 'Discos por lado', texto: "{redondea(maximo * fila[0] / 250) * 2.5 > barra ? num((redondea(maximo * fila[0] / 250) * 2.5 - barra) / 2) + ' kg' : 'solo barra'}" }] },
        contador('barra', 'La barra pesa', 0, 30, 2.5),
        nota('Es una estimación: con pocas repeticiones acierta más. Prueba tu máximo solo con alguien al lado.'),
      ],
      como_se_usa: 'Dime cuántos kilos y cuántas repeticiones, y te saco el máximo.',
    },
    pruebas: [
      // 80 × (1 + 5/30) = 93,33 → 93,5. El 80 % son 74,67 → 75; (75 − 20) / 2 = 27,5
      { con: { kilos: 80, reps: 5 }, lee: ['93,5 kg', '80 % | 75 | 8 | 27,5 kg', '60 % | 55 | 20 | 17,5 kg'], pasos: [{ pon: 'Repeticiones que haces', valor: 1 }, { lee: ['(cuerpo: texto 80 kg)'] }] },
      { con: { kilos: 25, reps: 1 }, lee: ['60 % | 15 | 20 | solo barra'] },
    ],
  },
  {
    id: 'ritmo_carrera',
    pide: ['A qué ritmo tengo que correr para hacer 10 kilómetros en 50 minutos', 'Calculadora de ritmo de carrera', 'Quiero bajar de dos horas en la media maratón', 'Cuánto tardo en un maratón a 5 y medio el kilómetro', 'Minutos por kilómetro y velocidad', 'Tabla de parciales para la carrera del domingo', 'Pasar de kilómetros por hora a ritmo'],
    para: 'Correr: ritmo por kilómetro, velocidad, tiempo final y parciales de una distancia. Para empezar a correr desde cero, el plan de 5 kilómetros.',
    ajusta: { km: 'distancia en km (media: 21.0975, maratón: 42.195)', se: 'lo que se sabe: «Tiempo» o «Ritmo»', horas: 'horas de la marca', minutos: 'minutos de la marca', segundos: 'segundos de la marca', ritmo_min: 'minutos por km', ritmo_seg: 'segundos por km' },
    invento: {
      nombre: 'Ritmo de carrera', icono: '🏃', resumen: 'Ritmo, tiempo final y parciales',
      datos: { km: 10, se: 'Tiempo', horas: 0, minutos: 50, segundos: 0, ritmo_min: 5, ritmo_seg: 0 },
      calculos: {
        por_km: "se == 'Ritmo' ? ritmo_min * 60 + ritmo_seg : km > 0 ? (horas * 3600 + minutos * 60 + segundos) / km : 0",
        total: "por_km * km",
      },
      cuerpo: { forma: 'texto', texto: "{se == 'Ritmo' ? duracion(redondea(total)) : duracion(redondea(por_km))}" },
      pantalla: [
        nota("{se == 'Ritmo' ? 'Es lo que tardarás en ' + num(km) + ' km' : 'Minutos por kilómetro para hacer ' + num(km) + ' km en ' + duracion(total)}"),
        { tipo: 'opciones', dato: 'km', etiqueta: 'Distancia', opciones: [{ texto: '5 km', valor: 5 }, { texto: '10 km', valor: 10 }, { texto: 'Media', valor: 21.0975 }, { texto: 'Maratón', valor: 42.195 }] },
        { tipo: 'opciones', dato: 'se', etiqueta: 'Lo que sabes', opciones: [{ texto: 'El tiempo', valor: 'Tiempo' }, { texto: 'El ritmo', valor: 'Ritmo' }] },
        { ...fila({ tipo: 'campo', dato: 'horas', formato: 'numero', etiqueta: 'Horas' }, { tipo: 'campo', dato: 'minutos', formato: 'numero', etiqueta: 'Minutos' }), si: "se == 'Tiempo'" },
        { ...fila({ tipo: 'campo', dato: 'ritmo_min', formato: 'numero', etiqueta: 'Minutos por km' }, { tipo: 'campo', dato: 'ritmo_seg', formato: 'numero', etiqueta: 'Segundos' }), si: "se == 'Ritmo'" },
        { tipo: 'campo', dato: 'segundos', formato: 'numero', etiqueta: 'Segundos', si: "se == 'Tiempo'" },
        { tipo: 'cifra', etiqueta: 'Velocidad', valor: "por_km > 0 ? num(3600 / por_km, 1) + ' km/h' : '0'" },
        { tipo: 'grupo', titulo: 'Por dónde tienes que pasar', piezas: [
          { tipo: 'tabla', de: 'une(rango(1, max(1, min(suelo(km), 100))), km > suelo(km) ? [km] : [])', columnas: [{ titulo: 'Kilómetro', texto: '{num(fila)}' }, { titulo: 'Tiempo', texto: '{duracion(redondea(fila * por_km))}' }] },
          { tipo: 'campo', dato: 'km', formato: 'numero', etiqueta: 'Otra distancia, en kilómetros' },
        ] },
      ],
      como_se_usa: 'Dime la distancia y el tiempo que quieres hacer, y te doy el ritmo.',
    },
    pruebas: [
      { con: { km: 10, minutos: 50 }, lee: ['(cuerpo: texto 05:00)', '12,0 km/h', '3 | 15:00', '10 | 50:00'], pasos: [{ pon: 'Minutos', valor: 45 }, { lee: ['(cuerpo: texto 04:30)', '13,3 km/h'] }] },
      // maratón a 5:30 → 330 × 42,195 = 13.924,35 s = 3:52:04
      { con: { km: 42.195, se: 'Ritmo', ritmo_min: 5, ritmo_seg: 30 }, lee: ['(cuerpo: texto 3:52:04)', '10 | 55:00', '10,9 km/h'], pasos: [{ pon: 'Otra distancia, en kilómetros', valor: 0 }, { lee: ['(cuerpo: texto 00:00)'] }] },
      // media en 2 h: 7200 / 21,0975 = 341,3 s = 5:41
      { con: { km: 21.0975, horas: 2, minutos: 0 }, lee: ['(cuerpo: texto 05:41)'] },
    ],
  },
  {
    id: 'rutina_fuerza',
    pide: ['Hazme una rutina de fuerza', 'Rutina de gimnasio de tres días', 'Ejercicios para casa sin material', 'Quiero ponerme fuerte, qué ejercicios hago', 'Tabla de ejercicios de cuerpo entero para principiantes', 'Entrenar con mi propio peso tres veces por semana', 'Qué toca hoy de rutina en el gym'],
    para: 'Rutina de fuerza de cuerpo entero en tres días, en casa sin material o en el gimnasio, para ir marcando las series con su descanso.',
    ajusta: { donde: '«Casa» o «Gimnasio»', descanso: 'segundos de descanso entre series' },
    invento: {
      nombre: 'Rutina de fuerza', icono: '🏋️', resumen: 'Tres días de cuerpo entero, serie a serie',
      datos: {
        donde: 'Casa', dia: 1, descanso: 90,
        plan: Object.entries({
          Casa: [
            [['Sentadillas', 3, '12 a 15'], ['Flexiones (de rodillas si hace falta)', 3, '8 a 12'], ['Puente de glúteos', 3, '15'], ['Remo con mochila', 3, '12 por brazo'], ['Plancha', 3, '30 segundos']],
            [['Zancadas atrás', 3, '10 por pierna'], ['Flexiones en pica para hombros', 3, '6 a 10'], ['Peso muerto a una pierna', 3, '10 por pierna'], ['Fondos en una silla firme', 3, '8 a 12'], ['Bicho muerto, abdomen', 3, '10 por lado']],
            [['Sentadilla búlgara', 3, '8 por pierna'], ['Flexiones con manos juntas', 3, '6 a 10'], ['Puente a una pierna', 3, '10 por pierna'], ['Superman, espalda', 3, '12'], ['Plancha lateral', 3, '20 segundos por lado']],
          ],
          Gimnasio: [
            [['Sentadilla con barra', 3, '8 a 10'], ['Press de banca', 3, '8 a 10'], ['Remo con barra', 3, '8 a 10'], ['Curl femoral', 3, '12'], ['Plancha', 3, '40 segundos']],
            [['Peso muerto rumano', 3, '8 a 10'], ['Press militar', 3, '8 a 10'], ['Jalón al pecho', 3, '10 a 12'], ['Prensa de piernas', 3, '10 a 12'], ['Elevaciones de piernas', 3, '10 a 12']],
            [['Zancadas con mancuernas', 3, '10 por pierna'], ['Press inclinado con mancuernas', 3, '10'], ['Remo en polea', 3, '10 a 12'], ['Empuje de cadera', 3, '10'], ['Elevaciones laterales', 3, '12 a 15']],
          ],
        }).flatMap(([sitio, dias]) => dias.flatMap((d, i) => d.map(([que, series, reps]) => ({ sitio, dia_: i + 1, que, series, reps, hechas: 0 })))),
      },
      calculos: { hoy_toca: 'filtra(plan, sitio == donde y dia_ == dia)', series_hechas: 'suma(hoy_toca, hechas)', series_total: 'suma(hoy_toca, series)' },
      cronos: { pausa_: { segundos: 'descanso', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'Siguiente serie' }] } },
      acciones: {
        serie_hecha: [{ si: 'no vacio(fila) y hechas < series', haz: [
          { pon: 'plan', fila: 'fila', campo: 'hechas', valor: 'hechas + 1' }, { crono: 'pausa_', orden: 'reinicia' },
          { si: 'series_hechas >= series_total', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Día completado! Descansa mañana' }], sino: [{ crono: 'pausa_', orden: 'empieza' }] },
        ] }],
        dia_siguiente: [{ cada: 'hoy_toca', haz: [{ pon: 'plan', fila: 'fila', campo: 'hechas', valor: '0' }] }, { crono: 'pausa_', orden: 'reinicia' }, { pon: 'dia', valor: 'resto(dia, 3) + 1' }],
        borrar_series: [{ cada: 'hoy_toca', haz: [{ pon: 'plan', fila: 'fila', campo: 'hechas', valor: '0' }] }, { crono: 'pausa_', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'medidor', valor: 'series_hechas', max: 'series_total', texto: '{series_hechas} de {series_total} series' },
      pantalla: [
        { tipo: 'opciones', dato: 'dia', opciones: [{ texto: 'Día 1', valor: 1 }, { texto: 'Día 2', valor: 2 }, { texto: 'Día 3', valor: 3 }] },
        { tipo: 'crono', crono: 'pausa_', etiqueta: 'Descanso', botones: false, si: 'en_marcha(pausa_)' },
        { tipo: 'lista', de: 'hoy_toca', texto: '{que}', detalle: '{series} series de {reps}', derecha: "{hechas >= series ? 'Hecho' : hechas + '/' + series}", tono: "hechas >= series ? 'verde' : 'normal'", toca: 'serie_hecha' },
        nota('Toca un ejercicio cada vez que acabes una serie. Calienta cinco minutos antes.'),
        fila(boton('Pasar al otro día', 'dia_siguiente'), boton('Borrar series', 'borrar_series', { activo: 'series_hechas > 0' })),
        { tipo: 'opciones', dato: 'donde', etiqueta: 'Dónde entrenas', opciones: ['Casa', 'Gimnasio'] },
        contador('descanso', 'Segundos de descanso', 15, 300, 15),
      ],
      como_se_usa: 'Toca el ejercicio al acabar cada serie y te cronometro el descanso.',
    },
    pruebas: [
      { con: { donde: 'Gimnasio', descanso: 60 }, lee: ['Sentadilla con barra', '0 de 15 series', { no: 'Zancadas atrás' }],
        pasos: [{ toca: 'Press de banca' }, { lee: ['1/3', 'Descanso: 01:00 (en marcha)', '1 de 15 series'] }, { espera: 60 }, { lee: [{ efecto: 'di' }, { no: 'en marcha' }] }, ...veces(3, { toca: 'Press de banca' }), { lee: ['Hecho', '3 de 15 series'] }, ...['Sentadilla con barra', 'Remo con barra', 'Curl femoral', 'Plancha'].flatMap((x) => veces(3, { toca: x })), { lee: ['15 de 15 series', { efecto: 'celebra' }] }, { pulsa: 'Pasar al otro día' }, { lee: ['Peso muerto rumano', '0 de 15 series'] }] },
      { con: { donde: 'Casa' }, lee: ['Flexiones'], pasos: [{ pon: '', valor: 3 }, { lee: ['Sentadilla búlgara'] }] },
    ],
  },
  {
    id: 'plan_5km',
    pide: ['Quiero empezar a correr', 'Plan para correr 5 kilómetros desde cero', 'Programa de correr y andar para principiantes', 'De cero a cinco kilómetros en nueve semanas', 'Nunca he corrido, prepárame para una carrera de 5K', 'Cuántos minutos corro hoy según el plan', 'Entrenamiento para mi primera carrera popular'],
    para: 'Plan de nueve semanas, tres días por semana, para pasar de no correr a correr 30 minutos seguidos (unos 5 km), guiado con avisos de correr y andar.',
    ajusta: { sesion: 'por qué sesión va, de 1 a 27 (la semana 2 empieza en la 4)' },
    invento: {
      nombre: 'Correr 5 km desde cero', icono: '👟', resumen: 'Nueve semanas andando y corriendo, con avisos',
      datos: { sesion: 1, tramo: 0, empezada: false, tramos: SESIONES_5K },
      calculos: {
        hoy_: 'tramos[limita(sesion, 1, 27) - 1]', semana: 'suelo((limita(sesion, 1, 27) - 1) / 3) + 1', dia: 'resto(sesion - 1, 3) + 1', acabado: 'sesion > 27',
        corre: 'resto(tramo, 2) == 1', min_corriendo: 'suma(hoy_, resto(indice, 2) == 1 ? fila : 0) / 60', min_total: 'suma(hoy_) / 60',
      },
      cronos: { tiempo: { segundos: 'hoy_[tramo]', al_terminar: 'siguiente_tramo' } },
      acciones: {
        empezar: [{ si: 'no acabado', haz: [{ si: 'no empezada', haz: [{ di: 'Empieza andando a buen paso' }] }, { pon: 'empezada', valor: 'verdadero' }, { crono: 'tiempo', orden: 'empieza' }] }],
        pausar: [{ crono: 'tiempo', orden: 'para' }],
        siguiente_tramo: [{ si: 'no acabado', haz: [
          { crono: 'tiempo', orden: 'reinicia' },
          { si: 'tramo + 1 >= cuenta(hoy_)', haz: 'sesion_hecha', sino: [suma('tramo'), { pon: 'empezada', valor: 'verdadero' }, { suena: 'campana' }, { vibra: true }, { di: "{corre ? 'Corre' : 'Anda'} {hoy_[tramo] < 120 ? hoy_[tramo] + ' segundos' : num(hoy_[tramo] / 60) + ' minutos'}" }, { crono: 'tiempo', orden: 'empieza' }] },
        ] }],
        sesion_hecha: [{ si: 'no acabado', haz: [{ crono: 'tiempo', orden: 'reinicia' }, { vacia: 'tramo' }, { vacia: 'empezada' }, suma('sesion'), { celebra: true }, { suena: 'fanfarria' }, { di: "{acabado ? '¡Plan terminado! Ya corres cinco kilómetros' : '¡Sesión hecha! Descansa un día'}" }] }],
        sesion_anterior: [{ crono: 'tiempo', orden: 'reinicia' }, { vacia: 'tramo' }, { vacia: 'empezada' }, { pon: 'sesion', valor: 'max(sesion - 1, 1)' }],
      },
      cuerpo: { forma: 'medidor', valor: 'sesion - 1', max: '27', texto: '{min(sesion - 1, 27)} de 27 sesiones' },
      pantalla: [
        grande("{acabado ? '¡Lo has conseguido!' : empezada ? (corre ? 'Corre' : 'Anda') : 'Semana ' + semana + ', día ' + dia}", { tono: "empezada y corre ? 'luz' : 'normal'" }),
        { tipo: 'texto', si: 'no empezada y no acabado', texto: 'Corres {num(min_corriendo)} de {num(min_total)} minutos. Lo demás, andando.' },
        { tipo: 'crono', crono: 'tiempo', etiqueta: 'Tramo {tramo + 1} de {cuenta(hoy_)}', botones: false, si: 'empezada' },
        fila(boton("{empezada ? 'Seguir' : 'Empezar sesión'}", 'empezar', { estilo: 'principal', si: 'no en_marcha(tiempo)', activo: 'no acabado' }), boton('Pausa', 'pausar', { estilo: 'principal', si: 'en_marcha(tiempo)' }), boton('Saltar tramo', 'siguiente_tramo', { si: 'empezada' })),
        { tipo: 'grupo', titulo: 'La sesión', si: 'no acabado', piezas: [
          { tipo: 'lista', de: 'hoy_', texto: "{resto(indice, 2) == 1 ? 'Correr' : 'Andar'}", derecha: "{duracion(fila)}", tono: "empezada y indice == tramo ? 'luz' : resto(indice, 2) == 1 ? 'verde' : 'normal'" },
        ] },
        fila(boton('Sesión anterior', 'sesion_anterior', { activo: 'sesion > 1' }), boton('Ya la hice', 'sesion_hecha', { activo: 'no acabado' })),
        nota('Tres días por semana, con uno de descanso en medio. Si una semana se te hace dura, repítela.'),
      ],
      como_se_usa: 'Dale a empezar y te aviso de cuándo correr y cuándo andar.',
    },
    pruebas: [
      // semana 1: 5 min + 8 × (1 min corriendo) con 7 × 1,5 min andando + 5 min = 28,5 min
      { lee: ['Semana 1, día 1', 'Corres 8 de 28,5 minutos'], pasos: [{ pulsa: 'Empezar sesión' }, { espera: 300 }, { lee: ['Corre', '01:00', 'Tramo 2 de 17', { efecto: 'di' }] }, { espera: 60 }, { lee: ['Anda', '01:30'] }, { espera: 1350 }, { lee: ['Semana 1, día 2', '1 de 27 sesiones', { efecto: 'celebra' }] }] },
      { con: { sesion: 27 }, lee: ['Semana 9, día 3', 'Corres 30 de 40 minutos'], pasos: [{ pulsa: 'Ya la hice' }, { lee: ['¡Lo has conseguido!', '27 de 27 sesiones'] }, { pulsa: 'Sesión anterior' }, { lee: ['Semana 9, día 3'] }] },
      { con: { sesion: 4 }, lee: ['Semana 2, día 1', 'Corres 9 de 29 minutos'] },
    ],
  },
  {
    id: 'natacion',
    pide: ['Cuenta los largos que nado', 'Voy a la piscina, quiero hacer mil metros', 'Contador de largos de piscina de 25', 'Cuántos metros llevo nadando', 'Apunta mis sesiones de natación', 'Ritmo cada cien metros nadando', 'Cuántos largos son dos kilómetros'],
    para: 'Natación: largos, metros, tiempo y ritmo por cien metros, con una meta y las sesiones guardadas.',
    ajusta: { meta: 'metros que quiere nadar', piscina: 'metros que mide la piscina: 25 o 50' },
    invento: {
      nombre: 'Largos de piscina', icono: '🏊', resumen: 'Largos, metros y ritmo hasta tu meta',
      datos: { piscina: 25, meta: 1000, largos: 0, sesiones: [] },
      calculos: { metros: 'largos * piscina', faltan: 'max(techo(meta / piscina) - largos, 0)', ritmo: 'metros > 0 ? lleva(tiempo) / metros * 100 : 0' },
      cronos: { tiempo: {} },
      acciones: {
        un_largo: [{ si: 'largos == 0', haz: [{ crono: 'tiempo', orden: 'empieza' }] }, suma('largos'), { haz: 'mira' }],
        ida_y_vuelta: [{ si: 'largos == 0', haz: [{ crono: 'tiempo', orden: 'empieza' }] }, suma('largos', 2), { haz: 'mira' }],
        mira: [{ si: 'metros >= meta y metros - piscina * 2 < meta', haz: [{ suena: 'fanfarria' }, { vibra: true }] }],
        quitar_un_largo: [{ pon: 'largos', valor: 'max(largos - 1, 0)' }],
        guardar_sesion: [{ si: 'largos > 0', haz: [{ anade: 'sesiones', al_principio: true, fila: { dia: 'hoy()', metros_: 'metros', segundos_: 'lleva(tiempo)' } }, { si: 'metros >= meta', haz: [{ celebra: true }] }, { vacia: 'largos' }, { crono: 'tiempo', orden: 'reinicia' }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'metros', max: 'meta', texto: '{num(metros)} de {num(meta)} metros' },
      pantalla: [
        fila(boton('Un largo', 'un_largo', { estilo: 'grande' }), boton('Ida y vuelta', 'ida_y_vuelta', { estilo: 'grande', tono: 'azul' })),
        { tipo: 'texto', texto: "{faltan == 0 ? '¡Meta cumplida!' : faltan == 1 ? 'Te falta 1 largo' : 'Te faltan ' + faltan + ' largos'}", tono: 'luz' },
        fila({ tipo: 'cifra', etiqueta: 'Largos', valor: 'largos' }, { tipo: 'cifra', etiqueta: 'Tiempo', valor: 'duracion(lleva(tiempo))' }, { tipo: 'cifra', etiqueta: 'Cada 100 m', valor: 'duracion(ritmo)' }),
        fila(boton('Quitar un largo', 'quitar_un_largo', { activo: 'largos > 0' }), boton('Acabar y guardar', 'guardar_sesion', { activo: 'largos > 0' })),
        contador('meta', 'Metros que quieres nadar', 100, 10000, 100),
        { tipo: 'opciones', dato: 'piscina', etiqueta: 'La piscina mide', opciones: [{ texto: '20 m', valor: 20 }, { texto: '25 m', valor: 25 }, { texto: '50 m', valor: 50 }] },
        { tipo: 'grupo', titulo: 'Tus sesiones', si: 'cuenta(sesiones) > 0', piezas: [{ tipo: 'lista', de: 'sesiones', texto: '{num(metros_)} metros', detalle: '{fecha(dia)}', derecha: '{duracion(segundos_)}', quitar: true }] },
      ],
      como_se_usa: 'Toca al acabar cada largo; el tiempo empieza con el primero.',
    },
    pruebas: [
      { con: { meta: 200, piscina: 25 }, lee: ['Te faltan 8 largos'], pasos: [{ pulsa: 'Ida y vuelta' }, { lee: ['50 de 200 metros', 'Te faltan 6 largos'] }, { espera: 180 }, { pulsa: 'Ida y vuelta' }, { lee: ['Cada 100 m: 03:00', 'Largos: 4'] }, { pulsa: 'Un largo' }, { pulsa: 'Quitar un largo' }, { pulsa: 'Ida y vuelta' }, { pulsa: 'Un largo' }, { lee: ['Te falta 1 largo'] }, { pulsa: 'Un largo' }, { lee: ['¡Meta cumplida!', { efecto: 'suena' }] }, { pulsa: 'Acabar y guardar' }, { lee: ['0 de 200 metros', '200 metros', '03:00', { efecto: 'celebra' }] }] },
      { con: { meta: 2000, piscina: 50 }, lee: ['Te faltan 40 largos'] },
    ],
  },
  {
    id: 'zonas_pulso',
    pide: ['Calcula mis zonas de pulso', 'A cuántas pulsaciones tengo que correr para quemar grasa', 'Cuál es mi frecuencia cardíaca máxima con 45 años', 'Zona 2, ¿qué pulsaciones son?', 'Zonas cardiacas para entrenar', 'Pulsaciones por edad para hacer ejercicio'],
    para: 'Pulsaciones máximas estimadas y las cinco zonas de entrenamiento según la edad y el pulso en reposo. No es un consejo médico.',
    ajusta: { edad: 'años', reposo: 'pulso en reposo, si lo sabe', maximo_propio: 'pulso máximo medido, si lo sabe (0 si no)' },
    invento: {
      nombre: 'Zonas de pulso', icono: '❤️', resumen: 'A cuántas pulsaciones entrenar cada cosa',
      datos: { edad: 40, reposo: 60, maximo_propio: 0, zona: 2 },
      calculos: {
        maximo: 'maximo_propio > 0 ? maximo_propio : redondea(208 - 0.7 * edad)',
        zonas: "[[1, 50, 'Muy suave', 'Calentar y recuperar'], [2, 60, 'Suave', 'Aguantar horas; puedes hablar'], [3, 70, 'Media', 'Mejorar el fondo; hablas a ratos'], [4, 80, 'Fuerte', 'Ganar velocidad; casi no hablas'], [5, 90, 'A tope', 'Solo en series cortas']]",
      },
      cuerpo: { forma: 'texto', texto: '{redondea(reposo + (maximo - reposo) * (40 + zona * 10) / 100)}-{redondea(reposo + (maximo - reposo) * (50 + zona * 10) / 100)}' },
      pantalla: [
        { tipo: 'texto', texto: 'Pulsaciones por minuto en la zona {zona}: {minusculas(zonas[zona - 1][2])}', tono: 'luz' },
        { tipo: 'lista', de: 'zonas', texto: '{fila[0]}. {fila[2]}', detalle: '{fila[3]}', derecha: '{redondea(reposo + (maximo - reposo) * fila[1] / 100)} a {redondea(reposo + (maximo - reposo) * (fila[1] + 10) / 100)}', tono: "['azul', 'verde', 'amarillo', 'rosa', 'coral'][indice]", toca: [{ pon: 'zona', valor: 'fila[0]' }] },
        contador('edad', 'Años', 10, 100), contador('reposo', 'Pulso en reposo', 35, 100),
        contador('maximo_propio', 'Máximo medido (0, calcularlo)', 0, 230),
        nota('Con tu edad, el máximo calculado es {redondea(208 - 0.7 * edad)}. Es una estimación: si tomas medicación o tienes algo de corazón, pregunta a tu médico.'),
      ],
      como_se_usa: 'Dime tu edad y tu pulso en reposo, y toca la zona que quieras entrenar.',
    },
    pruebas: [
      // máximo 180, reserva 120: zona 2 de 60+72=132 a 60+84=144
      { con: { edad: 40, reposo: 60 }, lee: ['132-144', '120 a 132', '168 a 180', 'calculado es 180'], pasos: [{ toca: 'A tope' }, { lee: ['168-180', 'zona 5'] }, { pon: 'Máximo medido (0, calcularlo)', valor: 200 }, { lee: ['186-200'] }] },
      // 208 − 0,7 × 45 = 176,5 → 177
      { con: { edad: 45 }, lee: ['calculado es 177'] },
    ],
  },
  {
    id: 'reto_30_dias',
    pide: ['Reto de plancha de 30 días', 'Un reto de flexiones subiendo cada día', 'Quiero hacer sentadillas todos los días durante un mes', 'Reto de abdominales con calendario', 'Treinta días de plancha empezando en 20 segundos', 'Cuántas flexiones me tocan hoy del reto', 'Desafío mensual de ejercicio'],
    para: 'Reto diario de un ejercicio que sube poco a poco (plancha, flexiones, sentadillas, abdominales), con sus días para ir tachando.',
    ajusta: { ejercicio: 'qué ejercicio: «Plancha», «Flexiones»…', unidad: '«segundos» o «repeticiones»', inicio: 'cuánto el primer día', subida: 'cuánto se sube cada día', dias: 'cuántos días dura' },
    invento: {
      nombre: 'Reto diario', icono: '🗓️', resumen: 'Un poco más cada día hasta completar el reto',
      datos: { ejercicio: 'Plancha', unidad: 'segundos', inicio: 20, subida: 5, dias: 30, hechos: [] },
      calculos: { hoy_: 'busca(rango(1, dias), no contiene(hechos, fila))', acabado: 'vacio(hoy_)', toca_: 'acabado ? 0 : resto(hoy_, 7) == 0 ? 0 : inicio + (hoy_ - 1) * subida', cuantos: 'cuenta(hechos, fila <= dias)' },
      cronos: { tiempo: { segundos: "unidad == 'segundos' ? toca_ : 0", al_terminar: [{ di: '¡Tiempo!' }, { haz: 'dia_hecho' }] } },
      acciones: {
        dia_hecho: [{ si: 'no acabado', haz: [{ crono: 'tiempo', orden: 'reinicia' }, { anade: 'hechos', valor: 'hoy_' }, { suena: 'bien' }, { si: 'acabado', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Reto completado!' }] }] }],
        cambia_un_dia: [{ si: 'no vacio(fila)', haz: [{ si: 'contiene(hechos, fila)', haz: [{ quita: 'hechos', donde: 'fila == fuera' }], sino: [{ anade: 'hechos', valor: 'fila' }] }] }],
        empezar_de_nuevo: [{ vacia: 'hechos' }, { crono: 'tiempo', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'medidor', valor: 'cuantos', max: 'dias', texto: '{cuantos} de {dias} días' },
      pantalla: [
        grande("{acabado ? '¡Reto completado!' : toca_ == 0 ? 'Día ' + hoy_ + ': descanso' : 'Día ' + hoy_ + ': ' + toca_ + ' ' + unidad}", { tono: 'luz' }),
        { tipo: 'crono', crono: 'tiempo', etiqueta: '{ejercicio}', si: "unidad == 'segundos' y toca_ > 0" },
        boton('Hecho', 'dia_hecho', { estilo: 'principal', si: "no acabado y unidad != 'segundos'" }), boton('Ya lo he hecho', 'dia_hecho', { si: "no acabado y unidad == 'segundos'" }),
        { tipo: 'rejilla', de: 'rango(1, dias)', columnas: 7, tono: "contiene(hechos, fila) ? 'verde' : fila == hoy_ ? 'luz' : resto(fila, 7) == 0 ? 'suave' : 'normal'", toca: 'cambia_un_dia' },
        { tipo: 'grupo', titulo: 'El reto', piezas: [
          { tipo: 'campo', dato: 'ejercicio', etiqueta: 'Ejercicio' }, { tipo: 'opciones', dato: 'unidad', opciones: ['segundos', 'repeticiones'] },
          contador('inicio', 'El primer día', 1, 300, 5), contador('subida', 'Subo cada día', 0, 20), contador('dias', 'Días', 7, 60),
          nota('Cada siete días, uno de descanso.'), boton('Empezar de nuevo', 'empezar_de_nuevo', { estilo: 'suave' }),
        ] },
      ],
      como_se_usa: 'Haz lo que toca hoy y dale a hecho. Mañana, un poco más.',
    },
    pruebas: [
      { con: { inicio: 20, subida: 5 }, lee: ['Día 1: 20 segundos', 'Plancha: 00:20', '0 de 30 días'], pasos: [{ pulsa: 'Ya lo he hecho' }, { lee: ['Día 2: 25 segundos', '1 de 30 días'] }, ...veces(5, { pulsa: 'Ya lo he hecho' }), { lee: ['Día 7: descanso'] }, { pulsa: 'Ya lo he hecho' }, { lee: ['Día 8: 55 segundos'] }, { casilla: 0 }, { lee: ['Día 1: 20 segundos', '6 de 30 días'] }] },
      { con: { ejercicio: 'Flexiones', unidad: 'repeticiones', inicio: 5, subida: 1, dias: 7 }, lee: ['Día 1: 5 repeticiones', 'Flexiones'], pasos: [...veces(7, { pulsa: 'Hecho' }), { lee: ['¡Reto completado!', '7 de 7 días', { efecto: 'celebra' }] }, { pulsa: 'Empezar de nuevo' }, { lee: ['Día 1: 5 repeticiones'] }] },
    ],
  },
  {
    id: 'cronometro_vueltas',
    pide: ['Un cronómetro con vueltas', 'Cronometra las vueltas a la pista', 'Tiempo por vuelta y cuál ha sido la mejor', 'Series de 400 metros, mide cada una', 'Cronómetro deportivo con parciales', 'Mide cuánto tardo en cada vuelta en bici', 'Cuenta las tandas, lo que dura cada una y el descanso'],
    para: 'Cronómetro hacia arriba con vueltas o parciales, la mejor y la media. Para cuentas atrás con descansos, los intervalos.',
    ajusta: { metros: 'metros de cada vuelta, si los dicen; 0 si no' },
    invento: {
      nombre: 'Cronómetro de vueltas', icono: '⏱️', resumen: 'Tiempo total y de cada vuelta',
      datos: { vueltas: [], metros: 0 },
      calculos: { ultima: 'cuenta(vueltas) > 0 ? vueltas[-1].en_total : 0', mejor: 'min(vueltas, tarda)' },
      cronos: { tiempo: {} },
      acciones: {
        empezar_o_parar: [{ crono: 'tiempo', orden: 'alterna' }],
        vuelta: [{ si: 'en_marcha(tiempo) y lleva(tiempo) > ultima', haz: [{ anade: 'vueltas', fila: { numero_: 'cuenta(vueltas) + 1', tarda: 'lleva(tiempo) - ultima', en_total: 'lleva(tiempo)' } }, { suena: 'tic' }] }],
        poner_a_cero: [{ crono: 'tiempo', orden: 'reinicia' }, { vacia: 'vueltas' }],
      },
      cuerpo: { forma: 'reloj', crono: 'tiempo' },
      pantalla: [
        { tipo: 'crono', crono: 'tiempo', etiqueta: 'Vuelta {cuenta(vueltas) + 1}', botones: false },
        fila(boton("{en_marcha(tiempo) ? 'Parar' : lleva(tiempo) > 0 ? 'Seguir' : 'Empezar'}", 'empezar_o_parar', { estilo: 'grande', tono: "en_marcha(tiempo) ? 'coral' : 'verde'" }), boton('Vuelta', 'vuelta', { estilo: 'grande', activo: 'en_marcha(tiempo) y lleva(tiempo) > ultima' })),
        { ...fila({ tipo: 'cifra', etiqueta: 'Mejor vuelta', valor: 'duracion(mejor)', tono: 'verde' }, { tipo: 'cifra', etiqueta: 'Media', valor: 'duracion(media(vueltas, tarda))' }), si: 'cuenta(vueltas) > 1' },
        { tipo: 'lista', de: 'invierte(vueltas)', texto: 'Vuelta {numero_}', detalle: "{metros > 0 ? num(metros / tarda * 3.6, 1) + ' km/h' : ''}", derecha: '{num(tarda, 1)} s', tono: "cuenta(vueltas) > 1 y tarda == mejor ? 'verde' : 'normal'", quitar: false, vacia: 'Toca «Vuelta» cada vez que completes una' },
        boton('Poner a cero', 'poner_a_cero', { activo: 'lleva(tiempo) > 0' }),
        contador('metros', 'Metros por vuelta (para la velocidad)', 0, 10000, 100),
      ],
      como_se_usa: 'Dale a empezar y toca vuelta cada vez que pases por la salida.',
    },
    pruebas: [
      // 400 m en 80 s = 18 km/h
      { con: { metros: 400 }, pasos: [{ pulsa: 'Empezar' }, { espera: 80 }, { pulsa: 'Vuelta' }, { lee: ['Vuelta 1 · 18,0 km/h · 80,0 s'] }, { espera: 90 }, { pulsa: 'Vuelta' }, { lee: ['Mejor vuelta: 01:20', 'Media: 01:25', '02:50', 'Vuelta 3'] }, { pulsa: 'Parar' }, { espera: 50 }, { lee: ['02:50'] }, { pulsa: 'Poner a cero' }, { lee: ['00:00', 'Vuelta 1', { no: 'Mejor vuelta' }] }] },
    ],
  },
  {
    id: 'estiramientos',
    pide: ['Guíame unos estiramientos', 'Estirar después de correr', 'Rutina de estiramientos de diez minutos', 'Estiramientos para la espalda y las piernas con tiempo', 'Qué estiro al acabar de entrenar', 'Tengo las piernas cargadas, ponme a estirar'],
    para: 'Estiramientos guiados paso a paso después de hacer deporte, con el tiempo de cada uno. No es para lesiones.',
    ajusta: { segundos: 'segundos de cada estiramiento' },
    invento: {
      nombre: 'Estiramientos', icono: '🧘', resumen: 'Diez estiramientos guiados para después del deporte',
      datos: { segundos: 30, paso: 0, empezado: false, pasos: [
        ['Gemelo izquierdo', 'Manos en la pared, pierna izquierda atrás y el talón en el suelo.'], ['Gemelo derecho', 'Lo mismo con la derecha atrás.'],
        ['Cuádriceps izquierdo', 'De pie, lleva el talón izquierdo al glúteo. Rodillas juntas.'], ['Cuádriceps derecho', 'Cambia de pierna. Apóyate si hace falta.'],
        ['Parte de atrás de los muslos', 'Pies juntos, rodillas algo flexionadas, baja el pecho hacia las piernas.'],
        ['Cadera izquierda', 'Rodilla izquierda en el suelo y el otro pie delante. Empuja la cadera adelante.'], ['Cadera derecha', 'Cambia de rodilla.'],
        ['Glúteos', 'Tumbado boca arriba, abraza las dos rodillas contra el pecho.'],
        ['Espalda', 'De rodillas, siéntate en los talones y estira los brazos por el suelo.'],
        ['Pecho y hombros', 'De pie, entrelaza las manos por detrás y sube los brazos.'],
      ].map(([que, como]) => ({ que, como })) },
      calculos: { acabado: 'paso >= cuenta(pasos)', este: 'pasos[min(paso, cuenta(pasos) - 1)]' },
      cronos: { tiempo: { segundos: 'segundos', al_terminar: 'siguiente' } },
      acciones: {
        empezar: [{ si: 'acabado', haz: 'de_cero' }, { si: 'no empezado', haz: [{ di: '{este.que}. {este.como}' }] }, { pon: 'empezado', valor: 'verdadero' }, { crono: 'tiempo', orden: 'empieza' }],
        pausar: [{ crono: 'tiempo', orden: 'para' }],
        siguiente: [{ si: 'no acabado', haz: [suma('paso'), { crono: 'tiempo', orden: 'reinicia' }, { si: 'acabado', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: 'Listo. ¡Como nuevo!' }], sino: [{ suena: 'campana' }, { di: '{este.que}. {este.como}' }, { crono: 'tiempo', orden: 'empieza' }] }] }],
        anterior: [{ pon: 'paso', valor: 'max(min(paso, cuenta(pasos)) - 1, 0)' }, { crono: 'tiempo', orden: 'reinicia' }],
        de_cero: [{ vacia: 'paso' }, { vacia: 'empezado' }, { crono: 'tiempo', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'reloj', crono: 'tiempo' },
      pantalla: [
        grande("{acabado ? '¡Listo, como nuevo!' : este.que}", { tono: 'luz' }),
        { tipo: 'texto', texto: '{este.como}', si: 'no acabado' },
        { tipo: 'crono', crono: 'tiempo', etiqueta: '{paso + 1} de {cuenta(pasos)}', botones: false, si: 'no acabado' },
        fila(boton("{acabado ? 'Otra vez' : empezado ? 'Seguir' : 'Empezar'}", 'empezar', { estilo: 'principal', si: 'no en_marcha(tiempo)' }), boton('Pausa', 'pausar', { estilo: 'principal', si: 'en_marcha(tiempo)' })),
        fila(boton('Anterior', 'anterior', { activo: 'paso > 0' }), boton('Siguiente', 'siguiente', { activo: 'no acabado' })),
        contador('segundos', 'Segundos en cada uno', 10, 120, 5),
        nota('Sin rebotes y sin dolor: solo tiene que tirar un poco.'),
      ],
      como_se_usa: 'Dale a empezar y te voy diciendo cada estiramiento.',
    },
    pruebas: [
      { con: { segundos: 20 }, lee: ['Gemelo izquierdo', '1 de 10', '00:20'], pasos: [{ pulsa: 'Empezar' }, { espera: 20 }, { lee: ['Gemelo derecho', '2 de 10', { efecto: 'di' }] }, { pulsa: 'Pausa' }, { pulsa: 'Anterior' }, { lee: ['Gemelo izquierdo'] }, { pulsa: 'Seguir' }, { espera: 200 }, { lee: ['¡Listo, como nuevo!', { efecto: 'celebra' }] }, { pulsa: 'Otra vez' }, { lee: ['1 de 10'] }] },
    ],
  },
  {
    id: 'diario_entrenos',
    pide: ['Apunta mis entrenos de la semana', 'Quiero entrenar cuatro días a la semana, lleva la cuenta', 'Registro de deporte: hoy he corrido 40 minutos', 'Cuántos días he ido al gimnasio esta semana', 'Cuántas horas de deporte hago al mes', 'Diario deportivo', 'Controla que vaya a entrenar tres veces por semana'],
    para: 'Diario de deporte: qué has hecho, cuántos minutos y si cumples los días de la semana. Para los kilos de cada ejercicio, la progresión de pesas.',
    ajusta: { meta: 'días de deporte por semana', deportes: 'los deportes que hace: ["Correr","Pádel"]', entrenos: 'lo que ya ha hecho: [{"que":"Correr","minutos":40,"dia":"AAAA-MM-DD"}]' },
    invento: {
      nombre: 'Diario de entrenos', icono: '📓', resumen: 'Tus días de deporte y si cumples la semana',
      datos: { meta: 3, deportes: ['Correr', 'Gimnasio', 'Bici', 'Pádel', 'Natación', 'Andar'], entrenos: [] },
      calculos: {
        lunes: "suma_dias(hoy(), -posicion(['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'], fila == dia_semana(hoy())))",
        semana: 'filtra(entrenos, dia >= lunes y dia <= suma_dias(lunes, 6))', dias_: 'cuenta(unicos(semana.dia))',
      },
      cuerpo: { forma: 'medidor', valor: 'dias_', max: 'meta', texto: '{dias_} de {meta} días esta semana' },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué has hecho', tipo: 'opciones', opciones: 'deportes', inicial: 'deportes[0]' }, { id: 'minutos', etiqueta: 'Minutos', tipo: 'numero' }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Apuntar', al_enviar: [{ anade: 'entrenos', fila: { que: 'que', minutos: 'max(minutos, 0)', dia: 'dia' } }, { si: 'dias_ == meta', haz: [{ suena: 'bien' }] }] },
        fila({ tipo: 'cifra', etiqueta: 'Esta semana', valor: "suma(semana, minutos) + ' min'", tono: 'luz' }, { tipo: 'cifra', etiqueta: 'Últimos 30 días', valor: "num(suma(filtra(entrenos, dias_entre(dia, hoy()) >= 0 y dias_entre(dia, hoy()) < 30), minutos) / 60, 1) + ' h'" }),
        { tipo: 'lista', de: 'invierte(ordena(entrenos, dia))', texto: '{que}', detalle: '{fecha(dia)}', derecha: '{num(minutos)} min', quitar: true, vacia: 'Apunta tu primer entreno' },
        { tipo: 'grupo', titulo: 'Ajustes', piezas: [contador('meta', 'Días por semana', 1, 7), { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Otro deporte' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(deportes, nuevo)', haz: [{ anade: 'deportes', valor: 'nuevo' }] }] }] },
      ],
      como_se_usa: 'Dime «he corrido 40 minutos» y te digo si cumples la semana.',
    },
    pruebas: [
      { con: { meta: 2, deportes: ['Pádel', 'Yoga'] }, lee: ['0 de 2 días esta semana', 'Apunta tu primer entreno'], pasos: [{ envia: 'Apuntar', valores: { minutos: 90 } }, { envia: 'Apuntar', valores: { que: 'Yoga', minutos: 30 } }, { lee: ['1 de 2 días esta semana', 'Esta semana: 120 min', 'Últimos 30 días: 2,0 h'] }, { quita: 'Yoga' }, { lee: ['Esta semana: 90 min', '1,5 h'] }] },
    ],
  },
];
