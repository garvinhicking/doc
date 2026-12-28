import { Container, Graphics } from 'pixi.js';
import type { Point } from '../core/clinic';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';
import { drawPin } from './salon-head';
import type { Art } from './tools';

export const STEEL = 0xdfe6ff;
export const at = (pts: readonly Pt[], x: number, y: number, k = 1): Pt[] => pts.map(([a, b]): Pt => [x + a * k, y + b * k]);
/** Points along a line of places. */
export const pts = (points: readonly Point[]): Pt[] => points.map(({ x, y }): Pt => [x, y]);
export const turned = (points: readonly Pt[], angle: number, x = 0, y = 0): Pt[] => points.map(([a, b]): Pt => [x + a * Math.cos(angle) - b * Math.sin(angle), y + a * Math.sin(angle) + b * Math.cos(angle)]);

type Motion = (base: Graphics, moving: Graphics, time: number, working: boolean, progress: number) => void;
/** A tool drawn once, with its tip at the origin and the handle pointing down. */
export class SimpleTool implements Art {
  readonly view = new Container();
  private readonly base = new Graphics();
  private readonly moving = new Graphics();
  constructor(readonly id: string, draw: (g: Graphics) => void, private readonly motion?: Motion) {
    this.view.addChild(this.moving, this.base);
    draw(this.base);
  }
  update(time: number, working: boolean, progress: number): void {
    this.moving.clear();
    this.motion?.(this.base, this.moving, time, working, progress);
  }
}
export const shiver = (rate: number, far: number): Motion => (base, _, time, working) => { base.position.set(working ? Math.sin(time * rate) * far : 0, 0); };
export const handle = (g: Graphics, fill: number, y = 110, half = 26): void => inkShape(g, smooth([[-half, y], [half, y - 4], [half + 9, y + 50], [half + 3, 300], [-half - 2, 300], [-half - 9, y + 50]], true, 6), { fill, line: 7, shade: true, lit: 0.86 });

/** A limb along some places, thick lines with an outline. */
export function limb(g: Graphics, points: readonly Pt[], width: number, fill: number, line = 9): void {
  const path = smooth(points, false, 10);
  const run = (w: number, color: number): void => { g.moveTo(path[0]![0], path[0]![1]); for (const [x, y] of path.slice(1)) g.lineTo(x, y); g.stroke({ width: w, color, cap: 'round', join: 'round' }); };
  run(width + line * 2, INK);
  run(width, shadeOf(fill));
  const lit = path.map(([x, y]): Pt => [x - width * 0.05, y - width * 0.07]);
  g.moveTo(lit[0]![0], lit[0]![1]);
  for (const [x, y] of lit.slice(1)) g.lineTo(x, y);
  g.stroke({ width: width * 0.84, color: fill, cap: 'round', join: 'round' });
}
/** Four pictures for plasters, casts and stickers. */
export const drawMotif = (g: Graphics, motif: number, x: number, y: number, k = 1): void => drawPin(g, [0, 1, 3, 4][motif % 4]!, x, y, k);
export const MOTIF_COLORS = [0xffb3d1, 0x9fd8ff, 0xb9f08a, 0xffd27a] as const;
export function drawPlaster(g: Graphics, motif: number, x: number, y: number, k = 1, angle = -0.2): void {
  inkShape(g, turned(wonkyBox(-92 * k, -36 * k, 184 * k, 72 * k, 34 * k, 2), angle, x, y), { fill: MOTIF_COLORS[motif % 4]!, line: 7, shade: true, lit: 0.92 });
  inkShape(g, turned(wonkyBox(-38 * k, -36 * k, 76 * k, 72 * k, 8, 1), angle, x, y), { fill: mix(MOTIF_COLORS[motif % 4]!, 0xffffff, 0.6), line: 3 });
  drawMotif(g, motif, x, y, k * 0.92);
  for (const s of [-1, 1]) for (const d of [-12, 12]) { const [[px, py]] = turned([[s * 62 * k, d * k]], angle, x, y) as [Pt]; g.circle(px, py, 4 * k).fill(INK); }
}
/** Rows of bandage across a limb; `share` grows from 0 to 1. */
export function drawBandage(g: Graphics, x: number, y: number, w: number, h: number, share: number, vertical = false, color = 0xfffaf0): void {
  const n = 6;
  for (let i = 0; i < Math.ceil(n * share); i++) {
    const s = Math.min(1, n * share - i);
    const o = -0.5 + (i + 0.5) / n;
    const band: Pt[] = vertical ? wonkyBox(-w / 2, o * h - (h / n) * 0.62, w * s, (h / n) * 1.24, 9, 2) : wonkyBox(o * w - (w / n) * 0.62, -h / 2, (w / n) * 1.24, h * s, 9, 2);
    inkShape(g, turned(band, i % 2 ? 0.05 : -0.05, x, y), { fill: color, line: 5, shade: 0xe3d8c2, lit: 0.92 });
  }
}
export function sparkles(g: Graphics, x: number, y: number, time: number, far = 120): void {
  for (let i = 0; i < 4; i++) { const p = Math.max(0, Math.sin(time * 4 + i * 1.6)); if (p > 0.1) g.poly(flat(starPoly(x + Math.cos(i * 1.7 + 0.4) * far, y + Math.sin(i * 1.7 + 0.4) * far * 0.8, 4, 30 * p, 7 * p))).fill(0xffffff).stroke({ color: INK, width: 3 }); }
}
/** Little birds that fly round a dizzy head. */
export function birds(g: Graphics, x: number, y: number, rx: number, time: number, n = 3): void {
  for (let i = 0; i < n; i++) {
    const a = time * 2.2 + (i / n) * Math.PI * 2;
    const [bx, by] = [x + Math.cos(a) * rx, y + Math.sin(a) * rx * 0.26];
    const f = Math.sin(a) > 0 ? -1 : 1;
    const wing = Math.sin(time * 22 + i) * 14;
    inkShape(g, ellipse(bx, by, 21, 16, 18), { fill: 0xffd21f, line: 5, shade: true, lit: 0.8 });
    inkShape(g, [[bx + f * 18, by - 5], [bx + f * 33, by], [bx + f * 18, by + 5]], { fill: 0xff7a1a, line: 3 });
    inkStroke(g, [[bx - f * 2, by - 6], [bx - f * 13, by - 16 - wing], [bx - f * 26, by - 12 - wing]], 13, INK, 0.3);
    g.circle(bx + f * 9, by - 5, 3.4).fill(INK);
  }
}
/** Open hand seen from the palm, about 300 wide, fingers up. */
export function drawPalm(g: Graphics, x: number, y: number, skin: number, wave = 0): void {
  const fingers: [number, number, number, number][] = [[-104, -90, -0.22, 150], [-38, -122, -0.06, 180], [34, -120, 0.07, 172], [100, -86, 0.24, 136]];
  limb(g, [[x + 6, y + 520], [x, y + 170]], 178, skin);
  for (const [i, [fx, fy, a, len]] of fingers.entries()) limb(g, [[x + fx * 0.86, y + fy + 60], [x + fx + Math.sin(a + wave * (i - 1.5)) * len, y + fy - Math.cos(a) * len]], 66, skin);
  limb(g, [[x + 90, y + 90], [x + 190, y + 10], [x + 226, y - 50]], 70, skin);
  inkShape(g, smooth([[x - 142, y - 84], [x, y - 122], [x + 138, y - 80], [x + 142, y + 60], [x + 92, y + 190], [x - 92, y + 190], [x - 146, y + 50]], true, 7), { fill: skin, line: 9, shade: true, lit: 0.94 });
  // The seams between palm, fingers and arm
  g.poly(flat(smooth([[x - 116, y - 108], [x, y - 140], [x + 112, y - 104], [x + 122, y - 40], [x - 124, y - 40]], true, 6))).fill(skin);
  g.poly(flat(wonkyBox(x - 78, y + 150, 156, 80, 20, 2))).fill(skin);
  const crease = shadeOf(skin, 0.38);
  inkStroke(g, [[x - 118, y - 6], [x - 20, y - 40], [x + 100, y - 34]], 9, crease, 0.2);
  inkStroke(g, [[x - 112, y + 40], [x, y + 10], [x + 96, y + 16]], 8, crease, 0.2);
}
export function cactusFace(g: Graphics, x: number, y: number, k: number): void {
  inkShape(g, at(smooth([[-34, 70], [-38, -20], [-20, -70], [20, -70], [38, -20], [34, 70]], true, 6), x, y, k), { fill: 0x3fbf5a, line: 6, shade: true, lit: 0.85 });
  for (const s of [-1, 1]) g.circle(x + s * 13 * k, y - 20 * k, 6 * k).fill(INK);
  inkStroke(g, at([[-14, 6], [0, 16], [14, 6]], x, y, k), 6 * k, INK, 0.4);
}
