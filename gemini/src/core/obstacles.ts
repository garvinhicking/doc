import { MOUTH_AIM_CENTER } from './practiceRoom';
import type { Prng } from './prng';
import { clamp, distanceBetween, type Vec2 } from './types';

export const ADULT_EXTRA_OBSTACLES = ['cigarette', 'bubble-pipe'] as const;

export const KID_FRIENDLY_OBSTACLES = [
  'bubblegum',
  'giant-lollipop',
  'party-horn',
  'endless-spaghetti',
  'cotton-candy-beard',
  'marshmallow',
] as const;

export const ALL_MOUTH_OBSTACLES = [
  ...ADULT_EXTRA_OBSTACLES,
  'long-beard',
  ...KID_FRIENDLY_OBSTACLES,
] as const;

export type MouthObstacleKind = (typeof ALL_MOUTH_OBSTACLES)[number];

export interface MouthObstacle {
  readonly kind: MouthObstacleKind;
  readonly label: string;
  readonly isAdultExtra: boolean;
  readonly requiresShaver: boolean;
  /** 0 = untouched, 1 = fully removed. */
  readonly progress: number;
  readonly removed: boolean;
  readonly anchor: Vec2;
}

export const OBSTACLE_HIT_RADIUS_PX = 165;

const OBSTACLE_LABELS: Record<MouthObstacleKind, string> = {
  cigarette: 'Zigarette',
  'bubble-pipe': 'Seifenblasen-Pfeife',
  'long-beard': 'Langer Bart',
  bubblegum: 'Kaugummi-Blase',
  'giant-lollipop': 'Riesen-Lutscher',
  'party-horn': 'Party-Tröte',
  'endless-spaghetti': 'Endlos-Spaghetti',
  'cotton-candy-beard': 'Zuckerwatte-Bart',
  marshmallow: 'Riesen-Marshmallow',
};

export function isAdultExtraObstacle(kind: MouthObstacleKind): boolean {
  return kind === 'cigarette' || kind === 'bubble-pipe';
}

export function createMouthObstacle(kind: MouthObstacleKind): MouthObstacle {
  return {
    kind,
    label: OBSTACLE_LABELS[kind],
    isAdultExtra: isAdultExtraObstacle(kind),
    requiresShaver: kind === 'long-beard',
    progress: 0,
    removed: false,
    anchor: {
      x: MOUTH_AIM_CENTER.x + (kind === 'cigarette' || kind === 'bubble-pipe' ? 88 : 0),
      y: MOUTH_AIM_CENTER.y + (kind === 'long-beard' ? 42 : 8),
    },
  };
}

export interface GenerateObstacleOptions {
  readonly isAdult: boolean;
  readonly allowAdultExtras: boolean;
  readonly hasLongBeard: boolean;
  readonly spawnProbability?: number;
}

/**
 * Generates an optional mouth obstacle respecting the parent's `allowAdultExtras` toggle.
 * If the patient already has `beardStyle === 'long-beard'`, always attaches the `long-beard` obstacle.
 */
export function generateMouthObstacle(
  prng: Prng,
  options: GenerateObstacleOptions,
): MouthObstacle | null {
  if (options.hasLongBeard) {
    return createMouthObstacle('long-beard');
  }

  const probability = options.spawnProbability ?? 0.62;
  if (!prng.chance(probability)) {
    return null;
  }

  const pool: MouthObstacleKind[] = [...KID_FRIENDLY_OBSTACLES];
  if (options.isAdult && options.allowAdultExtras) {
    pool.push(...ADULT_EXTRA_OBSTACLES);
  }

  return createMouthObstacle(prng.pick(pool));
}

export function hitTestMouthObstacle(
  obstacle: MouthObstacle | null,
  point: Vec2,
): boolean {
  if (!obstacle || obstacle.removed) return false;
  return distanceBetween(point, obstacle.anchor) <= OBSTACLE_HIT_RADIUS_PX;
}

/**
 * Advances obstacle removal by a normalized delta (0..1).
 * For non-shaver items, a confident pull or tap removes them quickly for 4–8 year olds.
 */
export function advanceObstacleRemoval(
  obstacle: MouthObstacle,
  deltaProgress: number,
): MouthObstacle {
  if (obstacle.removed || !Number.isFinite(deltaProgress) || deltaProgress <= 0) {
    return obstacle;
  }
  const progress = clamp(obstacle.progress + deltaProgress, 0, 1);
  return {
    ...obstacle,
    progress,
    removed: progress >= 1,
  };
}
