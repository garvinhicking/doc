import type { Point } from './geometry';
import { type Kind, isChild } from './look';
import type { Rng } from './rng';

export type ObstacleId = 'cigarette' | 'pipe' | 'longBeard' | 'bubblegum' | 'lollipop' | 'duck' | 'spaghetti';

export interface ObstacleSpec {
  /** Where a finger can grab it, in face coordinates. */
  grab: { x: number; y: number; r: number };
  /** Distance to pull until it comes loose; `null` if pulling does not help. */
  distance: number | null;
  fits: (kind: Kind) => boolean;
}

const anyone = (): boolean => true;
const adult = (kind: Kind): boolean => !isChild(kind);

export const OBSTACLES: Record<ObstacleId, ObstacleSpec> = {
  cigarette: { grab: { x: 130, y: 585, r: 130 }, distance: 120, fits: adult },
  pipe: { grab: { x: 110, y: 620, r: 150 }, distance: 140, fits: adult },
  longBeard: { grab: { x: 0, y: 640, r: 0 }, distance: null, fits: (kind) => kind === 'man' },
  bubblegum: { grab: { x: 0, y: 580, r: 185 }, distance: 170, fits: anyone },
  lollipop: { grab: { x: 0, y: 580, r: 180 }, distance: 160, fits: anyone },
  duck: { grab: { x: 0, y: 570, r: 180 }, distance: 190, fits: anyone },
  spaghetti: { grab: { x: 0, y: 640, r: 150 }, distance: 300, fits: anyone },
};

export interface Obstacle {
  id: ObstacleId;
  /** 0..1 until it is gone: taps, pull or shave. */
  progress: number;
  pull: Point;
  /** The bubble has burst and sticks to the face. */
  burst: boolean;
}

const CHANCE = 0.45;

export function pickObstacle(rng: Rng, kind: Kind, previous: ObstacleId | null): Obstacle | null {
  if (!rng.chance(CHANCE)) return null;
  const ids = (Object.keys(OBSTACLES) as ObstacleId[]).filter((id) => OBSTACLES[id].fits(kind) && id !== previous);
  return createObstacle(rng.pick(ids));
}

export const createObstacle = (id: ObstacleId): Obstacle => ({ id, progress: 0, pull: { x: 0, y: 0 }, burst: false });

export function isOnObstacle(obstacle: { readonly id: ObstacleId }, face: Point): boolean {
  const { x, y, r } = OBSTACLES[obstacle.id].grab;
  return Math.hypot(face.x - x, face.y - y) < r;
}
