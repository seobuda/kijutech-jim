# Progreso

## Hito actual
**Hito 1 completado** (v0.1). Siguiente: hito 2 — expresiones, gestos, escenas, humo, objetos y panel `/debug`.

## Hecho
- Hito 1: servidor Express (`server/`), PIN con sesión por cookie, frontend Vite + TS,
  personaje SVG articulado (`src/character/`) con capa siempre activa: respiración,
  parpadeo aleatorio, balanceo de cabeza y pupilas que siguen el toque/ratón.
  Estado expuesto en `window.__mark`. PWA (manifest + iconos). Tests en `tests/hito1.spec.ts`.

## Falta
- Hitos 2 a 7.
- Crear `.env` (copiando `.env.example`) con `ANTHROPIC_API_KEY`, `OPENAI_API_KEY` y `APP_PIN`.
  Necesario a partir del hito 3.

## Cómo retomar
1. `npm install` y `npx playwright install chromium`.
2. `npm test` compila y ejecuta los tests (levanta su propio servidor en el puerto 3100 con PIN 4321).
3. Desarrollo: `npm run build && npm start` → http://localhost:3000.
4. Capturas de verificación en `tests/screenshots/` (no se suben a git).
