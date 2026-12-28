import type { Graphics } from 'pixi.js';
import type { ToolId } from '../core/content';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';

const STEEL = 0xdfe6ff;
const steel = { fill: STEEL, line: 6, shade: 0x9aa6d8, lit: 0.82 } as const;

function handle(g: Graphics, color: number, stripe: number, top = 96): void {
  inkShape(g, smooth([[-22, top], [24, top - 6], [34, top + 60], [30, 300], [-26, 300], [-32, top + 58]], true, 6), { fill: color, line: 7, shade: true, lit: 0.86 });
  for (const y of [top + 38, 272]) inkStroke(g, [[-30, y], [2, y + 6], [32, y - 2]], 12, stripe, 0.8);
}

/** Thin bent steel neck between tip and handle. */
function neck(g: Graphics, points: readonly Pt[], width = 17): void {
  inkStroke(g, points, width + 9, INK, 0.7);
  inkStroke(g, points, width, STEEL, 0.6);
}

function tweezers(g: Graphics, spread: number, color: number): void {
  for (const s of [-1, 1]) neck(g, [[s * spread, 26], [s * (spread + 9), 70], [s * 9, 130]], 11);
  handle(g, color, 0xffffff, 122);
}

const tooth = (x: number, y: number, k: number): Pt[] =>
  smooth([[-28, -26], [0, -18], [28, -26], [33, 4], [20, 44], [7, 18], [-7, 18], [-20, 44], [-33, 4]], true, 5).map(([a, b]): Pt => [x + a * k, y + b * k]);

/** Tube with a nozzle at the origin and a crimped end. */
function tube(g: Graphics, color: number, band: number, cap: number): void {
  inkShape(g, wonkyBox(-13, 0, 26, 34, 6, 1), { fill: cap, line: 6 });
  inkShape(g, smooth([[-18, 32], [18, 32], [46, 62], [50, 190], [44, 288], [-42, 292], [-50, 190], [-46, 62]], true, 5), { fill: color, line: 7, shade: true, lit: 0.88 });
  inkStroke(g, [[-46, 112], [0, 124], [47, 108]], 34, band, 1);
  inkShape(g, wonkyBox(-52, 282, 104, 24, 5, 3), { fill: band, line: 6 });
}

/** Drawings with the tip at the origin and the handle pointing down. */
export const INSTRUMENTS: Partial<Record<ToolId, (g: Graphics) => void>> = {
  filling: (g) => {
    // Spatula; the blob on top is drawn while moving.
    neck(g, [[0, 10], [4, 52], [0, 104]], 14);
    inkShape(g, smooth([[-34, 4], [0, 14], [34, 4], [26, 34], [0, 44], [-26, 34]], true, 5), steel);
    handle(g, 0xff8a1f, 0xffffff, 100);
  },
  sealant: (g) => {
    // Little brush sticking out of its varnish bottle.
    inkShape(g, smooth([[-4, -4], [8, 0], [17, 34], [-15, 34]], true, 4), { fill: 0x6b3f1d, line: 5 });
    inkShape(g, wonkyBox(-15, 32, 30, 22, 5, 1), steel);
    neck(g, [[0, 54], [2, 86], [0, 116]], 12);
    inkShape(g, wonkyBox(-24, 112, 48, 34, 8, 2), { fill: 0xffd21f, line: 6 });
    inkShape(g, smooth([[-26, 146], [26, 146], [54, 176], [54, 296], [-54, 298], [-54, 176]], true, 5), { fill: 0x19b8d3, line: 7, shade: true, lit: 0.86 });
    inkShape(g, smooth([[0, 186], [26, 226], [18, 256], [-18, 256], [-26, 226]], true, 5), { fill: 0xffffff, line: 5 });
    g.poly(flat(starPoly(9, 226, 4, 13, 4))).fill(0x19b8d3);
  },
  toothpaste: (g) => {
    tube(g, 0xffffff, 0xff3d6e, 0x3a7bff);
    inkShape(g, smooth([[-15, 2], [-20, -10], [-4, -14], [2, -28], [12, -14], [20, -4], [12, 4]], true, 5), { fill: 0x9ff3e4, line: 5 });
  },
  floss: (g) => {
    inkStroke(g, [[-44, 2], [0, 6], [44, 2]], 9, INK, 1);
    inkStroke(g, [[-44, 2], [0, 6], [44, 2]], 4, 0xffffff, 1);
    for (const s of [-1, 1]) {
      inkStroke(g, [[s * 45, -8], [s * 47, 46], [s * 8, 104]], 25, INK, 0.9);
      inkStroke(g, [[s * 45, -6], [s * 47, 46], [s * 8, 104]], 13, 0x57e0c8, 0.9);
    }
    handle(g, 0x57e0c8, 0xff3d8b, 100);
  },
  pick: (g) => {
    // A curly hook with a skewered pea.
    neck(g, [[-20, 16], [-12, -4], [10, -2], [16, 22], [4, 60], [0, 112]], 9);
    inkShape(g, ellipse(-22, 20, 15, 14), { fill: 0x5fc93a, line: 5, shade: true, lit: 0.75 });
    g.circle(-26, 17, 2.6).circle(-18, 18, 2.6).fill(INK);
    handle(g, 0xff8a1f, 0xfff3b0);
  },
  scraper: (g) => {
    // Broad jagged shovel.
    inkShape(g, [[-42, 8], [-30, -8], [-20, 6], [-9, -10], [2, 5], [13, -10], [24, 6], [35, -7], [44, 10], [36, 52], [16, 66], [-14, 66], [-36, 52]], steel);
    for (const x of [-18, 2, 21]) inkStroke(g, [[x, 22], [x + 1, 46]], 6, INK, 0.4);
    neck(g, [[0, 64], [3, 86], [0, 118]], 14);
    handle(g, 0x7a5cff, 0xa5e52d);
  },
  tongueCleaner: (g) => {
    const loop = ellipse(0, 40, 46, 42, 26);
    g.poly(flat(loop)).stroke({ color: INK, width: 24 });
    g.poly(flat(loop)).stroke({ color: 0xff6fae, width: 12 });
    for (let i = -2; i <= 2; i++) inkStroke(g, [[i * 15, 2 + Math.abs(i) * 5], [i * 16, -10 + Math.abs(i) * 6]], 6, INK, 0.7);
    handle(g, 0xff6fae, 0xffd21f, 88);
  },
  xray: (g) => {
    inkShape(g, wonkyBox(-58, -2, 116, 100, 24, 4), { fill: 0x3b2d70, line: 8 });
    inkShape(g, wonkyBox(-42, 13, 84, 68, 12, 3), { fill: 0x7dffb0, line: 5 });
    inkShape(g, tooth(0, 42, 0.62), { fill: 0xffffff, line: 4 });
    inkShape(g, ellipse(0, -10, 24, 11), { fill: 0xffd21f, line: 5 });
    handle(g, 0x19d3b0, 0x3b2d70, 104);
  },
  loupe: (g) => {
    // A torch whose lens is a magnifying glass.
    g.circle(0, 34, 42).fill(INK).circle(0, 34, 34).fill(0xffc21a).circle(0, 34, 25).fill(0xd8f8ff);
    inkStroke(g, [[-14, 26], [-6, 18]], 8, 0xffffff, 0.6);
    g.circle(4, 38, 7).fill(0x9be02b).stroke({ color: INK, width: 3 });
    inkShape(g, wonkyBox(-17, 74, 34, 30, 7, 2), { fill: 0x3b2d70, line: 6 });
    handle(g, 0xff3d8b, 0xffd21f, 100);
  },
  mirror: (g) => {
    // Round glass on a long stem.
    inkStroke(g, [[0, 70], [0, 150]], 17, INK, 1);
    inkStroke(g, [[0, 70], [0, 150]], 8, 0xc7d0f5, 1);
    inkShape(g, ellipse(0, 26, 50, 48), { fill: 0xc7d0f5, line: 8, shade: 0x8a96cc, lit: 0.8 });
    inkShape(g, ellipse(0, 26, 37, 35), { fill: 0xbfeaff, line: 5 });
    inkShape(g, tooth(3, 30, 0.42), { fill: 0xffffff, line: 4 });
    inkStroke(g, [[-24, 22], [-10, 4]], 9, 0xffffff, 0.6);
    handle(g, 0x8a96cc, 0xffffff, 140);
  },
  whitener: (g) => {
    // A blue lamp with a tooth on it that is much too white.
    inkShape(g, smooth([[-46, 4], [46, 4], [34, 62], [-34, 62]], true, 4), { fill: 0x3a7bff, line: 8, shade: true, lit: 0.8 });
    inkShape(g, ellipse(0, 6, 44, 15), { fill: 0xbfe6ff, line: 6 });
    inkShape(g, wonkyBox(-36, 60, 72, 64, 14, 2), { fill: 0xffffff, line: 7, shade: 0xb9c5f5, lit: 0.85 });
    inkShape(g, tooth(0, 90, 0.52), { fill: 0xffffff, line: 4 });
    handle(g, 0x3a7bff, 0xffffff, 122);
  },
  syringe: (g) => {
    inkStroke(g, [[0, 0], [1, 26], [0, 52]], 8, INK, 0.4);
    inkShape(g, wonkyBox(-15, 46, 30, 22, 6, 1), { fill: 0xff8a1f, line: 5 });
    inkShape(g, wonkyBox(-32, 64, 64, 136, 12, 2), { fill: 0xe9fbff, line: 7 });
    inkShape(g, wonkyBox(-25, 96, 50, 98, 8, 2), { fill: 0xc27bff, line: 4 });
    inkShape(g, ellipse(-7, 138, 5, 6), { fill: INK, line: 1 });
    inkShape(g, ellipse(11, 136, 5, 6), { fill: INK, line: 1 });
    inkStroke(g, [[-12, 158], [2, 168], [15, 156]], 6, INK, 0.5);
    inkShape(g, wonkyBox(-50, 196, 100, 18, 7, 2), { fill: 0xff8a1f, line: 6 });
  },
  spreader: (g) => {
    for (const s of [-1, 1]) {
      inkShape(g, smooth([[s * 6, 0], [s * 26, -4], [s * 32, 26], [s * 20, 84], [s * 4, 92]], true, 5), steel);
      inkStroke(g, [[s * 6, 112], [s * 38, 170], [s * 26, 300]], 34, INK, 0.9);
      inkStroke(g, [[s * 6, 112], [s * 38, 170], [s * 26, 296]], 21, 0x57b8ff, 0.9);
    }
    inkShape(g, starPoly(0, 104, 6, 27, 19), { fill: 0xffd21f, line: 6 });
  },
  pliers: (g) => {
    for (const s of [-1, 1]) {
      inkShape(g, ([[s * 4, 2], [s * 19, -4], [s * 38, 30], [s * 26, 80], [s * 2, 92], [s * 17, 52], [s * 9, 34], [s * 16, 24]] as Pt[]), steel);
      inkStroke(g, [[s * 4, 104], [s * 46, 178], [s * 32, 300]], 38, INK, 0.9);
      inkStroke(g, [[s * 4, 104], [s * 46, 178], [s * 32, 296]], 24, 0xff3d4f, 0.9);
    }
    inkShape(g, ellipse(0, 98, 23, 23), steel);
    inkStroke(g, [[-8, 92], [8, 104]], 6, INK, 0.7);
  },
  spareTooth: (g) => {
    tweezers(g, 30, 0xa5e52d);
    inkShape(g, tooth(0, 10, 1.15), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.82 });
    g.circle(-10, 4, 4.5).circle(12, 4, 4.5).fill(INK);
    inkStroke(g, [[-8, 16], [1, 22], [11, 15]], 5, INK, 0.5);
  },
  mouthwash: (g) => {
    inkShape(g, wonkyBox(-17, 0, 34, 40, 7, 2), { fill: 0xffffff, line: 6 });
    inkShape(g, smooth([[-20, 40], [20, 40], [54, 84], [56, 290], [-54, 294], [-56, 84]], true, 6), { fill: 0x2fdc8a, line: 7, shade: true, lit: 0.86 });
    inkShape(g, wonkyBox(-40, 122, 82, 96, 14, 3), { fill: 0xffffff, line: 5 });
    // A germ crossed out.
    inkShape(g, starPoly(0, 170, 8, 29, 20), { fill: 0xa5e52d, line: 4 });
    inkStroke(g, [[-28, 200], [0, 170], [28, 138]], 11, 0xff3d4f, 0.9);
  },
  glue: (g) => {
    inkShape(g, smooth([[-5, 0], [6, 0], [22, 60], [-20, 60]], true, 4), { fill: 0xff3d4f, line: 6 });
    inkShape(g, smooth([[-28, 58], [30, 56], [50, 108], [46, 292], [-44, 292], [-50, 108]], true, 6), { fill: 0xfff3b0, line: 7, shade: true, lit: 0.86 });
    inkShape(g, starPoly(0, 176, 9, 44, 30), { fill: 0x3a7bff, line: 5 });
    inkStroke(g, [[-18, 178], [0, 190], [18, 174]], 9, 0xffffff, 0.7);
  },
  crown: (g) => {
    tweezers(g, 32, 0xc23df0);
    inkShape(g, [[-40, -34], [-20, -8], [0, -46], [21, -8], [41, -32], [34, 38], [-33, 40]], { fill: 0xffc21a, line: 7, shade: true, lit: 0.8 });
    for (const [x, c] of [[-18, 0xff3d6e], [1, 0x57b8ff], [19, 0x5cf06a]] as const) inkShape(g, ellipse(x, 20, 8, 8), { fill: c, line: 4 });
  },
  bridge: (g) => {
    tweezers(g, 40, 0x3a7bff);
    inkStroke(g, [[-66, 22], [0, 30], [66, 22]], 25, INK, 1);
    inkStroke(g, [[-66, 22], [0, 30], [66, 22]], 13, 0xffc21a, 1);
    for (const x of [-46, 0, 46]) inkShape(g, wonkyBox(x - 22, -28, 44, 52, 13, 3), { fill: 0xffffff, line: 6, shade: 0xc9d3f7, lit: 0.82 });
  },
  braces: (g) => {
    tweezers(g, 36, 0xff3d8b);
    inkStroke(g, [[-78, -6], [-30, 14], [30, 14], [78, -6]], 15, INK, 1);
    inkStroke(g, [[-78, -6], [-30, 14], [30, 14], [78, -6]], 6, STEEL, 1);
    [[-60, 0, 0xff5fae], [-21, 12, 0x5cf06a], [20, 12, 0x57b8ff], [59, 0, 0xffd21f]].forEach(([x, y, c]) => inkShape(g, wonkyBox(x! - 14, y! - 14, 28, 28, 6, 2), { fill: c!, line: 5 }));
  },
  lipBalm: (g) => {
    inkShape(g, smooth([[-24, 62], [-24, 14], [6, -8], [25, 4], [25, 62]], true, 5), { fill: 0xff7fb6, line: 6, shade: true, lit: 0.8 });
    inkShape(g, wonkyBox(-32, 56, 64, 56, 8, 2), { fill: 0xffd21f, line: 6, shade: true, lit: 0.82 });
    inkShape(g, wonkyBox(-41, 106, 82, 194, 16, 3), { fill: 0xe0337a, line: 7, shade: true, lit: 0.86 });
    inkShape(g, smooth([[-26, 176], [-9, 164], [0, 170], [9, 164], [26, 176], [0, 198]], true, 5), { fill: 0xffffff, line: 5 });
  },
  razor: (g) => {
    inkShape(g, wonkyBox(-56, -4, 112, 46, 13, 3), { fill: 0x57b8ff, line: 7, shade: true, lit: 0.82 });
    for (let i = 0; i < 6; i++) inkStroke(g, [[-41 + i * 16, 8], [-40 + i * 16, -14]], 9, INK, 0.8);
    inkShape(g, smooth([[-34, 40], [34, 40], [44, 110], [36, 300], [-34, 300], [-44, 110]], true, 6), { fill: 0x3b2d70, line: 7, shade: true, lit: 0.86 });
    inkShape(g, wonkyBox(-13, 100, 26, 56, 12, 2), { fill: 0xff3d4f, line: 5 });
  },
};
