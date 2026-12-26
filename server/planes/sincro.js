// La parte de la base de datos de los planes: lee las herramientas de uno, las conecta (conecta.js) y guarda lo que cambie.
// No importa inventos.js: es inventos.js quien llama aquí.
//
// El orden de los bloqueos es siempre el mismo: primero la fila del plan y luego las herramientas. Así, dos móviles (o la
// voz y el dedo) tocando dos herramientas del mismo plan se esperan y no se atascan.
import { compila, estadoValido, LIMITES } from '../../shared/inventos/motor.js';
import { alDia, conecta, estrenaEn } from './conecta.js';
import { clavesDe, cuentas, enlacesEn } from './index.js';

const ZONA = process.env.SEARCH_TIMEZONE || 'Europe/Madrid';
const op = () => ({ ahora: Date.now(), zona: ZONA });

/** Espera su turno en el plan de esa herramienta, si tiene. Antes de bloquear la herramienta. */
export const tranca = (q, id) => q('select 1 from planes where id = (select plan from inventos where id = $1) for update', [id]);

const DE_PLAN = 'select id, nombre, icono, resumen, origen, spec, estado, conecta, notado from inventos where plan = $1 order by en_plan, creado';
export const susHerramientas = (q, plan) => q(DE_PLAN, [plan]);

/** Escribe en una herramienta desde fuera de ella. Es el único sitio por el que una herramienta cambia otra. */
async function escribe(q, f, estado) {
  const [{ conecta: n }] = await q('update inventos set estado = $2::text::json, conecta = conecta + 1 where id = $1 returning conecta', [f.id, JSON.stringify(estado)]);
  f.estado = estado;
  f.conecta = n;
}

const piezaDe = (p, claves) => (f) => ({ id: f.id, spec: f.spec, datos: f.estado.datos, enlaces: enlacesEn(p.tipo, f.origen, claves) });
const conDatos = (f, datos) => {
  const c = compila(f.spec);
  return c.ok ? cuentas(f.origen, c.invento, estadoValido(c.invento, { ...f.estado, datos }), op()) : null;
};

/** Guarda lo que ha salido de conectar. Devuelve los nombres de las que han cambiado, menos `salvo`. */
async function guarda(q, p, fs, r, salvo) {
  const nombres = [];
  for (const f of fs) {
    if (!r.cambios[f.id]) continue;
    const estado = conDatos(f, r.cambios[f.id]);
    if (!estado || JSON.stringify(estado).length > LIMITES.estado) {
      r.visto[f.id] = p.visto[f.id]; // no le cabe: se queda como estaba
      continue;
    }
    await escribe(q, f, estado);
    if (f.id !== salvo) nombres.push(f.nombre);
  }
  await q('update planes set comun = $2, visto = $3, usado = clock_timestamp() where id = $1', [p.id, JSON.stringify(r.comun), JSON.stringify(r.visto)]);
  p.comun = r.comun;
  p.visto = r.visto;
  return nombres;
}

/**
 * Se va a guardar `estado` en una herramienta: si es de un plan, lleva a las demás lo que haya cambiado de lo común.
 * `sabe`: hasta qué `conecta` ha visto quien manda ese estado; null si lo acaba de leer.
 * → null si no es de ningún plan · { estado (el que hay que guardar), conecta, conectado: [nombres], quedan, plan }
 */
export async function reparte(q, id, estado, sabe = null) {
  const [yo] = await q('select plan from inventos where id = $1', [id]);
  if (!yo?.plan) return null;
  const [p] = await q('select * from planes where id = $1 for update', [yo.plan]);
  const fs = await susHerramientas(q, p.id);
  const f = fs.find((x) => x.id === id);
  const claves = clavesDe(p.tipo, p.comun);
  const viejo = sabe !== null && sabe < f.conecta;
  if (viejo) {
    const { invento } = compila(f.spec);
    estado = estadoValido(invento, { ...estado, datos: alDia(enlacesEn(p.tipo, f.origen, claves), f.estado.datos, estado.datos, f.spec) });
  }
  f.estado = estado;
  const r = conecta({ comun: p.comun, visto: p.visto, piezas: fs.map(piezaDe(p, claves)), claves });
  const conectado = await guarda(q, p, fs, r, id);
  return { estado: f.estado, conecta: f.conecta, conectado, quedan: r.quedan, plan: p.id, ...(viejo && { fuera: true }) };
}

/** Cambia lo común de un plan directamente. `orden`, como en conecta. → { conectado: [nombres], quedan, tocadas } */
export async function ordena(q, p, orden) {
  const claves = clavesDe(p.tipo, { ...p.comun, ...orden.pon });
  const fs = await susHerramientas(q, p.id);
  const r = conecta({ comun: p.comun, visto: p.visto, piezas: fs.map(piezaDe(p, claves)), claves, orden });
  const conectado = await guarda(q, p, fs, r);
  const nombre = new Map(fs.map((f) => [f.id, f.nombre]));
  return { conectado, quedan: r.quedan.map((x) => ({ ...x, donde: nombre.get(x.id) })), tocadas: r.tocadas };
}

/** Mete en el plan una herramienta que ya está guardada. `puestos`: los datos suyos que ha dicho la persona. */
export async function mete(q, planId, id, puestos) {
  const [p] = await q('select * from planes where id = $1 for update', [planId]);
  const fs = await susHerramientas(q, planId);
  const claves = clavesDe(p.tipo, p.comun);
  await q('update inventos set plan = $2, en_plan = (select coalesce(max(en_plan), 0) + 1 from inventos where plan = $2) where id = $1', [id, planId]);
  const todas = await susHerramientas(q, planId);
  const nueva = todas.find((x) => x.id === id);
  const r = estrenaEn({ comun: p.comun, visto: p.visto, piezas: fs.map(piezaDe(p, claves)), claves }, piezaDe(p, claves)(nueva), puestos);
  await guarda(q, p, todas, r, id);
}
