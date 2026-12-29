import { Container, Graphics } from 'pixi.js';
import type { ProblemId } from '../core/content';
import type { ReadonlyGameState } from '../core/game';
import { MOUTH, toFace, toothBox } from '../core/geometry';
import type { Look } from '../core/look';
import { type Enamel, drawEnamel } from './enamel';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, outline, smooth, starPoly, wonkyBox } from './ink';

const ENAMEL = 0xfffdf2;
const ENAMEL_SHADE = 0xc9d3f7;
const GOLD = 0xffc21a;

type Body = 'whole' | 'stump' | 'none';

/** Where the tooth body sits: `out` is the distance from the gum in tooth heights, `turn` in radians. */
interface Pose {
  body: Body;
  out: number;
  turn: number;
  scale: number;
}

/** What is left of one of `n` things that are taken away one after the other: 1 whole, 0 gone. */
const rest = (i: number, n: number, progress: number): number => Math.min(1, Math.max(0, i + 1 - progress * n));

const REST: Pose = { body: 'whole', out: 0, turn: 0, scale: 1 };

function pose(problem: ProblemId | null, step: number, progress: number, healed: boolean): Pose {
  if (healed) return problem === 'wobbly' ? { ...REST, scale: 0.8 } : REST;
  switch (problem) {
    case 'rotten':
      if (step === 1) return { ...REST, out: progress * 0.6 };
      if (step === 2) return { ...REST, body: 'none' };
      return step === 3 ? { ...REST, out: (1 - progress) * 0.7, scale: 0.6 + progress * 0.4 } : REST;
    case 'missing':
      return step === 1 && progress > 0 ? { ...REST, out: (1 - progress) * 0.7 } : { ...REST, body: 'none' };
    case 'broken':
      return { ...REST, body: 'stump' };
    case 'wobbly':
      return step === 0 ? { ...REST, out: 0.08 + progress * 0.6 } : { ...REST, scale: 0.12 + progress * 0.68 };
    case 'goldTooth':
      return step === 0 ? { ...REST, out: progress * 0.6 } : step === 1 || progress === 0 ? { ...REST, body: 'none' } : { ...REST, out: (1 - progress) * 0.7 };
    case 'brokenFang':
      return step < 2 || progress === 0 ? { ...REST, body: 'stump' } : { ...REST, out: (1 - progress) * 0.6 };
    case 'crooked':
      return { ...REST, out: step === 0 ? 0.12 : 0.06 * (1 - progress), turn: step === 0 ? 0.72 - progress * 0.32 : 0.4 * (1 - progress) };
    default:
      return REST;
  }
}

/** The shape of a whole tooth around its middle, in a box of twice `x` by twice `y`; `f` is 1 for upper ones. */
export function toothShape(shape: Look['teeth'], index: number, x: number, y: number, f: number): { poly: Pt[]; slim: number; shift: number; long: number; fang: boolean } {
  const upper = f > 0;
  const lean = ((index * 37) % 7) - 3;
  const column = index % 8;
  const front = column === 3 || column === 4;
  const slim = shape === 'gappy' ? (front ? 0.64 : 0.82) : shape === 'crooked' ? 0.86 : shape === 'hare' ? (front && upper ? 1.08 : 0.8) : 1;
  // Gap teeth move away from the centre, always inside their own box.
  const shift = shape === 'gappy' && front ? (column === 3 ? -1 : 1) * x * 0.34 : 0;
  const fang = shape === 'fangs' && (column === 1 || column === 6);
  const outer = fang || shape === 'dino' ? 0.36 : shape === 'pointy' ? 0.5 : shape === 'square' ? 1 : 0.93;
  const tip = fang || shape === 'dino' ? 0.05 : shape === 'pointy' ? 0.04 : shape === 'square' ? 0.8 : 0.4;
  const long = shape === 'hare' ? (front && upper ? 2.3 : 0.62) : fang ? (upper ? 1.75 : 1.25) : shape === 'dino' ? 1.2 + ((index * 31) % 4) * 0.12 : shape === 'bunny' ? (front && upper ? 1.3 : 0.74) : shape === 'crooked' ? 0.82 + ((index * 31) % 5) * 0.07 : 1;
  const poly = smooth([
    [-x * 0.8, -y * f], [0, -y * 1.04 * f], [x * 0.8, -y * f], [x, -y * 0.2 * f], [x * outer, y * 0.78 * f],
    [x * tip, (y + lean * 0.5) * f], [-x * tip, (y - lean * 0.5) * f], [-x * outer, y * 0.8 * f], [-x, -y * 0.2 * f],
  ].map(([a, b]): Pt => [a! * slim + shift, b! * f > 0 ? b! * long : b!]), true, shape === 'square' ? 3 : 5);
  return { poly, slim, shift, long, fang };
}

/** One tooth with everything that can be wrong with it. */
export class ToothView {
  /** Gum pocket below the tooth; parent of all layers. */
  readonly view = new Container();
  private readonly under = new Graphics();
  private readonly body = new Graphics();
  /** The tooth itself with its enamel. */
  private readonly turned = new Container();
  private readonly over = new Graphics();
  /** Soft colours and structure of the tooth, turns with it. */
  private readonly gloss = new Container();
  private readonly critter = new Graphics();
  private readonly tilt: number;
  private key = '';
  /** 0 discoloured as they came, 1 brushed or bleached. */
  private clean = 0;

  constructor(readonly index: number, private readonly shape: Look['teeth'], private readonly enamel: Enamel) {
    this.tilt = shape === 'crooked' ? [0.3, -0.24, 0.2, -0.32, 0.26, -0.18, 0.34, -0.28][index % 8]! : 0;
    this.turned.addChild(this.body, this.gloss);
    this.view.addChild(this.under, this.turned, this.over, this.critter);
  }

  update(state: ReadonlyGameState, open: number, time: number, party: boolean): void {
    const tooth = state.teeth[this.index]!;
    const { problem, step, progress, healed } = tooth;
    const box = toothBox(this.index, open);
    const f = box.upper ? 1 : -1;
    const working = state.tool.working && state.tool.contact.kind === 'tooth' && state.tool.contact.tooth === this.index;
    this.view.position.set(box.x + (working && state.tool.active === 'drill' ? Math.sin(time * 90) * 2 : 0), box.y);

    const at = pose(problem, step, progress, healed);
    const side = this.index % 8 < 4 ? 1 : -1;
    let turn = this.tilt * (problem === 'crooked' ? 0 : 1) + at.turn * side;
    if (!healed && problem === 'wobbly' && step === 0) turn += Math.sin(time * (working ? 26 : 5)) * (working ? 0.3 : 0.2);
    if (working && state.tool.active === 'pliers') {
      // Leans the way the hand pulls.
      const lean = toFace(state.tool.tip, state.patient.head).x - box.x;
      turn += Math.max(-1, Math.min(1, lean / 60)) * 0.4 * f + Math.sin(time * 24) * 0.05;
    }
    this.turned.rotation = turn;
    this.turned.scale.set(at.scale);
    this.turned.position.y = f * box.height * (at.out - (1 - at.scale) / 2);
    this.turned.visible = at.body !== 'none';
    // Food and brackets stay with the tooth.
    const attached = problem === 'crooked';
    this.over.rotation = attached ? turn : 0;
    this.over.position.y = attached ? this.turned.position.y : 0;

    // The last step of a visit makes all teeth white.
    const all = state.teeth[MOUTH]!;
    this.clean = all.healed ? 1 : all.progress;
    const key = `${Math.round(this.clean * 12)}|${problem}|${step}|${Math.round(progress * 90)}|${healed}|${party}`;
    if (key !== this.key) {
      this.key = key;
      this.draw(box.width, box.height, box.upper, step, progress, problem, healed, healed || party, at.body);
    }
    this.animateCritter(problem, step, progress, healed, working, time);
  }

  /** The line around the whole tooth, `width` by `height`; where one is missing, around its place. */
  outline(width: number, height: number, upper: boolean): Pt[] {
    return toothShape(this.shape, this.index, width / 2 - 2, height / 2, upper ? 1 : -1).poly;
  }

  /** Lets something in front of the lips move along with the tooth. */
  carry(thing: Container): void {
    const { view, turned } = this;
    const gone = !turned.visible;
    thing.position.set(view.x, view.y + (gone ? 0 : turned.y));
    thing.rotation = gone ? 0 : turned.rotation;
    thing.scale.set(gone ? 1 : turned.scale.x);
  }

  private animateCritter(problem: ProblemId | null, step: number, progress: number, healed: boolean, working: boolean, time: number): void {
    const c = this.critter;
    c.visible = !healed && ((problem === 'cavity' && step === 0) || (problem === 'rotten' && step < 2) || (problem === 'root' && step < 3 && (step > 0 || progress === 0)) || (problem === 'gums' && step === 0) || (problem === 'crooked' && step === 0));
    if (!c.visible) return;
    const panic = working ? 60 : 5;
    c.position.set(Math.sin(time * panic + this.index) * 2.5, Math.cos(time * panic * 0.8 + this.index) * 2);
    // Pain throbs, germs shrink.
    c.scale.set(problem === 'root' && step < 2 ? 1 + Math.sin(time * 7) * 0.12 : 1 - (problem === 'cavity' || problem === 'gums' ? progress * 0.6 : 0));
  }

  private draw(w: number, h: number, upper: boolean, step: number, progress: number, problem: ProblemId | null, healed: boolean, shiny: boolean, kind: Body): void {
    const g = this.body.clear();
    for (const c of this.gloss.removeChildren()) c.destroy();
    const under = this.under.clear();
    const over = this.over.clear();
    this.critter.clear();
    const [x, y] = [w / 2 - 2, h / 2];
    const f = upper ? 1 : -1; // gum side points up for upper teeth
    const sick = healed ? null : problem;

    if ((sick === 'rotten' && step > 0) || sick === 'missing' || sick === 'wobbly' || (sick === 'goldTooth' && (step > 0 || progress > 0.1))) this.drawSocket(under, x, y, f, sick, step, progress);
    if (kind === 'stump') this.drawStump(g, x, y, f);
    else if (kind === 'whole') this.drawBody(g, x, y, f, upper, step, problem === 'goldTooth' && (healed || step === 2) ? 'gold' : sick, shiny);
    if (healed) return this.drawRepair(g, over, x, y, f, problem);
    switch (sick) {
      case 'carrot': return this.drawCarrot(over, x, y, f, step, progress);
      case 'fishbone': return this.drawFishbone(over, x, y, f, step, progress);
      case 'icicle': return this.drawIcicle(over, x, y, f, progress);
      // Little stars where it knocks first
      case 'bite': for (const s of [-1, 1]) inkShape(over, starPoly(s * x * 0.55, y * 0.82 * f, 6, 13 * (1 - progress * 0.8), 6 * (1 - progress * 0.8), s), { fill: 0x57b8ff, line: 4 }); return;
      case 'goldTooth': {
        if (step === 0) for (const a of [-0.45, 0.05, 0.5]) inkStroke(g, [[a * x, -y * 0.6 * f], [a * x + 4, 0], [a * x - 2, y * 0.6 * f]], 4, 0x6b3d1a, 0.3);
        else this.drawGlue(under, x, -y * 0.6 * f, f, step === 1 ? progress : 1);
        return;
      }
      case 'brokenFang':
        if (step < 2) return this.drawCrowning(over, x, y, f, step, progress);
        this.drawGlue(over, x, 0, f, 1);
        if (progress > 0) {
          const out = (1 - progress) * y * 1.3;
          const tip: Pt[] = [[-x * 0.8, -y * 0.1], [-x * 0.3, y * 0.08], [x * 0.2, -y * 0.12], [x * 0.8, 0], [x * 0.5, y * 0.7], [x * 0.05, y * 1.3], [-x * 0.45, y * 0.7]];
          inkShape(over, tip.map(([a, b]): Pt => [a, (b + out) * f]), { fill: 0xffffff, line: 4, shade: 0xc9d3f7, lit: 0.8 });
        }
        return;
      case 'cavity': return this.drawHole(g, w, step, progress);
      case 'plaque': return this.drawPlaque(over, x, y, f, step, progress);
      case 'rotten': return step < 2 ? this.drawRot(g, x, y, f) : undefined;
      case 'broken': return this.drawCrowning(over, x, y, f, step, progress);
      case 'stuck': return this.drawFood(over, x, y, f, step, progress);
      case 'wobbly': return step === 0 && progress > 0 ? this.drawThread(g, x, y, f) : undefined;
      case 'microbes': return this.drawMicrobes(over, x, y, step, progress);
      case 'gums': return this.drawGums(over, x, y, f, step, progress);
      case 'blueberry': return this.drawBerries(over, x, y, f, step, progress);
      case 'tartar': return this.drawTartar(over, x, y, f, step, progress);
      case 'root': return this.drawRoot(g, over, w, x, y, f, step, progress);
      case 'crooked': return step === 0 ? this.drawGrumpy(g, x, f) : progress > 0 ? this.drawBracket(over, x) : undefined;
      default: return undefined;
    }
  }

  private drawBody(g: Graphics, x: number, y: number, f: number, upper: boolean, step: number, sick: ProblemId | 'gold' | null, shiny: boolean): void {
    const { shape } = this;
    const { poly: body, slim, shift, long, fang } = toothShape(shape, this.index, x, y, f);
    // Discoloured all over, whatever shape the teeth have; a healed one is a bit brighter already.
    const stain = Math.max(0, this.enamel.strength * (1 - this.clean) - 0.3) * (shiny ? 0.45 : 0.9);
    let [fill, shade] = [mix(ENAMEL, mix(this.enamel.neck, 0xf2c94c, 0.6), stain), mix(ENAMEL_SHADE, 0xb98f4a, stain)];
    if (sick === 'cavity') [fill, shade] = [mix(0xffe58a, ENAMEL, step / 4), mix(0xd9a441, ENAMEL_SHADE, step / 4)];
    else if (sick === 'rotten' && step < 2) [fill, shade] = [0x9a7b3f, 0x5f4524];
    else if (sick === 'blueberry') [fill, shade] = step === 0 ? [0xb9a4ee, 0x7f63cf] : [0xe2d8fb, 0xb3a2e6];
    else if (sick === 'tartar') [fill, shade] = [0xf3ecc4, 0xc9b98a];
    else if (sick === 'goldTooth') [fill, shade] = [0xb9793f, 0x7a4520];
    else if (sick === 'gold') [fill, shade] = [GOLD, 0xd9861a];
    else if (sick === 'icicle') [fill, shade] = [0xcdeeff, 0x8fc6f2];
    else if (sick === 'root') [fill, shade] = [0xffe9e0, 0xf0a9a9];
    inkShape(g, body, { fill, shade, line: 4, lit: 0.8, anchor: [0.2, upper ? 0.35 : 0.3] });
    // Gold and rot have no enamel, and odd shapes would not fit the drawing.
    if (shape !== 'pointy' && shape !== 'dino' && !fang && sick !== 'gold' && sick !== 'goldTooth' && (sick !== 'rotten' || step > 1)) {
      const base = new Graphics();
      drawEnamel(base, x * slim, y * (long < 1 ? long : 1), f, { ...this.enamel, strength: this.enamel.strength * (shiny ? 0.4 : 1) * (1 - this.clean * 0.92) }, false, this.index);
      this.gloss.addChild(base);
      base.position.x = shift;
    }
    if (sick !== 'rotten' || step > 1) inkStroke(g, [[-x * 0.55, -y * 0.45], [-x * 0.6, 0], [-x * 0.5, y * 0.4]], 6, 0xffffff);
    if (shiny) {
      g.poly(flat(starPoly(x * 0.35, -y * 0.3, 4, 13, 3.5))).fill(0xffffff);
      g.poly(flat(starPoly(-x * 0.3, y * 0.35, 4, 8, 2.5))).fill(0xffffff);
    }
  }

  /** What the repair leaves behind. */
  private drawRepair(g: Graphics, over: Graphics, x: number, y: number, f: number, problem: ProblemId | null): void {
    if (problem === 'broken') this.drawCrown(over, x, y, f, 0);
    else if (problem === 'missing') for (const s of [-1, 1]) inkShape(over, wonkyBox(s * x - 6, -10, 12, 20, 4, 1), { fill: GOLD, line: 3 });
    else if (problem === 'crooked') this.drawBracket(over, x);
    else if (problem === 'root') inkShape(g, smooth([[0, 11], [-12, -1], [-8, -10], [0, -4], [8, -10], [12, -1]], true, 4), { fill: 0x2fc9c0, line: 3 });
  }

  private drawSocket(g: Graphics, x: number, y: number, f: number, sick: ProblemId, step: number, progress: number): void {
    inkShape(g, ellipse(0, -y * 0.72 * f, x * 0.78, y * 0.36), { fill: 0xb01a4c, line: 4 });
    g.poly(flat(ellipse(0, -y * 0.68 * f, x * 0.5, y * 0.2))).fill(0x5c0a2c);
    if (sick === 'missing') {
      // A lonely cobweb until the glue comes.
      if (step === 0 && progress < 0.3) {
        inkStroke(g, [[-x * 0.8, -y * 0.5 * f], [0, 0], [x * 0.8, -y * 0.5 * f]], 3.5, 0xffffff, 0.8);
        inkStroke(g, [[-x * 0.4, -y * 0.55 * f], [0, -y * 0.3 * f], [x * 0.4, -y * 0.55 * f]], 3, 0xffffff, 0.8);
        inkStroke(g, [[0, 0], [2, y * 0.4 * f]], 3, 0xffffff, 1);
        inkShape(g, ellipse(2, y * 0.5 * f, 8, 7), { fill: 0x7a5cff, line: 3 });
      } else this.drawGlue(g, x, -y * 0.6 * f, f, step === 0 ? progress : 1);
      return;
    }
    const washing = (sick === 'rotten' && step === 2) || (sick === 'wobbly' && step === 1);
    for (let i = 0; i < 6 && washing; i++) {
      const left = rest(i, 6, progress);
      if (left <= 0) continue;
      const a = i * 2.2;
      g.circle(Math.cos(a) * x * 0.6, (-y * 0.6 + Math.sin(a) * y * 0.25) * f, (5 + (i % 3) * 2) * left).fill(i % 2 ? 0x9be02b : 0x9be7ff).stroke({ color: INK, width: 2 });
    }
  }

  private drawGlue(g: Graphics, x: number, y: number, f: number, amount: number): void {
    if (amount <= 0) return;
    const k = 0.35 + amount * 0.65;
    inkShape(g, smooth([[-x * 0.75, -8 * f], [0, -14 * f], [x * 0.75, -8 * f], [x * 0.6, 10 * f], [x * 0.3, 24 * f], [x * 0.05, 11 * f], [-x * 0.35, 18 * f], [-x * 0.65, 8 * f]].map(([a, b]): Pt => [a! * k, y + b! * k]), true, 5), { fill: 0x9fd8ff, line: 3.5, shade: true, lit: 0.8 });
    g.ellipse(-x * 0.3 * k, y - 3 * f, 6 * k, 3.5 * k).fill(0xffffff);
  }

  private drawStump(g: Graphics, x: number, y: number, f: number): void {
    const jag: Pt[] = [[-x * 0.8, -y * f], [0, -y * 1.04 * f], [x * 0.8, -y * f], [x, -y * 0.3 * f], [x * 0.7, y * 0.05 * f], [x * 0.35, -y * 0.3 * f], [x * 0.05, y * 0.3 * f], [-x * 0.3, -y * 0.15 * f], [-x * 0.6, y * 0.2 * f], [-x, -y * 0.25 * f]];
    inkShape(g, jag, { fill: 0xffe9b8, shade: 0xd9a441, line: 4, lit: 0.82 });
    inkStroke(g, [[-x * 0.1, -y * 0.75 * f], [x * 0.12, -y * 0.45 * f], [-x * 0.02, -y * 0.25 * f]], 4, INK, 0.3);
  }

  private drawCrowning(g: Graphics, x: number, y: number, f: number, step: number, progress: number): void {
    if (step === 0) {
      for (let i = 0; i < 8; i++) { const left = rest(i, 8, progress); if (left > 0) inkShape(g, ellipse(-x * 0.75 + i * x * 0.21, (((i * 3) % 4) * 8 - 18) * f, 5 * left, 7 * left), { fill: 0x39b6ff, line: 2.5 * left }); }
    } else {
      this.drawGlue(g, x, 0, f, step === 1 ? progress : 1);
      if (step === 2 && progress > 0) this.drawCrown(g, x, y, f, (1 - progress) * y * 1.3);
    }
  }

  private drawCrown(g: Graphics, x: number, y: number, f: number, out: number): void {
    const points: Pt[] = [[-x * 0.86, -y * 0.55], [x * 0.86, -y * 0.55], [x, y * 0.92], [x * 0.52, y * 0.45], [0, y * 1.08], [-x * 0.52, y * 0.45], [-x, y * 0.92]];
    inkShape(g, points.map(([a, b]): Pt => [a, (b + out) * f]), { fill: GOLD, line: 4, shade: true, lit: 0.8 });
    inkShape(g, ellipse(0, out * f, 7, 7), { fill: 0xff3d6e, line: 3 });
    inkStroke(g, [[-x * 0.62, (out - y * 0.3) * f], [-x * 0.68, (out + y * 0.25) * f]], 5, 0xffffff, 0.4);
  }

  /** Tells the sick tooth from its merely wonky neighbours: a cross face and arrows showing where it wants to go. */
  private drawGrumpy(g: Graphics, x: number, f: number): void {
    for (const s of [-1, 1]) {
      g.circle(s * x * 0.38, 2 * f, 7).fill(0xffffff).stroke({ color: INK, width: 3 });
      g.circle(s * x * 0.32, 3 * f, 3).fill(INK);
      inkStroke(g, [[s * x * 0.72, -13], [s * x * 0.14, -7]], 5, INK, 0.2);
    }
    inkStroke(g, [[-x * 0.35, 21], [0, 15], [x * 0.35, 21]], 4.5, INK, 0.4);
    const turn = this.index % 8 < 4 ? -1 : 1;
    for (const s of [-1, 1]) {
      const [ax, ay] = [s * (x + 15), s * turn * 12];
      inkShape(this.critter, [[ax - 9, ay + 4 * s * turn], [ax + 9, ay + 4 * s * turn], [ax, ay - 15 * s * turn]], { fill: 0xff8a1f, line: 3 });
    }
  }

  private drawBracket(g: Graphics, x: number): void {
    inkStroke(g, [[-x * 1.5, 1], [0, 3], [x * 1.5, 1]], 9, INK, 1);
    inkStroke(g, [[-x * 1.5, 1], [0, 3], [x * 1.5, 1]], 4, 0xdfe6ff, 1);
    inkShape(g, wonkyBox(-13, -11, 26, 26, 6, 2), { fill: [0xff5fae, 0x5cf06a, 0x57b8ff, 0xffd21f][this.index % 4]!, line: 4 });
  }

  /** A rotten tooth with worm holes, stink and flies. */
  private drawRot(g: Graphics, x: number, y: number, f: number): void {
    for (const [a, b, r] of [[-0.35, -0.3, 8], [0.4, 0.1, 10], [-0.2, 0.45, 6]] as const) {
      g.circle(a * x, b * y * f, r).fill(0x2b1608);
      g.circle(a * x - 1, b * y * f + 1, r * 0.55).fill(0x120804);
    }
    const c = this.critter;
    for (const s of [-1, 0, 1]) inkStroke(c, [[s * 17, y * 0.55 * f], [s * 17 + 8, y * 0.85 * f], [s * 17 - 7, y * 1.15 * f], [s * 17 + 5, y * 1.45 * f]], 6, 0x8fd61f, 0.2);
    for (const [a, b] of [[-0.9, 0.9], [0.8, 0.5]] as const) {
      c.ellipse(a * x - 4, b * y * f - 5, 5, 3).ellipse(a * x + 4, b * y * f - 5, 5, 3).fill(0xffffff).stroke({ color: INK, width: 1.5 });
      c.circle(a * x, b * y * f, 4).fill(INK);
    }
  }

  /** A whole carrot, wedged in, with its greens still on. */
  private drawCarrot(g: Graphics, x: number, y: number, f: number, step: number, progress: number): void {
    const cx = (this.index % 8 < 4 ? -1 : 1) * x * 0.9;
    if (step === 1) {
      for (let i = 0; i < 8; i++) if (rest(i, 8, progress) > 0) inkShape(g, ellipse(cx * 0.4 + Math.cos(i * 2.3) * x * 0.7, Math.sin(i * 1.7) * y * 0.7, (5 + (i % 3) * 2) * rest(i, 8, progress), 5 * rest(i, 8, progress)), { fill: 0xff8a1f, line: 2.5 });
      return;
    }
    const cy = (y * 0.5 + progress * y * 0.8) * f;
    const at = (pts: readonly Pt[]): Pt[] => pts.map(([a, b]): Pt => [cx + a + b * 0.25, cy + b * f]);
    for (const a of [-14, 0, 14]) inkStroke(g, at([[0, 28], [a, 48], [a * 1.7, 66]]), 9, 0x3da32a, 0.4);
    inkShape(g, smooth(at([[0, -62], [15, -20], [21, 18], [12, 32], [-12, 32], [-21, 18], [-15, -20]]), true, 5), { fill: 0xff8a1f, line: 4, shade: true, lit: 0.8 });
    for (const [a, b] of [[-14, 14], [4, 0], [-10, -14]] as const) inkStroke(g, at([[a, b], [a + 11, b + 2]]), 4, 0xb84f0c, 0.4);
  }

  private drawFishbone(g: Graphics, x: number, y: number, f: number, step: number, progress: number): void {
    const cx = (this.index % 8 < 4 ? -1 : 1) * x * 0.9;
    if (step === 1) {
      for (let i = 0; i < 6; i++) if (rest(i, 6, progress) > 0) inkShape(g, starPoly(cx * 0.5 + Math.cos(i * 2.2) * x * 0.7, Math.sin(i * 1.9) * y * 0.7, 6, 8 * rest(i, 6, progress), 4 * rest(i, 6, progress), i), { fill: 0x9be02b, line: 2 });
      return;
    }
    const cy = (y * 0.45 + progress * y * 0.8) * f;
    const at = (pts: readonly Pt[]): Pt[] => pts.map(([a, b]): Pt => [cx + a - b * 0.2, cy + b * f]);
    const ribs: Pt[][] = [[[0, -50], [0, 0], [0, 34]], [[-15, -26], [0, -20], [15, -26]], [[-19, -8], [0, -2], [19, -8]], [[-16, 10], [0, 15], [16, 10]], [[-15, -62], [0, -48], [15, -62]]];
    for (const [width, color] of [[12, INK], [5.5, 0xffffff]] as const) for (const rib of ribs) inkStroke(g, at(rib), width, color, 1);
    inkShape(g, smooth(at([[-15, 32], [15, 32], [19, 46], [0, 62], [-19, 46]]), true, 5), { fill: 0xffffff, line: 4 });
    for (const a of [-7, 7]) inkStroke(g, at([[a - 4, 41], [a + 4, 49]]), 3.5, INK, 1);
  }

  private drawIcicle(g: Graphics, x: number, y: number, f: number, progress: number): void {
    const left = 1 - progress;
    for (const [a, len, width] of [[-0.55, 0.9, 13], [0.1, 1.5, 18], [0.68, 0.7, 11]] as const) {
      const top = y * 0.35 * f;
      const end = top + (y * len * left + 8) * f;
      inkShape(g, [[a * x - width, top], [a * x + width, top], [a * x + width * 0.4, (top + end) / 2], [a * x, end], [a * x - width * 0.5, (top + end) / 2]], { fill: 0xa9e6ff, line: 4, shade: 0x5fb4ee, lit: 0.75 });
      inkStroke(g, [[a * x - width * 0.35, top + 6 * f], [a * x - width * 0.2, (top + end) / 2]], 4, 0xffffff, 0.2);
      if (progress > 0) g.circle(a * x, end + (6 + ((progress * 5 + a) % 1) * 26) * f, 5).fill(0x7fdcff).stroke({ color: INK, width: 2.5 });
    }
    inkShape(g, smooth([[-x, y * 0.2 * f], [-x * 0.9, y * 0.5 * f], [0, y * 0.42 * f], [x * 0.9, y * 0.52 * f], [x, y * 0.2 * f], [0, y * 0.1 * f]], true, 4), { fill: 0xffffff, line: 3.5 });
  }

  /** Something from lunch, a different dish for every gap. */
  private drawFood(g: Graphics, x: number, y: number, f: number, step: number, progress: number): void {
    const cx = (this.index % 8 < 4 ? 1 : -1) * x;
    if (step === 1) {
      for (let i = 0; i < 6; i++) if (rest(i, 6, progress) > 0) g.circle(cx + Math.cos(i * 2.6) * 8, (Math.sin(i * 1.9) * y * 0.6), (3.5 + (i % 2)) * rest(i, 6, progress)).fill([0x4fae2b, 0xffb03a, 0xff5b5b][i % 3]!).stroke({ color: INK, width: 1.5 });
      return;
    }
    const cy = y * (0.1 + progress * 0.7) * f;
    const at = (points: readonly Pt[]): Pt[] => points.map(([a, b]): Pt => [cx + a, cy + b * f]);
    switch (this.index % 4) {
      case 0: // Broccoli
        inkStroke(g, at([[0, -22], [1, 0], [0, 14]]), 15, INK, 0.9);
        inkStroke(g, at([[0, -20], [1, 0], [0, 12]]), 8, 0xa5e06a, 0.9);
        for (const [a, b, r] of [[-13, 14, 12], [12, 15, 12], [0, 23, 14]] as const) inkShape(g, ellipse(cx + a, cy + b * f, r, r), { fill: 0x3da32a, line: 3.5, shade: true, lit: 0.75 });
        break;
      case 1: // Popcorn
        for (const [a, b, r] of [[-11, -5, 13], [11, -7, 12], [0, 10, 14]] as const) inkShape(g, ellipse(cx + a, cy + b * f, r, r), { fill: 0xfff3b0, line: 3.5, shade: 0xf0b93a, lit: 0.78 });
        g.circle(cx, cy, 4).fill(0xb9691a);
        break;
      case 2: // Gummy bear
        inkShape(g, ellipse(cx, cy + 10, 14, 17), { fill: 0xff3d4f, line: 3.5, shade: true, lit: 0.75 });
        for (const s of [-1, 1]) inkShape(g, ellipse(cx + s * 9, cy - 21, 6, 6), { fill: 0xff3d4f, line: 3 });
        inkShape(g, ellipse(cx, cy - 11, 13, 12), { fill: 0xff5b6e, line: 3.5 });
        g.circle(cx - 5, cy - 13, 2.4).circle(cx + 5, cy - 13, 2.4).fill(INK);
        break;
      default: // Slice of pizza
        inkShape(g, at([[-19, -20], [19, -20], [0, 28]]), { fill: 0xffc93a, line: 4 });
        inkStroke(g, at([[-20, -20], [0, -24], [20, -20]]), 10, 0xb9691a, 0.8);
        g.circle(cx - 5, cy - 7 * f, 5).circle(cx + 6, cy - 1 * f, 4.5).circle(cx, cy + 10 * f, 4).fill(0xe0342a);
        break;
    }
  }

  private drawThread(g: Graphics, x: number, y: number, f: number): void {
    for (const b of [-0.35, -0.2]) inkStroke(g, [[-x * 1.05, b * y * f], [0, (b * y + 5) * f], [x * 1.05, b * y * f]], 5, 0x3a7bff, 0.9);
    for (const s of [-1, 1]) inkShape(g, ellipse(s * 10, -y * 0.22 * f - 4, 9, 6), { fill: 0x57b8ff, line: 3 });
  }

  /** Swollen, grumpy gums. */
  private drawGums(g: Graphics, x: number, y: number, f: number, step: number, progress: number): void {
    const heal = step === 1 ? progress : 0;
    const top = -y * 0.92 * f;
    const size = 1 - heal * 0.6;
    for (const [a, r] of [[-0.85, 17], [0.85, 17], [0, 21]] as const) inkShape(g, ellipse(a * x, top, r * 1.15 * size, r * size), { fill: mix(0xe3122e, 0xff6f91, heal), line: 4, shade: true, lit: 0.75 });
    if (step === 0) {
      for (let i = 0; i < 5; i++) if (rest(i, 5, progress) > 0) inkShape(g, ellipse(-x * 0.8 + i * x * 0.4, top + 22 * f, 7 * rest(i, 5, progress), 6 * rest(i, 5, progress)), { fill: 0xb9a254, line: 3 });
      const c = this.critter;
      c.circle(-7, top - 1, 5).circle(8, top - 1, 6).fill(0xffffff).stroke({ color: INK, width: 1.5 });
      c.circle(-6, top, 2.4).circle(7, top, 2.6).fill(INK);
      inkStroke(c, [[-14, top - 9], [-3, top - 4]], 4, INK, 0.7);
      inkStroke(c, [[15, top - 10], [4, top - 4]], 4, INK, 0.7);
    } else for (let i = 0; i < 6; i++) if (rest(i, 6, progress) > 0) g.circle(-x + i * x * 0.4, top + ((i % 3) * 7 - 4) * f, 6 * rest(i, 6, progress)).fill(0x9ff3c4).stroke({ color: INK, width: 1.5 });
  }

  /** Rocky crust with moss, then foam. */
  /** Hardly visible: a green shimmer with question marks for eyes. */
  private drawMicrobes(g: Graphics, x: number, y: number, step: number, progress: number): void {
    const amount = step === 0 ? 1 - progress : 0.4 * (1 - progress);
    for (let i = 0; i < 9; i++) {
      const left = Math.min(1, amount * 9 - i);
      if (left <= 0) continue;
      const [a, b] = [Math.cos(i * 2.4) * x * 0.62, Math.sin(i * 2.4 + 0.6) * y * 0.68];
      g.circle(a, b, (8 + (i % 3) * 2) * left).fill({ color: 0x8ee04a, alpha: 0.42 });
      if (step === 0) g.circle(a - 2.5, b - 1, 2.2).circle(a + 3, b - 1, 2.2).fill(INK);
    }
  }

  private drawTartar(g: Graphics, x: number, y: number, f: number, step: number, progress: number): void {
    if (step === 0) {
      const rocks: [number, number, number][] = [[-0.62, -0.62, 15], [0.6, -0.6, 16], [0, -0.7, 18], [-0.35, -0.1, 12], [0.42, 0, 11], [0.05, 0.3, 9]];
      rocks.forEach(([a, b, r], i) => {
        const left = rest(i, rocks.length, progress);
        if (left <= 0) return;
        inkShape(g, starPoly(a * x, b * y * f, 6, r * 1.15 * left, r * 0.85 * left, i), { fill: i % 2 ? 0xb59a5a : 0xcdb878, line: 3.5, shade: true, lit: 0.74 });
        if (i % 3 === 0) g.circle(a * x + 3, b * y * f - 5, 4).fill(0x6fae2b);
      });
      return;
    }
    this.drawFoam(g, x, y, step === 1 ? progress : 1 - progress);
  }

  private drawFoam(g: Graphics, x: number, y: number, amount: number): void {
    for (let i = 0; i < 10; i++) {
      const size = Math.min(1, amount * 10 - i);
      if (size <= 0) continue;
      g.circle(Math.cos(i * 2.4) * x * 0.65, Math.sin(i * 2.4) * y * 0.65, (8 + (i % 3) * 3) * size).fill(0xffffff).stroke({ color: 0x8fb4ff, width: 2 });
    }
  }

  /** Throbbing root: x-ray picture, drilling, rinsing, sealing. */
  private drawRoot(g: Graphics, over: Graphics, w: number, x: number, y: number, f: number, step: number, progress: number): void {
    const c = this.critter;
    if (step === 2) {
      // Numb: the pain is fast asleep.
      for (const [a, b, size] of [[-14, 4, 9], [6, -8, 13], [28, -24, 17]] as const) {
        const z = (width: number, color: number): void => inkStroke(c, [[a, (b - size) * 1], [a + size, b - size], [a, b], [a + size, b]], width, color, 0);
        z(9, INK);
        z(4.5, 0x8fe9ff);
      }
    } else if (step < 2) {
      c.poly(flat(starPoly(0, -y * 0.95 * f, 9, 30, 18, 0.2))).fill({ color: 0xff2a3d, alpha: 0.85 }).stroke({ color: INK, width: 3 });
      for (const s of [-1, 1]) inkShape(c, [[s * 26, (-y - 6) * f], [s * 42, (-y + 4) * f], [s * 36, (-y + 8) * f], [s * 52, (-y + 24) * f], [s * 28, (-y + 13) * f], [s * 34, (-y + 8) * f]], { fill: 0xffd21f, line: 3 });
    }
    if (step === 0 && progress > 0) {
      // The large picture hangs beside the head, see xray.ts.
      inkShape(over, wonkyBox(-x - 8, -y - 8, 2 * x + 16, 2 * y + 16, 8, 2), { fill: 0x14233f, line: 4 });
      const bone = smooth([[-x * 0.7, y * 0.85], [x * 0.7, y * 0.85], [x * 0.75, y * 0.1], [x * 0.45, -y * 0.85], [x * 0.12, -y * 0.1], [-x * 0.12, -y * 0.1], [-x * 0.45, -y * 0.85], [-x * 0.75, y * 0.1]].map(([a, b]): Pt => [a!, b! * f]), true, 5);
      over.poly(flat(bone)).fill(mix(0x14233f, 0xc9f5ff, 0.25 + progress * 0.75));
      over.circle(x * 0.42, -y * 0.72 * f, 10 * progress).circle(-x * 0.42, -y * 0.72 * f, 7 * progress).fill(0xff2a3d);
      inkStroke(over, [[-x, y * (1 - progress * 2)], [0, y * (1 - progress * 2)], [x, y * (1 - progress * 2)]], 5, 0x7dffb0, 1);
    }
    if (step === 2 && progress > 0) g.circle(0, 0, w * 0.24 * progress).fill(0x5c1424).stroke({ color: INK, width: 3 });
    if (step > 2) {
      g.circle(0, 0, w * 0.24).fill(0x5c1424).stroke({ color: INK, width: 3 });
      if (step === 3) for (let i = 0; i < 6; i++) if (i / 6 >= progress) g.circle(Math.cos(i * 2.4) * w * 0.15, Math.sin(i * 2.4) * w * 0.15, 4).fill(i % 2 ? 0xff7a8a : 0xf3e3bd);
      if (step === 4) g.circle(0, 0, w * 0.22 * progress).fill(0x2fc9c0);
    }
  }

  /** Sticky yellow film with sweets stuck in it, foamed, brushed off and washed away. */
  /** Squashed berries, juice running down, and one that was not chewed at all. */
  private drawBerries(g: Graphics, x: number, y: number, f: number, step: number, progress: number): void {
    const left = step === 0 ? 1 : step === 1 ? 0.8 : 0.8 * (1 - progress);
    for (const [a, b, r] of [[-0.42, -0.3, 15], [0.4, 0.06, 18], [-0.22, 0.5, 12]] as const) if (left > 0.05) {
      g.poly(flat(starPoly(a * x, b * y * f, 9, r * left * 1.25, r * left * 0.9, a))).fill(0x5a34b8);
      g.poly(flat(ellipse(a * x + 2, (b * y + r * left * 1.3) * f, 4 * left, r * 0.8 * left))).fill(0x5a34b8);
    }
    if (step === 0) {
      const slide = progress * y * 1.1;
      for (const [a, b, r] of [[0.25, -0.35, 13], [-0.35, 0.2, 11]] as const) {
        const [bx, by] = [a * x, (b * y + slide) * f];
        inkShape(g, ellipse(bx, by, r, r), { fill: 0x3f4fc9, line: 3.5, shade: true, lit: 0.78 });
        g.poly(flat(starPoly(bx, by - 3, 5, 6, 2.5))).fill(0x1d1a5c);
        g.circle(bx - 4, by + 4, 1.8).circle(bx + 4, by + 4, 1.8).fill(0xffffff);
      }
    } else this.drawFoam(g, x, y, step === 1 ? progress : 1 - progress);
  }

  private drawPlaque(g: Graphics, x: number, y: number, f: number, step: number, progress: number): void {
    if (step < 2) {
      const s = step === 0 ? 1 : 1 - progress * 0.75;
      const slime = smooth([[-x * 0.95, -y * 0.75], [0, -y * 0.85], [x * 0.95, -y * 0.75], [x * 0.92, y * 0.2], [x * 0.55, y * 0.62], [x * 0.25, y * 0.15], [-x * 0.1, y * 0.75], [-x * 0.45, y * 0.2], [-x * 0.8, y * 0.5]]
        .map(([a, b]): Pt => [a! * s, (b! * s - y * 0.6 * (1 - s)) * f]), true, 5);
      inkShape(g, slime, { fill: 0xd6dc2c, line: 3.5, shade: 0x9fa51a, lit: 0.82 });
      inkStroke(g, [[-x * 0.5 * s, -y * 0.55 * f], [-x * 0.1 * s, -y * 0.6 * f]], 5, 0xf9ffb0, 0.3);
      if (step === 0) {
        g.circle(x * 0.35, -y * 0.3 * f, 5).fill(0xff3d8b).stroke({ color: INK, width: 2 });
        g.circle(-x * 0.35, -y * 0.05 * f, 4).fill(0x3a7bff).stroke({ color: INK, width: 2 });
      }
    }
    this.drawFoam(g, x, y, step === 0 ? progress : step === 1 ? 1 : 1 - progress);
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
      const m = this.critter;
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
