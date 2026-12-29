import { Graphics } from 'pixi.js';
import type { Head } from '../core/salon-head';
import { BACK_SECONDS, CHASE_GOALS, CHASE_SECONDS, type ChaseEvent, EAR_REACH, PUG, PUG_EARS, type ReadonlyChaseState } from '../core/wrinkles';
import { CHASE } from './beauty-text';
import { at } from './clinic-draw';
import { FinaleFrame } from './finale-frame';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';

const FUR = 0xeac98f;
const MASK = 0x5a4048;
/** Lines the face keeps for itself; they vanish while its wrinkles are behind the ears. */
const FOLDS: readonly (readonly Pt[])[] = [
  [[-150, -196], [0, -222], [150, -196]], [[-190, -150], [0, -178], [190, -150]], [[-120, -112], [0, -134], [120, -112]], [[-300, 10], [-262, 70], [-190, 104]], [[300, 10], [262, 70], [190, 104]],
  [[-296, 86], [-240, 150], [-160, 176]], [[296, 86], [240, 150], [160, 176]], [[-40, -60], [0, -84], [40, -60]], [[-130, 232], [0, 252], [130, 232]],
];

/** Sir Knautsch. `folds` 0 to 1 is how much of his face is with him, `stuffed` how much is behind the ears. */
function drawPug(g: Graphics, x: number, y: number, k: number, folds: number, stuffed: number, look: Pt, glad: boolean, time: number): void {
  const p = (pts: readonly Pt[]): Pt[] => at(pts, x, y, k);
  inkShape(g, p(smooth([[-190, 170], [190, 170], [330, 420], [-330, 420]], true, 6)), { fill: FUR, line: 10 * k, shade: true, lit: 0.94 });
  inkShape(g, p(wonkyBox(-190, 236, 380, 54, 22, 3)), { fill: 0xff3d5a, line: 9 * k, shade: true, lit: 0.94 });
  inkShape(g, p(ellipse(0, 300, 40, 40, 24)), { fill: 0xffd21f, line: 8 * k, shade: true, lit: 0.86 });
  inkShape(g, p(smooth([[-250, -210], [-110, -262], [110, -262], [250, -210], [340, -60], [344, 90], [250, 214], [90, 268], [-90, 268], [-250, 214], [-344, 90], [-340, -60]], true, 7)), { fill: FUR, line: 13 * k, shade: true, lit: 0.96 });
  // Ears with something in them
  for (const s of [-1, 1]) {
    const f = Math.sin(time * 2 + s) * 6;
    const fat = stuffed * 34;
    inkShape(g, p(smooth([[s * 226, -232], [s * (330 + fat), -262], [s * (440 + fat), -170 + f], [s * (432 + fat), -40 + f], [s * 370, 6], [s * 316, -90]], true, 7)), { fill: MASK, line: 11 * k, shade: true, lit: 0.92 });
    for (let i = 0; i < Math.round(stuffed * 5); i++) inkStroke(g, p([[s * (330 + i * 12), -176 + i * 26], [s * (366 + i * 12), -190 + i * 26], [s * (400 + i * 8), -170 + i * 26]]), 9 * k, shadeOf(MASK, 0.6), 0.3);
  }
  FOLDS.forEach((fold, i) => { const s = Math.max(0, Math.min(1, folds * FOLDS.length - i)); if (s > 0) inkStroke(g, p(fold), 19 * k * s, mix(FUR, 0x6b4030, 0.5), 0.2); });
  // Muzzle, tongue, nose
  if (glad) inkShape(g, p(smooth([[-46, 150], [46, 150], [40, 224 + Math.sin(time * 9) * 8], [0, 244 + Math.sin(time * 9) * 8], [-40, 224]], true, 6)), { fill: 0xff6f96, line: 8 * k, shade: true, lit: 0.9 });
  inkShape(g, p(smooth([[-150, 40], [-70, -4], [0, 8], [70, -4], [150, 40], [160, 120], [84, 172], [0, 142], [-84, 172], [-160, 120]], true, 7)), { fill: MASK, line: 10 * k, shade: true, lit: 0.94 });
  inkShape(g, p(smooth([[-52, 16], [0, 2], [52, 16], [30, 62], [0, 76], [-30, 62]], true, 6)), { fill: INK, line: 0 });
  g.ellipse(x - 18 * k, y + 22 * k, 13 * k, 7 * k).fill(0xffffff);
  inkStroke(g, p([[0, 70], [0, 100], [-4, 136]]), 9 * k, INK, 0.6);
  for (const s of [-1, 1]) for (const d of [0, 24]) g.circle(x + s * (92 + d) * k, y + (78 + d) * k, 5 * k).fill(INK);
  for (const s of [-1, 1]) {
    const [ex, ey] = [x + s * 178 * k, y + (s < 0 ? -36 : -28) * k];
    const r = (s < 0 ? 72 : 64) * k;
    inkShape(g, ellipse(ex, ey, r, r * 1.04, 32), { fill: 0xffffff, line: 11 * k, shade: 0xcfd8fb, lit: 0.9 });
    const len = Math.hypot(look[0] - ex, look[1] - ey) || 1;
    const far = Math.min(1, len / 200) * r * 0.36;
    const [ix, iy] = [ex + ((look[0] - ex) / len) * far, ey + ((look[1] - ey) / len) * far];
    g.circle(ix, iy, r * 0.56).fill(0x3b2417).circle(ix - r * 0.18, iy - r * 0.2, r * 0.17).fill(0xffffff);
    const blink = Math.max(0, 1 - Math.abs((time % 3.7) - 0.1) * 11);
    const lid = Math.max(blink, 0.16);
    g.poly(flat(ellipse(ex, ey, r, r * 1.04, 36).map(([a, b]): Pt => [a, Math.min(b, ey - r + lid * 2 * r)]))).fill(shadeOf(FUR, 0.2));
  }
}

/** The wrinkle chase on the screen. */
export class WrinkleScene extends FinaleFrame {
  private readonly room = new Graphics();
  private readonly pug = new Graphics();
  private readonly life = new Graphics();
  private roomKey = '';
  /** Where things have just popped, for the rings. */
  private pops: { x: number; y: number; at: number }[] = [];
  private jelly = 0;
  private back = 0;
  private home = 0;

  constructor(width: number, compact: boolean) {
    super(width, compact, CHASE.verdicts);
    this.stage.addChild(this.room, this.pug, this.life);
  }

  override seat(head: Head): void {
    super.seat(head);
    this.pops = [];
    this.jelly = this.back = 0;
  }

  handle(event: ChaseEvent): void {
    if (event.type === 'finished') return this.finish(event.stars);
    if (event.type === 'called') { this.jelly = 1; return this.say(CHASE.back, BACK_SECONDS); }
    const { x, y } = event;
    this.pops.push({ x, y, at: this.time });
    this.jelly = 1;
    switch (event.type) {
      case 'tucked':
        this.fx.burst('star', 5 + event.points * 2, x, y, { speed: 420, life: 0.7 });
        this.say(`Weg damit! +${event.points}`, 1.2);
        break;
      case 'hopped': this.fx.burst('puff', 8, x, y, { speed: 220, gravity: 0, life: 0.5 }); this.say(CHASE.hop, 2); break;
      case 'merged': this.fx.burst('foam', 9, x, y, { speed: 360, life: 0.5, tint: FUR }); this.say(event.size > 2 ? CHASE.big : CHASE.merge, 1.6); break;
    }
  }

  private drawRoom(): void {
    const key = String(this.layout.width);
    if (key === this.roomKey) return;
    this.roomKey = key;
    const g = this.room.clear();
    const half = this.layout.width / 2 + 60;
    g.rect(-half, -200, half * 2, 1500).fill(0x7a3fc0);
    for (let i = -Math.ceil(half / 150); i <= half / 150; i++) g.rect(i * 150 - 34, -200, 68, 1500).fill({ color: 0xffffff, alpha: 0.08 });
    // A cushion fit for a sir
    inkShape(g, smooth([[-620, 800], [-560, 700], [0, 676], [560, 700], [620, 800], [600, 1100], [-600, 1100]], true, 8), { fill: 0xffc21a, line: 12, shade: true, lit: 0.96 });
    for (const s of [-1, 1]) inkShape(g, starPoly(s * 590, 720, 9, 46, 26, 0.2), { fill: 0xff3d8b, line: 8 });
  }

  private drawWrinkle(g: Graphics, w: ReadonlyChaseState['wrinkles'][number]): void {
    const { time } = this;
    const k = 0.86 + w.size * 0.24;
    const wag = Math.sin(time * 6 + w.id) * 7;
    const fill = w.gold ? 0xffc62a : mix(FUR, 0xff8a6a, 0.42);
    const roll: Pt[] = at([[-66, 14 + wag * 0.5], [-34, -14 - wag * 0.4], [0, -20 + wag * 0.3], [34, -14 + wag * 0.4], [66, 14 - wag * 0.5]], w.x, w.y, k);
    for (let i = w.size - 1; i >= 0; i--) {
      const line = roll.map(([x, y]): Pt => [x, y + i * 26 * k]);
      for (const [width, color] of [[52, INK], [36, i ? shadeOf(fill, 0.16) : fill]] as const) {
        const path = smooth(line, false, 6);
        g.moveTo(...path[0]!);
        for (const q of path.slice(1)) g.lineTo(...q);
        g.stroke({ width: width * k, color, cap: 'round', join: 'round' });
      }
    }
    inkStroke(g, roll.slice(0, 3).map(([x, y]): Pt => [x + 6, y - 9 * k]), 8 * k, 0xffffff, 0.2);
    for (const s of [-1, 1]) g.circle(w.x + s * 17 * k, w.y - 18 * k, 10 * k).fill(0xffffff).stroke({ color: INK, width: 4 }).circle(w.x + s * 17 * k + wag * 0.3, w.y - 17 * k, 4.5 * k).fill(INK);
    inkStroke(g, at([[-10, 2], [0, 9], [10, 2]], w.x, w.y, k), 6 * k, INK, 0.4);
    if (w.gold) inkShape(g, starPoly(w.x + 58 * k, w.y - 28 * k, 4, 22 + Math.sin(time * 9) * 5, 6), { fill: 0xffffff, line: 3 });
  }

  protected override trophy(g: Graphics, x: number, y: number, k: number): void {
    drawPug(g, x, y - 40 * k, 0.3 * k, this.back, 0, [x - 300, y - 200], true, this.time);
  }
  /** A little roll of skin. */
  protected override icon(g: Graphics, x: number, y: number, k: number): void { for (const d of [-14, 4, 22]) { inkStroke(g, at([[-30, d], [0, d - 16], [30, d]], x, y, k), 17 * k, INK, 0.6); inkStroke(g, at([[-27, d], [0, d - 15], [27, d]], x, y, k), 9 * k, FUR, 0.6); } }

  update(s: ReadonlyChaseState, dt: number): void {
    const done = s.phase === 'done';
    this.begin(dt, done);
    this.stage.visible = !done;
    this.jelly *= Math.exp(-dt * 5);
    this.back = done ? Math.min(1, this.back + dt * 0.8) : 0;
    if (!done) {
      this.drawRoom();
      const g = this.pug.clear();
      const coming = s.phase === 'back' ? Math.min(1, (s.time - s.since) / (BACK_SECONDS - 0.3)) : 0;
      const stuffed = Math.min(1, s.tucked / 24) * (1 - coming);
      // Plop, plop, plop: one fold after the other is home again.
      const home = Math.floor(coming * 9);
      if (home > this.home) { const a = home * 2.4; const [px, py] = [PUG.x + Math.cos(a) * 210, PUG.y + Math.sin(a) * 160]; this.pops.push({ x: px, y: py, at: this.time }); this.fx.burst('star', 6, px, py, { speed: 380, life: 0.6 }); this.jelly = 1; }
      this.home = home;
      const finger = Object.values(s.fingers)[0];
      const eyes: Pt = finger ? [finger.x, finger.y] : [Math.sin(this.time * 0.9) * 300, 560];
      const wob = this.calm ? 0 : Math.sin(this.time * 34) * this.jelly * 5;
      drawPug(g, PUG.x + wob, PUG.y - 8, 1, 1 - stuffed, stuffed, eyes, s.phase === 'back', this.time);
      const h = this.life.clear();
      // Where they belong
      const calling = s.phase === 'play' && (s.time - s.since < 6 || this.time < this.helpUntil);
      if (calling) for (const ear of PUG_EARS) {
        const out = Math.sign(ear.x);
        const step = Math.sin(this.time * 6) * 14;
        inkShape(h, at([[-out * 60, -16], [out * 6, -16], [out * 6, -44], [out * 62, 0], [out * 6, 44], [out * 6, 16], [-out * 60, 16]], ear.x - out * (EAR_REACH - 30) + step * out, ear.y + 24, 1), { fill: 0xffd21f, line: 7 });
      }
      this.pops = this.pops.filter((p) => this.time - p.at < 0.4);
      for (const p of this.pops) { const t = (this.time - p.at) / 0.4; h.circle(p.x, p.y, 30 + t * 90).stroke({ color: 0xffffff, width: 14 * (1 - t) }); }
      for (const w of s.wrinkles) if (w.hidden <= 0) this.drawWrinkle(h, w);
      this.progress(s.points, CHASE_GOALS[s.level], s.phase === 'back' ? 0 : 1 - (s.time - s.since) / CHASE_SECONDS);
    }
    this.finishFrame(s.points, s.time - s.since < 5 ? CHASE.start : CHASE.go);
  }
}
