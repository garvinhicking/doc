import type { Graphics } from 'pixi.js';
import { FRAME_COLORS } from '../core/optics';
import { at } from './clinic-draw';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';

/** A picture as flat pieces, so it can be drawn clearly or as somebody without glasses sees it. */
type Piece = readonly [points: readonly Pt[], color: number];
const dot = (x: number, y: number, r: number, color: number, ry = r): Piece => [ellipse(x, y, r, ry, 16), color];
/** Duck, rocket, cherry, ghost; about 100 wide. */
const SIGN_ART: readonly (readonly Piece[])[] = [
  [[smooth([[-46, 4], [-30, -8], [-4, -4], [0, -36], [26, -42], [36, -18], [26, 4], [40, 20], [18, 40], [-26, 38]], true, 6), 0xffd21f], [[[34, -28], [58, -18], [34, -10]], 0xff7a1a], dot(18, -24, 5, INK)],
  [[[[-30, 40], [-14, 6], [-14, 40]], 0xff3d3d], [[[30, 40], [14, 6], [14, 40]], 0xff3d3d], [smooth([[0, -54], [22, -14], [18, 36], [-18, 36], [-22, -14]], true, 6), 0x57b8ff], dot(0, -10, 10, 0xffffff), [[[-12, 38], [0, 62], [12, 38]], 0xffa53a]],
  [[[[-20, 12], [8, -48], [14, -44], [-12, 14]], 0x3f8a2f], [[[24, 16], [8, -48], [14, -48], [32, 14]], 0x3f8a2f], dot(-22, 28, 22, 0xe8174f), dot(26, 32, 22, 0xe8174f), [smooth([[10, -46], [36, -62], [52, -44], [28, -36]], true, 5), 0x5cc046]],
  [[smooth([[-36, 44], [-38, -14], [0, -52], [38, -14], [36, 44], [20, 28], [0, 46], [-20, 28]], true, 5), 0xb9a6ff], dot(-13, -10, 8, INK, 10), dot(13, -10, 8, INK, 10), dot(0, 12, 6, INK, 8)],
];
/** `blur` 0 is sharp, 1 is what is left without glasses. */
export function drawSign(g: Graphics, sign: number, x: number, y: number, k: number, blur: number, time = 0): void {
  const pieces = SIGN_ART[sign % SIGN_ART.length]!;
  if (blur < 0.05) { for (const [points, color] of pieces) inkShape(g, at(points, x, y, k), { fill: color, line: 5 * k }); return; }
  // Many faint copies that drift apart
  const far = 7 + blur * 46;
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + time * 0.3;
    const r = (i / 9) ** 0.6 * far * k;
    for (const [points, color] of pieces) g.poly(flat(at(points, x + Math.cos(a) * r, y + Math.sin(a) * r, k * (1 + blur * 0.16)))).fill({ color, alpha: 0.13 + (1 - blur) * 0.09 });
  }
}

/** Is this place part of the shape in the picture of dots? Coordinates from -1 to 1. */
export function inDots(shape: number, x: number, y: number): boolean {
  if (shape === 0) { const [a, b] = [x * 1.35, -y * 1.35 + 0.15]; return (a * a + b * b - 0.62) ** 3 - a * a * b ** 3 < 0; }
  if (shape === 1) { const a = Math.atan2(x, -y); const r = Math.hypot(x, y); const t = Math.abs((((a / (Math.PI * 2)) * 5 + 5.5) % 1) - 0.5) * 2; return r < 0.34 + (1 - t) * 0.5; }
  if (shape === 2) return Math.hypot(x, y) < 0.74 && Math.hypot(x - 0.34, y + 0.1) > 0.6;
  return (x + 0.12) ** 2 / 0.36 + y ** 2 / 0.16 < 1 || (x > 0.36 && x < 0.82 && Math.abs(y) < (x - 0.28) * 0.9);
}

/** Cat, spiral, rainbow, star, or a plain colour. */
export function drawIris(g: Graphics, kind: number | null, color: number, x: number, y: number, r: number, pupil: number, time: number): void {
  g.circle(x, y, r * 1.08).fill(INK);
  if (kind === null) { g.circle(x, y, r).fill(color); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; inkStroke(g, [[x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5], [x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72], [x + Math.cos(a) * r * 0.94, y + Math.sin(a) * r * 0.94]], r * 0.06, mix(color, 0xffffff, 0.45), 0.2); } g.circle(x, y, pupil).fill(INK); }
  else if (kind === 0) { g.circle(x, y, r).fill(0xc6e52d).circle(x, y, r * 0.62).fill(0xffd21f); g.poly(flat(smooth([[x, y - r * 0.92], [x + r * 0.2, y], [x, y + r * 0.92], [x - r * 0.2, y]], true, 6))).fill(INK); }
  else if (kind === 1) { g.circle(x, y, r).fill(0xffffff); const line = Array.from({ length: 60 }, (_, i): Pt => { const a = i * 0.32 + time * 2; const q = (i / 60) * r * 0.94; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }); g.moveTo(...line[0]!); for (const p of line.slice(1)) g.lineTo(...p); g.stroke({ color: 0x9b59f0, width: r * 0.13, cap: 'round', join: 'round' }); }
  else if (kind === 2) { [0xff3d3d, 0xffa53a, 0xffe066, 0x5cc046, 0x3a7bff, 0x9b59f0].forEach((c, i) => g.circle(x, y, r * (1 - i * 0.13)).fill(c)); g.circle(x, y, r * 0.24).fill(INK); }
  else { g.circle(x, y, r).fill(0x2b2147); g.poly(flat(starPoly(x, y, 5, r * 0.82, r * 0.38, Math.sin(time) * 0.2))).fill(0xffd21f); g.circle(x, y, r * 0.18).fill(INK); }
  g.circle(x - r * 0.36, y - r * 0.4, r * 0.24).fill(0xffffff);
}

/** One rim: round, square, cat, star. The first places come again at the end, so a line around it has no gap. */
export function rim(shape: number, x: number, y: number, r: number, side: number): Pt[] {
  const points = outlineOf(shape, x, y, r, side);
  return [...points, points[0]!, points[1]!];
}
function outlineOf(shape: number, x: number, y: number, r: number, side: number): Pt[] {
  if (shape === 1) return wonkyBox(x - r, y - r * 0.82, r * 2, r * 1.64, r * 0.3, 2);
  if (shape === 2) return smooth([[x - side * r * 0.94, y - r * 0.3], [x, y - r * 0.72], [x + side * r * 1.34, y - r * 1.06], [x + side * r * 0.96, y + r * 0.3], [x, y + r * 0.82], [x - side * r * 0.84, y + r * 0.46]], true, 7);
  if (shape === 3) return smooth(starPoly(x, y, 5, r * 1.36, r * 0.86, 0), true, 3);
  return ellipse(x, y, r, r * 0.96, 36);
}
export interface Specs { shape: number; color: number; tint?: number | null; motif?: number | null }
/** Glasses over two points; the glass itself stays clear or gets a tint. */
export function drawGlasses(g: Graphics, specs: Specs, left: Pt, right: Pt, r: number, glass = 0.2): void {
  const color = FRAME_COLORS[specs.color % 4]!;
  const w = r * 0.2;
  const [bx, by] = [(left[0] + right[0]) / 2, (left[1] + right[1]) / 2];
  const bridge: Pt[] = [[left[0] + r * 0.9, left[1] - r * 0.1], [bx, by - r * 0.34], [right[0] - r * 0.9, right[1] - r * 0.1]];
  inkStroke(g, bridge, w * 1.9, INK, 0.8);
  inkStroke(g, bridge, w * 1.05, color, 0.8);
  for (const [[x, y], side] of [[left, -1], [right, 1]] as const) {
    const points = flat(rim(specs.shape, x, y, r, side));
    g.poly(points).fill({ color: specs.tint ?? 0xd9fbff, alpha: specs.tint == null ? glass : 0.72 }).stroke({ color: INK, width: w * 1.7, join: 'round' }).poly(points).stroke({ color, width: w * 0.9, join: 'round' });
    inkStroke(g, [[x - r * 0.52, y - r * 0.1], [x - r * 0.34, y - r * 0.46], [x - r * 0.02, y - r * 0.6]], r * 0.13, 0xffffff, 0.2);
  }
}
