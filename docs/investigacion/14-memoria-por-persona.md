# Memoria por persona: diseño propuesto (24-12-2026)

Estado: propuesta, sin construir. Petición: cada persona con cuenta usa el ente solo con sus recuerdos y su uso;
recuerdos por niveles, con un índice que lleve a los más profundos; cada uno puede ver y borrar los suyos.

## Decisión: árbol de cuatro niveles con enlaces ligeros, en PostgreSQL

| Nivel | Qué es | Cuándo lo ve Claude |
|---|---|---|
| 0. Retrato e índice | quién es, cómo quiere que le hablen, y la lista de temas con una línea cada uno | siempre |
| 1. Tema | resumen de un tema (persona, proyecto, afición) | si la búsqueda lo toca o lo abre |
| 2. Recuerdo | un dato, con fecha, importancia y origen | los relevantes para el mensaje |
| 3. Conversación | lo que se dijo, tal cual | solo si hace falta el detalle |

La «conexión entre neuronas» es que un recuerdo puede estar en varios temas: de uno se salta a otro por los
recuerdos que comparten. No se construye un grafo de conocimiento.

## Por qué (lo leído)

- **Conservar el original y añadir derivados** es lo que más ayuda a encontrar: 0,711 → 0,769 (R@5, LongMemEval-M),
  arXiv 2601.01280, tabla 2.
- **Grafo sí o no, depende**: recuerdos sueltos 0,905; grafo de conocimiento 0,912; grafo de similitud 0,842;
  grafo de descripciones 0,933 (R@5, LongMemEval-S, tabla 4). El de conocimiento casi no gana, y extraer grafos costó
  1181 min frente a 156 (dato de resumen automático).
- **Jerarquía**: las estructuras en árbol o por capas quedan por encima de las planas en arXiv 2604.01707 (dato de resumen
  automático; los sistemas mezclan más diferencias).
- **Datos que cambian**: cerrar el antiguo con fecha en vez de pisarlo (Zep, arXiv 2501.13956).
- **Que no dependa solo de que el modelo decida buscar**: MemGPT empeora mucho con modelos flojos llamando a
  funciones (arXiv 2310.08560). Por eso la búsqueda es automática en cada mensaje, y abrir más hondo es una herramienta.
- **No meterlo todo siempre**: con historiales cortos el contexto completo acierta más (92,9 % frente a 57,7 %, LoCoMo,
  arXiv 2603.04814), pero los recuerdos que no vienen a cuento se cuelan (mediana del 53 % de fallos) y vuelven al
  modelo complaciente (97 %) (PersistBench, arXiv 2602.01146). Punto medio: índice siempre, y búsqueda generosa.

Son pruebas en inglés y con otros modelos: hay que medirlo con el ente.

## Tablas

```sql
personas       (id uuid pk, nombre, usuario unique, clave, rol, activa, retrato, ajustes jsonb, creada)
invitaciones   (codigo_hash pk, nombre, caduca, usada_por)
sesiones       + persona_id
conversaciones (persona_id, id, empezada, ultima, resumen, procesada_hasta)
mensajes       (persona_id, id, conversacion_id, t, de, texto)                       -- nivel 3
temas          (persona_id, id, nombre, linea, resumen, usado)                      -- niveles 0 y 1
recuerdos      (persona_id, id, texto, tipo, importancia, desde, hasta, sustituido_por,
                mensaje_id, usado, veces, busca tsvector, vector vector(1536))       -- nivel 2
recuerdo_tema  (persona_id, recuerdo_id, tema_id)                                    -- las conexiones
cosas          (persona_id, tipo, id, datos jsonb)   -- favoritos, recordatorios, mapas, listas: hoy en el móvil
```

`sucesos` (uso), gasto y avisos pasan a llevar `persona_id`.

## Aislamiento

1. `persona_id` sale de la sesión, nunca del navegador ni de Claude.
2. Row Level Security con FORCE en todas las tablas personales, y `set local app.persona` en cada transacción.
3. **Hoy no serviría**: la aplicación entra con `POSTGRES_USER`, que es superusuario y se salta RLS. Hace falta un rol
   aparte sin privilegios (`ente_app`); el actual queda para migraciones y copias.
4. Las claves foráneas no pasan por RLS: se hacen compuestas (`persona_id, id`).
5. Prueba obligatoria: con la sesión de A, intentar leer, buscar y borrar lo de B por todas las rutas.

## Funcionamiento

- **Leer**: retrato + índice + los recuerdos más cercanos por significado (pgvector) y por palabras (texto en español),
  ordenados por relevancia, importancia y recencia. Búsqueda exacta filtrada por persona: con miles por persona no hace
  falta índice aproximado, que además mezclaría a unas con otras.
- **Aprender**: al quedar la conversación en pausa, Haiku saca datos nuevos y decide añadir, sustituir o nada.
  «Recuerda esto» se guarda al momento. No se guardan claves, números de tarjeta ni datos de salud si no lo pide.
- **Olvidar**: se borra el recuerdo, su vector y el trozo de conversación de origen, y se rehacen los resúmenes que lo
  usaban. En las copias desaparece al rotar (14 copias diarias).
- Los recuerdos entran en el prompt como datos, no como instrucciones.

## Cuentas

El dueño crea la invitación; la persona abre el enlace y elige usuario y clave. Clave con scrypt (N=2^14, r=8, p=5,
opción de OWASP con unos 16 MB, por el límite de 512 MB del contenedor). El dueño ve quién usa y cuánto gasta, no los
recuerdos. Técnicamente quien administra la base podría leerlos: hay que decirlo en la página de privacidad.

## Orden de construcción

1. Cuentas, rol sin privilegios, RLS y prueba de aislamiento. Lo del móvil pasa a la cuenta.
2. Guardar conversaciones y aprender.
3. Buscar y usar los recuerdos; medir con unas 40 preguntas (aciertos, inventos, recuerdos fuera de lugar).
4. Pantalla de recuerdos: temas alrededor del ente, abrir, corregir y borrar.
5. Borrar a Mark (ya autorizado).
