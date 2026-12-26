# El almacén: herramientas ya hechas

`server/almacen/<categoría>.js`: cada una exporta `titulo`, `icono` y por defecto la lista de herramientas. El ente busca aquí
antes de llamar al taller: si una sirve, le pone los datos de la persona y la abre, sin construirla ni pagarla.

```js
{
  id: 'gastos_viaje',                       // único en todo el almacén
  pide: ['…', …],                           // de 6 a 10 frases reales para pedirla, dichas de formas MUY distintas
  para: 'Para qué sirve y, si se puede confundir, para qué NO',  // una o dos frases: con esto se elige
  ajusta: { gente: 'quiénes son: [{"nombre":"Ana"}]', meta: 'puntos para ganar' },  // los datos que se rellenan al sacarla
  invento: { nombre, icono, resumen, datos, calculos, cronos, acciones, cuerpo, pantalla, como_se_usa },
  pruebas: [ { con: { gente: ['Eva', 'Iker'] }, lee: ['Eva'], pasos: [ … ] } ],
}
```

- El lenguaje de `invento`, con sus reglas de buena herramienta: `GUIA` en `server/taller-guia.js` (y `lenguaje.md`).
- `ajusta`: todo lo que la gente suele decir al pedirla (nombres, cantidades, metas, plazos, opciones). La forma, siempre a la
  vista. Solo cambia datos: nada de lo que diga la persona puede estar fijo en `pantalla` ni en `resumen`.
- Datos de partida neutros: listas vacías, o «Jugador 1» si hacen falta para que funcione. Nunca gastos ni nombres inventados.
- Fechas de partida: `'$hoy'`, `'$hoy+7'`, `'$hoy-3'` en los datos.
- Bancos: `'$banco:trivial:60'` en un dato pone 60 preguntas de `server/bancos/trivial-*.js` al azar, repartidas por tema y dificultad
  (`'$banco:trivial:60:temas'`: solo de los temas que haya en el dato `temas`). A su lado queda `<dato>_van`, que recuerda por dónde va; con el
  paso `{ trae: 'preguntas', banco: 'trivial', cuantas: '60', temas: 'temas', luego: 'han_llegado' }` llega otra tanda sin repetir ninguna
  hasta que hayan salido todas. Sin red no llega: tiene que poderse seguir con las que hay. Se comprueban con `node scripts/inventos/bancos.mjs`.
  En `pruebas`, `banco: { preguntas: […] }` pone unas fijas.
- `pruebas`: `con` son datos de `ajusta`; `lee`, lo que se tiene que leer (texto; `a|b` vale cualquiera; `{ no: 'x' }`; `{ efecto: 'celebra|di|suena|avisa' }`
  de lo último hecho). Los resultados se calculan a mano, no se copian de lo que sale.
- Pasos: `{envia: 'Botón', valores: {…}}` `{pulsa: 'Botón'}` `{pon: 'Etiqueta', valor}` `{marca|quita|toca: 'texto de la fila'}` `{casilla: 0}`
  `{accion: 'nombre'}` `{espera: segundos}` `{lee: […]}`. En un tablero: `{dice: 'caballo a f3'}` `{tira: true}` `{ente: true}` (su turno) `{otra: true}`. Si hay varios iguales, `cual: 1`.

## Comprobar
- `node scripts/inventos/almacen.mjs viajes [--id=gastos_viaje] [--ver]`: la compila, la maneja al azar y hace sus pruebas.
- `ALMACEN=viajes TEST_PORT=32xx npx playwright test hito29-almacen`: la abre en un móvil de 390×844, avisa de lo cortado o tapado y deja
  hojas de fotos en `tests/screenshots/almacen/viajes-NN.png`.
- Mientras se escribe una categoría, `ALMACEN_SOLO=viajes` delante de las dos órdenes: así no molesta otra que esté a medias.

## Medido (26-dic-2026, `claude-haiku-5-5`)
`node scripts/inventos/elegir.mjs <grupo>` (unos 0,08 $ por 200 peticiones) y `node scripts/inventos/espera.mjs --n=48` (unos céntimos).

| Peticiones | Hechas | Casi | A medida | Mediana de elegir |
|---|---|---|---|---|
| Examen D, a ciegas, primera pasada (200, 10 de ellas imposibles) | 131 | 12 | 57 | 0,8 s |
| Examen D, después de corregir lo que se vio | 126 | 21 | 53 | 0,8 s |
| Ajuste (190), antes de las 30 últimas | 142 | 10 | 38 | 0,8 s |
| Ajuste (190), al final | 162 | 5 | 23 | 0,7 s |

- «Hecha» es que ha elegido una y ha rellenado los datos; no que esté comprobado que acierta. Leyendo la primera pasada a mano salieron
  varias que se dejaban un dato sin decirlo. De ahí el vigilante de números dichos con palabras y las listas que ya se pueden rellenar.
- El examen D ya no vale para medir a ciegas: 24 se vieron antes de tiempo y las 200 después de la primera pasada.
- De punta a punta, con el ente hablando (48 peticiones, 14 acaban en herramienta): mediana 6,8 s; las que no se piensa, de 2,3 a 3,4 s;
  de cero, de 10 a 19 s. Muestra pequeña: entre pasadas de 24 la mediana ha ido de 6,2 a 7,9 s.

## Lo que se sabe que falla
- Contar tandas («las chicotás») saca el contador de contracciones de parto: funciona, pero el tema no es.
- El parchís es solo dado y turnos.
- Sin herramienta clara: retención de clientes, gastos anuales del coche, edad del perro, clave de una sala de escape.
