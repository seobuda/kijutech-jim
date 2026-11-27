# Decisiones

Decisiones tomadas de forma autónoma (opción más simple que cumple el objetivo).

## Hito 1
- **Servidor en JavaScript (ESM) sin TypeScript.** Evita un paso de compilación extra para el
  backend; el frontend sí usa TypeScript con Vite.
- **Sesión por cookie httpOnly en memoria.** Al acertar el PIN se crea un id aleatorio
  (`mark_sid`, 7 días). Se reinicia al reiniciar el servidor (no hay base de datos). Tras 5
  fallos seguidos desde una IP se bloquea el login 1 minuto.
- **`/api/login` y `/api/session` son públicas**; el resto de `/api/*` exige sesión.
- **Si ya hay sesión, la pantalla de entrada muestra solo "Empezar"**: hace falta un toque
  igualmente para desbloquear el audio en iOS.
- **Tests con un PIN propio (`4321`)** pasado por variable de entorno al servidor de pruebas;
  `dotenv` no sobrescribe variables ya definidas, así que no interfiere con `.env`.
- **Esqueleto con convención espejo**: en brazos y piernas, un ángulo positivo significa "hacia
  fuera del cuerpo" en ambos lados. "L"/"R" se refieren al lado de la pantalla.
- **Interpolación exponencial por canal** hacia una pose objetivo; la capa siempre activa
  (respiración, balanceo de cabeza, parpadeo) se suma después y no se interpola.
- **La mirada** sigue al puntero/toque durante 4 s; después vaga aleatoriamente.
- **Iconos PNG de la PWA** generados desde `public/icon.svg` con `node scripts/icons.mjs`.
- **Diseño de Mark**: niño-mascota con cabeza grande, sudadera turquesa, pantalón azul y
  zapatillas coral. Diseño propio.
- **Servidor de tests propio (`tests/global-setup.ts`)** en lugar del `webServer` de Playwright,
  que tardaba ~1 min en cerrarse en Windows.
- **Las capturas de los tests no se suben a git** (`tests/screenshots/` en `.gitignore`).
