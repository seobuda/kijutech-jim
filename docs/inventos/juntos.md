# Hito 30: compartidas, planes y tableros

Tres frentes, cada uno en su copia de trabajo y su rama (salen de `hito-30-juntos`). Quien coordina las une.

## A. Herramientas compartidas en directo (`hito-30-a`)
La persona pulsa «Compartir» en una herramienta o dice «comparte esto con Marta»: sale un enlace. Quien lo abre con su cuenta la tiene
en sus Herramientas, y las dos ven lo mismo: una toca y a la otra le cambia en menos de un segundo.
- **Aislamiento, lo primero.** Lo compartido va en tablas nuevas (`juntos`: nombre, icono, resumen, spec, estado, version, gente como
  `[{nombre}]`; `juntos_gente`: persona_id, junto_id), con `force row level security` y política: solo entra quien es de ese grupo, o
  quien trae la llave del enlace al unirse (`set_config` dentro de la transacción). Nunca se ve nada más de la otra persona: ni usuario,
  ni recuerdos, ni conversaciones; solo el nombre con el que se unió. Todo con `conPersona`. La llave se guarda como huella, caduca y se
  puede anular. Salirse deja una copia propia; dejar de compartir la deja a cada uno con la suya.
- Cada persona conserva su fila en `inventos`, con `junto uuid` nuevo: su nombre fijado, su orden, su aviso. Lo común vive en `juntos`.
- **Dos a la vez**: `shared/inventos/mezcla.js` → `mezcla(base, mia, suya)` a tres bandas, por dato. Número que han cambiado los dos: se
  suman los cambios. Lista: se suman altas, bajas y campos cambiados, fila a fila, también con filas iguales. Texto o sí/no que han
  cambiado los dos: gana lo que ya estaba en el servidor (en un tablero, la segunda jugada a la vez no vale). Cronómetros: enteros.
  El móvil manda `{ estado, base }` y recibe `{ estado, version }`. Sin red, se mezcla al volver.
- **En directo**: `GET /api/juntos/:id/vivo` (SSE con latido, pasa por Cloudflare), solo mientras está abierta. Al volver a la app se pone al día.
- Por voz funciona igual (`usar_herramienta` escribe donde toca y avisa a las demás), también cambiarla (`cambiar_herramienta`).
- En pantalla: quién está, sin estorbar; un destello suave en lo que ha cambiado otra persona. Los efectos (sonar, celebrar, avisar) solo en el móvil de quien toca.
- Suyos: `server/juntos.js`, `shared/inventos/mezcla.js`, `src/ente/inventos/juntos.ts`, `guardado.ts`, y lo que haga falta en `server/inventos.js`,
  `src/ente/inventos/inventos.ts` y `bolsillo.ts`. En `db.js`, **el paso 5**.

## B. Planes (`hito-30-b`)
«Nos vamos a Roma cuatro días con 600 euros, Ana, Luis y yo» → un plan: itinerario, maleta, gastos y cuenta atrás, ya rellenos y **conectados**.
- Un plan es una fila en `planes` (por persona, con RLS): nombre, icono, `comun` (destino, fechas, gente, presupuesto…) y sus herramientas
  (`inventos.plan uuid`), que son inventos normales sacados del almacén.
- **Conectados**: cada tipo de plan dice qué dato de cada herramienta es cada dato común (`gente` ↔ `gastos_viaje.gente`). Si se cambia en una
  (con el dedo o por voz), cambia en las demás, sin borrar lo apuntado; con listas de filas, solo se toca la columna común.
- Tipos en `server/planes/*.js`, escritos a mano: viaje, boda, mudanza, cumpleaños o fiesta, examen u oposición, bebé, obra en casa, buscar
  piso, campaña de un cliente, lanzamiento, evento de empresa, ponerse en forma, ahorro, vuelta al cole, camping, Navidad… Elegir y rellenar es
  una sola llamada corta (como `server/elige.js`), y las herramientas salen todas a la vez. Si ningún tipo encaja, el ente elige del almacén.
- Pantalla: el plan es una portada con sus herramientas y lo importante de cada una de un vistazo (lo que falta, lo que queda), y se pasa de una
  a otra sin volver atrás. El ente toma la forma del plan.
- Herramienta nueva del ente: `plan`. No se monta un plan si solo pide una herramienta.
- Suyos: `server/planes.js`, `server/planes/`, `src/ente/planes/`. En `db.js`, **el paso 6**, escrito como si el 5 ya existiera.

## C. Tableros (`hito-30-c`)
Pieza nueva `tablero` en el motor: `{ tipo: 'tablero', juego: 'ajedrez', dato: 'partida', … }`. Las reglas van en
`shared/inventos/juegos/<juego>.js` (puras, iguales en móvil y servidor), y la partida entera en **un solo dato de texto** (≤ 2000 letras).
- Juegos: parchís (2 a 4), oca, damas y ajedrez, con todas sus reglas. Contra el ente, con niveles, o entre personas en el mismo móvil. Los
  de tablero y ya hechos del almacén (`parchis`, `oca`…) pasan a usarlo si mejora.
- El ente piensa en el propio móvil, sin Claude ni parar la pantalla. Por voz: «mueve el caballo a f3», «tira el dado».
- Se ve bien y se toca bien a 390 px. Compatible con A: como la partida es un texto, dos jugadas a la vez no se mezclan.
- Suyos: `shared/inventos/juegos/`, `motor.js`, `motor.d.ts`, `pintor.ts` (mejor en un archivo aparte, `tablero.ts`), `server/almacen/juegos.js`, `docs/inventos/lenguaje.md`.

## D. Bancos de preguntas (misma copia de trabajo que quien coordina)
`server/bancos/*.js`: preguntas de trivial, rosco y otras, comprobadas. Al sacar la herramienta se le pone una tanda al azar.

## Reglas para trabajar a la vez
- Cada uno solo en su carpeta y su rama; commits pequeños en español, sin push y sin publicar. Nada de `reset`, `stash` ni reescribir historial.
- No se toca Docker (ni `npm run docker`) ni la base publicada. No se lee ni se imprime `.env`: para las llamadas de verdad,
  `DOTENV_CONFIG_PATH=C:/dev/kijutech-Jim/.env` delante de la orden.
- Puertos de prueba: A 3401–3439, B 3441–3479, C 3481–3519. Deja 10 entre una tanda y otra: hay pruebas que abren también los siguientes.
- Llamadas de pago: hasta 0,5 $ cada uno. Se dice al final.
- El PC está sirviendo la versión publicada: como mucho dos tandas de Playwright a la vez por persona.
- La pantalla, en castellano llano y corto. Capturas a 390×844, y se miran.
