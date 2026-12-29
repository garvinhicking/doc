import { LOUPE_RADIUS } from './fine';
import { type Point, TOOTH_COUNT, mouthShape, toothBox } from './geometry';

/**
 * The dentist's mirror: a big view of the mouth, just to look around. From the front, or at the chewing surfaces of the
 * upper or the lower teeth. All places are relative to its middle.
 */
export const MIRROR_VIEWS = ['front', 'upper', 'lower'] as const;
export type MirrorView = (typeof MIRROR_VIEWS)[number];
/** What there is to see: both sides from the front, both rows from the chewing side. */
export const MIRROR_SIGHTS = ['left', 'right', 'upper', 'lower'] as const;
export type MirrorSight = (typeof MIRROR_SIGHTS)[number];

export interface Mirror {
  view: MirrorView;
  /** How far the front view is moved sideways, in face units. */
  pan: number;
  /** And up or down. */
  rise: number;
  /** Seconds each part was in view. */
  seen: Record<MirrorSight, number>;
  /** A finger on the glass: where it came down, and how far the view was moved then. */
  press: { x: number; y: number; pan: number; rise: number; moved: boolean } | null;
  /** Whether the touch that opened it is gone. */
  ready: boolean;
  /** Put the tongue out again afterwards. */
  tongue: boolean;
}

export const createMirror = (tongue: boolean): Mirror => ({ view: 'front', pan: 0, rise: 0, seen: { left: 0, right: 0, upper: 0, lower: 0 }, press: null, ready: false, tongue });

/** Size of the front view compared with the face, and the furthest it can be moved. */
export const MIRROR_ZOOM = 2.4;
export const MIRROR_PAN = 112;
export const MIRROR_RISE = 55;
const within = (v: number, limit: number): number => Math.min(limit, Math.max(-limit, v));
const SIDE = 55;
const SEEN_SECONDS = 0.5;
/** Children press long and wobble; only a real swipe is no tap. */
const TAP_FAR = 40;
/** The three buttons on the lower rim, and the way out is where it is in the little games. */
export const MIRROR_TABS: Record<MirrorView, Point> = { front: { x: -146, y: 262 }, upper: { x: 0, y: 298 }, lower: { x: 146, y: 262 } };
export const TAB_RADIUS = 52;

export const wasSeen = (m: Pick<Mirror, 'seen'>, sight: MirrorSight): boolean => m.seen[sight] >= SEEN_SECONDS;
/** What has not been looked at yet. */
export const unseen = (m: { readonly seen: Readonly<Record<MirrorSight, number>> }): MirrorSight | null => MIRROR_SIGHTS.find((s) => m.seen[s] < SEEN_SECONDS) ?? null;

/** Middle of the mouth in the glass; a little higher, because the buttons lie below. */
export const frontAt = (open: number): number => { const { topY, bottomY } = mouthShape(open); return (topY + bottomY) / 2 + 28; };

/** Along the arch from the middle outwards: place, turn, and half the size along and across. */
const ARCH = [[50, -205, 0.12, 46, 27], [128, -165, 0.6, 38, 35], [186, -82, 1.15, 44, 41], [212, 28, 1.5, 56, 52]] as const;
export interface BiteSpot extends Point {
  turn: number;
  /** Half the size along the arch and across. */
  w: number;
  h: number;
}
/** A tooth seen from the chewing side. The front teeth are at the top for the upper row and at the bottom for the lower one. */
export function biteSpot(tooth: number): BiteSpot {
  const column = tooth % 8;
  const side = column < 4 ? -1 : 1;
  const [x, y, turn, w, h] = ARCH[column < 4 ? 3 - column : column - 4]!;
  return tooth < TOOTH_COUNT / 2 ? { x: side * x, y: y + 24, turn: side * turn, w, h } : { x: side * x, y: -y - 44, turn: -side * turn, w, h };
}

/** Where a tooth is in the glass right now. */
export function mirrorPoint(m: Pick<Mirror, 'view' | 'pan' | 'rise'>, tooth: number, open: number): Point {
  if (tooth >= TOOTH_COUNT) return { x: 0, y: 0 };
  if (m.view !== 'front') return biteSpot(tooth);
  const b = toothBox(tooth, open);
  return { x: (b.x - m.pan) * MIRROR_ZOOM, y: (b.y - frontAt(open) - m.rise) * MIRROR_ZOOM };
}

/** The tooth at this place of the glass, or null. */
export function toothInMirror(m: Pick<Mirror, 'view' | 'pan' | 'rise'>, p: Point, open: number): number | null {
  if (Math.hypot(p.x, p.y) > LOUPE_RADIUS) return null;
  if (m.view === 'front') {
    const [x, y] = [p.x / MIRROR_ZOOM + m.pan, p.y / MIRROR_ZOOM + frontAt(open) + m.rise];
    for (let i = 0; i < TOOTH_COUNT; i++) { const b = toothBox(i, open); if (Math.abs(x - b.x) <= b.width / 2 && Math.abs(y - b.y) <= b.height / 2) return i; }
    return null;
  }
  const first = m.view === 'upper' ? 0 : TOOTH_COUNT / 2;
  const near = Array.from({ length: 8 }, (_, i) => { const s = biteSpot(first + i); return { i: first + i, d: Math.hypot(p.x - s.x, p.y - s.y) - s.w }; }).sort((a, b) => a.d - b.d)[0]!;
  return near.d < 8 ? near.i : null;
}

/** One simulation step; `finger` is null while nobody touches the glass. Returns a tooth that was tapped. */
export function lookAround(m: Mirror, finger: Point | null, open: number, dt: number): number | null {
  let tapped: number | null = null;
  if (!finger) {
    const { press } = m;
    if (press && !press.moved) tapped = toothInMirror({ ...m, pan: press.pan, rise: press.rise }, press, open);
    m.press = null;
    m.ready = true;
  } else if (m.ready) {
    m.press ??= { x: finger.x, y: finger.y, pan: m.pan, rise: m.rise, moved: false };
    if (Math.hypot(finger.x - m.press.x, finger.y - m.press.y) > TAP_FAR) m.press.moved = true;
    if (m.view === 'front') {
      m.pan = within(m.press.pan - (finger.x - m.press.x) / MIRROR_ZOOM, MIRROR_PAN);
      m.rise = within(m.press.rise - (finger.y - m.press.y) / MIRROR_ZOOM, MIRROR_RISE);
    }
  }
  const sight: MirrorSight | null = m.view !== 'front' ? m.view : m.pan < -SIDE ? 'left' : m.pan > SIDE ? 'right' : null;
  if (sight && open > 0.9) m.seen[sight] += dt;
  return tapped;
}
