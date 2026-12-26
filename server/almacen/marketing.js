// Herramientas de marketing: anuncios, embudos, tests, contenidos, informes y cuentas de la agencia.
// Cómo se escribe una: docs/inventos/almacen.md

export const titulo = 'Marketing';
export const icono = '📣';

// atajos para las piezas que más se repiten
const cifra = (etiqueta, valor, mas = {}) => ({ tipo: 'cifra', etiqueta, valor, ...mas });
const fila = (...piezas) => ({ tipo: 'fila', piezas });
const numero = (dato, etiqueta, mas = {}) => ({ tipo: 'campo', dato, formato: 'numero', etiqueta, ...mas });
const boton = (texto, haz, estilo = 'normal', mas = {}) => ({ tipo: 'boton', texto, haz, estilo, ...mas });
const nota = (texto, mas = {}) => ({ tipo: 'texto', estilo: 'nota', texto, ...mas });
const pestanas = (o) => ({ tipo: 'pestanas', pestanas: Object.entries(o).map(([t, piezas]) => ({ titulo: t, piezas })) });
/** a / b, y si b es cero, 0 (nada de «—» en pantalla) */
const entre = (a, b) => `(${b} > 0 ? (${a}) / (${b}) : 0)`;
/** Cola de la normal para z ≥ 0 (Abramowitz y Stegun 26.2.17, error < 1e-7): cuánto queda por encima. */
const T = (z) => `(1 / (1 + 0.2316419 * ${z}))`;
const COLA = (z) => `0.3989422804 * 2.718281828459 ^ (0 - ${z} * ${z} / 2) * ${T(z)} * (0.31938153 + ${T(z)} * (0 - 0.356563782 + ${T(z)} * (1.781477937 + ${T(z)} * (0 - 1.821255978 + ${T(z)} * 1.330274429))))`;
/** Un texto como se escribe en un enlace: minúsculas, sin tildes ni signos y con guiones bajos. */
const enlazable = (x) => [['á', 'a'], ['é', 'e'], ['í', 'i'], ['ó', 'o'], ['ú', 'u'], ['ü', 'u'], ['ñ', 'n'], ['ç', 'c'], ['&', 'y'], ['?', ''], ['#', ''], ['=', ''], ['%', ''], ['+', '_'], [' ', '_']]
  .reduce((f, [a, b]) => `sustituye(${f}, '${a}', '${b}')`, `minusculas(recorta(${x}))`);
const PRIMERO = 'suma_dias(hoy(), 1 - dia_mes(hoy()))';
const DIAS_MES = `dias_entre(${PRIMERO}, suma_meses(${PRIMERO}, 1))`;

export default [
  {
    id: 'roas_acos',
    pide: [
      'Calcula el ROAS de la campaña', 'He gastado 500 euros y he vendido 2000, qué tal va', 'Cuál es mi ACOS en Amazon', 'Cuánto me cuesta cada venta con los anuncios', 'Rentabilidad de Google Ads', 'Retorno de la inversión publicitaria',
      'CPA y ticket medio de la tienda online',
    ],
    para: 'ROAS, ACOS, coste por venta y ticket medio de una campaña a partir de gasto, ingresos y pedidos. No dice a partir de qué ROAS se gana dinero.',
    ajusta: { gasto: 'gasto en anuncios en euros', ingresos: 'ventas conseguidas en euros', pedidos: 'número de ventas o pedidos', objetivo: 'ROAS que se quiere alcanzar' },
    invento: {
      nombre: 'ROAS de la campaña', icono: '📈', resumen: 'Cuánto vuelve por cada euro en anuncios',
      datos: { gasto: 0, ingresos: 0, pedidos: 0, objetivo: 4 },
      calculos: { roas: entre('ingresos', 'gasto') },
      cuerpo: { forma: 'texto', texto: '{num(roas, 2)}' },
      pantalla: [
        { tipo: 'texto', texto: "{gasto > 0 ? 'Por cada euro en anuncios vuelven ' + euros(roas, 2) : 'Pon el gasto y lo vendido'}", tono: "gasto > 0 ? (roas >= objetivo ? 'verde' : 'coral') : 'suave'" },
        fila(numero('gasto', 'Gasto (€)'), numero('ingresos', 'Ventas (€)'), numero('pedidos', 'Pedidos')),
        fila(cifra('ACOS', "ingresos > 0 ? pct(100 * gasto / ingresos) : '-'"), cifra('Coste por venta', "pedidos > 0 ? euros(gasto / pedidos) : '-'"), cifra('Ticket medio', "pedidos > 0 ? euros(ingresos / pedidos) : '-'")),
        { tipo: 'progreso', valor: 'roas', max: 'objetivo', etiqueta: "{gasto > 0 y roas >= objetivo ? 'Objetivo cumplido' : 'Para el objetivo faltan ' + euros(max(0, objetivo * gasto - ingresos)) + ' en ventas'}", tono: "roas >= objetivo ? 'verde' : 'luz'" },
        { tipo: 'contador', dato: 'objetivo', etiqueta: 'ROAS que buscas', min: 0.5, max: 30, paso: 0.5 },
      ],
      como_se_usa: 'Dime lo gastado, lo vendido y los pedidos, y te digo el ROAS, el ACOS y el coste por venta.',
    },
    pruebas: [
      { con: { gasto: 500, ingresos: 2125, pedidos: 25 }, lee: ['4,25', '23,5 %', '20 €', '85 €', 'Objetivo cumplido'], pasos: [{ pon: 'ROAS que buscas', valor: 5 }, { lee: ['faltan 375 €'] }, { pon: 'Pedidos', valor: 0 }, { lee: ['Coste por venta: -'] }] },
      { lee: ['0,00', 'Pon el gasto', { no: 'Objetivo cumplido' }, 'ACOS: -'], pasos: [{ pon: 'Gasto (€)', valor: 100 }, { lee: ['faltan 400 €'] }] },
    ],
  },
  {
    id: 'roas_equilibrio',
    pide: [
      'A partir de qué ROAS gano dinero', 'ROAS de equilibrio con mi margen', 'Cuánto puedo pagar como máximo por una venta', 'Break even ROAS de un producto de 50 euros que me cuesta 20', 'Qué ROAS mínimo necesito para no perder', 'CPA máximo según el margen del producto',
      'Estoy ganando o perdiendo dinero con los anuncios',
    ],
    para: 'El ROAS mínimo y lo máximo que se puede pagar por venta según el precio, los costes y el margen de un producto.',
    ajusta: { precio: 'precio de venta en euros', con_iva: 'si el precio lleva IVA del 21 (verdadero o falso)', producto: 'lo que cuesta el producto', envio: 'envío y embalaje por pedido', comision: 'comisión de pago o de marketplace, en porcentaje', actual: 'ROAS que tiene ahora' },
    invento: {
      nombre: 'ROAS de equilibrio', icono: '⚖️', resumen: 'Desde qué ROAS se gana dinero con tu margen',
      datos: { precio: 0, con_iva: false, producto: 0, envio: 0, comision: 0, actual: 0 },
      calculos: {
        neto: 'con_iva ? precio / 1.21 : precio', margen: 'neto - producto - envio - precio * comision / 100',
        minimo: 'margen > 0 ? neto / margen : 0', por_venta: 'actual > 0 ? margen - neto / actual : 0',
      },
      cuerpo: { forma: 'balanza', izquierda: 'actual', derecha: 'minimo', nombre_izquierda: 'Tu ROAS', nombre_derecha: 'Mínimo' },
      pantalla: [
        { tipo: 'texto', texto: "{precio <= 0 ? 'Pon el precio y los costes' : margen <= 0 ? 'Pierdes en cada venta, incluso sin anuncios' : actual <= 0 ? 'Pon tu ROAS actual para compararlo' : por_venta >= 0 ? 'Ganas ' + euros(por_venta) + ' en cada venta' : 'Pierdes ' + euros(0 - por_venta) + ' en cada venta'}", tono: "precio <= 0 o (margen > 0 y actual <= 0) ? 'suave' : margen <= 0 o por_venta < 0 ? 'coral' : 'verde'" },
        fila(cifra('Máximo por venta', 'euros(max(0, margen))', { tono: "'luz'" }), cifra('Margen', `pct(${entre('100 * margen', 'neto')})`)),
        fila(numero('precio', 'Precio (€)'), numero('actual', 'Tu ROAS')),
        fila(numero('producto', 'Coste (€)'), numero('envio', 'Envío (€)'), numero('comision', 'Comisión %')),
        { tipo: 'interruptor', dato: 'con_iva', etiqueta: 'El precio lleva IVA (21 %)' },
      ],
      como_se_usa: 'Dime el precio y lo que te cuesta el producto, y te digo desde qué ROAS ganas.',
    },
    pruebas: [
      { con: { precio: 50, producto: 20, envio: 5, comision: 2, actual: 4 }, lee: ['4 Tu ROAS|Tu ROAS', '24 €', '48 %', 'Ganas 11,50 €'], pasos: [{ pon: 'Tu ROAS', valor: 2 }, { lee: ['Pierdes 1 €'] }, { pon: 'Coste (€)', valor: 60 }, { lee: ['incluso sin anuncios', 'Máximo por venta: 0 €'] }] },
      { con: { precio: 121, con_iva: true, producto: 50 }, lee: ['50 €', '50 %', 'Pon tu ROAS actual'], pasos: [{ pon: 'Tu ROAS', valor: 2 }, { lee: ['Ganas 0 €'] }] },
    ],
  },
  {
    id: 'comparar_canales',
    pide: [
      'Compara Google, Meta y TikTok', 'Qué canal me sale más barato por lead', 'Coste por lead de cada campaña', 'Dónde rinde mejor el dinero, en Google o en Instagram', 'Resultados por canal con CPL, coste por cliente y ROAS', 'CAC por canal de captación',
      'En qué canal invierto más el mes que viene',
    ],
    para: 'Comparar canales o campañas entre sí: coste por lead, coste por cliente y ROAS de cada uno. Para una sola campaña está el ROAS de la campaña.',
    ajusta: { canales: 'canales: [{"nombre":"Google","gasto":500,"leads":40,"ventas":5,"ingresos":3000}]' },
    invento: {
      nombre: 'Comparar canales', icono: '🥇', resumen: 'Qué canal trae leads y ventas más baratos',
      datos: { canales: [] },
      calculos: {
        con_leads: 'filtra(canales, leads > 0)', mejor: "cuenta(con_leads) > 0 ? el_menor(con_leads, gasto / leads) : nada",
        gasto_total: 'suma(canales, gasto)', leads_total: 'suma(canales, leads)',
      },
      cuerpo: { forma: 'montones', de: 'canales', valor: 'leads', etiqueta: '{nombre}', texto: '{num(leads)}' },
      pantalla: [
        { tipo: 'texto', texto: 'El lead más barato: {mejor.nombre}, a {euros(mejor.gasto / mejor.leads)}', tono: "'verde'", si: 'cuenta(con_leads) > 1' },
        { tipo: 'tabla', si: 'cuenta(canales) > 0', de: `ordena(canales, leads > 0 ? gasto / leads : 1000000000)`, columnas: [{ titulo: 'Canal', texto: '{nombre}' }, { titulo: 'CPL', texto: "{leads > 0 ? euros(gasto / leads) : '-'}" }, { titulo: 'Cliente', texto: "{ventas > 0 ? euros(gasto / ventas) : '-'}" }, { titulo: 'ROAS', texto: "{gasto > 0 ? num(ingresos / gasto, 1) : '-'}" }] },
        pestanas({
          'Añadir': [{ tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Canal o campaña' }, { id: 'gasto', etiqueta: 'Gasto (€)', tipo: 'numero' }, { id: 'leads', etiqueta: 'Leads', tipo: 'numero' }, { id: 'ventas', etiqueta: 'Clientes', tipo: 'numero', inicial: '0' }, { id: 'ingresos', etiqueta: 'Ingresos (€)', tipo: 'numero', inicial: '0' }], boton: 'Añadir canal', en: 'canales' }],
          'Canales': [
            { tipo: 'lista', de: 'canales', texto: '{nombre}', detalle: '{num(leads)} leads, {num(ventas)} clientes', derecha: '{euros(gasto)}', quitar: true, vacia: 'Añade el primer canal' },
            { tipo: 'texto', texto: "En total, {euros(gasto_total)} y {num(leads_total)} leads{leads_total > 0 ? ', a ' + euros(gasto_total / leads_total) + ' cada uno' : ''}", si: 'cuenta(canales) > 1' },
          ],
        }),
      ],
      como_se_usa: 'Dime de cada canal el gasto, los leads y las ventas, y te digo cuál rinde mejor.',
    },
    pruebas: [
      { con: { canales: [{ nombre: 'Google', gasto: 500, leads: 40, ventas: 5, ingresos: 3000 }, { nombre: 'Meta', gasto: 300, leads: 60, ventas: 2, ingresos: 450 }] }, lee: ['El lead más barato: Meta, a 5 €', 'Google | 12,50 € | 100 € | 6,0', 'Meta | 5 € | 150 € | 1,5', '800 €', '8 € cada uno'], pasos: [{ envia: 'Añadir canal', valores: { nombre: 'TikTok', gasto: 100, leads: 0 } }, { lee: ['TikTok | - | - | 0,0', 'más barato: Meta'] }, { quita: 'Meta' }, { lee: [{ no: 'Meta' }] }] },
    ],
  },
  {
    id: 'reparto_presupuesto',
    pide: [
      'Reparte 3000 euros entre Google, Meta y LinkedIn', 'Cómo divido el presupuesto de publicidad entre canales', 'Plan de medios por porcentajes', 'Cuánto meto en cada plataforma', 'Distribuye la inversión del mes en anuncios', 'Pon un 60 por ciento en Google y el resto en Meta',
      'Media mix con euros al día por canal',
    ],
    para: 'Dividir un presupuesto de publicidad entre canales por porcentaje, con los euros al mes y al día de cada uno. No controla lo ya gastado.',
    ajusta: { total: 'presupuesto total en euros', dias: 'días que dura', canales: 'canales con su parte: [{"nombre":"Google","parte":60}] (parte en tanto por ciento)' },
    invento: {
      nombre: 'Reparto por canales', icono: '🥧', resumen: 'Cuánto toca a cada canal, al mes y al día',
      datos: { total: 0, dias: 30, canales: [{ nombre: 'Google Ads', parte: 40 }, { nombre: 'Meta Ads', parte: 40 }, { nombre: 'Otros', parte: 20 }] },
      calculos: { puesto: 'suma(canales, parte)' },
      acciones: {
        cuadrar_a_cien: [{ si: 'puesto > 0', haz: [
          { cada: 'mapa(canales, redondea(parte * 100 / puesto))', haz: [{ pon: 'canales', fila: 'indice', campo: 'parte', valor: 'fila' }] },
          { pon: 'canales', fila: 'posicion(canales, parte == max(canales, parte))', campo: 'parte', valor: 'max(canales, parte) + 100 - puesto' },
        ] }],
        partes_iguales: [{ cada: 'rango(0, cuenta(canales) - 1)', haz: [{ pon: 'canales', fila: 'fila', campo: 'parte', valor: '1' }] }, { haz: 'cuadrar_a_cien' }],
      },
      cuerpo: { forma: 'montones', de: 'canales', valor: 'parte', etiqueta: '{nombre}', texto: '{euros(total * parte / 100, 0)}' },
      pantalla: [
        fila(numero('total', 'Presupuesto (€)'), numero('dias', 'Días')),
        { tipo: 'texto', texto: "{puesto > 100 ? 'Te pasas un ' + pct(puesto - 100) : 'Queda un ' + pct(100 - puesto) + ' sin repartir'}", tono: "'coral'", si: 'abs(puesto - 100) > 0.01' },
        { tipo: 'repite', de: 'canales', piezas: [{ tipo: 'deslizador', dato: 'fila.parte', min: 0, max: 100, etiqueta: '{nombre}', valor: '{pct(parte)} · {euros(dias > 0 ? total * parte / 100 / dias : 0)} al día' }] },
        fila(boton('Cuadrar a 100', 'cuadrar_a_cien', 'normal', { activo: 'puesto > 0 y abs(puesto - 100) > 0.01' }), boton('A partes iguales', 'partes_iguales', 'suave', { activo: 'cuenta(canales) > 0' })),
        { tipo: 'grupo', titulo: 'Canales', piezas: [
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otro canal' }], boton: 'Añadir', al_enviar: [{ anade: 'canales', fila: { nombre: 'nombre', parte: '0' } }] },
          { tipo: 'lista', de: 'canales', texto: '{nombre}', derecha: '{euros(total * parte / 100)}', quitar: true },
        ] },
      ],
      como_se_usa: 'Dime el presupuesto y mueve cada canal: te digo cuánto le toca al mes y al día.',
    },
    pruebas: [
      { con: { total: 3000, canales: [{ nombre: 'Google', parte: 60 }, { nombre: 'Meta', parte: 30 }] }, lee: ['Google 1800 €', 'Meta 900 €', '60 € al día', 'Queda un 10 %'], pasos: [{ pulsa: 'Cuadrar a 100' }, { lee: ['67 %', '33 %', { no: 'Queda un' }, 'Google 2010 €'] }, { envia: 'Añadir', valores: { nombre: 'TikTok' } }, { pulsa: 'A partes iguales' }, { lee: ['34 %', '33 %', 'TikTok 990 €', { no: 'sin repartir' }] }] },
    ],
  },
  {
    id: 'ritmo_gasto',
    pide: [
      'Voy bien de presupuesto este mes', 'Cuánto puedo gastar al día para llegar a fin de mes', 'Llevo 1200 euros gastados de 3000, a qué ritmo voy', 'Ritmo de gasto de la campaña', 'Pacing del presupuesto de anuncios', 'Me voy a pasar de presupuesto o me va a sobrar',
      'Presupuesto diario que queda en Google Ads',
    ],
    para: 'Saber si una campaña va adelantada o atrasada de gasto y cuánto puede gastar cada día que queda. Para varias cuentas a la vez hay otra.',
    ajusta: { presupuesto: 'presupuesto del periodo en euros', gastado: 'lo gastado hasta ayer', periodo: '"Este mes" u "Otras fechas"', desde: 'primer día, si son otras fechas', hasta: 'último día, si son otras fechas' },
    invento: {
      nombre: 'Ritmo de gasto', icono: '🏁', resumen: 'Si vas bien de gasto y cuánto queda al día',
      datos: { presupuesto: 0, gastado: 0, periodo: 'Este mes', desde: '$hoy', hasta: '$hoy+29' },
      calculos: {
        ini: `periodo == 'Este mes' ? ${PRIMERO} : desde`, fin: `periodo == 'Este mes' ? suma_dias(${PRIMERO}, ${DIAS_MES} - 1) : hasta`,
        dias: 'max(1, dias_entre(ini, fin) + 1)', pasados: 'limita(dias_entre(ini, hoy()), 0, dias)', quedan_dias: 'dias - pasados',
        diario: 'quedan_dias > 0 ? max(0, presupuesto - gastado) / quedan_dias : 0', previsto: 'pasados > 0 ? gastado / pasados * dias : 0',
        deberia: 'presupuesto * pasados / dias',
      },
      cuerpo: { forma: 'medidor', valor: 'gastado', max: 'presupuesto', texto: '{euros(gastado, 0)} de {euros(presupuesto, 0)}' },
      pantalla: [
        cifra('Puedes gastar al día', 'euros(diario)', { tono: "'luz'", detalle: "{quedan_dias == 1 ? 'Queda 1 día, contando hoy' : 'Quedan ' + quedan_dias + ' días, contando hoy'}" }),
        { tipo: 'texto', texto: "{gastado > presupuesto ? 'Te has pasado ' + euros(gastado - presupuesto) : pasados == 0 ? 'Empieza hoy: todavía no hay ritmo que medir' : previsto > presupuesto * 1.05 ? 'A este ritmo te pasas ' + euros(previsto - presupuesto, 0) : previsto < presupuesto * 0.95 ? 'A este ritmo te sobran ' + euros(presupuesto - previsto, 0) : 'Vas clavado'}", tono: "gastado > presupuesto o previsto > presupuesto * 1.05 ? 'coral' : pasados > 0 y previsto < presupuesto * 0.95 ? 'amarillo' : 'verde'", si: 'presupuesto > 0' },
        fila(numero('presupuesto', 'Presupuesto (€)'), numero('gastado', 'Gastado hasta ayer (€)')),
        fila(cifra('Hoy deberías llevar', 'euros(deberia, 0)'), cifra('Acabarías en', 'euros(previsto, 0)')),
        { tipo: 'opciones', dato: 'periodo', opciones: ['Este mes', 'Otras fechas'] },
        fila({ tipo: 'campo', dato: 'desde', formato: 'fecha', etiqueta: 'Desde', si: "periodo == 'Otras fechas'" }, { tipo: 'campo', dato: 'hasta', formato: 'fecha', etiqueta: 'Hasta', si: "periodo == 'Otras fechas'" }),
      ],
      como_se_usa: 'Dime el presupuesto y lo gastado hasta ayer, y te digo cuánto queda por día.',
    },
    pruebas: [
      { con: { presupuesto: 3000, gastado: 1200, periodo: 'Otras fechas', desde: '$hoy-10', hasta: '$hoy+9' }, lee: ['180 €', 'Quedan 10 días', 'te sobran 600 €', '1500 €', '2400 €', '1200 € de 3000 €'], pasos: [{ pon: 'Gastado hasta ayer (€)', valor: 1800 }, { lee: ['120 €', 'te pasas 600 €'] }, { pon: 'Gastado hasta ayer (€)', valor: 1500 }, { lee: ['Vas clavado', '150 €'] }, { pon: 'Gastado hasta ayer (€)', valor: 3100 }, { lee: ['Te has pasado 100 €', 'Puedes gastar al día: 0 €'] }] },
      { con: { presupuesto: 100, periodo: 'Otras fechas', desde: '$hoy', hasta: '$hoy' }, lee: ['100 €', 'Queda 1 día', 'Empieza hoy'], pasos: [{ pon: '', valor: 'Este mes' }, { lee: ['contando hoy'] }] },
    ],
  },
  {
    id: 'presupuestos_cuentas',
    pide: [
      'Controla el gasto de todas las cuentas de anuncios', 'Presupuesto de cada cliente y lo que lleva gastado', 'Qué clientes se están pasando de presupuesto', 'Ritmo de gasto de todos los clientes de la agencia', 'Revisión diaria de presupuestos de las campañas', 'Cuánto queda por gastar en cada cuenta este mes',
    ],
    para: 'Vigilar a la vez el presupuesto mensual de varias cuentas o clientes: quién se pasa, quién se queda corto y cuánto queda al día. Para una sola campaña está el ritmo de gasto.',
    ajusta: { cuentas: 'cuentas con su presupuesto mensual: [{"nombre":"Café Sol","presupuesto":1000,"gastado":400}]' },
    invento: {
      nombre: 'Gasto por cuentas', icono: '🎛️', resumen: 'Qué cuentas se pasan y cuáles van cortas este mes',
      datos: { cuentas: [] },
      calculos: {
        dias: DIAS_MES, pasados: 'dia_mes(hoy()) - 1', quedan_dias: 'dias - pasados',
        previstos: 'mapa(cuentas, pasados > 0 ? gastado / pasados * dias : presupuesto)',
        se_pasan: 'cuenta(cuentas, gastado > presupuesto o previstos[indice] > presupuesto * 1.05)',
      },
      acciones: { mes_nuevo: [{ cada: 'cuentas', haz: [{ pon: 'cuentas', fila: 'indice', campo: 'gastado', valor: '0' }] }] },
      cuerpo: { forma: 'medidor', valor: 'suma(cuentas, gastado)', max: 'suma(cuentas, presupuesto)', texto: '{euros(suma(cuentas, gastado), 0)} de {euros(suma(cuentas, presupuesto), 0)}' },
      pantalla: [
        { tipo: 'texto', texto: "{se_pasan == 0 ? 'Ninguna cuenta se pasa' : se_pasan == 1 ? 'Hay 1 cuenta que se pasa' : 'Hay ' + se_pasan + ' cuentas que se pasan'} · {quedan_dias == 1 ? 'último día del mes' : 'quedan ' + quedan_dias + ' días'}", tono: "se_pasan > 0 ? 'coral' : 'verde'", si: 'cuenta(cuentas) > 0' },
        { tipo: 'formulario', si: 'cuenta(cuentas) == 0', campos: [{ id: 'nombre', etiqueta: 'Cuenta o cliente' }, { id: 'presupuesto', etiqueta: 'Al mes (€)', tipo: 'numero' }], boton: 'Añadir cuenta', al_enviar: [{ anade: 'cuentas', fila: { nombre: 'nombre', presupuesto: 'presupuesto', gastado: '0' } }] },
        { ...pestanas({
          'Cómo van': [{ tipo: 'repite', de: 'cuentas', piezas: [{ tipo: 'progreso', valor: 'gastado', max: 'presupuesto', etiqueta: "{nombre}: {gastado > presupuesto ? 'pasada en ' + euros(gastado - presupuesto) : euros((presupuesto - gastado) / quedan_dias) + ' al día'}", tono: "gastado > presupuesto o previstos[indice] > presupuesto * 1.05 ? 'coral' : previstos[indice] < presupuesto * 0.9 ? 'amarillo' : 'verde'" }] }],
          'Gastado': [{ tipo: 'repite', de: 'cuentas', piezas: [numero('fila.gastado', '{nombre}: gastado hasta ayer (€)')] }, boton('Mes nuevo, todo a cero', 'mes_nuevo', 'suave', { activo: 'suma(cuentas, gastado) > 0' })],
          'Cuentas': [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Cuenta o cliente' }, { id: 'presupuesto', etiqueta: 'Al mes (€)', tipo: 'numero' }], boton: 'Añadir cuenta', al_enviar: [{ anade: 'cuentas', fila: { nombre: 'nombre', presupuesto: 'presupuesto', gastado: '0' } }] },
            { tipo: 'lista', de: 'cuentas', texto: '{nombre}', derecha: '{euros(presupuesto)}', quitar: true },
          ],
        }), si: 'cuenta(cuentas) > 0' },
        nota('Coral, se pasa; amarillo, se queda corta.', { si: 'cuenta(cuentas) > 0' }),
      ],
      como_se_usa: 'Dime «Café Sol lleva 400 de 1000» y te aviso de las cuentas que se pasan.',
    },
    pruebas: [
      { con: { cuentas: [{ nombre: 'Café Sol', presupuesto: 1000, gastado: 1200 }, { nombre: 'Moda Luna', presupuesto: 500, gastado: 500 }] }, lee: ['1700 € de 1500 €', 'Café Sol: pasada en 200 €', 'Moda Luna: 0 € al día', 'se pasa'], pasos: [{ envia: 'Añadir cuenta', valores: { nombre: 'Taller', presupuesto: 300 } }, { lee: ['1700 € de 1800 €', 'Taller'] }, { pon: 'Café Sol: gastado hasta ayer (€)', valor: 400 }, { lee: ['900 € de 1800 €'] }, { pulsa: 'Mes nuevo, todo a cero' }, { lee: ['0 € de 1800 €', 'Ninguna cuenta se pasa|Hay'] }] },
    ],
  },
  {
    id: 'test_ab',
    pide: [
      'Qué versión ha ganado el test A/B', 'Es significativa la diferencia entre estas dos landings', 'La A tiene 1000 visitas y 100 ventas, la B 1000 y 130', 'Calculadora de significación estadística', 'Resultado del experimento de los dos anuncios', 'Puedo fiarme de que el botón verde convierte más',
      'Comparar dos anuncios o dos asuntos de email a ver cuál gana',
    ],
    para: 'Decir si la diferencia entre dos versiones es de fiar, con visitas y conversiones de cada una. Para saber cuántas visitas hacen falta antes de empezar hay otra.',
    ajusta: { visitas_a: 'visitas o envíos de A', ventas_a: 'conversiones de A', visitas_b: 'visitas o envíos de B', ventas_b: 'conversiones de B', confianza: 'confianza exigida: 90, 95 o 99', nombre_a: 'cómo se llama A', nombre_b: 'cómo se llama B' },
    invento: {
      nombre: 'Resultado del test', icono: '🧪', resumen: 'Si la diferencia entre A y B es de fiar',
      datos: { visitas_a: 0, ventas_a: 0, visitas_b: 0, ventas_b: 0, confianza: 95, nombre_a: 'A', nombre_b: 'B' },
      calculos: {
        tasa_a: entre('ventas_a', 'visitas_a'), tasa_b: entre('ventas_b', 'visitas_b'),
        mal: 'ventas_a > visitas_a o ventas_b > visitas_b o min([visitas_a, ventas_a, visitas_b, ventas_b]) < 0',
        juntas: entre('ventas_a + ventas_b', 'visitas_a + visitas_b'),
        error: 'visitas_a > 0 y visitas_b > 0 y no mal ? raiz(juntas * (1 - juntas) * (1 / visitas_a + 1 / visitas_b)) : 0',
        z: 'error > 0 ? abs(tasa_b - tasa_a) / error : 0',
        seguro: `z > 0 ? 100 * (1 - 2 * ${COLA('z')}) : 0`,
        gana: "error > 0 y seguro >= confianza ? (tasa_b > tasa_a ? nombre_b : nombre_a) : ''",
      },
      cuerpo: { forma: 'balanza', izquierda: 'tasa_a * 100', derecha: 'tasa_b * 100', nombre_izquierda: '{nombre_a} (%)', nombre_derecha: '{nombre_b} (%)' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{mal ? 'Hay más conversiones que visitas' : error == 0 ? 'Pon los datos de las dos' : gana ? 'Gana ' + gana : 'Aún no está claro'}", tono: "mal ? 'coral' : gana ? 'verde' : 'normal'" },
        fila(cifra('Confianza', "seguro > 99.9 ? 'Más del 99,9 %' : pct(seguro)", { tono: "gana ? 'verde' : 'normal'" }), cifra('{nombre_b} frente a {nombre_a}', "tasa_a > 0 ? (tasa_b >= tasa_a ? '+' : '') + pct(100 * (tasa_b / tasa_a - 1)) : '0 %'")),
        fila(numero('visitas_a', 'Visitas {nombre_a}'), numero('ventas_a', 'Conversiones {nombre_a}')),
        fila(numero('visitas_b', 'Visitas {nombre_b}'), numero('ventas_b', 'Conversiones {nombre_b}')),
        { tipo: 'opciones', dato: 'confianza', etiqueta: 'Confianza que pides', opciones: [{ texto: '90 %', valor: 90 }, { texto: '95 %', valor: 95 }, { texto: '99 %', valor: 99 }] },
        nota('No pares el test en cuanto gane una: espera a las visitas que tenías previstas.'),
      ],
      como_se_usa: 'Dime las visitas y las conversiones de cada versión, y te digo si hay ganadora.',
    },
    pruebas: [
      { con: { visitas_a: 1000, ventas_a: 100, visitas_b: 1000, ventas_b: 130 }, lee: ['Gana B', '96,5 %', '+30 %'], pasos: [{ pon: 'Confianza que pides', valor: 99 }, { lee: ['Aún no está claro'] }, { pon: 'Conversiones B', valor: 100 }, { lee: ['Confianza: 0 %', '+0 %'] }, { pon: 'Conversiones A', valor: 200 }, { lee: ['Gana A', '-50 %', 'Más del 99,9 %'] }, { pon: 'Conversiones A', valor: 2000 }, { lee: ['más conversiones que visitas'] }] },
      { lee: ['Pon los datos'], pasos: [{ pon: 'Visitas A', valor: 100 }, { pon: 'Visitas B', valor: 100 }, { lee: ['Pon los datos', { no: 'Gana' }] }] },
    ],
  },
  {
    id: 'tamano_muestra',
    pide: [
      'Cuántas visitas necesito para el test A/B', 'Tamaño de muestra para un experimento', 'Cuántos días tengo que dejar el test', 'Con 500 visitas al día puedo hacer un test A/B', 'Muestra necesaria para detectar una mejora del 10 por ciento', 'Cuánto tráfico hace falta para comparar dos landings',
    ],
    para: 'Antes de empezar un test A/B: cuántas visitas hacen falta en cada versión y cuántos días. Para leer el resultado de uno ya hecho está el test A/B.',
    ajusta: { tasa: 'tasa de conversión actual en tanto por ciento', mejora: 'mejora relativa que se quiere detectar, en tanto por ciento', al_dia: 'visitas al día entre las dos versiones', confianza: 'confianza: 90, 95 o 99', potencia: 'potencia: 80 o 90' },
    invento: {
      nombre: 'Visitas para el test', icono: '🔬', resumen: 'Cuántas visitas y días necesita tu test A/B',
      datos: { tasa: 3, mejora: 20, al_dia: 0, confianza: 95, potencia: 80 },
      calculos: {
        p1: 'tasa / 100', p2: 'p1 * (1 + mejora / 100)', medio: '(p1 + p2) / 2', vale: 'p1 > 0 y p2 < 1 y p2 > p1',
        za: 'confianza == 99 ? 2.575829 : confianza == 90 ? 1.644854 : 1.959964', zb: 'potencia == 90 ? 1.281552 : 0.841621',
        cada: 'vale ? techo((za * raiz(2 * medio * (1 - medio)) + zb * raiz(p1 * (1 - p1) + p2 * (1 - p2))) ^ 2 / (p2 - p1) ^ 2) : 0',
        dias: 'al_dia > 0 ? techo(2 * cada / al_dia) : 0',
      },
      cuerpo: { forma: 'texto', texto: "{num(cada)}" },
      pantalla: [
        { tipo: 'texto', texto: "{vale ? 'Visitas en cada versión para notar que pasas del ' + pct(tasa) + ' al ' + pct(p2 * 100, 2) : 'Con esos números no se puede calcular'}", tono: "vale ? 'luz' : 'coral'" },
        numero('tasa', 'Conversión actual (%)'),
        { tipo: 'deslizador', dato: 'mejora', min: 5, max: 100, paso: 5, etiqueta: 'Mejora que quieres notar', valor: '+{pct(mejora)}' },
        fila(numero('al_dia', 'Visitas al día, en total'), cifra('Duración', "dias == 0 ? 'Sin datos' : dias == 1 ? '1 día' : num(dias) + ' días'", { tono: "dias > 60 ? 'coral' : 'normal'" })),
        nota('Es mucho tiempo: prueba un cambio más grande o una página con más visitas.', { si: 'dias > 60' }),
        nota('Déjalo al menos una semana entera, para que entren todos los días.', { si: 'dias > 0 y dias < 7' }),
        { tipo: 'opciones', dato: 'confianza', etiqueta: 'Confianza', opciones: [{ texto: '90 %', valor: 90 }, { texto: '95 %', valor: 95 }, { texto: '99 %', valor: 99 }] },
        { tipo: 'opciones', dato: 'potencia', etiqueta: 'Potencia (probabilidad de verla si existe)', opciones: [{ texto: '80 %', valor: 80 }, { texto: '90 %', valor: 90 }] },
      ],
      como_se_usa: 'Dime tu conversión actual y las visitas al día, y te digo cuánto dejar el test.',
    },
    pruebas: [
      { con: { tasa: 3, mejora: 20, al_dia: 1000 }, lee: ['13.914', '28 días', '3,60 %'], pasos: [{ pon: 'Visitas al día, en total', valor: 5000 }, { lee: ['6 días', 'una semana entera'] }, { pon: 'Conversión actual (%)', valor: 0 }, { lee: ['no se puede calcular', 'Sin datos'] }] },
      { con: { tasa: 10, mejora: 50, confianza: 90, potencia: 90 }, lee: ['748'], pasos: [{ pon: 'Conversión actual (%)', valor: 80 }, { lee: ['no se puede calcular'] }] },
    ],
  },
  {
    id: 'embudo_conversion',
    pide: [
      'El embudo de conversión de la web', 'Dónde pierdo más gente entre la visita y la compra', 'De 10000 visitas, 500 al carrito y 80 compras, dónde falla', 'Tasa de conversión de cada paso', 'Funnel de la landing', 'Porcentaje de abandono del carrito',
      'Cuántos de los que entran acaban comprando',
    ],
    para: 'La tasa de conversión: ver cuánta gente pasa de un paso al siguiente en una web o campaña y en cuál se pierde más. Para clientes potenciales uno a uno está el embudo de ventas.',
    ajusta: { pasos: 'pasos en orden con su gente: [{"nombre":"Visitas","cuantos":10000}]' },
    invento: {
      nombre: 'Embudo de conversión', icono: '🫗', resumen: 'Cuántos pasan de un paso a otro y dónde se van',
      datos: { pasos: [{ nombre: 'Visitas', cuantos: 0 }, { nombre: 'Carrito', cuantos: 0 }, { nombre: 'Compras', cuantos: 0 }] },
      calculos: {
        tramos: 'cuenta(pasos) > 1 ? rango(1, cuenta(pasos) - 1) : []',
        tasas: 'mapa(tramos, pasos[fila - 1].cuantos > 0 ? pasos[fila].cuantos / pasos[fila - 1].cuantos : 0)',
        con_datos: 'cuenta(pasos) > 1 y todas(primeros(pasos, cuenta(pasos) - 1), cuantos > 0)',
        peor: 'posicion(tasas, fila == min(tasas))',
      },
      cuerpo: { forma: 'montones', de: 'pasos', valor: 'cuantos', etiqueta: '{nombre}', texto: '{num(cuantos)}' },
      pantalla: [
        { tipo: 'texto', texto: "{con_datos ? 'Donde más se van: de ' + pasos[peor].nombre + ' a ' + pasos[peor + 1].nombre + ', se pierde el ' + pct(100 * (1 - tasas[peor])) : 'Pon cuánta gente hay en cada paso'}", tono: "con_datos ? 'coral' : 'suave'" },
        { tipo: 'repite', de: 'pasos', piezas: [numero('fila.cuantos', "{nombre}{indice > 0 y con_datos ? ' · pasa el ' + pct(100 * tasas[indice - 1]) : ''}")] },
        cifra('De principio a fin', `pct(cuenta(pasos) > 1 y pasos[0].cuantos > 0 ? 100 * pasos[-1].cuantos / pasos[0].cuantos : 0)`, { tono: "'luz'" }),
        { tipo: 'grupo', titulo: 'Pasos', piezas: [
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otro paso, al final' }, { id: 'cuantos', etiqueta: 'Gente', tipo: 'numero' }], boton: 'Añadir paso', en: 'pasos' },
          { tipo: 'lista', de: 'pasos', texto: '{indice + 1}. {nombre}', quitar: true },
        ] },
      ],
      como_se_usa: 'Dime cuánta gente llega a cada paso y te digo dónde se te escapa.',
    },
    pruebas: [
      { con: { pasos: [{ nombre: 'Visitas', cuantos: 10000 }, { nombre: 'Carrito', cuantos: 500 }, { nombre: 'Compras', cuantos: 80 }] }, lee: ['de Visitas a Carrito, se pierde el 95 %', 'Compras · pasa el 16 %', '0,8 %'], pasos: [{ envia: 'Añadir paso', valores: { nombre: 'Repiten', cuantos: 2 } }, { lee: ['de Compras a Repiten, se pierde el 97,5 %', '0,02 %'] }, { quita: '1. Visitas' }, { lee: ['De principio a fin: 0,4 %'] }] },
      { lee: ['Pon cuánta gente'], pasos: [{ pon: 'Visitas', valor: 200 }, { pon: 'Carrito', valor: 50 }, { lee: ['de Carrito a Compras, se pierde el 100 %'] }] },
    ],
  },
  {
    id: 'valor_cliente',
    pide: [
      'Cuánto vale un cliente a lo largo del tiempo', 'Calcula el LTV y compáralo con lo que me cuesta captarlo', 'Valor de vida del cliente de una suscripción', 'Cuánto puedo gastarme en conseguir un cliente', 'Relación entre LTV y CAC', 'Mis clientes compran cuatro veces al año, cuánto dejan en total',
      'En cuántos meses recupero lo que cuesta un cliente',
    ],
    para: 'Lo que deja un cliente durante toda su relación, por compras sueltas o por cuota mensual, frente a lo que cuesta captarlo.',
    ajusta: { tipo: '"Compras" o "Cuota al mes"', ticket: 'gasto medio por compra', veces: 'compras al año', anos: 'años que sigue siendo cliente', cuota: 'cuota mensual', bajas: 'porcentaje de clientes que se dan de baja cada mes', margen: 'margen en tanto por ciento', cac: 'lo que cuesta captar un cliente' },
    invento: {
      nombre: 'Valor del cliente', icono: '💎', resumen: 'Lo que deja un cliente frente a lo que cuesta',
      datos: { tipo: 'Compras', ticket: 0, veces: 1, anos: 1, cuota: 0, bajas: 5, margen: 50, cac: 0 },
      calculos: {
        al_mes: "(tipo == 'Compras' ? ticket * veces / 12 : cuota) * margen / 100",
        valor_total: "tipo == 'Compras' ? ticket * veces * anos * margen / 100 : bajas > 0 ? al_mes / (bajas / 100) : 0",
        ratio: entre('valor_total', 'cac'),
      },
      cuerpo: { forma: 'balanza', izquierda: 'valor_total', derecha: 'cac', nombre_izquierda: 'Deja (€)', nombre_derecha: 'Cuesta (€)' },
      pantalla: [
        { tipo: 'texto', texto: "{valor_total <= 0 ? 'Pon lo que gasta un cliente' : cac <= 0 ? 'Pon lo que te cuesta captarlo' : 'Deja ' + num(ratio, 1) + ' veces lo que cuesta: ' + (ratio >= 3 ? 'muy sano' : ratio >= 1 ? 'justo, lo ideal es 3' : 'pierdes dinero')}", tono: "valor_total <= 0 o cac <= 0 ? 'suave' : ratio >= 3 ? 'verde' : ratio >= 1 ? 'amarillo' : 'coral'" },
        { tipo: 'opciones', dato: 'tipo', opciones: ['Compras', 'Cuota al mes'] },
        { ...fila(numero('ticket', 'Compra (€)'), numero('veces', 'Al año'), numero('anos', 'Años')), si: "tipo == 'Compras'" },
        { ...fila(numero('cuota', 'Cuota al mes (€)'), numero('bajas', 'Bajas al mes (%)')), si: "tipo == 'Cuota al mes'" },
        fila(numero('cac', 'Cuesta captarlo (€)'), numero('margen', 'Margen (%)')),
        fila(cifra('Se recupera en', "al_mes > 0 y cac > 0 ? num(techo(cac / al_mes)) + (techo(cac / al_mes) == 1 ? ' mes' : ' meses') : '-'"), cifra('Paga como mucho', 'euros(valor_total / 3, 0)', { detalle: 'para que deje el triple' })),
      ],
      como_se_usa: 'Dime lo que gasta un cliente y lo que cuesta captarlo, y te digo si compensa.',
    },
    pruebas: [
      { con: { ticket: 50, veces: 4, anos: 2, margen: 40, cac: 40 }, lee: ['4,0 veces', 'muy sano', '160', '6 meses', '53 €'], pasos: [{ pon: 'Cuesta captarlo (€)', valor: 80 }, { lee: ['2,0 veces', '12 meses'] }, { pon: 'Cuesta captarlo (€)', valor: 200 }, { lee: ['0,8 veces', 'pierdes dinero'] }] },
      { con: { tipo: 'Cuota al mes', cuota: 100, bajas: 5, margen: 60, cac: 300 }, lee: ['1200', '4,0 veces', '5 meses', '400 €'], pasos: [{ pon: 'Bajas al mes (%)', valor: 0 }, { lee: ['Pon lo que gasta'] }] },
    ],
  },
  {
    id: 'metricas_anuncio',
    pide: [
      'Calcula el CPM, el CPC y el CTR', 'Mi anuncio tiene 50000 impresiones y 600 clics', 'Cuánto me cuesta el clic', 'Coste por mil impresiones de la campaña', 'Porcentaje de clics del anuncio', 'Tasa de clic y coste por clic de Meta Ads',
    ],
    para: 'CTR, coste por clic, coste por mil impresiones y conversión de un anuncio. Para la rentabilidad con ingresos está el ROAS.',
    ajusta: { impresiones: 'impresiones', clics: 'clics', gasto: 'gasto en euros', conversiones: 'conversiones o leads' },
    invento: {
      nombre: 'CTR, CPC y CPM', icono: '🖱️', resumen: 'Las métricas de un anuncio, de un vistazo',
      datos: { impresiones: 0, clics: 0, gasto: 0, conversiones: 0 },
      cuerpo: { forma: 'texto', texto: `{pct(${entre('100 * clics', 'impresiones')}, 2)}` },
      pantalla: [
        { tipo: 'texto', texto: "{impresiones > 0 ? 'CTR: hacen clic ' + num(redondea(1000 * clics / impresiones, 1)) + ' de cada mil' : 'CTR. Pon los datos del anuncio'}", tono: "impresiones > 0 ? 'luz' : 'suave'" },
        fila(numero('impresiones', 'Impresiones'), numero('clics', 'Clics')),
        fila(numero('gasto', 'Gasto (€)'), numero('conversiones', 'Conversiones')),
        fila(cifra('Coste por clic', "clics > 0 ? euros(gasto / clics, 2) : '-'"), cifra('Por mil (CPM)', "impresiones > 0 ? euros(1000 * gasto / impresiones, 2) : '-'")),
        fila(cifra('Convierte', "clics > 0 ? pct(100 * conversiones / clics) : '-'", { detalle: 'de los clics' }), cifra('Por conversión', "conversiones > 0 ? euros(gasto / conversiones, 2) : '-'")),
        { tipo: 'texto', texto: 'Hay más clics que impresiones: repásalo', tono: "'coral'", si: 'clics > impresiones' },
      ],
      como_se_usa: 'Dime impresiones, clics y gasto, y te digo el CTR, el coste por clic y el CPM.',
    },
    pruebas: [
      { con: { impresiones: 50000, clics: 600, gasto: 300, conversiones: 24 }, lee: ['1,20 %', '12 de cada mil', '0,50 €', '6,00 €', '4 %', '12,50 €'], pasos: [{ pon: 'Clics', valor: 0 }, { lee: ['0,00 %', 'Coste por clic: -', 'Convierte: -'] }, { pon: 'Clics', valor: 60000 }, { lee: ['más clics que impresiones'] }] },
    ],
  },
  {
    id: 'leads_necesarios',
    pide: [
      'Cuántos leads necesito para facturar 30000 euros', 'Objetivo de ventas al revés: de la facturación a los leads', 'Qué presupuesto necesito para conseguir 20 clientes', 'Quiero vender el doble, cuántos contactos hacen falta', 'Plan de captación según mi tasa de cierre', 'Cuánto invertir en anuncios para llegar al objetivo del trimestre',
    ],
    para: 'Partir de lo que se quiere facturar y calcular ventas, leads y presupuesto necesarios. Para ir apuntando los leads que entran está el objetivo de leads.',
    ajusta: { meta: 'lo que quiere facturar en euros', ticket: 'venta media en euros', cierre: 'porcentaje de leads que compran', cpl: 'coste por lead en euros', dias: 'días para conseguirlo' },
    invento: {
      nombre: 'Leads que necesito', icono: '🎯', resumen: 'De lo que quieres facturar, a los leads y el presupuesto',
      datos: { meta: 0, ticket: 0, cierre: 20, cpl: 0, dias: 30 },
      calculos: { ventas: 'ticket > 0 ? techo(meta / ticket) : 0', leads: 'cierre > 0 ? techo(ventas * 100 / cierre) : 0', inversion: 'leads * cpl' },
      cuerpo: { forma: 'texto', texto: '{num(leads)}' },
      pantalla: [
        { tipo: 'texto', texto: "{leads > 0 ? 'leads, para cerrar ' + num(ventas) + (ventas == 1 ? ' venta' : ' ventas') : 'Pon lo que quieres facturar y tu venta media'}", tono: "leads > 0 ? 'luz' : 'suave'" },
        fila(numero('meta', 'Quiero facturar (€)'), numero('ticket', 'Venta media (€)')),
        { tipo: 'deslizador', dato: 'cierre', min: 1, max: 100, etiqueta: 'Leads que acaban comprando', valor: '{pct(cierre)}' },
        fila(numero('cpl', 'Coste por lead (€)'), numero('dias', 'Días de plazo')),
        fila(cifra('Presupuesto', 'euros(inversion, 0)'), cifra('Leads al día', "dias > 0 ? num(redondea(leads / dias, 1)) : '-'"), cifra('Por cliente', "ventas > 0 ? euros(inversion / ventas, 0) : '-'")),
      ],
      como_se_usa: 'Dime cuánto quieres facturar y tu venta media, y te digo los leads y el presupuesto.',
    },
    pruebas: [
      { con: { meta: 30000, ticket: 1500, cpl: 35, dias: 25 }, lee: ['100', '20 ventas', '3500 €', 'Leads al día: 4', '175 €'], pasos: [{ pon: 'Leads que acaban comprando', valor: 15 }, { lee: ['134', '4690 €'] }, { pon: 'Venta media (€)', valor: 0 }, { lee: ['Pon lo que quieres facturar', 'Por cliente: -'] }] },
    ],
  },
  {
    id: 'objetivo_leads',
    pide: [
      'Lleva la cuenta de los leads del mes', 'Queremos 100 leads este mes, apunta los que van entrando', 'Ha entrado un lead por Instagram', 'Contador de contactos por canal con objetivo', 'Cuántos leads nos faltan para la meta', 'Marcador de captación del equipo comercial',
    ],
    para: 'Apuntar los leads que van entrando por cada canal y ver cuánto falta para la meta. Para calcular qué meta hace falta está «leads que necesito».',
    ajusta: { meta: 'leads que se quieren conseguir', fin: 'último día de plazo', canales: 'canales: [{"nombre":"Google","leads":0}]' },
    invento: {
      nombre: 'Objetivo de leads', icono: '🧲', resumen: 'Los leads que entran y los que faltan',
      datos: { meta: 100, fin: '$hoy+30', canales: [{ nombre: 'Google', leads: 0 }, { nombre: 'Redes', leads: 0 }, { nombre: 'Web', leads: 0 }] },
      calculos: { llevo: 'suma(canales, leads)', faltan: 'max(0, meta - llevo)', dias: 'max(0, dias_entre(hoy(), fin) + 1)' },
      acciones: { empezar_de_cero: [{ cada: 'canales', haz: [{ pon: 'canales', fila: 'indice', campo: 'leads', valor: '0' }] }] },
      cuerpo: { forma: 'medidor', valor: 'llevo', max: 'meta', texto: '{num(llevo)} de {num(meta)}' },
      pantalla: [
        { tipo: 'texto', texto: "{faltan == 0 ? '¡Meta cumplida!' : dias == 0 ? 'Se acabó el plazo y faltaron ' + num(faltan) : 'Faltan ' + num(faltan) + ': ' + num(techo(faltan / dias)) + ' al día hasta el ' + fecha(fin)}", tono: "faltan == 0 ? 'verde' : dias == 0 ? 'coral' : 'luz'" },
        { tipo: 'rejilla', de: 'canales', columnas: 3, texto: '+1 {nombre}', toca: [{ pon: 'canales', fila: 'indice', campo: 'leads', valor: 'leads + 1' }, { suena: 'toque' }, { si: 'llevo == meta', haz: [{ celebra: true }, { di: '¡Meta cumplida!' }] }] },
        { tipo: 'grafico', forma: 'barras', de: 'canales', etiqueta: '{nombre}', valor: 'leads', texto: '{num(leads)}' },
        { tipo: 'grupo', titulo: 'Ajustes', piezas: [
          fila(numero('meta', 'Meta de leads'), { tipo: 'campo', dato: 'fin', formato: 'fecha', etiqueta: 'Hasta el' }),
          { tipo: 'repite', de: 'canales', piezas: [{ tipo: 'contador', dato: 'fila.leads', etiqueta: '{nombre}', min: 0 }] },
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otro canal' }], boton: 'Añadir canal', al_enviar: [{ anade: 'canales', fila: { nombre: 'nombre', leads: '0' } }] },
          { tipo: 'lista', de: 'canales', texto: '{nombre}', quitar: true },
          boton('Empezar de cero', 'empezar_de_cero', 'suave', { activo: 'llevo > 0' }),
        ] },
      ],
      como_se_usa: 'Toca el canal cada vez que entre un lead, o dime «dos por Google».',
    },
    pruebas: [
      { con: { meta: 21, fin: '$hoy+9', canales: [{ nombre: 'Google', leads: 18 }, { nombre: 'Feria', leads: 1 }] }, lee: ['19 de 21', 'Faltan 2: 1 al día'], pasos: [{ casilla: 1 }, { casilla: 0 }, { lee: ['21 de 21', '¡Meta cumplida!', { efecto: 'celebra' }, 'Feria 2'] }, { pon: 'Meta de leads', valor: 121 }, { lee: ['Faltan 100: 10 al día'] }, { pulsa: 'Empezar de cero' }, { lee: ['0 de 121', '13 al día'] }] },
      { con: { fin: '$hoy-1' }, lee: ['Se acabó el plazo y faltaron 100'], pasos: [{ casilla: 0 }, { lee: ['faltaron 99'] }] },
    ],
  },
  {
    id: 'calendario_editorial',
    pide: [
      'Calendario de publicaciones de redes', 'Planifica los contenidos del mes', 'Qué toca publicar hoy en Instagram', 'Apunta un reel para el jueves', 'Calendario editorial del blog y LinkedIn', 'Organiza los posts de la semana por red',
      'Plan de contenidos para un cliente',
    ],
    para: 'Publicaciones con su día y su red, para saber qué toca hoy y tachar lo publicado. No publica nada por su cuenta.',
    ajusta: { redes: 'redes o canales: ["Instagram","LinkedIn"]', posts: 'publicaciones: [{"que":"Reel del equipo","red":"Instagram","dia":"2026-12-28"}]' },
    invento: {
      nombre: 'Calendario editorial', icono: '📅', resumen: 'Qué se publica, dónde y qué día',
      datos: { redes: ['Instagram', 'LinkedIn', 'TikTok', 'Blog'], ver: 'Todo', posts: [] },
      calculos: { visibles: "ordena(filtra(posts, ver == 'Todo' o red == ver), (hecho ? 1 : 0) + dia)", de_hoy: 'filtra(posts, no hecho y dia == hoy())', tarde: 'cuenta(posts, no hecho y dia < hoy())' },
      acciones: { quitar_publicadas: [{ quita: 'posts', donde: 'hecho' }] },
      cuerpo: { forma: 'montones', de: 'redes', valor: 'cuenta(posts, no hecho y red == fuera.fila)', etiqueta: '{fila}', texto: '{cuenta(posts, no hecho y red == fuera.fila)}' },
      pantalla: [
        { tipo: 'texto', texto: "{cuenta(de_hoy) > 0 ? 'Hoy toca: ' + junta(de_hoy.que) : 'Hoy no toca publicar nada'}{tarde > 0 ? ' · ' + tarde + (tarde == 1 ? ' atrasada' : ' atrasadas') : ''}", tono: "tarde > 0 ? 'coral' : cuenta(de_hoy) > 0 ? 'luz' : 'suave'" },
        pestanas({
          'Apuntar': [{ tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué se publica' }, { id: 'red', etiqueta: 'Dónde', tipo: 'opciones', opciones: 'redes' }, { id: 'dia', etiqueta: 'Qué día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Añadir', al_enviar: [{ anade: 'posts', fila: { que: 'que', red: 'red', dia: 'dia', hecho: 'falso' } }] }],
          'Calendario': [
            { tipo: 'opciones', dato: 'ver', opciones: "une('Todo', redes)" },
            { tipo: 'lista', de: 'visibles', texto: '{que}', detalle: '{red}', derecha: "{dia == hoy() ? 'Hoy' : fecha(dia)}", marca: 'hecho', quitar: true, tono: "hecho ? 'suave' : dia < hoy() ? 'coral' : dia == hoy() ? 'luz' : 'normal'", vacia: 'Nada previsto' },
            boton('Quitar lo publicado', 'quitar_publicadas', 'suave', { si: 'alguna(posts, hecho)' }),
          ],
          'Redes': [
            { tipo: 'formulario', campos: [{ id: 'cual', etiqueta: 'Otra red o canal' }], boton: 'Añadir red', al_enviar: [{ anade: 'redes', valor: 'cual' }] },
            { tipo: 'lista', de: 'redes', texto: '{fila}', quitar: true },
          ],
        }),
      ],
      como_se_usa: 'Dime «un reel el jueves en Instagram» y lo apunto. Cuando salga, táchalo.',
    },
    pruebas: [
      { con: { redes: ['Instagram', 'Blog'], posts: [{ que: 'Reel del equipo', red: 'Instagram', dia: '$hoy' }, { que: 'Guía de SEO', red: 'Blog', dia: '$hoy-2' }] }, lee: ['Hoy toca: Reel del equipo', '1 atrasada', 'Instagram 1'], pasos: [{ marca: 'Guía' }, { lee: [{ no: 'atrasada' }, 'Blog 0'] }, { envia: 'Añadir', valores: { que: 'Sorteo', red: 'Instagram', dia: '2027-12-30' } }, { lee: ['Instagram 2', 'Sorteo'] }, { pon: '', valor: 'Blog' }, { lee: ['Guía de SEO', { no: 'Sorteo' }] }, { pulsa: 'Quitar lo publicado' }, { lee: [{ no: 'Guía' }, 'Nada previsto'] }] },
    ],
  },
  {
    id: 'lanzar_campana',
    pide: [
      'Checklist antes de lanzar una campaña', 'Qué tengo que revisar antes de activar los anuncios', 'Repaso de la campaña de Google Ads antes de publicarla', 'Que no se me olvide el píxel ni las conversiones', 'Lista de lanzamiento de Meta Ads', 'Está todo listo para lanzar la campaña',
    ],
    para: 'Repaso de medición, anuncios, segmentación y dinero antes de activar una campaña de pago. Para el SEO de una página o la entrega de un proyecto hay otras.',
    ajusta: { campana: 'nombre de la campaña o del cliente', puntos: 'lista propia: [{"que":"Píxel puesto","parte":"Medición","clave":true}] (clave: imprescindible)' },
    invento: {
      nombre: 'Lanzar campaña', icono: '🚀', resumen: 'Lo que hay que revisar antes de activarla',
      datos: {
        campana: '', solo_claves: false,
        puntos: [
          { que: 'La conversión se registra (hecha una prueba)', parte: 'Medición', clave: true, hecho: false }, { que: 'Enlaces con sus UTM', parte: 'Medición', clave: false, hecho: false }, { que: 'Aviso de cookies y consentimiento', parte: 'Medición', clave: true, hecho: false },
          { que: 'La página carga rápido en el móvil', parte: 'Página', clave: true, hecho: false }, { que: 'El formulario o la compra funcionan', parte: 'Página', clave: true, hecho: false }, { que: 'La página dice lo mismo que el anuncio', parte: 'Página', clave: false, hecho: false },
          { que: 'Textos sin faltas y precios al día', parte: 'Anuncios', clave: true, hecho: false }, { que: 'Al menos tres versiones de anuncio', parte: 'Anuncios', clave: false, hecho: false }, { que: 'Imágenes en todos los formatos', parte: 'Anuncios', clave: false, hecho: false },
          { que: 'Zona, idioma y horario', parte: 'Público', clave: true, hecho: false }, { que: 'Exclusiones: clientes actuales y palabras negativas', parte: 'Público', clave: false, hecho: false },
          { que: 'Presupuesto diario y total', parte: 'Dinero', clave: true, hecho: false }, { que: 'Fecha de fin y forma de pago', parte: 'Dinero', clave: true, hecho: false }, { que: 'Visto bueno del cliente', parte: 'Dinero', clave: true, hecho: false },
        ],
      },
      calculos: { hechos: 'cuenta(puntos, hecho)', faltan_claves: 'cuenta(puntos, clave y no hecho)' },
      acciones: { otra_campana: [{ cada: 'puntos', haz: [{ pon: 'puntos', fila: 'indice', campo: 'hecho', valor: 'falso' }] }, { pon: 'campana', valor: "''" }] },
      cuerpo: { forma: 'medidor', valor: 'hechos', max: 'cuenta(puntos)', texto: '{hechos} de {cuenta(puntos)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{campana ? campana + ': ' : ''}{cuenta(puntos) == 0 ? 'Añade qué revisar' : faltan_claves == 0 ? '¡A lanzar!' : faltan_claves == 1 ? 'Falta 1 imprescindible' : 'Faltan ' + faltan_claves + ' imprescindibles'}", tono: "faltan_claves == 0 ? 'verde' : 'coral'" },
        { tipo: 'interruptor', dato: 'solo_claves', etiqueta: 'Ver solo lo imprescindible que falta' },
        { tipo: 'lista', de: 'filtra(puntos, no solo_claves o (clave y no hecho))', texto: '{que}', detalle: "{parte}{clave ? ' · imprescindible' : ''}", marca: 'hecho', quitar: true, vacia: 'No falta nada imprescindible' },
        { tipo: 'grupo', titulo: 'Preparar', piezas: [
          { tipo: 'campo', dato: 'campana', etiqueta: 'Campaña' },
          { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Algo más que revisar' }, { id: 'clave', etiqueta: 'Es imprescindible', tipo: 'interruptor' }], boton: 'Añadir', al_enviar: [{ anade: 'puntos', fila: { que: 'que', parte: "'Otros'", clave: 'clave', hecho: 'falso' } }] },
          boton('Empezar con otra campaña', 'otra_campana', 'suave', { activo: 'hechos > 0' }),
        ] },
      ],
      como_se_usa: 'Ve tachando. Cuando no falte nada imprescindible, te digo que la lances.',
    },
    pruebas: [
      { con: { campana: 'Rebajas' }, lee: ['0 de 14', 'Faltan 9 imprescindibles', 'Rebajas'], pasos: [{ marca: 'La conversión se registra' }, { marca: 'Enlaces con sus UTM' }, { lee: ['2 de 14', 'Faltan 8 imprescindibles'] }, { pon: 'Ver solo lo imprescindible que falta' , valor: true }, { lee: [{ no: 'La conversión se registra' }, { no: 'Al menos tres versiones' }, 'Visto bueno del cliente'] }, { pulsa: 'Empezar con otra campaña' }, { lee: ['0 de 14', { no: 'Rebajas' }] }] },
      { con: { puntos: [{ que: 'Píxel puesto', clave: true }] }, lee: ['Falta 1 imprescindible'], pasos: [{ marca: 'Píxel' }, { lee: ['¡A lanzar!', '1 de 1'] }] },
    ],
  },
  {
    id: 'repaso_seo',
    pide: [
      'Revisa el SEO de una página', 'Checklist de SEO para el blog', 'Está bien posicionada esta página para Google', 'Puntúa el SEO on page de un artículo', 'Qué tengo que mirar para que una página salga en Google', 'Auditoría SEO rápida de la web de un cliente',
    ],
    para: 'Repasar a mano el SEO de una página y sacar una nota de 0 a 100 con lo que más pesa. No entra en la web ni la analiza sola.',
    ajusta: { pagina: 'qué página o artículo se revisa', busqueda: 'la búsqueda por la que quiere salir' },
    invento: {
      nombre: 'Repaso SEO', icono: '🔎', resumen: 'La nota de SEO de una página y qué arreglar antes',
      datos: {
        pagina: '', busqueda: '',
        puntos: [
          { que: 'Responde de verdad a lo que busca la gente', peso: 5, hecho: false }, { que: 'Google puede indexarla', peso: 5, hecho: false }, { que: 'La búsqueda está en el título SEO (hasta 60 letras)', peso: 4, hecho: false },
          { que: 'Un solo H1, claro y con la búsqueda', peso: 3, hecho: false }, { que: 'Carga rápido y se lee bien en el móvil', peso: 4, hecho: false }, { que: 'Enlaces desde otras páginas de la web', peso: 3, hecho: false },
          { que: 'Descripción que dé ganas de entrar (hasta 155)', peso: 2, hecho: false }, { que: 'Dirección corta y con palabras', peso: 1, hecho: false }, { que: 'Subtítulos que ordenan el texto', peso: 2, hecho: false },
          { que: 'Imágenes ligeras y con texto alternativo', peso: 2, hecho: false }, { que: 'Autor, fecha y fuentes a la vista', peso: 2, hecho: false }, { que: 'Datos estructurados si tocan', peso: 1, hecho: false }, { que: 'No compite con otra página de la misma web', peso: 3, hecho: false },
        ],
      },
      calculos: { nota: 'suma(puntos, peso) > 0 ? redondea(100 * suma(filtra(puntos, hecho), peso) / suma(puntos, peso)) : 0', pendientes: 'ordena(filtra(puntos, no hecho), 0 - peso)' },
      acciones: {
        otra_pagina: [{ cada: 'puntos', haz: [{ pon: 'puntos', fila: 'indice', campo: 'hecho', valor: 'falso' }] }, { pon: 'pagina', valor: "''" }, { pon: 'busqueda', valor: "''" }],
        copiar_pendientes: [{ copia: "SEO{pagina ? ' de ' + pagina : ''}: {nota} de 100\nPor arreglar:\n{junta(mapa(pendientes, '- ' + que), '\n')}" }, { di: 'Copiado' }],
      },
      cuerpo: { forma: 'texto', texto: '{nota}' },
      pantalla: [
        { tipo: 'texto', texto: "{pagina ? pagina + '. ' : ''}{cuenta(pendientes) == 0 ? 'Todo en orden' : 'Lo primero, ' + minusculas(pendientes[0].que)}{busqueda ? ' · «' + busqueda + '»' : ''}", tono: "nota >= 80 ? 'verde' : nota >= 50 ? 'amarillo' : 'coral'" },
        { tipo: 'lista', de: 'ordena(puntos, 0 - peso)', texto: '{que}', derecha: "{peso >= 4 ? 'Clave' : peso >= 2 ? 'Ayuda' : 'Detalle'}", marca: 'hecho', quitar: false },
        fila({ tipo: 'campo', dato: 'pagina', etiqueta: 'Página' }, { tipo: 'campo', dato: 'busqueda', etiqueta: 'Búsqueda' }),
        fila(boton('Copiar lo pendiente', 'copiar_pendientes', 'normal', { activo: 'cuenta(pendientes) > 0' }), boton('Otra página', 'otra_pagina', 'suave', { activo: 'nota > 0' })),
      ],
      como_se_usa: 'Marca lo que ya cumple la página y te digo la nota y qué arreglar primero.',
    },
    pruebas: [
      { con: { pagina: 'Zapatos rojos' }, lee: ['Zapatos rojos', 'lo primero, responde de verdad'], pasos: [{ marca: 'Responde de verdad' }, { marca: 'Google puede' }, { lee: ['27', 'lo primero, la búsqueda está'] }, { marca: 'Carga rápido' }, { lee: ['38'] }, { pulsa: 'Copiar lo pendiente' }, { lee: [{ efecto: 'copia' }] }, { pulsa: 'Otra página' }, { lee: ['0', { no: 'Zapatos rojos' }] }] },
    ],
  },
  {
    id: 'textos_anuncios',
    pide: [
      'Cuenta los caracteres de los textos del anuncio', 'Me cabe este título en Google Ads', 'Contador de letras para titulares y descripciones', 'Escribir anuncios de 30 caracteres', 'Cuánto puede ocupar un título SEO', 'Guarda los textos de la campaña y avisa si me paso de largo', 'Límite de caracteres del asunto de un email',
    ],
    para: 'Escribir y guardar textos de anuncios, SEO o email viendo si caben en su límite de caracteres. No los inventa: los escribe la persona.',
    ajusta: { tipo: 'cuál escribe: "Título Google", "Descripción Google", "Texto Meta", "Título Meta", "Título SEO", "Descripción SEO", "Asunto email" o "A medida"', tope_propio: 'límite de caracteres, si es A medida', borrador: 'texto que quiere medir', textos: 'textos ya escritos: [{"cual":"Título Google","frase":"Café recién hecho"}]' },
    invento: {
      nombre: 'Textos de anuncios', icono: '✍️', resumen: 'Escribe tus textos y mira si caben',
      datos: {
        formatos: [{ nombre: 'Título Google', tope: 30 }, { nombre: 'Descripción Google', tope: 90 }, { nombre: 'Título Meta', tope: 40 }, { nombre: 'Texto Meta', tope: 125 }, { nombre: 'Título SEO', tope: 60 }, { nombre: 'Descripción SEO', tope: 155 }, { nombre: 'Asunto email', tope: 50 }, { nombre: 'A medida', tope: 0 }],
        tipo: 'Título Google', tope_propio: 100, borrador: '', textos: [],
      },
      calculos: { limite: "tipo == 'A medida' ? tope_propio : max(1, busca(formatos, nombre == tipo) ? busca(formatos, nombre == tipo).tope : 1)", van: 'largo(recorta(borrador))' },
      acciones: {
        guardar_texto: [{ si: 'van > 0', haz: [{ anade: 'textos', fila: { cual: 'tipo', frase: 'recorta(borrador)', tope: 'limite' } }, { pon: 'borrador', valor: "''" }] }],
        copiar_textos: [{ copia: "{junta(mapa(textos, cual + ': ' + frase), '\n')}" }, { di: 'Textos copiados' }],
      },
      cuerpo: { forma: 'medidor', valor: 'van', max: 'limite', texto: '{van} de {limite}' },
      pantalla: [
        { tipo: 'campo', dato: 'borrador', formato: 'largo', etiqueta: "{tipo}: {van > limite ? 'te pasas ' + (van - limite) : 'quedan ' + (limite - van)}" },
        { tipo: 'texto', texto: "{van - limite == 1 ? 'Sobra 1 carácter' : 'Sobran ' + (van - limite) + ' caracteres'}", tono: "'coral'", si: 'van > limite' },
        boton('Guardar', 'guardar_texto', 'principal', { activo: 'van > 0' }),
        { tipo: 'opciones', dato: 'tipo', opciones: 'formatos.nombre' },
        { tipo: 'contador', dato: 'tope_propio', etiqueta: 'Límite', min: 1, max: 3000, paso: 5, si: "tipo == 'A medida'" },
        { tipo: 'lista', de: 'textos', texto: '{frase}', detalle: '{cual}', derecha: "{largo(frase)}{tope > 0 ? '/' + tope : ''}", tono: "tope > 0 y largo(frase) > tope ? 'coral' : 'normal'", quitar: true, vacia: 'Aquí se guardan tus textos' },
        boton('Copiar todos', 'copiar_textos', 'normal', { si: 'cuenta(textos) > 0' }),
      ],
      como_se_usa: 'Elige qué escribes y ve tecleando: te digo cuántas letras te quedan.',
    },
    pruebas: [
      { con: { borrador: 'Café recién hecho' }, lee: ['17 de 30', 'quedan 13'], pasos: [{ pulsa: 'Guardar' }, { lee: ['0 de 30', 'Café recién hecho', '17/30'] }, { pon: 'Título Google: quedan 30', valor: 'Zapatos rojos de piel hechos a mano' }, { lee: ['35 de 30', 'te pasas 5', 'Sobran 5 caracteres'] }, { pon: '', valor: 'Descripción Google' }, { lee: ['35 de 90', { no: 'Sobran' }] }, { pulsa: 'Copiar todos' }, { lee: [{ efecto: 'copia' }] }] },
      { con: { tipo: 'A medida', tope_propio: 10 }, lee: ['0 de 10'], pasos: [{ pon: 'Límite', valor: 20 }, { lee: ['0 de 20'] }] },
    ],
  },
  {
    id: 'enlaces_utm',
    pide: [
      'Hazme un enlace con UTM', 'Generador de UTM para la newsletter', 'Etiqueta la url para saber de dónde vienen las visitas', 'Nombres de campaña para Analytics', 'Enlace de seguimiento para Instagram', 'Poner utm_source, utm_medium y utm_campaign a esta dirección',
    ],
    para: 'Montar enlaces con etiquetas UTM bien escritas (minúsculas, sin tildes ni espacios), copiarlos y guardarlos. No los acorta.',
    ajusta: { url: 'dirección de la página', origen: 'utm_source: instagram, newsletter…', medio: 'utm_medium: social, email, cpc…', campana: 'nombre de la campaña', contenido: 'para distinguir anuncios o botones' },
    invento: {
      nombre: 'Enlaces UTM', icono: '🔗', resumen: 'Enlaces etiquetados, siempre escritos igual',
      datos: {
        url: '', origen: '', medio: '', campana: '', contenido: '', guardados: [],
        sitios: [{ nombre: 'Instagram', fuente: 'instagram', via: 'social' }, { nombre: 'LinkedIn', fuente: 'linkedin', via: 'social' }, { nombre: 'Email', fuente: 'newsletter', via: 'email' }, { nombre: 'Google Ads', fuente: 'google', via: 'cpc' }, { nombre: 'Meta Ads', fuente: 'facebook', via: 'paid_social' }, { nombre: 'Código QR', fuente: 'qr', via: 'offline' }],
      },
      calculos: {
        entera: "contiene(url, '://') ? recorta(url) : 'https://' + recorta(url)", trozos: "parte(entera, '#')",
        listo: "recorta(url) != '' y recorta(origen) != '' y recorta(medio) != '' y recorta(campana) != ''",
        u_origen: enlazable('origen'), u_medio: enlazable('medio'), u_campana: enlazable('campana'), u_contenido: enlazable('contenido'),
        enlace: "listo ? trozos[0] + (contiene(trozos[0], '?') ? '&' : '?') + 'utm_source=' + u_origen + '&utm_medium=' + u_medio + '&utm_campaign=' + u_campana + (u_contenido != '' ? '&utm_content=' + u_contenido : '') + (cuenta(trozos) > 1 ? '#' + trozos[1] : '') : ''",
      },
      acciones: {
        copiar_enlace: [{ si: 'listo', haz: [{ copia: '{enlace}' }, { si: 'no contiene(guardados.enlace_final, enlace)', haz: [{ anade: 'guardados', fila: { enlace_final: 'enlace', titulo: "campana + ' · ' + origen" }, al_principio: true }] }, { di: 'Enlace copiado' }] }],
      },
      cuerpo: { forma: 'pequeno' },
      pantalla: [
        { tipo: 'campo', dato: 'url', etiqueta: 'Página', pista: 'tuweb.com/oferta' },
        { tipo: 'campo', dato: 'campana', etiqueta: 'Campaña', pista: 'Rebajas de enero' },
        { tipo: 'rejilla', de: 'sitios', columnas: 3, texto: '{nombre}', tono: "origen == fuente y medio == via ? 'luz' : 'normal'", toca: [{ pon: 'origen', valor: 'fuente' }, { pon: 'medio', valor: 'via' }] },
        fila({ tipo: 'campo', dato: 'origen', etiqueta: 'Origen' }, { tipo: 'campo', dato: 'medio', etiqueta: 'Medio' }),
        boton('Copiar y guardar', 'copiar_enlace', 'principal', { activo: 'listo' }),
        { tipo: 'texto', texto: '{enlace}', tono: "'luz'", si: 'listo' },
        { tipo: 'campo', dato: 'contenido', etiqueta: 'Contenido (si quieres)', pista: 'botón de arriba' },
        { tipo: 'lista', de: 'guardados', texto: '{titulo}', detalle: '{enlace_final}', derecha: 'Copiar', toca: [{ copia: '{enlace_final}' }, { di: 'Copiado' }], quitar: true, vacia: 'Aquí se guardan tus enlaces' },
      ],
      como_se_usa: 'Pon la página y la campaña, toca dónde va el enlace y cópialo.',
    },
    pruebas: [
      { con: { url: 'tuweb.com/oferta', campana: 'Rebajas de Enero & más' }, lee: [{ no: 'utm_source' }], pasos: [{ toca: 'Meta Ads' }, { lee: ['https://tuweb.com/oferta?utm_source=facebook&utm_medium=paid_social&utm_campaign=rebajas_de_enero_y_mas'] }, { pulsa: 'Copiar y guardar' }, { lee: [{ efecto: 'copia' }, 'Rebajas de Enero & más · facebook'] }, { pon: 'Página', valor: 'http://a.es/?x=1#precios' }, { pon: 'Contenido (si quieres)', valor: 'Botón año' }, { lee: ['http://a.es/?x=1&utm_source=facebook&utm_medium=paid_social&utm_campaign=rebajas_de_enero_y_mas&utm_content=boton_ano#precios'] }] },
    ],
  },
  {
    id: 'informe_mensual',
    pide: [
      'Prepara el informe del mes para el cliente', 'Compara los resultados de este mes con el anterior', 'Informe mensual de resultados', 'Cuánto han subido las ventas y los leads respecto al mes pasado', 'Resumen de métricas para enviarle al cliente', 'Variación en porcentaje de cada métrica',
    ],
    para: 'Comparar las métricas de un cliente con las del mes anterior, ver qué mejora y copiar el resumen. Los datos se ponen a mano.',
    ajusta: { cliente: 'nombre del cliente', mes_informe: 'mes del informe, en letra', metricas: 'métricas: [{"nombre":"Ventas (€)","antes":1000,"ahora":1200,"bajar":false}] (bajar: verdadero si es mejor que baje)' },
    invento: {
      nombre: 'Informe del mes', icono: '📊', resumen: 'Este mes frente al anterior, listo para enviar',
      datos: { cliente: '', mes_informe: '', conclusion: '', metricas: [{ nombre: 'Ventas (€)', antes: 0, ahora: 0, bajar: false }, { nombre: 'Leads', antes: 0, ahora: 0, bajar: false }, { nombre: 'Coste por lead (€)', antes: 0, ahora: 0, bajar: true }, { nombre: 'Visitas', antes: 0, ahora: 0, bajar: false }] },
      calculos: {
        cambios: 'mapa(metricas, antes > 0 ? redondea(100 * (ahora - antes) / antes, 1) : 0)',
        con_datos: 'cuenta(metricas, antes > 0)', mejoran: 'cuenta(metricas, antes > 0 y (bajar ? ahora < antes : ahora > antes))',
      },
      acciones: {
        copiar_informe: [{ copia: "Informe{cliente ? ' de ' + cliente : ''}{mes_informe ? ' · ' + mes_informe : ''}\n{junta(mapa(metricas, nombre + ': ' + num(ahora) + (antes > 0 ? ' (' + (cambios[indice] > 0 ? '+' : '') + pct(cambios[indice]) + ' frente al mes anterior)' : '')), '\n')}{conclusion ? '\n\n' + conclusion : ''}" }, { di: 'Informe copiado' }],
        mes_nuevo: [{ cada: 'metricas', haz: [{ pon: 'metricas', fila: 'indice', campo: 'antes', valor: 'ahora' }, { pon: 'metricas', fila: 'indice', campo: 'ahora', valor: '0' }] }, { pon: 'conclusion', valor: "''" }, { pon: 'mes_informe', valor: "''" }],
      },
      cuerpo: { forma: 'medidor', valor: 'mejoran', max: 'con_datos', texto: "{con_datos == 0 ? 'Pon los datos de los dos meses' : mejoran + ' de ' + con_datos + (con_datos == 1 ? ' mejora' : ' mejoran')}" },
      pantalla: [
        { tipo: 'texto', texto: "{cliente}{cliente y mes_informe ? ' · ' : ''}{mes_informe}", tono: "'luz'", si: "cliente != '' o mes_informe != ''" },
        pestanas({
          'Datos': [{ tipo: 'repite', de: 'metricas', vacia: 'Añade métricas en «Ajustes»', piezas: [fila(numero('fila.antes', '{nombre}, antes'), numero('fila.ahora', "Este mes{antes > 0 ? ' · ' + (cambios[indice] > 0 ? '+' : '') + pct(cambios[indice]) : ''}"))] }],
          'Resumen': [
            { tipo: 'lista', de: 'metricas', texto: '{nombre}', detalle: '{num(antes)} → {num(ahora)}', derecha: "{antes > 0 ? (cambios[indice] > 0 ? '+' : '') + pct(cambios[indice]) : '-'}", tono: "antes <= 0 o ahora == antes ? 'normal' : (bajar ? ahora < antes : ahora > antes) ? 'verde' : 'coral'", quitar: false, vacia: 'Sin métricas' },
            { tipo: 'campo', dato: 'conclusion', formato: 'largo', etiqueta: 'Conclusión y próximos pasos' },
            boton('Copiar el informe', 'copiar_informe', 'principal', { activo: 'cuenta(metricas) > 0' }),
          ],
          'Ajustes': [
            fila({ tipo: 'campo', dato: 'cliente', etiqueta: 'Cliente' }, { tipo: 'campo', dato: 'mes_informe', etiqueta: 'Mes' }),
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra métrica' }, { id: 'bajar', etiqueta: 'Es mejor que baje', tipo: 'interruptor' }], boton: 'Añadir', al_enviar: [{ anade: 'metricas', fila: { nombre: 'nombre', antes: '0', ahora: '0', bajar: 'bajar' } }] },
            { tipo: 'lista', de: 'metricas', texto: '{nombre}', quitar: true },
            boton('Pasar al mes siguiente', 'mes_nuevo', 'suave', { activo: 'alguna(metricas, ahora > 0)' }),
          ],
        }),
      ],
      como_se_usa: 'Dime los números de este mes y del anterior, y copias el resumen para el cliente.',
    },
    pruebas: [
      { con: { cliente: 'Café Sol', mes_informe: 'Noviembre', metricas: [{ nombre: 'Ventas (€)', antes: 8000, ahora: 10000 }, { nombre: 'Coste por lead (€)', antes: 20, ahora: 15, bajar: true }, { nombre: 'Leads', antes: 40, ahora: 37 }] }, lee: ['Café Sol · Noviembre', '2 de 3 mejoran', '+25 %', '-25 %', '-7,5 %'], pasos: [{ pon: 'Este mes · +25 %', valor: 7000 }, { lee: ['1 de 3 mejoran', '-12,5 %'] }, { pulsa: 'Copiar el informe' }, { lee: [{ efecto: 'copia' }] }, { pulsa: 'Pasar al mes siguiente' }, { lee: ['7000 → 0', '0 de 3 mejoran|1 de 3 mejoran'] }] },
      { lee: ['Pon los datos de los dos meses'], pasos: [{ envia: 'Añadir', valores: { nombre: 'Seguidores' } }, { lee: ['Seguidores', 'Pon los datos'] }] },
    ],
  },
  {
    id: 'clientes_agencia',
    pide: [
      'Lista de clientes de la agencia y cómo van', 'Qué clientes están en riesgo de irse', 'Cuánto facturamos al mes con las cuotas', 'Semáforo de clientes', 'Estado de todas las cuentas de la agencia', 'Apunta un cliente nuevo de 900 euros al mes', 'Cartera de clientes con su cuota',
    ],
    para: 'Los clientes fijos de la agencia con su cuota y si van bien, regular o en peligro. No lleva posibles clientes ni el gasto en anuncios.',
    ajusta: { clientes: 'clientes: [{"nombre":"Café Sol","cuota":900,"estado":0,"apunte":"Renueva en marzo"}] (estado: 0 bien, 1 ojo, 2 peligro)' },
    invento: {
      nombre: 'Clientes', icono: '🚥', resumen: 'Tus clientes, su cuota y cómo van',
      datos: { estados: ['Bien', 'Ojo', 'Peligro'], clientes: [] },
      calculos: { total: 'suma(clientes, cuota)', en_peligro: 'suma(filtra(clientes, estado == 2), cuota)', mayor: 'cuenta(clientes) > 0 y total > 0 ? el_mayor(clientes, cuota) : nada' },
      cuerpo: { forma: 'montones', de: 'estados', valor: 'cuenta(clientes, estado == fuera.indice)', etiqueta: '{fila}', texto: '{cuenta(clientes, estado == fuera.indice)}' },
      pantalla: [
        fila(cifra('Al mes', 'euros(total)', { tono: "'luz'" }), cifra('En peligro', 'euros(en_peligro)', { tono: "en_peligro > 0 ? 'coral' : 'normal'" })),
        { tipo: 'texto', texto: '{mayor.nombre} es el {pct(100 * mayor.cuota / total, 0)} de lo que facturas: mucho en una sola cuenta', tono: "'amarillo'", si: 'cuenta(clientes) > 2 y mayor y mayor.cuota > total * 0.4' },
        { tipo: 'lista', de: 'ordena(clientes, 0 - estado)', texto: '{nombre}', detalle: "{estados[estado]}{apunte ? ' · ' + apunte : ''}", derecha: '{euros(cuota)}', tono: "estado == 2 ? 'coral' : estado == 1 ? 'amarillo' : 'verde'", toca: [{ pon: 'clientes', fila: 'fila', campo: 'estado', valor: 'resto(estado + 1, 3)' }], quitar: true, vacia: 'Añade tu primer cliente' },
        nota('Toca un cliente para cambiar cómo va.', { si: 'cuenta(clientes) > 0' }),
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Cliente' }, { id: 'cuota', etiqueta: 'Al mes (€)', tipo: 'numero' }, { id: 'apunte', etiqueta: 'Nota (si quieres)', obligatorio: false }], boton: 'Añadir', al_enviar: [{ anade: 'clientes', fila: { nombre: 'nombre', cuota: 'cuota', estado: '0', apunte: 'apunte' } }] },
      ],
      como_se_usa: 'Dime tus clientes con su cuota y tócalos para cambiar cómo van.',
    },
    pruebas: [
      { con: { clientes: [{ nombre: 'Café Sol', cuota: 900 }, { nombre: 'Moda Luna', cuota: 2000, estado: 1 }, { nombre: 'Taller Ruiz', cuota: 600 }] }, lee: ['3500 €', 'Bien 2', 'Ojo 1', 'Moda Luna es el 57 %'], pasos: [{ toca: 'Moda Luna' }, { lee: ['En peligro: 2000 €', 'Peligro 1'] }, { toca: 'Moda Luna' }, { lee: ['Bien 3', 'En peligro: 0 €'] }, { quita: 'Moda Luna' }, { envia: 'Añadir', valores: { nombre: 'Nuevo', cuota: 450.5, apunte: 'Renueva en marzo' } }, { lee: ['1950,50 €', 'Renueva en marzo', 'Café Sol es el 46 %'] }] },
    ],
  },
  {
    id: 'puntuar_ideas',
    pide: [
      'Prioriza las ideas de marketing con ICE', 'Qué idea hacemos primero', 'Puntuar experimentos por impacto, confianza y facilidad', 'Método RICE para ordenar proyectos', 'Tengo muchas ideas para crecer y no sé por cuál empezar', 'Ordena los tests de la web por impacto y esfuerzo',
    ],
    para: 'Ordenar ideas o experimentos con una nota ICE (impacto, confianza, facilidad) o RICE (alcance, impacto, confianza, esfuerzo). Para votar entre varias personas está la votación.',
    ajusta: { metodo: '"ICE" o "RICE"', ideas: 'ideas ICE: [{"que":"Test del botón","impacto":8,"confianza":7,"facilidad":9}] (del 1 al 10); RICE lleva "alcance", "impacto" (0.25 a 3), "confianza" en porcentaje y "esfuerzo" en semanas' },
    invento: {
      nombre: 'Puntuar ideas', icono: '💡', resumen: 'Qué idea va primero, con números',
      datos: { metodo: 'ICE', ideas: [] },
      calculos: {
        de_ice: 'filtra(ideas, facilidad > 0)', de_rice: 'filtra(ideas, no (facilidad > 0))',
        orden: "metodo == 'ICE' ? ordena(de_ice, 0 - impacto * confianza * facilidad) : ordena(de_rice, 0 - (esfuerzo > 0 ? alcance * impacto * confianza / 100 / esfuerzo : 0))",
        notas: "mapa(orden, metodo == 'ICE' ? impacto * confianza * facilidad : esfuerzo > 0 ? redondea(alcance * impacto * confianza / 100 / esfuerzo) : 0)",
      },
      cuerpo: { forma: 'montones', de: 'primeros(orden, 5)', valor: 'notas[indice]', etiqueta: '{que}', texto: '{num(notas[indice])}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: 'Primero: {orden[0].que}', tono: "'luz'", si: 'cuenta(orden) > 1' },
        { tipo: 'opciones', dato: 'metodo', opciones: ['ICE', 'RICE'] },
        { tipo: 'formulario', si: "metodo == 'ICE'", campos: [{ id: 'que', etiqueta: 'Idea' }, { id: 'impacto', etiqueta: 'Impacto, del 1 al 10', tipo: 'numero' }, { id: 'confianza', etiqueta: 'Confianza', tipo: 'numero' }, { id: 'facilidad', etiqueta: 'Facilidad, 1 a 10', tipo: 'numero' }], boton: 'Añadir', al_enviar: [{ anade: 'ideas', fila: { que: 'que', alcance: '0', impacto: 'limita(impacto, 1, 10)', confianza: 'limita(confianza, 1, 10)', facilidad: 'limita(facilidad, 1, 10)', esfuerzo: '0' } }] },
        { tipo: 'formulario', si: "metodo == 'RICE'", campos: [{ id: 'que', etiqueta: 'Idea' }, { id: 'alcance', etiqueta: 'Personas al mes', tipo: 'numero' }, { id: 'esfuerzo', etiqueta: 'Semanas de trabajo', tipo: 'numero' }, { id: 'impacto', etiqueta: 'Impacto', tipo: 'opciones', opciones: [{ texto: 'Mínimo', valor: 0.25 }, { texto: 'Bajo', valor: 0.5 }, { texto: 'Medio', valor: 1 }, { texto: 'Alto', valor: 2 }, { texto: 'Enorme', valor: 3 }], inicial: '1' }, { id: 'confianza', etiqueta: 'Confianza', tipo: 'opciones', opciones: [{ texto: '50 %', valor: 50 }, { texto: '80 %', valor: 80 }, { texto: '100 %', valor: 100 }], inicial: '80' }], boton: 'Añadir', al_enviar: [{ anade: 'ideas', fila: { que: 'que', alcance: 'alcance', impacto: 'impacto', confianza: 'confianza', facilidad: '0', esfuerzo: 'max(0.1, esfuerzo)' } }] },
        { tipo: 'lista', de: 'orden', texto: '{indice + 1}. {que}', detalle: "{metodo == 'ICE' ? 'Impacto ' + num(impacto) + ', confianza ' + num(confianza) + ', facilidad ' + num(facilidad) : num(alcance) + ' personas, impacto ' + num(impacto) + ', ' + num(esfuerzo) + (esfuerzo == 1 ? ' semana' : ' semanas')}", derecha: '{num(notas[indice])}', quitar: true, vacia: 'Añade la primera idea' },
      ],
      como_se_usa: 'Dime cada idea con su impacto, confianza y facilidad del uno al diez, y te las ordeno.',
    },
    pruebas: [
      { con: { ideas: [{ que: 'Test del botón', impacto: 5, confianza: 8, facilidad: 10 }, { que: 'Web nueva', impacto: 10, confianza: 7, facilidad: 2 }] }, lee: ['Primero: Test del botón', '400', '140', '2. Web nueva'], pasos: [{ envia: 'Añadir', valores: { que: 'Vídeos', impacto: 9, confianza: 9, facilidad: 50 } }, { lee: ['Primero: Vídeos', '810'] }, { quita: 'Vídeos' }, { lee: ['Primero: Test del botón'] }] },
      { con: { metodo: 'RICE' }, lee: ['Añade la primera idea'], pasos: [{ envia: 'Añadir', valores: { que: 'Chat', alcance: 1000, impacto: 2, confianza: 80, esfuerzo: 4 } }, { envia: 'Añadir', valores: { que: 'Reseñas', alcance: 500, impacto: 1, confianza: 100, esfuerzo: 0.5 } }, { lee: ['1. Reseñas', '1000', '2. Chat', '400'] }, { pon: '', valor: 'ICE' }, { lee: ['Añade la primera idea'] }] },
    ],
  },
  {
    id: 'interaccion_redes',
    pide: [
      'Tasa de interacción de Instagram', 'Qué publicación ha funcionado mejor', 'Calcula el engagement de los últimos posts', 'Alcance e interacciones de las redes', 'Mi reel ha tenido 5000 de alcance y 300 interacciones, está bien', 'Rendimiento de las publicaciones del mes',
    ],
    para: 'Interacción de cada publicación sobre su alcance, la media y cuál funcionó mejor. No planifica publicaciones.',
    ajusta: { posts: 'publicaciones: [{"que":"Reel","alcance":5000,"interacciones":300}]', seguidores: 'seguidores de la cuenta' },
    invento: {
      nombre: 'Interacción en redes', icono: '❤️', resumen: 'Qué publicaciones enganchan más',
      datos: { posts: [], seguidores: 0 },
      calculos: { alcance_total: 'suma(posts, alcance)', con_alcance: 'filtra(posts, alcance > 0)', media_total: entre('100 * suma(posts, interacciones)', 'suma(posts, alcance)'), mejor: 'cuenta(con_alcance) > 0 ? el_mayor(con_alcance, interacciones / alcance) : nada' },
      cuerpo: { forma: 'texto', texto: '{pct(media_total)}' },
      pantalla: [
        { tipo: 'texto', texto: "{cuenta(con_alcance) > 1 ? 'La que más engancha: ' + mejor.que : 'Interacción media sobre el alcance'}", tono: "cuenta(con_alcance) > 1 ? 'luz' : 'suave'" },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Publicación' }, { id: 'alcance', etiqueta: 'Alcance', tipo: 'numero' }, { id: 'interacciones', etiqueta: 'Interacciones', tipo: 'numero' }], boton: 'Añadir', en: 'posts' },
        { tipo: 'grafico', forma: 'barras', de: 'primeros(ordena(con_alcance, 0 - interacciones / alcance), 8)', etiqueta: '{que}', valor: '100 * interacciones / alcance', texto: '{pct(100 * interacciones / alcance)}', si: 'cuenta(con_alcance) > 1' },
        { tipo: 'lista', de: 'posts', texto: '{que}', detalle: '{num(interacciones)} interacciones de {num(alcance)}', quitar: true, vacia: 'Suma me gusta, comentarios, guardados y compartidos' },
        fila(numero('seguidores', 'Seguidores'), cifra('Por seguidor', `pct(${entre('100 * suma(posts, interacciones) / max(1, cuenta(posts))', 'seguidores')})`, { detalle: 'media por publicación' })),
      ],
      como_se_usa: 'Dime el alcance y las interacciones de cada publicación y te digo cuál engancha más.',
    },
    pruebas: [
      { con: { seguidores: 2000 }, lee: ['0 %', 'Suma me gusta'], pasos: [{ envia: 'Añadir', valores: { que: 'Reel', alcance: 5000, interacciones: 300 } }, { envia: 'Añadir', valores: { que: 'Carrusel', alcance: 1000, interacciones: 90 } }, { lee: ['La que más engancha: Carrusel', '6,5 %', 'Reel 6 %', 'Carrusel 9 %', '9,8 %'] }, { quita: 'Carrusel' }, { lee: ['6 %', '15 %', { no: 'La que más' }] }, { envia: 'Añadir', valores: { que: 'Foto', alcance: 0, interacciones: 0 } }, { lee: ['6 %'] }] },
    ],
  },
  {
    id: 'margen_agencia',
    pide: [
      'Con qué clientes gana dinero la agencia', 'Margen de cada cliente según las horas que le echamos', 'Rentabilidad por cuenta', 'Un cliente paga 1200 y le dedicamos 20 horas, compensa', 'A qué precio por hora real nos sale cada cliente', 'Qué cliente nos está costando dinero',
    ],
    para: 'Beneficio y margen de cada cliente de la agencia: cuota menos horas del equipo y gastos externos. No es el margen de un producto.',
    ajusta: { coste_hora: 'lo que cuesta una hora del equipo en euros', minimo: 'margen mínimo que se quiere, en tanto por ciento', clientes: 'clientes: [{"nombre":"Café Sol","cuota":1200,"horas":20,"externos":100}]' },
    invento: {
      nombre: 'Margen por cliente', icono: '🧮', resumen: 'Qué clientes dejan dinero y cuáles no',
      datos: { coste_hora: 25, minimo: 30, clientes: [] },
      calculos: {
        gana: 'mapa(clientes, cuota - horas * coste_hora - externos)', total: 'suma(clientes, cuota)',
        media: entre('100 * suma(gana)', 'suma(clientes, cuota)'),
        flojos: 'cuenta(clientes, cuota <= 0 o 100 * gana[indice] / cuota < minimo)',
      },
      cuerpo: { forma: 'texto', texto: '{pct(media, 0)}' },
      pantalla: [
        { tipo: 'texto', texto: "{cuenta(clientes) == 0 ? 'Margen de la agencia. Añade tus clientes' : flojos == 0 ? 'Todos por encima del ' + pct(minimo) : flojos == 1 ? 'Hay 1 cliente por debajo del ' + pct(minimo) : 'Hay ' + flojos + ' clientes por debajo del ' + pct(minimo)}", tono: "cuenta(clientes) == 0 ? 'suave' : flojos > 0 ? 'coral' : 'verde'" },
        { tipo: 'lista', si: 'cuenta(clientes) > 0', de: 'clientes', texto: '{nombre}', detalle: "{pct(cuota > 0 ? 100 * gana[indice] / cuota : 0)} de margen{horas > 0 ? ' · la hora sale a ' + euros((cuota - externos) / horas) : ''}", derecha: '{euros(gana[indice])}', tono: "gana[indice] < 0 ? 'coral' : cuota <= 0 o 100 * gana[indice] / cuota < minimo ? 'amarillo' : 'verde'", quitar: true },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Cliente' }, { id: 'cuota', etiqueta: 'Paga (€)', tipo: 'numero' }, { id: 'horas', etiqueta: 'Horas', tipo: 'numero' }, { id: 'externos', etiqueta: 'Gastos externos (€)', tipo: 'numero', inicial: '0' }], boton: 'Añadir', en: 'clientes' },
        { tipo: 'contador', dato: 'coste_hora', etiqueta: 'Coste por hora (€)', min: 0, max: 300 }, { tipo: 'contador', dato: 'minimo', etiqueta: 'Margen mínimo (%)', min: 0, max: 90, paso: 5 },
      ],
      como_se_usa: 'Dime lo que paga cada cliente y las horas que le echáis, y te digo cuál compensa.',
    },
    pruebas: [
      { con: { clientes: [{ nombre: 'Café Sol', cuota: 1200, horas: 20, externos: 100 }, { nombre: 'Moda Luna', cuota: 800, horas: 36 }] }, lee: ['25 %', 'Café Sol · 50 % de margen · la hora sale a 55 € · 600 €', '-12,5 %', '-100 €', 'Hay 1 cliente por debajo del 30 %'], pasos: [{ pon: 'Coste por hora (€)', valor: 10 }, { lee: ['67 %', '55 %', 'Todos por encima'] }, { envia: 'Añadir', valores: { nombre: 'Favor', cuota: 0, horas: 5 } }, { lee: ['Hay 1 cliente', '-50 €'] }] },
      { lee: ['0 %', 'Añade tus clientes'], pasos: [{ envia: 'Añadir', valores: { nombre: 'Uno', cuota: 100, horas: 0 } }, { lee: ['100 %', 'Todos por encima'] }] },
    ],
  },
  {
    id: 'alta_cliente',
    pide: [
      'Pasos para dar de alta a un cliente nuevo', 'Empezamos con un cliente, qué le tengo que pedir', 'Onboarding de clientes de la agencia', 'Accesos que hay que pedirle al cliente: Analytics, Google Ads y Meta', 'Arranque de una cuenta nueva paso a paso', 'Bienvenida a un cliente: contrato, accesos y primera reunión',
    ],
    para: 'Arrancar con un cliente nuevo de la agencia, un paso detrás de otro: contrato, accesos, información y primera reunión.',
    ajusta: { cliente: 'nombre del cliente', pasos: 'pasos propios: [{"que":"Contrato firmado"}]' },
    invento: {
      nombre: 'Cliente nuevo', icono: '🤗', resumen: 'El arranque con un cliente, paso a paso',
      datos: {
        cliente: '',
        pasos: [
          { que: 'Presupuesto aceptado y contrato firmado', hecho: false }, { que: 'Datos de facturación y forma de pago', hecho: false }, { que: 'Encargo de tratamiento de datos firmado', hecho: false }, { que: 'Quién decide y quién contesta en su equipo', hecho: false },
          { que: 'Objetivo del primer trimestre, con un número', hecho: false }, { que: 'Acceso a Google Analytics y Search Console', hecho: false }, { que: 'Acceso a Google Ads', hecho: false }, { que: 'Acceso al administrador comercial de Meta', hecho: false },
          { que: 'Acceso a la web y a Tag Manager', hecho: false }, { que: 'Logo, fotos, tono y manual de marca', hecho: false }, { que: 'Competidores y clientes ideales', hecho: false }, { que: 'Reunión de arranque', hecho: false }, { que: 'Fecha del primer informe', hecho: false },
        ],
      },
      calculos: { hechos: 'cuenta(pasos, hecho)', siguiente_pos: 'posicion(pasos, no hecho)', acabado: 'cuenta(pasos) > 0 y siguiente_pos < 0' },
      acciones: {
        paso_hecho: [{ si: 'siguiente_pos >= 0', haz: [{ pon: 'pasos', fila: 'siguiente_pos', campo: 'hecho', valor: 'verdadero' }, { suena: 'bien' }, { si: 'acabado', haz: [{ celebra: true }, { di: 'Cliente en marcha' }] }] }],
        dejar_para_luego: [{ si: 'siguiente_pos >= 0', haz: [{ anade: 'pasos', fila: { que: 'pasos[siguiente_pos].que', hecho: 'falso' } }, { quita: 'pasos', fila: 'siguiente_pos' }] }],
        otro_cliente: [{ cada: 'pasos', haz: [{ pon: 'pasos', fila: 'indice', campo: 'hecho', valor: 'falso' }] }, { pon: 'cliente', valor: "''" }],
        copiar_lo_que_falta: [{ copia: "Para arrancar{cliente ? ' con ' + cliente : ''} nos falta:\n{junta(mapa(filtra(pasos, no hecho), '- ' + que), '\n')}" }, { di: 'Copiado' }],
      },
      cuerpo: { forma: 'medidor', valor: 'hechos', max: 'cuenta(pasos)', texto: "{cliente ? cliente + ': ' : ''}{hechos} de {cuenta(pasos)}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cuenta(pasos) == 0 ? 'Añade el primer paso' : acabado ? 'Cliente en marcha' : pasos[siguiente_pos].que}", tono: "acabado ? 'verde' : 'luz'" },
        fila(boton('Hecho', 'paso_hecho', 'principal', { si: 'siguiente_pos >= 0' }), boton('Para luego', 'dejar_para_luego', 'normal', { si: 'cuenta(pasos, no hecho) > 1' }), boton('Otro cliente', 'otro_cliente', 'normal', { si: 'acabado' })),
        pestanas({
          'Todos': [{ tipo: 'lista', de: 'pasos', texto: '{que}', marca: 'hecho', quitar: true }, boton('Copiar lo que falta', 'copiar_lo_que_falta', 'suave', { si: 'siguiente_pos >= 0' })],
          'Cambiar': [{ tipo: 'campo', dato: 'cliente', etiqueta: 'Cliente' }, { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otro paso' }], boton: 'Añadir', al_enviar: [{ anade: 'pasos', fila: { que: 'que', hecho: 'falso' } }] }],
        }),
      ],
      como_se_usa: 'Te voy diciendo qué toca. Dale a hecho, o déjalo para luego.',
    },
    pruebas: [
      { con: { cliente: 'Moda Luna' }, lee: ['Moda Luna: 0 de 13', 'Presupuesto aceptado'], pasos: [{ pulsa: 'Hecho' }, { lee: ['1 de 13'] }, { pulsa: 'Para luego' }, { lee: ['13. [ ] Datos de facturación', '1 de 13'] }, { pulsa: 'Copiar lo que falta' }, { lee: [{ efecto: 'copia' }] }] },
      { con: { pasos: ['Contrato', 'Accesos'] }, pasos: [{ pulsa: 'Para luego' }, { pulsa: 'Hecho' }, { lee: ['1 de 2', '[x] Accesos'] }, { pulsa: 'Hecho' }, { lee: ['Cliente en marcha', '2 de 2', { efecto: 'celebra' }] }, { pulsa: 'Otro cliente' }, { lee: ['0 de 2'] }] },
    ],
  },
];
