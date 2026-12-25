// Las formas 3D de las herramientas, con los mismos puntos de los que está hecho el ente.
import { arena, busca, elipsoides, relieve, type Forma3D } from '../formas3d';
import { empaca, Nube, rnd, TAU, TIPO } from '../nube';
import type { Rejilla } from '../shapes';
import type { CuerpoInvento, Medidas } from './cuerpos';

type P3 = [number, number, number];
const CLARO = empaca([1, 1, 1], 0.85);

/** Superficie de un elipsoide; `solo`: medio de arriba (1) o de abajo (-1). */
function bola(nube: Nube, cuantos: number, c: P3, r: P3, tipo = 0, peso = 1, solo = 0) {
  for (let i = 0; i < cuantos; i++) {
    let uy = rnd() * 2 - 1;
    if (solo) uy = Math.abs(uy) * solo;
    const a = rnd() * TAU;
    const ur = Math.sqrt(1 - uy * uy);
    const u = [ur * Math.cos(a), uy, ur * Math.sin(a)];
    const n = [u[0] / r[0], u[1] / r[1], u[2] / r[2]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    nube.pon(c[0] + u[0] * r[0], c[1] + u[1] * r[1], c[2] + u[2] * r[2], n[0] / l, n[1] / l, n[2] / l, peso, 0, tipo);
  }
}
/** Un tubo de `a` a `b` (en el plano de la pantalla). */
function tubo(nube: Nube, cuantos: number, a: P3, b: P3, r: number, tipo = 0, peso = 1) {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const l = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [-dy / l, dx / l];
  for (let i = 0; i < cuantos; i++) {
    const t = rnd();
    const h = rnd() * TAU;
    const [c, s] = [Math.cos(h), Math.sin(h)];
    nube.pon(a[0] + dx * t + ux * c * r, a[1] + dy * t + uy * c * r, a[2] + (b[2] - a[2]) * t + s * r, ux * c, uy * c, s, peso, 0, tipo);
  }
}

function balanza(n: number, m: Medidas) {
  const nube = new Nube(n);
  const [R, L, rp, H] = [m.cabeza / 100, m.brazo / 100, m.platoR / 100, m.alto / 200];
  const eje = m.din.eje!;
  const plato = m.din.plato!;
  // la cabeza es el eje: sus brazos sujetan los platos
  bola(nube, n * 0.27, [0, eje, 0], [R, R, R]);
  tubo(nube, n * 0.05, [0, eje - R * 0.9, -0.02], [0, -H + 0.05, -0.02], 0.045, 0, 0.75);
  bola(nube, n * 0.05, [0, -H + 0.05, 0], [Math.min(0.42, L * 0.34), 0.055, 0.2]);
  for (const l of [-1, 1]) {
    tubo(nube, n * 0.07, [l * R * 0.85, eje, 0], [l * L, eje, 0], 0.038, TIPO.brazo, 1.05);
    bola(nube, n * 0.012, [l * L, eje, 0], [0.065, 0.065, 0.065], TIPO.brazo, 1.2);
    for (const q of [-1, 1]) tubo(nube, n * 0.016, [l * L, eje, 0], [l * L + q * rp * 0.94, plato, 0], 0.009, TIPO.plato, 0.8);
    bola(nube, n * 0.085, [l * L, plato, 0], [rp, rp * 0.3, rp * 0.6], TIPO.plato, 1, -1);
    // el borde del plato
    for (let i = 0; i < n * 0.02; i++) {
      const a = rnd() * TAU;
      nube.pon(l * L + Math.cos(a) * rp, plato, Math.sin(a) * rp * 0.6, Math.cos(a) * 0.5, 0.75, 0.45, 1.15, 0, TIPO.plato);
    }
    bola(nube, n * 0.085, [l * L, plato, 0], [rp * 0.72, rp * 0.72, rp * 0.45], TIPO.carga, 1.1, 1);
  }
  return nube.completa();
}

/** Cada montón: la altura (0..1) se estira en el shader; lo que pasa de 1 es la cima redonda. */
function montones(n: number, m: Medidas) {
  const nube = new Nube(n);
  const r = m.montonR / 100;
  const cada = Math.floor(n / m.xs.length);
  m.xs.forEach((x, i) => {
    for (let k = 0; k < cada; k++) {
      const a = rnd() * TAU;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      if (rnd() < 0.7) {
        const u = rnd();
        const g = r * (1.06 - 0.06 * u);
        nube.pon(x / 100 + c * g, u, s * g, c, 0.12, s, 0.95, i, TIPO.monton);
      } else {
        const uy = rnd();
        const ur = Math.sqrt(1 - uy * uy);
        nube.pon(x / 100 + c * ur * r, 1 + uy * r * 0.6, s * ur * r, c * ur * 0.8, uy, s * ur * 0.8 + 0.15, 1.05, i, TIPO.monton);
      }
    }
  });
  return nube.completa();
}

/** Un recipiente vivo: la piel se ve siempre y por dentro se llena. */
function medidor(n: number, m: Medidas) {
  const nube = new Nube(n);
  const [rx, ry] = m.din.vaso!;
  // en pequeño los puntos se juntan: con menos luz cada uno, que no se queme
  const luz = 1.35 * Math.max(0.5, Math.min(1, ry / 1.15));
  bola(nube, n * 0.26, [0, 0, 0], [rx, ry, rx], 0, 0.34);
  while (nube.i < n * 0.88) {
    const uy = rnd() * 2 - 1;
    const a = rnd() * TAU;
    const ur = Math.sqrt(1 - uy * uy);
    const q = 0.93;
    nube.pon(ur * Math.cos(a) * rx * q, uy * ry * q, ur * Math.sin(a) * rx * q, ur * Math.cos(a) * 0.8, 0.3 + Math.abs(uy) * 0.4, ur * Math.sin(a), luz, (uy + 1) / 2, TIPO.lleno);
  }
  // la superficie sube con el nivel
  while (!nube.llena) {
    const a = rnd() * TAU;
    const r = Math.sqrt(rnd());
    nube.pon(Math.cos(a) * r, 0, Math.sin(a) * r, 0, 0.55, 0.45, 0.6, 0, TIPO.nivel);
  }
  return nube;
}

const PUNTOS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};
/** Un cubo de cantos redondos; de frente, lo que ha salido (puntos o, si no cabe en un dado, el número). */
function dado(n: number, m: Medidas, valor: number, marca?: Rejilla) {
  const nube = new Nube(n);
  const s = m.lado / 200;
  // caras: eje normal y los dos del plano; delante, arriba, lados, atrás y abajo
  const caras: { n: P3; u: P3; v: P3; cuantos: number; pips: number }[] = [
    { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], cuantos: 0.17, pips: valor >= 1 && valor <= 6 && Number.isInteger(valor) ? valor : 0 },
    { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1], cuantos: 0.13, pips: 0 },
    { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0], cuantos: 0.055, pips: 3 },
    { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], cuantos: 0.055, pips: 4 },
    { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0], cuantos: 0.04, pips: 6 },
    { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], cuantos: 0.04, pips: 5 },
  ];
  const suma = (c: (typeof caras)[0], a: number, b: number, z: number): P3 => [0, 1, 2].map((i) => c.n[i] * z + c.u[i] * a + c.v[i] * b) as P3;
  const canto = s * 0.2;
  const pon = (c: (typeof caras)[0], a: number, b: number, peso: number, color = 0, alza = 0) => {
    // cantos redondos: el punto se recoge hacia una caja más pequeña
    const p = suma(c, a, b, s);
    const q = p.map((v) => Math.max(-(s - canto), Math.min(s - canto, v))) as P3;
    const d = [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
    const l = Math.hypot(d[0], d[1], d[2]) || 1;
    const nn = [d[0] / l, d[1] / l, d[2] / l];
    nube.pon(q[0] + nn[0] * (canto + alza), q[1] + nn[1] * (canto + alza), q[2] + nn[2] * (canto + alza), nn[0], nn[1], nn[2], peso, 0, TIPO.dado, color);
  };
  for (const c of caras) {
    const total = c.cuantos * n;
    for (let i = 0; i < total; i++) pon(c, (rnd() * 2 - 1) * s, (rnd() * 2 - 1) * s, c === caras[0] ? 1.05 : 0.5);
    const r = s * (c.pips > 1 ? 0.17 : 0.24);
    for (const [px, py] of PUNTOS[c.pips] ?? [])
      for (let i = 0; i < n * (c === caras[0] ? 0.022 : 0.008); i++) {
        const a = rnd() * TAU;
        const q = Math.sqrt(rnd()) * r;
        pon(c, px * s * 0.5 + Math.cos(a) * q, py * s * 0.5 + Math.sin(a) * q, 1.5, CLARO, 0.015);
      }
  }
  // aristas de delante y de arriba: dibujan el cubo
  for (let i = 0; i < n * 0.12; i++) {
    const c = caras[rnd() < 0.6 ? 0 : 1];
    const t = (rnd() * 2 - 1) * s;
    const b = (rnd() < 0.5 ? -1 : 1) * s * 0.97;
    if (rnd() < 0.5) pon(c, t, b, 0.8);
    else pon(c, b, t, 0.8);
  }
  if (marca) {
    const sitios: number[] = [];
    for (let i = 0; i < marca.lleno.length; i++) if (marca.lleno[i]) sitios.push(i);
    const f = Math.min((s * 1.5) / (marca.x1 - marca.x0 + 1), (s * 1.15) / (marca.y1 - marca.y0 + 1));
    while (!nube.llena && sitios.length) {
      const i = sitios[Math.floor(rnd() * sitios.length)];
      pon(caras[0], ((i % marca.res) + rnd() - 0.5 - marca.cx) * f, -(Math.floor(i / marca.res) + rnd() - 0.5 - marca.cy) * f, 1.4, CLARO, 0.015);
    }
  }
  return nube.completa();
}

/** Montándola: su icono se va formando y lo que falta gira alrededor. */
function taller(n: number, m: Medidas, parte: number, icono?: Rejilla) {
  if (!icono) return busca(n, Math.min(m.alto / 200 / 0.72, m.ancho / 230));
  const nube = new Nube(n);
  const suyos = Math.round(n * (0.12 + 0.62 * parte));
  nube.datos.set(relieve(icono, suyos, 1, 'figura').nube.datos);
  nube.i = suyos;
  const R = Math.min(m.alto / 200 / 0.62, m.ancho / 210);
  while (!nube.llena) {
    const dos = rnd() < 0.5;
    const a = rnd() * TAU;
    const h = rnd() * TAU;
    const r = R * (dos ? 1 : 0.84) + Math.cos(h) * 0.03;
    nube.pon(Math.cos(a) * r, Math.sin(h) * 0.03, Math.sin(a) * r, Math.cos(a) * 0.4, 0.8, Math.sin(a) * 0.4, Math.sin(a * 3) > 0.4 ? 0.12 : 1, 0, dos ? TIPO.anillo2 : TIPO.anillo);
  }
  return nube;
}

/** Forma 3D del cuerpo de una herramienta. */
export function formaInvento(c: CuerpoInvento, m: Medidas, n: number, rejilla?: Rejilla): Forma3D {
  const sale = (nube: Nube, giro: number, pt: number, ojos = m.ojos): Forma3D => ({ datos: nube.datos, n, ojos, giro, pt });
  const fino = Math.max(4.6, Math.min(6.4, m.alto * 0.03));
  switch (c.forma) {
    case 'balanza':
      return sale(balanza(n, m), 0.3, fino);
    case 'montones':
      if (m.xs.length) return sale(montones(n, m), 0.12, fino);
      break;
    case 'medidor':
      return sale(medidor(n, m), 0.5, fino + 0.6);
    case 'dado':
      return sale(dado(n, m, c.valor, rejilla), 0.35, fino);
    case 'reloj':
      return sale(arena(n, m.radio / 100), 0.35, fino);
    case 'taller':
      return sale(taller(n, m, c.parte, rejilla), 0.4, fino);
    case 'texto':
    case 'emoji':
      if (rejilla) {
        const { nube, fondo } = relieve(rejilla, n, 1, c.forma === 'emoji' ? 'figura' : 'texto');
        return sale(nube, c.forma === 'emoji' ? 0.8 : 0.35, fino, { ...m.ojos, z: c.forma === 'emoji' ? fondo + 4 : 8 });
      }
  }
  const R = m.radio / 100;
  return sale(elipsoides([{ c: [0, 0, 0], r: [1, 1, 1] }], n, R), 0.9, Math.max(4.6, m.radio * (m.radio < 60 ? 0.085 : 0.066)));
}
