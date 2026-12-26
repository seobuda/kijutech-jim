// ¿Elige bien el ente entre lo que hay en el almacén? Pasa peticiones reales por server/elige.js y enseña qué saca y con qué
// datos, para mirarlo. Gasta poco (unas centésimas de céntimo por petición).
//   node scripts/inventos/elegir.mjs [ajuste|examenA|examenB|examenC|todos|examenD] [--n=40] [--ids=a,b]
import 'dotenv/config';
import fs from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { CASOS } from '../../docs/inventos/banco/catalogo.mjs';
import { PLANTILLAS } from '../../server/almacen/index.js';
import { elige } from '../../server/elige.js';

const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const que = process.argv[2]?.startsWith('--') || !process.argv[2] ? 'ajuste' : process.argv[2];
const ids = arg('ids')?.split(',');
const banco = que === 'examenD' ? JSON.parse(fs.readFileSync('docs/inventos/banco/examenD.json', 'utf8')) : CASOS;
let casos = banco.filter((c) => (ids ? ids.includes(c.id) : que === 'todos' || que === 'examenD' || c.grupo === que));
const n = Number(arg('n') ?? casos.length);
if (n < casos.length) casos = casos.filter((_, i) => Math.floor((i * n) / casos.length) !== Math.floor(((i - 1) * n) / casos.length));
const client = new Anthropic({ maxRetries: 4 });
let usd = 0;
const out = [];
const cola = casos.slice();
await Promise.all(Array.from({ length: 16 }, async () => {
  while (cola.length) {
    const c = cola.shift();
    const r = await elige({ peticion: c.pide }, { client, signal: new AbortController().signal, onUso: (u) => (usd += (u.input_tokens * 0.1 + u.output_tokens * 0.5) / 1e6) });
    const p = PLANTILLAS.find((x) => x.id === r.de);
    // solo lo que ha cambiado respecto a la del almacén
    const datos = p ? Object.fromEntries(Object.entries(r.spec.datos).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(p.invento.datos[k]) && !(JSON.stringify(p.invento.datos[k]) ?? '').includes('$hoy'))) : {};
    out.push({ id: c.id, pide: c.pide, debe: c.debe, tipo: c.tipo, como: r.como, de: r.de, datos, falta: r.falta, ms: r.ms, cerca: r.parecidas?.map((x) => x.id) });
  }
}));
out.sort((a, b) => a.id.localeCompare(b.id));
for (const r of out) console.log(`${{ hecha: '●', casi: '◐', nada: '○' }[r.como]} ${r.id} · ${r.pide}\n    ${r.como === 'nada' ? `(cerca: ${r.cerca?.join(', ')})` : `${r.de} ${JSON.stringify(r.datos)}${r.falta ? ` FALTA: ${r.falta}` : ''}`}`);
const ms = out.map((r) => r.ms).sort((a, b) => a - b);
const k = (c) => out.filter((r) => r.como === c).length;
console.log(`\n${out.length} peticiones: ${k('hecha')} hechas, ${k('casi')} casi, ${k('nada')} a medida · mediana ${ms[ms.length >> 1]} ms, p90 ${ms[Math.floor(ms.length * 0.9)]} ms · ${usd.toFixed(4)} $`);
fs.mkdirSync('test-results', { recursive: true });
fs.writeFileSync('test-results/elegir.json', JSON.stringify(out, null, 1));
