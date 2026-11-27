# Progreso

## Hito actual
**Hito 3 completado** (v0.3). Siguiente: hito 4 — voz de salida (`/api/tts`) con sincronización de boca.

## Hecho
- Hito 1: servidor Express (`server/`), PIN con sesión por cookie, frontend Vite + TS,
  personaje SVG articulado (`src/character/`) con capa siempre activa: respiración,
  parpadeo aleatorio, balanceo de cabeza y pupilas que siguen el toque/ratón.
  Estado expuesto en `window.__mark`. PWA (manifest + iconos). Tests en `tests/hito1.spec.ts`.

- Hito 2: expresiones (`src/character/expressions.ts`), gestos (`gestures.ts`), escenas
  `principal`/`escritorio` con humo (`src/scene/`), objetos y cartel, estados visibles y panel
  de pruebas en `/debug`. Todo pasa por `MarkController` (`src/controller.ts`).
  Tests en `tests/hito2.spec.ts`.

- Hito 3: `/api/chat` (`server/chat.js`, `server/tools.js`) con Claude en streaming (SSE) y
  bucle de herramientas; catálogo compartido en `shared/catalogo.json`. En el navegador:
  `src/chat/` (cliente SSE, línea de tiempo de frases y acciones, conversación) y campo de
  texto. Tests en `tests/hito3.spec.ts` (llamadas reales a Claude).

## Falta
- Hitos 4 a 7.

## Cómo retomar
1. `npm install` y `npx playwright install chromium`.
2. `npm test` compila y ejecuta los tests (levanta su propio servidor en el puerto 3100 con PIN 4321).
3. Desarrollo: `npm run build && npm start` → http://localhost:3000.
4. Capturas de verificación en `tests/screenshots/` (no se suben a git).
   `node scripts/contact-sheet.mjs salida.png 4 img1.png img2.png ...` las junta en una sola imagen.
