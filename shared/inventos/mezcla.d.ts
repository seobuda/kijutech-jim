import type { Estado } from './motor.js';
export interface Envio { envio: string; base: Estado; estado: Estado }
/** Una compartida, vista desde el móvil. */
export interface Comun { version: number; sombra: Estado; estado: Estado; envios: Envio[] }
export interface DelServidor { version: number; estado: Estado; envios: string[] }
export function es(a: unknown, b: unknown): boolean;
export function mezcla(base: Estado, mia: Estado, suya: Estado): Estado;
export function sinQuitar(base: Estado, mia: Estado): Estado;
export function comun(s: { version: number; estado: Estado }): Comun;
export function empaqueta<T extends Comun>(c: T, envio: string): T;
export function recibe<T extends Comun>(c: T, s: DelServidor): T;
export function aplica(estado: Estado, hechos: string[], envios: Envio[]): { estado: Estado; hechos: string[] };
export function suerte(estado: Estado): () => number;
