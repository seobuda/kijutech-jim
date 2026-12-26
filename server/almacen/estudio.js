// Herramientas para estudiar. Cómo se escribe una: docs/inventos/almacen.md
export const titulo = 'Estudio';
export const icono = '🎓';

/** Botones con las respuestas: verde la buena, coral la que se ha tocado mal. */
const respuestas = (de, buena, columnas = 2) => ({
  tipo: 'rejilla', de, columnas, texto: '{fila}', activo: 'no respondida', toca: 'responder',
  tono: `no respondida ? 'normal' : fila == ${buena} ? 'verde' : fila == elegida ? 'coral' : 'suave'`,
});
/** El mayor divisor común de x y c, sin decimales (exacto mientras c < tope²). */
const divisor = (x, c, tope = 100) =>
  `max(max(filtra(rango(1, ${tope}), resto(${c}, fila) == 0 y resto(${x}, fila) == 0)), max(mapa(filtra(rango(1, ${tope}), resto(${c}, fila) == 0 y resto(${x}, ${c} / fila) == 0), ${c} / fila)))`;
/** La descomposición en factores primos de un número hasta 9999, en texto. */
const factores = (n) =>
  `${n} == 1 ? '1' : junta(une(mapa(filtra(primos, resto(${n}, fila) == 0), num(fila) + ['', '', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹', '¹⁰', '¹¹', '¹²', '¹³'][cuenta(rango(1, 13), fuera ^ fila <= ${n} y resto(${n}, fuera ^ fila) == 0)]), mapa(filtra(rango(1, 99), resto(${n}, fila) == 0 y ${n} / fila > 97 y todas(primos, resto(${n} / fuera, fila) != 0)), num(${n} / fila))), ' × ')`;
const numero = (dato, etiqueta) => ({ tipo: 'campo', dato, formato: 'numero', etiqueta });

// ---------- datos de los tests ----------
const filas = (texto, campos) => texto.trim().split(/\s*\|\s*/).map((f) => Object.fromEntries(f.split(/\s*=\s*/).map((v, i) => [campos[i], v])));
const zona = (z, texto) => filas(texto, ['p', 'c']).map((f) => ({ ...f, z }));
const PAISES = [
  ...zona('Europa', 'Francia=París|Portugal=Lisboa|Italia=Roma|Alemania=Berlín|Reino Unido=Londres|Irlanda=Dublín|Bélgica=Bruselas|Países Bajos=Ámsterdam|Suiza=Berna|Austria=Viena|Grecia=Atenas|Polonia=Varsovia|Chequia=Praga|Hungría=Budapest|Rumanía=Bucarest|Bulgaria=Sofía|Croacia=Zagreb|Serbia=Belgrado|Eslovenia=Liubliana|Eslovaquia=Bratislava|Dinamarca=Copenhague|Suecia=Estocolmo|Noruega=Oslo|Finlandia=Helsinki|Islandia=Reikiavik|Estonia=Tallin|Letonia=Riga|Lituania=Vilna|Ucrania=Kiev|Rusia=Moscú|Turquía=Ankara|Albania=Tirana|Malta=La Valeta|Chipre=Nicosia'),
  ...zona('América', 'Estados Unidos=Washington D. C.|Canadá=Ottawa|México=Ciudad de México|Cuba=La Habana|Guatemala=Ciudad de Guatemala|Honduras=Tegucigalpa|El Salvador=San Salvador|Nicaragua=Managua|Costa Rica=San José|Panamá=Ciudad de Panamá|República Dominicana=Santo Domingo|Jamaica=Kingston|Haití=Puerto Príncipe|Colombia=Bogotá|Venezuela=Caracas|Ecuador=Quito|Perú=Lima|Bolivia=Sucre|Chile=Santiago|Argentina=Buenos Aires|Uruguay=Montevideo|Paraguay=Asunción|Brasil=Brasilia'),
  ...zona('Asia y Oceanía', 'China=Pekín|Japón=Tokio|Corea del Sur=Seúl|Corea del Norte=Pionyang|India=Nueva Delhi|Pakistán=Islamabad|Nepal=Katmandú|Bangladés=Daca|Tailandia=Bangkok|Vietnam=Hanói|Camboya=Nom Pen|Filipinas=Manila|Malasia=Kuala Lumpur|Mongolia=Ulán Bator|Kazajistán=Astaná|Irán=Teherán|Irak=Bagdad|Arabia Saudí=Riad|Emiratos Árabes=Abu Dabi|Jordania=Amán|Líbano=Beirut|Siria=Damasco|Australia=Canberra|Nueva Zelanda=Wellington'),
  ...zona('África', 'Marruecos=Rabat|Argelia=Argel|Túnez=Túnez|Libia=Trípoli|Egipto=El Cairo|Senegal=Dakar|Malí=Bamako|Ghana=Acra|Nigeria=Abuya|Camerún=Yaundé|Etiopía=Adís Abeba|Kenia=Nairobi|Uganda=Kampala|Tanzania=Dodoma|Angola=Luanda|Mozambique=Maputo|Madagascar=Antananarivo|Namibia=Windhoek|Mauritania=Nuakchot|Sudán=Jartum'),
  ...zona('España', 'Andalucía=Sevilla|Aragón=Zaragoza|Asturias=Oviedo|Islas Baleares=Palma|Cantabria=Santander|Castilla-La Mancha=Toledo|Castilla y León=Valladolid|Cataluña=Barcelona|Comunidad Valenciana=Valencia|Extremadura=Mérida|Galicia=Santiago de Compostela|La Rioja=Logroño|Navarra=Pamplona|País Vasco=Vitoria-Gasteiz'),
];
const VERBOS = filas(`be=was/were=been=ser, estar|become=became=become=llegar a ser|begin=began=begun=empezar|break=broke=broken=romper|bring=brought=brought=traer|build=built=built=construir|buy=bought=bought=comprar|catch=caught=caught=atrapar|choose=chose=chosen=elegir|come=came=come=venir|cost=cost=cost=costar|cut=cut=cut=cortar|do=did=done=hacer|draw=drew=drawn=dibujar|drink=drank=drunk=beber|drive=drove=driven=conducir|eat=ate=eaten=comer|fall=fell=fallen=caer|feel=felt=felt=sentir|fight=fought=fought=pelear|find=found=found=encontrar|fly=flew=flown=volar|forget=forgot=forgotten=olvidar|get=got=got/gotten=conseguir|give=gave=given=dar|go=went=gone=ir|have=had=had=tener, haber|hear=heard=heard=oír|keep=kept=kept=guardar|know=knew=known=saber, conocer|leave=left=left=salir, dejar|lose=lost=lost=perder|make=made=made=hacer, fabricar|meet=met=met=conocer, quedar|pay=paid=paid=pagar|put=put=put=poner|read=read=read=leer|run=ran=run=correr|say=said=said=decir|see=saw=seen=ver|sell=sold=sold=vender|send=sent=sent=enviar|sing=sang=sung=cantar|sit=sat=sat=sentarse|sleep=slept=slept=dormir|speak=spoke=spoken=hablar|spend=spent=spent=gastar|swim=swam=swum=nadar|take=took=taken=tomar, coger|teach=taught=taught=enseñar|tell=told=told=contar|think=thought=thought=pensar|understand=understood=understood=entender|wake=woke=woken=despertar|wear=wore=worn=llevar puesto|win=won=won=ganar|write=wrote=written=escribir`, ['b', 'pas', 'par', 'e']);
/** Los 118 elementos: símbolo, nombre, masa y familia. */
const FAMILIAS = { a: 'Metal alcalino', t: 'Alcalinotérreo', m: 'Metal de transición', o: 'Otro metal', s: 'Metaloide', n: 'No metal', h: 'Halógeno', g: 'Gas noble', l: 'Lantánido', c: 'Actínido', d: 'Sin confirmar' };
const ELEMENTOS = `H Hidrógeno 1,008 n|He Helio 4,003 g|Li Litio 6,94 a|Be Berilio 9,012 t|B Boro 10,81 s|C Carbono 12,011 n|N Nitrógeno 14,007 n|O Oxígeno 15,999 n|F Flúor 18,998 h|Ne Neón 20,18 g|Na Sodio 22,99 a|Mg Magnesio 24,305 t|Al Aluminio 26,982 o|Si Silicio 28,085 s|P Fósforo 30,974 n|S Azufre 32,06 n|Cl Cloro 35,45 h|Ar Argón 39,95 g|K Potasio 39,098 a|Ca Calcio 40,078 t|Sc Escandio 44,956 m|Ti Titanio 47,867 m|V Vanadio 50,942 m|Cr Cromo 51,996 m|Mn Manganeso 54,938 m|Fe Hierro 55,845 m|Co Cobalto 58,933 m|Ni Níquel 58,693 m|Cu Cobre 63,546 m|Zn Zinc 65,38 m|Ga Galio 69,723 o|Ge Germanio 72,63 s|As Arsénico 74,922 s|Se Selenio 78,971 n|Br Bromo 79,904 h|Kr Kriptón 83,798 g|Rb Rubidio 85,468 a|Sr Estroncio 87,62 t|Y Itrio 88,906 m|Zr Circonio 91,224 m|Nb Niobio 92,906 m|Mo Molibdeno 95,95 m|Tc Tecnecio 98 m|Ru Rutenio 101,07 m|Rh Rodio 102,91 m|Pd Paladio 106,42 m|Ag Plata 107,87 m|Cd Cadmio 112,41 m|In Indio 114,82 o|Sn Estaño 118,71 o|Sb Antimonio 121,76 s|Te Telurio 127,6 s|I Yodo 126,9 h|Xe Xenón 131,29 g|Cs Cesio 132,91 a|Ba Bario 137,33 t|La Lantano 138,91 l|Ce Cerio 140,12 l|Pr Praseodimio 140,91 l|Nd Neodimio 144,24 l|Pm Prometio 145 l|Sm Samario 150,36 l|Eu Europio 151,96 l|Gd Gadolinio 157,25 l|Tb Terbio 158,93 l|Dy Disprosio 162,5 l|Ho Holmio 164,93 l|Er Erbio 167,26 l|Tm Tulio 168,93 l|Yb Iterbio 173,05 l|Lu Lutecio 174,97 l|Hf Hafnio 178,49 m|Ta Tántalo 180,95 m|W Wolframio 183,84 m|Re Renio 186,21 m|Os Osmio 190,23 m|Ir Iridio 192,22 m|Pt Platino 195,08 m|Au Oro 196,97 m|Hg Mercurio 200,59 m|Tl Talio 204,38 o|Pb Plomo 207,2 o|Bi Bismuto 208,98 o|Po Polonio 209 o|At Astato 210 h|Rn Radón 222 g|Fr Francio 223 a|Ra Radio 226 t|Ac Actinio 227 c|Th Torio 232,04 c|Pa Protactinio 231,04 c|U Uranio 238,03 c|Np Neptunio 237 c|Pu Plutonio 244 c|Am Americio 243 c|Cm Curio 247 c|Bk Berkelio 247 c|Cf Californio 251 c|Es Einstenio 252 c|Fm Fermio 257 c|Md Mendelevio 258 c|No Nobelio 259 c|Lr Lawrencio 262 c|Rf Rutherfordio 267 m|Db Dubnio 268 m|Sg Seaborgio 269 m|Bh Bohrio 270 m|Hs Hasio 269 m|Mt Meitnerio 278 d|Ds Darmstatio 281 d|Rg Roentgenio 282 d|Cn Copernicio 285 m|Nh Nihonio 286 d|Fl Flerovio 289 d|Mc Moscovio 290 d|Lv Livermorio 293 d|Ts Teneso 294 d|Og Oganesón 294 d`
  .split('|').map((x, i) => {
    const [s, n, m, f] = x.split(' ');
    const z = i + 1;
    const cierra = [0, 2, 10, 18, 36, 54, 86, 118]; // los gases nobles acaban cada periodo
    const p = cierra.findIndex((c) => z <= c);
    const va = z - cierra[p - 1]; // puesto dentro del periodo
    const largo = cierra[p] - cierra[p - 1];
    const g = largo === 32 ? (va <= 2 ? va : va <= 16 ? 0 : va - 14) : largo === 18 ? va : z === 1 ? 1 : va <= (largo === 2 ? 0 : 2) ? va : 18 - (largo - va);
    return { s, n, m, f: FAMILIAS[f], z, p, g, k: n.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase() };
  });
const PERSONAS = ['yo', 'tú', 'él, ella', 'nosotros', 'vosotros', 'ellos, ellas'];
const TIEMPOS = ['Presente', 'Imperfecto', 'Pretérito', 'Futuro', 'Condicional', 'Subjuntivo'];
/** Un verbo entero: lo regular sale solo y lo irregular se da escrito. `raiz`: la del futuro, si cambia. */
const verbo = (v, participio, gerundio, irregular = {}, raizFuturo = v) => {
  const [t, fin] = [v.slice(0, -2).replace(/í$/, 'i'), v.slice(-2).replace('í', 'i')];
  const f = raizFuturo.replace('í', 'i');
  const con = (r, x) => x.split(' ').map((y) => r + y).join(' ');
  return {
    v, participio, gerundio,
    Presente: irregular.pr ?? con(t, { ar: 'o as a amos áis an', er: 'o es e emos éis en', ir: 'o es e imos ís en' }[fin]),
    Imperfecto: irregular.im ?? con(t, fin === 'ar' ? 'aba abas aba ábamos abais aban' : 'ía ías ía íamos íais ían'),
    Preterito: irregular.pe ?? con(t, fin === 'ar' ? 'é aste ó amos asteis aron' : 'í iste ió imos isteis ieron'),
    Futuro: con(f, 'é ás á emos éis án'), Condicional: con(f, 'ía ías ía íamos íais ían'),
    Subjuntivo: irregular.su ?? con(t, fin === 'ar' ? 'e es e emos éis en' : 'a as a amos áis an'),
  };
};
const CONJUGA = [
  verbo('amar', 'amado', 'amando'), verbo('temer', 'temido', 'temiendo'), verbo('partir', 'partido', 'partiendo'),
  verbo('ser', 'sido', 'siendo', { pr: 'soy eres es somos sois son', im: 'era eras era éramos erais eran', pe: 'fui fuiste fue fuimos fuisteis fueron', su: 'sea seas sea seamos seáis sean' }),
  verbo('estar', 'estado', 'estando', { pr: 'estoy estás está estamos estáis están', pe: 'estuve estuviste estuvo estuvimos estuvisteis estuvieron', su: 'esté estés esté estemos estéis estén' }),
  verbo('haber', 'habido', 'habiendo', { pr: 'he has ha hemos habéis han', pe: 'hube hubiste hubo hubimos hubisteis hubieron', su: 'haya hayas haya hayamos hayáis hayan' }, 'habr'),
  verbo('tener', 'tenido', 'teniendo', { pr: 'tengo tienes tiene tenemos tenéis tienen', pe: 'tuve tuviste tuvo tuvimos tuvisteis tuvieron', su: 'tenga tengas tenga tengamos tengáis tengan' }, 'tendr'),
  verbo('hacer', 'hecho', 'haciendo', { pr: 'hago haces hace hacemos hacéis hacen', pe: 'hice hiciste hizo hicimos hicisteis hicieron', su: 'haga hagas haga hagamos hagáis hagan' }, 'har'),
  verbo('ir', 'ido', 'yendo', { pr: 'voy vas va vamos vais van', im: 'iba ibas iba íbamos ibais iban', pe: 'fui fuiste fue fuimos fuisteis fueron', su: 'vaya vayas vaya vayamos vayáis vayan' }),
  verbo('poder', 'podido', 'pudiendo', { pr: 'puedo puedes puede podemos podéis pueden', pe: 'pude pudiste pudo pudimos pudisteis pudieron', su: 'pueda puedas pueda podamos podáis puedan' }, 'podr'),
  verbo('decir', 'dicho', 'diciendo', { pr: 'digo dices dice decimos decís dicen', pe: 'dije dijiste dijo dijimos dijisteis dijeron', su: 'diga digas diga digamos digáis digan' }, 'dir'),
  verbo('querer', 'querido', 'queriendo', { pr: 'quiero quieres quiere queremos queréis quieren', pe: 'quise quisiste quiso quisimos quisisteis quisieron', su: 'quiera quieras quiera queramos queráis quieran' }, 'querr'),
  verbo('venir', 'venido', 'viniendo', { pr: 'vengo vienes viene venimos venís vienen', pe: 'vine viniste vino vinimos vinisteis vinieron', su: 'venga vengas venga vengamos vengáis vengan' }, 'vendr'),
  verbo('poner', 'puesto', 'poniendo', { pr: 'pongo pones pone ponemos ponéis ponen', pe: 'puse pusiste puso pusimos pusisteis pusieron', su: 'ponga pongas ponga pongamos pongáis pongan' }, 'pondr'),
  verbo('saber', 'sabido', 'sabiendo', { pr: 'sé sabes sabe sabemos sabéis saben', pe: 'supe supiste supo supimos supisteis supieron', su: 'sepa sepas sepa sepamos sepáis sepan' }, 'sabr'),
  verbo('salir', 'salido', 'saliendo', { pr: 'salgo sales sale salimos salís salen', su: 'salga salgas salga salgamos salgáis salgan' }, 'saldr'),
  verbo('dar', 'dado', 'dando', { pr: 'doy das da damos dais dan', pe: 'di diste dio dimos disteis dieron', su: 'dé des dé demos deis den' }),
  verbo('ver', 'visto', 'viendo', { pr: 'veo ves ve vemos veis ven', im: 'veía veías veía veíamos veíais veían', pe: 'vi viste vio vimos visteis vieron', su: 'vea veas vea veamos veáis vean' }),
  verbo('dormir', 'dormido', 'durmiendo', { pr: 'duermo duermes duerme dormimos dormís duermen', pe: 'dormí dormiste durmió dormimos dormisteis durmieron', su: 'duerma duermas duerma durmamos durmáis duerman' }),
  verbo('pedir', 'pedido', 'pidiendo', { pr: 'pido pides pide pedimos pedís piden', pe: 'pedí pediste pidió pedimos pedisteis pidieron', su: 'pida pidas pida pidamos pidáis pidan' }),
  verbo('jugar', 'jugado', 'jugando', { pr: 'juego juegas juega jugamos jugáis juegan', pe: 'jugué jugaste jugó jugamos jugasteis jugaron', su: 'juegue juegues juegue juguemos juguéis jueguen' }),
  verbo('traer', 'traído', 'trayendo', { pr: 'traigo traes trae traemos traéis traen', pe: 'traje trajiste trajo trajimos trajisteis trajeron', su: 'traiga traigas traiga traigamos traigáis traigan' }),
  verbo('oír', 'oído', 'oyendo', { pr: 'oigo oyes oye oímos oís oyen', im: 'oía oías oía oíamos oíais oían', pe: 'oí oíste oyó oímos oísteis oyeron', su: 'oiga oigas oiga oigamos oigáis oigan' }),
  verbo('conducir', 'conducido', 'conduciendo', { pr: 'conduzco conduces conduce conducimos conducís conducen', pe: 'conduje condujiste condujo condujimos condujisteis condujeron', su: 'conduzca conduzcas conduzca conduzcamos conduzcáis conduzcan' }),
];

/** Lo común de los tests de cuatro respuestas: contestar, contar aciertos y guardar lo fallado. */
const contestar = (buena, falla) => [
  { pon: 'elegida', valor: 'fila' }, { pon: 'respondida', valor: 'verdadero' }, { pon: 'hechas', valor: 'hechas + 1' },
  { si: `elegida == ${buena}`, haz: [{ pon: 'aciertos', valor: 'aciertos + 1' }, { suena: 'bien' }], sino: [{ suena: 'mal' }, { anade: 'falladas', fila: falla }] },
];

export default [
  {
    id: 'ecuacion_segundo_grado',
    pide: [
      'Resolver una ecuación de segundo grado', 'x al cuadrado menos 5x más 6 igual a cero', 'Ecuaciones cuadráticas paso a paso', 'La fórmula de menos b más menos raíz',
      'Calcula el discriminante', 'Cuánto vale la x en esta ecuación', 'Deberes de mates de tercero de la ESO: ecuaciones', 'Dibujar una parábola',
    ],
    para: 'Resuelve ax² + bx + c = 0 con todos los pasos y dibuja la parábola. No resuelve sistemas ni ecuaciones de tercer grado.',
    ajusta: { a: 'el número que va con x²', b: 'el que va con x (con su signo)', c: 'el que va solo (con su signo), con todo pasado al mismo lado' },
    invento: {
      nombre: 'Ecuación de 2.º grado', icono: '📈', resumen: 'Las soluciones, con todos los pasos',
      datos: { a: 1, b: -5, c: 6 },
      calculos: {
        ecuacion: "(a == 0 ? '' : (a == 1 ? '' : a == -1 ? '−' : num(a)) + 'x²') + (b == 0 ? '' : (b > 0 ? (a == 0 ? '' : ' + ') : ' − ') + (abs(b) == 1 ? '' : num(abs(b))) + 'x') + (c == 0 ? '' : (c > 0 ? ' + ' : ' − ') + num(abs(c))) + ' = 0'",
        d: 'b ^ 2 - 4 * a * c', r: 'd >= 0 ? raiz(d) : 0', x1: 'a != 0 ? (-b + r) / (2 * a) : b != 0 ? -c / b : 0', x2: 'a != 0 ? (-b - r) / (2 * a) : x1',
        clase: "a == 0 ? (b == 0 ? 'nada' : 'recta') : d < 0 ? 'ninguna' : d == 0 ? 'doble' : 'dos'",
        respuesta: "clase == 'dos' ? 'x = ' + num(x1) + ' y x = ' + num(x2) : clase == 'doble' ? 'x = ' + num(x1) + ' (doble)' : clase == 'recta' ? 'x = ' + num(x1) : clase == 'ninguna' ? 'No tiene solución real' : 'Aquí no hay ninguna x'",
        pasos: "clase == 'nada' ? [] : clase == 'recta' ? ['Sin x² es de primer grado: se despeja la x', 'x = ' + num(-c) + ' / ' + num(b) + ' = ' + num(x1)] : une(['La fórmula: x = (−b ± √(b² − 4ac)) / 2a', 'Dentro de la raíz: (' + num(b) + ')² − 4 · (' + num(a) + ') · (' + num(c) + ') = ' + num(d)], clase == 'ninguna' ? ['Sale negativo: no hay raíz, así que no hay solución real'] : clase == 'doble' ? ['Sale cero: hay una sola solución', 'x = ' + num(-b) + ' / ' + num(2 * a) + ' = ' + num(x1)] : ['La raíz: √' + num(d) + ' = ' + num(r), 'Con el más: (' + num(-b) + ' + ' + num(r) + ') / ' + num(2 * a) + ' = ' + num(x1), 'Con el menos: (' + num(-b) + ' − ' + num(r) + ') / ' + num(2 * a) + ' = ' + num(x2)])",
        centro: 'a != 0 ? -b / (2 * a) : 0', ancho_dibujo: "clase == 'dos' ? max(2, abs(x1 - x2)) : 4",
      },
      cuerpo: { forma: 'texto', texto: "{clase == 'dos' ? 'x=' + num(x1) + ' x=' + num(x2) : clase == 'ninguna' ? 'Sin solución' : clase == 'nada' ? '¿x?' : 'x=' + num(x1)}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{ecuacion}', tono: 'luz' },
        { tipo: 'fila', piezas: [numero('a', 'a (con x²)'), numero('b', 'b (con x)'), numero('c', 'c (solo)')] },
        { tipo: 'texto', texto: '{respuesta}', tono: "clase == 'ninguna' o clase == 'nada' ? 'coral' : 'verde'", estilo: 'titulo', si: "clase != 'dos' y clase != 'recta'" },
        { tipo: 'lista', de: 'pasos', texto: '{fila}', vacia: 'Pon un número en a o en b' },
        { tipo: 'grafico', forma: 'linea', de: 'rango(-6, 6)', etiqueta: '{num(centro + fila * ancho_dibujo / 6, 1)}', valor: 'a * (centro + fila * ancho_dibujo / 6) ^ 2 + b * (centro + fila * ancho_dibujo / 6) + c', texto: '{num(a * (centro + fila * ancho_dibujo / 6) ^ 2 + b * (centro + fila * ancho_dibujo / 6) + c, 1)}', tono: 'azul', si: 'a != 0' },
      ],
      como_se_usa: 'Pon los tres números, con su signo, y salen las soluciones y los pasos.',
    },
    pruebas: [
      { con: { a: 2, b: 3, c: -5 }, lee: ['2x² + 3x − 5 = 0', '= 49', '√49 = 7', '= 1', '= -2,5', 'x=1 x=-2,5'], pasos: [{ pon: 'c (solo)', valor: 5 }, { lee: ['No tiene solución real', '= -31'] }] },
      { con: { a: 1, b: -4, c: 4 }, lee: ['x² − 4x + 4 = 0', 'x = 2 (doble)'], pasos: [{ pon: 'a (con x²)', valor: 0 }, { lee: ['x = -4 / -4 = 1', 'primer grado'] }, { pon: 'b (con x)', valor: 0 }, { lee: ['Aquí no hay ninguna x', 'Pon un número'] }] },
    ],
  },
  {
    id: 'regla_de_tres',
    pide: [
      'Hazme una regla de tres', 'Si 3 kilos cuestan 7 euros, cuánto cuestan 5', 'Regla de tres inversa', 'Si dos pintores tardan 6 días, cuánto tardan tres',
      'Proporcionalidad directa e inversa', 'Si 100 gramos tienen 250 calorías, cuántas tienen 40', 'Problemas de proporciones del instituto',
    ],
    para: 'Regla de tres, directa o inversa, con la cuenta explicada.',
    ajusta: { a: 'la primera cantidad', b: 'lo que le corresponde', c: 'la cantidad por la que se pregunta', tipo: "'Directa' (más es más) o 'Inversa' (más es menos)" },
    invento: {
      nombre: 'Regla de tres', icono: '⚖️', resumen: 'Si a tanto le toca tanto, cuánto le toca a lo otro',
      datos: { a: 2, b: 10, c: 5, tipo: 'Directa' },
      calculos: { arriba: "tipo == 'Directa' ? c * b : a * b", abajo: "tipo == 'Directa' ? a : c", x: 'abajo != 0 ? arriba / abajo : 0' },
      cuerpo: { forma: 'balanza', izquierda: 'b', derecha: 'x', nombre_izquierda: 'para {num(a)}', nombre_derecha: 'para {num(c)}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{num(a)} es a {num(b)}, y {num(c)} es a {num(x)}', tono: 'luz', si: 'abajo != 0' },
        { tipo: 'texto', texto: 'Con un cero ahí no se puede dividir', tono: 'coral', si: 'abajo == 0' },
        { tipo: 'fila', piezas: [numero('a', 'Si'), numero('b', 'es a')] },
        numero('c', 'Entonces, esto a cuánto es'),
        { tipo: 'opciones', dato: 'tipo', opciones: ['Directa', 'Inversa'] },
        { tipo: 'texto', estilo: 'nota', texto: "{tipo == 'Directa' ? 'Directa: si uno sube, el otro también (kilos y euros).' : 'Inversa: si uno sube, el otro baja (pintores y días).'}" },
        { tipo: 'texto', texto: "La cuenta: {tipo == 'Directa' ? num(c) + ' × ' + num(b) + ' ÷ ' + num(a) : num(a) + ' × ' + num(b) + ' ÷ ' + num(c)} = {num(x)}", si: 'abajo != 0' },
      ],
      como_se_usa: 'Pon los tres números que sabes y sale el cuarto.',
    },
    pruebas: [
      { con: { a: 3, b: 7.5, c: 5 }, lee: ['y 5 es a 12,5', '5 × 7,5 ÷ 3 = 12,5'], pasos: [{ pon: 'Si', valor: 0 }, { lee: ['no se puede dividir'] }] },
      { con: { a: 2, b: 6, c: 3, tipo: 'Inversa' }, lee: ['y 3 es a 4', '2 × 6 ÷ 3 = 4'], pasos: [{ pon: 'Entonces, esto a cuánto es', valor: 8 }, { lee: ['y 8 es a 1,5'] }] },
    ],
  },
  {
    id: 'fracciones',
    pide: [
      'Sumar fracciones', 'Cuánto es un medio más un tercio', 'Simplificar una fracción', 'Dividir y multiplicar fracciones con pasos',
      'Ayuda con las fracciones de sexto', 'Restar tres cuartos menos dos quintos', 'Pasar una fracción a decimal', 'Común denominador',
    ],
    para: 'Suma, resta, multiplica y divide dos fracciones, simplifica el resultado y explica los pasos.',
    ajusta: { n1: 'el de arriba de la primera', d1: 'el de abajo de la primera', cuenta: "'+', '−', '×' o '÷'", n2: 'el de arriba de la segunda', d2: 'el de abajo de la segunda' },
    invento: {
      nombre: 'Fracciones', icono: '🍕', resumen: 'Opera con dos fracciones y mira los pasos',
      datos: { n1: 1, d1: 2, cuenta: '+', n2: 1, d2: 3 },
      calculos: {
        vale: "d1 >= 1 y d2 >= 1 y d1 <= 400 y d2 <= 400 y todas([n1, d1, n2, d2], fila == redondea(fila)) y no (cuenta == '÷' y n2 == 0)",
        comun: `vale ? d1 * d2 / ${divisor('d1', 'd2')} : 1`,
        n: "no vale ? 0 : cuenta == '+' ? n1 * comun / d1 + n2 * comun / d2 : cuenta == '−' ? n1 * comun / d1 - n2 * comun / d2 : cuenta == '×' ? n1 * n2 : n1 * d2 * (n2 < 0 ? -1 : 1)",
        d: "no vale ? 1 : cuenta == '+' o cuenta == '−' ? comun : cuenta == '×' ? d1 * d2 : d1 * abs(n2)",
        g: `n == 0 ? d : ${divisor('abs(n)', 'd', 400)}`, nf: 'n / g', df: 'd / g', final: "df == 1 ? num(nf) : num(nf) + '/' + num(df)",
        entero: 'suelo(abs(nf) / df)', sobra: 'resto(abs(nf), df)',
        pasos: "no vale ? [] : une(cuenta == '+' o cuenta == '−' ? ['El denominador común de ' + num(d1) + ' y ' + num(d2) + ' es ' + num(comun), num(n1) + '/' + num(d1) + ' es ' + num(n1 * comun / d1) + '/' + num(comun) + ', y ' + num(n2) + '/' + num(d2) + ' es ' + num(n2 * comun / d2) + '/' + num(comun), 'Se ' + (cuenta == '+' ? 'suman' : 'restan') + ' los de arriba: ' + num(n) + '/' + num(d)] : cuenta == '×' ? ['Arriba por arriba y abajo por abajo: ' + num(n) + '/' + num(d)] : ['Se multiplica en cruz: ' + num(n1) + ' × ' + num(d2) + ' arriba y ' + num(d1) + ' × ' + num(n2) + ' abajo', 'Queda ' + num(n) + '/' + num(d)], g > 1 ? ['Se simplifica dividiendo entre ' + num(g) + ': ' + final] : ['Ya no se puede simplificar más'])",
      },
      cuerpo: { forma: 'texto', texto: "{vale ? final : '¿?'}" },
      pantalla: [
        { tipo: 'fila', piezas: [numero('n1', 'Primera, arriba'), numero('n2', 'Segunda, arriba')] },
        { tipo: 'fila', piezas: [numero('d1', 'Primera, abajo'), numero('d2', 'Segunda, abajo')] },
        { tipo: 'opciones', dato: 'cuenta', opciones: ['+', '−', '×', '÷'] },
        { tipo: 'texto', estilo: 'grande', texto: '{num(n1)}/{num(d1)} {cuenta} {num(n2)}/{num(d2)} = {final}', tono: 'luz', si: 'vale' },
        { tipo: 'texto', tono: 'coral', si: 'no vale', texto: "{cuenta == '÷' y n2 == 0 ? 'No se puede dividir entre cero' : 'Pon números enteros; los de abajo, entre 1 y 400'}" },
        { tipo: 'texto', si: 'vale', texto: "En decimal, {num(nf / df, df == 1 ? 0 : 3)}{entero > 0 y sobra > 0 ? '. También es ' + (nf < 0 ? 'menos ' : '') + entero + ' y ' + num(sobra) + '/' + num(df) : ''}" },
        { tipo: 'lista', de: 'pasos', texto: '{fila}', si: 'vale' },
      ],
      como_se_usa: 'Escribe las dos fracciones y elige la cuenta.',
    },
    pruebas: [
      { con: { n1: 3, d1: 4, cuenta: '+', n2: 5, d2: 6 }, lee: ['19/12', 'común de 4 y 6 es 12', '3/4 es 9/12, y 5/6 es 10/12', '1 y 7/12', '1,583'], pasos: [{ pon: 'Segunda, abajo', valor: 0 }, { lee: ['Pon números enteros'] }] },
      { con: { n1: 2, d1: 3, cuenta: '÷', n2: 4, d2: 9 }, lee: ['= 3/2', 'Queda 18/12', 'dividiendo entre 6: 3/2'], pasos: [{ pon: 'Segunda, arriba', valor: 0 }, { lee: ['No se puede dividir entre cero'] }] },
      { con: { n1: 1, d1: 2, cuenta: '−', n2: 1, d2: 2 }, lee: ['1/2 − 1/2 = 0'] },
      { con: { n1: 1, d1: 4, cuenta: '−', n2: 1, d2: 2 }, lee: ['= -1/4'] },
    ],
  },
  {
    id: 'areas_volumenes',
    pide: [
      'Área de un círculo', 'Volumen de un cilindro', 'Cómo se calcula el área de un triángulo', 'Fórmulas de geometría',
      'Metros cuadrados de una habitación de 4 por 3', 'Cuántos litros caben en un depósito redondo', 'Perímetro y superficie de un rectángulo', 'El volumen de una esfera de radio 5',
    ],
    para: 'Áreas, perímetros y volúmenes de las figuras más corrientes, con su fórmula.',
    ajusta: { figura: 'Cuadrado, Rectángulo, Triángulo, Círculo, Trapecio, Cubo, Caja, Cilindro, Cono o Esfera', m1: 'primera medida (lado, base, radio, largo o base mayor)', m2: 'segunda (altura, ancho o base menor)', m3: 'tercera (alto de la caja o del trapecio)', unidad: "'cm' o 'm'" },
    invento: {
      nombre: 'Áreas y volúmenes', icono: '📐', resumen: 'Elige la figura, pon las medidas y sale con su fórmula',
      datos: {
        figura: 'Rectángulo', m1: 5, m2: 3, m3: 2, unidad: 'cm',
        figuras: [
          { n: 'Cuadrado', e1: 'Lado', e2: '', e3: '', f: 'Área = lado × lado' }, { n: 'Rectángulo', e1: 'Base', e2: 'Altura', e3: '', f: 'Área = base × altura' }, { n: 'Triángulo', e1: 'Base', e2: 'Altura', e3: '', f: 'Área = base × altura ÷ 2' },
          { n: 'Círculo', e1: 'Radio', e2: '', e3: '', f: 'Área = π × radio²' }, { n: 'Trapecio', e1: 'Base mayor', e2: 'Base menor', e3: 'Altura', f: 'Área = (base mayor + base menor) × altura ÷ 2' }, { n: 'Cubo', e1: 'Lado', e2: '', e3: '', f: 'Volumen = lado³' },
          { n: 'Caja', e1: 'Largo', e2: 'Ancho', e3: 'Alto', f: 'Volumen = largo × ancho × alto' }, { n: 'Cilindro', e1: 'Radio', e2: 'Altura', e3: '', f: 'Volumen = π × radio² × altura' }, { n: 'Cono', e1: 'Radio', e2: 'Altura', e3: '', f: 'Volumen = π × radio² × altura ÷ 3' }, { n: 'Esfera', e1: 'Radio', e2: '', e3: '', f: 'Volumen = 4/3 × π × radio³' },
        ],
      },
      calculos: {
        esta: 'busca(figuras, n == figura) == nada ? figuras[1] : busca(figuras, n == figura)', con_volumen: "contiene(['Cubo', 'Caja', 'Cilindro', 'Cono', 'Esfera'], esta.n)",
        area: "esta.n == 'Cuadrado' ? m1 ^ 2 : esta.n == 'Rectángulo' ? m1 * m2 : esta.n == 'Triángulo' ? m1 * m2 / 2 : esta.n == 'Círculo' ? pi() * m1 ^ 2 : esta.n == 'Trapecio' ? (m1 + m2) * m3 / 2 : esta.n == 'Cubo' ? 6 * m1 ^ 2 : esta.n == 'Caja' ? 2 * (m1 * m2 + m1 * m3 + m2 * m3) : esta.n == 'Cilindro' ? 2 * pi() * m1 * (m1 + m2) : esta.n == 'Cono' ? pi() * m1 * (m1 + raiz(m1 ^ 2 + m2 ^ 2)) : 4 * pi() * m1 ^ 2",
        volumen: "esta.n == 'Cubo' ? m1 ^ 3 : esta.n == 'Caja' ? m1 * m2 * m3 : esta.n == 'Cilindro' ? pi() * m1 ^ 2 * m2 : esta.n == 'Cono' ? pi() * m1 ^ 2 * m2 / 3 : 4 / 3 * pi() * m1 ^ 3",
        contorno: "esta.n == 'Cuadrado' ? 4 * m1 : esta.n == 'Rectángulo' ? 2 * (m1 + m2) : esta.n == 'Círculo' ? 2 * pi() * m1 : 0", litros: "unidad == 'cm' ? volumen / 1000 : volumen * 1000",
      },
      cuerpo: { forma: 'texto', texto: "{num(con_volumen ? volumen : area)} {unidad}{con_volumen ? '³' : '²'}" },
      pantalla: [
        { tipo: 'opciones', dato: 'figura', etiqueta: 'Figura', opciones: 'figuras.n' },
        { tipo: 'fila', piezas: [numero('m1', '{esta.e1}'), { ...numero('m2', '{esta.e2}'), si: "esta.e2 != ''" }, { ...numero('m3', '{esta.e3}'), si: "esta.e3 != ''" }] },
        { tipo: 'opciones', dato: 'unidad', opciones: ['cm', 'm'] },
        { tipo: 'texto', texto: '{esta.f}', tono: 'luz' },
        { tipo: 'cifra', etiqueta: "{esta.n == 'Círculo' ? 'Longitud de la circunferencia' : 'Perímetro'}", valor: "num(contorno) + ' ' + unidad", si: 'contorno > 0' },
        { tipo: 'fila', si: 'con_volumen', piezas: [{ tipo: 'cifra', etiqueta: 'Caben', valor: "num(litros) + ' L'" }, { tipo: 'cifra', etiqueta: 'Superficie', valor: "num(area) + ' ' + unidad + '²'" }] },
      ],
      como_se_usa: 'Elige la figura y pon sus medidas.',
    },
    pruebas: [
      { con: { figura: 'Cilindro', m1: 10, m2: 20 }, lee: ['6283,19 cm³|6.283,19 cm³', '6,28 L', '1884,96 cm²|1.884,96 cm²', 'Radio: 10'], pasos: [{ pon: 'Figura', valor: 'Trapecio' }, { pon: 'Base mayor', valor: 8 }, { pon: 'Base menor', valor: 4 }, { pon: 'Altura', valor: 5 }, { lee: ['30,00 cm²|30 cm²', { no: 'Caben' }] }] },
      { con: { figura: 'Rectángulo', m1: 4, m2: 3, unidad: 'm' }, lee: ['12,00 m²|12 m²', 'Perímetro: 14,00 m|Perímetro: 14 m'] },
    ],
  },
  {
    id: 'porcentajes',
    pide: [
      'Cuánto es el 21 por ciento de 350', 'Calcular porcentajes', 'Qué porcentaje es 15 de 60', 'Ha pasado de 40 a 50, cuánto ha subido',
      'Quitarle un 30 por ciento a 80', 'Problemas de tantos por ciento', 'Cuánto costaba antes de la rebaja', 'He acertado 18 de 25, qué tanto por ciento es',
    ],
    para: 'Las seis cuentas con porcentajes, con la operación explicada: el tanto por ciento de un número, subir, bajar, qué porcentaje es, cuánto ha cambiado y cuánto era antes.',
    ajusta: { cuenta: "'El % de', 'Subir', 'Bajar', 'Qué % es', 'Cuánto cambia' o 'Cuánto era'", p: "el porcentaje; en 'Qué % es', la parte; en 'Cuánto cambia', el valor de antes", n: 'la cantidad; en «Cuánto cambia», el valor de ahora; en «Cuánto era», lo que ha quedado tras la rebaja' },
    invento: {
      nombre: 'Porcentajes', icono: '💯', resumen: 'Cualquier cuenta con tantos por ciento, explicada',
      datos: { cuenta: 'El % de', p: 20, n: 150 },
      calculos: {
        mal: "(cuenta == 'Qué % es' y n == 0) o (cuenta == 'Cuánto cambia' y p == 0) o (cuenta == 'Cuánto era' y p >= 100)",
        res: "mal ? 0 : cuenta == 'El % de' ? n * p / 100 : cuenta == 'Subir' ? n * (1 + p / 100) : cuenta == 'Bajar' ? n * (1 - p / 100) : cuenta == 'Qué % es' ? p / n * 100 : cuenta == 'Cuánto cambia' ? (n - p) / p * 100 : n / (1 - p / 100)",
        en_pct: "cuenta == 'Qué % es' o cuenta == 'Cuánto cambia'", listo: "mal ? '¿?' : en_pct ? (cuenta == 'Cuánto cambia' y res > 0 ? '+' : '') + num(res) + ' %' : num(res)",
        como: "cuenta == 'El % de' ? num(n) + ' × ' + num(p) + ' ÷ 100' : cuenta == 'Subir' ? num(n) + ' + ' + num(n) + ' × ' + num(p) + ' ÷ 100' : cuenta == 'Bajar' ? num(n) + ' − ' + num(n) + ' × ' + num(p) + ' ÷ 100' : cuenta == 'Qué % es' ? num(p) + ' ÷ ' + num(n) + ' × 100' : cuenta == 'Cuánto cambia' ? '(' + num(n) + ' − ' + num(p) + ') ÷ ' + num(p) + ' × 100' : num(n) + ' ÷ (100 − ' + num(p) + ') × 100'",
      },
      cuerpo: { forma: 'texto', texto: '{listo}' },
      pantalla: [
        { tipo: 'opciones', dato: 'cuenta', opciones: ['El % de', 'Subir', 'Bajar', 'Qué % es', 'Cuánto cambia', 'Cuánto era'] },
        { tipo: 'fila', piezas: [numero('p', "{cuenta == 'Qué % es' ? 'La parte' : cuenta == 'Cuánto cambia' ? 'Antes era' : cuenta == 'Cuánto era' ? 'Rebaja (%)' : 'Porcentaje'}"), numero('n', "{cuenta == 'Qué % es' ? 'El total' : cuenta == 'Cuánto cambia' ? 'Ahora es' : cuenta == 'Cuánto era' ? 'Ha quedado en' : 'De esta cantidad'}")] },
        { tipo: 'texto', texto: "{mal ? 'Con esos números no se puede calcular' : cuenta == 'El % de' ? 'El ' + num(p) + ' % de ' + num(n) + ' es ' + listo : cuenta == 'Subir' ? num(n) + ' más un ' + num(p) + ' % son ' + listo : cuenta == 'Bajar' ? num(n) + ' menos un ' + num(p) + ' % son ' + listo : cuenta == 'Qué % es' ? num(p) + ' es el ' + listo + ' de ' + num(n) : cuenta == 'Cuánto cambia' ? 'De ' + num(p) + ' a ' + num(n) + ': ' + listo : 'Antes de quitarle un ' + num(p) + ' % era ' + listo}", estilo: 'titulo', tono: "mal ? 'coral' : 'luz'" },
        { tipo: 'texto', texto: 'La cuenta: {como} = {listo}', si: 'no mal' },
      ],
      como_se_usa: 'Elige la cuenta y pon los dos números.',
    },
    pruebas: [
      { con: { p: 21, n: 350 }, lee: ['73,5', '350 × 21 ÷ 100 = 73,5'], pasos: [{ pon: 'Porcentaje', valor: 10 }, { lee: ['El 10 % de 350 es 35'] }] },
      { con: { cuenta: 'Cuánto cambia', p: 40, n: 50 }, lee: ['+25 %', 'De 40 a 50'], pasos: [{ pon: 'Antes era', valor: 0 }, { lee: ['no se puede calcular'] }] },
      { con: { cuenta: 'Cuánto era', p: 30, n: 56 }, lee: ['era 80', '56 ÷ (100 − 30) × 100 = 80'] },
      { con: { cuenta: 'Qué % es', p: 18, n: 25 }, lee: ['18 es el 72 % de 25'] },
      { con: { cuenta: 'Bajar', p: 30, n: 80 }, lee: ['80 menos un 30 % son 56'] },
    ],
  },
  {
    id: 'numeros_romanos',
    pide: [
      'Números romanos', 'Cómo se escribe 2026 en números romanos', 'Qué número es XLVII', 'Pasar a romanos',
      'MCMXCIV cuánto es', 'Traducir números romanos', 'En qué siglo es el XIX, léeme los romanos',
    ],
    para: 'Pasa un número a romanos y al revés, y explica cómo se forma.',
    ajusta: { escrito: 'lo que se quiere pasar: "2026" o "XLVII"' },
    invento: {
      nombre: 'Números romanos', icono: '🏛️', resumen: 'De números a romanos y de romanos a números',
      datos: { escrito: '2026', letras: [{ l: 'I', v: 1 }, { l: 'V', v: 5 }, { l: 'X', v: 10 }, { l: 'L', v: 50 }, { l: 'C', v: 100 }, { l: 'D', v: 500 }, { l: 'M', v: 1000 }] },
      calculos: {
        limpio: 'mayusculas(recorta(escrito))', es_cifra: 'numero(limpio) > 0', valores: 'mapa(parte(limpio, \'\'), suma(filtra(letras, l == fuera), v))',
        leido: 'suma(rango(0, max(0, cuenta(valores) - 1)), valores[fila] < valores[fila + 1] ? -valores[fila] : valores[fila])', n: 'es_cifra ? suelo(numero(limpio)) : leido',
        m: "junta(repite('M', suelo(n / 1000)), '')", c: "['', 'C', 'CC', 'CCC', 'CD', 'D', 'DC', 'DCC', 'DCCC', 'CM'][suelo(resto(n, 1000) / 100)]", x: "['', 'X', 'XX', 'XXX', 'XL', 'L', 'LX', 'LXX', 'LXXX', 'XC'][suelo(resto(n, 100) / 10)]", i: "['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX'][resto(n, 10)]",
        romano: "n >= 1 y n <= 3999 ? junta([m, c, x, i], '') : ''", raro: "no es_cifra y limpio != '' y (romano == '' o romano != limpio)",
        trozos: "filtra([[m, suelo(n / 1000) * 1000], [c, suelo(resto(n, 1000) / 100) * 100], [x, suelo(resto(n, 100) / 10) * 10], [i, resto(n, 10)]], fila[1] > 0)",
      },
      cuerpo: { forma: 'texto', texto: "{romano == '' o raro ? '¿?' : es_cifra ? romano : num(n)}" },
      pantalla: [
        { tipo: 'campo', dato: 'escrito', etiqueta: 'Un número o sus letras', pista: '2026 o MMXXVI' },
        { tipo: 'texto', estilo: 'grande', tono: "romano == '' o raro ? 'coral' : 'luz'", texto: "{limpio == '' ? 'Escribe algo arriba' : raro ? (romano == '' ? 'Eso no es un número romano' : 'Así no se escribe. ¿Querías decir ' + romano + '?') : romano == '' ? 'Solo llegan hasta 3999' : num(n) + ' = ' + romano}" },
        { tipo: 'lista', de: 'trozos', texto: '{fila[0]}', derecha: '{num(fila[1])}', si: "romano != '' y no raro" },
        { tipo: 'grupo', titulo: 'Las siete letras', piezas: [{ tipo: 'rejilla', de: 'letras', columnas: 4, texto: '{l} {v}' }, { tipo: 'texto', estilo: 'nota', texto: 'Una letra pequeña delante de una grande resta: IV es 4. No se repite más de tres veces seguidas.' }] },
      ],
      como_se_usa: 'Escribe un número, o las letras, y lo paso al otro lado.',
    },
    pruebas: [
      { con: { escrito: 'XLVII' }, lee: ['47 = XLVII', 'XL', 'VII'], pasos: [{ pon: 'Un número o sus letras', valor: 'mcmxciv' }, { lee: ['1994 = MCMXCIV', '(cuerpo: texto 1994)'] }, { pon: 'Un número o sus letras', valor: 'IIII' }, { lee: ['¿Querías decir IV?'] }, { pon: 'Un número o sus letras', valor: 'hola' }, { lee: ['Así no se escribe|no es un número romano'] }] },
      { con: { escrito: '2026' }, lee: ['2026 = MMXXVI'], pasos: [{ pon: 'Un número o sus letras', valor: '4000' }, { lee: ['Solo llegan hasta 3999'] }] },
    ],
  },
  {
    id: 'mcm_mcd',
    pide: [
      'Mínimo común múltiplo de 12 y 18', 'Máximo común divisor', 'Descomponer un número en factores primos', 'mcm y mcd de varios números',
      'Es primo el 97', 'Factorizar 360', 'Cada cuánto coinciden dos autobuses que pasan cada 12 y cada 15 minutos', 'Divisores comunes de dos números',
    ],
    para: 'Mínimo común múltiplo, máximo común divisor y descomposición en factores primos de dos o tres números.',
    ajusta: { a: 'el primer número', b: 'el segundo', c: 'el tercero, o 0 si solo hay dos' },
    invento: {
      nombre: 'mcm y mcd', icono: '🧮', resumen: 'Mínimo común múltiplo, máximo común divisor y factores primos',
      datos: { a: 12, b: 18, c: 0, primos: [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97] },
      calculos: {
        numeros: 'c > 0 ? [a, b, c] : [a, b]', vale: 'todas(numeros, fila >= 1 y fila <= 9999 y fila == redondea(fila))',
        d1: `vale ? ${divisor('a', 'b')} : 1`, m1: 'a * b / d1', mcd: `vale y c > 0 ? ${divisor('d1', 'c')} : d1`, mcm: `vale y c > 0 ? m1 * c / ${divisor('m1', 'c')} : m1`,
fa: factores('a'), fb: factores('b'), fc: factores('c'),
        filas_f: "vale ? (c > 0 ? [[a, fa], [b, fb], [c, fc]] : [[a, fa], [b, fb]]) : []",
      },
      cuerpo: { forma: 'texto', texto: "{vale ? junta(numeros, ' ') : '¿?'}" },
      pantalla: [
        { tipo: 'fila', piezas: [numero('a', 'Número'), numero('b', 'Otro'), numero('c', 'Y otro (o 0)')] },
        { tipo: 'fila', si: 'vale', piezas: [{ tipo: 'cifra', etiqueta: 'Mínimo común múltiplo (mcm)', valor: 'num(mcm)', tono: 'luz' }, { tipo: 'cifra', etiqueta: 'Máximo común divisor (mcd)', valor: 'num(mcd)', tono: 'azul' }] },
        { tipo: 'texto', texto: 'Pon números enteros entre 1 y 9999', tono: 'coral', si: 'no vale' },
        { tipo: 'grupo', titulo: 'En factores primos', si: 'vale', piezas: [{ tipo: 'lista', de: 'filas_f', texto: '{num(fila[0])} = {fila[1]}', derecha: "{fila[0] > 1 y fila[1] == num(fila[0]) ? 'Es primo' : ''}" }] },
        { tipo: 'texto', estilo: 'nota', si: 'vale', texto: 'mcm: todos los factores, con el exponente mayor. mcd: solo los que se repiten en todos, con el menor.' },
      ],
      como_se_usa: 'Pon los números y sale todo hecho.',
    },
    pruebas: [
      { con: { a: 12, b: 18 }, lee: ['(mcm): 36', '(mcd): 6', '12 = 2² × 3', '18 = 2 × 3²'], pasos: [{ pon: 'Y otro (o 0)', valor: 15 }, { lee: ['(mcm): 180', '(mcd): 3', '15 = 3 × 5'] }] },
      { con: { a: 97, b: 360 }, lee: ['97 = 97 · Es primo', '360 = 2³ × 3² × 5', '(mcd): 1', '(mcm): 34.920'], pasos: [{ pon: 'Número', valor: 202 }, { lee: ['202 = 2 × 101'] }, { pon: 'Otro', valor: 0 }, { lee: ['Pon números enteros'] }] },
    ],
  },
  {
    id: 'nota_media',
    pide: [
      'Calcula mi nota media', 'Tengo un 7 en mates y un 5 en lengua, qué media me sale', 'Media ponderada por créditos', 'Media del trimestre',
      'La media del expediente de la carrera', 'Media de bachillerato', 'Apuntar las notas de los exámenes', 'El examen vale el 60 y los trabajos el 40, qué nota tengo',
    ],
    para: 'La media de unas notas, contando lo que pesa cada una (porcentaje o créditos). Para saber qué nota falta por sacar hay otra.',
    ajusta: { notas: 'las notas, con su peso o créditos (1 si todas valen igual): [{"que":"Mates","nota":7,"peso":1}]' },
    invento: {
      nombre: 'Nota media', icono: '🎓', resumen: 'La media de tus notas, con lo que pesa cada una',
      datos: { notas: [] },
      calculos: { pesos: 'suma(notas, peso)', media_n: 'pesos > 0 ? suma(notas, nota * peso) / pesos : 0', hay: 'pesos > 0', iguales: 'cuenta(unicos(notas.peso)) <= 1' },
      cuerpo: { forma: 'medidor', valor: 'media_n', max: '10', texto: "{hay ? num(media_n, 2) : 'Sin notas'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', si: 'hay', texto: "{media_n >= 9 ? 'Sobresaliente' : media_n >= 7 ? 'Notable' : media_n >= 6 ? 'Bien' : media_n >= 5 ? 'Aprobado' : 'Suspenso'}", tono: "media_n >= 7 ? 'verde' : media_n >= 5 ? 'luz' : 'coral'" },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Asignatura o examen' }, { id: 'nota', etiqueta: 'Nota', tipo: 'numero' }, { id: 'peso', etiqueta: 'Peso', tipo: 'numero', inicial: '1' }], boton: 'Añadir', en: 'notas' },
        { tipo: 'lista', de: 'notas', texto: '{que}', detalle: "{iguales ? '' : 'Pesa ' + num(peso) + ' (' + pct(pesos > 0 ? peso / pesos * 100 : 0, 0) + ')'}", derecha: '{num(nota)}', tono: "nota < 5 ? 'coral' : 'normal'", quitar: true, vacia: 'Añade tu primera nota' },
        { tipo: 'texto', estilo: 'nota', texto: 'En «peso» pon el porcentaje o los créditos. Si todas valen igual, déjalo en 1.' },
      ],
      como_se_usa: 'Añade cada nota y, si no valen todas igual, lo que pesa.',
    },
    pruebas: [
      { con: { notas: [{ que: 'Mates', nota: 7, peso: 1 }, { que: 'Lengua', nota: 5, peso: 1 }] }, lee: ['6,00', 'Bien', { no: 'Pesa 1' }], pasos: [{ envia: 'Añadir', valores: { que: 'Física', nota: 9, peso: 2 } }, { lee: ['7,50', 'Notable', 'Pesa 2 (50 %)'] }, { quita: 'Física' }, { lee: ['6,00'] }] },
      { lee: ['Sin notas', 'Añade tu primera nota'], pasos: [{ envia: 'Añadir', valores: { que: 'Examen', nota: 4.9 } }, { lee: ['4,90', 'Suspenso'] }] },
    ],
  },
  {
    id: 'nota_necesaria',
    pide: [
      'Qué nota necesito para aprobar', 'Cuánto tengo que sacar en el final', 'Llevo un 4 en el parcial que vale el 40, qué necesito', 'Si saco un 6 en el último, apruebo',
      'Nota mínima en el examen que me queda para sacar un notable', 'Puedo aprobar todavía la asignatura', 'Me queda el final que cuenta el 60 por ciento',
    ],
    para: 'Lo que hay que sacar en lo que queda de una asignatura para llegar a la nota que se quiere. Para una media normal hay otra.',
    ajusta: { partes: 'lo que ya tiene nota, con su porcentaje: [{"que":"Parcial","nota":4,"vale":40}]', meta: 'la nota que quiere (5 para aprobar)' },
    invento: {
      nombre: 'Qué nota necesito', icono: '🎯', resumen: 'Lo que tienes que sacar en lo que te queda',
      datos: { partes: [], meta: 5 },
      calculos: {
        hecho: 'suma(partes, vale)', queda: 'max(0, 100 - hecho)', llevo: 'suma(partes, nota * vale) / 100', falta: 'queda > 0 ? techo((meta - llevo) * 100 / queda * 100 - 0.000001) / 100 : 0', maxima: 'llevo + queda / 10',
        caso: "hecho > 100.001 ? 'pasa' : queda < 0.001 ? 'fin' : falta <= 0 ? 'ya' : falta > 10 ? 'no' : 'saca'",
      },
      cuerpo: { forma: 'texto', texto: "{caso == 'saca' ? num(falta) : caso == 'ya' ? '¡Ya está!' : caso == 'no' ? 'No llega' : caso == 'fin' ? num(llevo) : '¿?'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', tono: "caso == 'no' o caso == 'pasa' ? 'coral' : caso == 'ya' ? 'verde' : caso == 'fin' ? (llevo >= meta ? 'verde' : 'coral') : falta > 7 ? 'amarillo' : 'luz'",
          texto: "{caso == 'pasa' ? 'Los porcentajes pasan de 100' : caso == 'fin' ? (llevo >= meta ? '¡Conseguido!' : 'Te has quedado a ' + num(meta - llevo, 2) + ' puntos') : caso == 'ya' ? 'Ya tienes el ' + num(meta) + ', saques lo que saques' : caso == 'no' ? 'Ni con un 10: como mucho, un ' + num(maxima) : 'Necesitas un ' + num(falta) + ' en el ' + num(queda) + ' % que queda'}" },
        { tipo: 'contador', dato: 'meta', etiqueta: 'Quiero sacar un', min: '1', max: '10', paso: 0.5 },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Lo que ya tiene nota' }, { id: 'nota', etiqueta: 'Nota', tipo: 'numero' }, { id: 'vale', etiqueta: 'Vale (%)', tipo: 'numero' }], boton: 'Añadir', en: 'partes' },
        { tipo: 'lista', de: 'partes', texto: '{que}', detalle: 'Vale el {num(vale)} %', derecha: '{num(nota)}', quitar: true, vacia: 'Añade lo que ya has hecho' },
      ],
      como_se_usa: 'Añade las notas que ya tienes con su porcentaje y te digo lo que falta.',
    },
    pruebas: [
      { con: { partes: [{ que: 'Parcial', nota: 4, vale: 40 }] }, lee: ['Necesitas un 5,67 en el 60 % que queda', 'Vale el 40 %'], pasos: [{ pon: 'Quiero sacar un', valor: 8 }, { lee: ['Ni con un 10: como mucho, un 7,6', 'No llega'] }] },
      { lee: ['Necesitas un 5 en el 100 %'], pasos: [{ envia: 'Añadir', valores: { que: 'Trabajo', nota: 10, vale: 50 } }, { lee: ['Ya tienes el 5', '¡Ya está!'] }, { envia: 'Añadir', valores: { que: 'Final', nota: 3, vale: 50 } }, { lee: ['¡Conseguido!', '(cuerpo: texto 6,5)'] }, { envia: 'Añadir', valores: { que: 'Otro', nota: 3, vale: 20 } }, { lee: ['pasan de 100'] }] },
    ],
  },
  {
    id: 'nota_selectividad',
    pide: [
      'Calcula mi nota de selectividad', 'Qué nota me sale para entrar en la uni', 'Tengo un 8 de media en bachillerato, cuánto necesito en la PAU', 'Nota de corte de enfermería',
      'Calculadora de la EBAU', 'La nota de acceso con las ponderadas', 'Me llega para medicina con estas notas', 'Nota sobre 14',
    ],
    para: 'La nota de acceso a la universidad en España: 60 % bachillerato, 40 % selectividad (PAU, EBAU, EvAU) y hasta 4 puntos más con las materias que ponderan.',
    ajusta: { bach: 'media de bachillerato', examenes: 'los exámenes obligatorios: [{"que":"Lengua","nota":7}]', ponderan: 'materias que suman, con su coeficiente 0.1 o 0.2: [{"que":"Biología","nota":8,"coef":0.2}]', corte: 'nota de corte de la carrera, 0 si no se sabe' },
    invento: {
      nombre: 'Nota de selectividad', icono: '🏫', resumen: 'Tu nota de acceso a la universidad, sobre 14',
      datos: { bach: 7, examenes: [{ que: 'Lengua castellana', nota: 5 }, { que: 'Historia o Filosofía', nota: 5 }, { que: 'Idioma', nota: 5 }, { que: 'Materia de modalidad', nota: 5 }], ponderan: [], corte: 0 },
      calculos: {
        fase: 'cuenta(examenes) > 0 ? media(examenes, nota) : 0', acceso: '0.6 * bach + 0.4 * fase', apto: 'fase >= 4 y acceso >= 5', suman: 'primeros(ordena(filtra(ponderan, nota >= 5), -nota * coef), 2)', extra: 'suma(suman, nota * coef)', total: 'redondea(apto ? acceso + extra : acceso, 3)',
      },
      cuerpo: { forma: 'medidor', valor: 'total', max: '14', texto: '{num(total, 3)} de 14' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', tono: "no apto ? 'coral' : corte > 0 y total < corte ? 'amarillo' : 'verde'", texto: "{fase < 4 ? 'Con menos de un 4 en la prueba no hace media' : acceso < 5 ? 'No llega al 5 para el acceso' : corte > 0 ? (total >= corte ? '¡Entras! Te sobran ' + num(total - corte, 3) : 'Te faltan ' + num(corte - total, 3) + ' para el corte') : 'Acceso ' + num(acceso, 2) + (extra > 0 ? ' + ' + num(extra, 2) + ' de ponderar' : '')}" },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Tus notas', piezas: [
            { tipo: 'fila', piezas: [numero('bach', 'Media de bachillerato'), numero('corte', 'Nota de corte')] },
            { tipo: 'repite', de: 'examenes', piezas: [{ tipo: 'contador', dato: 'fila.nota', etiqueta: '{que}', min: '0', max: '10', paso: 0.25 }] },
            { tipo: 'cifra', etiqueta: 'Media de la prueba', valor: 'num(fase, 2)' },
            { tipo: 'boton', texto: 'Tengo también lengua cooficial', haz: [{ anade: 'examenes', fila: { que: "'Lengua cooficial'", nota: '5' } }], estilo: 'suave', si: 'cuenta(examenes) == 4' },
            { tipo: 'boton', texto: 'Quitar la lengua cooficial', haz: [{ quita: 'examenes', fila: '-1' }], estilo: 'suave', si: 'cuenta(examenes) > 4' },
          ] },
          { titulo: 'Ponderan', piezas: [
            { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Materia' }, { id: 'nota', etiqueta: 'Nota', tipo: 'numero' }, { id: 'coef', etiqueta: 'Coeficiente', tipo: 'opciones', opciones: [0.1, 0.15, 0.2], inicial: '0.2' }], boton: 'Añadir', en: 'ponderan' },
            { tipo: 'lista', de: 'ponderan', texto: '{que}', detalle: "{num(nota)} × {num(coef)}{nota < 5 ? ' · no suma: menos de 5' : ''}", derecha: "+{num(nota >= 5 ? nota * coef : 0, 2)}", quitar: true, vacia: 'Añade las materias que suman en tu carrera' },
            { tipo: 'texto', estilo: 'nota', texto: 'Cuentan las dos que más suman, con un 5 o más. El coeficiente de cada carrera lo publica la universidad.' },
          ] },
        ] },
      ],
      como_se_usa: 'Pon tu media de bachillerato y las notas de cada examen.',
    },
    pruebas: [
      { con: { bach: 8, examenes: [{ que: 'Lengua', nota: 7 }, { que: 'Historia', nota: 6 }, { que: 'Inglés', nota: 8 }, { que: 'Mates', nota: 7 }], ponderan: [{ que: 'Biología', nota: 8, coef: 0.2 }, { que: 'Química', nota: 4, coef: 0.2 }], corte: 10 }, lee: ['9,200 de 14', 'Te faltan 0,800', '7,00', 'no suma: menos de 5'],
        pasos: [{ envia: 'Añadir', valores: { que: 'Mates II', nota: 9, coef: 0.2 } }, { lee: ['11,000 de 14', '¡Entras! Te sobran 1,000'] }] },
      { con: { bach: 9, examenes: [{ que: 'Lengua', nota: 3 }, { que: 'Historia', nota: 4 }] }, lee: ['Con menos de un 4 en la prueba no hace media'] },
    ],
  },
  {
    id: 'nota_test',
    pide: [
      'Qué nota saco en un test con penalización', 'He acertado 60 y fallado 15 de 100', 'Nota de un examen tipo test de oposición', 'Cada tres mal quitan una bien',
      'Me conviene contestar o dejarla en blanco', 'Corrige mi simulacro', 'Los fallos restan, qué nota tengo',
    ],
    para: 'La nota de un examen tipo test, con lo que restan los fallos, y si compensa arriesgar. Vale para oposiciones y facultad.',
    ajusta: { total: 'cuántas preguntas tiene', aciertos: 'las acertadas', fallos: 'las falladas', restan: 'cuántos fallos quitan un acierto (3 por defecto; 0 si no restan)', opciones: 'respuestas por pregunta' },
    invento: {
      nombre: 'Nota del test', icono: '📝', resumen: 'Tu nota con lo que restan los fallos',
      datos: { total: 100, aciertos: 0, fallos: 0, restan: 3, opciones: 4 },
      calculos: {
        blancos: 'total - aciertos - fallos', netas: 'aciertos - (restan > 0 ? fallos / restan : 0)', nota: 'total > 0 ? max(0, netas) / total * 10 : 0', pierde_cada: 'restan > 0 ? 1 / restan : 0', faltan: 'max(0, techo(total / 2 - netas))',
        compensa: '1 / opciones - (opciones - 1) / opciones * pierde_cada', descarta: '1 / (opciones - 1) - (opciones - 2) / (opciones - 1) * pierde_cada',
      },
      cuerpo: { forma: 'medidor', valor: 'nota', max: '10', texto: '{num(nota, 2)}' },
      pantalla: [
        { tipo: 'texto', tono: 'coral', texto: 'Aciertos y fallos suman más que las preguntas', si: 'blancos < 0' },
        { tipo: 'fila', piezas: [{ tipo: 'contador', dato: 'aciertos', etiqueta: 'Aciertos', min: '0', max: 'total' }, { tipo: 'contador', dato: 'fallos', etiqueta: 'Fallos', min: '0', max: 'total' }] },
        { tipo: 'fila', piezas: [{ tipo: 'cifra', etiqueta: 'En blanco', valor: 'max(0, blancos)' }, { tipo: 'cifra', etiqueta: 'Netas', valor: 'num(netas)' }, { tipo: 'cifra', etiqueta: 'Para el 5', valor: "faltan == 0 ? '¡Ya!' : faltan + ' más'", tono: "faltan == 0 ? 'verde' : 'luz'" }] },
        { tipo: 'texto', texto: "{restan == 0 ? 'Los fallos no restan: contéstalas todas.' : compensa > 0.001 ? 'Contestar a ciegas te da un poco de ventaja.' : compensa > -0.001 ? 'A ciegas, ni ganas ni pierdes. ' + (descarta > 0 ? 'Si descartas una respuesta, arriesga.' : '') : 'A ciegas pierdes. ' + (descarta > 0.001 ? 'Arriesga solo si descartas una respuesta.' : 'Arriesga solo si descartas varias.')}", tono: 'azul' },
        { tipo: 'grupo', titulo: 'Cómo es el test', piezas: [
          { tipo: 'contador', dato: 'total', etiqueta: 'Preguntas', min: '1', max: '500' },
          { tipo: 'contador', dato: 'restan', etiqueta: 'Fallos que quitan un acierto', min: '0', max: '10' },
          { tipo: 'contador', dato: 'opciones', etiqueta: 'Respuestas por pregunta', min: '3', max: '6' },
        ] },
      ],
      como_se_usa: 'Pon tus aciertos y tus fallos.',
    },
    pruebas: [
      { con: { total: 100, aciertos: 60, fallos: 15 }, lee: ['5,50', 'En blanco: 25', 'Netas: 55', '¡Ya!', 'ni ganas ni pierdes'], pasos: [{ pon: 'Fallos que quitan un acierto', valor: 0 }, { lee: ['6,00', 'contéstalas todas'] }, { pon: 'Fallos', valor: 50 }, { lee: ['suman más que las preguntas'] }] },
      { con: { total: 40, aciertos: 12, fallos: 6, restan: 2, opciones: 4 }, lee: ['2,25', 'Netas: 9', '11 más', 'A ciegas pierdes'] },
    ],
  },
  {
    id: 'tarjetas_memoria',
    pide: [
      'Hazme tarjetas para memorizar', 'Flashcards para el examen', 'Quiero estudiar con fichas de pregunta y respuesta', 'Repaso espaciado',
      'Memorizar definiciones', 'Algo como Anki', 'Tarjetas con la pregunta delante y la respuesta detrás', 'Aprenderme los artículos de la Constitución de memoria',
    ],
    para: 'Tarjetas de pregunta y respuesta propias que vuelven a salir cada vez más tarde según se van sabiendo.',
    ajusta: { tarjetas: 'las tarjetas: [{"delante":"Capital de Perú","detras":"Lima"}]' },
    invento: {
      nombre: 'Tarjetas de memoria', icono: '🗂️', resumen: 'Repasa justo antes de olvidarlo',
      datos: { tarjetas: [], vista: false, esperas: [1, 3, 7, 15, 30, 60] },
      calculos: {
        pendientes: "filtra(tarjetas, vuelve == '' o vuelve <= hoy())", quedan_t: 'cuenta(pendientes)', actual: 'quedan_t > 0 ? pendientes[0] : nada', total: 'cuenta(tarjetas)', proxima: "total > 0 ? el_menor(tarjetas, vuelve).vuelve : ''",
      },
      acciones: {
        ver_respuesta: [{ si: 'quedan_t > 0', haz: [{ pon: 'vista', valor: 'verdadero' }] }],
        la_sabia: [{ si: 'quedan_t > 0', haz: [
          { pon: 'tarjetas', fila: 'actual', campo: 'nivel', valor: 'min(6, actual.nivel + 1)' }, { pon: 'tarjetas', fila: 'actual', campo: 'vuelve', valor: 'suma_dias(hoy(), esperas[max(0, actual.nivel - 1)])' },
          { pon: 'vista', valor: 'falso' }, { suena: 'bien' }, { si: 'quedan_t == 0', haz: [{ celebra: true }, { di: 'Repaso de hoy terminado' }] },
        ] }],
        no_la_sabia: [{ si: 'quedan_t > 0', haz: [{ anade: 'tarjetas', fila: { delante: 'actual.delante', detras: 'actual.detras', nivel: '0', vuelve: "''" } }, { quita: 'tarjetas', fila: 'actual' }, { pon: 'vista', valor: 'falso' }, { suena: 'toque' }] }],
        repasar_todas: [{ cada: 'tarjetas', haz: [{ pon: 'tarjetas', fila: 'indice', campo: 'vuelve', valor: "''" }] }, { pon: 'vista', valor: 'falso' }],
      },
      cuerpo: { forma: 'medidor', valor: 'total - quedan_t', max: 'total', texto: "{total == 0 ? '' : quedan_t == 0 ? 'Todo repasado' : quedan_t == 1 ? 'Queda 1 para hoy' : 'Quedan ' + quedan_t + ' para hoy'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{actual.delante}', si: 'quedan_t > 0' },
        { tipo: 'texto', estilo: 'grande', texto: '{actual.detras}', tono: 'luz', si: 'quedan_t > 0 y vista' },
        { tipo: 'boton', texto: 'Ver la respuesta', haz: 'ver_respuesta', estilo: 'grande', si: 'quedan_t > 0 y no vista' },
        { tipo: 'fila', si: 'quedan_t > 0 y vista', piezas: [{ tipo: 'boton', texto: 'No la sabía', haz: 'no_la_sabia', estilo: 'principal', tono: 'coral' }, { tipo: 'boton', texto: 'La sabía', haz: 'la_sabia', estilo: 'principal', tono: 'verde' }] },
        { tipo: 'texto', estilo: 'grande', tono: 'verde', si: 'total > 0 y quedan_t == 0', texto: 'Por hoy, listo. Vuelve el {fecha(proxima)}' },
        { tipo: 'boton', texto: 'Repasarlas todas ahora', haz: 'repasar_todas', si: 'total > 0 y quedan_t == 0' },
        { tipo: 'formulario', campos: [{ id: 'delante', etiqueta: 'Pregunta' }, { id: 'detras', etiqueta: 'Respuesta', tipo: 'largo', obligatorio: true }], boton: 'Añadir tarjeta', al_enviar: [{ anade: 'tarjetas', fila: { delante: 'delante', detras: 'detras', nivel: '0', vuelve: "''" } }] },
        { tipo: 'lista', de: 'tarjetas', texto: '{delante}', derecha: "{nivel == 0 ? 'Nueva' : nivel >= 4 ? 'Aprendida' : 'Nivel ' + nivel}", quitar: true, vacia: 'Añade tu primera tarjeta, o pídeme que las haga' },
      ],
      como_se_usa: 'Piensa la respuesta, dale a verla y dime si la sabías.',
    },
    pruebas: [
      { con: { tarjetas: [{ delante: 'Capital de Perú', detras: 'Lima' }, { delante: 'Capital de Chile', detras: 'Santiago' }] }, lee: ['Capital de Perú', 'Quedan 2 para hoy', { no: 'Lima' }], pasos: [
        { pulsa: 'Ver la respuesta' }, { lee: ['Lima'] }, { pulsa: 'No la sabía' }, { lee: ['Capital de Chile', 'Quedan 2'] }, { pulsa: 'Ver la respuesta' }, { pulsa: 'La sabía' }, { lee: ['Queda 1', 'Capital de Perú', 'Nivel 1'] },
        { pulsa: 'Ver la respuesta' }, { pulsa: 'La sabía' }, { lee: ['Por hoy, listo', 'Todo repasado', { efecto: 'celebra' }] }, { espera: 90000 }, { lee: ['Quedan 2 para hoy'] },
      ] },
      { lee: ['Añade tu primera tarjeta'], pasos: [{ envia: 'Añadir tarjeta', valores: { delante: 'H2O', detras: 'Agua' } }, { lee: ['H2O', 'Queda 1 para hoy'] }] },
    ],
  },
  {
    id: 'pomodoro_estudio',
    pide: [
      'Pomodoro para estudiar', 'Estudiar 25 minutos y descansar 5', 'No me concentro estudiando', 'Sesiones de estudio con descansos por asignatura',
      'Cuánto llevo estudiado de cada asignatura hoy', 'Bloques de 50 minutos para la biblioteca', 'Temporizador para hincar los codos', 'Voy a estudiar mates y biología, controla el tiempo',
    ],
    para: 'Ratos de estudio con descansos (pomodoro), apuntando los minutos de cada asignatura.',
    ajusta: { asignaturas: 'las asignaturas: [{"nombre":"Mates"}]', trabajo: 'minutos de estudio', descanso: 'minutos de descanso', largo: 'minutos del descanso largo', cada: 'cada cuántos ratos toca el largo' },
    invento: {
      nombre: 'Pomodoro de estudio', icono: '🍅', resumen: 'Ratos de estudio y descansos, por asignatura',
      datos: { asignaturas: [{ nombre: 'Estudio', minutos: 0 }], cual: 0, trabajo: 25, descanso: 5, largo: 15, cada: 4, hechos: 0, descansando: false },
      calculos: { esta: 'min(cual, cuenta(asignaturas) - 1)', toca_largo: 'hechos > 0 y resto(hechos, cada) == 0', ahora: 'asignaturas[esta].nombre' },
      cronos: { tiempo: { segundos: '(descansando ? (toca_largo ? largo : descanso) : trabajo) * 60', al_terminar: 'cambiar' } },
      acciones: {
        empezar: [{ crono: 'tiempo', orden: 'empieza' }], parar: [{ crono: 'tiempo', orden: 'para' }],
        cambiar: [
          { crono: 'tiempo', orden: 'reinicia' }, { vibra: true },
          { si: 'descansando', haz: [{ pon: 'descansando', valor: 'falso' }, { suena: 'campana' }, { di: 'Se acabó el descanso. ¿Seguimos con {ahora}?' }], sino: [
            { pon: 'hechos', valor: 'hechos + 1' }, { pon: 'asignaturas', fila: 'esta', campo: 'minutos', valor: 'asignaturas[esta].minutos + trabajo' }, { pon: 'descansando', valor: 'verdadero' },
            { suena: 'fanfarria' }, { di: "¡Bien! Descansa {toca_largo ? largo : descanso} minutos" }, { crono: 'tiempo', orden: 'empieza' },
          ] },
        ],
        saltar_descanso: [{ si: 'descansando', haz: [{ crono: 'tiempo', orden: 'reinicia' }, { pon: 'descansando', valor: 'falso' }] }],
        empezar_el_dia: [{ crono: 'tiempo', orden: 'reinicia' }, { pon: 'hechos', valor: '0' }, { pon: 'descansando', valor: 'falso' }, { cada: 'asignaturas', haz: [{ pon: 'asignaturas', fila: 'indice', campo: 'minutos', valor: '0' }] }],
      },
      cuerpo: { forma: 'reloj', crono: 'tiempo' },
      pantalla: [
        { tipo: 'crono', crono: 'tiempo', etiqueta: "{descansando ? (toca_largo ? 'Descanso largo' : 'Descanso') : 'Ahora: ' + ahora}", botones: false },
        { tipo: 'fila', piezas: [
          { tipo: 'boton', texto: "{descansando ? 'Seguir' : 'A estudiar'}", haz: 'empezar', estilo: 'principal', si: 'no en_marcha(tiempo)' }, { tipo: 'boton', texto: 'Pausa', haz: 'parar', si: 'en_marcha(tiempo)' },
          { tipo: 'boton', texto: 'Saltar descanso', haz: 'saltar_descanso', si: 'descansando' },
        ] },
        { tipo: 'rejilla', de: 'asignaturas', columnas: 'min(3, cuenta(asignaturas))', texto: '{nombre}', tono: "indice == esta ? 'luz' : 'normal'", toca: [{ pon: 'cual', valor: 'indice' }], si: 'cuenta(asignaturas) > 1' },
        { tipo: 'grafico', forma: 'barras', de: 'asignaturas', etiqueta: '{nombre}', valor: 'minutos', texto: "{minutos >= 60 ? suelo(minutos / 60) + ' h ' + resto(minutos, 60) : minutos + ' min'}", tono: 'verde' },
        { tipo: 'grupo', titulo: 'Ajustes', piezas: [
          { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Otra asignatura' }], boton: 'Añadir', al_enviar: [{ anade: 'asignaturas', fila: { nombre: 'nombre', minutos: '0' } }] },
          { tipo: 'lista', de: 'asignaturas', texto: '{nombre}', al_quitar: [{ si: 'cuenta(asignaturas) > 1', haz: [{ quita: 'asignaturas', fila: 'indice' }] }] },
          { tipo: 'contador', dato: 'trabajo', etiqueta: 'Minutos de estudio', min: '5', max: '120', paso: 5 }, { tipo: 'contador', dato: 'descanso', etiqueta: 'Minutos de descanso', min: '1', max: '60' },
          { tipo: 'contador', dato: 'largo', etiqueta: 'Descanso largo', min: '5', max: '90', paso: 5 }, { tipo: 'contador', dato: 'cada', etiqueta: 'El largo, cada', min: '2', max: '10' },
          { tipo: 'boton', texto: 'Poner el día a cero', haz: 'empezar_el_dia', estilo: 'suave', activo: 'hechos > 0' },
        ] },
      ],
      como_se_usa: 'Elige la asignatura y dale a estudiar. Yo te aviso de los descansos.',
    },
    pruebas: [
      { con: { asignaturas: ['Mates', 'Biología'], trabajo: 50, descanso: 10, cada: 2, largo: 30 }, lee: ['Ahora: Mates: 50:00', 'Biología'], pasos: [
        { toca: 'Biología' }, { pulsa: 'A estudiar' }, { espera: 3000 }, { lee: ['Descanso: 10:00', 'Biología 50 min', { efecto: 'di' }] }, { espera: 600 }, { lee: ['Ahora: Biología: 50:00', 'A estudiar'] },
        { toca: 'Mates' }, { pulsa: 'A estudiar' }, { espera: 3000 }, { lee: ['Descanso largo: 30:00', 'Mates 50 min'] }, { pulsa: 'Saltar descanso' }, { lee: ['Ahora: Mates: 50:00'] },
      ] },
    ],
  },
  {
    id: 'horario_clases',
    pide: [
      'Mi horario de clases', 'Qué clase tengo ahora', 'Los lunes a las 9 tengo mates y a las 10 inglés', 'Horario del instituto',
      'En qué aula me toca después', 'El horario de la universidad', 'Apuntar a qué hora es cada asignatura', 'Qué clases hay mañana',
    ],
    para: 'El horario de clases de la semana, con la de ahora y la siguiente. No es para lo que hay que meter en la mochila.',
    ajusta: { clases: 'las clases; el día en minúsculas y las horas HH:MM: [{"que":"Mates","dia":"lunes","empieza":"09:00","acaba":"10:00","aula":""}]' },
    invento: {
      nombre: 'Horario de clases', icono: '🏫', resumen: 'Qué clase toca ahora y cuál viene después',
      datos: { elegido: '', dias: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes'], clases: [] },
      calculos: {
        dia_hoy: 'dia_semana(hoy())', cual: "elegido != '' ? elegido : contiene(dias, dia_hoy) ? dia_hoy : 'lunes'", de_hoy: 'ordena(filtra(clases, dia == dia_hoy), empieza)', del_dia: 'ordena(filtra(clases, dia == cual), empieza)',
        ahora: 'busca(de_hoy, empieza <= hora() y acaba > hora())', luego: 'busca(de_hoy, empieza > hora())',
      },
      cuerpo: { forma: 'emoji', emoji: "{ahora == nada ? '🎒' : '🏫'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', tono: 'luz', texto: "{cuenta(clases) == 0 ? 'Apunta tu primera clase' : ahora != nada ? ahora.que + ', hasta las ' + ahora.acaba + (ahora.aula != '' ? ' · ' + ahora.aula : '') : luego != nada ? 'Ahora no tienes clase' : cuenta(de_hoy) == 0 ? 'Hoy no hay clases' : 'Hoy ya no hay más clases'}" },
        { tipo: 'texto', texto: "Después, {luego.que} a las {luego.empieza}{luego.aula != '' ? ' · ' + luego.aula : ''}", si: 'luego != nada' },
        { tipo: 'rejilla', de: 'dias', columnas: 5, texto: "{fila == 'miércoles' ? 'X' : mayusculas(trozo(fila, 0, 1))}", tono: "fila == cual ? 'luz' : fila == dia_hoy ? 'azul' : 'normal'", toca: [{ pon: 'elegido', valor: 'fila' }] },
        { tipo: 'lista', de: 'del_dia', texto: '{que}', detalle: '{aula}', derecha: '{empieza} – {acaba}', tono: "ahora != nada y dia == dia_hoy y empieza == ahora.empieza ? 'luz' : 'normal'", quitar: true, vacia: 'El {cual} no hay clases' },
        { tipo: 'grupo', titulo: 'Añadir el {cual}', piezas: [{ tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Asignatura' }, { id: 'empieza', etiqueta: 'Empieza', tipo: 'hora', inicial: "cuenta(del_dia) > 0 ? del_dia[-1].acaba : '09:00'" }, { id: 'acaba', etiqueta: 'Acaba', tipo: 'hora', inicial: "cuenta(del_dia) > 0 ? suma_minutos(del_dia[-1].acaba, 60) : '10:00'" }, { id: 'aula', etiqueta: 'Aula', obligatorio: false }], boton: 'Añadir', al_enviar: [{ anade: 'clases', fila: { que: 'que', dia: 'cual', empieza: 'empieza', acaba: 'acaba', aula: 'aula' } }] }] },
      ],
      como_se_usa: 'Toca un día y añade sus clases. Arriba verás siempre la que toca.',
    },
    pruebas: [
      { con: { clases: [{ que: 'Inglés', dia: 'lunes', empieza: '10:00', acaba: '11:00', aula: 'B2' }, { que: 'Mates', dia: 'lunes', empieza: '09:00', acaba: '10:00' }] }, pasos: [
        { toca: 'L' }, { lee: ['1. Mates · 09:00 – 10:00', '2. Inglés · B2 · 10:00 – 11:00'] }, { envia: 'Añadir', valores: { que: 'Historia' } }, { lee: ['3. Historia · 11:00 – 12:00'] }, { toca: 'V' }, { lee: ['El viernes no hay clases', { no: 'Historia' }] },
      ] },
    ],
  },
  {
    id: 'calendario_examenes',
    pide: [
      'Apunta mis exámenes', 'Cuántos días quedan para el examen de historia', 'Calendario de exámenes finales', 'Tengo tres exámenes en enero',
      'Cuenta atrás para los parciales', 'Qué examen tengo antes', 'Las fechas de la convocatoria de junio', 'Exámenes de la semana que viene',
    ],
    para: 'Las fechas de los exámenes en orden y los días que faltan para cada uno. Para repartir los temas por días hay otra.',
    ajusta: { examenes: 'los exámenes con su fecha AAAA-MM-DD: [{"que":"Historia","dia":"2027-01-20"}]' },
    invento: {
      nombre: 'Mis exámenes', icono: '📅', resumen: 'Los días que faltan para cada examen',
      datos: { examenes: [] },
      calculos: { vienen: 'ordena(filtra(examenes, dia >= hoy()), dia)', pasados: 'invierte(ordena(filtra(examenes, dia < hoy()), dia))', hay: 'cuenta(vienen) > 0', faltan: 'hay ? dias_entre(hoy(), vienen[0].dia) : 0' },
      cuerpo: { forma: 'texto', texto: "{no hay ? '¡Libre!' : faltan == 0 ? '¡Hoy!' : faltan == 1 ? '1 día' : faltan + ' días'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{vienen[0].que}, el {fecha(vienen[0].dia)}", tono: "faltan <= 3 ? 'coral' : faltan <= 7 ? 'amarillo' : 'luz'", si: 'hay' },
        { tipo: 'lista', de: 'vienen', texto: '{que}', detalle: '{fecha(dia)}', derecha: "{dia == hoy() ? 'Hoy' : dias_entre(hoy(), dia) == 1 ? 'Mañana' : dias_entre(hoy(), dia) + ' días'}", tono: "dias_entre(hoy(), dia) <= 3 ? 'coral' : dias_entre(hoy(), dia) <= 7 ? 'amarillo' : 'normal'", quitar: true, vacia: 'No tienes exámenes apuntados', si: 'cuenta(vienen) != 1' },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Examen de' }, { id: 'dia', etiqueta: 'Fecha', tipo: 'fecha' }], boton: 'Añadir', en: 'examenes' },
        { tipo: 'grupo', titulo: 'Ya hechos', si: 'cuenta(pasados) > 0', piezas: [{ tipo: 'lista', de: 'pasados', texto: '{que}', derecha: '{fecha(dia)}', quitar: true, tono: 'suave' }] },
      ],
      como_se_usa: 'Añade cada examen con su fecha, o dímelo: «el 20 de enero, historia».',
    },
    pruebas: [
      { con: { examenes: [{ que: 'Física', dia: '$hoy+12' }, { que: 'Historia', dia: '$hoy+1' }, { que: 'Arte', dia: '$hoy-2' }] }, lee: ['1 día', 'Historia, el', 'Física', '12 días', 'Mañana', 'Ya hechos', 'Arte'], pasos: [{ quita: 'Historia' }, { lee: ['(cuerpo: texto 12 días)', 'Física, el'] }] },
      { lee: ['¡Libre!', 'No tienes exámenes'], pasos: [{ envia: 'Añadir', valores: { que: 'Dibujo', dia: '2099-01-10' } }, { lee: ['Dibujo, el 10 ene 2099'] }] },
    ],
  },
  {
    id: 'trabajos_entregar',
    pide: [
      'Trabajos que tengo que entregar', 'Se me juntan las entregas', 'El trabajo de filosofía es para el viernes', 'Llevar al día las prácticas de la uni',
      'Cuánto llevo hecho de cada trabajo', 'Fechas de entrega de los proyectos', 'Deberes pendientes con su fecha', 'Organizar el TFG y las prácticas',
    ],
    para: 'Trabajos por entregar, con su fecha y lo que llevas hecho de cada uno. No es para exámenes.',
    ajusta: { trabajos: 'los trabajos; va es lo hecho de 0 a 100: [{"que":"Trabajo de Kant","dia":"2027-01-15","va":0}]' },
    invento: {
      nombre: 'Trabajos por entregar', icono: '📎', resumen: 'Qué hay que entregar, cuándo y cuánto llevas',
      datos: { trabajos: [] },
      calculos: { orden: 'ordena(trabajos, dia)' },
      acciones: {},
      cuerpo: { forma: 'montones', de: 'orden', valor: 'va', etiqueta: '{que}', texto: '{pct(va)}' },
      pantalla: [
        { tipo: 'repite', de: 'orden', vacia: 'No tienes nada por entregar', piezas: [
          { tipo: 'texto', estilo: 'titulo', texto: "{que} · {dias_entre(hoy(), dia) < 0 ? 'se pasó la fecha' : dia == hoy() ? 'hoy' : dias_entre(hoy(), dia) == 1 ? 'mañana' : 'en ' + dias_entre(hoy(), dia) + ' días'}", tono: "va >= 100 ? 'verde' : dias_entre(hoy(), dia) <= 2 ? 'coral' : 'normal'" },
          { tipo: 'deslizador', dato: 'fila.va', min: '0', max: '100', paso: 5, etiqueta: "{va >= 100 ? 'Listo para entregar' : dias_entre(hoy(), dia) > 0 ? 'Un ' + techo((100 - va) / dias_entre(hoy(), dia)) + ' % al día' : 'Hecho'}", valor: '{va} %' },
          { tipo: 'boton', texto: 'Entregado', haz: [{ quita: 'trabajos', fila: 'fila' }, { celebra: true }, { di: '¡Uno menos!' }], estilo: 'principal', tono: 'verde', si: 'va >= 100' },
        ] },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Trabajo' }, { id: 'dia', etiqueta: 'Se entrega el', tipo: 'fecha', inicial: 'suma_dias(hoy(), 7)' }], boton: 'Añadir', al_enviar: [{ anade: 'trabajos', fila: { que: 'que', dia: 'dia', va: '0' } }] },
        { tipo: 'lista', de: 'orden', texto: '{que}', derecha: '{fecha(dia)}', quitar: true, si: 'cuenta(trabajos) > 0' },
      ],
      como_se_usa: 'Añade cada trabajo con su fecha y ve subiendo lo que llevas hecho.',
    },
    pruebas: [
      { con: { trabajos: [{ que: 'Lab', dia: '$hoy+1', va: 80 }, { que: 'Kant', dia: '$hoy+9', va: 10 }] }, lee: ['Lab · mañana', 'Un 20 % al día', 'Kant · en 9 días', 'Un 10 % al día', 'Kant 10 %'], pasos: [{ pon: 'Un 20 % al día', valor: 100 }, { lee: ['Listo para entregar'] }, { pulsa: 'Entregado' }, { lee: [{ no: 'Lab' }, { efecto: 'celebra' }] }] },
      { lee: ['No tienes nada por entregar'], pasos: [{ envia: 'Añadir', valores: { que: 'Póster' } }, { lee: ['Póster · en 7 días', 'Un 15 % al día'] }] },
    ],
  },
  {
    id: 'plan_temario',
    pide: [
      'Reparte los temas hasta el examen', 'Tengo 12 temas y tres semanas, cómo me organizo', 'Plan de estudio para la oposición', 'Cuántos temas al día tengo que estudiar',
      'Planifica el temario', 'Organizar el estudio para llegar al examen con repaso', 'Me faltan 40 temas y el examen es en marzo', 'Calendario de estudio por días',
    ],
    para: 'Reparte un número de temas entre los días que quedan hasta el examen, dejando días de repaso, y se rehace según se avanza.',
    ajusta: { temas: 'cuántos temas son', hechos: 'los que ya están estudiados', examen: 'fecha del examen AAAA-MM-DD', repaso: 'días de repaso antes del examen' },
    invento: {
      nombre: 'Plan de estudio', icono: '🧠', resumen: 'Qué temas tocan cada día hasta el examen',
      datos: { temas: 10, hechos: 0, examen: '$hoy+30', repaso: 3 },
      calculos: {
        faltan: 'dias_entre(hoy(), examen)', quedan_t: 'max(0, temas - hechos)', dias: 'max(1, faltan - repaso)', ritmo: 'quedan_t / dias',
        plan: "faltan < 1 o quedan_t == 0 ? [] : mapa(rango(0, min(dias, 21) - 1), [suma_dias(hoy(), fila), hechos + suelo(fila * ritmo + 0.0001) + 1, hechos + suelo((fila + 1) * ritmo + 0.0001)])", con_temas: 'filtra(plan, fila[2] >= fila[1])',
        cada_dias: 'ritmo > 0 ? 1 / ritmo : 0',
      },
      acciones: { tema_hecho: [{ si: 'hechos < temas', haz: [{ pon: 'hechos', valor: 'hechos + 1' }, { si: 'hechos == temas', haz: [{ celebra: true }, { di: '¡Temario terminado! Ahora, a repasar' }], sino: [{ suena: 'bien' }] }] }] },
      cuerpo: { forma: 'medidor', valor: 'hechos', max: 'temas', texto: '{hechos} de {temas} temas' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', tono: "faltan < 1 ? 'coral' : quedan_t == 0 ? 'verde' : 'luz'", texto: "{quedan_t == 0 ? '¡Temario terminado! A repasar' : faltan < 1 ? (faltan == 0 ? 'El examen es hoy' : 'Esa fecha ya ha pasado') : ritmo >= 1 ? (redondea(ritmo, 1) == 1 ? '1 tema al día' : num(ritmo, resto(ritmo, 1) < 0.05 ? 0 : 1) + ' temas al día') : 'Un tema cada ' + (cada_dias < 1.95 ? 'día o dos' : num(suelo(cada_dias)) + (cada_dias - suelo(cada_dias) > 0.2 ? ' o ' + num(suelo(cada_dias) + 1) : '') + ' días')}" },
        { tipo: 'texto', estilo: 'nota', texto: "{faltan == 1 ? 'Queda 1 día' : 'Quedan ' + faltan + ' días'}, {repaso == 1 ? 'el último' : 'los ' + repaso + ' últimos'} para repasar", si: 'faltan > 0 y repaso > 0' },
        { tipo: 'boton', texto: 'He terminado el tema {hechos + 1}', haz: 'tema_hecho', estilo: 'principal', si: 'quedan_t > 0' },
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Día a día', piezas: [{ tipo: 'lista', de: 'con_temas', texto: "{fila[2] > fila[1] ? 'Temas ' + fila[1] + (fila[2] == fila[1] + 1 ? ' y ' : ' a ') + fila[2] : 'Terminar el tema ' + fila[1]}", derecha: "{fila[0] == hoy() ? 'Hoy' : fecha(fila[0])}", vacia: 'No queda nada que repartir' }] },
          { titulo: 'Ajustes', piezas: [
            { tipo: 'campo', dato: 'examen', formato: 'fecha', etiqueta: 'Día del examen' }, { tipo: 'contador', dato: 'temas', etiqueta: 'Temas en total', min: '1', max: '300' },
            { tipo: 'contador', dato: 'hechos', etiqueta: 'Ya estudiados', min: '0', max: 'temas' }, { tipo: 'contador', dato: 'repaso', etiqueta: 'Días de repaso', min: '0', max: '60' },
          ] },
        ] },
      ],
      como_se_usa: 'Dime cuántos temas son y cuándo es el examen. Si te retrasas, se reparte solo.',
    },
    pruebas: [
      { con: { temas: 12, examen: '$hoy+8', repaso: 2 }, lee: ['2 temas al día', 'Quedan 8 días, los 2 últimos', 'Temas 1 y 2 · Hoy', 'Temas 11 y 12', '0 de 12 temas'], pasos: [{ pulsa: 'He terminado el tema 1' }, { lee: ['1 de 12 temas', '1,8 temas al día', 'Terminar el tema 2 · Hoy'] }, { pon: 'Ya estudiados', valor: 11 }, { pulsa: 'He terminado el tema 12' }, { lee: ['¡Temario terminado!', { efecto: 'celebra' }] }] },
      { con: { temas: 4, examen: '$hoy+15', repaso: 3 }, lee: ['Un tema cada 3 días'], pasos: [{ pon: 'Día del examen', valor: '2020-01-01' }, { lee: ['Esa fecha ya ha pasado'] }] },
    ],
  },
  {
    id: 'lectura_libro',
    pide: [
      'Tengo que leerme un libro para clase', 'Cuántas páginas al día para acabar el libro', 'La Celestina para el día 20', 'Voy por la página 80 de 340',
      'Leer un libro en un mes', 'Que me diga hasta qué página leer hoy', 'Lecturas obligatorias', 'Terminar la novela antes del club de lectura',
    ],
    para: 'Reparte un libro en páginas por día hasta una fecha y dice hasta qué página toca leer hoy.',
    ajusta: { titulo: 'el libro', paginas: 'cuántas páginas tiene', tenia: 'por qué página va', hasta: 'para cuándo, AAAA-MM-DD' },
    invento: {
      nombre: 'Leer un libro', icono: '📚', resumen: 'Hasta qué página toca leer hoy para llegar a tiempo',
      datos: { titulo: '', paginas: 200, tenia: 0, hasta: '$hoy+14', apuntes: [] },
      calculos: {
        voy: 'min(paginas, max(tenia, max(apuntes, pag)))', al_empezar_hoy: 'min(paginas, max(tenia, max(filtra(apuntes, dia < hoy()), pag)))', dias: 'max(1, dias_entre(hoy(), hasta) + 1)', al_dia: 'techo((paginas - al_empezar_hoy) / dias)',
        meta_hoy: 'min(paginas, al_empezar_hoy + al_dia)', acabado: 'voy >= paginas', tarde: 'hasta < hoy()',
      },
      acciones: {
        mirar: [{ si: 'acabado', haz: [{ celebra: true }, { suena: 'fanfarria' }, { di: '¡Libro terminado!' }], sino: [{ si: 'voy >= meta_hoy', haz: [{ suena: 'bien' }, { di: 'Lo de hoy, hecho' }], sino: [{ suena: 'toque' }] }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'voy', max: 'paginas', texto: 'Página {voy} de {paginas}' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', tono: "acabado o voy >= meta_hoy ? 'verde' : 'luz'", texto: "{acabado ? '¡Terminado!' : voy >= meta_hoy ? 'Lo de hoy, hecho' : 'Hoy, hasta la página ' + meta_hoy}" },
        { tipo: 'texto', texto: "{titulo == '' ? '' : titulo + ': '}{al_dia} {al_dia == 1 ? 'página' : 'páginas'} al día {tarde ? '. La fecha ya ha pasado' : 'hasta el ' + fecha(hasta)}", si: 'no acabado' },
        { tipo: 'formulario', campos: [{ id: 'pag', etiqueta: 'Voy por la página', tipo: 'numero' }], boton: 'Apuntar', al_enviar: [{ quita: 'apuntes', donde: 'dia == hoy()' }, { anade: 'apuntes', fila: { pag: 'limita(pag, 0, paginas)', dia: 'hoy()' } }, { haz: 'mirar' }] },
        { tipo: 'grafico', forma: 'linea', de: 'apuntes', etiqueta: '{fecha(dia)}', valor: 'pag', tono: 'verde', si: 'cuenta(apuntes) > 1' },
        { tipo: 'grupo', titulo: 'El libro', piezas: [
          { tipo: 'campo', dato: 'titulo', etiqueta: 'Título' }, { tipo: 'fila', piezas: [numero('paginas', 'Páginas'), numero('tenia', 'Empecé en la')] }, { tipo: 'campo', dato: 'hasta', formato: 'fecha', etiqueta: 'Para el' },
        ] },
      ],
      como_se_usa: 'Cada día apunta por qué página vas y te digo hasta dónde leer.',
    },
    pruebas: [
      { con: { titulo: 'La Celestina', paginas: 340, tenia: 80, hasta: '$hoy+9' }, lee: ['Hoy, hasta la página 106', 'La Celestina: 26 páginas al día', 'Página 80 de 340'], pasos: [{ envia: 'Apuntar', valores: { pag: 100 } }, { lee: ['Página 100 de 340', 'Hoy, hasta la página 106'] }, { envia: 'Apuntar', valores: { pag: 110 } }, { lee: ['Lo de hoy, hecho'] }, { espera: 86400 }, { lee: ['Hoy, hasta la página 136', '26 páginas al día'] }, { envia: 'Apuntar', valores: { pag: 900 } }, { lee: ['¡Terminado!', { efecto: 'celebra' }] }] },
    ],
  },
  {
    id: 'guion_presentacion',
    pide: [
      'Tengo que exponer en clase diez minutos', 'Guion para una presentación', 'Ensayar la defensa del TFG', 'Que me avise cuando tenga que pasar a la siguiente parte',
      'Repartir el tiempo de una exposición oral', 'Practicar un discurso sin pasarme de tiempo', 'Presentación de 15 minutos con introducción, desarrollo y conclusión',
    ],
    para: 'Las partes de una exposición con sus minutos y lo que hay que decir, y un reloj que vibra al cambiar de parte.',
    ajusta: { partes: 'las partes con sus minutos y una nota de lo que se dice: [{"que":"Introducción","minutos":2,"nota":""}]' },
    invento: {
      nombre: 'Guion de presentación', icono: '🎤', resumen: 'Cada parte con su tiempo, sin pasarte',
      datos: { va: 0, acabado: false, partes: [{ que: 'Saludo y de qué voy a hablar', minutos: 1, nota: 'Empieza con una pregunta o un dato que sorprenda' }, { que: 'Idea principal', minutos: 3, nota: '' }, { que: 'Ejemplos', minutos: 3, nota: '' }, { que: 'Conclusión', minutos: 2, nota: 'Repite lo más importante en una frase' }, { que: 'Preguntas', minutos: 1, nota: '' }] },
      calculos: { total: 'suma(partes, minutos)', n: 'cuenta(partes)', esta: 'n > 0 ? partes[min(va, n - 1)] : nada', empezado: 'en_marcha(todo) o lleva(todo) > 0' },
      cronos: { parte_t: { segundos: 'n > 0 ? esta.minutos * 60 : 0', al_terminar: 'siguiente' }, todo: {} },
      acciones: {
        empezar: [{ si: 'acabado', haz: [{ haz: 'reiniciar' }] }, { si: 'n > 0', haz: [{ crono: 'parte_t', orden: 'empieza' }, { crono: 'todo', orden: 'empieza' }] }],
        parar: [{ crono: 'parte_t', orden: 'para' }, { crono: 'todo', orden: 'para' }],
        siguiente: [{ vibra: true }, { crono: 'parte_t', orden: 'reinicia' }, { si: 'va + 1 >= n', haz: [{ pon: 'acabado', valor: 'verdadero' }, { crono: 'todo', orden: 'para' }, { suena: 'campana' }], sino: [{ pon: 'va', valor: 'va + 1' }, { suena: 'tic' }, { si: 'en_marcha(todo)', haz: [{ crono: 'parte_t', orden: 'empieza' }] }] }],
        reiniciar: [{ crono: 'parte_t', orden: 'reinicia' }, { crono: 'todo', orden: 'reinicia' }, { pon: 'va', valor: '0' }, { pon: 'acabado', valor: 'falso' }],
      },
      cuerpo: { forma: 'reloj', crono: 'parte_t' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', tono: "acabado ? 'verde' : 'luz'", texto: "{n == 0 ? 'Añade la primera parte' : acabado ? 'Has terminado en ' + duracion(lleva(todo)) : esta.que}" },
        { tipo: 'texto', texto: '{esta.nota}', si: "n > 0 y no acabado y esta.nota != ''" },
        { tipo: 'crono', crono: 'parte_t', etiqueta: 'Parte {va + 1} de {n}', botones: false, si: 'n > 0 y no acabado' },
        { tipo: 'fila', piezas: [
          { tipo: 'boton', texto: "{acabado ? 'Ensayar otra vez' : empezado ? 'Seguir' : 'Empezar'}", haz: 'empezar', estilo: 'principal', si: 'no en_marcha(todo)', activo: 'n > 0' }, { tipo: 'boton', texto: 'Pausa', haz: 'parar', si: 'en_marcha(todo)' },
          { tipo: 'boton', texto: 'Siguiente parte', haz: 'siguiente', si: 'empezado y no acabado' }, { tipo: 'boton', texto: 'De cero', haz: 'reiniciar', estilo: 'suave', si: 'empezado y no en_marcha(todo) y no acabado' },
        ] },
        { tipo: 'lista', de: 'partes', texto: '{que}', detalle: '{nota}', derecha: '{num(minutos)} min', tono: "empezado y indice == va ? 'luz' : 'normal'", al_quitar: [{ quita: 'partes', fila: 'indice' }, { haz: 'reiniciar' }], vacia: 'Sin partes todavía' },
        { tipo: 'cifra', etiqueta: 'En total', valor: "num(total) + ' min'" },
        { tipo: 'formulario', campos: [{ id: 'que', etiqueta: 'Otra parte' }, { id: 'minutos', etiqueta: 'Minutos', tipo: 'numero', inicial: '2' }, { id: 'nota', etiqueta: 'Qué decir', tipo: 'largo', obligatorio: false }], boton: 'Añadir', en: 'partes' },
      ],
      como_se_usa: 'Dale a empezar y habla. El móvil vibra cuando toca cambiar de parte.',
    },
    pruebas: [
      { con: { partes: [{ que: 'Intro', minutos: 2, nota: 'Hola a todos' }, { que: 'Cierre', minutos: 1 }] }, lee: ['Hola a todos', '02:00', 'En total: 3 min'], pasos: [{ pulsa: 'Empezar' }, { espera: 121 }, { lee: ['Parte 2 de 2', { efecto: 'vibra' }] }, { pulsa: 'Siguiente parte' }, { lee: ['Has terminado en 02:01'] }, { pulsa: 'Ensayar otra vez' }, { lee: ['Parte 1 de 2: 02:00'] }] },
    ],
  },
  {
    id: 'faltas_asistencia',
    pide: [
      'Cuántas faltas puedo tener', 'Controlar las faltas de asistencia del grado', 'Pierdo la evaluación continua con el 15 por ciento', 'He faltado tres horas a programación',
      'Cuántas clases me puedo saltar', 'Faltas de FP por módulo', 'Voy a perder el derecho a examen por faltas',
    ],
    para: 'Las horas de falta en cada asignatura y cuántas quedan antes de perder la evaluación continua.',
    ajusta: { asignaturas: 'asignaturas con sus horas totales y las faltas: [{"nombre":"Programación","horas":200,"faltas":3}]', limite: 'porcentaje máximo de faltas (15 o 20, según el centro)' },
    invento: {
      nombre: 'Faltas de asistencia', icono: '🙈', resumen: 'Cuántas horas más puedes faltar a cada asignatura',
      datos: { asignaturas: [], limite: 15 },
      calculos: { peor: 'cuenta(asignaturas) > 0 ? el_mayor(asignaturas, horas > 0 ? faltas / horas : 0) : nada' },
      cuerpo: { forma: 'montones', de: 'asignaturas', valor: 'horas > 0 ? faltas / horas * 100 : 0', etiqueta: '{nombre}', texto: '{pct(horas > 0 ? faltas / horas * 100 : 0)}' },
      pantalla: [
        { tipo: 'repite', de: 'asignaturas', vacia: 'Añade tu primera asignatura', piezas: [
          { tipo: 'contador', dato: 'fila.faltas', etiqueta: '{nombre}', min: '0', max: 'horas' },
          { tipo: 'progreso', valor: 'faltas', max: 'horas * limite / 100', etiqueta: "{faltas > horas * limite / 100 ? 'Te has pasado del ' + num(limite) + ' %' : suelo(horas * limite / 100) - faltas == 0 ? 'No puedes faltar más' : suelo(horas * limite / 100) - faltas == 1 ? 'Te queda 1 hora' : 'Te quedan ' + (suelo(horas * limite / 100) - faltas) + ' horas'}", tono: "faltas >= suelo(horas * limite / 100) ? 'coral' : faltas > horas * limite / 200 ? 'amarillo' : 'verde'" },
        ] },
        { tipo: 'formulario', campos: [{ id: 'nombre', etiqueta: 'Asignatura' }, { id: 'horas', etiqueta: 'Horas del curso', tipo: 'numero' }], boton: 'Añadir', al_enviar: [{ anade: 'asignaturas', fila: { nombre: 'nombre', horas: 'max(1, horas)', faltas: '0' } }] },
        { tipo: 'contador', dato: 'limite', etiqueta: 'Máximo de faltas (%)', min: '1', max: '50' },
        { tipo: 'lista', de: 'asignaturas', texto: '{nombre}', derecha: '{horas} h', quitar: true, si: 'cuenta(asignaturas) > 0' },
      ],
      como_se_usa: 'Añade tus asignaturas y suma cada hora que faltes. El límite lo pone tu centro.',
    },
    pruebas: [
      { con: { asignaturas: [{ nombre: 'Programación', horas: 200, faltas: 3 }, { nombre: 'Redes', horas: 50, faltas: 6 }], limite: 15 }, lee: ['Te quedan 27 horas', 'Te queda 1 hora', '1,5 %', '12 %'], pasos: [{ pon: 'Redes', valor: 7 }, { lee: ['No puedes faltar más'] }, { pon: 'Redes', valor: 8 }, { lee: ['Te has pasado del 15 %'] }] },
      { lee: ['Añade tu primera asignatura'], pasos: [{ envia: 'Añadir', valores: { nombre: 'Inglés', horas: 96 } }, { lee: ['Te quedan 14 horas'] }] },
    ],
  },
  {
    id: 'test_capitales',
    pide: [
      'Pregúntame las capitales', 'Capitales de Europa', 'Test de geografía', 'Cuál es la capital de cada país',
      'Las capitales de las comunidades autónomas', 'Estudiar los países de América y sus capitales', 'Un juego de capitales del mundo', 'África y Asia, que me pregunte las capitales',
    ],
    para: 'Pregunta capitales de países y de comunidades autónomas, con cuatro respuestas, y guarda las que se fallan.',
    ajusta: { zona: "'Todo el mundo', 'Europa', 'América', 'Asia y Oceanía', 'África' o 'España' (comunidades autónomas)" },
    invento: {
      nombre: 'Test de capitales', icono: '🌍', resumen: 'Capitales del mundo y de España, salteadas',
      datos: { zona: 'Europa', primera: true, buscado: 'Francia', opciones_s: [], elegida: '', respondida: false, hechas: 0, aciertos: 0, falladas: [], paises: PAISES },
      calculos: {
        grupo: "filtra(paises, zona == 'Todo el mundo' ? z != 'España' : z == zona)", esta: 'primera ? grupo[0] : busca(paises, p == buscado)', opciones: 'primera ? [grupo[2].c, grupo[0].c, grupo[1].c, grupo[3].c] : opciones_s',
      },
      acciones: {
        responder: contestar('esta.c', { p: 'esta.p', c: 'esta.c' }),
        siguiente: [
          { pon: 'buscado', valor: 'cuenta(falladas) > 2 y azar(1, 3) == 1 ? falladas[0].p : elige(filtra(grupo, p != esta.p)).p' }, { quita: 'falladas', donde: 'p == buscado' }, { pon: 'primera', valor: 'falso' },
          { pon: 'opciones_s', valor: 'baraja(une(esta.c, primeros(baraja(filtra(paises, z == esta.z y c != esta.c)).c, 3)))' }, { pon: 'respondida', valor: 'falso' },
        ],
        empezar: [{ pon: 'hechas', valor: '0' }, { pon: 'aciertos', valor: '0' }, { vacia: 'falladas' }, { haz: 'siguiente' }],
      },
      cuerpo: { forma: 'texto', texto: "{respondida ? esta.c : '¿?'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: '{esta.p}', tono: 'luz' },
        respuestas('opciones', 'esta.c'),
        { tipo: 'boton', texto: 'Siguiente', haz: 'siguiente', estilo: 'principal', activo: 'respondida' },
        { tipo: 'progreso', valor: 'aciertos', max: 'max(1, hechas)', etiqueta: '{aciertos} de {hechas} bien', tono: 'verde', si: 'hechas > 0' },
        { tipo: 'opciones', dato: 'zona', opciones: ['Todo el mundo', 'Europa', 'América', 'Asia y Oceanía', 'África', 'España'], al_cambiar: 'empezar' },
        { tipo: 'lista', de: 'falladas', texto: '{p}', derecha: '{c}', quitar: false, si: 'cuenta(falladas) > 0' },
      ],
      como_se_usa: 'Toca la capital del país que sale. Las que falles volverán a salir.',
    },
    pruebas: [
      { con: { zona: 'España' }, lee: ['Andalucía', 'Sevilla', 'Zaragoza', { no: 'París' }], pasos: [{ toca: 'Oviedo' }, { lee: ['0 de 1 bien', 'Andalucía · Sevilla', '(cuerpo: texto Sevilla)'] }, { pulsa: 'Siguiente' }, { lee: ['¿?', '0 de 1 bien'] }] },
      { lee: ['Francia', 'París'], pasos: [{ toca: 'París' }, { lee: ['1 de 1 bien'] }] },
    ],
  },
  {
    id: 'verbos_irregulares_ingles',
    pide: [
      'Los verbos irregulares en inglés', 'Pregúntame go, went, gone', 'Lista de irregular verbs', 'Tengo examen de verbos de inglés',
      'Cuál es el pasado de bring', 'Aprender past simple y past participle', 'Practicar los verbos irregulares escribiéndolos',
    ],
    para: 'Los 57 verbos irregulares ingleses más usados: practica escribiendo el pasado y el participio, o mira la lista.',
    ajusta: {},
    invento: {
      nombre: 'Verbos irregulares', icono: '📘', resumen: 'Escribe el pasado y el participio',
      datos: { cual: 25, pasado: '', participio: '', corregido: false, hechas: 0, bien: 0, vistas: [], busca_v: '', falladas: [], verbos: VERBOS },
      calculos: {
        este: 'verbos[cual]', bien_pas: "contiene(parte(este.pas, '/'), recorta(pasado)) o recorta(pasado) == este.pas", bien_par: "contiene(parte(este.par, '/'), recorta(participio)) o recorta(participio) == este.par", todo_bien: 'bien_pas y bien_par',
        salen: "filtra(verbos, busca_v == '' o contiene(b, busca_v) o contiene(pas, busca_v) o contiene(par, busca_v) o contiene(e, busca_v))",
      },
      acciones: {
        comprobar: [{ si: "no corregido y recorta(pasado) != '' y recorta(participio) != ''", haz: [{ pon: 'corregido', valor: 'verdadero' }, { pon: 'hechas', valor: 'hechas + 1' }, { si: 'todo_bien', haz: [{ pon: 'bien', valor: 'bien + 1' }, { suena: 'bien' }], sino: [{ suena: 'mal' }, { anade: 'falladas', fila: { b: 'este.b' } }] }] }],
        no_lo_se: [{ si: 'no corregido', haz: [{ pon: 'corregido', valor: 'verdadero' }, { pon: 'hechas', valor: 'hechas + 1' }, { anade: 'falladas', fila: { b: 'este.b' } }] }],
        siguiente: [
          { anade: 'vistas', valor: 'cual' }, { si: 'cuenta(vistas) >= cuenta(verbos)', haz: [{ pon: 'vistas', valor: '[cual]' }] },
          { si: 'cuenta(falladas) > 2 y falladas[0].b != este.b', haz: [{ pon: 'cual', valor: 'posicion(verbos, b == falladas[0].b)' }, { quita: 'falladas', fila: '0' }], sino: [{ pon: 'cual', valor: 'elige(filtra(rango(0, cuenta(verbos) - 1), no contiene(vistas, fila)))' }] },
          { pon: 'pasado', valor: "''" }, { pon: 'participio', valor: "''" }, { pon: 'corregido', valor: 'falso' },
        ],
      },
      cuerpo: { forma: 'texto', texto: '{este.b}' },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Practicar', piezas: [
            { tipo: 'texto', texto: '{este.e}', estilo: 'titulo' },
            { tipo: 'fila', si: 'no corregido', piezas: [{ tipo: 'campo', dato: 'pasado', etiqueta: 'Pasado' }, { tipo: 'campo', dato: 'participio', etiqueta: 'Participio' }] },
            { tipo: 'fila', si: 'no corregido', piezas: [{ tipo: 'boton', texto: 'No lo sé', haz: 'no_lo_se' }, { tipo: 'boton', texto: 'Comprobar', haz: 'comprobar', estilo: 'principal', activo: "recorta(pasado) != '' y recorta(participio) != ''" }] },
            { tipo: 'texto', estilo: 'grande', si: 'corregido', texto: '{este.b} · {este.pas} · {este.par}', tono: "todo_bien ? 'verde' : 'coral'" },
            { tipo: 'texto', si: 'corregido', texto: "{todo_bien ? '¡Perfecto!' : pasado == '' y participio == '' ? 'Volverá a salir' : 'Has puesto: ' + pasado + ' · ' + participio}" },
            { tipo: 'boton', texto: 'Siguiente verbo', haz: 'siguiente', estilo: 'principal', si: 'corregido' },
            { tipo: 'progreso', valor: 'bien', max: 'max(1, hechas)', etiqueta: '{bien} de {hechas} bien', tono: 'verde', si: 'hechas > 0' },
          ] },
          { titulo: 'Lista', piezas: [{ tipo: 'campo', dato: 'busca_v', etiqueta: 'Buscar', pista: 'En inglés o en español' }, { tipo: 'tabla', de: 'salen', columnas: [{ titulo: 'Verbo', texto: '{b}' }, { titulo: 'Pasado', texto: '{pas}' }, { titulo: 'Participio', texto: '{par}' }, { titulo: 'Significa', texto: '{e}' }], vacia: 'Ese no está' }] },
        ] },
      ],
      como_se_usa: 'Escribe el pasado y el participio del verbo que sale arriba.',
    },
    pruebas: [
      { lee: ['(cuerpo: texto go)', 'ir', 'swim | swam | swum | nadar'], pasos: [
        { pon: 'Pasado', valor: 'Went ' }, { pon: 'Participio', valor: 'gone' }, { pulsa: 'Comprobar' }, { lee: ['¡Perfecto!', 'go · went · gone', '1 de 1 bien'] }, { pulsa: 'Siguiente verbo' }, { pulsa: 'No lo sé' }, { lee: ['1 de 2 bien', 'Volverá a salir'] },
        { pon: 'Buscar', valor: 'traer' }, { lee: ['bring | brought | brought', { no: 'swim | swam' }] },
      ] },
    ],
  },
  {
    id: 'vocabulario_idiomas',
    pide: [
      'Estudiar vocabulario de inglés', 'Preguntarme palabras en otro idioma', 'Lista de palabras en francés para aprender', 'Tengo que saberme el vocabulario del tema 3',
      'Traducir palabras del español al inglés', 'Ayúdame con las palabras de alemán', 'Cuaderno de vocabulario', 'Examen de vocabulary de la unidad',
    ],
    para: 'Un cuaderno de palabras de cualquier idioma, con las tuyas, que te las pregunta y tienes que escribirlas. Trae palabras de inglés para empezar.',
    ajusta: { idioma: 'el idioma que se estudia; si no es inglés, hay que dar también «palabras» en ese idioma', palabras: 'las palabras; t es la traducción, con / si valen varias: [{"p":"perro","t":"dog"}]' },
    invento: {
      nombre: 'Vocabulario', icono: '💬', resumen: 'Tus palabras, preguntadas hasta que salgan',
      datos: {
        idioma: 'inglés', al_reves: false, va: 0, escrito: '', estado: '', palabras: filas('viaje=trip/journey|equipaje=luggage/baggage|billete=ticket|retraso=delay|vecino=neighbour/neighbor|cocina=kitchen|escalera=stairs|ventana=window|jefe=boss|reunión=meeting|sueldo=salary/wage|empresa=company|cita=appointment|receta=recipe|cuchara=spoon|desayuno=breakfast|saludable=healthy|cansado=tired|barato=cheap|ruidoso=noisy|lluvia=rain|camino=path/way|siempre=always|todavía=still/yet', ['p', 't']).map((x) => ({ ...x, sabe: 0 })),
      },
      calculos: {
        hay: 'cuenta(palabras) > 0', n: 'hay ? min(va, cuenta(palabras) - 1) : 0', esta: 'hay ? palabras[n] : nada', pregunta: "no hay ? '' : al_reves ? esta.t : esta.p", solucion: "no hay ? '' : al_reves ? esta.p : esta.t",
        acierta: "contiene(parte(solucion, '/'), recorta(escrito)) o recorta(escrito) == solucion", sabidas: 'cuenta(palabras, sabe >= 2)',
      },
      acciones: {
        comprobar: [{ si: "hay y estado == '' y recorta(escrito) != ''", haz: [{ si: 'acierta', haz: [{ pon: 'estado', valor: "'bien'" }, { pon: 'palabras', fila: 'n', campo: 'sabe', valor: 'esta.sabe + 1' }, { suena: 'bien' }, { si: 'sabidas == cuenta(palabras)', haz: [{ celebra: true }, { di: '¡Te las sabes todas!' }] }], sino: [{ pon: 'estado', valor: "'mal'" }, { pon: 'palabras', fila: 'n', campo: 'sabe', valor: '0' }, { suena: 'mal' }] }] }],
        no_la_se: [{ si: "hay y estado == ''", haz: [{ pon: 'estado', valor: "'mal'" }, { pon: 'palabras', fila: 'n', campo: 'sabe', valor: '0' }] }],
        siguiente: [{ pon: 'escrito', valor: "''" }, { pon: 'estado', valor: "''" }, { si: 'cuenta(palabras) > 1', haz: [{ pon: 'va', valor: 'sabidas < cuenta(palabras) y cuenta(palabras, sabe < 2 y indice != n) > 0 ? elige(filtra(rango(0, cuenta(palabras) - 1), fila != n y palabras[fila].sabe < 2)) : elige(filtra(rango(0, cuenta(palabras) - 1), fila != n))' }] }],
      },
      cuerpo: { forma: 'medidor', valor: 'sabidas', max: 'cuenta(palabras)', texto: '{sabidas} de {cuenta(palabras)} aprendidas' },
      pantalla: [
        { tipo: 'texto', estilo: 'grande', texto: "{hay ? pregunta : 'Añade tus palabras'}", tono: 'luz' },
        { tipo: 'campo', dato: 'escrito', etiqueta: "{al_reves ? 'En español' : 'En ' + idioma}", si: "hay y estado == ''" },
        { tipo: 'texto', estilo: 'grande', texto: '{solucion}', tono: "estado == 'bien' ? 'verde' : 'coral'", si: "hay y estado != ''" },
        { tipo: 'fila', si: "hay y estado == ''", piezas: [{ tipo: 'boton', texto: 'No la sé', haz: 'no_la_se' }, { tipo: 'boton', texto: 'Comprobar', haz: 'comprobar', estilo: 'principal', activo: "recorta(escrito) != ''" }] },
        { tipo: 'boton', texto: 'Siguiente palabra', haz: 'siguiente', estilo: 'principal', si: "hay y estado != ''" },
        { tipo: 'interruptor', dato: 'al_reves', etiqueta: 'Preguntar al revés', al_cambiar: 'siguiente' },
        { tipo: 'grupo', titulo: 'Mis palabras', piezas: [
          { tipo: 'formulario', campos: [{ id: 'p', etiqueta: 'En español' }, { id: 't', etiqueta: 'Traducción', obligatorio: true }], boton: 'Añadir', al_enviar: [{ anade: 'palabras', fila: { p: 'p', t: 't', sabe: '0' } }] },
          { tipo: 'lista', de: 'palabras', texto: '{p}', detalle: '{t}', derecha: "{sabe >= 2 ? 'Aprendida' : ''}", quitar: true, vacia: 'Tu lista está vacía' },
          { tipo: 'boton', texto: 'Vaciar la lista y poner las mías', haz: [{ vacia: 'palabras' }, { haz: 'siguiente' }], estilo: 'suave', activo: 'hay' },
          { tipo: 'campo', dato: 'idioma', etiqueta: 'Idioma' },
        ] },
      ],
      como_se_usa: 'Escribe la traducción de la palabra que sale. Con dos aciertos, la doy por aprendida.',
    },
    pruebas: [
      { con: { idioma: 'francés', palabras: [{ p: 'gato', t: 'chat' }, { p: 'perro', t: 'chien' }] }, lee: ['gato', 'En francés: (vacío)', '0 de 2 aprendidas'], pasos: [
        { pon: 'En francés', valor: 'chat' }, { pulsa: 'Comprobar' }, { pulsa: 'Siguiente palabra' }, { lee: ['perro'] }, { pon: 'En francés', valor: 'chein' }, { pulsa: 'Comprobar' }, { lee: ['chien', '0 de 2'] }, { pulsa: 'Siguiente palabra' },
        { pon: 'En francés', valor: ' Chat' }, { pulsa: 'Comprobar' }, { lee: ['1 de 2 aprendidas'] }, { pulsa: 'Siguiente palabra' }, { lee: ['perro'] },
      ] },
      { lee: ['viaje', '0 de 24'], pasos: [{ pon: 'En inglés', valor: 'journey' }, { pulsa: 'Comprobar' }, { lee: ['trip/journey', 'Siguiente palabra'] }] },
    ],
  },
  {
    id: 'tabla_periodica',
    pide: [
      'La tabla periódica', 'Cuál es el símbolo del sodio', 'Masa atómica del hierro', 'Estudiar los elementos químicos',
      'Número atómico del oro', 'Pregúntame los símbolos de química', 'Qué elemento es el 26', 'Los gases nobles y los halógenos',
    ],
    para: 'Busca cualquiera de los 118 elementos por nombre, símbolo o número, y practica los símbolos.',
    ajusta: { buscar: 'el elemento: nombre, símbolo o número' },
    invento: {
      nombre: 'Tabla periódica', icono: '⚗️', resumen: 'Los 118 elementos, para buscar y para practicar',
      datos: { buscar: '', familia: 'Todas', primera: true, simbolo: 'Na', opciones_s: ['S', 'Na', 'So', 'N'], elegida: '', respondida: false, hechas: 0, aciertos: 0, falladas: [], elementos: ELEMENTOS },
      calculos: {
        limpio: "sustituye(sustituye(sustituye(sustituye(sustituye(minusculas(recorta(buscar)), 'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'), 'ú', 'u')",
        exacto: "busca(elementos, s == recorta(buscar) o k == limpio o (numero(limpio) > 0 y z == numero(limpio)))", salen: "limpio == '' ? filtra(elementos, familia == 'Todas' o f == familia) : exacto != nada ? [exacto] : filtra(elementos, contiene(k, limpio))",
        ficha: "exacto != nada ? exacto : cuenta(salen) > 0 y limpio != '' ? salen[0] : elementos[0]", esta: 'busca(elementos, s == simbolo)',
      },
      acciones: {
        elegir: [{ pon: 'buscar', valor: 's' }],
        responder: contestar('simbolo', { s: 'simbolo', n: 'esta.n' }),
        siguiente: [
          { pon: 'simbolo', valor: 'elige(filtra(elementos, (z <= 38 o contiene([47, 48, 50, 53, 55, 56, 74, 78, 79, 80, 82, 86, 88, 92], z)) y s != simbolo)).s' },
          { pon: 'opciones_s', valor: 'baraja(une(simbolo, primeros(baraja(filtra(elementos, s != simbolo y (trozo(s, 0, 1) == trozo(simbolo, 0, 1) o trozo(n, 0, 1) == trozo(esta.n, 0, 1) o z < 21))).s, 3)))' }, { pon: 'respondida', valor: 'falso' },
        ],
      },
      cuerpo: { forma: 'texto', texto: "{limpio == '' ? '118' : ficha.s}" },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Buscar', piezas: [
            { tipo: 'campo', dato: 'buscar', etiqueta: 'Nombre, símbolo o número', pista: 'Hierro, Fe o 26' },
            { tipo: 'texto', estilo: 'grande', texto: '{ficha.n}', tono: 'luz', si: "limpio != '' y cuenta(salen) > 0" },
            { tipo: 'fila', si: "limpio != '' y cuenta(salen) > 0", piezas: [{ tipo: 'cifra', etiqueta: 'Número', valor: 'ficha.z' }, { tipo: 'cifra', etiqueta: 'Masa', valor: 'ficha.m' }] },
            { tipo: 'texto', si: "limpio != '' y cuenta(salen) > 0", texto: "{ficha.f} · periodo {ficha.p}{ficha.g > 0 ? ' · grupo ' + ficha.g : ''}" },
            { tipo: 'boton', texto: 'Ver todos', haz: [{ vacia: 'buscar' }], si: "limpio != ''" },
            { tipo: 'opciones', dato: 'familia', etiqueta: 'Familia', opciones: "une('Todas', unicos(elementos.f))", si: "limpio == ''" },
            { tipo: 'rejilla', de: 'salen', columnas: 6, texto: '{s}', toca: 'elegir', si: "limpio == '' o (exacto == nada y cuenta(salen) > 1)" },
            { tipo: 'texto', texto: 'No encuentro ninguno', si: 'cuenta(salen) == 0' },
          ] },
          { titulo: 'Practicar', piezas: [
            { tipo: 'texto', estilo: 'grande', texto: '¿Símbolo del {minusculas(esta.n)}?', tono: 'luz' }, respuestas('opciones_s', 'simbolo'),
            { tipo: 'boton', texto: 'Siguiente', haz: 'siguiente', estilo: 'principal', activo: 'respondida' },
            { tipo: 'progreso', valor: 'aciertos', max: 'max(1, hechas)', etiqueta: '{aciertos} de {hechas} bien', tono: 'verde', si: 'hechas > 0' },
            { tipo: 'lista', de: 'falladas', texto: '{n}', derecha: '{s}', quitar: false, si: 'cuenta(falladas) > 0' },
          ] },
        ] },
      ],
      como_se_usa: 'Escribe un elemento o toca su símbolo. En practicar te los pregunto.',
    },
    pruebas: [
      { con: { buscar: 'hierro' }, lee: ['(cuerpo: texto Fe)', 'Número: 26', 'Masa: 55,845', 'Metal de transición · periodo 4 · grupo 8'], pasos: [{ pon: 'Nombre, símbolo o número', valor: '79' }, { lee: ['Oro', '196,97', 'periodo 6 · grupo 11'] }, { pon: 'Nombre, símbolo o número', valor: 'cl' }, { lee: ['Cloro', 'grupo 17'] }, { pon: 'Nombre, símbolo o número', valor: 'zzz' }, { lee: ['No encuentro ninguno'] }, { pulsa: 'Ver todos' }, { pon: 'Familia', valor: 'Gas noble' }, { lee: ['He Ne Ar Kr Xe Rn'] }] },
      { lee: ['¿Símbolo del sodio?'], pasos: [{ toca: 'So' }, { lee: ['0 de 1 bien', 'Sodio · Na'] }, { pulsa: 'Siguiente' }, { lee: ['¿Símbolo del'] }] },
    ],
  },
  {
    id: 'conjugacion_verbos',
    pide: [
      'Conjuga el verbo ser', 'Conjugación de verbos en español', 'El pretérito de hacer', 'Practicar los verbos en subjuntivo',
      'Cómo se conjuga el verbo ir en pasado', 'Tiempos verbales para el examen de lengua', 'Presente de tener en todas las personas', 'Ejercicios de conjugar verbos',
    ],
    para: 'Conjuga 24 verbos españoles (los tres modelos regulares y los irregulares más usados) y pregunta sus formas.',
    ajusta: { verbo: `uno de: ${CONJUGA.map((c) => c.v).join(', ')}`, tiempo: 'Presente, Imperfecto, Pretérito, Futuro, Condicional o Subjuntivo' },
    invento: {
      nombre: 'Conjugar verbos', icono: '🗣️', resumen: 'Todas las formas de los verbos más usados',
      datos: { verbo: 'ser', tiempo: 'Presente', personas: PERSONAS, tiempos: TIEMPOS, q_verbo: 'tener', q_tiempo: 'Futuro', q_persona: 3, escrito: '', estado: '', hechas: 0, bien: 0, tabla_v: CONJUGA },
      calculos: {
        este: 'busca(tabla_v, v == minusculas(verbo))', formas: "este == nada ? [] : parte(tiempo == 'Presente' ? este.Presente : tiempo == 'Imperfecto' ? este.Imperfecto : tiempo == 'Pretérito' ? este.Preterito : tiempo == 'Futuro' ? este.Futuro : tiempo == 'Condicional' ? este.Condicional : este.Subjuntivo, ' ')",
        q: 'busca(tabla_v, v == q_verbo)', q_formas: "parte(q_tiempo == 'Presente' ? q.Presente : q_tiempo == 'Imperfecto' ? q.Imperfecto : q_tiempo == 'Pretérito' ? q.Preterito : q_tiempo == 'Futuro' ? q.Futuro : q_tiempo == 'Condicional' ? q.Condicional : q.Subjuntivo, ' ')", solucion: 'q_formas[q_persona]',
        largo_t: "tiempo == 'Pretérito' ? 'Pretérito perfecto simple' : tiempo == 'Imperfecto' ? 'Pretérito imperfecto' : tiempo == 'Subjuntivo' ? 'Presente de subjuntivo' : tiempo",
      },
      acciones: {
        comprobar: [{ si: "estado == '' y recorta(escrito) != ''", haz: [{ pon: 'hechas', valor: 'hechas + 1' }, { si: 'recorta(escrito) == solucion', haz: [{ pon: 'estado', valor: "'bien'" }, { pon: 'bien', valor: 'bien + 1' }, { suena: 'bien' }], sino: [{ pon: 'estado', valor: "'mal'" }, { suena: 'mal' }] }] }],
        siguiente: [{ pon: 'q_verbo', valor: 'elige(filtra(tabla_v, v != q_verbo)).v' }, { pon: 'q_tiempo', valor: 'elige(tiempos)' }, { pon: 'q_persona', valor: 'azar(0, 5)' }, { pon: 'escrito', valor: "''" }, { pon: 'estado', valor: "''" }],
      },
      cuerpo: { forma: 'texto', texto: '{minusculas(verbo)}' },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Conjugar', piezas: [
            { tipo: 'opciones', dato: 'verbo', etiqueta: 'Verbo', opciones: 'tabla_v.v' }, { tipo: 'opciones', dato: 'tiempo', opciones: TIEMPOS },
            { tipo: 'texto', texto: '{largo_t}', tono: 'luz', si: 'este != nada y largo_t != tiempo' }, { tipo: 'lista', de: 'formas', texto: '{personas[indice]}', derecha: '{fila}', vacia: 'Ese verbo no lo tengo: elige otro de la lista' },
            { tipo: 'texto', estilo: 'nota', texto: 'Gerundio: {este.gerundio} · Participio: {este.participio}', si: 'este != nada' },
          ] },
          { titulo: 'Practicar', piezas: [
            { tipo: 'texto', estilo: 'grande', texto: "{q_verbo}, {q_tiempo == 'Subjuntivo' ? 'presente de subjuntivo' : minusculas(q_tiempo)}: {personas[q_persona]}…", tono: 'luz' },
            { tipo: 'campo', dato: 'escrito', etiqueta: 'Escribe la forma', si: "estado == ''" }, { tipo: 'boton', texto: 'Comprobar', haz: 'comprobar', estilo: 'principal', activo: "recorta(escrito) != ''", si: "estado == ''" },
            { tipo: 'texto', estilo: 'grande', texto: '{solucion}', tono: "estado == 'bien' ? 'verde' : 'coral'", si: "estado != ''" }, { tipo: 'texto', texto: 'Has puesto: {escrito}', si: "estado == 'mal'" },
            { tipo: 'boton', texto: 'Siguiente', haz: 'siguiente', estilo: 'principal', si: "estado != ''" },
            { tipo: 'progreso', valor: 'bien', max: 'max(1, hechas)', etiqueta: '{bien} de {hechas} bien', tono: 'verde', si: 'hechas > 0' },
          ] },
        ] },
      ],
      como_se_usa: 'Elige el verbo y el tiempo. En practicar te pregunto yo.',
    },
    pruebas: [
      { con: { verbo: 'hacer', tiempo: 'Pretérito' }, lee: ['yo · hice', 'él, ella · hizo', 'Participio: hecho'], pasos: [{ pon: 'Verbo', valor: 'oír' }, { lee: ['él, ella · oyó', 'ellos, ellas · oyeron'] }, { pon: 'Verbo', valor: 'partir' }, { lee: ['nosotros · partimos', 'yo · partí'] }] },
      { con: { verbo: 'oír', tiempo: 'Futuro' }, lee: ['yo · oiré', 'nosotros · oiremos'], pasos: [{ pon: 'Escribe la forma', valor: 'tendremos' }, { pulsa: 'Comprobar' }, { lee: ['1 de 1 bien'] }, { pulsa: 'Siguiente' }, { lee: ['Escribe la forma: (vacío)'] }] },
      { con: { verbo: 'caber' }, lee: ['Ese verbo no lo tengo'] },
    ],
  },
  {
    id: 'test_conducir',
    pide: [
      'Test del carné de conducir', 'Preguntas de la DGT', 'Practicar el teórico', 'Me examino del teórico del coche la semana que viene',
      'Preguntas de la autoescuela', 'Hazme un test de tráfico', 'Repasar las normas de circulación', 'Quiero sacarme el B',
    ],
    para: 'Preguntas de normas del teórico del permiso B, con tres respuestas y su explicación. Para las señales hay otra.',
    ajusta: {},
    invento: {
      nombre: 'Test de conducir', icono: '🚗', resumen: 'Preguntas del teórico del coche, explicadas',
      datos: {
        cual: 0, elegida: '', respondida: false, hechas: 0, aciertos: 0, vistas: [], falladas: [],
        preguntas: [
          { q: '¿Cuál es la velocidad máxima de un turismo en autopista y autovía?', o: ['100 km/h', '120 km/h', '130 km/h'], b: 1, e: 'En España, 120 km/h, salvo que una señal diga otra cosa.' },
          { q: '¿Y en una carretera convencional?', o: ['80 km/h', '100 km/h', '90 km/h'], b: 2, e: 'Desde 2019 son 90 km/h.' },
          { q: 'Calle de ciudad con un solo carril por sentido. ¿Velocidad máxima?', o: ['30 km/h', '40 km/h', '50 km/h'], b: 0, e: 'Son 30 con un carril por sentido, 50 con dos o más y 20 si la acera y la calzada están a la misma altura.' },
          { q: 'Llegas a un cruce sin ninguna señal. ¿Quién pasa primero?', o: ['El que va más rápido', 'El que viene por la derecha', 'El que viene por la izquierda'], b: 1, e: 'Sin señales, se cede a los que vienen por la derecha.' },
          { q: 'En una glorieta sin señales especiales, ¿quién tiene preferencia?', o: ['Los que ya están dentro', 'Los que entran', 'El vehículo más grande'], b: 0, e: 'Quien quiere entrar cede el paso a quien ya circula por ella.' },
          { q: 'El semáforo se pone en ámbar fijo. ¿Qué haces?', o: ['Acelerar para pasar', 'Tocar el claxon', 'Parar, salvo que no puedas hacerlo con seguridad'], b: 2, e: 'El ámbar fijo obliga a detenerse como el rojo, salvo que estés tan cerca que frenar sea peligroso.' },
          { q: 'El semáforo está verde, pero un agente te manda parar. ¿Qué vale?', o: ['El semáforo', 'La orden del agente', 'Lo que haga el de delante'], b: 1, e: 'Las órdenes de los agentes mandan sobre cualquier señal o semáforo.' },
          { q: '¿Qué separación lateral mínima dejas al adelantar a un ciclista?', o: ['1 metro', '1,5 metros', '50 centímetros'], b: 1, e: 'Al menos 1,5 metros. Si hay más de un carril por sentido, hay que cambiarse de carril del todo.' },
          { q: '¿Puedes pasar 20 km/h del límite para adelantar en una carretera convencional?', o: ['No, nunca', 'Sí, siempre', 'Solo de día'], b: 0, e: 'Ese margen desapareció en 2022.' },
          { q: 'Conducir con el móvil en la mano cuesta…', o: ['100 € y ningún punto', '200 € y 3 puntos', '200 € y 6 puntos'], b: 2, e: 'Son 200 € y 6 puntos, aunque no estés hablando.' },
          { q: '¿Con cuántos puntos empieza un conductor nuevo?', o: ['12', '15', '8'], b: 2, e: 'Empieza con 8 y, si no pierde ninguno en dos años, pasa a 12.' },
          { q: '¿Con qué se señaliza desde 2026 un coche averiado en la carretera?', o: ['Con la baliza V-16 conectada', 'Con dos triángulos', 'Solo con el chaleco'], b: 0, e: 'La baliza luminosa V-16 conectada sustituye a los triángulos desde el 1 de enero de 2026.' },
          { q: '¿Cuál es la profundidad mínima del dibujo de los neumáticos?', o: ['1 mm', '1,6 mm', '3 mm'], b: 1, e: 'El mínimo legal es 1,6 mm en las ranuras principales.' },
          { q: 'Si vas al doble de velocidad, la distancia de frenado es…', o: ['El doble', 'La misma', 'Cuatro veces mayor'], b: 2, e: 'Crece con el cuadrado de la velocidad: el doble de rápido, cuatro veces más metros.' },
          { q: 'Un turismo nuevo pasa la primera ITV…', o: ['A los 4 años', 'A los 2 años', 'A los 5 años'], b: 0, e: 'A los 4 años; después, cada 2 hasta los 10, y luego cada año.' },
          { q: 'Un niño mide menos de 1,35 m. ¿Dónde y cómo viaja, por norma general?', o: ['Delante con cinturón', 'Detrás, con su sillita', 'Detrás, sin nada si es corto'], b: 1, e: 'En los asientos traseros y con un sistema de retención adecuado a su talla y peso.' },
          { q: 'Pones una sillita de espaldas a la marcha delante, porque el coche no tiene asientos traseros. ¿Qué haces?', o: ['Desactivar el airbag del acompañante', 'Echar el asiento adelante', 'Nada especial'], b: 0, e: 'Si saltara, el airbag golpearía la sillita. Hay que desactivarlo siempre.' },
          { q: '¿Qué baja la tasa de alcohol en sangre?', o: ['Un café', 'Una ducha fría', 'Solo el paso del tiempo'], b: 2, e: 'No hay trucos: solo el tiempo. Si vas a conducir, lo seguro es 0.' },
          { q: 'Notas que el coche flota sobre el agua. ¿Qué haces?', o: ['Frenar a fondo', 'Levantar el pie y sujetar el volante recto', 'Acelerar para salir'], b: 1, e: 'En el aquaplaning no hay que frenar ni girar de golpe: se suelta el acelerador hasta recuperar el agarre.' },
          { q: 'Entras en un túnel bien iluminado y es de día. ¿Luces?', o: ['Las de cruce, encendidas', 'No hacen falta', 'Las de carretera'], b: 0, e: 'En los túneles, siempre con la luz de cruce, sea la hora que sea.' },
          { q: '¿Cuándo se usa la luz antiniebla trasera?', o: ['Siempre que llueva', 'De noche, siempre', 'Con niebla, lluvia o nieve muy densas'], b: 2, e: 'Deslumbra mucho: solo cuando casi no se ve.' },
          { q: '¿Cada cuánto se aconseja parar en un viaje largo?', o: ['Cada 4 horas', 'Cada 2 horas o 200 km', 'Cuando haya sueño'], b: 1, e: 'Cada 2 horas o 200 km, y antes si notas cansancio.' },
          { q: 'Eres el primero en llegar a un accidente. ¿En qué orden actúas?', o: ['Socorrer, avisar, proteger', 'Avisar, socorrer, proteger', 'Proteger, avisar, socorrer'], b: 2, e: 'Es la regla PAS: primero que no haya otro accidente, luego el 112 y después ayudar.' },
          { q: 'Un motorista herido lleva el casco puesto. ¿Se lo quitas?', o: ['No, salvo que sea imprescindible para salvarle la vida', 'Sí, enseguida', 'Sí, si le molesta'], b: 0, e: 'Puede tener una lesión en el cuello. Espera a los sanitarios.' },
          { q: 'Hay un peatón cruzando por un paso sin semáforo. ¿Qué haces?', o: ['Pitar', 'Pararte y dejarle pasar', 'Pasar si vas despacio'], b: 1, e: 'En su paso, el peatón tiene preferencia.' },
          { q: 'Un autobús urbano quiere salir de su parada, en ciudad. ¿Qué haces?', o: ['Facilitarle la salida', 'Acelerar para pasar antes', 'Pitarle'], b: 0, e: 'En poblado hay que facilitar la incorporación: reducir y, si hace falta, parar.' },
          { q: 'Parar es dejar el coche inmóvil…', o: ['Menos de 5 minutos', 'Menos de 2 minutos y sin alejarte de él', 'El tiempo que sea, con intermitentes'], b: 1, e: 'Si pasas de 2 minutos o te marchas, ya es estacionar.' },
          { q: '¿Cuánto se puede recorrer marcha atrás, como mucho?', o: ['15 metros', '50 metros', 'Lo que haga falta'], b: 0, e: 'Es una maniobra auxiliar: 15 metros como máximo, sin invadir un cruce. En autopista está prohibida.' },
          { q: 'Vas por una autovía de tres carriles casi vacía. ¿Por cuál circulas?', o: ['Por el del centro', 'Por el de la izquierda', 'Por el de la derecha'], b: 2, e: 'Siempre por la derecha. Los otros son para adelantar.' },
          { q: '¿Puede un patinete eléctrico ir por la acera?', o: ['Sí, despacio', 'No', 'Solo los menores'], b: 1, e: 'Los vehículos de movilidad personal no pueden ir por aceras ni zonas de peatones.' },
        ],
      },
      calculos: { esta: 'preguntas[cual]', buena: 'esta.o[esta.b]', faltan_p: 'cuenta(preguntas) - cuenta(vistas) - 1' },
      acciones: {
        responder: contestar('buena', { q: 'esta.q', r: 'buena' }),
        siguiente: [{ anade: 'vistas', valor: 'cual' }, { si: 'cuenta(vistas) >= cuenta(preguntas)', haz: [{ si: 'aciertos >= hechas * 0.9', haz: [{ celebra: true }, { di: '¡Listo para el examen!' }], sino: [{ di: 'Has terminado. Repasa las falladas' }] }, { pon: 'vistas', valor: '[cual]' }] }, { pon: 'cual', valor: 'elige(filtra(rango(0, cuenta(preguntas) - 1), no contiene(vistas, fila)))' }, { pon: 'respondida', valor: 'falso' }],
        empezar_de_cero: [{ pon: 'hechas', valor: '0' }, { pon: 'aciertos', valor: '0' }, { vacia: 'falladas' }, { vacia: 'vistas' }, { pon: 'respondida', valor: 'falso' }],
      },
      cuerpo: { forma: 'medidor', valor: 'aciertos', max: 'max(1, hechas)', texto: "{hechas == 0 ? cuenta(preguntas) + ' preguntas' : aciertos + ' de ' + hechas + ' bien'}" },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: '{esta.q}' },
        respuestas('esta.o', 'buena', 1),
        { tipo: 'texto', texto: '{esta.e}', tono: "elegida == buena ? 'verde' : 'coral'", si: 'respondida' },
        { tipo: 'boton', texto: 'Siguiente', haz: 'siguiente', estilo: 'principal', activo: 'respondida' },
        { tipo: 'grupo', titulo: 'Para repasar', si: 'cuenta(falladas) > 0', piezas: [{ tipo: 'lista', de: 'falladas', texto: '{q}', detalle: '{r}', quitar: true }] },
        { tipo: 'boton', texto: 'Empezar de cero', haz: 'empezar_de_cero', estilo: 'suave', si: 'hechas > 0' },
      ],
      como_se_usa: 'Toca la respuesta y te explico por qué. En el examen real son 30 preguntas y valen 3 fallos.',
    },
    pruebas: [
      { lee: ['autopista y autovía', '30 preguntas', { no: 'salvo que una señal' }], pasos: [{ toca: '120 km/h' }, { lee: ['1 de 1 bien', 'salvo que una señal'] }, { pulsa: 'Siguiente' }, { lee: [{ no: 'autopista y autovía?' }] }, { pulsa: 'Empezar de cero' }, { lee: ['30 preguntas'] }] },
      { pasos: [{ toca: '100 km/h' }, { lee: ['0 de 1 bien', 'Para repasar', '¿Cuál es la velocidad máxima'] }] },
    ],
  },
  {
    id: 'senales_trafico',
    pide: [
      'Señales de tráfico', 'Qué significa la señal azul con un aspa roja', 'Estudiar las señales para el carné', 'Test de señales',
      'Triángulo con el borde rojo, qué señal es', 'No me sé las señales de circulación', 'Señales de prohibición y de peligro',
    ],
    para: 'Se describe una señal de tráfico y hay que decir qué significa. Para las normas de circulación hay otra.',
    ajusta: {},
    invento: {
      nombre: 'Señales de tráfico', icono: '🚦', resumen: 'Qué significa cada señal',
      datos: {
        cual: 0, opciones_s: ['Entrada prohibida', 'Ceda el paso', 'Calzada con prioridad', 'Otros peligros'], elegida: '', respondida: false, hechas: 0, aciertos: 0, vistas: [], falladas: [],
        senales: [
          { q: 'Triángulo con la punta hacia abajo, blanco y con el borde rojo', r: 'Ceda el paso', d: '🔻' }, { q: 'Octógono rojo con cuatro letras blancas', r: 'Stop: parar siempre', d: '🛑' }, { q: 'Círculo rojo con una barra blanca horizontal', r: 'Entrada prohibida', d: '⛔' },
          { q: 'Círculo blanco con el borde rojo, sin nada dentro', r: 'Circulación prohibida', d: '⭕' }, { q: 'Círculo blanco con el borde rojo y un número negro', r: 'Velocidad máxima', d: '⭕' }, { q: 'Círculo azul con un número blanco', r: 'Velocidad mínima', d: '🔵' },
          { q: 'Círculo azul con el borde rojo y una raya roja en diagonal', r: 'Estacionamiento prohibido', d: '🔵' }, { q: 'Círculo azul con el borde rojo y un aspa roja', r: 'Parada y estacionamiento prohibidos', d: '🔵' }, { q: 'Rombo amarillo con el borde blanco', r: 'Calzada con prioridad', d: '🔶' },
          { q: 'Triángulo con el borde rojo y un aspa negra', r: 'Cruce donde se cede a la derecha', d: '🔺' }, { q: 'Triángulo con el borde rojo y una flecha gruesa hacia arriba que cruza una línea fina', r: 'Cruce donde tienes prioridad', d: '🔺' }, { q: 'Triángulo con el borde rojo y dos niños corriendo', r: 'Peligro: niños', d: '🚸' },
          { q: 'Triángulo con el borde rojo y un ciervo saltando', r: 'Peligro: animales salvajes', d: '🔺' }, { q: 'Triángulo con el borde rojo y un coche con huellas onduladas', r: 'Pavimento deslizante', d: '🔺' }, { q: 'Triángulo con el borde rojo y un signo de exclamación', r: 'Otros peligros', d: '⚠️' },
          { q: 'Triángulo con el borde rojo y tres flechas que giran en círculo', r: 'Peligro: glorieta cerca', d: '🔺' }, { q: 'Triángulo con el borde rojo y dos líneas que se juntan hacia arriba', r: 'La calzada se estrecha', d: '🔺' }, { q: 'Círculo con el borde rojo y dos coches, el de la izquierda rojo', r: 'Prohibido adelantar', d: '⭕' },
          { q: 'Círculo con el borde rojo y dos flechas: la roja hacia arriba y la negra hacia abajo', r: 'Cedes al que viene de frente', d: '⭕' }, { q: 'Cuadrado azul con una flecha blanca grande hacia arriba y una roja pequeña hacia abajo', r: 'Pasas antes que el de frente', d: '🟦' }, { q: 'Círculo azul con una flecha blanca', r: 'Sentido obligatorio', d: '🔵' },
          { q: 'Círculo azul con una bicicleta blanca', r: 'Camino solo para bicis', d: '🔵' }, { q: 'Cuadrado azul con una P blanca', r: 'Se puede aparcar', d: '🅿️' }, { q: 'Cuadrado azul con un triángulo blanco y un peatón cruzando', r: 'Paso de peatones', d: '🟦' },
          { q: 'Cuadrado azul con una T blanca que tiene la barra de arriba roja', r: 'Calle sin salida', d: '🟦' }, { q: 'Círculo blanco con una banda negra en diagonal, sin ningún dibujo', r: 'Fin de las prohibiciones', d: '⚪' },
        ],
      },
      calculos: { esta: 'senales[cual]' },
      acciones: {
        responder: contestar('esta.r', { q: 'esta.q', r: 'esta.r' }),
        siguiente: [
          { anade: 'vistas', valor: 'cual' }, { si: 'cuenta(vistas) >= cuenta(senales)', haz: [{ celebra: true }, { di: 'Has visto todas las señales' }, { pon: 'vistas', valor: '[cual]' }] },
          { pon: 'cual', valor: 'elige(filtra(rango(0, cuenta(senales) - 1), no contiene(vistas, fila)))' }, { pon: 'opciones_s', valor: 'baraja(une(esta.r, primeros(baraja(filtra(senales.r, fila != esta.r)), 3)))' }, { pon: 'respondida', valor: 'falso' },
        ],
      },
      cuerpo: { forma: 'emoji', emoji: '{esta.d}' },
      pantalla: [
        { tipo: 'texto', estilo: 'titulo', texto: '{esta.q}' },
        respuestas('opciones_s', 'esta.r'),
        { tipo: 'boton', texto: 'Siguiente señal', haz: 'siguiente', estilo: 'principal', activo: 'respondida' },
        { tipo: 'progreso', valor: 'aciertos', max: 'max(1, hechas)', etiqueta: '{aciertos} de {hechas} bien', tono: 'verde', si: 'hechas > 0' },
        { tipo: 'grupo', titulo: 'Para repasar', si: 'cuenta(falladas) > 0', piezas: [{ tipo: 'lista', de: 'falladas', texto: '{r}', detalle: '{q}', quitar: true }] },
        { tipo: 'texto', estilo: 'nota', texto: 'Truco: triángulo avisa de un peligro, círculo con borde rojo prohíbe, círculo azul obliga y cuadrado azul informa.' },
      ],
      como_se_usa: 'Lee cómo es la señal y toca lo que significa.',
    },
    pruebas: [
      { lee: ['punta hacia abajo', '🔻'], pasos: [{ toca: 'Ceda el paso' }, { lee: ['1 de 1 bien'] }, { pulsa: 'Siguiente señal' }, { lee: [{ no: 'punta hacia abajo' }, '1 de 1 bien'] }] },
      { pasos: [{ toca: 'Otros peligros' }, { lee: ['0 de 1 bien', 'Para repasar', 'Ceda el paso · Triángulo'] }] },
    ],
  },
  {
    id: 'fechas_historia',
    pide: [
      'Fechas de historia', 'En qué año fue la Constitución de Cádiz', 'Test de historia de España', 'Memorizar las fechas importantes para la selectividad',
      'Cuándo empezó la Guerra Civil', 'Pregúntame en qué año pasó cada cosa', 'Acontecimientos históricos y sus años',
    ],
    para: 'Pregunta en qué año pasó cada hecho de la historia de España y del mundo, y los enseña en orden.',
    ajusta: { que: "'Todo', 'España' o 'Mundo'" },
    invento: {
      nombre: 'Fechas de historia', icono: '🏰', resumen: 'En qué año pasó cada cosa',
      datos: {
        que: 'España', primera: true, buscado: 0, opciones_s: [], elegida: 0, respondida: false, hechas: 0, aciertos: 0, falladas: [],
        hechos: [...filas('Llegada de los musulmanes a la península=711|Batalla de las Navas de Tolosa=1212|Boda de los Reyes Católicos=1469|Toma de Granada y viaje de Colón=1492|Elcano completa la primera vuelta al mundo=1522|Derrota de la Armada Invencible=1588|Sale la primera parte del Quijote=1605|Cae Barcelona en la guerra de Sucesión=1714|Batalla de Trafalgar=1805|Levantamiento del Dos de Mayo=1808|Constitución de Cádiz, «la Pepa»=1812|Se proclama la Primera República=1873|España pierde Cuba y Filipinas=1898|Se proclama la Segunda República=1931|Empieza la Guerra Civil=1936|Muere Franco=1975|Se aprueba la Constitución actual=1978|España entra en la Comunidad Europea=1986|Olimpiadas de Barcelona y Expo de Sevilla=1992', ['h', 'a']).map((x) => ({ h: x.h, a: Number(x.a), z: 'España' })),
          ...filas('Cae el Imperio romano de Occidente=476|Los turcos toman Constantinopla=1453|Independencia de Estados Unidos=1776|Empieza la Revolución francesa=1789|Empieza la Primera Guerra Mundial=1914|Revolución rusa=1917|Empieza la Segunda Guerra Mundial=1939|Bomba atómica sobre Hiroshima=1945|El hombre pisa la Luna=1969|Cae el Muro de Berlín=1989|Atentado de las Torres Gemelas=2001', ['h', 'a']).map((x) => ({ h: x.h, a: Number(x.a), z: 'Mundo' }))],
      },
      calculos: { grupo: "ordena(filtra(hechos, que == 'Todo' o z == que), a)", esta: 'primera ? grupo[3] : hechos[buscado]', opciones: 'primera ? [grupo[1].a, grupo[2].a, grupo[3].a, grupo[4].a] : opciones_s' },
      acciones: {
        responder: contestar('esta.a', { h: 'esta.h', a: 'esta.a' }),
        siguiente: [
          { pon: 'buscado', valor: "elige(filtra(rango(0, cuenta(hechos) - 1), (que == 'Todo' o hechos[fila].z == que) y hechos[fila].h != esta.h))" }, { pon: 'primera', valor: 'falso' },
          { pon: 'opciones_s', valor: 'ordena(une(esta.a, primeros(baraja(primeros(ordena(filtra(hechos, a != esta.a), abs(a - esta.a)), 6)).a, 3)), fila)' }, { pon: 'respondida', valor: 'falso' },
        ],
        empezar: [{ pon: 'hechas', valor: '0' }, { pon: 'aciertos', valor: '0' }, { vacia: 'falladas' }, { haz: 'siguiente' }],
      },
      cuerpo: { forma: 'texto', texto: "{respondida ? sustituye(num(esta.a), '.', '') : '¿?'}" },
      pantalla: [
        { tipo: 'pestanas', pestanas: [
          { titulo: 'Preguntas', piezas: [
            { tipo: 'texto', estilo: 'grande', texto: '{esta.h}', tono: 'luz' }, { ...respuestas('opciones', 'esta.a'), texto: "{sustituye(num(fila), '.', '')}" },
            { tipo: 'boton', texto: 'Siguiente', haz: 'siguiente', estilo: 'principal', activo: 'respondida' },
            { tipo: 'progreso', valor: 'aciertos', max: 'max(1, hechas)', etiqueta: '{aciertos} de {hechas} bien', tono: 'verde', si: 'hechas > 0' },
          ] },
          { titulo: 'En orden', piezas: [{ tipo: 'lista', de: 'grupo', texto: '{h}', derecha: "{sustituye(num(a), '.', '')}", tono: "alguna(falladas, a == fuera.a) ? 'coral' : 'normal'", quitar: false }] },
        ] },
        { tipo: 'opciones', dato: 'que', opciones: ['España', 'Mundo', 'Todo'], al_cambiar: 'empezar' },
      ],
      como_se_usa: 'Toca el año en que pasó. En la otra pestaña los tienes en orden.',
    },
    pruebas: [
      { lee: ['Toma de Granada y viaje de Colón', '1212 1469 1492 1522', 'Constitución de Cádiz, «la Pepa» · 1812'], pasos: [{ toca: '1492' }, { lee: ['(cuerpo: texto 1492)', '1 de 1 bien'] }, { pulsa: 'Siguiente' }, { lee: ['¿?', '1 de 1 bien'] }] },
      { con: { que: 'Mundo' }, lee: ['Empieza la Revolución francesa', '1453 1776 1789 1914'], pasos: [{ toca: '1914' }, { lee: ['0 de 1 bien'] }] },
    ],
  },
];
