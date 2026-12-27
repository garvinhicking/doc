import type { Point } from './geometry';
import { mouthShape } from './geometry';

/** Things the second player holds while the first one treats. */
export const HELPER_IDS = ['teddy', 'sucker'] as const;
export type HelperId = (typeof HELPER_IDS)[number];

export interface Helper {
  id: HelperId;
  pos: Point;
  held: boolean;
  /** 1 while it is being moved, fades when it is only parked. */
  energy: number;
  /** The assisting player was called to it. */
  wanted: boolean;
  /** It is doing some good right now. */
  working: boolean;
}

/** Resting places beside the neck, in scene coordinates. */
export const HELPER_HOME: Record<HelperId, Point> = { teddy: { x: -318, y: 770 }, sucker: { x: 250, y: 700 } };
/** Where to grab them there; the sucker hangs below the tip of its trunk. */
const HELPER_GRAB: Record<HelperId, Point> = { teddy: HELPER_HOME.teddy, sucker: { x: 286, y: 778 } };
const HELPER_RADIUS = 78;
const HELPER_ZONE = 135;
const BESIDE_FACE = 265;
/** Treatment is this much faster with help. */
export const TEAM_BONUS = 1.35;

export const createHelpers = (): Helper[] => HELPER_IDS.map((id) => ({ id, pos: { ...HELPER_HOME[id] }, held: false, energy: 0, wanted: false, working: false }));

/** Movement that charges it fully, and how long that lasts. */
export const HELPER_STROKE = 160;
export const HELPER_SECONDS = 1.1;
/** Fear or saliva from which the assistant is called. */
export const HELPER_CALL = 0.35;

export function helperAt(helpers: readonly { readonly id: HelperId; readonly held: boolean }[], p: Point): HelperId | null {
  // Beside the face a near miss counts too, so it never becomes a stray tool touch.
  const reach = Math.abs(p.x) > BESIDE_FACE ? HELPER_ZONE : HELPER_RADIUS;
  return helpers.find(({ id, held }) => !held && Math.hypot(p.x - HELPER_GRAB[id].x, p.y - HELPER_GRAB[id].y) < reach)?.id ?? null;
}

/** Whether it helps at this point of the face. */
export function helps(id: HelperId, face: Point, open: number): boolean {
  const mouth = mouthShape(open);
  // Cheeks and forehead, not in front of the teeth.
  if (id === 'teddy') return Math.abs(face.x) < 330 && face.y > 90 && face.y < 700 && !(Math.abs(face.x) < mouth.halfWidth - 40 && face.y > mouth.topY && face.y < mouth.bottomY);
  return open > 0.5 && Math.abs(face.x) < mouth.halfWidth + 25 && face.y > mouth.topY - 25 && face.y < mouth.bottomY + 40;
}
