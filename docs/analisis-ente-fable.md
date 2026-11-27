# Análisis del "ente": cómo hacerlo único (27-11-2026)

Este análisis se apoya en las tres investigaciones de `docs/investigacion/` (las cito como **[Inv. 1]**, **[Inv. 2]** e **[Inv. 3]**) y en el estado actual de Mark (`README.md`, `DECISIONS.md`). Donde opino o infiero sin dato, lo digo.

## 1. Veredicto en 5 líneas

1. **¿Existe ya?** Las piezas sí (orbes de voz, caras de partículas como Qivi, partículas que cambian de forma). La combinación no: nadie tiene un cuerpo abstracto con identidad que se transforma a petición y está gobernado por una IA que hace trabajo útil [Inv. 1 §4, Inv. 2 §A].
2. **¿Merece la pena?** Sí como prototipo web barato (semanas, no meses). Todavía no como apuesta de negocio: no hay evidencia de que un cuerpo visual mejore la productividad [Inv. 3 §A].
3. **El riesgo central** es repetir a Mico: un cuerpo simpático que no aporta nada a la tarea y que acaba desactivado. Microsoft lo retiró de la voz en diez meses [Inv. 1 §1].
4. **Qué lo haría único:** que el cuerpo sea la pantalla. El ente no adorna la respuesta, la *forma*: se convierte en la lista, el número, el mapa de progreso o el objeto que explica, sin perder sus ojos.
5. **Lo que no convence tal cual:** "pantalla negra = poca batería" es casi falso, y "transfórmate en perro" es un truco que divierte tres veces. Ambas cosas son corregibles.

## 2. Qué existe y qué no

**Lo que existe**

| Grupo | Ejemplos | Qué hacen con el "cuerpo" | Lección |
|---|---|---|---|
| Grandes asistentes | ChatGPT Voice, Gemini Live, Siri 2026, Alexa+ | Orbe, brillo u onda. Sin personaje | El orbe reactivo es estándar. OpenAI metió la voz en el chat porque lo valioso era *ver contenido* mientras hablas [Inv. 1 §1] |
| Personajes de los grandes | Mico (Microsoft), Muse (Meta), Grok Companions | Blob, mascota, anime 3D | Mico retirado de la voz; Muse criticado por "infantilizante"; Grok en polémica sexual [Inv. 1 §1] |
| Humanos digitales | Tavus, HeyGen, Synthesia, Soul Machines | Vídeo realista | Caros (0,05–0,37 $/min), 1–2 s de latencia, Soul Machines quebró. Synthesia admite que todos están en "solo hablar" [Inv. 1 §2] |
| Demos técnicas | Qivi, orbes ASCII de 21st.dev, tutoriales de morphing | Cara de partículas, orbe de glifos | La técnica está resuelta y documentada. Qivi (MIT, 38.000 puntos) es la referencia directa [Inv. 2 §A] |
| Productividad con IA | Motion, Lindy, Saner, Tiimo, Goblin Tools | Listas, calendarios, chat. Ningún personaje | 8–49 $/mes. Hueco de "presencia" sin ocupar [Inv. 3 §A] |
| Body doubling con IA | Doppel, Gaveki, Just Start | Acompañante sin cuerpo que refleje la tarea | Categoría nueva y poblada, pero visualmente pobre [Inv. 3 §A] |

**Lo que no existe** (no encontrado en ninguna de las tres investigaciones)

- Un asistente cuyo cuerpo se transforme *para comunicar contenido*. Lo más cercano es el huevo de pascua Mico→Clippy y un prototipo académico (Talking Blobs) [Inv. 1 §4].
- Transformación con identidad persistente: que siga siendo "él" (los ojos) cuando es un perro, un reloj o un gráfico [Inv. 2 §A].
- Perfiles tipo Netflix con personalidad y memoria separadas en un asistente de IA [Inv. 3 §B].
- Una herramienta de productividad que enseñe visualmente lo que el agente hace por ti [Inv. 3, conclusiones].

**Matiz honesto:** que no exista no demuestra que haya demanda. Y cualquiera de los grandes puede copiar el aspecto en un trimestre. La ventaja defendible no es el efecto visual, sino el *vocabulario*: el conjunto de formas útiles, cuándo usarlas y cómo las elige la IA.

## 3. Tesis de producto

**Propuesta de valor en una frase:** un asistente de voz para organizarte y pensar en voz alta, cuyo cuerpo te enseña de un vistazo lo que entiende, lo que está haciendo y lo que te queda por hacer.

**Para quién:** primero, el propio fundador y gente como él: profesionales que trabajan solos, hablan mejor que escriben y se dispersan. Segundo círculo plausible: personas con TDAH o dificultad para arrancar tareas, donde ya hay disposición a pagar (Saner, Tiimo, Gaveki) [Inv. 3 §A].

**Por qué ahora**

- La voz ya es suficientemente buena y barata (unos 9–10 $/mes un usuario intensivo) [Inv. 3 §D].
- Los grandes han abandonado el personaje (Mico) o lo han hecho infantil (Muse). El espacio "abstracto, adulto y útil" está libre [Inv. 1].
- El render es local y gratis por minuto, frente a los avatares de vídeo [Inv. 1 §5].
- La técnica es conocida: se puede copiar el punto de partida de Qivi [Inv. 2].

**Dónde la idea es débil**

1. **"Transfórmate en perro" es un truco.** Asombra la primera vez y a la décima estorba. Mico cambiaba de forma y color y no le salvó. Si la transformación no reduce el esfuerzo de entender algo, es decoración.
2. **El problema que el fundador detectó no es visual.** Dijo que "se siente como hablar con un modelo de IA". Eso lo causan la latencia (unos 3 s de respuesta más 1–2 s por frase de voz, según `DECISIONS.md`), los turnos rígidos y la prosodia. Sesame triunfó con voz natural y sin cara [Inv. 1 §5]. Un cuerpo nuevo no arregla eso; puede disimular la espera, nada más.
3. **Productividad y pantalla completa chocan.** Quien trabaja mira su trabajo, no al asistente. Un ente que exige mirada compite con la tarea.
4. **Los glifos tienen poca resolución.** Con 10.000–20.000 símbolos se reconocen siluetas simples, no un mapa ni una foto. Hay cosas que se seguirán enseñando mejor con texto normal.
5. **Sin pruebas de que ayude.** La evidencia sobre body doubling y mascotas es débil o interesada [Inv. 3 §A].

**Cómo convertir el cuerpo en algo útil.** Regla de diseño: *cada forma del ente tiene que responder a una pregunta que el usuario se haría*. Cuatro preguntas cubren casi todo:

- "¿Me has entendido?" → repite lo esencial como forma (tres tareas = tres grupos de glifos).
- "¿Qué estás haciendo?" → estados visibles y pasos del trabajo.
- "¿Cuánto falta?" → el cuerpo como reloj o barra de progreso.
- "¿Qué me toca ahora?" → una sola cosa, grande y legible.

Si una transformación no responde a ninguna, es un juguete. Los juguetes pueden existir (un 10 % de encanto ayuda), pero no pueden ser el producto.

## 4. Diferenciación concreta

Ordenadas de mejor a peor relación impacto/esfuerzo.

**1. Ojos persistentes como identidad** — *impacto alto, esfuerzo bajo.*
Qué es: dos ojos en una capa aparte que sobreviven a cualquier transformación y miran lo que importa. Por qué importa: es lo que hace que sea "alguien" y no un salvapantallas; Cozmo y Vector demostraron que los ojos hacen casi todo el trabajo expresivo [Inv. 2 §B]. Además, Mark ya tiene mirada, parpadeo y seguimiento: se reutiliza. Riesgo: que resulten infantiles; deben ser geométricos y sobrios.

**2. Estados que dicen la verdad** — *impacto alto, esfuerzo bajo.*
Qué es: escuchar, pensar, hablar y trabajar se distinguen sin leer nada, y reaccionan a datos reales (tu volumen, el audio de salida, cada herramienta que se ejecuta). Por qué importa: tapa la latencia y da confianza. Riesgo: si la animación de "pensar" dura 4 s, lo que se percibe es lentitud con adorno. Hay que bajar la latencia a la vez.

**3. El cuerpo es el marcador de la sesión de foco (body doubling visible)** — *impacto alto, esfuerzo medio.*
Qué es: dices "45 minutos para la propuesta" y el ente se convierte en un reloj vivo que se consume, trabaja en silencio a tu lado y al final pregunta cómo fue. Por qué importa: es el único caso donde mirar de reojo al asistente es *el uso correcto*. Ninguna app de body doubling tiene cuerpo que refleje la tarea [Inv. 3 §A]. Riesgo: la evidencia del body doubling es débil; hay que medirlo en uno mismo.

**4. Mostrar lo que el agente hace por ti** — *impacto alto, esfuerzo medio.*
Qué es: cuando investiga, los glifos forman la consulta, entran "fuentes" como grupos que se absorben, y el resumen sale como tres puntos legibles. Es la evolución del "estudio de youtuber" actual. Por qué importa: convierte la espera en información y quita la sensación de caja negra; Motion y Lindy no tienen esa capa [Inv. 3]. Riesgo: teatro. Cada elemento debe corresponder a un evento real (el servidor ya envía `search` y `search_done`); nada de progreso inventado.

**5. Transformarse para explicar** — *impacto medio-alto, esfuerzo medio.*
Qué es: un vocabulario pequeño de formas con significado: número grande, lista de 3–5 elementos, barra de progreso, comparación A/B, calendario de la semana, flecha de "siguiente paso", y una silueta desde emoji para lo concreto. Por qué importa: es la respuesta a la lección Mico; es lo que la industria no hace [Inv. 1 §4]. Riesgo: legibilidad. El texto que haya que leer debe ser texto real, nítido; los glifos lo rodean o lo "construyen", no lo sustituyen.

**6. Ritual diario con memoria visible** — *impacto medio, esfuerzo medio.*
Qué es: plan de la mañana y repaso de la tarde hablados, con el aspecto del ente reflejando tu semana (por ejemplo, densidad o estructura que crece con los días cumplidos). Por qué importa: es el mecanismo de hábito de Duolingo y Finch [Inv. 3 §A]. Riesgo: manipulación emocional. Nada de ente "triste porque no viniste"; solo reflejo neutro de hechos.

**7. Perfiles con cuerpo, voz y memoria propios** — *impacto medio, esfuerzo medio-alto.*
Qué es: ver sección 6. Por qué importa: nadie lo ofrece [Inv. 3 §B]. Riesgo: multiplicar el trabajo antes de tener un perfil que alguien use a diario.

**8. Transformación libre "como un genio"** — *impacto bajo para productividad, esfuerzo bajo.*
Qué es: "transfórmate en perro" a partir de un emoji muestreado. Por qué importa: es la demo que se enseña y se comparte; sirve de gancho y de alegría. Riesgo: confundir el gancho con el producto. Va la última a propósito.

## 5. Diseño del "ente"

**Principios para que parezca vivo**

- **Ojos primero.** Dos formas simples, estables, en capa propia. Parpadeo aleatorio y desvíos de mirada de vez en cuando: es el mínimo que da vida en reposo [Inv. 2 §B].
- **Nunca quieto, nunca nervioso.** Respiración lenta y un ruido suave continuo. La percepción de "ser vivo" viene del movimiento propio y de los cambios de velocidad, no del número de partículas [Inv. 2 §B].
- **Anticipación.** Antes de transformarse: mira hacia donde va a ocurrir, se contrae un instante y entonces cambia. Es lo que hace legible la acción [Inv. 2 §B].
- **Respuesta inmediata.** Al toque o a tu voz debe reaccionar en menos de 100 ms (criterio de la investigación, no dato medido). Esto es local y no depende de la IA.
- **Masa y continuidad.** Los glifos viajan, no se teletransportan. El "¡puf!" es una dispersión y recomposición de unos 0,6–1 s, heredera del humo actual.

**Los cuatro estados**

| Estado | Forma | Movimiento | Ojos |
|---|---|---|---|
| Escuchando | Abierta, ligeramente inclinada hacia ti | Ondas que entran al ritmo de tu voz | Fijos en ti |
| Pensando | Compacta, más densa | Corrientes internas lentas | Arriba y a un lado |
| Hablando | Estable | Pulso con el volumen de su voz | En ti, con desvíos breves |
| Trabajando | La de la tarea (reloj, consulta, lista) | Flujo ordenado | En el trabajo, vuelven a ti al contar |

**Emoción sin cara de dibujo.** Tres mandos bastan: color (un tono base por perfil y uno o dos acentos), velocidad del movimiento y cohesión (compacto = concentrado, expandido = abierto, disperso = duda). No hace falta boca: el pulso del cuerpo con el audio la sustituye.

**Adultos frente a niños.** Perfil adulto: monocromo con un acento, glifos pequeños, movimientos cortos, ojos geométricos, cero saltitos. Perfil infantil (si llega a existir): colores vivos, formas grandes, transformaciones juguetonas. La crítica a Muse ("me siento infantilizado") marca el límite [Inv. 1 §1].

**Legibilidad.** Los glifos son textura; el contenido que hay que leer va en tipografía real, con buen contraste y tamaño. Los subtítulos y la transcripción siguen disponibles siempre.

**Accesibilidad.** Respetar "reducir movimiento" del sistema (versión casi estática con cambios de forma en fundido). No transmitir nada solo por color. Todo estado tiene equivalente en texto y lector de pantalla. Evitar parpadeos rápidos.

**Modo compacto.** Imprescindible para productividad, y es lo que OpenAI y Meta acabaron ofreciendo [Inv. 1 §5]: el ente reducido a una franja o a solo los ojos, con el texto y las tareas ocupando la pantalla. También un modo "solo voz" con la pantalla realmente parada.

**Transparencia.** El AI Act obliga a informar de que se habla con una IA y nombra expresamente a los avatares [Inv. 3 §B]. Un ser hecho de código es, de por sí, honesto sobre lo que es; aun así, debe decirlo en la primera pantalla.

## 6. Perfiles tipo Netflix

**Recomendación de arranque: tres perfiles, no más.**

| Perfil | Personalidad | Voz | Memoria | Herramientas | Ente |
|---|---|---|---|---|---|
| **Trabajo** (principal) | Directo, breve, propone el siguiente paso | Sobria, ritmo ágil | Tareas, proyectos, preferencias | Tareas, foco, búsqueda, resumen | Monocromo, compacto por defecto |
| **Aprender / investigar** | Curioso, explica con ejemplos | Algo más pausada | Temas en curso y lo ya explicado | Búsqueda, transformaciones explicativas | Más expresivo, pantalla completa |
| **Invitado** | Neutro | La de serie | Ninguna; se borra al salir | Solo conversación y búsqueda | El básico |

**Más adelante, si hay demanda:** foco/TDAH (pasos más pequeños, más acompañamiento), idiomas, mayores o accesibilidad (voz lenta, texto grande, recordatorios) [Inv. 3, conclusiones].

**Perfiles a evitar**

- **Amigo o compañero emocional.** Es justo lo que activa la ley californiana SB 243, la investigación de la FTC y las demandas contra Character.AI y Replika [Inv. 3 §B, Inv. 1 §1].
- **Cualquier perfil romántico o sexualizado.** Sin discusión.
- **Salud mental o terapia.** Responsabilidad que un proyecto personal no puede asumir.

**Qué debe estar realmente separado por perfil:** la memoria. Es lo que da sentido al modelo Netflix y lo que protege la privacidad dentro de una casa. Personalidad, voz y estética son configuración; la memoria es un compromiso. Hoy Mark no guarda nada entre sesiones, así que los perfiles implican construir almacenamiento por primera vez.

**Lo legal, en llano**

- **AI Act (UE):** desde el 2-8-2026 hay que avisar claramente de que es una IA. Fácil de cumplir. Multas de hasta 15 M€ o el 3 % [Inv. 3 §B].
- **RGPD:** la voz y la memoria personal son datos personales. Guardar lo mínimo, no conservar el audio, y botón de "borrar todo" por perfil. El caso Limitless muestra que la "memoria total" no encaja en Europa [Inv. 3 §A].
- **España, 14 años:** por debajo de esa edad hace falta consentimiento verificable de los padres. La subida a 16 decayó con la disolución de las Cortes, según las fuentes; conviene comprobarlo tras las elecciones del 29-11-2026 [Inv. 3 §B].
- **COPPA (EE. UU.):** si se ofrece a menores de 13 allí, exige consentimiento parental, programa escrito de seguridad y permiso aparte para compartir datos con terceros. Y aquí los datos del niño pasarían por Anthropic y OpenAI [Inv. 3 §B].
- **SB 243 (California):** regula chatbots de compañía; excluye los de productividad. Mantenerse como herramienta deja el producto fuera [Inv. 3 §B].

**Recomendación sobre el perfil infantil: aparcarlo.** En casa, con los hijos propios, bajo supervisión y sin publicarlo, puede seguir como experimento privado (el Mark actual ya sirve para eso). Como producto para terceros, no: exige consentimiento parental verificable, envía voz de menores a dos proveedores, crea apego con obligaciones éticas (caso Moxie) y expone a un riesgo reputacional desproporcionado (caso Miko) [Inv. 3 §C]. Si algún día se hace, que sea un producto aparte, con su propia marca y asesoría legal.

## 7. Productividad: casos de uso con más valor

1. **Volcado mental y plan del día (mañana, 3–5 min).** Hablas sin orden; el ente va separando lo que oye en grupos, te devuelve tres prioridades y las deja formadas en pantalla. *Aporta:* ver que te ha entendido antes de que termine de hablar.
2. **Sesión de foco acompañada.** "50 minutos con el informe." El ente se vuelve reloj, en modo discreto, sin hablar salvo que le hables. Al final: "¿terminado, a medias o bloqueado?". *Aporta:* presencia y tiempo visibles de reojo. Es el caso que justifica tener cuerpo.
3. **Investigación hablada.** "Mírame qué opciones hay para X." Se ve la consulta, las fuentes y el resumen en tres puntos. Ya funciona en Mark; el ente lo hace más informativo. *Aporta:* transparencia durante la espera.
4. **Captura rápida.** "Apunta: llamar al gestor el lunes." Dos segundos, un gesto de confirmación (el glifo se guarda en el cuerpo) y a otra cosa. *Aporta:* confirmación instantánea sin leer.
5. **Repaso de la tarde.** Qué se hizo, qué pasa a mañana. *Aporta:* el reflejo visual de la semana que sostiene el hábito.

**Condición común:** los casos 1, 2, 4 y 5 necesitan memoria persistente de tareas, que hoy no existe. Y el caso 2 necesita que la app siga viva con la pantalla encendida mucho rato, lo que lleva directamente a la sección siguiente.

## 8. Técnica, batería y plataforma

**La verdad sobre la batería**

- La intuición del fundador es correcta solo a medias. Según Purdue, a brillo normal (30–50 %) el modo oscuro ahorra entre un 3 % y un 9 % de la batería total; solo al 100 % de brillo llega al 39–47 % [Inv. 2 §C].
- Lo que gasta es dibujar miles de partículas 60 veces por segundo, más el micrófono abierto y la red. Eso probablemente supera el ahorro del negro (inferencia de la investigación, sin medición) [Inv. 2 §C].
- **Conclusión:** la pantalla negra es buena decisión estética y ayuda un poco; no es un argumento de batería. La batería se gana *dibujando menos*: 30 fps en reposo, 60 solo en transiciones, pausa total cuando la app no se ve, y un modo foco casi estático (unos pocos fps o ninguno).

**Presupuesto de partículas.** Objetivo de 8.000–20.000 glifos en un móvil medio y hasta unos 40.000 en gama alta, con ajuste automático según los fps medidos [Inv. 2, recomendaciones]. No hay benchmarks publicados fiables: hay que medir en el iPhone del fundador. La sensación de vida depende de los ojos y la anticipación, no de la cantidad.

**WebGL frente a WebGPU.** WebGL2 como base (three.js). WebGPU ya viene en Safari desde iOS 26, pero sigue dando fallos reales y el propio three.js lo considera en desarrollo [Inv. 2 §C]. Para este volumen de partículas no hace falta.

**Límites de la PWA en iOS** [Inv. 2 §C]

- El audio se corta al pasar a segundo plano o bloquear la pantalla.
- El micrófono deja de transmitir en segundo plano.
- Mantener la pantalla encendida (Wake Lock) sí funciona en PWA instalada desde iOS 18.4.
- Con el modo de bajo consumo, iOS reduce la tasa de animación.
- Consecuencia práctica: en web, el ente solo funciona con la app abierta y la pantalla encendida. Para conversar unos minutos basta. Para una sesión de foco de 50 minutos con el móvil en la mesa es aceptable; con el móvil en el bolsillo, imposible.

**Cuándo pasar a app nativa.** Solo cuando se cumpla al menos una de estas condiciones, medidas:

1. El fundador usa el producto 5 o más días por semana durante 4 semanas, y el corte en segundo plano aparece como su queja principal (anotar cada vez que ocurre).
2. Una sesión de 30 minutos consume más de un 12–15 % de batería o calienta el teléfono de forma molesta, *después* de aplicar los ahorros de render.
3. No se alcanzan 30 fps estables con 8.000 glifos en el dispositivo objetivo.
4. Hace falta algo que la web no da: avisos fiables, widget, botón de acción, uso con pantalla bloqueada.

Si llega ese momento, el primer paso barato es envolver la web en una app (contenedor con permiso de audio en segundo plano), no reescribir en Swift [Inv. 2 §C].

## 9. Negocio y costes

**Coste por usuario** (estimación de [Inv. 3 §D], no dato publicado): unos 9–10 $/mes para un uso intensivo de 20 min de voz al día; 2–3 $ para uso ligero. La voz sintética es la partida mayor (unos 4,5 $), seguida del modelo de lenguaje y las búsquedas. El cuerpo no cuesta nada por minuto: es la gran ventaja frente a los avatares de vídeo.

**Cómo bajarlo:** respuestas cortas, caché del prompt (ya activa), límite de búsquedas, y que el ente comunique con forma lo que no hace falta decir en voz alta (una confirmación visual ahorra una frase hablada).

**Modelo sugerido, cuando toque:** gratis con tope de minutos de voz al día y un perfil; Pro a 10–15 €/mes con más minutos, memoria y perfiles. Encaja entre los 5–8 $ de los generalistas baratos y los 29–49 $ de Motion y Lindy [Inv. 3 §D]. Siempre con tope de minutos: sin él, un usuario intensivo se come el margen.

**Dependencia de proveedores**

- **Urgente:** `gpt-4o-mini-tts` deja de funcionar el **6 de enero de 2027**, dentro de seis semanas (`README.md`, `DECISIONS.md`). Hay que migrar la voz ya, con ente o sin él. Conviene aprovechar para dejar el proveedor de voz intercambiable por configuración.
- Hume cerró sus API el 13-11-2026 con poco aviso [Inv. 1 §1]. No construir sobre APIs de emoción ajenas: el cuerpo debe reaccionar al audio local.
- Moxie murió con su nube y dejó robots de 800 $ inservibles [Inv. 3 §C]. Que todo lo visual funcione en el dispositivo y que los datos del usuario se puedan exportar.

**Honestidad:** hoy esto no es un negocio, es una herramienta personal con posible salida. No tiene sentido hablar de precios hasta que una persona distinta del fundador lo use dos semanas seguidas.

## 10. Plan por fases (versión web)

**Fase 0 — Deuda urgente (1 semana).** Migrar la voz antes del 6-ene-2027 y medir la latencia real de extremo a extremo. *Éxito:* voz funcionando con el modelo nuevo; tiempo hasta la primera palabra hablada medido y anotado.

**Fase 1 — Prototipo `/ente` (2–3 semanas).** Ruta nueva, separada; Mark queda intacto.
- Construir: fondo negro, glifos sobre WebGL2, ojos en capa aparte, respiración, los cuatro estados conectados al audio real, transformación desde emoji con anticipación, y cinco formas útiles (número, lista, reloj, barra, flecha). Panel `/ente/debug` como el actual. Revisar antes el código de Qivi.
- Reutilizar: cerebro, herramientas, voz y modo conversación de Mark, que ya funcionan.
- *Éxito:* 30 fps estables o más en el iPhone del fundador con al menos 8.000 glifos; menos de un 12 % de batería en 30 minutos; tres personas, sin explicación, identifican los cuatro estados; el fundador prefiere `/ente` a Mark tras una semana.

**Fase 2 — Validación de utilidad (3–4 semanas).** Tareas persistentes, sesión de foco con el ente como reloj, ritual de mañana y tarde, modo compacto.
- *Éxito:* el fundador lo usa 5 días por semana durante 3 semanas; completa el 70 % de las sesiones de foco que empieza; al ofrecer la opción "sin ente", la deja activada. Si la apaga, el cuerpo no aporta y hay que repensarlo. De 3 a 5 personas cercanas lo prueban una semana y al menos 2 siguen en la segunda.

**Fase 3 — Perfiles (2–3 semanas).** Pantalla de selección, tres perfiles, memoria separada con borrado, aviso de IA.
- *Éxito:* cero fugas de memoria entre perfiles en pruebas; al menos dos personas de la casa usan perfiles distintos durante dos semanas.

**Fase 4 — Productividad ampliada y decisión.** Calendario o correo (solo lectura al principio), límites de uso, y decisión sobre nativo con los criterios de la sección 8.

**Qué NO hacer todavía:** app nativa, WebGPU, formas generadas por IA de imagen, perfil infantil público, cobros, cuentas de usuario complejas, "memoria total", más de tres perfiles, y cualquier perfil de compañía.

## 11. Riesgos principales y mitigación

| Riesgo | Mitigación |
|---|---|
| Efecto bonito sin utilidad (Mico) | Regla de las cuatro preguntas; medir si el fundador desactiva el ente |
| Sigue "sonando a IA" | Atacar latencia y turnos en la fase 0; el cuerpo no lo resuelve |
| Batería y calor | Render adaptativo, 30 fps en reposo, modo foco casi estático, medir desde el primer día |
| Cortes de iOS en segundo plano | Diseñar los casos para pantalla encendida; nativo solo con criterios medidos |
| Apagado de la voz el 6-ene-2027 | Migrar ya y dejar el proveedor intercambiable |
| Copia por parte de un grande | Competir en nicho y vocabulario útil, no en el efecto |
| Privacidad y memoria | Mínimo dato, sin audio guardado, borrado por perfil |
| Menores | Sin perfil infantil público |
| Dispersión del proyecto | Un solo usuario objetivo (el fundador) hasta superar la fase 2 |
| Glifos ilegibles | Texto real para leer; glifos como cuerpo y textura |

## 12. Preguntas abiertas para el fundador

1. **¿Producto o herramienta propia?** Si es solo para ti, sobran perfiles, precios y cumplimiento legal, y el plan se reduce a las fases 0–2.
2. **¿Dónde estará el móvil cuando lo uses para trabajar?** En un soporte sobre la mesa (la web basta) o en el bolsillo con auriculares (necesitarás nativo antes).
3. **¿Qué quieres que recuerde y dónde?** ¿Aceptas que tus tareas y notas vivan en un servidor, o deben quedarse en el teléfono? Cambia toda la arquitectura de memoria.
4. **¿Qué herramientas usas hoy para organizarte?** Si hay calendario o gestor de tareas que no vas a abandonar, el ente debe conectarse a ellos en lugar de sustituirlos.
5. **¿Los glifos son irrenunciables?** Si en las pruebas unos puntos o trazos simples se leen mejor que ceros y unos, ¿aceptarías cambiar la estética Matrix?
6. **¿El perfil de niños es para tus hijos en casa o para ofrecerlo a otros?** Lo primero puede seguir como experimento privado; lo segundo es otro proyecto.
