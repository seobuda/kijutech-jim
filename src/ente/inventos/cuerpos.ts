// El cuerpo de una herramienta: el ente ES la balanza, los montones, el medidor o el dado. Aquí están las
// medidas (cuánto ocupa cada cosa en su hueco, dónde van los ojos y los rótulos) y lo que cambia sin
// rehacer la forma: el peso inclina, los montones crecen, el medidor se llena y la arena baja.
import type { CuerpoVista } from '../../../shared/inventos/motor.js';

/** Mientras se monta: se va formando su icono (`parte` 0..1) dentro de unos anillos que giran. */
export type CuerpoInvento = CuerpoVista | { forma: 'taller'; icono: string; parte: number };
/** Hueco que le toca en el escenario (px desde arriba). */
export interface Caja {
  y: number;
  h: number;
}
export interface Rotulo {
  /** px del escenario: centro horizontal y borde de arriba */
  x: number;
  y: number;
  ancho: number;
  texto: string;
  valor: string;
}
/** Lo que se mueve en la forma sin rehacerla (en unidades de 100 px, la y hacia arriba). */
export interface Din {
  /** balanza: ángulo, tamaño de cada carga (0..1), largo del brazo, altura del eje y de los platos */
  ang: number;
  cargaI: number;
  cargaD: number;
  largo: number;
  eje: number;
  plato: number;
  /** montones: alturas y suelo */
  montones: number[];
  suelo: number;
  /** medidor: nivel 0..1 y semiejes */
  nivel: number;
  vaso: [number, number];
  /** reloj: lo que queda y si cae la arena */
  frac: number;
  cae: number;
  /** dado: giros (rad) mientras rueda */
  rueda: [number, number];
}
export const dinCero = (): Din => ({ ang: 0, cargaI: 0, cargaD: 0, largo: 1, eje: 0, plato: 0, montones: Array(8).fill(0) as number[], suelo: 0, nivel: 0, vaso: [1, 1], frac: 1, cae: 1, rueda: [0, 0] });

export interface Medidas {
  /** alto de la figura y dónde queda su centro (px desde arriba del escenario) */
  alto: number;
  cy: number;
  ancho: number;
  radio: number;
  ojos: { x: number; y: number; z: number; scale: number };
  rotulos: Rotulo[];
  din: Partial<Din>;
  /** balanza */
  cabeza: number;
  brazo: number;
  platoR: number;
  /** montones: radio de cada uno y sitio */
  montonR: number;
  xs: number[];
  /** dado: lado */
  lado: number;
}

const lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const num = (n: number) => String(Math.round(n * 100) / 100).replace('.', ',');
/** Ojos según el tamaño del cuerpo que los lleva. */
const ojo = (r: number) => lim(r / 92, 0.42, 1.05);

/** Sitio que piden los rótulos de debajo. */
function pieDe(c: CuerpoInvento) {
  if (c.forma === 'balanza') return 46;
  if (c.forma === 'montones') return c.montones.length ? 46 : 0;
  if (c.forma === 'medidor') return c.texto ? 32 : 0;
  return 0;
}

export function medidas(c: CuerpoInvento, w: number, caja: Caja): Medidas {
  const pie = pieDe(c);
  const aire = 6;
  // si sobra sitio, la figura no crece sin fin: se queda centrada en su hueco, con sus rótulos pegados
  const alto = Math.max(40, Math.min(caja.h - pie - aire * 2, 330));
  const cy = caja.y + (caja.h - pie) / 2;
  const ancho = Math.max(120, Math.min(w - 40, 460));
  const base: Medidas = { alto, cy, ancho, radio: Math.min(alto, ancho) / 2, ojos: { x: 0, y: 0, z: 10, scale: 0.7 }, rotulos: [], din: {}, cabeza: 0, brazo: 0, platoR: 0, montonR: 0, xs: [], lado: 0 };
  const rotuloY = cy + alto / 2 + aire + 2;
  switch (c.forma) {
    case 'balanza': {
      const cabeza = lim(alto * 0.2, 24, 48);
      const brazo = Math.min(ancho * 0.33, alto * 1.05);
      const platoR = Math.min(brazo * 0.5, 56);
      const eje = alto / 2 - cabeza;
      const plato = eje - alto * 0.32;
      const tope = Math.asin(Math.min(0.7, (alto * 0.22) / brazo));
      const [i, d] = [Math.max(0, c.izquierda), Math.max(0, c.derecha)];
      const mayor = Math.max(i, d);
      const dif = mayor > 0 ? (c.izquierda - c.derecha) / mayor : 0;
      const carga = (v: number) => (mayor > 0 ? Math.cbrt(v / mayor) : 0);
      const rot = Math.min(170, (w - 16) / 2);
      // cada rótulo bajo su plato, sin salirse por los lados
      const x = Math.min(brazo, w / 2 - rot / 2 - 6);
      return {
        ...base, cabeza, brazo, platoR, radio: Math.min(alto / 2, brazo),
        ojos: { x: 0, y: -(eje + cabeza * 0.08), z: cabeza * 0.94, scale: ojo(cabeza * 1.25) },
        rotulos: [
          { x: w / 2 - x, y: rotuloY, ancho: rot, texto: c.nombreIzquierda, valor: c.textoIzquierda || num(c.izquierda) },
          { x: w / 2 + x, y: rotuloY, ancho: rot, texto: c.nombreDerecha, valor: c.textoDerecha || num(c.derecha) },
        ],
        din: { ang: tope * Math.tanh(dif * 1.9), cargaI: carga(i), cargaD: carga(d), largo: brazo / 100, eje: eje / 100, plato: plato / 100 },
      };
    }
    case 'montones': {
      const n = Math.min(8, c.montones.length);
      if (!n) return medidas({ forma: 'orbe' }, w, caja);
      const hueco = ancho / n;
      const montonR = Math.min(hueco * 0.37, 40);
      const cima = montonR * 0.6;
      const max = Math.max(...c.montones.map((m) => m.valor));
      // los ojos van en lo alto del mayor: siempre hay que dejarles sitio
      const util = Math.max(20, alto - cima - 14);
      const xs = c.montones.slice(0, 8).map((_, i) => (i - (n - 1) / 2) * hueco);
      const altos = c.montones.slice(0, 8).map((m) => (max > 0 ? (m.valor / max) * util : 0));
      const alto1 = Math.max(0, altos.indexOf(Math.max(...altos)));
      const esc = lim(montonR / 52, 0.42, 0.75);
      return {
        ...base, montonR, xs,
        ojos: { x: xs[max > 0 ? alto1 : Math.floor((n - 1) / 2)], y: alto / 2 - Math.max(altos[alto1] + cima - 14 * esc - 6, 14), z: montonR * 0.6, scale: esc },
        rotulos: c.montones.slice(0, 8).map((m, i) => ({ x: w / 2 + xs[i], y: rotuloY, ancho: hueco - 4, texto: m.etiqueta, valor: m.texto || (n <= 6 ? num(m.valor) : '') })),
        din: { montones: Array.from({ length: 8 }, (_, i) => (altos[i] ?? 0) / 100), suelo: -alto / 200 },
      };
    }
    case 'medidor': {
      const ry = alto / 2;
      const rx = Math.min(ry * 1.45, ancho * 0.45);
      return {
        ...base, radio: ry,
        ojos: { x: 0, y: -ry * 0.16, z: ry * 0.9, scale: ojo(ry * 1.05) },
        rotulos: c.texto ? [{ x: w / 2, y: rotuloY, ancho: w - 40, texto: '', valor: c.texto }] : [],
        din: { nivel: c.parte, vaso: [rx / 100, ry / 100] },
      };
    }
    case 'dado': {
      const lado = Math.min(alto / 1.42, 150);
      // los ojos, en la cara de arriba, que se ve inclinada
      return { ...base, lado, radio: alto / 2, ojos: { x: 0, y: -lado * 0.44, z: lado * 0.26, scale: ojo(lado * 0.62) } };
    }
    case 'reloj': {
      const R = alto / 2 / 1.2;
      return { ...base, radio: R, ojos: { x: 0, y: -R * 0.44, z: R * 0.62, scale: ojo(R * 0.85) }, din: { frac: c.parte, cae: c.enMarcha ? 1 : 0 } };
    }
    case 'texto':
      return { ...base, ojos: { x: 0, y: -alto / 2 + 15, z: 8, scale: lim(alto / 260, 0.5, 0.75) } };
    case 'emoji':
      return { ...base, ojos: { x: 0, y: -alto * 0.12, z: 10, scale: ojo(alto * 0.4) } };
    case 'taller':
      return { ...base, ojos: { x: 0, y: -alto * 0.06, z: alto * 0.3, scale: ojo(alto * 0.34) } };
    default: {
      const R = Math.min(alto / 2, ancho * 0.36, c.forma === 'pequeno' ? 74 : 130);
      return { ...base, radio: R, ojos: { x: 0, y: -R * 0.12, z: R * 0.94, scale: ojo(R) } };
    }
  }
}

/** Dos cuerpos con la misma clave son la misma forma: solo cambia lo que se mueve. */
export function claveCuerpo(c: CuerpoInvento, w: number, caja: Caja): string {
  const que = c.forma === 'texto' ? c.texto : c.forma === 'emoji' ? c.emoji : c.forma === 'montones' ? c.montones.length : c.forma === 'dado' ? c.valor : c.forma === 'taller' ? `${c.icono}${c.parte}` : '';
  return `${c.forma}|${que}|${w}|${Math.round(caja.h)}`;
}

/** Texto en líneas parecidas, para que se lea grande en un hueco apaisado. */
export function enLineas(texto: string): string[] {
  const t = texto.trim().replace(/\s+/g, ' ').slice(0, 48);
  if (t.length <= 9 || !t.includes(' ')) return [t.length > 14 ? `${t.slice(0, 13)}…` : t];
  const filas = t.length > 26 ? 3 : 2;
  const palabras = t.split(' ');
  const out: string[] = [''];
  for (const p of palabras) {
    const ultima = out[out.length - 1];
    if (ultima && out.length < filas && ultima.length + p.length + 1 > Math.ceil(t.length / filas) + 1) out.push(p);
    else out[out.length - 1] = ultima ? `${ultima} ${p}` : p;
  }
  return out;
}

export function describeCuerpo(c: CuerpoInvento): string {
  switch (c.forma) {
    case 'balanza': {
      const [i, d] = [c.nombreIzquierda || 'izquierda', c.nombreDerecha || 'derecha'];
      return `El ente hecho una balanza: ${c.izquierda === c.derecha ? 'está en equilibrio' : `pesa más ${c.izquierda > c.derecha ? i : d}`}`;
    }
    case 'montones':
      return `El ente hecho montones: ${c.montones.map((m) => `${m.etiqueta} ${m.texto || num(m.valor)}`).join(', ')}`;
    case 'medidor':
      return `El ente hecho un medidor, lleno al ${Math.round(c.parte * 100)} por ciento`;
    case 'dado':
      return c.valor ? `El ente hecho un dado: ${num(c.valor)}` : 'El ente hecho un dado';
    case 'reloj':
      return 'El ente hecho un reloj de arena';
    case 'texto':
      return `El ente muestra ${c.texto}`;
    case 'emoji':
      return `El ente con forma de ${c.emoji}`;
    case 'taller':
      return 'El ente montando una herramienta';
    default:
      return 'El ente, junto a la herramienta';
  }
}
