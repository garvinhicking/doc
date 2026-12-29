import type { Graphics } from 'pixi.js';
import type { ReadonlyCase } from '../core/clinic';
import { DROP, GARAGES, METER, STRIP_PORT } from '../core/trauma';
import { limb, sparkles } from './clinic-draw';
import type { Moment } from './clinic-scene';
import { drawFind } from './exam-art';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, wonkyBox } from './ink';

/** The little laboratory beside the patient. */
const during = (c: ReadonlyCase, step: number): boolean => c.step === step && !c.solved;
const share = (c: ReadonlyCase, step: number, part = 0): number => (c.solved || c.step > step ? 1 : c.step === step ? c.parts[part] ?? 0 : 0);
const at = (points: readonly Pt[], x: number, y: number, k = 1, tilt = 0): Pt[] => points.map(([a, b]): Pt => [x + (a * Math.cos(tilt) - b * Math.sin(tilt)) * k, y + (a * Math.sin(tilt) + b * Math.cos(tilt)) * k]);
const face = (g: Graphics, x: number, y: number, k: number, glad: boolean): void => {
  for (const s of [-1, 1]) if (glad) inkStroke(g, at([[s * 15 - 7, 0], [s * 15, -7], [s * 15 + 7, 0]], x, y, k), 6 * k, INK, 0.4); else g.circle(x + s * 15 * k, y, 6 * k).fill(INK);
  inkStroke(g, at([[-9, 13], [0, glad ? 22 : 17], [9, 13]], x, y, k), 6 * k, INK, 0.4);
};
const table = (g: Graphics, y: number): void => inkShape(g, [[-1600, y], [1600, y], [1600, y + 900], [-1600, y + 900]], { fill: 0xffc77d, line: 9, shade: true, lit: 0.98 });

/** A small table with test tubes, seen from the bed. */
export function drawLabTable(g: Graphics, x: number, y: number, time: number): void {
  for (const s of [-1, 1]) inkStroke(g, [[x + s * 56, y + 30], [x + s * 60, y + 80], [x + s * 64, y + 130]], 15, INK, 0.8);
  [0xb9f08a, 0xff9ac4, 0x57b8ff].forEach((fill, i) => {
    const q = x - 42 + i * 42;
    inkShape(g, smooth([[q - 15, y - 62], [q + 15, y - 62], [q + 15, y + 10], [q, y + 24], [q - 15, y + 10]], true, 4), { fill: 0xf4ffff, line: 5 });
    inkShape(g, smooth([[q - 11, y - 26 + Math.sin(time * 2 + i) * 3], [q + 11, y - 26 - Math.sin(time * 2 + i) * 3], [q + 11, y + 8], [q, y + 19], [q - 11, y + 8]], true, 4), { fill, line: 0 });
  });
  inkShape(g, wonkyBox(x - 82, y + 10, 164, 36, 10, 2), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.9 });
}

// --- fat taxis --------------------------------------------------------------------------------------------------------

const TAXIS = [{ k: 0.62, fill: 0x8fe06a, dots: 2 }, { k: 0.85, fill: 0xff9ac4, dots: 3 }, { k: 1.12, fill: 0xffd21f, dots: 5 }] as const;
/** A round taxi with a few yellow drops of fat as passengers. */
function taxi(g: Graphics, i: number, x: number, y: number, time: number, glad: boolean): void {
  const { k, fill, dots } = TAXIS[i]!;
  for (const s of [-1, 1]) inkShape(g, ellipse(x + s * 34 * k, y + 52 * k, 17 * k, 17 * k, 18), { fill: 0x4b3b7a, line: 5 });
  inkShape(g, ellipse(x, y, 72 * k, 60 * k, 30), { fill, line: 7, shade: true, lit: 0.9 });
  inkShape(g, wonkyBox(x - 25 * k, y - 80 * k, 50 * k, 22 * k, 6, 1), { fill: 0xffffff, line: 5 });
  for (let n = 0; n < dots; n++) g.circle(x - (dots - 1) * 11 * k + n * 22 * k, y - 28 * k + Math.sin(time * 5 + n) * 3, 11 * k).fill(0xfff3b0).stroke({ color: INK, width: 4 });
  face(g, x, y + 6 * k, k * 1.1, glad);
}
export function drawTaxis(back: Graphics, front: Graphics, c: ReadonlyCase, m: Moment): void {
  table(back, 560);
  if (during(c, 0)) {
    // The centrifuge is a merry-go-round for test tubes.
    const turn = c.parts[0]! * Math.PI * 6;
    back.ellipse(8, 446, 306, 300).fill({ color: INK, alpha: 0.2 });
    inkShape(back, ellipse(0, 430, 296, 290, 60), { fill: 0xdfe6ff, line: 11, shade: 0x9aa6d8, lit: 0.95 });
    inkShape(back, ellipse(0, 430, 244, 238, 54), { fill: 0x5a6bb5, line: 8 });
    for (let i = 0; i < 6; i++) {
      const a = turn + (i / 6) * Math.PI * 2;
      const [x, y] = [Math.cos(a) * 150, 430 + Math.sin(a) * 146];
      inkShape(back, at(smooth([[-72, -22], [52, -22], [74, 0], [52, 22], [-72, 22]], true, 4), x, y, 1, a), { fill: 0xf4ffff, line: 6 });
      inkShape(back, at(smooth([[0, -16], [48, -16], [66, 0], [48, 16], [0, 16]], true, 4), x, y, 1, a), { fill: i % 2 ? 0xffd21f : 0xff9ac4, line: 0 });
    }
    inkShape(back, ellipse(0, 430, 58, 56, 30), { fill: 0xffd21f, line: 8, shade: true, lit: 0.9 });
    return face(back, 0, 424, 1.3, false);
  }
  GARAGES.forEach((p, i) => {
    const k = TAXIS[i]!.k * 1.35;
    const [w, h] = [160 * k * 0.86, 150 * k * 0.86];
    inkShape(back, [[p.x - w / 2 - 12, p.y - h / 2], [p.x, p.y - h / 2 - 52 * k], [p.x + w / 2 + 12, p.y - h / 2]], { fill: 0xff5f7a, line: 7, shade: true, lit: 0.92 });
    inkShape(back, wonkyBox(p.x - w / 2, p.y - h / 2, w, h, 8, 1), { fill: 0x3b2f63, line: 8 });
  });
  if (c.solved) GARAGES.forEach((p, i) => taxi(front, i, p.x, p.y + Math.abs(Math.sin(m.time * 5 + i)) * -10, m.time, true));
  else c.pieces.forEach((p, i) => taxi(front, i, p.x, p.y, m.time, c.parts[i] === 1));
  if (c.solved) sparkles(back, 0, 380, m.time, 240);
}

// --- sinking ----------------------------------------------------------------------------------------------------------

const SCALE = { x: 40, top: 130, bottom: 610 } as const;
const markY = (i: number): number => 250 + i * 92;
export function drawSinking(back: Graphics, front: Graphics, c: ReadonlyCase, m: Moment): void {
  table(back, 640);
  const sunk = share(c, 0);
  const { x, top, bottom } = SCALE;
  const level = top + 40 + (markY(c.variant % 4) - top - 40) * sunk;
  // A long thin tube: clear on top, a crowd of sleepy cells below.
  inkShape(back, wonkyBox(x - 58, top, 116, bottom - top + 40, 46, 1), { fill: 0xfff6c9, line: 0 });
  for (let i = 0; i < 39; i++) {
    const y = level + 20 + (i / 39) * (bottom + 10 - level);
    const q = x + [-28, 6, 32][i % 3]! + Math.sin(m.time + i) * 3;
    inkShape(back, ellipse(q, y, 22, 17, 16), { fill: 0xff7d8e, line: 4 });
    if (i % 3 === 1) for (const s of [-1, 1]) inkStroke(back, [[q + s * 7 - 4, y], [q + s * 7, y + 3], [q + s * 7 + 4, y]], 3, INK, 0.5);
  }
  back.poly(flat(wonkyBox(x - 60, top - 10, 120, bottom - top + 54, 48, 1))).stroke({ color: INK, width: 10 });
  back.rect(x - 38, top + 30, 12, bottom - top - 70).fill({ color: 0xffffff, alpha: 0.6 });
  for (let i = 0; i < 4; i++) {
    const y = markY(i);
    inkStroke(back, [[x + 62, y], [x + 88, y], [x + 112, y]], 9, INK, 1);
    drawFind(back, i, x + 164, y, 0.78, [0xffd21f, 0xdfe6ff, 0xff8ac6, 0x5fd0ff][i]!);
  }
  if (!during(c, 0)) { if (c.solved) sparkles(back, x, 380, m.time, 200); return; }
  const [cx, cy] = [-190, 430];
  inkShape(front, ellipse(cx, cy, 132, 130, 44), { fill: 0xffffff, line: 11, shade: 0xc9d3f7, lit: 0.95 });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; inkStroke(front, [[cx + Math.cos(a) * 108, cy + Math.sin(a) * 106], [cx + Math.cos(a) * 98, cy + Math.sin(a) * 96], [cx + Math.cos(a) * 88, cy + Math.sin(a) * 86]], i % 3 ? 6 : 11, INK, 1); }
  const a = sunk * Math.PI * 4 - Math.PI / 2;
  inkStroke(front, [[cx, cy], [cx + Math.cos(a) * 44, cy + Math.sin(a) * 44], [cx + Math.cos(a) * 84, cy + Math.sin(a) * 84]], 16, 0xff3d8b, 0.5);
  front.circle(cx, cy, 13).fill(INK);
}

// --- sugar ------------------------------------------------------------------------------------------------------------

export function drawSugar(back: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  table(back, 600);
  const wob = Math.sin(m.time * 20) * m.jelly * 8;
  limb(back, [[-1500, 270], [-420, 290], [-260, 300 + wob], [DROP.x - 10, DROP.y]], 104, skin);
  inkShape(back, smooth([[-84, 268], [-52, 276], [-40, 300], [-52, 326], [-84, 332]], true, 5), { fill: mix(skin, 0xffffff, 0.55), line: 5 });
  // Jam, and it is everywhere.
  [-230, -110].forEach((x, i) => {
    const s = 1 - share(c, 0, i);
    if (s > 0.03) for (let n = 0; n < 4; n++) inkShape(back, ellipse(x + Math.cos(n * 1.9 + i) * 34, 300 + Math.sin(n * 2.3) * 28, 25 * s, 18 * s, 14), { fill: n % 2 ? 0x8a3dff : 0xb06bff, line: 4 });
    if (during(c, 0) && s < 1) for (let n = 0; n < 5; n++) back.circle(x + Math.cos(n * 1.4) * 52, 300 + Math.sin(n * 1.4) * 42, 13 * (1 - s) + 4).fill({ color: 0xffffff, alpha: 0.85 }).stroke({ color: INK, width: 3 });
  });
  // The meter with a mouth on top
  const { x, y } = METER;
  const waited = share(c, 3);
  inkShape(front, wonkyBox(x - 124, y - 150, 248, 290, 48, 4), { fill: 0x19d3b0, line: 10, shade: true, lit: 0.94 });
  inkShape(front, wonkyBox(x - 90, y - 100, 180, 104, 16, 2), { fill: c.step >= 3 || c.solved ? 0xd6ffcf : 0x9fb8a0, line: 7 });
  if (c.solved) face(front, x, y - 56, 1.7, true);
  else if (during(c, 3)) for (let i = 0; i < 5; i++) front.circle(x - 60 + i * 30, y - 48, 10).fill(waited > i / 5 ? INK : 0xa8d8a0);
  else face(front, x, y - 56, 1.4, false);
  inkShape(front, ellipse(x, y + 74, 50, 46, 30), { fill: during(c, 3) ? 0xff8a1f : 0xffffff, line: 8, shade: true, lit: 0.88 });
  if (during(c, 3) && waited > 0) front.moveTo(x, y + 12).arc(x, y + 74, 62, -Math.PI / 2, -Math.PI / 2 + waited * Math.PI * 2).stroke({ color: 0xffd21f, width: 13 });
  if (c.step >= 1 || c.solved) {
    const p = during(c, 1) ? c.pieces[0]! : STRIP_PORT;
    inkShape(front, wonkyBox(p.x - 24, p.y - 44, 48, 96, 8, 1), { fill: 0xffffff, line: 6, shade: 0xc9d3f7, lit: 0.9 });
    inkShape(front, wonkyBox(p.x - 15, p.y - 34, 30, 30, 6, 1), { fill: c.step > 2 || c.solved ? 0xff9ac4 : 0xfff3b0, line: 4 });
  }
  // A drop is a crowd of cells, holding on to each other
  if (during(c, 2)) {
    const p = c.pieces[0]!;
    [[0, -26], [-19, -2], [19, -2], [0, 20]].forEach(([a, b], i) => inkShape(front, ellipse(p.x + a!, p.y + b! + Math.sin(m.time * 5 + i) * 2, 21, 19, 18), { fill: 0xff7d8e, line: 5, shade: true, lit: 0.88 }));
    face(front, p.x, p.y + 14, 0.6, false);
  }
  if (c.solved) sparkles(back, 60, 420, m.time, 220);
}

// --- strips -----------------------------------------------------------------------------------------------------------

/** Colours with a sign of their own, so that they can be told apart in any light. */
const SQUARES = [0xffd21f, 0x3fbf5a, 0x8a5ae0, 0xff8a1f] as const;
const PATTERNS: readonly (readonly number[])[] = [[0, 1, 2], [2, 0, 1], [1, 3, 0], [3, 2, 3]];
export function drawPattern(g: Graphics, which: number, x: number, y: number, k: number, wet = 1): void {
  inkShape(g, wonkyBox(x - 23 * k, y - 60 * k, 46 * k, 120 * k, 7 * k, 1), { fill: 0xffffff, line: 5 * k });
  PATTERNS[which % 4]!.forEach((color, i) => {
    const q = y - 38 * k + i * 38 * k;
    inkShape(g, wonkyBox(x - 15 * k, q - 15 * k, 30 * k, 30 * k, 4 * k, 0.5), { fill: mix(0xf3efe0, SQUARES[color]!, wet), line: 3.5 * k });
    if (wet < 0.6) return;
    if (color === 0) g.circle(x, q, 5 * k).fill(INK);
    if (color === 1) g.rect(x - 9 * k, q - 2 * k, 18 * k, 4 * k).fill(INK);
    if (color === 2) g.rect(x - 9 * k, q - 2 * k, 18 * k, 4 * k).rect(x - 2 * k, q - 9 * k, 4 * k, 18 * k).fill(INK);
    if (color === 3) g.circle(x, q, 8 * k).stroke({ color: INK, width: 3 * k });
  });
}
/** An egg timer that runs on one's own patience. */
export function drawTimer(g: Graphics, x: number, y: number, done: number, k: number): void {
  const d = (points: readonly Pt[]): Pt[] => at(points, x, y, k);
  for (const s of [-1, 1]) inkShape(g, d(wonkyBox(-76, s * 128 - 16, 152, 32, 10, 1)), { fill: 0xb87333, line: 7 });
  inkShape(g, d(smooth([[-58, -110], [58, -110], [10, 0], [58, 110], [-58, 110], [-10, 0]], true, 5)), { fill: 0xeaffff, line: 8 });
  const top = -90 + done * 70;
  g.poly(flat(d([[-46 * (1 - done) - 4, top], [46 * (1 - done) + 4, top], [5, -6], [-5, -6]]))).fill(0xffd21f);
  g.poly(flat(d([[-48, 106], [48, 106], [14, 104 - done * 70], [-14, 104 - done * 70]]))).fill(0xffd21f);
  if (done > 0) g.poly(flat(d([[-3, -6], [3, -6], [3, 104], [-3, 104]]))).fill(0xffd21f);
}
export function drawStrips(back: Graphics, front: Graphics, c: ReadonlyCase, m: Moment): void {
  table(back, 560);
  const dip = share(c, 0);
  if (during(c, 0)) drawPattern(back, c.variant, 0, 230 + dip * 220, 1.7, dip * 0.2);
  if (during(c, 0) || during(c, 1)) {
    const x = during(c, 1) ? -170 : 0;
    inkShape(front, smooth([[x - 130, 470], [x + 130, 470], [x + 104, 690], [x + 60, 716], [x - 60, 716], [x - 104, 690]], true, 5), { fill: 0xffffff, line: 10, shade: 0xc9d3f7, lit: 0.94 });
    inkShape(front, ellipse(x, 474, 130, 32, 34), { fill: 0xfff08a, line: 8 });
    if (during(c, 0) && dip > 0) drawPattern(front, c.variant, 0, 330 + dip * 20, 1.2, dip * 0.2);
    face(front, x, 590, 2, false);
  }
  if (during(c, 1)) {
    const done = c.parts[0]!;
    drawPattern(front, c.variant, -170, 270, 2.2, done);
    drawTimer(front, 170, 480, done, 1);
  }
  if (c.step >= 2 || c.solved) drawPattern(back, c.variant, 0, 350 + (c.solved ? Math.sin(m.time * 6) * 8 : 0), 3.6);
  if (c.solved) sparkles(back, 0, 380, m.time, 220);
}
