import { Container, Graphics } from 'pixi.js';
import { FLY_SECONDS, type Order, PARTS, PUMP_GOALS, PUMP_SECONDS, type Part, type PumpEvent, type ReadonlyPumpState, type Shape, suits } from '../core/pump';
import { Salon } from '../core/salon';
import type { Head } from '../core/salon-head';
import { PUMP } from './beauty-text';
import { shirtOf } from './body-art';
import { at } from './clinic-draw';
import { centre, label } from './controls';
import { FinaleFrame } from './finale-frame';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';
import { type Rect, contains } from './layout';
import { NECK, VALVES, drawNeck, drawPlainHead, drawPumpBody, headSize, isBare, valveAt } from './pump-body';
import { SalonHeadView } from './salon-head';

/** Size and place of the figure. */
export const FIGURE = { x: 0, y: 180, k: 0.66 } as const;
const REACH = 96;
/** Nobody has touched anything for so long. */
const IDLE_SECONDS = 4;
const SURE_SECONDS = 3;
const resting = (p: Part): Pt => [FIGURE.x + VALVES[p][0] * FIGURE.k, FIGURE.y + VALVES[p][1] * FIGURE.k];
export type PumpButton = 'pump' | 'drain' | 'off';
export const pumpButtons = (half: number): Record<PumpButton, Rect> => ({ pump: { x: half - 262, y: 176, w: 232, h: 218 }, drain: { x: half - 262, y: 412, w: 232, h: 218 }, off: { x: half - 262, y: 666, w: 232, h: 130 } });
export const orderCard = (half: number): Rect => ({ x: 30 - half, y: 176, w: 268, h: 620 });
/** What a finger touches: a button, a part of the body, or nothing. */
export function pumpTarget(half: number, x: number, y: number, place: (p: Part) => Pt = resting): { button: PumpButton } | { part: Part } | null {
  for (const [button, rect] of Object.entries(pumpButtons(half)) as [PumpButton, Rect][]) if (contains(rect, x, y)) return { button };
  const far = (p: Part): number => Math.hypot(place(p)[0] - x, place(p)[1] - y);
  const part = [...PARTS].sort((a, b) => far(a) - far(b))[0]!;
  return far(part) <= REACH ? { part } : null;
}
const AIR: Record<Shape, number> = { full: 1, normal: 0, empty: -1 };
/** A balloon, a face, a bone: what becomes of the part, whatever it is now. */
function drawWish(g: Graphics, want: Shape, x: number, y: number): void {
  if (want === 'full') { inkShape(g, ellipse(x, y - 4, 14, 16, 20), { fill: 0xff2f7d, line: 4 }); g.poly([x - 6, y + 20, x, y + 11, x + 6, y + 20]).fill(INK); g.circle(x - 5, y - 9, 4).fill(0xffffff); }
  else if (want === 'empty') { for (const s of [-1, 1]) for (const d of [-1, 1]) g.circle(x + s * 13 + d * s * 3, y - s * 9 + d * 6, 6.5).fill(0xfff6dc); inkStroke(g, [[x - 13, y + 9], [x, y], [x + 13, y - 9]], 10, 0xfff6dc, 1); }
  else { for (const s of [-1, 1]) g.circle(x + s * 8, y - 6, 4).fill(INK); inkStroke(g, [[x - 11, y + 6], [x, y + 13], [x + 11, y + 6]], 6, INK, 0.5); }
}
/** An order in words; pairs that want the same are one thing. */
export function orderText(order: Readonly<Order>): string {
  const { parts } = PUMP;
  const pair = (a: Part, b: Part): boolean => order[a] === order[b];
  if (!pair('armLeft', 'armRight') || !pair('legLeft', 'legRight')) return PUMP.picture;
  const words = ([['armLeft', 'arms'], ['legLeft', 'legs'], ['belly', 'belly'], ['bottom', 'bottom'], ['head', 'head']] as const).flatMap(([part, name]) => { const shape = order[part]; return shape ? [parts[name][shape]] : []; });
  return words.length > 2 ? PUMP.picture : `„${words.join(', ')}!“`;
}

/** The body pump on the screen. */
export class PumpScene extends FinaleFrame {
  private readonly room = new Graphics();
  private readonly card = new Graphics();
  private readonly wall = new Container();
  private readonly shade = new Graphics();
  private readonly figure = new Container();
  private readonly neck = new Graphics();
  private readonly body = new Graphics();
  private readonly skullSlot = new Container();
  private readonly hose = new Graphics();
  private readonly mood = new Salon(1).state;
  private patient: SalonHeadView | null = null;
  private roomKey = '';
  private jelly = 0;
  private stroke = 0;
  /** Everything is full or empty; then nobody talks about creaking. */
  private whole = false;
  private touched = 0;
  private askedAt = -9;
  private before = '';
  private readonly spots = new Map<Part, Pt>();
  /** Where the valve of a part is right now. */
  readonly spotOf = (p: Part): Pt => this.spots.get(p) ?? resting(p);
  /** The hose comes off at the second tap; an orphaned thumb ends nothing. Once all is delivered one is enough. */
  confirmOff(free: boolean): boolean {
    if (free || this.time - this.askedAt < SURE_SECONDS) return true;
    this.askedAt = this.time;
    this.say(PUMP.sure, SURE_SECONDS);
    return false;
  }

  constructor(width: number, compact: boolean) {
    super(width, compact, PUMP.verdicts);
    this.figure.scale.set(FIGURE.k);
    this.figure.addChild(this.neck, this.skullSlot, this.body);
    this.stage.addChild(this.room, this.card, this.wall, this.shade, this.figure, this.hose);
  }

  override seat(head: Head): void {
    super.seat(head);
    this.patient?.view.destroy({ children: true });
    this.patient = new SalonHeadView(head, true);
    this.patient.headOnly = true;
    this.patient.view.pivot.set(0, 760);
    this.skullSlot.addChild(this.patient.view);
    this.jelly = 0;
    this.whole = false;
    this.touched = this.time;
    this.askedAt = -9;
    this.spots.clear();
  }

  handle(event: PumpEvent): void {
    switch (event.type) {
      case 'finished': return this.finish(event.stars);
      case 'served': this.say(PUMP.served[Math.min(2, event.count - 1)]!, 2.2); this.fx.burst('confetti', 30, 0, 420, { speed: 720, life: 1.4 }); return;
      case 'creaked': this.jelly = 1; if (this.whole) return; return this.say(event.full ? PUMP.full : PUMP.empty, 1.4);
      case 'floating': this.whole = true; return this.say(PUMP.floating, 3);
      case 'skeleton': this.whole = true; return this.say(PUMP.skeleton, 3);
      case 'landed': return this.say(PUMP.landed, 2);
      case 'released': this.say(PUMP.released, FLY_SECONDS); return this.fx.burst('puff', 40, 0, 500, { speed: 700, gravity: 0, life: 1.2 });
      case 'plugged': { const [x, y] = VALVES[event.part]; return this.fx.burst('star', 6, FIGURE.x + x * FIGURE.k, FIGURE.y + y * FIGURE.k, { speed: 260, life: 0.5 }); }
    }
  }

  private drawRoom(): void {
    const key = String(this.layout.width);
    if (key === this.roomKey) return;
    this.roomKey = key;
    const g = this.room.clear();
    const half = this.layout.width / 2;
    g.rect(-half - 60, -200, half * 2 + 120, 1500).fill(0x19b8a0);
    for (let i = 0; i < 46; i++) g.circle(-half + ((i * 197) % (half * 2)), (i * 131) % 860, 15 + (i % 4) * 9).fill({ color: 0xffffff, alpha: 0.09 });
    g.rect(-half - 60, 806, half * 2 + 120, 500).fill(0x0f6f78);
    // The machine behind the levers
    inkShape(g, wonkyBox(half - 286, 152, 340, 500, 34, 4), { fill: 0xb9c5f5, line: 10, shade: true, lit: 0.97 });
    for (const c of this.wall.removeChildren()) c.destroy({ children: true });
    const { buttons } = PUMP;
    const rects = pumpButtons(half);
    for (const [name, color] of [['pump', 0xff3d8b], ['drain', 0x3a9bff], ['off', 0xffd21f]] as const) {
      const r = rects[name];
      const [cx, cy] = centre(r);
      const plate = new Graphics();
      inkShape(plate, wonkyBox(r.x, r.y, r.w, r.h, 30, 4), { fill: color, line: 9, shade: true, lit: 0.94 });
      if (name !== 'off') { const up = name === 'pump' ? 1 : -1; inkShape(plate, at([[-62, 26 * up], [0, -46 * up], [62, 26 * up], [26, 26 * up], [26, 50 * up], [-26, 50 * up], [-26, 26 * up]], cx, cy - 36), { fill: 0xffffff, line: 7 }); }
      const text = label(buttons[name], 46, 'Bangers', 0xffffff);
      text.style.stroke = { color: INK, width: 10, join: 'round' };
      text.scale.set(Math.min(1, (r.w - 26) / text.width));
      text.position.set(cx, name === 'off' ? cy : cy + 60);
      this.wall.addChild(plate, text);
    }
    const c = orderCard(half);
    this.wall.addChild(Object.assign(label(buttons.order, 44, 'Bangers'), { x: c.x + c.w / 2, y: c.y + 40 }));
  }

  /** The order as a picture, each part that matters with its arrow or its tick. */
  private drawCard(s: ReadonlyPumpState): void {
    const g = this.card.clear();
    const c = orderCard(this.layout.width / 2);
    inkShape(g, wonkyBox(c.x, c.y, c.w, c.h, 22, 4), { fill: 0xfff3b0, line: 9 });
    const { look } = this.head ?? { look: null };
    if (!look) return;
    const k = 0.4;
    const [ox, oy] = [c.x + c.w / 2, c.y + 132];
    const { order } = s;
    const air = Object.fromEntries(PARTS.map((p) => [p, order?.[p] ? AIR[order[p]] : 0])) as Record<Part, number>;
    const mini = this.mini.clear();
    this.mini.scale.set(k);
    this.mini.position.set(ox, oy);
    drawNeck(mini, air.head, look.skin);
    drawPumpBody(mini, air, look.skin, shirtOf(look), 0);
    drawPlainHead(mini, air.head, look.skin, look.hairColor);
    this.marks.clear();
    if (order) for (const p of PARTS) {
      const want = order[p];
      if (!want) continue;
      const [vx, vy] = VALVES[p];
      const [x, y] = [ox + vx * k, oy + vy * k];
      const done = suits(s.air[p], want);
      inkShape(this.marks, ellipse(x, y, 29, 29, 24), { fill: done ? 0x3fdc5a : { full: 0xff8ac6, normal: 0xffffff, empty: 0x4b3b7a }[want], line: 5 });
      if (done) inkStroke(this.marks, [[x - 11, y], [x - 3, y + 9], [x + 13, y - 10]], 9, 0xffffff, 0.8);
      else drawWish(this.marks, want, x, y);
    }
    // Three boxes to tick
    for (let i = 0; i < 3; i++) { const [x, y] = [ox - 70 + i * 70, c.y + c.h - 52]; inkShape(g, wonkyBox(x - 24, y - 24, 48, 48, 10, 2), { fill: 0xffffff, line: 5 }); if (i < s.points) inkStroke(g, [[x - 14, y], [x - 3, y + 13], [x + 20, y - 18]], 13, 0x2fae4a, 0.7); }
  }
  private readonly mini = new Graphics();
  private readonly marks = new Graphics();

  protected override trophy(g: Graphics, x: number, y: number, k: number): void {
    inkShape(g, at(wonkyBox(-70, 26, 140, 44, 12, 2), x, y, k), { fill: 0xff3d3d, line: 7 * k, shade: true, lit: 0.9 });
    inkShape(g, at(wonkyBox(-24, -60, 48, 96, 12, 2), x, y, k), { fill: 0xffd21f, line: 7 * k, shade: true, lit: 0.88 });
    const h = -92 + Math.sin(this.time * 5) * 12;
    inkStroke(g, at([[0, h], [0, h + 24], [0, -50]], x, y, k), 15 * k, INK, 0.9);
    inkShape(g, at(wonkyBox(-52, h - 14, 104, 24, 10, 1), x, y, k), { fill: 0x4b3b7a, line: 6 * k });
  }
  protected override icon(g: Graphics, x: number, y: number, k: number): void { inkShape(g, ellipse(x, y - 5 * k, 25 * k, 28 * k, 24), { fill: 0xff5fae, line: 6 * k, shade: true, lit: 0.82 }); inkShape(g, at([[-8, 34], [0, 22], [8, 34]], x, y, k), { fill: 0xff5fae, line: 4 * k }); }

  update(s: ReadonlyPumpState, dt: number): void {
    const done = s.phase === 'done';
    this.begin(dt, done);
    this.stage.visible = !done;
    this.jelly *= Math.exp(-dt * 4);
    if (!done) {
      if (!this.mini.parent) this.stage.addChildAt(this.mini, this.stage.getChildIndex(this.wall) + 1), this.stage.addChildAt(this.marks, this.stage.getChildIndex(this.mini) + 1);
      this.drawRoom();
      this.drawCard(s);
      this.drawFigure(s, dt);
      if (s.phase === 'play') this.progress(s.points, PUMP_GOALS, 1 - (s.time - s.since) / PUMP_SECONDS); else this.progress(s.points, PUMP_GOALS, 0);
    }
    const now = `${s.hose}|${s.flow}|${s.phase}`;
    if (now !== this.before || s.flow) this.touched = this.time;
    this.before = now;
    if (!PARTS.every((p) => Math.abs(s.air[p]) > 0.6)) this.whole = false;
    const { order } = s;
    this.finishFrame(s.points, s.time - s.since < 4 && !s.points ? PUMP.start : !order ? PUMP.free : this.idle && Math.sin(this.time * 1.2) > 0 ? PUMP.more : orderText(order));
  }

  private get idle(): boolean { return this.time - this.touched > IDLE_SECONDS; }

  private drawFigure(s: ReadonlyPumpState, dt: number): void {
    const { time } = this;
    const look = this.head!.look;
    const { air } = s;
    const all = PARTS.map((p) => air[p]);
    const float = Math.max(0, Math.min(1, (Math.min(...all) - 0.5) / 0.2));
    const rattle = Math.max(0, Math.min(1, (-Math.max(...all) - 0.5) / 0.2));
    const quiet = this.calm ? 0.25 : 1;
    this.stroke += dt * (s.flow ? 9 : 0);
    const throb = s.flow ? Math.sin(this.stroke) * 0.05 : 0;
    const shown = { ...air, [s.hose]: Math.max(-1, Math.min(1.06, air[s.hose] + throb)) };
    const shadow = 1 - float * 0.55;
    this.shade.clear().ellipse(FIGURE.x, 812, 210 * shadow, 22 * shadow).fill({ color: INK, alpha: s.phase === 'fly' ? 0.12 : 0.3 });
    drawNeck(this.neck.clear(), shown.head, look.skin);
    drawPumpBody(this.body.clear(), shown, look.skin, shirtOf(look), time, Math.max(rattle, float * 0.4));
    let [x, y, turn] = [Math.sin(time * 40) * this.jelly * 6 * quiet, 0, Math.sin(time * 1.6) * 0.05 * float + Math.sin(time * 14) * 0.03 * rattle * quiet];
    if (s.phase === 'fly' && !this.calm) {
      const t = (s.time - s.since) / FLY_SECONDS;
      const wild = Math.sin(Math.min(1, t) * Math.PI) ** 0.7;
      x += Math.sin(t * 13) * 430 * wild;
      y += -Math.abs(Math.sin(t * 8)) * 190 * wild;
      turn += Math.sin(t * 9) * 1.5 * wild;
      if (Math.random() < 0.6) this.fx.burst('puff', 2, FIGURE.x + x, 520 + y, { speed: 260, gravity: 0, life: 0.7 });
    }
    // Everything turns round the belt.
    this.figure.pivot.set(0, 560);
    // Up to the ceiling, which is the note; a little further away, so the feet leave the ground for good.
    const size = FIGURE.k * (1 - 0.2 * float);
    const floor = FIGURE.y + 560 * FIGURE.k;
    const ceiling = 126 + (560 - NECK + 277 * headSize(shown.head)) * size + Math.abs(Math.sin(time * 2.6)) * 16 * quiet;
    this.figure.scale.set(size);
    this.figure.position.set(FIGURE.x + x, floor + (ceiling - floor) * float + y);
    this.figure.rotation = turn;
    const { patient } = this;
    if (patient) {
      patient.warp = this.reshape?.() ?? null;
      patient.bare = isBare(shown.head);
      patient.update({ ...this.mood, phase: 'style', mood: this.jelly > 0.4 ? 'shocked' : s.phase === 'fly' ? 'giggle' : float || rattle || s.flow ? 'happy' : 'calm', tool: { ...this.mood.tool } }, time, dt, 'front');
      patient.worn.clear();
      if (!patient.bare) this.dress?.(patient.worn, time);
      this.skullSlot.scale.set(0.42 * headSize(shown.head) * (1 + Math.max(0, shown.head) * 0.12), 0.42 * headSize(shown.head));
      this.skullSlot.position.set(0, NECK);
      this.skullSlot.rotation = Math.sin(time * 14) * 0.06 * rattle;
    }
    for (const p of PARTS) { const [vx, vy] = valveAt(p, air); this.spots.set(p, [this.figure.x + vx * size, this.figure.y + (vy - 560) * size]); }
    this.drawHose(s);
  }

  private drawHose(s: ReadonlyPumpState): void {
    const g = this.hose.clear();
    const { time } = this;
    if (s.phase !== 'play') return;
    const half = this.layout.width / 2;
    const place = this.spotOf;
    const [x, y] = place(s.hose);
    const from: Pt = [half - 290, 560];
    const line = smooth([from, [half - 350, 700], [(x + half) / 2 - 90, Math.max(y + 60, 700)], [x + 34, y + 40], [x, y]], false, 12);
    for (const [w, color] of [[31, INK], [19, 0xffa53a]] as const) { g.moveTo(...line[0]!); for (const q of line.slice(1)) g.lineTo(...q); g.stroke({ width: w, color, cap: 'round', join: 'round' }); }
    // Air on its way
    if (s.flow) for (let i = 0; i < 5; i++) { const t = ((time * 1.3 + i / 5) % 1); const [bx, by] = line[Math.round((s.flow > 0 ? t : 1 - t) * (line.length - 1))]!; g.circle(bx, by, 19).fill(INK).circle(bx, by, 13).fill(0xffd9a0); }
    // Little valves everywhere, so nobody has to guess
    for (const p of PARTS) {
      const [vx, vy] = place(p);
      if (p === s.hose) { inkShape(g, starPoly(vx, vy, 8, 31, 24, time), { fill: 0xffd21f, line: 6 }); g.circle(vx, vy, 10).fill(INK); continue; }
      const pulse = 17 + Math.sin(time * 4 + vx) * 2;
      g.circle(vx, vy, pulse + 5).fill(INK).circle(vx, vy, pulse).fill(0xffffff).circle(vx, vy, 7).fill(0xffa53a);
    }
    // The lever that is held
    const held = s.flow > 0 ? 'pump' : s.flow < 0 ? 'drain' : null;
    if (held) { const r = pumpButtons(half)[held]; g.poly(flat(wonkyBox(r.x, r.y, r.w, r.h, 30, 4))).stroke({ color: 0xffffff, width: 12 + Math.sin(this.stroke) * 4 }); }
    if ((this.time < this.helpUntil || this.idle) && s.order) {
      const part = PARTS.find((p) => s.order![p] && !suits(s.air[p], s.order![p]));
      if (part) {
        const [hx, hy] = part === s.hose ? centre(pumpButtons(half)[s.air[part] < AIR[s.order[part]!] ? 'pump' : 'drain']) : place(part);
        const star = flat(starPoly(hx, hy, 14, 76 + Math.sin(time * 9) * 10, 60, time * 0.8));
        g.poly(star).stroke({ color: INK, width: 15 }).poly(star).stroke({ color: 0xffd21f, width: 8 });
      }
    }
  }
}
