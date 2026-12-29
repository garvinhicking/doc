import { Container, Graphics } from 'pixi.js';
import { type Look, isAnimal } from '../core/look';
import { type ReadonlyGameState, glowingTooth } from '../core/game';
import { LIPS, TONGUE, TOOTH_COUNT, mouthShape, toothBox } from '../core/geometry';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, outline, smooth, starPoly } from './ink';
import type { Enamel } from './enamel';
import { ToothView } from './tooth';

const GUM = 0xff6f91;
export const lipColorOf = (look: Look): number => look.makeup?.lipstick ?? (isAnimal(look) ? mix(look.skin, 0x4a1838, 0.55) : mix(look.skin, 0xe0455f, 0.5));

function mouthPoly(open: number, smile: number): Pt[] {
  const m = mouthShape(open);
  const w = m.halfWidth * (1 + smile * 0.1);
  const c = m.cornerY - smile * 46;
  const t = m.topY + smile * 26;
  return smooth([
    [-w, c], [-w * 0.84, t + (c - t) * 0.4], [-w * 0.42, t + 2], [0, t + 9], [w * 0.42, t + 2], [w * 0.84, t + (c - t) * 0.4],
    [w, c], [w * 0.88, c + (m.bottomY - c) * 0.55], [w * 0.5, m.bottomY - 9], [0, m.bottomY + smile * 14],
    [-w * 0.5, m.bottomY - 9], [-w * 0.88, c + (m.bottomY - c) * 0.55],
  ]);
}

/** Opening as it is drawn; the party grin chews although the mouth counts as closed. */
export function visibleOpen(state: ReadonlyGameState, time: number): number {
  if (state.phase !== 'party') {
    const { mouthOpen, look, quirkUntil } = state.patient;
    // A lion opens wider than anyone else, but only to roar.
    const left = look.guise === 'lion' ? quirkUntil - state.time : 0;
    return left > 0 ? Math.max(mouthOpen, Math.min(1, left * 4, (1.3 - left) * 6) * (1.16 + Math.sin(time * 40) * 0.05)) : mouthOpen;
  }
  const partyIn = Math.min(1, Math.max(0, (state.time - state.partyAt) * 3));
  return Math.max(state.patient.mouthOpen, (0.3 + Math.abs(Math.sin(time * 6)) * 0.22) * partyIn);
}

export class MouthView {
  readonly view = new Container();
  private readonly lips = new Graphics();
  private readonly cavity = new Graphics();
  private readonly gumsLower = new Graphics();
  private readonly gumsUpper = new Graphics();
  /** The swollen, glowing gum of the tooth that comes next. It lies in front of beard, lip and saliva, which hide the real gum. */
  readonly glow = new Container();
  private readonly halo = new Graphics();
  private readonly pad = new Graphics();
  private readonly light = new Graphics();
  private glowKey = '';
  private readonly tongue = new Graphics();
  private readonly tongueFront = new Graphics();
  private readonly pool = new Graphics();
  private readonly drool = new Graphics();
  private readonly line = new Graphics();
  private readonly mask = new Graphics();
  private readonly inside = new Container();
  private readonly teeth: ToothView[];
  private readonly sore = new Graphics();
  /** The dog's tongue never rests. */
  panting = false;
  private shapeKey = '';
  private soreKey = '';

  constructor(private lipColor: number, toothShape: Look['teeth'], tilt: number, enamel: Enamel) {
    this.teeth = Array.from({ length: TOOTH_COUNT }, (_, i) => new ToothView(i, toothShape, enamel));
    this.line.pivot.set(0, 556);
    this.line.position.set(0, 556);
    this.line.rotation = tilt;
    const lower = this.teeth.slice(8).map((t) => t.view);
    const upper = this.teeth.slice(0, 8).map((t) => t.view);
    this.inside.addChild(this.cavity, this.tongue, this.gumsLower, ...lower, this.pool, this.gumsUpper, ...upper);
    this.inside.mask = this.mask;
    this.glow.addChild(this.halo, this.pad, this.light);
    this.view.addChild(this.lips, this.inside, this.mask, this.line, this.sore, this.tongueFront, this.drool);
  }

  tintLips(color: number): void {
    if (color === this.lipColor) return;
    this.lipColor = color;
    this.shapeKey = '';
  }

  update(state: ReadonlyGameState, time: number): void {
    const p = state.patient;
    const party = state.phase === 'party';
    const partyIn = party ? Math.min(1, Math.max(0, (state.time - state.partyAt) * 3)) : 0;
    const open = visibleOpen(state, time);
    const smile = party ? partyIn : p.mood === 'tickled' && open > 0.3 ? 0.4 : 0;
    const visible = open > 0.05;
    this.lips.visible = this.inside.visible = visible;
    this.line.visible = !visible;
    const key = `${open.toFixed(3)}|${smile.toFixed(2)}|${p.mood}`;
    if (key !== this.shapeKey) {
      this.shapeKey = key;
      if (visible) this.drawOpen(open, smile);
      else this.drawClosed(p.mood);
    }
    if (visible) {
      for (const tooth of this.teeth) tooth.update(state, open, time, party);
      this.drawTongue(open, p.tongueOut, time, state.teeth[TONGUE]!);
      this.drawPool(open, p.saliva, time);
    }
    this.drawGlow(state, visible ? glowingTooth(state) : null, open, time);
    this.updateLips(state.teeth[LIPS]!, open, smile, p.mood);
    this.tongueFront.visible = visible && p.tongueOut > 0.05;
    this.drawDrool(open, p.drooling, time);
  }

  private drawOpen(open: number, smile: number): void {
    const poly = mouthPoly(open, smile);
    const lipPoly = outline(poly, 17);
    this.lips.clear();
    inkShape(this.lips, lipPoly, { fill: this.lipColor, line: 6 });
    this.lips.poly(flat(outline(poly, 6, true))).fill(INK);
    const m = mouthShape(open);
    inkStroke(this.lips, [[-60, m.bottomY + 15], [-10, m.bottomY + 19], [40, m.bottomY + 16]], 6, mix(this.lipColor, 0xffffff, 0.6));
    this.mask.clear().poly(flat(poly)).fill(0xffffff);

    const c = this.cavity.clear();
    c.poly(flat(poly)).fill(0x7d1540);
    const mid = (m.topY + m.bottomY) / 2;
    const h = (m.bottomY - m.topY) / 2;
    c.poly(flat(ellipse(0, mid - h * 0.05, m.halfWidth * 0.62, h * 0.72))).fill(0x4f0a30);
    c.poly(flat(ellipse(0, mid - h * 0.12, m.halfWidth * 0.38, h * 0.48))).fill(0x2a0420);
    if (open > 0.5) {
      const uy = mid - h * 0.42;
      inkShape(c, smooth([[-9, uy - 30], [9, uy - 30], [15, uy + 6], [0, uy + 24], [-15, uy + 6]], true, 5), { fill: 0xff5b86, line: 4, shade: true, lit: 0.75 });
    }
    const gum = (g: Graphics, upper: boolean): void => {
      const first = upper ? 0 : 8;
      const edge: Pt[] = Array.from({ length: 8 }, (_, i): Pt => {
        const b = toothBox(first + i, open);
        return [b.x, upper ? b.y - b.height / 2 + 13 : b.y + b.height / 2 - 12];
      });
      const far = upper ? -90 : 90;
      const band: Pt[] = [[-250, edge[0]![1] + (upper ? 14 : -10)], ...edge, [250, edge[7]![1] + (upper ? 14 : -10)]];
      const shape = [...smooth(band, false, 5), [260, edge[7]![1] + far] as Pt, [-260, edge[0]![1] + far] as Pt];
      g.clear();
      inkShape(g, shape, { fill: GUM, line: 4 });
      inkStroke(g, edge.map(([x, y]): Pt => [x, y + (upper ? -10 : 9)]), 5, 0xffa9bd, 0.6);
    };
    gum(this.gumsUpper, true);
    gum(this.gumsLower, false);
  }

  /** Once a second it gets brighter and a little bigger, and it never goes out. */
  private drawGlow(state: ReadonlyGameState, tooth: number | null, open: number, time: number): void {
    this.glow.visible = tooth !== null;
    if (tooth === null) return;
    // Sore gum is what has to be treated, so it stays in sight and only gets a glowing rim.
    const sore = state.teeth[tooth]!.problem === 'gums' && state.teeth[tooth]!.step === 0;
    const key = `${tooth}|${open.toFixed(3)}|${sore}`;
    if (key !== this.glowKey) {
      this.glowKey = key;
      const { x, y, width, height, upper } = toothBox(tooth, open);
      const f = upper ? -1 : 1;
      const w = width / 2 + 10;
      // Its middle lies on the neck of the tooth, so it grows from there.
      this.glow.position.set(x, y + f * (height / 2 - 4));
      const at = (points: readonly Pt[]): Pt[] => points.map(([a, b]): Pt => [a * w, b * f]);
      const gum = smooth(at([[-1, -20], [-0.6, -5], [0, 1], [0.6, -5], [1, -20], [1.12, 6], [0.72, 25], [0, 32], [-0.72, 25], [-1.12, 6]]), true, 5);
      this.halo.clear();
      if (!sore) for (const [grow, alpha] of [[40, 0.16], [28, 0.24], [16, 0.4]] as const) this.halo.ellipse(0, (16 + grow * 0.3) * f, w + grow * 0.9, 18 + grow * 0.8).fill({ color: 0xfff04a, alpha });
      this.pad.clear();
      this.light.clear();
      if (sore) {
        const rim = flat(ellipse(0, 6 * f, w + 17, 40, 34));
        this.pad.poly(rim).stroke({ color: INK, width: 15 }).poly(rim).stroke({ color: 0xff8a1f, width: 8 });
        this.light.poly(rim).stroke({ color: 0xfff86b, width: 8 });
      } else {
        inkShape(this.pad, gum, { fill: 0xff4f86, line: 5, shade: 0xd42a63, lit: 0.85 });
        this.light.poly(flat(gum)).fill(0xfff86b);
        inkStroke(this.light, at([[-0.62, 12], [-0.3, 20], [0.1, 22]]), 6, 0xffffff, 0.6);
      }
    }
    const pulse = 0.5 + 0.5 * Math.sin(time * Math.PI * 2);
    this.light.alpha = pulse * 0.92;
    this.halo.alpha = 0.45 + pulse * 0.55;
    this.halo.scale.set(0.9 + pulse * 0.2);
    this.glow.scale.set(0.97 + pulse * 0.09);
  }

  /** The closed mouth for every mood. */
  private curveOf(mood: string): Pt[] {
    const y = 556;
    const w = 118;
    const curves: Record<string, Pt[]> = {
      calm: [[-w, y - 8], [-w * 0.4, y + 8], [w * 0.4, y + 10], [w, y - 14]],
      relieved: [[-w * 1.2, y - 26], [-w * 0.5, y + 16], [w * 0.5, y + 16], [w * 1.2, y - 26]],
      tickled: [[-w * 1.2, y - 30], [-w * 0.5, y + 18], [w * 0.5, y + 18], [w * 1.2, y - 30]],
      scared: [[-w, y + 8], [-w * 0.66, y - 9], [-w * 0.33, y + 9], [0, y - 9], [w * 0.33, y + 9], [w * 0.66, y - 9], [w, y + 8]],
      sad: [[-w, y + 24], [-w * 0.4, y - 8], [w * 0.4, y - 8], [w, y + 24]],
      angry: [[-w, y + 18], [-w * 0.3, y - 6], [w * 0.4, y - 2], [w, y + 22]],
    };
    return curves[mood] ?? curves.calm!;
  }

  private drawClosed(mood: string): void {
    const g = this.line.clear();
    const y = 556;
    const curve = this.curveOf(mood);
    inkStroke(g, curve, 30, INK, 0.45);
    inkStroke(g, curve, 18, this.lipColor, 0.35);
    inkStroke(g, curve, 7, INK, 0.5);
    inkStroke(g, [[-34, y + 44], [0, y + 50], [34, y + 43]], 7, INK, 0.2);
    for (const s of [-1, 1]) {
      const end = curve[s < 0 ? 0 : curve.length - 1]!;
      inkStroke(g, [[end[0] + s * 3, end[1] - 15], [end[0] + s * 13, end[1]], [end[0] + s * 3, end[1] + 15]], 8, INK, 0.2);
    }
  }

  /** Dry skin that peels off right on the lips, a shine once healed. */
  private updateLips(lips: ReadonlyGameState['teeth'][number], open: number, smile: number, mood: string): void {
    if (!lips.problem) return;
    const { problem, step, progress, healed } = lips;
    const wide = open > 0.05;
    const key = `${open.toFixed(3)}|${smile.toFixed(2)}|${wide ? '' : mood}|${step}|${Math.round(progress * 60)}|${healed}`;
    if (key === this.soreKey) return;
    this.soreKey = key;
    const g = this.sore.clear();
    // A closed mouth is tilted, and its lips follow the mood.
    const { pivot, position, rotation } = this.line;
    this.sore.pivot.set(wide ? 0 : pivot.x, wide ? 0 : pivot.y);
    this.sore.position.set(wide ? 0 : position.x, wide ? 0 : position.y);
    this.sore.rotation = wide ? 0 : rotation;
    // Exactly the middle of the lips as they are drawn: between the opening and their outer edge.
    const inner = wide ? mouthPoly(open, smile) : [];
    const outer = wide ? outline(inner, 17) : [];
    const path: Pt[] = wide ? inner.map(([x, y], i): Pt => [(x * 0.42 + outer[i]![0] * 0.58), (y * 0.42 + outer[i]![1] * 0.58)]) : smooth(this.curveOf(mood), false, 8);
    if (wide) path.push(path[0]!);
    const far = [0];
    for (let i = 1; i < path.length; i++) far.push(far[i - 1]! + Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]));
    const total = far.at(-1)!;
    /** Place and direction, evenly along the lips. */
    const at = (t: number): { x: number; y: number; turn: number } => {
      const d = Math.min(0.9999, Math.max(0, t)) * total;
      const i = Math.max(1, far.findIndex((v) => v > d));
      const [a, b] = [path[i - 1]!, path[i]!];
      const k = (d - far[i - 1]!) / Math.max(0.001, far[i]! - far[i - 1]!);
      return { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, turn: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    };
    const shape = (t: number, k: number, points: readonly (readonly [number, number])[]): Pt[] => {
      const { x, y, turn } = at(t);
      const [c, n] = [Math.cos(turn) * k, Math.sin(turn) * k];
      return points.map(([u, v]): Pt => [x + u * c - v * n, y + u * n + v * c]);
    };
    if (healed) {
      for (const t of [0.12, 0.3, 0.62, 0.8]) inkStroke(g, [0, 0.012, 0.024].map((d): Pt => { const p = at(t + d); return [p.x, p.y]; }), 7, 0xffffff, 0.2);
      return;
    }
    const balm = problem === 'dryLips' || step === 1;
    const count = wide ? 26 : 9;
    // Pale and dull all over, balm brings the colour back bit by bit.
    for (let i = 0; i < count; i++) {
      const dry = balm ? Math.min(1, Math.max(0, (i + 1) - progress * count)) : 1;
      const dull = [0, 0.35, 0.7, 1.05].map((d): Pt => { const p = at((i + d) / count); return [p.x, p.y]; });
      if (dry < 1) inkStroke(g, dull, 9, 0xff9ac4, 0.8);
      if (dry > 0) inkStroke(g, dull, (wide ? 12 : 13) * dry, mix(this.lipColor, 0xf6dfd0, 0.55), 0.8);
    }
    const loose = problem === 'chappedLips' && step === 0 ? 1 - progress : balm && problem === 'dryLips' ? (1 - progress) * 0.55 : 0;
    const flakes = wide ? 22 : 8;
    for (let i = 0; i < flakes; i++) {
      const left = Math.min(1, Math.max(0, loose * flakes - ((i * 7) % flakes)));
      if (left <= 0) continue;
      const t = (i + 0.5 + Math.sin(i * 5.3) * 0.25) / flakes;
      const k = (0.62 + ((i * 37) % 10) / 22) * (0.35 + left * 0.65) * (i % 2 ? 1 : -1);
      // The raw place below, and the skin that comes off with a curled corner.
      g.poly(flat(shape(t, k, [[-10, -4], [2, -7], [12, -3], [9, 5], [-4, 7], [-12, 3]]))).fill(mix(this.lipColor, 0xb01238, 0.55));
      inkShape(g, shape(t, k, [[-11, -6], [-3, -9], [4, -6], [13, -8], [15, 0], [8, 3], [10, 9], [1, 6], [-5, 10], [-8, 4], [-14, 3]]), { fill: 0xfbe6d8, line: 2 });
      g.poly(flat(shape(t, k, [[8, 3], [10, 9], [1, 6]]))).fill(0xe2b79f);
    }
  }

  /** Green fur with little mushrooms, then foam. */
  private drawCoat(g: Graphics, tongue: ReadonlyGameState['teeth'][number], cx: number, top: number, bottom: number, width: number, time: number): void {
    if (tongue.problem !== 'coatedTongue' || tongue.healed) return;
    const h = bottom - top;
    const spots: Pt[] = [[-0.55, 0.25], [0.5, 0.2], [0, 0.3], [-0.3, 0.55], [0.4, 0.58], [0.05, 0.78], [-0.6, 0.7], [0.65, 0.42]];
    const left = tongue.step === 0 ? 1 - tongue.progress : 0;
    spots.forEach(([a, b], i) => {
      const x = cx + a * width;
      const y = top + b * h;
      if (i / spots.length < left) {
        inkShape(g, starPoly(x, y, 9, 28 + (i % 3) * 5, 20, i), { fill: i % 2 ? 0xd9e8a0 : 0xb9d66a, line: 3.5, shade: true, lit: 0.8 });
        if (i % 3 === 0) {
          const sway = Math.sin(time * 3 + i) * 2;
          inkStroke(g, [[x, y + 6], [x + sway, y - 8]], 8, 0xffffff, 0.9);
          inkShape(g, smooth([[x - 15 + sway, y - 7], [x + sway, y - 25], [x + 15 + sway, y - 7]], true, 5), { fill: 0xff4a5e, line: 3 });
          g.circle(x - 4 + sway, y - 14, 2.6).circle(x + 5 + sway, y - 12, 2).fill(0xffffff);
        }
      } else if (tongue.step === 1 && i / spots.length >= tongue.progress) g.circle(x, y, 15 + (i % 3) * 4).fill(0xffffff).stroke({ color: 0x8fb4ff, width: 3 });
    });
  }

  private drawTongue(open: number, out: number, time: number, state: ReadonlyGameState['teeth'][number]): void {
    const m = mouthShape(open);
    const wave = Math.sin(time * 2.2) * 4;
    const g = this.tongue.clear();
    const y = m.bottomY - 40;
    const lift = 92 * open;
    const back = smooth([[-150, y + 50], [-128, y - lift * 0.55], [-60, y - lift - wave], [0, y - lift * 0.86], [60, y - lift + wave], [128, y - lift * 0.55], [150, y + 50]], true, 6);
    inkShape(g, back, { fill: 0xff4f7e, line: 5, shade: 0xd42a63, lit: 0.88, anchor: [0.4, 0.2] });
    inkStroke(g, [[0, y - lift * 0.72], [2 + wave * 0.4, y - lift * 0.3], [0, y + 20]], 7, 0xb81d55);
    this.drawCoat(g, state, 0, y - lift, y + 26, 120, time);
    const f = this.tongueFront.clear();
    if (out <= 0.05) return;
    const top = m.bottomY - 95;
    const end = m.bottomY - 30 + out * (92 + (this.panting ? 18 + Math.sin(time * 17) * 20 : 0));
    const sway = Math.sin(time * 3) * 7 * out;
    const tongue = smooth([[-104, top], [0, top - 26], [104, top], [112 + sway * 0.4, (top + end) / 2], [72 + sway, end - 12], [sway, end + 6], [-72 + sway, end - 12], [-112 + sway * 0.4, (top + end) / 2]], true, 7);
    inkShape(f, tongue, { fill: 0xff5f8a, line: 6, shade: 0xd42a63, lit: 0.87, anchor: [0.35, 0.2] });
    inkStroke(f, [[0, top + 4], [sway * 0.4, (top + end) / 2], [sway * 0.8, end - 34]], 9, 0xb81d55);
    for (let i = 0; i < 6; i++) f.circle(((i * 41) % 130) - 62 + sway * 0.5, top + 30 + ((i * 29) % 70) * out, 4).fill(0xffa0ba);
    this.drawCoat(f, state, sway * 0.5, top, end, 88, time);
  }

  private drawPool(open: number, saliva: number, time: number): void {
    const g = this.pool.clear();
    if (saliva < 0.12 || open < 0.4) return;
    const m = mouthShape(open);
    const y = m.bottomY - 8 - saliva * 52;
    const surface = Array.from({ length: 13 }, (_, i): Pt => [-210 + i * 35, y + Math.sin(i * 1.3 + time * 3) * 4 + (((i - 6) / 6) ** 2) * -16]);
    g.poly(flat([...surface, [230, m.bottomY + 40], [-230, m.bottomY + 40]])).fill({ color: 0x9be7ff, alpha: 0.62 });
    inkStroke(g, surface.slice(2, 11), 5, 0xffffff, 0.2);
    for (let i = 0; i < 4; i++) {
      const phase = (time * 0.5 + i * 0.27) % 1;
      g.circle(-120 + i * 78, y + 22 - phase * 16, 4 + phase * 6).stroke({ color: 0xffffff, width: 3, alpha: 1 - phase });
    }
  }

  private drawDrool(open: number, on: boolean, time: number): void {
    const g = this.drool.clear();
    if (!on || open < 0.3) return;
    const m = mouthShape(open);
    for (const [x, speed, seed] of [[126, 0.31, 0.1], [-158, 0.19, 0.6]] as const) {
      const phase = (time * speed + seed) % 1;
      const y0 = m.bottomY - 22 + (Math.abs(x) - 118) * -0.7;
      const len = 30 + Math.min(phase / 0.75, 1) ** 2 * 88;
      const fall = phase > 0.75 ? ((phase - 0.75) * 4) ** 2 * 160 : 0;
      const strand = smooth([[x - 34, y0 - 4], [x + 28, y0 - 6], [x + 15, y0 + 12], [x + 9 + Math.sin(time * 4) * 3, y0 + len * 0.55], [x + 8, y0 + len * 0.75], [x - 8, y0 + len * 0.75], [x - 7 + Math.sin(time * 4) * 3, y0 + len * 0.55], [x - 15, y0 + 16]], true, 5);
      inkShape(g, strand, { fill: 0xb8f0ff, line: 4 });
      const drop = smooth([[x, y0 + len * 0.66 + fall], [x + 17, y0 + len + fall], [x + 2, y0 + len + 20 + fall], [x - 17, y0 + len + fall]], true, 5);
      inkShape(g, drop, { fill: 0xb8f0ff, line: 4 });
      g.ellipse(x - 4, y0 + len + fall, 3, 6).fill(0xffffff);
    }
  }
}
