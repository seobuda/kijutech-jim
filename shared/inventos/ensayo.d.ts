import type { Estado, Pieza, Toque } from './motor';
export function dado(semilla?: number): () => number;
export function aplana(piezas: Pieza[]): Pieza[];
export function gesto(p: Pieza, azar: () => number, raro?: boolean): Toque | null;
export function ensaya(spec: unknown, opciones?: { estado?: Estado | null; ahora?: number; zona?: string; semilla?: number; topeMs?: number }): { donde: string; mensaje: string }[];
/** Los datos que algo puede cambiar: una acción, una pieza o un formulario. */
export function cambiables(spec: unknown): Set<string>;
