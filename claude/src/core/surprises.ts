import type { Point } from './geometry';
import type { Rng } from './rng';

/** Things that go wrong in the middle of a treatment. */
export const SURPRISE_IDS = ['blackout', 'germs', 'hiccups'] as const;
export type SurpriseId = (typeof SURPRISE_IDS)[number];

export interface LooseGerm {
  caught: boolean;
  /** Fixes its path. */
  phase: number;
  pace: number;
}

export interface Surprise {
  id: SurpriseId;
  stage: 'waiting' | 'running' | 'over';
  /** Finished treatment steps before it starts. */
  steps: number;
  startedAt: number;
  /** Swallows that are still needed. */
  left: number;
  /** The next swallow only counts from here on, after another hiccup. */
  nextAt: number;
  germs: LooseGerm[];
}

export const FIRST_SURPRISE_PATIENT = 3;
const CHANCE = 0.6;
export const GERM_RADIUS = 85;
/** Loose germs and hiccups end by themselves. */
export const SURPRISE_SECONDS: Record<SurpriseId, number> = { blackout: Infinity, germs: 16, hiccups: 22 };
/** Time to read the fact about a healed tooth first. */
export const FACT_PAUSE = 4.5;
export const HICCUP_BEAT = 1.9;
const HICCUP_LENGTH = 0.3;

export function createSurprise(rng: Rng, id: SurpriseId): Surprise {
  const germs = id === 'germs' ? Array.from({ length: rng.int(3, 4) }, (_, i): LooseGerm => ({ caught: false, phase: i * 1.7 + rng.range(0, 1), pace: rng.range(0.8, 1.15) })) : [];
  return { id, stage: 'waiting', steps: rng.int(1, 4), startedAt: 0, left: 2, nextAt: 0, germs };
}

export function drawSurprise(rng: Rng, patientNumber: number, last: SurpriseId | null): Surprise | null {
  if (patientNumber < FIRST_SURPRISE_PATIENT || !rng.chance(CHANCE)) return null;
  return createSurprise(rng, rng.pick(SURPRISE_IDS.filter((id) => id !== last)));
}

/** Where a germ runs, in face coordinates: across forehead, eyes and nose, never in the mouth. */
export function germAt(germ: Readonly<LooseGerm>, age: number): Point {
  const t = age * germ.pace;
  return { x: Math.sin(t * 0.95 + germ.phase * 2.1) * 250, y: 325 + Math.sin(t * 1.4 + germ.phase * 3.3) * 135 };
}

/** The nearest loose germ under a finger, or -1. */
export function germUnder(surprise: Surprise | null, face: Point, time: number): number {
  if (surprise?.id !== 'germs' || surprise.stage !== 'running') return -1;
  let [best, reach] = [-1, GERM_RADIUS];
  surprise.germs.forEach((germ, i) => {
    const p = germAt(germ, time - surprise.startedAt);
    const d = Math.hypot(face.x - p.x, face.y - p.y);
    if (!germ.caught && d < reach) [best, reach] = [i, d];
  });
  return best;
}

/** How far the head jumps up, 0..1. */
export function hiccup(surprise: Surprise | null, time: number): number {
  if (surprise?.id !== 'hiccups' || surprise.stage !== 'running') return 0;
  const t = (time - surprise.startedAt) % HICCUP_BEAT;
  return t < HICCUP_LENGTH ? Math.sin((t / HICCUP_LENGTH) * Math.PI) : 0;
}
