// Banco de encargos del "becario": le pide al ente una serie de encargos reales (con búsqueda web y
// llamadas reales a Claude) y mide cuánto entrega: fichas abiertas, fotos, precios, búsquedas y tiempo.
// Uso: node scripts/becario.mjs [n.º de encargos] — arranca su propio servidor en el puerto 3102.
// Los encargos viven en docs/becario/encargos.json; el informe se guarda en docs/becario/resultados.md.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { arrancaBD, bdVacia } from './bd.mjs';

const PORT = 3102;
const PIN = '8642';
const BASE = `http://localhost:${PORT}`;
const encargos = JSON.parse(fs.readFileSync('docs/becario/encargos.json', 'utf8')).filter((e) => e.tipo === 'producto');
const limit = Number(process.argv[2]) || encargos.length;

const fallo = arrancaBD();
if (fallo) throw new Error(fallo);
const server = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: String(PORT), APP_PIN: PIN, DATABASE_URL: await bdVacia('ente_prueba_becario') }, stdio: ['ignore', 'pipe', 'pipe'] });
const serverLog = [];
server.stdout.on('data', (d) => serverLog.push(String(d)));
server.stderr.on('data', (d) => serverLog.push(String(d)));

async function waitUp() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(`${BASE}/api/health`)).ok) return;
    } catch {
      /* aún no */
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('El servidor no arrancó');
}

async function login() {
  const r = await fetch(`${BASE}/api/alta`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre: 'Prueba', usuario: 'prueba', clave: 'clave-de-prueba', pin: PIN }) });
  const cookie = (r.headers.getSetCookie?.() ?? []).map((c) => c.split(';')[0]).join('; ');
  if (!r.ok || !cookie) throw new Error(`Login: ${r.status}`);
  return cookie;
}

async function chat(cookie, mensaje) {
  const t0 = Date.now();
  const r = await fetch(`${BASE}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', cookie },
    body: JSON.stringify({ mensaje, contexto: 'hora local 11:00; tu forma: orbe' }),
  });
  const out = { text: '', tools: [], searches: [], error: '', ms: 0 };
  const dec = new TextDecoder();
  let buf = '';
  for await (const chunk of r.body) {
    buf += dec.decode(chunk, { stream: true });
    let i;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const line = buf.slice(0, i).replace(/^data: /, '');
      buf = buf.slice(i + 2);
      if (!line.startsWith('{')) continue;
      const ev = JSON.parse(line);
      if (ev.type === 'text') out.text += ev.text;
      else if (ev.type === 'tool') out.tools.push(ev);
      else if (ev.type === 'search') out.searches.push(ev.query);
      else if (ev.type === 'error') out.error = ev.message;
    }
  }
  out.ms = Date.now() - t0;
  return out;
}

async function fotoOk(cookie, url) {
  try {
    const r = await fetch(`${BASE}${url}`, { headers: { cookie } });
    return r.ok && /^image\//.test(r.headers.get('content-type') ?? '');
  } catch {
    return false;
  }
}

try {
  await waitUp();
  const filas = [];
  for (const e of encargos.slice(0, limit)) {
    const cookie = await login();
    const r = await chat(cookie, e.pedido);
    const galeria = r.tools.filter((t) => t.name === 'mostrar_productos').at(-1)?.input.productos ?? [];
    const fotosOk = await Promise.all(galeria.map((p) => (p.fotos[0] ? fotoOk(cookie, p.fotos[0]) : false)));
    const fila = {
      id: e.id,
      pedido: e.pedido,
      fichas: galeria.length,
      conFoto: fotosOk.filter(Boolean).length,
      conPrecio: galeria.filter((p) => p.precio).length,
      busquedas: r.searches.length,
      s: Math.round(r.ms / 1000),
      productos: galeria.map((p) => `${p.nombre} — ${p.precio || 'sin precio'} — ${p.tienda}`),
      texto: r.text.trim(),
      error: r.error,
    };
    filas.push(fila);
    console.log(`\n[${fila.id}] ${fila.pedido}\n  fichas ${fila.fichas} · con foto ${fila.conFoto} · con precio ${fila.conPrecio} · búsquedas ${fila.busquedas} · ${fila.s} s${fila.error ? ` · ERROR ${fila.error}` : ''}`);
    for (const p of fila.productos) console.log(`   - ${p}`);
    console.log(`  «${fila.texto.slice(0, 300)}»`);
  }
  const ok = filas.filter((f) => f.conFoto >= 2).length;
  const media = (k) => (filas.reduce((a, f) => a + f[k], 0) / Math.max(1, filas.length)).toFixed(1);
  const resumen = `${ok}/${filas.length} encargos con 2+ fichas con foto · media ${media('conFoto')} fichas con foto, ${media('conPrecio')} con precio, ${media('busquedas')} búsquedas, ${media('s')} s`;
  console.log(`\nRESUMEN: ${resumen}`);
  const fichasLog = serverLog.join('').split('\n').filter((l) => l.startsWith('[fichas]'));
  const md = [
    `# Banco de encargos del becario: resultados`,
    '',
    `Fecha: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · modelo: ${process.env.CLAUDE_MODEL || 'por defecto'}`,
    '',
    `**${resumen}**`,
    '',
    '| Encargo | Fichas | Con foto | Con precio | Búsquedas | Segundos |',
    '|---|---|---|---|---|---|',
    ...filas.map((f) => `| ${f.pedido} | ${f.fichas} | ${f.conFoto} | ${f.conPrecio} | ${f.busquedas} | ${f.s} |`),
    '',
    '## Detalle',
    ...filas.flatMap((f) => ['', `### ${f.pedido}`, ...f.productos.map((p) => `- ${p}`), '', `> ${f.texto.replace(/\n+/g, ' ')}`, ...(f.error ? ['', `Error: ${f.error}`] : [])]),
    '',
    '## Registro del servidor (dominios y motivos)',
    '',
    '```',
    ...fichasLog,
    '```',
    '',
  ].join('\n');
  fs.writeFileSync('docs/becario/resultados.md', md);
} finally {
  server.kill();
}
