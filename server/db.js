// Base de datos (PostgreSQL): lo que tiene que sobrevivir a un reinicio.
//
// Con DATABASE_URL se guarda todo. Sin ella el servidor funciona igual, pero solo en memoria
// (pruebas sueltas). Las conversaciones NO se guardan aquí salvo en el cuaderno, y con permiso.
import pg from 'pg';

const URL_BD = process.env.DATABASE_URL || '';
export const hayBD = !!URL_BD;
let pool = null;

// Cada cambio de esquema es un paso nuevo al final. Los ya publicados no se tocan nunca.
const PASOS = [
  `create table estado (clave text primary key, valor jsonb not null, cambiado timestamptz not null default now());
   create table sesiones (id text primary key, creada timestamptz not null, datos jsonb not null default '{}');
   create table sucesos (
     id bigint generated always as identity primary key,
     t timestamptz not null default now(),
     tipo text not null,
     persona text,
     datos jsonb not null
   );
   create index sucesos_t on sucesos (t);
   create index sucesos_persona on sucesos (persona) where persona is not null;`,
];

export async function consulta(sql, valores) {
  return (await pool.query(sql, valores)).rows;
}

/** Conecta (espera a que la base arranque) y pone el esquema al día. */
export async function abreBD({ esperaMs = 60_000 } = {}) {
  if (!hayBD || pool) return hayBD;
  const p = new pg.Pool({ connectionString: URL_BD, max: 8, connectionTimeoutMillis: 5000, options: '-c TimeZone=UTC' });
  // una conexión parada que se corta no puede tirar el servidor
  p.on('error', (err) => console.error('[bd] conexión perdida:', err.message));
  const limite = Date.now() + esperaMs;
  for (;;) {
    try {
      await p.query('select 1');
      break;
    } catch (err) {
      if (Date.now() > limite) throw new Error(`No se puede abrir la base de datos: ${err.message || err.code}`);
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  const c = await p.connect();
  try {
    await c.query('begin');
    await c.query('select pg_advisory_xact_lock(7421)'); // dos servidores a la vez: uno espera al otro
    await c.query('create table if not exists esquema (paso int primary key, puesto timestamptz not null default now())');
    const hechos = (await c.query('select coalesce(max(paso), 0) as n from esquema')).rows[0].n;
    if (hechos > PASOS.length) throw new Error(`La base de datos es de una versión más nueva (paso ${hechos}; este servidor llega al ${PASOS.length})`);
    for (let i = hechos; i < PASOS.length; i++) {
      await c.query(PASOS[i]);
      await c.query('insert into esquema (paso) values ($1)', [i + 1]);
    }
    await c.query('commit');
  } catch (err) {
    await c.query('rollback').catch(() => undefined);
    throw err;
  } finally {
    c.release();
  }
  pool = p;
  return true;
}

export async function bdResponde() {
  if (!hayBD) return null;
  try {
    await consulta('select 1');
    return true;
  } catch {
    return false;
  }
}

// --- Estado: un valor por clave ---
export async function leeEstado(clave) {
  return pool ? (await consulta('select valor from estado where clave = $1', [clave]))[0]?.valor : undefined;
}

// Lo que cambia mucho se guarda agrupado: la última versión, como mucho cada `ms`.
const pendientes = new Map(); // clave -> { fn, timer }
const enCurso = new Set();
function lanza(clave) {
  const p = pendientes.get(clave);
  if (!p) return;
  clearTimeout(p.timer);
  pendientes.delete(clave);
  const tarea = p.fn().catch((err) => console.error(`[bd] no se pudo guardar ${clave.split(':')[0]}:`, err.message));
  enCurso.add(tarea);
  void tarea.finally(() => enCurso.delete(tarea));
}
export function guardaPronto(clave, fn, ms = 500) {
  if (!pool) return;
  const p = pendientes.get(clave);
  if (p) p.fn = fn;
  else pendientes.set(clave, { fn, timer: setTimeout(() => lanza(clave), ms) });
}
/** `valor` es una función: se lee al guardar, no al pedirlo. */
export function guardaEstado(clave, valor, ms) {
  guardaPronto(`estado:${clave}`, () =>
    consulta('insert into estado (clave, valor) values ($1, $2) on conflict (clave) do update set valor = excluded.valor, cambiado = now()', [clave, JSON.stringify(valor())]), ms);
}
export function olvidaPendiente(clave) {
  clearTimeout(pendientes.get(clave)?.timer);
  pendientes.delete(clave);
}

/** Al apagar: guarda lo que quede y cierra. */
export async function cierraBD() {
  for (const clave of [...pendientes.keys()]) lanza(clave);
  await Promise.all(enCurso);
  await pool?.end();
  pool = null;
}
