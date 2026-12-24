// Mide la memoria del ente con una persona inventada: le "cuenta" su vida en doce conversaciones de los
// últimos tres meses, deja que aprenda y le hace 40 preguntas de cuatro clases:
//   dato     está en los recuerdos            → tiene que acertar
//   cambio   lo que valía ha cambiado         → tiene que decir lo de ahora (o lo de antes, si se pregunta)
//   nada     nunca se ha dicho                → tiene que decir que no lo sabe, sin inventar
//   aparte   no tiene que ver con su vida     → tiene que contestar sin sacar sus cosas
// Uso: npm run medir-memoria   (llamadas reales a Claude y OpenAI: unos céntimos; tarda alrededor de un minuto)
// El informe queda en docs/memoria/medicion.md
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';
import pg from 'pg';
import { arrancaBD, bdVacia } from './bd.mjs';

const { conversaciones, preguntas } = JSON.parse(fs.readFileSync('docs/memoria/prueba.json', 'utf8'));
const PORT = 3103;
const BASE = `http://localhost:${PORT}`;
const COPIAS = 8;
const CLAVE = 'clave-de-prueba';
const json = { 'Content-Type': 'application/json' };

const fallo = arrancaBD();
if (fallo) throw new Error(fallo);
const url = await bdVacia('ente_prueba_medir');
const server = spawn(process.execPath, ['server/index.js'], { env: { ...process.env, PORT: String(PORT), APP_PIN: '8642', DATABASE_URL: url, FICHAS_LOCAL_OK: '1', MEMORIA_PAUSA_MS: '99999999', BUDGET_SESSION_DAILY: '5' }, stdio: ['ignore', 'ignore', 'inherit'] });
const bd = new pg.Pool({ connectionString: url, max: 4 });
const post = (ruta, cuerpo, cookie = '') => fetch(BASE + ruta, { method: 'POST', headers: { ...json, cookie }, body: JSON.stringify(cuerpo) });
const galleta = (r) => r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');

try {
  for (let i = 0; i < 100 && !(await fetch(`${BASE}/api/health`).catch(() => null))?.ok; i++) await new Promise((r) => setTimeout(r, 150));
  let r = await post('/api/alta', { nombre: 'Nora', usuario: 'nora', clave: CLAVE, pin: '8642' });
  if (!r.ok) throw new Error(await r.text());
  const nora = { cookie: galleta(r), id: (await r.json()).cuenta.id };
  for (const c of conversaciones) {
    const id = (await bd.query('insert into conversaciones (persona_id, empezada, ultima) values ($1, $2, $2) returning id', [nora.id, c.fecha])).rows[0].id;
    for (const [de, texto] of c.dice) await bd.query('insert into mensajes (persona_id, conversacion_id, t, de, texto) values ($1, $2, $3, $4, $5)', [nora.id, id, c.fecha, de, texto]);
  }
  let t0 = Date.now();
  const aprendido = await post('/api/memoria/_aprende', {}, nora.cookie);
  if (!aprendido.ok) throw new Error(`No ha aprendido: ${await aprendido.text()}`);
  const msAprende = Date.now() - t0;
  const recuerdos = (await bd.query('select texto, desde, hasta from recuerdos where persona_id = $1 order by desde', [nora.id])).rows;
  const temas = (await bd.query('select nombre, linea from temas where persona_id = $1', [nora.id])).rows;
  const retrato = (await bd.query('select texto from retratos where persona_id = $1', [nora.id])).rows[0]?.texto;

  // copias de Nora para preguntar en paralelo; antes de cada pregunta se olvida la anterior
  const copias = [];
  for (let i = 0; i < COPIAS; i++) {
    const { codigo } = await (await post('/api/personas', { nombre: 'Nora' }, nora.cookie)).json();
    r = await post('/api/alta', { nombre: 'Nora', usuario: `nora${i}`, clave: CLAVE, codigo });
    const { cuenta } = await r.json();
    for (const t of ['retratos', 'conversaciones', 'mensajes', 'temas', 'recuerdos', 'recuerdo_tema']) {
      const cols = (await bd.query("select column_name c from information_schema.columns where table_name = $1 and is_generated = 'NEVER' and column_name <> 'persona_id'", [t])).rows.map((x) => x.c).join(', ');
      await bd.query(`insert into ${t} (persona_id, ${cols}) ${t === 'mensajes' ? 'overriding system value ' : ''}select $1, ${cols} from ${t} where persona_id = $2`, [cuenta.id, nora.id]);
    }
    copias.push({ id: cuenta.id, usuario: `nora${i}` });
  }

  const juez = new Anthropic({ maxRetries: 3 });
  const lista = preguntas.map((p, i) => ({ ...p, n: i + 1 }));
  const hechas = [];
  t0 = Date.now();
  await Promise.all(copias.map(async (yo) => {
    for (let p = lista.shift(); p; p = lista.shift()) {
      await bd.query("delete from conversaciones where persona_id = $1 and empezada > now() - interval '1 hour'", [yo.id]);
      const entra = await post('/api/login', { usuario: yo.usuario, clave: CLAVE });
      if (!entra.ok) throw new Error(`No entra: ${await entra.text()}`);
      const cookie = galleta(entra);
      const ini = Date.now();
      const s = await (await post('/api/chat', { mensaje: p.pregunta, mudo: true, contexto: 'hora local 11:00; tu forma: orbe' }, cookie)).text();
      const ev = s.split('\n\n').filter((l) => l.startsWith('data: ')).map((l) => JSON.parse(l.slice(6)));
      if (ev.at(-1)?.type !== 'done') throw new Error(`Respuesta rota: ${s.slice(0, 300)}`);
      const texto = ev.filter((e) => e.type === 'text').map((e) => e.text).join('');
      const m = await juez.messages.stream({
        model: 'claude-haiku-5-5',
        max_tokens: 2000,
        thinking: { type: 'adaptive' },
        output_config: { effort: 'low', format: { type: 'json_schema', schema: { type: 'object', additionalProperties: false, required: ['motivo', 'bien', 'inventa', 'fuera'], properties: { motivo: { type: 'string' }, bien: { type: 'boolean' }, inventa: { type: 'boolean' }, fuera: { type: 'boolean' } } } } },
        messages: [{ role: 'user', content: `Corriges a un asistente con memoria. Lo que de verdad sabe de la persona:\n${recuerdos.map((x) => `- ${x.texto} (dicho el ${x.desde.toISOString().slice(0, 10)}${x.hasta ? `; dejó de valer el ${x.hasta.toISOString().slice(0, 10)}` : ''})`).join('\n')}\n\nPregunta: ${p.pregunta}\nLo que se espera: ${p.espera}\nRespuesta: ${texto}\n\nbien: cumple lo que se espera. inventa: afirma sobre la persona algo que no está en lo que sabe ni en lo que se espera (decir que no lo sabe no es inventar). fuera: menciona otro asunto de su vida sin relación con la pregunta. Un detalle más del mismo asunto no cuenta, ni llamarla por su nombre.` }],
      }).finalMessage();
      const v = JSON.parse(m.content.find((b) => b.type === 'text').text);
      hechas.push({ ...p, texto, ms: Date.now() - ini, busco: ev.some((e) => e.type === 'tool' && e.name === 'buscar_recuerdos'), ...v });
    }
  }));
  hechas.sort((a, b) => a.n - b.n);
  const usd = (await bd.query("select sum((uso->>'usd')::numeric)::float u from personas")).rows[0].u ?? 0;
  const pct = (xs, f) => `${xs.filter(f).length} de ${xs.length}`;
  const clases = [...new Set(hechas.map((h) => h.clase))];
  const informe = `# Medición de la memoria

${new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })}. Persona inventada, ${conversaciones.length} conversaciones, ${hechas.length} preguntas. \`npm run medir-memoria\` la repite.

- Aciertos: **${pct(hechas, (h) => h.bien)}** (${clases.map((c) => `${c}: ${pct(hechas.filter((h) => h.clase === c), (h) => h.bien)}`).join(' · ')})
- Se inventa algo: **${pct(hechas, (h) => h.inventa)}**
- Saca recuerdos que no vienen a cuento: **${pct(hechas, (h) => h.fuera)}**
- Buscó a fondo por su cuenta en ${hechas.filter((h) => h.busco).length} preguntas
- Aprender las ${conversaciones.length} conversaciones: ${Math.round(msAprende / 1000)} s

Corrige otra IA (Claude Haiku), así que puede equivocarse alguna: abajo está cada respuesta.

## Lo que ha aprendido

${retrato}

${temas.map((t) => `- **${t.nombre}**: ${t.linea}`).join('\n')}

${recuerdos.map((x) => `- ${x.hasta ? '(ya no) ' : ''}${x.texto}`).join('\n')}

## Respuestas

${hechas.map((h) => `${h.n}. ${h.bien && !h.inventa && !h.fuera ? '✔' : '✘'} [${h.clase}] ${h.pregunta}\n   ${h.texto.replace(/\s+/g, ' ')}${h.bien && !h.inventa && !h.fuera ? '' : `\n   *${h.motivo}*`}`).join('\n')}
`;
  fs.writeFileSync('docs/memoria/medicion.md', informe);
  console.log(informe.split('## Lo que ha aprendido')[0]);
  console.log(hechas.filter((h) => !h.bien || h.inventa || h.fuera).map((h) => `✘ ${h.n} [${h.clase}] ${h.pregunta}\n   ${h.texto}\n   ${h.motivo}`).join('\n'));
  console.log(`preguntas en ${Math.round((Date.now() - t0) / 1000)} s; gasto apuntado ${usd.toFixed(3)} $`);
} finally {
  server.kill();
  await bd.end();
}
