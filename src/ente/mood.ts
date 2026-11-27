// Ánimo según la hora: por la noche se mueve más despacio, brilla menos (y gasta menos), toma un
// tono azulado y entorna un poco los ojos; por la mañana va algo más vivo.
import type { Entity } from './entity';

export interface Mood {
  speed: number;
  bright: number;
  sleepy: number;
  tint?: string;
  tintAmount?: number;
}

export const MOODS: Record<string, Mood> = {
  mañana: { speed: 1.12, bright: 1, sleepy: 0 },
  dia: { speed: 1, bright: 1, sleepy: 0 },
  tarde: { speed: 0.88, bright: 0.88, sleepy: 0.05, tint: '#ffa44f', tintAmount: 0.14 },
  noche: { speed: 0.62, bright: 0.68, sleepy: 0.2, tint: '#6f8cff', tintAmount: 0.32 },
};

export function moodForHour(h: number): string {
  if (h >= 7 && h < 12) return 'mañana';
  if (h >= 12 && h < 20) return 'dia';
  if (h >= 20 && h < 23) return 'tarde';
  return 'noche';
}

/** Aplica el ánimo de la hora y lo revisa cada minuto. Devuelve una función para forzar uno. */
export function setupMood(entity: Entity) {
  let forced: string | null = null;
  const apply = () => {
    const name = forced ?? moodForHour(new Date().getHours());
    if (name !== entity.mood.name || forced) entity.setMood(name, MOODS[name]);
  };
  entity.mood.name = '';
  apply();
  setInterval(apply, 60_000);
  return (name: string | null) => {
    forced = name;
    apply();
  };
}
