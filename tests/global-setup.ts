// Arranca el servidor de pruebas y devuelve la función que lo para.
// (El webServer de Playwright tarda ~1 min en cerrarse en Windows; así es inmediato.)
import { spawn } from 'node:child_process';
import pg from 'pg';
import { arrancaBD, urlBD } from '../scripts/bd.mjs';
import { TEST_PIN, TEST_PORT } from '../playwright.config';

export default async function globalSetup() {
  // una base de datos vacía por tanda, en el mismo PostgreSQL de este PC (la de verdad no se toca)
  const fallo = arrancaBD();
  if (fallo) throw new Error(`Las pruebas necesitan Docker en marcha: ${fallo}`);
  const nombre = `ente_prueba_${TEST_PORT}`;
  const admin = new pg.Client({ connectionString: urlBD() });
  await admin.connect();
  await admin.query(`drop database if exists ${nombre} with (force)`);
  await admin.query(`create database ${nombre}`);
  await admin.end();
  const server = spawn(process.execPath, ['server/index.js'], {
    // FICHAS_LOCAL_OK: solo aquí, para que el ente pueda abrir la "tienda" de prueba en localhost
    // AVISOS_TICK_MS: sin vueltas automáticas
    env: { ...process.env, PORT: String(TEST_PORT), APP_PIN: TEST_PIN, FICHAS_LOCAL_OK: '1', AVISOS_TICK_MS: '3600000', DATABASE_URL: urlBD(nombre) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const logs: string[] = [];
  server.stdout.on('data', (d) => logs.push(String(d)));
  server.stderr.on('data', (d) => {
    logs.push(String(d));
    process.stderr.write(`[servidor] ${d}`);
  });

  const url = `http://localhost:${TEST_PORT}/api/session`;
  const start = Date.now();
  for (;;) {
    try {
      if ((await fetch(url)).ok) break;
    } catch {
      /* aún no escucha */
    }
    if (server.exitCode !== null) throw new Error(`El servidor terminó:\n${logs.join('')}`);
    if (Date.now() - start > 20_000) throw new Error(`El servidor no arrancó:\n${logs.join('')}`);
    await new Promise((r) => setTimeout(r, 200));
  }

  return async () => {
    server.kill();
  };
}
