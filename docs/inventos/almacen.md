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
- `pruebas`: `con` son datos de `ajusta`; `lee`, lo que se tiene que leer (texto; `a|b` vale cualquiera; `{ no: 'x' }`; `{ efecto: 'celebra|di|suena|avisa' }`
  de lo último hecho). Los resultados se calculan a mano, no se copian de lo que sale.
- Pasos: `{envia: 'Botón', valores: {…}}` `{pulsa: 'Botón'}` `{pon: 'Etiqueta', valor}` `{marca|quita|toca: 'texto de la fila'}` `{casilla: 0}`
  `{accion: 'nombre'}` `{espera: segundos}` `{lee: […]}`. Si hay varios iguales, `cual: 1`.

## Comprobar
- `node scripts/inventos/almacen.mjs viajes [--id=gastos_viaje] [--ver]`: la compila, la maneja al azar y hace sus pruebas.
- `ALMACEN=viajes TEST_PORT=32xx npx playwright test hito29-almacen`: la abre en un móvil de 390×844, avisa de lo cortado o tapado y deja
  hojas de fotos en `tests/screenshots/almacen/viajes-NN.png`.
- Mientras se escribe una categoría, `ALMACEN_SOLO=viajes` delante de las dos órdenes: así no molesta otra que esté a medias.
