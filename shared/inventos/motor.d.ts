// Tipos del motor de los inventos (motor.js es JavaScript para que lo use también el servidor).
export type Tono = 'normal' | 'luz' | 'ente' | 'coral' | 'suave' | 'verde' | 'azul' | 'morado' | 'rosa' | 'amarillo';
export type Valor = string | number | boolean | null | Valor[] | { [k: string]: Valor };
/** Un invento ya comprobado por `compila`. Fuera del motor se trata como una caja cerrada. */
export interface Invento {
  v: 1;
  nombre: string;
  icono: string;
  resumen: string;
  datos: Record<string, Valor>;
  calculos: Record<string, string>;
  cronos: Record<string, { segundos: string | null; repite: boolean; al_terminar: unknown[] }>;
  acciones: Record<string, unknown[]>;
  cuerpo: { forma: string; [k: string]: string };
  pantalla: { tipo: string; [k: string]: unknown }[];
}
export interface Estado {
  datos: Record<string, Valor>;
  cronos: Record<string, { desde: number; lleva: number; total: number | null }>;
}
export type Efecto =
  | { tipo: 'di' | 'pregunta' | 'copia'; texto: string }
  | { tipo: 'celebra' | 'vibra' }
  | { tipo: 'suena'; sonido: 'toque' | 'bien' | 'mal' | 'campana' | 'fanfarria' | 'tic' }
  | { tipo: 'avisa'; texto: string; minutos: number; cadaDia?: boolean }
  /** quita los avisos que ha puesto esta herramienta: todos ('') o los de ese texto */
  | { tipo: 'no_avises'; texto: string }
  /** pide otra tanda de un banco para ese dato; al llegar, `llega` */
  | { tipo: 'trae'; dato: string; banco: string; cuantas: number; temas: string[]; van: string; luego: string }
  | { tipo: 'crono'; id: string; orden: string }
  /** una cuenta atrás ha llegado a cero hace `tarde` segundos */
  | { tipo: 'fin'; id: string; tarde: number };
export interface Resultado {
  ok: boolean;
  estado: Estado;
  efectos: Efecto[];
  error?: string;
}
export interface Opciones {
  ahora?: number;
  zona?: string;
  azar?: () => number;
}
/** Un juego de tablero, listo para pintar. Las casillas son números (de a1 a h8, o de la oca) o nombres (las del parchís). */
export type Casilla = number | string;
export interface VistaTablero {
  juego: 'ajedrez' | 'damas' | 'parchis' | 'oca';
  titulo: string;
  /** la partida, tal como se guarda */
  texto: string;
  nivel: number;
  /** false: faltan por cargar sus reglas */
  listo: boolean;
  /** por qué no se puede jugar todavía */
  falta: string;
  mensaje: string;
  detalle: string;
  jugadores: { nombre: string; ente: boolean; bando: string; nota: string; ganadas: number }[];
  tablas?: number;
  turno: number;
  juegaEnte: boolean;
  fin: boolean;
  gana: number | null;
  tirar: boolean;
  /** qué tiene que elegir ahora */
  pide: string;
  dado: number;
  fichas: { id?: number; n?: number; c: Casilla; que?: string; de: number; nombre: string }[];
  jugadas: { id: string; ficha?: number; de: Casilla; a: Casilla; pasa?: Casilla[]; quita?: Casilla[]; come: boolean; corona?: string; nombre: string }[];
  /** cómo se ha llegado hasta aquí desde lo último que se tocó */
  pasos: { ficha?: number; por: Casilla[]; quita?: Casilla[]; come?: number; junto?: boolean; vuelve?: boolean; salta?: boolean }[];
  /** en lo último se ha tirado el dado */
  rodado: boolean;
  marca: Casilla[];
  /** casilla en peligro (jaque), o -1 */
  aviso: Casilla;
  abajo: number;
  va: string;
  lineas: string[];
}
interface Base { clave: string }
export interface OpcionVista { texto: string; valor: Valor; elegida?: boolean }
export type Pieza = Base & (
  | { tipo: 'texto'; texto: string; estilo: 'normal' | 'titulo' | 'grande' | 'nota'; tono: Tono }
  | { tipo: 'cifra'; valor: string; numero: number | null; etiqueta: string; detalle: string; tono: Tono }
  | { tipo: 'boton'; texto: string; estilo: 'normal' | 'principal' | 'suave' | 'grande'; activo: boolean; tono: Tono }
  | { tipo: 'contador'; valor: number; texto: string; etiqueta: string; min: number | null; max: number | null; paso: number; puedeMenos: boolean; puedeMas: boolean }
  | { tipo: 'campo'; valor: Valor; tipoCampo: 'texto' | 'numero' | 'fecha' | 'hora' | 'largo'; etiqueta: string; pista: string }
  | { tipo: 'opciones'; etiqueta: string; varias: boolean; opciones: OpcionVista[] }
  | { tipo: 'interruptor'; etiqueta: string; valor: boolean }
  | { tipo: 'deslizador'; valor: number; min: number; max: number; paso: number; etiqueta: string; texto: string }
  | { tipo: 'lista'; vacia: string; quitar: boolean; marcable: boolean; tocable: boolean; filas: { i: number; texto: string; detalle: string; derecha: string; marcada: boolean; tono: Tono }[] }
  | { tipo: 'tabla'; vacia: string; tocable: boolean; columnas: string[]; filas: { i: number; celdas: string[] }[] }
  | { tipo: 'formulario'; boton: string; campos: { id: string; tipo: 'texto' | 'numero' | 'fecha' | 'hora' | 'largo' | 'opciones' | 'interruptor'; etiqueta: string; pista: string; obligatorio: boolean; inicial: Valor; opciones?: OpcionVista[] }[] }
  | { tipo: 'grafico'; forma: 'barras' | 'linea' | 'tarta'; puntos: { etiqueta: string; valor: number; texto: string; tono: Tono }[] }
  | { tipo: 'progreso'; etiqueta: string; parte: number; tono: Tono }
  | { tipo: 'crono'; crono: string; etiqueta: string; segundos: number; total: number | null; texto: string; enMarcha: boolean; terminado: boolean; botones: boolean }
  | { tipo: 'rejilla'; columnas: number; tocable: boolean; casillas: { i: number; texto: string; tono: Tono; activa: boolean }[] }
  | ({ tipo: 'tablero' } & VistaTablero)
  | { tipo: 'fila'; piezas: Pieza[] }
  | { tipo: 'grupo'; titulo: string; piezas: Pieza[] }
  | { tipo: 'repite'; vacia: string; grupos: { i: number; piezas: Pieza[] }[] }
  | { tipo: 'pestanas'; pestanas: { titulo: string; piezas: Pieza[] }[] }
  | { tipo: 'separador' }
);
export type CuerpoVista =
  | { forma: 'pequeno' | 'orbe' }
  | { forma: 'texto'; texto: string }
  | { forma: 'emoji'; emoji: string }
  | { forma: 'balanza'; izquierda: number; derecha: number; nombreIzquierda: string; nombreDerecha: string; textoIzquierda: string; textoDerecha: string }
  | { forma: 'montones'; montones: { valor: number; etiqueta: string; texto: string }[] }
  | { forma: 'medidor'; valor: number; max: number; parte: number; texto: string }
  | { forma: 'dado'; valor: number }
  | { forma: 'reloj'; crono: string; parte: number; enMarcha: boolean };
export interface Vista { nombre: string; icono: string; piezas: Pieza[]; cuerpo: CuerpoVista; fallos: string[] }
export interface Toque { que: 'pulsa' | 'mas' | 'menos' | 'pon' | 'toca' | 'marca' | 'quita' | 'envia' | 'alterna' | 'reinicia' | 'tira' | 'juega' | 'dice' | 'ente' | 'otra'; valor?: Valor; i?: number; sobre?: string; valores?: Record<string, Valor> }

export const LIMITES: Record<string, number>;
export const TONOS: Tono[];
export const CUERPOS: string[];
export const TIPOS_PIEZA: string[];
export class FormulaError extends Error {}
export function compila(entrada: unknown): { ok: boolean; invento: Invento | null; errores: { donde: string; mensaje: string }[] };
export function estadoInicial(inv: Invento): Estado;
export function estrena(inv: Invento, opciones?: Opciones): Estado;
export function estadoValido(inv: Invento, v: unknown): Estado;
export function hereda(inv: Invento, viejo: Estado): Estado;
/** Los campos que llevan las filas de una lista, con su valor vacío. */
export function camposDe(inv: Invento, lista: string): Record<string, Valor>;
export function completa(filas: Valor[], modelo: Record<string, Valor>): Valor[];
export function ejecuta(inv: Invento, estado: Estado, que: string | unknown[], opciones?: Opciones): Resultado;
export function toca(inv: Invento, estado: Estado, clave: string, ev: Toque, opciones?: Opciones): Resultado;
export function llega(inv: Invento, estado: Estado, efecto: Extract<Efecto, { tipo: 'trae' }>, tanda: { filas: Valor[]; van: string }, opciones?: Opciones): Resultado;
export function tic(inv: Invento, estado: Estado, opciones?: Opciones): { estado: Estado; efectos: Efecto[]; cambiado: boolean };
export function proximo(inv: Invento, estado: Estado): number | null;
export function vista(inv: Invento, estado: Estado, opciones?: Opciones): Vista;
export function lee(inv: Invento, estado: Estado, opciones?: Opciones): string[];
export function duracion(segundos: number): string;
export function enTexto(v: unknown): string;
export function numero(v: unknown): number;
