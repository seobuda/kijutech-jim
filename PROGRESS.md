# Progreso

## Hito actual
**Hito 12 completado** (v0.12): el ente ve fotos, dibuja con SVG, entiende gestos de la mano,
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
- Hito 9: el ente (`ente.html`, `src/ente/`, `server/ente.js`). Panel de pruebas en `/ente/debug`.

Siguientes pasos propuestos (análisis de Fable, `docs/analisis-ente-fable.md`): migrar la voz
antes del 6-ene-2027 y medir latencia; probar el ente en el iPhone (fluidez y batería); memoria
persistente de tareas y perfiles; modo compacto.

Tests: `npm test` (43 tests: 42 pasan con llamadas reales a Claude y OpenAI y 1 opcional del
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
