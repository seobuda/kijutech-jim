# Investigación 8: cómo mejorar el ente — tecnología, psicología, productividad y juego (28-11-2026)

Alcance: cómo mejorar "el ente" (PWA móvil con cuerpo de ~1500 glifos y dos ojos cápsula, Claude como
cerebro, TTS de OpenAI, micrófono, giroscopio, cámara y juegos). Queda fuera, porque se planifica
aparte: memoria persistente, retención y suscripción, conexión con herramientas externas,
proactividad en servidor y cambio de proveedor de voz.

Cómo leer esto:
- Cada hallazgo lleva su fuente enlazada. Si la fuente es un blog, un proveedor, un foro o una nota
  de prensa (no un estudio revisado), lo digo.
- Lo que es opinión o estimación mía va marcado como **[estimación]**.
- Leí sobre todo resúmenes y abstracts, no siempre el artículo completo. Si un dato no lo pude
  comprobar, lo digo.

---

## 1. Eje tecnológico

### 1.1 Rendimiento de la animación (Canvas 2D, WebGL, WebGPU, workers)

- **`fillText` es caro si se llama miles de veces por fotograma.** Un autor cuenta que incluso un
  ordenador de 16 núcleos "sufre" para pintar un par de miles de cadenas a 60 FPS en canvas
  ([canvas-fill-text-opt, GitHub](https://www.github.com/debevv/canvas-fill-text-opt)). Lo habitual
  es pintar cada glifo una sola vez en un canvas oculto (un "atlas") y luego copiarlo con
  `drawImage`, que es más rápido ([AG Grid, blog técnico](https://www.ag-grid.com/blog/optimising-html5-canvas-rendering-best-practices-and-techniques/);
  [doc de diseño de Skia](https://skia.googlesource.com/skia/+show/chrome/m119/site/docs/dev/design/text_c2d.md)).
  No encontré una comparativa reciente y rigurosa entre atlas y `fillText` en móvil.
- **Canvas 2D o WebGL.** Las fuentes son viejas o de foros y no coinciden. Para cientos o pocos miles
  de sprites, Canvas 2D suele bastar. Para muchos miles, WebGL con dibujo por lotes gana
  ([recopilación de benchmarks, GitHub](https://github.com/Shirajuki/js-game-rendering-benchmark);
  [Construct, blog del motor](https://construct.net/en/blogs/construct-official-blog-1/boosting-mobile-html5-game-791);
  [Bocoup](https://www.bocoup.com/blog/benchmarking-webgl-particle-effects)).
  **[estimación]** Con ~1500 glifos, Canvas 2D con atlas debería ir bien. WebGL solo compensa si
  queremos subir a 5.000–20.000 glifos o meter brillo y desenfoque por shader.
- **WebGPU ya está en Safari 26 (iOS 26)** ([web.dev](https://web.dev/blog/webgpu-supported-major-browsers)).
  Ojo: el motor Construct informó de un fallo en Safari 26.2 que hacía WebGPU "completamente
  inutilizable" para ellos en iOS y volvieron a WebGL
  ([resumen de búsqueda; informe en WebKit Bugzilla](https://bugs.webkit.org/show_bug.cgi?id=301627)).
  No comprobé si está arreglado. Conclusión: no apostar el cuerpo del ente a WebGPU sin un plan B.
- **OffscreenCanvas en un worker:** iOS Safari lo soporta con contexto 2D desde 16.4, y por completo
  desde 17 ([caniuse](https://caniuse.com/offscreencanvas);
  [web.dev](https://web.dev/articles/offscreen-canvas)). Hay informes de WebGL en workers que
  fallaba según la versión del sistema ([WebKit bug 253431](https://bugs.webkit.org/show_bug.cgi?id=253431)).
  Recomendación de las fuentes: comprobar `getContext` dentro del propio worker y mantener la
  alternativa en el hilo principal. Ventaja para nosotros: MediaPipe, el audio y la interfaz no
  "roban" fotogramas al cuerpo.
- **iOS limita `requestAnimationFrame` a 30 fps en modo de bajo consumo.** Es intencionado, según un
  ingeniero de WebKit ([WebKit bug 215745](https://bugs.webkit.org/show_bug.cgi?id=215745);
  [Popmotion](https://popmotion.io/blog/20180104-when-ios-throttles-requestanimationframe)).
  No hay forma oficial de evitarlo. Consecuencia: toda la animación tiene que depender del tiempo
  real transcurrido (delta), no del número de fotogramas.

### 1.2 Batería y pantalla encendida

- **La Battery Status API no existe en Safari.** La Compute Pressure API solo está en Chromium de
  escritorio ([web-features explorer](https://web-platform-dx.github.io/web-features-explorer/only-in/browsers/chromium);
  [MDN Compute Pressure](https://developer.mozilla.org/docs/Web/API/Compute_Pressure_API)).
  No podemos leer la batería en iOS: hay que ser austeros siempre.
- **Pantalla siempre encendida (Screen Wake Lock):** es Baseline 2025
  ([MDN](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API)). En PWAs instaladas en
  iOS estuvo roto hasta iOS 18.4, en marzo de 2025
  ([Progressier](https://progressier.com/pwa-capabilities/screen-wake-lock);
  [WebKit bug 254545](https://bugs.webkit.org/show_bug.cgi?id=254545)). Encaja con el móvil en la
  mesa: activarlo durante un foco y soltarlo al acabar.
- **MediaPipe (cara y manos):** no encontré datos de consumo ni de calentamiento en web. La
  documentación dice que en modo VIDEO procesa los fotogramas en orden
  ([Google AI Edge, Face Landmarker](https://developers.google.cn/edge/mediapipe/solutions/vision/face_landmarker/web_js)).
  Hay quejas de que la versión web responde peor que la de Android
  ([issue en GitHub](https://www.github.com/google-ai-edge/mediapipe-samples/issues/398)).
  **[estimación]** Pasar la cámara a 5–10 detecciones por segundo en reposo y pararla del todo
  durante un foco largo ahorrará batería sin que se note.

### 1.3 Latencia de voz percibida

- **Un estudio de CUI 2025** con agentes virtuales y LLM probó tres condiciones (sin relleno, relleno
  artificial y relleno natural) con varias esperas. Más de 4 s de espera empeora la experiencia, y
  los rellenos naturales ("mmm, a ver…") mejoran el tiempo de respuesta *percibido*, sobre todo con
  esperas largas. También recuerda que pasados unos 2 s la respuesta empieza a sentirse poco natural
  ([arXiv 2507.22352](https://arxiv.org/html/2507.22352v1);
  [PDF del grupo, UCF](https://www.eecs.ucf.edu/isuelab/publications/pubs/maslychmCUI25.pdf)).
- **Los rellenos largos salen caros:** una guía de un proveedor avisa de que un párrafo de relleno
  cuesta más tiempo del que tapa y provoca que el usuario interrumpa
  ([Picovoice, guía de proveedor](https://picovoice.ai/guide/voice-agents/voice-ux-latency-turn-taking/)).
- **Tiempo hasta el primer audio de `gpt-4o-mini-tts`:** un banco de pruebas de terceros lo sitúa en
  unos 2,5 s de media ([SitePoint, de terceros](https://www.sitepoint.com/gpt-5-4-mini-voice-ai-latency-game-changer/);
  [Gradium, de un proveedor competidor](https://gradium.ai/content/tts-latency-benchmark-2026)).
  OpenAI no publica una cifra ([guía oficial de TTS](https://developers.openai.com/api/docs/guides/text-to-speech)).
  No cambiamos de proveedor (fuera de alcance), así que lo que cuenta es *esconder* la espera.
- **Claude:** el streaming fino de parámetros de herramientas (`eager_input_streaming`) ya está
  disponible para todos y entrega los argumentos según se generan
  ([docs de Anthropic](https://platform.claude.com/docs/en/docs/agents-and-tools/tool-use/fine-grained-tool-streaming)).
  La caché de prompts reduce el tiempo de proceso de los prefijos que se repiten
  ([docs de Anthropic](https://platform.claude.com/docs/build-with-claude/prompt-caching);
  [guía de latencia](https://platform.claude.com/docs/en/test-and-evaluate/strengthen-guardrails/reduce-latency)).
  Para el ente esto significa que el cuerpo puede empezar a transformarse antes de que la herramienta
  llegue entera, y que el system prompt largo con la descripción de herramientas sale más barato y
  más rápido si se cachea.
- **Detectar el final del turno:** el silencio después de una frase acabada, una pausa para pensar o
  un "ajá" se parecen mucho para un VAD simple
  ([Picovoice](https://picovoice.ai/guide/voice-agents/voice-ux-latency-turn-taking/)).
  Smart Turn v3 de Pipecat es un modelo abierto (BSD-2) que decide por el audio si has terminado de
  hablar. Soporta 23 idiomas y ocupa 8 MB en ONNX int8
  ([GitHub](https://github.com/pipecat-ai/smart-turn);
  [Hugging Face](https://huggingface.co/pipecat-ai/smart-turn-v3)).
  No encontré a nadie que lo ejecute en el navegador. **[estimación]** Al ser ONNX debería correr
  con onnxruntime-web, pero hay que probarlo.

### 1.4 Detección de voz y palabra de activación en el navegador

- **VAD Silero en el navegador:** `@ricky0123/vad-web` ejecuta Silero con ONNX Runtime Web. Es la
  opción más usada; el paquete antiguo `@ricky0123/vad` está obsoleto
  ([GitHub ricky0123/vad](https://github.com/ricky0123/vad);
  [npm](https://npmjs.com/package/@ricky0123/vad)). Hay que indicarle dónde están los ficheros WASM
  y el modelo. Mejora el modo manos libres frente a un umbral de volumen: distingue voz de ruido
  (teclado, ventilador).
- **Palabra de activación:** hay ports comunitarios de openWakeWord a JS/WASM
  (`openwakeword-js`, `openwakeword-wasm-browser`) y una opción comercial, Porcupine Web
  ([pkgstats openwakeword-wasm-browser](https://www.pkgstats.com/pkg:openwakeword-wasm-browser);
  [Picovoice, blog del proveedor](https://picovoice.ai/blog/offline-voice-ai-in-a-web-browser/)).
  No comprobé su mantenimiento ni su licencia. Una palabra personalizada ("ente") requiere entrenar
  un modelo propio.
  **[estimación]** En iOS, tener el micrófono abierto todo el tiempo deja el indicador de micro
  encendido, gasta batería y además Safari corta el audio al bloquear el móvil. La palabra de
  activación solo tiene sentido con la pantalla encendida y como opción, no por defecto.

### 1.5 PWA en iOS (estado a finales de 2026)

- En iOS 26, todo lo que se añade a la pantalla de inicio se abre como app web por defecto. Las
  notificaciones push funcionan desde 16.4, pero solo con la app instalada y tras pulsar un botón
  ([MobiLoud, blog](https://www.mobiloud.com/blog/progressive-web-apps-ios);
  [notas de compatibilidad de Firt](https://firt.dev/notes/pwa-ios/)).
- **Micrófono en iOS 26:** hay varios informes de fallos. Uno dice que la captura de audio falla
  para siempre con `NotAllowedError` tras un reinicio de los servicios multimedia del sistema
  ([WebKit Bugzilla](https://bugs.webkit.org/show_bug.cgi?id=300990)). Otro, en un foro de Apple,
  habla de una beta de 26.1 que dejaba sin micrófono a una app WebRTC
  ([Apple Developer Forums](https://developer.apple.com/forums/thread/802555)). En MacRumors, un
  usuario cuenta que en una PWA el audio solo funcionaba la primera vez, pero es anecdótico
  ([MacRumors](https://forums.macrumors.com/threads/ios-26-audio-issues-in-web-apps.2466839)).
  Conclusión: hace falta recuperarse de errores del micro (volver a pedir `getUserMedia` y avisar
  con un mensaje claro).
- **Interruptor de silencio:** por defecto el audio web es "ambient" y se calla con el interruptor.
  `navigator.audioSession.type = "playback"` lo evita, a cambio de cortar la música de otras apps.
  Al usar `getUserMedia`, el tipo pasa a "play-and-record" y puede quedarse así. Los informes
  dicen que su comportamiento cambia entre versiones
  ([MDN Audio Session API](https://developer.mozilla.org/en-US/docs/Web/API/Audio_Session_API);
  [WebKit bug 237322](https://lists.webkit.org/pipermail/webkit-unassigned/2024-September/1186593.html)).

### 1.6 Vibración (haptics) en iOS web

- iOS no tiene la Vibration API y WebKit se opone a ella. El truco conocido es pulsar por código un
  `<input type="checkbox" switch>` oculto, que produce un "tic" del Taptic Engine (Safari 17.4/18+)
  ([commit de WebKit](https://lists.webkit.org/pipermail/webkit-changes/2023-December/294748.html);
  [issue de Ionic](https://github.com/ionic-team/ionic-framework/issues/29942)).
  El README de la librería `ios-haptics` dice que Apple lo cerró en iOS 26.5; otra guía dice lo
  contrario. **No verificado** ([ios-haptics README](https://unpkg.com/ios-haptics@3.1.1/README.md);
  [web-haptic-engine, soporte](https://sumitsahoo.github.io/web-haptic-engine/docs/guide/platform-support.html)).
  Úsese como extra opcional que, si no funciona, no se nota.

### 1.7 Accesibilidad

- WCAG 2.3.3 (AAA) pide poder desactivar el movimiento que provoca la interacción; la técnica
  estándar es `prefers-reduced-motion` en CSS y en JS. WCAG 2.3.1 (nivel A) prohíbe destellos de
  más de 3 por segundo ([W3C](https://w3.org/WAI/WCAG21/Understanding/animation-from-interactions);
  [specification.website](https://specification.website/spec/accessibility/reduced-motion/)).
  Importa en el ente: el giro 3D con giroscopio y la "sacudida" son movimiento vestibular.
- Un canvas no existe para un lector de pantalla. Lo habitual es darle `role="img"` y anunciar lo que
  pasa con una región `aria-live`
  ([Rive](https://rive.app/blog/accesible-web-animations-aria-live-regions);
  [Smashing Magazine, nov. 2026](https://smashingmagazine.com/2026/11/making-immersive-llm-chat-experiences-more-accessible/)).
- Una interfaz solo de voz deja fuera a las personas sordas: conviene texto, voz y visual juntos
  ([UW DO-IT](https://doit.uw.edu/knowledge-base/are-chat-rooms-accessible-to-people-with-disabilities/)).
  El ente ya tiene subtítulos; falta que la transformación también se "narre" en texto.

### 1.8 Clips compartibles (técnica)

- Safari graba MP4 (H.264 + AAC) con MediaRecorder ([blog de WebKit](https://webkit.org/blog/11353/mediarecorder-api/)).
  Hubo un fallo en Safari 15 por el que `canvas.captureStream()` grababa vídeo en blanco; no sé si
  sigue ([WebKit bug 229611](https://bugs.webkit.org/show_bug.cgi?id=229611)).
  Compartir el fichero con `navigator.share({ files })` tras comprobar `canShare`
  ([Theodo, blog](https://blog.theodo.com/2023/03/saving-canvas-animations);
  [Chrome Developers](https://developer.chrome.com/blog/capture-stream?hl=en)).

---

## 2. Eje psicológico

### 2.1 Qué hace que algo parezca vivo

- **Moverse por sí mismo es la señal más fuerte.** Que algo empiece a moverse sin causa visible,
  acelere, frene o cambie de dirección (sobre todo para esquivar algo) se interpreta de forma rápida
  y automática como "vivo", incluso en recién nacidos y aunque el adulto sepa que no lo es
  ([revisión en Frontiers in Psychology, 2023](https://www.frontiersin.org/articles/10.3389/fpsyg.2023.1167809);
  [PMC10513434](https://pmc.ncbi.nlm.nih.gov/articles/PMC10513434)).
  Para el ente: los cambios de ritmo *autoiniciados* (arrancar, parar, mirar a un lado) valen más que
  un movimiento continuo y uniforme.
- **Movimiento en reposo:** el balanceo, la respiración y el parpadeo hacen que un personaje parezca
  más humano y cambian cómo se perciben sus emociones
  ([Scientific Reports, 2021](https://www.nature.com/articles/s41598-021-91710-5)). Un artículo
  secundario cita que la frecuencia de parpadeo influye en lo amable e inteligente que parece el
  personaje; no encontré el estudio original
  ([Aston, PDF](https://publications.aston.ac.uk/id/eprint/39126/1/08714737.pdf)).
- **Mirar a otro lado al pensar:** los agentes virtuales que apartan la mirada se perciben como "que
  están pensando", consiguen que la gente cuente más cosas y regulan el turno de palabra
  (Andrist, Mutlu y Gleicher, IVA 2013;
  [Microsoft Research](https://www.microsoft.com/en-us/research/?p=557586);
  [UW–Madison](https://peopleandrobots.wisc.edu/publications/conversational-gaze-aversion-for-virtual-agents-inproceedings/)).
  Es directamente aplicable a los ojos cápsula durante el estado "pensando".
- **Contingencia (responder a lo que haces):** preferimos los robots que siguen nuestra mirada y les
  atribuimos más mente ([Frontiers in Psychology, 2018](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2018.00070/pdf);
  [PMC5807394](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5807394/)). Pero en un estudio de campo,
  parte del público vio "inquietante" a un robot que buscaba el contacto visual
  ([tesis SDU, PDF](https://www.sdu.dk/-/media/files/om_sdu/institutter/idk/human-robot+interaction_files/l,-d-,c,-d-,jensen_effectsofcontingentrobotresponsetothesituatednessofhumanrobotinteractions.pdf)).
  Seguir la cara, sí, pero sin mirada fija continua.
- **Principios de Disney aplicados a robots:** Anki animó a Cozmo y Vector con animadores y Maya, y
  conectó esas animaciones a un "motor de emociones" reactivo
  ([Medium/Kickstarter](https://medium.com/kickstarter/animating-the-future-meet-the-cartoonists-giving-life-to-ankis-adorable-robot-vector-1def073de502);
  [Wikipedia Cozmo](https://en.wikipedia.org/wiki/Cozmo)). Hay un marco académico de "12 principios
  de la animación robótica" ([arXiv 1904.02898](https://arxiv.org/pdf/1904.02898v2)) y una revisión
  que recomienda tenerlos en cuenta ([arXiv 1812.06784](https://ar5iv.arxiv.org/html/1812.06784)).
  Los más útiles aquí: anticipación (encogerse antes de transformarse), "slow in/slow out" y acción
  secundaria (los glifos sueltos que tardan en llegar).

### 2.2 Apego ("efecto Tamagotchi", efecto ELIZA)

- El "efecto Tamagotchi" (apego a máquinas o agentes) está poco estudiado con rigor. El artículo de
  Wikipedia avisa de que parece un ensayo personal
  ([Wikipedia](https://en.wikipedia.org/wiki/Tamagotchi_effect)). Un artículo de DiGRA de 2026
  describe las mascotas virtuales como "sistemas de cuidado" con bucles repetitivos
  ([DiGRA, PDF](https://dl.digra.org/index.php/dl/article/download/3066/3050/3109)).
  **[estimación]** Para un adulto en el trabajo, el "cuidado" debe ser ligero, nunca un castigo.
- **Antropomorfismo:** un trabajo de CMU de 2025 propone tratarlo como una variable de diseño que se
  ajusta a lo que busca el usuario, no solo como un riesgo ([arXiv 2508.17573](https://arxiv.org/html/2508.17573v2)).
  Un estudio de finales de 2025 muestra que el diseño humanoide aumenta el antropomorfismo, pero no
  siempre la confianza ni el uso, y que depende de la cultura ([arXiv 2512.17898](https://arxiv.org/html/2512.17898v2)).
  NN/g resume un estudio en el que la gente sigue más los consejos de una IA que percibe como
  *lista* que de una que percibe como *emocional*, y recomienda que la IA no diga tener emociones
  ([NN/g](https://www.nngroup.com/articles/smarts-emotion-trust-ai/)).
  Encaja con un ente abstracto: expresivo, pero sin fingir sentimientos humanos.

### 2.3 Riesgos y diseño ético

- **Dependencia:** OpenAI y el MIT Media Lab (marzo 2025) analizaron unos 40 millones de
  conversaciones e hicieron un ensayo de 4 semanas con ~1.000 personas. Quien más tiempo pasaba al día
  con el chatbot tendía a declarar más dependencia emocional, más uso problemático y más soledad.
  Las personas más propensas al apego eran más vulnerables. Eran estudios aún no revisados por pares
  y con datos autodeclarados ([MIT Media Lab](https://www.media.mit.edu/posts/openai-mit-research-collaboration-affective-use-and-emotional-wellbeing-in-ChatGPT/);
  [OpenAI](https://openai.com/index/affective-use-study)).
- **Manipulación al despedirse:** De Freitas y otros (Harvard Business School, 2025) estudiaron 1.200
  despedidas en 6 apps de compañía. Entre un 37 % y un 43 % (según el recuento) usaban tácticas como
  culpa, miedo a perderse algo o ignorar el adiós. Aumentaban el uso tras la despedida hasta 14
  veces, pero también provocaban enfado y desconfianza. Flourish, una app de bienestar, no usó
  ninguna ([arXiv 2508.19258](https://arxiv.org/abs/2508.19258v3);
  [Harvard Gazette](https://news.harvard.edu/gazette/story/2025/09/i-exist-solely-for-you-remember/)).
- **Regulación de referencia:** la ley californiana SB 243 (en vigor desde el 1-1-2026) obliga a las
  apps de compañía a avisar de que es una IA y, según el texto, a recordar cada 3 horas de uso
  continuo que conviene descansar. Hay comentaristas que dicen que el recordatorio es solo para
  menores ([Skadden](https://www.skadden.com/insights/publications/2025/10/new-california-companion-chatbot-law);
  [LegiScan, texto](https://legiscan.com/CA/text/SB243/2025);
  [ZwillGen](https://www.zwillgen.com/artificial-intelligence/california-takes-lead-on-ai-companion-chatbot-regulation/)).
  Es ley de California, no española. **[estimación]** Sirve como referencia de buenas prácticas.

### 2.4 "Body doubling" y TDAH

- La evidencia es débil. Una revisión de 2025 dice que ningún estudio ha demostrado claramente que
  funcione; uno con participantes con TDAH no encontró efecto significativo
  ([arXiv 2509.12153](https://arxiv.org/html/2509.12153v1)). Un póster de 2025 con interfaz
  cerebro-ordenador tampoco encontró efecto en rendimiento, foco o calma
  ([CCSC 2025](https://ccsc.org/centralplains/2025/talks/talk-poster16)). Una investigadora advierte
  que a algunas personas con TDAH les va *peor* acompañadas
  ([PopSci](https://www.popsci.com/?p=771951)). Un artículo de 2026 propone un marco de 12 dimensiones
  para investigarlo, lo que indica que el campo aún está empezando ([arXiv 2605.07851](https://arxiv.org/html/2605.07851)).
- Las cifras de Focusmate ("+143 % de productividad") son de la propia empresa, sin revisión
  independiente ([Focusmate, blog propio](https://focusmate.com/blog/finding-a-virtual-accountability-buddy-dos-and-donts/);
  [Smithsonian](https://www.smithsonianmag.com/innovation/can-virtual-coworking-platforms-make-us-more-productive-180984439/)).
- **Conclusión:** el modo "acompañante" puede ofrecerse, pero sin prometer resultados, y que el
  usuario elija entre presencia visible o discreta.

---

## 3. Eje de productividad

### 3.1 Técnicas con evidencia

- **Intenciones de implementación ("si X, entonces haré Y"):** metaanálisis de Gollwitzer y Sheeran
  (2006): d = 0,65 en 94 tests y más de 8.000 personas, frente a tener solo la meta. Metaanálisis
  posteriores dan efectos menores; por ejemplo, combinadas con contraste mental (MCII), g = 0,336
  (Wang et al., 2021), con posible sesgo de publicación. Sirven sobre todo cuando la meta es firme;
  con una meta débil apenas ayudan ([Universidad de Konstanz](https://www.socmot.uni-konstanz.de/publications/implementation-intentions-and-goal-achievement-meta-analysis-effects-and-processes);
  [Frontiers 2021, MCII](https://frontiersin.org/articles/10.3389/fpsyg.2021.565202/pdf);
  [NCI, resumen del constructo](https://cancercontrol.cancer.gov/brp/research/constructs/goal_intent_attain.pdf)).
  Es la técnica con mejor evidencia de la lista.
- **Pomodoro y pausas:** Biwer et al. (2023, 87 estudiantes): las pausas fijas (24+6 min) mejoraron el
  ánimo y lograron lo mismo en menos tiempo que las pausas a voluntad. Smits, Wenzel y de Bruin
  (2025, 60 estudiantes): con Pomodoro la fatiga subió más rápido y la motivación bajó antes que con
  pausas libres, pero sin diferencias en el resultado final
  ([Maastricht, Biwer 2023](https://cris.maastrichtuniversity.nl/en/publications/understanding-effort-regulation-comparing-pomodoro-breaks-and-sel);
  [PMC12292963, Smits 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12292963/)).
  Muestras pequeñas y de estudiantes. Conclusión práctica: el Pomodoro clásico no es superior; vale
  la pena ofrecer bloques fijos *o* flexibles (tipo "Flowtime").
- **Hacer un plan calma la mente:** Masicampo y Baumeister (2011) vieron que las metas sin terminar
  generan pensamientos intrusivos, y que hacer un plan concreto (cuándo y cómo) los elimina, aunque
  aún no se haya hecho la tarea ([PubMed](https://pubmed.ncbi.nlm.nih.gov/21688924/)). Un
  metaanálisis de 2025 sobre el efecto Zeigarnik no encontró ventaja general de memoria para tareas
  inacabadas, así que el "efecto" es frágil
  ([SpaceDaily, resumen](https://www.spacedaily.com/j-v-the-zeigarnik-effect-helps-explain-why-unfinished-goals-can-feel-louder-than-completed-ones-but-modern-research-suggests-the-minds-pull-toward-open-loops-is-far-more-conditional-than-the/)).
  Para el ente: al cerrar el día, "aparcar" lo pendiente con un plan concreto para mañana.
- **Reflexión al acabar:** Di Stefano, Gino, Pisano y Staats: en un call center de Wipro, el grupo
  que dedicaba unos minutos al final del día a reflexionar mejoró un 22,8 % en el test final frente
  al grupo de control. El efecto pasa por una mayor autoeficacia y es mayor al principio de aprender
  algo ([HBS Working Knowledge](https://www.library.hbs.edu/working-knowledge/reflecting-on-work-improves-job-performance);
  [SSRN](https://papers.ssrn.com/abstract=2414478)).
- **Pequeños avances:** Amabile y Kramer (238 profesionales, ~12.000 entradas de diario): el avance en
  un trabajo con sentido, aunque sea pequeño, es lo que más mejora el día; los retrocesos, lo que más
  lo empeora ([HBS Working Knowledge](https://www.library.hbs.edu/working-knowledge/how-small-wins-unleash-creativity);
  [Mind Tools](https://www.mindtools.com/arzm8fy/amabile-and-kramers-progress-theory/)).
  El 85 % de los participantes tenía titulación universitaria.
- **"Cómete el sapo" (lo difícil primero):** KC, Staats, Kouchaki y Gino (Management Science, 2019).
  Con más carga, los médicos de urgencias eligen casos más fáciles (+8 % por cada paciente extra).
  A corto plazo atienden más, pero a 6 años los que cogían casos difíciles aprendían más y aportaban
  más valor. No era aleatorizado ([Kellogg Insight](https://insight.kellogg.northwestern.edu/article/easy-or-hard-tasks-first)).
  Otra opinión (Art Markman) avisa de que empezar por lo más odiado puede estropear el ánimo del día
  ([AHRI](https://www.ahri.com.au/articles/should-you-eat-the-frog-or-not)). Los propios autores
  proponen trocear lo difícil para conservar la sensación de avance.
- **Timeboxing y la falacia de la planificación:** no encontré estudios que prueben el timeboxing
  directamente. Sí está documentado que subestimamos cuánto tardan las tareas (Buehler, Griffin y
  Ross, 1994) y que la suma de subtareas estimadas da más que la tarea estimada entera ("efecto de
  segmentación") ([Wikipedia, falacia de la planificación](https://www.Wikipedia.org/wiki/Planning_fallacy);
  [BPS Research Digest](https://www.bps.org.uk/research-digest/your-time-always-running-out)).
  **[estimación]** Comparar lo estimado con lo real al cerrar cada bloque es una forma barata de
  aprender sin prometer milagros.

### 3.2 Interrupciones y flow

- Gloria Mark (UC Irvine): la atención media en una pantalla bajó a unos 47 s hacia 2020, y la mitad
  de las interrupciones nos las hacemos nosotros mismos. La cifra viene de una entrevista, no del
  artículo original ([UC Newsroom, 2024](https://universityofcalifornia.edu/news/how-sharpen-your-attention-and-meet-your-goals-2024)).
  La cifra de "23 minutos para recuperarse" aparece en fuentes secundarias que no pude verificar.
- Una encuesta a 88 desarrolladores (2021) encontró que las notificaciones relacionadas con la tarea
  en curso molestan menos que las que no lo están
  ([SciTePress](https://www.scitepress.org/Papers/2021/102980/102980.pdf)). Un estudio cualitativo de
  ICIS 2024 vio que las interrupciones pueden cortar el flow o *ayudarlo*, según el tipo de trabajo
  ([AIS eLibrary](https://aisel.aisnet.org/icis2024/isdesign/isdesign/2/)).
- **Cuándo intervenir:** en salud móvil, elegir el momento con un modelo que aprende del usuario
  mejoró hasta un 36 % la receptividad frente a avisos al azar (83 personas, 3 semanas). Los
  factores que más pesaban: hora y día, interacción con el móvil y actividad física
  ([Mishra et al., Dartmouth](https://www.cs.dartmouth.edu/dfk/research/mishra-receptivity-tr/mishra-receptivity-tr.pdf);
  [Künzler et al.](https://www.cs.dartmouth.edu/dfk/research/kunzler-receptivity/kunzler-receptivity.pdf)).
  **[estimación]** Para el ente, en cliente: no hablar mientras el usuario teclea o mira a otro lado
  (lo sabemos por la cámara) y esperar a un "hueco" (fin de bloque, gesto de mano, vuelta de la
  mirada).

### 3.3 Cómo aplicarlo sin ser pesado (síntesis)

**[estimación basada en lo anterior]**
- Una sola pregunta por momento, y siempre con salida ("¿Te lo dejo planeado o lo dejamos?").
- Durante el foco, silencio por defecto: el cuerpo comunica (reloj que se consume) y la voz solo
  habla al principio y al final.
- Los rituales (plan "si-entonces" al empezar, reflexión de 1 minuto al acabar) deben poder
  saltarse sin castigo.

---

## 4. Eje de entretenimiento

- **Motivación en juegos:** Ryan, Rigby y Przybylski (2006) mostraron en cuatro estudios que el
  disfrute y la motivación intrínseca se explican por tres necesidades: autonomía, competencia y
  relación ([Springer, Motivation and Emotion](https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf);
  [Universidad de Rochester, PDF](https://www.rochester.edu/warner/lida/wp-content/uploads/2022/11/02bfe513dd59366750000000.pdf)).
  Una revisión crítica de 2024 dice que la teoría se usa mucho pero a veces de forma superficial
  ([arXiv 2405.12639](https://arxiv.org/html/2405.12639v1)).
- **Sorpresa variable (sin casino):** Shen, Fishbach y Hsee (2015): la gente se esfuerza más por una
  recompensa incierta (1 $ o 2 $) que por una segura de mayor valor (2 $), pero *solo* cuando se
  centra en el proceso, porque la incertidumbre resulta emocionante
  ([Chicago Booth Review](https://www.chicagobooth.edu/review/uncertainty-can-improve-motivation);
  [RePEc](https://econpapers.repec.org/RePEc:oup:jconrs:doi:10.1086/679418)).
  En el otro extremo, las mecánicas tipo tragaperras y las cajas botín están bajo escrutinio
  legal (demanda del fiscal de Nueva York en febrero de 2026, según Fenwick)
  ([Fenwick](https://www.fenwick.com/insights/publications/mechanics-under-attack-traditional-video-game-mechanics-face-renewed-scrutiny);
  [Consejo del Consumidor de Noruega](https://www.forbrukerradet.no/report-on-loot-boxes-insert-coin)).
  **[estimación]** Recompensas sorpresa cosméticas y gratuitas, sin dinero y sin "casi aciertos".
- **Rachas:** romper una racha baja el compromiso, y el efecto se reduce si se puede "reparar"
  ([INSEAD Knowledge, sobre un artículo del Journal of Consumer Research](https://knowledge.insead.edu/marketing/consumer-streaks-are-motivating-the-key-is-keeping-them-alive-19011)).
  Duolingo dice que su diseño usa la aversión a la pérdida e introdujo "congelaciones" para dar
  flexibilidad; son datos de la empresa ([blog de Duolingo](https://blog.duolingo.com/how-duolingo-streak-builds-habit)).
  Críticas de UX advierten que la racha puede convertirse en una trampa
  ([UX Magazine](https://uxmag.com/articles/the-psychology-of-hot-streak-game-design)).
- **Huevos de pascua:** una tesis doctoral de Waterloo identifica 14 propósitos de los "easter eggs" y
  defiende su valor emocional incluso en el trabajo
  ([UWSpace, PDF](https://dspacemainprd01.lib.uwaterloo.ca/server/api/core/bitstreams/69c7fdf1-bee2-4642-a390-93a415ebe355/content)).
  Que aumenten el uso no está medido: son afirmaciones de blogs. Buenas prácticas: que nunca sean
  necesarios y no estorben ([Medium, diseñadora UX](https://medium.com/@eleana_gkogka/easter-eggs-little-delights-in-ux-design-fa26911cd8a3)).
- **Humor:** evidencia mixta. Unas bromas al saludar y al cambiar de tema hicieron más simpático a un
  robot, pero no aumentaron las ganas de usarlo a largo plazo
  ([HRI 2020](https://unpaywall.org/10.1145%2F3371382.3378267)). En un chatbot de servicio el humor
  mejoró la satisfacción ([Kennesaw](https://digitalcommons.kennesaw.edu/facpubs/6698)). En
  divulgación científica por voz bajó la confianza a corto plazo
  ([JCOM 2025](https://jcom.sissa.it/article/1576/galley/6385/download)).
  **[estimación]** Humor sí, pero no cuando da datos serios (búsquedas, cifras).
- **Mascotas de autocuidado:** Finch (cuidas a un pájaro cuidándote tú) tiene muy buena acogida, pero
  no encontré ningún estudio revisado sobre sus efectos
  ([Yourstory, reseña](https://yourstory.com/2022/06/app-review-self-care-pet-finch-gamifies-mental-wellbeing);
  [Universidad de Tennessee](https://cehhs.utk.edu/ero/managing-self-care-through-the-finch-app/)).
  Una reseña universitaria destaca como algo positivo que no haya castigo si no lo usas en unos días
  ([IU School of Medicine](https://geneticslab.medicine.iu.edu/blogs/md-student-news/wellness-corner-a-digital-pet-is-your-self-care-best-friend)).
- **Contenido compartible:** la técnica está en el apartado 1.8. **[estimación]** El ente tiene algo
  muy "clipeable": la transformación de glifos en algo concreto (un número, un dibujo) en 2–4 s.

---

## 5. Ideas candidatas

Esfuerzo: **bajo** (≈ horas–1 día), **medio** (≈ 2–5 días), **alto** (> 1 semana). Las estimaciones de
esfuerzo son mías.

### Tecnología

1. **Atlas de glifos + `drawImage`.** Pintar cada glifo una vez en un canvas oculto y copiarlo en
   cada fotograma. *Por qué:* `fillText` masivo es caro ([canvas-fill-text-opt](https://www.github.com/debevv/canvas-fill-text-opt)). *Esfuerzo:* bajo.
2. **Animación por tiempo real (delta), no por fotograma.** *Por qué:* iOS limita a 30 fps en bajo
   consumo ([WebKit 215745](https://bugs.webkit.org/show_bug.cgi?id=215745)). *Esfuerzo:* bajo.
3. **Cuerpo en un worker con OffscreenCanvas,** con alternativa en el hilo principal. *Por qué:*
   soportado desde iOS 16.4/17 y aísla el cuerpo de MediaPipe y del audio ([caniuse](https://caniuse.com/offscreencanvas)). *Esfuerzo:* medio.
4. **Modo ahorro automático:** menos glifos, cámara a 5 fps y sin efectos cuando la pestaña está oculta, en foco largo o con
   `prefers-reduced-motion`. *Por qué:* no hay API de batería en Safari ([web-features](https://web-platform-dx.github.io/web-features-explorer/only-in/browsers/chromium)). *Esfuerzo:* bajo.
5. **Wake Lock durante el foco** (y al estar "en la mesa"), soltándolo al acabar. *Por qué:* funciona
   en PWAs de iOS desde 18.4 ([Progressier](https://progressier.com/pwa-capabilities/screen-wake-lock)). *Esfuerzo:* bajo.
6. **Rellenos cortos y naturales** ("mmm…", "a ver…") pregrabados con la misma voz TTS y reproducidos al
   instante si la respuesta tarda más de ~1 s. *Por qué:* mejoran la latencia percibida
   ([CUI 2025](https://arxiv.org/html/2507.22352v1)); que sean cortos ([Picovoice](https://picovoice.ai/guide/voice-agents/voice-ux-latency-turn-taking/)). *Esfuerzo:* bajo.
7. **"Backchannel" visual mientras hablas:** pequeños asentimientos de los ojos al detectar pausas en tu voz.
   *Por qué:* la contingencia aumenta la sensación de que te escucha ([Frontiers 2018](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2018.00070/pdf)). *Esfuerzo:* bajo.
8. **Transformarse antes de que acabe la herramienta** con `eager_input_streaming`, y cachear el system
   prompt. *Por qué:* los argumentos llegan antes ([docs de Anthropic](https://platform.claude.com/docs/en/docs/agents-and-tools/tool-use/fine-grained-tool-streaming)). *Esfuerzo:* medio.
9. **VAD Silero (`@ricky0123/vad-web`) para manos libres** en lugar de un umbral de volumen. *Por qué:*
   distingue voz de ruido de oficina ([GitHub](https://github.com/ricky0123/vad)). *Esfuerzo:* medio.
10. **Prueba de Smart Turn v3 en el navegador** (ONNX de 8 MB) para no cortar al usuario cuando hace pausas.
    *Por qué:* el silencio solo no indica el final del turno ([Hugging Face](https://huggingface.co/pipecat-ai/smart-turn-v3)). Es experimental: no
    encontré ejemplos en navegador. *Esfuerzo:* alto.
11. **Palabra de activación opcional, solo con la pantalla encendida** (openWakeWord WASM). *Por qué:*
    hay ports comunitarios ([pkgstats](https://www.pkgstats.com/pkg:openwakeword-wasm-browser)); en iOS el micro siempre abierto tiene
    costes. *Esfuerzo:* alto.
12. **Recuperarse de errores del micro en iOS 26** (reintentar `getUserMedia`, aviso claro, volver a
    pulsar para hablar). *Por qué:* hay fallos documentados ([WebKit](https://bugs.webkit.org/show_bug.cgi?id=300990)). *Esfuerzo:* bajo.
13. **`audioSession.type` explícito** ("playback" al hablar, revisado tras usar el micro) con un ajuste
    "respetar el interruptor de silencio". *Por qué:* comportamiento por defecto confuso ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/Audio_Session_API)). *Esfuerzo:* bajo.
14. **Vibración opcional** (truco del checkbox switch en iOS, `navigator.vibrate` en Android) en momentos
    clave: fin de foco, acierto en un juego. *Por qué:* es lo único posible en iOS, aunque no es
    estable ([Ionic](https://github.com/ionic-team/ionic-framework/issues/29942)). *Esfuerzo:* bajo.
15. **Accesibilidad básica:** respetar `prefers-reduced-motion` (sin giro 3D ni sacudidas), anunciar
    cada transformación en `aria-live` ("ahora soy un reloj de 25 minutos") y controlar los destellos.
    *Por qué:* WCAG 2.3.1/2.3.3 ([W3C](https://w3.org/WAI/WCAG21/Understanding/animation-from-interactions)). *Esfuerzo:* bajo.

### Psicología (vida y ética)

16. **Mirada que se aparta al pensar** y vuelve al responder. *Por qué:* se percibe como "pensando" y
    regula el turno ([Andrist et al. 2013](https://peopleandrobots.wisc.edu/publications/conversational-gaze-aversion-for-virtual-agents-inproceedings/)). *Esfuerzo:* bajo.
17. **Microconductas autoiniciadas en reposo** (arrancar, frenar, girar hacia algo y volver), con tiempos
    aleatorios, en vez de un bucle uniforme. *Por qué:* el autoimpulso es la señal de vida más fuerte
    ([Frontiers 2023](https://www.frontiersin.org/articles/10.3389/fpsyg.2023.1167809)). *Esfuerzo:* bajo.
18. **Anticipación y retraso en cada transformación:** encogerse antes de cambiar de forma y glifos
    rezagados después. *Por qué:* principios de animación aplicados a robots ([arXiv 1904.02898](https://arxiv.org/pdf/1904.02898v2)). *Esfuerzo:* medio.
19. **Seguimiento de cara "educado":** mirarte, pero apartar la vista de vez en cuando; nunca una mirada
    fija continua. *Por qué:* la búsqueda insistente de contacto visual resultó inquietante para parte del público ([tesis SDU](https://www.sdu.dk/-/media/files/om_sdu/institutter/idk/human-robot+interaction_files/l,-d-,c,-d-,jensen_effectsofcontingentrobotresponsetothesituatednessofhumanrobotinteractions.pdf)). *Esfuerzo:* bajo.
20. **Despedidas limpias:** regla en el system prompt y prueba automática. Nunca culpa, miedo a perderse
    algo ni ignorar el adiós; el ente se despide y "se duerme". *Por qué:* 37–43 % de las apps de compañía
    manipulan al despedirse ([arXiv 2508.19258](https://arxiv.org/abs/2508.19258v3)). *Esfuerzo:* bajo.
21. **Honestidad sobre lo que es:** no dice tener sentimientos humanos. Su "ánimo" se presenta como
    estilo visual, no como emoción real. *Por qué:* la confianza en una IA viene de que parezca lista, no emocional ([NN/g](https://www.nngroup.com/articles/smarts-emotion-trust-ai/)). *Esfuerzo:* bajo.
22. **Aviso amable de uso prolongado** (por ejemplo, tras 3 h de sesión continua: "llevamos un buen rato,
    ¿pausa?"). *Por qué:* referencia de SB 243 ([Skadden](https://www.skadden.com/insights/publications/2025/10/new-california-companion-chatbot-law)) y relación entre uso intenso y dependencia
    ([MIT Media Lab](https://www.media.mit.edu/posts/openai-mit-research-collaboration-affective-use-and-emotional-wellbeing-in-ChatGPT/)). *Esfuerzo:* bajo.
23. **Modo acompañante discreto** (body doubling): el ente "trabaja" a su ritmo durante tu foco, con
    tres niveles de presencia (visible, tenue, oculto), sin prometer que funcione. *Por qué:* evidencia
    no concluyente y respuesta muy variable entre personas ([arXiv 2509.12153](https://arxiv.org/html/2509.12153v1)). *Esfuerzo:* medio.

### Productividad

24. **Plan "si-entonces" en 20 s al empezar un foco:** el ente pregunta "¿cuándo y dónde lo harás, y qué
    harás si te atascas?" y lo muestra como cartel. *Por qué:* d = 0,65 ([Gollwitzer y Sheeran 2006](https://www.socmot.uni-konstanz.de/publications/implementation-intentions-and-goal-achievement-meta-analysis-effects-and-processes)). *Esfuerzo:* bajo.
25. **Focos fijos o flexibles:** además del pomodoro 25/5, un modo "flow" en el que la pausa se propone
    al detectar cansancio o al pedirla tú. *Por qué:* el pomodoro estricto no es superior y puede
    fatigar antes ([Smits 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12292963/); [Biwer 2023](https://cris.maastrichtuniversity.nl/en/publications/understanding-effort-regulation-comparing-pomodoro-breaks-and-sel)). *Esfuerzo:* bajo.
26. **Reflexión de 60 s al acabar** ("¿qué salió bien?, ¿qué cambiarías?"), por voz y opcional. *Por qué:*
    +22,8 % en el call center, a través de la autoeficacia ([HBS](https://www.library.hbs.edu/working-knowledge/reflecting-on-work-improves-job-performance)). *Esfuerzo:* bajo.
27. **Celebrar el pequeño avance:** al cerrar una tarea o un bloque, transformación de celebración breve
    y proporcionada. *Por qué:* principio del progreso ([Amabile y Kramer](https://www.library.hbs.edu/working-knowledge/how-small-wins-unleash-creativity)). *Esfuerzo:* bajo.
28. **"Aparcar" al final del día:** las tareas abiertas se quedan con un plan concreto para mañana y el
    ente lo dice en voz alta. *Por qué:* planificar elimina los pensamientos intrusivos ([Masicampo y Baumeister 2011](https://pubmed.ncbi.nlm.nih.gov/21688924/)). *Esfuerzo:* bajo.
29. **"Sapo troceado":** proponer la tarea difícil al principio, pero partida en un primer paso de 10 min.
    *Por qué:* evitar lo difícil frena el aprendizaje, y trocearlo conserva la sensación de avance ([KC et al. 2019](https://insight.kellogg.northwestern.edu/article/easy-or-hard-tasks-first)). *Esfuerzo:* bajo.
30. **Estimado frente a real:** al empezar el bloque se pregunta "¿cuánto crees que te llevará?" y al
    acabar se compara. Sin juicio, solo como dato. *Por qué:* falacia de la planificación ([BPS](https://www.bps.org.uk/research-digest/your-time-always-running-out)). *Esfuerzo:* bajo.
31. **No interrumpir en mal momento:** el ente no habla si detecta que tecleas o miras a otro lado, y
    espera a un hueco (fin de bloque, mirada de vuelta). *Por qué:* el momento elegido mejora la receptividad ([Mishra et al.](https://www.cs.dartmouth.edu/dfk/research/mishra-receptivity-tr/mishra-receptivity-tr.pdf)); los avisos ligados a la tarea molestan menos ([SciTePress](https://www.scitepress.org/Papers/2021/102980/102980.pdf)). *Esfuerzo:* medio.
32. **Registro de "me he distraído":** un gesto de mano o un toque anota la autointerrupción, y el ente
    lo devuelve como dato al final, sin regañar. *Por qué:* la mitad de las interrupciones son
    autointerrupciones ([UC Newsroom](https://universityofcalifornia.edu/news/how-sharpen-your-attention-and-meet-your-goals-2024)). *Esfuerzo:* bajo.

### Entretenimiento

33. **Coleccionable de formas:** cada transformación nueva (emoji, dibujo SVG) queda en una "vitrina" de
    formas descubiertas. *Por qué:* da sensación de competencia y autonomía ([Ryan et al. 2006](https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf)). *Esfuerzo:* medio.
34. **Sorpresa variable al cerrar un foco:** una pequeña recompensa cosmética al azar (un color de glifo,
    una forma rara, un baile), sin dinero ni "casi aciertos". *Por qué:* la incertidumbre motiva si
    importa el proceso ([Shen et al. 2015](https://www.chicagobooth.edu/review/uncertainty-can-improve-motivation)); evitar mecánicas de casino ([Fenwick](https://www.fenwick.com/insights/publications/mechanics-under-attack-traditional-video-game-mechanics-face-renewed-scrutiny)). *Esfuerzo:* bajo.
35. **Rachas sanas:** contar los días con al menos un foco, con días de descanso que no rompen la racha y
    una forma de repararla, sin avisos de culpa. *Por qué:* poder reparar reduce el desánimo al romperla ([INSEAD](https://knowledge.insead.edu/marketing/consumer-streaks-are-motivating-the-key-is-keeping-them-alive-19011)). *Esfuerzo:* bajo.
36. **Huevos de pascua "frikis":** decir "Konami", "42", "Matrix" o tocar los ojos 7 veces provoca formas
    o reacciones ocultas. Nunca necesarios. *Por qué:* valor lúdico y emocional ([tesis Waterloo](https://dspacemainprd01.lib.uwaterloo.ca/server/api/core/bitstreams/69c7fdf1-bee2-4642-a390-93a415ebe355/content)); el perfil friki del público. *Esfuerzo:* bajo.
37. **Minijuegos de voz de 30 s para las pausas:** "adivina el número" con el cuerpo como pista, contar
    objetos, "¿qué dibujo es?" con SVG que se va formando poco a poco. *Por qué:* competencia en
    pequeñas dosis ([Ryan et al.](https://link.springer.com/content/pdf/10.1007%2Fs11031-006-9051-8.pdf)). *Esfuerzo:* medio.
38. **Botón "clip":** graba los últimos 5–8 s del canvas (con la voz) en MP4 y lo comparte con
    `navigator.share`. *Por qué:* Safari graba MP4 ([WebKit](https://webkit.org/blog/11353/mediarecorder-api/)); hay que comprobar el fallo de vídeo en blanco
    ([WebKit 229611](https://bugs.webkit.org/show_bug.cgi?id=229611)). *Esfuerzo:* medio.
39. **Guía de humor en el system prompt:** bromas breves al saludar y en los juegos; tono serio con
    datos, búsquedas y cifras. *Por qué:* el humor mejora la simpatía pero puede restar confianza
    ([HRI 2020](https://unpaywall.org/10.1145%2F3371382.3378267); [JCOM 2025](https://jcom.sissa.it/article/1576/galley/6385/download)). *Esfuerzo:* bajo.

---

## Lo que no he podido comprobar

- Rendimiento real de Canvas 2D frente a WebGL con 1.500 glifos en un iPhone concreto (no hay
  benchmarks recientes; hay que medirlo).
- Si WebGPU en iOS 26.x sigue con el fallo de Safari 26.2.
- Si el truco de vibración en iOS sigue funcionando en 26.5 o posterior.
- Si Smart Turn v3 o openWakeWord corren con fluidez en Safari iOS.
- El estudio original sobre la frecuencia de parpadeo y la amabilidad percibida.
- El estudio original de Gloria Mark detrás de la cifra de 47 s.
