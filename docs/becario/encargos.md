# El becario: método de los encargos simulados

La idea: para que el ente sea difícil de copiar, no basta con un truco suelto. Hay que resolver cientos
de detalles de "trabajo real". El método es simular puestos de trabajo, empezando por el más básico
(un becario que trabaja para una persona), y convertir cada encargo típico en:

1. una **prueba medible** (lo que el becario entrega: ¿trae foto?, ¿precio?, ¿cuánto tarda?), y
2. una **lista de lo que aún no sabe hacer**.

Los encargos están en `encargos.json`. Los de tipo `producto` se miden solos con:

```
node scripts/becario.mjs        # todos los encargos de producto (llamadas reales, ~2 min)
node scripts/becario.mjs 3      # solo los 3 primeros
```

El script arranca su propio servidor (puerto 3102), le hace cada encargo al ente como lo haría el
usuario, comprueba que las fotos llegan de verdad y guarda el informe en `resultados.md`, junto con el
registro del servidor: qué dominios se abrieron y por qué fallaron los demás. Sin contenido del usuario.

## Qué hace hoy el becario con un encargo de compra (hito 14)

"Búscame una foto de la caja de PC con cristal y madera más top":

1. **Busca** en internet (búsqueda de Anthropic localizada en España y sin las webs que bloquean a robots).
2. **Elige 4–6 fichas** de producto: la web del fabricante, que trae buenas fotos, y tiendas, que traen precio.
3. **Abre cada página** en el servidor y lee lo que publica la propia tienda (JSON-LD de schema.org y
   Open Graph): nombre, marca, precio, moneda, disponibilidad, valoración y fotos (`server/fichas.js`).
4. **Comprueba las fotos** antes de enseñarlas: descarta las rotas y las que no son imágenes de verdad.
   Las buenas quedan en caché, así que aparecen al instante.
5. Si se abren menos de dos, **vuelve a intentarlo** una vez con otras fichas de los resultados.
6. **Enseña la galería**: tarjetas que se pasan con el dedo, con foto, precio, disponibilidad y tienda.
   Tocar una abre todas sus fotos. "Ver en la tienda" abre la página real.
7. **Destaca una** en voz, con su precio real, y avisa si algo no encaja: otro color, agotado o un
   precio sospechosamente bajo.
8. **Seguimiento**: "más fotos de la segunda" (`ver_producto`), "¿cuál es la más barata?", "quita las
   agotadas" (vuelve a llamar a la herramienta con las que quedan; la caché lo hace instantáneo). El
   contexto le dice qué ficha y qué foto está mirando el usuario, así que "esta" se entiende.

## Evolución medida (8 encargos de producto)

| Versión | Encargos con 2+ fichas con foto | Fichas con foto (media) | Con precio (media) | Segundos |
|---|---|---|---|---|
| Primera | 6/8 | 1,9 | 1,6 | 12,6 |
| + lista de webs que bloquean, trampa de Amazon, segundo intento | 5/8 | 1,8 | 1,5 | 11,3 |
| + búsqueda localizada en España y sin webs que bloquean | **7/8** | **2,6** | **2,4** | 11,5 |

Hay bastante variación entre ejecuciones (la búsqueda no es determinista): conviene repetir antes de
sacar conclusiones.

## Lo que se ha aprendido (barrera de entrada)

- Las tiendas grandes (Amazon, PcComponentes, Decathlon, Carrefour…) tienen el desafío de Cloudflare:
  no se intentan saltar. Se esquivan desde la búsqueda (`blocked_domains`) y se aprenden sobre la marcha.
- La web del fabricante casi siempre abre y trae las mejores fotos, pero muchas veces sin precio.
- Una tienda pequeña con un precio absurdo (unos Sony XM5 a 19 €) es una señal de fraude: el becario
  tiene que decirlo, no repetir el dato.
- Los precios en dólares, libras o francos suizos confunden: la búsqueda localizada lo reduce mucho.

## Hito 15: segunda tanda de encargos (hecho)

| Encargo | Cómo lo hace | Verificado (`tests/hito15.spec.ts`) |
|---|---|---|
| "Compárame las dos" | `comparar_productos`: tabla con el precio de la ficha y las características que importan; marca "mi elección" | Usa los datos de las fichas (formato, ventiladores…) y pone "—" en lo que no sabe |
| "Guárdame esta" | `guardar_favorito`, o ♡ en la tarjeta; `ver_favoritos`, `quitar_favorito` | Sobreviven a recargar; el contexto se los dice a Claude |
| "Avísame si baja de 140 €" | `vigilar_precio`: el móvil guarda la lista y pregunta a `/api/precios` al abrir la app y cada media hora | La tienda baja el precio → aviso automático → "ha bajado a 129,90 €, por debajo de tu objetivo"; no se repite |
| "Léete este artículo" | `leer_pagina`: el texto principal (sin menús ni pie), con título, web y fecha | Resume con datos que solo están en el artículo |
| "Redáctame un email…" | `mostrar_documento`: texto completo en pantalla con Copiar y Compartir; en voz, una frase | Email con asunto, saludo, firma "Ana"; Copiar funciona |
| (foto) "¿Dónde compro esto?" | Visión → marca y modelo → búsqueda → `mostrar_productos` | Foto con "logitech MX Master 3S" → busca ese modelo y enseña fichas reales |

## Siguientes encargos (pendientes)

| Encargo | Qué falta |
|---|---|
| "Recuérdame mañana a las nueve…" | Recordatorios con notificación aunque la app esté cerrada (Web Push) |
| "Avísame si baja" con la app cerrada | Lo mismo: vigilar en el servidor y avisar con Web Push |
| "Mírame trenes a Valencia el viernes" | Tarjetas de opciones con hora, duración y precio (horarios) |
| "Busca un sitio para comer mañana a las dos" | Tarjetas de sitios: foto, valoración, distancia, enlace a reservar |
| "Léete este PDF" | PDFs desde enlace (Claude los lee como documento) |
