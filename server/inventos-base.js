// Lo que comparten inventos.js y juntos.js.
export const MAX = 60; // herramientas por persona: al pasarse se van las no fijadas ni compartidas que hace más que no se usan
export const ZONA = process.env.SEARCH_TIMEZONE || 'Europe/Madrid';
export const YO = "current_setting('app.persona')::uuid";
// los corchetes son de los avisos de la app: lo que escriba alguien dentro de una herramienta no puede imitarlos
export const limpio = (t) => String(t).replace(/\[/g, '‹').replace(/\]/g, '›').replace(/\s+/g, ' ').trim();
