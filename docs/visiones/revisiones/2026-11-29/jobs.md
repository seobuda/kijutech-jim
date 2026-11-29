# Revisión según la visión de Steve Jobs — 29-11-2026

Proyecto revisado: el ente (`/ente`), versión `v0.16`. Lente: `docs/visiones/jobs.md`.

**Límite de esta revisión.** No he usado el producto en un teléfono: juzgo por cuatro capturas (`h14-real.png`, `h15-claude.png`, `h16-recordatorio.png`, `h15-hoja.png`), por `docs/visiones/proyecto.md`, `docs/becario/resultados.md` y `docs/investigacion/04-barreras-de-entrada.md`. La ficha pide juzgar la demo y no la documentación; aquí solo he podido hacerlo a medias. Marco cada cosa como **hecho**, **lente** (interpretación según la ficha) u **opinión** (mía).

## 1. Veredicto en 5 líneas

1. Hay algo aquí que puede enamorar: un ser de glifos con dos ojos sobre negro que te mira. Es lo único del proyecto que no se parece a nada.
2. Todo lo demás, hoy, lo estorba: en cuanto trabaja, el ente encoge a un tercio de pantalla y manda una interfaz de tarjetas, botones y tablas.
3. No se puede decir en una frase qué es: compañero, reloj de foco, comprador, juguete, traductor, lector de webs. Eso es una lista, no un producto.
4. La barrera no saldrá de acumular capacidades; saldrá de una sola experiencia terminada hasta el final, usada cada día por su dueño.
5. Y esa experiencia todavía no existe donde tiene que existir: en un iPhone real, sobre una mesa, con una dirección que no cambie.

## 2. Lo que esta visión valora de lo que ya existe

- **El cuerpo es el producto, no un adorno.** Hecho: el ente escribe cifras con su cuerpo, se convierte en reloj de foco y se transforma en emojis. Lente: es el principio 4 ("diseño es cómo funciona") bien aplicado; la información la da el personaje, no un panel. En `h16-recordatorio.png` el ente ocupa el centro, grande, y lo demás calla. Esa es la pantalla buena.
- **Los ojos que no cambian nunca.** Hecho: conserva dos ojos en cualquier forma. Lente: una decisión tomada, sin opción ni ajuste (sección 3 de la ficha). Es la base del personaje reconocible que `04-barreras-de-entrada.md` señala como defendible.
- **La voz sin costuras.** Hecho: habla frase a frase mientras piensa y se calla si le hablas; hay modo conversación sin tocar nada. Lente: pregunta 10 (qué ve y oye el usuario mientras espera) resuelta con cuidado.
- **El ritual del foco.** Hecho: pregunta antes "¿qué harás si te atascas?" y después registra terminado / a medias / atascado. Lente: parte de una frustración real (principio 9) y es la única función que genera el dato que el análisis de barreras llama el más valioso.
- **La honestidad del becario.** Hecho: avisa de precios sospechosos, dice cuándo no encuentra nada (el encargo del teclado) y cuándo se pasa del presupuesto (cafetera a 435 € con tope de 400). Lente: cuando falla, sigue siendo digno (pregunta 9). No tocar.
- **La artesanía que no se ve.** Hecho: 67 tests con llamadas reales, banco de encargos medido (7 de 8, 11,5 s de media), control de gasto, proxy de imágenes firmado. Lente: principio 6. Opinión: es raro en un proyecto de una persona y es un activo real.

## 3. Lo que critica o eliminaría

**a) No hay frase.** Hecho: `proyecto.md` enumera más de treinta capacidades en cinco bloques. Lente: la primera señal de alarma de la ficha es no poder explicar qué hace el producto, y la segunda es la tecnología en busca de un problema. Piedra-papel-tijera, baile, mareo al sacudir, giro 3D y adivinar el emoji existen porque se podía (pregunta 15).

**b) La estrategia de "acumular capacidades" es la contraria a esta lente.** Hecho: el propio análisis del proyecto concluye que la tecnología se copia en semanas. Lente: principio 2; una hoja de ruta larga es síntoma de no haber elegido. Cada capacidad nueva es además superficie que mantener para una sola persona. Opinión: una lista de funciones es lo más fácil de copiar que existe; un conjunto coherente y acabado, no.

**c) Cuando trabaja, el ente desaparece.** Hecho: en `h14-real.png` y `h15-claude.png` el ente queda reducido arriba y el 60 % de la pantalla son tarjetas blancas, tablas y un botón "Copiar". Lente: principio 5; hay dos productos pegados, un personaje y un comparador de precios, y la costura se ve (pregunta 11). El comparador es justo la parte que cualquier asistente general hace ya.

**d) Demasiado cromo.** Hecho: en reposo hay nueve elementos fijos: píldora "Conversación", cuatro botones redondos (sonido, ojo, cámara, ajustes), estado "> escuchando", eco de lo que dijo el usuario, subtítulo, micrófono, campo de texto y enviar. Lente: pregunta 8; un ser al que se le habla no debería necesitar una botonera. La pantalla de ajustes es una decisión sin tomar.

**e) Detalles que rompen la confianza.** Hechos, visibles en capturas y resultados:
- En `h14-real.png` la etiqueta de la primera tarjeta dice "229,95 €, sin stock hasta dic" y la misma tarjeta muestra "189,95 €" y "en stock".
- La segunda tarjeta enseña la palabra "página" donde va el precio y la imagen en blanco.
- En el encargo del monitor, la ficha marca 295 GBP y la respuesta hablada dice 259,99 libras.
- "Auriculares, enséñame opciones" devuelve cuatro variantes del mismo modelo.
- Un monitor de diseño sale de una tienda de perfumería.
- En cuatro respuestas falta el espacio: "Lo miro.Te he dejado".

Lente: la ficha recuerda que un servicio que falla en lo básico daña la reputación de todo lo demás. Un becario que se contradice en el precio no es un becario fiable.

**f) No se ha probado en el aparato para el que existe.** Hecho: nada probado en iPhone real; la URL del túnel cambia en cada arranque y rompe la app instalada y los avisos; la voz actual deja de funcionar el 6-ene-2027. Lente: pregunta 13 ("¿lo usas?") y principio 11. Mientras no viva en un teléfono, es una demo.

**g) Dos cuerpos.** Hecho: Mark sigue en `/` y el ente en `/ente`. Lente: el caso del embalaje; una versión, no dos.

## 4. Claves del éxito: 10 propuestas

Predominan recortes y fusiones, como pide la ficha. Las tres marcadas con ★ son las prioridades; el resto espera.

**★ 1. Que viva en el iPhone, con dirección fija.**
- Qué: despliegue estable, instalar en el móvil del dueño y probar micrófono, audio, avisos y batería. Sustituir la voz antes del 6 de enero.
- Por qué: principios 11 y 5.
- Para quién y cuándo: el dueño, cada mañana al sentarse a trabajar.
- Cómo se sabe: lo abre 5 días por semana durante 3 semanas (métrica ya propuesta en el análisis de barreras); la lista de fallos reales sustituye a la hoja de ruta.
- Esfuerzo: M. Riesgo: que iOS limite los avisos o el micrófono de una PWA y obligue a decidir antes de tiempo lo nativo.
- Qué se pospone: cualquier capacidad nueva. Confianza: alta.

**★ 2. Una frase y un recorte.**
- Qué: elegir la frase. Propuesta (opinión): "El compañero que vive en tu mesa y te ayuda a terminar lo que empiezas". Lo que no la sirva pasa a un cajón desactivado por defecto.
- Por qué: principios 2 y 3.
- Para quién y cuándo: quien lo vea por primera vez, en sus primeros treinta segundos.
- Cómo se sabe: tres personas que no lo conocen lo usan dos minutos y dicen qué es; si coinciden, hay frase.
- Esfuerzo: S. Riesgo: retirar algo que a alguien le encantaba; por eso se guarda, no se borra.
- Qué se elimina: de la vista principal, los juegos, el baile y los gestos de mano; Mark sale de la raíz. Confianza: alta.

**★ 3. El ente no se va cuando trabaja.**
- Qué: rehacer la galería para que el ente siga siendo el protagonista: él presenta una ficha cada vez, la señala con la mirada, dice el precio con su cuerpo; las tarjetas adoptan su material (glifos, negro, un solo verde) en vez de bloques blancos.
- Por qué: principios 4, 5 y 10.
- Para quién y cuándo: quien encarga una compra con el móvil apoyado en la mesa, mirando de reojo.
- Cómo se sabe: en la captura de una galería, el ente ocupa al menos un tercio de la pantalla y se entiende el resultado a un metro de distancia.
- Esfuerzo: L. Riesgo: perfeccionismo caro (punto ciego 1); acotar a una demo de una semana y decidir sobre ella.
- Qué se pospone: tabla comparativa de más de dos columnas. Confianza: media.

**4. Quitar la botonera.**
- Qué: reposo con el ente, el subtítulo y un único gesto para hablar. Sonido, cámara y mirada pasan a ser cosas que se le piden o que él deduce.
- Por qué: principio 3, pregunta 8.
- Para quién y cuándo: uso diario; el móvil en un soporte.
- Cómo se sabe: de nueve elementos fijos a tres, sin que ninguna tarea frecuente gane un paso.
- Esfuerzo: M. Riesgo: funciones que nadie descubre; la bienvenida debe enseñarlas una vez.
- Qué se elimina: la mayoría de ajustes. Confianza: media.

**5. La memoria de lo que pasa, visible.**
- Qué: guardar cada foco y su resultado de forma duradera y que el ente lo use en voz alta ("los martes por la mañana terminas casi todo"). Exportable y borrable por el usuario.
- Por qué: principio 1; es además la barrera 1 del análisis propio.
- Para quién y cuándo: quien lleva semanas usándolo, al empezar un foco.
- Cómo se sabe: tras un mes, el ente hace una observación que el dueño reconoce como cierta y que ningún chat podría hacer.
- Esfuerzo: M (hoy no hay base de datos). Riesgo: observaciones falsas o invasivas; decir solo lo respaldado por datos suficientes.
- Qué se pospone: perfiles tipo Netflix. Confianza: alta.

**6. Un día completo, no funciones sueltas.**
- Qué: coser lo que ya existe en un recorrido: por la mañana pregunta qué quieres terminar, acompaña los focos, recuerda lo pendiente, y al cerrar cuenta qué pasó.
- Por qué: principio 5; la experiencia central de extremo a extremo (sección 6).
- Para quién y cuándo: jornada de trabajo en solitario.
- Cómo se sabe: número de días en que se completa el recorrido entero.
- Esfuerzo: M. Riesgo: volverse pesado; debe poder callarse con una palabra.
- Qué se elimina: nada nuevo se añade; se ordena lo que hay. Confianza: media.

**7. El becario, estrecho y exacto.**
- Qué: mantener buscar, comparar dos y vigilar precio; exigir coherencia entre lo que dice, lo que enseña y la ficha real. Añadir al banco pruebas de contradicción de precio, moneda, variantes repetidas y tope de presupuesto.
- Por qué: principio 6 y la alarma de "fallar en lo básico".
- Para quién y cuándo: quien decide una compra de trabajo sin abrir diez pestañas.
- Cómo se sabe: cero contradicciones en el banco de encargos; 8 de 8 con opciones distintas entre sí.
- Esfuerzo: M. Riesgo: las tiendas con antirrobots limitan el techo; decirlo con claridad al usuario.
- Qué se pospone: redactar emails y resumir webs, que cualquier asistente hace igual. Confianza: alta.

**8. Carácter antes que trucos.**
- Qué: definir por escrito quién es el ente: nombre, cómo habla, qué no hace nunca, tres gestos propios. Aplicarlo en cada respuesta y movimiento.
- Por qué: principio 14; barrera 2 del análisis.
- Para quién y cuándo: toda aparición, dentro y fuera de la app.
- Cómo se sabe: alguien lo reconoce en un vídeo de cinco segundos sin texto.
- Esfuerzo: S para definirlo, continuo para sostenerlo. Riesgo: quedarse en un ejercicio de marca sin uso real detrás.
- Qué se elimina: gestos y ánimos que no encajen con el carácter. Confianza: media.

**9. Modo mesa como estado natural.**
- Qué: que apoyar el móvil sea el modo por defecto del producto: negro, quieto, legible a distancia, bajo consumo medido.
- Por qué: principio 12; es la barrera 3 del análisis (compañero de escritorio sin comprar nada).
- Para quién y cuándo: ocho horas en un soporte junto al teclado.
- Cómo se sabe: consumo de batería por hora medido en el iPhone y temperatura aceptable.
- Esfuerzo: M. Riesgo: que la batería o el calor lo hagan inviable; mejor saberlo ya.
- Qué se pospone: giro 3D y efectos que gasten. Confianza: media.

**10. Los primeros treinta segundos.**
- Qué: sustituir la bienvenida con ideas por un momento único: el ente te mira, dice una frase y te hace una pregunta.
- Por qué: pregunta 5 de la ficha.
- Para quién y cuándo: primera apertura.
- Cómo se sabe: una persona nueva habla con él sin leer nada en menos de 30 segundos.
- Esfuerzo: S. Riesgo: bajo.
- Qué se elimina: la lista de sugerencias. Confianza: media.

**A esto diría que no, por ahora:** perfiles, perfil infantil, app nativa, más puestos de trabajo simulados, más juegos, más tipos de documento, cuentas y pagos.

## 5. La única cosa que haría primero

**Ponerlo en el iPhone del dueño con una dirección fija y usarlo tres semanas seguidas en la mesa.**

Lente: la ficha dice que las decisiones se toman sobre algo que funciona y se puede tocar, y que el listón es que lo uses y te guste. Hoy todas las decisiones del proyecto, incluidas las de esta revisión, se toman sobre capturas y tests de escritorio. Tres semanas de uso real dirán qué capacidades se echan de menos y cuáles nadie abre, y eso vale más que la intuición de cualquier revisor: si hay datos de uso, pesan más que la lente. Además hay un plazo que no espera: la voz deja de funcionar el 6 de enero.

Aviso sobre la propia lente: empuja al perfeccionismo y a despreciar lo ya construido. No recomiendo rehacer nada antes de esas tres semanas, y sí conservar los tests y el banco de encargos tal como están.

## 6. Preguntas para el dueño

1. ¿Lo usas tú cada día? Si no, ¿qué te lo impide exactamente?
2. ¿Qué es, en una frase que entienda tu madre?
3. Si mañana solo pudiera quedar una función, ¿cuál sería?
4. Dime tres cosas buenas a las que hayas dicho que no. Si no hay tres, ¿por qué?
5. ¿Qué parte te da vergüenza enseñar? Empecemos por ahí.
6. ¿Quieres un compañero o un comparador de precios? Hoy la pantalla no lo decide.
7. ¿Qué odia de lo que usa hoy la persona para la que lo haces? ¿Has visto a alguien usarlo?
8. ¿Cómo se llama? Un personaje sin nombre no es una propiedad.
9. ¿Qué harás cuando el proveedor de voz o del cerebro cambie otra vez? Ya tienes una fecha.
10. La pregunta del listón: cuando el ente te mira desde la mesa, ¿te alegra verlo? Si la respuesta es sí, eso es lo que hay que proteger; todo lo que lo tape, sobra.
