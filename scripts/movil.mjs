// npm run movil: compila, arranca el servidor y abre un túnel HTTPS con cloudflared.
// Imprime la URL (y un código QR) para abrir Mark en el móvil. Ctrl+C lo para todo.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import net from 'node:net';
import { bin as cloudflaredBin, install as installCloudflared } from 'cloudflared';
import qrcode from 'qrcode-terminal';
import 'dotenv/config';
import { arrancaBD, urlBD } from './bd.mjs';

const WANTED_PORT = Number(process.env.PORT) || 3000;
let PORT = WANTED_PORT;
let LOCAL = '';
const isWin = process.platform === 'win32';
const children = [];

const log = (msg) => console.log(`\x1b[36m[movil]\x1b[0m ${msg}`);
const fail = (msg) => {
  console.error(`\x1b[31m[movil] ${msg}\x1b[0m`);
  shutdown(1);
};

function killTree(child) {
  if (!child || child.exitCode !== null) return;
  if (isWin) {
    const taskkill = path.join(process.env.SystemRoot || 'C:/Windows', 'System32', 'taskkill.exe');
    spawnSync(taskkill, ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  }
  else child.kill('SIGTERM');
}

let stopping = false;
function shutdown(code = 0) {
  if (stopping) return;
  stopping = true;
  children.forEach(killTree);
  process.exit(code);
}
process.on('SIGINT', () => {
  log('Parando…');
  shutdown(0);
});
process.on('SIGTERM', () => shutdown(0));

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(url, timeoutMs, label) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (r.ok) return true;
    } catch {
      /* todavía no */
    }
    await sleep(1000);
  }
  fail(`${label} no responde en ${url}`);
  return false;
}

/** ¿Está libre el puerto? (nadie escucha en 127.0.0.1 y podemos abrirlo nosotros). */
function portFree(port) {
  return new Promise((resolve) => {
    const sock = net.connect({ port, host: '127.0.0.1' });
    sock.once('connect', () => {
      sock.destroy();
      resolve(false); // ya hay alguien escuchando (p. ej. WSL en el 3000)
    });
    sock.once('error', () => {
      const srv = net.createServer();
      srv.once('error', () => resolve(false));
      srv.once('listening', () => srv.close(() => resolve(true)));
      srv.listen(port);
    });
  });
}

async function main() {
  // 0) puerto libre: el de PORT (o 3000) o el siguiente que esté libre
  while (!(await portFree(PORT))) {
    if (PORT - WANTED_PORT >= 20) return fail(`No hay ningún puerto libre entre ${WANTED_PORT} y ${PORT}`);
    PORT++;
  }
  if (PORT !== WANTED_PORT) log(`El puerto ${WANTED_PORT} está ocupado; uso el ${PORT}.`);
  LOCAL = `http://127.0.0.1:${PORT}`;

  // 1) compilar el frontend
  log('Compilando el frontend…');
  const build = spawnSync(isWin ? 'npx vite build' : 'npx', isWin ? [] : ['vite', 'build'], { stdio: 'inherit', shell: isWin });
  if (build.status !== 0) return fail('La compilación ha fallado');

  // 2) la base de datos (en Docker) y el servidor
  let bd = process.env.DATABASE_URL;
  if (bd === undefined) {
    log('Arrancando la base de datos…');
    const fallo = arrancaBD();
    bd = fallo ? '' : urlBD();
    if (fallo) log(`AVISO: sin base de datos (${fallo}). ¿Está abierto Docker? El ente funciona, pero no guardará nada.`);
  }
  log(`Arrancando el servidor en ${LOCAL}…`);
  const server = spawn(process.execPath, ['server/index.js'], {
    env: { ...process.env, PORT: String(PORT), DATABASE_URL: bd },
    stdio: ['ignore', 'inherit', 'inherit'],
  });
  children.push(server);
  server.on('exit', (code) => {
    if (!stopping) fail(`El servidor se ha parado (código ${code}). ¿Está ocupado el puerto ${PORT}?`);
  });
  await waitFor(`${LOCAL}/api/session`, 20_000, 'El servidor');

  // 3) túnel HTTPS con cloudflared (sin cuenta: URL temporal *.trycloudflare.com)
  if (!fs.existsSync(cloudflaredBin)) {
    log('Descargando cloudflared (solo la primera vez)…');
    await installCloudflared(cloudflaredBin);
  }
  log('Abriendo el túnel HTTPS con cloudflared…');
  const args = ['cloudflared', 'tunnel', '--no-autoupdate', '--url', LOCAL];
  // en Windows npx es un .cmd y necesita shell: se pasa como una sola orden (sin argumentos externos)
  const tunnel = spawn(isWin ? `npx ${args.join(' ')}` : 'npx', isWin ? [] : args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    shell: isWin,
  });
  children.push(tunnel);
  tunnel.on('exit', (code) => {
    if (!stopping) fail(`cloudflared se ha parado (código ${code})`);
  });

  const url = await new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 60_000);
    const onData = (d) => {
      const m = String(d).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/);
      if (m) {
        clearTimeout(timer);
        resolve(m[0]);
      }
    };
    tunnel.stdout.on('data', onData);
    tunnel.stderr.on('data', onData);
  });
  if (!url) return fail('cloudflared no ha dado ninguna URL en 60 s');

  log(`Túnel creado: ${url} — esperando a que responda…`);
  await waitFor(`${url}/api/session`, 90_000, 'El túnel');

  console.log('\n\x1b[1m\x1b[32m  ✅ Mark está listo. Ábrelo en el móvil:\x1b[0m\n');
  console.log(`     Mark:  \x1b[1m${url}\x1b[0m`);
  console.log(`     Ente:  \x1b[1m${url}/ente\x1b[0m   (el QR abre el ente)\n`);
  qrcode.generate(`${url}/ente`, { small: true }, (qr) => console.log(qr.replace(/^/gm, '     ')));
  console.log('  El PIN es el de APP_PIN en tu .env. Pulsa Ctrl+C para parar.\n');
  fs.writeFileSync('.movil-url', url + '\n');
}

main().catch((err) => fail(err?.stack || String(err)));
