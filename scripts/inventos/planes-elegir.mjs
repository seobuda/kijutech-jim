// ¿Elige bien el plan? Pasa frases reales por server/planes/elige.js y enseña qué monta y con qué datos. Gasta poco: menos de
// una décima de céntimo por frase. DOTENV_CONFIG_PATH=…/.env node scripts/inventos/planes-elegir.mjs [--ids=1,5] [-v]
import 'dotenv/config';
import Anthropic from '@anthropic-ai/sdk';
import { eligePlan, LARGO_GUIA } from '../../server/planes/elige.js';
import { arma } from '../../server/planes/index.js';

// [frase, tipo que tendría que salir ('suelta': no es un plan; '': sin tipo, con el almacén), datos comunes que tienen que estar]
const CASOS = [
  ['nos vamos a Roma del 3 al 6 de marzo con 600 euros, Ana, Luis y yo', 'viaje', { destino: 'Roma', salida: '03-03', vuelta: '03-06', personas: 3, gente: 3, presupuesto: 600 }],
  ['quiero organizar un viaje a Japón con mi pareja, quince días en octubre', 'viaje', { destino: 'Japón', dias: 15, personas: 2, salida: undefined }],
  ['tengo que ir a Berlín por trabajo del 14 al 16 de enero', 'viaje', { destino: 'Berlín', salida: '01-14', vuelta: '01-16' }],
  ['ayúdame a organizar las vacaciones de verano, somos dos adultos y dos niños y tenemos unos dos mil euros', 'viaje', { personas: 4, presupuesto: 2000 }],
  ['me caso el 12 de junio, seremos unos ciento veinte y no quiero pasar de 25.000 euros', 'boda', { fecha: '06-12', invitados: 120, presupuesto: 25000 }],
  ['mi hija hace la comunión el 9 de mayo, vamos a ser cuarenta', 'comunion', { fecha: '05-09' }],
  ['el sábado que viene es el cumple de Leo, vienen 12 niños y 8 mayores, y tengo 150 euros', 'fiesta', { ninos: 12, adultos: 8, presupuesto: 150 }],
  ['quiero montar una fiesta sorpresa a mi padre por sus 60', 'fiesta', {}],
  ['me mudo el 1 de febrero y no sé ni por dónde empezar', 'mudanza', { fecha: '02-01' }],
  ['vamos a reformar el baño, tenemos 6000 euros y hay que acabar antes de Semana Santa', 'obra', { presupuesto: 6000 }],
  ['estamos buscando piso para comprar, hasta 220.000, y tenemos 45.000 ahorrados para la entrada', 'comprar_piso', { precio: 220000, entrada: 45000 }],
  ['busco piso de alquiler por menos de 800 al mes para marzo', 'alquilar_piso', { presupuesto: 800, fecha: undefined }],
  ['Marta, Pablo y yo nos vamos a vivir juntos y hay que organizar la casa', 'piso_compartido', { gente: 3 }],
  ['me he apuntado a las oposiciones de Correos, el examen es el 20 de septiembre y son 12 temas', 'examen', { fecha: '09-20' }],
  ['organízame la selectividad, me examino de lengua, historia, mates e inglés a primeros de junio', 'examen', { asignaturas: 4, fecha: undefined }],
  ['este cuatrimestre tengo álgebra, física y programación, ayúdame a llevarlo al día', 'curso', { asignaturas: 3 }],
  ['prepárame la vuelta al cole de Hugo y Carla, que empiezan el 8 de septiembre', 'vuelta_cole', { fecha: '09-08', gente: 2 }],
  ['vamos a tener un bebé para el 15 de abril', 'embarazo', { fecha: '04-15' }],
  ['acaba de nacer Nora y estamos perdidísimos, organízanos', 'bebe', { bebe: 'Nora' }],
  ['quiero ponerme en forma este año', 'forma', {}],
  ['quiero juntar 3000 euros para un coche antes de diciembre', 'ahorro', { meta: 3000 }],
  ['tenemos que lanzar la campaña de San Valentín de Café Sol, del 1 al 14 de febrero con 1500 euros en Google y Meta', 'campana', { cliente: 'Café Sol', salida: '02-01', vuelta: '02-14', presupuesto: 1500, canales: 2 }],
  ['acabamos de firmar con un cliente nuevo, Clínica Vera, lo llevamos Sara y yo', 'cliente', { cliente: 'Clínica Vera', gente: 2 }],
  ['lanzamos la tienda online el 1 de marzo, somos Eva, Toni y yo', 'lanzamiento', { fecha: '03-01', gente: 3 }],
  ['hay que organizar la cena de empresa del 18 de diciembre, somos 35 y hay 1400 euros', 'evento', { fecha: '12-18', invitados: 35, presupuesto: 1400 }],
  ['nos vamos de camping a Asturias en agosto cinco días, cuatro amigos', 'camping', { destino: 'Asturias', dias: 5, personas: 4, salida: undefined }],
  ['quiero hacer el Camino de Santiago desde Sarria en mayo', 'camino', { salida: undefined }],
  ['organiza las Navidades en casa de mis padres, somos nueve', 'navidad', { gente: undefined }],
  ['vamos a adoptar un perro, se llama Coco', 'mascota', { mascota: 'Coco' }],
  ['hazme un plan para el torneo de pádel del barrio, el 5 de abril', 'torneo', { fecha: '04-05' }],
  ['queremos hacerle un regalo entre todos a Lucía, que se jubila el 30 de enero: Ana, Pepe, Rosa y yo', 'regalo', { gente: 4, fecha: '01-30' }],
  ['tengo que entregar el trabajo de fin de grado el 10 de junio con Marcos y Elena', 'proyecto', { fecha: '06-10', gente: 3 }],
  ['me hago autónomo el mes que viene, organízame', 'autonomo', {}],
  ['quiero montar un huerto en la terraza esta primavera, hazme un plan', '', {}],
  ['vamos a grabar un disco con el grupo, ayúdanos a organizarlo', '', {}],
  // no son un plan
  ['hazme una lista de la compra con leche, pan y huevos', 'suelta'],
  ['un marcador para jugar al ping-pong Ana y yo', 'suelta'],
  ['reparte una cena de 84 euros entre cinco', 'suelta'],
  ['cuántos días faltan para el 3 de marzo', 'suelta'],
  ['necesito algo para apuntar los gastos del viaje a Lisboa', 'suelta'],
  ['hazme una maleta para tres días en la playa', 'suelta'],
  ['un pomodoro para estudiar mates', 'suelta'],
  ['ponme una cuenta atrás para la boda de mi hermana, el 4 de julio', 'suelta'],
  ['qué me llevo a la nieve', 'suelta'],
  ['estoy agobiado con los exámenes', 'suelta'],
  ['calcula la cuota de una hipoteca de 150000 a 25 años', 'suelta'],
];
const ids = process.argv.find((a) => a.startsWith('--ids='))?.slice(6).split(',').map(Number);
const habla = process.argv.includes('-v');
const client = new Anthropic({ maxRetries: 4 });
let usd = 0;
const casos = CASOS.map((c, i) => [i + 1, ...c]).filter(([i]) => !ids || ids.includes(i));
const out = [];
const cola = casos.slice();
const uno = async (cuantas = Infinity) => {
  for (; cola.length && cuantas > 0; cuantas--) {
    const [i, frase, tipo, comun = {}] = cola.shift();
    const r = await eligePlan({ peticion: frase, dicho: frase }, { client, signal: new AbortController().signal, onUso: (u) => (usd += (u.input_tokens * 0.1 + (u.cache_creation_input_tokens ?? 0) * 0.125 + (u.cache_read_input_tokens ?? 0) * 0.01 + u.output_tokens * 0.5) / 1e6) });
    const sale = !r ? 'fallo' : r.suelta ? 'suelta' : r.tipo;
    const a = r && !r.suelta ? arma(r) : null;
    const mal = [];
    if (sale !== tipo) mal.push(`tendría que ser ${tipo || 'sin tipo'}`);
    else if (a) for (const [k, v] of Object.entries(comun)) {
      const hay = a.comun[k];
      const vale = Array.isArray(hay) ? hay.length === v : typeof v === 'string' && /^\d\d-\d\d$/.test(v) ? String(hay).endsWith(v) : hay === v;
      if (!vale) mal.push(`${k}: ${JSON.stringify(hay)} y no ${v}`);
    }
    out.push({ i, frase, sale, r, a, mal });
  }
};
await uno(1); // la primera, sola, deja la caché escrita
await Promise.all(Array.from({ length: 6 }, () => uno()));
out.sort((x, y) => x.i - y.i);
for (const { i, frase, sale, r, a, mal } of out) {
  console.log(`${mal.length ? '✗' : '✓'} ${i}. ${frase}\n    ${sale || '(sin tipo)'}${r?.nombre ? ` · ${r.icono} ${r.nombre}` : ''} · ${r?.ms} ms${mal.length ? `\n    MAL: ${mal.join('; ')}` : ''}`);
  if (a) console.log(`    ${JSON.stringify(a.comun)}${Object.keys(r.extra).length ? `\n    propios: ${JSON.stringify(r.extra)}` : ''}${r.pone.length || r.quita.length ? `\n    pone ${r.pone} quita ${r.quita}` : ''}${r.sin.length ? `\n    sin poner: ${r.sin.join(', ')}` : ''}${r.resto ? `\n    resto: ${r.resto}` : ''}${habla || !r.tipo ? `\n    ${a.piezas.map((p) => p.inv.nombre).join(' · ')}` : ''}`);
}
const ms = out.map((x) => x.r?.ms ?? 0).sort((x, y) => x - y);
console.log(`\n${out.filter((x) => !x.mal.length).length} de ${out.length} bien · mediana ${ms[ms.length >> 1]} ms, p90 ${ms[Math.floor(ms.length * 0.9)]} ms, la peor ${ms.at(-1)} ms · ${usd.toFixed(4)} $ · guía de ${LARGO_GUIA} letras`);
