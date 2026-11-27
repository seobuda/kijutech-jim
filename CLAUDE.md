# Proyecto: Mark — personaje animado con cerebro de IA (MVP)

## Objetivo
Web app que se abre en el navegador del móvil. Muestra a "Mark", un personaje de dibujos
animados creado íntegramente con código, con el que el usuario habla por voz o por texto.
Mark responde usando la API de Claude, habla con voz sintética y se mueve de forma
coherente con lo que dice y hace. Es un proyecto de prueba personal.

## Reglas de trabajo (obligatorias)
- Trabaja de forma totalmente autónoma. NO preguntes nada al usuario. Ante cualquier duda,
  elige la opción más simple que cumpla el objetivo y anótala en `DECISIONS.md`.
- No te detengas hasta completar el hito 7. Si algo te bloquea, busca una alternativa,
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
- Frontend: Vite + TypeScript, sin framework. Personaje en SVG animado por código.
- Backend: Node + Express. Sirve el frontend compilado y expone `/api/*`.
  Las claves de API viven solo aquí.
- Sin base de datos. El historial de conversación se guarda en memoria por sesión.
- Acceso protegido por PIN (`APP_PIN` en `.env`): pantalla de PIN al entrar y todas las
  rutas `/api/*` lo exigen.
- Variables: `ANTHROPIC_API_KEY`, `OPENAI_API_KEY`, `APP_PIN`.

## El personaje
- 2D, estilo mascota de dibujos animados, simpático y expresivo, apto para niños.
  Diseño original: no imites personajes existentes.
- SVG con piezas articuladas en jerarquía (esqueleto): torso, cabeza, ojos con pupilas,
  cejas, boca, brazos (hombro, codo, mano), piernas.
- Capa siempre activa: respiración, parpadeo aleatorio, pequeños movimientos de cabeza,
  pupilas que siguen el toque o el ratón.
- Expresiones: neutral, alegre, sorprendido, pensativo, triste, guiño.
- Gestos: saludar, asentir, negar, encogerse de hombros, señalar, celebrar, pensar,
  teclear.
- Boca sincronizada con el volumen del audio mientras habla (Web Audio API).
- Transiciones suaves entre estados (interpolación), nunca saltos bruscos.

## Escenas
- `principal`: Mark de pie, mirando al usuario.
- `escritorio`: Mark sentado ante un ordenador, tecleando.
- Transición entre escenas con efecto de humo (partículas) de 1 segundo aprox.
- Objetos en pantalla: mostrar N objetos (manzana, pera, estrella, pelota) junto a Mark,
  quitar algunos y mostrar un cartel con texto corto.

## Cerebro (API de Claude con tool calling)
- Respuestas en streaming.
- System prompt: Mark es cercano, habla en español, frases cortas pensadas para ser
  dichas en voz alta, sin markdown ni listas.
- Herramientas que ejecuta el frontend:
  `set_expresion(nombre)`, `gesto(nombre)`, `cambiar_escena(nombre)`,
  `mostrar_objetos(tipo, cantidad)`, `quitar_objetos(cantidad)`,
  `mostrar_cartel(texto)`, `limpiar_objetos()`.
- Herramienta de búsqueda web (la del propio API de Anthropic si está disponible).
  Cuando Mark investiga: dice "voy a ello", humo, pasa a `escritorio`, teclea, narra lo
  que encuentra y vuelve a `principal` para dar el resumen.
- Máquina de estados visible: escuchando, pensando, hablando, trabajando.

## Voz (API de OpenAI)
- Entrada: botón grande de pulsar para hablar. Graba con MediaRecorder, envía el audio a
  `/api/stt` y transcribe. Contempla los formatos de audio de iOS Safari.
- Salida: `/api/tts`. Sintetiza frase a frase según llega el streaming para reducir la
  espera. Cola de reproducción ordenada.
- iOS: desbloquea el audio con el primer toque del usuario (pantalla del PIN).
- Campo de texto siempre disponible como alternativa a la voz.
- Botón para silenciar la voz.

## Interfaz
- Pensada primero para móvil en vertical. Personaje a pantalla casi completa.
- Abajo: botón de micrófono, campo de texto y subtítulo con lo último que dice Mark.
- Manifest de PWA para poder añadirla a la pantalla de inicio.

## Hitos (cada uno se verifica antes de pasar al siguiente)
1. Estructura del proyecto, servidor, PIN y personaje visible con capa siempre activa.
2. Expresiones, gestos, escenas, humo y objetos, con un panel de pruebas en `/debug`
   que permita lanzar cada uno con un botón.
3. Chat de texto con Claude en streaming y herramientas moviendo al personaje.
4. Voz de salida con sincronización de boca.
5. Voz de entrada con pulsar para hablar.
6. Búsqueda web con la escena de escritorio completa.
7. Acceso desde el móvil: script `npm run movil` que compila, arranca el servidor y abre
   un túnel HTTPS con cloudflared (`npx cloudflared tunnel --url ...`), e imprime la URL.
   README con instrucciones de arranque en 3 pasos.

## Verificación (obligatoria en cada hito)
- Usa Playwright con viewport de móvil (390x844). Haz capturas y MÍRALAS: comprueba que
  el personaje se ve completo, bien proporcionado y sin piezas descolocadas.
- Para animaciones, toma varias capturas separadas en el tiempo y confirma que cambian.
- Prueba el circuito completo en modo texto: enviar mensaje, recibir respuesta, comprobar
  que se ejecutaron herramientas (expón el estado en `window.__mark` para los tests).
- Prueba `/api/tts` y `/api/stt` con llamadas reales (usa el audio generado por TTS como
  entrada de STT).
- Sin errores en la consola del navegador ni en el servidor.
- Tests guardados en `tests/` y ejecutables con `npm test`.

## Entrega final
En `README.md`: cómo arrancar, cómo abrirlo en el móvil, qué funciona verificado, y una
lista clara de lo que NO has podido verificar (como mínimo: micrófono y audio reales en
un teléfono) con los pasos exactos para que el usuario lo pruebe.
