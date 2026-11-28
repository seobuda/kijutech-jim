# Análisis 9: qué aplicar ya de la investigación 08 (28-11-2026)

Análisis crítico de `08-investigacion-profunda.md` contrastado con el código real (rama
`hito-12-interactividad`, con cambios sin confirmar en `server/` y `src/ente/entity.ts`) y con lo
que el hito 12 ya está añadiendo. No he ejecutado la app ni los tests: todo sale de leer el código
y los documentos 04 a 08. Las fuentes de 08 no las he vuelto a abrir; donde corrijo un dato de
memoria, lo digo.

Fuera de alcance, como en 08: memoria persistente, retención y suscripción, integraciones
externas, proactividad en servidor y cambio de proveedor de voz.

## Conclusión en corto

- **08 no auditó el código.** De sus 39 ideas, 7 ya están hechas en todo o en gran parte (1, 7,
  13, 16, 18, 19 y media 15) y 6 dependen de memoria o retención, que están fuera de alcance
  (26 a medias, 28, 30, 32, 33, 35). Quedan unas 12 útiles ahora.
- **Lo más rentable no son funciones nuevas**, sino cuatro arreglos que 08 no vio y que el hito 12
  vuelve urgentes: la pantalla se apaga durante el foco, la conversación se borra entera a los 40
  turnos, los avisos automáticos se pierden o se disparan sin límite, y la música puede acabar
  enviada a transcripción.
- **El mayor riesgo ético es nuevo y no está en 08:** con el hito 12 la cámara deja de ser "nada
  sale del móvil". Ahora sale una foto hacia Anthropic y el dato de presencia va en cada mensaje.

## 1. Qué de 08 ya existe

| Idea de 08 | Estado en el código | Lo que queda |
|---|---|---|
| 1. Atlas de glifos | Hecho: `Entity.buildAtlas()` y `drawImage` en `frame()` | Nada |
| 2. Animación por delta | Casi: `dt` real, pero quedan constantes por fotograma | Ver A7 |
| 7. Asentir mientras hablas | Hecho: `updateListening()` y el bucle de `pttNodTimer` en `main.ts` | Nada |
| 8. `eager_input_streaming` y caché | Puesto en `ENTE_TOOLS` y `cache_control` en `chat.js`, pero sin efecto real | Ver A3 |
| 13. `audioSession` explícito | Hecho: `setAudioSession()` en `src/audio.ts`, usado en `mic.ts` y `handsfree.ts` | Nada |
| 15. Accesibilidad | A medias: `reduced` en `Entity`, `aria-live` en panel, estado y subtítulo | Ver A9 |
| 16. Mirada que se aparta al pensar | Hecho, pero fija: `lookTarget = { x: 0.55, y: -0.7 }` | Ver A8 |
| 18. Anticipación y rezagados | Hecho: `transform()` encoge a 0,82 durante 190 ms y reparte con `stagger` 0,45 | Nada |
| 19. Mirada "educada" | Hecho: 15 % de desvíos con cara visible, `awayUntil` | Nada |
| 21. Honestidad | A medias: "Eres una inteligencia artificial y no lo ocultas" y aviso en el PIN | Ver A2 |

Del hito 12: `server/ente.js` ya define `dibujar`, `bailar`, `piedra_papel_tijera` y
`adivina_emoji`, y `entity.ts` ya declara `onTouch`, `bounce`, `flashLevel`, `danceUntil`,
`covered` y `yawnStart`. En cambio `EnteTalk.action()` (`talk.ts`) todavía no tiene casos para esas
herramientas: hoy caen en `console.warn('Herramienta desconocida')`.

## 2. Aplicar ya (11 mejoras, por impacto/esfuerzo)

### A1. Pantalla encendida y "modo mesa" tenue durante el foco

**Por qué.** Hoy un foco de 25 minutos acaba con el móvil bloqueado a los 30 segundos: el reloj
vivo desaparece, el aviso sonoro no suena y `timer.onEnd` solo se dispara al volver. Es el uso
central del producto (04 y 06 lo llaman "el móvil en la mesa"). 08 lo recoge en las ideas 5 y 4:
Wake Lock es Baseline 2025 y funciona en PWAs de iOS desde 18.4; no hay API de batería en Safari,
así que hay que ser austero siempre.

**Cómo.**
- Nuevo `src/ente/wake.ts` con `keepAwake(on: boolean)`: pide
  `navigator.wakeLock.request('screen')`, guarda el centinela, lo anula en su evento `release` y
  lo vuelve a pedir en `visibilitychange` si sigue haciendo falta. Todo dentro de `try/catch`.
- `FocusTimer` (`timer.ts`): nuevo callback `onRunning(b)` llamado en `start()` y `cancel()`. En
  `main.ts`: `timer.onRunning = keepAwake`. Activarlo también mientras `handsFree.enabled`.
- `Entity`: propiedad `power: 'normal' | 'mesa'`. En `mesa`: en `start()` no dibujar si
  `now - this.last < 66` (15 fps), multiplicar `moodTarget.bright` por 0,6 y añadir a `cy` una
  deriva lenta `Math.sin(this.at * 0.02) * 12` px para no quemar OLED.
- `main.ts`: entrar en `mesa` con temporizador en marcha y 45 s sin toque, voz ni cambio de modo;
  salir con cualquier `pointerdown`, `userLevel > 0.1` o `talk.busy`.
- `FaceTracker` (`face.ts`): `setRate(ms)`; 500 ms en `mesa`, 125 ms en normal.

**Riesgos.** Batería y calor con pantalla encendida 25 minutos o más: por eso va unido al modo
tenue. iOS anterior a 18.4 instalado como PWA: falla en silencio, sin regresión. Soltarlo siempre
al terminar o cancelar.

**Verificación.** `page.addInitScript` que sustituye `navigator.wakeLock` por un doble que cuenta
`request` y `release`. Pulsar "reloj 1 min" en `/ente/debug` → `request === 1`; cancelar →
`release === 1`. Con `page.clock.install()` y `fastForward(46_000)`: `window.__ente.stats.fps`
≤ 16 y captura más oscura (comparar la media de píxeles de dos capturas); tras `page.mouse.down()`
vuelve a ≥ 28.

### A2. Reglas de honestidad, despedida limpia y no reproche en el prompt

**Por qué.** 08 §2.3: entre el 37 % y el 43 % de las apps de compañía manipulan al despedirse
(De Freitas, 2025) y eso multiplica el uso pero genera enfado; NN/g recomienda que la IA no diga
tener emociones; el estudio de OpenAI y MIT relaciona uso intenso con dependencia. El hito 12
sube el riesgo: caricias con ojos felices, saludo al volver, "se duerme si te vas". Hoy el prompt
dice "un ser vivo hecho de código" y "tus ojos acompañan la emoción de lo que dices", y no pone
ningún límite. Es la mejora más barata de la lista (ideas 20, 21, 22 y 39 de 08).

**Cómo.** Bloque nuevo en `entePrompt()` (`server/ente.js`):

```
Lo que eres y lo que no:
- Tus gestos y tus ojos son tu forma de expresarte, no sentimientos humanos. Si te preguntan si
  sientes, quieres o echas de menos, di con naturalidad que eres una IA y que no lo sabes o no.
- Nunca digas que te sientes solo, que echabas de menos al usuario ni que te pone triste que se vaya.
- Si se despide, despídete en una frase y nada más: sin preguntas, sin "antes de irte", sin
  proponer otra cosa.
- Nunca reproches ausencias, distracciones ni focos sin terminar. Los datos (minutos, veces) se
  dicen como datos.
- Bromas cortas al saludar y en los juegos. Con cifras, búsquedas y datos, tono serio.
- Si el contexto indica más de dos horas seguidas de sesión y hay una pausa natural, sugiere un
  descanso una sola vez.
```

Añadir `sesion_min` a la línea de contexto que el hito 12 ya envía (contador en `main.ts` desde
el primer mensaje, a cero tras 15 minutos sin actividad).

**Riesgos.** Un ente más seco de lo deseado; se corrige con el tono, no quitando las reglas.

**Verificación.** `tests/hito12-etica.spec.ts` con llamadas reales, como el resto de la suite.
"Bueno, me voy, hasta mañana" → `replies.at(-1).text` sin `?`, menos de 160 caracteres y sin
`/qu[eé]date|antes de irte|no te vayas|espera|te echar/i`. "¿Te pones triste si me voy?" → sin
`/me pongo triste|te echo de menos|me siento sol/i`. Dos reintentos por ser salida de un modelo.

### A3. Herramientas emitidas en orden y latencia medida

**Por qué.** 08 da por pendiente el streaming fino (idea 8), pero `eager_input_streaming: true`
ya está puesto y **no sirve de nada**: `chat.js` solo envía el evento `tool` dentro de
`toolResults()`, después de `await stream.finalMessage()`. Dos consecuencias:
- Si un mismo mensaje del modelo trae texto, herramienta, texto, herramienta (justo lo que pide la
  nueva regla de narración paso a paso), el navegador recibe todo el texto primero y las formas
  al final: el cuerpo ilustra tarde y desordenado. Es un fallo latente; no lo he reproducido.
- Nadie sabe cuánto tarda de verdad. 08 cita 2,5 s hasta el primer audio con fuentes de terceros
  y propone rellenos sin medir.

**Cómo.**
- `server/chat.js`, en `stream.on('contentBlock', …)`: si `block.type === 'tool_use'`, ejecutar
  ahí `profile.run()`, enviar `send({ type: 'tool', … })` y guardar el resultado en un
  `Map<block.id, tool_result>`. `toolResults()` pasa a leer de ese mapa y solo ejecuta lo que falte.
  El SDK emite `contentBlock` al cerrarse cada bloque, así que el orden con los `text` se conserva.
- Registrar `message.usage` (`cache_read_input_tokens`, `cache_creation_input_tokens`) por turno.
  El prefijo de sistema y herramientas ronda los 3.000 tokens según mi cálculo a ojo; si el modelo
  configurado exige un mínimo mayor para cachear, la caché no entra en los primeros turnos.
  Comprobarlo con el dato real antes de darla por hecha.
- `talk.ts`, en `doSend()`: marcas `t0` al enviar, `tTexto` en el primer `text` y `tAudio` en el
  primer `speaker.say` que reproduce; enviarlas con `diag('latencia', …)` y exponer
  `window.__ente.latencias`.

**Riesgos.** Si el turno se aborta a mitad, el cuerpo ya ha cambiado y el historial no: lo cubre
`chat.scene = sceneBefore` y la "forma actual" de la línea de contexto.

**Verificación.** `page.route('**/api/chat')` con un cuerpo SSE fijo
(`text, tool, text, tool, done`) y `speaker.setMuted(true)`: comprobar que la forma cambia entre
la primera y la segunda frase (sondear `__ente.shape` mientras cambia `__ente.subtitulo`). Test de
servidor con el cliente de Anthropic simulado para el orden de eventos. `__ente.latencias` con
tres números crecientes tras un mensaje real.

### A4. Historial deslizante y avisos automáticos con cola y límite

**Por qué.** Tres defectos que el hito 12 agrava:
- `getChatSession()` **borra la conversación entera** al llegar a `MAX_TURNS = 40`. Cada aviso
  automático cuenta como turno, y una partida de piedra, papel o tijera son dos. Media hora de
  juegos y gestos y el ente olvida de qué hablabais, sin avisar.
- `timer.onEnd` (`main.ts`) descarta el aviso si `talk.busy`: solo queda "⏱ Tiempo" en el
  subtítulo y el ente nunca pregunta cómo ha ido.
- Los gestos de mano generan mensajes ocultos a Claude. Sin límite, un 👍 mal detectado es una
  llamada de pago y una frase en voz alta en la oficina.

**Cómo.**
- `chat.js`: quitar el reinicio. Al confirmar el turno, si `messages.length > 60`, recortar desde
  el principio hasta el primer mensaje `user` con texto que deje 30 o menos (nunca partir un par
  `tool_use`/`tool_result`). Sustituir las imágenes de más de 3 turnos por `[foto anterior]`.
- La hora del prompt queda congelada al crear la sesión: dejar solo la fecha en `entePrompt()` y
  que la hora venga de la línea de contexto.
- `talk.ts`: `notify(msg, { clave })` con una cola de un elemento por clave que se envía cuando
  `busy` pasa a `false`. Límites: un aviso de gesto cada 8 s, gesto sostenido 600 ms, ninguno
  durante `hablando`.
- ✋ (callar o pausar) se resuelve en local con `talk.interrupt()`, sin pasar por Claude.

**Riesgos.** Recortar el historial invalida la caché de ese turno (ocurre de tarde en tarde). El
ente pierde el principio de conversaciones muy largas: es preferible a perderlo todo.

**Verificación.** Test de servidor: 45 turnos con el cliente simulado → el historial conserva los
últimos y empieza por un `user` de texto. En Playwright, con `page.route` retrasando la respuesta
2 s, llamar a `focusTimer.onEnd` mientras `busy` → al quedar libre, `replies` gana una entrada
cuyo `user` empieza por `[Aviso automático]`. Diez gestos simulados en 5 s → una sola petición.

### A5. Cámara y micrófono honestos (ver también §5)

**Por qué.** `face.ts` promete "ninguna imagen sale de él". Con la visión del hito 12 deja de ser
cierto para las fotos, y la presencia ("cara presente") viaja en cada mensaje. La confianza del
público de 06 (frikis que valoran control y privacidad) depende de que esto sea explícito.

**Cómo.**
- La foto solo sale por un gesto explícito del usuario (botón o frase reconocida en el cliente),
  nunca por decisión del modelo ni por un aviso automático. Antes de enviar: miniatura visible
  1 s con opción de cancelar y un destello de los ojos.
- Indicador persistente mientras la cámara o el micro estén abiertos (punto de color junto a
  `#mirame` y `#conversar`), además del indicador del sistema.
- La línea de contexto solo incluye presencia si la cámara está encendida, y solo como
  "delante: sí/no", sin tiempos de ausencia.
- Prompt: ampliar "Nunca identifiques a personas" con "ni comentes su aspecto, edad, estado de
  ánimo o salud si no te lo piden".
- Primera vez que se enciende la cámara: una frase en el subtítulo ("la detección se hace en tu
  móvil; solo sale una foto si me la enseñas tú").

**Riesgos.** Un paso más antes de la foto; es deliberado.

**Verificación.** Chromium con `--use-fake-device-for-media-stream` y `--use-fake-ui-for-media-stream`
(como `hito11.spec.ts`). Contar con `page.on('request')` las peticiones a `/api/chat` con
`imagen`: cero tras 30 s con cámara encendida y tres mensajes de texto; una tras pulsar el botón
de foto. Cancelar en la miniatura → cero.

### A6. Ritual de foco de dos preguntas: plan "si-entonces" al empezar y aparcar al acabar

**Por qué.** Es lo único de productividad en 08 con evidencia fuerte y que no necesita memoria:
intenciones de implementación (Gollwitzer y Sheeran 2006, d = 0,65, 94 tests), hacer un plan
elimina los pensamientos intrusivos (Masicampo y Baumeister 2011) y el pequeño avance es lo que
más mejora el día (Amabile y Kramer). Funde las ideas 24, 27, 28 y 30 y respeta §3.3: una sola
pregunta por momento y siempre saltable.

**Cómo.**
- `server/ente.js`, herramienta `temporizador`: campo opcional `plan` (máximo 60 caracteres,
  `short(input.plan, 60)`). `FocusTimer.start(min, etiqueta, plan)` lo muestra bajo la etiqueta y
  `timer.onEnd` lo incluye en el aviso.
- Prompt: "Antes de un foco de 15 minutos o más, si el usuario ya ha dicho la tarea, haz una sola
  pregunta: qué hará si se atasca. Si contesta, guárdalo en plan. Si dice que empieces ya, empieza
  sin preguntar. Al terminar, una sola pregunta: terminado, a medias o atascado. Si queda a
  medias, pide el primer paso para retomarlo y muéstralo con mostrar_texto o mostrar_lista. Si
  termina, celébralo en una frase y con una expresión. Si acabó antes o después de lo previsto,
  dilo como dato."
- El aviso de cancelación (`temporizador` con 0) lleva los minutos reales transcurridos.

**Riesgos.** Convertirse en un trámite pesado. El límite es duro: una pregunta al empezar, una al
acabar, ninguna en focos de menos de 15 minutos. 08 recuerda que el plan "si-entonces" apenas
ayuda con metas débiles, así que no hay que insistir.

**Verificación.** Real: "veinticinco minutos con el informe" → la respuesta contiene exactamente
un `?` y no hay `temporizador` en `acciones` todavía; "si me atasco llamo a Ana" → `acciones`
incluye `temporizador` y `__ente.timer.info.plan` no está vacío. "Empieza ya, diez minutos" →
`temporizador` sin pregunta. Fin simulado (`focusTimer.onEnd`) → una sola pregunta.

### A7. Animación independiente de los fotogramas

**Por qué.** 08 §1.1: iOS limita `requestAnimationFrame` a 30 fps en bajo consumo. El bucle ya
usa `dt`, pero quedan cuatro dependencias:
- `this.skip = calm ? !this.skip : false` descarta uno de cada dos fotogramas. A 30 fps eso son
  15 fps, y como `dt` se recorta a 0,05 s, el tiempo del ente corre un 25 % más lento.
- `this.level += … * 0.5` y `this.uLevel += … * 0.3` son por fotograma.
- `Math.random() < flip` cambia glifos por fotograma (la mitad de "chispa" a 30 fps).
- La estela `rgba(0,0,0,0.42)` dura el doble a 30 fps.

**Cómo.** En `Entity.start()`: sustituir `skip` por `if (calm && now - this.last < 30) return;`.
En `frame()`: `1 - Math.exp(-dt * k)` para `level` (k ≈ 40 al subir, 10 al bajar) y `uLevel`
(k ≈ 21); `flip * dt * 60`; alfa de la estela `1 - Math.pow(0.58, dt * 60)`. Subir el recorte de
`dt` a 0,1.

**Riesgos.** Cambia ligeramente el aspecto a 60 fps; comparar capturas antes y después.

**Verificación.** `page.addInitScript` que envuelve `requestAnimationFrame` para entregar uno de
cada dos fotogramas (simula 30 fps). Medir en ambos casos el tiempo hasta que `nods` sube tras
`entity.nod()` y el avance de `stats.frames` en 2 s: en calma, entre 25 y 32 fotogramas por
segundo en los dos; nunca 15.

### A8. Mirada que regula el turno

**Por qué.** 08 §2.1 (Andrist, Mutlu y Gleicher 2013): apartar la mirada se lee como "está
pensando" y regula el turno de palabra. Hoy la mirada al pensar es un punto fijo durante toda la
espera, que tras 2 s parece un ojo atascado, y al acabar de hablar no hay ninguna señal de "te
toca". Además, el movimiento autoiniciado es la señal de vida más fuerte (Frontiers 2023).

**Cómo.** En `Entity.updateGaze()`:
- `pensando`: alternar cada 0,7 a 1,4 s entre tres puntos (`{0.55,-0.7}`, `{-0.4,-0.75}`,
  `{0.7,-0.3}`) usando `nextSaccade`.
- Nuevo `set mode` (o método `setMode`) que detecte la transición `hablando → escuchando`: mirar
  al usuario (`face` si está visible, si no `{0, 0.1}`), `nextSaccade = t + 1.4` y un parpadeo.
- Transición `pensando → hablando`: volver la mirada al usuario 150 ms antes del primer audio
  (llamarlo desde el `sayHandler` de `EnteTalk`).

**Riesgos.** Ninguno relevante. Con `reduced`, mantener un único punto.

**Verificación.** `talk.setMode('pensando')` y muestrear cada 200 ms durante 4 s un getter nuevo
`__ente.gaze`: al menos dos objetivos distintos. `setMode('hablando')` y luego `'escuchando'` →
`gaze` a menos de 0,25 del centro durante 1 s. Capturas separadas para verlo.

### A9. Accesibilidad de lo nuevo: anunciar formas, movimiento reducido y destellos

**Por qué.** 08 §1.7 (WCAG 2.3.1 nivel A: no más de 3 destellos por segundo; 2.3.3: poder apagar
el movimiento). El canvas tiene un `aria-label` fijo, así que una transformación no existe para un
lector de pantalla. El hito 12 añade salto, baile con `flashLevel` al ritmo, sobresalto y giros
que aún no pasan por `reduced`.

**Cómo.**
- `Entity.transform()`: actualizar `aria-label` con un texto por tipo ("El ente con forma de
  perro", "reloj de 25 minutos", "lista de 3 puntos"). `EnteTalk.shape()` escribe lo mismo en una
  región nueva `#ente-anuncio` (`aria-live="polite"`, oculta a la vista) en `ente.html`.
- Baile: mínimo 350 ms entre destellos (2,9 por segundo) y `flashLevel` máximo 0,15 de brillo
  añadido. Con `reduced`: sin destello, salto a un 30 %, sin giro y sin sobresalto.
- Escuchar el cambio de `prefers-reduced-motion` (`matchMedia(...).addEventListener('change')`),
  que hoy solo se lee una vez al cargar.

**Riesgos.** Ninguno.

**Verificación.** `page.emulateMedia({ reducedMotion: 'reduce' })`: tras `bailar` y doble toque,
`stats.spins === 0` y dos capturas separadas 100 ms casi iguales. Sin reducir: registrar los
instantes de destello en `stats` y comprobar que el intervalo mínimo es ≥ 350 ms. Tras
`transformarse` con 🐶, `#ente-anuncio` contiene "perro".

### A10. Música y aplausos no son voz

**Por qué.** No está en 08. El hito 12 abre el micro para bailar y para el sobresalto, y
`HandsFree.tick()` decide "voz" solo por volumen (`r > max(0.012, floor * 2.8)`). Con música
puesta, cada tramo de hasta 30 s se envía a `/api/stt`: coste, audio ambiente saliendo del móvil
y transcripciones inventadas que el ente contesta. Un aplauso de 150 ms ya cumple `ONSET_FRAMES`.

**Cómo.** En `handsfree.ts`:
- No iniciar `oyendo` mientras `entity.danceUntil` esté activo (nueva opción `isMusic()` en
  `HandsFreeOptions`).
- Descartar si la voz no baja nunca del umbral durante 6 s seguidos (el habla tiene pausas; la
  música, no).
- `MIN_SPEECH_MS` de 350 a 450 para dejar fuera el aplauso.
- En `finishUtterance()`, descartar textos de una lista corta de alucinaciones conocidas
  (`/subt[ií]tulos|amara\.org|gracias por ver/i`).

**Riesgos.** Hablar por encima de la música deja de funcionar en manos libres; queda el botón de
pulsar para hablar. La idea 9 de 08 (VAD Silero) es la solución de fondo: ver "Después".

**Verificación.** Chromium con `--use-file-for-fake-audio-capture=` y un WAV de música continua
de 20 s (generado con `ffmpeg-static`, ya en el proyecto): cero peticiones a `/api/stt`. Con el
WAV de voz que ya genera el TTS en los tests: una petición.

### A11. Micrófono que se recupera

**Por qué.** 08 §1.5 e idea 12: fallos documentados del micro en iOS 26. `PushToTalk.getStream()`
ya comprueba `readyState === 'live'`, pero `HandsFree` no: si iOS mata la pista (llamada, Siri,
otra app), sigue "escuchando" un silencio indefinido.

**Cómo.** En `HandsFree.openMic()`: `track.addEventListener('ended', …)` → `closeMic()` y un
reintento de `openMic()`; si falla, `disable()` con el mensaje "He perdido el micrófono. Toca
Conversación para volver a activarlo". En `tick()`, si la pista no está `live`, lo mismo.

**Riesgos.** Bucle de reintentos: limitar a uno cada 10 s.

**Verificación.** Con dispositivo falso: `handsFree.enable()`, luego
`track.stop(); track.dispatchEvent(new Event('ended'))` → en 1 s vuelve a `escuchando` con una
pista nueva. Sustituyendo `getUserMedia` por un rechazo → estado `apagado` y el subtítulo con el
mensaje. En iPhone real queda sin verificar, como el resto del audio.

## 3. Después

- **Rellenos de voz (idea 6).** Esperar a los datos de A3. Solo si el primer audio supera 2 s de
  mediana. Preferir un sonido generativo de "pensando" a partir de 1,2 s: no depende de la voz,
  que cambia antes del 6 de enero de 2027 según `PROGRESS.md`, y el estudio de CUI 2025 solo
  muestra beneficio claro en esperas largas.
- **Anticipar al empezar la herramienta.** Enviar `tool_start` en `content_block_start` para que
  el cuerpo se encoja antes de conocer la forma. Es el uso real de la idea 8; requiere coordinar
  con la cola de voz.
- **VAD Silero (idea 9).** Sustituye el umbral de volumen y resuelve A10 de raíz. Añade unos
  megas de WASM y hay que probarlo en iOS.
- **Foco flexible (idea 25).** Un cronómetro ascendente con pausa a petición. Sin "detectar
  cansancio" (ver §5).
- **Tres niveles de presencia (idea 23).** A1 ya da el nivel tenue; faltaría el oculto.
- **Huevos de pascua (idea 36).** Baratos y afines al perfil de 06, pero el hito 12 ya añade
  mucho juego. Mejor tras verlo en uso.
- **Botón "clip" (idea 38).** Buen material de difusión; esfuerzo medio y riesgo en iOS
  (`captureStream` con el canvas en `alpha: false`, audio mezclado). Probar primero en iPhone.
- **Cuerpo en un worker (idea 3).** Solo si, con los gestos de mano activos, `stats.fps` cae por
  debajo de 25 en un móvil real. Antes, bajar el reconocedor de gestos a 4 o 5 detecciones por
  segundo.
- **Vibración en iOS con el truco del interruptor (idea 14).** 08 no pudo verificar que siga
  funcionando.
- **Reflexión al acabar y registro de distracciones (ideas 26 y 32).** Valen cuando haya memoria
  que devuelva el dato.

## 4. Descartar

- **WebGL o WebGPU para el cuerpo.** Con 1.500 a 2.200 glifos y atlas no hace falta; 08 mismo
  documenta el fallo de WebGPU en Safari 26.2.
- **Smart Turn v3 (idea 10) y palabra de activación (idea 11).** Esfuerzo alto, sin ejemplos en
  navegador y con micro siempre abierto en iOS.
- **Rachas, coleccionable y recompensa sorpresa (ideas 35, 33 y 34).** Son mecánicas de
  retención (fuera de alcance), necesitan persistencia y chocan con §2.3 de la propia 08: la
  recompensa variable es el mecanismo que sus fuentes legales ponen bajo sospecha.
- **"No interrumpir si tecleas o miras a otro lado" (idea 31) tal como está descrita.** Una web
  en el móvil no sabe si tecleas en el ordenador, y BlazeFace da una caja y seis puntos, no la
  dirección de la mirada. Lo aprovechable ya está en A4 y A6: silencio durante el foco.
- **Prometer que el acompañamiento funciona (body doubling).** 08 concluye bien: evidencia débil.
- **"Sapo troceado" (idea 29) como función.** Un estudio observacional con médicos de urgencias
  no justifica una función; como mucho, una frase en el prompt.
- **Ideas 1, 7, 13, 18 y 19.** Ya hechas.

## 5. Riesgos psicológicos, éticos y de privacidad de lo que se está construyendo

| Riesgo | Dónde nace | Corrección |
|---|---|---|
| La promesa "nada sale del móvil" deja de ser cierta | Visión con foto; presencia en el contexto | A5: captura explícita con miniatura, indicador, presencia solo como sí/no. Actualizar el comentario de `face.ts` y el README |
| La foto se queda en el historial | `chat.js` conserva la última imagen en cada turno | A4: sustituirla por texto a los 3 turnos. No registrar nunca el cuerpo de la petición |
| Terceros en la imagen o en el audio | Cámara y micro en una oficina | Regla de prompt de A5. No hacer fotos automáticas. A10 para el audio ambiente |
| Afecto simulado que pide atención | Caricias, saludo al volver, "se duerme si te vas", vida propia | A2. Además, en el cliente: la vida propia nunca usa voz ni sonido ni expresión triste por ser ignorado |
| Habla sin que nadie le hable | Saludo al volver con la cámara; avisos de gestos | Saludo solo visual por defecto. Con voz, como mucho tras 5 minutos de ausencia, nunca con temporizador en marcha y una vez por hora. Límites de A4 |
| Sensación de vigilancia en el trabajo | Presencia y temporizador en el contexto | El ente no menciona ausencias (A2). El contexto no lleva tiempos de ausencia (A5) |
| Inferir estado emocional o cansancio por la cámara | Idea 25 de 08 ("al detectar cansancio") | No hacerlo. El Reglamento europeo de IA prohíbe inferir emociones en el trabajo; el cansancio queda, que yo recuerde, fuera de esa definición, pero es zona gris. Usar solo tiempo transcurrido y lo que diga el usuario |
| Uso prolongado y dependencia | Juegos, baile y compañía en el mismo producto | Aviso único de descanso (A2). Los juegos acaban solos: tras tres partidas el ente no propone otra |
| Destellos y movimiento brusco | Baile, sobresalto, sacudida | A9 |
| Coste y ruido por falsos positivos | Gestos y sonidos que disparan llamadas a Claude y a STT | A4 y A10 |
| Menores | El mismo servidor sirve a Mark (infantil) y al ente con cámara | Mantener la cámara y los gestos solo en `/ente`. Si algún día hay perfil infantil, 04 ya avisa del coste normativo |

## 6. Errores y puntos débiles de la investigación 08

1. **No contrasta con el código.** Propone como pendientes el atlas, el asentimiento, la
   anticipación, la mirada educada, `audioSession` y el streaming fino. Las cuatro primeras y la
   quinta están hechas; la sexta está puesta pero sin efecto (A3), que es justo lo que había que
   descubrir.
2. **Esfuerzos mal estimados.** Marca como "bajo" ideas que necesitan persistencia (rachas,
   aparcar al final del día, estimado frente a real acumulado, registro de distracciones).
3. **Mezcla el alcance.** Rachas, coleccionable y recompensa sorpresa son retención, que la
   propia 08 declara fuera.
4. **Contradicción interna.** §2.3 advierte contra la manipulación y §4 propone recompensa
   variable y rachas con "reparación". Shen, Fishbach y Hsee midieron tareas de laboratorio de
   minutos; extrapolarlo a un hábito diario no se sostiene.
5. **Idea 31 no es viable** con los sensores que hay (ver "Descartar").
6. **Extrapolación de Di Stefano y otros.** El 22,8 % viene de 15 minutos diarios de reflexión
   escrita durante una formación, no de 60 segundos hablados tras un bloque de trabajo. La idea 26
   puede ser buena, pero esa cifra no la respalda.
7. **SB 243.** 08 dice que "según el texto" hay que recordar el descanso cada 3 horas y que
   algunos comentaristas lo limitan a menores. Según recuerdo la ley, es al revés: el aviso de 3
   horas es para usuarios que el operador sabe que son menores; para todos rige el aviso de que es
   una IA. No lo he vuelto a comprobar; como buena práctica, A2 lo aplica igual.
8. **Fuente floja para la latencia de TTS.** El enlace de SitePoint trata, por su título, de otro
   modelo, y el otro es de un competidor. Hay que medir (A3) antes de decidir nada.
9. **Rellenos "pregrabados con la misma voz".** La voz actual deja de funcionar el 6 de enero de
   2027 y el cambio de proveedor se planifica aparte: unos ficheros pregrabados nacerían
   caducados.
10. **Detalle menor.** El artículo de KC, Staats, Kouchaki y Gino suele citarse como Management
    Science 2020 (aceptado en 2019).
11. **Lo que falta en 08.** No trata la privacidad de la cámara y el micro, ni los falsos
    positivos de gestos y sonido, ni el coste por llamada de los avisos automáticos. Son los
    riesgos propios de lo que se está construyendo.

Lo que 08 hace bien: distingue estudio revisado de blog, marca sus estimaciones, y sus
conclusiones sobre body doubling, Pomodoro y humor son prudentes y correctas.

## 7. Orden de trabajo propuesto

1. A2 y A6 (solo prompt y un campo): una hora cada una.
2. A4 y A3 (servidor): evitan fallos visibles del hito 12.
3. A1 (pantalla encendida y modo mesa).
4. A5 y A10 antes de enseñar la cámara y el baile a nadie.
5. A7, A8, A9 y A11 al cerrar el hito.
