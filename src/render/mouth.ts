import { Container, Graphics } from 'pixi.js';
import type { Look } from '../core/look';
import type { ProblemId } from '../core/content';
import type { ReadonlyGameState } from '../core/game';
import { TOOTH_COUNT, mouthShape, toothBox } from '../core/geometry';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, outline, smooth, starPoly } from './ink';

const GUM = 0xff6f91;
const ENAMEL = 0xfffdf2;
const ENAMEL_SHADE = 0xc9d3f7;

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

class ToothView {
  readonly view = new Graphics();
  readonly germ = new Graphics();
  private key = '';

  constructor(readonly index: number, private readonly shape: Look['teeth']) {
    if (shape === 'crooked') this.view.rotation = [0.3, -0.24, 0.2, -0.32, 0.26, -0.18, 0.34, -0.28][index % 8]!;
    this.view.addChild(this.germ);
  }

  update(state: ReadonlyGameState, open: number, time: number, party: boolean): void {
    const tooth = state.teeth[this.index]!;
    const box = toothBox(this.index, open);
    this.view.position.set(box.x, box.y);
    const working = state.tool.working && state.tool.contact.kind === 'tooth' && state.tool.contact.tooth === this.index;
    this.view.x += working && state.tool.active === 'drill' ? Math.sin(time * 90) * 2 : 0;
    const key = `${tooth.problem}|${tooth.step}|${Math.round(tooth.progress * 24)}|${tooth.healed}|${party}`;
    if (key !== this.key) {
      this.key = key;
      this.draw(box.width, box.height, box.upper, tooth.step, tooth.progress, tooth.healed ? null : tooth.problem, tooth.healed || party);
    }
    this.germ.visible = tooth.problem === 'cavity' && !tooth.healed && tooth.step === 0;
    if (this.germ.visible) {
      const panic = working ? 60 : 5;
      this.germ.position.set(Math.sin(time * panic + this.index) * 2.5, Math.cos(time * panic * 0.8 + this.index) * 2);
      this.germ.scale.set(1 - tooth.progress * 0.6);
    }
  }

  private draw(w: number, h: number, upper: boolean, step: number, progress: number, problem: ProblemId | null, shiny: boolean): void {
    const g = this.view.clear();
    const [x, y] = [w / 2 - 2, h / 2];
    const f = upper ? 1 : -1; // gum side points up for upper teeth
    const lean = ((this.index * 37) % 7) - 3;
    const column = this.index % 8;
    const front = column === 3 || column === 4;
    const { shape } = this;
    const slim = shape === 'gappy' ? (front ? 0.64 : 0.82) : shape === 'crooked' ? 0.86 : 1;
    // Gap teeth move away from the centre, always inside their own box.
    const shift = shape === 'gappy' && front ? (column === 3 ? -1 : 1) * x * 0.34 : 0;
    const outer = shape === 'pointy' ? 0.5 : shape === 'square' ? 1 : 0.93;
    const tip = shape === 'pointy' ? 0.04 : shape === 'square' ? 0.8 : 0.4;
    const long = shape === 'bunny' ? (front && upper ? 1.3 : 0.74) : shape === 'crooked' ? 0.82 + ((this.index * 31) % 5) * 0.07 : 1;
    const body = smooth([
      [-x * 0.8, -y * f], [0, -y * 1.04 * f], [x * 0.8, -y * f], [x, -y * 0.2 * f], [x * outer, y * 0.78 * f],
      [x * tip, (y + lean * 0.5) * f], [-x * tip, (y - lean * 0.5) * f], [-x * outer, y * 0.8 * f], [-x, -y * 0.2 * f],
    ].map(([a, b]): Pt => [a! * slim + shift, b! * f > 0 ? b! * long : b!]), true, shape === 'square' ? 3 : 5);
    const sick = problem === 'cavity';
    const base = sick ? mix(0xffe58a, ENAMEL, step / 4) : ENAMEL;
    inkShape(g, body, { fill: base, shade: sick ? mix(0xd9a441, ENAMEL_SHADE, step / 4) : ENAMEL_SHADE, line: 4, lit: 0.8, anchor: [0.2, upper ? 0.35 : 0.3] });
    inkStroke(g, [[-x * 0.55, -y * 0.45], [-x * 0.6, 0], [-x * 0.5, y * 0.4]], 6, 0xffffff);
    if (shiny) {
      g.poly(flat(starPoly(x * 0.35, -y * 0.3, 4, 13, 3.5))).fill(0xffffff);
      g.poly(flat(starPoly(-x * 0.3, y * 0.35, 4, 8, 2.5))).fill(0xffffff);
    }
    this.germ.clear();
    if (sick) this.drawHole(g, w, step, progress);
    if (problem === 'plaque') this.drawPlaque(g, x, y, f, step, progress);
  }

  /** Sticky yellow film with sweets stuck in it, then foam that is washed away. */
  private drawPlaque(g: Graphics, x: number, y: number, f: number, step: number, progress: number): void {
    if (step === 0) {
      const s = 1 - progress * 0.75;
      const slime = smooth([[-x * 0.95, -y * 0.75], [0, -y * 0.85], [x * 0.95, -y * 0.75], [x * 0.92, y * 0.2], [x * 0.55, y * 0.62], [x * 0.25, y * 0.15], [-x * 0.1, y * 0.75], [-x * 0.45, y * 0.2], [-x * 0.8, y * 0.5]]
        .map(([a, b]): Pt => [a! * s, (b! * s - y * 0.6 * (1 - s)) * f]), true, 5);
      inkShape(g, slime, { fill: 0xd6dc2c, line: 3.5, shade: 0x9fa51a, lit: 0.82 });
      inkStroke(g, [[-x * 0.5 * s, -y * 0.55 * f], [-x * 0.1 * s, -y * 0.6 * f]], 5, 0xf9ffb0, 0.3);
      if (progress < 0.6) {
        g.circle(x * 0.35, -y * 0.3 * f, 5).fill(0xff3d8b).stroke({ color: INK, width: 2 });
        g.circle(-x * 0.35, -y * 0.05 * f, 4).fill(0x3a7bff).stroke({ color: INK, width: 2 });
      }
      return;
    }
    for (let i = 0; i < 9; i++) {
      if (i / 9 < progress) continue;
      g.circle(Math.cos(i * 2.4) * x * 0.65, Math.sin(i * 2.4) * y * 0.65, 7 + (i % 3) * 2).fill(0xffffff).stroke({ color: 0x8fb4ff, width: 2 });
    }
  }

  private drawHole(g: Graphics, w: number, step: number, progress: number): void {
    const r = w * 0.31;
    const hole = (scale: number): Pt[] =>
      smooth([[-r, -2], [-r * 0.6, -r * 0.9], [r * 0.2, -r * 0.75], [r * 0.95, -r * 0.5], [r * 0.8, r * 0.5], [r * 0.1, r], [-r * 0.75, r * 0.7]].map(([a, b]): Pt => [a! * scale, b! * scale]), true, 5);
    if (step === 0) {
      g.poly(flat(hole(1.45 - progress * 0.35))).fill(0xa8742c);
      g.poly(flat(hole(1.15 - progress * 0.1))).fill(0x5c3414);
      inkStroke(g, [[r, -r * 0.6], [r * 1.25, -r * 1.1], [r * 1.1, -r * 1.5]], 3.5);
      // The germ living in the hole.
      const m = this.germ;
      inkShape(m, smooth([[-r * 0.8, r * 0.3], [-r * 0.6, -r * 0.6], [-r * 0.2, -r * 0.35], [r * 0.15, -r * 0.85], [r * 0.4, -r * 0.3], [r * 0.8, -r * 0.45], [r * 0.75, r * 0.5], [0, r * 0.75]], true, 4), { fill: 0x9be02b, line: 3, shade: true, lit: 0.82 });
      m.circle(-r * 0.28, -r * 0.05, r * 0.24).circle(r * 0.32, -r * 0.08, r * 0.29).fill(0xffffff).stroke({ color: INK, width: 1.5 });
      m.circle(-r * 0.22, 0, r * 0.1).circle(r * 0.28, 0, r * 0.12).fill(INK);
      m.poly([-r * 0.3, r * 0.3, r * 0.4, r * 0.28, r * 0.05, r * 0.52]).fill(INK);
      return;
    }
    g.poly(flat(outline(hole(1), 3.5, true))).fill(INK);
    g.poly(flat(hole(1))).fill(0xd9b98a);
    g.poly(flat(hole(0.72))).fill(0xb98f5e);
    if (step === 1) {
      // Drilling dust that is washed away.
      for (let i = 0; i < 7; i++) {
        if (i / 7 < progress) continue;
        const a = i * 2.4;
        g.circle(Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, 3 + (i % 3)).fill(i % 2 ? 0x7a4a1e : 0xf3e3bd);
      }
    } else if (step === 2) {
      for (let i = 0; i < 5; i++) {
        if (i / 5 < progress) continue;
        const a = i * 1.7 + 0.5;
        g.ellipse(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, 4, 5.5).fill(0x39b6ff);
        g.circle(Math.cos(a) * r * 0.7 - 1, Math.sin(a) * r * 0.7 - 2, 1.5).fill(0xffffff);
      }
    } else if (step === 3 && progress > 0) {
      const s = 0.25 + progress * 0.8;
      inkShape(g, hole(s), { fill: 0xffffff, shade: 0xbfe9ff, line: 2, lit: 0.75 });
    }
  }
}

/** Opening as it is drawn; the party grin chews although the mouth counts as closed. */
export function visibleOpen(state: ReadonlyGameState, time: number): number {
  if (state.phase !== 'party') return state.patient.mouthOpen;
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
  private shapeKey = '';

  constructor(private readonly lipColor: number, toothShape: Look['teeth'], tilt: number) {
    this.teeth = Array.from({ length: TOOTH_COUNT }, (_, i) => new ToothView(i, toothShape));
    this.line.pivot.set(0, 556);
    this.line.position.set(0, 556);
    this.line.rotation = tilt;
    const lower = this.teeth.slice(8).map((t) => t.view);
    const upper = this.teeth.slice(0, 8).map((t) => t.view);
    this.inside.addChild(this.cavity, this.tongue, this.gumsLower, ...lower, this.pool, this.gumsUpper, ...upper);
    this.inside.mask = this.mask;
    this.view.addChild(this.lips, this.inside, this.mask, this.line, this.tongueFront, this.drool);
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
      this.drawTongue(open, p.tongueOut, time);
      this.drawPool(open, p.saliva, time);
    }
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

  private drawTongue(open: number, out: number, time: number): void {
    const m = mouthShape(open);
    const wave = Math.sin(time * 2.2) * 4;
    const g = this.tongue.clear();
    const y = m.bottomY - 40;
    const lift = 92 * open;
    const back = smooth([[-150, y + 50], [-128, y - lift * 0.55], [-60, y - lift - wave], [0, y - lift * 0.86], [60, y - lift + wave], [128, y - lift * 0.55], [150, y + 50]], true, 6);
    inkShape(g, back, { fill: 0xff4f7e, line: 5, shade: 0xd42a63, lit: 0.88, anchor: [0.4, 0.2] });
    inkStroke(g, [[0, y - lift * 0.72], [2 + wave * 0.4, y - lift * 0.3], [0, y + 20]], 7, 0xb81d55);
    const f = this.tongueFront.clear();
    if (out <= 0.05) return;
    const top = m.bottomY - 95;
    const end = m.bottomY - 30 + out * 92;
    const sway = Math.sin(time * 3) * 7 * out;
    const tongue = smooth([[-104, top], [0, top - 26], [104, top], [112 + sway * 0.4, (top + end) / 2], [72 + sway, end - 12], [sway, end + 6], [-72 + sway, end - 12], [-112 + sway * 0.4, (top + end) / 2]], true, 7);
    inkShape(f, tongue, { fill: 0xff5f8a, line: 6, shade: 0xd42a63, lit: 0.87, anchor: [0.35, 0.2] });
    inkStroke(f, [[0, top + 4], [sway * 0.4, (top + end) / 2], [sway * 0.8, end - 34]], 9, 0xb81d55);
    for (let i = 0; i < 6; i++) f.circle(((i * 41) % 130) - 62 + sway * 0.5, top + 30 + ((i * 29) % 70) * out, 4).fill(0xffa0ba);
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
