// npm run uso [-- días]: resume lo que hay en el cuaderno de uso (data/uso), por defecto los últimos 7 días.
import fs from 'node:fs';
import path from 'node:path';
import { USO_DIR } from '../server/cuaderno.js';
import { ENTE_TOOL_NAMES } from '../server/ente.js';

const dias = Number(process.argv[2]) || 7;
const desde = new Date(Date.now() - (dias - 1) * 86_400_000).toISOString().slice(0, 10);
const archivos = fs.existsSync(USO_DIR) ? fs.readdirSync(USO_DIR).filter((f) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(f) && f.slice(0, 10) >= desde).sort() : [];
const sucesos = archivos.flatMap((f) =>
  fs.readFileSync(path.join(USO_DIR, f), 'utf8').split('\n').filter(Boolean).flatMap((l) => {
    try {
      return [JSON.parse(l)];
    } catch {
      return []; // línea a medias por un corte
    }
  }),
);
if (!sucesos.length) {
  console.log(`Todavía no hay nada apuntado en los últimos ${dias} días (${USO_DIR}).`);
  process.exit(0);
}

const cuenta = (xs) => [...xs.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map())].sort((a, b) => b[1] - a[1]);
const mediana = (xs) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : 0);
const seg = (ms) => `${(ms / 1000).toFixed(1).replace('.', ',')} s`;
const lista = (pares) => pares.map(([k, n]) => `- ${k}: ${n}`).join('\n') || '- (nada)';
const hora = (t) => new Date(t).toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'short', timeStyle: 'short' });
const alias = (p) => (p ? p.slice(0, 4) : 'sin permiso');

const turnos = sucesos.filter((s) => s.tipo === 'turno');
const movil = sucesos.filter((s) => s.tipo === 'movil');
const usadas = turnos.flatMap((t) => t.herramientas.map((h) => h.nombre));
const fallidas = turnos.flatMap((t) => t.herramientas.filter((h) => h.fallo).map((h) => (h.fallo === true ? h.nombre : `${h.nombre} (${h.fallo})`)));
const fluidez = movil.filter((m) => m.suceso === 'fluidez' && m.datos);

console.log(`# Uso del ente, últimos ${dias} días

${turnos.length} mensajes en total: ${turnos.filter((t) => t.persona).length} con permiso (móviles distintos: ${new Set(turnos.map((t) => t.persona).filter(Boolean)).size}) y ${turnos.filter((t) => !t.persona).length} sin permiso (sin texto).
Primera palabra: ${seg(mediana(turnos.map((t) => t.msPrimera).filter(Boolean)))} de mediana. Respuesta entera: ${seg(mediana(turnos.map((t) => t.ms)))}.

## Cómo acaban
${lista(cuenta(turnos.map((t) => t.fin)))}

## Funciones usadas
${lista(cuenta(usadas))}

## Funciones que nadie ha usado
${[...ENTE_TOOL_NAMES].filter((n) => !usadas.includes(n)).join(', ') || '(ninguna)'}

## Funciones que han fallado
${lista(cuenta(fallidas))}

## Peticiones rechazadas o rotas
${lista(cuenta(sucesos.filter((s) => s.tipo === 'peticion' && s.estado >= 400).map((s) => `${s.ruta} ${s.estado}`)))}

## Problemas en el móvil
${lista(cuenta(movil.filter((m) => /error|promesa|bloquead|perdido/.test(m.suceso)).map((m) => `${m.suceso} ${m.datos?.msg ?? m.datos?.name ?? ''}`.trim())))}

## Fluidez
${fluidez.length ? `- ${mediana(fluidez.map((f) => f.datos.fps))} imágenes por segundo de mediana; el peor minuto, ${Math.min(...fluidez.map((f) => f.datos.fps))}` : '- (sin medidas)'}

## Conversaciones`);

for (const t of turnos.filter((x) => x.persona)) {
  const extra = [t.fin !== 'ok' && t.fin, seg(t.ms), t.foto && 'con foto', t.herramientas.length && t.herramientas.map((h) => h.nombre).join(', ')].filter(Boolean).join(' · ');
  console.log(`\n[${hora(t.t)} · ${alias(t.persona)}] ${t.dice}\n  → ${t.responde || '(no dijo nada)'}\n  (${extra})`);
  for (const a of t.ayudantes ?? []) console.log(`    ${a.de}${a.a ? ` a ${a.a}` : ''} [${a.fase}]: ${a.texto}`);
}
