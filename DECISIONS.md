# Decisiones

Decisiones tomadas de forma autónoma (opción más simple que cumple el objetivo).

## Hito 1
- **Servidor en JavaScript (ESM) sin TypeScript.** Evita un paso de compilación extra para el
  backend; el frontend sí usa TypeScript con Vite.
- **Sesión por cookie httpOnly en memoria.** Al acertar el PIN se crea un id aleatorio
  (`mark_sid`, 7 días). Se reinicia al reiniciar el servidor (no hay base de datos). Tras 5
  fallos seguidos desde una IP se bloquea el login 1 minuto.
- **`/api/login` y `/api/session` son públicas**; el resto de `/api/*` exige sesión.
- **Si ya hay sesión, la pantalla de entrada muestra solo "Empezar"**: hace falta un toque
  igualmente para desbloquear el audio en iOS.
- **Tests con un PIN propio (`4321`)** pasado por variable de entorno al servidor de pruebas;
  `dotenv` no sobrescribe variables ya definidas, así que no interfiere con `.env`.
- **Esqueleto con convención espejo**: en brazos y piernas, un ángulo positivo significa "hacia
  fuera del cuerpo" en ambos lados. "L"/"R" se refieren al lado de la pantalla.
- **Interpolación exponencial por canal** hacia una pose objetivo; la capa siempre activa
  (respiración, balanceo de cabeza, parpadeo) se suma después y no se interpola.
- **La mirada** sigue al puntero/toque durante 4 s; después vaga aleatoriamente.
- **Iconos PNG de la PWA** generados desde `public/icon.svg` con `node scripts/icons.mjs`.
- **Diseño de Mark**: niño-mascota con cabeza grande, sudadera turquesa, pantalón azul y
  zapatillas coral. Diseño propio.
- **Servidor de tests propio (`tests/global-setup.ts`)** en lugar del `webServer` de Playwright,
  que tardaba ~1 min en cerrarse en Windows.
- **Las capturas de los tests no se suben a git** (`tests/screenshots/` en `.gitignore`).

## Hito 2
- **`MarkController` (`src/controller.ts`) es la única API para mover a Mark**: la usan el panel
  `/debug` y la usarán las herramientas de Claude. Valida nombres y devuelve un texto de
  resultado (servirá como `tool_result`). Registra cada acción en `window.__mark.acciones`.
- **Gestos como funciones del tiempo** con entrada/salida suave (0,28 s / 0,3 s); un gesto
  nuevo sustituye al anterior. `teclear` es en bucle hasta `pararGesto()`.
- **El guiño es momentáneo**: vuelve sola a la expresión anterior tras 1,3 s.
- **`mostrar_objetos` añade** objetos a los que ya hay (máximo 12); `quitar_objetos` quita los
  últimos (opcionalmente de un tipo); `limpiar_objetos` quita objetos **y** cartel.
- **Huecos de objetos por escena**: en `principal`, en el suelo (primero a la derecha de Mark,
  hacia donde señala); en `escritorio`, sobre la mesa.
- **Escritorio visto de frente**: Mark sentado tras la mesa con el portátil de espaldas al
  usuario; sus pies asoman bajo la mesa.
- **Humo**: 46 partículas + un velo suave; el cambio de escena ocurre a mitad (0,5 s), con la
  pose del cuerpo copiada al instante para que no se vea el salto.
- **viewBox `0 -40 400 680`** y fondos más anchos que el viewBox para pantallas de cualquier
  proporción.
- **Cartel**: hasta 48 caracteres, en una o dos líneas; si no cabe, se comprime.

## Hito 3
- **Modelo por defecto `claude-haiku-5-5`** (el modelo rápido y reciente de la documentación
  actual de Anthropic, pensado para respuestas de baja latencia), con pensamiento adaptativo y
  `effort` configurable (`CLAUDE_MODEL`, `CLAUDE_EFFORT` en `.env`). Sonnet 5.5 se descartó
  porque devuelve el texto entre herramientas como bloques de pensamiento, y Mark necesita
  narrar entre herramientas. Respuesta típica: ~3 s.
- **Las herramientas visuales las "ejecuta" el servidor** en un bucle de herramientas normal:
  valida los argumentos, actualiza una copia del estado de la escena (escena, objetos, cartel)
  y devuelve un resultado al instante (p. ej. "En pantalla: 2 manzana, 2 estrella"). En
  paralelo envía el evento al navegador, que lo ejecuta en orden. Así hay un solo stream SSE por
  mensaje y no hace falta un viaje de ida y vuelta al navegador por cada herramienta.
- **SSE sobre `fetch` (POST `/api/chat`)** con eventos `text`, `tool`, `done` y `error`.
- **Historial solo de añadir**: se guarda el contenido completo de cada respuesta (incluidos
  los bloques de pensamiento) y solo se confirma si el turno termina bien. Tras 40 mensajes
  la conversación empieza de cero. Caché automática del prompt (`cache_control`).
- **Línea de tiempo en el navegador**: el texto se trocea en frases y se encola junto con las
  acciones en el orden del stream. Los gestos no bloquean la voz; las escenas y objetos sí.
- **Instrucción anti-repetición** en el prompt: tras recibir resultados de herramientas, Mark
  no repite lo ya dicho (sin ella, Haiku repetía la frase).

## Hito 4
- **TTS con `gpt-4o-mini-tts`** (voz `ash`, configurable con `OPENAI_TTS_MODEL` /
  `OPENAI_TTS_VOICE`) en `/v1/audio/speech`. Según la documentación actual de OpenAI está
  obsoleto y **se apaga el 6 de enero de 2027**; su sustituto recomendado
  (`gpt-realtime-2.1-mini`) solo funciona con la Realtime API (WebSocket), que es otro flujo de
  trabajo. Para este MVP se mantiene la Speech API; migrar es un cambio aislado en
  `server/voice.js`.
- **Formato mp3** en vez de wav (que la documentación recomienda por latencia): Safari en iOS lo
  decodifica sin problemas y pesa ~5 veces menos por datos móviles. Una frase tarda ~1-2 s.
- **Frase a frase**: cada frase completa se pide a `/api/tts` en cuanto llega del stream (en
  paralelo) y se reproduce en orden desde la línea de tiempo.
- **Lip-sync** con un `AnalyserNode`: el RMS del audio, con ataque rápido y caída suave, se suma
  a la apertura de la boca de la expresión actual.
- **Silencio** recordado en `localStorage` (si falla, simplemente no se recuerda). Silenciado o
  si falla la voz, cada frase se queda en el subtítulo un tiempo proporcional a su longitud.

## Hito 5
- **STT con `gpt-transcribe`** (modelo recomendado en la documentación actual de OpenAI) y
  `languages: ['es']`; configurable con `OPENAI_STT_MODEL`. El audio se envía tal cual (cuerpo
  binario con su `Content-Type`) y el servidor elige la extensión: `audio/webm` (Chrome/Android),
  `audio/mp4` (iOS Safari), ogg, mp3, wav.
- **Botón de micrófono con dos modos**: mantener pulsado (graba mientras se pulsa) o toque
  corto (<350 ms) que empieza a grabar y se termina con otro toque, más fácil para niños.
  Máximo 30 s. Grabaciones de menos de 1,2 KB se descartan con un aviso.
- **El micrófono se reutiliza** entre grabaciones y se libera tras 60 s sin uso o al ocultar la
  página (quita el indicador de grabación del sistema).
- **Mientras Mark responde, micrófono y envío están desactivados** (sin interrupciones a mitad
  de respuesta en este MVP).
- **Test del formato de iOS** con `ffmpeg-static` (dependencia de desarrollo): convierte el mp3
  de la TTS a AAC/MP4 y lo transcribe. Si el binario no está instalado, el test se salta.
- **Test del circuito completo con micrófono falso de Chromium** que reproduce un WAV generado
  con nuestra propia TTS.

## Hito 6
- **Búsqueda web con la herramienta del propio API de Anthropic.** Con Haiku 5.5 se usa
  `web_search_20250305`, porque la documentación solo lista la versión con filtrado dinámico
  (`web_search_20260209`) para Opus/Sonnet/Fable. Si la API rechaza la versión elegida, el
  servidor pasa a la básica. Máximo 3 búsquedas por respuesta. Configurable con
  `CLAUDE_WEB_SEARCH` (o `off`).
- **Coreografía en dos capas**: el prompt pide a Claude "¡Voy a ello!" → escritorio → teclear →
  buscar → narrar → principal → resumen (y lo hace solo, ~6 s). Además el navegador la
  garantiza: al llegar el evento `search` pasa al escritorio y teclea si no lo hizo el modelo, y
  al acabar el turno vuelve a `principal` si sigue en el escritorio. El servidor envía los
  eventos `search` (con la consulta) y `search_done` (número de resultados).
- **Estado `trabajando`** mientras Mark está en el escritorio (también cuando narra); `hablando`
  en la escena principal. Al cambiar de escena se deja de teclear.
- La consulta se muestra en el subtítulo ("🔍 …") mientras busca.

## Hito 7
- **`npm run movil`** (`scripts/movil.mjs`): compila, arranca el servidor, espera a que responda,
  abre `npx cloudflared tunnel --url http://localhost:PORT` (túnel rápido sin cuenta,
  `*.trycloudflare.com`), espera a que la URL pública responda e imprime la URL y un **código QR**
  (`qrcode-terminal`) para abrirla con la cámara del móvil. Si cloudflared o el servidor se paran,
  se para todo; con `Ctrl+C` se cierra el árbol de procesos (en Windows con `taskkill /T`, por
  ruta absoluta).
- **`cloudflared` como dependencia de desarrollo**: `npx` usa la copia local. Si el binario no
  se descargó en la instalación, el script lo descarga.
- **La URL se guarda en `.movil-url`** (ignorado por git) para el test opcional
  `tests/tunel.spec.ts`, que prueba PIN, cookie segura, chat y voz contra la URL HTTPS.
- **Se quitó el script `dev`**: usaba `&`, que no funciona en Windows. Para desarrollar:
  `npm run build && npm start`.
- **Test de búsqueda sin carreras**: la página registra cada transición (escena, gesto, estado,
  humo) y las comprobaciones se hacen sobre ese registro, no con esperas de tiempo.
- **Puerto libre automático en `npm run movil`**: en este PC el 3000 lo ocupa `wslrelay.exe`
  (WSL). Si el puerto pedido está ocupado, el script usa el siguiente libre y lo avisa. El túnel
  apunta a `127.0.0.1` para evitar ambigüedades entre IPv4 e IPv6.

## Hito 8 (tras la primera prueba en iPhone)
Comentarios del usuario: faltaba lenguaje corporal; la escena de investigación duraba 1-2 s y
volvía de pie sin lógica (quería algo tipo youtuber que se quede); y faltaba una forma de
conversar con fluidez sin mantener pulsado el micrófono.
- **Capa de comportamiento** (`src/character/behavior.ts`), entre la expresión y los gestos de
  las herramientas: *hablando* (repertorio de 7 gestos de manos que cambian cada 1,2-2,6 s,
  rebote con el volumen, cabeceo al empezar cada frase y en los golpes de voz, cejas arriba en
  preguntas, miradas de lado), *pensando* (mira arriba y se lleva la mano a la barbilla),
  *escuchando* (cabeza ladeada, asiente; más si detecta tu voz) y *trabajando* (mira el monitor).
- **Giro de cabeza 2.5D** (`headTurn`): los rasgos se desplazan, el ojo lejano se estrecha y orejas
  y pelo hacen paralaje. El personaje sigue siendo frontal: un perfil completo sería otro dibujo.
- **Escritorio rediseñado como estudio de youtuber**: Mark de frente a cámara, monitor en 3/4 a un
  lado que muestra la consulta y los títulos de los resultados (el servidor los envía en
  `search_done`), teclado, micrófono de sobremesa, silla gamer y luces LED. Teclea mirando el
  monitor, lee los resultados ~1 s y se gira a cámara para contarlo.
- **Se queda en el estudio** hasta terminar (ya no vuelve al acabar el turno). Vuelve con humo
  cuando Claude decide cambiar de tema (instrucción en el prompt) o tras 90 s sin conversación.
- **Modo conversación (manos libres)** con detección de voz propia (RMS con suelo de ruido
  adaptativo, 150 ms para empezar, 1 s de silencio para terminar). Graba de forma continua mientras
  escucha (no pierde el principio de la frase) y reinicia la grabación tras 15 s de silencio.
  **Suelta el micrófono mientras Mark piensa y habla**: evita que se oiga a sí mismo y que iOS
  baje el volumen o mande el audio al auricular. Hay que verificar en iPhone que reabrir el
  micrófono no vuelve a pedir permiso.
- **Interrumpir**: pulsar el micrófono mientras Mark habla corta su respuesta (se aborta el stream
  y la voz) y empieza a escucharte.
- Pulsar para hablar sigue igual (mantener pulsado o toque-toque).

## Hito 8.1: el audio no sonaba en iPhone (v0.8)
- **Causa probable** (sin iPhone no se puede confirmar): en iOS, al abrir el micrófono el audio
  pasa a modo grabación, se queda `suspended`/`interrupted` o sale por el auricular. En la v0.8 el
  modo conversación conectaba el micrófono al mismo contexto de audio que la voz, y el código solo
  reactivaba el estado `suspended` (no el `interrupted`, propio de iOS).
- **Cambios**:
  - El volumen del micrófono se mide en un contexto de audio aparte.
  - El audio se reactiva en cualquier estado que no sea `running` y en cualquier toque.
  - Se usa la API Audio Session (Safari 17+): `playback` normalmente y `play-and-record` solo
    mientras se graba.
  - Pulsar para hablar suelta el micrófono al terminar cada grabación.
  - Si el audio sigue bloqueado, Mark no se cuelga: muestra "🔊 Toca aquí para oír a Mark"
    y sigue con subtítulos.
  - Hay un tope de seguridad por si el navegador no avisa del final del audio.
- **Diagnóstico remoto**: el navegador envía a `/api/diag` eventos cortos (estado del audio,
  sesión de audio, errores, modo conversación). El servidor los imprime junto a un registro
  `[api]` de cada petición de voz y chat (sin contenido), para poder ver desde el PC qué pasa en
  el teléfono.

## Hito 9: el ente de código (`/ente`)

Pedido por el usuario tras el análisis con Fable 5.2 ("quiero el ente funcionando ya"; la
migración de la voz queda para después).
- **Página aparte** (`ente.html`, ruta `/ente`) con el mismo servidor, PIN, voz y micrófono; Mark
  queda intacto en `/`. Vite construye las dos páginas (`rolldownOptions.input`).
- **Mismo cerebro, otro perfil**: `/api/chat` acepta `cuerpo: 'ente'`, que elige otro prompt
  (adulto, productividad, sin infantilizar, dice que es una IA) y otras herramientas
  (`server/ente.js`). Cada cuerpo tiene su propia conversación en la sesión. Es el primer paso
  hacia los perfiles tipo Netflix.
- **Canvas 2D, no WebGL**: con ~1.100 glifos activos (1.500 en total en móvil) va a 60 fps en el
  navegador de pruebas y es más simple. Fable recomendaba WebGL2 para 8.000; se pasará si en el
  iPhone no va fluido o se quieren muchos más glifos.
- **Glifos con atlas**: los caracteres se pintan una vez teñidos del color del ente y cada glifo
  es una copia de imagen (barato). 82 % ceros y unos, el resto símbolos de código.
- **Física**: cada glifo es un muelle amortiguado hacia su punto de la forma, más ruido suave;
  estela corta (no se borra del todo cada fotograma) para dar fluidez.
- **Formas desde emoji y texto**: se pintan en un lienzo oculto de 220 px y se muestrean; los
  bordes (exteriores e interiores, por cambio de luminosidad) brillan más para que se lea el
  dibujo. Ojos en el 36 % de la altura de la silueta. Para texto y grupos, los ojos flotan encima.
- **Ojos persistentes** en capa propia, estilo geométrico (cápsulas), con hueco negro detrás para
  que se lean sobre cualquier forma. Sin boca: el cuerpo late con la voz.
- **Anticipación** al transformarse: los ojos se mueven primero, el cuerpo se encoge 190 ms,
  estalla y cada glifo viaja a su sitio con un pequeño retardo aleatorio.
- **El texto que hay que leer es texto real** (lista, búsqueda, fuentes, reloj) en HTML, con un
  efecto de "descifrado"; los glifos son textura, no tipografía (criterio del análisis).
- **Temporizador en el navegador**: al terminar suena un acorde corto y se envía al ente un
  mensaje "[Aviso automático] …" (no se muestra como tuyo) para que pregunte cómo ha ido. Si la
  pantalla se apaga, el navegador puede pausarlo: es una limitación de la web.
- **Batería**: 30 fps cuando está en calma, pausa con la pestaña oculta (requestAnimationFrame),
  fondo negro puro, "reducir movimiento" respetado.
- **La hora** va en el prompt del ente al empezar la conversación (zona Europe/Madrid) para que
  hable con sentido de "esta tarde" o "mañana".

## Hito 10: giroscopio en el ente

- `deviceorientation` (gamma/beta) → giro 3D del cuerpo (hasta ~34° de lado y ~29° adelante).
  Cada glifo tiene profundidad: esfera en las formas vivas, lámina gruesa en las demás; se
  proyecta con perspectiva y los de atrás se ven más apagados. Los ojos van en la cara delantera
  y se estrechan al girar. El polvo hace paralaje al revés.
- La inclinación es **relativa**: la referencia sigue a la postura en que sujetas el móvil (unos
  4 s), así funciona igual tumbado que sentado y no se queda torcido.
- iOS exige `DeviceOrientationEvent.requestPermission()` dentro de un toque: se pide al pulsar
  "Entrar" (y, si falla, en el siguiente toque). Se escucha siempre; en iPhone los eventos solo
  llegan tras conceder el permiso. Con el móvil en horizontal se intercambian los ejes.
- Con "reducir movimiento" el giro es un 30 %. Mientras se inclina no se baja a 30 fps.

## Hito 11: más vida en el ente (asentir, sacudida, cámara, ánimo)

- **Asentir**: con el volumen de tu voz (modo conversación) asiente en las subidas tras una
  pausa (como mucho cada 1,4 s, al 60 %) y una vez al acabar de hablar. Con pulsar para hablar no
  se mide tu volumen (no se abre otro contexto de audio, delicado en iOS): asiente a intervalos de
  1,5–2,7 s mientras grabas y una vez al soltar.
- **Sacudida**: `devicemotion`, dos picos de aceleración > 14 m/s² en menos de 0,8 s. iOS pide un
  permiso aparte (`DeviceMotionEvent.requestPermission`) y se pide en el mismo toque de "Entrar".
  Efecto: impulso aleatorio a todos los glifos, ojos girando 1,8 s y recomposición por los muelles.
- **Cámara ("Mírame")**: opcional, con botón, porque pide permiso y gasta batería. MediaPipe Tasks
  Vision 1.2.3 con BlazeFace (modelo de 230 KB en `public/models`, wasm servido desde
  `node_modules` en `/mediapipe`), cargado solo al activarlo. GPU y, si falla, CPU. 8 análisis por
  segundo sobre vídeo de 320×240. Todo local: no se envían imágenes. Se apaga al ocultar la app.
  Confianza mínima 0,6 (con 0,5 la cámara de pruebas de Chrome daba falsos positivos).
- **Ánimo por hora** (hora local del móvil): mañana 7–12, día 12–20, tarde 20–23, noche 23–7.
  Cambia la velocidad del movimiento ambiental (no la de las transformaciones), el brillo, un
  tinte suave sobre el color elegido y cuánto entorna los ojos. Transición lenta (~2 s).

## Hito 12: interactividad e inteligencia (y mejoras del análisis de Fable 5.2)

- **Visión**: la foto se reduce en el navegador (lado mayor ≤ 1024 px, JPEG 0,82) y va en
  `/api/chat` como `imagen` (límite JSON del servidor subido a 4 MB). En el historial solo se
  guarda la foto más reciente y, pasados 3 turnos, se sustituye por "[foto anterior]" (cada imagen
  cuesta tokens en cada turno). Nunca se envía una foto sin un gesto explícito (botón o frase
  "¿qué es esto?"…), y siempre se enseña 1,2 s con ✕ para cancelar.
- **Contexto**: una línea "[Contexto: …]" delante del mensaje (hora, presencia sí/no, temporizador,
  forma, lista, gesto reciente, minutos de sesión). El prompt ya solo lleva la fecha: la hora del
  prompt se congelaba al crear la sesión.
- **dibujar**: SVG reconstruido en el servidor con lista blanca de etiquetas (path, line,
  polyline, polygon, rect, circle, ellipse, text, g) y atributos geométricos; sin estilos,
  scripts, enlaces ni `url()`. El cliente lo pinta como imagen y lo muestrea como un emoji.
- **Herramientas en orden**: el servidor ejecuta cada herramienta del cliente al cerrarse su
  bloque (evento `contentBlock`) y no al final del mensaje: así "frase, forma, frase, forma" llega
  en orden. Se registra el uso de caché por vuelta en el log del servidor.
- **Historial deslizante** (en vez de borrar todo a los 40 turnos): al pasar de 60 mensajes se
  queda con los últimos ~30, empezando siempre por un mensaje de texto del usuario.
- **Avisos automáticos** (`talk.notify`): con cola de uno por clave; el fin del temporizador ya no
  se pierde si el ente está hablando. Avisos por gesto: como mucho uno cada 8 s, nunca hablando, y
  👍/👎 solo si el ente acababa de preguntar algo (menos de 60 s).
- **Gestos**: MediaPipe GestureRecognizer (modelo de 8 MB en `public/models`), cargado en
  segundo plano al encender 👁, alternando con la detección de caras. Estable si se ve 2 veces
  seguidas (3 la mano abierta) y como mucho una vez cada 2,5 s. "Saludar" = mano abierta con la
  muñeca yendo y viniendo (≥ 2 cambios de sentido amplios en 1,4 s).
- **Tocar**: toque < 350 ms y < 14 px; doble toque < 380 ms; mantener 600 ms; caricia = 420 px de
  recorrido sobre el cuerpo; pellizco 0,6–1,5 y vuelve solo a 1.
- **Sonidos**: Web Audio sintetizado (sin archivos), en el mismo contexto que la voz; se silencian
  con 🔊. Vibración solo con `navigator.vibrate` (no existe en Safari de iPhone).
- **Baile**: micrófono sin cancelación de eco; golpe = graves (< 150 Hz) 1,3× su media; aplauso =
  pico de volumen 4,5× la media; ruido > 0,25 sostenido 1,5 s = se tapa. Sin música, 110 ppm.
  En modo conversación, mientras baila no se transcribe nada, y una "frase" de 6 s sin pausas se
  descarta (es música); frases de menos de 450 ms (aplausos) también. Se filtran transcripciones
  típicas de ruido ("subtítulos…", "gracias por ver").
- **Vida propia**: tras 25 s sin interacción, una acción cada 10–25 s, nunca hablando, pensando,
  bailando, jugando ni con la cámara de fotos abierta; "jugar" (transformarse en algo pequeño)
  solo si es la nube normal, sin lista ni reloj, y vuelve solo si nadie le ha cambiado la forma.
- **Ética (análisis de Fable)**: el prompt prohíbe fingir sentimientos humanos, despedidas que
  retengan, reproches y comentarios sobre el aspecto o la salud del usuario; sugiere un descanso
  una sola vez tras más de 2 h de sesión. Indicador rojo cuando la cámara o el micrófono están
  abiertos. La presencia se envía solo como sí/no.
- **Ritual de foco**: plan "si-entonces" opcional (`plan` en `temporizador`), una pregunta al
  empezar (focos ≥ 15 min) y una al acabar; "empieza ya" lo salta.
- **Wake Lock y modo mesa**: pantalla encendida con foco o conversación; tras 45 s sin actividad
  con foco en marcha, 15 fps, brillo ×0,6, deriva de ±12 px y cámara a 2 análisis por segundo.
- **Animación por tiempo**: se quitó el "dibujar uno de cada dos fotogramas"; ahora el límite es
  por tiempo (≥ 29 ms en calma), y suavizados, cambios de glifo y estela dependen de `dt` (con
  iOS a 30 fps en bajo consumo ya no cae a 15 fps ni va a cámara lenta).
- **Mirada**: al pensar salta entre tres puntos; al terminar de hablar y justo antes de hablar te
  mira (turno de palabra).
- **Accesibilidad**: el canvas y una región `aria-live` anuncian la forma; destellos ≤ ~3 por
  segundo; con "reducir movimiento", sin giros, saltos mínimos y sin destellos (y se escucha el
  cambio de la preferencia).
- **Micrófono que se recupera**: si iOS corta la pista, un reintento (como mucho cada 10 s) o se
  apaga con un aviso.
- No aplicado del análisis: rellenos de voz (esperar a medir: las latencias medidas en pruebas
  son 1,0–2,0 s hasta el primer evento), VAD Silero, clip de vídeo, huevos de pascua: ver
  `docs/investigacion/09-analisis-fable.md`, sección "Después".

## Hito 13: producto vendible

Auditoría de Fable 5.2 + lo evidente para vender; detalle en `docs/investigacion/10-auditoria-producto.md`.

- **Coste en memoria y estimado**, no facturado: precios por `.env` (Haiku 5.5: 0,10/0,50 $ por
  millón; caché ×1,25 al escribir y ×0,1 al leer). Es una red de seguridad contra abusos y sustos,
  no contabilidad. Sin base de datos todavía: se reinicia con el servidor.
- **Presupuesto por sesión (1 $/día) y global (20 $/día)**. Con un PIN compartido el de sesión se
  salta volviendo a entrar; el global es el que de verdad protege hasta que haya cuentas.
- **`trust proxy = loopback`** (antes `true`): con `true` la IP salía de `X-Forwarded-For`, que
  inventa el cliente, y el bloqueo del PIN no servía. Cloudflare añade la IP real al final.
- **Bloqueo global del PIN** (30 fallos en 10 min): un PIN de 4 cifras no aguanta un ataque
  repartido entre IP. Es preferible un rato sin acceso para todos a que se adivine.
- **CSP sin `unsafe-inline` en scripts**; `wasm-unsafe-eval` por MediaPipe y `unsafe-inline` en
  estilos (los estilos se ponen desde JS). Sin recursos de terceros.
- **Cuerpos**: 16 kB por defecto; 4 MB solo en `/api/chat`, ya tras el PIN.
- **Interrupción**: se guarda lo dicho y hecho y una nota, sin restaurar la escena (el cliente ya
  ejecutó esas acciones). Si el turno anterior aún se está cerrando, el siguiente espera hasta 2 s
  antes de responder 409.
- **Historial 400**: un solo reintento desde cero, y solo si no salió nada hacia el cliente.
- **Fecha del prompt**: se renueva al cambiar de día en lugar de quitarla (una escritura de caché
  al día es despreciable y el prompt sigue diciendo qué día es).
- **Foto automática (cámara frontal) con toque obligatorio**; la del botón 📷 sigue saliendo sola
  a los 1,2 s, porque ya la disparaste tú.
- **Modo conversación**: se apaga al ocultar la app, tras 3 min sin frases válidas (el tiempo en
  que habla el ente no cuenta) o tras 8 descartes seguidos.
- **Persistencia en `localStorage`** del foco y la lista. Si el foco acabó hace más de 12 h, no
  se avisa.
- **Bienvenida** solo la primera vez (las pruebas automáticas no la ven salvo con `?bienvenida`).
- **Service worker limitado a `/ente`**: red primero para las páginas; caché primero para
  `/assets`, `/models` y `/mediapipe`; `/api` nunca. No se registra en desarrollo ni en pruebas.
- **Hojas (bienvenida y ajustes) en `body` con z-index 9**, por debajo de la pantalla del PIN (10),
  por si la sesión caduca con una abierta.
- **Privacidad**: plantilla en lenguaje claro; edad mínima de 14 años (España). Los datos del
  responsable quedan marcados para completar: no los invento.
- **No hecho**: cuentas y pagos (hace falta decidir proveedor y datos fiscales), migración del
  TTS (antes del 6-ene-2027), Web Push y sesiones persistentes.

## Hito 14: el becario (fichas de producto con foto)
- **Fichas leídas en el servidor, no inventadas.** `mostrar_productos(urls)` abre cada página y lee
  JSON-LD (schema.org Product/Offer) y Open Graph. El precio y la foto son los de la página en ese
  momento. Sin API de terceros ni claves nuevas. Una API de búsqueda de imágenes o de productos (Brave,
  SerpAPI) queda como mejora opcional si hiciera falta más cobertura.
- **Herramientas asíncronas en el bucle de chat.** `runTool` puede devolver una promesa; el servidor
  avisa al navegador (`working`) para que se vea a qué webs está entrando, y la espera antes de
  devolver el `tool_result`.
- **Seguridad de red (SSRF).** Solo http(s), puertos estándar y direcciones públicas (se comprueba el
  DNS en cada redirección). Tamaño y tiempo máximos. `FICHAS_LOCAL_OK=1` solo en los tests, para la
  tienda de mentira en localhost. Queda la posibilidad teórica de DNS rebinding entre la comprobación y
  la conexión: aceptable para el uso personal actual.
- **Proxy de fotos firmado (`/api/img`).** Las fotos pasan por el servidor (muchas tiendas no dejan
  incrustarlas desde otra web, y así la CSP sigue siendo `img-src 'self'`). Solo sirve URLs firmadas
  con HMAC por el propio servidor (secreto aleatorio por arranque), exige PIN, tiene límite por minuto
  y decide el tipo por el contenido real: JPEG, PNG, WebP, AVIF o GIF; nunca SVG ni HTML.
- **Fotos comprobadas antes de enseñarlas.** Las 3 primeras de cada ficha se descargan antes de mostrar
  la galería: se quitan las rotas (sin tarjetas con la foto rota ni errores en consola) y quedan en
  caché, así que aparecen al instante.
- **No se saltan protecciones antirobots.** Las tiendas con el desafío de Cloudflare (PcComponentes,
  Decathlon…) o la página trampa de Amazon se descartan. Se excluyen de la búsqueda del ente con
  `blocked_domains`. Es una lista fija, porque cambiarla invalidaría la caché del prompt. Las que se
  descubren sobre la marcha se le dicen a Claude en el resultado.
- **Búsqueda localizada** (`user_location`: ES, Europe/Madrid; configurable con `SEARCH_COUNTRY`,
  `SEARCH_CITY` y `SEARCH_TIMEZONE`) para que salgan tiendas españolas y precios en euros.
- **Banco de encargos** (`scripts/becario.mjs`, `docs/becario/`): encargos reales de un becario,
  medidos con llamadas reales. Es la forma de saber si un cambio mejora de verdad. No va en `npm test`
  porque tarda y su resultado varía.
- **La galería es un elemento aparte del panel.** Convive con el ente pequeño (forma "lista"); cualquier
  otra forma la recoge. `ver_producto` la vuelve a enseñar si se había recogido.

## Hito 15: el becario, segunda parte
- **Favoritos y precios vigilados viven en el móvil** (`localStorage`), sin base de datos: el servidor no
  guarda nada del usuario. Claude los conoce por la línea de contexto. Las fotos de los favoritos siguen
  funcionando tras reiniciar el servidor porque la firma del proxy usa un secreto estable (`IMG_SECRET`,
  o derivado de las claves del servidor).
- **Vigilancia de precios sin servidor de tareas**: el móvil pregunta a `/api/precios` al abrir la app y
  cada media hora (también en segundo plano mientras el sistema no congele la página). Si baja del
  objetivo, sin objetivo si baja del último precio visto, o si vuelve a haber stock: aviso automático
  para Claude y, si el usuario lo permitió, notificación del sistema. **Con la app cerrada no avisa**:
  para eso hace falta Web Push (siguiente hito). El botón de permiso lo dice con honestidad.
- **Comparativa**: Claude rellena las filas; el precio siempre sale de la ficha, como primera fila, y no
  se repite si Claude lo añade. Lo que no sabe, "—".
- **Leer páginas** con nuestro propio lector (no la herramienta `web_fetch` de Anthropic): mismo control
  de red (SSRF), se ve en pantalla qué está leyendo y sirve para cualquier URL que pegue el usuario. Se
  queda con el `<article>`/`<main>` y quita menús y pies; máximo 9.000 caracteres. PDF, pendiente.
- **Documentos** (`mostrar_documento`): texto completo en pantalla con Copiar y Compartir (hoja nativa
  del móvil). En voz, una sola frase: leer un email entero en voz alta no sirve.
- **Foto → comprar**: solo con el prompt (visión + búsqueda + fichas). No hizo falta código nuevo.

## Hito 16: recordatorios y avisos con la app cerrada (Web Push)
- **El móvil manda; el servidor solo avisa.** Recordatorios y precios vigilados siguen en `localStorage`.
  El móvil se los pasa al servidor (`/api/avisos/sincronizar`) al cambiar algo y al abrir la app, para
  que pueda avisar con la app cerrada. Si se borra el servidor, no se pierde nada del usuario.
- **Persistencia mínima en un JSON** (`data/avisos.json`, escritura atómica, fuera de git) en vez de una
  base de datos: la suscripción push y las listas de cada móvil (como mucho 50 móviles, 30
  recordatorios y 12 precios cada uno). Cada móvil se identifica con un id aleatorio que genera él
  mismo; todo exige además el PIN.
- **Claves VAPID**: de `.env` si están; si no, se generan una vez y se guardan en `data/`. Para iPhone
  conviene poner `VAPID_SUBJECT=mailto:tu@correo`.
- **`web-push@3.6.7`** (estable desde 2024) en lugar de la 4.0.0, que tiene tres semanas.
- **Un aviso, un id.** El recordatorio puede sonar por el temporizador del móvil (app abierta), por el
  service worker (push con la app abierta: se lo pasa a la app en vez de notificar) o como
  "pendiente" al abrir la app tras una notificación. El móvil recuerda los ids y solo lo cuenta una vez.
- **"Dentro de X minutos" lo calcula el móvil** (`minutos`), no Claude: con solo HH:MM en el contexto,
  Claude ponía el minuto en curso. Para horas concretas, `cuando` en hora local (AAAA-MM-DDTHH:MM). El
  contexto lleva ahora la fecha local.
- **Precios con la app cerrada**: el servidor los mira cada `AVISOS_PRECIOS_MIN` (60 por defecto), solo
  para móviles con los avisos activados (con la app abierta ya los mira el móvil). Lo que comprueba
  vuelve al móvil al sincronizar, para no avisar dos veces.
- **Suscripciones que caducan** (404/410 del servicio de push) se borran solas. El endpoint de la
  suscripción pasa por el mismo control de red que las fichas (https y dirección pública).
- **Pruebas**: un servicio de push de mentira en https://localhost (certificado autofirmado con
  `selfsigned`; el servidor solo acepta ese certificado en modo de pruebas) que descifra lo recibido
  con `http_ece`. El paso por el service worker se prueba con `ServiceWorker.deliverPushMessage` de CDP.

## Hito 17: voz nueva
- **`gpt-realtime-2.1-mini` por la Realtime API** en lugar de `gpt-4o-mini-tts`, que OpenAI apaga el
  6-ene-2027. No hay sustituto en `/audio/speech`. El modelo conversa, no solo lee: se le pide leer
  literalmente y se comprueba con su propia transcripción; si no coincide, se repite una vez.
- **Conexiones ya abiertas** (abrir una cuesta ~1,5 s): el servidor prepara la voz al llegar el mensaje.
  La anterior queda de respaldo hasta que la apaguen. `gpt-transcribe` (oír) no cambia.

## Hito 18: cuerpo 3D, estado honesto e interfaz
- **WebGL sin librerías** (`cuerpo.ts`): 12.000 glifos con luz cálida de un lado y contraluz verde
  del otro. La forma depende del estado: esfera (reposo), ondas (escucha), nudo (piensa), anillos
  (busca). Los ojos y los hilos van en un canvas 2D encima. Sin WebGL, o con `?sin3d`, se usa el cuerpo 2D.
- **En reposo ya no dice "escuchando"**: el micrófono está cerrado y la pantalla lo dice. Solo
  "escucha" con el botón pulsado o en modo conversación.
- **Dos controles fijos** (micrófono y «Escribir»); teclado, cámara, conversación, voz y ajustes salen
  de «Escribir». Encima, hasta tres sugerencias según lo que hay en pantalla.
- **Letra de 15 px o más y dianas de 44 px o más**, comprobado en `tests/hito18.spec.ts`. Tipografía Geist
  servida desde la propia app (la política de seguridad no admite fuentes de fuera).
- **Tienda**: un producto cada vez y el ente se vuelve el marco de la foto.

## Hito 19: ayudantes, representaciones y mapa
- **Los ayudantes son llamadas reales a Claude en paralelo**, no una animación (`server/ayudantes.js`):
  cada uno hace su encargo (con hasta 2 usos de búsqueda por llamada), después lee lo de los demás y le
  dice algo a un compañero, y quien recibe mensajes contesta y corrige su conclusión. Lo que se ve
  en pantalla es lo que se han dicho.
- **De 2 a 4 ayudantes y un despliegue por mensaje.** Con 3 son hasta 9 llamadas a Claude más las
  búsquedas; cuentan en el presupuesto diario y, si está agotado, no se despliegan.
- **Un ayudante que falla se queda en coral y como fallido**; al ente se le prohíbe rellenar su parte.
- **Hay una cola con pausas de lectura**: los mensajes llegan de golpe y se enseñan de uno en uno. Un toque en
  el diálogo pasa al siguiente. El ente no concluye hasta que se ha visto todo.
- **Representar**: el guion entero viene en una llamada (más rápido y coherente); cada actor tiene su
  figura y una voz distinta.
- **«Vamos a pensar»** (`mapa_ideas`): Claude manda el mapa completo cada vez (hasta 8 temas) y la app
  dibuja la diferencia. Se guarda en el móvil y viaja en el contexto; «Recoger» lo borra.
- **Hitos 17 a 19 en una sola entrega (v0.19)**: comparten los mismos archivos y por separado no compilaban.

## Hito 20: cuaderno de uso
- **El texto solo se guarda con permiso**, preguntado una vez por móvil y con las dos respuestas igual de
  visibles: la política prometía no guardar conversaciones y lo va a usar más gente. Sin permiso queda lo
  técnico, sin texto ni persona.
- **Archivos de una línea por suceso** en `data/uso/` (sin base de datos, fuera de git), 90 días.
- **No se guardan** audio, fotos, PIN ni la línea de contexto (lleva listas y favoritos).
- **Apagar el permiso no borra lo anterior**: hay un botón aparte, para no perderlo por un toque.
- **Fluidez**: el móvil manda cada minuto sus imágenes por segundo y el peor tirón.
- El análisis no es automático: `npm run uso` resume y las ideas se sacan leyéndolo.

## Hito 21: base de datos y contenedores
- **PostgreSQL y no SQLite**: lo usará más gente y puede acabar en un servidor. Misma imagen que la
  herramienta de la agencia (`pgvector/pgvector:pg16`), que sirve para la memoria que viene después.
- **Un solo motor en todas partes**: en el PC también es PostgreSQL (Docker, puerto 5434). Sin
  `DATABASE_URL` el servidor funciona solo en memoria y lo avisa.
- **Las conversaciones no se guardan**: lo promete la política. Cambiará con la memoria, y con permiso.
- **La cookie de sesión se guarda como resumen**: leer la base no permite entrar.
- **Cambios de esquema** por pasos numerados en `server/db.js`; un paso publicado no se edita.
- **Un corte de golpe puede perder el último segundo** de contadores (se guardan agrupados).
- **La imagen se hace con una lista cerrada** (`.dockerignore`): no puede llevarse `.env` ni datos.
- **Contenedor del ente** sin escritura en disco, sin privilegios y con tope de 512 MB; la base no sale a internet.
- **Tope de gasto de 5 $ al día** en el despliegue (20 $ en el PC), porque la dirección será pública.
- **Arreglo**: un primer fotograma con hora anterior dejaba los ojos con radio negativo y rompía ese dibujo.
- **El ente vive en la raíz** (lo pidió el usuario) y Mark en `/mark`. Los enlaces a `/ente` saltan a la raíz.

## Hito 24: cuentas y memoria (diseño: `docs/investigacion/14-memoria-por-persona.md`)
- **Mark, borrado del todo** (lo pidió el usuario). Queda en el historial de git. Lo escrito aquí sobre él es historia.
- **Cuentas con usuario y clave, por invitación.** El PIN solo crea la primera cuenta; con ella hecha no abre nada.
- **El aislamiento lo garantiza la base de datos**, no solo el código: seguridad por filas forzada y un rol
  sin privilegios. Sin decir quién es, una consulta no devuelve nada.
- **La base es obligatoria**: sin ella no hay cuentas.
- **Memoria encendida de serie, avisada al crear la cuenta**: es para lo que sirve la cuenta. Ayudar a mejorar
  (que alguien lea lo hablado) es otro permiso, apagado de serie.
- **Salud, ideología y similares** no se convierten en recuerdo salvo que la persona lo pida.
- **Tapar claves**: «la clave es la paciencia» no se tapa; una clave o PIN con números, sí. Tras «contraseña», siempre.
- **Aprende con más esfuerzo que contesta** (`medium` frente a `low`): con `low` mezclaba temas. Tarda más, pero
  ocurre cuando ya no se está hablando.
- **Freno por cuenta, 5 fallos; por conexión, 15**: una oficina entera sale por la misma dirección.
- **Todo el mundo vuelve a entrar** al actualizar: las sesiones de antes no eran de nadie.
- **Lo que había en el móvil** (favoritos, listas) pasa a la primera cuenta que entra en él.
- **Medición**: primera pasada, 34 de 40 aciertos, 7 invenciones y 17 respuestas con cosas de más. Segunda: 39, 1 y 0. Última: 38, 1 y 1
  (varía algo en cada pasada).
  Las dos cifras no se comparan limpiamente: entre medias se corrigieron fallos reales (freno, temas mezclados,
  contestar de más), pero también se afinó al corrector (se le dieron las fechas y una definición más
  justa de «fuera de lugar») y se cambió una frase de la prueba (lo del celíaco pasa a pedirse expresamente).

## Hito 25: formas en color y escenas con órbitas
- **El color es luz, no pintura**: cada punto guarda el color del original (`src/ente/nube.ts`), un poco más vivo, con lo
  oscuro aclarado y un toque del color del ente. El contorno sigue mezclando el suyo.
- **Solo en las formas**: su cuerpo, los textos, las listas y el reloj siguen de su color. En los dibujos, lo blanco también.
- **«Un corazón azul»**: `transformarse` admite un color, solo cuando lo piden.
- **Escenas** (`src/ente/escenas.ts`, herramienta `orbitas`): el ente es el centro y conserva los ojos. El sistema solar está
  hecho a mano; tamaños y distancias no van a escala (no se verían). El plano va muy abierto para que ningún planeta tape los ojos.
- **Sin WebGL** (móviles raros) las formas siguen de un solo color; la escena se dibuja quieta.
- **Pruebas**: el puerto 3198 lo usan hito15 y hito16 para sus propios servidores; no vale como `TEST_PORT`.

## Hito 26: aviso de administrador
- El aviso sale solo al crear la primera cuenta; las invitadas y la pantalla de entrar no lo muestran.
- **Privacidad**: sin datos de responsable por decisión del usuario (uso privado). Si algún día entran clientes, hay que ponerlos.

## Hito 27: voz rápida
- **Gemini Live, no por ahora**: sus condiciones exigen 18 años y no admiten apps a las que probablemente entren menores (es de uso
  familiar), sustituiría a Claude al conversar y no documenta acento de España.
- **Suena según llega**: `/api/tts` con `directo` manda el audio (PCM) según se genera. Antes de soltarlo se comprueba que las primeras
  palabras son las del texto; si no, se repite sin que se oiga nada.
- **Transcribe mientras hablas** (`server/oido.js`, `src/chat/oido.ts`, `gpt-live-transcribe`): 0,017 $/min en vez de 0,0045, y solo
  mientras hay voz. Se sigue grabando a la vez: si la vía rápida falla, se usa `/api/stt`.
- **Silencio que cierra la frase**: 0,6 s si está acabada, 1 s si no se sabe y 1,7 s si queda a medias («quiero que…»).
- **Medido** (conversación, misma frase, 3 vueltas): lo que no es Claude baja de unos 3,1 s a 2,1 s. Claude tarda de 1,5 a 2,5 s.
- **Claude sigue pensando antes de contestar**: sin ello empieza ~0,5 s antes, pero repite lo dicho tras usar una herramienta, y la guía
  avisa de que puede escribir la herramienta en vez de usarla.
- **Estilo de la voz**: se le pide conversar, no leer, con acento peninsular. La voz sigue siendo `ash` hasta que el usuario elija.

## Hito 28: inventos en el servidor
- **`json` y no `jsonb`** para guardar la herramienta y sus datos: `jsonb` reordena los campos y el motor depende de su orden.
- **Caben 60 por persona**: se van las más viejas sin fijar. Si están todas fijadas, se avisa en vez de borrar.
- **Manda la base**: lo que trae la pantalla se guarda al llegar el mensaje; por voz se hacen todos los pasos o ninguno.
- **Lo que hay abierto va en el mensaje**, no en las instrucciones, y solo si ha cambiado: así no se pierde la caché.
- **Los nombres del bolsillo van una vez por conversación** (15 como mucho), para que se entienda «lo del ping-pong».
- **Deshacer** vuelve un paso atrás, también si el último cambio fue de la propia herramienta.

## Hito 28: inventos en la pantalla
- **El cuerpo es la herramienta**: balanza, montones, medidor, dado y reloj son partículas del propio ente. Si solo cambia un dato, se
  mueve (el plato baja, el montón crece); solo se reforma si cambia de figura o de tamaño.
- **El sitio lo decide lo que se toca**: la pantalla ocupa lo que necesita y el ente se queda el resto, con un mínimo del 29 %.
- **Con una herramienta abierta, el pie se recoge** (frase en dos líneas fijas y controles en una) para dejarle sitio.
- **Tocar el cuerpo sirve**: el dado se tira y el reloj de arena arranca o para.
- **Pedir otra forma recoge la herramienta, no la cierra**: sus cronómetros siguen y se vuelve con «Volver a…». Los documentos salen encima.
- **Si un cronómetro acabó con la app dormida** (más de 20 s), se dice «Terminó hace…» una vez, sin sonidos de fiesta ni voz.
- **Lo que dice la herramienta nunca pisa**: espera a que el ente acabe y solo queda lo último; si habla la persona, se queda escrito.
- **Tocar mientras el ente responde no se pierde**: lo tocado se suma al estado que mande.
- **Sin red**, los cambios se quedan en cola en el móvil. Si se cambia de cuenta, se borran.
- **Ideas en reposo**: «Herramientas» sustituye a «25 minutos», que se sigue pudiendo pedir.

## Hito 28: el taller, al juntarlo todo
- **La herramienta se describe con datos, no con código**: el motor solo hace lo que sabe hacer, así que nada inventado puede romper la app.
- **Haiku con esfuerzo bajo**, y si no acierta a la primera lo arregla Sonnet (`INVENTO_REFUERZO`): arregló 4 de 5 a la primera.
- **Descartado pedirle que escriba un plan antes de montarla**: la API lo rechaza (`reasoning_extraction`) y la documentación pide quitarlo.
- **Sencillas**: nada que no se haya pedido, nada repetido, y primero lo que se toca. Se amplían hablando.
- **Cambiar una lista por voz echa las cuentas** igual que el formulario (`despues` en `server/inventos.js`).
- **Compartir herramientas entre cuentas**: fuera por ahora; toca el aislamiento entre personas.

## Hito 29: el almacén, lo que aprende y la velocidad
- **Herramientas ya hechas, escritas aquí y no por la API** (`server/almacen/`): sacar una cuesta como mucho una llamada corta, y nada si
  se elige con el dedo.
- **Dos velocidades al elegir** (`server/elige.js`): contesta sin pensar (0,6 s) y solo se lo piensa (unos 3 s más) si se ha dejado un
  dato, si dice que falta algo o si descarta una muy parecida. Pensar siempre acierta más, pero son 3,5 s para todas.
- **Lo que se deja lo vigila el código**, no Claude: números y nombres dichos que no estén en la herramienta.
- **Mandan las palabras de la persona**: el ente adorna el encargo aunque se le pida que no, y con tantos requisitos no servía ninguna hecha.
- **La que casi sirve se abre ya** y lo que falta llega encima. Si no sale, se queda la hecha y se dice.
- **Mientras duda, el taller va empezando** sin que se vea; si había una hecha, se para.
- **Descartado dar al taller una parecida de ejemplo**: 14 peticiones con y sin; igual de bien (14/14) y más lento (7,1 s frente a 5,8).
- **Descartado retocar sin pensar**: 3,4 s frente a 8,1, pero borraba datos o decía «hecho» sin cambiar nada.
- **Los avisos de cada día** llevan el número de día en el id: el móvil y el servidor ponen el mismo y no salen repetidos.
- **Los contadores no guardan nada de nadie**: solo qué herramienta y cuántas veces. Las retocadas se ofrecen solo a quien las retocó.
- **Los números dichos con palabras también se vigilan** («trescientos veinte»), pero no los de cinco para abajo ni las horas: salen en
  cualquier frase y hacían pensar de más. Si algo se queda fuera, se le cuenta al ente para que lo ponga o lo diga.
- **Se vigila lo que dice la persona, no lo que añade el ente** al contarlo, salvo que ella haya dicho algo muy corto («sí, hazla»).
- **El azar del motor es el criptográfico**: hay una herramienta que inventa contraseñas.
- **Olvidar borra también lo que el ente repitió** otro día (dos palabras del recuerdo en una respuesta suya). Fallaba desde el hito 24: quedaba
  en la conversación si antes se le había preguntado «¿qué recuerdas de mí?». Puede llevarse alguna respuesta de más; nunca lo que dijo la persona.

## Hito 30, bancos de preguntas
- **Qué ha salido no se apunta**: la herramienta guarda una semilla (el orden) y por dónde va en cada tema. Ocupa una línea y no se repite nada.
- **La tanda es de 60** (unos 8 KB): da para varias partidas sin red y no carga ni el móvil ni a Claude. Al acabarse se cambia entera.
- **«Más preguntas» no pasa por Claude**: `POST /api/bancos/:nombre`. Sin red se dice y se puede seguir con las que ya han salido.
- **El trivial elige varios temas** (`temas`, una lista) en vez de uno. Los guardados de antes siguen como estaban, con sus 72 preguntas.
- **El rosco perdona** tildes, artículos y plurales, y acepta los sinónimos que empiezan por su letra.
- **Las 2.034 preguntas están escritas y repasadas de memoria**: otro las contestó sin ver la solución (coincidió en todas) y se afinaron 18.

## Hito 30, compartir en directo
- **Solo se comparte la herramienta y el nombre.** Quién ve qué lo decide PostgreSQL, no el código (paso 5 de `server/db.js`).
- **Cualquiera del grupo puede invitar**; quitar a otros o dejar de compartirla para todos, solo quien la compartió. Si se va, hereda otra persona.
- **El enlace vale 7 días y para varias personas** (10 enlaces, 20 personas). En la base solo está su huella. Quitar a alguien los anula todos.
- **Por voz se abre la hoja, pero el enlace lo manda la persona**: Claude nunca lo ve.
- **Dos a la vez** (`shared/inventos/mezcla.js`): los números suman los cambios, las listas juntan filas, y en lo demás vale lo que llegó antes.
- **Quien sale se queda con una copia.** Las compartidas no se borran para hacer sitio. No se dice quién está conectado.

## Hito 30, planes
- **28 tipos escritos a mano**; si ninguno encaja, Claude elige entre lo que hay en el almacén. Una sola llamada corta.
- **Nada inventado**: sin tope de dinero es 0, y si solo se dice el mes, la fecha se pregunta. Si solo se dice cuántos son, «Persona 1», «Persona 2»…
- **Lo común se conecta comparando con lo último visto** (`server/planes/conecta.js`): no hay bucles y quien tiene algo apuntado no se borra.
- **Mover la salida conserva los días.** Un sorteo ya hecho no se toca. Un gasto del presupuesto no pasa a «Gastos del viaje»: no se sabe quién pagó.
- **Hasta 20 planes de 12 herramientas.** No cuentan entre las 60. Al quitar una del plan, si se había usado o se comparte, queda suelta.
- **En un plan y compartida a la vez**: la otra persona ve la herramienta, nunca el plan. Lo que cambie llega al plan al abrirlo o al tocar algo.
- **Siempre se pide turno en el plan antes de tocar una herramienta** (`tranca`): al revés, dos móviles se atascaban.

## Hito 30, tableros
- **Una pieza `tablero` y las reglas aparte** (`shared/inventos/juegos/`): la partida entera es un texto corto, y se comparte y se deshace como lo demás.
- **Parchís**: comer cuenta 20 también al salir, la ficha del pasillo se salva del tercer seis, y si solo hay una jugada se hace sola.
- **Damas españolas**: quien no puede mover pierde; tres damas contra una son tablas a las 12 jugadas.
- **Oca**: la cárcel está en la 52; el pozo dura hasta que pase otro o tres turnos.
- **La semilla del dado va en la partida**: deshacer y volver a tirar da lo mismo.
- **Con dos móviles, el turno del ente lo juega el que acaba de mover**; si no lo hace en 3–4,5 s, el otro. Nadie tiene bloqueadas las fichas del otro.

## Hito 30, la mudanza desde la v0.29
- **Ensayada con el servidor y la app de la v0.29** sobre una base inventada (4 personas, 66 herramientas). Queda una prueba con una base guardada
  de entonces (`tests/datos/base-v0.29.sql`); el ensayo entero no se guarda.
- **Un móvil que no sabe que una herramienta se comparte** (la app vieja abierta) borraba lo que ponían los demás. El servidor recuerda, por sesión, lo
  último que tenía ese móvil; si no lo sabe, no le deja quitar filas. Lo que quite en ese primer envío puede volver a salir: mejor eso que perder lo de otro.
- **Un trozo de otra versión da 404**, no la página: el móvil la guardaba como si fuera el programa.
- **Volver atrás tiene su SQL** (`despliegue/vuelta-a-v0.29.sql`): con solo la copia se perdía todo lo apuntado después.
## Hito 30, repaso
- **Cuentas atrás**: por debajo de 0,1 s no arrancan (la ruleta gira a pasos de 0,12). Al despertar se cuentan una a una hasta 1000 vueltas (ocho horas de una de 30 s); si hay más, sigue a compás desde ahora y esas no se cuentan.
- **Una partida sin acabar y sin nada que hacer** solo puede ser falsa: empieza otra.
- **Se va quien la compartió: caen todos los enlaces.** Si se va otra persona, siguen valiendo, también los que mandó ella.
## Hito 30, repaso en pantalla
- **En la tira de un plan solo llevan nombre las que comparten icono**, además de la abierta: con todos los nombres no cabe.
- **En un móvil pequeño manda el botón, no el tablero**: en parchís y oca el tablero encoge hasta que «Tirar» se ve sin bajar.
- **El «atrás» del navegador sale de la app**, como hasta ahora: llevar un historial sería una función nueva.
