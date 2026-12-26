// Las casillas con algo especial: las usan las reglas y el dibujo del tablero.
export const SEGUROS = new Set([5, 12, 17, 22, 29, 34, 39, 46, 51, 56, 63, 68]);

export const OCAS = [5, 9, 14, 18, 23, 27, 32, 36, 41, 45, 50, 54, 59, 63];
/** Lo que hay en cada casilla especial de la oca: [dibujo, nombre]. */
export const ESPECIAL = {
  ...Object.fromEntries(OCAS.map((c) => [c, ['🦢', 'oca']])),
  6: ['🌉', 'puente'], 12: ['🌉', 'puente'], 19: ['🏨', 'posada'], 26: ['🎲', 'dados'], 53: ['🎲', 'dados'],
  31: ['🕳️', 'pozo'], 42: ['🌀', 'laberinto'], 52: ['🔒', 'cárcel'], 58: ['💀', 'calavera'], 63: ['🏁', 'meta'],
};
