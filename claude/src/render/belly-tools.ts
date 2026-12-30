import { Container, Graphics } from 'pixi.js';
import { type BellyTool, ITEMS } from '../core/belly';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';
import type { Art } from './tools';

export const BELLY_TOOL_NAMES: Record<BellyTool, string> = {
  stethoscope: 'Stethoskop', xray: 'Röntgen', massage: 'Massage', meter: 'Pupsometer', rod: 'Angel', foam: 'Löschschaum', plum: 'Pflaumen', tea: 'Kamillentee', bottle: 'Wärmflasche', juice: 'Testsaft', balloon: 'Ballon',
};
const STEEL = 0xdfe6ff;

/** What was swallowed, about 90 wide. */
export function drawItem(g: Graphics, item: number, x: number, y: number, k = 1): void {
  const at = (pts: readonly Pt[]): Pt[] => pts.map(([a, b]): Pt => [x + a * k, y + b * k]);
  const line = 6 * Math.min(1, k);
  switch (ITEMS[item]) {
    case 'duck':
      inkShape(g, at(smooth([[-44, 2], [-30, -8], [-6, -4], [0, -34], [26, -38], [34, -16], [26, 2], [38, 18], [16, 36], [-26, 34]], true, 6)), { fill: 0xffd21f, line, shade: true, lit: 0.84 });
      inkShape(g, at([[32, -26], [52, -18], [33, -12]]), { fill: 0xff7a1a, line });
      g.circle(x + 18 * k, y - 23 * k, 4.5 * k).fill(INK);
      break;
    case 'key':
      g.circle(x - 24 * k, y, 19 * k).stroke({ color: INK, width: 21 * k }).circle(x - 24 * k, y, 19 * k).stroke({ color: 0xffd21f, width: 10 * k });
      inkShape(g, at([[-4, -6], [44, -6], [44, 18], [34, 18], [34, 7], [24, 7], [24, 16], [15, 16], [15, 6], [-4, 6]]), { fill: 0xffd21f, line });
      break;
    case 'spoon':
      inkShape(g, at(ellipse(-26, 0, 24, 16, 20)), { fill: STEEL, line, shade: 0x9aa6d8, lit: 0.8 });
      inkShape(g, at(wonkyBox(-4, -5, 52, 10, 4, 1)), { fill: STEEL, line });
      break;
    case 'marble':
      inkShape(g, at(ellipse(0, 0, 32, 32, 26)), { fill: 0x57b8ff, line, shade: true, lit: 0.8 });
      inkStroke(g, at([[-20, 8], [0, -14], [20, 6]]), 13 * k, 0xffd21f, 0.2);
      break;
    default:
      inkShape(g, at(wonkyBox(-24, -34, 48, 32, 7, 1)), { fill: 0x9fd8ff, line });
      inkShape(g, at(wonkyBox(-30, 2, 60, 34, 7, 1)), { fill: 0xff5fae, line });
      for (const s of [-1, 1]) g.circle(x + s * 11 * k, y - 18 * k, 6 * k).fill(INK);
      inkStroke(g, at([[0, -36], [0, -48]]), 6 * k, INK, 1);
      g.circle(x, y - 50 * k, 6 * k).fill(0xffd21f).stroke({ color: INK, width: 3 });
  }
}

/** A tool of the tummy practice with its tip at the origin and the handle pointing down. */
export class BellyToolArt implements Art {
  readonly view = new Container();
  private readonly base = new Graphics();
  private readonly moving = new Graphics();

  constructor(readonly id: BellyTool) {
    this.view.addChild(this.moving, this.base);
    const g = this.base;
    const handle = (fill: number, y = 110, half = 26): void => inkShape(g, smooth([[-half, y], [half, y - 4], [half + 9, y + 50], [half + 3, 300], [-half - 2, 300], [-half - 9, y + 50]], true, 6), { fill, line: 7, shade: true, lit: 0.86 });
    switch (id) {
      case 'stethoscope':
        inkStroke(g, [[0, 40], [-50, 120], [40, 190], [0, 300]], 26, INK, 1);
        inkStroke(g, [[0, 40], [-50, 120], [40, 190], [0, 300]], 13, 0x7d5bd0, 1);
        inkShape(g, ellipse(0, 6, 50, 46, 30), { fill: STEEL, line: 7, shade: 0x9aa6d8, lit: 0.86 });
        inkShape(g, ellipse(0, 6, 28, 25, 24), { fill: 0xff5fae, line: 5 });
        break;
      case 'xray':
        // A hollow ring; what it shows is drawn on the belly.
        handle(0x18b89a, 122, 24);
        g.circle(0, 0, 112).stroke({ color: INK, width: 34 }).circle(0, 0, 112).stroke({ color: 0x19d3b0, width: 19 });
        for (let i = 0; i < 5; i++) { const a = -2.4 + i * 0.42; g.circle(Math.cos(a) * 112, Math.sin(a) * 112, 6).fill(0xffd21f).stroke({ color: INK, width: 3 }); }
        break;
      case 'massage':
        // A foam hand, so nobody mistakes it for the glove.
        inkShape(g, smooth([[-60, 120], [-66, 40], [-48, -46], [-32, -46], [-26, 10], [-18, -70], [0, -72], [6, 8], [16, -62], [34, -58], [32, 16], [48, -30], [64, -22], [58, 60], [48, 130]], true, 5), { fill: 0xffb03a, line: 7, shade: true, lit: 0.9 });
        inkShape(g, smooth([[-14, 58], [-34, 36], [-18, 22], [-4, 34], [10, 22], [26, 36], [4, 62]], true, 5), { fill: 0xff3d6e, line: 4 });
        handle(0xff8a1f, 124, 34);
        break;
      case 'meter':
        handle(0x4b3b7a, 118, 20);
        inkShape(g, smooth([[-80, 110], [-86, 30], [-50, -34], [0, -52], [50, -34], [86, 30], [80, 110]], true, 6), { fill: 0xffffff, line: 8, shade: 0xc9d3f7, lit: 0.9 });
        for (const [i, c] of [0x3fdc5a, 0xa5e52d, 0xffd21f, 0xff8a1f, 0xff3d3d].entries()) {
          const a = Math.PI + (i / 5) * Math.PI;
          g.beginPath().arc(0, 74, 62, a + 0.04, a + Math.PI / 5 - 0.04).stroke({ color: c, width: 19 });
        }
        break;
      case 'rod':
        inkShape(g, smooth([[-7, 10], [7, 10], [12, 160], [16, 300], [-16, 300], [-12, 160]], true, 5), { fill: 0xb87333, line: 6, shade: true, lit: 0.84 });
        inkShape(g, ellipse(26, 190, 25, 25, 22), { fill: STEEL, line: 6 });
        inkStroke(g, [[0, 14], [0, -14], [12, -30], [22, -14], [14, -4]], 13, INK, 0.7);
        break;
      case 'foam':
        inkShape(g, wonkyBox(-13, 20, 26, 60, 5, 1), { fill: 0x4b3b7a, line: 6 });
        inkShape(g, [[-34, -8], [34, -10], [15, 40], [-15, 40]], { fill: 0x4b3b7a, line: 6 });
        inkShape(g, smooth([[-44, 82], [44, 80], [54, 130], [50, 300], [-50, 300], [-54, 130]], true, 6), { fill: 0xff3d3d, line: 7, shade: true, lit: 0.88 });
        inkShape(g, wonkyBox(-34, 150, 68, 72, 9, 2), { fill: 0xffffff, line: 5 });
        inkShape(g, smooth([[0, 164], [16, 188], [10, 208], [-10, 208], [-16, 188]], true, 5), { fill: 0xff8a1f, line: 4 });
        break;
      case 'plum':
        inkShape(g, smooth([[-10, 80], [10, 80], [16, 190], [12, 300], [-14, 300], [-16, 190]], true, 5), { fill: STEEL, line: 6 });
        inkShape(g, ellipse(0, 24, 54, 60, 28), { fill: 0x7a2fa8, line: 7, shade: true, lit: 0.84 });
        inkStroke(g, [[4, -30], [-6, 10], [4, 70]], 7, 0x3e1160, 0.2);
        inkShape(g, smooth([[4, -34], [26, -60], [52, -50], [28, -30]], true, 5), { fill: 0x5cc046, line: 5 });
        break;
      case 'tea':
        inkShape(g, smooth([[-62, -6], [62, -10], [52, 92], [28, 118], [-28, 118], [-52, 92]], true, 5), { fill: 0xfff6df, line: 7, shade: 0xe7d3a4, lit: 0.9 });
        g.ellipse(0, -6, 52, 13).fill(0xffc84a).stroke({ color: INK, width: 5 });
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.ellipse(Math.cos(a) * 14, 54 + Math.sin(a) * 14, 9, 9).fill(0xffffff).stroke({ color: INK, width: 3 }); }
        g.circle(0, 54, 9).fill(0xffd21f).stroke({ color: INK, width: 3 });
        handle(0xffb27a, 116, 15);
        break;
      case 'juice':
        inkStroke(g, [[16, 40], [26, -30], [54, -44]], 17, INK, 1);
        inkStroke(g, [[16, 40], [26, -30], [54, -44]], 8, 0xffffff, 1);
        inkShape(g, smooth([[-50, -2], [50, -6], [42, 104], [-42, 104]], true, 5), { fill: 0xeaffff, line: 7 });
        inkShape(g, smooth([[-43, 26], [44, 22], [38, 98], [-38, 98]], true, 5), { fill: 0xff8a1f, line: 0 });
        for (const s of [-1, 1]) g.circle(s * 14, 58, 5).fill(INK);
        inkStroke(g, [[-10, 72], [0, 78], [10, 72]], 5, INK, 0.4);
        handle(0x4b3b7a, 112, 14);
        break;
      case 'balloon': break;
      case 'bottle':
        inkShape(g, wonkyBox(-24, 128, 48, 46, 8, 2), { fill: 0x4b3b7a, line: 6 });
        inkShape(g, smooth([[-66, -56], [66, -60], [82, 30], [60, 122], [22, 138], [-24, 138], [-62, 122], [-82, 30]], true, 6), { fill: 0xff5f5f, line: 8, shade: true, lit: 0.9 });
        for (const x of [-40, 0, 40]) inkStroke(g, [[x, -30], [x + 3, 30], [x, 92]], 11, 0xc93030, 0.4);
        for (const s of [-1, 1]) g.circle(s * 22, 14, 8).fill(INK);
        inkStroke(g, [[-20, 38], [0, 50], [22, 37]], 9, INK, 0.4);
        handle(0x4b3b7a, 168, 13);
        break;
    }
  }

  update(time: number, working: boolean, progress: number): void {
    const g = this.moving.clear();
    const beat = (rate: number): number => (working ? Math.sin(time * rate) : 0);
    this.base.position.set(0, 0);
    this.base.rotation = 0;
    this.base.scale.set(1);
    switch (this.id) {
      case 'balloon': {
        // Limp at first, then round and proud
        const k = 0.6 + (working || progress > 0 ? progress : 0) * 0.9 + beat(16) * 0.02;
        inkShape(g, smooth([[-9, -14], [9, -14], [13, 16], [-13, 16]], true, 4), { fill: 0xffffff, line: 5 });
        inkShape(g, smooth(([[-10, 0], [10, 0], [66, 60], [74, 130], [0, 186], [-74, 130], [-66, 60]] as const).map(([a, b]): Pt => [a * k, 16 + b * k]), true, 7), { fill: 0xff3d8b, line: 7, shade: true, lit: 0.88 });
        for (const s of [-1, 1]) g.circle(s * 20 * k, 16 + 96 * k, 6 * k).fill(INK);
        inkStroke(g, [[-14 * k, 16 + 118 * k], [0, 16 + 128 * k], [14 * k, 16 + 118 * k]], 6 * k, INK, 0.4);
        break;
      }
      case 'stethoscope': this.base.scale.set(1 + Math.max(0, beat(8)) * 0.06); break;
      case 'meter': {
        // The needle lies above the dial, so it is drawn on the picture itself.
        const a = Math.PI + (working ? Math.min(0.98, progress * 0.8 + 0.12 + beat(23) * 0.1) : 0.06) * Math.PI;
        this.view.setChildIndex(this.moving, 1);
        inkStroke(g, [[0, 74], [Math.cos(a) * 34, 74 + Math.sin(a) * 34], [Math.cos(a) * 70, 74 + Math.sin(a) * 70]], 13, INK, 0.3);
        g.circle(0, 74, 11).fill(0xff3d8b).stroke({ color: INK, width: 4 });
        break;
      }
      case 'xray':
        this.base.x = beat(60) * 1.4;
        break;
      case 'foam': this.base.position.set(beat(50) * 2, Math.abs(beat(31)) * 5); break;
      case 'bottle': this.base.scale.set(1 + beat(3) * 0.03, 1 - beat(3) * 0.03); break;
      case 'tea':
        for (let i = 0; i < 3; i++) { const t = (time * 0.6 + i / 3) % 1; inkStroke(g, [[-24 + i * 22, -20 - t * 40], [-18 + i * 22, -38 - t * 40], [-26 + i * 22, -58 - t * 40]], 9 * (1 - t), 0xffffff, 0.3); }
        break;
      case 'rod': this.base.rotation = beat(9) * 0.05; break;
      default: break;
    }
  }
}

/** A flame that knows it is not wanted; `size` shrinks to 0. */
export function drawFire(g: Graphics, x: number, y: number, size: number, time: number): void {
  const k = 0.35 + size * 0.65;
  const w = Math.sin(time * 9 + x) * 6;
  const at = (pts: readonly Pt[]): Pt[] => pts.map(([a, b]): Pt => [x + a * k, y + b * k]);
  inkShape(g, at(smooth([[-32, 22], [-38, -8], [-20, -30], [-14 + w, -58], [6, -36], [20 + w, -66], [36, -20], [34, 18], [0, 34]], true, 5)), { fill: 0xff5a1f, line: 6 });
  g.poly(flat(at(smooth([[-18, 20], [-20, 0], [-6, -16], [2 + w * 0.6, -34], [16, -8], [18, 16], [0, 26]], true, 5)))).fill(0xffd21f);
  for (const s of [-1, 1]) g.circle(x + s * 9 * k, y + 4 * k, 5 * k).fill(INK);
  inkStroke(g, at([[-9, 17], [0, 12], [9, 17]]), 5 * k, INK, 0.4);
}
export const sparkle = (g: Graphics, x: number, y: number, r: number): void => { g.poly(flat(starPoly(x, y, 4, r, r * 0.3))).fill(0xffffff).stroke({ color: INK, width: 4 }); };
