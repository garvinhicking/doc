import { Container, Graphics } from 'pixi.js';
import type { Look } from '../core/look';
import type { ReadonlyGameState } from '../core/game';
import { LIPS, TONGUE, TOOTH_COUNT, mouthShape, toothBox } from '../core/geometry';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, outline, smooth, starPoly } from './ink';
import { ToothView } from './tooth';

const GUM = 0xff6f91;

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

  constructor(private lipColor: number, toothShape: Look['teeth'], tilt: number) {
    this.teeth = Array.from({ length: TOOTH_COUNT }, (_, i) => new ToothView(i, toothShape));
    this.line.pivot.set(0, 556);
    this.line.position.set(0, 556);
    this.line.rotation = tilt;
    const lower = this.teeth.slice(8).map((t) => t.view);
    const upper = this.teeth.slice(0, 8).map((t) => t.view);
    this.inside.addChild(this.cavity, this.tongue, this.gumsLower, ...lower, this.pool, this.gumsUpper, ...upper);
    this.inside.mask = this.mask;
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
    this.updateLips(state.teeth[LIPS]!, open, smile);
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

  private drawClosed(mood: string): void {
    const g = this.line.clear();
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
    const curve = curves[mood] ?? curves.calm!;
    inkStroke(g, curve, 30, INK, 0.45);
    inkStroke(g, curve, 18, this.lipColor, 0.35);
    inkStroke(g, curve, 7, INK, 0.5);
    inkStroke(g, [[-34, y + 44], [0, y + 50], [34, y + 43]], 7, INK, 0.2);
    for (const s of [-1, 1]) {
      const end = curve[s < 0 ? 0 : curve.length - 1]!;
      inkStroke(g, [[end[0] + s * 3, end[1] - 15], [end[0] + s * 13, end[1]], [end[0] + s * 3, end[1] + 15]], 8, INK, 0.2);
    }
  }

  /** Cracks and flakes along the lips, a shine once healed. */
  private updateLips(lips: ReadonlyGameState['teeth'][number], open: number, smile: number): void {
    if (!lips.problem) return;
    const { problem, step, progress, healed } = lips;
    const key = `${open.toFixed(3)}|${smile.toFixed(2)}|${step}|${Math.round(progress * 30)}|${healed}`;
    if (key === this.soreKey) return;
    this.soreKey = key;
    const g = this.sore.clear();
    const wide = open > 0.05;
    const ring = wide ? outline(mouthPoly(open, smile), 9) : [];
    const at = (t: number): Pt => (wide ? ring[Math.floor((((t % 1) + 1) % 1) * ring.length)]! : [-106 + Math.abs(((t * 2) % 2) - 1) * 212, 552 + (t > 0.5 ? 7 : -3)]);
    if (healed) {
      for (const t of [0.12, 0.3, 0.62, 0.8]) inkStroke(g, [at(t - 0.022), at(t), at(t + 0.022)], 7, 0xffffff, 0.2);
      return;
    }
    const balm = problem === 'dryLips' || step === 1;
    const left = balm ? 1 - progress : 1;
    const count = 22;
    for (let i = 0; i < count; i++) {
      if (i / count >= left) {
        inkStroke(g, [at(i / count), at((i + 0.7) / count)], 9, 0xff9ac4, 0.8);
        continue;
      }
      const [x, y] = at(i / count);
      inkStroke(g, [at(i / count), at((i + 0.8) / count)], 13, 0xe9c9b4, 0.7);
      inkStroke(g, [[x - 3, y - 11], [x + 4, y - 2], [x - 3, y + 3], [x + 3, y + 12]], 4.5, 0x8c1d3a, 0.4);
    }
    if (problem !== 'chappedLips' || step > 0) return;
    for (let i = 0; i < 11; i++) {
      if (i / 11 < progress) continue;
      const [x, y] = at(i / 11 + 0.03);
      const s = i % 2 ? 1 : -1;
      inkShape(g, [[x - 9, y - 3], [x + 9, y - 4], [x + 13 * s, y + 13], [x + 3 * s, y + 20]], { fill: 0xfff0dc, line: 3 });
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
