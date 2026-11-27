// Pose del esqueleto de Mark. Todos los valores son numéricos para poder interpolarlos.
// Convención de lados: "L" = lado izquierdo de la pantalla, "R" = derecho.
// Brazos y piernas usan convención espejo: ángulo positivo = hacia fuera del cuerpo.

export interface Pose {
  rootX: number; // posición de la pelvis en el escenario
  rootY: number;
  scale: number;
  bodyRot: number; // inclinación del torso (grados)
  headRot: number;
  headX: number;
  headY: number;
  headTurn: number; // giro de cabeza -1 (mira a la izquierda) .. 1 (a la derecha)
  // Brazos: hombro, codo, mano (grados, positivo = hacia fuera)
  armL_sh: number;
  armL_el: number;
  armL_hand: number;
  armR_sh: number;
  armR_el: number;
  armR_hand: number;
  handL_point: number; // 0 = mano abierta, 1 = dedo índice señalando
  handR_point: number;
  // Piernas: cadera y rodilla
  legL_hip: number;
  legL_knee: number;
  legR_hip: number;
  legR_knee: number;
  // Cara
  eyeL_open: number; // 0 cerrado .. 1 abierto
  eyeR_open: number;
  eyeScale: number; // tamaño de los ojos (sorpresa)
  lidL: number; // párpado superior bajado 0..1
  lidR: number;
  pupilX: number; // -1..1
  pupilY: number;
  browL_y: number; // desplazamiento vertical (negativo = sube)
  browR_y: number;
  browL_rot: number; // positivo = extremo interior baja (enfado/concentración)
  browR_rot: number;
  mouthW: number;
  mouthOpen: number; // 0..1
  mouthSmile: number; // -1 triste .. 1 sonrisa
  mouthX: number; // desplazamiento lateral (pensativo)
  blush: number; // 0..1
}

export const BASE_POSE: Pose = {
  rootX: 200,
  rootY: 440,
  scale: 1,
  bodyRot: 0,
  headRot: 0,
  headX: 0,
  headY: 0,
  headTurn: 0,
  armL_sh: 17,
  armL_el: -6,
  armL_hand: 0,
  armR_sh: 17,
  armR_el: -6,
  armR_hand: 0,
  handL_point: 0,
  handR_point: 0,
  legL_hip: 4,
  legL_knee: -2,
  legR_hip: 4,
  legR_knee: -2,
  eyeL_open: 1,
  eyeR_open: 1,
  eyeScale: 1,
  lidL: 0.08,
  lidR: 0.08,
  pupilX: 0,
  pupilY: 0,
  browL_y: 0,
  browR_y: 0,
  browL_rot: 0,
  browR_rot: 0,
  mouthW: 22,
  mouthOpen: 0,
  mouthSmile: 0.55,
  mouthX: 0,
  blush: 0.35,
};

export type PoseKey = keyof Pose;
export const POSE_KEYS = Object.keys(BASE_POSE) as PoseKey[];

export function clonePose(p: Pose): Pose {
  return { ...p };
}
