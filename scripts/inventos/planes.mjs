// Comprueba los planes: saca los de todos los tipos y mira que cada herramienta exista, se vea sin fallos, lleve lo común y
// siga conectada al cambiar cada cosa. node scripts/inventos/planes.mjs [tipo…] [-v]
import { compila, estadoValido, vista } from '../../shared/inventos/motor.js';
import { plantilla, PLANTILLAS } from '../../server/almacen/index.js';
import { conecta, lee } from '../../server/planes/conecta.js';
import { arma, CLAVES, clavesDe, ENLACES, enlacesEn, falta, TIPOS } from '../../server/planes/index.js';
import { vistazo, VISTAZOS } from '../../server/planes/vistazos.js';

const args = process.argv.slice(2);
const habla = args.includes('-v');
const cuales = args.filter((a) => a !== '-v');
const fallos = [];
const mal = (t, m) => fallos.push(`${t}: ${m}`);
const DE_MUESTRA = {
  texto: 'Oporto', fecha: '2027-05-10', nombres: ['Ana', 'Luis', 'Yo'],
  numero: { dias: 4, personas: 3, invitados: 60, adultos: 8, ninos: 5, interes: 3, plazo: 25, leads: 80 },
};
const muestra = (k) => (k === 'vuelta' ? '2027-05-13' : CLAVES[k].clase === 'numero' ? (DE_MUESTRA.numero[k] ?? 1200) : DE_MUESTRA[CLAVES[k].clase]);
const OTRO = { texto: 'Lugo', fecha: '2027-06-01', numero: 7 };

const ids = new Set(PLANTILLAS.map((p) => p.id));
const vistos = new Set();
for (const t of TIPOS.filter((x) => !cuales.length || cuales.includes(x.id))) {
  if (vistos.has(t.id)) mal(t.id, 'repetido');
  vistos.add(t.id);
  for (const k of ['nombre', 'icono', 'para']) if (!t[k]) mal(t.id, `sin ${k}`);
  for (const k of Object.keys(t.comun)) if (!CLAVES[k]) mal(t.id, `la clave ${k} no existe`);
  for (const k of t.importa) if (!t.comun[k]) mal(t.id, `importa ${k}, que no es suyo`);
  for (const h of [...t.herramientas, ...t.mas.map((id) => ({ id }))]) if (!ids.has(h.id)) mal(t.id, `${h.id} no está en el almacén`);
  if (t.herramientas.length < 4 || t.herramientas.length > 8) mal(t.id, `${t.herramientas.length} herramientas`);
  const sinSi = t.herramientas.filter((h) => !h.si).map((h) => h.id);
  for (const id of t.mas) if (sinSi.includes(id)) mal(t.id, `${id} ya la trae y sale en «mas»`);
  for (const h of t.herramientas) {
    const p = plantilla(h.id);
    if (!p) continue;
    const datos = typeof h.datos === 'function' ? h.datos({ salida: '2027-05-10', vuelta: '2027-05-13', precio: 200000 }) : (h.datos ?? {});
    for (const k of Object.keys(datos)) if (!Object.hasOwn(p.ajusta ?? {}, k)) mal(t.id, `${h.id} no deja cambiar ${k}`);
    if (!VISTAZOS[h.id]) mal(t.id, `${h.id} no tiene vistazo`);
  }
  // sin decir nada, con todo dicho y con todo lo que puede llevar
  const todo = Object.fromEntries(Object.keys(t.comun).map((k) => [k, muestra(k)]));
  for (const [como, pide] of [['vacío', {}], ['lleno', { comun: todo }], ['entero', { comun: todo, pone: t.mas }]]) {
    const a = arma({ tipo: t.id, ...pide });
    const quien = `${t.id} (${como})`;
    const espera = t.herramientas.filter((h) => !h.si || h.si(a.comun)).length;
    if (como !== 'entero' && a.piezas.length !== espera) mal(quien, `salen ${a.piezas.length} de ${espera}`);
    if (como === 'vacío' && t.importa.length && !falta(t.id, a.comun)) mal(quien, 'no pregunta nada');
    if (como === 'lleno' && falta(t.id, a.comun)) mal(quien, `pregunta ${falta(t.id, a.comun).clave} sabiéndolo`);
    if (habla) console.log(`\n${t.icono} ${t.nombre} · ${como}${como === 'vacío' ? ` · ${falta(t.id, a.comun)?.pregunta ?? ''}` : ''}`);
    for (const p of a.piezas) {
      const v = vista(p.inv, p.estado);
      if (v.fallos.length) mal(quien, `${p.origen}: ${v.fallos[0]}`);
      const x = vistazo(p.origen, p.inv, p.estado);
      if (habla) console.log(`  ${p.inv.icono} ${p.inv.nombre}: ${x.texto}${x.parte === null ? '' : ` [${Math.round(x.parte * 100)} %]`}`);
      if (/undefined|NaN|null|^nada$/.test(x.texto)) mal(quien, `${p.origen}: vistazo «${x.texto}»`);
      const texto = JSON.stringify([p.estado.datos, v.piezas]);
      if (como === 'vacío' && /"(Ana|Luis|Marta|Persona \d|Jugador \d|Hermano \d|Compi \d)"/.test(texto)) mal(quien, `${p.origen}: trae gente inventada`);
    }
    // lo común está puesto en todas
    const claves = clavesDe(t.id, a.comun);
    const piezas = a.piezas.map((p) => ({ id: p.id, origen: p.origen, spec: p.spec, datos: p.estado.datos, enlaces: enlacesEn(t.id, p.origen, claves) }));
    for (const p of piezas) for (const l of p.enlaces) {
      const [hay, sabe] = [lee(l, p.datos), a.comun[l.clave]];
      if (l.clase === 'menciona' || l.clase === 'filas' || sabe === undefined) continue;
      if (l.clase === 'nombres' ? !sabe.every((n) => hay.includes(n)) : JSON.stringify(hay) !== JSON.stringify(sabe)) mal(quien, `${p.origen}.${l.dato} es ${JSON.stringify(hay)} y ${l.clave}, ${JSON.stringify(sabe)}`);
    }
    if (como === 'vacío') continue;
    // y si se cambia en una, cambia en las demás
    for (const p of piezas) for (const l of p.enlaces.filter((x) => OTRO[x.clase] !== undefined || x.clase === 'nombres')) {
      const datos = structuredClone(p.datos);
      if (l.clase === 'nombres') datos[l.dato].push(l.campo ? { [l.campo]: 'Zoe' } : 'Zoe');
      else datos[l.dato] = OTRO[l.clase];
      const r = conecta({ ...a, piezas: piezas.map((x) => (x === p ? { ...x, datos } : x)) });
      for (const o of piezas) {
        const suyo = r.cambios[o.id] ?? (o === p ? datos : o.datos);
        for (const m of o.enlaces.filter((x) => x.clave === l.clave && x.clase === l.clase)) {
          const hay = lee(m, suyo);
          if (l.clase === 'nombres' ? !hay.includes('Zoe') : hay !== OTRO[l.clase]) mal(quien, `cambiar ${p.origen}.${l.dato} no llega a ${o.origen}.${m.dato}`);
        }
        const { invento } = compila(o.spec);
        const f = vista(invento, estadoValido(invento, { datos: suyo, cronos: {} })).fallos;
        if (f.length) mal(quien, `${o.origen}, tras cambiar ${l.clave}: ${f[0]}`);
      }
    }
  }
}
for (const id of Object.keys(ENLACES)) if (!ids.has(id)) mal('enlaces', `${id} no está en el almacén`);
for (const id of Object.keys(VISTAZOS)) if (!ids.has(id)) mal('vistazos', `${id} no está en el almacén`);
console.log(fallos.length ? `\n${fallos.length} fallos:\n${[...new Set(fallos)].join('\n')}` : `\nBien: ${vistos.size} tipos de plan, ${new Set(TIPOS.flatMap((t) => [...t.herramientas.map((h) => h.id), ...t.mas])).size} herramientas distintas, ${Object.keys(ENLACES).length} con conexiones.`);
process.exit(fallos.length ? 1 : 0);
