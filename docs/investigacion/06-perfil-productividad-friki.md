# El ente en el despacho: qué haría que un perfil "friki" lo quiera (28-11-2026)

Pregunta: con un perfil de productividad, ¿qué haría que la gente más friki quiera tener el ente
en el móvil, en su mesa? ¿Y qué de eso puede ser una barrera de entrada?

## Qué compra hoy este público (y por qué)

- **Pantallas de escritorio "hackeables"**: TRMNL (e-ink con plugins de la comunidad, un fondo
  para pagar a creadores y su compromiso de que el aparato nunca dejará de funcionar si la empresa
  cierra), Tidbyt (cuando su empresa dejó los servidores, la comunidad creó Tronbyt para seguir
  usándolo en local), relojes de píxeles Ulanzi/AWTRIX controlados por MQTT. Lo que les gusta:
  **que se puede programar, mandarle avisos desde cualquier cosa y que no dependa de nadie**.
- **Ecosistemas de extensiones**: Raycast tiene más de 1.500 extensiones de la comunidad (GitHub,
  Jira, Linear…), unas 30 nuevas por semana; el Stream Deck de Elgato, cientos de plugins en su
  tienda. La comunidad construye lo que la empresa nunca haría y eso retiene.
- **Temporizadores de foco con personaje o juego**: Focus Friend (la judía que teje, de Hank Green)
  llegó al nº 1 de la App Store y fue la app del año de Google Play en 2025; vende aspectos del
  personaje. Focustown (2026) ingresaría unos 45–65 mil $ al mes según estimaciones externas, con
  suscripción de 6,99 $/mes o 19,99 $/año. Forest, FocusFlight y otros viven de lo mismo.
- **El móvil viejo como pantalla**: el modo StandBy de iPhone y apps para Android que convierten el
  móvil en reloj y panel de mesa mientras carga. Ninguna tiene personaje ni se conecta a nada.

## Ideas para el ente, de más a menos atractivas para este público

### 1. Modo escritorio (el móvil en horizontal, cargando)
Al ponerlo en horizontal en un soporte, el ente pasa a **modo mesa**: reloj, próxima reunión, anillo
de foco, todo sobre negro y moviéndose un poco para no quemar la pantalla OLED. Es el uso diario
que justifica tenerlo y lo que no tiene ninguna app de foco.

### 2. Webhooks: "cualquier cosa puede hablarle al ente"
Una dirección privada a la que cualquier servicio manda avisos y el ente reacciona con su cuerpo:
- Falla el CI de GitHub → se pone rojo y "glitchea"; pasa → ✅.
- Una venta en Stripe o un formulario nuevo → celebra con una lluvia de glifos dorados.
- Una tarea completada en ClickUp, un servidor caído, la lavadora de Home Assistant…
- Compatible con `curl`, Zapier, n8n, Make, Home Assistant y MQTT.
Es exactamente lo que hace triunfar a Tidbyt/TRMNL/AWTRIX, pero con un personaje que **reacciona**
en lugar de una línea de texto. Y conecta con la herramienta de la agencia.

### 3. Semáforo de "no molestar"
Con el móvil mirando hacia fuera, el ente brilla rojo mientras estás en foco y verde cuando estás
libre, como las luces de "ocupado" (Luxafor, Busylight) que se venden a 50–100 €. En una oficina o
en casa con familia es útil de verdad y muy visible (publicidad gratuita).

### 4. Estadísticas para frikis
- **Mapa de calor de foco** como el de contribuciones de GitHub: cada cuadrado, un día; más
  intenso, más minutos de foco. Rachas, mejores horas, qué tipo de tarea bloqueas.
- Exportar en CSV/JSON y una API para leerlas. A este público le encanta medir.

### 5. Extensiones de la comunidad ("formas" y "reacciones")
Que cualquiera pueda crear una forma, una reacción o una integración (un archivo con su dibujo y
su lógica) y compartirla en una galería. Con el tiempo, un fondo para pagar a los creadores, como
TRMNL. Es la barrera más fuerte a largo plazo (ver abajo).

### 6. Control desde el ordenador
Extensión para Raycast y plugin para Stream Deck: "empezar foco 50 min" desde el teclado o un botón
y el ente del móvil se convierte en reloj. Llegar a sus tiendas es distribución gratuita entre
justo este público.

### 7. Detalles que enamoran a un friki
- **Modo terminal**: el ente responde a comandos (`/foco 25`, `/estado`, `/lista`), con estética
  de consola y sus logs cayendo como lluvia de glifos.
- **Trae tu propia clave** (Anthropic/OpenAI) en un plan barato o gratuito: control y privacidad.
- **Huevos de pascua**: código Konami, formas retro en píxeles, comandos secretos.
- **Pieles de glifos** coleccionables (Focus Friend demuestra que se pagan los aspectos).
- **Promesa de no dejarte tirado**: exportar todo y, si un día el servicio cierra, poder
  ejecutarlo tú (lección de Tidbyt y compromiso de TRMNL). Da una confianza enorme a este público.

## Barreras de entrada que salen de aquí

1. **Ecosistema de extensiones y webhooks (efecto red).** Cada integración que hace la comunidad
   hace el ente más útil para todos y más difícil de abandonar; un competidor tendría que
   reconstruir el catálogo entero. Es la barrera de Raycast, Stream Deck y TRMNL. Requiere abrir
   una API sencilla y cuidar a los creadores desde el principio.
2. **Datos de foco acumulados** (ya visto en `04-barreras-de-entrada.md`): meses de mapa de calor y
   patrones personales que no tiene ninguna otra app.
3. **Inversión del usuario en su ente**: pieles compradas, formas creadas, el ente que ha crecido,
   las integraciones montadas en su despacho. Cuanto más configurado, más cuesta cambiar.
4. **Marca entre la comunidad friki**: quien llega primero con buena reputación (abierto, sin
   encerrarte, con API) se queda con este público, que además recomienda y escribe tutoriales.

## Recomendación

Empezar por **modo escritorio + webhooks + semáforo de no molestar**: son baratos, se ven al
instante, nadie los tiene juntos con un personaje, y los webhooks son la semilla del ecosistema
(la barrera). Después, el mapa de calor de foco y la API de extensiones.

## Fuentes

- TRMNL: [blog y fondo de creadores](https://trmnl.com/blog), [desarrolladores](https://usetrmnl.com/developers), [Boing Boing](https://boingboing.net/2026/07/07/trmnl-hackable-e-ink-dashboard-to-put-anywhere.html), [plugin de Buffer](https://buffer.com/resources/buffer-trmnl-case-study/), [awesome-TRMNL](https://github.com/eindpunt/awesome-TRMNL), [ecosistema de plugins](https://www.geeky-gadgets.com/trmnl-plugins-e-ink-screen-ecosystem/)
- Tidbyt y Ulanzi: [Tronbyt](https://github.com/orgs/tronbyt/repositories), [Hackster sobre el futuro sin servidores de Tidbyt](https://www.hackster.io/news/tom-macwright-prepares-tidbyt-owners-for-a-future-without-tidbyt-s-servers-6213f09d2610), [Hackaday](https://hackaday.com/2025/03/29/open-source-framework-aims-to-keep-tidbyt-afloat), [Pixlet](https://github.com/tidbyt/pixlet)
- Raycast y Obsidian: [reseña de Raycast 2026](https://dev.to/jangwook_kim_e31e7291ad98/raycast-review-2026-the-mac-launcher-that-replaced-4-apps-mcp-setup-guide-3ag2), [This Week in Raycast](https://buttondown.com/thisweekinraycast/archive/this-week-in-raycast-october-5-october-11-2026/), [estudio sobre plugins de Obsidian](https://arxiv.org/html/2602.17018v1)
- Stream Deck: [Elgato Marketplace](https://www.elgato.com/us/en/explorer/products/marketplace), [cómo crear un plugin](https://www.elgato.com/eu/ro/explorer/software/stream-deck/how-to-make-your-own-stream-deck-plugin/), [Videoguys](https://videoguys.com/blogs/news-and-sales/elgato-marketplace-how-stream-deck-plugins-work-and-what-you-can-download)
- Foco con personaje: [Focus Friend, TechCrunch](https://techcrunch.com/2025/08/18/hank-greens-focus-friend-app-is-climbing-the-app-store-charts-and-its-extremely-cute), [app del año de Google Play](https://techcrunch.com/2025/11/18/hank-greens-focus-friend-is-google-plays-app-of-the-year), [Appfigures](https://appfigures.com/resources/insights/20250905?f=1), [Focustown](https://screensdesign.com/discover/apps/focustown-pomodoro-timer/), [paywall de Focustown](https://adapty.io/paywall-library/focustown/), [FocusFlight](https://screensdesign.com/apps/focusflight-deepfocus-timer/), [Exocus](https://appgoblin.info/apps/6448949389)
- Móvil como panel: [Computerworld](https://www.computerworld.com/article/3699114/android-smart-display.html), [StandBy en iPhone](https://www.cultofmac.com/how-to/iphone-standby-mode), [StandBy Mode Pro](https://www.producthunt.com/posts/standby-mode-pro)
