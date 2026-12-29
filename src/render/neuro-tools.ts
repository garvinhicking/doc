import type { Graphics } from 'pixi.js';
import type { LoopTool } from '../audio/tool-sounds';
import type { NeuroTool } from '../core/neuro';
import { STEEL, SimpleTool, handle, shiver } from './clinic-draw';
import { INK, ellipse, inkShape, inkStroke, smooth, wonkyBox } from './ink';
import { drawSalve } from './trauma-tools';

export const NEURO_TOOL_NAMES: Record<NeuroTool, string> = { hammer: 'Hämmerchen', feather: 'Feder', fork: 'Stimmgabel', gel: 'Haargel', numbing: 'Betäubungscreme' };
export const NEURO_SOUNDS: Record<NeuroTool, LoopTool | undefined> = { hammer: undefined, feather: 'wipe', fork: 'uv', gel: undefined, numbing: 'lipBalm' };
const DRAW: Record<NeuroTool, (g: Graphics) => void> = {
  hammer: (g) => { handle(g, STEEL, 40, 9); inkShape(g, [[-64, 26], [0, -20], [64, 26], [54, 48], [-54, 48]], { fill: 0xff7a4a, line: 8, shade: true, lit: 0.86 }); },
  feather: (g) => {
    inkShape(g, smooth([[0, -30], [44, 20], [52, 110], [16, 210], [-16, 210], [-46, 120], [-40, 30]], true, 6), { fill: 0xff9ac4, line: 7, shade: true, lit: 0.88 });
    inkStroke(g, [[2, -10], [6, 120], [0, 296]], 9, INK, 0.3);
    for (const y of [40, 80, 120, 160]) { inkStroke(g, [[4, y + 14], [22, y], [40, y - 14]], 5, 0xffffff, 0.2); inkStroke(g, [[4, y + 14], [-14, y], [-32, y - 12]], 5, 0xffffff, 0.2); }
  },
  fork: (g) => {
    for (const s of [-1, 1]) { inkStroke(g, [[s * 30, 0], [s * 30, 80], [s * 24, 120], [0, 142]], 22, INK, 0); inkStroke(g, [[s * 30, 2], [s * 30, 80], [s * 24, 118], [0, 140]], 11, STEEL, 0); }
    handle(g, STEEL, 142, 9);
  },
  gel: (g) => {
    inkShape(g, [[-9, 0], [9, 0], [18, 40], [-18, 40]], { fill: 0xffffff, line: 6 });
    inkShape(g, smooth([[-26, 38], [26, 38], [50, 84], [48, 280], [-48, 280], [-50, 84]], true, 6), { fill: 0xa5e52d, line: 7, shade: true, lit: 0.88 });
    inkShape(g, wonkyBox(-34, 130, 68, 70, 10, 2), { fill: 0xffffff, line: 4 });
    inkShape(g, ellipse(0, 165, 16, 18, 18), { fill: 0x8a4dff, line: 4 });
  },
  numbing: (g) => drawSalve(g, 0x5fd0ff),
};
export const createNeuroTool = (id: string): SimpleTool => {
  const draw = DRAW[id as NeuroTool];
  if (id === 'fork') return new SimpleTool(id, draw, (_, moving, time, working) => { if (working) for (let i = 0; i < 3; i++) { const t = (time * 2 + i / 3) % 1; for (const s of [-1, 1]) moving.moveTo(s * (46 + t * 50), 0).quadraticCurveTo(s * (66 + t * 56), 34, s * (46 + t * 50), 70).stroke({ color: 0x57b8ff, width: 9 * (1 - t) + 2, alpha: 1 - t }); } });
  return new SimpleTool(id, draw, id === 'feather' ? (base, _, time, working) => { base.rotation = working ? Math.sin(time * 16) * 0.14 : 0; } : shiver(26, 5));
};
