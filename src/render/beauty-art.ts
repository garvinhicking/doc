import type { Graphics } from 'pixi.js';
import { BEAUTY_AILMENTS, BROW_ESCAPE, BROW_SPOTS, type BeautyId, EAR_SPOTS, FEATURES, FOREARM, PITS, SCAR_LINE, SHIN, STAPLES, STUCK } from '../core/beauty';
import type { ReadonlyCase, ReadonlyClinicState } from '../core/clinic';
import { type Look, leanX } from '../core/look';
import { partBox } from '../core/salon-head';
import { BEAUTY_SOUNDS, BEAUTY_TOOL_NAMES, createBeautyTool } from './beauty-tools';
import { CALLS, COMPLAINTS, FACTS, FUNNY, NAMES, SPECIAL, STEPS } from './beauty-text';
import { drawBody, shirtOf } from './body-art';
import { at, limb, sparkles, turned } from './clinic-draw';
import { type ClinicArt, type Moment, tiledRoom } from './clinic-scene';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';
import type { Warp } from './salon-head';

type State = Pick<ReadonlyClinicState, 'head' | 'cases'>;
const share = (c: ReadonlyCase, step: number, part = 0): number => (c.solved || c.step > step ? 1 : c.step === step ? c.parts[part] ?? 0 : 0);
const total = (c: ReadonlyCase, step: number): number => (c.solved || c.step > step ? 1 : c.step < step ? 0 : c.parts.reduce((a, b) => a + b, 0) / Math.max(1, c.parts.length));
const caseOf = (state: State, id: BeautyId): ReadonlyCase | undefined => state.cases.find((c) => c.id === id);
const HEAD_ZONES: readonly string[] = ['nose', 'ear', 'face', 'chin', 'brow'];
/** The crooked head moves aside so that the place to work on is in the middle. */
const FOCUS: Partial<Record<BeautyId, number>> = { monobrow: 222, brows: 222, nose: 420 };
const lean = (look: Look, y: number): number => leanX(look.shape, y);

/** How far the skin is pulled back right now, 0 to 1. */
const tightOf = (c: ReadonlyCase | undefined): number => (!c ? 0 : c.step > 0 || c.solved ? 1 : Math.min(1, (c.parts.reduce((a, b) => a + b, 0) + c.value) / 2));
/** How stuck a grimace still is. */
const stuckOf = (c: ReadonlyCase | undefined): number => (!c ? 0 : 1 - total(c, 0) * 0.25 - total(c, 1) * 0.35 - total(c, 2) * 0.4);

export function warpOf(state: State): Warp | null {
  const [nose, ears, mono, slipped, grimace, brows, lift] = (['nose', 'ears', 'monobrow', 'slipped', 'grimace', 'brows', 'lift'] as const).map((id) => caseOf(state, id));
  if (!nose && !ears && !mono && !slipped && !grimace && !brows && !lift) return null;
  const { look } = state.head;
  const shape = { ...look.shape };
  const shifts: [Pt, Pt, Pt, Pt] = [[0, 0], [0, 0], [0, 0], [0, 0]];
  if (nose) { if (nose.step > 0 || nose.solved) shape.nose = 0; else shape.noseTilt += Math.sin((nose.parts[0] ?? 0) * Math.PI * 4) * 1.6; }
  // The one that is being unscrewed is drawn on its own, turning.
  if (ears) shape.ears = [0, ears.solved || ears.step > 0 ? 0 : shape.ears[1]];
  if (slipped && slipped.step === 0 && !slipped.solved) FEATURES.forEach((home, i) => { const p = slipped.pieces[i] ?? BEAUTY_AILMENTS.slipped.moves[0]!.at[i]!; if (slipped.parts[i] !== 1) shifts[i] = [p.x - home.x, p.y - home.y]; });
  const tight = tightOf(lift);
  if (tight > 0) { const even = (shape.eyes[0] + shape.eyes[1]) / 2; shape.eyes = [shape.eyes[0] + (even - shape.eyes[0]) * tight, shape.eyes[1] + (even - shape.eyes[1]) * tight]; }
  const stuck = stuckOf(grimace);
  if (stuck > 0) {
    shifts[0] = [-26 * stuck, -34 * stuck]; shifts[1] = [22 * stuck, 40 * stuck]; shifts[2] = [30 * stuck, -10 * stuck]; shifts[3] = [-46 * stuck, 14 * stuck];
    shape.mouthTilt += 0.42 * stuck; shape.noseTilt -= 1.1 * stuck;
    shape.eyes = [shape.eyes[0] * (1 + 0.22 * stuck), shape.eyes[1] * (1 - 0.32 * stuck)];
  }
  return { look: { ...look, shape, ...(mono && { brows: 'bushy' as const }) }, shifts, tight, browless: Boolean(brows), loose: Boolean(slipped && slipped.step === 0 && !slipped.solved) };
}

function face(g: Graphics, x: number, y: number, k: number, mood: 'calm' | 'scared' | 'glad' | 'asleep', time = 0): void {
  for (const s of [-1, 1]) {
    const ex = x + s * 15 * k;
    if (mood === 'glad' || mood === 'asleep') { const d = mood === 'glad' ? -7 : 5; inkStroke(g, [[ex - 9 * k, y], [ex, y + d * k], [ex + 9 * k, y]], 6 * k, INK, 0.4); continue; }
    g.circle(ex, y, (mood === 'scared' ? 13 : 10) * k).fill(0xffffff).stroke({ color: INK, width: 4 * k }).circle(ex + Math.sin(time * 2) * 3 * k, y + 1, 4 * k).fill(INK);
  }
  if (mood === 'scared') g.ellipse(x, y + 21 * k, 6 * k, 8 * k).fill(INK); else inkStroke(g, [[x - 10 * k, y + 17 * k], [x, y + 23 * k], [x + 10 * k, y + 17 * k]], 6 * k, INK, 0.4);
}

/** Trunk, socket, carrot, snout; for the belt also clown, duck and a wooden one. The middle of the old nose is at x, y. */
export function drawNose(g: Graphics, kind: number, x: number, y: number, k: number, time: number): void {
  if (kind === 0) {
    const swing = Math.sin(time * 2.4) * 46;
    const way: Pt[] = at([[0, -30], [-10, 60], [14 + swing * 0.4, 150], [70 + swing, 205], [116 + swing, 170]], x, y, k);
    limb(g, way, 66 * k, 0x9fb0d8, 8 * k);
    for (let i = 0; i < 5; i++) { const [px, py] = [x + (-6 + (i > 2 ? (i - 2) * (12 + swing * 0.24) : 0)) * k, y + (18 + i * 30) * k]; inkStroke(g, [[px - 27 * k, py], [px, py + 9 * k], [px + 27 * k, py]], 6 * k, 0x6f80b0, 0.3); }
    const [ex, ey] = way.at(-1)!;
    // Open at the end, with a finger to grab things
    inkShape(g, ellipse(ex + 4 * k, ey - 6 * k, 36 * k, 25 * k, 22), { fill: 0xb8c4e6, line: 7 * k });
    g.ellipse(ex + 4 * k, ey - 6 * k, 23 * k, 14 * k).fill(0xc86a92);
    inkShape(g, ellipse(ex - 26 * k, ey - 24 * k, 12 * k, 15 * k, 14), { fill: 0x9fb0d8, line: 5 * k });
  } else if (kind === 1) {
    inkShape(g, wonkyBox(x - 58 * k, y - 56 * k, 116 * k, 112 * k, 26 * k, 3 * k), { fill: 0xffffff, line: 8 * k, shade: 0xc9d3f7, lit: 0.92 });
    g.circle(x, y, 41 * k).fill(0xe6ecff).stroke({ color: INK, width: 5 * k });
    for (const s of [-1, 1]) g.circle(x + s * 17 * k, y, 8 * k).fill(INK);
    if (Math.sin(time * 7) > 0.86) inkShape(g, starPoly(x + 46 * k, y - 44 * k, 4, 32 * k, 9 * k, time * 9), { fill: 0xffd21f, line: 4 * k });
  } else if (kind === 2) {
    inkShape(g, at(smooth([[-34, -30], [16, -40], [52, -8], [150, 66], [176, 92], [120, 82], [4, 44], [-34, 20]], true, 6), x, y, k), { fill: 0xff8a1f, line: 8 * k, shade: true, lit: 0.9 });
    for (const [a, b] of [[20, -8], [60, 26], [104, 52]] as const) inkStroke(g, at([[a - 10, b + 18], [a + 2, b + 4], [a + 8, b - 10]], x, y, k), 7 * k, 0xc95a00, 0.3);
  } else if (kind === 4) {
    inkShape(g, ellipse(x, y, 58 * k, 56 * k, 32), { fill: 0xff2f3d, line: 8 * k, shade: true, lit: 0.86 });
    g.ellipse(x - 20 * k, y - 22 * k, 14 * k, 10 * k).fill(0xffffff);
  } else if (kind === 5) {
    inkShape(g, at(smooth([[-86, 10], [-40, -30], [0, -38], [40, -30], [86, 10], [44, 44], [0, 52], [-44, 44]], true, 6), x, y, k), { fill: 0xffb020, line: 8 * k, shade: true, lit: 0.9 });
    inkStroke(g, at([[-78, 12], [0, 20], [78, 12]], x, y, k), 8 * k, INK, 0.4);
    for (const s of [-1, 1]) g.ellipse(x + s * 14 * k, y - 16 * k, 5 * k, 7 * k).fill(INK);
  } else if (kind === 6) {
    inkShape(g, at(smooth([[-30, -26], [10, -30], [160, -58], [176, -40], [168, -24], [14, 30], [-30, 28]], true, 5), x, y, k), { fill: 0xa06a34, line: 8 * k, shade: true, lit: 0.9 });
    for (const [a, b] of [[30, -20], [74, -28], [116, -36]] as const) g.ellipse(x + a * k, y + b * k, 10 * k, 5 * k).fill(0x6b431c);
    inkStroke(g, at([[112, -48], [128, -86], [150, -100]], x, y, k), 11 * k, INK, 0.5);
    inkShape(g, at(ellipse(160, -106, 20, 12, 16), x, y, k), { fill: 0x5fc43a, line: 5 * k });
  } else {
    inkShape(g, ellipse(x, y, 72 * k, 55 * k, 32), { fill: 0xff9ec4, line: 8 * k, shade: true, lit: 0.9 });
    for (const s of [-1, 1]) g.ellipse(x + s * 25 * k, y + 2 * k, 12 * k, 19 * k).fill(INK);
  }
}
/** Bat, elephant, rabbit, satellite dish. `s` is the side. */
export function drawEar(g: Graphics, kind: number, x: number, y: number, s: number, k: number, time: number): void {
  const p = (pts: readonly Pt[]): Pt[] => pts.map(([a, b]): Pt => [x + a * s * k, y + b * k]);
  if (kind === 0) {
    inkShape(g, p(smooth([[-20, 30], [-18, -60], [70, -190], [92, -60], [70, 20], [20, 60]], true, 6)), { fill: 0x7a4fc0, line: 9 * k, shade: true, lit: 0.9 });
    g.poly(flat(p(smooth([[6, 10], [16, -56], [62, -140], [68, -50], [46, 14]], true, 6)))).fill(0xff9ec4);
  } else if (kind === 1) {
    const f = Math.sin(time * 2.6) * 14;
    inkShape(g, p(smooth([[-22, -40], [40, -130], [140 + f, -120], [180 + f, -10], [130 + f, 110], [50, 130], [-14, 50]], true, 7)), { fill: 0x9fb0d8, line: 9 * k, shade: true, lit: 0.94 });
    g.poly(flat(p(smooth([[20, -30], [60, -84], [116 + f, -76], [138 + f, -4], [100 + f, 70], [48, 80]], true, 7)))).fill(0xf0b6d4);
  } else if (kind === 2) {
    const f = Math.sin(time * 3 + s) * 12;
    inkShape(g, p(smooth([[-26, 20], [-20, -110], [10 + f, -250], [52 + f, -240], [58, -110], [38, 26]], true, 7)), { fill: 0xffffff, line: 9 * k, shade: 0xd6d9f5, lit: 0.93 });
    g.poly(flat(p(smooth([[-2, -10], [2, -110], [22 + f, -210], [36 + f, -200], [38, -106], [22, -6]], true, 7)))).fill(0xffa9c9);
  } else {
    inkStroke(g, p([[-10, 10], [40, 0], [84, -30]]), 24 * k, INK, 0.9);
    inkShape(g, turned(ellipse(0, 0, 44 * k, 100 * k, 32), s * (0.5 + Math.sin(time * 1.3) * 0.12), x + 96 * s * k, y - 50 * k), { fill: 0xe6ecff, line: 9 * k, shade: true, lit: 0.88 });
    inkStroke(g, p([[96, -50], [130, -66], [160, -82]]), 11 * k, INK, 0.9);
    g.circle(x + 164 * s * k, y - 84 * k, 13 * k).fill(Math.sin(time * 6) > 0 ? 0xff3d3d : 0x8a1020).stroke({ color: INK, width: 5 * k });
  }
}
/** A brow with a life of its own. */
function caterpillar(g: Graphics, x: number, y: number, k: number, dir: number, color: number, awake: boolean, time: number): void {
  for (let i = 5; i >= 0; i--) {
    const [px, py] = [x + dir * (52 - i * 21) * k, y - Math.abs(Math.sin(time * (awake ? 7 : 1.2) + i * 0.9)) * (awake ? 15 : 3) * k];
    if (awake) for (const s of [-1, 1]) inkStroke(g, [[px + s * 4 * k, py + 10 * k], [px + s * 7 * k, py + 20 * k], [px + s * 5 * k, py + 27 * k]], 5 * k, INK, 0.6);
    inkShape(g, ellipse(px, py, 18 * k, 17 * k, 16), { fill: mix(color, 0xffffff, i % 2 ? 0.36 : 0.18), line: 5 * k, shade: true, lit: 0.84 });
    if (i === 0) face(g, px, py - 3 * k, 0.62 * k, awake ? 'glad' : 'asleep', time);
  }
}
/** Bow made of what was left over. */
function drawBow(g: Graphics, x: number, y: number, k: number, skin: number, time: number): void {
  if (k <= 0.02) return;
  const w = Math.sin(time * 3) * 5;
  for (const s of [-1, 1]) {
    inkShape(g, at(smooth([[0, 4], [s * 40, 60 + w], [s * 74, 84 - w], [s * 58, 44]], true, 5), x, y, k), { fill: skin, line: 7 * k, shade: true, lit: 0.9 });
    inkShape(g, at(smooth([[0, 0], [s * 56, -56 + w], [s * 118, -44], [s * 122, 22], [s * 60, 34]], true, 6), x, y, k), { fill: skin, line: 8 * k, shade: true, lit: 0.9 });
    inkStroke(g, at([[s * 18, -2], [s * 52, -14], [s * 84, -16]], x, y, k), 7 * k, shadeOf(skin, 0.4), 0.2);
  }
  inkShape(g, ellipse(x, y, 25 * k, 23 * k, 20), { fill: mix(skin, 0xffffff, 0.2), line: 7 * k, shade: true, lit: 0.84 });
}
/** Things the bargain doctor has glued on. */
function drawStuck(g: Graphics, i: number, x: number, y: number, time: number): void {
  if (i === 0) { inkShape(g, smooth([[x - 74, y + 14], [x, y - 22], [x + 74, y + 10], [x, y + 8]], true, 6), { fill: 0x4b3b7a, line: 6 }); for (let k = 0; k < 6; k++) inkStroke(g, [[x - 60 + k * 24, y - 2], [x - 68 + k * 27, y - 34], [x - 78 + k * 31 + Math.sin(time * 5 + k) * 4, y - 60]], 14, INK, 0.3); }
  else if (i === 1) { inkShape(g, ellipse(x, y, 60, 48, 28), { fill: 0xfff3e0, line: 7, shade: true, lit: 0.86 }); inkStroke(g, [[x - 54, y + 4], [x, y + 12], [x + 54, y + 2]], 7, 0xc9b28a, 0.6); g.circle(x - 18, y - 18, 8).fill(0xffffff); }
  else if (i === 2) { for (const d of [-1, 1]) inkShape(g, smooth([[x - 122, y + d * 4], [x - 64, y + d * 46], [x, y + d * (d < 0 ? 34 : 50)], [x + 64, y + d * 46], [x + 122, y + d * 4], [x, y + d * 2]], true, 7), { fill: 0xff3d5a, line: 8, shade: true, lit: 0.9 }); inkStroke(g, [[x - 66, y - 28], [x - 40, y - 34], [x - 14, y - 26]], 10, 0xffffff, 0.2); inkShape(g, wonkyBox(x + 88, y - 12, 34, 22, 7, 1), { fill: 0xffffff, line: 5 }); }
  else { inkShape(g, turned([[-54, -26], [36, -26], [62, 0], [36, 26], [-54, 26]], -0.3 + Math.sin(time * 2) * 0.06, x, y), { fill: 0xffd21f, line: 7 }); inkStroke(g, turned([[-34, 10], [-6, -4], [22, -12]], -0.3, x, y), 8, 0xff3d3d, 0.8); for (const d of [-10, 8]) inkStroke(g, turned([[-34, d], [-6, d + 1], [20, d]], -0.3, x, y), 7, INK, 0.6); }
}

/** Everything the visit has done to the head, in the coordinates of the head. `off` is how far the head stands beside the middle. */
export function wearAll(g: Graphics, state: State, time: number, off = 0): void {
  const { look } = state.head;
  const { skin } = look;
  const here = (y: number): number => lean(look, y);
  const get = (id: BeautyId): ReadonlyCase | undefined => caseOf(state, id);
  const eyes = (['eyeLeft', 'eyeRight'] as const).map((part) => partBox(look, part, 'front')!);

  const original = get('original');
  if (original) STUCK.forEach((p, i) => {
    const glue = i > 0 ? 1 - share(original, 1, i - 1) : 0;
    const far = share(original, 0, i);
    if (far >= 1) { if (glue > 0.02 && !original.solved) for (let k = 0; k < 5; k++) g.poly(flat(ellipse(p.x + Math.cos(k * 1.3) * 36, p.y + Math.sin(k * 1.3) * 20, 20 * glue, 13 * glue, 14))).fill({ color: 0xe8f5b0, alpha: 0.85 }).stroke({ color: shadeOf(skin, 0.4), width: 3 }); return; }
    const to = BEAUTY_AILMENTS.original.moves[0]!.to![i]!;
    const [x, y] = [p.x + (to.x - p.x) * far, p.y + (to.y - p.y) * far];
    // Glue that will not let go
    if (far > 0.05) for (const d of [-18, 0, 18]) inkStroke(g, [[p.x + d, p.y], [(p.x + x) / 2 + d * 0.4, (p.y + y) / 2 + 16], [x + d, y]], 9 * (1 - far * 0.6), 0xe8f5b0, 0.4);
    drawStuck(g, i, x, y, time);
  });

  const lift = get('lift');
  if (lift) {
    const tight = tightOf(lift);
    // Flaps of rubber behind the ears, bigger with every bit that is pulled
    if (tight > 0.04) STAPLES.forEach((p, i) => {
      const s = Math.sign(p.x);
      const pull = i > 1 ? 1 : -1;
      const f = Math.sin(time * 5 + i) * 4;
      inkShape(g, smooth([[p.x - s * 84, p.y - 40], [p.x - s * 20, p.y - 52 + pull * 6], [p.x + s * 56 * tight, p.y - 34 + pull * 16 + f], [p.x + s * 62 * tight, p.y + 30 + pull * 16 + f], [p.x - s * 14, p.y + 50], [p.x - s * 84, p.y + 38]], true, 7), { fill: mix(skin, 0xff9ab0, 0.22), line: 8, shade: true, lit: 0.9 });
      for (const d of [-18, 6, 28]) inkStroke(g, [[p.x - s * 58, p.y + d], [p.x - s * 14, p.y + d + pull * 5], [p.x + s * 34 * tight, p.y + d + pull * 12]], 8, shadeOf(skin, 0.38), 0.2);
    });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) if (tight > i * 0.3) inkStroke(g, [[s * (226 - i * 12), 380 + i * 66], [s * (252 - i * 4), 372 + i * 60], [s * 276, 358 + i * 54]], 10 * tight, shadeOf(skin, 0.45), 0.2);
    STAPLES.forEach((p, i) => {
      if (share(lift, 1, i) < 1) return;
      const s = Math.sign(p.x);
      inkShape(g, turned(wonkyBox(-30, -8, 60, 16, 5, 1), s * 0.5, p.x, p.y), { fill: 0xdfe6ff, line: 6, shade: true, lit: 0.8 });
      for (const d of [-1, 1]) g.circle(p.x + d * 22 * Math.cos(0.5), p.y + d * 22 * Math.sin(s * 0.5), 5).fill(INK);
    });
    drawBow(g, here(104), 96, total(lift, 2), skin, time);
  }

  const chin = get('chin');
  if (chin) {
    const s = total(chin, 0);
    const [x, y] = [look.shape.chinShift * 0.6, 716 + look.shape.chin * 0.5];
    const press = chin.step === 1 && !chin.solved ? chin.value : total(chin, 1);
    const wob = chin.step === 2 && !chin.solved ? Math.sin(time * 9) * 5 : 0;
    if (s > 0.03) {
      for (const d of [-1, 1]) inkShape(g, ellipse(x + d * (22 + press * 20) + wob, y, 52 * s, 50 * s, 28), { fill: skin, line: 8, shade: true, lit: 0.9 });
      g.poly(flat(ellipse(x + wob, y - 34 * s, 62 * s, 30 * s, 24))).fill(skin);
      if (press > 0.05) inkStroke(g, [[x + wob, y - 26 * press], [x - 4 + wob, y + 8], [x + wob, y + 42]], 13 * press, INK, 0.2);
      for (const d of [-1, 1]) g.poly(flat(ellipse(x + d * 44 + wob, y - 2, 13 * s, 8 * s, 14))).fill(mix(skin, 0xff2f62, 0.35));
    }
  }

  const mono = get('monobrow');
  if (mono) {
    const far = share(mono, 2);
    const [x, y] = [here(222), 222 + (look.shape.eyeDrop[0] + look.shape.eyeDrop[1]) / 2];
    const [px, py] = [x + 210 * far, y - 162 * far];
    if (far < 1) {
      const fur = mix(look.browColor, 0xffffff, 0.28);
      for (let i = 0; i < 9; i++) { const [a, b] = [px - 56 + i * 14, py + ((i * 5) % 3) * 6 - 4]; inkStroke(g, [[a, b + 20], [a + 4, b], [a + ((i % 3) - 1) * 8, b - 26]], 21, INK, 0.4); }
      for (let i = 0; i < 9; i++) { const [a, b] = [px - 56 + i * 14, py + ((i * 5) % 3) * 6 - 4]; inkStroke(g, [[a, b + 17], [a + 4, b], [a + ((i % 3) - 1) * 8, b - 21]], 13, fur, 0.4); }
      drawWax(g, px, py, share(mono, 0));
      drawStrip(g, px, py, mono.step > 1 ? 1 : share(mono, 1), -0.4 * far);
    }
  }
  const brows = get('brows');
  if (brows) BROW_SPOTS.forEach((_, i) => {
    const eye = eyes[i]!;
    const dir = i ? 1 : -1;
    if (brows.step === 0 && !brows.solved) {
      if (brows.parts[i] === 1) return;
      const p = BROW_ESCAPE[i]!;
      caterpillar(g, p.x - off + Math.sin(time * 1.4 + i * 2) * 26, p.y, 1.15, Math.cos(time * 1.4 + i * 2) > 0 ? 1 : -1, look.browColor, true, time);
    } else if (brows.step === 1 && !brows.solved && brows.parts[i]! < 1) { const q = brows.pieces[i] ?? BROW_ESCAPE[i]!; caterpillar(g, q.x - off, q.y, 1.15, dir, look.browColor, true, time); }
    else {
      const caught = brows.solved || brows.step === 2 ? share(brows, 2, i) : 0;
      caterpillar(g, eye.x, eye.y - eye.ry - 24 - tightOf(lift) * 46, 1.05, dir, look.browColor, caught < 1, time * (1 - caught * 0.6));
    }
  });

  const ears = get('ears');
  if (ears && ears.step < 2 && !ears.solved) EAR_SPOTS.forEach((p, i) => {
    const s = i ? 1 : -1;
    const far = share(ears, i);
    if (far >= 1) { g.circle(p.x + here(420) - s * 22, p.y, 20).fill(shadeOf(skin, 0.35)).stroke({ color: INK, width: 5 }).circle(p.x + here(420) - s * 22, p.y, 9).stroke({ color: shadeOf(skin, 0.6), width: 4 }); return; }
    if (i && ears.step === 0) return;
    // Further out with every turn, like the lid of a jar
    const [ex, ey] = [p.x + here(420) + s * far * 46, p.y];
    const size = 0.72 + look.shape.ears[i]! * 0.3;
    const a = far * Math.PI * 2.8;
    inkShape(g, turned(smooth([[-22, -30], [22, -74], [70, -44], [62, 34], [10, 66], [-14, 40]], true, 7).map(([q, r]): Pt => [q * s * size, r * size]), a, ex, ey), { fill: skin, line: 7, shade: true, lit: 0.82 });
    inkStroke(g, turned(([[12, -36], [42, -20], [22, 6], [28, 30]] as Pt[]).map(([q, r]): Pt => [q * s * size, r * size]), a, ex, ey), 8, shadeOf(skin, 0.55));
  });
  if (ears && (ears.step > 2 || ears.solved)) {
    const kind = ears.picked[2] ?? 0;
    EAR_SPOTS.forEach((p, i) => {
      const s = i ? 1 : -1;
      const loose = ears.step === 3 && !ears.solved && ears.parts[i]! < 1 ? ears.pieces[i]! : null;
      const hit = ears.step === 4 && !ears.solved ? Math.sin(time * 16) * 5 * (1 - ears.parts[i]!) : 0;
      if (loose) { plate(g, loose.x - off, loose.y + 62); drawEar(g, kind, loose.x - off, loose.y + 10, s, 0.5, time); } else drawEar(g, kind, p.x + here(420) + hit, p.y, s, 1, time);
    });
  }
  const nose = get('nose');
  if (nose && (nose.step > 0 || nose.solved)) {
    const [x, y] = [here(420), 420];
    const loose = nose.step === 2 && !nose.solved ? nose.pieces[0]! : null;
    const wob = nose.step === 3 && !nose.solved ? Math.sin(time * 16) * 6 * (1 - nose.parts[0]!) : 0;
    if (nose.step < 3 && !nose.solved) { g.circle(x, y, 27).fill(shadeOf(skin, 0.35)).stroke({ color: INK, width: 5 }); for (const r of [18, 9]) g.circle(x, y, r).stroke({ color: shadeOf(skin, 0.6), width: 4 }); }
    if (loose) { plate(g, loose.x - off, loose.y + 60); drawNose(g, nose.picked[1] ?? 0, loose.x - off, loose.y, 0.8, time); }
    else if (nose.step === 3 || nose.solved) drawNose(g, nose.picked[1] ?? 0, x + wob, y, 1, time);
  }

  const slipped = get('slipped');
  if (slipped && slipped.step === 1 && !slipped.solved) slipped.parts.forEach((s, i) => { for (let k = 0; k < 6; k++) if (s > k / 6) g.circle((i ? 110 : -110) + Math.cos(k * 1.9) * 60, 400 + Math.sin(k * 1.9) * 46, 8).fill({ color: 0xffffff, alpha: 0.85 }).stroke({ color: 0x8fd8ff, width: 3 }); });
  const grimace = get('grimace');
  const stuck = stuckOf(grimace);
  if (stuck > 0.15) {
    // Tongue out, for good
    const [x, y] = [-34 * stuck, 590];
    limb(g, [[x, y - 6], [x - 6, y + 50 * stuck], [x + 10 + Math.sin(time * 3) * 6, y + 96 * stuck]], 56 * Math.min(1, stuck + 0.3), 0xff5f8a, 7);
    inkStroke(g, [[x, y + 6], [x - 4, y + 44 * stuck], [x + 4, y + 74 * stuck]], 6, 0xb82a55, 0.3);
    for (const s of [-1, 1]) for (let i = 0; i < 2; i++) inkStroke(g, [[s * 236, 420 + i * 60], [s * (256 + Math.sin(time * 14) * 4), 430 + i * 60], [s * 240, 446 + i * 60]], 9, shadeOf(skin, 0.5), 0.3);
  }
}

/** Spare parts are served on a plate. */
const plate = (g: Graphics, x: number, y: number): void => { inkShape(g, ellipse(x, y, 92, 27, 30), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.92 }); g.poly(flat(ellipse(x, y - 3, 58, 13, 24))).fill(0xdfe6ff); };
/** A strip that has changed sides: it sticks to the glove now. */
let glued = { at: -9, x: 0, y: 0 };
function drawGlued(g: Graphics, time: number): void {
  const t = time - glued.at;
  if (t < 0 || t > 1.5) return;
  const [x, y] = [glued.x + Math.sin(t * 34) * 24, glued.y + 40 + t * 60];
  limb(g, [[x + 190, y + 420], [x + 90, y + 210], [x + 10, y + 50]], 86, 0xffffff);
  inkShape(g, ellipse(x, y + 24, 56, 50, 26), { fill: 0x57b8ff, line: 8, shade: true, lit: 0.9 });
  for (let i = 0; i < 4; i++) limb(g, [[x - 36 + i * 24, y], [x - 48 + i * 32, y - 62]], 25, 0x57b8ff, 6);
  drawStrip(g, x, y + 4, 1, 0.3 + Math.sin(t * 34) * 0.25);
}
/** Honey, more or less. */
function drawWax(g: Graphics, x: number, y: number, s: number): void {
  if (s <= 0.02) return;
  g.poly(flat(smooth([[-92, -8], [-40, -40], [30, -46], [94, -14], [72, 32], [10, 44], [-62, 38]], true, 6).map(([a, b]): Pt => [x + a * (0.35 + s * 0.65), y + b * (0.35 + s * 0.65)]))).fill({ color: 0xffb020, alpha: 0.9 }).stroke({ color: INK, width: 6 });
  inkStroke(g, [[x - 50 * s, y - 12], [x - 14 * s, y - 24], [x + 22 * s, y - 22]], 11 * s, 0xfff3b0, 0.2);
}
function drawStrip(g: Graphics, x: number, y: number, s: number, tilt = 0): void {
  if (s <= 0.02) return;
  inkShape(g, turned(wonkyBox(-112, -48, 224 * s, 96, 14, 3), tilt, x, y), { fill: 0xfff3e0, line: 7, shade: 0xe3d2b2, lit: 0.94 });
  if (s > 0.6) for (const d of [-20, 4, 26]) inkStroke(g, turned([[-88, d], [0, d + 4], [84, d - 2]], tilt, x, y), 5, 0xd9c49a, 0.4);
}
/** A meadow of hair around one place, on its way to wherever the strip goes. */
function drawFur(g: Graphics, x: number, y: number, color: number, time: number, long: number, wide = 118): void {
  for (let i = 0; i < 26; i++) {
    const [dx, dy] = [(((i * 47) % 100) / 50 - 1) * wide, (((i * 31) % 100) / 50 - 1) * 74];
    const w = Math.sin(time * 1.8 + i * 1.3) * 7;
    inkStroke(g, [[x + dx, y + dy + 12], [x + dx + 5 + w * 0.4, y + dy - long * 0.45], [x + dx + ((i % 3) - 1) * 13 + w, y + dy - long]], 12, i % 2 ? color : shadeOf(color, 0.35), 0.2);
  }
}
function sheep(g: Graphics, x: number, y: number, scared: boolean, time: number): void {
  const hop = scared ? Math.abs(Math.sin(time * 9)) * 16 : 0;
  for (const s of [-30, -12, 14, 32]) inkStroke(g, [[x + s, y + 20 - hop], [x + s, y + 38 - hop], [x + s, y + 54 - hop]], 10, INK, 0.9);
  for (let i = 0; i < 7; i++) inkShape(g, ellipse(x + Math.cos(i * 0.9) * 34, y - 4 + Math.sin(i * 0.9) * 19 - hop, 23, 20, 16), { fill: 0xffffff, line: 5 });
  g.poly(flat(ellipse(x, y - 4 - hop, 36, 22, 20))).fill(0xffffff);
  inkShape(g, ellipse(x + 58, y - 10 - hop, 22, 19, 18), { fill: 0x4b3b7a, line: 4 });
  face(g, x + 58, y - 14 - hop, 0.62, scared ? 'scared' : 'calm', time);
}
function bird(g: Graphics, x: number, y: number, scared: boolean, time: number): void {
  inkShape(g, ellipse(x, y, 34, 30, 22), { fill: 0x57b8ff, line: 6, shade: true, lit: 0.86 });
  inkShape(g, [[x + 26, y - 4], [x + 54, y + 4], [x + 26, y + 12]], { fill: 0xffa53a, line: 5 });
  inkStroke(g, [[x - 30, y], [x - 52, y - 14 - Math.sin(time * (scared ? 30 : 4)) * 14], [x - 20, y + 16]], 17, 0x2f86d0, 0.4);
  face(g, x, y - 8, 0.72, scared ? 'scared' : 'calm', time);
}

const PLACES = { armpits: PITS, legs: SHIN, arms: FOREARM } as const;
function drawHairy(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time } = m;
  const id = c.id as keyof typeof PLACES;
  const places = PLACES[id];
  const fur = mix(m.state.head.look.browColor, 0x6b4a2a, 0.35);
  if (id === 'legs') {
    limb(g, [[-30, -300], [-14, 200], [0, 480], [12, 720]], 300, skin);
    inkShape(g, smooth([[-130, 700], [140, 690], [190, 790], [360, 850], [370, 920], [-120, 920]], true, 7), { fill: skin, line: 11, shade: true, lit: 0.94 });
  } else if (id === 'arms') {
    limb(g, [[-1500, 470], [-300, 440], [60, 420], [380, 410]], 260, skin);
    inkShape(g, smooth([[330, 280], [470, 290], [540, 400], [470, 530], [330, 540]], true, 7), { fill: skin, line: 11, shade: true, lit: 0.94 });
    for (let i = 0; i < 4; i++) limb(g, [[500, 330 + i * 52], [640, 310 + i * 60]], 46, skin);
    g.poly(flat(ellipse(400, 410, 70, 112, 26))).fill(skin);
  } else {
    // One arm up, and the view nobody asked for
    limb(g, [[-560, -260], [-260, 60], [-60, 330]], 270, skin);
    inkShape(g, smooth([[-330, 210], [-60, 180], [180, 150], [420, 60], [700, 40], [700, 1200], [-150, 1200], [-190, 760], [-260, 480]], true, 7), { fill: skin, line: 12, shade: true, lit: 0.96 });
    g.poly(flat(ellipse(-30, 410, 250, 160, 36))).fill(shadeOf(skin, 0.14));
    inkShape(g, smooth([[190, 1300], [230, 620], [330, 300], [480, 90], [900, 40], [900, 1300]], true, 7), { fill: shirtOf(m.state.head.look), line: 11, shade: true, lit: 0.96 });
  }
  const guest = id === 'legs' ? { x: 0, y: 420 } : { x: -20, y: 330 };
  const home = id !== 'arms' && !c.solved && total(c, 2) < 1;
  const { to } = BEAUTY_AILMENTS[id].moves[2]!;
  places.forEach((p, i) => {
    const far = share(c, 2, i);
    if (far >= 1) {
      g.poly(flat(ellipse(p.x, p.y, 96, 62, 26))).fill({ color: 0xff7a8a, alpha: 0.2 * (1 - total(c, 3)) });
      const care = share(c, 3, i);
      if (!c.solved && care > 0) for (let k = 0; k < 5; k++) inkShape(g, ellipse(p.x + Math.cos(k * 1.3) * 56, p.y + Math.sin(k * 1.3) * 36, 30 * care, 21 * care, 16), { fill: id === 'armpits' ? 0xffffff : 0xffd6ec, line: 4 });
      return;
    }
    const [x, y] = [p.x + (to![i]!.x - p.x) * far, p.y + (to![i]!.y - p.y) * far];
    drawFur(g, x, y, fur, time, id === 'armpits' ? 96 : 66);
    drawWax(g, x, y, share(c, 0, i));
    if (c.step > 0) drawStrip(g, x, y, share(c, 1, i), -0.5 * far);
  });
  if (home) (id === 'legs' ? sheep : bird)(g, guest.x, guest.y - (id === 'legs' ? 96 : 0), c.step > 0, time);
  if (id === 'arms' && !c.solved && c.step < 3) { for (const s of [-1, 1]) inkShape(g, ellipse(s * 62, 302, 28, 26, 20), { fill: fur, line: 7, shade: true, lit: 0.84 }); face(g, 0, 334, 1.8, 'calm', time); }
  if (c.solved) sparkles(g, 0, 420, time, 280);
}

/** A scar along some points; `kind` is what becomes of it, `null` nothing yet. */
function drawScar(g: Graphics, points: readonly Pt[], kind: number | null, done: number, k: number, skin: number): void {
  const line = smooth(points, false, 8);
  const pink = mix(skin, 0xd0304a, 0.62);
  const upTo = Math.round((line.length - 1) * done);
  const rest = kind === null ? line : line.slice(upTo);
  if (rest.length > 1) {
    for (let i = 0; i < rest.length; i += 6) { const [x, y] = rest[i]!; inkStroke(g, [[x - 5 * k, y - 25 * k], [x, y], [x + 5 * k, y + 25 * k]], 15 * k, pink, 0.5); }
    inkStroke(g, rest.filter((_, i) => i % 4 === 0 || i === rest.length - 1), 21 * k, pink, 0.7);
  }
  if (kind === null || upTo < 1) return;
  const part = line.slice(0, upTo + 1);
  const some = part.filter((_, i) => i % 4 === 0 || i === part.length - 1);
  if (kind === 0) return inkStroke(g, some, 12 * k, mix(skin, 0xffffff, 0.5), 0.6);
  if (kind === 1) {
    const zig = some.map(([x, y], i): Pt => [x + (i % 2 ? 16 : -16) * k, y + (i % 2 ? 42 : -42) * k]);
    for (const [w, color] of [[38, INK], [23, 0xffd21f]] as const) { g.moveTo(...zig[0]!); for (const q of zig.slice(1)) g.lineTo(...q); g.stroke({ width: w * k, color, join: 'miter', cap: 'round' }); }
  } else if (kind === 2) {
    some.forEach(([x, y], i) => { if (i % 2 === 0) inkShape(g, ellipse(x, y, 13 * k, 9 * k, 14), { fill: 0xff3d3d, line: 4 * k }); });
    const [sx, sy] = part[0]!;
    inkStroke(g, at([[-4, 0], [2, -36], [-2, -70]], sx, sy, k), 15 * k, 0x8a5a2b, 0.6);
    for (const a of [-2.7, -2, -1.1, -0.4]) inkStroke(g, at([[-2, -70], [Math.cos(a) * 32 - 2, -70 + Math.sin(a) * 26], [Math.cos(a) * 56 - 2, -60 + Math.sin(a) * 18]], sx, sy, k), 17 * k, 0x3fbf5a, 0.3);
    if (done === 1) { const [x, y] = part.at(-1)!; for (const s of [-1, 1]) inkStroke(g, at([[-28 * s, -28], [0, 0], [28 * s, 28]], x, y, k), 19 * k, INK, 0.8); for (const s of [-1, 1]) inkStroke(g, at([[-26 * s, -26], [0, 0], [26 * s, 26]], x, y, k), 10 * k, 0xff3d3d, 0.8); }
  } else {
    inkStroke(g, some, 44 * k, INK, 0.9);
    inkStroke(g, some, 33 * k, 0x57b8ff, 0.9);
    part.forEach(([x, y], i) => { if (i % 3 === 0) inkShape(g, wonkyBox(x - 5 * k, y + (i % 2 ? -17 : 1) * k, 10 * k, 16 * k, 2, 0), { fill: 0xffd21f, line: 3 * k }); });
    const [x, y] = part.at(-1)!;
    inkShape(g, wonkyBox(x - 19 * k, y - 23 * k, 38 * k, 46 * k, 9 * k, 1), { fill: 0xffd21f, line: 6 * k, shade: true, lit: 0.86 });
    inkShape(g, wonkyBox(x - 9 * k, y + 18 * k, 18 * k, 40 * k, 8 * k, 1), { fill: 0xffd21f, line: 5 * k });
  }
}
function drawBelly(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time } = m;
  const breath = Math.sin(time * 1.7) * 6;
  const shirt = shirtOf(m.state.head.look);
  g.rect(-1500, -200, 3000, 1500).fill(shirt);
  inkShape(g, ellipse(0, 430 + breath, 560, 360 + breath, 48), { fill: skin, line: 12, shade: true, lit: 0.95 });
  g.ellipse(20, 662, 24, 19).fill(shadeOf(skin, 0.5));
  const turnBy = c.step === 1 && !c.solved ? Math.sin(c.parts[0]! * 22) * 12 : 0;
  const points = SCAR_LINE.map(({ x, y }): Pt => [x + turnBy, y + breath * 0.4]);
  drawScar(g, points, c.picked[2] ?? null, share(c, 3) === 1 && c.solved ? 1 : c.step === 3 ? c.parts.filter((p) => p === 1).length / c.parts.length : 0, 1, skin);
  if (c.step === 0 && !c.solved) c.parts.forEach((s, i) => { const p = SCAR_LINE[i * 2]!; if (s > 0) for (let k = 0; k < 5; k++) inkShape(g, ellipse(p.x + Math.cos(k * 1.3) * 50, p.y + Math.sin(k * 1.3) * 36, 30 * s, 22 * s, 16), { fill: 0xffffff, line: 4 }); });
  if (c.solved) sparkles(g, 0, 420, time, 300);
}

const zoneCase = (m: Moment): ReadonlyCase | undefined => m.state.cases.find((c) => c.zone === m.state.zone);
/** How far beside the middle the head stands. */
const offOf = (m: Moment): number => { const c = zoneCase(m); const y = c && FOCUS[c.id as BeautyId]; return y === undefined ? 0 : -lean(m.state.head.look, y); };

export const BEAUTY_ART: ClinicArt = {
  shelf: 'Praxis Dr. Knautsch', listTitle: 'Bestellt wurde', cheers: ['Ganz du. Fast!', 'Knautschig!', 'Rechnung folgt!', 'Bitte lächeln!'], nextLabel: 'Weiter zum Nachtisch!',
  callAbove: 'Jetzt knautscht', callBelow: (other) => `${other} schreibt die Rechnung`,
  rings: ['original:2', 'monobrow:3'],
  toolNames: BEAUTY_TOOL_NAMES, sounds: BEAUTY_SOUNDS, tool: createBeautyTool,
  name: (c) => NAMES[c.id as BeautyId], complaint: (c) => COMPLAINTS[c.id as BeautyId], steps: (id) => STEPS[id as BeautyId], fact: (id) => FACTS[id as BeautyId],
  funny: (tool, id, n) => SPECIAL[`${tool}:${id}`] ?? FUNNY[n % FUNNY.length]!,
  overviewHint: 'Was darf es sein? Tipp auf einen Stern!', trickyHint: 'Welches Gerät hilft hier? Im Zweifel das teuerste.',
  headPlace: (zone, m) => (zone === null ? { x: 0, y: 0, scale: 0.42 } : HEAD_ZONES.includes(zone) ? { x: offOf(m), y: 0, scale: 1 } : null),
  mood: (m) => {
    const c = zoneCase(m);
    if (c && c.id === 'lift' && c.step === 3 && !c.solved) return 'giggle';
    // Whoever has just been tightened grins for the rest of the day, wide awake.
    if (caseOf(m.state, 'lift') && (m.dancing || c?.id === 'lift')) return 'calm';
    if (m.dancing) return 'happy';
    return c?.solved ? 'happy' : null;
  },
  warp: warpOf,
  waiting: (head, ids) => {
    const cases = ids.map((id): ReadonlyCase => ({ id, zone: '', variant: 0, step: 0, parts: [], pieces: [], value: 0, target: 0, answers: [], tray: [], picked: {}, solved: false }));
    return { warp: warpOf({ head, cases }), wear: (g, time) => wearAll(g, { head, cases }, time) };
  },
  wear: (g, m) => wearAll(g, m.state, m.time, m.state.zone === null ? 0 : offOf(m)),
  room: (g, half, color, zone) => {
    tiledRoom(g, half, color, zone === null ? 850 : 1200);
    if (zone !== null) return;
    // The doctor, painted by the doctor
    const x = -half + 170;
    inkShape(g, wonkyBox(x - 100, 270, 200, 250, 16, 5), { fill: 0xffc21a, line: 9, shade: true, lit: 0.95 });
    inkShape(g, wonkyBox(x - 76, 294, 152, 202, 9, 3), { fill: 0xd6f7ff, line: 6 });
    inkShape(g, ellipse(x, 400, 50, 62, 30), { fill: 0xffc9a3, line: 7, shade: true, lit: 0.9 });
    face(g, x, 392, 1.5, 'glad');
    inkStroke(g, [[x - 44, 352], [x, 326], [x + 48, 350]], 29, 0x4b3b7a, 0.3);
    inkShape(g, starPoly(x + 56, 316, 4, 26, 7), { fill: 0xffffff, line: 4 });
  },
  overview: (back, front, m) => {
    drawBody(back, front, m, { barefoot: true, plasters: false });
    const { skin, browColor } = m.state.head.look;
    const fur = mix(browColor, 0x6b4a2a, 0.35);
    for (const c of m.state.cases) {
      if (c.id === 'scar') drawScar(front, SCAR_LINE.map(({ x, y }): Pt => [x * 0.3, 548 + (y - 430) * 0.3]), c.solved ? c.picked[2] ?? 0 : null, c.solved ? 1 : 0, 0.42, skin);
      if (m.dancing || c.solved || total(c, 2) === 1) continue;
      if (c.id === 'legs') for (const [x, y] of [[-88, 720], [-96, 790], [-102, 850]] as const) drawTuft(front, x, y, fur, m.time);
      if (c.id === 'arms') for (const [x, y] of [[-190, 456], [-236, 512], [-268, 566]] as const) drawTuft(front, x, y, fur, m.time);
      if (c.id === 'armpits') for (const s of [-1, 1]) drawTuft(front, s * 142, 456, fur, m.time);
    }
  },
  near: (back, front, c, m) => {
    const { skin } = m.state.head.look;
    drawGlued(front, m.time);
    if (c.id in PLACES) return drawHairy(back, c, m, skin);
    if (c.id === 'scar') return drawBelly(back, c, m, skin);
    return c.solved ? sparkles(front, 0, 420, m.time, 320) : undefined;
  },
  tile: (g, c, i, x, y, m) => {
    if (c.id === 'nose') return drawNose(g, i, x + (i === 0 ? -14 : i === 2 ? -30 : 0), y + (i === 0 ? -36 : i === 2 ? -14 : 0), [0.42, 0.72, 0.5, 0.68][i]!, m.time);
    if (c.id === 'ears') { for (const s of [-1, 1]) drawEar(g, i, x + s * [14, 8, 12, 6][i]!, y + [26, 0, 42, 12][i]!, s, [0.36, 0.27, 0.32, 0.3][i]!, m.time); return; }
    const { skin } = m.state.head.look;
    g.circle(x, y, 50).fill(skin).stroke({ color: INK, width: 5 });
    drawScar(g, SCAR_LINE.map((p): Pt => [x + p.x * 0.19, y + (p.y - 430) * 0.19]), i, 1, 0.42, skin);
  },
  react: (event, fx, m) => {
    switch (event.type) {
      case 'splashed':
        if (event.id === 'lift') { fx.burst('star', 22, event.at.x, event.at.y, { speed: 800, life: 0.8 }); return CALLS.tight; }
        fx.burst('foam', 18, event.at.x, event.at.y, { speed: 600, life: 0.8, tint: 0xffc9a3 });
        return CALLS.dent;
      case 'slipped': {
        if (!['armpits', 'legs', 'arms', 'monobrow'].includes(event.id)) return null;
        glued = { at: m.time, x: m.state.tool.x, y: m.state.tool.y };
        return CALLS.stuck;
      }
      case 'toolTaken': return event.tool === 'stapler' ? CALLS.paper : event.tool === 'waxer' ? CALLS.hot : null;
      case 'picked': return event.id === 'nose' ? CALLS.noses[event.index]! : event.id === 'ears' ? CALLS.ears[event.index]! : event.id === 'scar' ? CALLS.scars[event.index]! : null;
      case 'touched':
        if (event.id === 'chin' && event.way === 'tap') { fx.burst('puff', 9, event.at.x, event.at.y + 40, { angle: Math.PI / 2, spread: 1.2, speed: 300, gravity: 0, life: 0.8, tint: 0xd9ff9a }); return CALLS.toot; }
        if (event.id === 'slipped' && event.way === 'tap') return CALLS.sneeze;
        return null;
      case 'partDone':
        if (event.tool === 'stapler') { fx.burst('star', 8, event.at.x, event.at.y, { speed: 520, life: 0.5 }); return CALLS.staple; }
        if (event.id === 'original' && event.way === 'pull') return CALLS.peeled[event.index]!;
        if (event.way === 'pull') { fx.burst('hair', 24, event.at.x, event.at.y, { speed: 620, life: 1.1, tint: mix(m.state.head.look.browColor, 0x6b4a2a, 0.35) }); return CALLS.rip[event.index % 3]!; }
        if (event.tool === 'net') return CALLS.caught;
        if (event.tool === 'powder') fx.burst('puff', 14, event.at.x, event.at.y, { speed: 280, gravity: -30, life: 0.9 });
        return null;
      default: return null;
    }
  },
};
function drawTuft(g: Graphics, x: number, y: number, color: number, time: number): void {
  for (let i = 0; i < 8; i++) { const [dx, dy] = [((i * 37) % 60) - 30, ((i * 23) % 40) - 20]; inkStroke(g, [[x + dx, y + dy + 6], [x + dx + 3, y + dy - 12], [x + dx + Math.sin(time * 2 + i) * 4, y + dy - 26]], 7, color, 0.2); }
}
