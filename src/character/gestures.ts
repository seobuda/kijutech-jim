// Gestos: animaciones de cuerpo con duración. Cada gesto es una función del progreso que
// devuelve valores de pose; el animador los mezcla con un "envelope" de entrada/salida.
import type { Pose } from './pose';

export const GESTOS = [
  'saludar',
  'asentir',
  'negar',
  'encogerse',
  'señalar',
  'celebrar',
  'pensar',
  'teclear',
] as const;
export type Gesto = (typeof GESTOS)[number];

export interface GestureDef {
  /** Duración en segundos (en los gestos en bucle, duración de un ciclo). */
  duration: number;
  loop?: boolean;
  /** p: progreso 0..1, s: segundos desde el inicio */
  pose: (p: number, s: number) => Partial<Pose>;
}

const TAU = Math.PI * 2;
/** Pose de brazos para teclear: antebrazos hacia dentro, a la altura de la cintura. */
export const TYPING_ARMS: Partial<Pose> = {
  armL_sh: 14,
  armL_el: -72,
  armL_hand: -10,
  armR_sh: 14,
  armR_el: -72,
  armR_hand: -10,
};

export const GESTURES: Record<Gesto, GestureDef> = {
  saludar: {
    duration: 2.2,
    pose: (_p, s) => ({
      armR_sh: 115,
      armR_el: 55 + 25 * Math.sin(s * TAU * 2.2),
      armR_hand: 10 * Math.sin(s * TAU * 2.2 + 0.6),
      headRot: -5,
      mouthSmile: 1,
      mouthOpen: 0.25,
      browL_y: -6,
      browR_y: -6,
    }),
  },
  asentir: {
    duration: 1.5,
    pose: (_p, s) => {
      const n = Math.max(0, Math.sin(s * TAU * 2));
      return { headY: 9 * n, pupilY: 0.15 + 0.4 * n, pupilX: 0.001, bodyRot: 0 };
    },
  },
  negar: {
    duration: 1.6,
    pose: (_p, s) => {
      const n = Math.sin(s * TAU * 2);
      return { headX: 9 * n, headRot: 6 * n, pupilX: -0.6 * n, pupilY: 0.05, mouthSmile: -0.2 };
    },
  },
  encogerse: {
    duration: 1.8,
    pose: () => ({
      armL_sh: 38,
      armL_el: 85,
      armL_hand: 20,
      armR_sh: 38,
      armR_el: 85,
      armR_hand: 20,
      headY: 7,
      headRot: 8,
      browL_y: -12,
      browR_y: -12,
      browL_rot: -8,
      browR_rot: -8,
      mouthSmile: -0.15,
      mouthX: 6,
      mouthW: 16,
    }),
  },
  señalar: {
    duration: 2.2,
    pose: (_p, s) => ({
      armR_sh: 92 + 3 * Math.sin(s * TAU * 1.5),
      armR_el: 4,
      armR_hand: 0,
      handR_point: 1,
      headRot: -6,
      headX: 4,
      pupilX: 0.9,
      pupilY: 0.1,
      browR_y: -6,
    }),
  },
  celebrar: {
    duration: 2.0,
    pose: (_p, s) => {
      const jump = Math.max(0, Math.sin(s * TAU * 1.6));
      const wave = 12 * Math.sin(s * TAU * 3);
      return {
        rootY: -26 * jump, // relativo: se suma a la base (ver animator)
        armL_sh: 136 + wave,
        armL_el: 8,
        armR_sh: 136 - wave,
        armR_el: 8,
        legL_hip: 4 + 8 * jump,
        legR_hip: 4 + 8 * jump,
        legL_knee: -2 - 14 * jump,
        legR_knee: -2 - 14 * jump,
        mouthSmile: 1,
        mouthOpen: 0.55,
        mouthW: 26,
        browL_y: -10,
        browR_y: -10,
        blush: 0.9,
        lidL: 0,
        lidR: 0,
      };
    },
  },
  pensar: {
    duration: 2.8,
    pose: (_p, s) => ({
      armR_sh: -35,
      armR_el: -133,
      armR_hand: -20 + 4 * Math.sin(s * TAU),
      headRot: 8,
      pupilX: 0.6,
      pupilY: -0.8,
      browL_y: -9,
      browL_rot: -10,
      browR_y: 2,
      browR_rot: 8,
      mouthSmile: -0.1,
      mouthW: 12,
      mouthX: 8,
    }),
  },
  teclear: {
    duration: 1,
    loop: true,
    pose: (_p, s) => ({
      ...TYPING_ARMS,
      armL_el: -72 + 9 * Math.sin(s * TAU * 3.1),
      armR_el: -72 + 9 * Math.sin(s * TAU * 3.1 + 2.2),
      armL_hand: -10 + 12 * Math.max(0, Math.sin(s * TAU * 6.2)),
      armR_hand: -10 + 12 * Math.max(0, Math.sin(s * TAU * 6.2 + 1.7)),
      headRot: 2 * Math.sin(s * TAU * 0.4),
      headY: 4,
      pupilY: 0.7,
      pupilX: 0.25 * Math.sin(s * TAU * 0.5),
      browL_rot: 4,
      browR_rot: 4,
      mouthW: 14,
      mouthSmile: 0.2,
    }),
  },
};

/** Claves que se interpretan como desplazamiento relativo (se suman a la base). */
export const RELATIVE_KEYS = new Set<keyof Pose>(['rootY', 'rootX']);
