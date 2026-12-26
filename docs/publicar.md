# Publicar y volver atrás

Desde la carpeta del proyecto. `node scripts/docker.mjs …` es lo mismo que `npm run docker -- …`, pero vale en cualquier terminal.
Ensayado con datos inventados el 26-dic-2026, de la v0.29 al hito 30 y al revés (`tests/hito30-mudanza.spec.ts`).

## Publicar
1. Guardar la imagen que hay puesta: `docker tag ente:local ente:v0.29`
2. Parar el ente y copiar la base (el nombre `antes-…` no caduca solo):
   ```
   node scripts/docker.mjs stop ente
   node scripts/docker.mjs exec copias pg_dump -h bd -U ente -Fc ente -f /copias/antes-v0.30.dump
   node scripts/docker.mjs exec copias pg_restore -l /copias/antes-v0.30.dump
   ```
   Si el último no saca una lista de tablas, la copia no vale: no se sigue.
3. `npm run docker`. La base se pone al día sola al arrancar.
4. Avisar de que cierren la app y la vuelvan a abrir. La que siga abierta guarda bien, pero no abre los tableros, el trivial, el rosco ni la oca nuevos.

## Volver a la v0.29
La v0.29 se niega a arrancar con la base ya puesta al día («es de una versión más nueva»). No basta con cambiar la imagen.

**Lo normal, sin perder lo apuntado después de publicar:**
```
node scripts/docker.mjs stop ente
node scripts/docker.mjs exec copias pg_dump -h bd -U ente -Fc ente -f /copias/antes-de-volver.dump
node scripts/docker.mjs cp despliegue/vuelta-a-v0.29.sql bd:/tmp/vuelta.sql
node scripts/docker.mjs exec bd psql -U ente -d ente -f /tmp/vuelta.sql
docker tag ente:v0.29 ente:local
node scripts/docker.mjs up -d --wait ente
```
Lo compartido se queda en cada persona y los planes se deshacen (sus herramientas quedan guardadas, sueltas). Las hechas con piezas nuevas
no se abren en la v0.29, pero siguen ahí para cuando se vuelva a subir. No usar `npm run docker` a secas: volvería a montar la nueva.

**Si la base está mal, volver a la copia** (se pierde lo de después; la estropeada queda como `ente_mala`):
```
node scripts/docker.mjs stop ente
node scripts/docker.mjs exec copias createdb -h bd -U ente ente_buena
node scripts/docker.mjs exec copias pg_restore -h bd -U ente -d ente_buena --exit-on-error /copias/antes-v0.30.dump
node scripts/docker.mjs exec copias psql -h bd -U ente -d postgres -c "alter database ente rename to ente_mala" -c "alter database ente_buena rename to ente"
docker tag ente:v0.29 ente:local
node scripts/docker.mjs up -d --wait ente
```
Nunca `pg_restore --clean` encima de una base más nueva: da errores, deja tablas a medias y luego la versión nueva ya no arranca.
