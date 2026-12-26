# El ente

Web app para el navegador del móvil: una inteligencia artificial con cuerpo de partículas de código,
con la que hablas por voz o por texto. Responde con Claude (Anthropic), habla con voz de OpenAI, se
transforma en lo que cuenta y **recuerda a cada persona por separado**.

## Arranque en 3 pasos

Necesitas [Node.js](https://nodejs.org) 20 o superior y Docker abierto (para la base de datos).

1. **Instala las dependencias**: `npm install`
2. **Configura las claves**: copia `.env.example` a `.env` y rellena `ANTHROPIC_API_KEY`,
   `OPENAI_API_KEY` y `APP_PIN` (el PIN que se pide **solo una vez**, para crear la primera cuenta).
3. **Arráncalo y ábrelo en el móvil**: `npm run movil`. Compila, arranca y abre un túnel HTTPS. Imprime
   una dirección `https://….trycloudflare.com` y un código QR. `Ctrl+C` lo para todo.

> Si el puerto 3000 está ocupado usa el siguiente libre. La dirección cambia en cada arranque.

### Solo en el ordenador

```bash
npm run build
npm run bd         # arranca la base de datos
DATABASE_URL=postgres://… npm start
```

## Cuentas (hito 24)

- **La primera cuenta** se crea con el `APP_PIN`: es la que administra. Después el PIN ya no abre nada.
- **Invitar**: Ajustes → «Tu cuenta» → «Personas» → nombre → «Crear su enlace». El enlace vale una vez y
  siete días; quien lo abre elige su usuario y su clave.
- Ahí mismo se quita el acceso, se da una clave nueva o se borra a alguien. Se ve cuánto usa cada persona, no lo que habla.
- **Clave olvidada** (también la de administrar): `npm run clave -- usuario https://ente.kijutech.com`
  da un enlace para poner otra. En Docker: `npm run docker -- exec ente node scripts/clave.mjs usuario https://…`.
- Cada persona puede descargar lo suyo y borrar su cuenta en «Tu cuenta».
- Las listas, favoritos, recordatorios y precios vigilados van con la cuenta, no con el móvil.

## Memoria (hito 24)

- Tiene niveles, de lo general a lo concreto: un **retrato** corto, que lleva siempre presente; los
  **temas** (Trabajo, Familia, un proyecto…); los **recuerdos**, de un dato cada uno; y la **conversación**
  de la que salieron. Baja de nivel solo cuando hace falta.
- Aprende solo, unos minutos después de hablar. «Recuerda que…» lo guarda al momento.
- Si algo cambia, lo de antes queda como pasado: sabe lo que vale ahora y lo que valía.
- **Verla**: «¿qué recuerdas de mí?» o Ajustes → «Lo que recuerdo de ti». Cada tema es un cuerpo alrededor
  del ente; al tocarlo salen sus recuerdos, de dónde sale cada uno, «Corregir» y «Olvidar».
- «Olvida lo de…» borra el recuerdo y la frase de la que salió. Se puede apagar en Ajustes.
- `npm run medir-memoria` le hace 40 preguntas a una persona inventada (último resultado: `docs/memoria/medicion.md`).

## Qué sabe hacer

Un ser hecho de miles de glifos de código sobre fondo negro, con dos ojos que conserva siempre.

- **Está vivo**: respira, el contorno ondula, los glifos cambian, parpadea y mira a su alrededor.
  Si le tocas, los glifos se apartan del dedo y sale una onda; te mira.
- **Giroscopio**: si inclinas el móvil, el ente gira en 3D (tiene volumen: los glifos de delante
  se mueven más que los de atrás, los ojos se van hacia ese lado y el polvo del fondo se mueve al
  revés). Si te quedas quieto en otra postura, vuelve poco a poco al centro. En iPhone pide permiso
  para el "movimiento y orientación" al pulsar **Entrar**: acéptalo.
- **Asiente mientras le hablas** (lo hace él solo, sin esperar a la IA) y una vez más al terminar,
  como diciendo "te he oído".
- **Sacude el móvil**: los glifos salen volando, se marea (los ojos dan vueltas) y se recompone.
- **Que me mire** (en «Escribir»): enciende la cámara frontal y te sigue
  con la mirada. La detección de caras se hace en el propio móvil (MediaPipe): ninguna imagen sale
  del teléfono. La primera vez descarga unos 15 MB. Si nadie está delante un rato, se adormila.
  Se apaga solo al salir de la app. Gasta más batería: úsalo cuando quieras.
- **Ánimo según la hora**: por la mañana algo más vivo; de 20 a 23 h más calmado y cálido; de
  noche (23 a 7 h) lento, tenue, azulado y con los ojos entornados (y gasta menos).
- **Enséñale algo** (la cámara, en «Escribir») o di "¿qué es esto?", "¿qué pone aquí?", "léeme
  esto": hace una foto (cámara trasera; ⟲ cambia), la ves 1 s antes de que salga (✕ cancela) y
  Claude la mira: te contesta y se transforma en lo que ve; una lista en papel la pasa a la lista
  del panel; un texto en otro idioma, lo traduce. Si «Que me mire» está encendido usa esa cámara. Solo sale
  del móvil la foto que tú enseñas.
- **Dibuja**: "explícamelo con un dibujo", "dibújame un cohete", "compárame estos precios con un
  gráfico": Claude hace un dibujo de líneas (SVG saneado en el servidor) y el ente lo forma.
  Para contar algo paso a paso (un cuento, una receta), va cambiando de forma entre frases.
- **Tócalo**: doble toque y salta; acarícialo con el dedo y ronronea con ojos felices; pellizca
  para inflarlo o encogerlo; mantén pulsado y se concentra; arrastra y los glifos te siguen.
  Si muestra objetos, tócalos para quitarlos uno a uno. En la lista, toca un punto para tacharlo
  (al tachar todos, lo celebra).
- **Gestos con la mano** (con «Que me mire» encendido; descarga ~8 MB más la primera vez): 👍 se alegra (y
  si te acababa de preguntar algo, es tu "sí"), 👎 "no", ✋ le calla, ✌️ empieza un foco de 25
  minutos, saludar moviendo la mano le hace saludarte, 🤟 un corazón.
- **Sonidos y vibración**: sonidos suaves generados al momento (transformarse, tocar, ronronear,
  celebrar); vibra en Android (Safari en iPhone no permite vibrar). El botón 🔊 los silencia
  junto con la voz.
- **Baila**: "baila", "pon música y baila": escucha por el micrófono y rebota con los graves; si
  no oye música, baila a su ritmo. Un aplauso le sobresalta; mucho ruido, se "tapa los oídos".
- **Vida propia**: si nadie le habla ni le toca en 25 s, de vez en cuando bosteza (más de noche),
  mira alrededor, da una vuelta o juega a ser algo pequeño. Con «Que me mire»: si te vas, se adormila; si
  vuelves, te saluda.
- **Juegos**: "¿jugamos a piedra, papel o tijera?" (cuenta 1-2-3 y lee tu mano con la cámara),
  "juguemos a adivinar el emoji" (se forma poco a poco y tú adivinas), adivinanzas y trivia con
  marcador.
- **Contexto**: con cada mensaje la app le dice la hora, si estás delante (sí/no, solo con «Que me mire»),
  el temporizador, la forma actual y los minutos de sesión. Así puede decir "te quedan 12 minutos".
- **Ritual de foco**: en focos de 15 min o más te hace una sola pregunta ("¿qué harás si te
  atascas?") y la apunta bajo el reloj; al terminar, una sola pregunta ("¿terminado, a medias o
  atascado?"). Si dices "empieza ya", no pregunta.
- **Pantalla encendida y modo mesa**: con un foco en marcha (o el modo conversación) la pantalla
  no se apaga (Wake Lock); si no lo tocas en 45 s pasa a modo mesa: 15 fps, más tenue y con una
  deriva lenta para no marcar la pantalla.
- **Estados**: escuchando (se abre y ondula con tu voz), pensando (se encoge y gira por dentro,
  mira arriba), hablando (late con el volumen de su voz, sin boca), trabajando (anillos que giran).
- **Se transforma** (anticipa: se encoge, estalla y se recompone en ~1 s):
  - Las formas salen **con sus colores**, hechos de luz. "Un corazón azul" manda sobre el suyo.
  - "Enséñame el sistema solar", "una galaxia con un sol y planetas distintos", "la Tierra con la Luna": escenas en
    3D que giran, con el ente en el centro.
  - "Transfórmate en un perro / un cohete / una casa…": toma la forma de un emoji.
  - Cifras y palabras cortas en grande ("¿cuánto es 6 por 7?").
  - Copias de un emoji para contar ("enséñame cinco estrellas").
  - **Lista**: "Tengo que llamar a Ana, enviar la factura y preparar la propuesta, organízamelo".
    Se hace pequeño arriba y la lista aparece en texto real, descifrándose.
  - **Reloj de foco**: "Pon 25 minutos para la propuesta". Se convierte en un anillo que se va
    apagando con el tiempo. Si cambia de forma, el reloj sigue arriba en pequeño. Al terminar
    suena un aviso y el ente te pregunta cómo ha ido.
  - **Investiga**: se ve la búsqueda real y los títulos de las fuentes que ha encontrado.
  - "Vuelve a tu forma", "ponte morado" (colores: menta, verde, cian, azul, morado, rosa, rojo,
    naranja, amarillo, blanco), y expresiones de los ojos.
- Panel de pruebas sin gastar API: **`/debug`** (formas, estados, ojos, colores, saltar,
  bostezo, vuelta, jugar, bailar, aplauso, adivinar, piedra-papel-tijera y gestos simulados).
- Ahorro: en reposo dibuja a 30 fps y se para con la pestaña oculta. Respeta "reducir movimiento".

### Se convierte en la herramienta que necesites (hito 28)
Pídesela hablando: «hazme un marcador de pádel», «reparte los gastos del viaje, vamos Ana, Luis y Marta», «una balanza para decidir si
cambio de coche», «un temporizador para el pan: amasar 10, reposar 60 y hornear 40». El ente toma esa forma y funciona.
- **Se maneja tocando o hablando**: «punto para Ana», «apunta 30 de gasolina», «¿quién va ganando?», «deshaz eso».
- **Se cambia hablando**: «ponle también una fecha». Lo apuntado se conserva.
- **Se guarda sola** en «Herramientas»: «saca lo del viaje». Caben 60; las que fijes no se borran.
- **No puede** usar internet ni datos en directo dentro de una herramienta, y los juegos con muchas reglas a veces no salen bien.
- **Hay 418 ya hechas** (hito 29), en 17 categorías: si una sirve, sale en 2 a 10 segundos con tus datos puestos, y con el dedo, desde
  «Herramientas», al momento y sin gastar. Si casi sirve, se abre ya y lo que falta se añade encima.
- **Si hay que fabricarla**, suele tardar entre 10 y 20 segundos, a veces más; abrirla otro día es inmediato.
- **Aprende de lo que se usa**: ofrece antes las que gustan, y si retocas una, la próxima vez te ofrece la tuya (`npm run uso`).
- **Avisos de cada día** a la misma hora, que se pueden quitar.

### Compartir, planes y tableros (hito 30)
- **Compartir en directo**: el botón de compartir de una herramienta, o «comparte esto», da un enlace. Quien lo abre con su cuenta ve lo mismo
  y puede cambiarlo a la vez. De ti solo ve esa herramienta y tu nombre. Se puede quitar a alguien, anular los enlaces o salirse.
- **Planes**: «nos vamos a Roma del 3 al 6 de marzo con 600 euros, Ana, Luis y yo» monta todas las herramientas que hacen falta, con los datos
  puestos y conectadas: lo que cambias en una cambia en las demás. 28 tipos (viaje, boda, mudanza, campaña, bebé, examen…).
- **Tableros**: ajedrez, damas españolas, parchís y oca, con sus reglas, contra el ente o entre personas, también cada una en su móvil.
- **Trivial y rosco**: 2.034 preguntas y 23 roscos, con «Más preguntas» cuando se acaban.
- Cómo está hecho: `docs/inventos/juntos.md`. Preguntas: `node scripts/inventos/bancos.mjs`. Planes: `node scripts/inventos/planes.mjs`.

### Ayudantes, representaciones y «vamos a pensar» (hitos 17–19)
- **Ayudantes**: "prepárame un fin de semana en Oporto con tus ayudantes". El ente saca de 2 a 4 entes
  que trabajan a la vez, se preguntan y se corrigen. Los mensajes viajan de uno a otro y se leen abajo;
  toca un ayudante para ver su resultado y sus fuentes, o «Leer la charla» para verlo todo. Al final,
  el ente da su conclusión. Si uno falla, se ve y se dice.
- **Representar**: "represéntame cómo una vacuna enseña al cuerpo". Salen personajes con figura y voz propia.
- **«Vamos a pensar»**: sueltas lo que tengas en la cabeza y cada tema es una masa, mayor cuanto más
  pesa, en coral si urge y unida a lo que se relaciona. Sobrevive a cerrar la app; «Recoger» lo borra.
- **Dos botones**: el micrófono y «Escribir», que abre teclado, cámara, conversación, voz y ajustes. Si
  pone "Micrófono cerrado", no te está oyendo.
- El cuerpo es 3D (WebGL). `/?sin3d` fuerza el cuerpo antiguo.

### Como producto (hito 13)

- **Primera vez**: tarjeta de bienvenida con 6 ideas que se tocan para probarlas (transformarse,
  foco, lista, dibujo, juego, noticias). No vuelve a salir; está en Ajustes → «Ideas para empezar».
- **Ajustes** (en «Escribir»): voz, sonidos, uso de hoy (barra), borrar la conversación, privacidad y cerrar sesión.
- **Instalable**: icono y manifest propios del ente; abre sin conexión (service worker en la raíz).
  Sin red, aparece «sin conexión».
- **No se pierde nada al recargar**: el foco en marcha y la lista (con sus tachados) vuelven; si
  el foco terminó con la app cerrada, el ente te pregunta cómo fue.
- **Si la sesión caduca** vuelve a pedir la clave y repite lo que estabas haciendo.
- **Privacidad**: `/privacidad`. La foto de la cámara frontal solo se envía con un toque; el modo
  conversación se apaga al salir de la app o tras 3 minutos sin oírte.
- **Coste controlado**: presupuesto diario por sesión y total, límite por minuto, tope de
  búsquedas por mensaje. Panel del dueño (sin contenido de nadie):
  `curl -H "x-admin-token: TU_TOKEN" https://…/api/admin/uso`.
- **Salud**: `GET /api/health` (para un monitor externo).

Detalle y lo que falta para cobrar: `docs/investigacion/10-auditoria-producto.md`.

### Cuaderno de uso (hito 20)

- La primera vez, el ente pregunta a cada persona si le ayuda a mejorar. Con un sí se apunta aparte lo
  que se dice, lo que contesta, las funciones y los tiempos. Con un no, solo datos técnicos sin texto
  ni persona. Nunca se guardan la voz, las fotos ni las claves.
- Está en la base de datos (tabla `sucesos`), 90 días como mucho.
- `npm run uso` enseña el resumen de los últimos 7 días; `npm run uso -- 30`, el de 30.
- En Ajustes se cambia el permiso y se borra lo apuntado.

### Base de datos y contenedores (hito 21)

- PostgreSQL guarda todo lo que sobrevive a un reinicio. Es obligatorio: sin él el ente no arranca.
- El servidor trabaja con un rol sin privilegios (`ente_app`) y la propia base impide leer datos de otra persona.
- **En este PC**: `npm run movil` arranca la base sola (hace falta Docker abierto; `npm run bd` la arranca a mano).
  Las pruebas también la necesitan.
- **Como en el NAS, pero en este PC**: `npm run docker` lo monta entero en http://localhost:3050 y lo deja en
  marcha. `npm run docker -- stop` lo para; con un `APP_PIN` de 8 caracteres o más
  enciende también el túnel de `ente.kijutech.com`; después de cambiar el código, `npm run docker` lo actualiza.
- **En el NAS o un servidor**: `docker build -t ente:local .` y `despliegue/compose.yaml` con las variables de
  `despliegue/ejemplo.env`. Incluye el ente, la base, una copia diaria (se guardan 14) y el túnel de
  Cloudflare. No abre ningún puerto.
- **Recuperar una copia**: `pg_restore -h bd -U ente -d ente --clean --if-exists /copias/ente-AAAA-MM-DD.dump`
  desde el contenedor `copias`, con el ente parado.

### El becario (hito 14)

- **"Búscame una caja de PC con cristal y madera"**: busca, abre las fichas de producto en el
  servidor y enseña una **galería** con foto, nombre, precio, disponibilidad y tienda (los datos de la
  página en ese momento). Toca una tarjeta para ver todas sus fotos; "Ver en la tienda" abre la página.
- Seguimiento: "enséñame más fotos de la segunda", "¿cuál es la más barata?", "quita las agotadas".
  También abre los enlaces de producto que le pegues.
- Avisa si un precio parece de tienda fraudulenta o si la ficha no es exactamente lo pedido.
- Las tiendas que bloquean a robots (Amazon, PcComponentes, Decathlon…) se esquivan; no se saltan.
- Banco de encargos para medir mejoras: `node scripts/becario.mjs` (método y resultados en
  `docs/becario/`).
- En `/debug`: **🛒 galería**, **🛒 ficha 3**, **📊 comparar** y **📝 email**, sin gastar API.

### El becario, segunda parte (hito 15)

- **"Compárame las dos"**: tabla en pantalla con precio y características, y "mi elección".
- **Favoritos**: "guárdame esta" o «Guardar» en cada producto; "¿qué tenía guardado?". Van con tu cuenta.
- **"Avísame si baja de 140 €"**: vigila el precio; se comprueba al abrir la app y cada media hora con
  la app abierta, y el ente te lo dice. Con la app cerrada, ver los avisos más abajo.
- **"Léete este artículo: <enlace>"**: lo abre, lo lee y te lo resume.
- **"Redáctame un email…"**: el texto completo en pantalla con **Copiar** y **Compartir**.
- **Foto + "¿dónde compro esto?"**: reconoce el producto, lo busca y enseña las fichas.

### Recordatorios y avisos con la app cerrada (hito 16)

- **"Recuérdame mañana a las nueve llamar al gestor"**, **"recuérdame dentro de 20 minutos…"**, "¿qué
  tengo pendiente?", "quita ese recordatorio". Con la app abierta suena y el ente te lo dice.
- **Con la app cerrada** (Web Push): actívalo con la 🔔 que aparece al poner un recordatorio o vigilar
  un precio, o en Ajustes → «Avisos con la app cerrada». Llega una notificación; al abrir la app, el ente
  te cuenta lo que pasó. Los precios vigilados también se miran con la app cerrada (cada hora).
- **En iPhone** (iOS 16.4 o más) solo funciona con la app **añadida a la pantalla de inicio** y
  abierta desde el icono.
- Las claves VAPID se generan solas la primera vez (en `data/`). Para iPhone, pon
  `VAPID_SUBJECT=mailto:tu@correo` en `.env`.

## Qué funciona (verificado)

Con los tests automáticos (`npm test`): Playwright con pantalla de móvil (390×844), capturas revisadas
a ojo y **llamadas reales** a Claude y OpenAI.

- **Aislamiento**: con la sesión de una persona no se lee, cambia ni borra nada de otra en ninguna ruta; y
  la base de datos lo impide aunque el código se equivoque.
- **Cuentas**: primera cuenta, invitaciones de un solo uso, clave nueva, quitar acceso, borrar cuenta y
  freno a los intentos de adivinar claves. La mudanza desde la versión anterior conserva lo guardado.
- **Memoria**: aprende, distingue pasado y presente, olvida sin dejar rastro, y se ve y se corrige en pantalla.
- **Conversación**: chat en streaming con herramientas, formas, listas, foco, búsqueda, productos, documentos,
  recordatorios, ayudantes, representaciones y mapa.
- **Voz**: `/api/tts` devuelve audio real y en orden; `/api/stt` lo transcribe, también en el formato de
  iOS; el circuito completo funciona con un micrófono simulado.

## Qué NO se ha podido verificar (y cómo probarlo tú)

No tengo un teléfono físico, así que esto queda pendiente. Para cada punto, ejecuta
`npm run movil` y abre la URL en el móvil.

1. **Cuentas y memoria en el iPhone**: abre el enlace, crea tu cuenta y mira si el llavero ofrece guardar la
   clave. Cuéntale algo tuyo, espera cinco minutos y pregunta "¿qué recuerdas de mí?". Toca un tema,
   corrige un recuerdo y borra otro. Entra con la misma cuenta en otro móvil: debe saberlo todo.
   **Herramientas en el iPhone (hito 28)**: di «hazme un marcador de pádel», suma puntos con el dedo y hablando, di «deshaz eso»,
   ciérrala y di «saca el marcador». Escribe en un campo y mira si el teclado tapa algo. Pon un cronómetro, bloquea el móvil y
   comprueba que al volver ha seguido contando.
2. **Micrófono y altavoz reales** (iPhone con Safari y Android con Chrome): pulsa **Empezar**, mantén
   pulsado el micrófono, di "Hola, transfórmate en un gato" y suelta. Debe verse lo que has dicho, contestar
   con voz y transformarse. Si falla el permiso en iPhone: Ajustes → Safari → Micrófono.
3. **Audio tras recargar en iOS**: recarga, toca **Empezar** y comprueba que sigue sonando.
4. **Conversación manos libres en el iPhone**: en «Escribir» pulsa «Conversación» y habla sin tocar nada: debe
   contestar a volumen normal y volver a escucharte sin pedir permiso otra vez.
5. **Vida del ente en el iPhone**: sacude el móvil (¿se desordena?, si no, prueba más fuerte);
   en «Escribir» pulsa «Que me mire», acepta la cámara y muévete: los ojos deberían seguir tu cara; habla con el
   micrófono y mira si asiente. No lo he podido probar con una cara real ni con un iPhone.
6. **El ente en el iPhone** (`/`): que al pulsar Entrar pida permiso de movimiento y que al
   inclinar el móvil gire (si lo rechazaste: cierra la pestaña de Safari y vuelve a abrirla); que vaya fluido (debería ir a 30–60 fps), cuánta batería
   gasta en 15–30 minutos, y cómo se ven los emojis (en iPhone se dibujan con los de Apple, que
   no he podido ver). Prueba: "transfórmate en un gato", "pon un temporizador de 1 minuto" (y
   espera el aviso con el móvil desbloqueado), "organízame la mañana…".
7. **Hito 12 en el iPhone**: «Escribir» → «Enséñale algo» → enseña una taza y dispara (¿responde y se transforma?);
   en «Escribir» pulsa «Que me mire» y espera a que cargue (~8 MB): haz ✌️ (¿empieza el foco?), 👍, saluda moviendo la
   mano; "¿jugamos a piedra, papel o tijera?" y saca la mano a la de tres; doble toque y acarícialo
   (¿se oye?); "baila" con música puesta; pon un foco y deja el móvil 1 minuto sin tocar: la
   pantalla no debería apagarse (Safari 18.4 o más) y debería atenuarse. Ninguno de los gestos de
   mano lo he podido probar con una mano real (la cámara de pruebas de Chrome no tiene manos).
8. **Hito 13 en el iPhone**: borra los datos del sitio (o abre en privado) y entra en `/`:
   debe salir la bienvenida; toca «Transfórmate en un dragón». Pon un foco de 5 minutos, cambia a
   otra app un rato y vuelve: el reloj debe seguir (si iOS recargó la página, también). Añade a la
   pantalla de inicio desde `/`: el icono debe ser el negro con glifos. Activa el modo avión
   con la app abierta: debe salir «sin conexión»; quítalo y debe desaparecer. Activa
   «Conversación» y vete a otra app: al volver debe estar apagado. Mira `/privacidad`.
9. **Hito 14 (becario) en el iPhone**: en `/` di "búscame unos auriculares con cancelación de
   ruido". Comprueba que las tarjetas se pasan bien con el dedo (sin mover la página), que al tocar una
   se ven sus fotos en grande, que "Ver en la tienda" abre Safari y que al volver sigue la galería.
   Después di "enséñame más fotos de la segunda" y "¿cuál es la más barata?".
10. **Hito 15 en el iPhone**: pide productos y di "compárame las dos primeras" (¿se lee bien la tabla?);
   toca «Guardar» en un producto, cierra la app del todo y vuelve: "¿qué tenía guardado?". Di "redáctame un
   email para…" y prueba **Copiar** y **Compartir** (debería abrir la hoja de compartir de iOS). Pega
   un enlace de una noticia y di "resúmemela". Con «Enséñale algo», enseña un producto con la marca visible y pregunta
   "¿dónde lo compro?". Di "vigílame el precio de la primera" y toca **Notificarme…** (en iPhone solo
   funciona con la app instalada en la pantalla de inicio).
11. **Hito 16 en el iPhone (avisos con la app cerrada)**: añade la app a la pantalla de inicio desde
   `/` y ábrela desde el icono. Di "recuérdame dentro de dos minutos mirar el horno" y toca
   **🔔 Avisarme aunque cierre la app** (acepta el permiso). **Cierra la app del todo** y espera:
   debe llegar la notificación «⏰ Recordatorio». Tócala: la app se abre y el ente te lo dice. Repite
   con la app abierta: no debe salir la notificación encima, solo el ente hablando. (Necesita que el
   servidor siga encendido y el túnel abierto; si la URL del túnel cambia, hay que reinstalar.)
12. **Por datos móviles (4G/5G)** además de por wifi: la URL del túnel debería funcionar igual.

13. **Hitos 17–19 en el iPhone**: abre `/` y mira si el cuerpo se mueve fluido y si el móvil se
   calienta tras unos minutos (si va mal, prueba `/?sin3d` y compara). Di "reparte entre tus
   ayudantes: ¿qué móvil me compro por 400 euros?" y comprueba que lees lo que se dicen sin agobio.
   Di "represéntame un cuento corto" con el volumen puesto: cada personaje debe sonar distinto.
   Toca «Vamos a pensar», suelta tres cosas, cierra la app y ábrela: el mapa debe seguir.

## Tests

```bash
npx playwright install chromium   # solo la primera vez
npm test                          # compila y ejecuta todos los tests; por tandas en paralelo, ver PROGRESS.md
```

- Arrancan su propio servidor y su propia base de datos; no tocan tus datos ni necesitan tu PIN.
- **Hacen llamadas reales** a Claude y OpenAI, con un coste de céntimos por ejecución.
- Las capturas quedan en `tests/screenshots/`.
- Para probar el túnel (con `npm run movil` en marcha en otra terminal):
  `ENTE_URL=https://… ENTE_USUARIO=… ENTE_CLAVE=… npx playwright test tests/tunel.spec.ts`

## Configuración (`.env`)

| Variable | Por defecto | Para qué |
|---|---|---|
| `ANTHROPIC_API_KEY` | — | Claude (obligatoria) |
| `OPENAI_API_KEY` | — | Voz (obligatoria) |
| `APP_PIN` | — | PIN para crear la primera cuenta (obligatoria) |
| `DATABASE_URL` | — | Base de datos (obligatoria; `npm run movil` y Docker la ponen solos) |
| `MEMORIA_PAUSA_MS` | `180000` | Cuánto espera sin que hables para aprender |
| `PORT` | `3000` | Puerto del servidor |
| `CLAUDE_MODEL` | `claude-haiku-5-5` | Modelo de Claude (rápido y reciente) |
| `CLAUDE_EFFORT` | `low` | Esfuerzo de razonamiento: `low`, `medium` o `high` |
| `CLAUDE_WEB_SEARCH` | `web_search_20250305` | Versión de la búsqueda web, u `off` |
| `OPENAI_TTS_MODEL` | `gpt-4o-mini-tts` | Texto a voz |
| `OPENAI_TTS_VOICE` | `ash` | Voz del ente |
| `OPENAI_STT_MODEL` | `gpt-transcribe` | Voz a texto |
| `BUDGET_SESSION_DAILY` | `1` | Dólares estimados por persona y día (0 = sin límite) |
| `BUDGET_GLOBAL_DAILY` | `20` | Dólares estimados al día en total |
| `RATE_CHAT_MIN` / `RATE_TTS_MIN` / `RATE_STT_MIN` | `20` / `90` / `30` | Peticiones por minuto y persona |
| `PRICE_*` | ver `.env.example` | Precios para estimar el coste |
| `ADMIN_TOKEN` | — | Activa `/api/admin/uso` (12 caracteres o más) |
| `TRUST_PROXY` | `loopback` | Proxy de confianza para la IP real |
| `SEARCH_COUNTRY` / `SEARCH_TIMEZONE` / `SEARCH_CITY` | `ES` / `Europe/Madrid` / — | Ubicación para las búsquedas web |
| `RATE_IMG_MIN` | `240` | Fotos de fichas por minuto y persona |
| `IMG_SECRET` | (derivado de las claves) | Firma de las fotos de las fichas |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | (se generan en `data/`) | Claves de Web Push |
| `VAPID_SUBJECT` | `mailto:avisos@example.com` | Contacto para los servicios de push (pon tu correo) |
| `AVISOS_PRECIOS_MIN` | `60` | Cada cuántos minutos se miran los precios con la app cerrada |

> ⚠️ OpenAI ha anunciado que `gpt-4o-mini-tts` **deja de funcionar el 6 de enero de 2027**. Su
> sustituto usa otra API (Realtime). El cambio está aislado en `server/voice.js`.

## Estructura

- `server/`: Express. `index.js` (rutas), `auth.js` (cuentas y sesiones), `db.js` (esquema y aislamiento),
  `memoria.js` (aprender, buscar y olvidar), `chat.js` (Claude en streaming con herramientas), `ente.js`
  (instrucciones y herramientas), `voice.js` (voz), `ayudantes.js`, `fichas.js`, `avisos.js`, `cuaderno.js`.
- `src/ente/`: el cuerpo, las formas, la conversación, los paneles, `cuenta.ts`, `recuerdos.ts` y `cosas.ts`.
- `src/chat/`: el cliente del chat, la cola de frases, la voz y el micrófono. `src/pin.ts`: la entrada.
- `despliegue/`: Docker. `scripts/`: órdenes. `tests/`: pruebas, por hito.
- `DECISIONS.md` recoge las decisiones y `PROGRESS.md` el estado del proyecto.
