import type { Graphics } from 'pixi.js';
import type { LoopTool } from '../audio/tool-sounds';
import type { OpticsTool } from '../core/optics';
import { STEEL, SimpleTool, handle, shiver } from './clinic-draw';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';
import { drawSpray } from './trauma-tools';

export const OPTICS_TOOL_NAMES: Record<OpticsTool, string> = {
  torch: 'Lampe', rinse: 'Augendusche', puffer: 'Pusterohr', drops: 'Augentropfen', slitlamp: 'Spaltlampe', spray: 'Putzspray', cloth: 'Putztuch', grinder: 'Schleifer', screwdriver: 'Schrauber', heater: 'Wärmer', pliers: 'Biegezange', dye: 'Farbbad', uvlamp: 'UV-Lampe',
};
export const OPTICS_SOUNDS: Record<OpticsTool, LoopTool | undefined> = {
  torch: undefined, rinse: 'shower', puffer: 'pump', drops: undefined, slitlamp: 'loupe', spray: 'spray', cloth: 'wipe', grinder: 'grind', screwdriver: 'screw', heater: 'blower', pliers: 'pliers', dye: 'dye', uvlamp: 'uv',
};
const DRAW: Record<OpticsTool, (g: Graphics) => void> = {
  torch: (g) => { inkShape(g, smooth([[-38, 0], [38, -2], [26, 56], [-26, 56]], true, 5), { fill: 0xfff27a, line: 7 }); handle(g, 0xff5fae, 54, 20); },
  rinse: (g) => { inkShape(g, smooth([[-54, -20], [54, -24], [40, 30], [-40, 32]], true, 6), { fill: 0xd6f7ff, line: 7, shade: 0x9fd8e8, lit: 0.88 }); inkShape(g, wonkyBox(-14, 28, 28, 34, 5, 1), { fill: 0x3a7bff, line: 5 }); inkShape(g, wonkyBox(-46, 58, 92, 180, 26, 3), { fill: 0x5fd0ff, line: 7, shade: true, lit: 0.88 }); },
  puffer: (g) => { inkShape(g, [[-13, -10], [13, -10], [22, 60], [-22, 60]], { fill: 0xffd21f, line: 6 }); inkShape(g, ellipse(0, 126, 72, 76, 32), { fill: 0xff5f5f, line: 8, shade: true, lit: 0.86 }); handle(g, 0x4b3b7a, 196, 14); },
  drops: (g) => { inkShape(g, smooth([[-9, 0], [9, 0], [16, 50], [-16, 50]], true, 5), { fill: 0xeaffff, line: 6 }); inkShape(g, wonkyBox(-26, 48, 52, 40, 9, 2), { fill: 0xff5fae, line: 6 }); inkShape(g, wonkyBox(-46, 84, 92, 170, 24, 3), { fill: 0x9fe0ff, line: 7, shade: true, lit: 0.88 }); },
  slitlamp: (g) => { inkShape(g, wonkyBox(-46, 4, 92, 84, 16, 2), { fill: 0x4b3b7a, line: 7, shade: true, lit: 0.88 }); inkShape(g, wonkyBox(-10, -12, 20, 62, 7, 1), { fill: 0xfff27a, line: 5 }); for (const s of [-1, 1]) g.circle(s * 28, 64, 9).fill(s > 0 ? 0x3fdc5a : 0xff3d3d).stroke({ color: INK, width: 4 }); handle(g, 0x19d3b0, 84, 20); },
  spray: (g) => drawSpray(g, 0x5cc046),
  cloth: (g) => { inkShape(g, smooth([[-88, -34], [-20, -54], [44, -40], [90, -46], [78, 42], [14, 62], [-70, 50]], true, 7), { fill: 0xffe08a, line: 8, shade: true, lit: 0.92 }); for (let i = 0; i < 6; i++) g.circle(-50 + (i % 3) * 48, -18 + Math.floor(i / 3) * 36, 8).fill(0xff8a3d); handle(g, 0xff8a3d, 52, 15); },
  grinder: (g) => { g.circle(0, 10, 52).fill(0xb8a07a).stroke({ color: INK, width: 9 }).circle(0, 10, 34).stroke({ color: 0x8a744f, width: 6 }); g.circle(0, 10, 12).fill(STEEL).stroke({ color: INK, width: 5 }); handle(g, 0x3a7bff, 60, 26); },
  screwdriver: (g) => { inkShape(g, [[-12, -8], [12, -8], [8, 26], [8, 110], [-8, 110], [-8, 26]], { fill: STEEL, line: 6 }); handle(g, 0xffd21f, 106, 28); },
  heater: (g) => { inkShape(g, wonkyBox(-26, -4, 52, 46, 8, 1), { fill: 0xff8a3d, line: 6 }); inkShape(g, smooth([[-46, 38], [46, 36], [62, 90], [40, 140], [-40, 140], [-62, 90]], true, 6), { fill: 0x4b3b7a, line: 7, shade: true, lit: 0.86 }); handle(g, 0xff5fae, 132, 22); },
  pliers: (g) => { for (const s of [-1, 1]) { inkShape(g, smooth([[s * 3, -24], [s * 25, -10], [s * 27, 40], [s * 9, 72]], true, 5), { fill: STEEL, line: 6, shade: 0x9aa6d8, lit: 0.86 }); inkStroke(g, [[s * 6, 70], [s * 46, 160], [s * 34, 300]], 34, INK, 0.8); inkStroke(g, [[s * 6, 74], [s * 45, 160], [s * 34, 296]], 20, 0xff3d8b, 0.8); } g.circle(0, 68, 11).fill(0xffd21f).stroke({ color: INK, width: 4 }); },
  dye: (g) => { inkShape(g, wonkyBox(-60, -26, 120, 110, 20, 3), { fill: 0xeaffff, line: 8, shade: 0x9fd8e8, lit: 0.92 }); g.poly(flat(wonkyBox(-48, 14, 96, 60, 12, 2))).fill(0x7a3fb0); for (const [x, y, r] of [[-24, 34, 8], [10, 48, 6], [28, 28, 9]] as const) g.circle(x, y, r).fill(0xb18cff); handle(g, 0x7a3fb0, 82, 18); },
  uvlamp: (g) => { inkShape(g, wonkyBox(-80, -24, 160, 60, 24, 3), { fill: 0x4b3b7a, line: 8, shade: true, lit: 0.9 }); inkShape(g, wonkyBox(-62, -14, 124, 26, 12, 1), { fill: 0xc79bff, line: 5 }); handle(g, 0x9b59f0, 32, 18); },
};
export const createOpticsTool = (id: string): SimpleTool => {
  const draw = DRAW[id as OpticsTool];
  switch (id as OpticsTool) {
    case 'torch': return new SimpleTool(id, draw, (_, moving, time) => { moving.poly([-34, 0, 34, 0, 92, -130, -92, -130]).fill({ color: 0xfff9b0, alpha: 0.45 + Math.sin(time * 9) * 0.05 }); });
    case 'rinse': return new SimpleTool(id, draw, (_, moving, time, working) => { if (working) for (let i = 0; i < 6; i++) { const t = (time * 2.6 + i / 6) % 1; inkStroke(moving, [[-34 + i * 14, -20 - t * 50], [-38 + i * 15, -50 - t * 60], [-44 + i * 17, -80 - t * 60]], 13, 0x4cc9ff, 0.4); } });
    case 'puffer': return new SimpleTool(id, draw, (base, _, time, working, progress) => { base.scale.set(1 + (working ? Math.min(1, progress) * 0.34 : 0), 1); base.x = working && progress > 0.5 ? Math.sin(time * 50) * 3 : 0; });
    case 'grinder': return new SimpleTool(id, draw, (base, moving, time, working) => { base.x = working ? Math.sin(time * 70) * 2 : 0; if (working) moving.poly(flat(starPoly(0, 4, 11, 78 + Math.sin(time * 40) * 9, 46, time * 7))).fill({ color: 0xffd21f, alpha: 0.75 }); });
    case 'screwdriver': return new SimpleTool(id, draw, (base, _, time, working) => { base.scale.x = working ? 0.72 + Math.abs(Math.sin(time * 14)) * 0.28 : 1; });
    case 'uvlamp': return new SimpleTool(id, draw, (_, moving, time, working) => { moving.poly([-70, -20, 70, -20, 110, -150, -110, -150]).fill({ color: 0xc79bff, alpha: (working ? 0.5 : 0.2) + Math.sin(time * 9) * 0.04 }); });
    case 'heater': return new SimpleTool(id, draw, (_, moving, time, working) => { if (working) for (let i = 0; i < 3; i++) { const t = (time + i / 3) % 1; inkStroke(moving, [[-30 + i * 30, -10 - t * 70], [-16 + i * 30, -34 - t * 70], [-32 + i * 30, -60 - t * 70]] as Pt[], 13 * (1 - t), 0xff8a3d, 0.3); } });
    default: return new SimpleTool(id, draw, shiver(26, 5));
  }
};
