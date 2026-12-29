import type { Graphics } from 'pixi.js';
import { GREEN_FROM, type ReadonlyCase } from '../core/clinic';
import { BOXES, BULB, HEARTLINE, METAL, PADS, VEINS } from '../core/trauma';
import { drawBandage, drawPlaster, limb, sparkles, turned } from './clinic-draw';
import type { Moment } from './clinic-scene';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, wonkyBox } from './ink';

/** Everything that is looked at, listened to or measured in the emergency room. */

/** How far a step is: 1 if it is behind us, the share of the place while it runs. */
const share = (c: ReadonlyCase, step: number, part = 0): number => (c.solved || c.step > step ? 1 : c.step === step ? c.parts[part] ?? 0 : 0);
const during = (c: ReadonlyCase, step: number): boolean => c.step === step && !c.solved;
const at = (points: readonly Pt[], x: number, y: number, k = 1): Pt[] => points.map(([a, b]): Pt => [x + a * k, y + b * k]);
const heart = (g: Graphics, x: number, y: number, k: number, fill = 0xff3d6e): void => inkShape(g, at(smooth([[0, 86], [-92, 0], [-74, -70], [-22, -72], [0, -34], [22, -72], [74, -70], [92, 0]], true, 7), x, y, k), { fill, line: 7, shade: true, lit: 0.86 });
/** Never red: it is only the juice everybody has inside. */
const JUICE = [0xb9f08a, 0xff9ac4, 0x9fd8ff, 0xffd21f] as const;

/** Numbers as on a small display, painted with strokes so that nothing has to be loaded. */
const DIGITS: readonly (readonly Pt[])[] = [
  [[-1, -2], [1, -2], [1, 2], [-1, 2], [-1, -2]], [[-0.6, -1.2], [0.4, -2], [0.4, 2]], [[-1, -2], [1, -2], [1, 0], [-1, 0], [-1, 2], [1, 2]], [[-1, -2], [1, -2], [0, 0], [1, 0], [1, 2], [-1, 2]], [[-1, -2], [-1, 0], [1, 0], [1, -2], [1, 2]],
  [[1, -2], [-1, -2], [-1, 0], [1, 0], [1, 2], [-1, 2]], [[1, -2], [-1, -2], [-1, 2], [1, 2], [1, 0], [-1, 0]], [[-1, -2], [1, -2], [0, 2]], [[-1, 0], [-1, -2], [1, -2], [1, 2], [-1, 2], [-1, 0], [1, 0]], [[1, 0], [-1, 0], [-1, -2], [1, -2], [1, 2], [-1, 2]],
];
function number(g: Graphics, n: number, x: number, y: number, k: number, color: number): void {
  const text = String(Math.round(n));
  [...text].forEach((d, i) => {
    const line = at(DIGITS[Number(d)]!, x + (i - (text.length - 1) / 2) * k * 3.1, y, k);
    g.moveTo(...line[0]!);
    for (const p of line.slice(1)) g.lineTo(...p);
    g.stroke({ color, width: k * 0.75, cap: 'round', join: 'round' });
  });
}

// --- blood ------------------------------------------------------------------------------------------------------------

export function drawBlood(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const y = 420;
  const vein = VEINS[c.variant % VEINS.length]!;
  const strapped = c.solved || c.step > 5 ? 0 : share(c, 0);
  const loose = during(c, 5) ? c.parts[0]! : 0;
  limb(g, [[-1500, y - 40], [-560, y - 10], [-100, y], [120, y + 6], [560, y - 20], [1500, y - 60]], 230, skin);
  inkStroke(g, [[-60, y - 92], [-34, y - 70], [-46, y - 40]], 9, shadeOf(skin, 0.4), 0.2);
  // It bulges under the finger the closer it gets, and stays once it is found.
  const found = c.step > 1 || c.solved;
  const feel = found ? 1 : during(c, 1) && m.state.tool.down ? c.value : 0;
  if (!c.solved && feel > 0.15) {
    const blue = mix(skin, 0x3a6bff, found ? 0.6 : feel * 0.45);
    const beat = 1 + Math.sin(m.time * 7) * 0.08;
    if (found) inkStroke(g, [[-150, y + 34], [vein.x - 74, (vein.y + y) / 2 + 6], [vein.x, vein.y], [vein.x + 78, vein.y - 16], [250, y - 34]], 25, blue, 0.4);
    inkShape(g, ellipse(vein.x, vein.y, (found ? 40 : 58) * feel * beat, (found ? 21 : 34) * feel * beat, 24), { fill: blue, line: found ? 6 : 0 });
    if (found) for (const s of [-1, 1]) g.circle(vein.x + s * 12, vein.y - 4, 5).fill(INK);
  }
  if (strapped > 0) drawBandage(g, -210, y - loose * 230, 110 + loose * 60, 262 * (1 - loose * 0.5), strapped, false, 0x9b7be8);
  if (during(c, 2)) for (let i = 0; i < 9; i++) if (c.parts[0]! > i / 9) g.circle(vein.x + Math.cos(i * 2.2) * 66, vein.y + Math.sin(i * 2.2) * 46, 16).fill({ color: 0xffffff, alpha: 0.75 });
  if ((c.step === 4 || c.step === 5) && !c.solved) {
    // A thin tube leads from the arm into a syringe that lies on the table.
    const s = share(c, 4);
    const head = -140 + 190 * s;
    inkShape(g, [[vein.x - 34, vein.y - 15], [vein.x + 6, vein.y - 4], [vein.x + 6, vein.y + 6], [vein.x - 34, vein.y + 17]], { fill: 0xff8a1f, line: 5 });
    const tube: Pt[] = [[vein.x - 30, vein.y], [vein.x - 110, vein.y + 70], [-250, 590], [-262, 690], [-214, 690]];
    inkStroke(g, tube, 17, INK, 0.5);
    inkStroke(g, tube, 9, s > 0 ? JUICE[c.variant % 4]! : 0xeaffff, 0.5);
    if (s > 0) g.rect(-190, 660, head + 190, 60).fill(JUICE[c.variant % 4]!);
    for (let i = 0; i < 4; i++) if (s > (i + 1) / 5) g.circle(-170 + i * 46 + Math.sin(m.time * 2 + i) * 8, 690 + Math.sin(m.time * 3 + i * 2) * 14, 6).fill({ color: 0xffffff, alpha: 0.8 });
    g.poly(flat(wonkyBox(-196, 652, 262, 76, 12, 1))).fill({ color: 0xeaffff, alpha: 0.35 }).stroke({ color: INK, width: 8 });
    for (let i = 0; i < 6; i++) g.rect(-160 + i * 36, 654, 5, i % 2 ? 16 : 26).fill(INK);
    inkShape(g, wonkyBox(-216, 672, 24, 36, 6, 1), { fill: 0xffffff, line: 6 });
    inkStroke(g, [[head, 690], [(head + 60 + 190 * s) / 2, 690], [60 + 190 * s, 690]], 24, INK, 0);
    inkStroke(g, [[head, 690], [(head + 60 + 190 * s) / 2, 690], [60 + 190 * s, 690]], 12, 0xff3d8b, 0);
    inkShape(g, wonkyBox(head - 12, 661, 22, 58, 5, 1), { fill: 0x4b3b7a, line: 5 });
    inkShape(g, wonkyBox(48 + 190 * s, 640, 34, 100, 14, 2), { fill: 0xff3d8b, line: 7, shade: true, lit: 0.88 });
  }
  if (c.solved) { drawPlaster(g, c.picked[7] ?? 0, vein.x, vein.y, 1.3); sparkles(g, 40, y, m.time, 200); }
}

// --- blood pressure ---------------------------------------------------------------------------------------------------

/** What the needle shows: pumped up to 180, then two moments that count. */
export function pressureOf(c: ReadonlyCase): number {
  if (c.solved || c.step > 2) return 0;
  if (c.step < 1) return 0;
  if (c.step === 1) return c.parts[0]! * 180;
  const [first, second] = [c.parts[0] === 1, c.parts[1] === 1];
  return second ? 0 : first ? 118 - Math.min(1, c.value) * 58 : 180 - Math.min(1, c.value) * 82;
}
/** Between the first and the second moment the heart can be heard. */
export const knocksIn = (c: ReadonlyCase): boolean => c.id === 'pressure' && during(c, 2) && ((c.parts[0]! < 1 && c.value >= GREEN_FROM) || (c.parts[0] === 1 && c.value < GREEN_FROM));

export function drawPressure(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const y = 420;
  const wrapped = c.solved ? 0 : share(c, 0);
  const off = during(c, 3) ? c.parts[0]! : 0;
  const p = pressureOf(c);
  limb(g, [[-1500, y + 20], [-620, y + 10], [-260, y], [0, y], [260, y - 6], [380, y - 6]], 200, skin);
  for (let i = 0; i < 4; i++) limb(g, [[330, y - 74 + i * 48], [470, y - 100 + i * 60]], 46, skin, 8);
  const swell = p / 180;
  if (wrapped > 0) {
    drawBandage(g, -150, y - off * 230, 230 + off * 40, (232 + swell * 60) * (1 - off * 0.4), wrapped, false, 0x3a7bff);
    if (wrapped === 1 && off === 0) {
      // The cuff is proud of its muscles.
      const puff = 1 + swell * 0.25;
      for (const s of [-1, 1]) { g.circle(-150 + s * 36 * puff, y - 14, 15 * puff).fill(0xffffff).stroke({ color: INK, width: 5 }); g.circle(-150 + s * 33 * puff, y - 12, 6).fill(INK); }
      inkStroke(g, [[-172, y + 30], [-150, y + 30 + 12 * puff], [-128, y + 30]], 8, INK, 0.4);
      for (const s of [-1, 1]) if (swell > 0.7) inkShape(g, ellipse(-150 + s * 80, y + 14, 20, 14), { fill: 0xff8ac6, line: 0 });
    }
  }
  if (c.step >= 1 && c.step < 3 && !c.solved) {
    const hose: Pt[] = [[-90, y + 128], [-60, 610], [40, 640], [120, 676]];
    inkStroke(g, hose, 24, INK, 0.2);
    inkStroke(g, hose, 13, 0x4b3b7a, 0.2);
    // The dial
    inkShape(front, ellipse(-120, 690, 106, 104, 40), { fill: 0xffffff, line: 10 });
    for (let i = 0; i <= 9; i++) { const a = -2.5 + (i / 9) * 5; inkStroke(front, [[-120 + Math.sin(a) * 88, 690 - Math.cos(a) * 88], [-120 + Math.sin(a) * 72, 690 - Math.cos(a) * 72]], i % 3 ? 5 : 9, INK, 0); }
    const angle = -2.5 + (p / 180) * 5;
    inkStroke(front, [[-120 - Math.sin(angle) * 18, 690 + Math.cos(angle) * 18], [-120 + Math.sin(angle) * 72, 690 - Math.cos(angle) * 72]], 13, 0xff3d6e, 0.5);
    front.circle(-120, 690, 11).fill(INK);
    const squeeze = during(c, 1) ? m.jelly * 0.25 : 0;
    inkShape(front, at(smooth([[-66, -46], [10, -62], [74, -30], [78, 28], [16, 60], [-62, 44], [-84, 0]], true, 6).map(([a, b]): Pt => [a * (1 + squeeze * 0.4), b * (1 - squeeze)]), BULB.x, BULB.y), { fill: 0xff8a1f, line: 9, shade: true, lit: 0.86 });
    // Between the two moments it knocks, for ears and eyes.
    if (knocksIn(c)) { const k = 0.62 + Math.max(0, Math.sin(m.time * 11)) * 0.22; heart(front, 70, y - 20, k); for (const s of [-1, 1]) inkStroke(front, [[70 + s * 86, y - 70], [70 + s * 106, y - 20], [70 + s * 86, y + 30]], 11, 0xffd21f, 0.3); }
  }
  if (c.solved) { heart(g, 0, y - 6, 0.9 + Math.sin(m.time * 7) * 0.08); number(g, 118, -70, 650, 19, 0xffffff); inkStroke(g, [[8, 690], [22, 650], [36, 610]], 10, 0xffffff, 0); number(g, 72, 96, 650, 19, 0xffffff); sparkles(g, 0, y, m.time, 230); }
}

// --- ultrasound -------------------------------------------------------------------------------------------------------

/** Things nobody expects in there: rubber duck, spoon, sock and a small robot. About 100 wide. */
export function drawFind(g: Graphics, which: number, x: number, y: number, k: number, fill: number, line = 6): void {
  const d = (points: readonly Pt[]): Pt[] => at(points, x, y, k);
  switch (which % 4) {
    case 0:
      inkShape(g, d(smooth([[-52, 6], [-30, 0], [-12, 6], [-8, -22], [10, -46], [38, -38], [44, -12], [32, 8], [44, 26], [20, 46], [-28, 44], [-50, 28]], true, 6)), { fill, line });
      inkShape(g, d([[42, -22], [68, -16], [42, -6]]), { fill, line });
      g.circle(x + 24 * k, y - 22 * k, 5 * k).fill(INK);
      return;
    case 1:
      inkStroke(g, d([[-44, 40], [0, 4], [20, -14]]), 15 * k + line, INK, 0);
      inkStroke(g, d([[-44, 40], [0, 4], [20, -14]]), 15 * k, fill, 0);
      inkShape(g, d(ellipse(32, -26, 24, 18, 22)), { fill, line });
      return;
    case 2:
      inkShape(g, d(smooth([[-26, -50], [16, -50], [16, 2], [48, 18], [46, 44], [-10, 44], [-28, 20]], true, 5)), { fill, line });
      for (const b of [-34, -20]) inkStroke(g, d([[-24, b], [-4, b + 2], [14, b]]), 6 * k, INK, 0);
      return;
    default:
      inkShape(g, d(wonkyBox(-34, -26, 68, 54, 8, 2)), { fill, line });
      inkStroke(g, d([[0, -28], [0, -40], [0, -50]]), 6 * k, INK, 0);
      g.circle(x, y - 52 * k, 7 * k).fill(fill).stroke({ color: INK, width: line * 0.7 });
      for (const s of [-1, 1]) { g.circle(x + s * 14 * k, y - 6 * k, 6 * k).fill(INK); inkStroke(g, d([[s * 16, 28], [s * 16, 38], [s * 18, 48]]), 9 * k, INK, 0); }
      inkStroke(g, d([[-14, 14], [0, 18], [14, 14]]), 5 * k, INK, 0);
  }
}
export function drawSonar(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number, shirt: number): void {
  const wob = Math.sin(m.time * 20) * m.jelly;
  inkShape(g, smooth([[-300, -60], [300, -60], [380, 420], [330, 1050], [-330, 1050], [-380, 420]], true, 7), { fill: shirt, line: 10, shade: true, lit: 0.95 });
  inkShape(g, ellipse(0, 440, 310 * (1 + wob * 0.03), 285 * (1 - wob * 0.03), 44), { fill: skin, line: 9, shade: true, lit: 0.94 });
  g.ellipse(0, 520, 17, 12).fill(shadeOf(skin, 0.5));
  inkStroke(g, [[-20, 512], [0, 500], [20, 512]], 9, shadeOf(skin, 0.6), 0.3);
  // Cold, wobbly gel
  const gel = (i: number): number => (c.solved ? 0 : c.step === 0 ? c.parts[i]! : c.step === 3 ? 1 - c.parts[i]! : 1);
  [-90, 90].forEach((x, i) => { const s = gel(i); if (s > 0) for (let k = 0; k < 6; k++) { const [a, b] = [x + Math.cos(k * 1.9) * 84, 436 + Math.sin(k * 1.9) * 90 + Math.sin(m.time * 4 + k) * 3]; g.ellipse(a, b, 56 * s, 44 * s).fill({ color: 0x8fe4ff, alpha: 0.5 }); g.ellipse(a - 16 * s, b - 14 * s, 13 * s, 8 * s).fill({ color: 0xffffff, alpha: 0.8 }); } });
  if (c.step < 1 && !c.solved) return;
  // The screen beside it, like in a night full of snow.
  const near = c.step > 1 || c.solved ? 1 : m.state.tool.down ? c.value : 0;
  const [x, y] = [204, 154];
  inkShape(front, wonkyBox(x - 146, y - 118, 292, 236, 24, 3), { fill: 0x3b2f63, line: 10, shade: true, lit: 0.95 });
  inkShape(front, wonkyBox(x - 124, y - 98, 248, 192, 14, 1), { fill: 0x0f1626, line: 5 });
  front.poly([x - 26, y - 92, x + 26, y - 92, x + 112, y + 62, x + 60, y + 88, x - 60, y + 88, x - 112, y + 62]).fill(0x27324f);
  if (near > 0.25) {
    // Three ghosts that come together
    const blur = (1 - near) * 58;
    for (const s of near === 1 ? [0] : [-1, 0, 1]) drawFind(front, c.variant, x + s * blur + Math.sin(m.time * 9 + s) * blur * 0.2, y + 10, 0.9, mix(0x27324f, 0xdfe9ff, 0.25 + near * 0.75), near > 0.8 ? 5 : 0);
  }
  const noise = Math.floor(m.time * 14);
  for (let i = 0; i < 46; i++) { const [a, b] = [((i * 73 + noise * 31) % 176) - 88, ((i * 41 + noise * 17) % 160) - 76]; if (Math.abs(a) < 30 + (b + 92) * 0.52) front.rect(x + a, y + b, 7, 4).fill({ color: 0xcfe0ff, alpha: 0.5 * (1 - near * 0.8) }); }
  if (c.solved) sparkles(g, 0, 470, m.time, 230);
}

// --- ecg --------------------------------------------------------------------------------------------------------------

const PAD_COLORS = [0xff3d4e, 0xffd21f, 0x3fbf5a, 0x3b3352] as const;
export function drawEcg(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number, shirt: number): void {
  const beat = Math.max(0, Math.sin(m.time * 7)) ** 3;
  inkShape(g, smooth([[-190, -80], [190, -80], [330, 60], [350, 420], [320, 1050], [-320, 1050], [-350, 420], [-330, 60]], true, 7), { fill: shirt, line: 10, shade: true, lit: 0.95 });
  // Shirt open, everything else stays covered.
  inkShape(g, smooth([[-120, 60], [0, 130], [120, 60], [236, 240], [226, 640], [-226, 640], [-236, 240]], true, 7), { fill: skin, line: 9, shade: true, lit: 0.95 });
  heart(g, 26, 432, 0.72 + beat * 0.1, 0xff7f9a);
  for (const s of [-1, 1]) inkStroke(g, c.step ? [[26 + s * 20 - 9, 426], [26 + s * 20, 418], [26 + s * 20 + 9, 426]] : [[26 + s * 20 - 9, 422], [26 + s * 20, 429], [26 + s * 20 + 9, 422]], 7, INK, 0.4);
  inkStroke(g, [[14, 446], [26, 456], [38, 446]], 6, INK, 0.4);
  const pad = (i: number, x: number, y: number, cable: boolean): void => {
    if (cable) { const wire: Pt[] = [[x, y], [x + Math.sign(x) * 90, y + 60], [Math.sign(x) * 330, 620]]; inkStroke(g, wire, 15, INK, 0.2); inkStroke(g, wire, 8, PAD_COLORS[i]!, 0.2); }
    inkShape(front, ellipse(x, y, 47, 44, 28), { fill: 0xffffff, line: 7 });
    inkShape(front, ellipse(x, y, 27, 25, 24), { fill: PAD_COLORS[i]!, line: 5, shade: true, lit: 0.84 });
  };
  if (c.step === 0 && !c.solved) {
    PADS.forEach((p, i) => { if (c.parts[i]! < 1) front.circle(p.x, p.y, 42).fill({ color: PAD_COLORS[i]!, alpha: 0.35 }).stroke({ color: INK, width: 5 }); });
    c.pieces.forEach((p, i) => pad(i, p.x, p.y, c.parts[i] === 1));
    return;
  }
  if (!c.solved) PADS.forEach((p, i) => {
    const far = share(c, 2, i);
    // The skin holds on for a moment: a little tent under every pad.
    if (far < 1) pad(i, p.x + Math.sign(p.x) * 120 * far, p.y - 90 * far, c.step === 1);
  });
  if (during(c, 1) || c.solved) {
    inkShape(front, wonkyBox(-330, 562, 660, 250, 26, 3), { fill: 0x3b2f63, line: 10, shade: true, lit: 0.95 });
    inkShape(front, wonkyBox(-306, 586, 612, 206, 14, 1), { fill: 0x0f2a26, line: 5 });
    for (let i = 1; i < 10; i++) front.rect(-306 + i * 61, 588, 2, 202).fill({ color: 0x3fdc8a, alpha: 0.2 });
    const n = c.solved ? HEARTLINE.length : c.parts.filter((p) => p === 1).length;
    if (n > 1) {
      for (const [width, color] of [[18, 0x1c6b4a], [9, 0x6dffb0]] as const) { front.moveTo(HEARTLINE[0]!.x, HEARTLINE[0]!.y); for (const p of HEARTLINE.slice(1, n)) front.lineTo(p.x, p.y); front.stroke({ color, width, cap: 'round', join: 'round' }); }
      const tip = HEARTLINE[c.solved ? Math.floor(m.time * 9) % HEARTLINE.length : n - 1]!;
      heart(front, tip.x, tip.y - 4, 0.24 + beat * 0.08);
    }
  }
  if (c.solved) sparkles(g, 0, 380, m.time, 220);
}

// --- oxygen -----------------------------------------------------------------------------------------------------------

/** A hand that points up with its index finger: the thumb sticks out on one side, the other fingers are curled on the other. */
export function pointing(g: Graphics, skin: number, finger: number, wobble: number, y: number): void {
  limb(g, [[90, y + 520], [84, y + 80]], 180, skin);
  limb(g, [[0, y + 60], [4 + wobble, y - 180], [0, y - 310]], 84, finger);
  inkShape(g, smooth([[-52, y + 10], [70, y - 12], [214, y + 16], [236, y + 110], [196, y + 214], [-20, y + 214], [-60, y + 120]], true, 7), { fill: skin, line: 9, shade: true, lit: 0.94 });
  for (let i = 0; i < 3; i++) limb(g, [[84 + i * 56, y + 4], [80 + i * 58, y + 92]], 58, skin, 8);
  limb(g, [[26, y + 170], [-70, y + 120], [-148, y + 36]], 66, skin, 8);
}

export function drawOxygen(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const on = c.step > 0 || c.solved;
  const glow = on ? 0.55 + Math.sin(m.time * 7) * 0.25 : 0;
  pointing(g, skin, on ? mix(skin, 0xff3d4e, glow * 0.7) : skin, 0, 560);
  const q = on ? { x: 0, y: 290 } : c.pieces[0] ?? { x: 230, y: 700 };
  if (!c.solved) {
    if (on) front.circle(q.x, q.y - 50, 92 + glow * 26).fill({ color: 0xff3d4e, alpha: 0.18 });
    // A crocodile that holds the finger very gently
    inkShape(front, at(smooth([[-66, 70], [-70, -40], [-40, -112], [40, -112], [70, -40], [66, 70]], true, 6), q.x, q.y), { fill: 0x5fd08a, line: 9, shade: true, lit: 0.88 });
    for (const s of [-1, 1]) { front.circle(q.x + s * 28, q.y - 78, 15).fill(0xffffff).stroke({ color: INK, width: 5 }); front.circle(q.x + s * 26, q.y - 76, 6).fill(INK); }
    inkShape(front, at(Array.from({ length: 9 }, (_, i): Pt => [-48 + i * 12, i % 2 ? 74 : 52]).concat([[48, 40], [-48, 40]]), q.x, q.y), { fill: 0xffffff, line: 4 });
    front.circle(q.x, q.y - 6, 17).fill(on ? 0xff3d4e : 0x8a7fc0).stroke({ color: INK, width: 5 });
  }
  if (!on) return;
  const breaths = c.solved || c.step > 1 ? 2 : c.parts.filter((p) => p === 1).length;
  const air = during(c, 1) ? Math.min(1, c.value) : 0;
  // How much air there is in the lungs, and what the little box says
  inkShape(front, wonkyBox(-330, 90, 190, 150, 22, 3), { fill: 0x3b2f63, line: 9, shade: true, lit: 0.95 });
  number(front, 94 + breaths * 2 + (breaths === 2 ? 1 : 0), -235, 165, 22, 0x6dffb0);
  if (during(c, 1)) {
    // Another screen looks into the chest.
    inkShape(front, wonkyBox(-338, 258, 206, 224, 22, 3), { fill: 0x3b2f63, line: 9, shade: true, lit: 0.95 });
    inkStroke(front, [[-235, 282], [-235, 304], [-235, 332]], 15, 0xffc9d8, 0);
    for (const s of [-1, 1]) inkShape(front, at(smooth([[s * 8, -34], [s * 28, -58 - air * 12], [s * (62 + air * 14), -20], [s * (68 + air * 18), 50 + air * 12], [s * 36, 68 + air * 12], [s * 11, 38]], true, 6), -235, 376), { fill: mix(0xff9ac4, 0xff5f8a, air), line: 7, shade: true, lit: 0.88 });
  }
  if (c.solved) { drawPlaster(g, c.picked[2] ?? 0, 0, 330, 0.8); sparkles(g, 0, 330, m.time, 200); }
}

// --- ct ---------------------------------------------------------------------------------------------------------------

/** How far the bed is in the ring. */
export const slideOf = (c: ReadonlyCase): number => (c.solved ? 0 : c.step > 1 ? 1 : share(c, 1));
export function drawCt(back: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number, shirt: number): void {
  const k = slideOf(c);
  const spin = during(c, 2) && m.state.tool.working ? m.time * 9 : m.time * 0.6;
  // A doughnut with icing and sprinkles that happens to look through people
  inkShape(back, ellipse(0, 330, 306, 292, 60), { fill: 0xf2c38a, line: 11, shade: true, lit: 0.93 });
  inkShape(back, Array.from({ length: 60 }, (_, i): Pt => { const a = (i / 60) * Math.PI * 2; const r = 272 + Math.sin(i * 1.7) * 9; return [Math.cos(a) * r, 330 + Math.sin(a) * r * 0.95]; }), { fill: 0xff8ac6, line: 0 });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2 + spin; const r = 226 + (i % 3) * 16; const [x, y] = [Math.cos(a) * r, 330 + Math.sin(a) * r * 0.95]; inkStroke(back, [[x - Math.cos(a * 3) * 11, y - Math.sin(a * 3) * 11], [x + Math.cos(a * 3) * 11, y + Math.sin(a * 3) * 11]], 11, [0xffffff, 0xffd21f, 0x57b8ff, 0xa5e52d][i % 4]!, 0); }
  inkShape(back, ellipse(0, 330, 190, 182, 48), { fill: 0x2a2147, line: 10 });
  if (during(c, 2)) for (let i = 0; i < 3; i++) { const a = spin + i * 2.1; back.moveTo(Math.cos(a) * 180, 330 + Math.sin(a) * 172).lineTo(-Math.cos(a) * 180, 330 - Math.sin(a) * 172).stroke({ color: 0x8fe4ff, width: 7, alpha: 0.5 }); }
  const head = 580 - 250 * k;
  inkShape(back, wonkyBox(-150, head - 60, 300, 900, 40, 3), { fill: 0xeaf3ff, line: 9 });
  inkShape(back, smooth([[-62, head + 112], [62, head + 112], [148, head + 170], [160, head + 700], [-160, head + 700], [-148, head + 170]], true, 7), { fill: shirt, line: 9, shade: true, lit: 0.94 });
  if (during(c, 0) || during(c, 1)) {
    for (const [x, y, w, h] of [[-290, 716, 124, 92], [290, 650, 124, 220]] as const) inkShape(back, wonkyBox(x - w / 2, y - h / 2, w, h, 16, 3), { fill: 0x57b8ff, line: 8, shade: true, lit: 0.92 });
    // Fork, key and a pan for a hat
    const things = c.step === 0 ? c.pieces : BOXES;
    const hang = (i: number): number => (c.step === 0 && c.parts[i]! < 1 && Math.hypot(things[i]!.x - METAL[i]!.x, things[i]!.y - METAL[i]!.y) < 2 ? Math.sin(m.time * 3 + i) * 5 : 0);
    const steel = { fill: 0xdfe6ff, line: 7, shade: 0x9aa6d8, lit: 0.84 } as const;
    const [fork, pan, key] = things as [{ x: number; y: number }, { x: number; y: number }, { x: number; y: number }];
    inkShape(front, turned([[-7, 60], [7, 60], [7, 4], [20, -10], [20, -52], [11, -52], [10, -18], [4, -18], [4, -52], [-4, -52], [-4, -18], [-10, -18], [-11, -52], [-20, -52], [-20, -10], [-7, 4]], -0.4, fork.x, fork.y + hang(0)), steel);
    inkShape(front, ellipse(pan.x, pan.y + hang(1), 66, 34, 30), { fill: 0x4b3b7a, line: 8, shade: true, lit: 0.88 });
    inkStroke(front, [[pan.x + 58, pan.y + hang(1)], [pan.x + 90, pan.y - 8], [pan.x + 122, pan.y - 14]], 19, INK, 0.2);
    front.circle(key.x, key.y - 22 + hang(2), 21).stroke({ color: INK, width: 21 }).circle(key.x, key.y - 22 + hang(2), 21).stroke({ color: 0xffd21f, width: 9 });
    inkShape(front, [[key.x - 8, key.y + 2], [key.x + 8, key.y + 2], [key.x + 8, key.y + 62], [key.x + 28, key.y + 62], [key.x + 28, key.y + 48], [key.x + 8, key.y + 40]], { fill: 0xffd21f, line: 6 });
  }
  if (during(c, 1)) for (const s of [-1, 1]) inkShape(front, ellipse(s * 128, 740 - 220 * k, 24, 30, 20), { fill: 0xff8a1f, line: 7, shade: true, lit: 0.88 });
  if (during(c, 2)) {
    inkShape(front, ellipse(0, 726, 92, 80, 34), { fill: 0x3b2f63, line: 9 });
    inkShape(front, ellipse(0, 716 + (m.state.tool.working ? 8 : 0), 70, 60, 32), { fill: 0xff3d4e, line: 8, shade: true, lit: 0.86 });
    if (c.parts[0]! > 0) front.beginPath().arc(0, 716, 104, -Math.PI / 2, -Math.PI / 2 + c.parts[0]! * Math.PI * 2).stroke({ color: 0xffd21f, width: 15 });
  }
  if (during(c, 3)) {
    inkShape(front, wonkyBox(-300, 90, 600, 570, 36, 4), { fill: 0x123a44, line: 11 });
    const blur = Math.abs(c.value - c.target) < 0.07 ? 0 : Math.abs(c.value - c.target) * 150;
    for (const s of blur ? [-1, 1, 0] : [0]) thoughts(front, c.variant, s * blur, 372, 1.5, m.time, blur ? 0.4 : 1);
  }
  if (c.solved) { inkShape(front, wonkyBox(126, 60, 220, 220, 22, 3), { fill: 0x123a44, line: 9 }); thoughts(front, c.variant, 236, 172, 0.6, m.time, 1); sparkles(front, 0, 640, m.time, 200); }
}
/** A brain from above with what goes on inside: a hamster in a wheel, popcorn, a disco ball or a goldfish. */
export function thoughts(g: Graphics, which: number, x: number, y: number, k: number, time: number, alpha: number): void {
  const d = (points: readonly Pt[]): Pt[] => at(points, x, y, k);
  const line = 6 * Math.max(0.6, k * 0.8);
  const paint = (points: readonly Pt[], fill: number): void => { g.poly(flat(d(points))).fill({ color: fill, alpha }).stroke({ color: INK, width: line, alpha }); };
  paint(smooth([[-100, -8], [-94, -84], [-46, -130], [0, -122], [46, -130], [94, -84], [100, -8], [92, 78], [44, 126], [0, 116], [-44, 126], [-92, 78]], true, 6), 0xbfeef5);
  for (const s of [-1, 1]) for (const b of [-70, 74]) g.moveTo(...d([[s * 86, b]])[0]!).quadraticCurveTo(...d([[s * 56, b - 26]])[0]!, ...d([[s * 30, b + 8]])[0]!).stroke({ color: 0x4f9fb0, width: 9 * k, alpha, cap: 'round' });
  switch (which % 4) {
    case 0: {
      g.circle(x, y, 58 * k).stroke({ color: INK, width: 13 * k, alpha }).circle(x, y, 58 * k).stroke({ color: 0xffd21f, width: 6 * k, alpha });
      for (let i = 0; i < 6; i++) { const a = time * 5 + i * 1.047; g.moveTo(x, y).lineTo(x + Math.cos(a) * 56 * k, y + Math.sin(a) * 56 * k).stroke({ color: 0xffd21f, width: 4 * k, alpha }); }
      paint(ellipse(0, 22 + Math.abs(Math.sin(time * 14)) * 4, 30, 21, 22), 0xd98e5a);
      g.circle(x + 18 * k, y + 16 * k, 4 * k).fill({ color: INK, alpha });
      return;
    }
    case 1:
      for (let i = 0; i < 8; i++) { const hop = Math.abs(Math.sin(time * 5 + i * 1.3)) * 34; paint(smooth([[-15, 4], [-9, -13], [4, -15], [15, -4], [11, 12], [-6, 14]], true, 4).map(([a, b]): Pt => [a + ((i * 37) % 110) - 54, b + 52 - ((i * 23) % 60) - hop]), i % 3 ? 0xfff3c4 : 0xffd21f); }
      return;
    case 2:
      paint(ellipse(0, 6, 50, 50, 30), 0xdfe6ff);
      for (let i = 0; i < 12; i++) { const [a, b] = [((i % 4) - 1.5) * 22, (Math.floor(i / 4) - 1) * 26 + 6]; g.rect(x + (a - 7) * k, y + (b - 7) * k, 14 * k, 14 * k).fill({ color: [0xff8ac6, 0x8fe4ff, 0xffd21f, 0xa5e52d][(i + Math.floor(time * 6)) % 4]!, alpha }); }
      return;
    default: {
      const s = Math.sin(time * 1.6) * 30;
      paint(smooth([[-34, 0], [-6, -26], [30, -12], [40, 4], [28, 18], [-6, 26]], true, 5).map(([a, b]): Pt => [a + s, b + 6]), 0xff8a1f);
      paint([[s - 32, 6], [s - 62, -16], [s - 58, 6], [s - 62, 28]], 0xff8a1f);
      g.circle(x + (s + 24) * k, y + 2 * k, 5 * k).fill({ color: INK, alpha });
      for (let i = 0; i < 3; i++) { const t = (time * 0.6 + i / 3) % 1; g.circle(x + (s + 46) * k, y + (-t * 70) * k, (4 + i * 2) * k).stroke({ color: 0xffffff, width: 3 * k, alpha: alpha * (1 - t) }); }
    }
  }
}
