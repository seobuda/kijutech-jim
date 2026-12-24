// Si alguien (también quien administra) olvida su clave: crea un enlace de un solo uso para poner otra.
// Uso: npm run clave -- <usuario> [dirección de la web]
// En Docker: docker compose exec ente node scripts/clave.mjs <usuario> https://…
import 'dotenv/config';
if (process.env.DATABASE_URL === undefined) process.env.DATABASE_URL = (await import('./bd.mjs')).urlBD();
const { abreBD, cierraBD, consulta } = await import('../server/db.js');
const { creaInvitacion } = await import('../server/auth.js');

const [usuario, web = 'http://localhost:3000'] = process.argv.slice(2);
await abreBD({ esperaMs: 3000 });
const gente = await consulta('select id, nombre, usuario from personas order by creada');
const p = gente.find((x) => x.usuario === usuario?.toLowerCase());
if (p) console.log(`Enlace para que ${p.nombre} ponga otra clave (vale una vez, siete días):\n${web.replace(/\/$/, '')}/#invita=${await creaInvitacion(p.nombre, p.id)}`);
else console.log(`Di qué usuario: ${gente.map((x) => x.usuario).join(', ') || '(aún no hay cuentas)'}`);
await cierraBD();
