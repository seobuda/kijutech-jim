// Compras y cosas de casa. Cómo se escribe una herramienta: docs/inventos/almacen.md
export const titulo = 'Compras';
export const icono = '🛒';

const numero = (dato, etiqueta) => ({ tipo: 'campo', dato, etiqueta, formato: 'numero' });
const cifra = (etiqueta, valor, tono) => ({ tipo: 'cifra', etiqueta, valor, ...(tono && { tono }) });
const fila = (...piezas) => ({ tipo: 'fila', piezas });
const quitarHechos = (lista) => ({ quitar_lo_tachado: [{ quita: lista, donde: 'hecho' }] });
/** Cuántos días faltan, dicho como se dice. `f`: la fórmula de la fecha. */
const cuando = (f) => `${f} == hoy() ? 'hoy' : ${f} == suma_dias(hoy(), 1) ? 'mañana' : ${f} < hoy() ? 'hace ' + dias_entre(${f}, hoy()) + (dias_entre(${f}, hoy()) == 1 ? ' día' : ' días') : 'en ' + dias_entre(hoy(), ${f}) + ' días'`;

export default [
  {
    id: 'lista_compra',
    pide: [
      'Hazme la lista de la compra', 'Apunta leche, pan y huevos', 'Tengo que ir al súper, ayúdame a no olvidar nada', 'Una lista para ir tachando en el supermercado', 'Añade dos kilos de tomates a la lista', 'Lo que hay que comprar esta semana',
    ],
    para: 'La lista de la compra de siempre: apuntar y tachar. Con precios y total, compra_con_precios; ordenada por secciones, compra_por_pasillos.',
    ajusta: { cosas: 'lo que hay que comprar: [{"que":"Leche","cuanto":"2 litros"}]; cuanto puede ir vacío' },
    invento: {
      nombre: 'Lista de la compra', icono: '🛒', resumen: 'Apunta lo que falta y táchalo al cogerlo',
      datos: { cosas: [] },
      calculos: { cogidas: 'cuenta(cosas, hecho)', faltan: 'cuenta(cosas) - cogidas' },
      acciones: quitarHechos('cosas'),
      cuerpo: { forma: 'medidor', valor: 'cogidas', max: 'cuenta(cosas)', texto: "{cuenta(cosas) == 0 ? 'Lista vacía' : faltan == 0 ? '¡Lo tienes todo!' : faltan == 1 ? 'Falta 1' : 'Faltan ' + faltan}" },
      pantalla: [
        { tipo: 'lista', de: 'ordena(cosas, hecho ? 1 : 0)', texto: '{que}', derecha: '{cuanto}', marca: 'hecho', quitar: true, vacia: 'Apunta lo primero que haga falta' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué falta' }, { id: 'cuanto', etiqueta: 'Cuánto', obligatorio: false, pista: 'si hace falta' }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { que: 'que', cuanto: 'cuanto', hecho: 'falso' } }] },
        { tipo: 'boton', texto: 'Quitar lo tachado', haz: 'quitar_lo_tachado', estilo: 'suave', si: 'cogidas > 0' },
      ],
      como_se_usa: 'Dime «añade leche y pan» y toca cada cosa al echarla al carro.',
    },
    pruebas: [
      { con: { cosas: ['Leche', { que: 'Tomates', cuanto: '2 kilos' }] }, lee: ['Leche', 'Tomates', '2 kilos', 'Faltan 2'], pasos: [{ marca: 'Leche' }, { lee: ['Falta 1', '[x] Leche'] }, { envia: 'Añadir', valores: { que: 'Pan' } }, { lee: ['Faltan 2', 'Pan'] }, { pulsa: 'Quitar lo tachado' }, { lee: [{ no: 'Leche' }, 'Faltan 2'] }] },
      { lee: ['Lista vacía'], pasos: [{ envia: 'Añadir', valores: { que: 'Sal' } }, { marca: 'Sal' }, { lee: ['¡Lo tienes todo!'] }] },
    ],
  },
  {
    id: 'compra_con_precios',
    pide: [
      'Lista de la compra con precios', 'Quiero saber cuánto llevo gastado en el carro', 'Que no me pase de 60 euros en el súper', 'Suma los precios según voy comprando', 'Cuánto me va a costar la compra', 'Voy al supermercado con un presupuesto de 40 euros',
    ],
    para: 'Una compra sumando precios, con lo que va en el carro y un tope de gasto. Sin precios, lista_compra.',
    ajusta: { cosas: 'los productos: [{"que":"Leche","precio":0.95,"cuantos":6}]', tope: 'lo máximo que quiere gastar' },
    invento: {
      nombre: 'Compra con precios', icono: '🧮', resumen: 'Suma la compra mientras llenas el carro',
      datos: { cosas: [], tope: 0 },
      calculos: { total: 'suma(cosas, precio * cuantos)', carro: 'suma(filtra(cosas, hecho), precio * cuantos)' },
      acciones: { empezar_otra: [{ vacia: 'cosas' }] },
      cuerpo: { forma: 'texto', texto: '{euros(total)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{tope <= 0 ? 'En el carro: ' + euros(carro) : total > tope ? 'Te pasas ' + euros(total - tope) : 'Te quedan ' + euros(tope - total)}", tono: "tope > 0 y total > tope ? 'coral' : 'luz'" },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'precio', etiqueta: 'Precio', tipo: 'numero' }, { id: 'cuantos', etiqueta: 'Cuántos', tipo: 'numero', inicial: '1' }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { que: 'que', precio: 'precio', cuantos: 'cuantos', hecho: 'falso' } }] },
        { tipo: 'lista', de: 'cosas', texto: '{que}', detalle: "{cuantos == 1 ? '' : num(cuantos) + ' × ' + euros(precio)}", derecha: '{euros(precio * cuantos)}', marca: 'hecho', quitar: true, vacia: 'Añade lo primero con su precio' },
        numero('tope', 'No quiero pasar de (€)'),
        { tipo: 'boton', texto: 'Empezar otra compra', haz: 'empezar_otra', estilo: 'suave', si: 'cuenta(cosas) > 0' },
      ],
      como_se_usa: 'Dime «seis de leche a 95 céntimos» y voy sumando.',
    },
    pruebas: [
      { con: { cosas: [{ que: 'Leche', precio: 0.95, cuantos: 6 }], tope: 10 }, lee: ['5,70 €', 'Te quedan 4,30 €', '6 × 0,95 €'], pasos: [{ envia: 'Añadir', valores: { que: 'Aceite', precio: 5.5 } }, { lee: ['11,20 €', 'Te pasas 1,20 €'] }, { pon: 'No quiero pasar de (€)', valor: 0 }, { marca: 'Aceite' }, { lee: ['En el carro: 5,50 €'] }, { pulsa: 'Empezar otra compra' }, { lee: ['0 €', 'Añade lo primero'] }] },
    ],
  },
  {
    id: 'compra_por_pasillos',
    pide: [
      'La lista del súper ordenada por secciones', 'Lista de la compra por pasillos', 'Sepárame la compra en fruta, carne, limpieza y congelados', 'Quiero no dar vueltas por el supermercado', 'Agrupa lo que tengo que comprar por zonas', 'Compra por tiendas: frutería, panadería y farmacia',
    ],
    para: 'La lista de la compra agrupada por pasillos, secciones o tiendas, en el orden en que se recorren.',
    ajusta: { cosas: 'lo que hay que comprar, cada cosa en su pasillo: [{"que":"Manzanas","pasillo":"Fruta y verdura"}]', pasillos: 'los pasillos o tiendas en orden: ["Frutería","Panadería"]' },
    invento: {
      nombre: 'Compra por pasillos', icono: '🏪', resumen: 'La lista ordenada como recorres el súper',
      datos: { pasillos: ['Fruta y verdura', 'Carne y pescado', 'Lácteos y huevos', 'Pan', 'Despensa', 'Bebidas', 'Limpieza', 'Higiene', 'Congelados'], cosas: [] },
      calculos: { con_algo: 'filtra(unicos(une(pasillos, cosas.pasillo)), contiene(cosas.pasillo, fila))', cogidas: 'cuenta(cosas, hecho)', faltan: 'cuenta(cosas) - cogidas' },
      acciones: quitarHechos('cosas'),
      cuerpo: { forma: 'medidor', valor: 'cogidas', max: 'cuenta(cosas)', texto: "{cuenta(cosas) == 0 ? 'Lista vacía' : faltan == 0 ? '¡Lo tienes todo!' : faltan == 1 ? 'Falta 1' : 'Faltan ' + faltan}" },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Comprar', piezas: [
            { tipo: 'repite', de: 'con_algo', piezas: [{ tipo: 'grupo', titulo: "{vacio(fila) ? 'Lo demás' : fila}", piezas: [{ tipo: 'lista', de: 'filtra(cosas, pasillo == fuera.fila)', texto: '{que}', marca: 'hecho', quitar: true }] }], vacia: 'Añade cosas y las ordeno por pasillos' },
            { tipo: 'boton', texto: 'Quitar lo tachado', haz: 'quitar_lo_tachado', estilo: 'suave', si: 'cogidas > 0' },
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué falta' }, { id: 'pasillo', etiqueta: 'Dónde está', tipo: 'opciones', opciones: 'pasillos' }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { que: 'que', pasillo: 'pasillo', hecho: 'falso' } }] },
          ] },
          { titulo: 'Pasillos', piezas: [
            { tipo: 'lista', de: 'pasillos', texto: '{fila}', detalle: "{indice > 0 ? 'Toca para subirlo' : 'El primero'}", toca: [{ si: 'indice > 0', haz: [{ pon: 'pasillos', valor: 'une(primeros(pasillos, indice - 1), [fila], [pasillos[indice - 1]], trozo(pasillos, indice + 1))' }] }], quitar: true },
            { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Pasillo o tienda' }], boton: 'Añadir pasillo', al_enviar: [{ si: 'no contiene(pasillos, nuevo)', haz: [{ anade: 'pasillos', valor: 'nuevo' }] }] },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «añade manzanas y lejía» y pongo cada cosa en su pasillo.',
    },
    pruebas: [
      { con: { cosas: [{ que: 'Lejía', pasillo: 'Limpieza' }, { que: 'Manzanas', pasillo: 'Fruta y verdura' }, { que: 'Pilas', pasillo: '' }] }, lee: ['Limpieza', 'Lejía', 'Manzanas', 'Lo demás', 'Faltan 3', { no: 'Añade cosas y' }], pasos: [{ envia: 'Añadir', valores: { que: 'Peras', pasillo: 'Fruta y verdura' } }, { marca: 'Lejía' }, { lee: ['Faltan 3', '[x] Lejía', 'Peras'] }, { pulsa: 'Quitar lo tachado' }, { lee: [{ no: 'Lejía' }] }] },
      { con: { pasillos: ['Frutería', 'Panadería', 'Farmacia'] }, lee: ['Lista vacía', 'Farmacia', { no: 'Congelados' }], pasos: [{ toca: 'Farmacia' }, { lee: ['2. Farmacia', '3. Panadería'] }] },
    ],
  },
  {
    id: 'basicos_casa',
    pide: [
      'Los básicos que siempre tiene que haber en casa', 'Toco lo que se ha acabado y me hace la lista', 'Se nos ha terminado el papel higiénico', 'Siempre compro lo mismo, quiero marcar lo que falta', 'Compra habitual con botones', 'Revisar qué falta en la cocina antes de ir al súper',
    ],
    para: 'Los productos de siempre en casillas: se toca lo que se ha acabado y sale la lista. Si quiere saber cuántas unidades quedan, despensa.',
    ajusta: { productos: 'lo que compra siempre: ["Leche","Café"]', faltan: 'lo que ya se ha acabado, con los mismos nombres' },
    invento: {
      nombre: 'Se ha acabado', icono: '🧺', resumen: 'Toca lo que falta y tendrás la lista hecha',
      datos: { productos: ['Leche', 'Huevos', 'Pan', 'Aceite', 'Sal', 'Azúcar', 'Harina', 'Arroz', 'Pasta', 'Legumbres', 'Tomate frito', 'Atún', 'Café', 'Galletas', 'Yogures', 'Queso', 'Fruta', 'Patatas', 'Cebollas', 'Ajos', 'Agua', 'Papel higiénico', 'Servilletas', 'Detergente', 'Jabón platos', 'Lejía', 'Bolsas basura', 'Gel', 'Champú', 'Dentífrico'], faltan: [] },
      acciones: {
        tocar: [{ si: 'contiene(faltan, fila)', haz: [{ quita: 'faltan', fila: 'posicion(faltan, fila == fuera)' }], sino: [{ anade: 'faltan', valor: 'fila' }] }],
        todo_comprado: [{ vacia: 'faltan' }, { suena: 'bien' }],
      },
      cuerpo: { forma: 'texto', texto: "{cuenta(faltan) == 0 ? 'Hay de todo' : cuenta(faltan) == 1 ? 'Falta 1' : 'Faltan ' + cuenta(faltan)}" },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'En casa', piezas: [
            { tipo: 'rejilla', de: 'productos', columnas: 3, texto: '{fila}', tono: "contiene(faltan, fila) ? 'coral' : 'suave'", toca: 'tocar' },
          ] },
          { titulo: 'Por comprar', piezas: [
            { tipo: 'lista', de: 'faltan', texto: '{fila}', quitar: true, vacia: 'No falta nada' },
            { tipo: 'boton', texto: 'Ya está todo comprado', haz: 'todo_comprado', estilo: 'principal', activo: 'cuenta(faltan) > 0' },
            { tipo: 'boton', texto: 'Copiar la lista', haz: [{ copia: "{junta(faltan)}" }], estilo: 'suave', activo: 'cuenta(faltan) > 0' },
          ] },
          { titulo: 'Productos', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Otro que siempre compras' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(productos, nuevo)', haz: [{ anade: 'productos', valor: 'nuevo' }] }] },
            { tipo: 'lista', de: 'productos', texto: '{fila}', quitar: true },
          ] },
        ] },
      ],
      como_se_usa: 'Toca lo que se haya acabado o dímelo, y tendrás la lista en «Por comprar».',
    },
    pruebas: [
      { con: { productos: ['Leche', 'Café', 'Pienso'], faltan: ['Café'] }, lee: ['Falta 1', 'Pienso', '1. Café'], pasos: [{ casilla: 0 }, { lee: ['Faltan 2', '2. Leche'] }, { casilla: 1 }, { lee: ['Falta 1', '1. Leche'] }, { pulsa: 'Ya está todo comprado' }, { lee: ['Hay de todo', 'No falta nada'] }] },
    ],
  },
  {
    id: 'despensa',
    pide: [
      'Control de lo que tengo en la despensa', 'Cuántos paquetes de arroz me quedan', 'Un inventario de la cocina con mínimos', 'Avísame cuando queden pocos botes de tomate', 'Qué hay en el congelador', 'Llevar el stock de casa',
    ],
    para: 'Cuántas unidades quedan de cada cosa y qué comprar cuando baja del mínimo. Solo tocar lo que se acaba, basicos_casa; muebles y objetos de valor, inventario_casa.',
    ajusta: { cosas: 'lo que hay: [{"que":"Arroz","hay":2,"minimo":1}]; minimo es la cantidad que quiere tener siempre' },
    invento: {
      nombre: 'La despensa', icono: '🥫', resumen: 'Lo que queda de cada cosa y lo que toca comprar',
      datos: { cosas: [] },
      calculos: { bajas: 'filtra(cosas, hay < minimo)' },
      acciones: { ya_comprado: [{ cada: 'cosas', haz: [{ si: 'hay < minimo', haz: [{ pon: 'cosas', fila: 'indice', campo: 'hay', valor: 'minimo' }] }] }, { suena: 'bien' }] },
      cuerpo: { forma: 'texto', texto: "{cuenta(cosas) == 0 ? 'Despensa' : cuenta(bajas) == 0 ? 'Hay de todo' : 'Comprar ' + cuenta(bajas)}" },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Lo que hay', piezas: [
            { tipo: 'repite', de: 'cosas', piezas: [{ tipo: 'contador', dato: 'fila.hay', etiqueta: "{que}{hay < minimo ? ' · queda poco' : ''}", min: 0, max: 999 }], vacia: 'Apunta lo primero que tengas' },
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'hay', etiqueta: 'Hay', tipo: 'numero', inicial: '1' }, { id: 'minimo', etiqueta: 'Mínimo', tipo: 'numero', inicial: '1' }], boton: 'Añadir', en: 'cosas' },
          ] },
          { titulo: 'Comprar', piezas: [
            { tipo: 'lista', de: 'bajas', texto: '{que}', detalle: "{hay == 0 ? 'No queda' : hay == 1 ? 'Queda 1' : 'Quedan ' + num(hay)}", derecha: 'Compra {num(minimo - hay)}', quitar: false, vacia: 'No hace falta nada' },
            { tipo: 'boton', texto: 'Ya lo he comprado', haz: 'ya_comprado', estilo: 'principal', activo: 'cuenta(bajas) > 0' },
          ] },
          { titulo: 'Quitar', piezas: [{ tipo: 'lista', de: 'cosas', texto: '{que}', detalle: 'Tener siempre {num(minimo)}', quitar: true, vacia: 'No hay nada apuntado' }] },
        ] },
      ],
      como_se_usa: 'Dime «quedan dos de arroz» o baja el número al gastarlo.',
    },
    pruebas: [
      { con: { cosas: [{ que: 'Arroz', hay: 3, minimo: 2 }, { que: 'Atún', hay: 1, minimo: 4 }] }, lee: ['Comprar 1', 'Arroz: 3', 'Atún · queda poco: 1', 'Compra 3'], pasos: [{ pulsa: 'Ya lo he comprado' }, { lee: ['Hay de todo', 'Atún: 4', 'No hace falta nada'] }, { pon: 'Arroz', valor: 0 }, { lee: ['No queda', 'Compra 2'] }] },
      { lee: ['Apunta lo primero'], pasos: [{ envia: 'Añadir', valores: { que: 'Sal' } }, { lee: ['Sal: 1', 'Hay de todo'] }] },
    ],
  },
  {
    id: 'precio_por_kilo',
    pide: [
      'Qué paquete sale más barato por kilo', 'Compara el bote grande con el pequeño', 'Precio por litro', 'Un kilo a 3,20 o 400 gramos a 1,50, qué compensa', 'A cuánto sale la unidad en el pack', 'Me quieren engañar con el tamaño del envase',
    ],
    para: 'Comparar envases de distinto tamaño por kilo, litro o unidad. Para 3x2 y descuentos, comparar_ofertas.',
    ajusta: { envases: 'los envases: [{"que":"Grande","precio":3.2,"cantidad":1,"medida":"kg"}]; medida es g, kg, ml, l o uds' },
    invento: {
      nombre: 'Precio por kilo', icono: '⚖️', resumen: 'Mira qué envase sale de verdad más barato',
      datos: { envases: [] },
      calculos: {
        sueltos: "mapa(envases, cantidad > 0 ? precio / (medida == 'g' o medida == 'ml' ? cantidad / 1000 : cantidad) : 0)",
        orden: 'ordena(filtra(rango(0, cuenta(envases) - 1), cuenta(envases) > 0), sueltos[fila])', mejor: 'cuenta(envases) > 0 ? envases[orden[0]] : nada', otro: 'cuenta(envases) > 1 ? sueltos[orden[1]] : 0',
      },
      cuerpo: { forma: 'montones', de: 'envases', valor: 'sueltos[indice]', etiqueta: '{que}', texto: '{euros(sueltos[indice])}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(envases) == 0 ? 'Apunta dos envases y los comparo' : cuenta(envases) == 1 ? 'Añade otro para comparar' : sueltos[orden[0]] == otro ? 'Salen igual' : 'Sale mejor: ' + mejor.que}", tono: "cuenta(envases) > 1 ? 'verde' : 'luz'" },
        { tipo: 'texto', si: 'cuenta(envases) > 1 y otro > sueltos[orden[0]]', texto: 'Un {pct((1 - sueltos[orden[0]] / otro) * 100)} más barato que el siguiente.' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Envase' }, { id: 'precio', etiqueta: 'Precio', tipo: 'numero' }, { id: 'cantidad', etiqueta: 'Cuánto trae', tipo: 'numero' }, { id: 'medida', etiqueta: 'En', tipo: 'opciones', opciones: ['g', 'kg', 'ml', 'l', 'uds'], inicial: "'g'" }], boton: 'Comparar', en: 'envases' },
        { tipo: 'lista', de: 'envases', texto: '{que}', detalle: '{num(cantidad)} {medida} por {euros(precio)}', derecha: "{euros(sueltos[indice], 2)}{medida == 'uds' ? ' cada una' : medida == 'l' o medida == 'ml' ? '/litro' : '/kilo'}", tono: "cuenta(envases) > 1 y indice == orden[0] ? 'verde' : 'normal'", quitar: true, vacia: 'Aún no hay ninguno' },
      ],
      como_se_usa: 'Dime el precio y lo que trae cada envase.',
    },
    pruebas: [
      { con: { envases: [{ que: 'Grande', precio: 3.2, cantidad: 1, medida: 'kg' }, { que: 'Pequeño', precio: 1.5, cantidad: 400, medida: 'g' }] }, lee: ['Sale mejor: Grande', '3,20 €/kilo', '3,75 €/kilo', '14,7 % más barato'], pasos: [{ envia: 'Comparar', valores: { que: 'Oferta', precio: 1.25, cantidad: 500 } }, { lee: ['Sale mejor: Oferta', '2,50 €/kilo'] }] },
      { con: { envases: [{ que: 'Pack', precio: 3, cantidad: 6, medida: 'uds' }] }, lee: ['0,50 € cada una', 'Añade otro'], pasos: [{ quita: 'Pack' }, { lee: ['Apunta dos envases'] }] },
    ],
  },
  {
    id: 'garantias',
    pide: [
      'Apunta la garantía de la lavadora', 'Hasta cuándo tengo garantía del móvil', 'Guarda cuándo compré cada aparato', 'Se me ha roto la tele, sigue en garantía', 'Control de garantías y tiques', 'Cuándo se acaban las garantías de mis electrodomésticos',
    ],
    para: 'Fecha de compra de aparatos y hasta cuándo tienen garantía. Para el plazo de devolver una compra, devoluciones.',
    ajusta: { aparatos: 'los aparatos: [{"que":"Lavadora","compra":"AAAA-MM-DD","anos":3,"donde":"tienda"}]' },
    invento: {
      nombre: 'Garantías', icono: '🛡️', resumen: 'Hasta cuándo tiene garantía cada aparato',
      datos: { aparatos: [] },
      calculos: { vivas: 'cuenta(aparatos, suma_meses(compra, anos * 12) >= hoy())' },
      cuerpo: { forma: 'emoji', emoji: '🛡️' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', si: 'cuenta(aparatos) > 0', texto: "{vivas == 0 ? 'Ninguno sigue en garantía' : vivas == 1 ? '1 sigue en garantía' : vivas + ' siguen en garantía'}", tono: 'luz' },
        { tipo: 'lista', de: "ordena(aparatos, vacio(compra) ? '9999' : suma_meses(compra, anos * 12))", texto: '{que}', detalle: "{vacio(compra) ? 'Sin fecha de compra' : suma_meses(compra, anos * 12) < hoy() ? 'Se acabó el ' + fecha(suma_meses(compra, anos * 12)) : 'Hasta el ' + fecha(suma_meses(compra, anos * 12))}{vacio(donde) ? '' : ' · ' + donde}", derecha: "{vacio(compra) ? '' : suma_meses(compra, anos * 12) < hoy() ? 'Fuera' : dias_entre(hoy(), suma_meses(compra, anos * 12)) < 60 ? dias_entre(hoy(), suma_meses(compra, anos * 12)) + ' días' : suelo(dias_entre(hoy(), suma_meses(compra, anos * 12)) / 30.44) + ' meses'}", tono: "vacio(compra) ? 'normal' : suma_meses(compra, anos * 12) < hoy() ? 'suave' : dias_entre(hoy(), suma_meses(compra, anos * 12)) < 60 ? 'amarillo' : 'verde'", quitar: true, vacia: 'Apunta tu primer aparato' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'compra', etiqueta: 'Comprado el', tipo: 'fecha', inicial: 'hoy()' }, { id: 'anos', etiqueta: 'Años', tipo: 'numero', inicial: '3' }, { id: 'donde', etiqueta: 'Tienda o dónde está el tique', obligatorio: false }], boton: 'Guardar', en: 'aparatos' },
        { tipo: 'texto', estilo: 'nota', texto: 'En España, lo nuevo comprado desde 2022 tiene 3 años de garantía por ley. Lo de segunda mano en tienda, al menos 1.' },
      ],
      como_se_usa: 'Dime qué has comprado y cuándo, y te guardo hasta cuándo tiene garantía.',
    },
    pruebas: [
      { con: { aparatos: [{ que: 'Lavadora', compra: '2020-05-10', anos: 2, donde: 'Tienda del barrio' }, { que: 'Móvil', compra: '$hoy', anos: 3 }] }, lee: ['1 sigue en garantía', 'Lavadora', 'Se acabó el 10 may 2022 · Tienda del barrio', 'Fuera', '35 meses|36 meses'], pasos: [{ quita: 'Móvil' }, { lee: ['Ninguno sigue'] }, { envia: 'Guardar', valores: { que: 'Tele' } }, { lee: ['1 sigue en garantía', 'Tele'] }] },
      { lee: ['Apunta tu primer aparato', { no: 'sigue en garantía' }] },
    ],
  },
  {
    id: 'lista_deseos',
    pide: [
      'Mi lista de deseos', 'Cosas que me quiero comprar algún día', 'Apunta que quiero unos auriculares de 80 euros', 'Caprichos pendientes ordenados por ganas', 'Qué me puedo permitir con 100 euros de lo que quiero', 'Para no comprar por impulso',
    ],
    para: 'Lo que uno quiere comprarse, con su precio y las ganas que le tiene. Regalos para otros, regalos_pendientes.',
    ajusta: { deseos: 'lo que quiere: [{"que":"Auriculares","precio":80,"ganas":4}]; ganas de 1 a 5', tengo: 'cuánto tiene para gastar' },
    invento: {
      nombre: 'Lo que quiero', icono: '✨', resumen: 'Tus caprichos, por ganas y con su precio',
      datos: { deseos: [], tengo: 0 },
      calculos: { pendientes: 'ordena(filtra(deseos, no hecho), -ganas)', cuesta: 'suma(pendientes, precio)', alcanzan: 'filtra(pendientes, precio <= tengo)' },
      cuerpo: { forma: 'texto', texto: '{euros(cuesta)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(pendientes) == 0 ? 'Apunta lo primero que quieras' : tengo <= 0 ? 'cuesta todo junto' : cuenta(alcanzan) == 0 ? 'Aún no te llega para nada' : 'Ya te llega para: ' + alcanzan[0].que}", tono: 'luz' },
        { tipo: 'lista', de: 'pendientes', texto: '{que}', detalle: "{junta(repite('★', ganas), '')}{vacio(desde) o dias_entre(desde, hoy()) < 1 ? '' : ' · desde hace ' + dias_entre(desde, hoy()) + (dias_entre(desde, hoy()) == 1 ? ' día' : ' días')}", derecha: '{euros(precio)}', tono: "tengo > 0 y precio <= tengo ? 'verde' : 'normal'", marca: 'hecho', quitar: true, vacia: 'Tu lista está vacía' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué quieres' }, { id: 'precio', etiqueta: 'Precio', tipo: 'numero' }, { id: 'ganas', etiqueta: 'Ganas', tipo: 'opciones', opciones: [1, 2, 3, 4, 5], inicial: '3' }], boton: 'Apuntar', al_enviar: [{ anade: 'deseos', fila: { que: 'que', precio: 'precio', ganas: 'ganas', desde: 'hoy()', hecho: 'falso' } }] },
        numero('tengo', 'Tengo para gastar (€)'),
        { tipo: 'grupo', titulo: 'Ya lo tienes', si: 'alguna(deseos, hecho)', piezas: [{ tipo: 'lista', de: 'filtra(deseos, hecho)', texto: '{que}', derecha: '{euros(precio)}', marca: 'hecho', quitar: true }] },
      ],
      como_se_usa: 'Dime qué quieres y cuánto cuesta, y tócalo cuando te lo compres.',
    },
    pruebas: [
      { con: { deseos: [{ que: 'Libro', precio: 20, ganas: 2, desde: '$hoy-3' }, { que: 'Auriculares', precio: 80, ganas: 5 }], tengo: 50 }, lee: ['100 €', 'Ya te llega para: Libro', '1. [ ] Auriculares · ★★★★★ · 80 €', 'desde hace 3 días'], pasos: [{ marca: 'Libro' }, { lee: ['80 €', 'Aún no te llega para nada', 'Ya lo tienes'] }, { pon: 'Tengo para gastar (€)', valor: 80 }, { lee: ['Ya te llega para: Auriculares'] }] },
      { lee: ['0 €', 'Tu lista está vacía'], pasos: [{ envia: 'Apuntar', valores: { que: 'Bici', precio: 300 } }, { lee: ['300 €', '★★★ ·', 'cuesta todo junto'] }] },
    ],
  },
  {
    id: 'regalos_pendientes',
    pide: [
      'Los regalos de Navidad que me faltan', 'Ideas de regalo para cada uno de la familia', 'A quién tengo que comprarle algo por Reyes', 'Llevo un lío con los regalos, organízame', 'Regalos de cumpleaños con presupuesto de 200 euros', 'Apunta que a mi madre le regalo un pañuelo',
    ],
    para: 'Los regalos que hay que hacer: a quién, qué, cuánto y si está comprado o envuelto. Para juntar dinero entre varios para un regalo, colecta_regalo; lo que uno quiere para sí, lista_deseos.',
    ajusta: { regalos: 'a quién y qué: [{"quien":"Mamá","idea":"Pañuelo","precio":25,"estado":"Pendiente"}]; estado es Pendiente, Comprado o Envuelto', tope: 'lo que quiere gastar en total' },
    invento: {
      nombre: 'Regalos', icono: '🎁', resumen: 'A quién le regalas qué, y cuáles tienes ya',
      datos: { regalos: [], tope: 0 },
      calculos: { listos: "cuenta(regalos, estado == 'Comprado' o estado == 'Envuelto')", gasto: 'suma(regalos, precio)' },
      acciones: {
        cambiar: [
          { pon: 'regalos', fila: 'fila', campo: 'estado', valor: "estado == 'Comprado' ? 'Envuelto' : estado == 'Envuelto' ? 'Pendiente' : 'Comprado'" },
          { si: "todas(regalos, estado == 'Envuelto')", haz: [{ celebra: true }, { di: '¡Todos los regalos envueltos!' }] },
        ],
      },
      cuerpo: { forma: 'medidor', valor: 'listos', max: 'cuenta(regalos)', texto: "{cuenta(regalos) == 0 ? 'Sin regalos todavía' : listos + ' de ' + cuenta(regalos) + ' comprados'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', si: 'gasto > 0 o tope > 0', texto: "{tope <= 0 ? euros(gasto) + ' en total' : gasto > tope ? 'Te pasas ' + euros(gasto - tope) : 'Te quedan ' + euros(tope - gasto)}", tono: "tope > 0 y gasto > tope ? 'coral' : 'luz'" },
        { tipo: 'lista', de: "ordena(regalos, estado == 'Envuelto' ? 2 : estado == 'Comprado' ? 1 : 0)", texto: "{quien}{vacio(idea) ? '' : ': ' + idea}", detalle: "{vacio(estado) ? 'Pendiente' : estado}{precio > 0 ? ' · ' + euros(precio) : ''}", derecha: "{estado == 'Envuelto' ? '🎁' : estado == 'Comprado' ? '🛍️' : ''}", tono: "estado == 'Envuelto' ? 'verde' : estado == 'Comprado' ? 'luz' : 'normal'", toca: 'cambiar', quitar: true, vacia: 'Apunta a la primera persona' },
        { tipo: 'texto', estilo: 'nota', si: 'cuenta(regalos) > 0', texto: 'Tócalo al comprarlo y otra vez al envolverlo.' },
        { tipo: 'formulario', campos: [{ id: 'quien', etiqueta: 'Para quién' }, { id: 'idea', etiqueta: 'Qué', obligatorio: false }, { id: 'precio', etiqueta: 'Euros', tipo: 'numero', obligatorio: false }], boton: 'Añadir', al_enviar: [{ anade: 'regalos', fila: { quien: 'quien', idea: 'idea', precio: 'numero(precio)', estado: "'Pendiente'" } }] },
        numero('tope', 'No quiero pasar de (€)'),
      ],
      como_se_usa: 'Dime a quién le regalas y qué, y toca cada uno al comprarlo.',
    },
    pruebas: [
      { con: { regalos: [{ quien: 'Mamá', idea: 'Pañuelo', precio: 25 }, { quien: 'Leo' }], tope: 60 }, lee: ['0 de 2 comprados', 'Mamá: Pañuelo', 'Leo', 'Te quedan 35 €'], pasos: [{ envia: 'Añadir', valores: { quien: 'Eva', idea: 'Juego', precio: 40 } }, { lee: ['0 de 3', 'Te pasas 5 €'] }, { toca: 'Mamá' }, { lee: ['1 de 3 comprados', 'Comprado · 25 €'] }, { quita: 'Eva' }, { toca: 'Leo' }, { toca: 'Leo' }, { toca: 'Mamá' }, { lee: [{ efecto: 'celebra' }, '2 de 2 comprados'] }] },
      { lee: ['Sin regalos todavía'] },
    ],
  },
  {
    id: 'tallas_familia',
    pide: [
      'Apunta las tallas de la familia', 'Qué talla de zapato usa mi marido', 'Guarda que Leo tiene la 12 de pantalón', 'Las medidas de los niños para comprar ropa', 'No me acuerdo nunca del número que calza mi madre', 'Chuleta de tallas para ir de tiendas',
    ],
    para: 'Las tallas de cada persona de la familia, para tenerlas a mano al comprar. Para pasar tallas de un país a otro, equivalencias_tallas.',
    ajusta: { gente: 'cada persona con las tallas que diga: [{"nombre":"Leo","arriba":"M","abajo":"40","pie":"42","nota":"anillo 18"}]' },
    invento: {
      nombre: 'Tallas de la familia', icono: '👕', resumen: 'La ropa y el calzado que usa cada uno',
      datos: { gente: [] },
      cuerpo: { forma: 'emoji', emoji: '👕' },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Tallas', piezas: [
            { tipo: 'tabla', si: 'cuenta(gente) > 0', de: 'gente', columnas: [{ titulo: 'Quién', texto: '{nombre}' }, { titulo: 'Arriba', texto: "{vacio(arriba) ? '·' : arriba}" }, { titulo: 'Abajo', texto: "{vacio(abajo) ? '·' : abajo}" }, { titulo: 'Pie', texto: "{vacio(pie) ? '·' : pie}" }] },
            { tipo: 'lista', si: 'alguna(gente, no vacio(nota))', de: 'filtra(gente, no vacio(nota))', texto: '{nombre}: {nota}', quitar: false },
            { tipo: 'formulario', campos: [{ id: 'quien', etiqueta: 'Quién' }, { id: 't_arriba', etiqueta: 'Talla de arriba', obligatorio: false, pista: 'M, 38, 12 años…' }, { id: 't_abajo', etiqueta: 'Talla de abajo', obligatorio: false }, { id: 't_pie', etiqueta: 'Número de pie', obligatorio: false }], boton: 'Guardar', al_enviar: [{ si: 'alguna(gente, nombre == quien)', haz: ['arriba', 'abajo', 'pie'].map((c) => ({ si: `no vacio(t_${c})`, haz: [{ pon: 'gente', fila: 'posicion(gente, nombre == quien)', campo: c, valor: `t_${c}` }] })), sino: [{ anade: 'gente', fila: { nombre: 'quien', arriba: 't_arriba', abajo: 't_abajo', pie: 't_pie', nota: "''" } }] }] },
          ] },
          { titulo: 'Cambiar', piezas: [
            { tipo: 'repite', de: 'gente', piezas: [
              { tipo: 'texto', estilo: 'titulo', texto: '{nombre}' },
              fila({ tipo: 'campo', dato: 'fila.arriba', etiqueta: 'Arriba' }, { tipo: 'campo', dato: 'fila.abajo', etiqueta: 'Abajo' }),
              fila({ tipo: 'campo', dato: 'fila.pie', etiqueta: 'Pie' }, { tipo: 'campo', dato: 'fila.nota', etiqueta: 'Otras', pista: 'anillo, sujetador…' }),
              { tipo: 'boton', texto: 'Quitar a {nombre}', haz: [{ quita: 'gente', fila: 'indice' }], estilo: 'suave' },
            ], vacia: 'Guarda antes a alguien' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «Leo usa la M y calza un 42» y lo tendrás cuando vayas de compras.',
    },
    pruebas: [
      { con: { gente: [{ nombre: 'Leo', arriba: 'M', pie: 42, nota: 'anillo 18' }] }, lee: ['Leo | M | · | 42', 'Leo: anillo 18'], pasos: [{ envia: 'Guardar', valores: { quien: 'Vera', t_arriba: '12 años', t_pie: '36' } }, { envia: 'Guardar', valores: { quien: 'Vera', t_pie: '37' } }, { lee: ['Vera | 12 años | · | 37'] }, { pon: 'Abajo', valor: '40' }, { lee: ['Leo | M | 40 | 42'] }, { pulsa: 'Quitar a Leo' }, { lee: [{ no: 'Leo' }, 'Vera'] }] },
      { lee: ['Guarda antes a alguien'] },
    ],
  },
  {
    id: 'pedidos_camino',
    pide: [
      'Qué paquetes estoy esperando', 'Apunta un pedido de Amazon que llega el jueves', 'Seguimiento de mis compras por internet', 'Me tiene que llegar un paquete mañana', 'Pedidos online pendientes de recibir', 'Se ha retrasado un envío, cuáles me faltan',
    ],
    para: 'Pedidos por internet que están por llegar, con su fecha. No consulta a la empresa de reparto: se apunta a mano.',
    ajusta: { pedidos: 'los pedidos: [{"que":"Zapatillas","tienda":"Amazon","llega":"AAAA-MM-DD"}]' },
    invento: {
      nombre: 'Pedidos en camino', icono: '📦', resumen: 'Lo que has pedido y cuándo te llega',
      datos: { pedidos: [] },
      calculos: { vienen: "ordena(filtra(pedidos, no recibido), vacio(llega) ? '9999' : llega)", llegados: 'filtra(pedidos, recibido)' },
      cuerpo: { forma: 'emoji', emoji: '📦' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', si: 'cuenta(vienen) > 0', texto: "{cuenta(vienen) == 1 ? 'Esperas 1 paquete' : 'Esperas ' + cuenta(vienen) + ' paquetes'}", tono: 'luz' },
        { tipo: 'lista', de: 'vienen', texto: '{que}', detalle: "{vacio(tienda) ? '' : tienda + ' · '}{vacio(llega) ? 'sin fecha' : fecha(llega)}", derecha: `{vacio(llega) ? '' : ${cuando('llega')}}`, tono: "vacio(llega) ? 'normal' : llega < hoy() ? 'coral' : llega == hoy() ? 'verde' : 'normal'", marca: 'recibido', quitar: true, vacia: 'No esperas ningún paquete' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué has pedido' }, { id: 'tienda', etiqueta: 'Tienda', obligatorio: false }, { id: 'llega', etiqueta: 'Llega el', tipo: 'fecha', obligatorio: false }], boton: 'Apuntar', al_enviar: [{ anade: 'pedidos', fila: { que: 'que', tienda: 'tienda', llega: 'llega', recibido: 'falso' } }] },
        { tipo: 'grupo', titulo: 'Ya han llegado', si: 'cuenta(llegados) > 0', piezas: [{ tipo: 'lista', de: 'llegados', texto: '{que}', detalle: '{tienda}', marca: 'recibido', quitar: true }] },
      ],
      como_se_usa: 'Dime qué has pedido y cuándo llega, y tócalo al recibirlo.',
    },
    pruebas: [
      { con: { pedidos: [{ que: 'Lámpara', tienda: 'Ikea', llega: '$hoy+4' }, { que: 'Zapatillas', llega: '$hoy+1' }, { que: 'Funda', llega: '$hoy-2' }] }, lee: ['Esperas 3 paquetes', 'en 4 días', 'mañana', 'hace 2 días', '1. [ ] Funda'], pasos: [{ marca: 'Funda' }, { lee: ['Esperas 2 paquetes', 'Ya han llegado'] }, { envia: 'Apuntar', valores: { que: 'Libro' } }, { lee: ['Esperas 3 paquetes', 'sin fecha'] }] },
      { lee: ['No esperas ningún paquete', { no: 'Esperas 0' }] },
    ],
  },
  {
    id: 'devoluciones',
    pide: [
      'Hasta cuándo puedo devolver esto', 'Tengo que devolver unos pantalones antes del viernes', 'Avísame antes de que se acabe el plazo de devolución', 'Compras que quizá devuelva', 'He devuelto una chaqueta y me deben el dinero', 'Apunta el tique, tengo 30 días para cambiarlo',
    ],
    para: 'Compras por devolver y el último día para hacerlo, con aviso. La garantía de un aparato va en garantias.',
    ajusta: { compras: 'las compras: [{"que":"Pantalón","euros":30,"compra":"AAAA-MM-DD","plazo":30}]; plazo en días' },
    invento: {
      nombre: 'Devoluciones', icono: '↩️', resumen: 'Lo que puedes devolver y hasta qué día',
      datos: { compras: [] },
      calculos: { vivas: 'ordena(filtra(compras, no hecho), suma_dias(compra, plazo))', recupera: 'suma(filtra(vivas, suma_dias(compra, plazo) >= hoy()), euros)' },
      acciones: {
        guardar: [
          { anade: 'compras', fila: { que: 'que', euros: 'euros', compra: 'compra', plazo: 'plazo', hecho: 'falso' } },
          { si: 'dias_entre(hoy(), suma_dias(compra, plazo)) >= 2 y dias_entre(hoy(), suma_dias(compra, plazo)) <= 30', haz: [{ avisa: 'Mañana es el último día para devolver: {que}', minutos: '(dias_entre(hoy(), suma_dias(compra, plazo)) - 1) * 1440' }] },
        ],
      },
      cuerpo: { forma: 'texto', texto: '{euros(recupera)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(vivas) == 0 ? 'No tienes nada por devolver' : recupera > 0 ? 'puedes recuperar todavía' : 'Se ha pasado el plazo'}", tono: 'luz' },
        { tipo: 'lista', de: 'vivas', texto: '{que}', detalle: "{suma_dias(compra, plazo) < hoy() ? 'Se pasó el ' : 'Hasta el '}{fecha(suma_dias(compra, plazo))}{suma_dias(compra, plazo) < hoy() ? '' : suma_dias(compra, plazo) == hoy() ? ' · ¡hoy!' : dias_entre(hoy(), suma_dias(compra, plazo)) == 1 ? ' · 1 día' : ' · ' + dias_entre(hoy(), suma_dias(compra, plazo)) + ' días'}", derecha: '{euros(euros)}', tono: "suma_dias(compra, plazo) < hoy() ? 'suave' : dias_entre(hoy(), suma_dias(compra, plazo)) <= 3 ? 'coral' : 'normal'", marca: 'hecho', quitar: true, vacia: 'Apunta una compra' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }, { id: 'compra', etiqueta: 'Comprado el', tipo: 'fecha', inicial: 'hoy()' }, { id: 'plazo', etiqueta: 'Días de plazo', tipo: 'numero', inicial: '14' }], boton: 'Guardar', al_enviar: 'guardar' },
        { tipo: 'texto', estilo: 'nota', texto: 'Por internet tienes 14 días por ley desde que lo recibes. En tienda física depende de cada una: mira el tique.' },
        { tipo: 'grupo', titulo: 'Devuelto', si: 'alguna(compras, hecho)', piezas: [{ tipo: 'lista', de: 'filtra(compras, hecho)', texto: '{que}', derecha: '{euros(euros)}', marca: 'hecho', quitar: true }] },
      ],
      como_se_usa: 'Dime qué has comprado y cuántos días dan para devolverlo. Te aviso el día antes.',
    },
    pruebas: [
      { con: { compras: [{ que: 'Pantalón', euros: 29.95, compra: '$hoy-10', plazo: 30 }, { que: 'Gorro', euros: 12, compra: '$hoy-20', plazo: 15 }, { que: 'Botas', euros: 60, compra: '$hoy-13', plazo: 14 }] }, lee: ['89,95 €', '· 20 días', 'Se pasó el', '· 1 día'], pasos: [{ marca: 'Pantalón' }, { lee: ['60 €', 'Devuelto'] }, { envia: 'Guardar', valores: { que: 'Jersey', euros: 40 } }, { lee: ['100 €', '· 14 días', { efecto: 'avisa' }] }] },
      { lee: ['0 €', 'No tienes nada por devolver'] },
    ],
  },
  {
    id: 'comparar_productos',
    pide: [
      'Ayúdame a decidir entre dos móviles', 'Compara varios productos puntuando cada cosa', 'No sé qué lavadora comprar', 'Tabla para elegir coche según lo que me importa', 'Pon nota a cada opción y dime cuál gana', 'Estoy dudando entre tres portátiles',
    ],
    para: 'Decidir entre varios productos dando notas del 1 al 5 a lo que importa. No busca productos ni precios. Para envases por tamaño, precio_por_kilo.',
    ajusta: { opciones_: 'lo que se compara: [{"nombre":"Móvil A"}]', criterios: 'lo que importa y cuánto, del 1 al 3: [{"cosa":"Batería","peso":2}]' },
    invento: {
      nombre: 'Cuál me compro', icono: '🤔', resumen: 'Pon nota a cada opción y mira cuál gana',
      datos: {
        opciones_: [{ nombre: 'Opción A' }, { nombre: 'Opción B' }], notas: [], en: '',
        criterios: [{ cosa: 'Precio', peso: 2 }, { cosa: 'Calidad', peso: 2 }, { cosa: 'Me gusta', peso: 1 }],
      },
      calculos: {
        cosa_vista: 'contiene(criterios.cosa, en) ? en : cuenta(criterios) > 0 ? criterios[0].cosa : nada',
        puntuadas: 'mapa(opciones_, suma(criterios, alguna(notas, cual == nombre y sobre == cosa) ? peso : 0))',
        medias: 'mapa(opciones_, puntuadas[indice] > 0 ? suma(criterios, alguna(notas, cual == nombre y sobre == cosa) ? peso * busca(notas, cual == nombre y sobre == cosa).nota : 0) / puntuadas[indice] : 0)',
        mejor: 'max(medias)', ganan: 'filtra(opciones_, medias[indice] == mejor)',
      },
      cuerpo: { forma: 'montones', de: 'opciones_', valor: 'medias[indice]', etiqueta: '{nombre}', texto: '{num(medias[indice], 1)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{mejor == 0 ? 'Pon nota a cada una, del 1 al 5' : cuenta(ganan) == 1 ? 'Va ganando ' + ganan[0].nombre : 'Empate: ' + junta(ganan.nombre, ' y ')}", tono: 'luz' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Notas', piezas: [
            { tipo: 'opciones', dato: 'en', etiqueta: '¿Qué puntúas?', opciones: 'criterios.cosa', si: 'cuenta(criterios) > 0' },
            { tipo: 'texto', si: 'cuenta(criterios) > 0 y no contiene(criterios.cosa, en)', texto: 'Empezamos por: {cosa_vista}' },
            { tipo: 'repite', de: 'cuenta(criterios) > 0 ? opciones_ : []', piezas: [
              { tipo: 'texto', texto: "{nombre}{alguna(notas, cual == nombre y sobre == cosa_vista) ? ': un ' + busca(notas, cual == nombre y sobre == cosa_vista).nota : ': sin nota'}" },
              { tipo: 'rejilla', de: '[1, 2, 3, 4, 5]', columnas: 5, texto: '{fila}', tono: "alguna(notas, cual == nombre y sobre == cosa_vista y nota == fuera) ? 'luz' : 'suave'", toca: [{ quita: 'notas', donde: 'cual == nombre y sobre == cosa_vista' }, { anade: 'notas', fila: { cual: 'nombre', sobre: 'cosa_vista', nota: 'fila' } }] },
            ], vacia: 'Añade antes las opciones y lo que te importa' },
          ] },
          { titulo: 'Opciones', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra opción' }], boton: 'Añadir opción', en: 'opciones_' },
            { tipo: 'lista', de: 'opciones_', texto: '{nombre}', quitar: true, vacia: 'No hay opciones' },
          ] },
          { titulo: 'Qué importa', piezas: [
            { tipo: 'repite', de: 'criterios', piezas: [{ tipo: 'contador', dato: 'fila.peso', etiqueta: "{cosa}: {peso >= 3 ? 'mucho' : peso == 2 ? 'bastante' : 'algo'}", min: 1, max: 3 }] },
            { tipo: 'formulario', campos: [{ id: 'cosa', etiqueta: 'Otra cosa que importa' }], boton: 'Añadir', al_enviar: [{ anade: 'criterios', fila: { cosa: 'cosa', peso: '2' } }] },
            { tipo: 'lista', de: 'criterios', texto: '{cosa}', quitar: true, vacia: 'No hay nada' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime qué opciones tienes y ve dando nota a cada una.',
    },
    pruebas: [
      { con: { opciones_: ['Bosch', 'Balay'], criterios: [{ cosa: 'Precio', peso: 3 }, { cosa: 'Ruido', peso: 1 }] }, lee: ['Bosch 0,0', 'Balay', 'Pon nota', 'Bosch: sin nota'], pasos: [{ casilla: 1 }, { casilla: 4, rejilla: 1 }, { lee: ['Bosch 2,0', 'Balay 5,0', 'Va ganando Balay'] }, { pon: '¿Qué puntúas?', valor: 'Ruido' }, { lee: ['Balay: sin nota'] }, { casilla: 4 }, { casilla: 0, rejilla: 1 }, { lee: ['Bosch 2,8', 'Balay 4,0'] }] },
    ],
  },
  {
    id: 'mudanza_cajas',
    pide: [
      'Organiza mi mudanza', 'Apunta qué llevo en cada caja', 'En qué caja están los platos', 'Numerar las cajas para cambiarme de piso', 'Me mudo, qué tengo que hacer', 'Cosas que no se me pueden olvidar al cambiar de casa',
    ],
    para: 'Mudanza: cajas numeradas con lo que llevan y a qué habitación van, y los trámites de cambiarse de casa.',
    ajusta: { cajas: 'las cajas: [{"num":1,"que":"Platos","sitio":"Cocina"}]', sitios: 'las habitaciones: ["Cocina","Salón"]', fecha_: 'día de la mudanza, AAAA-MM-DD' },
    invento: {
      nombre: 'La mudanza', icono: '🚚', resumen: 'Qué hay en cada caja y lo que falta por hacer',
      datos: {
        fecha_: '', sitios: ['Cocina', 'Salón', 'Dormitorio', 'Baño', 'Trastero'], cajas: [], busco: '',
        tareas: ['Avisar al casero con el plazo del contrato', 'Pedir presupuesto de furgoneta o mudanza', 'Conseguir cajas, cinta y rotulador', 'Cambiar o dar de alta la luz, el agua y el gas', 'Trasladar internet', 'Pedir permiso para aparcar el camión', 'Tirar o regalar lo que no quieras', 'Vaciar y descongelar la nevera', 'Preparar una bolsa para la primera noche', 'Hacer fotos de los contadores y del piso vacío', 'Empadronarte en la casa nueva', 'Cambiar la dirección en banco, seguros y trabajo', 'Cambiar la dirección en Tráfico y el centro de salud', 'Devolver las llaves y pedir la fianza'].map((que) => ({ que, hecho: false })),
      },
      calculos: { vistas: "filtra(cajas, vacio(recorta(busco)) o contiene(que, recorta(busco)) o contiene(sitio, recorta(busco)))", abiertas: 'cuenta(cajas, hecho)' },
      acciones: { cerrar_caja: [{ anade: 'cajas', fila: { num: 'max(cajas, num) + 1', que: 'que', sitio: 'sitio', hecho: 'falso' } }, { di: 'Es la caja {cajas[-1].num}.' }] },
      cuerpo: { forma: 'texto', texto: "{cuenta(cajas) == 1 ? '1 caja' : cuenta(cajas) + ' cajas'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', si: 'no vacio(fecha_)', texto: `{fecha_ == hoy() ? '¡Hoy es la mudanza!' : fecha_ > hoy() ? (dias_entre(hoy(), fecha_) == 1 ? 'Te mudas mañana' : 'Te mudas en ' + dias_entre(hoy(), fecha_) + ' días') : 'Ya te has mudado'}`, tono: 'luz' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Llenar', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué lleva' }, { id: 'sitio', etiqueta: 'A dónde va', tipo: 'opciones', opciones: 'sitios' }], boton: 'Cerrar la caja {max(cajas, num) + 1}', al_enviar: 'cerrar_caja' },
            { tipo: 'campo', dato: 'fecha_', etiqueta: 'Día de la mudanza', formato: 'fecha' },
          ] },
          { titulo: 'Cajas', piezas: [
            { tipo: 'campo', dato: 'busco', etiqueta: '¿Qué buscas?', pista: 'platos, cables, cocina…' },
            { tipo: 'lista', de: 'vistas', texto: 'Caja {num}: {que}', detalle: "{sitio}{hecho ? ' · abierta' : ''}", marca: 'hecho', quitar: true, vacia: "{cuenta(cajas) == 0 ? 'Aún no hay cajas' : 'No está en ninguna caja'}" },
          ] },
          { titulo: 'Por hacer', piezas: [
            { tipo: 'lista', de: 'ordena(tareas, hecho ? 1 : 0)', texto: '{que}', marca: 'hecho', quitar: true },
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra tarea' }], boton: 'Añadir', al_enviar: [{ anade: 'tareas', fila: { que: 'que', hecho: 'falso' } }] },
          ] },
        ] },
      ],
      como_se_usa: 'Dime qué metes en cada caja y luego pregúntame dónde está algo.',
    },
    pruebas: [
      { con: { cajas: [{ num: 1, que: 'Platos y vasos', sitio: 'Cocina' }], fecha_: '$hoy+9' }, lee: ['1 caja', 'Te mudas en 9 días', 'Caja 1: Platos y vasos', 'Empadronarte'], pasos: [{ envia: 'Cerrar la caja 2', valores: { que: 'Cables', sitio: 'Salón' } }, { lee: ['2 cajas', 'Caja 2: Cables', { efecto: 'di' }] }, { pon: '¿Qué buscas?', valor: 'vasos' }, { lee: ['Caja 1', { no: 'Caja 2:' }] }, { pon: '¿Qué buscas?', valor: 'piano' }, { lee: ['No está en ninguna caja'] }] },
      { lee: ['0 cajas', 'Aún no hay cajas'] },
    ],
  },
  {
    id: 'inventario_casa',
    pide: [
      'Inventario de mi casa para el seguro', 'Lista de los muebles y aparatos con su valor', 'Cuánto valen las cosas que tengo', 'Apunta los objetos de valor por habitación', 'Qué tengo guardado en el trastero', 'Relación de bienes del hogar',
    ],
    para: 'Objetos de la casa por habitación con su valor, para el seguro o para saber dónde están. Comida y productos que se gastan, despensa.',
    ajusta: { objetos: 'los objetos: [{"que":"Tele","sitio":"Salón","euros":600}]', sitios: 'las habitaciones: ["Salón","Trastero"]' },
    invento: {
      nombre: 'Inventario de casa', icono: '🏡', resumen: 'Lo que tienes en cada habitación y lo que vale',
      datos: { sitios: ['Salón', 'Cocina', 'Dormitorio', 'Baño', 'Trastero', 'Otros'], objetos: [], ver: 'Todo' },
      calculos: { vistos: "filtra(objetos, ver == 'Todo' o sitio == ver)", valen: 'suma(vistos, euros)' },
      cuerpo: { forma: 'texto', texto: '{euros(valen)}' },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Añadir', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué es' }, { id: 'euros', etiqueta: 'Vale', tipo: 'numero', inicial: '0' }, { id: 'sitio', etiqueta: 'Dónde está', tipo: 'opciones', opciones: 'sitios' }], boton: 'Añadir', en: 'objetos' },
          ] },
          { titulo: 'Lo que hay', piezas: [
            { tipo: 'opciones', dato: 'ver', opciones: "une('Todo', sitios)" },
            { tipo: 'lista', de: 'vistos', texto: '{que}', detalle: '{sitio}', derecha: "{euros > 0 ? euros(euros) : ''}", quitar: true, vacia: 'Aquí no hay nada apuntado' },
          ] },
          { titulo: 'Por habitación', piezas: [
            { tipo: 'grafico', forma: 'barras', de: 'filtra(sitios, suma(objetos, sitio == fuera.fila ? euros : 0) > 0)', etiqueta: '{fila}', valor: 'suma(objetos, sitio == fuera.fila ? euros : 0)', texto: '{euros(suma(objetos, sitio == fuera.fila ? euros : 0))}', si: 'suma(objetos, euros) > 0' },
            { tipo: 'formulario', campos: [{ id: 'nuevo', etiqueta: 'Otra habitación' }], boton: 'Añadir habitación', al_enviar: [{ si: 'no contiene(sitios, nuevo)', haz: [{ anade: 'sitios', valor: 'nuevo' }] }] },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «la tele del salón, 600 euros» y la apunto. Guarda también las facturas.',
    },
    pruebas: [
      { con: { objetos: [{ que: 'Tele', sitio: 'Salón', euros: 600 }, { que: 'Bici', sitio: 'Trastero', euros: 250.5 }] }, lee: ['850,50 €', 'Tele', 'Bici', 'Salón 600 €'], pasos: [{ envia: 'Añadir', valores: { que: 'Sofá', euros: 400, sitio: 'Salón' } }, { lee: ['1250,50 €', 'Salón 1000 €'] }, { pon: '', valor: 'Trastero' }, { lee: ['250,50 €', '1. Bici'] }, { quita: 'Bici' }, { lee: ['0 €', 'Aquí no hay nada'] }] },
    ],
  },
  {
    id: 'que_me_pongo',
    pide: [
      'Qué me pongo hoy', 'Elige mi ropa al azar', 'Combina las prendas de mi armario', 'No sé qué ponerme, decide tú', 'Hazme un conjunto con lo que tengo', 'Apunta mi ropa y dame ideas de outfits',
    ],
    para: 'Apuntar la ropa que se tiene y sacar un conjunto al azar. No sabe el tiempo que hace.',
    ajusta: { prendas: 'su ropa: [{"que":"Vaqueros","tipo":"Abajo"}]; tipo es Arriba, Abajo, Entero (vestido o mono), Calzado o Abrigo', frio: 'true si hace frío y quiere abrigo' },
    invento: {
      nombre: 'Qué me pongo', icono: '👗', resumen: 'Un conjunto con la ropa de tu armario',
      datos: { prendas: [], frio: false, arriba: '', abajo: '', calzado: '', abrigo: '' },
      calculos: { hay_ropa: "alguna(prendas, tipo == 'Entero') o (alguna(prendas, tipo == 'Arriba') y alguna(prendas, tipo == 'Abajo'))", conjunto: 'filtra([arriba, abajo, calzado, abrigo], no vacio(fila))' },
      acciones: {
        elige_por_mi: [
          { si: 'hay_ropa', haz: [
            { vacia: 'abajo' }, { vacia: 'abrigo' }, { vacia: 'calzado' },
            { pon: 'arriba', valor: "elige(filtra(prendas, tipo == 'Entero' o (tipo == 'Arriba' y alguna(prendas, tipo == 'Abajo')))).que" },
            { si: "busca(prendas, que == arriba).tipo != 'Entero'", haz: [{ pon: 'abajo', valor: "elige(filtra(prendas, tipo == 'Abajo')).que" }] },
            { si: "alguna(prendas, tipo == 'Calzado')", haz: [{ pon: 'calzado', valor: "elige(filtra(prendas, tipo == 'Calzado')).que" }] },
            { si: "frio y alguna(prendas, tipo == 'Abrigo')", haz: [{ pon: 'abrigo', valor: "elige(filtra(prendas, tipo == 'Abrigo')).que" }] },
            { suena: 'bien' }, { di: 'Hoy, {junta(conjunto)}.' },
          ] },
        ],
      },
      cuerpo: { forma: 'emoji', emoji: "{vacio(arriba) ? '👗' : '✨'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', si: 'cuenta(conjunto) > 0', texto: "{junta(conjunto, ' + ')}", tono: 'luz' },
        { tipo: 'boton', texto: "{cuenta(conjunto) > 0 ? 'Dame otro' : 'Elige por mí'}", haz: 'elige_por_mi', estilo: 'principal', activo: 'hay_ropa' },
        { tipo: 'interruptor', dato: 'frio', etiqueta: 'Hace frío, con abrigo' },
        { tipo: 'texto', estilo: 'nota', si: 'no hay_ropa', texto: 'Apunta al menos algo de arriba y algo de abajo, o un vestido.' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Prenda' }, { id: 'tipo', etiqueta: 'Va', tipo: 'opciones', opciones: ['Arriba', 'Abajo', 'Entero', 'Calzado', 'Abrigo'], inicial: "'Arriba'" }], boton: 'Guardar en el armario', en: 'prendas' },
        { tipo: 'lista', de: 'ordena(prendas, tipo)', texto: '{que}', detalle: '{tipo}', quitar: true, vacia: 'El armario está vacío' },
      ],
      como_se_usa: 'Dime qué ropa tienes y luego «elige por mí».',
    },
    pruebas: [
      { con: { prendas: [{ que: 'Camisa azul', tipo: 'Arriba' }, { que: 'Vaqueros', tipo: 'Abajo' }, { que: 'Parka', tipo: 'Abrigo' }, { que: 'Botas', tipo: 'Calzado' }] }, lee: ['Camisa azul', '[Elige por mí]'], pasos: [{ pulsa: 'Elige por mí' }, { lee: ['Camisa azul + Vaqueros + Botas', { no: '+ Parka' }, { efecto: 'di' }] }, { pon: 'Hace frío, con abrigo' , valor: true }, { pulsa: 'Dame otro' }, { lee: ['Camisa azul + Vaqueros + Botas + Parka'] }] },
      { lee: ['El armario está vacío', '(apagado)'], pasos: [{ envia: 'Guardar en el armario', valores: { que: 'Vestido rojo', tipo: 'Entero' } }, { pulsa: 'Elige por mí' }, { lee: ['Dame otro', 'Vestido rojo'] }] },
    ],
  },
  {
    id: 'consumo_luz',
    pide: [
      'Cuánto gasta la nevera de luz', 'Qué aparato consume más en casa', 'Calcula el coste de tener la tele encendida 4 horas', 'Quiero bajar la factura de la luz', 'Cuánto me cuesta poner el aire acondicionado', 'Un calefactor de 2000 vatios durante 3 horas al día',
    ],
    para: 'Lo que cuesta al mes cada aparato eléctrico según sus vatios y las horas de uso. No lee el contador ni sabe el precio de la luz de hoy.',
    ajusta: { aparatos: 'los aparatos: [{"que":"Aire","vatios":1000,"horas":4}]; horas de uso al día', kwh: 'precio del kWh en euros' },
    invento: {
      nombre: 'Lo que gasta la luz', icono: '💡', resumen: 'Lo que cuesta al mes cada aparato',
      datos: { kwh: 0.15, aparatos: [{ que: 'Nevera', vatios: 40, horas: 24 }, { que: 'Televisión', vatios: 100, horas: 4 }, { que: 'Horno', vatios: 2000, horas: 0.5 }, { que: 'Lavadora', vatios: 500, horas: 1 }] },
      calculos: { al_mes: 'suma(aparatos, vatios * horas * 30 / 1000 * kwh)' },
      cuerpo: { forma: 'texto', texto: '{euros(al_mes)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: 'al mes entre todo', tono: 'luz' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Quién gasta más', piezas: [
            { tipo: 'grafico', forma: 'barras', de: 'ordena(aparatos, -vatios * horas)', etiqueta: '{que}', valor: 'vatios * horas * 30 / 1000 * kwh', texto: '{euros(vatios * horas * 30 / 1000 * kwh)}', si: 'cuenta(aparatos) > 0' },
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otro aparato' }, { id: 'vatios', etiqueta: 'Vatios', tipo: 'numero' }, { id: 'horas', etiqueta: 'Horas al día', tipo: 'numero', inicial: '1' }], boton: 'Añadir', en: 'aparatos' },
          ] },
          { titulo: 'Ajustar', piezas: [
            numero('kwh', 'Precio del kWh (€), está en tu factura'),
            { tipo: 'repite', de: 'aparatos', piezas: [
              fila({ tipo: 'campo', dato: 'fila.vatios', etiqueta: '{que}, vatios', formato: 'numero' }, { tipo: 'campo', dato: 'fila.horas', etiqueta: 'Horas al día', formato: 'numero' }),
              { tipo: 'boton', texto: 'Quitar {que}', haz: [{ quita: 'aparatos', fila: 'indice' }], estilo: 'suave' },
            ], vacia: 'No hay aparatos' },
            { tipo: 'texto', estilo: 'nota', texto: 'Los vatios vienen en la etiqueta del aparato. La nevera para y arranca: de media gasta unos 40.' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime qué aparato, cuántos vatios tiene y cuántas horas lo usas.',
    },
    pruebas: [
      { con: { kwh: 0.2, aparatos: [{ que: 'Calefactor', vatios: 2000, horas: 3 }, { que: 'Router', vatios: 10, horas: 24 }] }, lee: ['37,44 €', 'Calefactor 36 €, Router 1,44 €'], pasos: [{ envia: 'Añadir', valores: { que: 'Tele', vatios: 100, horas: 5 } }, { lee: ['40,44 €', 'Tele 3 €'] }, { pon: 'Precio del kWh (€), está en tu factura', valor: '0,1' }, { lee: ['20,22 €'] }, { pulsa: 'Quitar Calefactor' }, { lee: ['2,22 €'] }] },
      { lee: ['12,87 €', 'Horno 4,50 €', 'Nevera 4,32 €'] },
    ],
  },
  {
    id: 'coste_por_uso',
    pide: [
      'Cuánto me sale cada vez que uso el gimnasio', 'Cuándo amortizo la cafetera', 'Me compensa comprar el abono o pagar cada entrada', 'Precio por uso de unas botas de 150 euros', 'Cuántas veces tengo que usar la bici para que salga a cuenta', 'Merece la pena comprar un taladro o alquilarlo',
    ],
    para: 'Algo que se compra una vez: a cuánto sale cada uso y cuándo compensa frente a pagar cada vez.',
    ajusta: { que: 'qué es', precio: 'lo que costó', usos: 'veces que lo ha usado ya', suelto: 'lo que costaría pagar cada vez (una entrada, un alquiler, un café)' },
    invento: {
      nombre: '¿Lo he amortizado?', icono: '👟', resumen: 'A cuánto te sale cada uso de lo que compras',
      datos: { que: '', precio: 100, usos: 0, suelto: 0 },
      calculos: { cada_uso: 'precio / max(1, usos)', necesita: 'suelto > 0 ? techo(precio / suelto) : 0', gana: 'usos * suelto - precio' },
      acciones: {
        lo_he_usado: [{ pon: 'usos', valor: 'usos + 1' }, { si: 'suelto > 0 y usos == necesita', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Amortizado! Lo has usado {usos} veces.' }] }],
      },
      cuerpo: { forma: 'texto', texto: '{euros(cada_uso)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{vacio(que) ? '' : que + ': '}{usos == 0 ? 'aún sin usar' : 'sale a eso cada uso'}", tono: 'luz' },
        { tipo: 'boton', texto: 'Lo he usado', haz: 'lo_he_usado', estilo: 'principal' },
        { tipo: 'contador', dato: 'usos', etiqueta: 'Usos', min: 0, max: 99999 },
        { tipo: 'progreso', si: 'suelto > 0', valor: 'usos', max: 'necesita', etiqueta: "{usos >= necesita ? 'Amortizado: llevas ahorrados ' + euros(gana) : usos == necesita - 1 ? 'Un uso más y compensa' : 'Compensa con ' + necesita + ' usos'}", tono: "usos >= necesita ? 'verde' : 'luz'" },
        fila(numero('precio', 'Costó'), numero('suelto', 'Pagando cada vez')),
        { tipo: 'campo', dato: 'que', etiqueta: 'Qué es' },
      ],
      como_se_usa: 'Pon lo que costó y toca «Lo he usado» cada vez.',
    },
    pruebas: [
      { con: { que: 'Abono', precio: 45, usos: 7, suelto: 5 }, lee: ['6,43 €', 'Abono: sale a eso', 'Compensa con 9 usos'], pasos: [{ pulsa: 'Lo he usado' }, { lee: ['Un uso más y compensa'] }, { pulsa: 'Lo he usado' }, { lee: ['5 €', 'llevas ahorrados 0 €', { efecto: 'celebra' }] }, { pulsa: 'Lo he usado' }, { lee: ['4,50 €', 'llevas ahorrados 5 €'] }] },
      { lee: ['100 €', 'aún sin usar', { no: 'Compensa' }], pasos: [{ pon: 'Costó', valor: 0 }, { lee: ['0 €'] }] },
    ],
  },
  {
    id: 'primera_casa',
    pide: [
      'Me independizo, qué tengo que comprar', 'Lo imprescindible para un piso vacío', 'Lista de cosas para estrenar casa', 'Qué necesito para equipar la cocina desde cero', 'Primer piso, no tengo ni sábanas', 'Menaje básico para una casa nueva',
    ],
    para: 'Todo lo necesario para equipar una casa vacía, por habitaciones, para ir tachando. Las cajas y trámites de cambiarse, mudanza_cajas.',
    ajusta: { cosas: 'solo si quiere su propia lista: [{"que":"Sartén","sitio":"Cocina"}]', ver: 'qué habitación ver: Todo, Cocina, Baño, Dormitorio, Salón o Limpieza' },
    invento: {
      nombre: 'Estrenar casa', icono: '🔑', resumen: 'Lo imprescindible para equipar un piso vacío',
      datos: {
        ver: 'Todo',
        cosas: Object.entries({
          Cocina: ['Sartén', 'Olla y cazo', 'Platos, vasos y cubiertos', 'Cuchillo bueno y tabla', 'Abrelatas y sacacorchos', 'Escurridor', 'Espumadera y cucharón', 'Fuente de horno', 'Táperes', 'Cafetera', 'Paños y manopla', 'Cubo de basura'],
          Dormitorio: ['Colchón', 'Almohada', 'Dos juegos de sábanas', 'Edredón o manta', 'Perchas', 'Lámpara', 'Cortina o estor'],
          Baño: ['Toallas', 'Cortina de ducha', 'Alfombrilla', 'Escobilla y papelera', 'Papel higiénico', 'Botiquín'],
          Salón: ['Mesa y sillas', 'Sofá', 'Bombillas', 'Regletas', 'Router e internet'],
          Limpieza: ['Escoba y recogedor', 'Fregona y cubo', 'Bayetas y estropajos', 'Lavavajillas y detergente', 'Limpiador y lejía', 'Tendedero y pinzas', 'Bolsas de basura', 'Destornillador, martillo y metro'],
        }).flatMap(([sitio, xs]) => xs.map((que) => ({ que, sitio, hecho: false }))),
      },
      calculos: { vistas: "filtra(cosas, ver == 'Todo' o sitio == ver)", tengo: 'cuenta(vistas, hecho)' },
      cuerpo: { forma: 'medidor', valor: 'tengo', max: 'cuenta(vistas)', texto: "{cuenta(vistas) > 0 y tengo == cuenta(vistas) ? '¡Todo listo!' : 'Tienes ' + tengo + ' de ' + cuenta(vistas)}" },
      pantalla: [
        { tipo: 'opciones', dato: 'ver', opciones: "une('Todo', unicos(cosas.sitio))" },
        { tipo: 'lista', de: 'ordena(vistas, hecho ? 1 : 0)', texto: '{que}', detalle: "{ver == 'Todo' ? sitio : ''}", marca: 'hecho', quitar: true, vacia: 'Aquí no falta nada' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra cosa' }, { id: 'sitio', etiqueta: 'Para', tipo: 'opciones', opciones: ['Cocina', 'Dormitorio', 'Baño', 'Salón', 'Limpieza'], inicial: "ver == 'Todo' ? 'Cocina' : ver" }], boton: 'Añadir', al_enviar: [{ anade: 'cosas', fila: { que: 'que', sitio: 'sitio', hecho: 'falso' } }] },
      ],
      como_se_usa: 'Elige una habitación y toca lo que ya tengas.',
    },
    pruebas: [
      { con: { ver: 'Baño' }, lee: ['Tienes 0 de 6', 'Toallas', { no: 'Sartén' }], pasos: [{ marca: 'Toallas' }, { lee: ['Tienes 1 de 6'] }, { envia: 'Añadir', valores: { que: 'Espejo' } }, { lee: ['Tienes 1 de 7', 'Espejo'] }, { pon: '', valor: 'Todo' }, { lee: ['Tienes 1 de 39', 'Sartén'] }] },
    ],
  },
  {
    id: 'cosas_prestadas',
    pide: [
      'Le he dejado un libro a Marta', 'A quién le presté el taladro', 'Cosas que me tienen que devolver', 'Tengo prestada la bici de mi cuñado', 'Apunta los objetos que dejo a la gente', 'Nunca me acuerdo de quién tiene mis cosas',
    ],
    para: 'Objetos prestados: a quién, qué y desde cuándo, hasta que vuelven. El dinero prestado va en deudas_amigos.',
    ajusta: { prestamos: 'lo prestado: [{"que":"Taladro","quien":"Marta","sentido":"Lo he dejado","dia":"$hoy"}]; sentido es «Lo he dejado» o «Me lo han dejado»' },
    invento: {
      nombre: 'Cosas prestadas', icono: '📚', resumen: 'Quién tiene tus cosas y qué tienes tú de otros',
      datos: { prestamos: [] },
      calculos: { fuera_casa: "ordena(filtra(prestamos, no devuelto y sentido != 'Me lo han dejado'), dia)", ajenas: "ordena(filtra(prestamos, no devuelto y sentido == 'Me lo han dejado'), dia)" },
      cuerpo: { forma: 'balanza', izquierda: 'cuenta(fuera_casa)', derecha: 'cuenta(ajenas)', nombre_izquierda: 'He dejado', nombre_derecha: 'Me han dejado' },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'quien', etiqueta: 'Quién', obligatorio: true }, { id: 'sentido', etiqueta: 'Cómo ha sido', tipo: 'opciones', opciones: ['Lo he dejado', 'Me lo han dejado'], inicial: "'Lo he dejado'" }], boton: 'Apuntar', al_enviar: [{ anade: 'prestamos', fila: { que: 'que', quien: 'quien', sentido: 'sentido', dia: 'hoy()', devuelto: 'falso' } }] },
        { tipo: 'grupo', titulo: 'Me tienen que devolver', si: 'cuenta(fuera_casa) > 0', piezas: [{ tipo: 'lista', de: 'fuera_casa', texto: '{que}', detalle: "Lo tiene {quien}{vacio(dia) ? '' : ' desde el ' + fecha(dia)}", marca: 'devuelto', quitar: true }] },
        { tipo: 'grupo', titulo: 'Tengo que devolver', si: 'cuenta(ajenas) > 0', piezas: [{ tipo: 'lista', de: 'ajenas', texto: '{que}', detalle: "Es de {quien}{vacio(dia) ? '' : ', desde el ' + fecha(dia)}", marca: 'devuelto', quitar: true }] },
        { tipo: 'grupo', titulo: 'Ya devuelto', si: 'alguna(prestamos, devuelto)', piezas: [{ tipo: 'lista', de: 'filtra(prestamos, devuelto)', texto: '{que}', detalle: '{quien}', marca: 'devuelto', quitar: true }] },
      ],
      como_se_usa: 'Dime «le he dejado el taladro a Marta» y tócalo cuando vuelva.',
    },
    pruebas: [
      { con: { prestamos: [{ que: 'Taladro', quien: 'Marta', sentido: 'Lo he dejado', dia: '2024-03-05' }, { que: 'Bici', quien: 'Luis', sentido: 'Me lo han dejado' }] }, lee: ['1 1 He dejado', 'Lo tiene Marta desde el 5 mar 2024', 'Es de Luis'], pasos: [{ envia: 'Apuntar', valores: { que: 'Novela', quien: 'Eva' } }, { lee: ['2 1', 'Lo tiene Eva desde'] }, { marca: 'Bici' }, { lee: ['2 0', 'Ya devuelto', { no: 'Tengo que devolver' }] }] },
      { lee: ['0 0', { no: 'Ya devuelto' }] },
    ],
  },
  {
    id: 'segunda_mano',
    pide: [
      'Lo que tengo en venta en Wallapop', 'Cuánto he ganado vendiendo ropa usada', 'Apunta que he vendido la bici por 80 euros', 'Cosas que quiero vender de segunda mano', 'Llevar la cuenta de mis ventas en Vinted', 'Vaciar el trastero y sacar algo de dinero',
    ],
    para: 'Cosas propias en venta de segunda mano: qué se pide, qué se ha vendido y cuánto se ha ganado. No publica anuncios.',
    ajusta: { ventas: 'lo que vende: [{"que":"Bici","pido":100,"cobrado":0}]; cobrado, si ya está vendida', meta: 'cuánto quiere sacar' },
    invento: {
      nombre: 'Vendo mis cosas', icono: '🏷️', resumen: 'Lo que tienes en venta y lo que llevas ganado',
      datos: { ventas: [], meta: 0 },
      calculos: { ganado: 'suma(ventas, cobrado)', en_venta: 'filtra(ventas, cobrado <= 0)', vendidas: 'filtra(ventas, cobrado > 0)' },
      acciones: {
        vender: [{ pon: 'ventas', fila: 'posicion(ventas, que == cosa y cobrado <= 0)', campo: 'cobrado', valor: 'por' }, { suena: 'bien' }, { si: 'meta > 0 y ganado >= meta y ganado - por < meta', haz: [{ celebra: true }, { di: '¡Meta conseguida! Llevas {euros(ganado)}.' }] }],
      },
      cuerpo: { forma: 'texto', texto: '{euros(ganado)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{cuenta(en_venta) == 0 ? 'ganados hasta ahora' : 'ganados. Por vender: ' + euros(suma(en_venta, pido))}", tono: 'luz' },
        { tipo: 'progreso', si: 'meta > 0', valor: 'ganado', max: 'meta', etiqueta: 'Meta: {euros(meta)}', tono: 'verde' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'En venta', piezas: [
            { tipo: 'lista', de: 'en_venta', texto: '{que}', derecha: '{euros(pido)}', quitar: true, vacia: 'No tienes nada en venta' },
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué vendes' }, { id: 'pido', etiqueta: 'Pides', tipo: 'numero' }], boton: 'Poner en venta', al_enviar: [{ anade: 'ventas', fila: { que: 'que', pido: 'pido', cobrado: '0' } }] },
            numero('meta', 'Quiero sacar (€)'),
          ] },
          { titulo: 'He vendido', piezas: [
            { tipo: 'formulario', si: 'cuenta(en_venta) > 0', campos: [{ id: 'cosa', etiqueta: 'Qué has vendido', tipo: 'opciones', opciones: 'en_venta.que' }, { id: 'por', etiqueta: 'Por cuánto', tipo: 'numero' }], boton: 'Vendido', al_enviar: 'vender' },
            { tipo: 'lista', de: 'vendidas', texto: '{que}', detalle: "{cobrado == pido ? 'Al precio que pedías' : 'Pedías ' + euros(pido)}", derecha: '+{euros(cobrado)}', tono: 'verde', quitar: true, vacia: 'Aún no has vendido nada' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime qué vendes y por cuánto, y avísame cuando se venda.',
    },
    pruebas: [
      { con: { ventas: [{ que: 'Bici', pido: 100 }, { que: 'Abrigo', pido: 25, cobrado: 20 }], meta: 90 }, lee: ['20 €', 'Por vender: 100 €', 'Pedías 25 €', 'Meta: 90 €: 22 %'], pasos: [{ envia: 'Vendido', valores: { cosa: 'Bici', por: 80 } }, { lee: ['100 €', 'ganados hasta ahora', { efecto: 'celebra' }] }, { envia: 'Poner en venta', valores: { que: 'Libros', pido: 7.5 } }, { lee: ['Por vender: 7,50 €', 'Libros'] }] },
      { lee: ['0 €', 'No tienes nada en venta'] },
    ],
  },
  {
    id: 'equivalencias_tallas',
    pide: [
      'Qué talla es la 8 americana de zapato', 'Pasar tallas de Estados Unidos a España', 'Calzo un 42, qué número es en el Reino Unido', 'Tabla de equivalencia de tallas de ropa', 'Compro en una web inglesa, qué talla de vestido pido', 'Conversor de tallas europeas',
    ],
    para: 'Equivalencias de tallas de ropa y zapato entre España, Reino Unido y Estados Unidos. Para guardar las tallas de cada persona, tallas_familia.',
    ajusta: { que_es: '«Zapato mujer», «Zapato hombre», «Ropa mujer» o «Ropa hombre»', mia: 'su talla española, como texto: «42»' },
    invento: {
      nombre: 'Tallas del mundo', icono: '📏', resumen: 'Tu talla en España, Reino Unido y Estados Unidos',
      datos: {
        que_es: 'Zapato mujer', mia: '38',
        tallas: Object.entries({
          'Zapato mujer': [['35', '2,5', '5', '22 cm'], ['36', '3,5', '6', '22,5 cm'], ['37', '4', '6,5', '23,5 cm'], ['38', '5', '7,5', '24 cm'], ['39', '6', '8,5', '25 cm'], ['40', '6,5', '9', '25,5 cm'], ['41', '7,5', '10', '26 cm'], ['42', '8', '10,5', '26,5 cm']],
          'Zapato hombre': [['39', '6', '7', '24,5 cm'], ['40', '6,5', '7,5', '25 cm'], ['41', '7,5', '8,5', '26 cm'], ['42', '8', '9', '26,5 cm'], ['43', '9', '10', '27,5 cm'], ['44', '9,5', '10,5', '28 cm'], ['45', '10,5', '11,5', '29 cm'], ['46', '11', '12', '29,5 cm']],
          'Ropa mujer': [['34', '6', '2', 'XS'], ['36', '8', '4', 'S'], ['38', '10', '6', 'M'], ['40', '12', '8', 'L'], ['42', '14', '10', 'XL'], ['44', '16', '12', 'XXL']],
          'Ropa hombre': [['46', '36', '36', 'S'], ['48', '38', '38', 'M'], ['50', '40', '40', 'L'], ['52', '42', '42', 'XL'], ['54', '44', '44', 'XXL']],
        }).flatMap(([tipo, xs]) => xs.map(([es, uk, us, extra]) => ({ tipo, es, uk, us, extra }))),
      },
      calculos: { estas: 'filtra(tallas, tipo == que_es)', esta: "alguna(estas, es == mia) ? busca(estas, es == mia) : estas[0]" },
      cuerpo: { forma: 'texto', texto: '{esta.es}' },
      pantalla: [
        fila({ tipo: 'cifra', etiqueta: 'Reino Unido', valor: 'esta.uk', tono: 'azul' }, { tipo: 'cifra', etiqueta: 'EE. UU.', valor: 'esta.us', tono: 'coral' }, { tipo: 'cifra', etiqueta: "{contiene(que_es, 'Zapato') ? 'Tu pie mide' : 'Letra'}", valor: 'esta.extra' }),
        { tipo: 'opciones', dato: 'mia', etiqueta: 'Tu talla en España', opciones: 'estas.es' },
        { tipo: 'opciones', dato: 'que_es', etiqueta: 'De qué', opciones: 'unicos(tallas.tipo)' },
        { tipo: 'grupo', titulo: 'Todas', piezas: [{ tipo: 'tabla', de: 'estas', columnas: [{ titulo: 'España', texto: '{es}' }, { titulo: 'R. Unido', texto: '{uk}' }, { titulo: 'EE. UU.', texto: '{us}' }, { titulo: "", texto: '{extra}' }], toca: [{ pon: 'mia', valor: 'es' }] }] },
        { tipo: 'texto', estilo: 'nota', texto: "Es orientativo: cada marca talla a su manera. {que_es == 'Ropa hombre' ? 'Son tallas de chaqueta.' : 'Mira también su guía antes de comprar.'}" },
      ],
      como_se_usa: 'Elige tu talla española y te digo la de fuera.',
    },
    pruebas: [
      { con: { que_es: 'Zapato hombre', mia: 42 }, lee: ['(cuerpo: texto 42)', 'Reino Unido: 8', 'EE. UU.: 9', '26,5 cm'], pasos: [{ pon: 'De qué', valor: 'Ropa mujer' }, { lee: ['EE. UU.: 10', 'Letra: XL'] }, { toca: 'XS' }, { lee: ['(cuerpo: texto 34)', 'Reino Unido: 6'] }] },
      { con: { que_es: 'Ropa hombre', mia: '99' }, lee: ['(cuerpo: texto 46)', 'Letra: S', 'chaqueta'] },
    ],
  },
];
