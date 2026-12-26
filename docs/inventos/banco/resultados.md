# Banco de los inventos: resultados

## Última medida (26-12-2026, tarde): lo que hay puesto ahora
Haiku 5.5 con esfuerzo bajo, arreglos con Sonnet 5.6 y la guía que pide herramientas más sencillas.

| | Acierto | p50 | p90 | máx. | $ por herramienta |
|---|---|---|---|---|---|
| **Examen C (40, nuevo, una sola pasada)** | 39 = 97,5 % | 5,1 s | 9,0 s | 15,7 s | 0,0009 |
| Examen B (63, ya mirado antes) | 60 = 95,2 % | 5,8 s | 12,5 s | 20,6 s | 0,0016 |
| Ajuste (90 de 190), solo Haiku y la guía de antes | 86 = 95,6 % | 6,0 s | 10,7 s | 26,9 s | 0,0009 |
| Ajuste (90), sin pensar | 73 = 81,1 % | 3,1 s | 5,8 s | 11,1 s | 0,0006 |

- El examen C lo escribió quien ajustó la guía, y sus casos son cortos: puede ser más fácil que los otros.
- Son los segundos del taller. En la app hay que sumar lo que tarda el ente en entender y contestar (unos 3 a 5 s), y lo que se le
  encarga suele ser más largo: en 12 peticiones reales, de 6 a 35 s, con la mitad por debajo de 20.
- El banco no ve si queda bonito ni si sobra algo: para eso, `MUESTRA=1 npx playwright test hito28-junto` y mirar las capturas.

Lo de abajo es la medida anterior, con esfuerzo medio por defecto y sin Sonnet.

Medido el 26 de diciembre de 2026 con `node scripts/inventos/banco.mjs`. Son 316 peticiones: 190 de ajuste, que se
miran para corregir, y 126 de examen (A y B, 63 cada una). Un modelo juez (Haiku 5.5) maneja la herramienta viendo solo
la pantalla, y el código comprueba lo que se lee después.

## Lo que hay que saber

**No se llega a la meta del 95 % en el examen.** Con peticiones que no se habían mirado, funciona bien cerca del 89 %.

| Medida | Esfuerzo bajo | Esfuerzo medio |
|---|---|---|
| Examen A + B, primera vez (126) | 110 = 87,3 % | 113 = 89,7 % |
| **Examen B, final (63)** | 53 = 84,1 % | **56 = 88,9 %** |
| Ajuste (190), última tanda completa | 178 = 93,7 % | 183 = 96,3 % |
| Segundos hasta tenerla, examen B (p50 / p90 / máx.) | 6,3 / 13,8 / 26,1 | 8,2 / 15,4 / 32,0 |
| Coste por herramienta | 0,0011 $ | 0,0015 $ |

- La diferencia entre ajuste y examen es real: parte de lo ganado en el ajuste era a su medida.
- Entre dos tandas iguales el acierto baila unos 3 o 4 puntos. Con 63 casos, el 88,9 % puede ser cualquier cosa entre
  un 79 y un 95 %.
- Entre medio y bajo hay 3 casos en el primer examen y 3 en el final. Va siempre a favor del medio, pero no es una
  diferencia segura.

## Modelo y esfuerzo

| | Acierto | p50 | p90 | $ por herramienta |
|---|---|---|---|---|
| Haiku 5.5 sin pensar (100 de ajuste, versión anterior) | 79 % | 3,0 s | 5,7 s | 0,0007 |
| Haiku 5.5 bajo (ajuste) | 93,7 % | 5,9 s | 10,6 s | 0,0010 |
| **Haiku 5.5 medio (ajuste)** | 96,3 % | 8,4 s | 15,5 s | 0,0015 |
| Haiku 5.5 alto (48 de ajuste, primera versión) | 87,5 % | 18,4 s | 37,4 s | 0,0024 |
| Sonnet 5.6 bajo (24 de ajuste) | 24 de 24 | 10,6 s | 15,0 s | 0,0246 |

En su primera versión, bajo dio 83,3 % y medio 89,6 % en esos mismos 48: alto no mejoraba a medio y tardaba casi el doble.

Regla puesta antes de abrir el examen: por defecto, el más rápido que llegue al 95 %; si no llega ninguno, el que más
acierte sin pasar de 10 s de mediana. Sale **Haiku 5.5 con esfuerzo medio**. Si se prefiere rapidez, `INVENTO_EFFORT=low`
ahorra unos 2 s.

Sonnet acertó sus 24 casos, pero Haiku (en tandas posteriores, con el motor ya mejorado) acierta 23 de esos mismos 24:
la muestra no demuestra que sea mejor. Cuesta unas 16 veces más: con 1 $ por persona y día son unas 40 herramientas,
frente a unas 660. No se ha medido en el examen. Se cambia con `INVENTO_MODEL`.

## La espera

La cola lenta no venía de los arreglos, sino de que a veces el modelo piensa de más antes de escribir. Ahora, si a los
6 s no ha empezado, se le pide lo mismo otra vez en paralelo; si a los 13 s tampoco, una tercera que contesta sin
pensar. Se sigue con la primera que empiece y las demás se cortan. Junto con pedirle en la guía que piense lo justo y
con entender en el motor errores que antes costaban otra vuelta, en el ajuste completo:

| | p50 | p90 |
|---|---|---|
| Bajo, antes → después | 7,2 → 5,9 s | 13,5 → 10,6 s |
| Medio, antes → después | 9,7 → 8,4 s | 18,3 → 15,5 s |

No se ha medido por separado cuánto aporta cada cosa. En el examen la cola es más larga que en el ajuste, y sigue
habiendo casos de 25 a 35 s. El gasto de las llamadas cortadas se calcula por el tiempo, porque la API no lo dice.

## Qué se le resiste

- Juegos con reglas o tablero: ahorcado (no lo monta), hundir la flota, memoria, tres en raya, liguillas. A veces los
  monta y no funcionan del todo.
- Dejar a la vista todo lo que se ha dicho, o contestar justo a lo preguntado (retención de clientes, lo que paga cada uno).
- Poder cambiar o añadir en cosas que da por cerradas (el itinerario, cuántos vais en el coche).
- Escalas que no se han dicho: pone del 1 al 5 y la persona quería poner un 8.

## Cómo leer las cifras

- **Examen A dejó de ser examen** después de la primera pasada: se abrió para buscar causas. El B no se miró hasta después
  de su medida final, aunque se pasó dos veces.
- **Después de la medida final** se arregló un fallo que salió en B (un formulario que guardaba y vaciaba la misma
  lista). No está en las cifras.
- El juez se equivoca a veces. Si una misión falla, otro más atento la repite una vez desde el mismo punto: pasa en
  entre 1 y 17 casos por tanda, y sin esa repetición el acierto saldría algo más bajo.
- Los 10 «imposibles» cuentan siempre como bien. Revisados a mano con esfuerzo medio: 6 dicen que no y ofrecen otra cosa;
  4 montan algo útil y avisan de lo que no pueden.
- Un fallo de A en la segunda pasada fue un corte de conexión, y cuenta como fallo.

Comprobaciones corregidas por estar mal escritas:

- Antes de ver resultados: `casa-3` (las baldosas también pueden ser 148) y los días de edad, como número.
- Viendo resultados de ajuste: `musica-4` (petición reescrita), `mas_cambios-4` (16 en vez de 24/16), `casa-2` (vale redondear a
  litros enteros), `decisiones-12` (sobraba el 20), `agencia-19` (sobraba 0,3), `coche-2` (sobraba 97.000), `ninos-9` y otra
  de semanas (si va por días, se deja pasar el tiempo), `juegos-4` (jugada a jugada).
- Viendo A: `raras-20` (el juez creía que tenía que pasar de 7).
- El banco lee ahora también las opciones de los formularios. Una tanda que cruzó la medianoche dio tres fallos falsos
  por las cuentas de días: se repitió entera, y ahora avisa.

Comprobaciones discutibles que se han dejado como fallo: `ninos-11`, `decisiones-2`, `raras-16`, `agencia-18` y `casa-13`
(da el aviso, pero la comprobación pide que cambie algo en la pantalla).

## Repetirlo

    node scripts/inventos/banco.mjs ajuste            # unos 0,40 $ y 4 minutos
    node scripts/inventos/banco.mjs examenB           # unos 0,13 $; ya se ha mirado: para medir de nuevo hacen falta peticiones nuevas

Usa su propio servidor (`scripts/inventos/servidor.mjs`, puerto 3231), que llama al mismo taller que la app.
Gasto total en API de todo este trabajo: unos 5,5 $.
