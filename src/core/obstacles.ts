import type { Point } from './geometry';
import { type Kind, isChild } from './look';
import type { Rng } from './rng';

export type ObstacleId = 'cigarette' | 'pipe' | 'longBeard' | 'bubblegum' | 'lollipop' | 'duck' | 'spaghetti' | 'bone' | 'horn' | 'candyfloss' | 'marshmallow' | 'snorkel';

export interface ObstacleSpec {
  /** Circles where a finger can grab it, in face coordinates. */
  grab: readonly (readonly [x: number, y: number, r: number])[];
  /** Distance to pull until it comes loose; `null` if pulling does not help. */
  distance: number | null;
  fits: (kind: Kind) => boolean;
}

const anyone = (): boolean => true;
const adult = (kind: Kind): boolean => !isChild(kind);

export const OBSTACLES: Record<ObstacleId, ObstacleSpec> = {
  cigarette: { grab: [[130, 585, 130]], distance: 120, fits: adult },
  pipe: { grab: [[110, 620, 150]], distance: 140, fits: adult },
  longBeard: { grab: [[0, 580, 200], [0, 700, 170]], distance: null, fits: (kind) => kind === 'man' },
  bubblegum: { grab: [[0, 580, 185]], distance: 170, fits: anyone },
  lollipop: { grab: [[0, 565, 165], [35, 720, 70], [48, 830, 70]], distance: 160, fits: anyone },
  duck: { grab: [[-20, 580, 170], [80, 490, 95], [190, 495, 60]], distance: 190, fits: anyone },
  spaghetti: { grab: [[0, 620, 130], [40, 735, 90]], distance: 220, fits: anyone },
  horn: { grab: [[40, 580, 150], [200, 560, 100]], distance: 170, fits: anyone },
  /** Sugar: melts away in water as well. */
  candyfloss: { grab: [[0, 600, 210]], distance: 190, fits: anyone },
  marshmallow: { grab: [[0, 580, 170]], distance: 200, fits: anyone },
  snorkel: { grab: [[0, 570, 130], [220, 440, 120]], distance: 170, fits: anyone },
  /** Only the dinosaur brings its own bone. */
  bone: { grab: [[0, 556, 110], [-185, 556, 95], [185, 556, 95]], distance: 190, fits: () => false },
};

export interface Obstacle {
  id: ObstacleId;
  /** 0..1 until it is gone: taps, pull or shave. */
  progress: number;
  pull: Point;
  /** The bubble has burst and sticks to the face. */
  burst: boolean;
  /** Burst during this very pull; the finger has to let go before peeling. */
  held: boolean;
}

/** Pull that makes the bubble burst. */
export const BURST_PULL = 110;
const CHANCE = 0.45;

export function pickObstacle(rng: Rng, kind: Kind, previous: ObstacleId | null): Obstacle | null {
  if (!rng.chance(CHANCE)) return null;
  const ids = (Object.keys(OBSTACLES) as ObstacleId[]).filter((id) => OBSTACLES[id].fits(kind) && id !== previous);
  // Only men can have it, so they get it more often.
  if (ids.includes('longBeard')) ids.push('longBeard', 'longBeard');
  return createObstacle(rng.pick(ids));
}

export const createObstacle = (id: ObstacleId): Obstacle => ({ id, progress: 0, pull: { x: 0, y: 0 }, burst: false, held: false });

export function isOnObstacle(obstacle: { readonly id: ObstacleId }, face: Point): boolean {
  return OBSTACLES[obstacle.id].grab.some(([x, y, r]) => Math.hypot(face.x - x, face.y - y) < r);
}
