import { Container, Graphics } from 'pixi.js';
import { FLIGHT_SECONDS, LIP_GOALS, LIP_ROUNDS, type LipEvent, Lips, type ReadonlyLipState, worth } from '../core/lips';
import { Salon } from '../core/salon';
import type { Head } from '../core/salon-head';
import { LIPS } from './beauty-text';
import { at } from './clinic-draw';
import { centre, label } from './controls';
import { FinaleFrame } from './finale-frame';
import { INK, type Pt, ellipse, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';
import { type Rect, contains } from './layout';
import { SalonHeadView } from './salon-head';

export type LipButton = 'pump' | 'stop';
export const lipButtons = (half: number): Record<LipButton, Rect> => ({ pump: { x: half - 292, y: 330, w: 258, h: 330 }, stop: { x: 34 - half, y: 400, w: 258, h: 260 } });
export function lipTarget(half: number, x: number, y: number): LipButton | null {
  for (const [name, rect] of Object.entries(lipButtons(half)) as [LipButton, Rect][]) if (contains(rect, x, y)) return name;
  return null;
}

/** Two tubes and a valve, as big as they have been pumped. */
function drawLips(g: Graphics, x: number, y: number, k: number, shake: number): void {
  const p = (pts: readonly Pt[]): Pt[] => at(pts, x + shake, y, k);
  for (const d of [1, -1]) inkShape(g, p(smooth([[-112, 0], [-70, d * 40], [0, d * (d < 0 ? 26 : 46)], [70, d * 40], [112, 0], [0, d * 4]], true, 8)), { fill: 0xff3d5a, line: 8, shade: true, lit: 0.92 });
  inkStroke(g, p([[-72, -24], [-40, -31], [-12, -22]]), 10 * k, 0xffffff, 0.2);
  inkStroke(g, p([[-50, 30], [0, 38], [50, 30]]), 6 * k, 0xc01838, 0.3);
  for (const s of [-1, 1]) inkStroke(g, p([[s * 64, -26], [s * 70, 0], [s * 64, 26]]), 6 * k, 0xc01838, 0.4);
  // A stopper with a cap on a string
  inkShape(g, p(wonkyBox(103, -12, 22, 24, 5, 1)), { fill: 0xffd21f, line: 6 });
  inkShape(g, p(wonkyBox(122, -18, 16, 36, 6, 1)), { fill: 0x3a7bff, line: 6 });
  inkStroke(g, p([[132, 16], [126, 40], [106, 34]]), 6 * k, INK, 0.5);
}

/** Inflatable lips on the screen. */
export class LipScene extends FinaleFrame {
  private readonly room = new Graphics();
  private readonly wall = new Container();
  private readonly slot = new Container();
  private readonly marks = new Graphics();
  private readonly mouth = new Graphics();
  private readonly prize = label('', 110, 'Bangers', 0xffd21f);
  private readonly mood = new Salon(1).state;
  private patient: SalonHeadView | null = null;
  private roomKey = '';
  private size = 0;

  constructor(width: number, compact: boolean) {
    super(width, compact, LIPS.verdicts);
    this.prize.style.stroke = { color: INK, width: 18, join: 'round' };
    this.slot.scale.set(0.86);
    this.stage.addChild(this.room, this.wall, this.slot, this.marks, this.prize);
  }

  override seat(head: Head): void {
    super.seat(head);
    this.patient?.view.destroy({ children: true });
    this.patient = new SalonHeadView(head, true);
    this.slot.addChild(this.patient.view, this.mouth);
    this.size = 0;
  }

  handle(event: LipEvent): void {
    switch (event.type) {
      case 'finished': return this.finish(event.stars);
      case 'pumped': this.fx.burst('puff', 5, 0, 600, { speed: 260, gravity: 0, life: 0.5 }); if (event.warning) this.say(LIPS.tremble, 9); return;
      case 'banked': this.say(LIPS.banked, 1.3); return this.fx.burst('star', 8 + event.points, 0, 560, { speed: 620, life: 0.9 });
      case 'slept': return this.say(LIPS.slept, 1.3);
      case 'flown': this.say(LIPS.flown, FLIGHT_SECONDS); return this.fx.burst('puff', 30, 0, 560, { speed: 700, gravity: 0, life: 1 });
      case 'round': this.say('', 0); return;
    }
  }

  private drawRoom(): void {
    const key = String(this.layout.width);
    if (key === this.roomKey) return;
    this.roomKey = key;
    const g = this.room.clear();
    const half = this.layout.width / 2;
    g.rect(-half - 60, -200, half * 2 + 120, 1500).fill(0x57b8ff);
    // A sea to try them out
    for (const [y, color] of [[700, 0x2f9bff], [770, 0x2580e0]] as const) g.poly([-half - 60, 1400, ...Array.from({ length: 41 }, (_, i) => [-half - 60 + ((half * 2 + 120) * i) / 40, y + (i % 2) * 22]).flat(), half + 60, 1400]).fill(color);
    for (const c of this.wall.removeChildren()) c.destroy({ children: true });
    for (const [name, r] of Object.entries(lipButtons(half)) as [LipButton, Rect][]) {
      const [cx, cy] = centre(r);
      const plate = new Graphics();
      inkShape(plate, wonkyBox(r.x, r.y, r.w, r.h, 34, 5), { fill: name === 'pump' ? 0xff3d8b : 0x19d3b0, line: 10, shade: true, lit: 0.95 });
      if (name === 'pump') { inkShape(plate, wonkyBox(cx - 26, cy - 40, 52, 92, 12, 2), { fill: 0xffd21f, line: 7, shade: true, lit: 0.9 }); inkShape(plate, wonkyBox(cx - 72, cy + 44, 144, 30, 10, 2), { fill: 0x4b3b7a, line: 6 }); }
      else { inkShape(plate, wonkyBox(cx - 58, cy - 40, 116, 84, 14, 2), { fill: 0xffd21f, line: 7, shade: true, lit: 0.92 }); plate.moveTo(cx - 34, cy - 42).arc(cx, cy - 42, 34, Math.PI, 0).stroke({ color: INK, width: 17 }); plate.circle(cx, cy, 13).fill(INK); }
      const text = label(LIPS.buttons[name], 60, 'Bangers', 0xffffff);
      text.style.stroke = { color: INK, width: 12, join: 'round' };
      text.scale.set(Math.min(1, (r.w - 30) / text.width));
      text.position.set(cx, r.y + r.h - 46);
      this.wall.addChild(plate, text);
    }
  }

  protected override trophy(g: Graphics, x: number, y: number, k: number): void { drawLips(g, x, y, 0.8 * k, 0); }
  protected override icon(g: Graphics, x: number, y: number, k: number): void { drawLips(g, x, y, 0.3 * k, 0); }

  update(s: ReadonlyLipState, dt: number): void {
    const done = s.phase === 'done';
    this.begin(dt, done);
    this.stage.visible = !done;
    const trembling = Lips.trembles(s);
    const alarm = Lips.alarm(s);
    if (!done) {
      this.drawRoom();
      const { time } = this;
      const goal = s.phase === 'flying' ? 0 : s.strokes;
      this.size += (goal - this.size) * (1 - Math.exp(-dt * (s.phase === 'flying' ? 2.4 : 14)));
      const quiet = this.calm ? 0.4 : 1;
      const shake = trembling ? Math.sin(time * 52) * (4 + alarm * 11) * quiet : 0;
      let [x, y, turn] = [0, 100, trembling ? Math.sin(time * 37) * 0.018 * alarm : 0];
      if (s.phase === 'flying' && !this.calm) {
        const t = (s.time - s.since) / FLIGHT_SECONDS;
        const wild = Math.sin(Math.min(1, t) * Math.PI) ** 0.7;
        [x, y, turn] = [Math.sin(t * 14) * 420 * wild, 100 - Math.abs(Math.sin(t * 9)) * 210 * wild, Math.sin(t * 10) * 1.3 * wild];
      } else if (s.phase === 'flying') y -= 40 * Math.sin(((s.time - s.since) / FLIGHT_SECONDS) * Math.PI);
      this.slot.pivot.set(0, 440);
      this.slot.position.set(x, y + 440 * 0.86);
      this.slot.rotation = turn;
      const { patient } = this;
      if (patient) {
        patient.mouthless = this.size > 0.05;
        patient.warp = this.reshape?.() ?? null;
        patient.update({ ...this.mood, phase: 'style', mood: s.phase === 'flying' || alarm > 0.6 ? 'shocked' : s.phase === 'banked' ? 'happy' : 'calm' }, time, dt, 'front');
        this.dress?.(patient.worn.clear(), time);
      }
      this.mouth.clear();
      if (this.size > 0.05) drawLips(this.mouth, 0, 572 + this.size * 7, 0.7 + this.size * 0.17 + Math.max(0, 0.16 - (s.time - s.pumpedAt)) * 0.7, shake);
      const g = this.marks.clear();
      // Nobody has to hear that it is getting tight.
      if (trembling) for (const s2 of [-1, 1]) for (let i = 0; i < Math.round(1 + alarm * 2); i++) { const o = 250 + this.size * 14 + Math.sin(time * 20 + i) * 9; inkStroke(g, [[s2 * o, 510 + i * 56], [s2 * (o + 26), 500 + i * 58], [s2 * (o + 58), 506 + i * 56]], 17, 0xff3d3d, 0.3); }
      if (trembling && Math.sin(time * 9) > -0.3) { inkShape(g, starPoly(this.layout.width / 2 - 300, 352, 9, 58, 40, 0.1), { fill: 0xffd21f, line: 7 }); inkShape(g, wonkyBox(this.layout.width / 2 - 308, 322, 16, 38, 5, 1), { fill: INK, line: 0 }); g.circle(this.layout.width / 2 - 300, 374, 8).fill(INK); }
      this.prize.visible = s.strokes > 0 && s.phase !== 'flying';
      this.prize.text = `+${worth(s.strokes)}`;
      this.prize.position.set(34 - this.layout.width / 2 + 129, 320);
      this.prize.scale.set(1 + Math.max(0, 0.22 - (s.time - s.pumpedAt)) * 1.6);
      // How the rounds went
      for (let i = 0; i < LIP_ROUNDS; i++) {
        const [bx, by] = [-500 + i * 78, 908];
        inkShape(g, ellipse(bx, by, 30, 30, 26), { fill: i + 1 === s.round && s.phase === 'play' ? 0xffd21f : 0xffffff, line: 6 });
        const result = s.results[i];
        if (result === 0) for (const d of [-1, 1]) inkStroke(g, [[bx - 13, by - 13 * d], [bx, by], [bx + 13, by + 13 * d]], 9, 0xff3d3d, 0.7);
        else if (result === -1) inkStroke(g, [[bx - 14, by], [bx, by + 1], [bx + 14, by]], 11, 0x9aa6d8, 0.8);
        else if (result) inkStroke(g, [[bx - 14, by], [bx - 3, by + 12], [bx + 16, by - 14]], 11, 0x2fae4a, 0.7);
      }
      if (this.time < this.helpUntil && s.phase === 'play') { const r = lipButtons(this.layout.width / 2)[trembling ? 'stop' : 'pump']; g.roundRect(r.x - 12, r.y - 12, r.w + 24, r.h + 24, 44).stroke({ color: 0xffd21f, width: 12 + Math.sin(time * 9) * 5 }); }
      this.progress(s.points, LIP_GOALS[s.level], 1 - (s.round - 1 + (s.phase === 'play' ? 0 : 0.7)) / LIP_ROUNDS);
    }
    this.finishFrame(s.points, s.round === 1 && s.strokes === 0 ? LIPS.start : s.strokes ? LIPS.go : LIPS.idle);
  }
}
