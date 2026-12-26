#!/bin/sh
# Todo el almacén, seis categorías a la vez: sh scripts/inventos/almacen-todo.sh
ls server/almacen | grep -v index | sed 's/\.js$//' | xargs -P 6 -I{} sh -c 'r=$(node scripts/inventos/almacen.mjs {} 2>&1); echo "{}: $r"'
