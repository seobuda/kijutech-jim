# Inventos: cómo encajan las piezas (hito 28)

Objetivo: la persona pide cualquier herramienta («un marcador», «reparte la cena», «una rutina de estiramientos con descansos»)
y el ente **se convierte en ella y funciona**: se toca, se maneja por voz, se corrige hablando y se guarda en su bolsillo.

## Reparto (nadie edita los archivos de otro; si hace falta, se lo pide)
- **Pantalla**: `src/ente/inventos/*`, `src/ente/{main,talk,entity,shapes,formas3d,cuerpo,satelites}.ts`, `src/ente/ente.css`, `src/chat/sse.ts`, `ente.html`, `tests/hito28-pantalla.spec.ts`.
- **Servidor**: `server/inventos.js`, `server/{ente,chat,db,index,usage,memoria,ayudantes,cuaderno,avisos}.js`, `.env.example`, `tests/hito28-servidor.spec.ts`, `scripts/inventos/conversar.mjs`.
- **Taller**: `server/taller.js` y `server/taller-guia.js`, `shared/inventos/*` (el motor), `tests/motor/*`, `scripts/inventos/*` (menos conversar.mjs), `docs/inventos/{lenguaje.md,banco/}`.

## Taller → Servidor (`server/taller.js`)
```js
/** Monta un invento (o cambia el que hay) y lo prueba antes de darlo por bueno. */
export async function construye({ peticion, datos = '', actual = null /* { spec, estado } */ },
  { client, signal, onFase = () => {}, onUso = () => {} })
// → { ok: true, spec, resumen, comoSeUsa, ms, intentos } | { ok: false, error /* en castellano, para la persona */ }
```
- `spec` es la entrada de `compila` (JSON). Con `actual`, `peticion` es el cambio pedido y `spec` la herramienta entera ya cambiada, conservando los nombres de los datos.
- `onFase({ fase: 'piensa' | 'monta' | 'prueba' | 'arregla', nombre?, icono? })`: en cuanto se sepa el nombre y el icono, se dicen.
- `onUso(usage, modelo)` por cada llamada a Claude.
- `INVENTO_MODEL` / `INVENTO_EFFORT`: configurables; el valor por defecto lo decide el banco.

## Servidor → navegador
Tabla `inventos` (por persona, con RLS). Todo lo que se crea se guarda solo; `fijado` = la persona lo ha guardado a propósito.
```
GET    /api/inventos               → { inventos: [{ id, nombre, icono, resumen, fijado, usado }] }  (más recientes primero)
GET    /api/inventos/:id           → { id, nombre, icono, spec, estado, fijado }
PUT    /api/inventos/:id/estado    { estado } → 204
POST   /api/inventos/:id           { nombre?, fijado? } → { ok }
DELETE /api/inventos/:id           → { ok }
```
Con cada mensaje, el navegador manda en `/api/chat` el campo `invento: { id, estado }` si hay uno abierto (el estado manda: es lo último que ha tocado).
Opcionales en `invento`, muy recomendables: `antes` (el estado de un paso atrás, para que «deshaz eso» sepa cómo queda aunque lo último se
hiciera con el dedo) y `ahora` (`Date.now()` del móvil: los cronómetros van con su reloj).

Eventos SSE nuevos:
- `{ type: 'taller', fase, nombre?, icono? }` mientras se monta.
- `{ type: 'tool', name: 'crear_herramienta' | 'cambiar_herramienta', input: { id, nombre, icono, spec, estado } }`
- `{ type: 'tool', name: 'usar_herramienta', input: { id, estado, efectos } }` (el servidor ya ha hecho los pasos con el motor: el navegador adopta el estado y aplica los efectos; si `deshacer: true`, el navegador vuelve atrás un paso)
- `{ type: 'tool', name: 'bolsillo', input: { hacer: 'ver' | 'sacar' | 'fijar' | 'renombrar' | 'borrar' | 'cerrar', ... } }` — `ver` trae `inventos`; `sacar` trae lo mismo que crear.
  (si con `deshacer` no viene `estado`, el servidor no sabe cuál era: manda el que tenga la pantalla). «Deshaz eso» justo después de un cambio
  llega como un `cambiar_herramienta` con la de antes. `calcula` y `mira` (solo leer) no mandan evento.
- `{ type: 'taller', fase: 'falla' }`: no ha salido; se quita la animación y sigue lo que hubiera.
- `volver_a_forma` también cierra la herramienta abierta.

Los efectos `pregunta` se mandan como mensaje automático oculto: `[Aviso automático] La herramienta «X» te pregunta: …`.

## Reglas para trabajar a la vez
- Todos en la rama `hito-28-inventos`, en la misma carpeta. Prohibido `git stash`, `checkout`, `reset`, `rebase`, cambiar de rama o `git add -A`: añade solo tus archivos por su nombre y haz commits pequeños en español. Sin push, sin publicar.
- Nunca leas ni imprimas `.env`. No toques contenedores (`docker`), ni lances `npm run docker`.
- Cada uno compila en su carpeta y usa sus puertos: Pantalla `DIST_DIR=dist-a`, 3211-3219 · Servidor `dist-b`, 3221-3229 · Taller `dist-c`, 3231-3239. (`DIST_DIR=dist-a npx vite build`; `DIST_DIR=dist-a TEST_PORT=3211 npx playwright test hito28-pantalla`).
- Llamadas de pago a Claude u OpenAI: Pantalla hasta 0,5 $, Servidor hasta 2 $, Taller hasta 6 $. Lleva la cuenta y dila al final.
- Las pruebas, en tandas cortas; no satures el PC (está sirviendo la versión publicada).
- Castellano llano en todo lo que lea la persona. Código, comentarios y nombres, como el resto del proyecto.
