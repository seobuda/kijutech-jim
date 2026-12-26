// Base de datos (PostgreSQL): lo que tiene que sobrevivir a un reinicio.
//
// Es obligatoria: sin ella no hay cuentas ni recuerdos.
//
// Dos formas de entrar:
// - El usuario de DATABASE_URL (superusuario) solo pone el esquema al día al arrancar y hace las copias.
// - Todo lo demás va con el rol `ente_app`, sin privilegios: no puede cambiar tablas y, en las personales,
//   PostgreSQL solo le deja ver las filas de la persona puesta en `app.persona` (ver conPersona). Un olvido
//   en una consulta no enseña lo de otro: no devuelve nada.
import pg from 'pg';

const URL_BD = process.env.DATABASE_URL || '';
export const hayBD = !!URL_BD;
let pool = null;

// Las dos maneras de poder ver una herramienta compartida (paso 5): estar en el grupo o traer la llave de un enlace que vale
const DENTRO = `exists (select 1 from juntos_gente g where g.junto_id = juntos.id and g.persona_id = nullif(current_setting('app.persona', true), '')::uuid
     and juntos.gente @> jsonb_build_array(jsonb_build_object('id', g.miembro)))`;
const LLAVE = (t) => `coalesce((${t}.llaves ->> nullif(current_setting('app.llave', true), ''))::bigint > extract(epoch from now()), false)`;

// Cada cambio de esquema es un paso nuevo al final. Los ya publicados no se tocan nunca.
const PASOS = [
  `create table estado (clave text primary key, valor jsonb not null, cambiado timestamptz not null default now());
   create table sesiones (id text primary key, creada timestamptz not null, datos jsonb not null default '{}');
   create table sucesos (
     id bigint generated always as identity primary key,
     t timestamptz not null default now(),
     tipo text not null,
     persona text,
     datos jsonb not null
   );
   create index sucesos_t on sucesos (t);
   create index sucesos_persona on sucesos (persona) where persona is not null;`,

  // 2: cuentas y memoria por persona (docs/investigacion/14-memoria-por-persona.md)
  `create extension if not exists vector;
   create table personas (
     id uuid primary key default gen_random_uuid(),
     nombre text not null,
     usuario text not null unique,
     clave text not null,
     rol text not null default 'persona' check (rol in ('dueno', 'persona')),
     activa boolean not null default true,
     ajustes jsonb not null default '{}',
     uso jsonb,
     creada timestamptz not null default now(),
     vista timestamptz
   );
   create unique index un_solo_dueno on personas (rol) where rol = 'dueno';
   create table invitaciones (
     codigo_hash text primary key,
     nombre text not null,
     persona_id uuid references personas on delete cascade,
     caduca timestamptz not null
   );
   delete from sesiones;
   alter table sesiones add persona_id uuid not null references personas on delete cascade;
   alter table sucesos add persona_id uuid references personas on delete cascade;
   create index sucesos_persona_id on sucesos (persona_id) where persona_id is not null;

   create table retratos (
     persona_id uuid primary key references personas on delete cascade,
     texto text not null default '',
     version int not null default 0,
     resumida int not null default 0
   );
   create table conversaciones (
     persona_id uuid not null references personas on delete cascade,
     id uuid not null default gen_random_uuid(),
     empezada timestamptz not null default now(),
     ultima timestamptz not null default now(),
     resumen text not null default '',
     procesada_hasta bigint not null default 0,
     primary key (persona_id, id)
   );
   create index conversaciones_ultima on conversaciones (persona_id, ultima);
   create table mensajes (
     persona_id uuid not null,
     id bigint generated always as identity,
     conversacion_id uuid not null,
     t timestamptz not null default now(),
     de text not null check (de in ('persona', 'ente')),
     texto text not null,
     busca tsvector generated always as (to_tsvector('spanish'::regconfig, texto)) stored,
     primary key (persona_id, id),
     foreign key (persona_id, conversacion_id) references conversaciones on delete cascade
   );
   create index mensajes_conversacion on mensajes (persona_id, conversacion_id, id);
   create table temas (
     persona_id uuid not null references personas on delete cascade,
     id uuid not null default gen_random_uuid(),
     nombre text not null,
     linea text not null default '',
     resumen text not null default '',
     version int not null default 1,
     resumida int not null default 0,
     usado timestamptz not null default now(),
     primary key (persona_id, id)
   );
   create unique index temas_nombre on temas (persona_id, lower(nombre));
   create table recuerdos (
     persona_id uuid not null references personas on delete cascade,
     id uuid not null default gen_random_uuid(),
     texto text not null,
     tipo text not null default 'dato',
     importancia smallint not null default 2 check (importancia between 1 and 3),
     desde timestamptz not null default now(),
     hasta timestamptz,
     sustituido_por uuid,
     mensaje_id bigint,
     usado timestamptz,
     veces int not null default 0,
     busca tsvector generated always as (to_tsvector('spanish'::regconfig, texto)) stored,
     vector vector(1536),
     primary key (persona_id, id),
     foreign key (persona_id, sustituido_por) references recuerdos on delete set null (sustituido_por),
     foreign key (persona_id, mensaje_id) references mensajes on delete set null (mensaje_id)
   );
   create index recuerdos_mensaje on recuerdos (persona_id, mensaje_id);
   create table recuerdo_tema (
     persona_id uuid not null,
     recuerdo_id uuid not null,
     tema_id uuid not null,
     primary key (persona_id, recuerdo_id, tema_id),
     foreign key (persona_id, recuerdo_id) references recuerdos on delete cascade,
     foreign key (persona_id, tema_id) references temas on delete cascade
   );
   create index recuerdo_tema_tema on recuerdo_tema (persona_id, tema_id);
   create table cosas (
     persona_id uuid not null references personas on delete cascade,
     tipo text not null,
     datos jsonb not null,
     cambiado timestamptz not null default now(),
     primary key (persona_id, tipo)
   );
   ${['retratos', 'conversaciones', 'mensajes', 'temas', 'recuerdos', 'recuerdo_tema', 'cosas']
     .map((t) => `alter table ${t} enable row level security; alter table ${t} force row level security;
   create policy solo_lo_suyo on ${t} using (persona_id = nullif(current_setting('app.persona', true), '')::uuid);`)
     .join('\n   ')}`,

  // 3: los inventos, las herramientas que el ente monta a cada persona (docs/inventos/contrato.md).
  // `json` y no `jsonb`: el orden de los campos importa (al enseñar una fila se coge el primero) y jsonb lo cambia
  `create table inventos (
     persona_id uuid not null references personas on delete cascade,
     id uuid not null default gen_random_uuid(),
     nombre text not null,
     icono text not null default '',
     resumen text not null default '',
     spec json not null,
     estado json not null,
     fijado boolean not null default false,
     version int not null default 1,
     creado timestamptz not null default now(),
     usado timestamptz not null default clock_timestamp(),
     primary key (persona_id, id)
   );
   create index inventos_usado on inventos (persona_id, usado);
   alter table inventos enable row level security;
   alter table inventos force row level security;
   create policy solo_lo_suyo on inventos using (persona_id = nullif(current_setting('app.persona', true), '')::uuid);`,
  // 4: de dónde sale cada invento, y qué se aprende de ellos. `contadores` es de todos y no lleva nada de nadie: solo
  // cuántas veces se ha sacado, usado o dejado cada herramienta del almacén, y en qué tropieza el taller.
  `alter table inventos add column origen text not null default '';
   alter table inventos add column pedido text not null default '';
   alter table inventos add column notado int not null default 0;
   create table contadores (clave text primary key, n int not null default 0);`,

  // 5: herramientas compartidas (docs/inventos/juntos.md). Lo de todos vive en `juntos`; cada persona conserva su fila en
  // `inventos`, con la última copia que ha visto, y en `juntos_gente` solo ve la suya: ahí está qué número tiene en el grupo.
  // Se está en un grupo si se tiene ese papel y el número sigue en `gente` (quitar a alguien es quitar su número).
  // `llaves`: la huella de cada enlace y cuándo caduca (segundos). Quien trae una que vale (`app.llave`) puede mirar y unirse.
  `create table juntos (
     id uuid primary key,
     nombre text not null,
     icono text not null default '',
     resumen text not null default '',
     spec json not null,
     estado json not null,
     version int not null default 1,
     forma int not null default 1,
     gente jsonb not null default '[]',
     llaves jsonb not null default '{}',
     cerrado boolean not null default false,
     creado timestamptz not null default now(),
     cambiado timestamptz not null default now()
   );
   create table juntos_gente (
     persona_id uuid not null references personas on delete cascade,
     junto_id uuid not null references juntos on delete cascade,
     miembro uuid not null default gen_random_uuid(),
     primary key (persona_id, junto_id)
   );
   create index juntos_gente_junto on juntos_gente (junto_id);
   alter table inventos add column junto uuid;
   alter table inventos add column junto_version int not null default 0;
   alter table inventos add column envios jsonb not null default '[]';
   alter table juntos enable row level security;
   alter table juntos force row level security;
   alter table juntos_gente enable row level security;
   alter table juntos_gente force row level security;
   create policy ver_lo_mio on juntos_gente for select using (persona_id = nullif(current_setting('app.persona', true), '')::uuid);
   create policy salir on juntos_gente for delete using (persona_id = nullif(current_setting('app.persona', true), '')::uuid);
   create policy entrar_con_llave on juntos_gente for insert with check (
     persona_id = nullif(current_setting('app.persona', true), '')::uuid
     and exists (select 1 from juntos j where j.id = junto_id and ${LLAVE('j')}));
   create policy ver on juntos for select using (${DENTRO} or ${LLAVE('juntos')});
   create policy cambiar on juntos for update using (${DENTRO} or ${LLAVE('juntos')});
   create policy quitar on juntos for delete using (${DENTRO});
   create policy crear on juntos for insert with check (nullif(current_setting('app.persona', true), '') is not null and ${LLAVE('juntos')});`,

  // 6: los planes. Cada uno junta varias herramientas de `inventos`
  // y guarda lo que tienen en común (`comun`) y lo último que se vio en cada una (`visto`; ver server/planes/conecta.js).
  // `conecta` cuenta las veces que se ha escrito en una herramienta desde otra: así se sabe si el móvil trae algo viejo.
  `create table planes (
     persona_id uuid not null references personas on delete cascade,
     id uuid not null default gen_random_uuid(),
     tipo text not null default '',
     nombre text not null,
     icono text not null default '',
     comun json not null default '{}',
     visto json not null default '{}',
     creado timestamptz not null default now(),
     usado timestamptz not null default clock_timestamp(),
     primary key (persona_id, id)
   );
   alter table planes enable row level security;
   alter table planes force row level security;
   create policy solo_lo_suyo on planes using (persona_id = nullif(current_setting('app.persona', true), '')::uuid);
   alter table inventos add column plan uuid;
   alter table inventos add column en_plan int not null default 0;
   alter table inventos add column conecta int not null default 0;
   alter table inventos add foreign key (persona_id, plan) references planes on delete set null (plan);
   create index inventos_plan on inventos (persona_id, plan) where plan is not null;`,
];

// El rol es de todo el servidor de PostgreSQL y no va en las copias: se asegura en cada arranque.
// (Dos bases a la vez pueden crearlo a la vez: la segunda se encuentra con que ya está.)
const ROL = `do $$ begin
   if not exists (select 1 from pg_roles where rolname = 'ente_app') then
     create role ente_app nologin nosuperuser nobypassrls nocreatedb nocreaterole;
   end if;
 exception when duplicate_object or unique_violation then null;
 end $$`;
const PERMISOS = `grant usage on schema public to ente_app;
 grant select, insert, update, delete on all tables in schema public to ente_app;
 revoke all on esquema from ente_app;`;

export async function consulta(sql, valores) {
  return (await pool.query(sql, valores)).rows;
}

/** Hace `fn(q)` en una transacción: o todo o nada. `q(sql, valores)` devuelve filas. */
export async function transaccion(fn) {
  const c = await pool.connect();
  let roto;
  try {
    await c.query('begin');
    const r = await fn(async (sql, valores) => (await c.query(sql, valores)).rows);
    await c.query('commit');
    return r;
  } catch (err) {
    await c.query('rollback').catch((e) => (roto = e));
    throw err;
  } finally {
    c.release(roto);
  }
}

/** Lo mismo, viendo solo lo de esa persona. Es la única puerta a las tablas personales. */
export async function conPersona(personaId, fn) {
  if (!personaId) throw new Error('Falta la persona');
  return transaccion(async (q) => {
    await q("select set_config('app.persona', $1, true)", [personaId]);
    return fn(q);
  });
}

/** Conecta (espera a que la base arranque) y pone el esquema al día. */
export async function abreBD({ esperaMs = 60_000 } = {}) {
  if (!hayBD || pool) return hayBD;
  const limite = Date.now() + esperaMs;
  let c;
  while (!c) {
    const intento = new pg.Client({ connectionString: URL_BD, connectionTimeoutMillis: 5000 });
    intento.on('error', () => undefined);
    try {
      await intento.connect();
      c = intento;
    } catch (err) {
      if (Date.now() > limite) throw new Error(`No se puede abrir la base de datos: ${err.message || err.code}`);
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  try {
    await c.query('begin');
    await c.query('select pg_advisory_xact_lock(7421)'); // dos servidores a la vez: uno espera al otro
    await c.query('create table if not exists esquema (paso int primary key, puesto timestamptz not null default now())');
    const hechos = (await c.query('select coalesce(max(paso), 0) as n from esquema')).rows[0].n;
    if (hechos > PASOS.length) throw new Error(`La base de datos es de una versión más nueva (paso ${hechos}; este servidor llega al ${PASOS.length})`);
    for (let i = hechos; i < PASOS.length; i++) {
      await c.query(PASOS[i]);
      await c.query('insert into esquema (paso) values ($1)', [i + 1]);
    }
    await c.query(ROL);
    await c.query(PERMISOS);
    await c.query('commit');
  } catch (err) {
    await c.query('rollback').catch(() => undefined);
    throw err;
  } finally {
    await c.end().catch(() => undefined);
  }
  // el rol va en la propia conexión: ni siquiera `reset role` lo quita
  pool = new pg.Pool({ connectionString: URL_BD, max: 10, connectionTimeoutMillis: 5000, options: '-c TimeZone=UTC -c role=ente_app' });
  // una conexión parada que se corta no puede tirar el servidor
  pool.on('error', (err) => console.error('[bd] conexión perdida:', err.message));
  return true;
}

export async function bdResponde() {
  if (!hayBD) return null;
  try {
    await consulta('select 1');
    return true;
  } catch {
    return false;
  }
}

// --- Estado: un valor por clave ---
export async function leeEstado(clave) {
  return pool ? (await consulta('select valor from estado where clave = $1', [clave]))[0]?.valor : undefined;
}

// Lo que cambia mucho se guarda agrupado: la última versión, como mucho cada `ms`.
const pendientes = new Map(); // clave -> { fn, timer }
const enCurso = new Set();
function lanza(clave) {
  const p = pendientes.get(clave);
  if (!p) return;
  clearTimeout(p.timer);
  pendientes.delete(clave);
  const tarea = p.fn().catch((err) => console.error(`[bd] no se pudo guardar ${clave.split(':')[0]}:`, err.message));
  enCurso.add(tarea);
  void tarea.finally(() => enCurso.delete(tarea));
}
export function guardaPronto(clave, fn, ms = 500) {
  if (!pool) return;
  const p = pendientes.get(clave);
  if (p) p.fn = fn;
  else pendientes.set(clave, { fn, timer: setTimeout(() => lanza(clave), ms) });
}
/** `valor` es una función: se lee al guardar, no al pedirlo. */
export function guardaEstado(clave, valor, ms) {
  guardaPronto(`estado:${clave}`, () =>
    consulta('insert into estado (clave, valor) values ($1, $2) on conflict (clave) do update set valor = excluded.valor, cambiado = now()', [clave, JSON.stringify(valor())]), ms);
}
export function olvidaPendiente(clave) {
  clearTimeout(pendientes.get(clave)?.timer);
  pendientes.delete(clave);
}

/** Al apagar: guarda lo que quede y cierra. */
export async function cierraBD() {
  for (const clave of [...pendientes.keys()]) lanza(clave);
  await Promise.all(enCurso);
  await pool?.end();
  pool = null;
}
