// El ente piensa aquí, en un hilo aparte: ni su cuerpo ni los dedos esperan. Solo los juegos en los que hay que mirar lejos.
import ajedrez from '../../../shared/inventos/juegos/ajedrez.js';
import damas from '../../../shared/inventos/juegos/damas.js';

const JUEGOS: Record<string, { piensa: (partida: unknown, nivel: number, texto: string) => string }> = { ajedrez, damas };
self.onmessage = ({ data }: MessageEvent<{ n: number; juego: string; texto: string; nivel: number }>) => {
  let jugada = '';
  try {
    jugada = JUEGOS[data.juego].piensa(JSON.parse(data.texto), data.nivel, data.texto);
  } catch {
    /* sin jugada: la piensa quien la ha pedido */
  }
  self.postMessage({ n: data.n, jugada });
};
