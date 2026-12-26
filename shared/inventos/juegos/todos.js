// Todos los juegos de tablero, para el servidor y las pruebas. En el móvil cada uno se carga cuando se abre (src/ente/inventos/tablero.ts).
import { registra } from '../tablero.js';
import ajedrez from './ajedrez.js';
import damas from './damas.js';
import oca from './oca.js';
import parchis from './parchis.js';

for (const [id, juego] of Object.entries({ ajedrez, damas, oca, parchis })) registra(id, juego);
