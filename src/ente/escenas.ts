// Escenas con vida: un centro (el ente, con sus ojos) y cuerpos de colores que giran a su alrededor.
import { deHex, empaca, luzDe, mezcla, Nube, rnd, siembra, TAU, TIPO, type Rgb } from './nube';

export interface Astro {
  nombre: string;
  /** #rrggbb; `color2` es el de las bandas o las manchas */
  color: string;
  color2?: string;
  /** 1 (pequeño) a 5 (grande) */
  tamano: number;
  aspecto?: 'liso' | 'bandas' | 'manchas';
  anillo?: boolean;
}
export interface EscenaOrbital {
  tipo: 'sistema_solar' | 'galaxia' | 'a_medida';
  centro: Astro;
  cuerpos: Astro[];
}

const SOL: Astro = { nombre: 'Sol', color: '#ffb52e', color2: '#ff7a1a', tamano: 4, aspecto: 'manchas' };
const PLANETAS: Astro[] = [
  { nombre: 'Mercurio', color: '#b5a79a', color2: '#7d7068', tamano: 1, aspecto: 'manchas' },
  { nombre: 'Venus', color: '#f0cf8a', color2: '#d79a4a', tamano: 2, aspecto: 'bandas' },
  { nombre: 'Tierra', color: '#2f7dff', color2: '#46c85a', tamano: 2, aspecto: 'manchas' },
  { nombre: 'Marte', color: '#ff5a32', color2: '#b5341a', tamano: 1.5, aspecto: 'manchas' },
  { nombre: 'Júpiter', color: '#f0c9a0', color2: '#c4703f', tamano: 5, aspecto: 'bandas' },
  { nombre: 'Saturno', color: '#f2d58f', color2: '#cfa055', tamano: 3.8, aspecto: 'bandas', anillo: true },
  { nombre: 'Urano', color: '#7fe6ea', tamano: 2.6, aspecto: 'liso' },
  { nombre: 'Neptuno', color: '#3f5cff', color2: '#7d9bff', tamano: 2.5, aspecto: 'bandas' },
];

/** Lo que llega de la herramienta, con lo que falte puesto. */
export function escenaDe(input: Record<string, unknown>): EscenaOrbital {
  const tipo = input.tipo as EscenaOrbital['tipo'];
  if (tipo === 'sistema_solar') return { tipo, centro: SOL, cuerpos: PLANETAS };
  return { tipo, centro: (input.centro as Astro | undefined) ?? SOL, cuerpos: (input.cuerpos as Astro[] | undefined) ?? [] };
}

const radioCentro = (e: EscenaOrbital, R: number) => R * (e.tipo === 'galaxia' && !e.cuerpos.length ? 0.27 : 0.17 + 0.018 * e.centro.tamano);
/** Radio de cada órbita y de cada cuerpo, repartidos para que quepan (en las unidades de R). */
export function reparte(e: EscenaOrbital, R: number) {
  const c = radioCentro(e, R);
  const n = e.cuerpos.length;
  const encoge = Math.min(1.5, Math.max(1, 8 / Math.max(1, n) / 1.4));
  const r = e.cuerpos.map((a) => R * (0.022 + 0.021 * a.tamano) * encoge);
  // cada cuerpo ocupa su grosor (los anillos, más) y el resto se reparte en huecos
  const ancho = r.map((v, i) => v * (e.cuerpos[i].anillo ? 1.5 : 1));
  const hueco = Math.max(0, R - c * 1.3 - ancho.reduce((s, v) => s + v * 2, 0) * 0.62) / Math.max(1, n);
  let x = c * 1.3;
  const orbitas = ancho.map((v) => {
    x += hueco + v * 0.62;
    const o = x;
    x += v * 0.62;
    return o;
  });
  return { centro: c, r, orbitas };
}

/** Color de un punto de la superficie según el aspecto del astro. */
function piel(a: Astro) {
  const c1 = luzDe(deHex(a.color));
  const c2 = a.color2 ? luzDe(deHex(a.color2)) : (c1.map((v) => v * 0.62) as unknown as Rgb);
  const f = rnd() * 9;
  return (x: number, y: number, z: number): Rgb => {
    if (a.aspecto === 'bandas') return mezcla(c1, c2, 0.5 + 0.5 * Math.tanh(3 * Math.sin(y * 9 + f + 0.5 * Math.sin(x * 3))));
    if (a.aspecto === 'manchas') return mezcla(c1, c2, Math.sin(x * 3.1 + f) + Math.sin(y * 3.7 + z * 1.9 + f) + Math.sin(z * 3.3 - x * 1.7) > 0.55 ? 1 : 0);
    return mezcla(c1, c2, 0.25 * rnd());
  };
}

/** `R`: radio de la órbita de fuera, en unidades de 100 px. */
export function escena(e: EscenaOrbital, n: number, R: number): { nube: Nube; centro: number } {
  siembra(17);
  const nube = new Nube(n);
  const { centro, r, orbitas } = reparte(e, R);
  const galaxia = e.tipo === 'galaxia';

  const bola = (a: Astro, radio: number, orbita: number, fase: number, vel: number, cuantos: number, peso: number, propia = 0) => {
    const color = piel(a);
    for (let i = 0; i < cuantos; i++) {
      const y = rnd() * 2 - 1;
      const h = rnd() * TAU;
      const q = Math.sqrt(1 - y * y);
      const [x, z] = [q * Math.cos(h), q * Math.sin(h)];
      nube.pon(x * radio, y * radio, z * radio, orbita, fase, vel, peso, -propia, TIPO.orbita, empaca(color(x, y, z)));
    }
  };
  const puntos = (radio: number) => Math.round(Math.max(130, 4 * Math.PI * (radio * 100) ** 2 * 0.17));

  // el centro y su resplandor
  bola(e.centro, centro, 0, 0, 0, Math.min(n * 0.3, puntos(centro) * 0.75), 0.95, 0.5);
  const halo = luzDe(deHex(e.centro.color));
  for (let i = 0; i < 420; i++) {
    const h = rnd() * TAU;
    const d = centro * (1.04 + 0.34 * rnd() ** 2);
    nube.pon(Math.cos(h) * d, Math.sin(h) * d, 0, 0, 0, 1, 0.42 * (1.4 - d / centro) * 2.4, 0, TIPO.normal, empaca(halo));
  }

  // los cuerpos, cada uno en su órbita: cuanto más lejos, más despacio
  e.cuerpos.forEach((a, i) => {
    const o = orbitas[i];
    const fase = i * 2.4 + 0.6;
    const vel = -0.5 * (orbitas[0] / o) ** 1.3;
    bola(a, r[i], o, fase, vel, puntos(r[i]), 1.1);
    if (a.anillo) {
      const c = empaca(luzDe(mezcla(deHex(a.color), [1, 1, 1], 0.2)));
      for (let k = 0; k < 420; k++) {
        const h = rnd() * TAU;
        const d = r[i] * (1.45 + 0.6 * rnd());
        const x = Math.cos(h) * d;
        // el anillo va algo ladeado respecto a la órbita
        nube.pon(x * 0.95, x * 0.32, Math.sin(h) * d, o, fase, vel, 0.5, 0, TIPO.aro, c);
      }
    }
    // el camino de la órbita, del color del ente
    const m = Math.round(70 + o * 90);
    for (let k = 0; k < m; k++) nube.pon(Math.cos((k / m) * TAU) * o, 0, Math.sin((k / m) * TAU) * o, 0, 0, 0, 0.3, 0, TIPO.espiral);
  });

  if (galaxia) {
    // dos brazos que se enroscan: cálidos cerca del centro, azules y rosados hacia fuera
    const [dentro, medio, fuera, rosa] = ['#ffd9a0', '#c79bff', '#5f8dff', '#ff6fb5'].map((h) => luzDe(deHex(h)));
    const cuantos = Math.min(n - nube.i, e.cuerpos.length ? 3600 : 7600);
    for (let i = 0; i < cuantos; i++) {
      const u = rnd() ** 0.8;
      const d = centro * 0.8 + u * (R * 1.06 - centro * 0.8);
      const suelto = rnd() < 0.16;
      const g = (rnd() + rnd() + rnd() - 1.5) * (suelto ? 2.4 : 0.62 + 0.3 * u);
      const h = (i % 2) * Math.PI + u * 4.4 + g;
      const c = rnd() < 0.09 ? rosa : u < 0.4 ? mezcla(dentro, medio, u / 0.4) : mezcla(medio, fuera, (u - 0.4) / 0.6);
      nube.pon(Math.cos(h) * d, (rnd() - 0.5) * 0.12 * (1.2 - u), Math.sin(h) * d, 0, 0, 0, (e.cuerpos.length ? 0.65 : 1.2) * (0.45 + 0.75 * rnd()) * (1.1 - 0.45 * u), 0, TIPO.espiral, empaca(c));
    }
  }
  // lo que sobra no se ve (repetirlo quemaría los colores)
  while (!nube.llena) {
    const h = rnd() * TAU;
    nube.pon(Math.cos(h) * centro, Math.sin(h) * centro, 0, 0, 0, 1, 0);
  }
  return { nube, centro };
}
