# Investigación 2: ente de partículas/glifos y viabilidad técnica (27-11-2026)

No he construido nada; esto es solo investigación. Las URL están junto a cada afirmación. Donde algo no ha aparecido, lo digo.

# Informe: "ENTE" de glifos para Mark

## A) ¿Existe ya algo así?

**Productos reales con usuarios:**
- **ChatGPT Voice usaba un orbe azul animado** como cara de la voz. En noviembre de 2025 OpenAI llevó la voz dentro del chat, y el orbe queda como opción en Settings > Voice Mode > Separate mode (https://techcrunch.com/2025/11/25/chatgpts-voice-mode-is-no-longer-a-separate-interface/). En 2024 la prensa describió su "cara" como un punto negro (https://techcrunch.com/2024/05/13/chatgpts-new-face-is-a-black-hole). Conclusión: el orbe que reacciona a la voz ya es un estándar de la industria. Es abstracto, pero no tiene ojos ni se transforma.
- **Mascotas de escritorio con IA:** son productos pequeños e independientes. Ejemplos: DeskPet (una nutria en Mac que usa Claude), OpenPets (código abierto) y Coopanion (https://www.producthunt.com/products/deskpet-ai-otter-desktop-companion/reviews, https://raw.githubusercontent.com/alvinunreal/openpets/main/README.md). Todas son sprites de personajes, no cuerpos generativos.

**Demos y componentes (no productos):**
- **Qivi** (foro de three.js, 3 de octubre de 2026) es lo más parecido a la idea. Es un "rostro de partículas para agentes de IA" hecho con React y three.js. Tiene hasta 38.000 puntos en un solo draw call. Ojos, boca y expresiones se controlan con uniforms de shader, y el cuerpo reacciona al audio con Web Audio. Ajusta el número de partículas al tamaño en pantalla, se pausa fuera de pantalla y tiene una alternativa en SVG. Licencia MIT. No describe transformarse en objetos ni da datos de rendimiento en móvil (https://discourse.threejs.org/t/qivi-an-expressive-particle-avatar-for-ai-agents-react-three-js/94962).
- **Orbes de voz en 21st.dev:** hay un "ASCII Voice Orb" hecho con caracteres sobre canvas, con estados idle/listening/speaking/thinking. Hay también un "ASCII Orb" cuya densidad de glifos sigue a la voz, y orbes de partículas WebGL (https://21st.dev/@fransederr/components/ascii-voice-orb.md, https://21st.dev/@aadixc0de/components/ascii-orb, https://21st.dev/@aqualang89/components/voice-orb). Además existe el paquete npm react-ai-voice-visualizer (https://github.com/chevgan/react-ai-voice-visualizer).
- **Partículas que cambian de forma:** es una técnica muy documentada. Hay un tutorial de Codrops con GPGPU (diciembre de 2024): https://tympanus.net/codrops/2024/12/19/crafting-a-dreamy-particle-effect-with-three-js-and-gpgpu/. Threejs-journey tiene una lección "Particles Morphing": https://www.threejs-journey.com/lessons/particles-morphing-shader. Codrops explica cómo muestrear un canvas 2D para sacar puntos dentro de una forma (https://tympanus.net/codrops/2022/11/08/3d-typing-effects-with-three-js/) y cómo convertir los píxeles de una imagen en partículas instanciadas (https://tympanus.net/codrops/2019/01/17/interactive-particles-with-three-js/). Motion.dev tiene una demo que pasa de foto a globo leyendo un canvas (https://motion.dev/examples/js-three-tsl).
- **ASCII y glifos en three.js:** existen AsciiEffect y shaders de posprocesado con atlas de glifos (https://threejs.org/docs/pages/AsciiEffect.html, https://discourse.threejs.org/t/asci-threejs-post-processing/89064).
- **No he encontrado** casos documentados de la estética Matrix aplicada a un asistente, ni piezas de Awwwards de una "entidad sensible", ni fuentes sobre el diseño visual de OS1 en *Her*.

**Qué es realmente nuevo de la idea:** las piezas sueltas ya existen. Hay orbes de voz, caras de partículas (Qivi) y transformaciones entre formas. Lo que no he encontrado es la combinación de cuatro cosas: un cuerpo de glifos con ojos persistentes, que se transforma bajo demanda en cualquier cosa, con la forma generada en tiempo real a partir de un emoji, un SVG o una imagen de IA, y gobernado por un LLM mediante herramientas. El punto más original es transformarse en lo que se pida *sin perder la identidad*: que los ojos sigan presentes.

## B) Expresividad con rasgos mínimos

- **Cozmo y Vector (Anki):** contrataron animadores de cine, con Carlos Baena, ex de Pixar, al frente. Animaban en Maya con herramientas propias, y los ojos "hacen el trabajo pesado" de la expresión (https://www.designboom.com/technology/anki-cozmo-07-07-2016/, https://en.wikipedia.org/wiki/Cozmo). Vector tenía unas 1.500 expresiones hechas por un equipo de 12 animadores (https://randym32.github.io/Anki.Vector.Documentation/tools/Eye%20animation.html, que cita una review). Sus inspiraciones declaradas eran R2-D2, Short Circuit y Wall-E (https://www.therobotreport.com/cozmo-ai-robot-brings-wall-e-to-life/). Un estudio con niños encontró que creían que Cozmo tenía sentimientos gracias a sus ojos y movimientos (https://www.core77.com/posts/54328/Whats-the-One-Design-Element-That-Can-Make-a-Robot-Lovable).
- **EMO y Loona:** ambos presumen de más de 1.000 caras o expresiones (https://keyirobot.com/blogs/buying-guide/loona-petbot-review-is-this-ai-robot-pet-worth-buying). Según TechCrunch, Loona tiene ex-animadores de Pixar y DreamWorks (https://techcrunch.com/2022/09/15/ankis-spiritual-successor-hits-kickstarter-with-some-impressive-moves). No he encontrado cifras de ventas de EMO.
- **Moxie (Embodied)** cerró en diciembre de 2024 porque fracasó una ronda de financiación. Dependía de la nube y dejó de funcionar sin reembolsos (https://www.axios.com/2024/12/10/moxie-kids-robot-shuts-down). Después se publicó OpenMoxie, un servidor local, pero sin mantenimiento comprometido (https://pirg.org/articles/moxie-robot-open-source/).
- **Jibo** murió en 2019 tras gastar unos 73 millones de dólares. Costaba 900 dólares y acumuló retrasos (https://techcrunch.com/2019/03/04/the-lonely-death-of-jibo-the-social-robot/, https://www.therobotreport.com/jibo-social-robot-analyzing-what-went-wrong/).
- **Lección de producto:** un personaje que depende de la nube muere con la empresa. Lo que más pesa es el coste de mantener el LLM.

**Qué hace que algo abstracto parezca vivo:**
- Basta con figuras geométricas para que veamos personajes; es el experimento de Heider y Simmel de 1944. Las señales más fuertes son el movimiento propio y los cambios súbitos de dirección o velocidad, y la percepción es rápida e involuntaria (https://www.frontiersin.org/articles/10.3389/fpsyg.2023.1167809/full).
- La anticipación (mover primero ojos o cabeza y luego actuar) hace la conducta más legible (Takayama, Dooley y Ju, HRI 2011: https://www.wendyju.com/publications/151r-takayama.pdf).
- Lo mínimo en reposo: parpadeos aleatorios y desviar la mirada de vez en cuando (https://pattern-wiki.iao.fraunhofer.de/?p=581).
- Para Mark esto se traduce en cuatro cosas: (1) dos ojos estables como ancla de identidad, (2) respiración y ruido continuos, (3) mirar antes de transformarse, (4) reaccionar en menos de 100 ms al toque o a la voz. Lo de los 100 ms es criterio mío, no un dato de las fuentes.

## C) Viabilidad técnica en móvil

- **Número de partículas:** no he encontrado ningún benchmark fiable de three.js con GPGPU en un móvil medio. Los datos sueltos son estos:
  - unas 150.000 partículas instanciadas en WebGL puro en un iPhone 6+, a 60 fps (https://news.ycombinator.com/item?id=9333910);
  - Qivi, con 38.000 puntos en un draw call;
  - un bug de WebKit con instancing lento en el iPhone 12, que quizá ya esté resuelto (https://bugs.webkit.org/show_bug.cgi?id=218949).

  En WebGPU, un millón de partículas va a 15–36 fps *en escritorio* según relatos informales (https://redlib.hackliberty.org/r/GraphicsProgramming/comments/1jh3pd2/splash_a_realtime_fluid_simulation_in_browsers/mj8itmv/?context=3).
- **WebGPU en iOS:** viene activado por defecto en Safari 26 (iOS 26, septiembre de 2025) (https://github.com/gpuweb/gpuweb/wiki/Implementation-Status, https://web.dev/blog/webgpu-supported-major-browsers). Aun así hay fallos: un motor de juegos volvió a WebGL en iOS porque seguía teniendo problemas con Safari 26.2 (https://bugs.webkit.org/show_bug.cgi?id=301627). three.js reconoce que su backend WebGPU sigue en desarrollo (https://discourse.threejs.org/t/webgpu-performance-issue/87939).
- **Batería con WebGL:** no he encontrado mediciones rigurosas en móvil. Se sabe lo siguiente:
  - El manual de three.js recomienda renderizar solo cuando algo cambia.
  - Con el modo de bajo consumo, iOS limita requestAnimationFrame (https://motion.dev/magazine/when-browsers-throttle-requestanimationframe).
  - Hay un informe de que en iOS 13 iba a 90 Hz en modo bajo consumo (https://bugs.webkit.org/show_bug.cgi?id=202269).
- **OLED y fondo negro:** según Purdue (MobiSys 2021), con brillo al 30–50 % el modo oscuro solo ahorra un 3–9 % de la batería total del teléfono. Al 100 % de brillo ahorra un 39–47 % (https://www.purdue.edu/newsroom/releases/2021/Q3/dark-mode-may-not-save-your-phones-battery-life-as-much-as-you-think,-but-there-are-a-few-silver-linings.html). Es decir: el fondo negro ayuda, pero la GPU dibujando sin parar a 60 fps probablemente gaste más. Esto último es inferencia mía; no tengo datos que lo midan.
- **Límites de la PWA en iOS:**
  - Wake Lock funciona en PWA instalada desde iOS 18.4 (https://firt.dev/notes/pwa-ios/, https://bugs.webkit.org/show_bug.cgi?id=254545).
  - El audio de una app standalone se corta en segundo plano (bug abierto desde hace años: https://bugs.webkit.org/show_bug.cgi?id=198277).
  - El micrófono deja de transmitir en segundo plano (https://bugs.webkit.org/show_bug.cgi?id=236509).
  - Ha habido problemas intermitentes con getUserMedia en PWA (https://bugs.webkit.org/show_bug.cgi?id=185448).
  - No he podido confirmar cambios en 2025–2026.
  - Una app nativa (WKWebView con el modo de fondo de audio, o Swift con Metal) resuelve el segundo plano (https://developer.apple.com/forums/thread/689182).

## D) Alternativas a las partículas

- **Rive:** máquinas de estado nativas y archivos muy pequeños; en un caso declarado, de 150 KB a 15 KB (https://callstack.com/blog/lottie-vs-rive-optimizing-mobile-app-animation). Se pausa sola cuando no hay nada animándose (https://rive.app/docs/getting-started/best-practices.md). En los ejemplos encontrados, la boca se mueve con una entrada numérica según la amplitud del audio (https://contra.com/p/E2qvgqQc-interactive-character-design-for-ai-interview-app). Contras: el runtime WASM pesa unos 78 KB y hay que diseñar cada forma a mano, así que no puede transformarse en algo arbitrario.
- **Lottie:** interactividad limitada (play, pausa, bucle) y sin transiciones entre estados sin código extra (https://www.motiontheagency.com/blog/lottie-vs-rive). No sirve para un cuerpo reactivo.
- **Live2D:** tiene lipsync por volumen en Web y un plugin MotionSync (https://docs.live2d.com/en/cubism-sdk-tutorials/native-lipsync-from-wav-web). No publica benchmarks para Web, tiene licencia comercial y hace falta un modelo hecho por un artista.
- **SDF, raymarching y metaballs:** el coste es por píxel. Va bien con pocas bolas; con decenas de miles no (https://discourse.threejs.org/t/gpgpu-points-into-metaballs/65457). Hay tutorial de Codrops de 2025 (https://tympanus.net/codrops/2025/06/09/how-to-create-interactive-droplet-like-metaballs-with-three-js-and-glsl/). Da un aspecto líquido muy orgánico, pero cuesta mucho a pantalla completa y no se ve como glifos.
- **Partículas:** son lo único de esta lista que permite transformarse en cualquier forma a partir de un muestreo. Para generar siluetas SVG con IA existen modelos abiertos como OmniSVG y StarVector (https://arxiv.org/html/2504.06263v2, https://arxiv.org/pdf/2312.11556). El emoji en un canvas invisible es más barato e inmediato.

## Conclusiones y recomendaciones

1. **Lo que ya existe:** orbes de voz (también en ASCII), caras de partículas (Qivi) y demos de partículas que cambian de forma. **Lo nuevo:** transformarse en cualquier cosa conservando los ojos, con la forma generada en el momento, todo controlado por un LLM con herramientas.
2. **Riesgos técnicos:**
   - Nadie ha publicado cuántas partículas aguanta un móvil medio; hay que medirlo en tu propio dispositivo.
   - Calentamiento y batería con render continuo.
   - Que no se vea vivo: la identidad depende de los ojos y la anticipación, no del número de partículas.
   - PWA en iOS: audio y micrófono se cortan en segundo plano.
   - Dependencia de la nube, como le pasó a Moxie.
3. **Recomendaciones concretas:**
   - **Partículas:** objetivo de 8.000–20.000 en móvil y hasta unas 40.000 en gama alta, con presupuesto adaptativo según los fps medidos. Es inferencia a partir de Qivi y del dato de 150.000 en WebGL puro.
   - **Tecnología:** three.js con WebGL2 como base y WebGPU solo como mejora opcional. Cada glifo como quad instanciado con un atlas de textura de glifos. Muelles y ruido calculados en GPU (GPUComputationRenderer) o en un vertex shader con muelle analítico.
   - **Ojos:** como capa aparte, fuera del sistema de partículas, para que no se pierdan al transformarse.
   - **Origen de las formas:** muestrear el emoji en un canvas fuera de pantalla como vía principal. SVG o imagen generados por IA, después.
   - **Batería:** pantalla negra, bajar a 30 fps en reposo y pausar con `visibilitychange`.
   - **Plataforma:** prototipar como web. Ir a nativo solo si el segundo plano o la batería se vuelven críticos.
   - **Revisar antes de empezar:** el código de Qivi (MIT), como referencia directa.
