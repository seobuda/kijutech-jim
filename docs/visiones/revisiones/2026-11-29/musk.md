# Revisión con la lente Musk: el proyecto entero (29-11-2026, v0.16)

Aplico la ficha `docs/visiones/musk.md`. No imito a la persona: uso sus criterios. Marco cada afirmación como **Hecho** (observado en el repositorio), **Inferencia** u **Opinión** (con la lente).

## 1. Veredicto en 5 líneas

1. El prototipo está resuelto; lo que falta es la "fábrica": un sitio fijo donde viva, un teléfono real y un número que suba cada semana.
2. Buscar una barrera estática es el objetivo equivocado según esta lente: la ventaja es el ritmo de mejora medido, y el banco de encargos del becario es justo el embrión de eso.
3. Hay 24 herramientas y una sola está medida (compras, 7/8). Lo no medido es decoración hasta que se demuestre lo contrario.
4. Se ha añadido mucho y borrado poco: Mark, los juegos y parte de los botones compiten con el producto de verdad.
5. La restricción actual no es de software: es que nadie lo usa a diario en un iPhone. Todo lo demás espera detrás de eso.

## 2. Lo que esta visión valora de lo que ya existe

- **El banco de encargos (`scripts/becario.mjs`, `docs/becario/resultados.md`).** **Hecho:** 8 encargos reales, tabla con fichas, fotos, precios, búsquedas y segundos; evolución 6/8 → 5/8 → 7/8 documentada, incluida la versión que empeoró. **Opinión:** es lo más valioso del repositorio. Es "la máquina que hace la máquina" (principio 8) y una métrica visible (principio 12). Que quede registrado un retroceso indica que se mide de verdad.
- **Integración vertical donde el proveedor no llegaba (`server/fichas.js`, 647 líneas).** **Hecho:** el servidor abre las fichas reales, lee JSON-LD y Open Graph, valida las fotos y las cachea. **Opinión:** principio 9 bien aplicado: la búsqueda genérica no da foto ni precio fiables, así que se construyó la pieza propia.
- **No estar seguro y equivocado.** **Hecho:** avisa de precios sospechosos, pone "—" en la tabla comparativa cuando no sabe, y en el encargo del teclado respondió "no he encontrado una ficha fiable" en vez de inventar. **Opinión:** es el comportamiento que la ficha considera innegociable (pregunta 13).
- **Coste bajo control.** **Hecho:** presupuesto diario por sesión y total, límites por minuto, panel del dueño (`server/usage.js`); modelo rápido y barato por defecto. **Opinión:** pocos proyectos personales saben lo que gastan.
- **El producto hace cosas solo.** **Hecho:** asiente sin esperar a la IA, modo mesa a los 45 s, pantalla encendida durante el foco, contexto automático (hora, presencia, foco) en cada mensaje. **Opinión:** principio 11: menos cosas que el usuario tenga que decir.
## 3. Lo que critica o eliminaría

Primero borrar (paso 2 del algoritmo). Cada eliminación indica cómo reponerla.

- **Mark (`/`) como producto vivo.** **Hecho:** `proyecto.md` lo llama "la prueba inicial" y al ente "el producto de verdad"; el README sigue abriendo con Mark y ocho de los tests por hito son suyos. **Opinión:** mantener dos cuerpos duplica superficie de fallo y tiempo de test sin acercar la misión. Congelarlo. *Reposición:* queda en el tag `v0.8`; si llega el perfil infantil, se recupera.
- **Juegos, baile y gestos de mano como parte del núcleo.** **Hecho:** piedra-papel-tijera, adivinar el emoji, bailar y los gestos con la cámara no se han probado nunca con una mano real (README, punto 11). **Opinión:** se ha optimizado y testeado algo cuya necesidad no tiene dueño con nombre (principio 3). Fuera del camino principal hasta que el uso real los pida. *Reposición:* un interruptor en ajustes; el código no se toca.
- **Cuatro botones fijos más el de conversación.** **Hecho:** en `h14-real.png` y `h16-recordatorio.png` hay altavoz, ojo, cámara, ajustes y "Conversación" permanentes. **Opinión:** cada botón es una pregunta al usuario que el sistema debería contestar solo (pregunta 5). La cámara puede abrirse al decir "¿qué es esto?" (ya lo hace); el ojo puede activarse solo en modo mesa.
- **El túnel de URL cambiante.** **Hecho:** cambia en cada arranque y rompe la app instalada y los avisos. **Opinión:** anula por sí solo el hito 16 y cualquier hábito diario. No es una mejora pendiente: es el cuello de botella.
- **La barrera más fuerte no se está construyendo.** **Hecho:** `04-barreras-de-entrada.md` señala los datos de resultados de foco como la defensa más fuerte y más barata; en `src/ente/` las claves guardadas son lista, foco en marcha, favoritos, vigilados, recordatorios y bienvenida: no hay historial de focos. La respuesta "terminado / a medias / atascado" se conversa y se pierde. **Opinión:** se han hecho tres hitos de becario antes que la pieza identificada como principal.
- **La palabra "barrera".** **Opinión:** la ficha es explícita (principio 7): lo que cuenta es el ritmo de innovación. Una lista de funciones se copia; un banco de 100 encargos que sube cada semana, no tan deprisa.

## 4. Las claves del éxito: diez propuestas

Ordenadas por impacto; primero quitar, después construir.

**1. Despliegue fijo con dominio propio.**
- *Qué:* servidor siempre encendido (VPS pequeño o túnel con nombre) y URL estable.
- *Por qué:* principio 8 y "ve al punto rojo". Sin esto, los avisos y la instalación no existen.
- *Para quién y cuándo:* el dueño, cada mañana al abrir el icono; el aviso que llega con el ordenador de casa apagado.
- *Prueba:* 14 días seguidos con el mismo icono instalado, sin reinstalar, y un recordatorio recibido con la app cerrada.
- *Esfuerzo:* S. *Riesgo:* exponer el servidor a internet con un PIN como única defensa; subir a contraseña larga y revisar los límites de gasto.

**2. Una semana de uso real en iPhone, con parte de fallos diario.**
- *Qué:* el dueño lo usa como herramienta principal siete días y apunta cada fallo; se corrige en el día.
- *Por qué:* "automatizar al final": hay 67 tests automáticos sobre algo que no se ha usado a mano donde tiene que funcionar. **Hecho:** el ente no se ha probado en un iPhone real; la única prueba en teléfono que consta fue con Mark (hito 8) y destapó que el audio no sonaba.
- *Para quién y cuándo:* el dueño, en su mesa, con el móvil en un soporte.
- *Prueba:* los 16 puntos pendientes del README marcados como sí o no; fallos por día bajando.
- *Esfuerzo:* S (de código), M (de disciplina). *Riesgo:* aparecerán fallos que obliguen a rehacer audio o avisos. Mejor ahora.

**3. Congelar Mark y sacar los juegos del núcleo.**
- *Qué:* lo descrito en la sección 3; `npm test` rápido solo con el ente.
- *Por qué:* principio 4, borrar antes que optimizar.
- *Para quién:* el dueño como único desarrollador: menos superficie, ciclo más corto.
- *Prueba:* duración de la suite y líneas mantenidas; si en un mes nadie lo echa de menos, se borró bien.
- *Esfuerzo:* S. *Riesgo:* los juegos pueden ser parte del encanto que crea apego. **Límite de la lente:** tiende a despreciar lo lúdico; por eso se propone ocultar y no eliminar.

**4. Registro de resultados de foco y su uso visible.**
- *Qué:* guardar cada foco (hora, duración, tarea, plan, resultado) y que el ente lo use: "los martes por la mañana terminas casi todo; esto lo dejaste a medias dos veces".
- *Por qué:* pregunta 14 (cómo mejora con cada uso) y la barrera número 1 del análisis propio.
- *Para quién y cuándo:* quien trabaja solo y se dispersa; al empezar el día y al planificar un foco.
- *Prueba:* tras 20 focos, al menos una sugerencia basada en datos propios que el usuario acepte; porcentaje de focos terminados por semana.
- *Esfuerzo:* M. *Riesgo:* privacidad. Datos en el móvil por defecto, exportables y borrables con un toque, explicado en `/privacidad`.

**5. Banco de encargos de 8 a 100, con marcador a la vista.**
- *Qué:* ampliar `encargos.json` a todas las categorías (comparar, leer, redactar, recordar, trenes, restaurantes, PDF), repetir cada encargo tres veces por la variación ya detectada y publicar una sola cifra: porcentaje de encargos entregados bien.
- *Por qué:* principios 7 y 12. Es la versión de "kilómetros por intervención" para este producto.
- *Para quién:* el dueño como director de producto: decide qué arreglar mirando qué fila falla.
- *Prueba:* la cifra existe, se ejecuta cada noche y sube semana a semana.
- *Esfuerzo:* M. *Riesgo:* coste de las llamadas reales (acotarlo con el presupuesto existente) y optimizar para el banco en vez de para el uso; por eso los encargos deben salir del diario de la propuesta 2.

**6. Cero toques hasta el valor: el parte de la mañana.**
- *Qué:* al abrir, sin preguntar, el ente dice lo que importa: recordatorios de hoy, precios que han bajado, lo que quedó a medias ayer y una propuesta de primer foco.
- *Por qué:* preguntas 4 y 5; principio 11.
- *Para quién y cuándo:* el dueño al sentarse a trabajar, con el móvil en el soporte.
- *Prueba:* segundos desde abrir hasta el primer foco iniciado; días por semana en que se acepta la propuesta.
- *Esfuerzo:* M. *Riesgo:* que resulte pesado. Debe poder callarse con una palabra y aprender de ello.

**7. Medir latencia y coste por encargo frente a su límite.**
- *Qué:* registrar por encargo el tiempo hasta la primera voz, el tiempo total y el coste estimado; mostrarlo en el panel del dueño.
- *Por qué:* preguntas 7 y 8. **Hecho:** 1,0–2,0 s hasta el primer evento y 11,5 s de media en compras; el coste por encargo no consta en ninguna tabla. **Inferencia:** abrir cuatro fichas en paralelo debería costar 3–5 s, no 11; el resto son las vueltas de búsqueda.
- *Para quién:* quien pide algo por voz y espera mirando.
- *Prueba:* mediana por debajo de 6 s y coste por encargo conocido.
- *Esfuerzo:* S medir, M reducir. *Riesgo:* ganar velocidad perdiendo fichas; el banco lo detecta.

**8. Un encargo de principio a fin, no solo de búsqueda.**
- *Qué:* cerrar el ciclo de uno: buscar, comparar, decidir, vigilar el precio y dejar el enlace listo cuando baje. El ente prepara; la persona pulsa comprar.
- *Por qué:* pregunta 16: ser diez veces mejor que un chat en una tarea concreta, no un diez por ciento en veinte.
- *Para quién y cuándo:* quien tiene que comprar algo y no quiere abrir quince pestañas.
- *Prueba:* compras reales del dueño hechas a partir del ente en un mes; minutos ahorrados según su propia estimación.
- *Esfuerzo:* M. *Riesgo:* confianza. Nunca comprar ni pagar sin confirmación expresa; mantener los avisos de fraude.

**9. Plan para la voz antes del 6 de enero de 2027.**
- *Qué:* migrar `server/voice.js` y, de paso, medir una alternativa (otro proveedor o voz del propio dispositivo) como reserva.
- *Por qué:* pregunta 12: dependencia de proveedor con fecha de caducidad. **Hecho:** quedan 38 días.
- *Para quién:* todos los usos; sin voz no hay producto.
- *Prueba:* test de voz en verde con el modelo nuevo antes del 20 de diciembre; latencia y coste comparados.
- *Esfuerzo:* M. *Riesgo:* la nueva API cambia la arquitectura de audio en iOS, la parte más frágil. **Límite de la lente:** integrar verticalmente la voz no tiene sentido a esta escala; basta con una segunda opción.

**10. Perfiles, pero solo el segundo.**
- *Qué:* no construir "perfiles tipo Netflix". Añadir una sola persona más (alguien de confianza) con sus datos separados.
- *Por qué:* principio 10, secuencia: el paso más pequeño que ya es útil. Y pregunta 15: qué se rompe con más usuarios. **Hecho:** todo vive en memoria y en un JSON; sesiones por PIN compartido.
- *Para quién:* un segundo usuario no técnico, que no perdona lo que el dueño perdona.
- *Prueba:* ¿lo abre cinco días a la semana durante tres semanas sin que se lo recuerden?
- *Esfuerzo:* M. *Riesgo:* datos de otra persona: consentimiento claro, borrado fácil y nada de menores (el propio análisis lo desaconseja).

## 5. La única cosa que haría primero

**El despliegue fijo, y el mismo día empezar la semana de uso real en el iPhone** (propuestas 1 y 2; son una sola acción: poner el producto donde tiene que vivir).

Por qué: es la restricción que limita todo el sistema. **Hecho:** los avisos con la app cerrada, la instalación y el hábito diario dependen de una URL que hoy cambia en cada arranque. **Inferencia:** mientras sea así, ninguna de las otras ocho propuestas se puede medir, porque no hay uso. Acelerar el desarrollo de funciones antes de esto sería, en palabras de la ficha, cavar más rápido en el sitio equivocado. Plazo razonable para una persona: un fin de semana, no un hito.

## 6. Preguntas que le haría al dueño

1. ¿Cuántos días de la última semana lo usaste para trabajar de verdad, no para probarlo?
2. De las 24 herramientas, ¿cuáles pediste porque las necesitabas y cuáles porque se podían hacer?
3. ¿Cuál es el único número que quieres ver subir cada lunes?
4. ¿Qué encargo le harías hoy a un becario humano que el ente todavía no sabe hacer? Ese es el siguiente.
5. ¿Cuánto cuesta un día de uso intenso? ¿Lo has medido o es una estimación?
6. ¿Qué pasa el 6 de enero si la voz no está migrada?
7. ¿Qué hace el ente diez veces mejor que abrir ChatGPT? Dímelo en una frase.
8. ¿Tienes un iPhone y un soporte en la mesa ahora mismo? Si no, eso va antes que el hito 17.

## Dónde falla esta lente (sección 7 de la ficha)

- **Borrar de más.** Los juegos, el ronroneo y la "vida propia" pueden ser lo que haga al personaje reconocible, que es la barrera número 2 del análisis propio. La lente lo trataría como peso muerto; conviene ocultar, medir y decidir.
- **"Las barreras no importan" no es trasladable.** A quien lo dice le sobran capital y fábricas. Para una sola persona, los datos acumulados del usuario y un personaje registrado sí protegen. Ritmo y acumulación van juntos.
- **Menos controles puede ser menos accesible.** Quitar botones exige que la voz funcione siempre; el campo de texto y los subtítulos deben quedarse.
- **La IA no es determinista.** **Hecho:** el propio banco avisa de la variación entre ejecuciones. Una cifra semanal sin repeticiones engaña.
- **Plazos y bienestar.** Es un proyecto personal sin equipo: la urgencia sirve para destapar lo superfluo, no para trabajar noventa horas.
- **Sin opinión útil:** sobre el registro de marca y el diseño del personaje como propiedad intelectual esta lente no aporta nada; mejor la ficha de Jobs.

**Cierre.** Mañana por la mañana, esta visión pondría el ente en un servidor fijo, lo dejaría en un soporte junto al teclado y no escribiría una función nueva hasta tener una semana de uso y un número a la vista. Lo que conviene no seguir: borrar lo lúdico sin medirlo y despreciar la acumulación de datos propios como defensa.
