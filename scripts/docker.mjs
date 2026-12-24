// npm run docker: monta en este PC el mismo despliegue que irá al NAS, en http://localhost:3050/ente
// Usa las claves y el PIN de .env. La clave de la base se inventa la primera vez (despliegue/pc.env).
// Otras órdenes: npm run docker -- stop | logs ente | ps …
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from 'dotenv';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PC = path.join(RAIZ, 'despliegue', 'pc.env');
if (!fs.existsSync(PC)) fs.writeFileSync(PC, `# Inventada por npm run docker. Si se pierde, no se puede abrir la base de datos.\nCLAVE_BD=${crypto.randomBytes(24).toString('hex')}\nCARPETA=.\n`, { mode: 0o600 });

// El túnel deja el ente en internet: solo se enciende si hay código y el PIN es largo.
const lee = (f) => (fs.existsSync(f) ? parse(fs.readFileSync(f)) : {});
const hayTunel = !!lee(PC).TUNEL;
const pinLargo = (process.env.APP_PIN ?? lee(path.join(RAIZ, '.env')).APP_PIN ?? '').length >= 8;
const publico = hayTunel && pinLargo;
const env = { ...process.env, COMPOSE_PROFILES: publico ? 'tunel' : '' };
const docker = (args) => spawnSync('docker', args, { cwd: RAIZ, stdio: 'inherit', env }).status ?? 1;
const compose = ['compose', '-p', 'ente', '--env-file', '.env', '--env-file', 'despliegue/pc.env', '-f', 'despliegue/compose.yaml', '-f', 'despliegue/compose.pc.yaml'];
const orden = process.argv.slice(2);
if (orden.length) process.exit(docker([...compose, ...orden]));
if (!publico) docker([...compose, '--profile', 'tunel', 'rm', '-sf', 'tunel']); // por si estaba encendido
const fallo = docker(['build', '-t', 'ente:local', '.']) || docker([...compose, 'up', '-d', '--wait']);
console.log(fallo ? 'No ha arrancado. Mira: npm run docker -- logs ente' : '\nEl ente está en http://localhost:3050/ente');
if (!fallo && publico) console.log('Y en internet, por el túnel de Cloudflare.');
if (!fallo && hayTunel && !pinLargo) console.log('El túnel sigue APAGADO: pon en .env un APP_PIN de 8 caracteres o más y repite npm run docker.');
process.exit(fallo);
