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
export const NOSE: Point = { x: 0, y: 428 };
export const NOSE_RADIUS = 52;
export const MOUTH_TARGET: Point = { x: 0, y: 625 };

const LIP_TOP = 502;
/** Distance the jaw travels between closed and wide open. */
export const JAW_TRAVEL = 205;
export const MOUTH_HALF_WIDTH = 232;
export const TOOTH_COUNT = 16;
/** Tongue and lips are treated like two more teeth. */
export const TONGUE = 16;
export const LIPS = 17;
/** All teeth together, for the last step of a visit. */
export const MOUTH = 18;
export const SPOT_COUNT = 19;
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

/** Which corner of the mouth: -1 left, 1 right. */
export type Side = 1 | -1;
/** Where something can be hung into the corner of the mouth. */
export function hookSpot(side: Side, open: number): Point {
  const { halfWidth, cornerY } = mouthShape(open);
  return { x: side * (halfWidth - 6), y: cornerY + 6 };
}

/** Like `toothBox`, but also knows tongue and lips. */
export function spotBox(spot: number, open: number): ToothBox {
  if (spot < TOOTH_COUNT) return toothBox(spot, open);
  const { topY, bottomY, halfWidth } = mouthShape(open);
  if (spot === MOUTH) return { x: 0, y: (topY + bottomY) / 2, width: halfWidth * 1.5, height: (bottomY - topY) * 0.8, upper: false };
  return spot === TONGUE ? { x: 0, y: bottomY + 8, width: 210, height: 150, upper: false } : { x: 0, y: bottomY + 6, width: 300, height: 36, upper: false };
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
/** Sick teeth attract a finger from further away than a mouse. */
const SICK_REACH = 55;

export interface EyeArea extends Point {
  rx: number;
  ry: number;
}

export interface Aim {
  /** Eyes in face coordinates. */
  eyes: readonly EyeArea[];
  /** Tool tip in face coordinates. */
  tip: Point;
  /** The finger below the tip; equals the tip for a mouse. */
  finger: Point;
  open: number;
  tongueOut: number;
  sick: readonly number[];
  /** Sick teeth that need the active tool right now. */
  waiting: readonly number[];
}

function outside(p: Point, box: ToothBox): number {
  return Math.hypot(Math.max(0, Math.abs(p.x - box.x) - box.width / 2), Math.max(0, Math.abs(p.y - box.y) - box.height / 2));
}

/** On the drawn lips. An open mouth only offers the rim, a closed one the whole thin mouth. */
function onLips(p: Point, open: number): boolean {
  const m = mouthShape(open);
  const cy = (m.topY + m.bottomY) / 2;
  const half = (m.bottomY - m.topY) / 2;
  const within = (margin: number): boolean => (p.x / (m.halfWidth + margin)) ** 2 + ((p.y - cy) / (half + margin)) ** 2 < 1;
  return within(40) && (open < OPEN_ENOUGH || !within(-26));
}

/** Tongue or lips under tip or finger. */
function softSpot({ tip, finger, open, tongueOut, sick, waiting }: Aim): Contact | null {
  if (waiting.includes(LIPS)) {
    const onTooth = open >= OPEN_ENOUGH && Array.from({ length: TOOTH_COUNT }, (_, i) => i).some((i) => outside(finger, toothBox(i, open)) === 0);
    if (!onTooth && (onLips(finger, open) || (open < OPEN_ENOUGH && onLips(tip, open)))) return { kind: 'tooth', tooth: LIPS };
  }
  if (sick.includes(TONGUE) && tongueOut > 0.6) {
    const box = spotBox(TONGUE, open);
    if (outside(tip, box) < TOOTH_REACH || outside(finger, box) < TOOTH_REACH) return { kind: 'tooth', tooth: TONGUE };
  }
  return null;
}

/**
 * What the player means to touch: a tooth under tip or finger, else a sick tooth close to the line between both,
 * else whatever lies under the tip.
 */
export function contactAt(aim: Aim): Contact {
  const { eyes, tip, finger, open, tongueOut, sick, waiting } = aim;
  if (open >= OPEN_ENOUGH && tongueOut <= 0.4 && sick.includes(MOUTH)) {
    const box = spotBox(MOUTH, open);
    if (outside(tip, box) < TOOTH_REACH || outside(finger, box) < TOOTH_REACH) return { kind: 'tooth', tooth: MOUTH };
  }
  const soft = softSpot(aim);
  if (open >= OPEN_ENOUGH) {
    const visible = Array.from({ length: TOOTH_COUNT }, (_, tooth) => ({ tooth, box: toothBox(tooth, open) }))
      .filter(({ box }) => box.upper || tongueOut <= 0.4);
    const touched = visible.filter(({ box }) => outside(tip, box) === 0 || outside(finger, box) === 0);
    const closest = (list: typeof visible, score: (entry: (typeof visible)[number]) => number): Contact | null => {
      const best = list.map((entry) => ({ tooth: entry.tooth, score: score(entry) })).sort((a, b) => a.score - b.score)[0];
      return best ? { kind: 'tooth', tooth: best.tooth } : null;
    };
    const isSick = ({ tooth }: { tooth: number }): boolean => sick.includes(tooth);
    const bonus = (tooth: number): number => (waiting.includes(tooth) ? -30 : 0);
    const direct = closest(touched.filter(isSick), ({ tooth, box }) => Math.abs(finger.x - box.x) + bonus(tooth))
      ?? closest(touched, ({ box }) => outside(tip, box));
    // The finger decides between the lower lip and the tooth above it.
    if (soft?.kind === 'tooth' && soft.tooth === LIPS) return soft;
    if (direct && (!soft || (direct.kind === 'tooth' && waiting.includes(direct.tooth)))) return direct;
    if (soft) return soft;

    const line = [0, 0.25, 0.5, 0.75, 1].map((t): Point => ({ x: tip.x + (finger.x - tip.x) * t, y: tip.y + (finger.y - tip.y) * t }));
    const gap = (box: ToothBox): number => Math.min(...line.map((p) => outside(p, box)));
    const reach = finger.y === tip.y ? TOOTH_REACH : SICK_REACH;
    const near = closest(visible.filter((v) => isSick(v) && gap(v.box) <= reach), ({ tooth, box }) => gap(box) + Math.abs(finger.x - box.x) * 0.5 + bonus(tooth))
      ?? closest(visible.filter(({ box }) => outside(tip, box) <= TOOTH_REACH), ({ box }) => outside(tip, box));
    if (near) return near;
  }
  if (soft) return soft;
  const eye = eyes.findIndex((e) => ((tip.x - e.x) / e.rx) ** 2 + ((tip.y - e.y) / e.ry) ** 2 < 1);
  if (eye >= 0) return { kind: 'eye', eye };
  if (Math.hypot(tip.x - NOSE.x, tip.y - NOSE.y) < NOSE_RADIUS) return { kind: 'nose' };
  if (open >= OPEN_ENOUGH) {
    const mouth = mouthShape(open);
    if (Math.abs(tip.x) < mouth.halfWidth && tip.y > mouth.topY && tip.y < mouth.bottomY + (tongueOut > 0.4 ? 60 : 0)) return { kind: 'mouth' };
  }
  return (tip.x / 300) ** 2 + ((tip.y - 455) / 365) ** 2 < 1 ? { kind: 'skin' } : { kind: 'none' };
}
