// Comprueba los bancos de preguntas, sin gastar nada: node scripts/inventos/bancos.mjs [archivo, p. ej. trivial-a] [--dudas]
//   --dudas  enseña también lo que no es un fallo seguro: preguntas parecidas y buenas que cantan por su longitud
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { igual } from '../../shared/inventos/formula.js';

const LETRAS = 'ABCDEFGHIJLMNÑOPQRSTUVXYZ';
/** Sin tildes ni mayúsculas, pero con la ñ. */
export const llano = (t) => String(t).normalize('NFD').replace(/([nN])\u0303/g, '$1\u0001').replace(/[\u0300-\u036f]/g, '').replace(/n\u0001/gi, 'ñ').toLowerCase().trim();
const VACIAS = new Set('de del la el los las un una en que cual cuales quien quienes como se es a al y o con por para su sus esta estan tiene llama llaman llamaba fue era son cuantos cuantas donde pais ciudad estos estas mas'.split(' '));
const palabras = (t) => new Set(llano(t).match(/[a-zñ0-9]+/g)?.filter((w) => !VACIAS.has(w)) ?? []);
const comunes = (a, b) => [...a].filter((x) => b.has(x)).length / Math.max(1, new Set([...a, ...b]).size);

/** → { mal, dudas } de unas preguntas de trivial. */
export function trivial(ps) {
  const mal = [];
  const dudas = [];
  const vistas = new Map();
  const conLlave = ps.map((p) => ({ p, w: palabras(p.q), r: llano(p.r).replace(/^(el|la|los|las|en|de|un|una) (el |la )?/, '') }));
  ps.forEach((p, i) => {
    const di = (t) => mal.push(`${p.q ?? `nº ${i + 1}`} → ${t}`);
    const todas = [p.r, ...(Array.isArray(p.x) ? p.x : [])];
    if (typeof p.t !== 'string' || !p.t || typeof p.q !== 'string' || todas.length !== 4 || todas.some((x) => typeof x !== 'string' || !x.trim())) return di('le falta algo: t, d, q, r y tres x, todo texto');
    if (![1, 2, 3].includes(p.d)) di('la dificultad es 1, 2 o 3');
    if (Object.keys(p).some((k) => !'tdqrx'.includes(k))) di('tiene campos de más');
    if ([p.t, p.q, ...todas].some((x) => /[|{}]/.test(x) || x !== x.trim() || /\s\s/.test(x))) di('lleva |, llaves o espacios de más');
    if (!/[?:…»]$/.test(p.q)) di('no acaba como una pregunta');
    if ((p.q.match(/¿/g) ?? []).length !== (p.q.match(/\?/g) ?? []).length) di('los signos de interrogación no casan');
    if (p.q.length > 130) di(`pregunta de ${p.q.length} letras: 130 como mucho`);
    for (const x of todas) if (x.length > 42) di(`«${x}» no cabe: 42 letras como mucho`);
    todas.forEach((a, n) => todas.slice(n + 1).forEach((b) => igual(a, b) && di(`dos opciones iguales: ${a} y ${b}`)));
    if (/\b(actual|actualmente|hoy en día|vigente|último récord)\b/i.test(p.q)) dudas.push(`${p.q} → puede cambiar con el tiempo`);
    const k = llano(p.q).replace(/[\s¿?¡!«».,…]/g, '');
    if (vistas.has(k)) di('está repetida');
    vistas.set(k, i);
    const largos = p.x.map((x) => x.length);
    if (p.r.length > 12 && p.r.length > Math.max(...largos) * 1.6) dudas.push(`${p.q} → la buena canta por larga: ${p.r}`);
    if (p.r.length * 1.8 < Math.min(...largos)) dudas.push(`${p.q} → la buena canta por corta: ${p.r}`);
    if (p.r.length > 3 && !/\d/.test(p.r) && llano(p.q).includes(llano(p.r).replace(/^(el|la|los|las|en|de|un|una) /, ''))) dudas.push(`${p.q} → la respuesta está en la pregunta: ${p.r}`);
  });
  for (let i = 0; i < conLlave.length; i++) for (let j = i + 1; j < conLlave.length; j++) {
    const [a, b] = [conLlave[i], conLlave[j]];
    // con otras cifras es otra pregunta
    if ((a.p.q.match(/\d+/g) ?? []).join() !== (b.p.q.match(/\d+/g) ?? []).join()) continue;
    const c = comunes(a.w, b.w);
    if (a.r === b.r ? c >= 0.6 : c >= 0.99 && a.w.size > 3 && llano(a.p.q) !== llano(b.p.q)) (a.r === b.r && c >= 0.8 ? mal : dudas).push(`casi repetidas (${a.p.r}): ${a.p.q} / ${b.p.q}`);
  }
  // la buena no puede ser casi siempre la más larga: se acertaría sin saber
  const larga = ps.filter((p) => p.r?.length > Math.max(...(p.x ?? []).map((x) => x.length))).length;
  if (ps.length > 100 && larga / ps.length > 0.4) mal.push(`la buena es la más larga en ${Math.round((larga / ps.length) * 100)} de cada 100`);
  return { mal, dudas };
}

export function rosco(rs) {
  const mal = [];
  const dudas = [];
  const usadas = new Map();
  rs.forEach((r, n) => {
    const di = (t) => mal.push(`rosco ${n + 1}: ${t}`);
    if (r.map((p) => p.l).join('') !== LETRAS) di(`letras ${r.map((p) => p.l).join('')}`);
    for (const p of r) {
      if (!p.r?.trim() || !p.d?.trim()) { di(`${p.l}: falta algo`); continue; }
      if ([p.r, p.d, ...(p.v ?? [])].some((x) => /[|{}]/.test(x)) || (p.v ?? []).some((x) => x.includes(','))) di(`${p.r}: lleva |, llaves o comas`);
      if (!llano(p.r).includes(llano(p.l))) di(`${p.r} no lleva la ${p.l}`);
      if (p.d.length > 95) di(`${p.r}: definición de ${p.d.length} letras`);
      const raiz = llano(p.r).slice(0, Math.max(4, llano(p.r).length - 2));
      if (llano(p.d).split(/[^a-zñ]+/).some((w) => w.startsWith(raiz))) di(`${p.r}: la definición dice la palabra`);
      for (const v of p.v ?? []) if (!llano(v).includes(llano(p.l))) dudas.push(`rosco ${n + 1}: ${p.r} acepta «${v}», sin la ${p.l}`);
      if (usadas.has(llano(p.r))) (usadas.get(llano(p.r)) === n ? mal : dudas).push(`${p.r} sale en los roscos ${usadas.get(llano(p.r)) + 1} y ${n + 1}`);
      usadas.set(llano(p.r), n);
    }
  });
  return { mal, dudas };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dir = new URL('../../server/bancos/', import.meta.url);
  const solo = process.argv.slice(2).find((a) => !a.startsWith('--'));
  const archivos = fs.readdirSync(dir).filter((f) => f.endsWith('.js') && f !== 'index.js' && (!solo || f === `${solo}.js`));
  const grupos = Map.groupBy(archivos, (f) => f.slice(0, -3).split('-')[0]);
  let total = 0;
  for (const [nombre, fs_] of grupos) {
    const ps = (await Promise.all(fs_.map((f) => import(new URL(f, dir))))).flatMap((m) => m.default);
    const r = (nombre === 'rosco' ? rosco : trivial)(ps);
    total += r.mal.length;
    console.log(`== ${nombre}: ${ps.length} (${fs_.join(', ')}) · ${r.mal.length} fallos · ${r.dudas.length} dudas`);
    if (nombre === 'trivial') for (const [t, xs] of Map.groupBy(ps, (p) => p.t)) console.log(`   ${t}: ${xs.length} · fáciles ${xs.filter((p) => p.d === 1).length}, medias ${xs.filter((p) => p.d === 2).length}, difíciles ${xs.filter((p) => p.d === 3).length}`);
    r.mal.forEach((x) => console.log(`✗ ${x}`));
    if (process.argv.includes('--dudas')) r.dudas.forEach((x) => console.log(`? ${x}`));
  }
  process.exitCode = total ? 1 : 0;
}
