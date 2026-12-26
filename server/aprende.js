// Lo que se aprende del uso, sin guardar nada de nadie: cuántas veces se saca, se usa, se vuelve a ella, se retoca o se
// deja cada herramienta del almacén, y en qué tropieza el taller. Las que gustan salen antes; `npm run uso` lo enseña.
import { consulta, hayBD } from './db.js';

let cuentas = new Map();
let leidas = 0;
async function lee() {
  if (!hayBD || Date.now() - leidas < 60_000) return;
  leidas = Date.now();
  cuentas = new Map((await consulta('select clave, n from contadores')).map((f) => [f.clave, f.n]));
}
const SUMA = 'insert into contadores (clave, n) values ($1, 1) on conflict (clave) do update set n = contadores.n + 1';

/** que: sacada, usada, vuelta, cambiada, dejada. `origen`: la herramienta del almacén ('' = hecha a medida). */
export const apunta = (q, que, origen) => q(SUMA, [`${que}:${origen || 'a medida'}`]);

/** Cuánto ha gustado: 1 si no se sabe; de 0,75 a 1,25 según se use o se deje. Hacen falta unas cuantas veces para que pese. */
export function pesoDe({ sacada = 0, usada = 0, vuelta = 0, dejada = 0 }) {
  const bien = usada + vuelta;
  const mal = dejada * 2 + Math.max(0, sacada - usada - dejada);
  return 0.75 + (0.5 * (bien + 4)) / (bien + mal + 8);
}
export function peso(id) {
  lee().catch((err) => console.error('[aprende]', err.message));
  return pesoDe(Object.fromEntries(['sacada', 'usada', 'vuelta', 'dejada'].map((k) => [k, cuentas.get(`${k}:${id}`) ?? 0])));
}

/** El fallo sin lo que haya escrito nadie: ni nombres, ni textos, ni números. */
export const anonimo = (mensaje) => String(mensaje).replace(/«[^»]*»|'[^']*'|"[^"]*"|\([^)]*\)|\[[^\]]*\]/g, '…').replace(/\d+/g, '#').split(/[:.] /)[0].slice(0, 100);
/** Cómo ha ido cada intento del taller. No espera ni rompe nada si falla. */
export function notaTaller(intento, errores) {
  if (!hayBD) return;
  const claves = [`taller:${errores.length ? 'fallo' : 'bien'} al intento ${intento}`, ...new Set(errores.map((e) => `tropiezo:${anonimo(e.mensaje)}`))];
  for (const c of claves.slice(0, 6)) consulta(SUMA, [c]).catch((err) => console.error('[aprende]', err.message));
}
