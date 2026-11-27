# Progreso

## Hito actual
**Hito 7 completado** (v0.7). **El MVP está terminado**: los 7 hitos están hechos y verificados.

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

Tests: `npm test` (21 tests: 20 pasan con llamadas reales a Claude y OpenAI y 1 opcional del
túnel, que se salta salvo que se le pase `MARK_URL`/`MARK_PIN`).

## Falta (no lo puedo verificar yo)
Las pruebas en un teléfono real: micrófono, sonido por el altavoz, desbloqueo de audio en iOS,
toque, PWA instalada y datos móviles. Los pasos exactos están en el `README.md`, sección "Qué NO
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
