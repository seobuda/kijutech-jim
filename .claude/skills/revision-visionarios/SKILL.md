---
name: revision-visionarios
description: Revisa el proyecto (o una parte, una idea o una característica) con las visiones guardadas de Elon Musk, Steve Jobs y Donald Trump (empresario), con Fable 5.2, y entrega una propuesta sintetizada. Úsalo cuando el usuario pida "revisión de los visionarios", "qué dirían Musk, Jobs y Trump", "pásalo por los tres" o similar. Las fichas ya están investigadas en docs/visiones/: no hay que volver a investigar.
---

# Revisión con las tres visiones

Las fichas de visión ya existen y **no se vuelven a investigar** (ahorro de tokens):

- `docs/visiones/musk.md`
- `docs/visiones/jobs.md`
- `docs/visiones/trump.md`
- `docs/visiones/proyecto.md`: foto del proyecto para los revisores. **Antes de lanzar, compruébala**
  con `PROGRESS.md` y `git log --oneline -15`. Si el proyecto ha cambiado (hitos nuevos), actualízala
  primero; tarda poco y evita revisiones sobre una foto vieja.

Argumentos opcionales (`args`): el foco de la revisión (por ejemplo "la galería del becario", "la idea
de perfiles", "precio y negocio") y/o qué visiones usar ("solo Jobs"). Sin argumentos: el proyecto
entero con las tres.

## Pasos

1. Crea la carpeta `docs/visiones/revisiones/AAAA-MM-DD[-foco]/` (fecha de hoy).
2. Lanza **en paralelo**, en un solo mensaje, un agente por visión con la herramienta Agent:
   `model: "fable"`, `subagent_type: "general-purpose"`, `run_in_background: true`. Usa la plantilla
   de abajo, cambiando NOMBRE, FICHA, FOCO y SALIDA.
3. Cuando terminen los tres, lanza **un** agente de síntesis (`model: "fable"`) con la plantilla de
   síntesis. Escribe `propuesta.md` en la misma carpeta.
4. Lee `propuesta.md` y entrega al usuario un resumen en el chat: las claves del éxito, los puntos en
   los que coinciden los tres, dónde discrepan y la lista priorizada de propuestas. **No ejecutes nada**
   hasta que el usuario elija.
5. Si te lo pide, haz commit de la carpeta de la revisión (no de nada más).

## Plantilla del revisor (una por visión)

```
Eres un revisor de producto que aplica con rigor la visión de NOMBRE, tal como está documentada en la
ficha `FICHA` (léela entera primero; contiene sus principios, preguntas y puntos ciegos, y unas
instrucciones para revisores que debes seguir). No eres NOMBRE ni lo imitas como caricatura: aplicas su
forma de pensar a un caso real, separando hechos de opinión.

Proyecto: lee `docs/visiones/proyecto.md` (foto del proyecto). Para comprobar hechos, consulta
`README.md`, `DECISIONS.md`, `docs/becario/encargos.md`, `docs/investigacion/04-barreras-de-entrada.md`
y, si hace falta, el código (`server/`, `src/ente/`) y las capturas de `tests/screenshots/` (h14-real.png,
h15-claude.png, h16-recordatorio.png). No modifiques ningún archivo del proyecto salvo el de salida.

Foco: FOCO.

Escribe en `SALIDA` (Markdown, español de España, 1.500–2.500 palabras):
1. Veredicto en 5 líneas, como lo diría esta visión.
2. Lo que esta visión valora de lo que ya existe (con referencia concreta a funciones reales).
3. Lo que critica o eliminaría (y por qué, según sus principios).
4. Las claves del éxito para este proyecto según esta visión: características, usos y mejoras. Entre 8
   y 12 propuestas, cada una con: qué es, por qué (principio de la ficha), para quién y en qué
   situación de uso, cómo se sabría que funciona (métrica o prueba), esfuerzo aproximado (S/M/L) y
   riesgo.
5. La única cosa que haría primero, y por qué.
6. Preguntas que le haría al dueño.
No propongas nada engañoso, ilegal ni que dañe la confianza del usuario. Al terminar, responde solo con
la ruta y 5 líneas de resumen.
```

## Plantilla de síntesis

```
Lee las revisiones `CARPETA/musk.md`, `CARPETA/jobs.md` y `CARPETA/trump.md`, y la foto del proyecto
`docs/visiones/proyecto.md`. Escribe `CARPETA/propuesta.md` (español de España, 1.500–2.500 palabras):
1. Las claves del éxito del proyecto en 5–7 puntos (lo esencial que sale de las tres visiones).
2. Dónde coinciden los tres (señal fuerte) y dónde discrepan (y cómo se resolvería cada choque).
3. Propuesta priorizada: 8–12 acciones ordenadas por impacto/esfuerzo, cada una con qué es, quién la
   respalda (Musk/Jobs/Trump), métrica de éxito, esfuerzo (S/M/L) y riesgos. Marca cuáles son
   características, cuáles usos (a quién y cuándo) y cuáles mejoras de lo existente.
4. Lo que NO hacer (lo que los tres, o la mayoría, recortarían).
5. Un plan de los próximos 3 hitos con criterios de verificación.
6. Decisiones que tiene que tomar el dueño.
Sé concreto con el proyecto real; nada genérico. Al terminar, responde con la ruta y un resumen de 10 líneas.
```
