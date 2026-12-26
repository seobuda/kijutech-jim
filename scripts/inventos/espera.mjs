// Cuánto se espera de verdad: del mensaje a la herramienta en pantalla, con el servidor, Claude y el almacén de verdad.
// Usa las primeras del examen D que se le digan. Unos céntimos.
//   node scripts/inventos/espera.mjs [--n=24]
import 'dotenv/config';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { arrancaBD, bdVacia } from '../bd.mjs';

const PORT = 3227;
const BASE = `http://localhost:${PORT}`;
const n = Number(process.argv.find((a) => a.startsWith('--n='))?.slice(4) ?? 24);
const banco = JSON.parse(fs.readFileSync('docs/inventos/banco/examenD.json', 'utf8')).filter((c) => c.tipo !== 'imposible');
const casos = Array.from({ length: n }, (_, i) => banco[Math.floor((i * banco.length) / n)]);
const fallo = arrancaBD();
if (fallo) throw new Error(fallo);
const server = spawn(process.execPath, ['server/index.js'], {
  env: { ...process.env, PORT: String(PORT), APP_PIN: '8642', DATABASE_URL: await bdVacia(`ente_prueba_${PORT}`), FICHAS_LOCAL_OK: '1', MEMORIA_PAUSA_MS: '99999999', AVISOS_TICK_MS: '3600000', USO_REGISTRO: 'off', RATE_CHAT_MIN: '200', RATE_TALLER_MIN: '100' },
  stdio: ['ignore', 'pipe', 'inherit'],
});
let bitacora = '';
server.stdout.on('data', (d) => (bitacora += d));
const post = (ruta, cuerpo, cookie = '') => fetch(BASE + ruta, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(cuerpo) });
for (let i = 0; i < 100 && !(await fetch(`${BASE}/api/health`).catch(() => null))?.ok; i++) await new Promise((r) => setTimeout(r, 150));
const alta = await post('/api/alta', { nombre: 'Nora', usuario: 'nora', clave: 'clave-de-prueba', pin: '8642' });
if (!alta.ok) throw new Error(await alta.text());
const galleta = (r) => r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
// cada uno habla con su cuenta: una misma persona no puede hacer dos preguntas a la vez
const cuentas = [galleta(alta)];
for (let i = 1; i < 5; i++) {
  const { codigo } = await (await post('/api/personas', { nombre: 'Nora' }, cuentas[0])).json();
  const r = await post('/api/alta', { nombre: 'Nora', usuario: `nora${i}`, clave: 'clave-de-prueba', codigo });
  if (!r.ok) throw new Error(await r.text());
  cuentas.push(galleta(r));
}

const out = [];
const cola = casos.slice();
await Promise.all(cuentas.map(async (cookie) => {
  while (cola.length) {
    const c = cola.shift();
    const t0 = Date.now();
    const r = { id: c.id, pide: c.pide, dijo: '' };
    const res = await post('/api/chat', { mensaje: c.pide, mudo: true, contexto: `hora local 12:00; tu forma: ente; fecha local ${new Date().toLocaleDateString('sv-SE')}; sesión: 3 min` }, cookie);
    if (!res.ok || !res.headers.get('content-type')?.includes('event-stream')) throw new Error(`${res.status} ${await res.text()}`);
    let resto = '';
    for await (const trozo of res.body.pipeThrough(new TextDecoderStream())) {
      const partes = (resto + trozo).split('\n\n');
      resto = partes.pop();
      for (const l of partes.filter((x) => x.startsWith('data: '))) {
        const e = JSON.parse(l.slice(6));
        if (e.type === 'taller') r.taller ??= Date.now() - t0;
        if (e.type === 'tool' && e.name === 'crear_herramienta') {
          r.sale ? (r.acaba = Date.now() - t0) : (r.sale = Date.now() - t0);
          r.nombre = e.input.nombre;
        }
        if (e.type === 'delta' || e.type === 'text') r.dijo += e.text ?? '';
        if (e.type === 'error') r.dijo += `ERROR ${e.message}`;
      }
    }
    out.push({ ...r, ms: Date.now() - t0 });
  }
}));
server.kill();
for (const r of out.sort((a, b) => (a.sale ?? 1e9) - (b.sale ?? 1e9))) console.log(`${r.sale ? `${(r.sale / 1000).toFixed(1)} s` : '  —  '} ${r.id} · ${r.pide.slice(0, 90)} → ${r.nombre ?? `(sin herramienta) ${r.dijo.slice(0, 160)}`}${r.acaba ? ` (con lo que faltaba, a los ${(r.acaba / 1000).toFixed(1)} s: ${r.dijo.slice(-150)})` : ''}`);
const s = out.map((r) => r.sale).filter(Boolean).sort((a, b) => a - b);
console.log(`\n${s.length} de ${out.length} con herramienta · mediana ${s[s.length >> 1]} ms · p90 ${s[Math.floor(s.length * 0.9)]} ms`);
console.log(bitacora.split('\n').filter((l) => /^\[almacen\]|^\[duda\]|montada/.test(l)).map((l) => l.slice(0, 300)).join('\n'));
process.exit(0);
