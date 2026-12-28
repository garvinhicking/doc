import type { Graphics } from 'pixi.js';
import type { Part } from '../core/pump';
import { limb } from './clinic-draw';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, wonkyBox } from './ink';

export type Air = Readonly<Record<Part, number>>;
const BONE = 0xfff6dc;
/** Below this only bones are left; just before, skin already looks like them. */
export const BONES_FROM = -0.66;
/** Where the hose is plugged in, in the coordinates of the body. */
export const VALVES: Readonly<Record<Part, Pt>> = { head: [0, 84], armLeft: [-226, 498], armRight: [226, 498], belly: [0, 540], bottom: [0, 716], legLeft: [-128, 868], legRight: [128, 868] };
/** Arms make room for a big belly. */
const aside = (air: Air): number => Math.max(0, air.belly) * 84;
/** Where the valve is with this much air; it moves along with its part. */
export function valveAt(part: Part, air: Air): Pt {
  const [x, y] = VALVES[part];
  if (part === 'head') return [x, NECK - (NECK - y) * headSize(air.head)];
  if (part === 'armLeft' || part === 'armRight') return [x + Math.sign(x) * aside(air), y - Math.max(0, air[part]) * 18];
  return [x, y];
}
/** Where the head sits on the body. */
export const NECK = 319;

const pale = (skin: number, air: number): number => mix(skin, BONE, Math.max(0, Math.min(1, (-air - 0.3) / 0.36)));
const thick = (base: number, air: number, more: number): number => base * (air >= 0 ? 1 + air * more : 1 + air * 0.9);
function bone(g: Graphics, a: Pt, b: Pt): void {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const [nx, ny] = [(b[1] - a[1]) / len, -(b[0] - a[0]) / len];
  for (const [x, y] of [a, b]) for (const s of [-1, 1]) inkShape(g, ellipse(x + nx * 13 * s, y + ny * 13 * s, 16, 16, 16), { fill: BONE, line: 6 });
  limb(g, [a, b], 22, BONE, 6);
  for (const [x, y] of [a, b]) for (const s of [-1, 1]) g.circle(x + nx * 13 * s, y + ny * 13 * s, 13).fill(BONE);
}

/** Lies behind head and shirt. */
export const drawNeck = (g: Graphics, air: number, skin: number): void => limb(g, [[0, 280], [0, 370]], isBare(air) ? 26 : 84, pale(skin, air));

/** The body from the front without its head, every part as full of air as it is. Clothes stay on, whatever happens. */
export function drawPumpBody(g: Graphics, air: Air, skin: number, shirt: number, time: number, dance = 0): void {
  const sway = Math.sin(time * 7) * dance;
  const hips = air.bottom >= 0 ? 1 + air.bottom * 0.62 : 1 + air.bottom * 0.3;
  // The bottom shows on both sides, seen from the front.
  if (air.bottom > 0.05) for (const s of [-1, 1]) {
    const [cx, cy, rx, ry] = [s * (92 + air.bottom * 84), 716 - air.bottom * 22, 78 + air.bottom * 58, 62 + air.bottom * 66];
    inkShape(g, ellipse(cx, cy, rx, ry, 32), { fill: 0x4b3b7a, line: 9, shade: true, lit: 0.92 });
    inkStroke(g, [[cx + s * rx * 0.35, cy - ry * 0.72], [cx + s * rx * 0.68, cy - ry * 0.4], [cx + s * rx * 0.78, cy]], 13, 0x8a78c0, 0.2);
    // A pocket under great tension
    inkStroke(g, [[cx + s * rx * 0.2, cy + ry * 0.1], [cx + s * rx * 0.42, cy + ry * 0.5], [cx + s * rx * 0.72, cy + ry * 0.24]], 7, 0xffd21f, 0.6);
  }
  for (const s of [-1, 1] as const) {
    const leg = air[s < 0 ? 'legLeft' : 'legRight'];
    const x = s * (92 + Math.max(0, leg) * 34);
    const foot = x + s * 10 + sway * 10 * s;
    const path: Pt[] = [[s * 80, 680], [x, 775 + sway * 8 * s], [foot, 880]];
    if (leg <= BONES_FROM) {
      bone(g, path[0]!, path[1]!); bone(g, path[1]!, path[2]!);
      for (let i = 0; i < 4; i++) limb(g, [[foot, 896], [foot + s * (18 + i * 19), 924 - (i % 2) * 4]], 13, BONE, 5);
    } else {
      limb(g, path, thick(104, leg, 0.95), pale(skin, leg));
      const k = leg >= 0 ? 1 + leg * 0.35 : 1 + leg * 0.4;
      inkShape(g, smooth([[-44, -28], [46, -28], [92, 14], [72, 46], [-46, 46]] as Pt[], true, 6).map(([a, b]): Pt => [foot + s * a * k, 892 + b * k]), { fill: pale(skin, leg), line: 7, shade: true, lit: 0.9 });
    }
  }
  // Trousers, then the shirt with whatever is in it
  inkShape(g, smooth([[-158 * hips, 660], [158 * hips, 660], [176 * hips, 770], [26, 776], [0, 726], [-26, 776], [-176 * hips, 770]], true, 6), { fill: 0x4b3b7a, line: 8, shade: true, lit: 0.95 });
  if (air.bottom > 0.4) inkStroke(g, [[0, 674], [4, 704], [0, 736]], 10, INK, 0.3);
  if (air.bottom <= BONES_FROM) {
    for (const s of [-1, 1]) { inkShape(g, smooth([[s * 10, 690], [s * 44, 662], [s * 96, 660], [s * 108, 700], [s * 66, 738], [s * 22, 728]], true, 6), { fill: BONE, line: 7 }); g.ellipse(s * 60, 698, 21, 16).fill(0x4b3b7a); }
  }
  const { belly } = air;
  const bulge = (y: number): number => 1 + (belly >= 0 ? belly * 1.05 : belly * 0.3) * Math.exp(-(((y - 570) / 105) ** 2));
  const side = ([[126, 336], [168, 420], [152, 500], [148, 560], [152, 630], [154, 694]] as const).map(([x, y]): Pt => [x * bulge(y), y + (y > 600 ? Math.max(0, belly) * 18 : 0)]);
  inkShape(g, smooth([[0, 326], ...side, ...side.map(([x, y]): Pt => [-x, y]).reverse()], true, 7), { fill: shirt, line: 9, shade: true, lit: 0.95 });
  if (belly <= BONES_FROM) {
    g.poly(flat(ellipse(0, 556, 92, 82, 30))).fill(shadeOf(shirt, 0.62)).stroke({ color: INK, width: 7 });
    for (let i = 0; i < 6; i++) inkShape(g, wonkyBox(-13, 488 + i * 23, 26, 19, 7, 1), { fill: BONE, line: 4 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) limb(g, [[s * 12, 498 + i * 26], [s * 46, 494 + i * 27], [s * (66 - i * 8), 512 + i * 27]], 11, BONE, 5);
  } else {
    const k = belly >= 0 ? 1 + belly * 1.15 : 1 + belly * 0.5;
    inkShape(g, ellipse(0, 556 + Math.max(0, belly) * 10, 84 * k, 62 * (0.4 + k * 0.6), 32), { fill: pale(skin, belly), line: 6, shade: true, lit: 0.9 });
    g.ellipse(0, 568 + Math.max(0, belly) * 14, 7 * k, 5 * k).fill(shadeOf(skin, 0.5));
  }
  // In front of the belly, so nobody loses sight of them
  for (const s of [-1, 1] as const) {
    const arm = air[s < 0 ? 'armLeft' : 'armRight'];
    const lift = Math.max(0, arm) * 46 + Math.max(0, air.belly) * 26;
    const out = aside(air);
    const hand: Pt = [s * (300 + lift * 0.4 + out), 622 - lift * 1.6 - dance * (90 + sway * 60 * s)];
    const way: Pt[] = [[s * 132, 402], [s * (226 + lift * 0.5 + out), 498 - lift * 0.4], hand];
    if (arm <= BONES_FROM) {
      bone(g, way[0]!, way[1]!); bone(g, way[1]!, way[2]!);
      inkShape(g, ellipse(hand[0], hand[1] + 14, 21, 19, 16), { fill: BONE, line: 5 });
      for (let i = -1; i < 2; i++) limb(g, [[hand[0] + i * 12, hand[1] + 26], [hand[0] + i * 23, hand[1] + 70]], 11, BONE, 5);
    } else {
      const tint = pale(skin, arm);
      limb(g, way, thick(78, arm, 1.2), tint);
      const k = arm >= 0 ? 1 + arm * 0.5 : 1 + arm * 0.45;
      inkShape(g, ellipse(hand[0], hand[1], 50 * k, 47 * k, 26), { fill: tint, line: 7, shade: true, lit: 0.88 });
      for (let i = -1; i < 2; i++) limb(g, [[hand[0] + i * 26 * k, hand[1] + 30 * k], [hand[0] + i * 34 * k, hand[1] + 60 * k]], 21 * k, tint, 6);
    }
  }
}
/** How big the head is at this pressure. */
export const headSize = (air: number): number => (air >= 0 ? 1 + air * 0.42 : 1 + air * 0.12);
export const isBare = (air: number): boolean => air <= BONES_FROM;

/** A head without details, for the picture on the order. */
export function drawPlainHead(g: Graphics, air: number, skin: number, hair: number): void {
  const k = headSize(air);
  const [x, y] = [0, 330 - 150 * k];
  if (isBare(air)) {
    inkShape(g, wonkyBox(-44, y + 74, 88, 62, 20, 2), { fill: BONE, line: 9 });
    inkShape(g, ellipse(x, y, 116, 112, 30), { fill: BONE, line: 11 });
    for (const s of [-1, 1]) g.ellipse(s * 44, y + 6, 30, 34).fill(INK);
    g.poly([-10, y + 58, 0, y + 40, 10, y + 58]).fill(INK);
  } else {
    inkShape(g, ellipse(x, y, 122 * k, 132 * k, 32), { fill: skin, line: 11 });
    for (const s of [-1, 1]) g.circle(s * 42 * k, y, 13 * k).fill(INK);
    inkStroke(g, [[-40 * k, y + 56 * k], [0, y + 74 * k], [40 * k, y + 56 * k]], 13 * k, INK, 0.4);
  }
  inkShape(g, smooth([[-122 * k, y - 26 * k], [-96 * k, y - 118 * k], [0, y - 158 * k], [96 * k, y - 118 * k], [122 * k, y - 26 * k], [40 * k, y - 78 * k], [-50 * k, y - 72 * k]], true, 6), { fill: hair, line: 10 });
}
