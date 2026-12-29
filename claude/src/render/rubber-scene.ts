import { Graphics } from 'pixi.js';
import { HANDLES, type Handle, NEAR, PEGS, REST, RUBBER_GOALS, RUBBER_SECONDS, type ReadonlyRubberState, type RubberEvent, SHAPES, type ShapeId, goalOf } from '../core/rubber';
import { RUBBER } from './beauty-text';
import { at, turned } from './clinic-draw';
import { FinaleFrame } from './finale-frame';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';

/** Once round the face. */
const ROUND: readonly Handle[] = ['top', 'browRight', 'earRight', 'cheekRight', 'chin', 'cheekLeft', 'earLeft', 'browLeft'];
type Places = (h: Handle) => { x: number; y: number };
const outlineOf = (place: Places): Pt[] => smooth(ROUND.map((h): Pt => { const { x, y } = place(h); return [x, y]; }), true, 10);

/** The rubber face on the screen: everything in it follows the eight handles. */
export class RubberScene extends FinaleFrame {
  private readonly room = new Graphics();
  private readonly picture = new Graphics();
  private roomKey = '';
  private flash = -9;
  private matches = 0;
  private shown: ShapeId | null = null;
  private shapeAt = -9;

  constructor(width: number, compact: boolean) {
    super(width, compact, RUBBER.verdicts);
    this.stage.addChild(this.room, this.picture);
  }

  handle(event: RubberEvent): void {
    switch (event.type) {
      case 'finished': return this.finish(event.stars);
      case 'pegged': if (event.on) { const { x, y } = REST[event.handle]; this.fx.burst('star', 4, x, y, { speed: 240, life: 0.4 }); } else this.say(RUBBER.off, 1.2); return;
      case 'noPegs': return this.say(RUBBER.noPegs, 2.6);
      case 'matched': this.flash = this.time; this.say(RUBBER.matched[this.matches++ % RUBBER.matched.length]!, 1.6); return this.fx.burst('confetti', 34, 0, 440, { speed: 720, life: 1.4 });
      default: return;
    }
  }

  private drawRoom(): void {
    const key = String(this.layout.width);
    if (key === this.roomKey) return;
    this.roomKey = key;
    const g = this.room.clear();
    const half = this.layout.width / 2 + 60;
    g.rect(-half, -200, half * 2, 1500).fill(0x3b2f63);
    // A photographer's screen with a lamp on each side
    inkShape(g, wonkyBox(-470, 142, 940, 690, 30, 5), { fill: 0xfff3dc, line: 13, shade: 0xe8d6b4, lit: 0.97 });
    for (const s of [-1, 1]) { g.poly([s * 560, 250, s * 440, 330, s * 440, 620, s * 560, 330]).fill({ color: 0xfff3a0, alpha: 0.25 }); inkShape(g, at([[-44, -40], [44, -56], [44, 56], [-44, 40]], s * 590, 290, 1).map(([x, y]): Pt => [x, y]), { fill: 0xffd21f, line: 9, shade: true, lit: 0.9 }); inkStroke(g, [[s * 590, 340], [s * 592, 560], [s * 590, 830]], 17, INK, 0.9); }
  }

  private drawFace(g: Graphics, place: Places, wild: boolean): void {
    const { time } = this;
    const look = this.head?.look;
    const skin = look?.skin ?? 0xffd9b8;
    const hair = look?.hairColor ?? 0x7a3b1d;
    const moved = (h: Handle): Pt => [place(h).x - REST[h].x, place(h).y - REST[h].y];
    const blend = (base: Pt, parts: readonly (readonly [Handle, number])[]): Pt => parts.reduce((p, [h, k]): Pt => { const [dx, dy] = moved(h); return [p[0] + dx * k, p[1] + dy * k]; }, base);
    // Ears hang on where they are pulled.
    for (const s of [-1, 1] as const) { const { x, y } = place(s < 0 ? 'earLeft' : 'earRight'); inkShape(g, ellipse(x + s * 12, y, 38, 52, 26), { fill: skin, line: 9, shade: true, lit: 0.86 }); inkStroke(g, [[x + s * 6, y - 22], [x + s * 26, y - 4], [x + s * 10, y + 22]], 8, shadeOf(skin, 0.5), 0.3); }
    const outline = outlineOf(place);
    inkShape(g, outline, { fill: skin, line: 13, shade: true, lit: 0.95, anchor: [0.4, 0.35] });
    for (const h of ['cheekLeft', 'cheekRight'] as const) { const [x, y] = blend([h === 'cheekLeft' ? -112 : 112, 520], [[h, 0.55], [h === 'cheekLeft' ? 'earLeft' : 'earRight', 0.2]]); g.poly(flat(ellipse(x, y, 40, 26, 20))).fill(mix(skin, 0xff2f62, 0.28)); }
    // Hair along the top
    const [bl, tp, br] = [place('browLeft'), place('top'), place('browRight')];
    inkShape(g, smooth([[bl.x - 26, bl.y + 26], [(bl.x + tp.x) / 2 - 34, (bl.y + tp.y) / 2 - 44], [tp.x, tp.y - 58], [(br.x + tp.x) / 2 + 34, (br.y + tp.y) / 2 - 44], [br.x + 26, br.y + 26], [(br.x + tp.x) / 2 + 6, (br.y + tp.y) / 2 + 40], [tp.x + 14, tp.y + 34], [(bl.x + tp.x) / 2 - 6, (bl.y + tp.y) / 2 + 44]], true, 7), { fill: hair, line: 11, shade: true, lit: 0.92 });
    for (const s of [-1, 1] as const) {
      const [brow, ear] = s < 0 ? (['browLeft', 'earLeft'] as const) : (['browRight', 'earRight'] as const);
      const [x, y] = blend([s * 78, 402], [[brow, 0.42], [ear, 0.24], ['top', 0.12]]);
      const [bx, by] = moved(brow);
      const [ex] = moved(ear);
      const [rx, ry] = [Math.max(26, 47 + (ex * s) * 0.18 + bx * s * 0.12), Math.max(28, 53 - by * 0.22 - moved('top')[1] * 0.12)];
      inkShape(g, ellipse(x, y, rx, ry, 32), { fill: 0xffffff, line: 9, shade: 0xcfd8fb, lit: 0.9 });
      g.circle(x + Math.sin(time * 1.1) * rx * 0.24, y + (wild ? 4 : 0), 24).fill(INK).circle(x + Math.sin(time * 1.1) * rx * 0.24, y + (wild ? 4 : 0), 19).fill(look?.eyeColor ?? 0x2f9bff).circle(x + Math.sin(time * 1.1) * rx * 0.24, y + (wild ? 4 : 0), wild ? 6 : 10).fill(INK);
      const tilt = by * 0.2 * s;
      inkStroke(g, [[x - 50, y - ry - 18 - tilt], [x, y - ry - 32], [x + 50, y - ry - 18 + tilt]], 24, INK, 0.4);
      inkStroke(g, [[x - 46, y - ry - 18 - tilt], [x, y - ry - 31], [x + 46, y - ry - 18 + tilt]], 14, look?.browColor ?? hair, 0.4);
    }
    const [nx, ny] = blend([0, 480], [['top', 0.16], ['chin', 0.24], ['cheekLeft', 0.14], ['cheekRight', 0.14]]);
    const stretch = 1 + (moved('chin')[1] - moved('top')[1]) / 420;
    inkShape(g, smooth([[nx - 12, ny - 48 * stretch], [nx + 14, ny - 40 * stretch], [nx + 40, ny + 14], [nx, ny + 30], [nx - 38, ny + 16]], true, 6), { fill: mix(skin, 0xff4a55, 0.26), line: 8, shade: true, lit: 0.84 });
    const [mx, my] = blend([0, 584], [['chin', 0.5], ['cheekLeft', 0.2], ['cheekRight', 0.2]]);
    const [cl, cr] = [moved('cheekLeft'), moved('cheekRight')];
    const half = Math.max(30, 74 + (cr[0] - cl[0]) * 0.22);
    const [lift, right] = [cl[1] * 0.3, cr[1] * 0.3];
    if (wild) { inkShape(g, smooth([[mx - half, my - 6 + lift], [mx, my - 16], [mx + half, my - 6 + right], [mx + half * 0.6, my + 30], [mx, my + 42], [mx - half * 0.6, my + 30]], true, 7), { fill: 0x3a0626, line: 9 }); g.poly(flat(ellipse(mx, my + 24, half * 0.42, 13, 18))).fill(0xff5f8a); }
    else inkStroke(g, [[mx - half, my - 8 + lift], [mx, my + 14], [mx + half, my - 8 + right]], 15, INK, 0.4);
  }

  update(s: ReadonlyRubberState, dt: number): void {
    const done = s.phase === 'done';
    this.begin(dt, done);
    this.stage.visible = !done;
    if (s.shape !== this.shown) { this.shown = s.shape; this.shapeAt = this.time; }
    if (!done) {
      const { time } = this;
      this.drawRoom();
      const g = this.picture.clear();
      const goal: Places = (h) => goalOf(s.shape, h);
      const shadow = outlineOf(goal);
      const grown = Math.min(1, (time - this.shapeAt) * 3);
      // The shadow behind, and its rim in front, so it is never hidden.
      g.poly(flat(shadow.map(([x, y]): Pt => [x + 16, y + 18]))).fill({ color: 0x4b3b7a, alpha: 0.55 * grown });
      const pulled = Object.keys(s.fingers).length > 0 || s.pegs.length > 0;
      this.drawFace(g, (h) => s.handles[h], pulled);
      const near = Math.min(1, s.held * 2);
      shadow.forEach((p, i) => { if (i % 4 < 2) { const q = shadow[(i + 1) % shadow.length]!; g.moveTo(...p).lineTo(...q).stroke({ width: 15, color: INK, alpha: grown, cap: 'round' }); } });
      shadow.forEach((p, i) => { if (i % 4 < 2) { const q = shadow[(i + 1) % shadow.length]!; g.moveTo(...p).lineTo(...q).stroke({ width: 8, color: mix(0xffd21f, 0x3fdc5a, near), alpha: grown, cap: 'round' }); } });
      if (time - this.flash < 0.25) g.rect(-900, 130, 1800, 720).fill({ color: 0xffffff, alpha: 0.7 * (1 - (time - this.flash) * 4) });
      const helped = s.level === 'easy' || time < this.helpUntil;
      for (const h of HANDLES) {
        const { x, y } = s.handles[h];
        const want = goal(h);
        const [dx, dy] = [want.x - x, want.y - y];
        const len = Math.hypot(dx, dy);
        const wanted = SHAPES[s.shape]?.[h] !== undefined;
        const fits = len <= NEAR[s.level];
        const wrong = s.pegs.includes(h) && !fits;
        if (s.pegs.includes(h)) this.drawPeg(g, x + (wrong ? Math.sin(time * 30) * 5 : 0), y, Math.atan2(y - 450, x), wrong ? 0xff4a4a : fits ? 0x7fe07a : undefined);
        else {
          const r = (wanted ? 21 + Math.sin(time * 6) * 3 : 15);
          g.circle(x, y, r + 6).fill(INK).circle(x, y, r).fill(!fits ? 0xffd21f : wanted ? 0x3fdc5a : 0xffffff);
        }
        if (helped && wanted && len > 40) {
          const [ux, uy] = [dx / len, dy / len];
          const o = 36 + ((time * 50) % 18);
          const p = (a: number, b: number): Pt => [x + ux * (o + a) - uy * b, y + uy * (o + a) + ux * b];
          inkShape(g, [p(0, -9), p(20, -9), p(20, -21), p(46, 0), p(20, 21), p(20, 9), p(0, 9)], { fill: 0xff3d8b, line: 5 });
        }
      }
      // Pegs that are left
      for (let i = 0; i < PEGS - s.pegs.length; i++) this.drawPeg(g, -500 + i * 62, 908, -Math.PI / 2);
      this.progress(s.points, RUBBER_GOALS[s.level], 1 - (s.time - s.since) / RUBBER_SECONDS);
    }
    this.finishFrame(s.points, s.time - s.since < 6 && !s.points ? RUBBER.start : s.pegs.some((h) => Math.hypot(s.handles[h].x - goalOf(s.shape, h).x, s.handles[h].y - goalOf(s.shape, h).y) > NEAR[s.level]) ? RUBBER.wrong : RUBBER.go);
  }

  /** A clothes peg, pointing outwards. */
  private drawPeg(g: Graphics, x: number, y: number, angle: number, fill = 0xffc27a): void {
    for (const d of [-1, 1]) inkShape(g, turned(([[-14, d * 3], [66, d * 9], [66, d * 26], [20, d * 22], [-14, d * 15]] as Pt[]), angle, x, y), { fill, line: 6, shade: true, lit: 0.88 });
    const [[cx, cy]] = turned([[24, 0]], angle, x, y) as [Pt];
    g.circle(cx, cy, 11).stroke({ color: INK, width: 9 }).circle(cx, cy, 11).stroke({ color: 0xdfe6ff, width: 4 });
  }

  protected override trophy(g: Graphics, x: number, y: number, k: number): void { inkShape(g, at(wonkyBox(-64, -74, 128, 150, 10, 4), x, y, k), { fill: 0xffffff, line: 8 * k }); inkShape(g, at(smooth([[-34, -20], [0, -54], [40, -28], [30, 20], [4, 38], [-28, 18]], true, 6), x, y, k), { fill: this.head?.look.skin ?? 0xffd9b8, line: 6 * k, shade: true, lit: 0.88 }); for (const s of [-1, 1]) g.circle(x + s * 13 * k, y - 16 * k, 5 * k).fill(INK); inkStroke(g, at([[-14, 6], [2, 16], [20, 2]], x, y, k), 6 * k, INK, 0.4); inkShape(g, starPoly(x + 56 * k, y - 66 * k, 5, 22 * k, 10 * k), { fill: 0xffd21f, line: 5 * k }); }
  protected override icon(g: Graphics, x: number, y: number, k: number): void { inkShape(g, ellipse(x, y, 27 * k, 30 * k, 24), { fill: 0xffc9a3, line: 5 * k, shade: true, lit: 0.86 }); for (const s of [-1, 1]) g.circle(x + s * 9 * k, y - 5 * k, 4 * k).fill(INK); inkStroke(g, at([[-12, 9], [0, 17], [12, 9]], x, y, k), 5 * k, INK, 0.4); }
}
