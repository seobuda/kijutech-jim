// Viajes: antes, durante y después. Cómo se escribe una herramienta: docs/inventos/almacen.md
import { EJEMPLOS } from '../taller-guia.js';

export const titulo = 'Viajes';
export const icono = '🧳';

// ---------- maleta: qué, para qué viajes, cuántos de salida, cuántos más por día y como mucho cuántos ----------
const ropa = (que, de = 'Todo', base = 1, dia = 0, tope = 1) => ({ que, de, base, dia, tope, hecho: false });
const MALETA = [
  ropa('DNI o pasaporte'), ropa('Cartera y tarjetas'), ropa('Billetes y reservas'), ropa('Llaves de casa'), ropa('Móvil y cargador'),
  ropa('Mudas de ropa interior', 'Todo', 1, 1, 8), ropa('Pares de calcetines', 'Ciudad Montaña Nieve Trabajo', 1, 1, 8),
  ropa('Camisetas', 'Playa Ciudad Montaña', 0, 1, 7), ropa('Camisas o blusas', 'Trabajo', 0, 1, 6), ropa('Pantalones', 'Ciudad Montaña Trabajo', 1, 0.25, 3),
  ropa('Pijama'), ropa('Calzado cómodo', 'Playa Ciudad Trabajo'), ropa('Chaqueta por si refresca', 'Playa Ciudad'),
  ropa('Bañadores', 'Playa', 1, 0.25, 3), ropa('Toalla de playa', 'Playa'), ropa('Chanclas', 'Playa'), ropa('Pantalones cortos', 'Playa', 1, 0.34, 4), ropa('Gorra o sombrero', 'Playa Montaña'),
  ropa('Crema solar', 'Playa Montaña Nieve'), ropa('Gafas de sol', 'Playa Ciudad Montaña Nieve'), ropa('Mochila pequeña', 'Ciudad Montaña'), ropa('Paraguas plegable', 'Ciudad Trabajo'),
  ropa('Botas de montaña', 'Montaña'), ropa('Chubasquero', 'Montaña'), ropa('Forro polar', 'Montaña Nieve'), ropa('Cantimplora', 'Montaña'), ropa('Linterna frontal', 'Montaña'),
  ropa('Chaqueta de nieve', 'Nieve'), ropa('Pantalón de nieve', 'Nieve'), ropa('Camisetas térmicas', 'Nieve', 1, 0.5, 4), ropa('Guantes', 'Nieve'), ropa('Gorro y braga de cuello', 'Nieve'), ropa('Botas para la nieve', 'Nieve'), ropa('Protector de labios', 'Nieve'),
  ropa('Traje o americana', 'Trabajo'), ropa('Zapatos de vestir', 'Trabajo'), ropa('Portátil y cargador', 'Trabajo'), ropa('Libreta y bolígrafo', 'Trabajo'),
  ropa('Cepillo y pasta de dientes'), ropa('Desodorante'), ropa('Champú y gel'), ropa('Medicinas que tomes'), ropa('Tiritas y algo para el dolor'),
];

// ---------- avión: qué va en la cabina y qué en la maleta facturada (normas de la UE) ----------
const avion = (que, cabina, bodega, nota) => ({ que, cabina, bodega, nota });
const AVION = [
  avion('Líquidos, geles y cremas', 'depende', 'sí', 'En cabina, envases de hasta 100 ml, todos en una bolsa transparente de un litro'),
  avion('Medicinas', 'sí', 'sí', 'Llévalas contigo, con la receta. Si son líquidas pueden pasar de 100 ml'),
  avion('Comida y leche del bebé', 'sí', 'sí', 'La que haga falta para el viaje, aunque pase de 100 ml'),
  avion('Batería externa', 'sí', 'no', 'Siempre contigo. Hasta 100 Wh, unos 27.000 mAh, sin pedir permiso'),
  avion('Portátil, tableta y móvil', 'sí', 'depende', 'Mejor contigo. Si los facturas, apagados del todo y protegidos'),
  avion('Cigarrillo electrónico', 'sí', 'no', 'Contigo, y a bordo no se puede usar ni cargar'),
  avion('Mechero', 'depende', 'no', 'Uno por persona y encima, en el bolsillo. Nunca en la maleta'),
  avion('Tijeras', 'depende', 'sí', 'En cabina, solo si las hojas miden menos de 6 cm'),
  avion('Cuchillos y navajas', 'no', 'sí', 'Factúralos. Con más de 6 cm de hoja están prohibidos en cabina, y los pequeños te los pueden quitar'),
  avion('Maquinilla de afeitar', 'sí', 'sí', 'La desechable, la de cabezal y la eléctrica, sí. Las cuchillas sueltas, solo facturadas'),
  avion('Herramientas', 'no', 'sí', 'Destornilladores, llaves o alicates de más de 6 cm, a la maleta facturada'),
  avion('Desodorante o laca en espray', 'depende', 'sí', 'En cabina, hasta 100 ml. Facturados, botes de hasta medio litro'),
  avion('Vino, aceite y bebidas', 'depende', 'sí', 'En cabina, solo lo comprado tras el control, en su bolsa cerrada. Más de 70 grados, nunca'),
  avion('Bocadillos y comida sólida', 'sí', 'sí', 'Sin problema en Europa. Fuera de ella, muchos países no dejan entrar carne, queso o fruta'),
  avion('Secador y plancha del pelo', 'sí', 'sí', 'Los de enchufe, donde quieras'),
  avion('Palos de golf, bates y esquís', 'no', 'sí', 'Facturados, y avisando antes a la compañía'),
  avion('Bombona de gas de camping', 'no', 'no', 'No viaja en avión, ni vacía si ha tenido gas'),
  avion('Petardos y bengalas', 'no', 'no', 'Prohibidos siempre'),
  avion('Espray de defensa', 'no', 'no', 'Prohibido en cabina y en las maletas'),
];

// ---------- frases: español, tema, inglés, francés, italiano, portugués de Portugal y alemán ----------
const frase = (es, tema, en, fr, it, pt, de) => ({ es, tema, en, fr, it, pt, de });
const FRASES = [
  frase('Hola', 'Básico', 'Hello', 'Bonjour', 'Ciao', 'Olá', 'Hallo'),
  frase('Por favor', 'Básico', 'Please', 'S’il vous plaît', 'Per favore', 'Por favor', 'Bitte'),
  frase('Gracias', 'Básico', 'Thank you', 'Merci', 'Grazie', 'Obrigado (si eres mujer, obrigada)', 'Danke'),
  frase('Perdone', 'Básico', 'Excuse me', 'Excusez-moi', 'Mi scusi', 'Desculpe', 'Entschuldigung'),
  frase('Adiós', 'Básico', 'Goodbye', 'Au revoir', 'Arrivederci', 'Adeus', 'Auf Wiedersehen'),
  frase('¿Habla español?', 'Básico', 'Do you speak Spanish?', 'Parlez-vous espagnol ?', 'Parla spagnolo?', 'Fala espanhol?', 'Sprechen Sie Spanisch?'),
  frase('No entiendo', 'Básico', 'I don’t understand', 'Je ne comprends pas', 'Non capisco', 'Não percebo', 'Ich verstehe nicht'),
  frase('¿Cuánto cuesta?', 'Básico', 'How much is it?', 'C’est combien ?', 'Quanto costa?', 'Quanto custa?', 'Wie viel kostet das?'),
  frase('¿Dónde está el baño?', 'Básico', 'Where is the toilet?', 'Où sont les toilettes ?', 'Dov’è il bagno?', 'Onde fica a casa de banho?', 'Wo ist die Toilette?'),
  frase('Una mesa para dos, por favor', 'Comer', 'A table for two, please', 'Une table pour deux, s’il vous plaît', 'Un tavolo per due, per favore', 'Uma mesa para dois, por favor', 'Einen Tisch für zwei, bitte'),
  frase('La carta, por favor', 'Comer', 'The menu, please', 'La carte, s’il vous plaît', 'Il menù, per favore', 'A ementa, por favor', 'Die Speisekarte, bitte'),
  frase('La cuenta, por favor', 'Comer', 'The bill, please', 'L’addition, s’il vous plaît', 'Il conto, per favore', 'A conta, por favor', 'Die Rechnung, bitte'),
  frase('Agua del grifo, por favor', 'Comer', 'Tap water, please', 'Une carafe d’eau, s’il vous plaît', 'Acqua del rubinetto, per favore', 'Água da torneira, por favor', 'Leitungswasser, bitte'),
  frase('¿Lleva carne?', 'Comer', 'Does it have meat in it?', 'Il y a de la viande dedans ?', 'C’è carne?', 'Tem carne?', 'Ist da Fleisch drin?'),
  frase('Tengo alergia a los frutos secos', 'Comer', 'I’m allergic to nuts', 'Je suis allergique aux fruits à coque', 'Ho un’allergia alla frutta secca', 'Tenho alergia a frutos secos', 'Ich habe eine Nussallergie'),
  frase('Estaba muy rico', 'Comer', 'It was delicious', 'C’était délicieux', 'Era buonissimo', 'Estava delicioso', 'Es war sehr lecker'),
  frase('¿Dónde está la estación?', 'Moverse', 'Where is the station?', 'Où est la gare ?', 'Dov’è la stazione?', 'Onde fica a estação?', 'Wo ist der Bahnhof?'),
  frase('Un billete para el centro, por favor', 'Moverse', 'A ticket to the city centre, please', 'Un billet pour le centre-ville, s’il vous plaît', 'Un biglietto per il centro, per favore', 'Um bilhete para o centro, por favor', 'Eine Fahrkarte ins Zentrum, bitte'),
  frase('¿A qué hora sale?', 'Moverse', 'What time does it leave?', 'À quelle heure est le départ ?', 'A che ora parte?', 'A que horas parte?', 'Wann ist die Abfahrt?'),
  frase('Lléveme a esta dirección, por favor', 'Moverse', 'Take me to this address, please', 'Emmenez-moi à cette adresse, s’il vous plaît', 'Mi porti a questo indirizzo, per favore', 'Leve-me a esta morada, por favor', 'Bringen Sie mich bitte zu dieser Adresse'),
  frase('A la izquierda, a la derecha', 'Moverse', 'Left, right', 'À gauche, à droite', 'A sinistra, a destra', 'À esquerda, à direita', 'Links, rechts'),
  frase('Tengo una reserva', 'Hotel', 'I have a reservation', 'J’ai une réservation', 'Ho una prenotazione', 'Tenho uma reserva', 'Ich habe eine Reservierung'),
  frase('¿Está incluido el desayuno?', 'Hotel', 'Is breakfast included?', 'Le petit déjeuner est-il compris ?', 'La colazione è inclusa?', 'O pequeno-almoço está incluído?', 'Ist das Frühstück inbegriffen?'),
  frase('¿Puedo dejar aquí la maleta?', 'Hotel', 'Can I leave my suitcase here?', 'Je peux laisser ma valise ici ?', 'Posso lasciare qui la valigia?', 'Posso deixar aqui a mala?', 'Kann ich meinen Koffer hier lassen?'),
  frase('¿Cuál es la clave del wifi?', 'Hotel', 'What’s the wifi password?', 'Quel est le code du wifi ?', 'Qual è la password del wifi?', 'Qual é a palavra-passe do wifi?', 'Wie ist das WLAN-Passwort?'),
  frase('¡Socorro!', 'Ayuda', 'Help!', 'Au secours !', 'Aiuto!', 'Socorro!', 'Hilfe!'),
  frase('Necesito un médico', 'Ayuda', 'I need a doctor', 'J’ai besoin d’un médecin', 'Ho bisogno di un medico', 'Preciso de um médico', 'Ich brauche einen Arzt'),
  frase('Llame a una ambulancia', 'Ayuda', 'Call an ambulance', 'Appelez une ambulance', 'Chiami un’ambulanza', 'Chame uma ambulância', 'Rufen Sie einen Krankenwagen'),
  frase('¿Dónde está la farmacia más cercana?', 'Ayuda', 'Where is the nearest pharmacy?', 'Où est la pharmacie la plus proche ?', 'Dov’è la farmacia più vicina?', 'Onde fica a farmácia mais próxima?', 'Wo ist die nächste Apotheke?'),
  frase('Me han robado la cartera', 'Ayuda', 'My wallet has been stolen', 'On m’a volé mon portefeuille', 'Mi hanno rubato il portafoglio', 'Roubaram-me a carteira', 'Mein Portemonnaie wurde gestohlen'),
];

// ---------- listas de llevar ----------
const llevar = (seccion, que, para = 'Todo') => ({ que, seccion, para, hecho: false });
const CAMPING = [
  llevar('Dormir', 'Tienda, piquetas y vientos', 'Tienda'), llevar('Dormir', 'Martillo para las piquetas', 'Tienda'), llevar('Dormir', 'Esterilla o colchón hinchable', 'Tienda'), llevar('Dormir', 'Bomba de hinchar', 'Tienda'),
  llevar('Dormir', 'Saco de dormir', 'Tienda Furgoneta'), llevar('Dormir', 'Almohada'), llevar('Dormir', 'Sábanas y toallas', 'Furgoneta Bungaló'), llevar('Dormir', 'Oscurecedores para las ventanas', 'Furgoneta'),
  llevar('Dormir', 'Calzos para nivelar', 'Furgoneta'),
  llevar('Cocinar', 'Hornillo y gas', 'Tienda Furgoneta'), llevar('Cocinar', 'Mechero o cerillas', 'Tienda Furgoneta'), llevar('Cocinar', 'Cazo, sartén y cuchillo', 'Tienda Furgoneta'), llevar('Cocinar', 'Platos, vasos y cubiertos', 'Tienda Furgoneta'),
  llevar('Cocinar', 'Nevera y acumuladores de frío'), llevar('Cocinar', 'Estropajo, jabón y trapo'), llevar('Cocinar', 'Abrelatas y sacacorchos'), llevar('Cocinar', 'Bolsas de basura'), llevar('Cocinar', 'Garrafa de agua', 'Tienda Furgoneta'), llevar('Cocinar', 'Aceite, sal y café'),
  llevar('Campamento', 'Mesa y sillas plegables', 'Tienda Furgoneta'), llevar('Campamento', 'Linterna o frontal, con pilas'), llevar('Campamento', 'Toldo y cuerda', 'Tienda Furgoneta'), llevar('Campamento', 'Alargador de corriente', 'Tienda Furgoneta'), llevar('Campamento', 'Navaja'), llevar('Campamento', 'Baraja o juegos'),
  llevar('Personal', 'DNI y reserva'), llevar('Personal', 'Repelente de mosquitos'), llevar('Personal', 'Crema solar y gorra'), llevar('Personal', 'Botiquín'), llevar('Personal', 'Chanclas para la ducha'), llevar('Personal', 'Neceser y papel higiénico'), llevar('Personal', 'Ropa de abrigo para la noche'), llevar('Personal', 'Chubasquero'), llevar('Personal', 'Cargador y batería externa'),
];
const PLAYA = [
  llevar('', 'Toallas'), llevar('', 'Crema solar'), llevar('', 'Sombrilla'), llevar('', 'Agua fresca'), llevar('', 'Gorra y gafas de sol'), llevar('', 'Algo de comer, fruta'), llevar('', 'Sillas'), llevar('', 'Ropa seca para volver'), llevar('', 'Bolsa para la basura'), llevar('', 'Llaves, móvil y algo de dinero'), llevar('', 'Un libro o las palas'),
  llevar('', 'Cubo, pala y rastrillo', 'ninos'), llevar('', 'Manguitos o chaleco', 'ninos'), llevar('', 'Camiseta de baño para el sol', 'ninos'), llevar('', 'Pañales de agua y toallitas', 'ninos'), llevar('', 'Muda de recambio', 'ninos'),
  llevar('', 'Agua y cuenco del perro', 'perro'), llevar('', 'Correa y bolsitas', 'perro'), llevar('', 'Comprobar que dejan perros', 'perro'),
];
const COCHE = [
  llevar('Mirar', 'Presión de las ruedas, en frío'), llevar('Mirar', 'Dibujo de las ruedas: 1,6 mm como poco'), llevar('Mirar', 'Rueda de repuesto o kit de pinchazos'), llevar('Mirar', 'Nivel de aceite'), llevar('Mirar', 'Refrigerante y líquido de frenos'), llevar('Mirar', 'Agua del limpiaparabrisas y escobillas'), llevar('Mirar', 'Todas las luces'), llevar('Mirar', 'ITV y seguro al día'), llevar('Mirar', 'Depósito lleno o batería cargada'),
  llevar('Llevar', 'Baliza V16 conectada, a mano'), llevar('Llevar', 'Chaleco reflectante, a mano'), llevar('Llevar', 'Carné y permiso de circulación'), llevar('Llevar', 'Teléfono de asistencia del seguro'), llevar('Llevar', 'Cargador del móvil'), llevar('Llevar', 'Agua y algo de comer'), llevar('Llevar', 'Gafas de repuesto, si las usas'),
  llevar('Llevar', 'Sillas de los niños bien ancladas', 'ninos'), llevar('Llevar', 'Parasoles para las ventanas', 'ninos'), llevar('Llevar', 'Bolsas y toallitas por si se marean', 'ninos'),
  llevar('Llevar', 'Cadenas o neumáticos de invierno', 'nieve'), llevar('Llevar', 'Guantes y una manta', 'nieve'), llevar('Llevar', 'Rasqueta para el hielo', 'nieve'), llevar('Mirar', 'Anticongelante', 'nieve'),
];

// ---------- Camino de Santiago: etapas habituales, en kilómetros redondos ----------
const camino = (ruta, ...tramos) => tramos.slice(1).map(([a, km], i) => ({ ruta, de: i ? tramos[i][0] : tramos[0], a, km, hecho: false }));
const DESDE_SARRIA = [['Portomarín', 22], ['Palas de Rei', 25], ['Arzúa', 29], ['O Pedrouzo', 19], ['Santiago', 20]];
const CAMINO = [
  ...camino('Desde Sarria', 'Sarria', ...DESDE_SARRIA),
  ...camino('Portugués, desde Tui', 'Tui', ['O Porriño', 17], ['Redondela', 15], ['Pontevedra', 20], ['Caldas de Reis', 21], ['Padrón', 19], ['Santiago', 25]),
  ...camino('Inglés, desde Ferrol', 'Ferrol', ['Pontedeume', 29], ['Betanzos', 20], ['Hospital de Bruma', 25], ['Sigüeiro', 24], ['Santiago', 16]),
  ...camino('Primitivo, desde Lugo', 'Lugo', ['San Román da Retorta', 19], ['Melide', 28], ['Arzúa', 14], ['O Pedrouzo', 19], ['Santiago', 20]),
  ...camino('Francés entero', 'Saint-Jean-Pied-de-Port', ['Roncesvalles', 24], ['Zubiri', 22], ['Pamplona', 20], ['Puente la Reina', 24], ['Estella', 22], ['Los Arcos', 21], ['Logroño', 28], ['Nájera', 29], ['Santo Domingo de la Calzada', 21], ['Belorado', 22], ['San Juan de Ortega', 24], ['Burgos', 26], ['Hornillos del Camino', 21], ['Castrojeriz', 20], ['Frómista', 25], ['Carrión de los Condes', 19], ['Terradillos de los Templarios', 26], ['Bercianos del Real Camino', 23], ['Mansilla de las Mulas', 26], ['León', 18], ['San Martín del Camino', 25], ['Astorga', 24], ['Foncebadón', 26], ['Ponferrada', 27], ['Villafranca del Bierzo', 24], ['O Cebreiro', 28], ['Triacastela', 21], ['Sarria', 18], ...DESDE_SARRIA),
];

// ---------- provincias, por comunidad ----------
const PROVINCIAS = Object.entries({
  Andalucía: 'Almería, Cádiz, Córdoba, Granada, Huelva, Jaén, Málaga, Sevilla', Aragón: 'Huesca, Teruel, Zaragoza', Asturias: 'Asturias', Baleares: 'Islas Baleares', Canarias: 'Las Palmas, Santa Cruz de Tenerife', Cantabria: 'Cantabria',
  'Castilla y León': 'Ávila, Burgos, León, Palencia, Salamanca, Segovia, Soria, Valladolid, Zamora', 'Castilla-La Mancha': 'Albacete, Ciudad Real, Cuenca, Guadalajara, Toledo', Cataluña: 'Barcelona, Girona, Lleida, Tarragona', 'Ceuta y Melilla': 'Ceuta, Melilla',
  'Comunidad Valenciana': 'Alicante, Castellón, Valencia', Extremadura: 'Badajoz, Cáceres', Galicia: 'A Coruña, Lugo, Ourense, Pontevedra', 'La Rioja': 'La Rioja', Madrid: 'Madrid', Murcia: 'Murcia', Navarra: 'Navarra', 'País Vasco': 'Álava, Bizkaia, Gipuzkoa',
}).flatMap(([comunidad, ps]) => ps.split(', ').map((nombre) => ({ nombre, comunidad, hecho: false })));

// ---------- bingo del coche ----------
const COSAS_DEL_CAMINO = ['🚚 Camión', '🚌 Autobús', '🏍️ Moto', '🚜 Tractor', '🐄 Vaca', '🐑 Oveja', '🐎 Caballo', '🐂 Toro', '🌉 Puente', '🏰 Castillo', '⛽ Surtidor', '⛪ Iglesia', '🚨 Sirena', '🚲 Bici', '🚂 Tren', '✈️ Avión', '🔴 Coche rojo', '🟡 Coche amarillo', '🚐 Caravana', '🌻 Girasoles', '🍇 Viñedo', '🫒 Olivos', '💧 Río', '🚧 Obras', '🐶 Perro', '🐦 Pájaro grande', '🎡 Molino', '🚓 Policía'];

export default [
  {
    id: 'gastos_viaje',
    pide: [
      'Somos Ana, Luis y Marta de viaje: apunta lo que paga cada uno y dinos quién debe a quién',
      'Reparte los gastos del viaje entre los cuatro', 'Cuentas del fin de semana con los amigos', 'Quién tiene que pagar a quién después del viaje',
      'Divide los gastos del grupo', 'Llévanos las cuentas de las vacaciones', 'Un bote para el viaje, que cada uno ponga lo suyo', 'Como Splitwise',
    ],
    para: 'Gastos que paga cada persona de un grupo y quién debe a quién. No sirve para una sola persona ni para dividir una única cuenta.',
    ajusta: { gente: 'quiénes son: [{"nombre":"Ana"}]' },
    invento: EJEMPLOS[0].invento,
    pruebas: [
      {
        con: { gente: ['Eva', 'Iker'] },
        lee: ['Eva', 'Iker', { no: 'Marta' }],
        pasos: [{ envia: 'Apuntar', valores: { que: 'Hotel', euros: 90, paga: 'Eva' } }, { lee: ['90 €', '45 €', 'Iker le da a Eva'] }, { quita: 'Hotel' }, { lee: ['Nadie debe nada'] }],
      },
    ],
  },
  {
    id: 'maleta',
    pide: [
      'Hazme la maleta para una semana en la playa', 'Qué me llevo a Londres cuatro días', 'Lista para no olvidarme nada al hacer el equipaje', 'Me voy a la nieve el fin de semana, ¿qué meto?',
      'Cuántas camisetas y calcetines llevo para cinco días', 'Cosas que hay que meter en la maleta', 'Tengo un viaje de trabajo de dos días y siempre me dejo algo',
    ],
    para: 'Qué meter en la maleta y cuánto de cada cosa según el tipo de viaje y los días, para ir tachando. No pesa el equipaje ni es para ir de camping.',
    ajusta: { tipo: "'Playa', 'Ciudad', 'Montaña', 'Nieve' o 'Trabajo'", dias: 'cuántos días dura', extras: 'cosas concretas que haya dicho que quiere llevar: [{"que":"Cámara de fotos"}]' },
    invento: {
      nombre: 'La maleta', icono: '🧳', resumen: 'Qué llevar y cuánto, según el viaje y los días',
      datos: { tipo: 'Ciudad', dias: 4, extras: [], cosas: MALETA },
      calculos: {
        toca: 'filtra(cosas, de == \'Todo\' o contiene(de, tipo))',
        total: 'cuenta(toca) + cuenta(extras)', dentro: 'cuenta(toca, hecho) + cuenta(extras, hecho)',
      },
      acciones: { vaciar_maleta: [{ cada: 'cosas', haz: [{ pon: 'cosas', fila: 'indice', campo: 'hecho', valor: 'falso' }] }, { cada: 'extras', haz: [{ pon: 'extras', fila: 'indice', campo: 'hecho', valor: 'falso' }] }] },
      cuerpo: { forma: 'medidor', valor: 'dentro', max: 'total', texto: '{dentro}/{total}' },
      pantalla: [
        { tipo: 'opciones', dato: 'tipo', opciones: ['Playa', 'Ciudad', 'Montaña', 'Nieve', 'Trabajo'] },
        { tipo: 'contador', dato: 'dias', etiqueta: 'Días', min: 1, max: 60 },
        { tipo: 'lista', de: 'extras', si: 'cuenta(extras) > 0', texto: '{que}', marca: 'hecho', quitar: true },
        { tipo: 'lista', de: 'toca', texto: '{que}', derecha: "{(dia > 0 ? min(base + techo(dias * dia), tope) : base) > 1 ? '× ' + min(base + techo(dias * dia), tope) : ''}", marca: 'hecho', quitar: true },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra cosa' }], boton: 'Añadir', al_enviar: [{ anade: 'extras', fila: { que: 'que', hecho: 'falso' } }] },
        { tipo: 'boton', texto: 'Empezar otra maleta', haz: 'vaciar_maleta', estilo: 'suave', activo: 'dentro > 0' },
      ],
      como_se_usa: 'Elige el tipo de viaje y los días, y ve tachando lo que metes.',
    },
    pruebas: [
      { con: { tipo: 'Playa', dias: 7, extras: ['Raquetas'] }, lee: ['Mudas de ropa interior · × 8', 'Camisetas · × 7', 'Bañadores · × 3', 'Raquetas', { no: 'Guantes' }, '0/23'], pasos: [{ marca: 'Bañadores' }, { marca: 'Raquetas' }, { lee: ['2/23'] }, { pulsa: 'Empezar otra maleta' }, { lee: ['0/23'] }] },
      { con: { tipo: 'Nieve', dias: 1 }, lee: ['Mudas de ropa interior · × 2', 'Camisetas térmicas · × 2', 'Guantes', { no: 'Bañadores' }], pasos: [{ envia: 'Añadir', valores: { que: 'Cartas' } }, { lee: ['Cartas'] }, { pon: 'Días', valor: 2 }, { lee: ['Mudas de ropa interior · × 3'] }] },
    ],
  },
  {
    id: 'peso_equipaje',
    pide: [
      'No me quiero pasar de los diez kilos de la maleta de mano', 'Suma lo que pesa mi equipaje', 'Cuánto peso me queda para facturar 23 kilos', 'La compañía me deja 8 kilos en cabina, ¿me cabe todo?',
      'Calcular el peso de la maleta', 'Controla los kilos que llevo en el equipaje', 'Me van a cobrar por exceso de peso en el aeropuerto',
    ],
    para: 'Sumar lo que pesa cada cosa del equipaje y ver si cabe en el límite de kilos de la compañía. No dice qué llevar.',
    ajusta: { limite: 'kilos que dejan llevar', cosas: 'lo que lleva y sus kilos: [{"que":"Maleta vacía","kilos":2.5}]' },
    invento: {
      nombre: 'Peso del equipaje', icono: '⚖️', resumen: 'Suma los kilos y avisa si te pasas',
      datos: { limite: 10, cosas: [] },
      calculos: { peso: 'suma(cosas, kilos)', queda: 'redondea(limite - peso, 2)' },
      acciones: { apuntado: [{ si: 'queda < 0', haz: [{ di: 'Te pasas {num(-queda)} kilos' }, { suena: 'mal' }] }] },
      cuerpo: { forma: 'medidor', valor: 'peso', max: 'limite', texto: '{num(peso)} kg' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{queda < 0 ? 'Te pasas ' + num(-queda) + ' kg' : queda == 0 ? 'Justo en el límite' : 'Te quedan ' + num(queda) + ' kg'}", tono: "queda < 0 ? 'coral' : 'verde'" },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'kilos', etiqueta: 'Kilos', tipo: 'numero' }], boton: 'Meter', en: 'cosas', al_enviar: 'apuntado' },
        { tipo: 'lista', de: 'ordena(cosas, -kilos)', texto: '{que}', derecha: '{num(kilos)} kg', quitar: true, vacia: 'Empieza por la maleta vacía, que también pesa' },
        { tipo: 'contador', dato: 'limite', etiqueta: 'Kilos que te dejan', min: 1, max: 100 },
      ],
      como_se_usa: 'Pesa cada cosa en la báscula de casa y dime «la chaqueta, un kilo y medio».',
    },
    pruebas: [
      { con: { limite: 8, cosas: [{ que: 'Maleta', kilos: 2.4 }] }, lee: ['Te quedan 5,6 kg'], pasos: [{ envia: 'Meter', valores: { que: 'Libros', kilos: 6 } }, { lee: ['Te pasas 0,4 kg', '8,4 kg', { efecto: 'di' }] }, { quita: 'Libros' }, { envia: 'Meter', valores: { que: 'Ropa', kilos: '5,6' } }, { lee: ['Justo en el límite'] }] },
      { lee: ['Te quedan 10 kg', 'Empieza por la maleta vacía'], pasos: [{ pon: 'Kilos que te dejan', valor: 23 }, { lee: ['Te quedan 23 kg'] }] },
    ],
  },
  {
    id: 'cosas_avion',
    pide: [
      'Qué puedo llevar en el avión', '¿Puedo subir una batería externa a la cabina?', 'Me dejan pasar unas tijeras por el control del aeropuerto', 'Cuántos líquidos se pueden llevar en la maleta de mano',
      'Qué está prohibido en el avión', 'Puedo facturar el mechero', 'Dudas con el equipaje de cabina y el facturado',
    ],
    para: 'Consultar si una cosa puede ir en la cabina del avión o en la maleta facturada. No suma pesos.',
    ajusta: { busco: 'una palabra de lo que pregunta: «tijeras», «batería», «líquidos»' },
    invento: {
      nombre: '¿Va en el avión?', icono: '✈️', resumen: 'Qué puede ir en cabina y qué en la maleta facturada',
      datos: { busco: '', cosas: AVION },
      calculos: { salen: "filtra(cosas, vacio(recorta(busco)) o contiene(que + ' ' + nota, recorta(busco)))" },
      cuerpo: { forma: 'emoji', emoji: '✈️' },
      pantalla: [
        { tipo: 'campo', dato: 'busco', etiqueta: 'Qué buscas', pista: 'Batería, tijeras, crema…' },
        { tipo: 'repite', de: 'salen', vacia: 'Eso no lo tengo. Pregúntaselo a la compañía.', piezas: [
          { tipo: 'grupo', titulo: '{que}', piezas: [
            { tipo: 'fila', piezas: [
              { tipo: 'texto', texto: "Cabina: {cabina}", tono: "cabina == 'sí' ? 'verde' : cabina == 'no' ? 'coral' : 'amarillo'" },
              { tipo: 'texto', texto: "Facturada: {bodega}", tono: "bodega == 'sí' ? 'verde' : bodega == 'no' ? 'coral' : 'amarillo'" },
            ] },
            { tipo: 'texto', estilo: 'nota', texto: '{nota}' },
          ] },
        ] },
      ],
      como_se_usa: 'Escribe la cosa que te preocupa. Son las normas de Europa; cada compañía puede pedir algo más.',
    },
    pruebas: [
      { con: { busco: 'batería' }, lee: ['Batería externa', 'Cabina: sí', 'Facturada: no', { no: 'Mechero' }], pasos: [{ pon: 'Qué buscas', valor: 'piano' }, { lee: ['Eso no lo tengo'] }, { pon: 'Qué buscas', valor: '' }, { lee: ['Mechero', 'Tijeras'] }] },
    ],
  },
  {
    id: 'itinerario',
    pide: [
      'Organiza el viaje a Roma por días', 'Plan de lo que vamos a hacer cada día de las vacaciones', 'Un itinerario de cinco días', 'Apunta que el martes a las diez vamos al museo',
      'Agenda del viaje con horas', 'Qué toca hoy en el viaje', 'Planifica una escapada de fin de semana, día 1 y día 2',
    ],
    para: 'Los planes de un viaje repartidos por días y horas. No es para guardar reservas con su código ni una lista suelta de sitios.',
    ajusta: { dias: 'cuántos días dura', salida: 'primer día, AAAA-MM-DD', planes: 'lo que ya tenga pensado: [{"dia":1,"hora":"10:00","que":"Coliseo"}]; hora puede ir vacía' },
    invento: {
      nombre: 'Plan del viaje', icono: '🗺️', resumen: 'Qué hacer cada día, por horas',
      datos: { dias: 3, dia_visto: 1, salida: '', planes: [] },
      calculos: { ver: 'min(dia_visto, dias)', hoy_toca: "ordena(filtra(planes, dia == ver), hora == '' ? '99' : hora)", hechos: 'cuenta(hoy_toca, hecho)' },
      acciones: {
        dia_siguiente: [{ si: 'ver < dias', haz: [{ pon: 'dia_visto', valor: 'ver + 1' }] }],
        dia_anterior: [{ si: 'ver > 1', haz: [{ pon: 'dia_visto', valor: 'ver - 1' }] }],
      },
      cuerpo: { forma: 'texto', texto: 'Día {ver}' },
      pantalla: [
        { tipo: 'fila', piezas: [
          { tipo: 'boton', texto: '‹ Anterior', haz: 'dia_anterior', activo: 'ver > 1' },
          { tipo: 'boton', texto: 'Siguiente ›', haz: 'dia_siguiente', activo: 'ver < dias' },
        ] },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'El día', piezas: [
            { tipo: 'texto', si: "salida != ''", texto: '{fecha(suma_dias(salida, ver - 1))}', tono: 'suave' },
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Plan' }, { id: 'hora', etiqueta: 'Hora', tipo: 'hora', obligatorio: false }], boton: 'Añadir a este día', al_enviar: [{ anade: 'planes', fila: { dia: 'ver', hora: 'hora', que: 'que', hecho: 'falso' } }] },
            { tipo: 'lista', de: 'hoy_toca', texto: '{que}', derecha: '{hora}', marca: 'hecho', quitar: true, vacia: 'Este día está libre' },
          ] },
          { titulo: 'Todo', piezas: [
            { tipo: 'lista', de: "ordena(filtra(planes, dia <= dias), dia * 10000 + (hora == '' ? 9999 : minutos_entre('00:00', hora)))", texto: '{que}', detalle: 'Día {dia}', derecha: '{hora}', marca: 'hecho', quitar: true, vacia: 'Todavía no hay planes' },
          ] },
          { titulo: 'Fechas', piezas: [
            { tipo: 'contador', dato: 'dias', etiqueta: 'Días de viaje', min: 1, max: 60 },
            { tipo: 'campo', dato: 'salida', formato: 'fecha', etiqueta: 'Primer día' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «el día dos, a las diez, el museo» y lo pongo en su sitio.',
    },
    pruebas: [
      { con: { dias: 2, salida: '2027-05-01', planes: [{ dia: 1, hora: '17:00', que: 'Trastevere' }, { dia: 1, hora: '10:00', que: 'Coliseo' }, { dia: 2, que: 'Vaticano' }] }, lee: ['Día 1', '1 may', '1. [ ] Coliseo · 10:00', '2. [ ] Trastevere'],
        pasos: [{ pulsa: 'Siguiente ›' }, { envia: 'Añadir a este día', valores: { que: 'Paseo en barca', hora: '09:30' } }, { lee: ['Día 2', '2 may', '1. [ ] Paseo en barca · 09:30', '2. [ ] Vaticano', '[Siguiente ›] (apagado)'] }] },
      { lee: ['Este día está libre', { no: 'lunes' }] },
    ],
  },
  {
    id: 'cuenta_atras_vacaciones',
    pide: [
      'Cuánto falta para las vacaciones', 'Cuenta atrás para el viaje a Menorca el 3 de agosto', 'Días que quedan para irnos', 'Cuántos fines de semana quedan hasta el viaje',
      'Cuántos días de trabajo me quedan antes de vacaciones', 'Un contador de días para el viaje', 'Tengo unas ganas de irme de vacaciones que no veas, ¿cuándo toca?',
    ],
    para: 'Cuenta atrás en días hasta un viaje o las vacaciones. No es para cumpleaños.',
    ajusta: { salida: 'día en que se va, AAAA-MM-DD', vuelta: 'día en que vuelve, AAAA-MM-DD, si lo dice', destino: 'a dónde va' },
    invento: {
      nombre: 'Cuenta atrás', icono: '🏖️', resumen: 'Los días que faltan para irte',
      datos: { salida: '', vuelta: '', destino: '' },
      calculos: {
        faltan: "salida == '' ? 0 : dias_entre(hoy(), salida)",
        dias_que_vienen: 'faltan > 0 ? mapa(rango(0, faltan - 1), dia_semana(suma_dias(hoy(), fila))) : []',
        sabados: "cuenta(dias_que_vienen, fila == 'sábado')", trabajo: "cuenta(dias_que_vienen, fila != 'sábado' y fila != 'domingo')",
        fuera_de_casa: "salida != '' y vuelta != '' y vuelta >= salida ? dias_entre(salida, vuelta) + 1 : 0",
        de_viaje: "salida != '' y faltan <= 0 y vuelta != '' y hoy() <= vuelta",
        donde: "recorta(destino) == '' ? 'irte' : 'irte a ' + destino",
      },
      cuerpo: { forma: 'texto', texto: "{salida == '' ? '?' : faltan > 0 ? faltan : faltan == 0 ? '¡Hoy!' : de_viaje ? '¡Ya!' : '✓'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{salida == '' ? '¿Qué día te vas?' : faltan > 1 ? 'días para ' + donde : faltan == 1 ? 'día para ' + donde : faltan == 0 ? '¡Buen viaje!' : de_viaje ? '¡Disfruta, estás de viaje!' : 'Ese viaje ya pasó'}", tono: 'luz' },
        { tipo: 'fila', si: 'faltan > 0', piezas: [
          { tipo: 'cifra', valor: 'trabajo', etiqueta: 'De lunes a viernes' }, { tipo: 'cifra', valor: 'sabados', etiqueta: 'Fines de semana' },
          { tipo: 'cifra', si: 'fuera_de_casa > 0', valor: 'fuera_de_casa', etiqueta: 'Días de viaje' },
        ] },
        { tipo: 'fila', piezas: [{ tipo: 'campo', dato: 'salida', formato: 'fecha', etiqueta: 'Te vas' }, { tipo: 'campo', dato: 'vuelta', formato: 'fecha', etiqueta: 'Vuelves' }] },
        { tipo: 'campo', dato: 'destino', etiqueta: 'A dónde', pista: 'La playa, Lisboa…' },
      ],
      como_se_usa: 'Dime qué día te vas y te cuento lo que falta.',
    },
    pruebas: [
      { con: { salida: '$hoy+14', vuelta: '$hoy+20', destino: 'Menorca' }, lee: ['cuerpo: texto 14', 'días para irte a Menorca', 'De lunes a viernes: 10', 'Fines de semana: 2', 'Días de viaje: 7'], pasos: [{ pon: 'Te vas', valor: '2020-01-01' }, { pon: 'Vuelves', valor: '2020-01-08' }, { lee: ['Ese viaje ya pasó'] }] },
      { con: { salida: '$hoy+1' }, lee: ['día para irte'] },
      { con: { salida: '$hoy-2', vuelta: '$hoy+2' }, lee: ['estás de viaje'] },
      { lee: ['¿Qué día te vas?'] },
    ],
  },
  {
    id: 'gasolina_viaje',
    pide: [
      'Cuánto nos cuesta la gasolina a cada uno', 'Vamos cuatro en coche a Valencia, 350 kilómetros, ¿a cuánto salimos?', 'Coste del viaje en coche con peajes', 'Calcula el gasoil de ida y vuelta',
      'Mi coche gasta 6 litros a los cien, ¿qué me cuesta ir a Burgos?', 'Repartir la gasolina entre los que vamos', 'Me sale más barato ir en coche',
    ],
    para: 'Lo que cuesta un viaje en coche (combustible y peajes) y a cuánto sale por persona. No calcula la hora de llegada.',
    ajusta: { km: 'kilómetros de ida', ida_vuelta: 'true si es ida y vuelta', consumo: 'litros a los 100 km', precio: 'euros por litro', peajes: 'euros de peajes y aparcamiento, en total', personas: 'cuántos pagan' },
    invento: {
      nombre: 'Gasolina del viaje', icono: '⛽', resumen: 'Lo que cuesta ir en coche y a cuánto sale cada uno',
      datos: { km: 100, ida_vuelta: true, consumo: 6.5, precio: 1.5, peajes: 0, personas: 1 },
      calculos: { recorrido: 'max(0, km) * (ida_vuelta ? 2 : 1)', litros: 'recorrido * max(0, consumo) / 100', gasolina: 'litros * max(0, precio)', total: 'gasolina + max(0, peajes)', cada_uno: 'total / max(1, personas)' },
      cuerpo: { forma: 'texto', texto: '{euros(cada_uno)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{personas > 1 ? 'por persona' : 'en total'}", tono: 'luz' },
        { tipo: 'fila', piezas: [
          { tipo: 'cifra', valor: 'euros(total)', etiqueta: 'Total', si: 'personas > 1' },
          { tipo: 'cifra', valor: 'redondea(litros, 1)', etiqueta: 'Litros' }, { tipo: 'cifra', valor: 'num(recorrido)', etiqueta: 'Kilómetros' },
        ] },
        { tipo: 'fila', piezas: [{ tipo: 'campo', dato: 'km', formato: 'numero', etiqueta: 'Kilómetros de ida' }, { tipo: 'campo', dato: 'precio', formato: 'numero', etiqueta: 'Euros por litro' }] },
        { tipo: 'interruptor', dato: 'ida_vuelta', etiqueta: 'Ida y vuelta' },
        { tipo: 'contador', dato: 'personas', etiqueta: 'Personas que pagan', min: 1, max: 9 },
        { tipo: 'contador', dato: 'consumo', etiqueta: 'Litros a los 100 km', min: 0, max: 30, paso: 0.5 },
        { tipo: 'contador', dato: 'peajes', etiqueta: 'Euros de peajes', min: 0, max: 2000, paso: 5 },
      ],
      como_se_usa: 'Dime los kilómetros, lo que gasta tu coche y a cómo está la gasolina.',
    },
    pruebas: [
      { con: { km: 350, ida_vuelta: true, consumo: 6, precio: 1.6, peajes: 20, personas: 4 }, lee: ['21,80 €', 'por persona', 'Total: 87,20 €', 'Litros: 42', 'Kilómetros: 700'], pasos: [{ pon: 'Ida y vuelta' }, { lee: ['13,40 €', 'Total: 53,60 €'] }, { pon: 'Personas que pagan', valor: 1 }, { lee: ['53,60 €', 'en total'] }] },
      { con: { km: 0 }, lee: ['0 €'] },
    ],
  },
  {
    id: 'hora_de_salir',
    pide: [
      'A qué hora tengo que salir de casa', 'Mi vuelo sale a las 10:40, ¿cuándo salgo?', 'A qué hora me levanto para coger el tren de las ocho', 'Tengo que estar en el aeropuerto dos horas antes, calcula cuándo me voy',
      'Que no se me escape el avión mañana', 'Cuándo salgo para llegar a tiempo', 'Tengo cita a las cinco y tardo cuarenta minutos',
    ],
    para: 'Calcular hacia atrás a qué hora levantarse y salir de casa para llegar a tiempo a un vuelo, tren, autobús o cita. No calcula cuándo llegas si sales ya.',
    ajusta: { hora_fija: 'hora del vuelo, tren o cita, HH:MM', que: "'Vuelo', 'Vuelo largo' (fuera de Europa), 'Tren', 'Autobús' o 'Cita'", camino: 'minutos que se tarda en llegar', prepararse: 'minutos desde que se levanta hasta que sale' },
    invento: {
      nombre: 'Hora de salir', icono: '⏰', resumen: 'Cuándo levantarte y salir de casa para llegar a tiempo',
      datos: { hora_fija: '10:00', que: 'Vuelo', camino: 30, margen: 10, prepararse: 45, tipos: [{ cual: 'Vuelo', antes: 120, lugar: 'al aeropuerto' }, { cual: 'Vuelo largo', antes: 180, lugar: 'al aeropuerto' }, { cual: 'Tren', antes: 30, lugar: 'a la estación' }, { cual: 'Autobús', antes: 20, lugar: 'a la estación' }, { cual: 'Cita', antes: 5, lugar: 'al sitio' }] },
      calculos: {
        tipo: 'busca(tipos, cual == que)', antes_de: 'tipo == nada ? 0 : tipo.antes', atras: 'antes_de + camino + margen',
        salir: 'suma_minutos(hora_fija, -atras)', levantarse: 'suma_minutos(salir, -prepararse)', llegar: 'suma_minutos(hora_fija, -antes_de)',
        vispera: "minutos_entre('00:00', hora_fija) < atras",
      },
      acciones: { avisame: [{ avisa: 'Es hora de salir de casa', minutos: 'minutos_entre(hora(), salir)' }, { di: 'Te aviso a las {salir}' }] },
      cuerpo: { forma: 'texto', texto: "{hora_fija == '' ? '¿?' : salir}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{hora_fija == '' ? '¿A qué hora es?' : vispera ? 'Sal de casa el día antes' : 'Sal de casa'}", tono: 'luz' },
        { tipo: 'opciones', dato: 'que', opciones: 'tipos.cual' },
        { tipo: 'fila', piezas: [{ tipo: 'campo', dato: 'hora_fija', formato: 'hora', etiqueta: 'A qué hora es' }, { tipo: 'campo', dato: 'camino', formato: 'numero', etiqueta: 'Minutos de camino' }] },
        { tipo: 'lista', si: "hora_fija != ''", de: "[['Levántate', levantarse], ['Llegas ' + (tipo == nada ? '' : tipo.lugar), suma_minutos(llegar, -margen)], [que, hora_fija]]", texto: '{fila[0]}', derecha: '{fila[1]}' },
        { tipo: 'boton', texto: 'Avísame para salir', haz: 'avisame', activo: "hora_fija != ''" },
        { tipo: 'grupo', titulo: 'Tiempos, en minutos', piezas: [
          { tipo: 'repite', de: 'filtra(tipos, cual == que)', piezas: [{ tipo: 'contador', dato: 'fila.antes', etiqueta: 'Estar allí antes', min: 0, max: 300, paso: 5 }] },
          { tipo: 'contador', dato: 'margen', etiqueta: 'Por si hay atasco', min: 0, max: 120, paso: 5 },
          { tipo: 'contador', dato: 'prepararse', etiqueta: 'En prepararte', min: 0, max: 240, paso: 5 },
        ] },
      ],
      como_se_usa: 'Dime a qué hora sale y cuánto tardas en llegar.',
    },
    pruebas: [
      { con: { hora_fija: '10:40', que: 'Vuelo', camino: 45 }, lee: ['cuerpo: texto 07:45', 'Levántate · 07:00', 'Llegas al aeropuerto · 08:30', 'Vuelo · 10:40'], pasos: [{ pon: 'Por si hay atasco', valor: 0 }, { lee: ['cuerpo: texto 07:55'] }, { pulsa: 'Avísame para salir' }, { lee: [{ efecto: 'avisa' }] }] },
      { con: { hora_fija: '01:00', que: 'Vuelo largo', camino: 20 }, lee: ['cuerpo: texto 21:30', 'el día antes'], pasos: [{ accion: 'avisame' }] },
      { con: { hora_fija: '17:00', que: 'Cita', camino: 40 }, lee: ['cuerpo: texto 16:05'], pasos: [{ pon: 'Estar allí antes', valor: 15 }, { lee: ['cuerpo: texto 15:55'] }] },
    ],
  },
  {
    id: 'hora_de_llegada',
    pide: [
      'Si salgo ahora, a qué hora llego', 'Son 420 kilómetros, ¿cuánto se tarda en coche?', 'A qué hora llegamos al pueblo saliendo a las cinco', 'Tiempo de viaje contando las paradas',
      'Cuántas horas de carretera hasta Cádiz', 'Calcula la llegada con dos descansos', 'Tenemos seis horas de coche, ¿para cuándo estaremos allí?',
    ],
    para: 'Calcular a qué hora se llega en coche sabiendo cuándo se sale, con las paradas. No calcula cuándo hay que salir para llegar a tiempo ni lo que cuesta.',
    ajusta: { por: "'Kilómetros' si dice la distancia, 'Tiempo' si dice cuánto se tarda", km: 'kilómetros', horas: 'horas de viaje sin paradas, si las dice (3.5 son tres y media)', salida: 'hora de salir, HH:MM; vacía es ahora mismo', velocidad: 'media en km/h', descanso: 'minutos de cada parada' },
    invento: {
      nombre: 'Hora de llegada', icono: '🏁', resumen: 'A qué hora llegas, contando las paradas',
      datos: { por: 'Kilómetros', km: 300, horas: 3, salida: '', velocidad: 100, cada: 2, descanso: 15 },
      calculos: {
        al_volante: "redondea(por == 'Tiempo' ? max(0, horas) * 60 : max(0, km) / max(1, velocidad) * 60)",
        paradas: 'al_volante > 0 ? techo(al_volante / (max(1, cada) * 60)) - 1 : 0', viaje: 'al_volante + paradas * descanso',
        sales: "salida == '' ? hora() : salida", llegas: 'suma_minutos(sales, viaje)', otro_dia: "suelo((minutos_entre('00:00', sales) + viaje) / 1440)",
      },
      cuerpo: { forma: 'texto', texto: '{llegas}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "Llegas{otro_dia == 1 ? ' al día siguiente' : otro_dia > 1 ? ' ' + otro_dia + ' días después' : ''}", tono: 'luz' },
        { tipo: 'fila', piezas: [{ tipo: 'cifra', valor: "suelo(viaje / 60) + ' h ' + resto(viaje, 60)", etiqueta: 'De viaje' }, { tipo: 'cifra', valor: 'paradas', etiqueta: 'Paradas' }] },
        { tipo: 'opciones', dato: 'por', opciones: ['Kilómetros', 'Tiempo'] },
        { tipo: 'fila', piezas: [
          { tipo: 'campo', si: "por != 'Tiempo'", dato: 'km', formato: 'numero', etiqueta: 'Kilómetros' }, { tipo: 'campo', si: "por == 'Tiempo'", dato: 'horas', formato: 'numero', etiqueta: 'Horas de coche' },
          { tipo: 'campo', dato: 'salida', formato: 'hora', etiqueta: 'Sales (vacío, ya)' },
        ] },
        { tipo: 'contador', si: "por != 'Tiempo'", dato: 'velocidad', etiqueta: 'Velocidad media', min: 10, max: 130, paso: 5 },
        { tipo: 'contador', dato: 'cada', etiqueta: 'Horas entre paradas', min: 1, max: 10 },
        { tipo: 'contador', dato: 'descanso', etiqueta: 'Minutos por parada', min: 0, max: 180, paso: 5 },
      ],
      como_se_usa: 'Dime los kilómetros o las horas de coche, y cuándo sales.',
    },
    pruebas: [
      { con: { km: 420, salida: '17:00', velocidad: 105 }, lee: ['texto 21:15', 'De viaje: 4 h 15', 'Paradas: 1'], pasos: [{ pon: 'Minutos por parada', valor: 30 }, { lee: ['texto 21:30'] }, { pon: 'Sales (vacío, ya)', valor: '22:00' }, { lee: ['texto 02:30', 'al día siguiente'] }] },
      { con: { por: 'Tiempo', horas: '6,5', salida: '08:00' }, lee: ['texto 15:15', 'Paradas: 3'] },
      { con: { km: 0 }, lee: ['texto 12:00', 'Paradas: 0'] },
    ],
  },
  {
    id: 'diferencia_horaria',
    pide: [
      'Qué hora es ahora en Nueva York', 'Diferencia horaria con Japón', 'Cuántas horas de diferencia hay con México', 'A qué hora puedo llamar a mi hermana, que vive en Argentina',
      'Mi hijo está en Australia, ¿qué hora tiene?', 'Si aquí son las seis, qué hora es en Los Ángeles', 'Reloj mundial de varias ciudades',
    ],
    para: 'Qué hora es en otra ciudad del mundo, cuántas horas hay de diferencia con la península y cuándo es buen momento para llamar.',
    ajusta: { ciudad: "una de estas, tal cual: 'Atenas', 'Bangkok', 'Bogotá', 'Buenos Aires', 'Canarias', 'Ciudad de México', 'Delhi', 'Dubái', 'Estambul', 'Lima', 'Londres', 'Los Ángeles', 'Miami', 'Nueva York', 'Pekín', 'Punta Cana', 'Santiago de Chile', 'São Paulo', 'Seúl', 'Sídney', 'Singapur', 'Tokio'", hora_aqui: 'hora de España que quiere comparar, HH:MM; vacía es ahora' },
    invento: {
      nombre: 'Hora en el mundo', icono: '🌍', resumen: 'Qué hora es allí y cuándo llamar',
      datos: {
        ciudad: 'Nueva York', hora_aqui: '', dia: '', semana: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
        ciudades: [['Atenas', 2, 'europa'], ['Bangkok', 7, ''], ['Bogotá', -5, ''], ['Buenos Aires', -3, ''], ['Canarias', 0, 'europa'], ['Ciudad de México', -6, ''], ['Delhi', 5.5, ''], ['Dubái', 4, ''], ['Estambul', 3, ''], ['Lima', -5, ''], ['Londres', 0, 'europa'], ['Los Ángeles', -8, 'eeuu'], ['Miami', -5, 'eeuu'], ['Nueva York', -5, 'eeuu'], ['Pekín', 8, ''], ['Punta Cana', -4, ''], ['Santiago de Chile', -4, 'chile'], ['São Paulo', -3, ''], ['Seúl', 9, ''], ['Sídney', 10, 'australia'], ['Singapur', 8, ''], ['Tokio', 9, '']].map(([nombre, horas, verano]) => ({ nombre, horas, verano })),
      },
      calculos: {
        fecha_aqui: "dia == '' ? hoy() : dia", a: 'ano(fecha_aqui)',
        // el último domingo de un mes, contando hacia atrás desde su último día; el primero o el segundo, hacia delante
        verano_europa: "fecha_aqui >= suma_dias(a + '-03-31', -posicion(semana, fila == dia_semana(a + '-03-31'))) y fecha_aqui < suma_dias(a + '-10-31', -posicion(semana, fila == dia_semana(a + '-10-31')))",
        verano_eeuu: "fecha_aqui >= suma_dias(a + '-03-14', -posicion(semana, fila == dia_semana(a + '-03-14'))) y fecha_aqui < suma_dias(a + '-11-07', -posicion(semana, fila == dia_semana(a + '-11-07')))",
        verano_chile: "no (fecha_aqui >= suma_dias(a + '-04-08', -posicion(semana, fila == dia_semana(a + '-04-08'))) y fecha_aqui < suma_dias(a + '-09-08', -posicion(semana, fila == dia_semana(a + '-09-08'))))",
        verano_australia: "no (fecha_aqui >= suma_dias(a + '-04-07', -posicion(semana, fila == dia_semana(a + '-04-07'))) y fecha_aqui < suma_dias(a + '-10-07', -posicion(semana, fila == dia_semana(a + '-10-07'))))",
        sitio: 'busca(ciudades, nombre == ciudad)',
        alli: "sitio == nada ? 1 : sitio.horas + ((sitio.verano == 'europa' y verano_europa) o (sitio.verano == 'eeuu' y verano_eeuu) o (sitio.verano == 'chile' y verano_chile) o (sitio.verano == 'australia' y verano_australia) ? 1 : 0)",
        dif: 'alli - (verano_europa ? 2 : 1)', aqui: "hora_aqui == '' ? hora() : hora_aqui", son: 'suma_minutos(aqui, dif * 60)',
        salto: "suelo((minutos_entre('00:00', aqui) + dif * 60) / 1440)",
        buenas: "filtra(rango(8, 23), suma_minutos('00:00', fila * 60 + dif * 60) >= '09:00' y suma_minutos('00:00', fila * 60 + dif * 60) <= '22:00')",
      },
      cuerpo: { forma: 'texto', texto: '{son}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "En {ciudad}{salto > 0 ? ', ya mañana' : salto < 0 ? ', aún ayer' : ''}", tono: 'luz' },
        { tipo: 'fila', piezas: [
          { tipo: 'cifra', valor: 'aqui', etiqueta: 'En la península' },
          { tipo: 'cifra', valor: "dif == 0 ? 'Igual' : num(abs(dif)) + ' h'", etiqueta: "{dif < 0 ? 'Allí es antes' : dif > 0 ? 'Allí es después' : 'Diferencia'}" },
        ] },
        { tipo: 'texto', texto: "{cuenta(buenas) == 0 ? 'Mala combinación para llamar' : 'Buenas horas para llamar desde aquí: de ' + buenas[0] + ':00 a ' + buenas[-1] + ':00'}", tono: 'verde' },
        { tipo: 'opciones', dato: 'ciudad', opciones: 'ciudades.nombre' },
        { tipo: 'fila', piezas: [{ tipo: 'campo', dato: 'hora_aqui', formato: 'hora', etiqueta: 'Otra hora de aquí' }, { tipo: 'campo', dato: 'dia', formato: 'fecha', etiqueta: 'Otro día' }] },
      ],
      como_se_usa: 'Elige la ciudad. Ya cuento el cambio de hora de verano de cada sitio.',
    },
    pruebas: [
      { con: { ciudad: 'Tokio', hora_aqui: '18:00' }, pasos: [{ pon: 'Otro día', valor: '2027-01-15' }, { lee: ['texto 02:00', '8 h', 'ya mañana', 'de 8:00 a 14:00'] }, { pon: 'Otro día', valor: '2027-07-15' }, { lee: ['texto 01:00', '7 h'] }] },
      { con: { ciudad: 'Nueva York', hora_aqui: '12:00' }, pasos: [{ pon: 'Otro día', valor: '2027-03-13' }, { lee: ['texto 06:00', '6 h'] }, { pon: 'Otro día', valor: '2027-03-20' }, { lee: ['texto 07:00', '5 h'] }, { pon: 'Otro día', valor: '2027-03-28' }, { lee: ['texto 06:00'] }, { pon: 'Otro día', valor: '2027-11-01' }, { lee: ['5 h'] }] },
      { con: { ciudad: 'Londres', hora_aqui: '00:30' }, lee: ['texto 23:30', 'aún ayer', '1 h'] },
      { con: { ciudad: 'Sídney', hora_aqui: '10:00' }, pasos: [{ pon: 'Otro día', valor: '2027-01-10' }, { lee: ['10 h', 'texto 20:00'] }, { pon: 'Otro día', valor: '2027-07-10' }, { lee: ['8 h'] }] },
      { con: { ciudad: 'Santiago de Chile', hora_aqui: '12:00' }, pasos: [{ pon: 'Otro día', valor: '2027-01-10' }, { lee: ['4 h', 'texto 08:00'] }, { pon: 'Otro día', valor: '2027-07-10' }, { lee: ['6 h'] }] },
      { con: { ciudad: 'Delhi', hora_aqui: '12:00' }, pasos: [{ pon: 'Otro día', valor: '2027-01-10' }, { lee: ['4,5 h', 'texto 16:30'] }] },
    ],
  },
  {
    id: 'presupuesto_viaje',
    pide: [
      'Tengo 800 euros para el viaje, ayúdame a no pasarme', 'Presupuesto de las vacaciones', 'Cuánto puedo gastar al día en el viaje', 'Controla lo que llevo gastado en Lisboa',
      'Apunta mis gastos de vacaciones por tipo', 'Cuánto dinero me queda para lo que falta de viaje', 'No quiero gastar más de cien euros al día fuera de casa',
    ],
    para: 'El presupuesto de un viaje: lo gastado, lo que queda y cuánto se puede gastar cada día. No reparte entre varias personas.',
    ajusta: { tope: 'euros en total para el viaje', dias: 'cuántos días dura', gastos: 'lo ya gastado: [{"que":"Vuelos","euros":120,"tipo":"Transporte"}]; tipo: Comida, Alojamiento, Transporte, Visitas, Compras u Otros' },
    invento: {
      nombre: 'Presupuesto del viaje', icono: '💶', resumen: 'Lo que llevas gastado y lo que puedes gastar al día',
      datos: { tope: 500, dias: 5, dia: 1, gastos: [], tipos: ['Comida', 'Alojamiento', 'Transporte', 'Visitas', 'Compras', 'Otros'] },
      calculos: { gastado: 'suma(gastos, euros)', queda: 'tope - gastado', dias_que_faltan: 'max(1, dias - dia + 1)', al_dia: 'max(0, queda) / dias_que_faltan' },
      acciones: {
        dia_siguiente: [{ si: 'dia < dias', haz: [{ pon: 'dia', valor: 'dia + 1' }] }],
        apuntado: [{ si: 'queda < 0', haz: [{ di: 'Te has pasado {euros(-queda)}' }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'gastado', max: 'tope', texto: '{euros(gastado)}' },
      pantalla: [
        { tipo: 'fila', piezas: [
          { tipo: 'cifra', valor: 'euros(abs(queda))', etiqueta: "{queda < 0 ? 'Te has pasado' : 'Te quedan'}", tono: "queda < 0 ? 'coral' : 'luz'" },
          { tipo: 'cifra', valor: 'euros(al_dia)', etiqueta: 'Puedes al día' },
        ] },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Gastos', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Qué' }, { id: 'euros', etiqueta: 'Euros', tipo: 'numero' }, { id: 'tipo', etiqueta: 'Tipo', tipo: 'opciones', opciones: 'tipos', inicial: "'Comida'" }], boton: 'Apuntar', en: 'gastos', al_enviar: 'apuntado' },
            { tipo: 'lista', de: 'invierte(gastos)', texto: '{que}', detalle: '{tipo}', derecha: '{euros(euros)}', quitar: true, vacia: 'Apunta el primer gasto' },
          ] },
          { titulo: 'En qué', piezas: [
            { tipo: 'grafico', forma: 'barras', de: 'tipos', etiqueta: '{fila}', valor: 'suma(filtra(gastos, tipo == fuera), euros)', texto: '{euros(suma(filtra(gastos, tipo == fuera), euros))}' },
          ] },
          { titulo: 'Ajustes', piezas: [
            { tipo: 'campo', dato: 'tope', formato: 'numero', etiqueta: 'Euros para el viaje' },
            { tipo: 'contador', dato: 'dias', etiqueta: 'Días de viaje', min: 1, max: 90 },
            { tipo: 'contador', dato: 'dia', etiqueta: 'Vas por el día', min: 1, max: 'dias' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «doce euros en la comida» y te digo lo que te queda por día.',
    },
    pruebas: [
      { con: { tope: 800, dias: 4, gastos: [{ que: 'Vuelos', euros: 200, tipo: 'Transporte' }] }, lee: ['Te quedan: 600 €', 'Puedes al día: 150 €', 'Transporte 200 €'],
        pasos: [{ envia: 'Apuntar', valores: { que: 'Cena', euros: '37,50', tipo: 'Comida' } }, { accion: 'dia_siguiente' }, { lee: ['562,50 €', 'Puedes al día: 187,50 €', 'Comida 37,50 €'] }, { envia: 'Apuntar', valores: { que: 'Hotel', euros: 600, tipo: 'Alojamiento' } }, { lee: ['Te has pasado: 37,50 €', 'Puedes al día: 0 €', { efecto: 'di' }] }] },
      { con: { tope: 0 }, lee: ['Te quedan: 0 €'] },
    ],
  },
  {
    id: 'votar_destino',
    pide: [
      'No nos ponemos de acuerdo en dónde ir de vacaciones', 'Votación entre playa, montaña o ciudad', 'Que cada uno vote el destino', 'Elegimos el viaje entre todos',
      'Roma, París o Praga, ¿cuál gana?', 'Una votación para decidir a dónde vamos', 'Somos cinco y cada uno quiere ir a un sitio distinto',
    ],
    para: 'Votar entre varios destinos de viaje, con un voto por persona, y ver cuál gana.',
    ajusta: { sitios: 'los destinos: [{"nombre":"Roma"}]', votantes: 'cuántas personas votan' },
    invento: {
      nombre: 'Votar destino', icono: '🗳️', resumen: 'Cada uno vota y sale el destino ganador',
      datos: { sitios: [{ nombre: 'Playa', votos: 0 }, { nombre: 'Montaña', votos: 0 }, { nombre: 'Ciudad', votos: 0 }], votantes: 4, ultimos: [], suerte: '' },
      calculos: { dados: 'suma(sitios, votos)', acabado: 'dados > 0 y dados >= votantes', lideres: 'filtra(sitios, votos == max(sitios, votos) y votos > 0)', gana: "no acabado ? '' : cuenta(lideres) == 1 ? lideres[0].nombre : suerte" },
      acciones: {
        votar: [{ si: 'dados < votantes', haz: [{ pon: 'sitios', fila: 'indice', campo: 'votos', valor: 'votos + 1' }, { anade: 'ultimos', valor: 'nombre' }, { suena: 'toque' }, { haz: 'mirar_final' }] }],
        mirar_final: [{ si: 'acabado', haz: [{ si: "gana != ''", haz: [{ celebra: true }, { di: '¡Gana {gana}!' }], sino: [{ di: 'Hay empate' }] }] }],
        deshacer_voto: [{ si: 'cuenta(ultimos) > 0', haz: [{ pon: 'sitios', fila: 'posicion(sitios, nombre == ultimos[-1])', campo: 'votos', valor: 'busca(sitios, nombre == ultimos[-1]).votos - 1' }, { quita: 'ultimos', fila: 'cuenta(ultimos) - 1' }, { vacia: 'suerte' }] }],
        desempatar: [{ si: "acabado y gana == ''", haz: [{ pon: 'suerte', valor: 'elige(lideres).nombre' }, { haz: 'mirar_final' }] }],
        votar_de_nuevo: [{ cada: 'sitios', haz: [{ pon: 'sitios', fila: 'indice', campo: 'votos', valor: '0' }] }, { vacia: 'ultimos' }, { vacia: 'suerte' }],
      },
      cuerpo: { forma: 'montones', de: 'sitios', valor: 'votos', etiqueta: '{nombre}', texto: '{votos}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{no acabado ? 'Vota la persona ' + (dados + 1) + ' de ' + votantes : gana != '' ? '¡Gana ' + gana + '!' : 'Empate: ' + junta(lideres.nombre, ' y ')}", tono: 'luz' },
        { tipo: 'rejilla', de: 'sitios', columnas: 2, texto: '{nombre}', toca: 'votar', activo: 'dados < votantes' },
        { tipo: 'boton', texto: 'Que decida la suerte', haz: 'desempatar', estilo: 'principal', si: "acabado y gana == ''" },
        { tipo: 'fila', piezas: [{ tipo: 'boton', texto: 'Quitar un voto', haz: 'deshacer_voto', activo: 'cuenta(ultimos) > 0' }, { tipo: 'boton', texto: 'Votar de nuevo', haz: 'votar_de_nuevo', activo: 'dados > 0' }] },
        { tipo: 'contador', dato: 'votantes', etiqueta: 'Cuántos votáis', min: 1, max: 40 },
        { tipo: 'grupo', titulo: 'Destinos', piezas: [
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otro destino' }], boton: 'Añadir', al_enviar: [{ si: 'no contiene(sitios.nombre, nombre)', haz: [{ anade: 'sitios', fila: { nombre: 'nombre', votos: '0' } }] }] },
          { tipo: 'lista', de: 'sitios', texto: '{nombre}', al_quitar: [{ quita: 'ultimos', donde: 'fila == nombre' }, { quita: 'sitios', fila: 'indice' }] },
        ] },
      ],
      como_se_usa: 'Id pasando el móvil y que cada uno toque su destino.',
    },
    pruebas: [
      { con: { sitios: ['Roma', 'París'], votantes: 3 }, lee: ['Vota la persona 1 de 3', 'Roma', { no: 'Playa' }],
        pasos: [{ toca: 'Roma' }, { toca: 'París' }, { pulsa: 'Quitar un voto' }, { lee: ['París 0', 'Vota la persona 2 de 3'] }, { toca: 'Roma' }, { toca: 'París' }, { lee: ['¡Gana Roma!', { efecto: 'celebra' }] }] },
      { con: { sitios: ['Roma', 'París'], votantes: 2 }, pasos: [{ toca: 'Roma' }, { toca: 'París' }, { lee: ['Empate: Roma y París'] }, { pulsa: 'Que decida la suerte' }, { lee: ['¡Gana', { efecto: 'celebra' }] }, { pulsa: 'Votar de nuevo' }, { envia: 'Añadir', valores: { nombre: 'Praga' } }, { lee: ['Praga', 'Vota la persona 1'] }] },
    ],
  },
  {
    id: 'documentos_viaje',
    pide: [
      'Cuándo me caduca el pasaporte', 'Papeles que necesito para viajar', 'Tengo que renovar el DNI, controla las fechas', 'Documentos del viaje y sus caducidades',
      'Avísame antes de que caduque el carné de conducir', 'La tarjeta sanitaria europea, ¿la tengo en regla?', 'Me sirve el pasaporte si caduca en marzo',
    ],
    para: 'Fechas de caducidad de DNI, pasaporte, tarjeta sanitaria y demás papeles, para ver si estarán en regla el día del viaje.',
    ajusta: { viaje: 'día en que vuelve del viaje, AAAA-MM-DD', papeles: 'los que diga, con su caducidad AAAA-MM-DD: [{"que":"Pasaporte","caduca":"2027-03-14"}]. Sin fecha si no la dice' },
    invento: {
      nombre: 'Papeles en regla', icono: '🛂', resumen: 'Qué te caduca y si te vale para el viaje',
      datos: { viaje: '', papeles: ['DNI', 'Pasaporte', 'Tarjeta sanitaria europea', 'Carné de conducir'].map((que) => ({ que, caduca: '' })) },
      calculos: {
        limite: "viaje == '' ? hoy() : viaje", con_fecha: "filtra(papeles, caduca != '')", malos: 'filtra(con_fecha, caduca < limite)',
        proximo: 'el_menor(con_fecha, caduca)', quedan_dias: 'cuenta(con_fecha) == 0 ? 0 : dias_entre(hoy(), proximo.caduca)',
      },
      cuerpo: { forma: 'emoji', emoji: "{cuenta(malos) > 0 ? '⚠️' : '🛂'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{cuenta(con_fecha) == 0 ? 'Pon cuándo te caducan' : cuenta(malos) > 0 ? 'A renovar: ' + junta(malos.que) : 'Todo en regla'}", tono: "cuenta(malos) > 0 ? 'coral' : cuenta(con_fecha) == 0 ? 'luz' : 'verde'" },
        { tipo: 'texto', si: 'cuenta(malos) == 0 y cuenta(con_fecha) > 0', texto: "{proximo.que}: {quedan_dias == 0 ? 'caduca hoy' : quedan_dias == 1 ? 'caduca mañana' : 'caduca en ' + num(quedan_dias) + ' días'}" },
        { tipo: 'campo', dato: 'viaje', formato: 'fecha', etiqueta: 'Vuelves del viaje el' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Caducidades', piezas: [
            { tipo: 'repite', de: 'papeles', piezas: [{ tipo: 'campo', dato: 'fila.caduca', formato: 'fecha', etiqueta: "{que}{caduca == '' ? '' : caduca < hoy() ? ' · caducado' : caduca < limite ? ' · no llega al viaje' : contiene(que, 'pasaporte') y caduca < suma_meses(limite, 6) ? ' · menos de 6 meses' : ' · vale'}" }] },
            { tipo: 'texto', estilo: 'nota', texto: 'Muchos países de fuera de Europa piden que al pasaporte le queden 6 meses.' },
          ] },
          { titulo: 'Papeles', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otro papel', pista: 'Visado, seguro, ITV…' }, { id: 'caduca', etiqueta: 'Caduca', tipo: 'fecha', obligatorio: false }], boton: 'Añadir', en: 'papeles' },
            { tipo: 'lista', de: 'papeles', texto: '{que}', derecha: '{fecha(caduca)}', quitar: true },
          ] },
        ] },
      ],
      como_se_usa: 'Dime «el pasaporte me caduca el 14 de marzo» y miro si te vale.',
    },
    pruebas: [
      { con: { viaje: '$hoy+30', papeles: [{ que: 'Pasaporte', caduca: '$hoy+100' }, { que: 'DNI', caduca: '$hoy+20' }] }, lee: ['A renovar: DNI', 'DNI · no llega al viaje', 'Pasaporte · menos de 6 meses'], pasos: [{ pon: 'DNI · no llega al viaje', valor: '2035-01-01' }, { lee: ['Todo en regla', 'Pasaporte: caduca en 100 días', 'DNI · vale'] }] },
      { lee: ['Pon cuándo te caducan', 'Tarjeta sanitaria europea'], pasos: [{ pon: 'DNI', valor: '2020-01-01' }, { lee: ['A renovar: DNI', 'DNI · caducado'] }, { envia: 'Añadir', valores: { que: 'Visado' } }, { lee: ['Visado'] }] },
    ],
  },
  {
    id: 'sitios_por_visitar',
    pide: [
      'Lista de sitios que quiero ver en París', 'Apunta los restaurantes que me han recomendado para el viaje', 'Qué me falta por visitar', 'Guárdame sitios para cuando vaya a Granada',
      'Monumentos y miradores que no me puedo perder', 'Ir marcando lo que ya he visitado', 'Rincones chulos que me apetece conocer algún día',
    ],
    para: 'Lista de sitios que ver, comer o conocer, para marcar los visitados y filtrarlos por tipo. Sin días ni horas.',
    ajusta: { sitios: 'los que diga: [{"nombre":"Torre Eiffel","tipo":"Ver","donde":"París"}]; tipo: Ver, Comer, Pasear o Comprar' },
    invento: {
      nombre: 'Sitios por visitar', icono: '📍', resumen: 'Lo que quieres ver, para ir marcando lo visitado',
      datos: { ver: 'Todo', sugerido: '', sitios: [], tipos: ['Ver', 'Comer', 'Pasear', 'Comprar'] },
      calculos: { salen: "ordena(filtra(sitios, ver == 'Todo' o tipo == ver), visto ? 1 : 0)", vistos: 'cuenta(sitios, visto)', faltan: 'filtra(salen, no visto)' },
      acciones: { elige_uno_por_mi: [{ si: 'cuenta(faltan) > 0', haz: [{ pon: 'sugerido', valor: 'elige(faltan).nombre' }, { di: '¿Y si vais a {sugerido}?' }] }] },
      cuerpo: { forma: 'medidor', valor: 'vistos', max: 'cuenta(sitios)', texto: '{vistos}/{cuenta(sitios)}' },
      pantalla: [
        { tipo: 'opciones', dato: 'ver', opciones: "une('Todo', tipos)" },
        { tipo: 'lista', de: 'salen', texto: '{nombre}', detalle: "{tipo}{donde == '' ? '' : ' · ' + donde}", marca: 'visto', quitar: true, vacia: 'Apunta el primer sitio' },
        { tipo: 'texto', si: "sugerido != ''", texto: '¿Y si vais a {sugerido}?', tono: 'luz' },
        { tipo: 'boton', texto: 'Elige uno por mí', haz: 'elige_uno_por_mi', si: 'cuenta(sitios) > 1', activo: 'cuenta(faltan) > 0' },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Sitio' }, { id: 'donde', etiqueta: 'Ciudad o barrio', obligatorio: false }, { id: 'tipo', etiqueta: 'Para', tipo: 'opciones', opciones: 'tipos', inicial: "'Ver'" }], boton: 'Añadir', al_enviar: [{ anade: 'sitios', fila: { nombre: 'nombre', donde: 'donde', tipo: 'tipo', visto: 'falso' } }] },
      ],
      como_se_usa: 'Dime «apunta la Alhambra, en Granada» y tócalo cuando lo hayas visto.',
    },
    pruebas: [
      { con: { sitios: [{ nombre: 'Alhambra', tipo: 'Ver', donde: 'Granada' }, { nombre: 'Los Diamantes', tipo: 'Comer' }] }, lee: ['Alhambra · Ver · Granada', '0/2'],
        pasos: [{ marca: 'Alhambra' }, { lee: ['1/2', '1. [ ] Los Diamantes'] }, { pulsa: 'Elige uno por mí' }, { lee: ['¿Y si vais a Los Diamantes?', { efecto: 'di' }] }, { pon: '', valor: 'Comer' }, { lee: [{ no: 'Alhambra' }] }] },
      { lee: ['Apunta el primer sitio'], pasos: [{ envia: 'Añadir', valores: { nombre: 'El Retiro', tipo: 'Pasear' } }, { lee: ['El Retiro · Pasear', '0/1'] }] },
    ],
  },
  {
    id: 'frases_idiomas',
    pide: [
      'Frases útiles en inglés para el viaje', 'Cómo se dice la cuenta por favor en italiano', 'Lo básico para defenderme en francés', 'Me voy a Berlín y no hablo nada de alemán',
      'Un traductor de bolsillo con frases de restaurante', 'Qué digo en portugués si necesito un médico', 'Vocabulario de viaje para pedir en un bar o llegar al hotel',
    ],
    para: 'Frases hechas de viaje en inglés, francés, italiano, portugués o alemán, para enseñarlas en el móvil. No traduce cualquier texto ni es para estudiar un idioma.',
    ajusta: { idioma: "'en' inglés, 'fr' francés, 'it' italiano, 'pt' portugués, 'de' alemán", tema: "'Básico', 'Comer', 'Moverse', 'Hotel' o 'Ayuda'" },
    invento: {
      nombre: 'Frases de viaje', icono: '💬', resumen: 'Toca una frase para enseñarla en grande',
      datos: { idioma: 'en', tema: 'Básico', elegida: '', frases: FRASES },
      calculos: { tema_visto: 'tema', grande: "elegida == '' ? busca(frases, tema == tema_visto) : busca(frases, es == elegida)" },
      acciones: { ver_frase: [{ pon: 'elegida', valor: 'es' }] },
      cuerpo: { forma: 'pequeno' },
      pantalla: [
        { tipo: 'opciones', dato: 'idioma', opciones: [{ texto: 'Inglés', valor: 'en' }, { texto: 'Francés', valor: 'fr' }, { texto: 'Italiano', valor: 'it' }, { texto: 'Portugués', valor: 'pt' }, { texto: 'Alemán', valor: 'de' }] },
        { tipo: 'texto', estilo: 'grande', texto: '{grande[idioma]}', tono: 'luz' },
        { tipo: 'opciones', dato: 'tema', opciones: 'unicos(frases.tema)', al_cambiar: [{ vacia: 'elegida' }] },
        { tipo: 'lista', de: 'filtra(frases, tema == tema_visto)', texto: '{es}', detalle: '{fila[idioma]}', toca: 'ver_frase' },
      ],
      como_se_usa: 'Elige el idioma y toca la frase para enseñársela en grande a quien tengas delante.',
    },
    pruebas: [
      { con: { idioma: 'it', tema: 'Comer' }, lee: ['Un tavolo per due, per favore\nBásico', 'La cuenta, por favor · Il conto, per favore', { no: 'Hilfe' }], pasos: [{ toca: 'Il conto' }, { lee: ['Il conto, per favore\nBásico'] }, { pon: '', valor: 'de' }, { lee: ['Die Rechnung, bitte'] }] },
      { lee: ['Hello'], pasos: [{ pon: '', valor: 'Ayuda', cual: 1 }, { toca: 'Socorro' }, { lee: ['Help!'] }] },
    ],
  },
  {
    id: 'turnos_conducir',
    pide: [
      'Nos turnamos para conducir, avisa cada dos horas', 'A quién le toca coger el coche ahora', 'Reparto del volante entre Pedro y yo', 'Cambio de conductor en un viaje largo',
      'Recuérdanos parar a descansar en la carretera', 'Cuánto lleva conduciendo cada uno', 'Somos tres con carné y hay ocho horas de camino',
    ],
    para: 'Turnarse al volante en un viaje largo: a quién le toca, cuánto lleva cada uno y cuándo parar a descansar.',
    ajusta: { gente: 'quiénes conducen: [{"nombre":"Pedro"}]', minutos: 'minutos por turno (lo recomendado, 120 como mucho)' },
    invento: {
      nombre: 'Turnos al volante', icono: '🚗', resumen: 'Quién conduce y cuándo toca parar',
      datos: { gente: [{ nombre: 'Conductor 1', segundos: 0 }, { nombre: 'Conductor 2', segundos: 0 }], turno: 0, minutos: 120 },
      calculos: {
        hay: 'cuenta(gente)', ahora_toca: "hay == 0 ? '' : gente[resto(turno, hay)].nombre", despues: "hay == 0 ? '' : gente[resto(turno + 1, hay)].nombre", llevado: 'minutos * 60 - quedan(tramo)',
      },
      cronos: { tramo: { segundos: 'max(1, minutos) * 60', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'Toca parar. Luego conduce {despues}' }] } },
      acciones: {
        salir: [{ si: 'quedan(tramo) <= 0', haz: [{ haz: 'cambio_de_conductor' }], sino: [{ crono: 'tramo', orden: 'empieza' }] }],
        parar: [{ crono: 'tramo', orden: 'para' }],
        cambio_de_conductor: [
          { si: 'hay > 0', haz: [{ pon: 'gente', fila: 'resto(turno, hay)', campo: 'segundos', valor: 'gente[resto(turno, hay)].segundos + max(0, llevado)' }, { pon: 'turno', valor: 'resto(turno + 1, hay)' }] },
          { crono: 'tramo', orden: 'reinicia' }, { crono: 'tramo', orden: 'empieza' }, { di: 'Ahora conduce {ahora_toca}' },
        ],
        empezar_de_cero: [{ cada: 'gente', haz: [{ pon: 'gente', fila: 'indice', campo: 'segundos', valor: '0' }] }, { pon: 'turno', valor: '0' }, { crono: 'tramo', orden: 'reinicia' }],
      },
      cuerpo: { forma: 'reloj', crono: 'tramo' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{hay == 0 ? 'Añade a quien conduce' : quedan(tramo) <= 0 ? 'Parad a descansar' : 'Conduce ' + ahora_toca}", tono: 'luz' },
        { tipo: 'crono', crono: 'tramo', etiqueta: "{hay > 1 ? 'Después, ' + despues : 'Para la próxima parada'}", botones: false },
        { tipo: 'fila', piezas: [
          { tipo: 'boton', texto: 'En marcha', haz: 'salir', estilo: 'principal', si: 'no en_marcha(tramo)' }, { tipo: 'boton', texto: 'Paramos', haz: 'parar', si: 'en_marcha(tramo)' },
          { tipo: 'boton', texto: 'Cambio', haz: 'cambio_de_conductor', activo: 'hay > 0' },
        ] },
        { tipo: 'lista', de: 'gente', texto: '{nombre}', derecha: "{duracion(segundos + (indice == resto(turno, hay) ? max(0, llevado) : 0))}", tono: "indice == resto(turno, hay) ? 'luz' : 'normal'", quitar: true },
        { tipo: 'grupo', titulo: 'Ajustes', piezas: [
          { tipo: 'contador', dato: 'minutos', etiqueta: 'Minutos por turno', min: 15, max: 240, paso: 15 },
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra persona que conduce' }], boton: 'Añadir', al_enviar: [{ anade: 'gente', fila: { nombre: 'nombre', segundos: '0' } }] },
          { tipo: 'boton', texto: 'Empezar de cero', haz: 'empezar_de_cero', estilo: 'suave' },
        ] },
      ],
      como_se_usa: 'Dale a «En marcha» al salir. Te aviso para parar y cambiar de conductor.',
    },
    pruebas: [
      { con: { gente: ['Pedro', 'Ana'], minutos: 60 }, lee: ['Conduce Pedro', 'Después, Ana', '01:00:00|1:00:00'],
        pasos: [{ pulsa: 'En marcha' }, { espera: 1800 }, { lee: ['30:00', 'Pedro · 30:00'] }, { pulsa: 'Cambio' }, { lee: ['Conduce Ana', 'Pedro · 30:00', 'Ana · 00:00'] }, { espera: 3600 }, { lee: ['Parad a descansar', { efecto: 'di' }, 'Ana · 1:00:00'] }, { pulsa: 'En marcha' }, { lee: ['Conduce Pedro'] }] },
      { con: { gente: ['Sola'] }, lee: ['Conduce Sola', '2:00:00', 'próxima parada'], pasos: [{ quita: 'Sola' }, { lee: ['Añade a quien conduce'] }] },
    ],
  },
  {
    id: 'reparto_habitaciones',
    pide: [
      'Quién duerme en cada habitación', 'Repartir las camas de la casa rural', 'Somos ocho y hay tres habitaciones', 'Sortea los cuartos del apartamento',
      'Organiza dónde dormimos todos', 'Habitaciones del hotel para el grupo', 'Reparto de literas del albergue',
    ],
    para: 'Repartir a un grupo entre habitaciones según las camas que tiene cada una, a mano o a suertes.',
    ajusta: { habitaciones: 'habitaciones y sus plazas: [{"nombre":"Buhardilla","camas":3}]', gente: 'quiénes son: [{"nombre":"Ana"}]' },
    invento: {
      nombre: 'Quién duerme dónde', icono: '🛏️', resumen: 'Reparte al grupo entre las habitaciones',
      datos: { habitaciones: [{ nombre: 'Habitación 1', camas: 2 }, { nombre: 'Habitación 2', camas: 2 }], gente: [], sueltos: [], plazas: [] },
      calculos: { camas_total: 'suma(habitaciones, camas)', sin_sitio: "cuenta(gente, no contiene(habitaciones.nombre, donde))" },
      acciones: {
        repartir_a_suertes: [
          { vacia: 'plazas' }, { cada: 'habitaciones', haz: [{ pon: 'plazas', valor: 'plazas + repite(nombre, limita(camas, 0, 40))' }] },
          { pon: 'sueltos', valor: 'baraja(gente.nombre)' },
          { cada: 'gente', haz: [{ pon: 'gente', fila: 'indice', campo: 'donde', valor: "posicion(sueltos, fila == nombre) < cuenta(plazas) ? plazas[posicion(sueltos, fila == nombre)] : ''" }] },
          { suena: 'fanfarria' },
        ],
        vaciar_habitaciones: [{ cada: 'gente', haz: [{ pon: 'gente', fila: 'indice', campo: 'donde', valor: "''" }] }],
      },
      cuerpo: { forma: 'montones', de: 'habitaciones', valor: 'cuenta(gente, donde == fuera.nombre)', etiqueta: '{nombre}', texto: '{cuenta(gente, donde == fuera.nombre)}/{camas}' },
      pantalla: [
        { tipo: 'texto', si: 'cuenta(gente) > camas_total', texto: 'Faltan camas: sois {cuenta(gente)} y hay {camas_total}', tono: 'coral' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Reparto', piezas: [
            { tipo: 'lista', de: 'habitaciones', texto: '{nombre}', detalle: "{cuenta(gente, donde == fuera.nombre) == 0 ? 'Vacía' : junta(filtra(gente, donde == fuera.nombre).nombre)}", derecha: "{camas - cuenta(gente, donde == fuera.nombre) > 0 ? 'Libres ' + (camas - cuenta(gente, donde == fuera.nombre)) : camas < cuenta(gente, donde == fuera.nombre) ? 'Sobran ' + (cuenta(gente, donde == fuera.nombre) - camas) : 'Completa'}", quitar: false },
            { tipo: 'texto', si: 'sin_sitio > 0', texto: "Sin sitio: {junta(filtra(gente, no contiene(habitaciones.nombre, donde)).nombre)}", tono: 'amarillo' },
            { tipo: 'boton', texto: 'Repartir a suertes', haz: 'repartir_a_suertes', estilo: 'principal', activo: 'cuenta(gente) > 0 y camas_total > 0' },
            { tipo: 'repite', de: 'gente', vacia: 'Añade a la gente en su pestaña', piezas: [{ tipo: 'opciones', dato: 'fila.donde', etiqueta: '{nombre}', opciones: 'habitaciones.nombre' }] },
          ] },
          { titulo: 'Gente', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Nombre' }], boton: 'Añadir persona', al_enviar: [{ si: 'no contiene(gente.nombre, nombre)', haz: [{ anade: 'gente', fila: { nombre: 'nombre', donde: "''" } }] }] },
            { tipo: 'lista', de: 'gente', texto: '{nombre}', quitar: true, vacia: 'Todavía no hay nadie' },
          ] },
          { titulo: 'Habitaciones', piezas: [
            { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Habitación' }, { id: 'camas', etiqueta: 'Plazas', tipo: 'numero', inicial: '2' }], boton: 'Añadir habitación', en: 'habitaciones' },
            { tipo: 'lista', de: 'habitaciones', texto: '{nombre}', derecha: '{camas} plazas', quitar: true },
          ] },
        ] },
      ],
      como_se_usa: 'Dime quiénes sois y dale a repartir, o coloca a cada uno a mano.',
    },
    pruebas: [
      { con: { habitaciones: [{ nombre: 'Buhardilla', camas: 2 }, { nombre: 'Azul', camas: 1 }], gente: ['Ana', 'Luis', 'Eva', 'Teo'] }, lee: ['Faltan camas: sois 4 y hay 3', 'Buhardilla 0/2'],
        pasos: [{ pulsa: 'Repartir a suertes' }, { lee: ['Buhardilla 2/2', 'Azul 1/1', 'Completa', 'Sin sitio'] }, { accion: 'vaciar_habitaciones' }, { pon: 'Ana', valor: 'Azul' }, { lee: ['Azul · Ana · Completa', 'Buhardilla · Vacía · Libres 2'] }] },
      { con: { gente: ['Ana', 'Luis'] }, pasos: [{ pulsa: 'Repartir a suertes' }, { lee: ['Habitación 1 2/2', { no: 'Sin sitio' }] }, { envia: 'Añadir persona', valores: { nombre: 'Leo' } }, { lee: ['Sin sitio: Leo'] }] },
    ],
  },
  {
    id: 'lista_camping',
    pide: [
      'Qué hay que llevar para ir de camping', 'Nos vamos de acampada con la tienda', 'Cosas para la furgo este finde', 'Lista de camping, que siempre se me olvidan las piquetas',
      'Preparar la autocaravana para salir', 'Todo lo necesario para dormir en un bungaló', 'Material de acampada',
    ],
    para: 'Lo que hay que llevar a un camping, en tienda, furgoneta o bungaló, para ir tachando.',
    ajusta: { como: "'Tienda', 'Furgoneta' o 'Bungaló'", extras: 'cosas concretas que haya dicho: [{"que":"Bicis"}]' },
    invento: {
      nombre: 'De camping', icono: '⛺', resumen: 'Todo lo que hay que llevar, para ir tachando',
      datos: { como: 'Tienda', ver: 'Todo', extras: [], cosas: CAMPING },
      calculos: { mias: "filtra(cosas, para == 'Todo' o contiene(para, como))", faltan: 'cuenta(mias, no hecho) + cuenta(extras, no hecho)' },
      acciones: { empezar_otra_vez: [{ cada: 'cosas', haz: [{ pon: 'cosas', fila: 'indice', campo: 'hecho', valor: 'falso' }] }, { cada: 'extras', haz: [{ pon: 'extras', fila: 'indice', campo: 'hecho', valor: 'falso' }] }] },
      cuerpo: { forma: 'emoji', emoji: '⛺' },
      pantalla: [
        { tipo: 'progreso', valor: 'cuenta(mias) + cuenta(extras) - faltan', max: 'cuenta(mias) + cuenta(extras)', etiqueta: "{faltan == 0 ? '¡Todo listo!' : faltan == 1 ? 'Falta 1 cosa' : 'Faltan ' + faltan + ' cosas'}", tono: 'verde' },
        { tipo: 'opciones', dato: 'como', opciones: ['Tienda', 'Furgoneta', 'Bungaló'] },
        { tipo: 'opciones', dato: 'ver', opciones: "une('Todo', unicos(cosas.seccion))" },
        { tipo: 'lista', de: 'extras', si: 'cuenta(extras) > 0', texto: '{que}', marca: 'hecho', quitar: true },
        { tipo: 'lista', de: "filtra(mias, ver == 'Todo' o seccion == ver)", texto: '{que}', marca: 'hecho', quitar: true, vacia: 'De esto no hace falta nada' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra cosa' }], boton: 'Añadir', al_enviar: [{ anade: 'extras', fila: { que: 'que', hecho: 'falso' } }] },
        { tipo: 'boton', texto: 'Desmarcar todo', haz: 'empezar_otra_vez', estilo: 'suave' },
      ],
      como_se_usa: 'Dime si vas con tienda, furgoneta o a un bungaló, y ve tachando.',
    },
    pruebas: [
      { con: { como: 'Bungaló', extras: ['Bicis'] }, lee: ['Bicis', 'Sábanas y toallas', { no: 'piquetas' }, 'Faltan 20 cosas'], pasos: [{ marca: 'Bicis' }, { lee: ['Faltan 19 cosas'] }, { pon: '', valor: 'Tienda' }, { lee: ['Tienda, piquetas y vientos'] }, { pon: '', valor: 'Cocinar', cual: 1 }, { lee: ['Hornillo y gas', { no: 'Almohada' }] }, { pulsa: 'Desmarcar todo' }, { lee: ['[ ] Bicis'] }] },
    ],
  },
  {
    id: 'dia_de_playa',
    pide: [
      'Vamos a pasar el día en la playa con los niños', 'Qué meto en la bolsa de la playa', 'Recuérdame echarme crema cada dos horas', 'Cosas para ir a la playa con el perro',
      'Que no se me olvide la sombrilla ni la toalla', 'Avísame para volver a ponernos protector solar', 'Preparar la nevera y la bolsa para la piscina',
    ],
    para: 'La bolsa para un día de playa o piscina y el aviso para volver a echarse crema. No es la maleta de un viaje.',
    ajusta: { ninos: 'true si van niños', perro: 'true si va el perro', cada: 'cada cuántos minutos echarse crema', extras: 'cosas concretas que haya dicho: [{"que":"Colchoneta"}]' },
    invento: {
      nombre: 'Día de playa', icono: '⛱️', resumen: 'La bolsa de la playa y el aviso de la crema',
      datos: { ninos: false, perro: false, cada: 120, extras: [], cosas: PLAYA },
      calculos: { bolsa: "filtra(cosas, para == 'Todo' o (para == 'ninos' y ninos) o (para == 'perro' y perro))", total: 'cuenta(bolsa) + cuenta(extras)', dentro: 'cuenta(bolsa, hecho) + cuenta(extras, hecho)' },
      cronos: { crema: { segundos: 'max(1, cada) * 60', al_terminar: [{ suena: 'campana' }, { vibra: true }, { di: 'Toca echarse crema otra vez' }] } },
      acciones: {
        crema_puesta: [{ crono: 'crema', orden: 'reinicia' }, { crono: 'crema', orden: 'empieza' }, { avisa: 'Toca echarse crema otra vez', minutos: 'cada' }],
        vaciar_bolsa: [{ cada: 'cosas', haz: [{ pon: 'cosas', fila: 'indice', campo: 'hecho', valor: 'falso' }] }, { cada: 'extras', haz: [{ pon: 'extras', fila: 'indice', campo: 'hecho', valor: 'falso' }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'dentro', max: 'total', texto: '{dentro}/{total}' },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'La bolsa', piezas: [
            { tipo: 'fila', piezas: [{ tipo: 'interruptor', dato: 'ninos', etiqueta: 'Niños' }, { tipo: 'interruptor', dato: 'perro', etiqueta: 'Perro' }] },
            { tipo: 'lista', de: 'extras', si: 'cuenta(extras) > 0', texto: '{que}', marca: 'hecho', quitar: true },
            { tipo: 'lista', de: 'bolsa', texto: '{que}', marca: 'hecho', quitar: true },
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra cosa' }], boton: 'Añadir', al_enviar: [{ anade: 'extras', fila: { que: 'que', hecho: 'falso' } }] },
            { tipo: 'boton', texto: 'Vaciar la bolsa', haz: 'vaciar_bolsa', estilo: 'suave', activo: 'dentro > 0' },
          ] },
          { titulo: 'La crema', piezas: [
            { tipo: 'crono', crono: 'crema', etiqueta: "{en_marcha(crema) ? 'Para la próxima capa' : 'Tiempo entre capas'}", botones: false },
            { tipo: 'boton', texto: 'Crema puesta', haz: 'crema_puesta', estilo: 'grande' },
            { tipo: 'contador', dato: 'cada', etiqueta: 'Minutos entre capas', min: 15, max: 240, paso: 15 },
            { tipo: 'texto', estilo: 'nota', texto: 'Échatela también al salir del agua, y mejor sombra de 12 a 4 de la tarde.' },
          ] },
        ] },
      ],
      como_se_usa: 'Ve tachando lo que metes. Cuando te eches crema, dímelo y te aviso para la siguiente.',
    },
    pruebas: [
      { con: { ninos: true, extras: ['Colchoneta'] }, lee: ['0/17', 'Cubo, pala y rastrillo', { no: 'Correa' }], pasos: [{ marca: 'Colchoneta' }, { lee: ['1/17'] }, { pon: 'Perro' }, { lee: ['1/20', 'Correa y bolsitas'] }] },
      { con: { cada: 60 }, lee: ['0/11'], pasos: [{ pulsa: 'Crema puesta' }, { lee: [{ efecto: 'avisa' }] }, { espera: 1200 }, { lee: ['40:00'] }, { espera: 2400 }, { lee: [{ efecto: 'di' }] }] },
    ],
  },
  {
    id: 'camino_santiago',
    pide: [
      'Voy a hacer el Camino de Santiago desde Sarria', 'Etapas del Camino portugués', 'Cuántos kilómetros me quedan para llegar a Santiago', 'Apunta las etapas que llevo andadas',
      'Quiero ser peregrino, ¿cómo se reparte el camino por días?', 'Ruta a pie desde Tui o desde Ferrol', 'El camino francés entero, etapa a etapa',
    ],
    para: 'Las etapas del Camino de Santiago con sus kilómetros, para marcar las hechas y ver lo que falta.',
    ajusta: { ruta: "'Desde Sarria', 'Portugués, desde Tui', 'Inglés, desde Ferrol', 'Primitivo, desde Lugo' o 'Francés entero'", salida: 'día en que empieza a andar, AAAA-MM-DD' },
    invento: {
      nombre: 'Camino de Santiago', icono: '🥾', resumen: 'Las etapas, los kilómetros hechos y los que faltan',
      datos: { ruta: 'Desde Sarria', salida: '', etapas: CAMINO },
      calculos: { mias: 'filtra(etapas, fila.ruta == ruta_elegida)', ruta_elegida: 'ruta', andados: 'suma(filtra(mias, hecho), km)', todos: 'suma(mias, km)', siguiente: 'busca(mias, no hecho)', numero_etapa: 'posicion(mias, no hecho)' },
      acciones: {
        etapa_hecha: [{ si: 'numero_etapa >= 0', haz: [{ pon: 'etapas', fila: 'posicion(etapas, fila.ruta == siguiente.ruta y a == siguiente.a)', campo: 'hecho', valor: 'verdadero' }, { si: 'todas(mias, hecho)', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Has llegado a Santiago!' }], sino: [{ suena: 'bien' }] }] }],
        empezar_de_cero: [{ cada: 'etapas', haz: [{ pon: 'etapas', fila: 'indice', campo: 'hecho', valor: 'falso' }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'andados', max: 'todos', texto: '{andados} de {todos} km' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{siguiente == nada ? '¡Santiago!' : siguiente.de + ' → ' + siguiente.a}", tono: 'luz' },
        { tipo: 'texto', si: 'siguiente != nada', texto: "Etapa {numero_etapa + 1}, {siguiente.km} km{salida == '' ? '' : ', ' + fecha(suma_dias(salida, numero_etapa))}" },
        { tipo: 'boton', texto: 'Etapa hecha', haz: 'etapa_hecha', estilo: 'principal', activo: 'siguiente != nada' },
        { tipo: 'opciones', dato: 'ruta', opciones: ['Desde Sarria', 'Portugués, desde Tui', 'Inglés, desde Ferrol', 'Primitivo, desde Lugo', 'Francés entero'] },
        { tipo: 'lista', de: 'mias', texto: '{a}', detalle: "Desde {de}{salida == '' ? '' : ', ' + fecha(suma_dias(salida, indice))}", derecha: '{km} km', marca: 'hecho', quitar: false },
        { tipo: 'campo', dato: 'salida', formato: 'fecha', etiqueta: 'Día en que empiezas' },
        { tipo: 'texto', estilo: 'nota', texto: 'Kilómetros aproximados. Para la Compostela, sella la credencial dos veces al día en los últimos 100 km.' },
        { tipo: 'boton', texto: 'Empezar de cero', haz: 'empezar_de_cero', estilo: 'suave', activo: 'andados > 0' },
      ],
      como_se_usa: 'Elige tu camino y dame a «Etapa hecha» al acabar cada día.',
    },
    pruebas: [
      { con: { ruta: 'Desde Sarria', salida: '2027-05-03' }, lee: ['0 de 115 km', 'Sarria → Portomarín', 'Etapa 1, 22 km', 'Santiago · Desde O Pedrouzo'],
        pasos: [{ pulsa: 'Etapa hecha' }, { lee: ['22 de 115 km', 'Portomarín → Palas de Rei', 'Etapa 2, 25 km'] }, { accion: 'etapa_hecha' }, { accion: 'etapa_hecha' }, { accion: 'etapa_hecha' }, { accion: 'etapa_hecha' }, { lee: ['115 de 115 km', '¡Santiago!', { efecto: 'celebra' }] }, { pulsa: 'Empezar de cero' }, { lee: ['0 de 115 km'] }] },
      { con: { ruta: 'Portugués, desde Tui' }, lee: ['0 de 117 km', 'Tui → O Porriño'], pasos: [{ marca: 'Redondela' }, { lee: ['15 de 117 km'] }] },
      { con: { ruta: 'Francés entero' }, lee: ['0 de 769 km'] },
    ],
  },
  {
    id: 'reservas_viaje',
    pide: [
      'Guarda las reservas del hotel y los vuelos', 'Apunta el localizador del vuelo', 'Dónde tengo el código de la reserva', 'Todas las reservas del viaje juntas',
      'El hotel es del 3 al 7, con el número de confirmación', 'Cuál es la siguiente reserva', 'Entradas y billetes con sus códigos',
    ],
    para: 'Tener a mano los códigos, días y horas de vuelos, hoteles, coches y entradas. No reserva nada ni es un plan por días.',
    ajusta: { reservas: 'las que diga: [{"que":"Vuelo a Roma","dia":"2027-05-03","hora":"09:15","codigo":"ABC123"}]; lo que no sepa, vacío' },
    invento: {
      nombre: 'Mis reservas', icono: '🎫', resumen: 'Códigos, días y horas, a mano',
      datos: { reservas: [] },
      calculos: { orden: "ordena(reservas, (dia == '' ? '9999' : dia) + ' ' + hora)", siguiente: "busca(orden, dia >= hoy())", quedan_dias: "siguiente == nada ? 0 : dias_entre(hoy(), siguiente.dia)" },
      acciones: { copiar_codigo: [{ si: "codigo != ''", haz: [{ copia: '{codigo}' }, { suena: 'toque' }] }] },
      cuerpo: { forma: 'emoji', emoji: '🎫' },
      pantalla: [
        { tipo: 'cifra', si: 'siguiente != nada', etiqueta: "{quedan_dias == 0 ? 'Hoy' : quedan_dias == 1 ? 'Mañana' : 'Dentro de ' + num(quedan_dias) + ' días'}", valor: 'siguiente.que', detalle: "{junta(filtra([siguiente.hora, siguiente.codigo == '' ? '' : 'código ' + siguiente.codigo], fila != ''), ' · ')}", tono: 'luz' },
        { tipo: 'lista', si: 'cuenta(reservas) > 0', de: 'orden', texto: '{que}', detalle: "{fecha(dia)}{hora == '' ? '' : ', ' + hora}", derecha: '{codigo}', toca: 'copiar_codigo', quitar: true },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Reserva', pista: 'Vuelo, hotel, entradas…' }, { id: 'codigo', etiqueta: 'Código', obligatorio: false }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', obligatorio: false }, { id: 'hora', etiqueta: 'Hora', tipo: 'hora', obligatorio: false }], boton: 'Guardar', en: 'reservas' },
        { tipo: 'texto', estilo: 'nota', si: 'cuenta(reservas) > 0', texto: 'Toca una reserva para copiar su código.' },
      ],
      como_se_usa: 'Dime «vuelo a Roma el 3 de mayo a las nueve y cuarto, código ABC».',
    },
    pruebas: [
      { con: { reservas: [{ que: 'Hotel Sol', dia: '$hoy+3', hora: '', codigo: 'H77' }, { que: 'Vuelo', dia: '$hoy+1', hora: '09:15', codigo: 'ABC123' }, { que: 'Cena', dia: '$hoy-1' }] }, lee: ['Mañana: Vuelo (09:15 · código ABC123)', '1. Cena', '2. Vuelo', '3. Hotel Sol'], pasos: [{ quita: 'ABC123' }, { lee: ['Dentro de 3 días: Hotel Sol'] }, { envia: 'Guardar', valores: { que: 'Coche', dia: '' } }, { lee: ['3. Coche'] }] },
    ],
  },
  {
    id: 'cambio_moneda',
    pide: [
      'Pasar euros a dólares', 'Cuánto son 30 libras en euros', 'Conversor de moneda para el viaje', 'A cuánto me sale esto en yenes', 'El euro está a 1,08, calcula',
      'Una chuleta de precios en coronas', 'Cambio de divisas, que me lío con los precios de allí',
    ],
    para: 'Pasar precios de otra moneda a euros y al revés, con el cambio puesto a mano. No sabe el cambio del día.',
    ajusta: { moneda: 'nombre de la moneda en plural: dólares, libras, yenes', cambio: 'cuántas unidades de esa moneda da 1 euro (si dice cuántos euros vale la moneda, 1 dividido por eso)', importe: 'cantidad que quiere pasar', a_euros: 'true de moneda a euros, false de euros a moneda' },
    invento: {
      nombre: 'Cambio de moneda', icono: '💱', resumen: 'Pasa precios a euros y al revés',
      datos: { moneda: 'dólares', cambio: 1.1, importe: 20, a_euros: true },
      calculos: { son: 'cambio > 0 ? (a_euros ? importe / cambio : importe * cambio) : 0', escala: 'cambio > 0 ? 10 ^ redondea(logaritmo(cambio, 10)) : 1' },
      cuerpo: { forma: 'texto', texto: "{a_euros ? euros(son) : num(son, son == redondea(son) ? 0 : 2)}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{a_euros ? 'son ' + num(importe) + ' ' + moneda : moneda + ' son ' + num(importe) + ' €'}", tono: 'luz' },
        { tipo: 'campo', dato: 'importe', formato: 'numero', etiqueta: 'Cantidad' },
        { tipo: 'opciones', dato: 'a_euros', opciones: [{ texto: 'A euros', valor: true }, { texto: 'Desde euros', valor: false }] },
        { tipo: 'fila', piezas: [{ tipo: 'campo', dato: 'cambio', formato: 'numero', etiqueta: '1 euro son' }, { tipo: 'campo', dato: 'moneda', etiqueta: 'Moneda' }] },
        { tipo: 'texto', estilo: 'nota', texto: 'Mira el cambio de hoy en tu banco y ponlo aquí.' },
        { tipo: 'tabla', si: 'cambio > 0', de: 'mapa([1, 2, 5, 10, 20, 50, 100], fila * escala)', columnas: [{ titulo: 'Allí', texto: '{num(fila)}' }, { titulo: 'En euros', texto: '{euros(fila / cambio, 2)}' }] },
      ],
      como_se_usa: 'No tengo el cambio del día: míralo, dímelo y te paso los precios.',
    },
    pruebas: [
      { con: { moneda: 'yenes', cambio: 160, importe: 4000 }, lee: ['texto 25 €', 'son 4000 yenes|son 4.000 yenes', '100 | 0,63 €', '1000 | 6,25 €|1.000 | 6,25 €'], pasos: [{ pon: '', valor: false }, { pon: 'Cantidad', valor: 10 }, { lee: ['1600|1.600', 'yenes son 10 €'] }] },
      { con: { moneda: 'libras', cambio: 0.8, importe: 30 }, lee: ['texto 37,50 €', '1 | 1,25 €'], pasos: [{ pon: '1 euro son', valor: 0 }, { lee: ['texto 0 €'] }] },
    ],
  },
  {
    id: 'kilometros_trabajo',
    pide: [
      'Apunta los kilómetros que hago con mi coche para el trabajo', 'Cuánto me tienen que pagar de kilometraje', 'Registro de desplazamientos del mes', 'Hoy he hecho 45 kilómetros a ver a un cliente',
      'Kilómetros a 26 céntimos', 'Hoja de dietas y kilometraje', 'Suma los trayectos que hago con el coche este mes',
    ],
    para: 'Apuntar trayectos en coche propio, mes a mes, y lo que toca cobrar por kilómetro.',
    ajusta: { precio: 'euros por kilómetro', trayectos: 'los que ya haya dicho: [{"que":"Cliente en Getafe","km":45,"dia":"2027-01-12"}]' },
    invento: {
      nombre: 'Kilometraje', icono: '🛣️', resumen: 'Los kilómetros del mes y lo que te deben',
      datos: { precio: 0.26, atras: 0, trayectos: [] },
      calculos: { mes_visto: 'suma_meses(hoy(), -atras)', del_mes: "filtra(trayectos, trozo(dia, 0, 7) == trozo(mes_visto, 0, 7))", km_mes: 'suma(del_mes, km)', meses: "['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']" },
      acciones: { mes_anterior: [{ pon: 'atras', valor: 'min(atras + 1, 60)' }], mes_siguiente: [{ si: 'atras > 0', haz: [{ pon: 'atras', valor: 'atras - 1' }] }] },
      cuerpo: { forma: 'texto', texto: '{num(km_mes)} km' },
      pantalla: [
        { tipo: 'cifra', valor: 'euros(km_mes * precio, 2)', etiqueta: '{meses[mes(mes_visto) - 1]} de {ano(mes_visto)}', tono: 'luz' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Trayecto' }, { id: 'km', etiqueta: 'Km', tipo: 'numero' }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }], boton: 'Apuntar', en: 'trayectos' },
        { tipo: 'lista', de: "invierte(ordena(del_mes, dia))", texto: '{que}', detalle: '{fecha(dia)}', derecha: '{num(km)} km', quitar: true, vacia: 'Este mes no hay trayectos' },
        { tipo: 'fila', piezas: [{ tipo: 'boton', texto: '‹ Mes anterior', haz: 'mes_anterior' }, { tipo: 'boton', texto: 'Mes siguiente ›', haz: 'mes_siguiente', activo: 'atras > 0' }] },
        { tipo: 'campo', dato: 'precio', formato: 'numero', etiqueta: 'Euros por kilómetro' },
        { tipo: 'texto', estilo: 'nota', texto: 'Hasta 0,26 € por kilómetro no paga IRPF.' },
      ],
      como_se_usa: 'Dime «45 kilómetros a ver a un cliente» y lo sumo al mes.',
    },
    pruebas: [
      { con: { trayectos: [{ que: 'Getafe', km: 45, dia: '$hoy' }] }, lee: ['45 km', '11,70 €'], pasos: [{ envia: 'Apuntar', valores: { que: 'Toledo', km: '70,5', dia: '2020-02-03' } }, { lee: ['11,70 €', { no: 'Toledo' }] }, { envia: 'Apuntar', valores: { que: 'Alcalá', km: 55 } }, { lee: ['100 km', '26,00 €'] }, { pulsa: '‹ Mes anterior' }, { lee: ['0,00 €', 'no hay trayectos'] }, { pulsa: 'Mes siguiente ›' }, { pon: 'Euros por kilómetro', valor: 0.3 }, { lee: ['30,00 €'] }] },
    ],
  },
  {
    id: 'coche_a_punto',
    pide: [
      'Qué tengo que revisar en el coche antes de un viaje largo', 'Pon el coche a punto para las vacaciones', 'Comprobaciones antes de salir a la carretera', 'Mirar el aceite, las ruedas y todo eso',
      'Qué es obligatorio llevar en el coche', 'Subimos a la nieve en coche, ¿qué llevo?', 'Revisión rápida antes de coger la autopista',
    ],
    para: 'Lo que hay que mirar y llevar en el coche antes de un viaje. No lleva las fechas de los mantenimientos.',
    ajusta: { ninos: 'true si van niños', nieve: 'true si va a haber nieve o hielo' },
    invento: {
      nombre: 'Coche a punto', icono: '🚙', resumen: 'Lo que hay que mirar y llevar antes de salir',
      datos: { ninos: false, nieve: false, ver: 'Mirar', cosas: COCHE },
      calculos: { mias: "filtra(cosas, para == 'Todo' o (para == 'ninos' y ninos) o (para == 'nieve' y nieve))", faltan: 'cuenta(mias, no hecho)' },
      acciones: { desmarcar_todo: [{ cada: 'cosas', haz: [{ pon: 'cosas', fila: 'indice', campo: 'hecho', valor: 'falso' }] }] },
      cuerpo: { forma: 'emoji', emoji: '🚙' },
      pantalla: [
        { tipo: 'progreso', valor: 'cuenta(mias) - faltan', max: 'cuenta(mias)', etiqueta: "{faltan == 0 ? '¡Listo para salir!' : faltan == 1 ? 'Falta 1' : 'Faltan ' + faltan}", tono: 'verde' },
        { tipo: 'opciones', dato: 'ver', opciones: [{ texto: 'Qué mirar', valor: 'Mirar' }, { texto: 'Qué llevar', valor: 'Llevar' }] },
        { tipo: 'lista', de: 'filtra(mias, seccion == ver)', texto: '{que}', marca: 'hecho', quitar: false },
        { tipo: 'fila', piezas: [{ tipo: 'interruptor', dato: 'ninos', etiqueta: 'Niños' }, { tipo: 'interruptor', dato: 'nieve', etiqueta: 'Nieve' }] },
        { tipo: 'boton', texto: 'Desmarcar todo', haz: 'desmarcar_todo', estilo: 'suave', activo: 'faltan < cuenta(mias)' },
      ],
      como_se_usa: 'Ve tachando lo que compruebes. Dime si van niños o si hay nieve.',
    },
    pruebas: [
      { con: { nieve: true }, lee: ['Faltan 20', 'Anticongelante', { no: 'Cadenas' }], pasos: [{ marca: 'Nivel de aceite' }, { lee: ['Faltan 19'] }, { pon: '', valor: 'Llevar' }, { lee: ['Baliza V16', 'Cadenas'] }, { pon: 'Nieve' }, { lee: ['Faltan 15', { no: 'Cadenas' }] }, { pulsa: 'Desmarcar todo' }, { lee: ['Faltan 16'] }] },
    ],
  },
  {
    id: 'bingo_carretera',
    pide: [
      'Un juego para que los niños no se aburran en el coche', 'Bingo de cosas que se ven por la carretera', 'Los críos preguntan cuánto falta, entretenlos', 'Buscar cosas por la ventanilla',
      'Juego de viaje tipo veo veo', 'Quién ve antes una vaca', 'Entretenimiento para un viaje largo con peques',
    ],
    para: 'Juego para el coche: un cartón de bingo con cosas que se ven por la ventanilla.',
    invento: {
      nombre: 'Bingo de carretera', icono: '👀', resumen: 'Toca lo que veas por la ventanilla',
      datos: { todas: COSAS_DEL_CAMINO, carton: COSAS_DEL_CAMINO.filter((_, i) => i % 3 === 0).slice(0, 9).map((que) => ({ que, visto: false })), cantada: false },
      calculos: {
        vistas: 'cuenta(carton, visto)', bingo: 'vistas == 9',
        linea: "alguna([[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8]], carton[fila[0]].visto y carton[fila[1]].visto y carton[fila[2]].visto)",
      },
      acciones: {
        visto: [{ pon: 'carton', fila: 'indice', campo: 'visto', valor: 'no fila.visto' }, { suena: 'toque' }, { si: 'bingo', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Bingo!' }], sino: [{ si: 'linea y no cantada', haz: [{ pon: 'cantada', valor: 'verdadero' }, { suena: 'bien' }, { di: '¡Línea!' }] }] }],
        otro_carton: [{ vacia: 'carton' }, { cada: 'primeros(baraja(todas), 9)', haz: [{ anade: 'carton', fila: { que: 'fila', visto: 'falso' } }] }, { pon: 'cantada', valor: 'falso' }],
      },
      cuerpo: { forma: 'texto', texto: "{bingo ? '¡Bingo!' : vistas + '/9'}" },
      pantalla: [
        { tipo: 'texto', si: 'linea o bingo', texto: "{bingo ? '¡Cartón completo!' : '¡Línea! Ahora, a por el bingo'}", tono: 'luz' },
        { tipo: 'rejilla', de: 'carton', columnas: 3, texto: '{que}', tono: "visto ? 'verde' : 'normal'", toca: 'visto' },
        { tipo: 'boton', texto: 'Otro cartón', haz: 'otro_carton', estilo: 'principal' },
      ],
      como_se_usa: 'Que cada uno toque lo que vea. Con tres en raya, línea; con todo, bingo.',
    },
    pruebas: [
      { lee: ['0/9'], pasos: [{ casilla: 0 }, { casilla: 1 }, { lee: ['2/9', { no: 'Línea' }] }, { casilla: 2 }, { lee: ['¡Línea!', { efecto: 'di' }] }, { casilla: 2 }, { lee: ['2/9', { no: 'Línea' }] }, { casilla: 2 }, { casilla: 3 }, { casilla: 4 }, { casilla: 5 }, { casilla: 6 }, { casilla: 7 }, { casilla: 8 }, { lee: ['¡Bingo!', { efecto: 'celebra' }] }, { pulsa: 'Otro cartón' }, { lee: ['0/9'] }] },
    ],
  },
  {
    id: 'provincias_visitadas',
    pide: [
      'Qué provincias de España me faltan por conocer', 'Marca los sitios de España en los que he estado', 'Quiero visitar las cincuenta provincias', 'Mapa de provincias visitadas',
      'Ya he estado en Soria y en Teruel, apúntalo', 'Cuánta España conozco', 'Reto de recorrer todas las comunidades',
    ],
    para: 'Marcar las provincias españolas que se conocen, por comunidades, y ver cuántas faltan.',
    ajusta: { conozco: 'provincias que dice que conoce, con su nombre oficial: ["Soria","Teruel","Gipuzkoa","Islas Baleares"]', comunidad: "'Todas' o una comunidad: 'Andalucía', 'Aragón', 'Castilla y León', 'Galicia'…" },
    invento: {
      nombre: 'Mis provincias', icono: '🇪🇸', resumen: 'Las provincias que conoces y las que te faltan',
      datos: { comunidad: 'Todas', conozco: [], provincias: PROVINCIAS, sugerida: '' },
      calculos: { elegida: 'comunidad', ver: "filtra(provincias, elegida == 'Todas' o fila.comunidad == elegida)", vistas: 'cuenta(provincias, contiene(conozco, nombre))' },
      acciones: {
        marcar_provincia: [{ si: 'contiene(conozco, nombre)', haz: [{ quita: 'conozco', donde: 'fila == nombre' }], sino: [{ anade: 'conozco', valor: 'nombre' }, { suena: 'toque' }, { si: 'vistas == cuenta(provincias)', haz: [{ celebra: true }, { di: '¡Conoces toda España!' }] }] }],
        una_que_me_falte: [{ si: 'vistas < cuenta(provincias)', haz: [{ pon: 'sugerida', valor: 'elige(filtra(provincias, no contiene(conozco, nombre))).nombre' }, { di: '¿Qué tal {sugerida}?' }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'vistas', max: 'cuenta(provincias)', texto: '{vistas}/{cuenta(provincias)}' },
      pantalla: [
        { tipo: 'opciones', dato: 'comunidad', opciones: "une('Todas', unicos(provincias.comunidad))" },
        { tipo: 'rejilla', de: 'ver', columnas: 2, texto: '{nombre}', tono: "contiene(conozco, nombre) ? 'verde' : 'normal'", toca: 'marcar_provincia' },
        { tipo: 'boton', texto: 'Propón una que me falte', haz: 'una_que_me_falte', activo: 'vistas < cuenta(provincias)' },
        { tipo: 'texto', si: "sugerida != ''", estilo: 'grande', texto: '¿Qué tal {sugerida}?', tono: 'luz' },
      ],
      como_se_usa: 'Toca las que conoces y se ponen verdes, o dime «he estado en Soria».',
    },
    pruebas: [
      { con: { comunidad: 'Aragón', conozco: ['Soria', 'Teruel'] }, lee: ['2/52', 'Teruel', { no: 'Soria' }], pasos: [{ toca: 'Huesca' }, { lee: ['3/52'] }, { toca: 'Teruel' }, { lee: ['2/52'] }, { pon: '', valor: 'Todas' }, { toca: 'Toledo' }, { lee: ['3/52'] }, { pulsa: 'Propón una que me falte' }, { lee: ['¿Qué tal', { efecto: 'di' }] }] },
      { lee: ['0/52'] },
    ],
  },
  {
    id: 'diario_viaje',
    pide: [
      'Quiero escribir un diario del viaje', 'Apunta lo que hemos hecho hoy en Lisboa', 'Cuaderno de recuerdos de las vacaciones', 'Lo mejor de cada día del viaje',
      'Guardar anécdotas para no olvidarlas', 'Un diario de a bordo', 'Ponle nota a cada día de las vacaciones',
    ],
    para: 'Escribir lo vivido cada día de un viaje, con el sitio y una nota. No es para planear lo que se va a hacer.',
    ajusta: { dias: 'lo que ya cuente: [{"texto":"Cenamos en la Alfama","dia":"2027-05-03","donde":"Lisboa","nota":5}]' },
    invento: {
      nombre: 'Diario de viaje', icono: '📔', resumen: 'Lo vivido cada día, para no olvidarlo',
      datos: { dias: [] },
      calculos: { orden: 'invierte(ordena(dias, dia))', mejor: 'el_mayor(dias, nota)' },
      acciones: { hacer_el_resumen: [{ pregunta: "Escribe un resumen corto y bonito de mi viaje con esto: {junta(mapa(ordena(dias, dia), fecha(dia) + ', ' + donde + ': ' + texto), '. ')}" }] },
      cuerpo: { forma: 'emoji', emoji: '📖' },
      pantalla: [
        { tipo: 'formulario', campos: [{ id: 'texto', etiqueta: '¿Qué tal hoy?', tipo: 'largo' }, { id: 'donde', etiqueta: 'Dónde', obligatorio: false }, { id: 'dia', etiqueta: 'Día', tipo: 'fecha', inicial: 'hoy()' }, { id: 'nota', etiqueta: 'El día, del 1 al 5', tipo: 'opciones', opciones: 'rango(1, 5)', inicial: '4' }], boton: 'Guardar', en: 'dias' },
        { tipo: 'texto', si: 'cuenta(dias) > 1', texto: "El mejor día: {fecha(mejor.dia)}{mejor.donde == '' ? '' : ', ' + mejor.donde}", tono: 'luz' },
        { tipo: 'lista', de: 'orden', texto: '{texto}', detalle: "{fecha(dia)}{donde == '' ? '' : ' · ' + donde}", derecha: '{nota}/5', quitar: true, vacia: 'Tu primer recuerdo irá aquí' },
        { tipo: 'boton', texto: 'Hazme el resumen del viaje', haz: 'hacer_el_resumen', si: 'cuenta(dias) > 1' },
      ],
      como_se_usa: 'Cuéntame cómo ha ido el día y lo guardo.',
    },
    pruebas: [
      { con: { dias: [{ texto: 'Tranvía 28', dia: '2027-05-03', donde: 'Lisboa', nota: 4 }] }, lee: ['Tranvía 28'], pasos: [{ envia: 'Guardar', valores: { texto: 'Playa de Guincho', dia: '2027-05-04', donde: 'Cascais', nota: 5 } }, { lee: ['1. Playa de Guincho', '2. Tranvía 28', 'El mejor día: 4 may 2027, Cascais|El mejor día: mar 4 may, Cascais', '5/5'] }, { quita: 'Guincho' }, { lee: [{ no: 'Cascais' }] }] },
    ],
  },
];
