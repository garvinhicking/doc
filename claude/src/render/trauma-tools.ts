import type { Graphics } from 'pixi.js';
import type { LoopTool } from '../audio/tool-sounds';
import { TRAUMA_TOOLS, type TraumaTool } from '../core/trauma';
import { STEEL, SimpleTool, handle, shiver } from './clinic-draw';
import { INK, type Pt, ellipse, inkShape, inkStroke, smooth, wonkyBox } from './ink';

export const TRAUMA_TOOL_NAMES: Record<TraumaTool, string> = {
  sponge: 'Tupfer', tweezers: 'Pinzette', needle: 'Nadel', xray: 'Röntgen', plaster: 'Gips', saw: 'Gipssäge', water: 'Wasser', ice: 'Eisbeutel', salve: 'Salbe',
  bandage: 'Verband', tape: 'Sportband', strap: 'Stauband', spray: 'Spray', syringe: 'Spritze', cuff: 'Manschette', gel: 'Gel', probe: 'Schallkopf', torch: 'Lampe', hammer: 'Hämmerchen', soap: 'Seife', bag: 'Beatmung', stethoscope: 'Stethoskop', inkroll: 'Farbrolle',
};
export const TRAUMA_SOUNDS: Record<TraumaTool, LoopTool | undefined> = {
  sponge: 'massage', tweezers: 'pick', needle: 'floss', xray: 'xray', plaster: 'filling', saw: 'saw', water: 'shower', ice: 'ice', salve: 'lipBalm',
  bandage: 'bandage', tape: 'bandage', strap: 'spreader', spray: 'foam', syringe: 'tube', cuff: 'spreader', gel: 'lipBalm', probe: 'xray', torch: undefined, hammer: undefined, soap: 'shampoo', bag: 'bag', stethoscope: undefined, inkroll: 'massage',
};

/** Two legs with fine tips, shared by all professions that pull something out. */
export function drawTweezers(g: Graphics, color = STEEL): void {
  for (const s of [-1, 1]) inkShape(g, smooth([[s * 2, 0], [s * 9, 0], [s * 30, 120], [s * 26, 240], [s * 6, 300], [s * 2, 280], [s * 12, 130]], true, 6), { fill: color, line: 6, shade: 0x9aa6d8, lit: 0.88 });
  for (const y of [170, 190, 210]) inkStroke(g, [[-26, y], [0, y + 4], [26, y]], 7, INK, 0.5);
}
export function drawSalve(g: Graphics, color: number): void {
  inkShape(g, wonkyBox(-15, 14, 30, 34, 6, 1), { fill: 0xffffff, line: 6 });
  inkShape(g, smooth([[-22, 46], [22, 46], [56, 110], [62, 280], [-62, 280], [-56, 110]], true, 6), { fill: color, line: 7, shade: true, lit: 0.88 });
  inkShape(g, wonkyBox(-64, 272, 128, 26, 8, 1), { fill: color, line: 6 });
  inkShape(g, wonkyBox(-9, 128, 18, 74, 4, 1), { fill: 0xffffff, line: 0 });
  inkShape(g, wonkyBox(-37, 156, 74, 18, 4, 1), { fill: 0xffffff, line: 0 });
}
export function drawSpray(g: Graphics, color: number): void {
  inkShape(g, wonkyBox(-36, 4, 72, 40, 10, 2), { fill: 0x4b3b7a, line: 6 });
  inkShape(g, [[20, 42], [62, 62], [50, 96], [22, 78]], { fill: 0x4b3b7a, line: 5 });
  inkShape(g, smooth([[-20, 44], [22, 44], [54, 110], [54, 298], [-54, 298], [-54, 110]], true, 6), { fill: color, line: 7, shade: true, lit: 0.88 });
  inkShape(g, ellipse(0, 180, 30, 32, 22), { fill: 0xffffff, line: 5 });
}

const DRAW: Record<TraumaTool, (g: Graphics) => void> = {
  sponge: (g) => {
    handle(g, 0x3a7bff, 90, 16);
    inkShape(g, wonkyBox(-86, -44, 172, 112, 26, 5), { fill: 0xffd84a, line: 8, shade: true, lit: 0.9 });
    for (const [x, y, r] of [[-50, -14, 11], [-12, 26, 14], [30, -10, 9], [56, 28, 12], [-56, 36, 7], [8, -22, 6]] as const) g.ellipse(x, y, r, r * 0.8).fill(0xd99a1f);
  },
  tweezers: (g) => drawTweezers(g),
  needle: (g) => {
    inkStroke(g, [[0, 0], [22, 70], [10, 150], [-14, 200]], 17, INK, 0.2);
    inkStroke(g, [[0, 4], [21, 70], [10, 148], [-12, 194]], 8, STEEL, 0.3);
    inkStroke(g, [[-14, 196], [40, 230], [-30, 260], [10, 300]], 11, 0xff3d8b, 0.6);
  },
  xray: (g) => {
    handle(g, 0x18b89a, 122, 24);
    g.circle(0, 0, 112).stroke({ color: INK, width: 34 }).circle(0, 0, 112).stroke({ color: 0x19d3b0, width: 19 });
    for (let i = 0; i < 5; i++) { const a = -2.4 + i * 0.42; g.circle(Math.cos(a) * 112, Math.sin(a) * 112, 6).fill(0xffd21f).stroke({ color: INK, width: 3 }); }
  },
  plaster: (g) => {
    handle(g, 0xb87333, 80, 15);
    inkShape(g, wonkyBox(-78, 28, 156, 62, 10, 2), { fill: 0x8a5a2b, line: 7 });
    inkShape(g, smooth([[-80, 34], [-70, -20], [-36, -4], [-10, -34], [22, -8], [52, -30], [80, 30]], true, 6), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.9 });
  },
  saw: (g) => {
    handle(g, 0xff8a1f, 80, 30);
    inkShape(g, wonkyBox(-24, 40, 48, 54, 8, 2), { fill: 0x4b3b7a, line: 6 });
    inkShape(g, Array.from({ length: 36 }, (_, i): Pt => { const a = (i / 36) * Math.PI * 2; const r = i % 2 ? 44 : 56; return [Math.cos(a) * r, Math.sin(a) * r + 6]; }), { fill: STEEL, line: 6, shade: 0x9aa6d8, lit: 0.8 });
    g.circle(0, 6, 12).fill(0xffd21f).stroke({ color: INK, width: 4 });
  },
  water: (g) => {
    inkShape(g, smooth([[-52, -2], [52, -6], [44, 40], [20, 74], [-20, 76], [-44, 42]], true, 6), { fill: STEEL, line: 7, shade: 0x9aa6d8, lit: 0.86 });
    for (const x of [-30, -10, 10, 30]) g.circle(x, 8, 5).fill(INK);
    handle(g, 0x2f9bff, 72, 18);
  },
  ice: (g) => {
    inkShape(g, smooth([[-80, 20], [-60, -46], [0, -58], [64, -44], [82, 24], [54, 88], [18, 104], [-20, 104], [-58, 86]], true, 6), { fill: 0x8fe4ff, line: 8, shade: true, lit: 0.88 });
    for (const [x, y] of [[-34, -8], [18, -20], [36, 30], [-18, 40]] as const) inkShape(g, wonkyBox(x - 17, y - 15, 34, 31, 7, 3), { fill: 0xeaffff, line: 4 });
    inkShape(g, wonkyBox(-26, 98, 52, 30, 10, 2), { fill: 0xff5f5f, line: 6 });
    handle(g, 0xffffff, 126, 15);
  },
  salve: (g) => drawSalve(g, 0x19d3b0),
  bandage: (g) => {
    inkShape(g, ellipse(0, 30, 70, 62, 30), { fill: 0xfffaf0, line: 8, shade: 0xe3d8c2, lit: 0.88 });
    for (const r of [48, 31, 15]) g.ellipse(0, 30, r, r * 0.88).stroke({ color: 0xc9b99a, width: 5 });
    inkStroke(g, [[-60, 0], [-40, -40], [0, -24]], 20, 0xfffaf0, 0.6);
    handle(g, 0xff5fae, 92, 14);
  },
  tape: (g) => {
    g.ellipse(0, 34, 50, 46).stroke({ color: INK, width: 42 }).ellipse(0, 34, 50, 46).stroke({ color: 0x3a7bff, width: 27 });
    inkShape(g, wonkyBox(-16, -20, 34, 30, 4, 2), { fill: 0x3a7bff, line: 5 });
    handle(g, 0x4b3b7a, 92, 14);
  },
  strap: (g) => {
    inkShape(g, wonkyBox(-92, -18, 184, 46, 18, 3), { fill: 0x7d5bd0, line: 8, shade: true, lit: 0.88 });
    inkShape(g, wonkyBox(-28, -28, 56, 64, 9, 2), { fill: 0xffd21f, line: 6 });
    handle(g, 0x7d5bd0, 40, 14);
  },
  spray: (g) => drawSpray(g, 0x5fd0ff),
  syringe: (g) => {
    inkStroke(g, [[0, 0], [1, 30], [0, 62]], 9, INK, 0.2);
    inkShape(g, wonkyBox(-12, 56, 24, 24, 5, 1), { fill: 0xff8a1f, line: 5 });
    inkShape(g, wonkyBox(-27, 78, 54, 132, 9, 1), { fill: 0xeaffff, line: 7 });
    for (let i = 0; i < 5; i++) g.rect(6, 96 + i * 22, i % 2 ? 12 : 18, 4).fill(INK);
    inkShape(g, wonkyBox(-46, 204, 92, 18, 8, 1), { fill: 0xffffff, line: 6 });
    inkShape(g, wonkyBox(-9, 220, 18, 54, 4, 1), { fill: 0xff3d8b, line: 5 });
    inkShape(g, wonkyBox(-32, 268, 64, 22, 9, 1), { fill: 0xff3d8b, line: 6 });
  },
  cuff: (g) => {
    inkShape(g, wonkyBox(-96, -36, 192, 92, 22, 4), { fill: 0x3a7bff, line: 8, shade: true, lit: 0.88 });
    inkShape(g, wonkyBox(40, -26, 44, 72, 8, 2), { fill: 0xb9c5f5, line: 5 });
    for (const x of [-52, -12]) { g.circle(x, 2, 13).fill(0xffffff).stroke({ color: INK, width: 5 }); g.circle(x + 2, 4, 5).fill(INK); }
    handle(g, 0x4b3b7a, 66, 12);
  },
  gel: (g) => {
    inkShape(g, [[-9, 0], [9, 0], [20, 44], [-20, 44]], { fill: 0xffffff, line: 6 });
    inkShape(g, smooth([[-28, 42], [28, 42], [56, 90], [54, 292], [-54, 292], [-56, 90]], true, 6), { fill: 0x8fe4ff, line: 7, shade: true, lit: 0.88 });
    for (const [x, y, r] of [[-20, 140, 12], [16, 184, 15], [-12, 232, 9]] as const) g.circle(x, y, r).fill({ color: 0xffffff, alpha: 0.7 });
  },
  probe: (g) => {
    inkShape(g, smooth([[-62, 0], [0, -14], [62, 0], [54, 52], [30, 84], [-30, 84], [-54, 52]], true, 6), { fill: 0xffffff, line: 8, shade: 0xb9c5f5, lit: 0.88 });
    inkStroke(g, [[-50, 6], [0, -5], [50, 6]], 11, 0x3a7bff, 0);
    handle(g, 0x8a7fc0, 82, 22);
  },
  torch: (g) => {
    inkShape(g, smooth([[-38, 0], [38, -2], [26, 56], [-26, 56]], true, 5), { fill: 0xfff27a, line: 7 });
    handle(g, 0x4b3b7a, 54, 20);
    g.circle(0, 130, 11).fill(0xff3d8b).stroke({ color: INK, width: 4 });
  },
  hammer: (g) => {
    handle(g, STEEL, 40, 9);
    inkShape(g, [[-64, 26], [0, -20], [64, 26], [54, 48], [-54, 48]], { fill: 0xff7a4a, line: 8, shade: true, lit: 0.86 });
  },
  soap: (g) => {
    inkShape(g, wonkyBox(-76, -34, 152, 88, 34, 4), { fill: 0xff9ac4, line: 8, shade: true, lit: 0.88 });
    for (const [x, y, r] of [[-58, -40, 16], [-30, -54, 11], [44, -46, 19], [70, -22, 10]] as const) inkShape(g, ellipse(x, y, r, r, 16), { fill: 0xffffff, line: 4 });
    handle(g, 0x5fd0ff, 54, 14);
  },
  bag: (g) => {
    inkShape(g, smooth([[-40, -10], [40, -14], [52, 26], [20, 56], [-22, 56], [-54, 26]], true, 6), { fill: 0xbff3ff, line: 7, shade: true, lit: 0.88 });
    inkShape(g, wonkyBox(-16, 52, 32, 40, 6, 1), { fill: 0x4b3b7a, line: 5 });
  },
  stethoscope: (g) => {
    inkStroke(g, [[0, 40], [30, 130], [-30, 210], [0, 300]], 24, INK, 1);
    inkStroke(g, [[0, 40], [30, 130], [-30, 210], [0, 300]], 13, 0x3a7bff, 1);
    inkShape(g, ellipse(0, 0, 54, 52, 32), { fill: STEEL, line: 8, shade: 0x9aa6d8, lit: 0.86 });
    inkShape(g, ellipse(0, 0, 31, 30, 26), { fill: 0xffffff, line: 5 });
  },
  inkroll: (g) => {
    inkStroke(g, [[78, 0], [104, 0], [104, 74], [0, 80], [0, 110]], 15, INK, 1);
    inkStroke(g, [[78, 0], [104, 0], [104, 74], [0, 80], [0, 110]], 6, STEEL, 1);
    handle(g, 0xff8a1f, 104, 18);
    inkShape(g, wonkyBox(-82, -34, 164, 70, 26, 3), { fill: 0x9b59f0, line: 8, shade: true, lit: 0.88 });
  },
};

export const createTraumaTool = (id: string): SimpleTool => {
  const tool = id as TraumaTool;
  const draw = DRAW[tool];
  switch (tool) {
    case 'saw': return new SimpleTool(id, draw, shiver(90, 3));
    case 'xray': return new SimpleTool(id, draw, shiver(60, 1.4));
    case 'tweezers': return new SimpleTool(id, draw, (base, _, __, working) => { base.scale.x = working ? 0.62 : 1; });
    case 'bag': return new SimpleTool(id, draw, (_, moving, time, working, progress) => {
      const squeeze = working ? Math.min(1, progress) : 0;
      inkShape(moving, smooth([[-22, 88], [22, 88], [66 - squeeze * 42, 160], [54 - squeeze * 26, 270], [0, 300], [-54 + squeeze * 26, 270], [-66 + squeeze * 42, 160]], true, 6), { fill: 0x2f9bff, line: 8, shade: true, lit: 0.88 });
      if (!working) moving.rotation = Math.sin(time * 2) * 0.01;
    });
    case 'probe': return new SimpleTool(id, draw, (_, moving, time, working) => { if (working) for (let i = 0; i < 3; i++) { const t = (time * 1.6 + i / 3) % 1; moving.beginPath().arc(0, 0, 40 + t * 90, -2.4, -0.74).stroke({ color: 0x3a7bff, width: 8 * (1 - t) + 2, alpha: 1 - t }); } });
    case 'torch': return new SimpleTool(id, draw, (_, moving, time) => { moving.poly([-34, 0, 34, 0, 92, -130, -92, -130]).fill({ color: 0xfff9b0, alpha: 0.45 + Math.sin(time * 9) * 0.05 }); });
    case 'bandage': case 'tape': return new SimpleTool(id, draw, (base, _, time, working) => { base.rotation = working ? Math.sin(time * 12) * 0.12 : 0; });
    default: return new SimpleTool(id, draw, shiver(26, 5));
  }
};
if (Object.keys(DRAW).length !== TRAUMA_TOOLS.length) throw new Error('a tool has no picture');
