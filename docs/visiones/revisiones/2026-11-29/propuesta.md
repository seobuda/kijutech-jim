# Propuesta a partir de las tres revisiones (29-11-2026, v0.16)

Síntesis de `musk.md`, `jobs.md` y `trump.md` sobre la foto de `docs/visiones/proyecto.md`. Es una propuesta: no se ha ejecutado nada. Los hechos citados se han comprobado en el repositorio cuando se indica.

## 1. Las claves del éxito

1. **Que viva donde tiene que vivir.** Dirección fija, instalado en el iPhone del dueño y usado a diario en la mesa. Hoy la URL del túnel cambia en cada arranque y nada se ha probado en un iPhone real; mientras sea así, los avisos del hito 16 y cualquier hábito no existen.
2. **La barrera es lo que se acumula, no la lista de funciones.** Las tres revisiones rechazan "acumular capacidades" como defensa: se copia en semanas. Lo que no se copia es el historial de resultados de foco de cada persona, un personaje reconocible y un ritmo de mejora medido.
3. **El dato propio todavía no se guarda.** Comprobado en `src/ente/`: las claves guardadas son lista, foco en marcha, favoritos, vigilados, recordatorios, avisados, sonidos y bienvenida. El resultado "terminado / a medias / atascado" se conversa y se pierde. Es la barrera número 1 del análisis propio y no está construida.
4. **Un producto, una frase.** Hoy es compañero, reloj de foco, comprador, juguete y traductor. Hay que elegir una frase y dejar a la vista solo lo que la sirva. Mark sale de la portada.
5. **El cuerpo es el activo.** Los glifos con dos ojos que no cambian nunca son lo único que no se parece a nada. Necesita nombre, carácter escrito y no desaparecer cuando el ente trabaja.
6. **Fiabilidad en lo básico.** Un becario que se contradice en el precio no es fiable. La honestidad actual (avisar de precios sospechosos, decir "no he encontrado nada") es de lo más valioso y hay que extenderla a la coherencia entre lo que dice, lo que enseña y la ficha real.
7. **Medir para mejorar.** El banco de encargos (6/8 → 5/8 → 7/8, con el retroceso documentado) es el embrión del ritmo de mejora. Ampliarlo y alimentarlo con fallos de uso real, no con ocurrencias.

## 2. Coincidencias y discrepancias

### Donde coinciden los tres (señal fuerte)

- **Despliegue fijo y prueba en iPhone real**, antes que cualquier función nueva. Musk y Jobs lo ponen primero; Trump lo pone como condición para enseñarlo.
- **Migrar la voz antes del 6 de enero de 2027** (quedan 38 días), con posibilidad de cambiar de proveedor.
- **Registro de resultados de foco**, visible en frases del ente ("los martes por la mañana terminas casi todo"), exportable y borrable.
- **Mark fuera de la portada**, conservado en el repositorio.
- **Dejar de añadir capacidades** como estrategia.
- **Conservar** el banco de encargos, los tests, el control de gasto y la honestidad del becario.

### Donde discrepan y cómo se resuelve

| Choque | Posturas | Resolución propuesta |
|---|---|---|
| Qué es lo primero | Musk y Jobs: despliegue y uso. Trump: nombre y registro. | Despliegue primero, y la lista corta de nombres en la misma semana. Motivo técnico: los datos del móvil (`localStorage`), la instalación y la suscripción a avisos van ligados al dominio; cambiar de dominio después obliga a migrar. O se decide el nombre antes de acumular datos, o se hace antes la exportación/importación (acción 4). El registro de marca espera a tener nombre probado. |
| Qué es la barrera | Musk: ritmo medido. Jobs: una experiencia acabada. Trump: marca y datos. | No se excluyen. Orden: datos de foco (lo más barato y acumulativo), banco de encargos (ritmo), carácter y nombre (marca). El propio Musk admite que "las barreras no importan" no vale para una sola persona. |
| Juegos, baile, mareo | Musk y Jobs: fuera de la vista. Trump: son el personaje y material grabable. | Ocultar tras un interruptor, sin borrar código. Se salvan tres gestos de firma (transformación en emoji con ojos, mareo al sacudir, reloj que se deshace). El resto vuelve solo si el uso real lo pide. |
| Tamaño del banco | Musk: 100 encargos cada noche. Trump: 30 y publicarlo. Jobs: estrecho y exacto. | 30 encargos, cada uno repetido tres veces, solo de compras, comparar y vigilar, con comprobaciones de coherencia. Sin publicar por ahora. |
| Visibilidad | Trump: 20 conversaciones, clips, página pública. Musk y Jobs: uso propio. | El dueño no busca vender: nada público. Sí una prueba barata tras el uso propio: tres a cinco personas lo usan dos minutos y dicen qué es. |
| Rehacer la galería | Jobs: sí (esfuerzo L). Musk: no rehacer sin datos. | Después de las tres semanas de uso, acotado a una demo de una semana, como pide el propio Jobs. |
| Verde sobre negro | Trump: estética prestada. Jobs: un solo verde. | No tocar ahora. Preguntar "¿a qué te recuerda?" en la prueba con personas y decidir con esa respuesta. |
| Perfiles | Musk: solo un segundo usuario. Jobs: no. Trump: primero hablar con gente. | No construir perfiles. Decisión aplazada al final del hito 19. |
| Proveedores | Trump: segundo proveedor de voz y de cerebro. Musk: basta una reserva de voz. | Capa de voz configurable con una reserva medida. El cerebro ya es configurable por `.env`; no se hace más. |

## 3. Propuesta priorizada

Tipos: **[C]** característica nueva, **[U]** uso (a quién y cuándo), **[M]** mejora de lo existente. Orden por impacto dividido entre esfuerzo.

**1. Despliegue fijo con URL estable [M]**
- Qué: servidor siempre encendido o túnel con nombre; se acaba la URL cambiante. Sustituir el PIN por una contraseña larga al exponerlo.
- Respaldo: Musk, Jobs, Trump.
- Métrica: 14 días con el mismo icono instalado sin reinstalar y un recordatorio recibido con la app cerrada.
- Esfuerzo: S. Riesgos: exposición a internet (los límites de gasto ya existen); elegir dominio antes de tener nombre.

**2. Tres semanas de uso real en iPhone con parte de fallos [U]**
- Qué: el dueño, en su mesa, con el móvil en un soporte, lo usa como herramienta de trabajo y apunta cada fallo. Los fallos sustituyen a la hoja de ruta.
- Respaldo: Musk (una semana), Jobs (tres), Trump (como condición previa).
- Métrica: los 16 puntos pendientes del README marcados sí o no; 5 días de uso por semana durante 3 semanas; batería por hora en modo mesa medida.
- Esfuerzo: S de código, M de disciplina. Riesgos: que iOS limite micrófono o avisos en una PWA y adelante la decisión sobre lo nativo. Mejor saberlo ya.

**3. Migrar la voz con capa de proveedor [M]**
- Qué: cambiar `server/voice.js` al modelo vigente (consultando la documentación actual) y dejar el proveedor elegible por configuración, con una reserva medida.
- Respaldo: los tres.
- Métrica: test de voz en verde antes del 20 de diciembre; cambio de proveedor en menos de una hora; latencia y coste comparados.
- Esfuerzo: M. Riesgos: tocar el audio en iOS, la parte más frágil; una voz distinta cambia el carácter.

**4. Registro de focos y observaciones basadas en datos [C]**
- Qué: guardar cada foco (hora, duración, tarea, plan si se atasca, resultado, qué desatascó) y que el ente lo use en voz alta, citando cuántas sesiones hay detrás. Exportar, importar y borrar con un toque; explicado en `/privacidad`.
- Para quién y cuándo: quien trabaja solo y hace tres o más focos por semana; al empezar el día y al planificar un foco.
- Respaldo: los tres.
- Métrica: tras 20 focos, una observación que el dueño reconozca como cierta y que ningún chat podría hacer; porcentaje de focos terminados por semana.
- Esfuerzo: M. Riesgos: patrones afirmados con pocos datos; pérdida de datos al cambiar de dominio o borrar el navegador (de ahí la exportación).

**5. Arreglar la incoherencia precio/disponibilidad en `offerData` [M]**
- Qué: fallo real, comprobado en `server/fichas.js` (líneas 182–197). El bucle toma el precio de la oferta más barata y la disponibilidad de la primera oferta que la declare. Con varias ofertas (variantes, `AggregateOffer`) la tarjeta puede mostrar el precio de una y el stock de otra; es compatible con el "229,95 € sin stock" frente a "189,95 € en stock" de `h14-real.png`, aunque no se ha reproducido esa página concreta. Además el precio más bajo puede ser el de una variante agotada. Arreglo: elegir una sola oferta (la más barata entre las disponibles; si ninguna lo está, la más barata) y sacar de ella precio, moneda y disponibilidad. Mismo cuidado en el respaldo por metaetiquetas de `parseFicha`, que puede mezclar precio de meta con stock de JSON-LD.
- Respaldo: Jobs (lo detecta); Musk (no estar seguro y equivocado).
- Métrica: test unitario de `parseFicha` con dos ofertas (229,95 agotada y 189,95 en stock, y el caso inverso) que devuelva pares coherentes; cero contradicciones en el banco.
- Esfuerzo: S. Riesgos: tiendas que marcan mal su JSON-LD; ante la duda, no mostrar disponibilidad.

**6. Un producto en portada y cajón de extras [M]**
- Qué: el ente en `/`, Mark en una ruta secundaria y sus tests fuera del `npm test` rápido; juegos, baile y gestos de mano desactivados por defecto en ajustes.
- Respaldo: los tres para Mark; Musk y Jobs para los juegos.
- Métrica: duración de la suite; si en un mes nadie activa el cajón, se recortó bien.
- Esfuerzo: S. Riesgos: perder encanto; por eso se oculta y no se borra.

**7. Becario exacto: pruebas de coherencia en el banco [M]**
- Qué: ampliar a 30 encargos con tres repeticiones y añadir comprobaciones: precio hablado igual al de la ficha, moneda, variantes repetidas (los cuatro auriculares iguales), tope de presupuesto, tienda plausible. Arreglar también el espacio que falta en "Lo miro.Te he dejado".
- Respaldo: Jobs, Musk, Trump.
- Métrica: una cifra única (porcentaje de encargos entregados bien) y cero contradicciones.
- Esfuerzo: M. Riesgos: coste de llamadas reales; optimizar para el banco y no para el uso (los encargos nuevos salen del parte de fallos).

**8. Medir latencia y coste por encargo [M]**
- Qué: tiempo hasta la primera voz, tiempo total y coste estimado por encargo en el panel del dueño.
- Respaldo: Musk; Trump pregunta cuánto cuesta una semana.
- Métrica: coste por encargo conocido; mediana de compras por debajo de 6 s (hoy 11,5 s de media).
- Esfuerzo: S medir, M reducir. Riesgos: ganar velocidad perdiendo fichas; el banco lo detecta.

**9. Frase, nombre y carácter por escrito [U]**
- Qué: una frase (candidatas: "El compañero que vive en tu mesa y te ayuda a terminar lo que empiezas" o "El compañero de escritorio que vive en el móvil que ya tienes"), lista corta de nombres con dominio y marca comprobados, y una página con cómo habla, qué no hace nunca y sus tres gestos.
- Para quién y cuándo: quien lo ve por primera vez, en sus primeros treinta segundos.
- Respaldo: Jobs y Trump; Musk se declara sin opinión.
- Métrica: tres a cinco personas lo usan dos minutos y lo describen igual; al día siguiente recuerdan el nombre.
- Esfuerzo: S. Riesgos: ejercicio de marca sin uso detrás; por eso va después de las acciones 1 y 2.

**10. El día completo: parte de la mañana y cierre [C]**
- Qué: coser lo que ya existe. Al abrir: recordatorios de hoy, precios que han bajado, lo que quedó a medias y una propuesta de primer foco. Al cerrar: qué pasó. Se calla con una palabra.
- Para quién y cuándo: jornada de trabajo en solitario, al sentarse y al terminar.
- Respaldo: Musk y Jobs.
- Métrica: segundos desde abrir hasta el primer foco; días con el recorrido completo.
- Esfuerzo: M. Riesgos: resultar pesado; depende de la acción 4.

**11. Menos botonera y modo mesa por defecto [M]**
- Qué: de nueve elementos fijos a tres o cuatro; cámara y mirada se piden o se deducen. Texto y subtítulos se quedan.
- Respaldo: Musk y Jobs.
- Métrica: ninguna tarea frecuente gana un paso; consumo por hora aceptable.
- Esfuerzo: M. Riesgos: funciones que nadie descubre; accesibilidad.

**12. Demo de una semana: el ente presenta las fichas [M]**
- Qué: una sola prueba en la que el ente sigue siendo protagonista durante una búsqueda y las tarjetas adoptan su material.
- Respaldo: Jobs; Trump valora la galería actual.
- Métrica: en la captura, el ente ocupa al menos un tercio y el resultado se entiende a un metro.
- Esfuerzo: L, acotado a una semana. Riesgos: perfeccionismo caro; se decide sobre la demo.

## 4. Lo que no hacer

- Más capacidades, más puestos de trabajo simulados, más juegos y más tipos de documento hasta cerrar el hito 19.
- Perfiles tipo Netflix, perfil infantil (regulación de menores), cuentas y pagos.
- App nativa, salvo que la prueba en iPhone demuestre que la PWA no sirve.
- Redactar emails y resumir webs como apuesta: se quedan, pero no se invierte más; cualquier asistente lo hace igual.
- Rehacer la interfaz antes de tener tres semanas de uso.
- Presencia pública, clips, listas de espera o cifras adornadas. Tampoco licenciar el motor.
- Borrar código lúdico: se oculta y se mide.

## 5. Plan de los próximos tres hitos

**Hito 17: que viva en el iPhone (acciones 1, 2, 3, 5 y 6).**
Verificación: misma URL durante 14 días con la app instalada; recordatorio recibido con la app cerrada en el iPhone; test de voz en verde con el modelo nuevo antes del 20 de diciembre y cambio de proveedor por configuración; test de `parseFicha` con ofertas múltiples; ente en `/`; lista del README recorrida en el teléfono con cada punto marcado. Lo que solo puede comprobar el dueño en el teléfono queda como pasos exactos en el README.

**Hito 18: el dato propio (acciones 4 y 8, inicio de la 10).**
Verificación: test que completa un foco, recarga y encuentra el registro; exportar, borrar e importar devuelven el mismo historial; con 20 focos de ejemplo el ente dice una observación que cita el número de sesiones y con 3 focos no afirma ningún patrón; el panel del dueño muestra latencia y coste por encargo; el parte de la mañana aparece en la captura y se calla con una palabra.

**Hito 19: exacto y con carácter (acciones 7 y 9; 11 según el parte de fallos).**
Verificación: banco de 30 encargos por tres repeticiones con una cifra única y cero contradicciones de precio, moneda o variantes; documento de carácter aplicado al prompt del sistema; prueba con tres a cinco personas anotando la frase literal con que lo describen; captura de reposo con los elementos fijos reducidos. Al cerrar, decidir sobre la demo de la galería (12) y sobre un segundo usuario.

## 6. Decisiones del dueño

1. **¿Se cambia la estrategia de "acumular capacidades" por "acumular datos, carácter y ritmo"?** Recomendado: sí; congelar funciones nuevas hasta el hito 19.
2. **¿Dónde se despliega?** Recomendado: un VPS pequeño con dominio propio; el túnel con nombre sirve si el ordenador de casa está siempre encendido.
3. **¿Nombre ahora o después?** Recomendado: lista corta y dominio en la primera semana del hito 17, para no migrar datos luego; el registro de marca, cuando el nombre pase la prueba con personas.
4. **¿Cuál es la frase?** Recomendado: la de foco ("te ayuda a terminar lo que empiezas"), porque es la que apunta al dato que hace de barrera. El becario queda como ayudante, no como titular.
5. **¿Se compromete a tres semanas de uso diario con iPhone y soporte en la mesa?** Recomendado: sí; sin eso el resto del plan no se puede medir.
6. **¿Se ocultan los juegos y Mark deja la portada?** Recomendado: sí, conservando tres gestos de firma.
7. **¿Dónde viven los datos de foco?** Recomendado: en el móvil, con exportación; nada en el servidor hasta que haya un segundo usuario.
