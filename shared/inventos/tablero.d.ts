// Lo de los tableros que usa la pantalla (lo demás pasa por el motor).
export const JUEGOS: Record<string, { nombre: string; min: number; max: number }>;
export function registra(id: string, juego: unknown): void;
export function cargado(id: string): boolean;
export function esEnte(nombre: string): boolean;
