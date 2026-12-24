# Proyecto: el ente

## Objetivo
Web app que se abre en el navegador del móvil. El "ente" es una inteligencia artificial con cuerpo
hecho de partículas de código sobre fondo negro, con la que se habla por voz o por texto. Responde
con la API de Claude, habla con voz sintética, se transforma según lo que dice y recuerda a cada
persona. Uso interno por ahora; publicado en https://ente.kijutech.com.
(Hasta el hito 23 existió además "Mark", un personaje de dibujos. Se borró a petición del usuario.)

## Reglas de trabajo (obligatorias)
- Trabaja de forma totalmente autónoma. NO preguntes nada al usuario. Ante cualquier duda,
  elige la opción más simple que cumpla el objetivo y anótala en `DECISIONS.md`.
- Si algo te bloquea, busca una alternativa,
  anótala y continúa. Solo deja pendiente lo que sea físicamente imposible para ti.
- Mantén `PROGRESS.md` actualizado: hito actual, qué está hecho, qué falta, cómo retomar.
- Instala todo lo que necesites (paquetes npm, Playwright, cloudflared) sin pedir permiso.
- No leas ni imprimas `.env`. Las claves solo las usa el servidor en ejecución.
  Crea `.env.example` con los nombres de las variables. `.env` debe estar en `.gitignore`.
- Antes de usar cualquier API (Anthropic, OpenAI), consulta su documentación actual para
  confirmar nombres de modelos y parámetros. Los modelos deben ser configurables en `.env`
  con valores por defecto actuales (para Claude, un modelo rápido y reciente).

## Git (copias de seguridad)
- Una rama por hito: `hito-1-personaje`, `hito-2-chat`, etc.
- Commits pequeños y frecuentes con mensajes claros en español.
- Al cerrar un hito verificado: merge a `main`, tag `v0.N` y `git push` (ramas y tags).
- Nunca `push --force`. Nunca reescribas historial.

## Stack
- Frontend: Vite + TypeScript, sin framework. Cuerpo en WebGL (`src/ente/`).
- Backend: Node + Express. Sirve el frontend compilado y expone `/api/*`. Las claves viven solo aquí.
- PostgreSQL (con pgvector), obligatorio. Esquema por pasos en `server/db.js`: un paso publicado no se edita.
- Cada persona entra con su cuenta. El `APP_PIN` solo sirve para crear la primera, la que administra.
- Variables: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `APP_PIN`, `DATABASE_URL`.

## Aislamiento entre personas (no romper)
- Los datos personales solo se leen y escriben con `conPersona(id, …)` de `server/db.js`.
- Toda tabla nueva con `persona_id` lleva `force row level security` y su política.
- `tests/hito24-cuentas.spec.ts` tiene que pasar siempre.

## Personaje e interfaz
- Pensada para móvil en vertical, el ente a pantalla casi completa. Subtítulo, micrófono y «Escribir».
- Transiciones suaves, nunca saltos bruscos. Los dos ojos se conservan siempre.
- Habla español, con frases cortas para decirse en voz alta, sin markdown.
- iOS: el audio se desbloquea con el primer toque.

## Publicar
- `npm run docker` actualiza la versión publicada: solo con el visto bueno del usuario.

## Verificación (obligatoria en cada hito)
- Usa Playwright con viewport de móvil (390x844). Haz capturas y MÍRALAS: comprueba que
  el ente y los textos se ven completos y sin nada descolocado.
- Para animaciones, toma varias capturas separadas en el tiempo y confirma que cambian.
- Prueba el circuito completo en modo texto: enviar mensaje, recibir respuesta, comprobar
  que se ejecutaron herramientas (estado en `window.__ente` para los tests).
- Prueba `/api/tts` y `/api/stt` con llamadas reales (usa el audio generado por TTS como
  entrada de STT).
- Sin errores en la consola del navegador ni en el servidor.
- Tests guardados en `tests/` y ejecutables con `npm test`.

## Entrega final
En `README.md`: cómo arrancar, cómo abrirlo en el móvil, qué funciona verificado, y una
lista clara de lo que NO has podido verificar (como mínimo: micrófono y audio reales en
un teléfono) con los pasos exactos para que el usuario lo pruebe.
