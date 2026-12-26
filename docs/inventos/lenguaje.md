# Inventos: el lenguaje con el que el ente monta herramientas

Un **invento** es una herramienta que funciona, descrita con datos (JSON). No es código: lo comprueba y lo hace
funcionar `shared/inventos/motor.js`, el mismo archivo en el servidor y en el móvil. `formula.js` son las fórmulas;
los tipos están en `motor.d.ts` y los ejemplos que siempre funcionan, en `tests/motor/`.

```json
{
  "nombre": "Marcador de ping-pong", "icono": "🏓", "resumen": "Lleva los puntos a 11 con diferencia de 2",
  "datos":    { "ana": 0, "luis": 0, "historial": [ { "quien": "Ana" } ] },
  "calculos": { "gana": "max(ana, luis) >= 11 y abs(ana - luis) >= 2 ? (ana > luis ? 'Ana' : 'Luis') : ''" },
  "cronos":   { "partido": {}, "descanso": { "segundos": "60", "repite": false, "al_terminar": [ { "suena": "campana" } ] } },
  "acciones": { "punto_ana": [ { "pon": "ana", "valor": "ana + 1" }, { "si": "gana != ''", "haz": [ { "celebra": true } ] } ] },
  "cuerpo":   { "forma": "texto", "texto": "{ana}-{luis}" },
  "pantalla": [ { "tipo": "boton", "texto": "Punto de Ana", "haz": "punto_ana", "activo": "gana == ''" } ]
}
```

- `datos`: lo que se guarda, con su valor inicial. Números, textos, sí/no, listas de valores o listas de filas (objetos).
- `calculos`: fórmulas que dependen de los datos o de otros cálculos. No se guardan.
- `cronos`: con `segundos` (fórmula) es cuenta atrás; sin él, cronómetro hacia arriba. `al_terminar`: pasos.
- `acciones`: listas de pasos con nombre. También se manejan por voz, así que el nombre se tiene que entender.

## Fórmulas
`+ - * / % ^`, `== != < <= > >=`, `y o no`, `cond ? a : b`, `lista[0]` (desde 0; `[-1]` el último), `fila.campo`, `[1, 2, 3]`,
textos con comillas simples. `lista.campo` da la lista de esos campos. Dividir por cero se enseña como «—».
En las funciones de lista, el segundo dato se calcula fila a fila y ve los campos de la fila por su nombre, además de `fila`,
`indice` (desde 0) y `fuera` (la fila de fuera): `mapa(gente, suma(filtra(gastos, quien == nombre), euros))`.

- Cuentas: redondea(n, dec) suelo techo abs raiz resto limita(n, min, max) logaritmo seno coseno tangente (grados) pi() si(c, a, b) vacio numero
- Listas: suma media cuenta filtra mapa ordena busca posicion alguna todas el_mayor el_menor max min invierte primeros ultimos trozo contiene unicos junta(l, sep) une rango(a, b, paso) repite(v, n)
- Textos: largo mayusculas minusculas recorta parte(t, sep) sustituye(t, a, b) contiene
- Enseñar: euros(n) num(n, dec) pct(n) duracion(seg) fecha(f)
- Fechas («AAAA-MM-DD» y «HH:MM»): hoy() hora() suma_dias suma_meses dias_entre suma_minutos minutos_entre dia_semana dia_mes mes ano
- Azar (solo en acciones): azar(1, 6) elige(l) baraja(l)
- Cronómetros: quedan(c) lleva(c) (segundos) en_marcha(c)

Cada paso ve lo que han cambiado los anteriores, también en la propia fila (`fila.total` después de cambiar `total`). Una cuenta atrás sin `al_terminar` suena y vibra al acabar.

En un paso, `fila: "fila"` es esa misma fila aunque haya otra igual, y en una lista de textos se puede dar el propio texto.

Dentro de una fórmula, los textos llevan comillas simples. Una fecha entera (`2026-12-20`) o una hora sola (`07:30`) sin comillas se entienden como fecha y hora, no como cuentas. Entre comillas simples las llaves no hacen nada: `'x = ' + num(x, 2)`.

Los textos admiten fórmulas entre llaves: `"Total: {euros(total)}"`.

## Pasos de una acción
`{pon: dato, valor: fórmula}` · `{pon: lista, fila: posición, campo: nombre, valor}` · `{anade: lista, fila: {campo: fórmula}}` o `{anade: lista, valor}`
(`al_principio: true`) · `{quita: lista, fila: posición}` o `{quita: lista, donde: condición}` · `{vacia: dato}` · `{si: cond, haz: [...], sino: [...]}` ·
`{cada: lista, haz: [...]}` · `{haz: "otra_accion"}` · `{di: texto}` (lo dice) · `{pregunta: texto}` (se lo manda al ente como si hablara la persona) ·
`{copia: texto}` · `{celebra: true}` · `{vibra: true}` · `{suena: toque|bien|mal|campana|fanfarria|tic}` · `{crono: nombre, orden: empieza|para|reinicia|alterna}` ·
`{avisa: texto, minutos: fórmula}` (recordatorio en el móvil; `cada_dia: true` lo repite a esa hora) · `{no_avises: true}` o `{no_avises: texto}` (quita los suyos) ·
`{trae: lista, banco: 'trivial', cuantas: fórmula, temas: fórmula, luego: 'accion'}` (cambia la lista por otra tanda de un banco de preguntas, solo en las del almacén: `almacen.md`)

La acción `al_estrenar`, si existe, se hace sola una vez al entregar la herramienta: cuentas, reparto o sorteo de lo que ya viene puesto.

## Piezas de la pantalla
Todas admiten `si` (fórmula: solo se ve si se cumple). `tono`: normal luz ente coral suave verde azul morado rosa amarillo (o una fórmula que lo dé).

| tipo | lleva |
|---|---|
| texto | texto, estilo (normal, titulo, grande, nota), tono |
| cifra | valor (fórmula), etiqueta, detalle, tono |
| boton | texto, haz (acción o pasos), estilo (normal, principal, suave, grande), activo, tono |
| contador | dato, etiqueta, min, max, paso, al_cambiar |
| campo | dato, formato (texto, numero, fecha, hora, largo), etiqueta, pista, al_cambiar |
| opciones | dato, opciones (lista fija, `[{texto, valor}]` o fórmula), etiqueta, varias, al_cambiar |
| interruptor | dato, etiqueta, al_cambiar |
| deslizador | dato, min, max, paso, etiqueta, valor (texto que se lee), al_cambiar |
| lista | de, texto, detalle, derecha, marca (campo sí/no), toca, quitar, al_quitar, vacia, tono. `marca` y `quitar` valen también en listas filtradas u ordenadas. Si en esa lista se apunta y no se dice nada, se puede quitar (salvo `quitar: false` o que la acción lleve a la vez otra cuenta aparte) |
| tabla | de, columnas `[{titulo, texto}]`, toca, vacia |
| formulario | campos `[{id, etiqueta, tipo, opciones, inicial, obligatorio, pista}]`, boton, en (lista) y/o al_enviar (ve los id). Sin `obligatorio`, los textos que no son el primero se pueden dejar vacíos |
| grafico | forma (barras, linea, tarta), de, etiqueta, valor, texto, tono |
| progreso | valor, max, etiqueta, tono |
| crono | crono, etiqueta, botones |
| rejilla | de, columnas, texto, tono, toca, activo (tableros, dados, cartas) |
| tablero | juego (ajedrez, damas, parchis, oca), dato (texto que empieza vacío: la partida entera), jugadores (fórmula: nombres o filas con nombre; «El ente» lo juega el ente), nivel (fórmula: Fácil, Normal o Difícil), al_cambiar. Trae sus reglas, sus mensajes y sus botones. Para sacar algo de la partida: `de_partida(partida, 'dado')`, 'turno', 'gana', 'fin' o 'ganadas'. Solo para el almacén: el taller no la usa |
| fila / grupo | piezas (y titulo en grupo) |
| repite | de, piezas, vacia. Si `de` sale de una lista de los datos (entera, filtrada u ordenada), dentro vale `dato: "fila.campo"` |
| pestanas | pestanas `[{titulo, piezas}]` |
| separador | |

## Cuerpo: qué forma toma el ente
pequeno · orbe · texto {texto} · emoji {emoji} · balanza {izquierda, derecha, nombre_izquierda, nombre_derecha, texto_izquierda, texto_derecha} ·
montones {de, valor, etiqueta, texto} · medidor {valor, max, texto} · dado {valor} · reloj {crono}

## Quién hace qué
`compila` comprueba y prepara → `estadoInicial` / `estadoValido` / `hereda` (al editar) → `vista` (qué pintar, ya calculado) →
`toca` (lo que hace la persona) · `ejecuta` (una acción, por voz) · `tic` + `proximo` (pasa el tiempo) → devuelven el estado nuevo y
«efectos» (decir, celebrar, sonar, avisar…) que aplica quien llama. `lee`: la pantalla en texto, para Claude y las pruebas.
