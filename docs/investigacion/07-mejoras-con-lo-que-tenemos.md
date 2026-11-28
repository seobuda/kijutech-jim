# Mejoras con lo que ya tenemos: más interactividad y más inteligencia (28-11-2026)

Fuera de alcance (se planificará aparte): memoria, retención, conexión con herramientas,
proactividad con servidor, Telegram y voz nueva. Aquí solo lo que se puede hacer con lo que ya
hay: Claude (con visión), la cámara frontal + MediaPipe, el micrófono, el giroscopio y el cuerpo
de partículas.

## Más inteligencia

### 1. "¿Qué es esto?": el ente ve con la cámara (lo más impactante)
Ya tenemos cámara y Claude acepta imágenes. Al preguntar "¿qué es esto?", "¿qué pone aquí?" o
"¿me queda bien?", se envía un fotograma (reducido a ≤1,15 MP, como recomienda Anthropic) y el
ente responde **y se transforma en lo que ve** (una taza → ☕ hecha de glifos). Usos de
productividad: fotografiar una lista en papel o una pizarra y que la convierta en lista en el
panel; leer un ticket; traducir un cartel. La documentación desaconseja vídeo en tiempo real:
fotogramas sueltos bajo demanda, no streaming. Añadir la cámara trasera.

### 2. Que Claude dibuje cualquier cosa, no solo emojis
Hoy el ente solo puede ser emojis o texto. Una herramienta `dibujar(svg)` en la que Claude genera
un dibujo de líneas sencillo (un cohete, un gráfico de barras, una flecha, el logo de un cliente
descrito, un diagrama de tres cajas) y el ente lo muestrea igual que un emoji. Abre "explícame
con un dibujo" y gráficos: "compárame estos tres precios" → barras de glifos.

### 3. Contar con el cuerpo, paso a paso
Una herramienta de **secuencia** (lista de formas con tiempos) sincronizada con la voz: un
cuento, una receta, los pasos de un proceso o una cuenta atrás. Que el cuerpo vaya cambiando
mientras habla, no solo una forma por respuesta.

### 4. Darle contexto de lo que pasa en la pantalla
Enviar con cada mensaje un pequeño estado: hora, si estás delante (cámara), temporizador en
marcha y cuánto lleva, orientación del móvil, ánimo actual. Así puede decir "llevas 20 minutos,
vas bien" o "es tarde, ¿lo dejamos para mañana?". Coste casi nulo.

### 5. Responder antes
- Caché del prompt de sistema y las herramientas (menos latencia y coste).
- Un modelo rápido para frases cortas y el grande solo cuando hace falta (búsqueda, visión).
- Reaccionar con el cuerpo al instante (ya hay anticipación) y empezar a hablar con la primera
  frase sin esperar al resto.

## Más interactividad (sin red, en el propio móvil)

### 6. Gestos con la mano (MediaPipe Gesture Recognizer)
Ya cargamos MediaPipe para la cara; el reconocedor de gestos es del mismo paquete y también corre
en local. 👍 confirma, ✋ lo calla o pausa el temporizador, ✌️ inicia un foco de 25 minutos,
saludar con la mano lo despierta. Muy "friki" y muy vistoso en un vídeo.

### 7. Tocarlo de verdad
- Arrastrar el dedo: los glifos se apartan y siguen al dedo; acariciarlo → ojos felices.
- Pellizcar: se encoge o se infla; mantener pulsado: se concentra; doble toque: salta.
- Pinchar los objetos mostrados para quitarlos uno a uno (útil para contar con niños o listas).
- Tachar con el dedo un elemento de la lista del panel.

### 8. Sonido y vibración
Sonido generativo suave de los glifos al transformarse, al tocarlos y al sacudirlo (Web Audio, sin
archivos). Vibración en Android (`navigator.vibrate`); en iOS Safari no existe esa API.

### 9. Reaccionar al sonido del entorno
Con el micrófono abierto (modo conversación): **baila al ritmo de la música** (detección de
golpes), se sobresalta con un aplauso o un portazo, se tapa los "oídos" si hay mucho ruido.

### 10. Vida propia en reposo
Cuando nadie le habla: bosteza, juega con sus glifos, construye pequeñas formas solo, mira a los
lados. Con la cámara: **te saluda al volver** ("¡ya estás aquí!") y se duerme si te vas. Es lo que
hace que parezca vivo y no un salvapantallas.

### 11. Juegos rápidos
Piedra, papel o tijera con la mano ante la cámara (gestos del punto 6); adivinanzas en las que se
transforma en pistas; "¿qué emoji soy?" (se transforma poco a poco y adivinas); trivia con el
marcador en glifos. Enganchan y se comparten.

## Recomendación (orden)

1. **Ver con la cámara** (1) + **contexto** (4): lo que más "inteligente" lo hace parecer, con poco
   código porque la cámara y Claude ya están.
2. **Tocarlo + sonido** (7, 8) y **vida propia en reposo** (10): interactividad diaria, todo local.
3. **Gestos con la mano** (6), que además habilita juegos (11).
4. **Dibujar con SVG** (2) y **secuencias** (3): amplían lo que puede mostrar.
5. **Responder antes** (5) en paralelo, porque mejora todo lo demás.

## Fuentes

- Visión de Claude: [documentación oficial](https://platform.claude.com/docs/en/build-with-claude/vision), [qué hace bien y mal la visión](https://theneuralbase.com/anthropic-api/learn/intermediate/what-claude-vision-is-best-at/), [errores leyendo pantallas](https://levelup.gitconnected.com/claude-can-see-my-screen-heres-what-it-gets-wrong-624bdb78b3c3)
- Compañeros con cámara: [Otherhalf AI](https://apps.apple.com/app/id6470370773), [Lepro A1](https://www.androidheadlines.com/2026/01/lepro-a1-is-an-ai-companion-that-bonds-with-you-emotionally.html), [Beni AI y sus riesgos](https://news.lavx.hu/article/beni-ai-aims-to-evolve-companionship-beyond-chatbots-with-multimodal-interaction), [visión frente a profundidad del compañero](https://aiinsightsnews.net/multimodal-ai-companion/)
- Personajes de partículas interactivos: [Qivi, avatar de partículas para agentes](https://discourse.threejs.org/t/qivi-an-expressive-particle-avatar-for-ai-agents-react-three-js/94962.md), [partículas controladas con la mano](https://contra.com/community/PcwGc4Y6-high-performance-3-d-web-experience-with-hand), [TouchNoise: gestos a sonido](https://mt.inf.tu-dresden.de/cnt/uploads/TouchNoiseAM2015.pdf)
