/**
 * Shared geometry of the patient. Scene origin is the top centre of the screen, the scene is 1000 units high.
 * Face coordinates equal scene coordinates while the head is at rest.
 */
export interface Point {
  x: number;
  y: number;
}

export interface HeadPose {
  x: number;
  y: number;
  /** Radians, rotation around NECK. */
  angle: number;
}

export const NECK: Point = { x: 0, y: 800 };
export const EYES: readonly Point[] = [{ x: -118, y: 318 }, { x: 118, y: 318 }];
export const EYE_RADIUS = 72;
export const NOSE: Point = { x: 0, y: 428 };
export const NOSE_RADIUS = 52;
export const MOUTH_TARGET: Point = { x: 0, y: 625 };

const LIP_TOP = 502;
/** Distance the jaw travels between closed and wide open. */
export const JAW_TRAVEL = 205;
export const MOUTH_HALF_WIDTH = 232;
export const TOOTH_COUNT = 16;
/** Widths from the centre outwards. */
const TOOTH_WIDTHS = [62, 54, 47, 40];
const TOOTH_HEIGHTS = [84, 78, 72, 64];

export interface ToothBox {
  x: number;
  y: number;
  width: number;
  height: number;
  upper: boolean;
}

export const isUpper = (tooth: number): boolean => tooth < TOOTH_COUNT / 2;

/** Centre and size of a tooth in face coordinates. Teeth 0-7 are the upper row, 8-15 the lower row, left to right. */
export function toothBox(tooth: number, open: number): ToothBox {
  const upper = isUpper(tooth);
  const column = tooth % 8;
  const side = column < 4 ? -1 : 1;
  const rank = column < 4 ? 3 - column : column - 4;
  const squeeze = upper ? 1 : 0.9;
  let x = 0;
  for (let i = 0; i < rank; i++) x += TOOTH_WIDTHS[i]!;
  const width = TOOTH_WIDTHS[rank]! * squeeze;
  const height = TOOTH_HEIGHTS[rank]! * (upper ? 1 : 0.86);
  const bend = rank * rank * 3.2;
  const y = upper ? LIP_TOP + 22 + bend + height / 2 : LIP_TOP + 48 + open * JAW_TRAVEL - bend - height / 2 + 14;
  return { x: side * (x * squeeze + width / 2), y, width, height, upper };
}

/** Mouth opening as corner and lip positions in face coordinates. */
export function mouthShape(open: number) {
  return {
    halfWidth: MOUTH_HALF_WIDTH * (0.62 + 0.38 * open),
    cornerY: LIP_TOP + 44 + open * 52,
    topY: LIP_TOP + 42 * (1 - open),
    bottomY: LIP_TOP + 52 + open * (JAW_TRAVEL + 18),
  };
}

export function toFace(p: Point, head: HeadPose): Point {
  const dx = p.x - head.x - NECK.x;
  const dy = p.y - head.y - NECK.y;
  const c = Math.cos(-head.angle);
  const s = Math.sin(-head.angle);
  return { x: NECK.x + dx * c - dy * s, y: NECK.y + dx * s + dy * c };
}

export function toScenePoint(p: Point, head: HeadPose): Point {
  const dx = p.x - NECK.x;
  const dy = p.y - NECK.y;
  const c = Math.cos(head.angle);
  const s = Math.sin(head.angle);
  return { x: NECK.x + head.x + dx * c - dy * s, y: NECK.y + head.y + dx * s + dy * c };
}

export type Contact =
  | { kind: 'tooth'; tooth: number }
  | { kind: 'mouth' }
  | { kind: 'eye'; eye: number }
  | { kind: 'nose' }
  | { kind: 'skin' }
  | { kind: 'none' };

export const OPEN_ENOUGH = 0.7;
const TOOTH_REACH = 20;
/** Sick teeth attract the tip from further away, so a finger right on the tooth works too. */
const SICK_REACH = 55;

/** What a point in face coordinates touches. `prefer` wins over neighbours when it is within reach. */
export function contactAt(p: Point, open: number, tongueOut: number, prefer: readonly number[] = []): Contact {
  for (let eye = 0; eye < EYES.length; eye++) {
    if (Math.hypot(p.x - EYES[eye]!.x, p.y - EYES[eye]!.y) < EYE_RADIUS) return { kind: 'eye', eye };
  }
  if (Math.hypot(p.x - NOSE.x, p.y - NOSE.y) < NOSE_RADIUS) return { kind: 'nose' };

  if (open >= OPEN_ENOUGH) {
    const mouth = mouthShape(open);
    let best = -1;
    let bestDistance = Infinity;
    for (let tooth = 0; tooth < TOOTH_COUNT; tooth++) {
      const box = toothBox(tooth, open);
      if (!box.upper && tongueOut > 0.4) continue;
      const dx = Math.max(0, Math.abs(p.x - box.x) - box.width / 2);
      const dy = Math.max(0, Math.abs(p.y - box.y) - box.height / 2);
      const outside = Math.hypot(dx, dy);
      if (outside > (prefer.includes(tooth) ? SICK_REACH : TOOTH_REACH)) continue;
      // Being right on a tooth always wins, then the sick ones.
      const distance = outside === 0 ? -1000 : outside - (prefer.includes(tooth) ? 60 : 0);
      if (distance < bestDistance) {
        best = tooth;
        bestDistance = distance;
      }
    }
    if (best >= 0) return { kind: 'tooth', tooth: best };
    const inX = Math.abs(p.x) < mouth.halfWidth;
    if (inX && p.y > mouth.topY && p.y < mouth.bottomY + (tongueOut > 0.4 ? 60 : 0)) return { kind: 'mouth' };
  }
  const inHead = (p.x / 300) ** 2 + ((p.y - 455) / 365) ** 2 < 1;
  return inHead ? { kind: 'skin' } : { kind: 'none' };
}
