import type { Graphics } from 'pixi.js';
import type { LoopTool } from '../audio/tool-sounds';
import type { SkinTool } from '../core/skin';
import { STEEL, SimpleTool, handle, shiver } from './clinic-draw';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';
import { drawSalve, drawSpray, drawTweezers } from './trauma-tools';

export const SKIN_TOOL_NAMES: Record<SkinTool, string> = {
  cloth: 'Feuchtes Tuch', swabs: 'Drück-Stäbchen', tonic: 'Hauttonic', steam: 'Dampf', loop: 'Schlinge', file: 'Feile', freezer: 'Eisspray', tweezers: 'Pinzette', bronzer: 'Bräuner', brush: 'Malpinsel', glitter: 'Glitzer',
  cream: 'Fettcreme', wrap: 'Feuchtverband', tickcard: 'Zeckenkarte', spray: 'Spray', pen: 'Stift', sunscreen: 'Sonnencreme', gel: 'Kühlgel', lens: 'Leuchtlupe', footbath: 'Fußbad', powder: 'Puder', laser: 'Laser',
  testdrops: 'Testtropfen', comb: 'Kamm',
  pricker: 'Mini-Pikser',
};
export const SKIN_SOUNDS: Record<SkinTool, LoopTool | undefined> = {
  cloth: 'massage', swabs: 'squeeze', tonic: 'spray', steam: 'dryer', loop: 'noodle', file: 'scraper', freezer: 'freeze', tweezers: 'pick', bronzer: 'dye', brush: 'lipstick', glitter: undefined,
  cream: 'shampoo', wrap: 'bandage', tickcard: 'rod', spray: 'foam', pen: 'liner', sunscreen: 'lipBalm', gel: undefined, lens: 'loupe', footbath: 'shower', powder: 'blush', laser: 'laser',
  testdrops: undefined, comb: 'massage',
  pricker: undefined,
};
const DRAW: Record<SkinTool, (g: Graphics) => void> = {
  cloth: (g) => { inkShape(g, smooth([[-88, -34], [-20, -54], [44, -40], [90, -46], [78, 42], [14, 62], [-70, 50]], true, 7), { fill: 0x9fe0ff, line: 8, shade: true, lit: 0.92 }); for (const x of [-44, 4, 48]) inkStroke(g, [[x, -34], [x + 6, 0], [x - 2, 36]], 7, 0xffffff, 0.3); handle(g, 0x57b8ff, 52, 15); },
  swabs: (g) => { for (const s of [-1, 1]) { inkStroke(g, [[s * 62, 0], [s * 34, 110], [s * 12, 230]], 17, INK, 0.9); inkStroke(g, [[s * 62, 4], [s * 34, 110], [s * 12, 228]], 8, 0xd6f7ff, 0.9); inkShape(g, ellipse(s * 62, -2, 23, 31, 22), { fill: 0xffffff, line: 6, shade: 0xc9d3f7, lit: 0.84 }); } },
  tonic: (g) => drawSpray(g, 0xb9f08a),
  steam: (g) => { inkShape(g, wonkyBox(-62, 20, 124, 96, 34, 3), { fill: 0xffffff, line: 8, shade: 0xc9d3f7, lit: 0.9 }); inkShape(g, wonkyBox(-24, -12, 48, 38, 9, 1), { fill: 0x4b3b7a, line: 6 }); g.circle(0, 68, 17).fill(0xff5fae).stroke({ color: INK, width: 5 }); handle(g, 0xff5fae, 112, 18); },
  loop: (g) => { g.ellipse(0, -2, 17, 25).stroke({ color: INK, width: 17 }).ellipse(0, -2, 17, 25).stroke({ color: STEEL, width: 8 }); inkStroke(g, [[0, 22], [2, 70], [0, 130]], 17, INK, 0.9); inkStroke(g, [[0, 24], [2, 70], [0, 126]], 8, STEEL, 0.9); handle(g, 0x19d3b0, 116, 17); },
  file: (g) => { inkShape(g, wonkyBox(-32, -60, 64, 190, 30, 2), { fill: 0xffc27a, line: 7, shade: true, lit: 0.9 }); for (let i = 0; i < 18; i++) g.circle(-18 + (i % 3) * 18, -40 + Math.floor(i / 3) * 27, 3).fill(0x8a5a2b); handle(g, 0xff5fae, 122, 22); },
  freezer: (g) => { drawSpray(g, 0x57b8ff); for (let i = 0; i < 3; i++) inkStroke(g, [[Math.cos(i * 1.05) * 22, 180 + Math.sin(i * 1.05) * 22], [0, 180], [-Math.cos(i * 1.05) * 22, 180 - Math.sin(i * 1.05) * 22]], 7, 0x57b8ff, 0.9); },
  tweezers: (g) => drawTweezers(g, 0xffb3d1),
  bronzer: (g) => { inkShape(g, smooth([[-64, 0], [-40, -44], [40, -46], [66, 0], [50, 50], [-48, 52]], true, 7), { fill: 0xffd9a8, line: 8, shade: true, lit: 0.88 }); inkShape(g, wonkyBox(-26, 48, 52, 32, 8, 1), { fill: 0xffd21f, line: 6 }); handle(g, 0xb8703a, 76, 24); },
  brush: (g) => { inkShape(g, smooth([[0, -34], [22, 0], [20, 44], [-20, 44], [-22, 0]], true, 6), { fill: 0xff5fae, line: 7, shade: true, lit: 0.84 }); inkShape(g, wonkyBox(-21, 42, 42, 36, 5, 1), { fill: STEEL, line: 6 }); handle(g, 0x3a7bff, 74, 15); },
  glitter: (g) => { inkShape(g, wonkyBox(-38, -6, 76, 50, 10, 2), { fill: 0xffd21f, line: 7 }); for (const x of [-18, 0, 18]) g.circle(x, 10, 5).fill(INK); inkShape(g, wonkyBox(-46, 42, 92, 170, 22, 3), { fill: 0xd6c6ff, line: 7, shade: true, lit: 0.9 }); for (let i = 0; i < 7; i++) inkShape(g, starPoly(-24 + (i % 3) * 25, 76 + Math.floor(i / 3) * 44, 4, 13, 5), { fill: [0xffffff, 0xffd21f, 0xff8ac6][i % 3]!, line: 3 }); },
  cream: (g) => { inkShape(g, smooth([[-50, 14], [-34, -22], [-8, -16], [6, -46], [30, -18], [52, 14]], true, 6), { fill: 0xffffff, line: 7, shade: 0xd9e3f7, lit: 0.88 }); inkShape(g, wonkyBox(-70, 10, 140, 92, 18, 3), { fill: 0x7fd8c8, line: 8, shade: true, lit: 0.9 }); handle(g, 0xffffff, 98, 16); },
  wrap: (g) => { inkShape(g, ellipse(0, 30, 70, 62, 30), { fill: 0xd6f7ff, line: 8, shade: 0x9fd8e8, lit: 0.88 }); for (const r of [48, 31, 15]) g.ellipse(0, 30, r, r * 0.88).stroke({ color: 0x8cc8dc, width: 5 }); handle(g, 0x19d3b0, 92, 14); },
  tickcard: (g) => { inkShape(g, [[-60, 0], [-9, -4], [0, 44], [9, -4], [60, 0], [64, 150], [-64, 150]], { fill: 0xffd21f, line: 8, shade: true, lit: 0.94 }); g.ellipse(0, 96, 17, 21).fill(INK); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) inkStroke(g, [[s * 14, 86 + i * 11], [s * 28, 80 + i * 14], [s * 34, 88 + i * 15]], 5, INK, 0.6); },
  spray: (g) => drawSpray(g, 0x5fd0ff),
  pen: (g) => { inkShape(g, [[0, -8], [14, 34], [-14, 34]], { fill: 0x4b3b7a, line: 6 }); handle(g, 0x9b59f0, 32, 16); },
  sunscreen: (g) => { drawSalve(g, 0xffa53a); inkShape(g, ellipse(0, 166, 36, 36, 24), { fill: 0xffd21f, line: 6 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; inkStroke(g, [[Math.cos(a) * 41, 166 + Math.sin(a) * 41], [Math.cos(a) * 48, 166 + Math.sin(a) * 48], [Math.cos(a) * 54, 166 + Math.sin(a) * 54]], 7, INK, 0.8); } },
  gel: (g) => drawSalve(g, 0x57b8ff),
  lens: (g) => { handle(g, 0x3a7bff, 92, 20); g.circle(0, 0, 82).fill({ color: 0xd9fbff, alpha: 0.25 }).stroke({ color: INK, width: 30 }).circle(0, 0, 82).stroke({ color: 0xffd21f, width: 16 }); inkStroke(g, [[-50, -20], [-34, -44], [-8, -56]], 13, 0xffffff, 0.2); },
  footbath: (g) => { inkShape(g, smooth([[-42, -20], [40, -26], [66, 40], [56, 110], [-56, 110], [-66, 40]], true, 6), { fill: 0x7fe8ff, line: 8, shade: true, lit: 0.88 }); for (const [x, y, r] of [[-26, -30, 15], [2, -40, 20], [30, -28, 13]] as const) inkShape(g, ellipse(x, y, r, r, 16), { fill: 0xffffff, line: 4 }); handle(g, 0x2f9bff, 104, 20); },
  powder: (g) => { inkShape(g, ellipse(0, 2, 66, 52, 30), { fill: 0xffffff, line: 8, shade: 0xd9e3f7, lit: 0.86 }); inkShape(g, wonkyBox(-30, 44, 60, 30, 9, 2), { fill: 0xff8ac6, line: 6 }); handle(g, 0xff8ac6, 70, 16); },
  laser: (g) => { inkShape(g, [[-9, -10], [9, -10], [26, 40], [-26, 40]], { fill: STEEL, line: 6 }); inkShape(g, wonkyBox(-38, 36, 76, 90, 18, 3), { fill: 0x4b3b7a, line: 7, shade: true, lit: 0.88 }); for (const [y, c] of [[62, 0xff3d3d], [92, 0x3fdc5a]] as const) g.circle(0, y, 10).fill(c).stroke({ color: INK, width: 4 }); handle(g, 0x19d3b0, 122, 24); },
  testdrops: (g) => {
    inkShape(g, smooth([[-9, 0], [9, 0], [16, 50], [-16, 50]], true, 5), { fill: 0xeaffff, line: 6 });
    inkShape(g, wonkyBox(-26, 48, 52, 40, 9, 2), { fill: 0xff8a1f, line: 6 });
    inkShape(g, wonkyBox(-46, 84, 92, 170, 24, 3), { fill: 0x57b8ff, line: 7, shade: true, lit: 0.88 });
    g.circle(0, 160, 24).fill(0xffffff).stroke({ color: INK, width: 5 });
  },
  comb: (g) => {
    inkShape(g, wonkyBox(-96, 26, 192, 46, 14, 2), { fill: 0xff3d8b, line: 8, shade: true, lit: 0.88 });
    for (let i = 0; i < 9; i++) inkShape(g, wonkyBox(-88 + i * 21, -44, 11, 76, 4, 0.5), { fill: 0xff3d8b, line: 5 });
    handle(g, 0xff3d8b, 66, 18);
  },
  pricker: (g) => {
    // More a pen with a smile than a needle
    inkShape(g, [[0, -10], [7, 14], [-7, 14]], { fill: STEEL, line: 4 });
    inkShape(g, wonkyBox(-24, 12, 48, 40, 12, 2), { fill: 0xffd21f, line: 6 });
    handle(g, 0xff8ac6, 48, 24);
    for (const s of [-1, 1]) g.circle(s * 9, 100, 4.5).fill(INK);
    inkStroke(g, [[-8, 114], [0, 120], [8, 114]], 5, INK, 0.4);
  },
};
const cloud = (g: Graphics, time: number, color: number, up: number): void => { for (let i = 0; i < 6; i++) { const t = (time * 0.9 + i / 6) % 1; g.poly(flat(ellipse(Math.sin(i * 2.3) * 70 * t, -20 - t * up, 14 + t * 34, 12 + t * 26, 16) as Pt[])).fill({ color, alpha: 0.65 * (1 - t) }); } };
export const createSkinTool = (id: string): SimpleTool => {
  const draw = DRAW[id as SkinTool];
  switch (id as SkinTool) {
    case 'swabs': return new SimpleTool(id, draw, (base, _, time, working, progress) => { base.scale.x = working ? 1 - Math.min(1, progress) * 0.42 : 1; base.x = working ? Math.sin(time * 40) * 2 * progress : 0; });
    case 'tweezers': return new SimpleTool(id, draw, (base, _, __, working) => { base.scale.x = working ? 0.62 : 1; });
    case 'steam': return new SimpleTool(id, draw, (_, moving, time, working) => { if (working) cloud(moving, time, 0xffffff, 150); });
    case 'freezer': return new SimpleTool(id, draw, (_, moving, time, working) => { if (working) cloud(moving, time, 0xbff3ff, 90); });
    case 'powder': return new SimpleTool(id, draw, (_, moving, time, working) => { if (working) cloud(moving, time, 0xffffff, 60); });
    case 'laser': return new SimpleTool(id, draw, (_, moving, time, working) => { if (working) { moving.poly(flat(starPoly(0, -18, 9, 46 + Math.sin(time * 50) * 9, 17, time * 9))).fill({ color: 0xff3d8b, alpha: 0.8 }); moving.circle(0, -18, 14).fill(0xffffff); } });
    default: return new SimpleTool(id, draw, shiver(26, 5));
  }
};
