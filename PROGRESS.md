# Progreso

## Cómo retomar (estado al 26-dic-2026)
- Hito 13 cerrado (`v0.13`). El "corte por memoria" era en realidad el servidor cayéndose: al
  interrumpir a Mark, el audio de `/api/tts` abortado lanzaba un error sin capturar
  (arreglado con `pipeline` en `server/voice.js`). Suite completa: 52 pasan, 1 opcional saltado.
- Hito 14 cerrado (`v0.14`): el becario. Fichas de producto con foto y precio reales
  (`server/fichas.js`), proxy de fotos firmado, galería (`src/ente/gallery.ts`), seguimiento, banco
  de encargos (`scripts/becario.mjs`, `docs/becario/`). Última medición: 7/8 encargos con 2+ fichas
  con foto. Suite: 58 pasan, 1 opcional saltado (tests por tandas: ver abajo).
- Hito 15 cerrado (`v0.15`): comparar, favoritos, vigilar precios, leer webs, documentos y foto →
  comprar. Suite: 63 pasan, 1 opcional saltado.
- Hito 16 cerrado (`v0.16`): recordatorios ("mañana a las nueve", "dentro de 20 minutos") y avisos
  con la app cerrada por Web Push (`server/avisos.js`, `src/ente/avisos.ts`, `public/sw.js`). Suite:
  67 pasan, 1 opcional saltado. Pendiente de probar en un iPhone con la app instalada.
- Hitos 17, 18 y 19 cerrados juntos (`v0.19`, 24-dic-2026): voz nueva (la anterior se apaga el
  6-ene-2027), cuerpo 3D con interfaz nueva y estado honesto, y ayudantes que trabajan y se hablan en
  pantalla, representaciones y mapa de «vamos a pensar». Pendiente de probar en un iPhone.
- Hito 20 cerrado (`v0.20`, 24-dic-2026): cuaderno de uso con permiso (`server/cuaderno.js`,
  `src/ente/cuaderno.ts`, `npm run uso`). Siguiente paso: cuando haya unos días de uso, leerlo y sacar mejoras.
- Hito 21 cerrado (`v0.21`, 24-dic-2026): datos en PostgreSQL (`server/db.js`), imagen Docker y
  `despliegue/compose.yaml`, ensayado entero en el PC. Publicado en https://ente.kijutech.com desde el Docker
  del PC (`npm run docker`; túnel «ente» de Cloudflare). Siguiente: memoria y perfiles, y pasarlo al NAS QNAP
  (falta Container Station): mismo túnel, se apaga aquí y se enciende allí.
  La wiki Outline de la agencia NO es de este proyecto: la monta el usuario y luego se conecta.
- Hito 24 (`v0.24`, 24-dic-2026): Mark borrado; cuentas por persona, memoria por niveles y pantalla para
  verla (`server/memoria.js`, `src/ente/recuerdos.ts`). Publicado el 24-dic-2026.
  La cuenta de prueba que administraba se borró el 25-dic-2026 (con su visto bueno); falta que el usuario cree la suya con el PIN. El responsable de privacidad no hace falta de momento (proyecto privado, familia y amigos).
  Vuelta atrás: imagen `ente:v0.23` y copia `antes-v0.24.dump` en el volumen de copias (borrarla cuando ya no
  haga falta: no caduca sola).
- No lanzar a la vez en tandas distintas hito14, 15 y 16: comparten el puerto 3198.
- Hito 25 cerrado (`v0.25`, 24-dic-2026): formas en color y escenas con órbitas (`src/ente/nube.ts`,
  `src/ente/escenas.ts`, `tests/hito25-color.spec.ts`). Publicado el 25-dic-2026.
- Hito 26 cerrado (`v0.26`, 25-dic-2026): la pantalla de la primera cuenta avisa «Serás el administrador». Publicado el 25-dic-2026. Vuelta atrás: imagen `ente:v0.24` y copia `antes-v0.26.dump`.
- Hito 27 (`hito-27-voz-rapida`, 25-dic-2026): voz que suena según llega y transcripción mientras se habla. Publicado con la v0.29.
  Falta que el usuario elija voz (`OPENAI_TTS_VOICE`). Sin probar en un iPhone real.
- Hito 28 (`hito-28-inventos`, 26-dic-2026): **inventos**, el ente se convierte en la herramienta que le pidas. Motor en `shared/inventos/`,
  taller en `server/taller.js`, guardado y voz en `server/inventos.js`, pantalla en `src/ente/inventos/`. Lenguaje y contrato en
  `docs/inventos/`; mediciones en `docs/inventos/banco/resultados.md`. Lleva dentro el hito 27. Publicado con la v0.29.
  Sin probar en un iPhone real.
- Hito 29 (`hito-29-almacen`, sale de `hito-28-inventos`, 26-dic-2026): **almacén** de 418 herramientas hechas (`server/almacen/`, 17 categorías),
  elegir en menos de un segundo (`server/elige.js`), la que casi sirve se abre y se retoca encima, contadores anónimos de lo que gusta
  (`npm run uso`) y avisos de cada día. Mediciones en `docs/inventos/almacen.md`. Publicado el 26-dic-2026 como `v0.29`, junto con los
  hitos 27 y 28. Vuelta atrás: imagen `ente:v0.26` y copia `antes-v0.29.dump`.
- Hito 30 (`hito-30-juntos`, 26-dic-2026; 199 pruebas de pantalla y servidor, 94 de reglas): **compartir herramientas en directo** (`server/juntos.js`, `shared/inventos/mezcla.js`), **planes** que montan
  y conectan varias (`server/planes/`, `src/ente/planes/`), **tableros** (ajedrez, damas, parchís y oca: `shared/inventos/juegos/`) y **bancos de
  preguntas** (`server/bancos/`). Pasos 5 y 6 de la base. Contrato en `docs/inventos/juntos.md`. Publicado el 26-dic-2026 como `v0.30`. Vuelta atrás: `docs/publicar.md` (imagen `ente:v0.29`, copia `antes-v0.30.dump`).
  Sin probar en iPhone real, ni el directo a través de Cloudflare.
- Lo que flojea y por dónde buscarle solución: `docs/pendientes.md`.
- Por tandas en paralelo, cada una con su servidor: `TEST_PORT=3111 npx playwright test hito18`.
- Siguiente: más encargos del becario (`docs/becario/encargos.md`): horarios (trenes), sitios para
  comer, PDFs. Y pasar al NAS.
- `npm test` entero puede tardar >10 min: se puede lanzar por tandas
  (`npx playwright test tests/hito9.spec.ts …`).
- Para el móvil: `npm run movil` en una terminal normal (la URL de cloudflared cambia en cada
  arranque; abrir la raíz). El puerto 3000 lo usa otra app del PC; `movil` usa el 3001.
- Hablado con el usuario (sin decidir): app iOS sin App Store. Recomendado: seguir con la PWA;
  después Capacitor + piezas nativas (audio, Vision, Live Activity del foco, push) con
  TestFlight (cuenta de 99 $/año y Mac); nativa completa solo si el producto se valida. Pendiente
  de saber si el usuario tiene Mac.

## Hito actual
**Hitos 17–19 completados** (v0.19). `server/voz-realtime.js` (voz), `src/ente/cuerpo.ts` y `formas3d.ts`
(cuerpo 3D), `src/ente/satelites.ts` y `corro.ts` (los otros cuerpos y lo que se dicen),
`server/ayudantes.js` (el trabajo en paralelo). Panel de pruebas sin gastar API: `/debug` →
«ayudantes», «mapa», «actores».

**Hito 16 completado** (v0.16): recordatorios y avisos con la app cerrada. "Recuérdame…" suena a su
hora con la app abierta (el ente lo dice) y, con los avisos activados, llega una notificación con la
app cerrada (recordatorios y bajadas de precio); al abrirla, el ente cuenta lo avisado. Cada aviso se
cuenta una sola vez venga por donde venga.

**Hito 15** (v0.15): el becario, segunda parte. Comparativa en tabla, favoritos (♡, en el
móvil), vigilancia de precios con aviso (app abierta), leer y resumir una web, documentos (emails) con
Copiar/Compartir, y foto → "¿dónde lo compro?". Tests: `tests/hito15.spec.ts` con una tienda de mentira
(`tests/tienda.ts`) cuyo precio se cambia en caliente.
Siguiente: hito 16, recordatorios y avisos con la app cerrada (Web Push).

**Hito 14** (v0.14): el becario. "Búscame una caja de PC con cristal y madera" → busca
(localizado en España, sin webs que bloquean), abre 4–6 fichas en el servidor (JSON-LD/Open Graph),
comprueba las fotos y enseña una galería con foto, precio, disponibilidad y tienda; "más fotos de la
segunda", "quita las agotadas", avisa de precios sospechosos.

**Hito 13** (v0.13): el ente como producto. Control de coste (presupuesto diario y
límite por minuto, panel del dueño), PIN robusto (IP real, bloqueo global, barrido de sesiones,
salir), cabeceras de seguridad, salud y apagado limpio; bienvenida con ideas, ⚙ ajustes, aviso sin
conexión, PWA propia con service worker y `/privacidad`; arreglos de uso real de la auditoría de
Fable 5.2 (`docs/investigacion/10-auditoria-producto.md`): sesión caducada recuperable, foco y
lista que sobreviven a recargas, interrupciones recordadas, historial que no se bloquea, foto
automática con toque, modo conversación que se apaga solo, voz propia del ente.

**Hito 12** (v0.12): el ente ve fotos, dibuja con SVG, entiende gestos de la mano,
se deja tocar (saltar, acariciar, pellizcar, quitar objetos, tachar la lista), suena, baila,
tiene vida propia, juega (piedra-papel-tijera, adivinar el emoji) y recibe contexto de la app.
Además, las 11 mejoras del análisis de Fable 5.2 (`docs/investigacion/09-analisis-fable.md`):
Wake Lock y modo mesa, reglas éticas, herramientas en orden, historial deslizante, avisos con
cola, foto con confirmación, ritual de foco, animación por tiempo, mirada de turno,
accesibilidad, micrófono que distingue música y se recupera.

**Hito 11** (v0.11): el ente asiente mientras le hablas, se desordena al sacudir el
móvil, te sigue con la mirada con la cámara (opcional) y cambia de ánimo según la hora.

**Hito 10** (v0.10): el ente gira en 3D al inclinar el móvil (giroscopio).

**Hito 9** (v0.9): el ente de código en `/ente` (cuerpo de glifos con ojos persistentes,
formas desde emoji y texto, lista, reloj de foco, búsqueda visible), con el mismo cerebro y voz.

## Hecho
- Hito 1: servidor Express (`server/`), PIN con sesión por cookie, frontend Vite + TS,
  personaje SVG articulado (`src/character/`) con capa siempre activa. PWA (manifest + iconos).
- Hito 2: 6 expresiones, 8 gestos, escenas `principal`/`escritorio` con humo, objetos, cartel,
  estados visibles y panel `/debug`. Todo pasa por `MarkController` (`src/controller.ts`).
- Hito 3: `/api/chat` con Claude en streaming (SSE) y bucle de herramientas
  (`server/chat.js`, `server/tools.js`); línea de tiempo de frases y acciones en el navegador.
- Hito 4: `/api/tts` (OpenAI) frase a frase, lip-sync con Web Audio y botón de silencio.
- Hito 5: pulsar para hablar (MediaRecorder: webm / mp4 en iOS) → `/api/stt` → conversación.
- Hito 6: búsqueda web (herramienta `web_search` de Anthropic) con la coreografía de escritorio.
- Hito 7: `npm run movil` (build + servidor + túnel cloudflared + URL y QR) y `README.md`.
- Hito 8: capa de comportamiento (`src/character/behavior.ts`), giro de cabeza 2.5D, estudio con
  monitor (`src/scene/scenes.ts`), modo conversación (`src/chat/handsfree.ts`) e interrupción.
- Hito 9: el ente (`ente.html`, `src/ente/`, `server/ente.js`). Panel de pruebas en `/debug`.

Siguientes pasos para vender (`docs/investigacion/10-auditoria-producto.md`): migrar la voz
antes del 6-ene-2027; cuentas + Stripe + SQLite (presupuesto por cliente); sesiones
persistentes; Web Push al terminar el foco; textos legales completos; despliegue fijo. Después:
memoria y perfiles.

Tests: `npm test` (53 tests: 52 pasan con llamadas reales a Claude y OpenAI y 1 opcional del
túnel, que se salta salvo que se le pase `MARK_URL`/`MARK_PIN`).

## Falta (no lo puedo verificar yo)
Las pruebas en un teléfono real: micrófono, sonido por el altavoz, desbloqueo de audio en iOS,
toque, PWA instalada, datos móviles y el modo conversación en iPhone (volumen y permiso del
micrófono al reabrirlo). Los pasos exactos están en el `README.md`, sección "Qué NO
se ha podido verificar".

## Avisos
- `gpt-4o-mini-tts` deja de funcionar el 6 de enero de 2027. Habrá que migrar la voz a la
  Realtime API de OpenAI (cambio aislado en `server/voice.js`).

## Cómo retomar
1. `npm install` y `npx playwright install chromium`.
2. `npm test` compila y ejecuta los tests (levanta su propio servidor en el puerto 3100 con PIN 4321).
3. Local: `npm run build && npm start` → http://localhost:3000 (panel en `/debug`).
4. Móvil: `npm run movil`.
5. Capturas de verificación en `tests/screenshots/` (no se suben a git).
   `node scripts/contact-sheet.mjs salida.png 4 img1.png img2.png ...` las junta en una sola imagen.
