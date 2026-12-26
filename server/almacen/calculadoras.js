// Calculadoras y conversores. Cómo se escribe una herramienta: docs/inventos/almacen.md
export const titulo = 'Calculadoras';
export const icono = '🧮';

const num = (dato, etiqueta, mas = {}) => ({ tipo: 'campo', dato, formato: 'numero', etiqueta, ...mas });
const fila = (...piezas) => ({ tipo: 'fila', piezas });
const cifra = (etiqueta, valor, mas = {}) => ({ tipo: 'cifra', etiqueta, valor, ...mas });
/** Los decimales justos, hasta seis: 0,333333 · 2,5 · 7 */
const justo = (x) => `num(${x}, numero(busca(rango(0, 6), redondea(${x}, fila) == redondea(${x}, 6))))`;

export default [
  {
    id: 'calculadora',
    pide: ['Ábreme la calculadora', 'Una calculadora normal con sus teclas', 'Quiero sumar y restar yo con botones', 'Calculadora grande con números', 'Teclado para hacer cuentas', 'Una calculadora básica de toda la vida', 'Tengo que hacer unas multiplicaciones y divisiones'],
    para: 'La calculadora de siempre, con teclas: sumar, restar, multiplicar, dividir y porcentaje. Para una cuenta concreta con su explicación hay otras.',
    invento: {
      nombre: 'Calculadora', icono: '🧮', resumen: 'La de siempre, con sus teclas',
      datos: { visor: '0', negativo: false, sale: 0, nueva: false, primero: 0, op: '', tira: '', error: false },
      calculos: {
        valor: 'nueva ? sale : (negativo ? -1 : 1) * numero(visor)',
        visto: `error ? 'No se puede' : nueva ? ${justo('sale')} : (negativo ? '-' : '') + num(numero(parte(visor, ',')[0])) + (contiene(visor, ',') ? ',' + parte(visor, ',')[1] : '')`,
        primero_visto: justo('primero'), valor_visto: justo('valor'),
      },
      acciones: {
        borrar_todo: [{ pon: 'visor', valor: "'0'" }, { pon: 'negativo', valor: 'falso' }, { pon: 'sale', valor: '0' }, { pon: 'nueva', valor: 'falso' }, { pon: 'primero', valor: '0' }, { pon: 'op', valor: "''" }, { pon: 'tira', valor: "''" }, { pon: 'error', valor: 'falso' }],
        igual: [{ si: "op != ''", haz: [
          { pon: 'tira', valor: "primero_visto + ' ' + op + ' ' + (valor < 0 ? '(' + valor_visto + ')' : valor_visto) + ' ='" },
          { si: "op == '÷' y valor == 0", haz: [{ pon: 'error', valor: 'verdadero' }, { pon: 'sale', valor: '0' }, { suena: 'mal' }], sino: [
            { pon: 'sale', valor: "op == '+' ? primero + valor : op == '−' ? primero - valor : op == '×' ? primero * valor : primero / valor" },
          ] },
          { pon: 'nueva', valor: 'verdadero' }, { pon: 'op', valor: "''" },
        ] }],
        tecla: [
          { si: "error o fila == 'C'", haz: [{ haz: 'borrar_todo' }] },
          { si: "contiene(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], fila)", haz: [
            { si: "nueva y op == ''", haz: [{ pon: 'tira', valor: "''" }] },
            { si: "nueva o visor == '0'", haz: [{ si: 'nueva', haz: [{ pon: 'negativo', valor: 'falso' }] }, { pon: 'visor', valor: 'fila' }, { pon: 'nueva', valor: 'falso' }], sino: [{ si: 'largo(visor) < 12', haz: [{ pon: 'visor', valor: 'visor + fila' }] }] },
          ] },
          { si: "fila == ','", haz: [{ si: 'nueva', haz: [{ pon: 'visor', valor: "'0,'" }, { pon: 'negativo', valor: 'falso' }, { pon: 'nueva', valor: 'falso' }], sino: [{ si: "no contiene(visor, ',')", haz: [{ pon: 'visor', valor: "visor + ','" }] }] }] },
          { si: "fila == '⌫'", haz: [{ si: 'nueva', haz: [{ pon: 'visor', valor: "'0'" }, { pon: 'negativo', valor: 'falso' }, { pon: 'nueva', valor: 'falso' }], sino: [
            { pon: 'visor', valor: "largo(visor) > 1 ? trozo(visor, 0, largo(visor) - 1) : '0'" }, { si: "visor == '0'", haz: [{ pon: 'negativo', valor: 'falso' }] },
          ] }] },
          { si: "fila == '±'", haz: [{ si: 'nueva', haz: [{ pon: 'sale', valor: '-sale' }], sino: [{ pon: 'negativo', valor: 'no negativo' }] }] },
          { si: "fila == '%'", haz: [{ pon: 'sale', valor: "op == '+' o op == '−' ? primero * valor / 100 : valor / 100" }, { pon: 'nueva', valor: 'verdadero' }] },
          { si: "contiene(['+', '−', '×', '÷'], fila)", haz: [
            { si: "op != '' y no nueva", haz: [{ haz: 'igual' }] },
            { si: 'no error', haz: [{ pon: 'primero', valor: 'valor' }, { pon: 'sale', valor: 'valor' }, { pon: 'nueva', valor: 'verdadero' }, { pon: 'op', valor: 'fila' }, { pon: 'tira', valor: "primero_visto + ' ' + op" }] },
          ] },
          { si: "fila == '='", haz: [{ haz: 'igual' }] },
        ],
      },
      cuerpo: { forma: 'pequeno' },
      pantalla: [
        { tipo: 'cifra', etiqueta: "{tira == '' ? 'Escribe tu cuenta' : tira}", valor: 'visto', tono: "error ? 'coral' : 'normal'" },
        { tipo: 'rejilla', de: "['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '±', '0', ',', '=']", columnas: 4, texto: '{fila}', tono: "fila == '=' o fila == op ? 'luz' : contiene(['÷', '×', '−', '+'], fila) ? 'ente' : contiene(['C', '⌫', '%', '±'], fila) ? 'suave' : 'normal'", toca: 'tecla' },
      ],
      como_se_usa: 'Toca las teclas como en cualquier calculadora.',
    },
    pruebas: [
      { lee: [': 0'], pasos: [
        // 12,5 × 4 = 50; encadena + 7 = 57
        { casilla: 12 }, { casilla: 13 }, { casilla: 18 }, { casilla: 9 }, { lee: ['12,5'] }, { casilla: 7 }, { casilla: 8 }, { casilla: 15 }, { lee: ['50 +: 50'] }, { casilla: 4 }, { casilla: 19 }, { lee: ['50 + 7 =: 57'] },
        // un número después del igual empieza cuenta nueva; 9 ÷ 0 no se puede
        { casilla: 6 }, { lee: [': 9', { no: '579' }] }, { casilla: 3 }, { casilla: 17 }, { casilla: 19 }, { lee: ['No se puede'] }, { casilla: 14 }, { lee: [': 3', { no: 'No se puede' }] },
      ] },
      { pasos: [
        // 200 + 10 % = 220; 1 ÷ 3; −5 − 2 = −7; borrar
        { casilla: 13 }, { casilla: 17 }, { casilla: 17 }, { casilla: 15 }, { casilla: 12 }, { casilla: 17 }, { casilla: 2 }, { lee: [': 20'] }, { casilla: 19 }, { lee: ['200 + 20 =: 220'] },
        { casilla: 0 }, { casilla: 12 }, { casilla: 3 }, { casilla: 14 }, { casilla: 19 }, { lee: ['0,333333'] },
        { casilla: 0 }, { casilla: 9 }, { casilla: 16 }, { casilla: 11 }, { casilla: 13 }, { casilla: 19 }, { lee: ['-5 − 2 =: -7'] },
        { casilla: 0 }, { casilla: 4 }, { casilla: 5 }, { casilla: 1 }, { lee: [': 7'] }, { casilla: 1 }, { lee: [': 0'] },
        // 0,1 + 0,2 = 0,3; cambiar de idea de signo; 1234567 se lee con puntos
        { casilla: 18 }, { casilla: 12 }, { casilla: 7 }, { casilla: 15 }, { casilla: 18 }, { casilla: 13 }, { casilla: 19 }, { lee: ['0,1 + 0,2 =: 0,3'] },
        { casilla: 0 }, { casilla: 12 }, { casilla: 13 }, { casilla: 14 }, { casilla: 8 }, { casilla: 9 }, { casilla: 10 }, { casilla: 4 }, { lee: ['1.234.567'] },
      ] },
    ],
  },
  {
    id: 'porcentaje_rapido',
    pide: ['Calcular porcentajes', 'Cuánto es el 15 por ciento de 80', 'Súmale un 21 % a 350', 'Quítale el diez por ciento a esto', 'Qué tanto por ciento es 30 de 120', 'Quiero sacar el porcentaje de una cantidad', '18 de 24 en tanto por ciento'],
    para: 'Todas las cuentas de un tanto por ciento a la vez, sin explicar la operación: el tanto por ciento de una cantidad, sumarlo, restarlo, quitarlo si ya iba incluido, y qué parte es un número de otro.',
    ajusta: { tanto: 'el tanto por ciento', de: 'la cantidad a la que se le aplica', parte_a: 'para «qué % es A de B»: A', todo_b: 'para «qué % es A de B»: B' },
    invento: {
      nombre: 'Porcentajes', icono: '💯', resumen: 'El tanto por ciento de una cantidad, y todo lo que sale de ahí',
      datos: { tanto: 20, de: 100, parte_a: 25, todo_b: 200 },
      calculos: { sale: 'tanto * de / 100' },
      cuerpo: { forma: 'texto', texto: '{num(sale)}' },
      pantalla: [
        fila(num('tanto', 'El … %'), num('de', 'de…')),
        { tipo: 'lista', de: "[['Sumándolo', de + sale], ['Restándolo', de - sale], ['Si ya iba sumado, sin él', tanto > -100 ? de / (1 + tanto / 100) : 0]]", texto: '{fila[0]}', derecha: '{num(fila[1])}' },
        { tipo: 'grupo', titulo: 'Qué parte es', piezas: [
          fila(num('parte_a', 'Este número'), num('todo_b', 'de este otro')),
          { tipo: 'texto', texto: '{num(parte_a)} de {num(todo_b)} es el {todo_b == 0 ? 0 : pct(parte_a / todo_b * 100)}', tono: 'luz' },
        ] },
      ],
      como_se_usa: 'Pon el tanto por ciento y la cantidad.',
    },
    pruebas: [
      // 21 % de 350 = 73,5; 423,5; 276,5; 350 / 1,21 = 289,26. 30 de 120 = 25 %
      { con: { tanto: 21, de: 350, parte_a: 30, todo_b: 120 }, lee: ['73,5', '423,5', '276,5', '289,26', '25 %'], pasos: [{ pon: 'El … %', valor: 0 }, { lee: ['Sumándolo · 350', 'texto 0'] }, { pon: 'de este otro', valor: 0 }, { lee: [{ no: '—' }] }, { pon: 'El … %', valor: '12,5' }, { pon: 'de…', valor: -80 }, { lee: ['texto -10', 'Sumándolo · -90'] }] },
    ],
  },
  {
    id: 'regla_de_tres_rapida',
    pide: ['Una regla de tres', 'Si 3 kilos cuestan 7 euros, ¿cuánto cuestan 5?', 'Si dos pintores tardan seis días, cuánto tardan tres', 'Calcular en proporción', 'Regla de tres inversa', 'Si 100 gramos son 250 calorías, 40 gramos cuántas son'],
    para: 'Tres números conocidos y uno que falta, en proporción directa (a más, más) o inversa (a más, menos). Da el resultado sin explicar la cuenta; para estudiar, regla_de_tres.',
    ajusta: { a: 'el primer número', b: 'lo que corresponde al primero', c: 'el número nuevo', inversa: 'true si a más de uno, menos del otro (obreros y días)' },
    invento: {
      nombre: 'Regla de tres', icono: '🔀', resumen: 'Con tres números, sale el cuarto',
      datos: { a: 2, b: 10, c: 5, inversa: false },
      calculos: { x: 'inversa ? (c == 0 ? 0 : a * b / c) : (a == 0 ? 0 : b * c / a)' },
      cuerpo: { forma: 'texto', texto: '{num(x)}' },
      pantalla: [
        fila(num('a', 'Si esto…'), num('b', 'es esto…')),
        num('c', 'entonces esto… es lo de arriba'),
        { tipo: 'interruptor', dato: 'inversa', etiqueta: 'A más de uno, menos del otro' },
        { tipo: 'texto', estilo: 'nota', texto: "{(inversa ? c : a) == 0 ? 'Con un cero ahí no se puede calcular.' : inversa ? 'Al revés: el doble de uno es la mitad del otro. Como obreros y días.' : 'El doble de uno es el doble del otro. Como kilos y precio.'}" },
      ],
      como_se_usa: 'Dime, por ejemplo, «si tres son siete, cinco cuántos son».',
    },
    pruebas: [
      { con: { a: 3, b: 7, c: 5 }, lee: ['11,67'], pasos: [{ pon: 'Si esto…', valor: 0 }, { lee: ['no se puede calcular', { no: '—' }] }] },
      // 2 pintores, 6 días → 3 pintores, 4 días
      { con: { a: 2, b: 6, c: 3, inversa: true }, lee: ['texto 4', 'Como obreros y días'], pasos: [{ pon: 'entonces esto… es lo de arriba', valor: '1,5' }, { lee: ['texto 8'] }, { pon: 'A más de uno, menos del otro' }, { lee: ['texto 4,5'] }] },
    ],
  },
  {
    id: 'conversor_unidades',
    pide: ['Pasa 5 millas a kilómetros', 'Cuántos centímetros son 6 pulgadas', 'Conversor de unidades', 'Cuánto pesan 150 libras en kilos', 'Tres galones en litros', 'Una hectárea cuántos metros cuadrados son', 'De nudos a kilómetros por hora', 'Convertir pies, yardas, onzas y otras medidas raras'],
    para: 'Pasar medidas de una unidad a otra: longitud, peso, volumen, superficie y velocidad. Los grados van en temperatura y los gigas en tamano_archivos.',
    ajusta: {
      cantidad: 'cuánto', clase: '«Longitud», «Peso», «Volumen», «Superficie» o «Velocidad»',
      de: 'unidad de partida, tal cual: milímetros, centímetros, metros, kilómetros, pulgadas, pies, yardas, millas, millas náuticas · gramos, kilos, toneladas, onzas, libras, arrobas · mililitros, centilitros, litros, metros cúbicos, onzas líquidas, pintas, galones · centímetros cuadrados, metros cuadrados, hectáreas, kilómetros cuadrados, pies cuadrados, acres, campos de fútbol · km por hora, metros por segundo, millas por hora, nudos',
      a: 'unidad a la que se pasa, de la misma clase y con esas mismas palabras',
    },
    invento: {
      nombre: 'Conversor de medidas', icono: '📏', resumen: 'Escribe una medida y léela en todas las demás',
      datos: {
        cantidad: 1, clase: 'Longitud', de: 'millas', a: 'kilómetros',
        unidades: [
          ['Longitud', 'milímetros', 'mm', 0.001], ['Longitud', 'centímetros', 'cm', 0.01], ['Longitud', 'metros', 'm', 1], ['Longitud', 'kilómetros', 'km', 1000], ['Longitud', 'pulgadas', 'pulg', 0.0254], ['Longitud', 'pies', 'pies', 0.3048], ['Longitud', 'yardas', 'yd', 0.9144], ['Longitud', 'millas', 'mi', 1609.344], ['Longitud', 'millas náuticas', 'mn', 1852],
          ['Peso', 'gramos', 'g', 0.001], ['Peso', 'kilos', 'kg', 1], ['Peso', 'toneladas', 't', 1000], ['Peso', 'onzas', 'oz', 0.028349523125], ['Peso', 'libras', 'lb', 0.45359237], ['Peso', 'arrobas', '@', 11.502],
          ['Volumen', 'mililitros', 'ml', 0.001], ['Volumen', 'centilitros', 'cl', 0.01], ['Volumen', 'litros', 'l', 1], ['Volumen', 'metros cúbicos', 'm³', 1000], ['Volumen', 'onzas líquidas', 'fl oz', 0.0295735295625], ['Volumen', 'pintas', 'pt', 0.473176473], ['Volumen', 'galones', 'gal', 3.785411784],
          ['Superficie', 'centímetros cuadrados', 'cm²', 0.0001], ['Superficie', 'metros cuadrados', 'm²', 1], ['Superficie', 'hectáreas', 'ha', 10000], ['Superficie', 'kilómetros cuadrados', 'km²', 1000000], ['Superficie', 'pies cuadrados', 'pies²', 0.09290304], ['Superficie', 'acres', 'acres', 4046.8564224], ['Superficie', 'campos de fútbol', '⚽', 7140],
          ['Velocidad', 'km por hora', 'km/h', 1], ['Velocidad', 'metros por segundo', 'm/s', 3.6], ['Velocidad', 'millas por hora', 'mph', 1.609344], ['Velocidad', 'nudos', 'nudos', 1.852],
        ].map(([clase, nombre, sim, factor]) => ({ tipo: clase, nombre, sim, factor })),
      },
      calculos: {
        parte_de: "busca(unidades, nombre == de)", origen: 'vacio(parte_de) ? unidades[0] : parte_de',
        estas: 'filtra(unidades, tipo == origen.tipo)', sale: 'mapa(estas, cantidad * origen.factor / factor)',
        cual: 'max(0, posicion(estas, nombre == a))', x: 'sale[cual]',
      },
      acciones: { cambiar_clase: [{ pon: 'de', valor: 'busca(unidades, tipo == clase).nombre' }, { pon: 'a', valor: 'filtra(unidades, tipo == clase)[1].nombre' }] },
      cuerpo: { forma: 'texto', texto: `{abs(x) >= 1 ? num(x) : ${justo('x')}} {estas[cual].sim}` },
      pantalla: [
        num('cantidad', 'Cuánto'),
        { tipo: 'opciones', dato: 'de', opciones: 'estas.nombre' },
        { tipo: 'opciones', dato: 'clase', etiqueta: 'Qué mides', opciones: ['Longitud', 'Peso', 'Volumen', 'Superficie', 'Velocidad'], al_cambiar: 'cambiar_clase' },
        { tipo: 'texto', estilo: 'nota', texto: 'Son… (toca la que quieras ver en grande)' },
        { tipo: 'lista', de: 'estas', texto: '{nombre}', derecha: `{num(sale[indice], numero(busca(rango(0, 6), redondea(sale[fuera.indice], fila) == redondea(sale[fuera.indice], 6))))}`, tono: "indice == cual ? 'luz' : 'normal'", toca: [{ pon: 'a', valor: 'nombre' }] },
      ],
      como_se_usa: 'Dime la medida y a qué la pasas, como «cinco millas a kilómetros».',
    },
    pruebas: [
      { con: { cantidad: 5, clase: 'Longitud', de: 'millas', a: 'kilómetros' }, lee: ['texto 8,05 km', 'kilómetros · 8,04672', 'metros · 8046,72', '«millas»'], pasos: [{ pon: 'Cuánto', valor: 1 }, { toca: 'pulgadas' }, { lee: ['63.360 pulg'] }, { pon: 'Qué mides', valor: 'Peso' }, { lee: ['0,001 kg', '«gramos»'] }] },
      { con: { cantidad: 150, clase: 'Peso', de: 'libras', a: 'kilos' }, lee: ['texto 68,04 kg'], pasos: [{ pon: 'Cuánto', valor: 0 }, { lee: ['0 kg', { no: '—' }] }] },
      { con: { cantidad: 100, clase: 'Velocidad', de: 'nudos', a: 'km por hora' }, lee: ['185,2 km/h', 'metros por segundo · 51,444444'], pasos: [{ toca: 'metros por segundo' }, { lee: ['texto 51,44 m/s'] }] },
    ],
  },
  {
    id: 'temperatura',
    pide: ['Pasa 350 grados Fahrenheit a centígrados', 'Cuántos Fahrenheit son 37 grados', 'Conversor de temperatura', 'En Nueva York hay 80 grados, ¿eso es calor?', 'De Celsius a Kelvin', 'La receta dice 400 grados F, a cuánto pongo el horno'],
    para: 'Pasar grados entre Celsius, Fahrenheit y Kelvin, con una idea de si es frío o calor.',
    ajusta: { grados: 'cuántos grados', en: '«Celsius», «Fahrenheit» o «Kelvin»: en qué están' },
    invento: {
      nombre: 'Temperatura', icono: '🌡️', resumen: 'Los mismos grados en Celsius, Fahrenheit y Kelvin',
      datos: { grados: 20, en: 'Celsius' },
      calculos: {
        c: "en == 'Fahrenheit' ? (grados - 32) * 5 / 9 : en == 'Kelvin' ? grados - 273.15 : grados", f: 'c * 9 / 5 + 32', posible: 'c >= -273.15',
        idea: "c < -273.15 ? 'Tan frío no puede ser' : c < 0 ? 'Hiela' : c < 12 ? 'Frío: abrigo' : c < 19 ? 'Fresco: chaqueta' : c < 26 ? 'Se está bien' : c < 33 ? 'Calor' : c < 45 ? 'Mucho calor' : c < 95 ? 'Quema' : c < 150 ? 'Hierve el agua' : c < 175 ? 'Horno suave' : c < 205 ? 'Horno medio' : c < 260 ? 'Horno fuerte' : 'Más que un horno de casa'",
      },
      cuerpo: { forma: 'texto', texto: "{en == 'Celsius' ? num(redondea(f, 1)) + ' °F' : num(redondea(c, 1)) + ' °C'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{idea}', tono: "c < 12 ? 'azul' : c < 26 ? 'verde' : c < 33 ? 'amarillo' : 'coral'" },
        num('grados', 'Grados'),
        { tipo: 'opciones', dato: 'en', etiqueta: 'Están en', opciones: ['Celsius', 'Fahrenheit', 'Kelvin'] },
        cifra("{en == 'Kelvin' ? 'En Fahrenheit' : 'En Kelvin'}", "num(redondea(en == 'Kelvin' ? f : c + 273.15, 1))"),
      ],
      como_se_usa: 'Dime los grados y en qué están.',
    },
    pruebas: [
      { con: { grados: 350, en: 'Fahrenheit' }, lee: ['176,7 °C', 'Horno medio', 'Kelvin: 449,8'], pasos: [{ pon: 'Están en', valor: 'Celsius' }, { pon: 'Grados', valor: 37 }, { lee: ['98,6 °F', 'Mucho calor'] }, { pon: 'Grados', valor: -40 }, { lee: ['-40 °F', 'Hiela'] }, { pon: 'Grados', valor: -300 }, { lee: ['Tan frío no puede ser'] }, { pon: 'Están en', valor: 'Kelvin' }, { pon: 'Grados', valor: 0 }, { lee: ['-273,2 °C|-273,1 °C'] }] },
    ],
  },
  {
    id: 'tamano_archivos',
    pide: ['Cuánto tarda en descargarse un juego de 50 gigas', 'Tengo fibra de 300 megas, cuánto tardo en bajar 4 gigas', 'Cuántos megas es un giga', 'Pasar gigabytes a megabytes', 'Cuántas fotos caben en 64 gigas', 'Conversor de megas, gigas y teras', 'Tiempo de subida de un vídeo a internet'],
    para: 'Tamaños de archivos (KB, MB, GB, TB), lo que tardan en bajar según la conexión y cuántas fotos o vídeos caben.',
    ajusta: { tamano: 'cuánto ocupa', en: '«MB», «GB» o «TB»', megas: 'velocidad de internet, en megas' },
    invento: {
      nombre: 'Megas y gigas', icono: '💾', resumen: 'Lo que tarda en bajar y lo que cabe',
      datos: { tamano: 10, en: 'GB', megas: 300 },
      calculos: {
        mb: "max(0, tamano) * (en == 'TB' ? 1000000 : en == 'GB' ? 1000 : 1)", seg: 'megas > 0 ? mb * 8 / megas : 0',
        tarda: "megas <= 0 ? 'Sin red' : seg < 1 ? 'Ya' : seg < 60 ? redondea(seg) + ' s' : seg < 3600 ? redondea(seg / 60) + ' min' : seg < 172800 ? num(seg / 3600, 1) + ' h' : num(seg / 86400, 1) + ' días'",
      },
      cuerpo: { forma: 'texto', texto: '{tarda}' },
      pantalla: [
        fila(num('tamano', 'Cuánto ocupa'), num('megas', 'Megas de internet')),
        { tipo: 'opciones', dato: 'en', opciones: ['MB', 'GB', 'TB'] },
        fila(cifra('En megas', "num(mb) + ' MB'"), cifra('En gigas', "(mb < 100 ? num(mb / 1000, 4) : num(mb / 1000)) + ' GB'")),
        { tipo: 'lista', de: "[['📷 Fotos del móvil', 3], ['🎵 Canciones', 5], ['🎬 Horas de vídeo en HD', 3000], ['📺 Horas de vídeo en 4K', 7000]]", texto: '{fila[0]}', derecha: '{num(suelo(mb / fila[1]))}' },
        { tipo: 'texto', estilo: 'nota', texto: 'Es lo más rápido que puede ir: por wifi suele tardar bastante más.' },
      ],
      como_se_usa: 'Dime cuánto ocupa y qué internet tienes.',
    },
    pruebas: [
      // 50 GB = 50.000 MB · 8 / 300 = 1.333 s = 22 min; fotos: 50.000 / 3 = 16.666
      { con: { tamano: 50, en: 'GB', megas: 300 }, lee: ['22 min', '50.000 MB', '16.666', 'HD · 16'], pasos: [{ pon: 'Megas de internet', valor: 0 }, { lee: ['Sin red', { no: '—' }] }, { pon: 'Megas de internet', valor: 10 }, { lee: ['11,1 h'] }, { pon: '', valor: 'MB' }, { lee: ['40 s', '0,05 GB|0,0500 GB'] }] },
    ],
  },
  {
    id: 'edad_exacta',
    pide: ['Cuántos años tengo exactamente', 'Mi edad en años, meses y días', 'Nací el 3 de mayo de 1985, ¿cuántos días he vivido?', 'Cuánto falta para mi cumpleaños', 'Qué día de la semana nací', 'Qué edad tendrá mi hijo en septiembre', 'Calcula la edad de una persona por su fecha de nacimiento'],
    para: 'La edad exacta de alguien por su fecha de nacimiento, hoy o en otra fecha, con los días vividos y el próximo cumpleaños. Para otras fechas, entre_fechas.',
    ajusta: { nacio: 'fecha de nacimiento, AAAA-MM-DD', cuando: 'si pregunta la edad en otra fecha, esa fecha' },
    invento: {
      nombre: 'Edad exacta', icono: '🎂', resumen: 'Tu edad al día, y lo que falta para el cumpleaños',
      datos: { nacio: '', cuando: '' },
      calculos: {
        dia: "cuando == '' ? hoy() : cuando", vale: "nacio != '' y nacio <= dia", m0: 'vale ? 12 * (ano(dia) - ano(nacio)) + mes(dia) - mes(nacio) : 0', m: 'vale y suma_meses(nacio, m0) > dia ? m0 - 1 : m0',
        anos: 'suelo(m / 12)', meses: 'resto(m, 12)', dias: 'vale ? dias_entre(suma_meses(nacio, m), dia) : 0',
        cumple: 'vale ? suma_meses(nacio, 12 * (anos + 1)) : 0', faltan: 'vale ? dias_entre(dia, cumple) : 0', es_hoy: 'vale y anos > 0 y meses == 0 y dias == 0',
      },
      cuerpo: { forma: 'texto', texto: "{vale ? anos : '¿?'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{nacio == '' ? 'Pon la fecha de nacimiento' : no vale ? 'Todavía no había nacido' : anos + (anos == 1 ? ' año, ' : ' años, ') + meses + (meses == 1 ? ' mes y ' : ' meses y ') + dias + (dias == 1 ? ' día' : ' días')}", tono: "vale ? 'luz' : 'normal'" },
        { tipo: 'campo', dato: 'nacio', formato: 'fecha', etiqueta: 'Nació el' },
        { ...fila(cifra('Días de vida', 'num(dias_entre(nacio, dia))'), cifra('Próximo cumpleaños', "es_hoy ? '¡Es ese día!' : 'en ' + faltan + (faltan == 1 ? ' día' : ' días')", { detalle: '{dia_semana(cumple)}' })), si: 'vale' },
        { tipo: 'texto', texto: 'Nació un {dia_semana(nacio)}.', si: 'vale' },
        { tipo: 'campo', dato: 'cuando', formato: 'fecha', etiqueta: 'La edad en otra fecha (vacío: hoy)' },
      ],
      como_se_usa: 'Dime la fecha de nacimiento.',
    },
    pruebas: [
      // 29 feb 2000 → 1 mar 2026: 26 años y 1 día (28 feb cumple 26); 9.497 días
      { con: { nacio: '2000-02-29', cuando: '2026-03-01' }, lee: ['26 años, 0 meses y 1 día', '9497', 'un martes'], pasos: [{ pon: 'Nació el', valor: '1985-05-03' }, { lee: ['40 años, 9 meses y 26 días', 'en 63 días', 'un viernes'] }, { pon: 'Nació el', valor: '1986-03-01' }, { lee: ['40 años, 0 meses y 0 días', '¡Es ese día!'] }, { pon: 'Nació el', valor: '2027-01-01' }, { lee: ['Todavía no había nacido'] }] },
      { con: {}, lee: ['Pon la fecha de nacimiento'], pasos: [{ pon: 'Nació el', valor: '2010-01-01' }, { lee: ['Nació un viernes'] }] },
    ],
  },
  {
    id: 'plazo_dias_habiles',
    pide: ['Diez días hábiles a partir de hoy, qué día es', 'Hasta cuándo tengo para recurrir la multa', 'Contar días hábiles sin festivos ni fines de semana', 'Me han dado un plazo de 20 días hábiles', 'Cuándo se acaba el plazo de la notificación', 'Fecha límite en días laborables'],
    para: 'El último día de un plazo contado en días hábiles, saltando sábados, domingos y festivos. Para días naturales entre fechas, entre_fechas.',
    ajusta: { desde: 'el día que se recibió, AAAA-MM-DD', dias: 'cuántos días hábiles', festivos: 'otros festivos locales: [{"dia":"2026-05-15"}]' },
    invento: {
      nombre: 'Plazo en días hábiles', icono: '📬', resumen: 'El último día de un plazo, sin contar festivos',
      datos: { desde: '$hoy', dias: 10, nacionales: true, festivos: [] },
      calculos: {
        fijos: "['01-01', '01-06', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25']", santos: "['2026-04-03', '2027-03-26', '2028-04-14', '2029-03-30', '2030-04-19']",
        dia_uno: "desde == '' ? hoy() : desde", quedan_dias: 'limita(redondea(dias), 1, 250)',
        habiles: "filtra(mapa(rango(1, quedan_dias * 2 + 20), suma_dias(dia_uno, fila)), no contiene(['sábado', 'domingo'], dia_semana(fila)) y no contiene(festivos.dia, fila) y (no nacionales o no (contiene(fijos, trozo(fila, 5)) o contiene(santos, fila))))",
        fin: 'habiles[quedan_dias - 1]', faltan: 'dias_entre(hoy(), fin)',
      },
      acciones: { avisarme: [{ si: 'faltan > 1', haz: [{ avisa: 'Mañana se acaba el plazo', minutos: 'max(1, (faltan - 1) * 1440)' }, { di: 'Te aviso el día antes' }] }] },
      cuerpo: { forma: 'texto', texto: '{dia_mes(fin)}/{mes(fin)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: 'Hasta el {fecha(fin)}', tono: "faltan < 0 ? 'suave' : faltan <= 3 ? 'coral' : 'luz'" },
        { tipo: 'texto', texto: "{faltan < 0 ? 'Ese plazo ya ha pasado.' : faltan == 0 ? 'Se acaba hoy.' : faltan == 1 ? 'Se acaba mañana.' : 'Quedan ' + faltan + ' días en total.'} Empieza a contar el {fecha(habiles[0])}." },
        { tipo: 'campo', dato: 'desde', formato: 'fecha', etiqueta: 'Lo recibiste el' },
        { tipo: 'contador', dato: 'dias', etiqueta: 'Días hábiles', min: 1, max: 250 },
        { tipo: 'boton', texto: 'Avisarme el día antes', haz: 'avisarme', activo: 'faltan > 1 y faltan <= 30' },
        { tipo: 'grupo', titulo: 'Festivos', piezas: [
          { tipo: 'interruptor', dato: 'nacionales', etiqueta: 'Saltar los nacionales' },
          { tipo: 'formulario', campos: [{ id: 'dia', etiqueta: 'Festivo de tu comunidad o ciudad', tipo: 'fecha' }], boton: 'Añadir', en: 'festivos' },
          { tipo: 'lista', de: 'ordena(festivos, dia)', texto: '{fecha(dia)}', quitar: true, si: 'cuenta(festivos) > 0' },
          { tipo: 'texto', estilo: 'nota', texto: 'Es orientativo: mira siempre lo que dice el escrito.' },
        ] },
      ],
      como_se_usa: 'Dime cuándo lo recibiste y cuántos días te dan.',
    },
    pruebas: [
      // jue 30 abr 2026 + 10: se salta el 1 de mayo y dos fines de semana → vie 15 may; con el 15 festivo → lun 18
      { con: { desde: '2026-04-30', dias: 10 }, lee: ['texto 15/5', 'Empieza a contar el lun 4 may|Empieza a contar el 4 may'], pasos: [{ envia: 'Añadir', valores: { dia: '2026-05-15' } }, { lee: ['texto 18/5'] }, { pon: 'Saltar los nacionales' }, { lee: ['texto 14/5'] }, { pon: 'Días hábiles', valor: 1 }, { lee: ['texto 1/5'] }] },
      // Semana Santa de 2026: jue 2 abr + 1 → lun 6
      { con: { desde: '2026-04-02', dias: 1 }, lee: ['texto 6/4'], pasos: [{ pon: 'Lo recibiste el', valor: '2026-12-04' }, { lee: ['texto 7/12'] }, { pon: 'Días hábiles', valor: 2 }, { lee: ['texto 9/12'] }] },
    ],
  },
  {
    id: 'sumar_horas',
    pide: ['Suma estas horas y minutos', 'Cuánto es 2 horas 45 más 3 horas 30', 'Sumar tiempos', 'Total de horas trabajadas esta semana sumándolas a mano', 'Pasar horas y minutos a decimal', 'Réstale 50 minutos a 4 horas', 'Cuánto duran todos los vídeos juntos'],
    para: 'Sumar y restar duraciones en horas y minutos, y verlas en decimal. Para fichar la entrada y la salida, fichaje_jornada.',
    ajusta: { tiempos: 'los que ya haya dicho: [{"horas":2,"minutos":45,"resta":false}]' },
    invento: {
      nombre: 'Sumar horas', icono: '⏱️', resumen: 'Suma y resta horas y minutos',
      datos: { tiempos: [] },
      calculos: { total: 'suma(tiempos, (resta ? -1 : 1) * (horas * 60 + minutos))', abs_total: 'abs(total)' },
      acciones: { borrar_todo: [{ vacia: 'tiempos' }] },
      cuerpo: { forma: 'texto', texto: "{(total < 0 ? '-' : '') + suelo(abs_total / 60) + ':' + (resto(redondea(abs_total), 60) < 10 ? '0' : '') + resto(redondea(abs_total), 60)}" },
      pantalla: [
        { tipo: 'texto', texto: "{vacio(tiempos) ? 'Apunta el primer tiempo' : 'Son ' + num(total / 60) + ' horas en decimal, o ' + num(total) + ' minutos.'}" },
        { tipo: 'formulario', campos: [{ id: 'horas', etiqueta: 'Horas', tipo: 'numero', inicial: '0' }, { id: 'minutos', etiqueta: 'Minutos', tipo: 'numero', inicial: '0' }, { id: 'resta', etiqueta: 'Restar en vez de sumar', tipo: 'interruptor' }], boton: 'Apuntar', en: 'tiempos' },
        { tipo: 'lista', de: 'tiempos', texto: "{resta ? '− ' : '+ '}{num(horas)} h {num(minutos)} min", tono: "resta ? 'coral' : 'normal'", quitar: true, si: 'cuenta(tiempos) > 0' },
        { tipo: 'boton', texto: 'Borrar todo', haz: 'borrar_todo', estilo: 'suave', si: 'cuenta(tiempos) > 1' },
      ],
      como_se_usa: 'Dime «suma dos horas y cuarenta y cinco».',
    },
    pruebas: [
      { con: { tiempos: [{ horas: 2, minutos: 45, resta: false }, { horas: 3, minutos: 30, resta: false }] }, lee: ['texto 6:15', '6,25 horas', '375 minutos'], pasos: [{ envia: 'Apuntar', valores: { horas: 0, minutos: 70, resta: true } }, { lee: ['texto 5:05'] }, { envia: 'Apuntar', valores: { horas: 6, minutos: 0, resta: true } }, { lee: ['texto -0:55'] }, { pulsa: 'Borrar todo' }, { lee: ['texto 0:00', 'Apunta el primer tiempo'] }] },
    ],
  },
  {
    id: 'consumo_coche',
    pide: ['Cuánto consume mi coche a los cien', 'He hecho 620 kilómetros con 38 litros', 'Calcular los litros a los 100', 'Cuánto me cuesta cada kilómetro en coche', 'Consumo medio de gasolina', 'Cuánto gasta mi coche eléctrico cada cien kilómetros', 'Hasta dónde llego con el depósito lleno'],
    para: 'El consumo medio a los 100 kilómetros a partir de lo recorrido y lo repostado, con su coste y la autonomía. Para el gasto de un viaje, gasolina_viaje.',
    ajusta: { km: 'kilómetros hechos', litros: 'litros gastados (o kWh si es eléctrico)', precio: 'euros por litro (o por kWh)', deposito: 'litros que caben (o kWh de batería)', electrico: 'true si es eléctrico' },
    invento: {
      nombre: 'Consumo del coche', icono: '⛽', resumen: 'Lo que gasta tu coche cada cien kilómetros',
      datos: { km: 500, litros: 30, precio: 1.5, deposito: 50, electrico: false },
      calculos: { cien: 'km > 0 ? litros / km * 100 : 0', u: "electrico ? 'kWh' : 'L'" },
      cuerpo: { forma: 'texto', texto: '{num(cien, 1)} {u}' },
      pantalla: [
        { tipo: 'texto', texto: "cada 100 km. {cien <= 0 ? '' : electrico ? (cien < 15 ? 'Muy eficiente.' : cien < 20 ? 'Lo normal.' : 'Gasta bastante.') : cien < 5 ? 'Gasta muy poco.' : cien < 7.5 ? 'Lo normal.' : 'Gasta bastante.'}", tono: 'suave' },
        fila(num('km', 'Kilómetros hechos'), num('litros', 'Litros (o kWh)')),
        fila(num('precio', 'Euros por litro o kWh'), num('deposito', 'Depósito o batería')),
        fila(cifra('Cada 100 km', 'euros(cien * precio, 2)', { tono: 'luz' }), cifra('Lleno, llegas a', "(cien > 0 ? num(redondea(deposito / cien * 100)) : 0) + ' km'"), cifra('Llenarlo', 'euros(deposito * precio, 0)')),
        { tipo: 'interruptor', dato: 'electrico', etiqueta: 'Es eléctrico' },
      ],
      como_se_usa: 'Llena el depósito, y la próxima vez dime los kilómetros y los litros.',
    },
    pruebas: [
      // 38 / 620 · 100 = 6,129; · 1,6 = 9,81 €; 45 / 6,129 · 100 = 734 km; 72 €
      { con: { km: 620, litros: 38, precio: 1.6, deposito: 45 }, lee: ['6,1 L', '9,81 €', '734 km', '72 €', 'Lo normal'], pasos: [{ pon: 'Es eléctrico' }, { pon: 'Litros (o kWh)', valor: 80 }, { lee: ['12,9 kWh', 'Muy eficiente'] }, { pon: 'Kilómetros hechos', valor: 0 }, { lee: ['0,0 kWh', { no: '—' }] }] },
    ],
  },
  {
    id: 'pintura_pared',
    pide: ['Cuánta pintura necesito para el salón', 'Voy a pintar una habitación de 4 por 3', 'Litros de pintura para una pared', 'Cuántos botes de pintura compro', 'Quiero pintar el piso, calcula los metros', 'Pintar el dormitorio con dos manos, cuánto gasto'],
    para: 'Los litros y botes de pintura para paredes y techo de una habitación. Para baldosas, azulejos o suelo, azulejos_suelo.',
    ajusta: { largo_h: 'metros de largo de la habitación', ancho_h: 'metros de ancho', alto: 'metros de alto', puertas: 'cuántas puertas', ventanas: 'cuántas ventanas', manos: 'cuántas manos', techo_si: 'true si también el techo' },
    invento: {
      nombre: 'Pintura para paredes', icono: '🎨', resumen: 'Los litros que necesitas para una habitación',
      datos: { largo_h: 4, ancho_h: 3, alto: 2.5, puertas: 1, ventanas: 1, manos: 2, techo_si: false, cunde: 10 },
      calculos: { metros: 'max(0, 2 * (largo_h + ancho_h) * alto - puertas * 1.6 - ventanas * 1.5 + (techo_si ? largo_h * ancho_h : 0))', litros: 'cunde > 0 ? metros * manos / cunde : 0' },
      cuerpo: { forma: 'texto', texto: '{num(litros, 1)} L' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{litros <= 0 ? 'Pon las medidas' : 'Compra ' + techo(litros / 4) + (techo(litros / 4) == 1 ? ' bote de 4 litros' : ' botes de 4 litros')}", tono: 'luz' },
        fila(num('largo_h', 'Largo (m)'), num('ancho_h', 'Ancho (m)'), num('alto', 'Alto (m)')),
        { tipo: 'texto', texto: 'Son {num(metros, 1)} m² que pintar, quitando puertas y ventanas.' },
        { tipo: 'contador', dato: 'manos', etiqueta: 'Manos', min: 1, max: 5 },
        { tipo: 'interruptor', dato: 'techo_si', etiqueta: 'Pintar también el techo' },
        fila({ tipo: 'contador', dato: 'puertas', etiqueta: 'Puertas', min: 0, max: 20 }, { tipo: 'contador', dato: 'ventanas', etiqueta: 'Ventanas', min: 0, max: 20 }),
        num('cunde', 'Metros que cubre un litro (lo pone el bote)'),
      ],
      como_se_usa: 'Dime las medidas de la habitación y cuántas manos vas a dar.',
    },
    pruebas: [
      // 2·7·2,5 = 35 − 1,6 − 1,5 = 31,9 m²; dos manos a 10 m²/L = 6,38 L; con techo, 43,9 → 8,78
      { con: { largo_h: 4, ancho_h: 3, alto: 2.5, manos: 2 }, lee: ['6,4 L', '31,9 m²', '2 botes'], pasos: [{ pon: 'Pintar también el techo' }, { lee: ['8,8 L', '3 botes'] }, { pon: 'Alto (m)', valor: 0 }, { lee: ['8,9 m²'] }, { pon: 'Metros que cubre un litro (lo pone el bote)', valor: 0 }, { lee: ['0,0 L', 'Pon las medidas'] }] },
    ],
  },
  {
    id: 'azulejos_suelo',
    pide: ['Cuántos azulejos necesito para el baño', 'Baldosas para un suelo de 5 por 4', 'Cuántas cajas de tarima compro', 'Alicatar una pared de tres metros', 'Calcula las losetas de 30 por 60', 'Poner parquet en el pasillo, cuántas lamas'],
    para: 'Cuántas piezas y cajas hacen falta para cubrir un suelo o una pared con azulejos, baldosas o tarima, con el desperdicio de los cortes. Para pintar, pintura_pared.',
    ajusta: { largo_s: 'metros de largo', ancho_s: 'metros de ancho (o de alto)', pieza_a: 'centímetros de un lado de la pieza', pieza_b: 'centímetros del otro lado', caja: 'piezas por caja', sobra: '% de más para cortes' },
    invento: {
      nombre: 'Azulejos y suelos', icono: '🧱', resumen: 'Las piezas y cajas que tienes que comprar',
      datos: { largo_s: 3, ancho_s: 2.5, pieza_a: 30, pieza_b: 60, caja: 6, sobra: 10 },
      calculos: { metros: 'max(0, largo_s * ancho_s)', pieza: 'pieza_a * pieza_b / 10000', piezas: 'pieza > 0 ? techo(metros * (1 + sobra / 100) / pieza) : 0', cajas: 'caja > 0 ? techo(piezas / caja) : 0' },
      cuerpo: { forma: 'texto', texto: '{num(piezas)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{piezas == 0 ? 'Pon las medidas' : 'piezas' + (cajas > 0 ? ', en ' + num(cajas) + (cajas == 1 ? ' caja' : ' cajas') : '')}", tono: 'luz' },
        fila(num('largo_s', 'Largo (m)'), num('ancho_s', 'Ancho o alto (m)')),
        fila(num('pieza_a', 'Pieza: un lado (cm)'), num('pieza_b', 'El otro (cm)')),
        fila(num('caja', 'Piezas por caja'), num('sobra', 'De más, para cortes (%)')),
        { tipo: 'texto', estilo: 'nota', texto: 'Cubres {num(metros)} m². Con un 10 % de más suele bastar; en diagonal, un 15 %.' },
      ],
      como_se_usa: 'Dime lo que mide el suelo o la pared y lo que mide cada pieza.',
    },
    pruebas: [
      // 7,5 m² · 1,1 = 8,25 / 0,18 = 45,8 → 46 piezas → 8 cajas de 6
      { con: { largo_s: 3, ancho_s: 2.5, pieza_a: 30, pieza_b: 60, caja: 6 }, lee: ['texto 46', 'en 8 cajas', '7,5 m²'], pasos: [{ pon: 'De más, para cortes (%)', valor: 0 }, { lee: ['texto 42', 'en 7 cajas'] }, { pon: 'Piezas por caja', valor: 0 }, { lee: [{ no: 'cajas' }] }, { pon: 'El otro (cm)', valor: 0 }, { lee: ['Pon las medidas'] }] },
    ],
  },
  {
    id: 'gasto_electrodomestico',
    pide: ['Cuánto gasta de luz el aire acondicionado', 'Lo que cuesta tener la tele encendida', 'Cuánta electricidad consume un radiador de 1500 vatios', 'Cuánto me sube la factura el horno', 'Coste de un aparato al mes', 'Qué gasta más, el calefactor o la secadora', 'Es caro dejar el ordenador puesto todo el día'],
    para: 'Lo que cuesta en la factura de la luz un aparato según sus vatios y las horas que está encendido.',
    ajusta: { que: 'qué aparato es', vatios: 'potencia en vatios', horas: 'horas encendido al día', precio: 'euros por kWh' },
    invento: {
      nombre: 'Lo que gasta un aparato', icono: '🔌', resumen: 'Lo que te cuesta de luz al mes y al año',
      datos: {
        que: 'Radiador', vatios: 1500, horas: 4, precio: 0.15,
        tipicos: [{ nombre: 'Radiador', w: 1500, h: 4 }, { nombre: 'Aire frío', w: 1000, h: 6 }, { nombre: 'Tele', w: 100, h: 4 }, { nombre: 'Horno', w: 2000, h: 0.5 }, { nombre: 'Nevera', w: 40, h: 24 }, { nombre: 'Ordenador', w: 150, h: 6 }],
      },
      calculos: { al_dia: 'max(0, vatios * horas / 1000 * precio)', al_mes: 'al_dia * 365 / 12' },
      cuerpo: { forma: 'texto', texto: '{euros(al_mes, al_mes < 10 ? 2 : 0)}' },
      pantalla: [
        { tipo: 'texto', texto: "{que == '' ? 'Eso' : que}, al mes. Son {euros(al_dia, 2)} al día y {euros(al_dia * 365, 0)} al año." },
        { tipo: 'deslizador', dato: 'horas', etiqueta: 'Encendido al día', min: 0, max: 24, paso: 0.5, valor: '{num(horas)} h' },
        fila(num('vatios', 'Vatios'), num('precio', 'Euros por kWh')),
        { tipo: 'rejilla', de: 'tipicos', columnas: 3, texto: '{nombre}', tono: "nombre == que ? 'luz' : 'normal'", toca: [{ pon: 'que', valor: 'nombre' }, { pon: 'vatios', valor: 'w' }, { pon: 'horas', valor: 'h' }] },
        { tipo: 'campo', dato: 'que', etiqueta: 'Qué aparato es', pista: 'Secadora' },
        { tipo: 'texto', estilo: 'nota', texto: 'Los vatios vienen en la etiqueta. El precio, en tu factura.' },
      ],
      como_se_usa: 'Elige un aparato o dime los vatios y las horas.',
    },
    pruebas: [
      // 2,2 kW · 5 h · 0,2 € = 2,2 € al día; 803 al año; 66,92 al mes
      { con: { que: 'Secadora', vatios: 2200, horas: 5, precio: 0.2 }, lee: ['Secadora', '2,20 €', '803 €', 'texto 67 €'], pasos: [{ casilla: 4 }, { lee: ['Nevera, al mes', '0,19 € al día', '70 € al año', 'texto 5,84 €'] }, { pon: 'Encendido al día', valor: 0 }, { lee: ['texto 0,00 €'] }] },
    ],
  },
  {
    id: 'tallas_calzado',
    pide: ['Qué número de zapato es un 9 americano', 'Tallas de calzado', 'Uso un 42, ¿cuál es en Inglaterra?', 'Equivalencia de números de zapatillas', 'Mi pie mide 26 centímetros, qué número gasto', 'Pedir unas deportivas de Estados Unidos y no equivocarme de pie'],
    para: 'Pasar el número de zapato entre España, Reino Unido, Estados Unidos y centímetros de pie, para adultos. Para ropa, tallas_ropa.',
    ajusta: { numero_pie: 'el número que dice', sistema: 'de dónde es: «España», «R. Unido», «EE. UU. él», «EE. UU. ella» o «Centímetros»' },
    invento: {
      nombre: 'Tallas de calzado', icono: '👟', resumen: 'Tu número en España, Reino Unido y Estados Unidos',
      datos: {
        numero_pie: 40, sistema: 'España',
        tabla_pie: [[35, 2.5, 3.5, 5, 22], [36, 3.5, 4.5, 6, 22.5], [37, 4, 5, 6.5, 23.5], [38, 5, 6, 7.5, 24], [39, 6, 7, 8.5, 24.5], [40, 6.5, 7.5, 9, 25], [41, 7.5, 8.5, 10, 26], [42, 8, 9, 10.5, 26.5], [43, 9, 10, 11.5, 27.5], [44, 9.5, 10.5, 12, 28], [45, 10.5, 11.5, 13, 29], [46, 11, 12, 13.5, 29.5], [47, 12, 13, 14.5, 30.5]].map(([es, uk, el, ella, cm]) => ({ es, uk, el, ella, cm })),
      },
      calculos: {
        col: "max(0, posicion(['España', 'R. Unido', 'EE. UU. él', 'EE. UU. ella', 'Centímetros'], fila == sistema))", valores: '[tabla_pie.es, tabla_pie.uk, tabla_pie.el, tabla_pie.ella, tabla_pie.cm][col]',
        cual: 'posicion(valores, abs(fila - numero_pie) == min(mapa(valores, abs(fila - numero_pie))))', es_mio: 'tabla_pie[cual]', hay: 'numero_pie >= min(valores) - 1 y numero_pie <= max(valores) + 1',
      },
      cuerpo: { forma: 'texto', texto: "{no hay ? '¿?' : col == 0 ? 'UK ' + num(es_mio.uk) : es_mio.es}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{hay ? (col == 0 ? 'en el Reino Unido' : 'es tu número en España') : 'Ese número no está en la tabla de adultos'}", tono: "hay ? 'luz' : 'coral'" },
        num('numero_pie', 'Tu número'),
        { tipo: 'opciones', dato: 'sistema', etiqueta: 'Es de', opciones: ['España', 'R. Unido', 'EE. UU. él', 'EE. UU. ella', 'Centímetros'] },
        { ...fila(cifra('EE. UU. hombre', 'es_mio.el'), cifra('EE. UU. mujer', 'es_mio.ella'), cifra('Pie, en cm', 'es_mio.cm')), si: 'hay' },
        { tipo: 'tabla', de: 'tabla_pie', columnas: [{ titulo: 'España', texto: '{es}' }, { titulo: 'R. Unido', texto: '{num(uk)}' }, { titulo: 'Él', texto: '{num(el)}' }, { titulo: 'Ella', texto: '{num(ella)}' }, { titulo: 'cm', texto: '{num(cm)}' }], toca: [{ pon: 'sistema', valor: "'España'" }, { pon: 'numero_pie', valor: 'es' }] },
        { tipo: 'texto', estilo: 'nota', texto: 'Él y ella son tallas de Estados Unidos. Cada marca puede variar media talla.' },
      ],
      como_se_usa: 'Dime tu número y de dónde es.',
    },
    pruebas: [
      { con: { numero_pie: 9, sistema: 'EE. UU. él' }, lee: ['texto 42', 'es tu número en España', 'Pie, en cm: 26,5'], pasos: [{ pon: 'Es de', valor: 'España' }, { lee: ['no está en la tabla'] }, { pon: 'Tu número', valor: 38 }, { lee: ['texto UK 5', 'mujer: 7,5'] }, { pon: 'Es de', valor: 'Centímetros' }, { pon: 'Tu número', valor: 26 }, { lee: ['texto 41'] }, { pon: 'Tu número', valor: '' }, { lee: ['no está en la tabla'] }] },
    ],
  },
  {
    id: 'tallas_ropa',
    pide: ['Qué talla de ropa es una 40 española en Estados Unidos', 'Equivalencia de tallas de ropa', 'Una M de hombre, ¿qué número es?', 'Tallas de camisa europeas y americanas', 'Qué talla uso si mido 96 de pecho', 'Comprar un vestido inglés sin equivocarme de talla'],
    para: 'Pasar tallas de ropa de mujer y de hombre entre letras, España, Reino Unido, Estados Unidos e Italia, o sacarla por el contorno de pecho. Para zapatos, tallas_calzado.',
    ajusta: { quien: '«Mujer» o «Hombre»', letra: '«XS», «S», «M», «L», «XL» o «XXL»' },
    invento: {
      nombre: 'Tallas de ropa', icono: '👕', resumen: 'Tu talla en cada país, y por tu contorno de pecho',
      datos: {
        quien: 'Mujer', letra: 'M', mide: 0,
        tallas: [['Mujer', 'XS', 34, 6, 2, 38, 82], ['Mujer', 'S', 36, 8, 4, 40, 86], ['Mujer', 'M', 38, 10, 6, 42, 90], ['Mujer', 'L', 40, 12, 8, 44, 96], ['Mujer', 'XL', 42, 14, 10, 46, 102], ['Mujer', 'XXL', 44, 16, 12, 48, 108], ['Hombre', 'XS', 44, 34, 34, 44, 88], ['Hombre', 'S', 46, 36, 36, 46, 92], ['Hombre', 'M', 48, 38, 38, 48, 96], ['Hombre', 'L', 50, 40, 40, 50, 100], ['Hombre', 'XL', 52, 42, 42, 52, 104], ['Hombre', 'XXL', 54, 44, 44, 54, 108]].map(([de, talla, es, uk, us, it, pecho]) => ({ de, talla, es, uk, us, it, pecho })),
      },
      calculos: { suyas: 'filtra(tallas, de == quien)', mia: 'busca(suyas, talla == letra)', no_hay: 'vacio(mia)' },
      acciones: { por_el_pecho: [{ si: 'mide > 0', haz: [{ pon: 'letra', valor: "vacio(busca(suyas, pecho >= mide)) ? 'XXL' : busca(suyas, pecho >= mide).talla" }] }] },
      cuerpo: { forma: 'texto', texto: '{letra}' },
      pantalla: [
        { tipo: 'opciones', dato: 'quien', opciones: ['Mujer', 'Hombre'], al_cambiar: 'por_el_pecho' },
        { tipo: 'opciones', dato: 'letra', opciones: 'suyas.talla' },
        { ...fila(cifra('España', 'mia.es', { tono: 'luz' }), cifra('R. Unido', 'mia.uk'), cifra('EE. UU.', 'mia.us')), si: 'no no_hay' },
        num('mide', 'O pon tu contorno de pecho, en cm', { al_cambiar: 'por_el_pecho' }),
        { tipo: 'texto', texto: 'En Italia, la {mia.it}. Llega a unos {mia.pecho} cm de pecho.', si: 'no no_hay' },
        { tipo: 'tabla', de: 'suyas', columnas: [{ titulo: 'Talla', texto: '{talla}' }, { titulo: 'España', texto: '{es}' }, { titulo: 'R. U.', texto: '{uk}' }, { titulo: 'EE. UU.', texto: '{us}' }, { titulo: 'Pecho', texto: '{pecho}' }], toca: [{ pon: 'letra', valor: 'talla' }] },
        { tipo: 'texto', estilo: 'nota', texto: '{quien == \'Hombre\' ? \'En hombre, los números son de chaqueta. \' : \'\'}Cada marca talla a su manera: mira su guía si puedes.' },
      ],
      como_se_usa: 'Elige tu talla, o dime cuánto mides de pecho.',
    },
    pruebas: [
      { con: { quien: 'Mujer', letra: 'L' }, lee: ['texto L', 'España: 40', 'R. Unido: 12', 'EE. UU.: 8', 'En Italia, la 44'], pasos: [{ pon: '', valor: 'Hombre' }, { lee: ['España: 50', 'chaqueta'] }, { pon: 'O pon tu contorno de pecho, en cm', valor: 95 }, { lee: ['texto M', 'España: 48'] }, { pon: 'O pon tu contorno de pecho, en cm', valor: 130 }, { lee: ['texto XXL'] }] },
    ],
  },
  {
    id: 'mezcla_proporciones',
    pide: ['Mezcla uno a tres', 'Cuánto disolvente pongo si es una parte por cinco', 'Diluir un producto de limpieza', 'Proporciones para el mortero', 'Quiero cinco litros de mezcla con dos partes de agua y una de vinagre', 'Tengo 2 litros de pintura y se rebaja uno a diez, cuánta agua', 'Gasolina y aceite para la moto en su proporción'],
    para: 'Repartir una mezcla por partes: cuánto de cada cosa para un total, o a partir de lo que ya se tiene de una. Para recetas de cocina, escalar_receta.',
    ajusta: { partes_de: 'las cosas y sus partes: [{"nombre":"Agua","partes":3}]', cuanto: 'cantidad que se quiere o se tiene', de_que: '«Total» o el nombre de la cosa de la que se tiene esa cantidad', unidad: 'litros, kilos, vasos…' },
    invento: {
      nombre: 'Mezcla por partes', icono: '🧪', resumen: 'Cuánto poner de cada cosa',
      datos: { partes_de: [{ nombre: 'Producto', partes: 1 }, { nombre: 'Agua', partes: 4 }], cuanto: 5, de_que: 'Total', unidad: 'litros' },
      calculos: {
        todas_partes: 'suma(partes_de, max(0, partes))', base: 'busca(partes_de, nombre == de_que)', sobre: 'vacio(base) ? todas_partes : max(0, base.partes)', una: 'sobre > 0 ? cuanto / sobre : 0',
      },
      cuerpo: { forma: 'montones', de: 'partes_de', valor: 'partes * una', etiqueta: '{nombre}', texto: '{num(redondea(max(0, partes) * una, 3))}' },
      pantalla: [
        { tipo: 'texto', texto: "{vacio(partes_de) ? 'Añade lo que se mezcla' : 'En total, ' + num(todas_partes * una) + ' ' + unidad + '.'}" },
        fila(num('cuanto', 'Cantidad'), { tipo: 'campo', dato: 'unidad', etiqueta: 'En' }),
        { tipo: 'opciones', dato: 'de_que', etiqueta: 'Esa cantidad es de', opciones: "une('Total', partes_de.nombre)" },
        { tipo: 'repite', de: 'partes_de', piezas: [{ tipo: 'contador', dato: 'fila.partes', etiqueta: 'Partes de {minusculas(nombre)}', min: 0, max: 1000 }] },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra cosa' }, { id: 'partes', etiqueta: 'Partes', tipo: 'numero', inicial: '1' }], boton: 'Añadir', en: 'partes_de' },
        { tipo: 'lista', de: 'partes_de', texto: '{nombre}', quitar: true, si: 'cuenta(partes_de) > 1' },
      ],
      como_se_usa: 'Dime las partes de cada cosa y cuánto quieres hacer.',
    },
    pruebas: [
      { con: { partes_de: [{ nombre: 'Agua', partes: 2 }, { nombre: 'Vinagre', partes: 1 }], cuanto: 6 }, lee: ['Agua 4, Vinagre 2', 'En total, 6 litros'], pasos: [{ pon: 'Esa cantidad es de', valor: 'Vinagre' }, { lee: ['Agua 12, Vinagre 6', 'En total, 18 litros'] }, { pon: 'Partes de vinagre', valor: 0 }, { lee: ['Agua 0, Vinagre 0', { no: '—' }] }, { quita: 'Vinagre' }, { lee: ['Agua 6'] }] },
      // gasolina y aceite al 2 %: 50 a 1, con 5 litros de gasolina, 0,1 de aceite
      { con: { partes_de: [{ nombre: 'Gasolina', partes: 50 }, { nombre: 'Aceite', partes: 1 }], cuanto: 5, de_que: 'Gasolina' }, lee: ['Gasolina 5, Aceite 0,1', '5,1 litros'], pasos: [{ envia: 'Añadir', valores: { nombre: 'Aditivo', partes: 2 } }, { lee: ['Aditivo 0,2'] }] },
    ],
  },
  {
    id: 'escala_planos',
    pide: ['En un plano a escala 1:50, cuánto mide de verdad', 'Cinco centímetros del mapa cuántos kilómetros son', 'Calculadora de escalas', 'Dibujar mi habitación a escala uno cien', 'Maqueta de un coche a escala 1:43', 'Pasar medidas reales al dibujo'],
    para: 'Pasar centímetros de un plano, mapa o maqueta a la medida real, o al revés.',
    ajusta: { escala: 'el número grande: 50 si es 1:50', sentido: '«Del plano» (del dibujo a la realidad) o «Al plano» (de la realidad al dibujo)', medida: 'centímetros si es del plano; metros si es de la realidad' },
    invento: {
      nombre: 'Escala de planos', icono: '📐', resumen: 'Del dibujo a la medida real, y al revés',
      datos: { escala: 100, sentido: 'Del plano', medida: 5 },
      calculos: { baja: "sentido == 'Del plano'", metros: 'medida * escala / 100', en_plano: 'escala > 0 ? medida * 100 / escala : 0' },
      cuerpo: { forma: 'texto', texto: "{baja ? (abs(metros) >= 1000 ? num(metros / 1000) + ' km' : abs(metros) < 1 ? num(metros * 100) + ' cm' : num(metros) + ' m') : abs(en_plano) < 1 ? num(en_plano * 10) + ' mm' : num(en_plano) + ' cm'}" },
      pantalla: [
        { tipo: 'opciones', dato: 'sentido', etiqueta: 'Paso medidas', opciones: ['Del plano', 'Al plano'] },
        num('medida', 'Centímetros en el plano', { si: 'baja' }), num('medida', 'Metros en la realidad', { si: 'no baja' }),
        num('escala', 'Escala: uno a…'),
        { tipo: 'rejilla', de: '[20, 50, 100, 200, 25000, 50000]', columnas: 3, texto: '1:{num(fila)}', tono: "fila == escala ? 'luz' : 'normal'", toca: [{ pon: 'escala', valor: 'fila' }] },
        { tipo: 'texto', estilo: 'nota', texto: "{escala > 0 ? 'Cada centímetro del plano son ' + (escala >= 100000 ? num(escala / 100000) + ' km' : num(escala / 100) + ' m') + '.' : 'La escala tiene que ser mayor que cero.'}" },
      ],
      como_se_usa: 'Dime la escala y lo que mide en el plano.',
    },
    pruebas: [
      { con: { escala: 50, medida: 8 }, lee: ['texto 4 m', 'son 0,5 m'], pasos: [{ pon: 'Paso medidas', valor: 'Al plano' }, { pon: 'Metros en la realidad', valor: 3.2 }, { lee: ['texto 6,4 cm'] }, { casilla: 4 }, { lee: ['texto 0,13 mm'] }, { pon: 'Paso medidas', valor: 'Del plano' }, { pon: 'Centímetros en el plano', valor: 4 }, { lee: ['texto 1 km'] }, { pon: 'Escala: uno a…', valor: 0 }, { lee: ['mayor que cero'] }] },
    ],
  },
  {
    id: 'estadistica_lista',
    pide: ['La media de estos números', 'Calcula la mediana y la moda', 'Estadística de una lista de datos', 'Desviación típica de unas mediciones', 'Apunto números y me dices el promedio, el más alto y el más bajo', 'Mínimo, máximo y media'],
    para: 'Media, mediana, moda, máximo, mínimo y desviación de una lista de números. Si unos cuentan más que otros, media_ponderada.',
    ajusta: { numeros: 'los números: [4, 7.5, 9]' },
    invento: {
      nombre: 'Media y más', icono: '📊', resumen: 'La media, la mediana y lo demás de tus números',
      datos: { numeros: [] },
      calculos: {
        n: 'cuenta(numeros)', prom: 'n > 0 ? suma(numeros) / n : 0', orden: 'ordena(numeros)', mediana: 'n == 0 ? 0 : resto(n, 2) == 1 ? orden[suelo(n / 2)] : (orden[n / 2 - 1] + orden[n / 2]) / 2',
        distintos: 'unicos(numeros)', veces: 'mapa(distintos, cuenta(numeros, fila == fuera))', modas: 'max(veces) > 1 ? filtra(distintos, veces[indice] == max(veces)) : []', desv: 'n > 0 ? raiz(suma(numeros, (fila - prom) ^ 2) / n) : 0',
      },
      acciones: {
        apuntar: [{ cada: "parte(texto, ' ')", haz: [{ si: "fila != '' y numero(fila) == numero(fila)", haz: [{ anade: 'numeros', valor: 'numero(fila)' }] }] }],
        borrar_todo: [{ vacia: 'numeros' }],
      },
      cuerpo: { forma: 'texto', texto: "{n > 0 ? num(prom) : 'x̄'}" },
      pantalla: [
        { tipo: 'texto', texto: "{n == 0 ? 'Escribe números, separados por espacios' : 'de media, con ' + n + (n == 1 ? ' número' : ' números') + ' que suman ' + num(suma(numeros))}", tono: "n == 0 ? 'suave' : 'normal'" },
        { tipo: 'formulario', campos: [{ id: 'texto', etiqueta: 'Números', pista: '4 7,5 9' }], boton: 'Apuntar', al_enviar: 'apuntar' },
        { ...fila(cifra('Mínimo', 'num(min(numeros))'), cifra('Mediana', 'num(mediana)', { tono: 'luz' }), cifra('Máximo', 'num(max(numeros))')), si: 'n > 0' },
        { tipo: 'texto', texto: "{vacio(modas) ? 'Ninguno se repite.' : 'El que más se repite: ' + junta(modas, ' y ') + '.'} Desviación típica: {num(desv)}.", si: 'n > 0' },
        { tipo: 'grafico', forma: 'linea', de: 'numeros', etiqueta: '{indice + 1}', valor: 'fila', si: 'n > 1' },
        { tipo: 'rejilla', de: 'numeros', columnas: 6, texto: '{num(fila)}', toca: [{ quita: 'numeros', fila: 'indice' }], si: 'n > 0' },
        { tipo: 'texto', estilo: 'nota', texto: 'Toca un número para quitarlo.', si: 'n > 0' },
        { tipo: 'boton', texto: 'Borrar todos', haz: 'borrar_todo', estilo: 'suave', si: 'n > 0' },
      ],
      como_se_usa: 'Díctame los números o escríbelos separados por espacios.',
    },
    pruebas: [
      // 2 4 4 4 5 5 7 9: media 5, mediana 4,5, moda 4, desviación 2
      { con: { numeros: [2, 4, 4, 4, 5, 5, 7, 9] }, lee: ['texto 5', 'Mediana: 4,5', 'se repite: 4.', 'típica: 2.', 'suman 40'], pasos: [{ casilla: 7 }, { lee: ['Máximo: 7', 'Mediana: 4', 'texto 4,43'] }, { pulsa: 'Borrar todos' }, { envia: 'Apuntar', valores: { texto: '3,5  hola -1 10,' } }, { lee: ['Mínimo: -1', 'Máximo: 10', 'Mediana: 3,5', 'con 3 números', 'Ninguno se repite'] }] },
      { con: {}, lee: ['Escribe números'], pasos: [{ envia: 'Apuntar', valores: { texto: '8' } }, { lee: ['texto 8', 'con 1 número', 'típica: 0.'] }] },
    ],
  },
  {
    id: 'probabilidad',
    pide: ['Qué probabilidad hay de que salga al menos una vez', 'Si tengo un 5 % de suerte en cada intento y lo hago veinte veces', 'Probabilidad de sacar un seis en cuatro tiradas', 'Cuántas veces tengo que intentarlo para que me toque', 'Calculadora de probabilidades', 'Posibilidades de acertar si repito'],
    para: 'La probabilidad de que algo pase al menos una vez al repetirlo, y cuántos intentos hacen falta.',
    ajusta: { cada: 'probabilidad de una vez, en %', veces: 'cuántos intentos' },
    invento: {
      nombre: 'Probabilidad', icono: '🍀', resumen: 'Lo fácil que es que pase, si lo intentas varias veces',
      datos: { cada: 10, veces: 5 },
      calculos: { p: 'limita(cada, 0, 100) / 100', una: '1 - (1 - p) ^ veces', hacen: 'p <= 0 ? 0 : p >= 1 ? 1 : techo(logaritmo(0.1) / logaritmo(1 - p))' },
      cuerpo: { forma: 'medidor', valor: 'una', max: '1', texto: '{pct(una * 100)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{una <= 0 ? 'Así no va a pasar' : una >= 1 ? 'Seguro que pasa' : una < 0.1 ? 'Que pase una vez es muy difícil' : una < 0.4 ? 'Que pase una vez es difícil' : una < 0.6 ? 'Que pase una vez es cara o cruz' : una < 0.9 ? 'Lo normal es que pase alguna vez' : 'Casi seguro que pasa alguna vez'}", tono: 'luz' },
        num('cada', 'Probabilidad de una sola vez (%)'),
        { tipo: 'rejilla', de: "[['Cara o cruz', 50], ['Un 6 al dado', 16.6667], ['Una bola de 10', 10]]", columnas: 3, texto: '{fila[0]}', tono: "fila[1] == cada ? 'luz' : 'normal'", toca: [{ pon: 'cada', valor: 'fila[1]' }] },
        { tipo: 'contador', dato: 'veces', etiqueta: 'Intentos', min: 1, max: 1000 },
        fila(cifra('Que no pase nunca', 'pct((1 - una) * 100)'), cifra('Para ir casi seguro', "p <= 0 ? '–' : num(hacen)", { detalle: '{hacen == 1 ? \'intento\' : \'intentos (90 %)\'}' })),
      ],
      como_se_usa: 'Dime la probabilidad de una vez y cuántas lo intentas.',
    },
    pruebas: [
      // 1 − 0,95^20 = 64,15 %; ln 0,1 / ln 0,95 = 44,9 → 45
      { con: { cada: 5, veces: 20 }, lee: ['64,2 %', '35,8 %|35,9 %', 'Para ir casi seguro: 45'], pasos: [{ pon: 'Probabilidad de una sola vez (%)', valor: 0 }, { lee: ['Así no va a pasar', '100 %'] }, { pon: 'Probabilidad de una sola vez (%)', valor: 150 }, { lee: ['Seguro que pasa', 'casi seguro: 1'] }, { casilla: 1 }, { pon: 'Intentos', valor: 4 }, { lee: ['51,8 %', 'cara o cruz'] }] },
    ],
  },
  {
    id: 'bases_numericas',
    pide: ['Pasa 42 a binario', 'Convertir de hexadecimal a decimal', 'Cuánto es 1011 en decimal', 'Conversor de bases: binario, octal y hexadecimal', 'Números en base dos', 'Qué número es FF en hexadecimal'],
    para: 'Pasar un número entre decimal, binario, octal y hexadecimal. Para números romanos, numeros_romanos.',
    ajusta: { escrito: 'el número, tal cual', base: 'en qué base está: 2, 8, 10 o 16' },
    invento: {
      nombre: 'Binario y otras bases', icono: '💻', resumen: 'Un número en decimal, binario, octal y hexadecimal',
      datos: { escrito: '42', base: 10 },
      calculos: {
        cifras: "parte('0123456789ABCDEF', '')", digs: "parte(sustituye(escrito, ' ', ''), '')", vals: 'mapa(digs, posicion(cifras, fila == fuera))',
        bien: "cuenta(digs) > 0 y cuenta(digs) <= 40 y todas(vals, fila >= 0 y fila < base)", valor: 'bien ? suma(vals, fila * base ^ (cuenta(digs) - 1 - indice)) : 0', cabe: 'valor < 1000000000',
      },
      cuerpo: { forma: 'pequeno' },
      pantalla: [
        { tipo: 'campo', dato: 'escrito', etiqueta: 'Tu número', pista: '42' },
        { tipo: 'opciones', dato: 'base', etiqueta: 'Está en', opciones: [{ texto: 'Decimal', valor: 10 }, { texto: 'Binario', valor: 2 }, { texto: 'Octal', valor: 8 }, { texto: 'Hexadecimal', valor: 16 }] },
        { tipo: 'texto', texto: "{vacio(digs) ? 'Escribe un número' : no bien ? 'En ' + (base == 2 ? 'binario solo hay ceros y unos' : base == 8 ? 'octal solo van del 0 al 7' : base == 16 ? 'hexadecimal van del 0 al 9 y de la A a la F' : 'decimal solo van cifras, sin decimales') : 'Demasiado grande: hasta mil millones'}", tono: 'coral', si: 'no bien o no cabe' },
        { tipo: 'repite', de: "[['Decimal', 10], ['Binario', 2], ['Hexadecimal', 16], ['Octal', 8]]", si: 'bien y cabe', piezas: [
          { tipo: 'cifra', etiqueta: '{fila[0]}', valor: "valor == 0 ? '0' : junta(mapa(rango(cuenta(rango(0, 31), fuera[1] ^ fila <= valor) - 1, 0), cifras[resto(suelo(valor / fuera[1] ^ fila), fuera[1])]), '')", tono: "fila[1] == base ? 'suave' : 'luz'" },
        ] },
      ],
      como_se_usa: 'Escribe el número y elige en qué base está.',
    },
    pruebas: [
      { con: { escrito: '42' }, lee: ['Binario: 101010', 'Hexadecimal: 2A', 'Octal: 52', 'Decimal: 42'], pasos: [{ pon: 'Está en', valor: 16 }, { pon: 'Tu número', valor: 'ff' }, { lee: ['Decimal: 255', 'Binario: 11111111', 'Octal: 377'] }, { pon: 'Está en', valor: 2 }, { lee: ['solo hay ceros y unos'] }, { pon: 'Tu número', valor: '0' }, { lee: ['Hexadecimal: 0'] }, { pon: 'Tu número', valor: '' }, { lee: ['Escribe un número'] }, { pon: 'Está en', valor: 10 }, { pon: 'Tu número', valor: '536870911' }, { lee: ['Hexadecimal: 1FFFFFFF', 'Binario: 11111111111111111111111111111'] }, { pon: 'Tu número', valor: '1000000000' }, { lee: ['Demasiado grande'] }] },
    ],
  },
  {
    id: 'media_ponderada',
    pide: ['El examen vale el 60 % y el trabajo el 40, ¿qué nota tengo?', 'Media ponderada', 'Qué tengo que sacar en el final para aprobar', 'Calcular la nota final con porcentajes', 'Unas notas cuentan más que otras', 'Me falta un examen que vale la mitad, cuánto necesito'],
    para: 'La media cuando cada nota vale un porcentaje distinto, y lo que hace falta sacar en lo que queda. Si todas cuentan igual, estadistica_lista.',
    ajusta: { notas: 'las que tiene: [{"que":"Trabajo","nota":7,"peso":40}]; peso en %', meta: 'la nota que quiere' },
    invento: {
      nombre: 'Media ponderada', icono: '🎓', resumen: 'Tu nota según lo que vale cada parte, y lo que te falta',
      datos: { notas: [], meta: 5 },
      calculos: { pesan: 'suma(notas, peso)', puntos: 'suma(notas, nota * peso)', va: 'pesan > 0 ? puntos / pesan : 0', queda: 'max(0, 100 - pesan)', necesita: 'queda > 0 ? (meta * 100 - puntos) / queda : 0' },
      cuerpo: { forma: 'texto', texto: "{pesan > 0 ? num(va) : '?'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: "{vacio(notas) ? 'Apunta tu primera nota' : pesan > 100 ? 'Suman ' + pct(pesan) + ': es la media de todas' : queda == 0 ? (va >= meta ? '¡Conseguido!' : 'No llega al ' + num(meta)) : necesita <= 0 ? 'Ya lo tienes, saques lo que saques' : necesita > 10 ? 'Ya no se puede llegar al ' + num(meta) : 'Necesitas un ' + num(techo(necesita * 100) / 100) + ' en el ' + pct(queda) + ' que queda'}", tono: "vacio(notas) ? 'normal' : pesan > 100 ? 'amarillo' : (queda == 0 ? va >= meta : necesita <= 10) ? 'verde' : 'coral'" },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué', pista: 'Examen 1', obligatorio: false }, { id: 'nota', etiqueta: 'Nota', tipo: 'numero' }, { id: 'peso', etiqueta: 'Vale el (%)', tipo: 'numero' }], boton: 'Apuntar', al_enviar: [{ anade: 'notas', fila: { que: "que == '' ? 'Nota ' + (cuenta(notas) + 1) : que", nota: 'nota', peso: 'max(0, peso)' } }] },
        { tipo: 'lista', de: 'notas', texto: '{que}', detalle: 'Vale el {pct(peso)}', derecha: '{num(nota)}', quitar: true, si: 'cuenta(notas) > 0' },
        { tipo: 'contador', dato: 'meta', etiqueta: 'La nota que quieres', min: 0, max: 10, paso: 0.5 },
      ],
      como_se_usa: 'Dime cada nota y cuánto vale.',
    },
    pruebas: [
      // 7 al 40 %: para un 5, (500 − 280) / 60 = 3,67; con un 9 en el 60 %: 8,2
      { con: { notas: [{ que: 'Trabajo', nota: 7, peso: 40 }] }, lee: ['texto 7', 'Necesitas un 3,67 en el 60 %'], pasos: [{ pon: 'La nota que quieres', valor: 10 }, { lee: ['Ya no se puede llegar al 10'] }, { envia: 'Apuntar', valores: { nota: 9, peso: 60 } }, { lee: ['texto 8,2', 'Nota 2', 'No llega al 10'] }, { pon: 'La nota que quieres', valor: 8 }, { lee: ['¡Conseguido!'] }, { quita: 'Trabajo' }, { lee: ['texto 9', 'en el 40 %'] }] },
      { con: {}, lee: ['Apunta tu primera nota'], pasos: [{ envia: 'Apuntar', valores: { nota: 5, peso: 0 } }, { lee: [{ no: '—' }] }] },
    ],
  },
  {
    id: 'contador_simple',
    pide: ['Un contador', 'Ve contando conmigo', 'Un botón para ir sumando uno', 'Contar cuánta gente entra', 'Cuenta vueltas de punto o de pista', 'Contador de repeticiones hasta cien', 'Llevar la cuenta de algo con un toque'],
    para: 'Contar una sola cosa con un botón grande, con meta si se quiere. Para llevar varias cuentas a la vez, contador_multiple.',
    ajusta: { que: 'qué se cuenta', meta: 'hasta cuánto; 0 si no hay meta', paso: 'de cuánto en cuánto', van: 'por cuánto empieza' },
    invento: {
      nombre: 'Contador', icono: '👆', resumen: 'Un toque, uno más',
      datos: { que: '', van: 0, paso: 1, meta: 0 },
      acciones: {
        sumar: [{ pon: 'van', valor: 'van + max(1, paso)' }, { si: 'meta > 0 y van >= meta y van - max(1, paso) < meta', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Ya son {van}!' }], sino: [{ suena: 'tic' }] }],
        restar: [{ pon: 'van', valor: 'van - max(1, paso)' }],
        poner_a_cero: [{ pon: 'van', valor: '0' }],
      },
      cuerpo: { forma: 'texto', texto: '{num(van)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{que}', si: "que != ''" },
        { tipo: 'progreso', valor: 'van', max: 'meta', etiqueta: "{van >= meta ? '¡Meta cumplida!' : 'Faltan ' + num(meta - van)}", si: 'meta > 0' },
        { tipo: 'boton', texto: '+{max(1, paso)}', haz: 'sumar', estilo: 'grande' },
        fila({ tipo: 'boton', texto: '−{max(1, paso)}', haz: 'restar' }, { tipo: 'boton', texto: 'A cero', haz: 'poner_a_cero', estilo: 'suave', activo: 'van != 0' }),
        { tipo: 'grupo', piezas: [
          { tipo: 'campo', dato: 'que', etiqueta: 'Qué cuentas', pista: 'Vueltas' },
          fila(num('meta', 'Meta (0, sin meta)'), { tipo: 'contador', dato: 'paso', etiqueta: 'De cuánto en cuánto', min: 1, max: 1000 }),
        ] },
      ],
      como_se_usa: 'Toca el botón grande, o dime «suma uno».',
    },
    pruebas: [
      { con: { que: 'Vueltas', meta: 3 }, lee: ['Vueltas', 'Faltan 3', 'texto 0'], pasos: [{ pulsa: '+1' }, { pulsa: '+1' }, { lee: ['Faltan 1', 'texto 2'] }, { pulsa: '+1' }, { lee: ['¡Meta cumplida!', { efecto: 'celebra' }] }, { pon: 'De cuánto en cuánto', valor: 5 }, { pulsa: '−5' }, { lee: ['texto -2', 'Faltan 5'] }, { pulsa: 'A cero' }, { lee: ['texto 0'] }] },
    ],
  },
  {
    id: 'contador_multiple',
    pide: ['Varios contadores a la vez', 'Contar coches rojos, azules y blancos por separado', 'Recuento por tipos', 'Llevar la cuenta de varias cosas', 'Inventario rápido: cuántos hay de cada', 'Quiero un marcador con muchos contadores', 'Contar pájaros distintos que veo'],
    para: 'Varias cuentas a la vez, una por cosa, con el total. Para una sola, contador_simple; para votos, votacion.',
    ajusta: { cosas: 'qué se cuenta: [{"nombre":"Rojos","van":0}]' },
    invento: {
      nombre: 'Varios contadores', icono: '🔢', resumen: 'Una cuenta para cada cosa, y el total',
      datos: { cosas: [{ nombre: 'Uno', van: 0 }, { nombre: 'Dos', van: 0 }, { nombre: 'Tres', van: 0 }] },
      calculos: { total: 'suma(cosas, van)' },
      acciones: { poner_a_cero: [{ cada: 'cosas', haz: [{ pon: 'cosas', fila: 'indice', campo: 'van', valor: '0' }] }] },
      cuerpo: { forma: 'texto', texto: '{num(total)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'nota', texto: 'en total' },
        { tipo: 'repite', de: 'cosas', piezas: [{ tipo: 'contador', dato: 'fila.van', etiqueta: '{nombre}', min: 0 }], vacia: 'Añade lo que quieres contar' },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otro contador' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(cosas.nombre, nombre)', haz: [{ anade: 'cosas', fila: { nombre: 'nombre', van: '0' } }] }] },
        { tipo: 'lista', de: 'cosas', texto: '{nombre}', quitar: true, si: 'cuenta(cosas) > 0' },
        { tipo: 'boton', texto: 'Poner todos a cero', haz: 'poner_a_cero', estilo: 'suave', activo: 'total != 0' },
      ],
      como_se_usa: 'Toca el más de cada cosa, o dime «uno más de rojos».',
    },
    pruebas: [
      { con: { cosas: ['Rojos', 'Azules'] }, lee: ['Rojos: 0', 'Azules: 0', 'texto 0'], pasos: [{ pon: 'Rojos', valor: 3 }, { pon: 'Azules', valor: 1 }, { lee: ['Rojos: 3', 'Azules: 1', 'texto 4'] }, { quita: 'Azules' }, { lee: ['Rojos: 3', 'texto 3'] }, { pulsa: 'Poner todos a cero' }, { lee: ['texto 0', 'Rojos: 0'] }, { envia: 'Añadir', valores: { nombre: 'Verdes' } }, { lee: ['Verdes: 0'] }] },
    ],
  },
  {
    id: 'letra_dni',
    pide: ['Qué letra le toca a este DNI', 'Calcular la letra del DNI', 'Comprobar si un NIF está bien', 'La letra de mi NIE', 'He olvidado la letra del carné de identidad', 'Este documento de identidad es correcto o hay un número mal'],
    para: 'La letra que corresponde a un número de DNI o de NIE español, y comprobar si la que tiene es la buena.',
    ajusta: { escrito: 'el número, con letra o sin ella' },
    invento: {
      nombre: 'Letra del DNI', icono: '🪪', resumen: 'La letra que le toca a un DNI o a un NIE',
      datos: { escrito: '' },
      calculos: {
        limpio: "mayusculas(sustituye(sustituye(sustituye(escrito, ' ', ''), '-', ''), '.', ''))", cars: "parte(limpio, '')", abc: "parte('TRWAGMYFPDXBNJZSQVHLCKE', '')", cifras: "parte('0123456789', '')",
        nie: "contiene(['X', 'Y', 'Z'], cars[0])", ultima: "cuenta(cars) > 1 y no contiene(cifras, cars[-1]) ? cars[-1] : ''",
        medio: "trozo(limpio, nie ? 1 : 0, ultima == '' ? 99 : largo(limpio) - 1)", bien: "todas(parte(medio, ''), contiene(cifras, fila)) y largo(medio) == (nie ? 7 : 8)",
        n: "bien ? numero(medio) + (cars[0] == 'Y' ? 10000000 : cars[0] == 'Z' ? 20000000 : 0) : 0", letra: "bien ? abc[resto(n, 23)] : ''",
      },
      acciones: { copiar_completo: [{ si: 'bien', haz: [{ copia: "{nie ? cars[0] : ''}{medio}{letra}" }, { suena: 'bien' }] }] },
      cuerpo: { forma: 'texto', texto: "{bien ? letra : '?'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{limpio == '' ? 'Escribe el número' : no bien ? (nie ? 'Un NIE lleva 7 cifras tras la letra' : 'Un DNI lleva 8 cifras; si faltan, pon ceros delante') : ultima == '' ? 'Es la ' + letra : ultima == letra ? 'Está bien' : 'Esa letra no es: le toca la ' + letra}", tono: "no bien ? 'normal' : ultima != '' y ultima != letra ? 'coral' : 'verde'" },
        { tipo: 'campo', dato: 'escrito', etiqueta: 'DNI o NIE, con letra o sin ella', pista: '12345678' },
        { tipo: 'boton', texto: 'Copiar con su letra', haz: 'copiar_completo', activo: 'bien' },
        { tipo: 'texto', estilo: 'nota', texto: 'Solo dice si la letra cuadra con el número, no si el documento existe.' },
      ],
      como_se_usa: 'Escribe el número y te digo la letra.',
    },
    pruebas: [
      // 12345678 mod 23 = 14 → Z; X1234567 → 1234567 mod 23 = 19 → L; Y → 11234567 mod 23 = 10 → X
      { con: { escrito: '12345678' }, lee: ['texto Z', 'Es la Z'], pasos: [{ pon: 'DNI o NIE, con letra o sin ella', valor: '12.345.678-z' }, { lee: ['Está bien'] }, { pon: 'DNI o NIE, con letra o sin ella', valor: '12345678A' }, { lee: ['le toca la Z'] }, { pon: 'DNI o NIE, con letra o sin ella', valor: 'x1234567' }, { lee: ['texto L'] }, { pon: 'DNI o NIE, con letra o sin ella', valor: 'Y1234567X' }, { lee: ['Está bien'] }, { pon: 'DNI o NIE, con letra o sin ella', valor: '1234' }, { lee: ['lleva 8 cifras'] }, { pon: 'DNI o NIE, con letra o sin ella', valor: '00000000' }, { lee: ['texto T'] }] },
      { con: {}, lee: ['Escribe el número'], pasos: [{ pon: 'DNI o NIE, con letra o sin ella', valor: 'X' }, { lee: ['Un NIE lleva 7 cifras'] }] },
    ],
  },
  {
    id: 'tamano_pantalla',
    pide: ['Cuánto mide de ancho una tele de 55 pulgadas', 'Qué televisor me cabe en un mueble de 120 centímetros', 'A qué distancia hay que ver una tele de 65', 'Medidas de un monitor de 27', 'Pulgadas de pantalla en centímetros', 'Qué tamaño de tele compro para el salón'],
    para: 'El ancho y el alto en centímetros de una tele o monitor por sus pulgadas, a qué distancia verla y la más grande que cabe en un hueco.',
    ajusta: { pulgadas: 'las pulgadas', formato: '«Normal 16:9», «Ultraancha 21:9» o «Antigua 4:3»', hueco: 'centímetros de ancho del hueco o mueble' },
    invento: {
      nombre: 'Tamaño de pantalla', icono: '📺', resumen: 'Lo que mide una tele y desde dónde verla',
      datos: { pulgadas: 55, formato: 'Normal 16:9', hueco: 120 },
      calculos: {
        prop: "formato == 'Ultraancha 21:9' ? 21 / 9 : formato == 'Antigua 4:3' ? 4 / 3 : 16 / 9", diag: 'max(0, pulgadas) * 2.54', alto: 'diag / raiz(prop ^ 2 + 1)', ancho: 'alto * prop',
        cabe: 'suelo(max(0, hueco) / prop * raiz(prop ^ 2 + 1) / 2.54)',
      },
      cuerpo: { forma: 'texto', texto: '{num(pulgadas)}"' },
      pantalla: [
        fila(cifra('Ancho', "num(ancho, 0) + ' cm'", { tono: 'luz' }), cifra('Alto', "num(alto, 0) + ' cm'", { tono: 'luz' })),
        { tipo: 'texto', texto: 'Se ve bien a entre {num(diag * 1.2 / 100, 1)} y {num(diag * 1.6 / 100, 1)} metros. El marco suma uno o dos centímetros.' },
        { tipo: 'deslizador', dato: 'pulgadas', etiqueta: 'Pulgadas', min: 5, max: 120, valor: '{num(pulgadas)}' },
        { tipo: 'opciones', dato: 'formato', opciones: ['Normal 16:9', 'Ultraancha 21:9', 'Antigua 4:3'] },
        num('hueco', 'Tu hueco mide de ancho (cm)'),
        { tipo: 'texto', texto: "{hueco <= 0 ? 'Mide el hueco y te digo cuál cabe.' : 'Ahí caben hasta ' + cabe + ' pulgadas' + (ancho > hueco ? ': esta no entra.' : ': esta entra.')}", tono: "hueco > 0 y ancho > hueco ? 'coral' : 'verde'" },
      ],
      como_se_usa: 'Dime las pulgadas o lo que mide tu mueble.',
    },
    pruebas: [
      // 55": 139,7 cm de diagonal → 121,8 × 68,5; en 120 cm: 120 · 1,1473 / 2,54 = 54,2
      { con: { pulgadas: 55, hueco: 120 }, lee: ['Ancho: 122 cm', 'Alto: 68 cm', 'entre 1,7 y 2,2 metros', 'hasta 54 pulgadas: esta no entra'], pasos: [{ pon: 'Pulgadas', valor: 50 }, { lee: ['Ancho: 111 cm', 'esta entra'] }, { pon: '', valor: 'Antigua 4:3' }, { lee: ['Ancho: 102 cm', 'Alto: 76 cm'] }, { pon: 'Tu hueco mide de ancho (cm)', valor: 0 }, { lee: ['Mide el hueco'] }] },
    ],
  },
  {
    id: 'litros_piscina',
    pide: ['Cuántos litros tiene mi piscina', 'Volumen de un depósito redondo', 'Cuánta agua cabe en un acuario', 'Cuánto tarda en llenarse la piscina con la manguera', 'Litros de una bañera o de un cubo grande', 'Calcular la capacidad de un aljibe'],
    para: 'Los litros que caben en una piscina, depósito o acuario por sus medidas, y lo que tarda en llenarse.',
    ajusta: { forma_de: '«Rectangular» o «Redonda»', largo_p: 'metros de largo (o de lado a lado si es redonda)', ancho_p: 'metros de ancho', hondo: 'metros de hondo; si varía, la media', chorro: 'litros por minuto del grifo o manguera' },
    invento: {
      nombre: 'Litros que caben', icono: '🏊', resumen: 'Los litros de una piscina o un depósito, y lo que tarda en llenarse',
      datos: { forma_de: 'Rectangular', largo_p: 6, ancho_p: 3, hondo: 1.4, chorro: 15 },
      calculos: { redonda: "forma_de == 'Redonda'", litros: 'redondea(max(0, (redonda ? pi() * (largo_p / 2) ^ 2 : largo_p * ancho_p) * hondo * 1000))', horas: 'chorro > 0 ? litros / chorro / 60 : 0' },
      cuerpo: { forma: 'texto', texto: "{litros >= 1000 ? num(litros / 1000, litros < 100000 ? 1 : 0) + ' m³' : num(litros) + ' L'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{num(litros)} litros', tono: 'luz' },
        { tipo: 'opciones', dato: 'forma_de', opciones: ['Rectangular', 'Redonda'] },
        { ...fila(num('largo_p', 'Largo (m)'), num('ancho_p', 'Ancho (m)')), si: 'no redonda' },
        num('largo_p', 'De lado a lado (m)', { si: 'redonda' }),
        num('hondo', 'Hondo (m); si varía, la media'),
        { tipo: 'deslizador', dato: 'chorro', etiqueta: 'La manguera echa', min: 5, max: 60, valor: '{num(chorro)} L por minuto' },
        { tipo: 'texto', texto: "Se llena en {horas < 1 ? num(horas * 60, 0) + ' minutos' : horas < 48 ? num(redondea(horas, 1)) + ' horas' : num(redondea(horas / 24, 1)) + ' días'}." },
      ],
      como_se_usa: 'Dime lo que mide de largo, de ancho y de hondo.',
    },
    pruebas: [
      // 6·3·1,4 = 25,2 m³ → 25.200 L; a 15 L/min, 28 h. Redonda de 4 y 1,2: π·4·1,2 = 15.080 L
      { con: { largo_p: 6, ancho_p: 3, hondo: 1.4 }, lee: ['25.200 litros', '28 horas', '25,2 m³'], pasos: [{ pon: '', valor: 'Redonda' }, { pon: 'De lado a lado (m)', valor: 4 }, { pon: 'Hondo (m); si varía, la media', valor: 1.2 }, { lee: ['15.080 litros'] }, { pon: 'Hondo (m); si varía, la media', valor: 0 }, { lee: ['0 litros', 'en 0 minutos'] }] },
    ],
  },
];
