import { Container, Graphics } from 'pixi.js';
import { LOUPE_RADIUS } from '../core/fine';
import type { ReadonlyGameState } from '../core/game';
import { MOUTH, TOOTH_COUNT, isUpper } from '../core/geometry';
import type { Look } from '../core/look';
import { MIRROR_PAN, MIRROR_RISE, MIRROR_TABS, MIRROR_VIEWS, MIRROR_ZOOM, type MirrorView, TAB_RADIUS, biteSpot, frontAt } from '../core/mirror';
import { label } from './controls';
import { type Enamel, enamelOf } from './enamel';
import { drawGerm } from './germs';
import { CLOSE_BUTTON } from './games';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly } from './ink';
import { MouthView, lipColorOf } from './mouth';

const TAB_NAMES: Record<MirrorView, string> = { front: 'Vorne', upper: 'Oben', lower: 'Unten' };
const GUM = 0xff7fa0;
const GOLD = 0xffc21a;

/** The dentist's mirror: the real mouth from close by, or the chewing surfaces of one row. */
export class MirrorGlass {
  /** Behind the rim. */
  readonly view = new Container();
  /** On top of it: the way out and the three buttons. */
  readonly front = new Container();
  private readonly back = new Graphics();
  private readonly mouthBox = new Container();
  private readonly bite = new Graphics();
  private readonly germs = new Container();
  private readonly shine = new Graphics();
  private readonly arrows = new Graphics();
  private readonly tabs: Record<MirrorView, { box: Container; g: Graphics }>;
  private mouth: MouthView | null = null;
  private patient = -1;
  private key = '';

  constructor() {
    this.view.addChild(this.back, this.mouthBox, this.bite, this.germs, this.shine, this.arrows);
    // Two streaks of light make it a mirror.
    for (const [x, w] of [[-190, 34], [-128, 14]] as const) this.shine.poly([x, -330, x + w, -330, x + w - 250, 330, x - 250, 330]).fill({ color: 0xffffff, alpha: 0.16 });
    const close = new Graphics();
    const { r } = CLOSE_BUTTON;
    inkShape(close, ellipse(0, 0, r, r, 30), { fill: 0xffffff, line: 8 });
    for (const s of [-1, 1]) inkStroke(close, [[-15 * s, -15], [15 * s, 15]], 13, 0xff3d8b, 0.7);
    close.position.set(CLOSE_BUTTON.x, CLOSE_BUTTON.y);
    this.front.addChild(close);
    this.tabs = Object.fromEntries(MIRROR_VIEWS.map((view) => {
      const box = new Container();
      const g = new Graphics();
      const text = label(TAB_NAMES[view], 25, 'Bangers');
      text.y = 27;
      box.addChild(g, text);
      box.position.set(MIRROR_TABS[view].x, MIRROR_TABS[view].y);
      this.front.addChild(box);
      return [view, { box, g }];
    })) as Record<MirrorView, { box: Container; g: Graphics }>;
  }

  update(state: ReadonlyGameState, dt: number): void {
    const mirror = state.mirror!;
    const { time } = state;
    const look = state.patient.look as Look;
    if (state.patientNumber !== this.patient || !this.mouth) {
      this.patient = state.patientNumber;
      this.mouth?.view.destroy({ children: true });
      this.mouth = new MouthView(lipColorOf(look), look.teeth, 0, enamelOf(look));
      this.mouthBox.addChild(this.mouth.view);
      this.key = '';
      this.mouthBox.position.set(0, 0);
    }
    const front = mirror.view === 'front';
    this.back.clear().circle(0, 0, LOUPE_RADIUS).fill(front ? look.skin : 0xb01a4c);
    this.mouthBox.visible = front;
    this.bite.visible = this.germs.visible = !front;
    if (front) {
      this.mouth.update(state, time);
      this.mouthBox.scale.set(MIRROR_ZOOM);
      const goal = [-mirror.pan * MIRROR_ZOOM, -(frontAt(state.patient.mouthOpen) + mirror.rise) * MIRROR_ZOOM] as const;
      const k = 1 - Math.exp(-dt * 24);
      const { position } = this.mouthBox;
      position.set(position.x + (goal[0] - position.x) * k, position.y === 0 ? goal[1] : position.y + (goal[1] - position.y) * k);
    } else {
      const key = `${mirror.view}|${Math.floor(time * 8)}|${state.patientNumber}|${JSON.stringify(state.teeth.map((t) => [t.problem, t.step, Math.round(t.progress * 20), t.healed]))}`;
      if (key !== this.key) {
        this.key = key;
        this.drawBite(state, mirror.view === 'upper', enamelOf(look), look);
      }
    }
    // There is more to see on this side.
    const g = this.arrows.clear();
    if (front) for (const s of [-1, 1]) {
      if (mirror.pan * s > MIRROR_PAN - 8) continue;
      const x = s * (278 + Math.sin(time * 4) * 6);
      inkShape(g, [[x - s * 17, -34], [x + s * 17, 0], [x - s * 17, 34]], { fill: 0xffffff, line: 7 });
    }
    if (front) for (const s of [-1, 1]) {
      if (mirror.rise * s > MIRROR_RISE - 6) continue;
      const y = (s < 0 ? -292 : 218) + s * Math.sin(time * 4) * 6;
      inkShape(g, [[-30, y - s * 14], [0, y + s * 14], [30, y - s * 14]], { fill: 0xffffff, line: 7 });
    }
    const step = state.time < state.hint.until && state.hint.step.type === 'mirror' ? state.hint.step.go : null;
    for (const view of MIRROR_VIEWS) {
      const { box, g: tab } = this.tabs[view];
      const on = view === mirror.view;
      const wanted = step === view || ((step === 'left' || step === 'right') && view === 'front' && !front);
      box.scale.set(on ? 1.08 : 1 + (wanted ? 0.1 + Math.sin(time * 9) * 0.08 : 0));
      tab.clear();
      if (wanted) tab.circle(0, 0, TAB_RADIUS + 13).stroke({ color: Math.sin(time * 9) > 0 ? 0xffffff : 0xff3d8b, width: 10 });
      inkShape(tab, ellipse(0, 0, TAB_RADIUS, TAB_RADIUS, 30), { fill: on ? 0xffd21f : 0xffffff, line: 8, shade: true, lit: 0.88 });
      if (view === 'front') for (const y of [-26, -7]) for (let i = 0; i < 4; i++) tab.roundRect(-30 + i * 15.5, y, 13, 16, 4).fill(0xffffff).stroke({ color: INK, width: 3 });
      else for (let i = 0; i < 6; i++) { const a = Math.PI * (view === 'upper' ? 1 : -1) * (0.04 + i * 0.184); tab.circle(-Math.cos(a) * 27, (view === 'upper' ? 3 : -23) - Math.abs(Math.sin(a)) * (view === 'upper' ? 26 : -26), 7.5).fill(0xffffff).stroke({ color: INK, width: 3 }); }
    }
    if ((step === 'left' || step === 'right') && front) {
      const s = step === 'left' ? -1 : 1;
      const x = s * (222 + Math.sin(time * 7) * 14);
      inkShape(g, [[x - s * 50, -16], [x, -16], [x, -44], [x + s * 48, 0], [x, 44], [x, 16], [x - s * 50, 16]], { fill: 0xffd21f, line: 8 });
    }
  }

  // --- chewing surfaces -------------------------------------------------------------------------------------------

  private drawBite(state: ReadonlyGameState, upper: boolean, enamel: Enamel, look: Look): void {
    const g = this.bite.clear();
    for (const c of this.germs.removeChildren()) c.destroy();
    const { time } = state;
    const first = upper ? 0 : TOOTH_COUNT / 2;
    const f = upper ? 1 : -1;
    const spots = Array.from({ length: 8 }, (_, i) => biteSpot(first + i));
    const middle = (spots[0]!.y + spots[3]!.y) / 2;
    // The jaw as a horseshoe of gum, with the palate or the tongue inside.
    const arch = (r: number, end: number): Pt[] => Array.from({ length: 25 }, (_, i): Pt => { const a = Math.PI * (i / 24); return [-Math.cos(a) * r, spots[0]!.y + f * 18 - f * Math.sin(a) * (Math.abs(spots[3]!.y - spots[0]!.y) + end)]; });
    const ends = spots[0]!.y + f * 130;
    inkShape(g, [[-292, ends], ...arch(292, 86), [292, ends]], { fill: GUM, line: 8, shade: true, lit: 0.94 });
    inkShape(g, [[-136, ends], ...arch(136, -66), [136, ends]], { fill: upper ? 0xff9db6 : 0xe8527c, line: 6, shade: true, lit: 0.9 });
    if (upper) for (let i = 0; i < 4; i++) inkStroke(g, [[-84 + i * 8, middle - 34 + i * 34], [0, middle - 46 + i * 34], [84 - i * 8, middle - 34 + i * 34]], 7, 0xe8708f, 0.4);
    else { inkStroke(g, [[0, middle - 60], [4, middle], [0, middle + 58]], 9, 0xb81d55, 0.4); for (let i = 0; i < 16; i++) g.circle(-80 + ((i * 53) % 160), middle - 60 + ((i * 37) % 120), 5).fill(0xff8fb0); }

    const all = state.teeth[MOUTH]!;
    const clean = all.healed ? 1 : all.progress;
    for (let i = 0; i < 8; i++) {
      const index = first + i;
      const spot = spots[i]!;
      const { problem, step, progress, healed } = state.teeth[index]!;
      const sick = healed ? null : problem;
      const rank = i < 4 ? 3 - i : i - 4;
      const wobble = sick === 'wobbly' && step === 0 ? Math.sin(time * 5) * 0.16 : 0;
      const askew = sick === 'crooked' ? 0.5 * (step === 0 ? 1 : 1 - progress) : 0;
      const angle = spot.turn + wobble + askew + (isUpper(index) ? 0 : Math.PI);
      const [c, s] = [Math.cos(angle), Math.sin(angle)];
      const at = (points: readonly Pt[], k = 1): Pt[] => points.map(([a, b]): Pt => [spot.x + (a * c - b * s) * k, spot.y + (a * s + b * c) * k]);
      const { w, h } = spot;
      const gums = sick === 'gums' ? (step === 0 ? 1 - progress * 0.5 : 0.5 * (1 - progress)) : 0;
      g.poly(flat(at(ellipse(0, 0, w + 9 + gums * 9, h + 9 + gums * 9)))).fill(mix(0xf0668c, 0xe0102f, gums));
      const gone = sick === 'missing' || (sick === 'rotten' && step >= 2) || (sick === 'goldTooth' && step === 1) || (sick === 'wobbly' && step > 0 && progress < 0.3);
      if (gone && !(sick === 'missing' && step > 0 && progress > 0.6)) {
        inkShape(g, at(ellipse(0, 0, w * 0.7, h * 0.62)), { fill: 0x8f1240, line: 6 });
        g.poly(flat(at(ellipse(0, 3, w * 0.4, h * 0.32)))).fill(0x5c0a2c);
        continue;
      }
      const stump = sick === 'broken' || sick === 'brokenFang';
      const stain = Math.max(0, enamel.strength * (1 - clean) - 0.3) * (healed ? 0.45 : 0.9);
      let fill = mix(0xfffdf2, mix(enamel.neck, 0xf2c94c, 0.6), stain);
      if (sick === 'rotten') fill = 0x9a7b3f;
      else if (sick === 'goldTooth') fill = 0xb9793f;
      else if (healed && problem === 'goldTooth') fill = GOLD;
      else if (sick === 'blueberry') fill = step === 0 ? 0xb9a4ee : 0xe2d8fb;
      else if (sick === 'icicle') fill = 0xcdeeff;
      else if (stump) fill = 0xffe9b8;
      const size = (stump ? 0.82 : 1) * (sick === 'wobbly' && step > 0 ? 0.5 + progress * 0.4 : 1);
      const pointed = look.teeth === 'pointy' || look.teeth === 'dino';
      const shape: Pt[] = rank === 0 ? [[-w, -h * 0.3], [-w * 0.7, -h], [0, -h * 1.1], [w * 0.7, -h], [w, -h * 0.3], [w * 0.86, h * 0.7], [0, h], [-w * 0.86, h * 0.7]]
        : rank === 1 ? [[-w, 0], [-w * 0.6, -h * 0.8], [0, -h * 1.15], [w * 0.6, -h * 0.8], [w, 0], [w * 0.6, h * 0.8], [0, h], [-w * 0.6, h * 0.8]]
          : [[-w, -h * 0.55], [-w * 0.5, -h], [0, -h * 0.92], [w * 0.5, -h], [w, -h * 0.55], [w * 0.95, h * 0.55], [w * 0.5, h], [0, h * 0.92], [-w * 0.5, h], [-w * 0.95, h * 0.55]];
      inkShape(g, at(smooth(shape, true, 5), size), { fill, line: 6, shade: mix(fill, 0x6a5ac0, 0.3), lit: 0.88 });
      const groove = mix(fill, 0x7a5a50, 0.55);
      if (stump) { for (const [a, b] of [[-0.4, -0.2], [0.3, 0.25]] as const) inkStroke(g, at([[a * w, b * h], [a * w + 15, b * h + 9], [a * w + 25, b * h - 5]]), 6, 0xb98a3a, 0.4); if (sick === 'broken' && step > 1) g.poly(flat(at(ellipse(0, 0, w * 0.6, h * 0.6)))).fill({ color: 0x9fd8ff, alpha: 0.7 }); }
      else if (rank === 0) inkStroke(g, at([[-w * 0.75, -h * 0.15], [0, -h * 0.32], [w * 0.75, -h * 0.15]]), 6, groove, 0.4);
      else if (rank === 1) { inkStroke(g, at([[-w * 0.6, 0], [0, -h * 0.2], [w * 0.6, 0]]), 6, groove, 0.4); g.poly(flat(at(ellipse(0, -h * 0.25, 8, 8)))).fill(0xffffff); }
      else {
        // Cusps with a cross of furrows between them, where the germs like it best.
        for (const [a, b] of (rank === 3 ? [[-0.48, -0.45], [0.48, -0.45], [-0.46, 0.46], [0.46, 0.46]] : [[0, -0.5], [0, 0.5]]) as Pt[]) g.poly(flat(at(ellipse(a * w, b * h, w * (rank === 3 ? 0.27 : 0.5), h * 0.26)))).fill({ color: 0xffffff, alpha: 0.75 });
        inkStroke(g, at([[-w * 0.72, 4], [-w * 0.3, -3], [w * 0.2, 4], [w * 0.72, -2]]), 7, groove, 0.4);
        if (rank === 3) inkStroke(g, at([[-3, -h * 0.68], [4, -h * 0.2], [-3, h * 0.25], [3, h * 0.68]]), 7, groove, 0.4);
      }
      if (pointed && !stump) g.poly(flat(at(starPoly(0, -h * 0.1, 4, 15, 5)))).fill(0xffffff).stroke({ color: groove, width: 3 });
      this.drawTrouble(g, at, w, h, index, sick, problem, step, progress, healed, time);
    }
  }

  /** What is wrong, seen from the chewing side. */
  private drawTrouble(g: Graphics, at: (points: readonly Pt[], k?: number) => Pt[], w: number, h: number, index: number, sick: string | null, problem: string | null, step: number, progress: number, healed: boolean, time: number): void {
    const dots = (n: number, colors: readonly number[], r: number, spread = 0.8): void => { for (let i = 0; i < n; i++) { const a = i * 2.4 + index; const far = spread * Math.sqrt((i + 0.5) / n); inkShape(g, at(ellipse(Math.cos(a) * w * far, Math.sin(a) * h * far, r + (i % 3) * 2, r + (i % 2) * 2, 10)), { fill: colors[i % colors.length]!, line: 3 }); } };
    const germ = (k: number, color = 0x9be02b): void => { const [x, y] = at([[Math.sin(time * 5) * 3, 0]])[0]!; const box = new Graphics(); drawGerm(box, color); this.germs.addChild(box); box.position.set(x, y); box.scale.set(k); };
    if (healed) {
      if (problem === 'cavity') inkShape(g, at(smooth([[-20, -8], [-4, -16], [16, -9], [21, 7], [3, 15], [-17, 10]], true, 5)), { fill: 0xe3f0ff, line: 4 });
      else if (problem === 'root') inkShape(g, at(ellipse(0, 0, 14, 12)), { fill: 0x2fc9c0, line: 4 });
      else if (problem === 'missing') for (const s of [-1, 1]) inkShape(g, at(ellipse(s * w, 0, 8, 13)), { fill: GOLD, line: 4 });
      return;
    }
    switch (sick) {
      case 'cavity': {
        const hole = smooth([[-26, -9], [-6, -20], [20, -12], [28, 8], [4, 21], [-23, 13]], true, 5);
        inkShape(g, at(hole), { fill: step === 0 ? 0x4a1d2c : 0x7a2a4a, line: 5 });
        if (step === 0) germ(0.32 * (1 - progress * 0.6));
        if (step === 1) dots(5, [0xd9c08a, 0xf2e2b8], 4 * (1 - progress), 0.35);
        if (step === 2) dots(4, [0x9be7ff], 5 * (1 - progress), 0.35);
        if (step === 3) g.poly(flat(at(hole, progress))).fill(0xe3f0ff);
        return;
      }
      case 'rotten': { for (const [a, b, r] of [[-0.4, -0.2, 11], [0.35, 0.3, 13], [0.2, -0.45, 8]] as const) g.poly(flat(at(ellipse(a * w, b * h, r, r * 0.8)))).fill(0x3d2b14); if (step === 0) germ(0.28, 0xc77bff); return; }
      case 'plaque': return step < 2 ? dots(step === 0 ? 8 : 9, step === 0 ? [0xd6dc2c, 0xe4e85a] : [0xffffff, 0xdff6ff], 8 * (step === 0 ? 1 : 1 - progress * 0.6)) : dots(4, [0xffffff], 7 * (1 - progress));
      case 'tartar': { for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; if (step > 0 || i / 9 < progress) continue; inkShape(g, at(ellipse(Math.cos(a) * w * 0.92, Math.sin(a) * h * 0.92, 13, 10, 10)), { fill: i % 2 ? 0xb59a5a : 0xcdb878, line: 3 }); } return; }
      case 'blueberry': return step < 2 ? dots(6, [0x5a34b8, 0x6d47cc], step === 0 ? 8 * (1 - progress * 0.4) : 5) : undefined;
      case 'microbes': return step === 0 ? dots(7, [0x9be02b, 0x5cc046], 5 * (1 - progress * 0.6)) : undefined;
      case 'root': { g.poly(flat(at(ellipse(0, 0, w * 0.55, h * 0.55)))).fill({ color: 0xff3d4f, alpha: 0.3 + Math.sin(time * 7) * 0.15 }); if (step > 2) inkShape(g, at(ellipse(0, 0, 16, 13)), { fill: 0x4a1d2c, line: 4 }); return; }
      case 'stuck': if (step === 0) inkShape(g, at(smooth([[w - 8, -h * 0.8], [w + 13, -h * 0.4], [w + 5, 0], [w + 15, h * 0.5], [w - 5, h * 0.8], [w - 11, 0]], true, 5)), { fill: 0x4fae2b, line: 5, shade: true, lit: 0.8 }); else if (progress < 0.9) for (const b of [-0.4, 0.1, 0.5]) g.poly(flat(at(ellipse(w, b * h, 5, 5)))).fill(0x4fae2b); return;
      case 'carrot': if (step === 0) { inkShape(g, at(ellipse(w - 2, 0, 24, 24)), { fill: 0xff8a1f, line: 6, shade: true, lit: 0.8 }); inkShape(g, at(ellipse(w - 2, 0, 9, 9)), { fill: 0xffb35a, line: 0 }); } else dots(6, [0xff8a1f], 5 * (1 - progress)); return;
      case 'fishbone': if (step === 0) { inkStroke(g, at([[w - 4, -h - 16], [w, h + 16]]), 11, INK, 1); inkStroke(g, at([[w - 4, -h - 16], [w, h + 16]]), 5, 0xffffff, 1); for (const b of [-0.6, 0, 0.6]) { inkStroke(g, at([[w - 21, b * h - 8], [w - 2, b * h], [w + 17, b * h - 8]]), 9, INK, 1); inkStroke(g, at([[w - 21, b * h - 8], [w - 2, b * h], [w + 17, b * h - 8]]), 4, 0xffffff, 1); } } return;
      case 'icicle': for (const [a, r] of [[-0.5, 13], [0.1, 18], [0.62, 11]] as const) inkShape(g, at(starPoly(a * w, 0, 6, r * (1 - progress * 0.7), r * 0.55 * (1 - progress * 0.7))), { fill: 0xa9e6ff, line: 4 }); return;
      case 'goldTooth': if (step === 0) for (const r of [0.3, 0.6]) g.poly(flat(at(ellipse(0, 0, w * r, h * r)))).stroke({ color: 0x6b3d1a, width: 5 }); return;
      case 'bite': for (const [a, b] of [[-0.35, -0.2], [0.4, 0.3]] as const) inkShape(g, at(ellipse(a * w, b * h, 11 * (1 - progress * 0.8), 9 * (1 - progress * 0.8))), { fill: 0x3a6bff, line: 4 }); return;
      case 'crooked': if (step > 0 && progress > 0) inkShape(g, at(ellipse(0, -h, 10, 8)), { fill: 0xdfe6ff, line: 4 }); return;
      default: return;
    }
  }
}
