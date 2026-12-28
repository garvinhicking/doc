import type { Graphics } from 'pixi.js';
import type { LoopTool } from '../audio/tool-sounds';
import type { BeautyTool } from '../core/beauty';
import { STEEL, SimpleTool, handle, shiver } from './clinic-draw';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';
import { drawSalve, drawSpray } from './trauma-tools';

export const BEAUTY_TOOL_NAMES: Record<BeautyTool, string> = {
  wrench: 'Nasenschlüssel', mallet: 'Gummihammer', putty: 'Kinn-Knete', stamp: 'Popo-Stempel', spray: 'Haltespray', bottle: 'Wärmflasche', rollingpin: 'Nudelholz', net: 'Kescher', remover: 'Klebe-weg', mirror: 'Ehrlicher Spiegel',
  stapler: 'Falten-Tacker', feather: 'Kitzelfeder', waxer: 'Wachs', strip: 'Streifen', lotion: 'Pflegemilch', powder: 'Puder', comb: 'Brauenkamm', cream: 'Narbencreme', wand: 'Zauberstift',
};
export const BEAUTY_SOUNDS: Record<BeautyTool, LoopTool | undefined> = {
  wrench: 'screw', mallet: undefined, putty: 'massage', stamp: 'squeeze', spray: 'spray', bottle: 'steam', rollingpin: 'grind', net: undefined, remover: 'wipe', mirror: 'mirror',
  stapler: undefined, feather: undefined, waxer: 'dye', strip: 'bandage', lotion: 'lipBalm', powder: undefined, comb: 'comb', cream: 'shampoo', wand: 'liner',
};

/** Oversized and silly, so nobody takes it for the thing on the desk. */
function drawStapler(g: Graphics): void {
  inkShape(g, wonkyBox(-60, -14, 120, 40, 12, 2), { fill: STEEL, line: 8, shade: true, lit: 0.88 });
  for (const s of [-1, 1]) inkShape(g, [[s * 40 - 9, -30], [s * 40 + 9, -30], [s * 40 + 7, -10], [s * 40 - 7, -10]], { fill: 0xffffff, line: 5 });
  inkShape(g, smooth([[-74, 30], [74, 22], [86, 120], [62, 176], [-62, 180], [-86, 124]], true, 7), { fill: 0xff3d8b, line: 9, shade: true, lit: 0.9 });
  for (const s of [-1, 1]) g.circle(s * 30, 84, 19).fill(0xffffff).stroke({ color: INK, width: 5 }).circle(s * 30 + 4, 88, 8).fill(INK);
  inkStroke(g, [[-34, 128], [0, 148], [36, 124]], 11, INK, 0.4);
  handle(g, 0xffd21f, 172, 34);
}
const DRAW: Record<BeautyTool, (g: Graphics) => void> = {
  wrench: (g) => {
    g.moveTo(-46, -34).arc(0, 0, 58, -2.5, -0.64, true).stroke({ color: INK, width: 44, cap: 'round' });
    g.moveTo(-46, -34).arc(0, 0, 58, -2.5, -0.64, true).stroke({ color: STEEL, width: 27, cap: 'round' });
    handle(g, 0xff3d3d, 66, 24);
  },
  mallet: (g) => { inkShape(g, wonkyBox(-88, -40, 176, 88, 24, 4), { fill: 0xff8ac6, line: 9, shade: true, lit: 0.9 }); for (const s of [-1, 1]) inkShape(g, wonkyBox(s * 74 - 14, -44, 28, 96, 10, 2), { fill: 0xffd21f, line: 6 }); handle(g, 0xc98a4a, 50, 15); },
  putty: (g) => { inkShape(g, smooth([[-64, 6], [-36, -38], [16, -46], [66, -16], [58, 38], [2, 56], [-52, 46]], true, 7), { fill: 0xffb38a, line: 8, shade: true, lit: 0.88 }); for (const [x, y] of [[-20, 0], [18, -10], [22, 24]] as const) g.ellipse(x, y, 9, 6).fill(0xe08a5a); handle(g, 0x19d3b0, 50, 18); },
  stamp: (g) => { for (const s of [-1, 1]) inkShape(g, ellipse(s * 27, 4, 31, 36, 24), { fill: 0xffb3d1, line: 7, shade: true, lit: 0.88 }); inkStroke(g, [[0, -24], [-3, 6], [0, 34]], 8, INK, 0.3); inkShape(g, wonkyBox(-64, 34, 128, 34, 12, 2), { fill: 0x4b3b7a, line: 7 }); handle(g, 0xffd21f, 66, 22); },
  spray: (g) => drawSpray(g, 0xffd21f),
  bottle: (g) => { inkShape(g, wonkyBox(-22, 118, 44, 40, 9, 2), { fill: 0x4b3b7a, line: 6 }); inkShape(g, smooth([[-62, -40], [0, -50], [62, -40], [70, 60], [34, 124], [-34, 124], [-70, 60]], true, 7), { fill: 0xff5f5f, line: 9, shade: true, lit: 0.92 }); for (const y of [-14, 14, 42, 70]) inkStroke(g, [[-44, y], [0, y + 6], [44, y]], 8, 0xffb3b3, 0.4); },
  rollingpin: (g) => { for (const s of [-1, 1]) inkShape(g, wonkyBox(s * 122 - 24, -14, 48, 28, 12, 1), { fill: 0xff3d3d, line: 6 }); inkShape(g, wonkyBox(-104, -34, 208, 70, 22, 3), { fill: 0xffc27a, line: 8, shade: true, lit: 0.88 }); inkStroke(g, [[-78, -14], [0, -18], [70, -15]], 9, 0xffe6bf, 0.2); handle(g, 0xc98a4a, 34, 15); },
  net: (g) => { inkShape(g, smooth([[-62, -20], [62, -20], [44, 66], [0, 96], [-44, 66]], true, 7), { fill: 0xe6fbff, line: 5 }); for (let i = -2; i < 3; i++) { inkStroke(g, [[i * 24, -18], [i * 18, 34], [i * 10, 82]], 4, INK, 0.7); inkStroke(g, [[-50, 6 + i * 17], [0, 14 + i * 17], [50, 6 + i * 17]], 4, INK, 0.7); } g.ellipse(0, -20, 66, 26).stroke({ color: INK, width: 19 }).ellipse(0, -20, 66, 26).stroke({ color: 0x57b8ff, width: 9 }); handle(g, 0xc98a4a, 92, 13); },
  remover: (g) => { inkShape(g, wonkyBox(-62, -38, 124, 80, 24, 4), { fill: 0xb9f08a, line: 8, shade: true, lit: 0.9 }); for (const [x, y] of [[-30, -10], [6, 14], [32, -14]] as const) g.circle(x, y, 7).fill(0x7fc44f); handle(g, 0x9b59f0, 40, 20); },
  mirror: (g) => { inkShape(g, ellipse(0, 0, 88, 102, 36), { fill: 0xffc21a, line: 9, shade: true, lit: 0.92 }); inkShape(g, ellipse(0, 0, 66, 80, 34), { fill: 0xd6f7ff, line: 6 }); for (const s of [-1, 1]) g.circle(s * 20, -10, 8).fill(INK); inkStroke(g, [[-26, 24], [0, 42], [26, 24]], 9, INK, 0.4); inkStroke(g, [[-44, -24], [-30, -50], [-8, -60]], 11, 0xffffff, 0.2); handle(g, 0xffc21a, 98, 18); },
  stapler: (g) => { drawStapler(g); g.scale.set(1.45); },
  feather: (g) => { inkShape(g, smooth([[0, -64], [34, -30], [40, 40], [20, 124], [0, 150], [-24, 118], [-42, 38], [-30, -34]], true, 7), { fill: 0xff8ac6, line: 7, shade: true, lit: 0.88 }); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) inkStroke(g, [[0, 100 - i * 32], [s * 16, 84 - i * 32], [s * 30, 78 - i * 32]], 6, 0xffffff, 0.3); inkStroke(g, [[0, -50], [3, 80], [0, 280]], 13, INK, 0.7); },
  waxer: (g) => { inkShape(g, smooth([[-34, -40], [0, -52], [34, -40], [40, 30], [20, 74], [-20, 74], [-40, 30]], true, 7), { fill: 0xffb020, line: 7, shade: true, lit: 0.86 }); inkShape(g, smooth([[20, 60], [30, 92], [20, 106], [10, 92]], true, 5), { fill: 0xffb020, line: 5 }); handle(g, 0xffe0b0, 66, 17); },
  strip: (g) => { inkShape(g, wonkyBox(-84, -40, 168, 84, 12, 4), { fill: 0xfff3e0, line: 7, shade: 0xe3d2b2, lit: 0.93 }); for (const y of [-16, 6, 26]) inkStroke(g, [[-66, y], [0, y + 4], [66, y - 2]], 5, 0xd9c49a, 0.4); handle(g, 0x57b8ff, 42, 15); },
  lotion: (g) => drawSalve(g, 0xffd6ec),
  powder: (g) => { inkShape(g, ellipse(0, 2, 66, 52, 30), { fill: 0xffffff, line: 8, shade: 0xd9e3f7, lit: 0.86 }); inkShape(g, wonkyBox(-30, 44, 60, 30, 9, 2), { fill: 0x57b8ff, line: 6 }); handle(g, 0x57b8ff, 70, 16); },
  comb: (g) => { for (let i = 0; i < 9; i++) inkStroke(g, [[-56 + i * 14, -26], [-56 + i * 14, 4], [-56 + i * 14, 28]], 10, INK, 0.8); inkShape(g, wonkyBox(-68, 18, 136, 34, 12, 2), { fill: 0xffd21f, line: 7 }); handle(g, 0xffd21f, 48, 14); },
  cream: (g) => { inkShape(g, smooth([[-50, 14], [-34, -22], [-8, -16], [6, -46], [30, -18], [52, 14]], true, 6), { fill: 0xffffff, line: 7, shade: 0xd9e3f7, lit: 0.88 }); inkShape(g, wonkyBox(-70, 10, 140, 92, 18, 3), { fill: 0xb18cff, line: 8, shade: true, lit: 0.9 }); handle(g, 0xffffff, 98, 16); },
  wand: (g) => { inkShape(g, [[0, -8], [14, 34], [-14, 34]], { fill: 0xffd21f, line: 6 }); handle(g, 0x9b59f0, 32, 16); inkShape(g, starPoly(0, 96, 5, 30, 13, 0.2), { fill: 0xffffff, line: 5 }); },
};
export const createBeautyTool = (id: string): SimpleTool => {
  const draw = DRAW[id as BeautyTool];
  switch (id as BeautyTool) {
    case 'stamp': return new SimpleTool(id, draw, (base, _, time, working, progress) => { base.scale.set(working ? 1 + Math.min(1, progress) * 0.18 : 1, working ? 1 - Math.min(1, progress) * 0.12 : 1); base.x = working ? Math.sin(time * 40) * 2 * progress : 0; });
    case 'bottle': return new SimpleTool(id, draw, (_, moving, time, working) => { if (working) for (let i = 0; i < 5; i++) { const t = (time * 0.8 + i / 5) % 1; moving.poly(flat(ellipse(Math.sin(i * 2.3) * 60, -40 - t * 110, 14 + t * 26, 11 + t * 20, 16) as Pt[])).fill({ color: 0xffffff, alpha: 0.6 * (1 - t) }); } });
    default: return new SimpleTool(id, draw, shiver(26, 5));
  }
};
