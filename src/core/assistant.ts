import type { Point } from './geometry';
import { mouthShape } from './geometry';

/** Things the second player holds while the first one treats. */
export const HELPER_IDS = ['teddy', 'sucker'] as const;
export type HelperId = (typeof HELPER_IDS)[number];

export interface Helper {
  id: HelperId;
  pos: Point;
  held: boolean;
  /** It is doing some good right now. */
  working: boolean;
}

/** Resting places beside the neck, in scene coordinates. */
export const HELPER_HOME: Record<HelperId, Point> = { teddy: { x: -318, y: 770 }, sucker: { x: 292, y: 700 } };
/** Where to grab them there; the sucker hangs below the tip of its trunk. */
const HELPER_GRAB: Record<HelperId, Point> = { teddy: HELPER_HOME.teddy, sucker: { x: 316, y: 775 } };
const HELPER_RADIUS = 78;
/** Treatment is this much faster with help. */
export const TEAM_BONUS = 1.35;

export const createHelpers = (): Helper[] => HELPER_IDS.map((id) => ({ id, pos: { ...HELPER_HOME[id] }, held: false, working: false }));

export function helperAt(helpers: readonly { readonly id: HelperId; readonly held: boolean }[], p: Point): HelperId | null {
  return helpers.find(({ id, held }) => !held && Math.hypot(p.x - HELPER_GRAB[id].x, p.y - HELPER_GRAB[id].y) < HELPER_RADIUS)?.id ?? null;
}

/** Whether it helps at this point of the face. */
export function helps(id: HelperId, face: Point, open: number): boolean {
  if (id === 'teddy') return Math.abs(face.x) < 330 && face.y > 90 && face.y < 770;
  const mouth = mouthShape(open);
  return open > 0.5 && Math.abs(face.x) < mouth.halfWidth + 25 && face.y > mouth.topY - 25 && face.y < mouth.bottomY + 40;
}
