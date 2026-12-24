# Revisión desde la lente "Trump, el empresario" (29-11-2026)

Revisión del proyecto entero (versión `v0.16`) aplicando la ficha `docs/visiones/trump.md`. No es una imitación ni una opinión atribuida a la persona: es su forma de pensar empresarial aplicada a este caso. Marco cada afirmación como **[Hecho]** (visto en el repositorio), **[Inferencia]** u **[Opinión de la lente]**.

## 1. Veredicto

1. Hay un producto con cara propia y nadie lo ha visto: sin nombre, sin dirección fija y sin un solo usuario que no sea el dueño.
2. El cuerpo de glifos con dos ojos es el activo; las dieciséis tandas de funciones son el decorado.
3. Acumular capacidades no es una barrera: los gigantes las copian en un trimestre. La marca, el personaje y los datos de resultados, no.
4. Dependes de tres proveedores y no tienes nada que ellos necesiten; tu única palanca hoy es poder cambiarlos rápido, y con la voz todavía no puedes.
5. Deja de construir a oscuras: ponle nombre, ponlo en una dirección estable y enséñaselo a veinte personas.

**Las tres apuestas grandes de esta lente:** (1) convertir al ente en un personaje con nombre registrado, (2) ocupar una posición con superlativo verificable ("el compañero de escritorio que no te obliga a comprar nada"), (3) fabricar apalancamiento con independencia de proveedor y con datos propios.

## 2. Lo que esta lente valora de lo que ya existe

- **La primera impresión es distinta a todo lo demás.** [Hecho] La captura `tests/screenshots/h14-real.png` muestra una pantalla negra, una cabeza de glifos con dos ojos y una galería de fichas con foto, precio, tienda y valoración. [Opinión] Es "gastar donde se ve" (principio 10): nadie confunde esto con un chat.
- **Hay personaje.** [Hecho] Conserva los ojos en cualquier forma, ronronea al acariciarlo, se marea al sacudir el móvil, juega a piedra-papel-tijera con la cámara. [Opinión] La gente compra personajes, no funciones (principio 12). Esto es lo que se puede registrar y licenciar.
- **Entrega con pruebas.** [Hecho] 67 tests con llamadas reales y un banco de encargos con cifras publicadas: 7 de 8 encargos con dos o más fichas con foto, 11,5 s de media (`docs/becario/resultados.md`). [Opinión] Es el principio 9 bien aplicado: afirmaciones que se pueden enseñar.
- **Honestidad que vende.** [Hecho] Avisa de precios sospechosos, dice cuándo una ficha no es lo pedido y, en el encargo de la cafetera, admitió que se pasaba del presupuesto. [Opinión] Un becario que no te engaña es un argumento de venta mejor que cualquier superlativo.
- **El suelo está protegido.** [Hecho] Presupuesto diario por sesión (1 $) y global (20 $), límites por minuto, panel del dueño, sin deuda ni capital comprometido. [Opinión] Principio 2 cumplido: lo peor que puede pasar aquí cuesta poco.
- **Posición frente a un rival identificable.** [Hecho] `docs/investigacion/04-barreras-de-entrada.md` recoge que los compañeros de escritorio son aparatos de 200–500 € y que OpenAI apuesta por un dispositivo sin pantalla. [Opinión] "El mismo compañero, con el móvil que ya tienes" es una frase que gana una comparación.

## 3. Lo que critica o eliminaría

- **No tiene nombre.** [Hecho] La app se llama "Ente" en el manifest y en el título, el repositorio "kijutech-Jim", y el otro cuerpo "Mark". No consta ningún registro de marca ni de diseño. [Opinión] "Ente" es una descripción, no una marca; es la primera señal de alarma de la ficha (sección 5).
- **Dos productos en una casa.** [Hecho] Mark (infantil) sigue en `/` y el ente, "el producto de verdad", en `/ente`. [Opinión] La portada la ocupa lo que no es el producto. Además, el perfil infantil es, según la propia investigación, "más barrera contra nosotros que a favor" (regulación de menores). Lo sacaría de la portada y lo dejaría como demostración interna.
- **La tesis de "acumular capacidades".** [Hecho] El análisis de barreras del propio proyecto concluye que la tecnología "se copia en semanas". [Opinión] Dieciséis hitos de funciones para un único usuario es racanear en lo que se ve (marca, relato, presencia pública) y gastar en lo que nadie ve.
- **Invisibilidad total.** [Hecho] Usuario único, sin vídeo, sin página pública, URL que cambia en cada arranque. [Opinión] Sin atención no hay nada que defender (principio 8).
- **Mercado conocido por informe.** [Hecho] La investigación de mercado es de fuentes secundarias; no consta ninguna conversación con usuarios. [Opinión] Contradice el principio 4. La pregunta 4 de la ficha queda sin respuesta.
- **Dependencia sin plan B probado.** [Hecho] La voz (`gpt-4o-mini-tts`) deja de funcionar el 6-ene-2027 y la migración está "pendiente urgente"; nada se ha probado en un iPhone real. [Opinión] Prometer un compañero de voz para móvil sin haberlo oído en un móvil es justo lo que "te cobrarán" (pregunta 15).
- **Estética prestada.** [Inferencia] El verde sobre negro con lluvia de caracteres recuerda a una imaginería de cine muy conocida; eso debilita el registro como diseño propio y hace que el ente parezca homenaje y no original. Los ojos sí son propios.

## 4. Claves del éxito: 11 propuestas

**1. Nombre propio y registro del personaje.**
- Qué: elegir un nombre corto, pronunciable en español e inglés, comprobar disponibilidad (dominio, OEPM/EUIPO) y registrar marca denominativa y diseño de los ojos.
- Por qué: principio 6 (la marca es el activo) y barrera nº 2 del análisis propio.
- Para quién / cuándo: todo el que lo oiga nombrar una vez y tenga que recordarlo al día siguiente.
- Prueba: cinco personas ven un vídeo de 30 s; al día siguiente, ¿cuántas recuerdan el nombre sin ayuda? Objetivo: 4 de 5.
- Esfuerzo: S (más tasas de registro). Riesgo: elegir un nombre ya ocupado; se evita buscando antes.

**2. Un solo producto en la portada.**
- Qué: el ente en `/`; Mark fuera de la vista pública.
- Por qué: principio 6 y sección 5 ("uno más" sin foco); protege el lado negativo regulatorio (principio 2).
- Para quién: adultos que trabajan con el móvil en la mesa.
- Prueba: un desconocido abre la URL y describe el producto en una frase sin mencionar "dibujos" ni "niños".
- Esfuerzo: S. Riesgo: bajo; Mark sigue en el repositorio.

**3. La frase única, con superlativo que se pueda demostrar.**
- Qué: una línea de posicionamiento en la bienvenida y en la página pública. Candidata: "El compañero de escritorio que vive en el móvil que ya tienes". Nada de "el más inteligente".
- Por qué: principio 7 en su versión legítima (ambición en la posición, afirmaciones verificables) y pregunta 2.
- Para quién: quien duda entre un aparato de 300 € y nada.
- Prueba: diez personas la leen y explican qué es; 8 aciertan.
- Esfuerzo: S. Riesgo: prometer "compañero" sin que funcione en iPhone; no publicarla hasta pasar la propuesta 5.

**4. Dirección fija y dominio propio.**
- Qué: despliegue permanente con el nombre elegido; se acaba el túnel cambiante.
- Por qué: principio 9 (entregar lo prometido: hoy la app instalada y los avisos se rompen en cada arranque) y principio 6.
- Para quién: el propio dueño primero; luego los veinte primeros invitados.
- Prueba: 30 días con la misma URL, la PWA instalada sin reinstalar y los avisos llegando.
- Esfuerzo: M. Riesgo: coste mensual pequeño y exposición pública; el control de gasto ya existe.

**5. Prueba real en iPhone antes de enseñar nada.**
- Qué: recorrer en un teléfono real micrófono, voz, cámara, avisos con la app cerrada y batería en una hora de modo mesa.
- Por qué: principio 9 y pregunta 15 de la ficha.
- Para quién: condición previa para cualquier persona externa.
- Prueba: lista de comprobación del README completada, con fallos anotados.
- Esfuerzo: S. Riesgo: descubrir fallos serios; mejor ahora que delante de un invitado.

**6. Independencia de proveedor demostrada.**
- Qué: migrar la voz antes del 6 de enero con una capa que permita cambiar de proveedor por configuración; añadir un segundo proveedor de voz y un modelo alternativo para el cerebro, con el banco de encargos como examen.
- Por qué: principios 3 (maximizar opciones) y 5 (apalancamiento). [Opinión] A esta escala no se negocia con Anthropic, OpenAI ni Apple; la única palanca es poder irse. Lo indico porque la táctica original presupone un poder que aquí no existe.
- Para quién: el dueño; el usuario solo nota que no se cae.
- Prueba: cambiar de proveedor de voz en menos de una hora y repetir el banco con resultado no inferior a 6 de 8.
- Esfuerzo: M. Riesgo: una segunda voz cambia el carácter del personaje; hay que elegirla como parte de la marca.

**7. El diario de resultados: "lo que sé de ti" a la vista.**
- Qué: registrar cada foco (hora, duración, terminado / a medias / atascado, qué desatascó) y enseñarlo como una afirmación semanal ("los martes antes de las diez terminas cuatro de cada cinco"). Exportable y borrable.
- Por qué: es el apalancamiento que se acumula (principio 5) y la barrera nº 1 del análisis propio; los gigantes recuerdan lo que dices, no lo que pasa.
- Para quién: quien trabaja solo y hace tres o más focos por semana.
- Prueba: a las cuatro semanas, el usuario confirma como ciertas al menos dos observaciones que no sabía; retención de 5 días por semana durante 3 semanas.
- Esfuerzo: M. Riesgo: afirmar patrones con pocos datos; mostrar siempre el número de sesiones detrás de cada frase.

**8. Movimientos de firma grabables.**
- Qué: elegir tres gestos que solo este personaje hace (la transformación en emoji conservando los ojos, el mareo al sacudir, el reloj de foco que se deshace al terminar) y pulirlos hasta que un clip de diez segundos se entienda sin sonido. Añadir un botón que exporte ese clip con el nombre.
- Por qué: principios 8 (la atención es gratis) y 10 (gastar donde se ve).
- Para quién: el desconocido que lo ve en redes; el usuario que quiere enseñarlo.
- Prueba: clips publicados sin promoción pagada; medir cuántos se guardan o comparten frente a los vistos, sin inflar cifras.
- Esfuerzo: M. Riesgo: atención sin producto detrás (aviso de la sección 7: atención no es negocio); hacerlo después de la 4 y la 5.

**9. Identidad visual propia, no prestada.**
- Qué: revisar paleta, glifos y fondo para que el conjunto no dependa del verde sobre negro; conservar los ojos como elemento fijo.
- Por qué: principio 6; una marca que se confunde con otra no es un activo.
- Para quién: quien lo ve por primera vez.
- Prueba: enseñar una captura sin texto a diez personas y preguntar a qué les recuerda; menos de tres deberían citar la misma referencia ajena.
- Esfuerzo: S–M. Riesgo: perder legibilidad o consumo en OLED; probarlo en pantalla real.

**10. El becario como historia con cifras públicas.**
- Qué: publicar el banco de encargos tal cual, aciertos y fallos (el teclado de madera sin resultados; el monitor con precio en libras), y ampliar a 30 encargos de tres oficios.
- Por qué: principio 9 y la versión honesta del 7: "siete de ocho, con foto y precio real, en once segundos" es un titular que se puede comprobar.
- Para quién: autónomos y profesionales que compran material de trabajo.
- Prueba: tasa de éxito y tiempos publicados con fecha; repetir cada mes.
- Esfuerzo: M. Riesgo: las tiendas que bloquean robots limitan el techo; decirlo, no esconderlo.

**11. Veinte conversaciones con clientes posibles.**
- Qué: el dueño enseña el producto en persona a veinte adultos del perfil de productividad y pregunta qué usarían cada día y cuánto pagarían.
- Por qué: principio 4 (mercado de primera mano) y pregunta 3; el contraejemplo de la ficha es añadir lujo que nadie pedía.
- Para quién: decide a quién se sirve antes de construir perfiles.
- Prueba: al menos cinco piden volver a usarlo por su cuenta; se anota la frase literal con la que lo describen.
- Esfuerzo: S en código, M en tiempo. Riesgo: fiarse de cumplidos; contar solo lo que hacen, no lo que dicen.

**Descartado por la sección 7:** listas de espera con escasez ficticia, cifras de usuarios adornadas, prometer "memoria" o precisión que no existe, licenciar el motor a terceros antes de controlar la calidad (pregunta 16: todavía no).

## 5. Lo único que haría primero

**Ponerle nombre y registrarlo (propuesta 1).** [Opinión de la lente] Es lo más barato, es lo único que un competidor grande no puede copiar sin infringir y condiciona todo lo demás: el dominio, la voz, la frase, los clips. Cada día que el producto mejora sin nombre, mejora algo que no es de nadie. Y protege el lado negativo: registrar antes de enseñar evita perder el nombre el día que alguien lo vea.

Próxima semana, como máximo cinco acciones: (1) lista corta de nombres con comprobación de disponibilidad, (2) prueba en iPhone real, (3) migración de la voz con capa de proveedor, (4) ente a la portada, (5) cinco de las veinte conversaciones.

## 6. Preguntas para el dueño

Tomadas de la lista de la ficha; hoy quedan sin respuesta en el repositorio:

1. ¿Cómo se llama? ¿"Ente" es definitivo o provisional?
2. ¿Quién es exactamente el cliente: el que quiere foco, el que quiere un becario de compras o el que quiere compañía en la mesa? No pueden ser los tres en la frase única.
3. ¿Con cuántas personas ajenas al proyecto has hablado?
4. ¿Cuánto cuesta de verdad una semana de uso tuyo, según el panel, y quién pagaría esa factura?
5. Si mañana tu proveedor de modelo duplica el precio, ¿cuántos días tardas en cambiar?
6. ¿Quieres ser tú la cara pública del proyecto, o lo será solo el personaje?
7. ¿Qué es lo más grande que puede ser esto: una app, un personaje licenciable, un motor para personajes de otros?
8. ¿Cuánto tiempo y dinero estás dispuesto a perder antes de decidir si sigue?

## Qué advertiría un crítico de este enfoque

- Esta lente premia la visibilidad y mide poco la rentabilidad sostenida; un personaje famoso sin hábito diario no es un negocio (retención de apps de IA: 21 % anual, según la investigación propia).
- Presupone fama, capital y posición de fuerza que un proyecto personal no tiene: aquí "apalancamiento" significa portabilidad y datos, no presión.
- Decidir por instinto sobre nombre y estética es su punto ciego; por eso cada propuesta lleva una prueba.
- La parte menos vistosa (propuestas 5, 6 y 7) probablemente pese más en el resultado que la más vistosa (1, 3 y 8).
