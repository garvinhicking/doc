import type { Graphics } from 'pixi.js';
import type { GuiseId } from '../core/guises';
import { type Look, eyeBoxes } from '../core/look';
import { INK, type InkStyle, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly } from './ink';

/** The three layers a costume can use: behind the skull, below the eyes, above the forehead. */
export interface Layers {
  /** Cape or collar behind everything; never gets wet or fluffy. */
  cape: Graphics;
  back: Graphics;
  under: Graphics;
  front: Graphics;
}

const PINK = 0xff9ab8;
const RED = 0xe0243c;

const flip = (pts: readonly Pt[], s: number): Pt[] => pts.map(([x, y]): Pt => [x * s, y]);

/** Both sides, never quite alike. */
function pair(g: Graphics, right: readonly Pt[], style: InkStyle, steps = 6): void {
  for (const s of [-1, 1]) inkShape(g, smooth(flip(right, s).map(([x, y]): Pt => [x, s < 0 ? y * 0.95 + 14 : y]), true, steps), style);
}

function whiskers(g: Graphics, color = INK): void {
  for (const s of [-1, 1]) for (const [y0, y1, len] of [[462, 430, 178], [482, 482, 200], [500, 536, 172]] as const) inkStroke(g, [[s * 128, y0], [s * (128 + len * 0.5), (y0 + y1) / 2 - 8], [s * (128 + len), y1]], 8, color, 0.15);
  for (const s of [-1, 1]) for (const [x, y] of [[74, 474], [98, 490], [112, 468]] as const) g.circle(s * x, y, 5).fill(INK);
}

/** Ragged outline around the face. */
function fur(cx: number, cy: number, rx: number, ry: number, spikes: number, depth: number): Pt[] {
  return Array.from({ length: spikes * 2 }, (_, i): Pt => {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const r = i % 2 ? 1 - depth : 1 + ((i * 13) % 7) * 0.012;
    return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r];
  });
}

function goggles(g: Graphics, look: Look, color: number, extra: number): void {
  const eyes = eyeBoxes(look);
  const band = smooth([[-282, 300], [-150, 262], [0, 300], [150, 262], [282, 300], [276, 372], [150, 400], [0, 356], [-150, 400], [-276, 372]], true, 6);
  for (const line of [9, 0]) {
    inkShape(g, band, { fill: color, line });
    for (const e of eyes) inkShape(g, ellipse(e.x, e.y, e.rx + extra, e.ry + extra), { fill: color, line });
  }
}

const COSTUMES: Record<GuiseId, (layers: Layers, look: Look) => void> = {
  hero({ cape, under, front }, look) {
    const color = [0x2a2350, RED, 0x1f8bff][look.variant]!;
    // A collar that would never fit through a door.
    const cloth = look.variant === 1 ? 0x2f6bff : RED;
    pair(cape, [[120, 800], [262, 620], [372, 452], [470, 372], [520, 470], [474, 640], [540, 780], [420, 900]], { fill: cloth, line: 10, shade: true, lit: 0.86 }, 4);
    pair(cape, [[190, 790], [300, 640], [398, 480], [452, 430], [470, 490], [420, 640], [430, 800]], { fill: shadeOf(cloth, 0.4), line: 0 }, 4);
    if (look.variant === 0) {
      // Cowl with bat ears.
      inkShape(under, [[-288, 452], [-296, 250], [-226, 128], [-262, -8], [-128, 84], [0, 62], [128, 84], [246, -26], [226, 128], [296, 250], [288, 452], [170, 440], [70, 400], [0, 452], [-70, 400], [-170, 440]], { fill: color, line: 9, shade: true, lit: 0.9 });
      // White eye holes, so the face stays readable on the dark cloth.
      for (const e of eyeBoxes(look)) inkShape(under, smooth([[e.x - e.rx - 22, e.y - 8], [e.x, e.y - e.ry - 20], [e.x + e.rx + 22, e.y - 8], [e.x + e.rx * 0.7, e.y + e.ry + 14], [e.x - e.rx * 0.7, e.y + e.ry + 14]], true, 6), { fill: 0xf4f0ff, line: 6 });
      inkShape(under, starPoly(0, 142, 5, 48, 21), { fill: 0xffd21f, line: 6 });
      return;
    }
    goggles(under, look, color, look.variant === 1 ? 24 : 18);
    if (look.variant === 1) {
      inkShape(front, [[14, 60], [-44, 150], [-8, 150], [-26, 224], [44, 128], [8, 128], [36, 60]], { fill: 0xffd21f, line: 7 });
    } else {
      const eye = eyeBoxes(look)[0];
      inkShape(under, starPoly(eye.x, eye.y, 5, eye.ry + 88, eye.ry + 14, 0.2), { fill: 0xffd21f, line: 8 });
    }
  },
  rabbit({ back, under, front }, { skin, hairColor }) {
    const style = { fill: skin, line: 9, shade: true, lit: 0.88 } as const;
    // One ear stands, the other has given up.
    inkShape(back, smooth([[-70, 190], [-96, 60], [-150, -20], [-214, -14], [-236, 60], [-206, 150], [-158, 232]], true, 7), style);
    inkShape(back, smooth([[-104, 170], [-126, 70], [-164, 18], [-196, 30], [-200, 80], [-160, 190]], true, 7), { fill: PINK, line: 5 });
    inkShape(back, smooth([[70, 200], [96, 70], [170, 0], [262, 14], [336, 96], [384, 214], [360, 282], [306, 250], [262, 150], [214, 118], [178, 160], [160, 236]], true, 7), style);
    inkShape(back, smooth([[244, 60], [310, 116], [352, 214], [336, 244], [296, 180], [262, 116]], true, 7), { fill: PINK, line: 5 });
    whiskers(under);
    inkShape(front, smooth([[-60, 190], [-74, 130], [-30, 146], [-14, 90], [18, 138], [52, 104], [58, 188], [0, 214]], true, 5), { fill: hairColor, line: 7, shade: true, lit: 0.8 });
  },
  lion({ back, under, front }, { skin, hairColor }) {
    inkShape(back, fur(0, 420, 432, 418, 17, 0.17), { fill: hairColor, line: 10, shade: true, lit: 0.94 });
    inkShape(back, fur(0, 420, 356, 350, 15, 0.14), { fill: mix(hairColor, 0xffd21f, 0.4), line: 0 });
    pair(back, [[176, 176], [204, 92], [272, 84], [312, 146], [282, 226]], { fill: skin, line: 9, shade: true, lit: 0.85 });
    pair(back, [[212, 170], [228, 122], [268, 120], [284, 154], [262, 200]], { fill: PINK, line: 5 });
    for (const s of [-1, 1]) for (const [x, y] of [[74, 474], [98, 490], [112, 468]] as const) under.circle(s * x, y, 5.5).fill(INK);
    inkShape(front, [[-176, 160], [-196, 74], [-122, 104], [-92, 22], [-34, 84], [14, 4], [54, 82], [116, 28], [126, 104], [194, 84], [172, 164], [112, 196], [64, 158], [22, 218], [-26, 158], [-76, 206], [-120, 160]], { fill: hairColor, line: 9, shade: true, lit: 0.88 });
  },
  dog({ under, front }, look) {
    const { skin, hairColor } = look;
    const eye = eyeBoxes(look)[look.variant % 2]!;
    inkShape(under, smooth(fur(eye.x * 1.06, eye.y + 4, eye.rx + 46, eye.ry + 40, 9, 0.08), true, 4), { fill: mix(hairColor, skin, 0.25), line: 0 });
    for (const s of [-1, 1]) for (const [x, y] of [[74, 474], [98, 490], [112, 468]] as const) under.circle(s * x, y, 5.5).fill(INK);
    pair(front, [[150, 128], [232, 92], [322, 142], [388, 290], [404, 452], [352, 540], [290, 474], [270, 330], [226, 214]], { fill: hairColor, line: 9, shade: true, lit: 0.86 }, 7);
    inkShape(front, smooth([[-52, 164], [-40, 96], [-6, 130], [22, 78], [34, 134], [70, 112], [54, 172], [0, 192]], true, 5), { fill: skin, line: 7, shade: true, lit: 0.8 });
  },
  cat({ back, under }, { skin, hairColor }) {
    pair(back, [[72, 172], [214, -6], [286, 62], [296, 270]], { fill: skin, line: 9, shade: true, lit: 0.85 }, 3);
    pair(back, [[134, 160], [216, 52], [256, 96], [262, 216]], { fill: PINK, line: 5 }, 3);
    for (const [x0, x1, w] of [[-74, -52, 30], [0, 0, 38], [74, 52, 30]] as const) inkStroke(under, [[x0, 150], [(x0 + x1) / 2, 190], [x1, 232]], w, hairColor, 0.1);
    for (const s of [-1, 1]) for (const y of [396, 440]) inkStroke(under, [[s * 272, y - 12], [s * 236, y], [s * 204, y + 6]], 24, hairColor, 0.1);
    whiskers(under);
  },
  yeti({ back, under, front }, { hairColor }) {
    const white = { fill: hairColor, line: 9, shade: 0xa9bfe8, lit: 0.93 } as const;
    pair(back, [[150, 150], [196, 60], [262, 6], [288, 34], [262, 96], [244, 190]], { fill: 0x4a5fa8, line: 9, shade: true, lit: 0.8 });
    inkShape(back, fur(0, 440, 396, 396, 21, 0.13), white);
    // Frost on the cheeks.
    for (const s of [-1, 1]) for (const [x, y, r] of [[214, 420, 17], [238, 470, 11], [190, 482, 9]] as const) inkShape(under, starPoly(s * x, y, 6, r, r * 0.35, s), { fill: 0xffffff, line: 0 });
    inkShape(front, [[-292, 330], [-316, 170], [-214, 70], [-90, 30], [30, 14], [170, 46], [286, 130], [306, 324], [262, 226], [232, 292], [204, 192], [158, 236], [118, 168], [66, 226], [26, 160], [-26, 232], [-70, 164], [-122, 238], [-158, 180], [-206, 270], [-236, 206]], { ...white, shade: false });
    for (const [x, y, len] of [[-292, 322, 92], [-262, 268, 62], [300, 318, 104], [270, 250, 66]] as const) inkShape(front, [[x - 13, y], [x + 13, y], [x + 3, y + len]], { fill: 0xa9e6ff, line: 5, shade: 0x5fb4ee, lit: 0.7 });
  },
  dino({ back, under }, { skin, hairColor }) {
    // Crest from ear to ear.
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.06 + (i / 8) * 0.88);
      const at = (r: number, d: number): Pt => [Math.cos(a + d) * r * 0.86, 372 + Math.sin(a + d) * r];
      const size = 330 + (i % 2 ? 24 : 58) - Math.abs(i - 4) * 4;
      inkShape(back, [at(232, -0.2), at(Math.min(size, 372), 0.03), at(232, 0.2)], { fill: hairColor, line: 9, shade: true, lit: 0.75 });
    }
    for (const [x, y, r] of [[-226, 236, 24], [-190, 188, 15], [-250, 292, 13], [214, 200, 21], [246, 256, 14], [-30, 178, 17], [30, 204, 11]] as const) under.poly(flat(ellipse(x, y, r, r * 0.8))).fill(shadeOf(skin, 0.34));
    inkShape(under, smooth([[-104, 470], [-86, 408], [-30, 392], [34, 392], [88, 410], [104, 472], [0, 486]], true, 6), { fill: mix(skin, 0xffffff, 0.18), line: 7, shade: true, lit: 0.85 });
    for (const s of [-1, 1]) under.poly(flat(ellipse(s * 44, 434, 13, 18))).fill(INK);
  },
  sloth({ back, under, front }, look) {
    const { skin, hairColor } = look;
    inkShape(back, fur(0, 420, 336, 368, 23, 0.07), { fill: shadeOf(skin, 0.2), line: 9 });
    inkShape(under, smooth([[0, 206], [128, 188], [222, 264], [246, 392], [196, 476], [0, 480], [-196, 476], [-246, 392], [-222, 264], [-128, 188]], true, 7), { fill: 0xf0dcb4, line: 0 });
    eyeBoxes(look).forEach((e, i) => {
      const s = i ? 1 : -1;
      inkShape(under, smooth([[e.x - s * (e.rx + 16), e.y - 26], [e.x, e.y - e.ry - 20], [e.x + s * (e.rx + 20), e.y - 14], [e.x + s * (e.rx + 74), e.y + 116], [e.x + s * 34, e.y + e.ry + 22], [e.x - s * (e.rx * 0.6), e.y + e.ry + 6]], true, 6), { fill: hairColor, line: 0 });
    });
    inkShape(front, smooth([[-268, 300], [-292, 180], [-190, 84], [0, 58], [190, 84], [292, 180], [268, 300], [228, 214], [168, 246], [120, 184], [60, 232], [6, 178], [-60, 236], [-116, 182], [-172, 244], [-226, 214]], true, 5), { fill: skin, line: 9, shade: true, lit: 0.9 });
    // It has been sitting still for so long that things grow and live there.
    for (const [x, y, a] of [[-150, 84, -0.9], [-128, 74, 0.2]] as const) inkShape(front, ellipse(0, -26, 17, 32).map(([px, py]): Pt => [x + px * Math.cos(a) - py * Math.sin(a), y + px * Math.sin(a) + py * Math.cos(a)]), { fill: 0x58c93a, line: 6, shade: true, lit: 0.7 });
    inkShape(front, ellipse(122, 92, 30, 24), { fill: RED, line: 6 });
    inkStroke(front, [[122, 70], [122, 114]], 6);
    for (const [x, y] of [[110, 88], [134, 86], [112, 104], [133, 103]] as const) front.circle(x, y, 4.5).fill(INK);
    front.circle(94, 94, 12).fill(INK);
  },
  meerkat({ back, under, front }, look) {
    const { skin, hairColor } = look;
    pair(back, [[232, 268], [292, 240], [324, 290], [302, 352], [240, 348]], { fill: hairColor, line: 9, shade: true, lit: 0.8 });
    eyeBoxes(look).forEach((e, i) => {
      const s = i ? 1 : -1;
      inkShape(under, smooth([[e.x - s * (e.rx + 12), e.y + 20], [e.x - s * 20, e.y - e.ry - 14], [e.x + s * (e.rx + 22), e.y - 30], [e.x + s * (e.rx + 38), e.y + 44], [e.x + s * 16, e.y + e.ry + 18]], true, 6), { fill: hairColor, line: 0 });
    });
    whiskers(under);
    inkShape(front, [[-60, 172], [-84, 96], [-34, 130], [-20, 62], [16, 122], [54, 70], [60, 134], [94, 122], [66, 178], [0, 196]], { fill: shadeOf(skin, 0.18), line: 7, shade: true, lit: 0.8 });
  },
  pirate({ back, front }, look) {
    const hat = { fill: 0x33244f, line: 10, shade: true, lit: 0.9 } as const;
    pair(back, [[190, 200], [330, 260], [352, 470], [300, 560], [262, 460]], { fill: look.hairColor, line: 9, shade: true, lit: 0.85 });
    inkShape(front, smooth([[-276, 236], [-262, 150], [0, 118], [262, 150], [276, 236], [140, 196], [0, 186], [-140, 196]], true, 6), { fill: RED, line: 8, shade: true, lit: 0.85 });
    for (const [x, y] of [[-206, 184], [-110, 160], [100, 158], [200, 184]] as const) front.circle(x, y, 9).fill(0xffffff);
    inkShape(front, smooth([[-398, 150], [-330, 52], [-176, 6], [-60, -46], [60, -46], [176, 6], [330, 52], [398, 150], [220, 150], [0, 128], [-220, 150]], true, 7), hat);
    inkStroke(front, [[-372, 134], [-210, 122], [0, 102], [210, 122], [372, 134]], 12, 0xffd21f, 0.5);
    // Tooth and crossbones, beside the lamp.
    for (const s of [-1, 1]) {
      inkStroke(front, [[-150 - s * 62, 34], [-150, 64], [-150 + s * 62, 94]], 21, INK, 1);
      inkStroke(front, [[-150 - s * 62, 34], [-150, 64], [-150 + s * 62, 94]], 11, 0xffffff, 1);
    }
    inkShape(front, smooth(([[-32, 14], [0, 24], [32, 14], [38, 50], [22, 92], [7, 66], [-7, 66], [-22, 92], [-38, 50]] as Pt[]).map(([x, y]): Pt => [x - 150, y + 10]), true, 5), { fill: 0xffffff, line: 6, shade: 0xc9d3f7, lit: 0.8 });
    front.circle(-161, 56, 6).circle(-138, 56, 6).fill(INK);
    const eye = eyeBoxes(look)[look.variant % 2]!;
    inkStroke(front, [[-268, eye.x < 0 ? 330 : 214], [eye.x, eye.y - 30], [268, eye.x < 0 ? 214 : 330]], 13);
    inkShape(front, smooth([[eye.x - eye.rx - 14, eye.y - eye.ry * 0.72], [eye.x + eye.rx + 14, eye.y - eye.ry * 0.72], [eye.x + eye.rx * 0.8, eye.y + eye.ry * 0.7], [eye.x, eye.y + eye.ry + 12], [eye.x - eye.rx * 0.8, eye.y + eye.ry * 0.7]], true, 6), { fill: 0x2a1c44, line: 8, shade: 0x4a3870, lit: 0.8 });
  },
  vampire({ cape, back, under, front }, look) {
    pair(cape, [[150, 790], [250, 560], [390, 330], [476, 250], [470, 520], [400, 760], [300, 880]], { fill: 0x2a1c44, line: 10 }, 3);
    pair(cape, [[190, 780], [276, 590], [392, 400], [434, 350], [428, 520], [366, 720]], { fill: RED, line: 0 }, 3);
    pair(back, [[222, 440], [262, 330], [372, 226], [346, 382], [290, 470]], { fill: look.skin, line: 8, shade: true, lit: 0.8 }, 3);
    for (const e of eyeBoxes(look)) under.poly(flat(ellipse(e.x, e.y + 12, e.rx + 16, e.ry + 12))).fill({ color: 0x8a5ab8, alpha: 0.4 });
    inkShape(front, smooth([[-280, 384], [-304, 190], [-190, 62], [0, 26], [190, 62], [304, 190], [280, 384], [246, 240], [150, 162], [56, 176], [0, 250], [-56, 176], [-150, 162], [-246, 240]], true, 6), { fill: look.hairColor, line: 9 });
    inkStroke(front, [[-220, 160], [-120, 90], [0, 64]], 22, 0x6a4f9c, 0.1);
    inkStroke(front, [[60, 70], [150, 98], [226, 176]], 12, 0x6a4f9c, 0.1);
  },
};

/** Heroes without a cowl keep their own hair. */
export const keepsHair = (look: Look): boolean => look.guise === null || (look.guise === 'hero' && look.variant > 0);

export function drawCostume(layers: Layers, look: Look): void {
  if (look.guise) COSTUMES[look.guise](layers, look);
}

const MUZZLES: Partial<Record<GuiseId, number>> = { rabbit: 0xffffff, lion: 0xfff0cf, dog: 0xfff4e4, cat: 0xffffff, meerkat: 0xffefd6, dino: 0xd9f2a0 };

/** Lighter snout around the mouth; grows with the open jaw. */
export function drawMuzzle(g: Graphics, look: Look, open: number): void {
  const color = look.guise ? MUZZLES[look.guise] : undefined;
  if (color === undefined) return;
  const right: Pt[] = [[0, 456], [92, 420], [196, 462], [240 + open * 24, 560 + open * 40], [186 + open * 20, 672 + open * 84], [0, 706 + open * 94]];
  const outline = smooth([...right, ...flip(right.slice(1, -1), -1).reverse()], true, 7);
  inkShape(g, outline, { fill: color, line: 0, shade: mix(color, look.skin, 0.45), lit: 0.9, anchor: [0.35, 0.3] });
}

const NOSES: Partial<Record<GuiseId, readonly [color: number, size: number]>> = {
  rabbit: [0xff6fa3, 0.8], lion: [0x8a2f2b, 1.35], dog: [0x2a1c33, 1.3], cat: [0xff7fa6, 0.85], yeti: [0x3a5fc0, 1.3], sloth: [0x3b2a2a, 1.35], meerkat: [0x2a1c33, 0.95],
};

/** Returns false if the figure has an ordinary human nose. */
export function drawAnimalNose(g: Graphics, look: Look): boolean {
  if (look.guise === 'dino') return true;
  const nose = look.guise ? NOSES[look.guise] : undefined;
  if (!nose) return false;
  const [fill, k] = nose;
  inkStroke(g, [[0, 440], [2, 466], [0, 488]], 8);
  inkShape(g, smooth([[-46 * k, 410], [0, 398], [46 * k, 410], [40 * k, 434], [0, 430 + 28 * k], [-40 * k, 434]], true, 6), { fill, line: 7, shade: true, lit: 0.8 });
  g.ellipse(-16 * k, 412, 12 * k, 6 * k).fill(mix(fill, 0xffffff, 0.75));
  return true;
}
