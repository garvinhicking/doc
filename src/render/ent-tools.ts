import type { Graphics } from 'pixi.js';
import type { LoopTool } from '../audio/tool-sounds';
import type { EntTool } from '../core/ent';
import { STEEL, SimpleTool, handle, shiver } from './clinic-draw';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, wonkyBox } from './ink';
import { drawTweezers } from './trauma-tools';

export const ENT_TOOL_NAMES: Record<EntTool, string> = {
  torch: 'Lampe', scope: 'Ohrspiegel', suction: 'Sauger', shower: 'Nasendusche', feather: 'Feder', hook: 'Häkchen', tweezers: 'Pinzette', gas: 'Schlafgas', mallet: 'Klopfer', dropper: 'Ohrentropfen', syringe: 'Spülspritze',
  stick: 'Taktstock', coldpack: 'Kühlkissen', spoon: 'Löffel', icecream: 'Eis', spatula: 'Spatel', tea: 'Tee', inhaler: 'Inhalator', lancet: 'Mini-Nadel', glove: 'Boxhandschuh', towel: 'Tuch', fork: 'Stimmgabel', earthermo: 'Ohrthermometer', swab: 'Tupferstäbchen',
};
export const ENT_SOUNDS: Record<EntTool, LoopTool | undefined> = {
  torch: undefined, scope: 'loupe', suction: 'suction', shower: 'spray', feather: undefined, hook: 'rod', tweezers: 'pick', gas: 'gas', mallet: undefined, dropper: undefined, syringe: 'shower',
  stick: 'floss', coldpack: 'ice', spoon: 'bandage', icecream: undefined, spatula: 'spareTooth', tea: undefined, inhaler: 'steam', lancet: undefined, glove: undefined, towel: 'massage', fork: undefined, earthermo: undefined, swab: 'massage',
};
const bottle = (g: Graphics, fill: number, cap: number): void => {
  inkShape(g, smooth([[-9, 0], [9, 0], [16, 50], [-16, 50]], true, 5), { fill: 0xeaffff, line: 6 });
  inkShape(g, wonkyBox(-26, 48, 52, 40, 9, 2), { fill: cap, line: 6 });
  inkShape(g, wonkyBox(-46, 84, 92, 170, 24, 3), { fill, line: 7, shade: true, lit: 0.88 });
};

const DRAW: Record<EntTool, (g: Graphics) => void> = {
  torch: (g) => { inkShape(g, smooth([[-38, 0], [38, -2], [26, 56], [-26, 56]], true, 5), { fill: 0xfff27a, line: 7 }); handle(g, 0x3a7bff, 54, 20); },
  scope: (g) => { inkShape(g, [[-10, -34], [10, -34], [38, 40], [-38, 40]], { fill: 0x4b3b7a, line: 6 }); inkShape(g, ellipse(0, 58, 52, 48, 28), { fill: STEEL, line: 7, shade: 0x9aa6d8, lit: 0.86 }); g.circle(0, 58, 27).fill(0xfff27a).stroke({ color: INK, width: 5 }); handle(g, 0x19d3b0, 102, 18); },
  suction: (g) => { inkShape(g, smooth([[-24, -8], [24, -10], [18, 40], [26, 110], [-26, 110], [-18, 40]], true, 6), { fill: 0xd9f7ff, line: 7, shade: 0x8fd6ee, lit: 0.84 }); handle(g, 0x9b59f0, 104, 28); },
  shower: (g) => { inkShape(g, smooth([[-14, -4], [12, -8], [26, 40], [66, 70], [70, 190], [30, 220], [-40, 216], [-62, 150], [-44, 70], [-18, 44]], true, 6), { fill: 0x7fe8ff, line: 8, shade: true, lit: 0.88 }); inkStroke(g, [[66, 90], [112, 120], [66, 180]], 19, INK, 0.7); inkStroke(g, [[66, 92], [106, 122], [66, 176]], 9, 0x7fe8ff, 0.7); handle(g, 0x2f9bff, 214, 14); },
  feather: (g) => { inkShape(g, smooth([[0, -30], [36, 10], [44, 90], [18, 170], [-18, 172], [-40, 90], [-30, 10]], true, 7), { fill: 0xff8ac6, line: 7, shade: true, lit: 0.88 }); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) inkStroke(g, [[0, 30 + i * 34], [s * 16, 20 + i * 34], [s * 30, 16 + i * 34]], 6, INK, 0.2); inkStroke(g, [[0, -20], [4, 140], [0, 300]], 12, INK, 0.7); },
  hook: (g) => { inkStroke(g, [[22, -10], [10, 14], [-12, 8], [-14, -14]], 17, INK, 0.7); inkStroke(g, [[20, -8], [10, 10], [-10, 5], [-13, -10]], 7, STEEL, 0.7); inkStroke(g, [[20, -10], [14, 70], [4, 140]], 17, INK, 0.9); inkStroke(g, [[20, -8], [14, 70], [4, 138]], 8, STEEL, 0.9); handle(g, 0xff8a1f, 130, 18); },
  tweezers: (g) => drawTweezers(g),
  gas: (g) => { inkShape(g, smooth([[-52, -26], [52, -30], [66, 20], [34, 62], [-34, 62], [-66, 22]], true, 6), { fill: 0xd6c6ff, line: 8, shade: true, lit: 0.88 }); for (const s of [-1, 1]) inkStroke(g, [[s * 20 - 10, 6], [s * 20, 14], [s * 20 + 10, 6]], 7, INK, 0.4); inkShape(g, wonkyBox(-15, 58, 30, 50, 6, 1), { fill: 0x4b3b7a, line: 5 }); handle(g, 0x9b59f0, 104, 22); },
  mallet: (g) => { handle(g, 0xb87333, 30, 11); inkShape(g, wonkyBox(-70, -30, 140, 66, 18, 3), { fill: 0xffd21f, line: 8, shade: true, lit: 0.88 }); for (const s of [-1, 1]) inkShape(g, wonkyBox(s * 66 - 12, -36, 24, 78, 8, 1), { fill: 0xff5fae, line: 6 }); },
  dropper: (g) => bottle(g, 0xffb03a, 0xff5f5f),
  syringe: (g) => { inkShape(g, [[-6, -6], [6, -6], [14, 44], [-14, 44]], { fill: STEEL, line: 5 }); inkShape(g, wonkyBox(-36, 42, 72, 150, 14, 2), { fill: 0xbff3ff, line: 8, shade: true, lit: 0.9 }); g.rect(-26, 92, 52, 88).fill(0x4cc9ff); inkShape(g, wonkyBox(-12, 190, 24, 80, 4, 1), { fill: STEEL, line: 5 }); inkShape(g, wonkyBox(-44, 262, 88, 26, 9, 1), { fill: 0x3a7bff, line: 6 }); },
  stick: (g) => { inkShape(g, ellipse(0, 0, 17, 17, 18), { fill: 0xffd21f, line: 6 }); inkShape(g, [[-6, 14], [6, 14], [11, 210], [-11, 210]], { fill: 0xfff6df, line: 6 }); inkShape(g, smooth([[-17, 206], [17, 206], [21, 290], [-21, 290]], true, 5), { fill: 0xb87333, line: 7, shade: true, lit: 0.84 }); },
  coldpack: (g) => { inkShape(g, wonkyBox(-92, -44, 184, 104, 30, 5), { fill: 0x57b8ff, line: 8, shade: true, lit: 0.9 }); for (const x of [-46, 2, 50]) for (let i = 0; i < 3; i++) inkStroke(g, [[x + Math.cos(i * 1.05) * 19, 8 + Math.sin(i * 1.05) * 19], [x, 8], [x - Math.cos(i * 1.05) * 19, 8 - Math.sin(i * 1.05) * 19]], 6, 0xffffff, 0.8); handle(g, 0xffffff, 56, 15); },
  spoon: (g) => { inkShape(g, ellipse(0, 0, 46, 58, 28), { fill: STEEL, line: 8, shade: 0x9aa6d8, lit: 0.8 }); inkShape(g, wonkyBox(-9, 56, 18, 80, 4, 1), { fill: STEEL, line: 5 }); handle(g, 0xff5fae, 130, 16); },
  icecream: (g) => { inkShape(g, [[-44, 54], [44, 54], [0, 190]], { fill: 0xe0a050, line: 7, shade: true, lit: 0.85 }); for (const [x, y, c] of [[-28, 26, 0xff9ac4], [28, 24, 0xb9f08a], [0, -18, 0xfff3b0]] as const) inkShape(g, ellipse(x, y, 40, 38, 24), { fill: c, line: 7, shade: true, lit: 0.86 }); inkShape(g, ellipse(6, -58, 13, 13, 16), { fill: 0xe8174f, line: 5 }); handle(g, 0xffffff, 176, 12); },
  spatula: (g) => { inkShape(g, wonkyBox(-27, -52, 54, 230, 26, 2), { fill: 0xf0c98a, line: 7, shade: true, lit: 0.9 }); handle(g, 0xf0c98a, 170, 22); },
  tea: (g) => { inkShape(g, smooth([[-62, -6], [62, -10], [52, 92], [28, 118], [-28, 118], [-52, 92]], true, 5), { fill: 0xd6f7ff, line: 7, shade: 0x9fd8e8, lit: 0.9 }); g.ellipse(0, -6, 52, 13).fill(0x9ccf5a).stroke({ color: INK, width: 5 }); handle(g, 0x5cc046, 116, 15); },
  inhaler: (g) => { inkShape(g, smooth([[-50, -20], [50, -24], [58, 24], [28, 56], [-28, 56], [-58, 26]], true, 6), { fill: 0xbff3ff, line: 8, shade: true, lit: 0.88 }); inkShape(g, wonkyBox(-15, 52, 30, 40, 6, 1), { fill: 0x5cc046, line: 5 }); inkShape(g, wonkyBox(-52, 88, 104, 120, 30, 3), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.9 }); inkShape(g, ellipse(0, 148, 26, 26, 22), { fill: 0x5cc046, line: 5 }); handle(g, 0x5cc046, 204, 16); },
  lancet: (g) => { inkStroke(g, [[0, -14], [3, 40], [0, 92]], 14, INK, 0.3); inkStroke(g, [[0, -8], [3, 40], [0, 90]], 6, STEEL, 0.4); handle(g, 0xb18cff, 84, 15); },
  glove: (g) => { inkShape(g, smooth([[-60, 30], [-56, -34], [-10, -58], [46, -44], [66, 6], [48, 62], [-30, 74]], true, 7), { fill: 0xff3d3d, line: 9, shade: true, lit: 0.86 }); inkShape(g, ellipse(-46, 22, 25, 33, 20), { fill: 0xff5f5f, line: 7 }); inkShape(g, wonkyBox(-38, 66, 84, 48, 10, 3), { fill: 0xffffff, line: 7 }); handle(g, 0xff3d3d, 108, 26); },
  towel: (g) => { inkShape(g, smooth([[-84, -30], [-20, -50], [40, -36], [88, -44], [76, 40], [20, 60], [-60, 52]], true, 7), { fill: 0xffffff, line: 8, shade: 0xc9d3f7, lit: 0.92 }); for (const s of [-34, 4]) inkStroke(g, [[-70, s], [0, s + 12], [72, s]], 9, 0xff8ac6, 0.4); handle(g, 0xff8ac6, 50, 15); },
  fork: (g) => { for (const s of [-1, 1]) { inkStroke(g, [[s * 26, -80], [s * 28, 0], [s * 20, 50], [0, 78]], 24, INK, 0.9); } for (const s of [-1, 1]) inkStroke(g, [[s * 26, -74], [s * 28, 0], [s * 20, 48], [0, 74]], 11, STEEL, 0.9); handle(g, STEEL, 72, 9); },
  earthermo: (g) => {
    inkShape(g, smooth([[-15, -14], [15, -16], [30, 40], [-30, 40]], true, 5), { fill: 0xffffff, line: 7 });
    inkShape(g, wonkyBox(-46, 36, 92, 230, 34, 3), { fill: 0xff8ac6, line: 8, shade: true, lit: 0.9 });
    inkShape(g, wonkyBox(-28, 66, 56, 56, 9, 1), { fill: 0xd6ffcf, line: 6 });
    inkStroke(g, [[-10, 88], [0, 100], [12, 82]], 7, INK, 0.7);
  },
  swab: (g) => {
    inkStroke(g, [[0, 20], [4, 160], [0, 300]], 21, INK, 1);
    inkStroke(g, [[0, 20], [4, 160], [0, 296]], 11, 0xffffff, 1);
    inkShape(g, ellipse(0, 0, 27, 40, 24), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.86 });
  },
};

export const createEntTool = (id: string): SimpleTool => {
  const draw = DRAW[id as EntTool];
  switch (id as EntTool) {
    case 'torch': return new SimpleTool(id, draw, (_, moving, time) => { moving.poly([-34, 0, 34, 0, 110, -150, -110, -150]).fill({ color: 0xfff9b0, alpha: 0.4 + Math.sin(time * 9) * 0.05 }); });
    case 'tweezers': return new SimpleTool(id, draw, (base, _, __, working) => { base.scale.x = working ? 0.62 : 1; });
    case 'gas': return new SimpleTool(id, draw, (_, moving, time, working) => { if (working) for (let i = 0; i < 5; i++) { const t = (time * 0.9 + i / 5) % 1; moving.poly(flat(ellipse(Math.sin(i * 2.3) * 60, -30 - t * 90, 16 + t * 26, 14 + t * 20, 16) as Pt[])).fill({ color: 0xd6c6ff, alpha: 0.7 * (1 - t) }); } });
    case 'syringe': case 'shower': return new SimpleTool(id, draw, (_, moving, time, working) => { if (working) for (let i = 0; i < 5; i++) { const t = (time * 3 + i / 5) % 1; inkStroke(moving, [[-20 + i * 10, -10 - t * 50], [-24 + i * 12, -40 - t * 60], [-30 + i * 15, -70 - t * 70]], 13, 0x4cc9ff, 0.4); } });
    case 'inhaler': return new SimpleTool(id, draw, (_, moving, time, working) => { if (working) for (let i = 0; i < 6; i++) { const t = (time * 0.8 + i / 6) % 1; moving.poly(flat(ellipse(Math.sin(i * 2.3) * 50, -30 - t * 110, 15 + t * 30, 13 + t * 24, 16) as Pt[])).fill({ color: 0xffffff, alpha: 0.75 * (1 - t) }); } });
    case 'fork': return new SimpleTool(id, draw, (_, moving, time) => { for (const s of [-1, 1]) inkStroke(moving, [[s * 48, -70], [s * (58 + Math.sin(time * 30) * 5), -40], [s * 48, -10]], 7, 0xffffff, 0.3); });
    case 'icecream': return new SimpleTool(id, draw, (base, _, time) => { base.rotation = Math.sin(time * 3) * 0.05; });
    default: return new SimpleTool(id, draw, shiver(26, 5));
  }
};
