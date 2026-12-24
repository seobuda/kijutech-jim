# Mark: personaje animado con cerebro de IA

Web app para el navegador del móvil. **Mark** es un personaje de dibujos animados hecho
íntegramente con código (SVG animado) con el que hablas por voz o por texto. Responde con
Claude (API de Anthropic), habla con voz sintética (OpenAI), mueve la boca al ritmo de su voz y
gesticula según lo que dice: cambia de cara, saluda, cuenta manzanas, muestra carteles y, si
tiene que buscar algo en internet, se va a su escritorio a teclear.

## Arranque en 3 pasos

Necesitas [Node.js](https://nodejs.org) 20 o superior.

1. **Instala las dependencias**
   ```bash
   npm install
   ```
2. **Configura las claves**: copia `.env.example` a `.env` y rellena:
   - `ANTHROPIC_API_KEY`: clave de la API de Anthropic.
   - `OPENAI_API_KEY`: clave de la API de OpenAI (voz).
   - `APP_PIN`: el PIN que se pide al entrar (por ejemplo `1234`).
3. **Arráncalo y ábrelo en el móvil**
   ```bash
   npm run movil
   ```
   Compila, arranca el servidor y abre un túnel HTTPS con cloudflared. Al final imprime una
   dirección `https://….trycloudflare.com` y un **código QR**: escanéalo con la cámara del
   móvil (o escribe la dirección), introduce el PIN y pulsa **Entrar**. `Ctrl+C` lo para todo.

> Si el puerto 3000 está ocupado (en tu PC lo usa WSL), el script usa automáticamente el
> siguiente libre (3001, 3002…).
>
> La dirección del túnel cambia cada vez que ejecutas `npm run movil`. Si `cloudflared` no se
> descargó durante `npm install`, el script lo descarga la primera vez.

### Solo en el ordenador

```bash
npm run build
npm start          # http://localhost:3000
```

El panel de pruebas está en `http://localhost:3000/debug`: tiene un botón para cada expresión,
gesto, escena, estado, objeto y para el cartel.

## Cómo se usa

- **Botón rojo del micrófono**: mantenlo pulsado mientras hablas y suéltalo para enviar. También
  puedes dar un toque para empezar y otro para terminar. Si lo pulsas mientras Mark habla, **le
  interrumpes** y te escucha.
- **💬 Conversación** (arriba a la izquierda): modo manos libres para charlar con fluidez. Lo
  activas una vez y ya no hay que pulsar nada: Mark te escucha, detecta cuándo has terminado de
  hablar (1 segundo de silencio) y responde. Mientras él habla no te escucha (así no se oye a sí
  mismo); al terminar vuelve a escucharte solo. El botón del micrófono se pone verde y late con tu
  voz; tócalo para interrumpir a Mark. Pulsa otra vez **Conversación** para apagarlo.
- **Campo de texto**: escribe y pulsa ➤. Siempre está disponible como alternativa a la voz.
- **🔊 / 🔇** (arriba a la derecha): silencia o activa la voz de Mark. Se recuerda en el móvil.
- Abajo verás el estado (👂 escuchando, 💭 pensando, 💬 hablando, 💻 trabajando), tu último
  mensaje y el subtítulo con lo que dice Mark.
- **Cuando investiga**, Mark se va con humo a su estudio (como un youtuber): teclea mirando el
  monitor, donde se ve lo que busca y los resultados, y se gira a cámara para contártelo. Se queda
  en el estudio mientras sigáis con ese tema; si cambias de tema vuelve con humo a la escena
  principal (y, si nadie dice nada en 90 segundos, también).
- Mientras habla, Mark gesticula con las manos, cabecea, levanta las cejas en las preguntas y
  mira de lado de vez en cuando; mientras piensa, mira hacia arriba y se lleva la mano a la
  barbilla; mientras le hablas, ladea la cabeza y asiente.
- Ideas para probar: "Enséñame tres manzanas y quita una", "¿Qué tiempo hace hoy en Madrid?",
  "Saluda y vete a tu escritorio", "Haz un guiño".
- **Añadir a la pantalla de inicio** (PWA): en iPhone, en Safari, Compartir → "Añadir a pantalla
  de inicio". En Android, en Chrome, menú ⋮ → "Añadir a pantalla de inicio".

## El ente (`/ente`)

Un segundo cuerpo para el mismo cerebro: un ser hecho de miles de glifos de código (ceros, unos y
símbolos) sobre fondo negro, con dos ojos que conserva siempre. Perfil adulto, pensado para
productividad. Se abre en **`/ente`** (por ejemplo `https://….trycloudflare.com/ente`; `npm run
movil` imprime los dos enlaces y el QR va al ente). El PIN, el micrófono, el modo conversación y
el silencio funcionan igual que con Mark; su conversación es independiente.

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
- Panel de pruebas sin gastar API: **`/ente/debug`** (formas, estados, ojos, colores, saltar,
  bostezo, vuelta, jugar, bailar, aplauso, adivinar, piedra-papel-tijera y gestos simulados).
- Ahorro: en reposo dibuja a 30 fps y se para con la pestaña oculta. Respeta "reducir movimiento".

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
- El cuerpo es 3D (WebGL). `/ente?sin3d` fuerza el cuerpo antiguo.

### Como producto (hito 13)

- **Primera vez**: tarjeta de bienvenida con 6 ideas que se tocan para probarlas (transformarse,
  foco, lista, dibujo, juego, noticias). No vuelve a salir; está en Ajustes → «Ideas para empezar».
- **Ajustes** (en «Escribir»): voz, sonidos, uso de hoy (barra), borrar la conversación, privacidad y cerrar sesión.
- **Instalable**: icono y manifest propios del ente; abre sin conexión (service worker en `/ente`).
  Sin red, aparece «sin conexión».
- **No se pierde nada al recargar**: el foco en marcha y la lista (con sus tachados) vuelven; si
  el foco terminó con la app cerrada, el ente te pregunta cómo fue.
- **Si la sesión caduca** vuelve a pedir el PIN y repite lo que estabas haciendo.
- **Privacidad**: `/privacidad`. La foto de la cámara frontal solo se envía con un toque; el modo
  conversación se apaga al salir de la app o tras 3 minutos sin oírte.
- **Coste controlado**: presupuesto diario por sesión y total, límite por minuto, tope de
  búsquedas por mensaje. Panel del dueño (sin contenido de nadie):
  `curl -H "x-admin-token: TU_TOKEN" https://…/api/admin/uso`.
- **Salud**: `GET /api/health` (para un monitor externo).

Detalle y lo que falta para cobrar: `docs/investigacion/10-auditoria-producto.md`.

### Cuaderno de uso (hito 20)

- La primera vez, el ente pregunta en cada móvil si puede guardar lo que se habla. Con un sí se guarda lo
  que se dice, lo que contesta, las funciones y los tiempos. Con un no, solo datos técnicos sin texto
  ni persona. Nunca se guardan la voz, las fotos ni el PIN.
- Está en la base de datos (tabla `sucesos`), 90 días como mucho.
- `npm run uso` enseña el resumen de los últimos 7 días; `npm run uso -- 30`, el de 30.
- En Ajustes se cambia el permiso y se borra lo guardado de ese móvil.

### Base de datos y contenedores (hito 21)

- PostgreSQL guarda lo que sobrevive a un reinicio: sesiones abiertas, gasto del día, recordatorios y
  cuaderno de uso. Las conversaciones siguen solo en memoria, salvo el cuaderno con permiso.
- **En este PC**: `npm run movil` arranca la base sola (hace falta Docker abierto; `npm run bd` la arranca a mano).
  Sin Docker el ente funciona, pero no guarda nada. Las pruebas sí lo necesitan.
- **Como en el NAS, pero en este PC**: `npm run docker` lo monta entero en http://localhost:3050/ente y lo deja en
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
- En `/ente/debug`: **🛒 galería**, **🛒 ficha 3**, **📊 comparar** y **📝 email**, sin gastar API.

### El becario, segunda parte (hito 15)

- **"Compárame las dos"**: tabla en pantalla con precio y características, y "mi elección".
- **Favoritos**: "guárdame esta" o «Guardar» en cada producto; "¿qué tenía guardado?". Se conservan en el móvil.
- **"Avísame si baja de 140 €"**: vigila el precio; se comprueba al abrir la app y cada media hora con
  la app abierta, y el ente te lo dice. (Con la app cerrada todavía no: falta Web Push.)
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

Todo se ha verificado con los tests automáticos (`npm test`), que usan Playwright con pantalla
de móvil (390×844), capturas revisadas a ojo y **llamadas reales** a Claude y OpenAI:

- **Servidor y PIN**: la pantalla de PIN, el rechazo de un PIN incorrecto, la sesión por cookie
  (`HttpOnly`, y `Secure` por HTTPS) y que todas las rutas `/api/*` exigen PIN.
- **Personaje completo** y bien proporcionado. La capa siempre activa funciona: respiración,
  parpadeo aleatorio, movimientos de cabeza y pupilas que siguen el ratón o el dedo.
- **6 expresiones**: neutral, alegre, sorprendido, pensativo, triste y guiño.
- **8 gestos**: saludar, asentir, negar, encogerse de hombros, señalar, celebrar, pensar y
  teclear.
- **2 escenas**, `principal` y `escritorio`, con una transición de humo de 1 s.
- **Objetos** (manzana, pera, estrella, pelota): aparecer, quitar y limpiar, más un **cartel**
  con texto. El panel `/debug` tiene todos los botones.
- **Chat con Claude** en streaming, con las herramientas moviendo al personaje y conversación de
  varios turnos (recuerda lo dicho y lo que hay en pantalla). Sin errores en la consola.
- **Voz de salida**: `/api/tts` devuelve audio real y la voz va frase a frase en orden. La boca
  se abre y se cierra según el volumen (medido en el test). El silencio funciona y se recuerda.
- **Voz de entrada**: el audio de la TTS se transcribe con `/api/stt` con el texto exacto, también
  en el **formato de iOS** (`audio/mp4` con AAC). El circuito completo funciona con un micrófono
  simulado en Chromium: grabar (webm) → transcribir → Claude → objetos en pantalla → voz. Funcionan
  los dos modos del botón (mantener pulsado y toque-toque).
- **Búsqueda web**: "¡Voy a ello!" → humo → escritorio → teclear (estado *trabajando*) → busca →
  vuelve a la escena principal → resumen hablado.
- **`npm run movil`**: crea el túnel HTTPS, imprime la URL y el QR, y por esa URL funcionan el
  PIN, la cookie segura, el chat en streaming, las herramientas y la voz. Lo probé con
  Playwright contra la URL pública, pero desde el ordenador.

- **El ente (`/ente`, hito 9)**, en Chromium con pantalla de móvil y llamadas reales a Claude:
  se dibuja y se mueve solo, cambia a todas sus formas, las expresiones de los ojos se ven, y
  Claude lo maneja: "Transfórmate en un perro" → forma de 🐶; "organízame…" → lista de 3 puntos;
  "temporizador de 25 minutos" → reloj; al acabar un temporizador, el aviso automático hace que
  pregunte cómo ha ido; "¿qué tiempo hace en Madrid?" → anillos de búsqueda, consulta y fuentes.

## Qué NO se ha podido verificar (y cómo probarlo tú)

No tengo un teléfono físico, así que esto queda pendiente. Para cada punto, ejecuta
`npm run movil` y abre la URL en el móvil.

1. **Micrófono real en el teléfono** (iPhone con Safari y Android con Chrome).
   1. Introduce el PIN y pulsa **Entrar**.
   2. Mantén pulsado el botón rojo. La primera vez el navegador pedirá permiso para el
      micrófono: acéptalo.
   3. Di "Hola Mark, enséñame dos peras" y suelta el botón.
   4. Debería aparecer "Tú: Hola Mark, enséñame dos peras" y Mark debería responder y mostrar
      dos peras.
   5. Repite con toque-toque: un toque para empezar, habla y otro toque para terminar.
   - Si el permiso falla en iPhone: Ajustes → Safari → Micrófono → "Preguntar" o "Permitir".
2. **Que se oiga la voz por el altavoz del teléfono** y que la boca vaya a la par.
   - El test solo comprueba el nivel del audio dentro del navegador; nadie lo ha oído.
   - En iPhone, comprueba que el interruptor de silencio lateral no está activado y sube el
     volumen.
   - Pulsar **Entrar** en la pantalla del PIN es lo que desbloquea el audio en iOS.
   - Escribe "Preséntate" y comprueba que suena y que la boca se mueve con la voz.
3. **Desbloqueo del audio en iOS tras recargar.** Recarga la página: ahora debe salir
   **Empezar** en lugar del PIN. Púlsalo y comprueba que Mark sigue sonando.
4. **Calidad de la voz en español** (voz `ash` de OpenAI). Si no te convence, cambia
   `OPENAI_TTS_VOICE` en `.env` (por ejemplo `coral`, `sage`, `verse`, `marin` o `cedar`) y
   reinicia.
5. **Toque y mirada.** Toca la pantalla en distintos sitios: las pupilas de Mark deberían seguir
   tu dedo.
6. **Instalar como app (PWA).** Añádela a la pantalla de inicio (ver arriba) y ábrela desde el
   icono. Debería verse a pantalla completa con el icono de Mark.
7. **Fluidez en el móvil.** Comprueba que las animaciones y el humo van fluidos en tu teléfono.
8. **Modo conversación en el iPhone**: pulsa **💬 Conversación**, acepta el micrófono y di
   "Hola Mark, ¿qué tal estás?". Comprueba que responde sin pulsar nada, que **se le oye por el
   altavoz con volumen normal** (iOS baja el volumen si el micrófono está abierto; por eso Mark lo
   suelta mientras habla) y que después vuelve a escucharte solo, **sin volver a pedir permiso**.
   Si Safari pide permiso cada vez, dímelo.
9. **Vida del ente en el iPhone**: sacude el móvil (¿se desordena?, si no, prueba más fuerte);
   en «Escribir» pulsa «Que me mire», acepta la cámara y muévete: los ojos deberían seguir tu cara; habla con el
   micrófono y mira si asiente. No lo he podido probar con una cara real ni con un iPhone.
10. **El ente en el iPhone** (`/ente`): que al pulsar Entrar pida permiso de movimiento y que al
   inclinar el móvil gire (si lo rechazaste: cierra la pestaña de Safari y vuelve a abrirla); que vaya fluido (debería ir a 30–60 fps), cuánta batería
   gasta en 15–30 minutos, y cómo se ven los emojis (en iPhone se dibujan con los de Apple, que
   no he podido ver). Prueba: "transfórmate en un gato", "pon un temporizador de 1 minuto" (y
   espera el aviso con el móvil desbloqueado), "organízame la mañana…".
11. **Hito 12 en el iPhone**: «Escribir» → «Enséñale algo» → enseña una taza y dispara (¿responde y se transforma?);
   en «Escribir» pulsa «Que me mire» y espera a que cargue (~8 MB): haz ✌️ (¿empieza el foco?), 👍, saluda moviendo la
   mano; "¿jugamos a piedra, papel o tijera?" y saca la mano a la de tres; doble toque y acarícialo
   (¿se oye?); "baila" con música puesta; pon un foco y deja el móvil 1 minuto sin tocar: la
   pantalla no debería apagarse (Safari 18.4 o más) y debería atenuarse. Ninguno de los gestos de
   mano lo he podido probar con una mano real (la cámara de pruebas de Chrome no tiene manos).
12. **Hito 13 en el iPhone**: borra los datos del sitio (o abre en privado) y entra en `/ente`:
   debe salir la bienvenida; toca «Transfórmate en un dragón». Pon un foco de 5 minutos, cambia a
   otra app un rato y vuelve: el reloj debe seguir (si iOS recargó la página, también). Añade a la
   pantalla de inicio desde `/ente`: el icono debe ser el negro con glifos. Activa el modo avión
   con la app abierta: debe salir «sin conexión»; quítalo y debe desaparecer. Activa
   «Conversación» y vete a otra app: al volver debe estar apagado. Mira `/privacidad`.
13. **Hito 14 (becario) en el iPhone**: en `/ente` di "búscame unos auriculares con cancelación de
   ruido". Comprueba que las tarjetas se pasan bien con el dedo (sin mover la página), que al tocar una
   se ven sus fotos en grande, que "Ver en la tienda" abre Safari y que al volver sigue la galería.
   Después di "enséñame más fotos de la segunda" y "¿cuál es la más barata?".
14. **Hito 15 en el iPhone**: pide productos y di "compárame las dos primeras" (¿se lee bien la tabla?);
   toca «Guardar» en un producto, cierra la app del todo y vuelve: "¿qué tenía guardado?". Di "redáctame un
   email para…" y prueba **Copiar** y **Compartir** (debería abrir la hoja de compartir de iOS). Pega
   un enlace de una noticia y di "resúmemela". Con «Enséñale algo», enseña un producto con la marca visible y pregunta
   "¿dónde lo compro?". Di "vigílame el precio de la primera" y toca **Notificarme…** (en iPhone solo
   funciona con la app instalada en la pantalla de inicio).
15. **Hito 16 en el iPhone (avisos con la app cerrada)**: añade la app a la pantalla de inicio desde
   `/ente` y ábrela desde el icono. Di "recuérdame dentro de dos minutos mirar el horno" y toca
   **🔔 Avisarme aunque cierre la app** (acepta el permiso). **Cierra la app del todo** y espera:
   debe llegar la notificación «⏰ Recordatorio». Tócala: la app se abre y el ente te lo dice. Repite
   con la app abierta: no debe salir la notificación encima, solo el ente hablando. (Necesita que el
   servidor siga encendido y el túnel abierto; si la URL del túnel cambia, hay que reinstalar.)
16. **Por datos móviles (4G/5G)** además de por wifi: la URL del túnel debería funcionar igual.

16. **Hitos 17–19 en el iPhone**: abre `/ente` y mira si el cuerpo se mueve fluido y si el móvil se
   calienta tras unos minutos (si va mal, prueba `/ente?sin3d` y compara). Di "reparte entre tus
   ayudantes: ¿qué móvil me compro por 400 euros?" y comprueba que lees lo que se dicen sin agobio.
   Di "represéntame un cuento corto" con el volumen puesto: cada personaje debe sonar distinto.
   Toca «Vamos a pensar», suelta tres cosas, cierra la app y ábrela: el mapa debe seguir.

## Tests

```bash
npx playwright install chromium   # solo la primera vez
npm test                          # compila y ejecuta todos los tests (~2-3 min)
```

- Los tests arrancan su propio servidor en el puerto 3100 con el PIN de prueba `4321`; no
  necesitan que conozcas el PIN real.
- **Hacen llamadas reales** a Claude y OpenAI, con un coste de céntimos por ejecución.
- Las capturas quedan en `tests/screenshots/`.
- Para probar el túnel (con `npm run movil` en marcha en otra terminal):
  `MARK_URL=https://….trycloudflare.com MARK_PIN=tu-pin npx playwright test tests/tunel.spec.ts`

## Configuración (`.env`)

| Variable | Por defecto | Para qué |
|---|---|---|
| `ANTHROPIC_API_KEY` | — | Claude (obligatoria) |
| `OPENAI_API_KEY` | — | Voz (obligatoria) |
| `APP_PIN` | — | PIN de acceso (obligatoria) |
| `PORT` | `3000` | Puerto del servidor |
| `CLAUDE_MODEL` | `claude-haiku-5-5` | Modelo de Claude (rápido y reciente) |
| `CLAUDE_EFFORT` | `low` | Esfuerzo de razonamiento: `low`, `medium` o `high` |
| `CLAUDE_WEB_SEARCH` | `web_search_20250305` | Versión de la búsqueda web, u `off` |
| `OPENAI_TTS_MODEL` | `gpt-4o-mini-tts` | Texto a voz |
| `OPENAI_TTS_VOICE` | `ash` | Voz de Mark |
| `OPENAI_STT_MODEL` | `gpt-transcribe` | Voz a texto |
| `OPENAI_TTS_VOICE_ENTE` | (la de Mark) | Voz del ente (con tono adulto y sereno) |
| `BUDGET_SESSION_DAILY` | `1` | Dólares estimados por sesión y día (0 = sin límite) |
| `BUDGET_GLOBAL_DAILY` | `20` | Dólares estimados al día en total |
| `RATE_CHAT_MIN` / `RATE_TTS_MIN` / `RATE_STT_MIN` | `20` / `90` / `30` | Peticiones por minuto y sesión |
| `PRICE_*` | ver `.env.example` | Precios para estimar el coste |
| `ADMIN_TOKEN` | — | Activa `/api/admin/uso` (12 caracteres o más) |
| `TRUST_PROXY` | `loopback` | Proxy de confianza para la IP real |
| `SEARCH_COUNTRY` / `SEARCH_TIMEZONE` / `SEARCH_CITY` | `ES` / `Europe/Madrid` / — | Ubicación para las búsquedas web |
| `RATE_IMG_MIN` | `240` | Fotos de fichas por minuto y sesión |
| `IMG_SECRET` | (derivado de las claves) | Firma de las fotos de las fichas |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | (se generan en `data/`) | Claves de Web Push |
| `VAPID_SUBJECT` | `mailto:avisos@example.com` | Contacto para los servicios de push (pon tu correo) |
| `AVISOS_PRECIOS_MIN` | `60` | Cada cuántos minutos se miran los precios con la app cerrada |

> ⚠️ OpenAI ha anunciado que `gpt-4o-mini-tts` **deja de funcionar el 6 de enero de 2027**. Su
> sustituto usa otra API (Realtime). El cambio está aislado en `server/voice.js`.

## Estructura

- `server/`: Express. `index.js` (rutas), `auth.js` (PIN y sesiones), `chat.js` (Claude en
  streaming con bucle de herramientas), `tools.js` (herramientas y estado de la escena),
  `voice.js` (TTS y STT con OpenAI).
- `src/character/`: el esqueleto SVG de Mark, la pose, el animador, las expresiones y los gestos.
- `src/scene/`: las escenas, el humo, los objetos y el cartel.
- `src/chat/`: el cliente SSE, la línea de tiempo de frases y acciones, la voz con lip-sync y el
  micrófono.
- `src/controller.ts`: la API única para mover a Mark, la que usan las herramientas y el panel
  `/debug`. El estado se expone en `window.__mark` para los tests.
- `shared/catalogo.json`: las expresiones, gestos, escenas y objetos válidos.
- El ente: `ente.html`, `src/ente/` (`entity.ts` el cuerpo de partículas y los ojos, `shapes.ts`
  las formas, `talk.ts` la conversación, `panel.ts` listas y fuentes, `timer.ts` el reloj de foco),
  `server/ente.js` (su prompt y sus herramientas) y `shared/ente.json`. Estado en `window.__ente`.
- `scripts/movil.mjs`: `npm run movil`.
- `tests/`: los tests de Playwright, uno por hito.
- `DECISIONS.md` recoge las decisiones tomadas y `PROGRESS.md` el estado del proyecto.
