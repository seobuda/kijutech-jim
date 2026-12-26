// Herramientas compartidas en directo (docs/inventos/juntos.md): dos o más personas con la misma herramienta.
//
// Lo de todos vive en la tabla `juntos`. Cada persona conserva su fila en `inventos` (su nombre, si la tiene guardada)
// con la última copia que ha visto: si deja de estar en el grupo, se queda con ella. Quién puede ver o tocar qué lo
// decide PostgreSQL (server/db.js, paso 5), no este archivo: cada vez que se manda algo en directo se vuelve a leer
// como esa persona, así que quien ya no está deja de recibir al momento.
//
// De los demás solo se enseña el nombre con el que se unieron. Ni su usuario, ni su id, ni si están conectados.
import crypto from 'node:crypto';
import { compila, estadoValido, tic } from '../shared/inventos/motor.js';
import { suerte } from '../shared/inventos/mezcla.js';
import { getSession } from './auth.js';
import { conPersona as conBase } from './db.js';
import { dePlan, haceSitio, limpio, MAX, tranca, YO, ZONA } from './inventos-base.js';

const DIAS = 7; // lo que vale un enlace
const MAX_ENLACES = 10; // que valgan a la vez
const MAX_GENTE = 20;
const LATIDO_MS = Number(process.env.JUNTOS_LATIDO_MS) || 20_000; // Cloudflare corta a los 100 s sin nada
const MAX_ABIERTAS = 8; // conexiones en directo por persona
const huella = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');
const esId = (v) => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(String(v));
const suNombre = (persona) => limpio(persona.nombre).slice(0, 40) || 'Alguien';

// ---------------------------------------------------------------------------------------------
// Leer y escribir
// ---------------------------------------------------------------------------------------------
/** Como conPersona de db.js; al terminar, avisa a quien tenga abiertas las compartidas que se han tocado. */
export async function conPersona(personaId, fn) {
  const tocados = new Set();
  const r = await conBase(personaId, (q) => {
    q.tocados = tocados;
    return fn(q);
  });
  tocados.forEach(avisa);
  return r;
}

const activos = (gente) => gente.filter((x) => !x.sale);
/** Los nombres de los demás. */
export const otros = (f) => (f.junto ? activos(f.gente).filter((x) => x.id !== f.miembro).map((x) => x.nombre) : []);
const mia = (f) => f.gente.find((x) => x.id === f.miembro);

/**
 * Una herramienta de la persona, bloqueada hasta el final de la transacción. Si es compartida, con lo que hay ahora en
 * común. Si ya no está en el grupo (o se ha dejado de compartir), se queda con su copia y lleva `suelta`.
 */
export async function trae(q, id, ahora = 0) {
  await tranca(q, id);
  const [f] = await q('select id, nombre, icono, resumen, spec, estado, fijado, origen, notado, plan, conecta, junto, junto_version, envios from inventos where id = $1 for update', [id]);
  if (!f?.junto) return f;
  const [j] = await q('select j.*, g.miembro from juntos j join juntos_gente g on g.junto_id = j.id where j.id = $1 for update of j', [f.junto]);
  if (!j?.gente.some((x) => x.id === j.miembro)) {
    await q('delete from juntos_gente where junto_id = $1', [f.junto]);
    await q('update inventos set junto = null where id = $1', [f.id]);
    return { ...f, junto: null, suelta: 'fuera' };
  }
  const nombrada = (s) => (s && typeof s === 'object' ? { ...s, nombre: f.nombre } : s); // cada una la llama como quiere
  const a = { ...f, copia: f.estado, icono: j.icono, resumen: j.resumen, spec: nombrada(j.spec), estado: j.estado, version: j.version, forma: j.forma, comun: j.nombre, gente: j.gente, miembro: j.miembro, llaves: j.llaves };
  if (j.cerrado) {
    await marcha(q, a);
    return { ...a, junto: null, suelta: 'cerrada' };
  }
  await alDia(q, a, ahora);
  if (f.junto_version !== a.version) await copia(q, a);
  return a;
}
const copia = (q, a) => q('update inventos set icono = $2, resumen = $3, spec = $4, estado = $5, junto_version = $6 where id = $1', [a.id, a.icono, a.resumen, JSON.stringify(a.spec), JSON.stringify(a.estado), a.version]);

/** Las cuentas atrás que ya se han acabado: lo que pasa al acabar se hace aquí, una vez, y no en cada móvil. */
async function alDia(q, a, ahora) {
  if (!Object.values(a.estado?.cronos ?? {}).some((c) => c?.desde && c.total !== null)) return;
  const c = compila(a.spec);
  if (!c.ok) return;
  const e = estadoValido(c.invento, a.estado);
  const ya = Date.now();
  // al móvil que manda se le puede haber acabado un pelín antes
  const r = tic(c.invento, e, { ahora: Math.min(Math.max(ya, Number(ahora) || 0), ya + 5000), zona: ZONA, azar: suerte(e) });
  if (!r.cambiado) return;
  a.estado = r.estado;
  await escribe(q, a);
}

/** Guarda lo común tal como está en `a`. `forma`: también ha cambiado cómo es. */
export async function escribe(q, a, forma = false) {
  const [j] = await q(
    `update juntos set estado = $2, icono = $3, resumen = $4, spec = $5, version = version + 1, forma = forma + $6, cambiado = now() where id = $1 returning version, forma`,
    // cómo la llama cada persona es suyo: a lo común va el nombre con el que se compartió
    [a.junto, JSON.stringify(a.estado), a.icono, a.resumen, JSON.stringify({ ...a.spec, nombre: a.comun }), forma ? 1 : 0],
  );
  Object.assign(a, j);
  q.tocados.add(a.junto);
}

/** Se va del grupo y se queda con lo que hay ahora. Los demás siguen; si no queda nadie, lo común se borra. */
export async function marcha(q, a) {
  const quedan = activos(a.gente).filter((x) => x.id !== a.miembro);
  await copia(q, a);
  await q('update inventos set junto = null where id = $1', [a.id]);
  if (!quedan.length) return void (await q('delete from juntos where id = $1', [a.junto]));
  if (!quedan.some((x) => x.creo)) {
    // se va quien la compartió: sus enlaces, con él; quien hereda manda los suyos
    quedan[0].creo = true;
    await q("update juntos set llaves = '{}' where id = $1", [a.junto]);
  }
  // el número se queda, sin nombre, hasta el próximo cambio: con él se tiene permiso para escribir esto mismo
  await q('update juntos set gente = $2, version = version + 1 where id = $1', [a.junto, JSON.stringify([...quedan, { id: a.miembro, sale: true }])]);
  await q('delete from juntos_gente where junto_id = $1', [a.junto]);
  q.tocados.add(a.junto);
}

/** Deja de compartirla: quien la compartió, para todos (cada uno se queda la suya); los demás, se salen. */
export async function deja(q, a) {
  const todos = !!mia(a)?.creo;
  if (todos) await q("update juntos set cerrado = true, llaves = '{}', version = version + 1 where id = $1", [a.junto]);
  await marcha(q, a);
  a.junto = null;
  a.suelta = 'yo';
  return todos;
}

/** Al borrar una cuenta: sale de todas, y los demás no notan más que su ausencia. */
export async function alBorrarCuenta(personaId) {
  try {
    await conPersona(personaId, async (q) => {
      for (const { id } of await q('select id from inventos where junto is not null order by id')) {
        const a = await trae(q, id);
        if (a.junto) await marcha(q, a);
      }
    });
  } catch (err) {
    console.error('[juntos] al borrar una cuenta:', err.message);
  }
  for (const c of [...todasLasConexiones()]) if (c.persona.id === personaId) c.fin();
}

const vigentes = (llaves) => Object.entries(llaves ?? {}).filter(([, t]) => t > Date.now() / 1000);
/** Lo que sabe el móvil de una compartida, además de cómo es y lo que tiene. */
export function comun(a, pedidos = []) {
  return {
    version: a.version,
    forma: a.forma,
    gente: activos(a.gente).map((x) => ({ id: x.id, nombre: x.nombre, ...(x.id === a.miembro && { yo: true }), ...(x.creo && { creo: true }) })),
    envios: [...new Set([...a.envios.slice(-60), ...pedidos.filter((x) => a.envios.includes(x))])],
    enlaces: vigentes(a.llaves).length,
  };
}
/** Lo que se añade a lo que va al móvil. */
export const deJunto = (a, pedidos) => (a.junto ? { junto: comun(a, pedidos) } : a.suelta ? { suelta: a.suelta, envios: a.envios } : {});

// ---------------------------------------------------------------------------------------------
// Rutas. `:id` es siempre el de la herramienta de esa persona: el del grupo no sale del servidor
// ---------------------------------------------------------------------------------------------
const noEsta = (res) => res.status(404).json({ error: 'Esa herramienta ya no está' });
const noVale = (res) => res.status(404).json({ error: 'Este enlace ya no vale. Pide otro.' });
const paraMovil = (a) => ({ id: a.id, nombre: a.nombre, icono: a.icono, spec: a.spec, estado: a.estado, fijado: a.fijado, ...dePlan(a), ...deJunto(a) });
/** Hace `fn(q, a)` con una herramienta suya. Si no la tiene, contesta que no está. */
async function conLaSuya(req, res, fn) {
  const r = esId(req.params.id) ? await conPersona(req.persona.id, async (q) => {
    const a = await trae(q, req.params.id);
    return a && { a, mas: await fn(q, a) };
  }) : null;
  if (!r) return noEsta(res);
  if (r.mas?.error) return res.status(r.mas.codigo ?? 409).json({ error: r.mas.error });
  res.setHeader('Cache-Control', 'no-store');
  res.json({ ...paraMovil(r.a), ...r.mas });
}

/** POST /api/juntos/:id/compartir → { llave, caduca, …la herramienta }: un enlace nuevo; la primera vez, la pone en común. */
export const compartir = (req, res) => conLaSuya(req, res, async (q, a) => {
  if (!compila(a.spec).ok) return { error: 'Esa herramienta se ha estropeado y no se puede compartir', codigo: 422 };
  const llave = crypto.randomBytes(24).toString('base64url');
  const caduca = Math.floor(Date.now() / 1000) + DIAS * 86_400;
  if (a.junto) {
    a.llaves = Object.fromEntries([...vigentes(a.llaves).sort((x, y) => x[1] - y[1]).slice(1 - MAX_ENLACES), [huella(llave), caduca]]);
    await q('update juntos set llaves = $2 where id = $1', [a.junto, JSON.stringify(a.llaves)]);
  } else {
    Object.assign(a, { comun: a.nombre, junto: crypto.randomUUID(), miembro: crypto.randomUUID(), version: 1, forma: 1, llaves: { [huella(llave)]: caduca }, suelta: undefined });
    a.gente = [{ id: a.miembro, nombre: suNombre(req.persona), creo: true }];
    await q("select set_config('app.llave', $1, true)", [huella(llave)]);
    await q('insert into juntos (id, nombre, icono, resumen, spec, estado, gente, llaves) values ($1, $2, $3, $4, $5, $6, $7, $8)', [a.junto, a.nombre, a.icono, a.resumen, JSON.stringify(a.spec), JSON.stringify(a.estado), JSON.stringify(a.gente), JSON.stringify(a.llaves)]);
    await q(`insert into juntos_gente (persona_id, junto_id, miembro) values (${YO}, $1, $2)`, [a.junto, a.miembro]);
    await q('update inventos set junto = $2, junto_version = 1 where id = $1', [a.id, a.junto]);
  }
  return { llave, caduca };
});

/** Los enlaces que se han mandado dejan de valer. Quien ya está dentro, sigue. */
export const anular = (req, res) => conLaSuya(req, res, async (q, a) => {
  if (!a.junto) return;
  a.llaves = {};
  await q("update juntos set llaves = '{}' where id = $1", [a.junto]);
});

/** Quien la compartió quita a alguien. Con él se van los enlaces: si no, volvería a entrar con el suyo. */
export const quitar = (req, res) => conLaSuya(req, res, async (q, a) => {
  if (!a.junto) return;
  const quien = String(req.body?.quien ?? '');
  if (!mia(a).creo) return { error: 'Solo puede quitar a alguien quien la compartió', codigo: 403 };
  if (quien === a.miembro || !activos(a.gente).some((x) => x.id === quien)) return { error: 'Esa persona ya no está', codigo: 404 };
  a.gente = activos(a.gente).filter((x) => x.id !== quien);
  a.llaves = {};
  const [j] = await q("update juntos set gente = $2, llaves = '{}', version = version + 1 where id = $1 returning version", [a.junto, JSON.stringify(a.gente)]);
  a.version = j.version;
  q.tocados.add(a.junto);
});

export const dejar = (req, res) => conLaSuya(req, res, async (q, a) => void (a.junto && (await deja(q, a))));

/** La que abre un enlace, o nada: da igual si no existe, si ha caducado o si lo han anulado. */
async function conLlave(q, llave, bloquea = '') {
  if (typeof llave !== 'string' || !/^[\w-]{20,64}$/.test(llave)) return null;
  await q("select set_config('app.llave', $1, true)", [huella(llave)]);
  const [j] = await q(`select * from juntos where (llaves ->> $1)::bigint > extract(epoch from now()) and not cerrado ${bloquea}`, [huella(llave)]);
  return j ?? null;
}
const laTengo = async (q, j) => {
  const [g] = await q('select g.miembro, i.id from juntos_gente g join inventos i on i.junto = g.junto_id where g.junto_id = $1', [j.id]);
  return g && activos(j.gente).some((x) => x.id === g.miembro) ? g.id : '';
};

/** POST /api/juntos/mirar { llave }: qué es y de quién, antes de unirse (al unirse, los demás verán su nombre). */
export async function mirar(req, res) {
  const j = await conPersona(req.persona.id, async (q) => {
    const x = await conLlave(q, req.body?.llave);
    return x && { ...x, mia: await laTengo(q, x) };
  });
  if (!j) return noVale(res);
  res.setHeader('Cache-Control', 'no-store');
  res.json({ nombre: j.nombre, icono: j.icono, con: activos(j.gente).map((x) => x.nombre), ...(j.mia && { id: j.mia }) });
}
/** POST /api/juntos/unirse { llave } → la herramienta, ya suya. */
export async function unirse(req, res) {
  const r = await conPersona(req.persona.id, async (q) => {
    const j = await conLlave(q, req.body?.llave, 'for update');
    if (!j) return null;
    const ya = await laTengo(q, j);
    if (ya) return { a: await trae(q, ya) };
    if (activos(j.gente).length >= MAX_GENTE) return { error: 'Ya hay demasiada gente en esta herramienta' };
    if ((await q('select count(*)::int as n from inventos where (fijado or junto is not null) and plan is null'))[0].n >= MAX) return { error: `Tienes ${MAX} herramientas guardadas y no caben más: borra alguna` };
    // si estuvo antes y la quitaron, aquella se queda como su copia
    await q('update inventos set junto = null where junto = $1', [j.id]);
    await q('delete from juntos_gente where junto_id = $1', [j.id]);
    const miembro = crypto.randomUUID();
    await q(`insert into juntos_gente (persona_id, junto_id, miembro) values (${YO}, $1, $2)`, [j.id, miembro]);
    await q('update juntos set gente = $2, version = version + 1 where id = $1', [j.id, JSON.stringify([...activos(j.gente), { id: miembro, nombre: suNombre(req.persona) }])]);
    const [{ id }] = await q(`insert into inventos (persona_id, nombre, icono, resumen, spec, estado, junto) values (${YO}, $1, $2, $3, $4, $5, $6) returning id`, [j.nombre, j.icono, j.resumen, JSON.stringify(j.spec), JSON.stringify(j.estado), j.id]);
    await haceSitio(q, id);
    q.tocados.add(j.id);
    return { a: await trae(q, id) };
  });
  if (!r) return noVale(res);
  if (r.error) return res.status(409).json({ error: r.error });
  res.setHeader('Cache-Control', 'no-store');
  res.json(paraMovil(r.a));
}

/** Por sesión, que es cada móvil: lo último que ha mandado o recibido de las que quizá no sepa que se comparten. */
export const loQueSabe = (sesion) => (sesion.data.sabe ??= {});

// ---------------------------------------------------------------------------------------------
// En directo
// ---------------------------------------------------------------------------------------------
const abiertas = new Map(); // junto -> conexiones
function* todasLasConexiones() {
  for (const cs of abiertas.values()) yield* cs;
}
function avisa(junto) {
  for (const c of abiertas.get(junto) ?? []) void c.manda();
}
/** Al apagar el servidor: el móvil vuelve a conectar solo. */
export const cierraJuntos = () => [...todasLasConexiones()].forEach((c) => c.fin());

/** GET /api/juntos/:id/vivo: lo que hay al conectar y cada vez que cambie algo. */
export async function vivo(req, res) {
  const { persona } = req;
  const { id } = req.params;
  const lee = () => conPersona(persona.id, (q) => trae(q, id));
  const a = esId(id) ? await lee() : null;
  if (!a?.junto) return noEsta(res);
  const { junto } = a;
  delete loQueSabe(req.sesion)[id]; // este sí lo sabe
  let forma = 0;
  let [cerrada, ocupada, otra] = [false, false, false];
  const escribeYa = (o) => !cerrada && res.write(`data: ${JSON.stringify(o)}\n\n`);
  // le han quitado el acceso, ha salido o ha borrado la cuenta: ni un dato más
  const sigue = () => !cerrada && getSession(req)?.persona.id === persona.id;
  const c = {
    persona,
    fin() {
      if (cerrada) return;
      cerrada = true;
      clearInterval(late);
      abiertas.get(junto)?.delete(c);
      if (!abiertas.get(junto)?.size) abiertas.delete(junto);
      res.end();
    },
    /** Se lee como esa persona cada vez: si ya no puede verla, la base no la da. */
    async manda() {
      if (ocupada) return void (otra = true);
      ocupada = true;
      try {
        do {
          otra = false;
          if (!sigue()) return c.fin();
          const x = await lee();
          if (!sigue()) return c.fin();
          if (res.writableLength > 1_000_000) return c.fin(); // no está leyendo: ya volverá
          if (!x) escribeYa({ borrada: true });
          else escribeYa({ estado: x.estado, icono: x.icono, ...(x.forma !== forma && { spec: x.spec }), ...dePlan(x), ...deJunto(x) });
          if (!x?.junto) return c.fin();
          forma = x.forma;
        } while (otra);
      } catch (err) {
        console.error('[juntos] en directo:', err.message);
        c.fin();
      } finally {
        ocupada = false;
      }
    },
  };
  const late = setInterval(() => (sigue() ? escribeYa({ late: 1 }) : c.fin()), LATIDO_MS);
  late.unref?.();
  res.on('close', c.fin);
  const suyas = [...todasLasConexiones()].filter((x) => x.persona.id === persona.id);
  if (suyas.length >= MAX_ABIERTAS) suyas[0].fin();
  if (!abiertas.has(junto)) abiertas.set(junto, new Set());
  abiertas.get(junto).add(c);
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  await c.manda();
}
