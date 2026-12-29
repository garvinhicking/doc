import type { Graphics } from 'pixi.js';
import { BEAT, type ReadonlyCase } from '../core/clinic';
import { TUBE } from '../core/ent';
import { CORNERS, FIREFLIES, STAR } from '../core/optics';
import { DROPS, TIMER } from '../core/skin';
import { LUNGS } from '../core/trauma';
import { at, limb, sparkles } from './clinic-draw';
import type { Moment } from './clinic-scene';
import { drawFind } from './exam-art';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';
import { drawTimer } from './lab-art';
import { drawSign } from './optics-draw';

/** Examinations of several professions: looked at, listened to, tasted and coloured in. */
const during = (c: ReadonlyCase, step: number): boolean => c.step === step && !c.solved;
const past = (c: ReadonlyCase, step: number): boolean => c.step > step || c.solved;
const share = (c: ReadonlyCase, step: number, part = 0): number => (past(c, step) ? 1 : c.step === step ? c.parts[part] ?? 0 : 0);
const total = (c: ReadonlyCase, step: number): number => (past(c, step) ? 1 : c.step < step ? 0 : c.parts.reduce((a, b) => a + b, 0) / Math.max(1, c.parts.length));
function face(g: Graphics, x: number, y: number, k: number, glad = false): void {
  for (const s of [-1, 1]) if (glad) inkStroke(g, at([[s * 17 - 8, 0], [s * 17, -8], [s * 17 + 8, 0]], x, y, k), 6 * k, INK, 0.4); else g.circle(x + s * 17 * k, y, 6.5 * k).fill(INK);
  inkStroke(g, at([[-10, 15], [0, glad ? 25 : 20], [10, 15]], x, y, k), 6 * k, INK, 0.4);
}
/** A dark screen beside the patient. */
function screen(g: Graphics, x: number, y: number, w: number, h: number, fill = 0x0f1626): void {
  inkShape(g, wonkyBox(x - w / 2 - 20, y - h / 2 - 20, w + 40, h + 40, 24, 3), { fill: 0x3b2f63, line: 9, shade: true, lit: 0.95 });
  inkShape(g, wonkyBox(x - w / 2, y - h / 2, w, h, 14, 1), { fill, line: 5 });
}

// --- lungs ------------------------------------------------------------------------------------------------------------

export const NOISES = ['Tsch-tsch, tuuut!', 'Pfiiiiiiff!', 'Quietsch, quak!', 'Huuu-huuu!'] as const;
/** Steam engine, kettle, rubber duck and ghost: what may be in there. */
export function drawNoise(g: Graphics, i: number, x: number, y: number, k: number): void {
  const d = (points: readonly Pt[]): Pt[] => at(points, x, y, k);
  if (i === 2) return drawFind(g, 0, x, y, k * 0.95, 0xffd21f);
  if (i === 3) return drawSign(g, 3, x, y, k * 0.95, 0);
  if (i === 0) {
    inkShape(g, d(wonkyBox(-44, -14, 62, 36, 8, 1)), { fill: 0xff3d4e, line: 6 * k, shade: true, lit: 0.88 });
    inkShape(g, d(wonkyBox(10, -40, 38, 62, 6, 1)), { fill: 0x3a7bff, line: 6 * k });
    inkShape(g, d([[-38, -14], [-34, -36], [-42, -44], [-14, -44], [-22, -36], [-20, -14]]), { fill: 0x4b3b7a, line: 5 * k });
    inkShape(g, d(wonkyBox(19, -31, 20, 18, 3, 1)), { fill: 0xeaffff, line: 4 * k });
    for (const w of [-28, 0, 30]) inkShape(g, d(ellipse(w, 28, 14, 14, 16)), { fill: 0xffd21f, line: 5 * k });
    return;
  }
  inkShape(g, d([[34, -4], [58, -24], [52, -32], [28, -20]]), { fill: 0x19d3b0, line: 5 * k });
  inkShape(g, d(smooth([[-40, 38], [-46, 0], [-20, -28], [20, -28], [42, 0], [38, 38]], true, 5)), { fill: 0x19d3b0, line: 6 * k, shade: true, lit: 0.88 });
  inkStroke(g, d([[-30, -26], [0, -58], [30, -26]]), 9 * k, INK, 0.7);
  g.circle(x, y - 32 * k, 7 * k).fill(0xffd21f).stroke({ color: INK, width: 4 * k });
}
export function drawLungs(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number, shirt: number): void {
  const breath = 1 + Math.sin(m.time * 2.2) * 0.035;
  inkShape(g, smooth([[-190, -80], [190, -80], [330, 60], [350, 420], [320, 1050], [-320, 1050], [-350, 420], [-330, 60]], true, 7), { fill: shirt, line: 10, shade: true, lit: 0.95 });
  inkShape(g, smooth([[-130, 60], [0, 130], [130, 60], [270, 240], [262, 660], [-262, 660], [-270, 240]], true, 7), { fill: skin, line: 9, shade: true, lit: 0.95 });
  const jelly = Math.sin(m.time * 34) * m.jelly * 9;
  inkStroke(g, [[0, 170], [0, 250], [0, 300]], 34, INK, 1);
  inkStroke(g, [[0, 170], [0, 250], [0, 300]], 20, 0xffc2cf, 1);
  for (const s of [-1, 1]) {
    const lobe = smooth(([[28, 250], [90, 214], [186, 300], [216, 460], [190, 596], [110, 604], [52, 540], [34, 400]] as const).map(([a, b]): Pt => [s * (a * breath) + jelly, 420 + (b - 420) * breath]), true, 6);
    inkShape(g, lobe, { fill: 0xff9fb4, line: 9, shade: true, lit: 0.92 });
    face(g, s * 126 + jelly, 430, 1.7, c.solved || during(c, 1));
  }
  if (during(c, 0)) LUNGS.forEach((p, i) => { if (c.parts[i] === 1) { g.circle(p.x, p.y, 26).fill(0x3fdc5a).stroke({ color: INK, width: 6 }); inkStroke(g, [[p.x - 11, p.y], [p.x - 2, p.y + 10], [p.x + 13, p.y - 11]], 8, 0xffffff, 0.7); } });
  // What can be heard is seen as well.
  const listening = during(c, 0) && m.state.tool.working;
  if (during(c, 0) || c.solved) {
    const [x, y] = [250, 180];
    inkShape(front, smooth([[x - 100, y], [x - 70, y - 78], [x, y - 92], [x + 74, y - 76], [x + 100, y], [x + 70, y + 74], [x, y + 86], [x - 70, y + 76]], true, 6), { fill: 0xffffff, line: 8, shade: 0xc9d3f7, lit: 0.95 });
    if (listening || c.solved) drawNoise(front, c.variant, x + Math.sin(m.time * 16) * 4, y, 1.35); else for (let i = 0; i < 3; i++) front.circle(x - 34 + i * 34, y, 9).fill(0xb9c5f5);
  }
  if (during(c, 1)) for (const [i, x] of [-135, 135].entries()) for (let n = 0; n < 2; n++) if (c.parts[i]! > n / 2) for (const s of [-1, 1]) inkStroke(front, [[x + s * (96 + n * 26), 380], [x + s * (110 + n * 28), 430], [x + s * (96 + n * 26), 480]], 11, 0xffd21f, 0.4);
  if (c.solved) sparkles(g, 0, 420, m.time, 230);
}

// --- candles ----------------------------------------------------------------------------------------------------------

/** Peg on the nose, cake below the mouth. */
export function drawCandles(front: Graphics, c: ReadonlyCase, m: Moment): void {
  const { time } = m;
  const full = during(c, 1) ? Math.min(1.25, c.value) : 0;
  if (full > 0.05) for (const s of [-1, 1]) inkShape(front, ellipse(s * 128, 492, 34 + full * 42, 30 + full * 36, 26), { fill: 0xff9fb4, line: 7, shade: true, lit: 0.9 });
  const peg = c.solved ? null : during(c, 0) ? c.pieces[0]! : { x: 0, y: 420 };
  // The cake with its three candles
  const out = c.solved ? 3 : during(c, 1) ? c.parts.filter((p) => p === 1).length : 0;
  inkShape(front, ellipse(0, 800, 300, 34, 40), { fill: 0xffffff, line: 8 });
  inkShape(front, wonkyBox(-236, 690, 472, 112, 26, 3), { fill: 0xffc27a, line: 9, shade: true, lit: 0.93 });
  inkShape(front, smooth([[-240, 690], [240, 686], [244, 722], [196, 752], [150, 722], [96, 756], [40, 724], [-20, 760], [-76, 722], [-130, 752], [-186, 722], [-242, 736]], true, 4), { fill: 0xff8ac6, line: 7, shade: true, lit: 0.93 });
  [-150, 0, 150].forEach((x, i) => {
    inkShape(front, wonkyBox(x - 13, 622, 26, 72, 6, 1), { fill: [0x57b8ff, 0x8fe06a, 0xffd21f][i]!, line: 6 });
    if (i < out) { const t = (time * 0.6 + i / 3) % 1; inkStroke(front, [[x, 612 - t * 40], [x + 12, 590 - t * 50], [x - 6, 566 - t * 60]], 11 * (1 - t), 0xffffff, 0.4); return; }
    const lean = Math.sin(time * 4 + i) * 5 + full * 6;
    inkShape(front, smooth([[x - 14, 604], [x - 8 + lean * 0.5, 580], [x + lean, 552], [x + 10 + lean * 0.5, 580], [x + 14, 604], [x, 618]], true, 5), { fill: 0xff9a1f, line: 5, shade: true, lit: 0.84 });
    front.ellipse(x + lean * 0.2, 602, 6, 10).fill(0xfff3b0);
  });
  if (peg) {
    const big = during(c, 0) ? 1.45 : 1.1;
    for (const s of [-1, 1]) inkShape(front, at([[s * 4, -62], [s * 26, -56], [s * 30, 20], [s * 20, 58], [s * 6, 50], [s * 12, 6]], peg.x, peg.y, big), { fill: 0x3a7bff, line: 7, shade: true, lit: 0.88 });
    inkStroke(front, at([[-30, -8], [0, -14], [30, -8]], peg.x, peg.y, big), 11, 0xffffff, 1);
  }
  if (c.solved) sparkles(front, 0, 420, time, 300);
}

// --- foot print -------------------------------------------------------------------------------------------------------

/** Four feet that are all fine: with an arch, flat, with a high arch, and one of somebody who swims a lot. */
export function drawPrint(g: Graphics, kind: number, x: number, y: number, k: number, color: number): void {
  const d = (points: readonly Pt[]): Pt[] => at(points, x, y, k);
  const fill = (points: readonly Pt[]): void => { g.poly(flat(d(smooth(points, true, 5)))).fill(color); };
  if (kind === 1) fill([[-34, -30], [0, -44], [36, -26], [34, 30], [26, 88], [0, 104], [-24, 90], [-32, 30]]);
  else if (kind === 2) { fill([[-34, -30], [0, -44], [36, -26], [30, 12], [-26, 14]]); fill([[-24, 62], [0, 48], [24, 62], [24, 92], [0, 106], [-24, 92]]); }
  else fill([[-34, -30], [0, -44], [36, -26], [32, 26], [26, 88], [0, 104], [-22, 90], [-16, 56], [8, 30], [-26, 12]]);
  const toes = [[-36, -62, 14], [-13, -76, 11], [8, -78, 10], [26, -70, 9], [41, -56, 8]] as const;
  if (kind === 3) {
    // A real flipper: a broad fan with three points
    g.poly(flat(d([[-30, 4], [-62, -70], [-30, -58], [-4, -94], [24, -58], [62, -68], [34, 4]]))).fill(color);
    return;
  }
  for (const [a, b, r] of toes) g.ellipse(x + a * k, y + b * k, r * k, r * 1.2 * k).fill(color);
}
export const PRINT_COLORS = [0xff3d8b, 0x3a7bff, 0x19b89a, 0xff8a1f] as const;
export function drawFootprint(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const color = PRINT_COLORS[c.variant % 4]!;
  inkShape(g, [[-1600, 560], [1600, 560], [1600, 1500], [-1600, 1500]], { fill: 0xffc77d, line: 9, shade: true, lit: 0.98 });
  const down = share(c, 1);
  if (past(c, 1)) {
    inkShape(g, wonkyBox(-190, 90, 380, 530, 16, 4), { fill: 0xffffff, line: 9, shade: 0xc9d3f7, lit: 0.97 });
    return void (drawPrint(g, c.variant, 0, 340 + (c.solved ? Math.sin(m.time * 6) * 6 : 0), 2.35, color), c.solved && sparkles(g, 0, 380, m.time, 230));
  }
  inkShape(g, wonkyBox(-190, 560, 380, 250, 16, 4), { fill: 0xffffff, line: 9, shade: 0xc9d3f7, lit: 0.97 });
  // The sole, looking at us and rather ticklish
  const y = down * 150 + Math.sin(m.time * 24) * m.jelly * 6;
  limb(g, [[0, -300], [0, 160 + y]], 190, skin);
  inkShape(g, at(smooth([[-140, 150], [0, 110], [146, 160], [136, 400], [104, 600], [0, 660], [-96, 604], [-120, 400]], true, 7), 0, y), { fill: skin, line: 9, shade: true, lit: 0.94 });
  for (const [a, b, r] of [[-128, 128, 46], [-52, 86, 36], [16, 74, 34], [78, 88, 31], [130, 126, 28]] as const) inkShape(g, ellipse(a, b + y, r, r * 1.12, 22), { fill: skin, line: 7, shade: true, lit: 0.92 });
  ([[-40, 270], [30, 400], [-10, 540]] as const).forEach(([a, b], i) => { const s = share(c, 0, i); if (s > 0) for (let n = 0; n < 6; n++) g.ellipse(a + Math.cos(n * 1.05) * 52, b + y + Math.sin(n * 1.05) * 44, 58 * s, 44 * s).fill({ color, alpha: 0.92 }); });
  face(g, 0, 380 + y, 2.1, during(c, 0) && c.parts.some((p) => p > 0));
}

// --- fever ------------------------------------------------------------------------------------------------------------

export const HEATS = ['Ziemlich heiß', 'Heiß wie ein Vulkan', 'Kühl wie ein Schneemann', 'Schön warm'] as const;
/** Chili, volcano, snowman and sun, in the order of the tiles. */
export function drawHeat(g: Graphics, tile: number, x: number, y: number, k: number): void {
  const i = (tile + 2) % 4;
  const d = (points: readonly Pt[]): Pt[] => at(points, x, y, k);
  if (i === 0) {
    inkShape(g, d(ellipse(0, 22, 32, 29, 24)), { fill: 0xffffff, line: 6 * k, shade: 0xc9d3f7, lit: 0.88 });
    inkShape(g, d(ellipse(0, -18, 23, 22, 22)), { fill: 0xffffff, line: 6 * k });
    inkShape(g, d(wonkyBox(-19, -58, 38, 24, 4, 1)), { fill: INK, line: 4 * k });
    inkShape(g, d([[0, -18], [30, -12], [0, -9]]), { fill: 0xff8a1f, line: 4 * k });
    for (const s of [-1, 1]) g.circle(x + s * 9 * k, y - 25 * k, 3.5 * k).fill(INK);
  } else if (i === 1) {
    inkShape(g, d(starPoly(0, 0, 12, 54, 38, 0.1)), { fill: 0xff9a1f, line: 6 * k });
    inkShape(g, d(ellipse(0, 0, 33, 33, 26)), { fill: 0xffd21f, line: 5 * k });
    face(g, x, y - 5 * k, 0.75 * k, true);
  } else if (i === 2) {
    inkShape(g, d(smooth([[-18, -34], [16, -38], [34, -8], [22, 24], [-8, 46], [-46, 48], [-14, 24], [-14, -4]], true, 5)), { fill: 0xff3d4e, line: 6 * k, shade: true, lit: 0.86 });
    inkStroke(g, d([[0, -36], [6, -50], [20, -56]]), 11 * k, 0x3fbf5a, 0.7);
    face(g, x + 6 * k, y - 10 * k, 0.55 * k);
  } else {
    inkShape(g, d([[-54, 46], [-20, -18], [20, -18], [54, 46]]), { fill: 0x8a5a4a, line: 6 * k, shade: true, lit: 0.88 });
    inkShape(g, d(smooth([[-20, -20], [-26, -46], [-8, -36], [0, -60], [10, -36], [28, -44], [20, -20], [12, 6], [2, -8], [-10, 12]], true, 4)), { fill: 0xff8a1f, line: 5 * k });
    face(g, x, y + 20 * k, 0.65 * k);
  }
}
export function drawFever(front: Graphics, c: ReadonlyCase, m: Moment): void {
  const warm = 1 - share(c, 2);
  for (const s of [-1, 1]) front.ellipse(s * 168, 452, 60, 44).fill({ color: 0xff3d4e, alpha: 0.32 * warm });
  if (during(c, 2)) for (let i = 0; i < 6; i++) if (c.parts[0]! > i / 6) front.poly(flat(starPoly(-150 + i * 60, 170 + (i % 2) * 44, 6, 26, 8))).fill(0xeaffff).stroke({ color: 0x57b8ff, width: 3 });
  const [x, y] = [-235, 170];
  screen(front, x, y, 160, 150, past(c, 0) ? 0xd6ffcf : 0x9fb8a0);
  if (past(c, 0)) drawHeat(front, c.variant, x, y + 4, 1.05);
  else for (let i = 0; i < 4; i++) front.circle(x - 48 + i * 32, y, 10).fill(share(c, 0) > i / 4 ? INK : 0x86a088);
  if (c.solved) sparkles(front, 0, 420, m.time, 300);
}

// --- beeps ------------------------------------------------------------------------------------------------------------

export function drawBeeps(front: Graphics, c: ReadonlyCase, m: Moment): void {
  const p = during(c, 0) ? c.pieces[0]! : { x: 0, y: 300 };
  const k = during(c, 0) ? 0.42 + 0.58 * Math.max(0, 1 - Math.hypot(p.x, p.y - 300) / 420) : 1;
  const d = (points: readonly Pt[]): Pt[] => at(points, p.x, p.y, k);
  const arc = Array.from({ length: 21 }, (_, i): Pt => { const a = Math.PI + (i / 20) * Math.PI; return [Math.cos(a) * 264, 40 + Math.sin(a) * 262]; });
  inkStroke(front, d(arc), 40 * k, INK, 1);
  inkStroke(front, d(arc), 23 * k, 0xffd21f, 1);
  for (const s of [-1, 1]) inkShape(front, d(ellipse(s * 268, 120, 58, 80, 28)), { fill: 0x3a7bff, line: 9 * k, shade: true, lit: 0.86 });
  if (during(c, 0)) return;
  const since = m.state.time - m.state.beat.at;
  const push = Math.max(0, 1 - since * 5) * 16;
  // A tone with a face wanders into the ears, big and small in turn.
  if (!c.solved) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const t = ((m.state.time / BEAT.ideal) % 1 + i) / 2; const [x, y] = [s * (350 - t * 66), 300 + t * 100]; front.ellipse(x, y, 16, 12).fill({ color: INK, alpha: 0.4 + t * 0.6 }); inkStroke(front, [[x + 12, y], [x + 14, y - 30], [x + 26, y - 42]], 7, INK, 0.7); }
  inkShape(front, ellipse(0, 726, 122, 58, 36), { fill: 0x4b3b7a, line: 9 });
  inkShape(front, ellipse(0, 696 + push, 88, 48, 32), { fill: since < 0.3 && m.state.beat.good ? 0x3fdc5a : 0xff3d4e, line: 8, shade: true, lit: 0.88 });
  if (c.solved) sparkles(front, 0, 420, m.time, 300);
}

// --- eardrum ----------------------------------------------------------------------------------------------------------

/** A mountain on a screen: the drum swings best at the very top. */
export function drawTympano(g: Graphics, c: ReadonlyCase, m: Moment): void {
  const tuning = c.step > 0 && !c.solved;
  const off = tuning ? Math.abs(c.value - c.target) : 0;
  const swing = c.step > 0 || c.solved ? Math.max(0, 1 - off * 3) : 0;
  const r = 190 + Math.sin(m.time * 9) * swing * 22;
  inkShape(g, ellipse(0, 340, r, 178 - Math.sin(m.time * 9) * swing * 16, 48), { fill: 0xf3d9e6, line: 11, shade: 0xcfa6c0, lit: 0.93 });
  for (let i = 0; i < 2; i++) g.ellipse(0, 340, r * (0.76 - i * 0.26), 178 * (0.76 - i * 0.26)).stroke({ color: 0xe0b6cc, width: 6 });
  face(g, 0, 330, 2.2, c.solved || swing > 0.8);
  if (during(c, 0)) { const p = c.pieces[0]!; plug(g, p.x, p.y, 1); return; }
  if (c.solved) plug(g, 0, 690, 1);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const t = (m.time * 1.2 + i / 3) % 1; inkStroke(g, [[s * (320 - t * 90), 280], [s * (304 - t * 90), 340], [s * (320 - t * 90), 400]], 10 * (1 - t * 0.6), 0xffffff, 0.3); }
  if (!tuning) return void (c.solved && sparkles(g, 0, 340, m.time, 260));
  screen(g, 0, 612, 540, 150);
  const hill = (v: number): number => 676 - Math.exp(-(((v - c.target) / 0.17) ** 2)) * 118;
  const line = Array.from({ length: 41 }, (_, i): Pt => [-240 + i * 12, hill(i / 40)]);
  g.poly(flat([...line, [240, 684], [-240, 684]])).fill(0x2a5a4a);
  inkStroke(g, line, 9, 0x6dffb0, 1);
  g.circle(-240 + c.value * 480, hill(c.value) - 15, 17).fill(off < 0.07 ? 0x3fdc5a : 0xffd21f).stroke({ color: INK, width: 5 });
}
function plug(g: Graphics, x: number, y: number, k: number): void {
  inkStroke(g, at([[0, 40], [30, 90], [10, 150]], x, y, k), 16 * k, INK, 0.8);
  inkShape(g, at(smooth([[-50, 44], [-40, -10], [0, -54], [40, -10], [50, 44]], true, 5), x, y, k), { fill: 0x19d3b0, line: 8 * k, shade: true, lit: 0.88 });
  face(g, x, y + 4 * k, 1.1 * k);
}

// --- taste ------------------------------------------------------------------------------------------------------------

export const TASTE_WORDS = ['Uiii! Da zieht sich alles zusammen.', 'Mmmh! Davon gern noch mehr.', 'Wie ein Schluck aus dem Meer!', 'Bäh! Der Mund macht zu.'] as const;
const TASTE_COLORS = [0xe8f04a, 0xff8ac6, 0xeaffff, 0x6a8a3a] as const;
export function drawTaste(g: Graphics, i: number, x: number, y: number): void {
  if (i === 0) { inkShape(g, at(smooth([[-52, 0], [-30, -30], [0, -36], [30, -30], [52, 0], [30, 30], [0, 36], [-30, 30]], true, 5), x, y), { fill: 0xffe03a, line: 6, shade: true, lit: 0.88 }); return face(g, x, y - 6, 0.8); }
  if (i === 1) { inkStroke(g, [[x, y + 10], [x + 2, y + 34], [x, y + 56]], 12, 0xffffff, 1); inkShape(g, ellipse(x, y - 14, 36, 36, 28), { fill: 0xff5fae, line: 6, shade: true, lit: 0.88 }); g.moveTo(x, y - 14).arc(x + 4, y - 14, 10, Math.PI, Math.PI * 2.4).arc(x, y - 14, 20, 0.4, Math.PI * 1.6).stroke({ color: 0xffffff, width: 7 }); return; }
  if (i === 2) {
    const loop: Pt[] = [[-10, 34], [-46, 0], [-30, -34], [0, -10], [30, -34], [46, 0], [10, 34]];
    inkStroke(g, at(smooth(loop, false, 6), x, y), 25, INK, 1); inkStroke(g, at(smooth(loop, false, 6), x, y), 14, 0xc9792a, 1);
    for (const [a, b] of [[-40, -8], [-18, -24], [18, -24], [40, -6], [-24, 20], [24, 20]] as const) g.circle(x + a, y + b, 4).fill(0xffffff);
    return;
  }
  // A Brussels sprout that knows what everybody thinks of it
  inkShape(g, ellipse(x, y, 43, 42, 26), { fill: 0x7fbf4a, line: 6, shade: true, lit: 0.88 });
  for (const s of [-1, 1]) inkStroke(g, [[x + s * 6, y - 38], [x + s * 30, y - 14], [x + s * 32, y + 22]], 6, 0x4f8a2a, 0.3);
  face(g, x, y - 2, 0.8);
}
export function drawTongue(front: Graphics, c: ReadonlyCase, m: Moment): void {
  const { time } = m;
  if (during(c, 0)) {
    const kind = c.answers[c.parts.findIndex((p) => p < 1)] ?? 0;
    const wag = Math.sin(time * (kind === 1 ? 7 : 2.5)) * (kind === 1 ? 16 : 5);
    const curl = kind === 0 || kind === 3 ? 0.72 : 1;
    inkShape(front, smooth([[-58, 520], [58, 520], [66 * curl + wag, 600], [44 * curl + wag, 660 * (0.94 + curl * 0.06)], [wag, 676 * (0.94 + curl * 0.06)], [-44 * curl + wag, 660 * (0.94 + curl * 0.06)], [-66 * curl + wag, 600]], true, 6), { fill: 0xff6f8f, line: 8, shade: true, lit: 0.9 });
    inkStroke(front, [[0, 534], [wag * 0.5, 580], [wag, 630]], 8, 0xc94468, 0.3);
    inkShape(front, ellipse(wag, 622, 27, 23, 22), { fill: TASTE_COLORS[kind]!, line: 6, shade: true, lit: 0.8 });
    // Sour and bitter shake, sweet is in love.
    if (kind === 1) for (let i = 0; i < 3; i++) { const t = (time * 0.6 + i / 3) % 1; const [x, y] = [-230 + i * 230, 260 - t * 120]; const s = 0.3 * (1 - t * 0.4); inkShape(front, at(smooth([[0, 86], [-92, 0], [-74, -70], [-22, -72], [0, -34], [22, -72], [74, -70], [92, 0]], true, 5), x, y, s), { fill: 0xff3d6e, line: 5 }); }
    else if (kind !== 2) for (const s of [-1, 1]) for (let i = 0; i < 2; i++) inkStroke(front, [[s * (300 + i * 26), 300], [s * (318 + i * 26), 340], [s * (300 + i * 26), 380], [s * (318 + i * 26), 420]], 10, 0xffffff, 0.4);
    else for (let i = 0; i < 4; i++) { const t = (time * 0.7 + i / 4) % 1; inkShape(front, at(smooth([[0, -20], [12, 4], [0, 15], [-12, 4]], true, 4), (i % 2 ? 1 : -1) * (270 + i * 10), 250 + t * 220, 1), { fill: 0x7fdcff, line: 4 }); }
  }
  if (c.solved) sparkles(front, 0, 420, time, 300);
}

// --- swab -------------------------------------------------------------------------------------------------------------

function stick(g: Graphics, x: number, y: number, full: boolean): void {
  inkStroke(g, [[x, y - 40], [x + 2, y + 30], [x, y + 110]], 17, INK, 1);
  inkStroke(g, [[x, y - 36], [x + 2, y + 30], [x, y + 106]], 8, 0xffffff, 1);
  inkShape(g, ellipse(x, y - 56, 24, 34, 22), { fill: full ? 0xd9f0a0 : 0xffffff, line: 7, shade: true, lit: 0.88 });
}
export function drawSwabbing(g: Graphics, c: ReadonlyCase, m: Moment): void {
  const { time } = m;
  ([[-200, 430], [200, 430]] as const).forEach(([x, y], i) => {
    const s = share(c, 1, i);
    inkShape(g, at(smooth([[-58, -66], [10, -88], [66, -52], [74, 30], [38, 84], [-38, 82], [-72, 20]], true, 7), x, y), { fill: 0xff8fa6, line: 9, shade: true, lit: 0.88 });
    face(g, x, y - 4, 1.6, s > 0);
    if (s < 1) for (let n = 0; n < 5; n++) { const [a, b] = [x + Math.cos(n * 1.3 + time * 0.5) * 48, y + Math.sin(n * 1.3 + time * 0.5) * 60]; inkShape(g, starPoly(a, b, 7, 15 * (1 - s) + 3, 10 * (1 - s) + 2, time + n), { fill: 0xa5e04a, line: 3 }); }
  });
  if (!past(c, 1)) return;
  const shake = during(c, 3) || c.solved ? Math.sin(time * 30) * m.jelly * 14 : 0;
  const { x, y } = TUBE;
  const inside = past(c, 2);
  if (inside) stick(g, x + shake, y - 40, true);
  g.poly(flat(at(smooth([[-46, -110], [46, -110], [46, 90], [0, 130], [-46, 90]], true, 4), x + shake, y))).fill({ color: 0xeaffff, alpha: 0.55 }).stroke({ color: INK, width: 9 });
  g.poly(flat(at(smooth([[-40, 10], [40, 4], [40, 86], [0, 121], [-40, 86]], true, 4), x + shake, y))).fill({ color: 0x57b8ff, alpha: 0.6 });
  if (inside) for (let i = 0; i < 5; i++) { const t = (time * 0.8 + i / 5) % 1; g.circle(x + shake - 24 + i * 12, y + 96 - t * 80, 6).fill({ color: 0xffffff, alpha: 0.9 }); }
  inkShape(g, wonkyBox(x + shake - 34, y + 34, 68, 40, 6, 1), { fill: 0xffffff, line: 5 });
  face(g, x + shake, y + 46, 0.6, c.solved);
  if (during(c, 2)) stick(g, c.pieces[0]!.x, c.pieces[0]!.y - 20, true);
}

// --- seeing in depth, and at the rim ----------------------------------------------------------------------------------

export function drawStereo(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment): void {
  const { time } = m;
  const on = past(c, 0);
  m.still(`stereo${on ? 1 : 0}|${c.variant}`, (wall) => {
    wall.rect(-1500, -200, 3000, 1500).fill(0x3b2f63);
    wall.poly(flat(ellipse(0, 330, 580, 430, 44))).fill(0x5a4a90);
    inkShape(wall, wonkyBox(-290, 60, 580, 550, 26, 5), { fill: 0xffffff, line: 11, shade: 0xe6ecff, lit: 0.97 });
    CORNERS.forEach(({ x, y }, i) => {
      // Without the glasses everything looks printed twice.
      if (!on) for (const [dx, tint] of [[-15, 0xff3d4e], [15, 0x19d3d0]] as const) wall.poly(flat(ellipse(x + dx, y, 74, 74, 30))).fill({ color: tint, alpha: 0.45 });
      if (!on || i !== c.variant) { wall.poly(flat(ellipse(x, y, 82, 82, 32))).fill({ color: 0xe6ecff, alpha: on ? 1 : 0.35 }); drawSign(wall, i, x, y, 1.15, on ? 0 : 0.12); }
    });
  });
  if (on) {
    const { x, y } = CORNERS[c.variant % 4]!;
    const lift = 20 + Math.sin(time * 2) * 8 + m.jelly * 22;
    g.ellipse(x + lift * 0.9, y + 62 + lift, 78, 34).fill({ color: INK, alpha: 0.22 });
    inkShape(g, ellipse(x - lift * 0.5, y - lift, 116, 114, 40), { fill: 0xfff3b0, line: 11, shade: true, lit: 0.93 });
    drawSign(g, c.variant, x - lift * 0.5, y - lift, 1.85, 0);
  }
  if (during(c, 0)) { const p = c.pieces[0]!; specs(front, p.x, p.y, 1); }
  if (c.solved) sparkles(front, 0, 330, time, 330);
}
function specs(g: Graphics, x: number, y: number, k: number): void {
  inkStroke(g, at([[-20, -10], [0, -18], [20, -10]], x, y, k), 15 * k, INK, 1);
  for (const [s, tint] of [[-1, 0xff3d4e], [1, 0x19d3d0]] as const) {
    inkShape(g, at(wonkyBox(s * 62 - 46, -36, 92, 72, 16, 2), x, y, k), { fill: 0xffffff, line: 8 * k });
    inkShape(g, at(wonkyBox(s * 62 - 32, -23, 64, 46, 10, 1), x, y, k), { fill: tint, line: 5 * k, shade: true, lit: 0.8 });
  }
}
/** Night, one star in the middle, and a firefly somewhere at the rim. */
export function drawField(g: Graphics, c: ReadonlyCase, m: Moment): void {
  const { time } = m;
  m.still('night', (wall) => {
    wall.rect(-1500, -200, 3000, 1500).fill(0x241a4d);
    for (const [r, tint] of [[440, 0x2c2160], [320, 0x35286f], [200, 0x3f3080]] as const) wall.poly(flat(ellipse(0, 420, r * 1.15, r, 48))).fill(tint);
    for (let i = 0; i < 40; i++) wall.circle(((i * 379) % 1500) - 750, ((i * 211) % 900) - 40, 3).fill({ color: 0xffffff, alpha: 0.35 });
  });
  const calm = 1 + Math.sin(time * 2) * 0.03;
  inkShape(g, starPoly(STAR.x, STAR.y, 5, 78 * calm, 42 * calm, 0), { fill: 0xffd21f, line: 8, shade: true, lit: 0.88 });
  face(g, STAR.x, STAR.y - 2, 0.95, c.step > 0 || c.solved);
  if (during(c, 0) && c.parts[0]! > 0) g.moveTo(0, STAR.y - 100).arc(0, STAR.y, 100, -Math.PI / 2, -Math.PI / 2 + c.parts[0]! * Math.PI * 2).stroke({ color: 0x3fdc5a, width: 13 });
  const fly = (x: number, y: number, k: number): void => {
    g.circle(x, y + 16 * k, 58 * k).fill({ color: 0xe8ff7a, alpha: 0.22 }).circle(x, y + 16 * k, 38 * k).fill({ color: 0xe8ff7a, alpha: 0.35 });
    const flap = Math.sin(time * 20) * 0.2;
    for (const s of [-1, 1]) g.poly(flat(at(ellipse(s * 26, -18 - flap * 30, 22, 13, 16), x, y, k))).fill({ color: 0xffffff, alpha: 0.8 }).stroke({ color: INK, width: 4 * k });
    inkShape(g, at(ellipse(0, 14, 19, 27, 20), x, y, k), { fill: 0xf4ff5a, line: 6 * k, shade: true, lit: 0.85 });
    inkShape(g, at(ellipse(0, -16, 17, 15, 18), x, y, k), { fill: 0x8a5a2b, line: 5 * k });
    for (const s of [-1, 1]) g.circle(x + s * 7 * k, y - 18 * k, 5 * k).fill(0xffffff).circle(x + s * 7 * k, y - 18 * k, 2.4 * k).fill(INK);
  };
  if (during(c, 1)) { const i = c.parts.findIndex((p) => p < 1); const p = FIREFLIES[i]; if (p) fly(p.x + Math.sin(time * 2) * 8, p.y + Math.cos(time * 2.4) * 6, 1.25); }
  if (c.solved) { for (let i = 0; i < 7; i++) { const a = time * 0.8 + (i / 7) * Math.PI * 2; fly(Math.cos(a) * 250, 420 + Math.sin(a) * 210, 0.9); } sparkles(g, 0, 420, time, 300); }
}

// --- allergy ----------------------------------------------------------------------------------------------------------

/** Cat, flower, dust and peanut. */
export function drawAllergen(g: Graphics, i: number, x: number, y: number, k: number): void {
  const d = (points: readonly Pt[]): Pt[] => at(points, x, y, k);
  if (i === 0) { for (const s of [-1, 1]) inkShape(g, d([[s * 38, -10], [s * 36, -52], [s * 8, -32]]), { fill: 0xffa53a, line: 6 * k }); inkShape(g, d(ellipse(0, 4, 42, 37, 26)), { fill: 0xffa53a, line: 6 * k, shade: true, lit: 0.88 }); for (const s of [-1, 1]) inkStroke(g, d([[s * 20, 12], [s * 40, 10], [s * 56, 4]]), 5 * k, INK, 0.5); return face(g, x, y, 0.85 * k); }
  if (i === 1) { for (let n = 0; n < 6; n++) { const a = (n / 6) * Math.PI * 2; inkShape(g, d(ellipse(Math.cos(a) * 30, Math.sin(a) * 30, 19, 19, 16)), { fill: 0xff8ac6, line: 5 * k }); } inkShape(g, d(ellipse(0, 0, 21, 21, 20)), { fill: 0xffd21f, line: 5 * k }); return face(g, x, y - 5 * k, 0.5 * k, true); }
  if (i === 2) { inkShape(g, d(starPoly(0, 0, 14, 50, 34, 0.2)), { fill: 0xb9b3d0, line: 6 * k, shade: true, lit: 0.88 }); return face(g, x, y - 4 * k, 0.85 * k); }
  inkShape(g, d(smooth([[-20, -48], [16, -48], [28, -22], [14, 0], [30, 24], [16, 50], [-20, 50], [-34, 24], [-18, 0], [-32, -22]], true, 5)), { fill: 0xe0a860, line: 6 * k, shade: true, lit: 0.88 });
  for (const [a, b] of [[-12, -26], [10, -30], [-12, 26], [10, 30]] as const) g.circle(x + a * k, y + b * k, 3.5 * k).fill(0xa8703a);
  face(g, x, y - 2 * k, 0.6 * k);
}
export function drawAllergy(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const wob = Math.sin(m.time * 20) * m.jelly * 7;
  limb(g, [[-1500, 380], [-560, 400], [0, 410 + wob], [560, 396], [1500, 360]], 250, skin);
  const swell = during(c, 2) ? c.parts[0]! : past(c, 2) ? 1 - share(c, 4) * 0.75 : 0;
  DROPS.forEach((p, i) => {
    drawAllergen(g, i, p.x, 216, 0.82);
    inkStroke(g, [[p.x, 268], [p.x + 2, 292], [p.x, 312]], 7, INK, 0.8);
    if (i === c.variant && swell > 0) {
      const beat = 1 + Math.sin(m.time * 5) * 0.03;
      g.poly(flat(ellipse(p.x, p.y, 66 * swell * beat, 58 * swell * beat, 28))).fill({ color: 0xff5f6f, alpha: 0.35 });
      inkShape(g, ellipse(p.x, p.y, 44 * swell * beat, 38 * swell * beat, 26), { fill: mix(skin, 0xff6f7f, 0.6), line: 6, shade: true, lit: 0.86 });
      if (swell > 0.6) face(g, p.x, p.y - 4, 0.95, c.solved);
    } else if (during(c, 0) ? c.parts[i] === 1 : !c.solved) inkShape(g, at(smooth([[0, -22], [15, 6], [0, 20], [-15, 6]], true, 5), p.x, p.y), { fill: 0x7fdcff, line: 5, shade: true, lit: 0.8 });
    else if (during(c, 0)) g.circle(p.x, p.y, 24).stroke({ color: shadeOf(skin, 0.4), width: 5 });
    // A tiny sparkle where it has tickled
    if (during(c, 1) && c.parts[i] === 1) for (let n = 0; n < 4; n++) { const a = n * 1.57 + 0.4; inkStroke(g, [[p.x + Math.cos(a) * 30, p.y + Math.sin(a) * 28], [p.x + Math.cos(a) * 38, p.y + Math.sin(a) * 36], [p.x + Math.cos(a) * 46, p.y + Math.sin(a) * 44]], 8, 0xffd21f, 0.4); }
  });
  if (during(c, 2)) drawTimer(g, TIMER.x, TIMER.y, c.parts[0]!, 0.82);
  if (c.solved) sparkles(g, 0, 400, m.time, 260);
}

// --- hair -------------------------------------------------------------------------------------------------------------

export const FINDS_TINTS = [0xffd21f, 0xdfe6ff, 0xff8ac6, 0x5fd0ff] as const;
export function drawHairlens(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number, hair: number): void {
  const { time, state } = m;
  m.still(`hair${hair}`, (wall) => {
    wall.rect(-1500, -200, 3000, 1500).fill(mix(skin, hair, 0.35));
    for (let i = 0; i < 84; i++) {
      const x = -900 + i * 22 + ((i * 37) % 17);
      const tint = mix(hair, i % 3 ? 0xffffff : INK, i % 3 ? 0.06 + (i % 5) * 0.04 : 0.16);
      inkStroke(wall, [[x, -220], [x + 26 - ((i * 13) % 52), 260], [x - 20 + ((i * 29) % 44), 640], [x + 10, 1300]], 25, tint, 0.9);
    }
  });
  // Both places have to be combed before it is out.
  const gone = total(c, 2);
  const shown = past(c, 0);
  const [x, y] = [20, 350 + gone * 420];
  if (!shown) {
    // Something glitters between the hairs.
    const glint = 0.6 + Math.sin(time * 2.2) * 0.3;
    if (state.tool.active === 'lens' && state.tool.down) inkShape(front, starPoly(x, y, 4, 44 * glint, 13 * glint, time * 0.4), { fill: 0xffffff, line: 5 });
  } else if (gone < 1 && !c.solved) {
    // A light patch behind it, whatever colour the hair has
    front.poly(flat(ellipse(x, y, 178, 158, 36))).fill({ color: 0xffffff, alpha: 0.62 });
    drawFind(front, c.variant, x, y, 2.3, FINDS_TINTS[c.variant % 4]!, 11);
    for (const s of [-1, 0, 1]) inkStroke(front, [[x + s * 90, y - 170], [x + s * 60 + 20, y], [x + s * 90, y + 170]], 20, mix(hair, 0xffffff, 0.12), 0.7);
  }
  if (c.solved) { front.poly(flat(ellipse(0, 420, 190, 170, 36))).fill({ color: 0xffffff, alpha: 0.62 }); drawFind(front, c.variant, 0, 420 + Math.sin(time * 6) * 14, 2.1, FINDS_TINTS[c.variant % 4]!, 11); sparkles(front, 0, 400, time, 280); }
}
