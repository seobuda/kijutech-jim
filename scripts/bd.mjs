// Base de datos de este PC (Docker, compose.yaml). `npm run bd` la arranca.
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import pg from 'pg';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const urlBD = (nombre = 'ente') => `postgres://ente:solo-este-pc@127.0.0.1:5434/${nombre}`;

/** Arranca la base si no lo está y espera a que responda. Devuelve '' o el motivo del fallo. */
export function arrancaBD() {
  const r = spawnSync('docker', ['compose', '-f', path.join(RAIZ, 'compose.yaml'), 'up', '-d', '--wait'], { encoding: 'utf8', timeout: 180_000 });
  return r.status === 0 ? '' : (r.stderr || r.error?.message || 'error de Docker').trim().split('\n').pop();
}

/** Una base de datos vacía, para pruebas (si ya existía, la borra). Devuelve su dirección. */
export async function bdVacia(nombre) {
  if (!/^ente_prueba_\w+$/.test(nombre)) throw new Error(`Solo se vacían las de prueba, no ${nombre}`);
  const admin = new pg.Client({ connectionString: urlBD('postgres') });
  await admin.connect();
  await admin.query(`drop database if exists ${nombre} with (force)`);
  await admin.query(`create database ${nombre}`);
  await admin.end();
  return urlBD(nombre);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const fallo = arrancaBD();
  console.log(fallo ? `No ha arrancado: ${fallo}` : 'Base de datos lista en 127.0.0.1:5434');
  process.exit(fallo ? 1 : 0);
}
