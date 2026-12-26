// npm run uso [-- días]: resume lo que hay en el cuaderno de uso, por defecto los últimos 7 días.
import 'dotenv/config';

const dias = Number(process.argv[2]) || 7;
if (process.env.DATABASE_URL === undefined) process.env.DATABASE_URL = (await import('./bd.mjs')).urlBD(); // la de este PC
const { abreBD, cierraBD, consulta } = await import('../server/db.js');
const { ENTE_TOOL_NAMES } = await import('../server/ente.js');
const { MEMORIA_NAMES } = await import('../server/memoria.js');
try {
  if (!(await abreBD({ esperaMs: 3000 }))) throw new Error('falta DATABASE_URL');
} catch (err) {
  console.error(`${err.message}. En este PC se arranca con: npm run bd`);
  process.exit(1);
}
const sucesos = (await consulta('select t, tipo, coalesce(persona_id::text, persona) as persona, datos from sucesos where t >= $1 order by id', [new Date(Date.now() - dias * 86_400_000)])).map(({ datos, ...s }) => ({ ...datos, ...s }));
const contadores = new Map((await consulta('select clave, n from contadores')).map((f) => [f.clave, Number(f.n)]));
await cierraBD();
if (!sucesos.length) {
  console.log(`Todavía no hay nada apuntado en los últimos ${dias} días.`);
  process.exit(0);
}

const cuenta = (xs) => [...xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
const mediana = (xs) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : 0);
const seg = (ms) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;
const lista = (pares) => pares.map(([k, n]) => `- ${k}: ${n}`).join('\n') || '- (nada)';
const hora = (t) => new Date(t).toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short' });
const alias = (p) => (p ? p.slice(0, 4) : 'sin permiso');

/** Cada herramienta con lo que se ha hecho con ella: las más usadas primero, y aparte las que se dejan. */
function gustan() {
  const de = new Map();
  for (const [k, n] of contadores) {
    const [, que, id] = k.match(/^(sacada|usada|vuelta|cambiada|dejada):(.*)$/) ?? [];
    if (que) de.set(id, { ...de.get(id), [que]: n });
  }
  const orden = [...de].map(([id, c]) => ({ id, ...c, p: (c.usada ?? 0) + 2 * (c.vuelta ?? 0) - 2 * (c.dejada ?? 0) })).sort((a, b) => b.p - a.p);
  const cuentalo = (x) => `- ${x.id}: ${['sacada', 'usada', 'vuelta', 'cambiada', 'dejada'].filter((k) => x[k]).map((k) => `${k} ${x[k]}`).join(', ')}`;
  if (!orden.length) return '- (todavía nada)';
  const mal = orden.filter((x) => x.p < 0).reverse();
  return [...orden.filter((x) => x.p >= 0).slice(0, 20).map(cuentalo), ...(mal.length ? ['Las que se dejan:', ...mal.slice(0, 10).map(cuentalo)] : [])].join('\n');
}

const turnos = sucesos.filter((s) => s.tipo === 'turno');
const movil = sucesos.filter((s) => s.tipo === 'movil');
const usadas = turnos.flatMap((t) => t.herramientas.map((h) => h.nombre));
const fallidas = turnos.flatMap((t) => t.herramientas.filter((h) => h.fallo).map((h) => (h.fallo === true ? h.nombre : `${h.nombre} (${h.fallo})`)));
const fluidez = movil.filter((m) => m.suceso === 'fluidez' && m.datos);

console.log(`# Uso del ente, últimos ${dias} días

${turnos.length} mensajes en total: ${turnos.filter((t) => t.persona).length} con permiso (personas distintas: ${new Set(turnos.map((t) => t.persona).filter(Boolean)).size}) y ${turnos.filter((t) => !t.persona).length} sin permiso (sin texto).
Primera palabra: ${seg(mediana(turnos.map((t) => t.msPrimera).filter(Boolean)))} de mediana. Respuesta entera: ${seg(mediana(turnos.map((t) => t.ms)))}.

## Cómo acaban
${lista(cuenta(turnos.map((t) => t.fin)))}

## Funciones usadas
${lista(cuenta(usadas))}

## Funciones que nadie ha usado
${[...ENTE_TOOL_NAMES, ...MEMORIA_NAMES].filter((n) => !usadas.includes(n)).join(', ') || '(ninguna)'}

## Funciones que han fallado
${lista(cuenta(fallidas))}

## Peticiones rechazadas o rotas
${lista(cuenta(sucesos.filter((s) => s.tipo === 'peticion' && s.estado >= 400).map((s) => `${s.ruta} ${s.estado}`)))}

## Problemas en el móvil
${lista(cuenta(movil.filter((m) => /error|promesa|bloquead|perdido/.test(m.suceso)).map((m) => `${m.suceso} ${m.datos?.msg ?? m.datos?.name ?? ''}`.trim())))}

## Fluidez
${fluidez.length ? `- ${mediana(fluidez.map((f) => f.datos.fps))} imágenes por segundo de mediana; el peor minuto, ${Math.min(...fluidez.map((f) => f.datos.fps))}` : '- (sin medidas)'}

## Herramientas del almacén, desde siempre
${gustan()}

## El taller, desde siempre
${lista([...contadores].filter(([k]) => /^(taller|tropiezo):/.test(k)).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([k, n]) => [k.replace('taller:', '').replace('tropiezo:', 'tropieza en '), n]))}

## Conversaciones`);

for (const t of turnos.filter((x) => x.persona)) {
  const extra = [t.fin !== 'ok' && t.fin, seg(t.ms), t.foto && 'con foto', t.herramientas.length && t.herramientas.map((h) => h.nombre).join(', ')].filter(Boolean).join(' · ');
  console.log(`\n[${hora(t.t)} · ${alias(t.persona)}] ${t.dice}\n  → ${t.responde || '(no dijo nada)'}\n  (${extra})`);
  for (const a of t.ayudantes ?? []) console.log(`    ${a.de}${a.a ? ` a ${a.a}` : ''} [${a.fase}]: ${a.texto}`);
}
