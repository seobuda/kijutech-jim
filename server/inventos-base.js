// Lo que comparten inventos.js, juntos.js y los planes.
export const MAX = 60; // herramientas por persona: al pasarse se van las no fijadas ni compartidas que hace más que no se usan
export const ZONA = process.env.SEARCH_TIMEZONE || 'Europe/Madrid';
export const YO = "current_setting('app.persona')::uuid";
// los corchetes son de los avisos de la app: lo que escriba alguien dentro de una herramienta no puede imitarlos
export const limpio = (t) => String(t).replace(/\[/g, '‹').replace(/\]/g, '›').replace(/\s+/g, ' ').trim();
/** Espera su turno en el plan de esa herramienta, si tiene. Siempre antes de bloquear la herramienta: así nadie se atasca. */
export const tranca = (q, id) => q('select 1 from planes where id = (select plan from inventos where id = $1) for update', [id]);
/** Acaba de llegar una (`id`): si pasan de MAX, se van las sueltas que hace más que no se usan. Las de los planes van aparte: ni cuentan ni se van. */
export const haceSitio = (q, id) => q('delete from inventos where not fijado and junto is null and plan is null and id <> $1 and id in (select id from inventos where id <> $1 and plan is null order by (fijado or junto is not null) desc, usado desc offset $2)', [id, MAX - 1]);
/** Lo que sabe el móvil de una que está en un plan. */
export const dePlan = (a) => (a.plan ? { plan: a.plan, conecta: a.conecta } : {});
