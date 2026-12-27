import type { ToolId } from './content';
import type { Point } from './geometry';
import { type Look, eyeBoxes, leanX } from './look';

/** Traces that tools leave on the patient outside the mouth. All amounts run from 0 to 1. */
export interface Mess {
  wet: number;
  /** Blow-dried volume. */
  fluff: number;
  makeup: number;
  beard: number;
  brows: [number, number];
  foam: number;
  earrings: [boolean, boolean];
  necklace: boolean;
  piercing: boolean;
}

export type Trinket = 'earring' | 'necklace' | 'piercing';
/** Something on the face that razor or pliers can remove. */
export type Target = { kind: 'beard' } | { kind: 'brow'; side: 0 | 1 } | { kind: 'trinket'; what: Trinket; side: 0 | 1 };

export const createMess = (look: Look): Mess => ({
  wet: 0,
  fluff: 0,
  makeup: hasPaint(look) ? 1 : 0,
  beard: look.beard === 'none' ? 0 : 1,
  brows: [1, 1],
  foam: 0,
  earrings: [look.earrings !== 'none', look.earrings !== 'none'],
  necklace: look.necklace !== 'none',
  piercing: look.piercing !== 'none',
});

/** Paint that water can wash off. */
export const hasPaint = (look: Look): boolean => look.makeup !== null || look.kidDetail === 'butterfly' || look.kidDetail === 'star';

const near = (p: Point, x: number, y: number, r: number): boolean => Math.hypot(p.x - x, p.y - y) < r;

/** Where an earring hangs, in face coordinates. */
export function earringPoint(look: Look, side: 0 | 1): Point {
  const size = look.shape.ears[side];
  return { x: (238 + 54 * size) * (side ? 1 : -1), y: 415 + 75 * size };
}

export function browPoint(look: Look, side: 0 | 1): Point {
  const eye = eyeBoxes(look)[side];
  const y = eye.y - eye.ry - 22;
  return { x: eye.x + leanX(look.shape, y), y };
}

function onBeard({ beard, shape }: Look, p: Point, open: number): boolean {
  const x = Math.abs(p.x);
  if (beard === 'sideburns') return x > 175 && x < 320 && p.y > 260 && p.y < 640;
  if (x < (beard === 'handlebar' ? 300 : 150) && p.y > (beard === 'handlebar' ? 385 : 445) && p.y < 545) return true;
  const chin = Math.min(803, 712 + shape.chin * 0.7 + open * 88);
  return beard === 'goatee' && Math.abs(p.x - shape.chinShift * 0.8) < 120 && p.y > chin - 90 && p.y < chin + 140;
}

/** Beads of the necklace from left to right, in scene coordinates because it does not move with the head. */
export function necklacePoint(t: number): Point {
  return { x: t * 176, y: 822 - t * t * 62 };
}

/** `scene` is the tip in scene coordinates. A tooth that needs help always wins over trinkets. */
export function findTarget(tool: ToolId, look: Look, mess: Mess, face: Point, scene: Point, open: number, onSickTooth: boolean, longBeard = false): Target | null {
  if (tool === 'razor') {
    if (longBeard && Math.abs(face.x) < 270 && face.y > 440 && face.y < 880) return { kind: 'beard' };
    for (const side of [0, 1] as const) {
      const at = browPoint(look, side);
      if (mess.brows[side] > 0 && Math.abs(face.x - at.x) < 78 && Math.abs(face.y - at.y) < 42) return { kind: 'brow', side };
    }
    return mess.beard > 0 && onBeard(look, face, open) ? { kind: 'beard' } : null;
  }
  if (tool !== 'pliers' || onSickTooth) return null;
  for (const side of [0, 1] as const) {
    const at = earringPoint(look, side);
    if (mess.earrings[side] && near(face, at.x, at.y + 25, 62)) return { kind: 'trinket', what: 'earring', side };
  }
  if (mess.piercing) {
    const at = look.piercing === 'nose' ? { x: 33 * look.shape.nose, y: 415 + 46 * look.shape.nose } : browPoint(look, 1);
    if (near(face, at.x + (look.piercing === 'brow' ? 48 : 0), at.y, 55)) return { kind: 'trinket', what: 'piercing', side: 1 };
  }
  if (mess.necklace && [-1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8, 1].map(necklacePoint).some((p) => near(scene, p.x, p.y, 58))) return { kind: 'trinket', what: 'necklace', side: scene.x < 0 ? 0 : 1 };
  return null;
}

/** Hair sticks out above the face, where no other contact is found. */
export const isHair = (p: Point): boolean => Math.abs(p.x) < 340 && p.y > -40 && p.y < 330;
