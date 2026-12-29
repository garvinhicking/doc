import type { Point } from './geometry';
import type { Look } from './look';
import type { Rng } from './rng';

/** Little rituals before the treatment, in the order the help suggests them. */
export const GREETING_IDS = ['hat', 'shades', 'pat', 'highfive'] as const;
export type GreetingId = (typeof GREETING_IDS)[number];
export const GREETING_STYLES = 3;

export interface Greeting {
  id: GreetingId;
  /** Which hat or which glasses. */
  style: number;
  /** 0..1 from taps and strokes. */
  progress: number;
  pull: Point;
  done: boolean;
}

/** Work left on a lamp when the patient sits down. */
/** What has to be done before every treatment, and a look around with the mirror. */
export const SETUPS = ['lamps', 'bib', 'mirror'] as const;
export type Setup = (typeof SETUPS)[number];
export type LampChore = 'none' | 'switch' | 'aim' | 'both';
export interface Preparation {
  lamps: readonly LampChore[];
  greetings: Greeting[];
}

/** Circles to touch, in face coordinates; the raised hand does not follow the head. */
export const GREETING_SPOTS: Record<GreetingId, readonly (readonly [x: number, y: number, r: number])[]> = {
  hat: [[0, 190, 150], [-150, 215, 115], [150, 215, 115]],
  shades: [[-105, 330, 105], [105, 330, 105]],
  pat: [[0, 200, 170], [-150, 230, 120], [150, 230, 120]],
  highfive: [[405, 500, 140]],
};
/** Distance to pull hat or glasses until they come off. */
export const PULL_OFF = 150;
/** Length of all strokes that calm a patient. */
export const STROKE_LENGTH = 1300;
/** Answers of the patient on the way. */
export const STROKES = 6;
export const TAP_PROGRESS: Record<GreetingId, number> = { hat: 0.5, shades: 0.5, pat: 0.25, highfive: 1 };

export const isPulled = (id: GreetingId): boolean => id === 'hat' || id === 'shades';

export function greetingAt(greetings: readonly { readonly id: GreetingId; readonly done: boolean }[], face: Point, scene: Point): GreetingId | null {
  // Glasses lie on top of hat and head.
  for (const { id, done } of [...greetings].sort((a, b) => Number(b.id === 'shades') - Number(a.id === 'shades'))) {
    const p = id === 'highfive' ? scene : face;
    if (!done && GREETING_SPOTS[id].some(([x, y, r]) => Math.hypot(p.x - x, p.y - y) < r)) return id;
  }
  return null;
}

const fits = (id: GreetingId, { guise }: Pick<Look, 'guise'>): boolean =>
  id === 'hat' ? guise === null : id === 'shades' ? guise !== 'hero' && guise !== 'pirate' : true;

const WORK: Record<LampChore, number> = { none: 0, switch: 1, aim: 1, both: 2 };
export const lampWork = (lamps: readonly LampChore[]): number => lamps.reduce((sum, chore) => sum + WORK[chore], 0);

export const createGreeting = (rng: Rng, id: GreetingId): Greeting => ({ id, style: rng.int(0, GREETING_STYLES - 1), progress: 0, pull: { x: 0, y: 0 }, done: false });

/** The first patient teaches the full routine. */
export const FULL_ROUTINE: Preparation = { lamps: ['both', 'both', 'both'], greetings: [] };

/** The less there is to do on the lamps, the more greetings there are. */
export function prepare(rng: Rng, look: Pick<Look, 'guise'>, previous: readonly { readonly id: GreetingId }[]): Preparation {
  const open = rng.pick([1, 1, 2, 2, 3]);
  const lamps = rng.shuffle<LampChore>([0, 1, 2].map((i) => (i === 0 ? 'both' : i < open ? rng.pick<LampChore>(['switch', 'aim', 'both']) : 'none')));
  const work = lampWork(lamps);
  const count = work <= 3 ? rng.int(1, 2) : work <= 5 ? 1 : 0;
  const last = previous.map((g) => g.id);
  const fitting = rng.shuffle(GREETING_IDS.filter((id) => id !== last[0] && fits(id, look)));
  // New ones first; a repeated one only if nothing else fits.
  const fresh = fitting.filter((id) => !last.includes(id));
  const chosen = (fresh.length ? fresh : fitting).slice(0, count);
  const greetings = GREETING_IDS.filter((id) => chosen.includes(id)).map((id) => createGreeting(rng, id));
  return { lamps, greetings };
}
