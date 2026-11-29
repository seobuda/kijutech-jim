# El proyecto, en una página (para las revisiones)

Foto del proyecto a 29-11-2026 (versión `v0.16`). Es lo que leen los revisores antes de opinar.
Hay que actualizarla cuando el proyecto cambie de forma importante.

## Qué es

Una web app para el móvil (PWA, se instala desde el navegador sin pasar por la App Store) con un
**compañero de IA con cuerpo**. Se le habla por voz o por texto; responde con voz sintética y con su
cuerpo, que se mueve de forma coherente con lo que dice y hace. Es un proyecto personal de una sola
persona (sin equipo), hecho íntegramente con un agente de programación, que se plantea como producto
a largo plazo.

Tiene dos cuerpos con el mismo cerebro (Claude) y la misma voz (OpenAI):

- **Mark** (`/`): personaje de dibujos animados en SVG, para niños. Fue la prueba inicial.
- **El ente** (`/ente`): **el producto de verdad**. Es un ser hecho de miles de glifos de código (0, 1 y
  símbolos) sobre una pantalla negra (OLED: gasta poca batería), con dos ojos que conserva siempre. Se
  transforma en lo que le pidas ("transfórmate en un perro"), dibuja, enseña listas, hace de reloj de
  foco, busca en internet… Perfil adulto, pensado para **productividad**.

## Visión del dueño

- Perfiles tipo Netflix (cada persona o uso, su perfil). El suyo, el de productividad.
- Ahora mismo **no** busca vender: quiere acumular tantas capacidades complejas y creativas que
  copiarlo sea difícil (barrera de entrada).
- Método actual: **simular puestos de trabajo** empezando por un becario que trabaja para una
  persona, y convertir cada encargo típico en una capacidad medible.
- Web primero; quizá app nativa más adelante (no tiene decidido si usar Mac ni Capacitor).

## Lo que hace hoy (todo verificado con tests automáticos y llamadas reales)

**Presencia y cuerpo**
- Cuerpo de partículas vivo: respira, parpadea, mira (sigue el dedo; con la cámara, sigue tu cara),
  cambia de ánimo según la hora, se marea al sacudir el móvil, gira en 3D al inclinarlo.
- Se transforma en cualquier emoji, escribe cifras y palabras con su cuerpo, dibuja esquemas y gráficos
  (SVG), se divide en objetos para contar.
- Se deja tocar: saltar con doble toque, ronronear al acariciar, pellizcar para cambiar de tamaño.
- Juega (piedra-papel-tijera con la mano ante la cámara, adivinar el emoji que se va formando), baila
  al ritmo de la música, tiene vida propia en reposo (bosteza, da vueltas).
- Entiende gestos de la mano con la cámara (✌️ empieza un foco, 👍 le alegra).

**Conversación**
- Voz de entrada (pulsar para hablar o **modo conversación** sin tocar nada) y de salida frase a frase
  mientras piensa, con interrupción natural (le hablas y se calla). Subtítulos.
- Ve fotos de la cámara ("¿qué es esto?", traduce textos, pasa notas a lista).
- Contexto de la app en cada mensaje (hora, si estás delante, foco en marcha, qué hay en pantalla).

**Productividad**
- Reloj de foco vivo con ritual (antes: "¿qué harás si te atascas?"; después: terminado / a medias /
  atascado), pantalla siempre encendida durante el foco, modo mesa.
- Listas que se tachan con el dedo y sobreviven a recargar.

**El becario (hitos 14–16)**
- "Búscame una caja de PC con cristal y madera": busca (localizado en España), **abre las fichas reales
  de las tiendas** en el servidor y enseña una **galería** con foto, precio, disponibilidad, tienda y
  valoración. Seguimiento: "más fotos de la segunda", "la más barata", "quita las agotadas". Avisa de
  precios sospechosos (posible fraude) y de fichas que no son exactamente lo pedido.
- Banco de encargos medible: 7 de 8 encargos de compra reales traen 2 o más fichas con foto (media
  2,6), en unos 11 s. Las grandes tiendas con antirrobots (Amazon, PcComponentes, Decathlon) se esquivan.
- **Compara** en tabla, **guarda favoritos** (♡), **vigila precios** y avisa si bajan, **lee y resume
  webs**, **redacta emails** y textos (Copiar / Compartir), y con una **foto de un producto** responde
  "¿dónde lo compro?".
- **Recordatorios** ("mañana a las nueve", "dentro de 20 minutos") y **avisos con la app cerrada** (Web
  Push): recordatorios y bajadas de precio; al volver a abrir, el ente cuenta lo que pasó.

**Producto**
- PIN de acceso, bienvenida con ideas, ajustes, aviso sin conexión, página de privacidad, instalable.
- Control de gasto: presupuesto diario por sesión y total, límites por minuto, panel del dueño.
- Seguridad: cabeceras, proxy de imágenes firmado, sin acceso a la red local desde el servidor.

## Cómo está hecho

- Frontend Vite + TypeScript sin framework; servidor Node + Express; sin base de datos (todo en
  memoria y en el móvil; un JSON pequeño para los avisos).
- Cerebro: Claude Haiku 5.5 (rápido y barato) con herramientas y búsqueda web de Anthropic. Voz:
  OpenAI (`gpt-4o-mini-tts`, que **deja de funcionar el 6-ene-2027**) y transcripción.
- Acceso desde el móvil por un túnel de Cloudflare cuya URL **cambia en cada arranque** (rompe la app
  instalada y los avisos): falta un despliegue fijo.
- 67 tests automáticos (Playwright, pantalla de móvil, llamadas reales); 16 hitos con etiqueta en git.

## Límites y lo no probado

- **Nada se ha probado aún en un iPhone real**: micrófono, altavoz, permisos, avisos con la app
  cerrada, rendimiento y batería.
- Usuario único (el dueño); sin cuentas, sin pagos, sin memoria a largo plazo de la persona, sin
  perfiles todavía.
- Coste estimado: céntimos por conversación; la búsqueda y la voz son lo más caro.
- Competencia: ChatGPT, Gemini y Claude tienen voz, memoria y búsqueda; hay muchos "compañeros de
  escritorio" de hardware (Loona DeskMate, Razer AVA…). Análisis previo de barreras en
  `docs/investigacion/04-barreras-de-entrada.md`: lo defendible serían los datos de resultados
  personales (qué focos terminas, qué te desatasca), un personaje reconocible como propiedad
  intelectual y ocupar el hueco del "móvil en la mesa como compañero sin comprar nada".

## Documentos útiles para profundizar

- `README.md` (qué funciona y qué no), `PROGRESS.md`, `DECISIONS.md` (por qué se hizo cada cosa).
- `docs/becario/encargos.md` (método de encargos y resultados), `docs/investigacion/` (mercado,
  barreras, auditoría de producto, análisis previos).
- Capturas de pantalla reales en `tests/screenshots/` (`h14-real.png`, `h15-claude.png`…).
