import { Container, Graphics, GraphicsContext, Sprite } from 'pixi.js';
import { END_SECONDS, LANE_Y, MAX_HITS, type ReadonlyRideState, type RideEvent, type RideKind, SPIN_SECONDS, rideShare } from '../core/ride';
import { Salon } from '../core/salon';
import type { Head } from '../core/salon-head';
import { label } from './controls';
import { FinaleFrame } from './finale-frame';
import { INK, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';
import { drawRock, figureOf } from './ride-barriers';
import { PACE, RideLand } from './ride-land';
import { SEAT, drawAngel, drawHalo, drawHospital, drawRear, drawStretcher, drawVehicle, drawWreck } from './ride-vehicles';
import { SalonHeadView } from './salon-head';
import { SvgFrames, frameAt } from './svg-frames';

const VERDICTS = ['Hoppla, Flügel! Der Engel winkt und kichert.', 'Verbeult, aber da! Ein Stern.', 'Gut gefahren! Zwei Sterne.', 'Kein Kratzer! Drei Sterne.'] as const;
const HINTS: Record<RideKind, string> = { ambulance: 'Tatütata! Tipp auf eine Spur und weich aus.', boat: 'Leinen los! Tipp auf eine Spur und weich aus.', helicopter: 'Abheben! Tipp auf eine Höhe und weich aus.', sled: 'Ab durch den Schnee! Tipp auf eine Spur und weich aus.', spaceship: 'Drei, zwei, eins, los! Tipp auf eine Höhe und weich aus.' };
/** No ground below. */
const flies = (kind: RideKind): boolean => kind === 'helicopter' || kind === 'spaceship';
/** Pictures are ready so many seconds before they are met. */
const AHEAD = 16;
/** Pixels for one unit of the scene. */
const SHARP = 1.3;
/** Things further back are smaller. */
const DEPTH = [0.84, 0.95, 1.08] as const;
const SKY_DEPTH = [0.9, 0.95, 1] as const;
/** Bottom of the head in its own coordinates. */
const CHIN = 700;

/** The ride to the emergency room: the country goes by, the vehicle stays on the left. */
export class RideScene extends FinaleFrame {
  private which: RideKind = 'ambulance';
  private readonly land = new RideLand();
  private readonly guide = new Graphics();
  /** One for each lane, so whatever is further to the front covers the rest. */
  private readonly lanes = [new Container(), new Container(), new Container()] as const;
  private readonly goal = new Graphics();
  private readonly vehicle = new Container();
  private readonly rear = new Graphics();
  private readonly body = new Graphics();
  private readonly passenger = new Container();
  private readonly extra = new Graphics();
  private readonly halo = new Graphics();
  private readonly cry = label('AUA!', 74, 'Bangers', 0xffffff);
  private readonly things = new Map<number, Container>();
  private readonly frames = new SvgFrames();
  private readonly art = new Map<string, GraphicsContext>();
  private readonly calmly = new Salon(1).state;
  private rider: SalonHeadView | null = null;
  private criedAt = -9;
  private swayed = 0;

  constructor(width: number, compact: boolean) {
    super(width, compact, VERDICTS);
    this.vehicle.addChild(this.rear, this.extra, this.passenger, this.body, this.halo);
    this.cry.style.stroke = { color: INK, width: 18, join: 'round' };
    this.stage.addChild(this.land.view, this.guide, this.goal, ...this.lanes, this.cry);
    this.settle(width);
  }

  /** Country and hospital for this vehicle. */
  private settle(width: number): void {
    this.land.build(this.which, width);
    drawHospital(this.goal.clear(), this.which);
  }

  protected override get showsHead(): boolean { return false; }
  protected override get nextText(): string { return 'Weiter geht’s!'; }
  protected trophy(): void { /* The patient is not in the picture any more. */ }
  /** What the vehicle can still take. */
  protected override icon(g: Graphics, x: number, y: number, k: number): void { inkShape(g, smooth([[x, y + 26 * k], [x - 28 * k, y - 4 * k], [x - 16 * k, y - 24 * k], [x, y - 11 * k], [x + 16 * k, y - 24 * k], [x + 28 * k, y - 4 * k]], true, 4), { fill: 0xff4b4b, line: 5 * k, shade: true, lit: 0.86 }); }

  set kind(kind: RideKind) { this.which = kind; this.resize(this.layout.width, this.layout.compact); }
  override resize(width: number, compact: boolean): void {
    super.resize(width, compact);
    this.settle(width);
  }
  override seat(head: Head): void {
    super.seat(head);
    this.rider?.view.destroy({ children: true });
    this.rider = new SalonHeadView(head, true);
    this.rider.headOnly = true;
    this.rider.view.pivot.set(0, CHIN);
    this.passenger.addChild(this.rider.view);
    this.release();
    this.criedAt = -9;
    this.swayed = 0;
  }

  /** The ride is over: pictures of obstacles are only kept while they are needed. */
  release(): void {
    for (const g of this.things.values()) g.destroy({ children: true });
    this.things.clear();
    this.frames.clear();
  }

  /** Where the vehicle stands. */
  private get left(): number { return -this.layout.width / 2 + Math.max(250, this.layout.width * 0.2); }
  private depth(pos: number): number {
    const d = flies(this.which) ? SKY_DEPTH : DEPTH;
    const i = Math.min(1, Math.floor(pos));
    return d[i]! + (d[i + 1]! - d[i]!) * (pos - i);
  }
  private ground(pos: number): number {
    const y = LANE_Y[this.which];
    const i = Math.min(1, Math.floor(pos));
    return y[i]! + (y[i + 1]! - y[i]!) * (pos - i);
  }
  /** The lane somebody points at. */
  laneAt(y: number): number { return LANE_Y[this.which].map((ground, i) => ({ i, far: Math.abs(ground - 50 - y) })).sort((a, b) => a.far - b.far)[0]!.i; }

  handle(event: RideEvent): void {
    switch (event.type) {
      case 'crashed': {
        const [x, y] = [this.left + 90, LANE_Y[this.which][event.lane]! - 70];
        this.fx.burst('star', 14, x, y, { speed: 620, life: 0.9 });
        this.fx.burst(this.which === 'boat' ? 'water' : this.which === 'sled' ? 'foam' : 'dust', 16, x, y + 30, { speed: 520, life: 0.8 });
        return this.say(event.hits < MAX_HITS ? `Rums! Das war ${figureOf(event.into, this.which).name}.` : 'Krach! Alles auseinander!', 2.4);
      }
      case 'halfway': return this.say('Halbe Strecke geschafft!', 2);
      case 'arrived': return this.say('Angekommen! Schnell rein!', 3);
      case 'lost': return this.fx.burst('confetti', 40, this.left, 560, { speed: 700, life: 1.8 });
      case 'ouch': this.criedAt = this.time; return;
      case 'finished': return this.finish(event.stars);
      case 'started': case 'swerved': case 'restarted': return;
    }
  }

  /** `free` is the lane to be on. */
  update(s: ReadonlyRideState, dt: number, free: number): void {
    this.begin(dt, s.phase === 'done');
    this.land.update(s.way, this.calm ? 0 : dt);
    this.drawGuide(s, free);
    this.moveThings(s);
    const lost = s.phase === 'lost' || (s.phase === 'done' && s.stars === 0);
    const home = s.phase === 'arrive' || (s.phase === 'done' && s.stars > 0);
    const age = s.time - s.since + (s.phase === 'done' ? END_SECONDS : 0);
    this.drawVehicle(s, lost, home, age, dt);
    // Afterwards the button lies there.
    if (s.phase !== 'done') this.drawBar(s);
    this.finishFrame(MAX_HITS - s.hits, s.phase === 'drive' ? HINTS[this.which] : home ? '„Aua! Aua!“ Gleich wird geholfen.' : 'Huch! Da wachsen ja Flügel!');
  }

  /** Shows which lane is chosen, and the best one after a tap on the question mark. */
  private drawGuide(s: ReadonlyRideState, free: number): void {
    const g = this.guide.clear();
    if (s.phase !== 'drive') return;
    const y = LANE_Y[this.which][s.lane]!;
    const k = this.depth(s.lane);
    g.ellipse(this.left, y + 6, 168 * k, 17 * k).fill({ color: flies(this.which) ? 0xffffff : INK, alpha: this.which === 'spaceship' ? 0.16 : flies(this.which) ? 0.45 : 0.28 });
    const asked = this.time < this.helpUntil;
    if (!asked && s.time > 4) return;
    if (asked && free === s.lane) {
      // Stay here
      inkStroke(g, [[this.left + 226, y - 52], [this.left + 252, y - 26], [this.left + 304, y - 88]], 34, INK, 0.8);
      return inkStroke(g, [[this.left + 230, y - 52], [this.left + 252, y - 32], [this.left + 300, y - 86]], 17, 0x5fe04a, 0.8);
    }
    // Arrows up and down: this is how it is steered.
    for (const [lane, d] of [[s.lane - 1, -1], [s.lane + 1, 1]] as const) {
      const to = LANE_Y[this.which][lane];
      if (to === undefined || (asked && Math.sign(free - s.lane) !== d)) continue;
      const [x, at] = [this.left + 260, to - 34 + Math.sin(this.time * 6) * 7 * d];
      inkShape(g, [[x - 34, at], [x, at + 36 * d], [x + 34, at]], { fill: 0xffd21f, line: 7 });
    }
  }

  private moveThings(s: ReadonlyRideState): void {
    const edge = this.layout.width / 2 + 260;
    s.hurdles.forEach((h, i) => {
      const { picture, draw, firm } = figureOf(h.kind, this.which);
      if (picture && h.at > s.way - 4 && h.at < s.way + AHEAD) this.frames.order(h.kind, picture.svg, Math.round(picture.w * SHARP), Math.round(picture.h * SHARP), this.calm);
      const x = this.left + (h.at - s.way) * PACE;
      const near = x < edge && x > -edge;
      let g = this.things.get(i);
      if (!near) { if (g) { g.destroy({ children: true }); this.things.delete(i); } return; }
      if (!g) {
        if (picture) {
          g = new Container();
          // A lump of rock stands in until the picture is there, so nobody bumps into nothing.
          const rock = new Graphics();
          drawRock(rock);
          g.addChild(new Sprite({ anchor: { x: 0.5, y: 1 }, visible: false }), rock);
        } else {
          let context = this.art.get(h.kind);
          if (!context) { const first = new Graphics(); draw(first); context = first.context.clone(); first.destroy(); this.art.set(h.kind, context); }
          g = new Graphics(context);
        }
        this.things.set(i, g);
        this.lanes[h.lane as 0 | 1 | 2].addChild(g);
      }
      if (picture) {
        const sprite = g.children[0] as Sprite;
        const all = this.frames.get(h.kind);
        const texture = all[this.calm ? 0 : frameAt(this.time + i, all.length)];
        sprite.visible = texture !== undefined;
        g.children[1]!.visible = !sprite.visible;
        if (texture && sprite.texture !== texture) { sprite.texture = texture; sprite.setSize(picture.w, picture.h); }
      }
      const swing = this.calm ? 0.35 : 1;
      const bob = Math.sin(this.time * 4.2 + i * 1.7);
      const floats = flies(this.which);
      const k = this.depth(h.lane);
      // Whatever has been hit wobbles like jelly for a while.
      const jelly = h.hit && s.time < s.safeUntil ? Math.sin(this.time * 26) * 0.12 * swing : 0;
      g.scale.set(k * (1 + bob * 0.02 + jelly), k * (1 - bob * 0.03 - jelly));
      g.rotation = h.kind === 'pizza' ? 0 : firm ? 0 : bob * 0.05 * swing;
      const hop = floats || this.which === 'boat' ? bob * (floats ? 11 : 6) : firm ? 0 : -Math.abs(bob) * 9;
      g.position.set(x, LANE_Y[this.which][h.lane]! + hop * swing);
    });
  }

  private drawVehicle(s: ReadonlyRideState, lost: boolean, home: boolean, age: number, dt: number): void {
    const [x, y, k] = [this.left, this.ground(s.pos), this.depth(s.pos)];
    this.lanes[Math.max(0, Math.min(2, Math.round(s.pos))) as 0 | 1 | 2].addChild(this.vehicle);
    this.vehicle.position.set(x, y);
    this.vehicle.scale.set(k);
    this.swayed += ((s.lane - s.pos) * 0.12 - this.swayed) * Math.min(1, dt * 10);
    const spin = s.phase === 'drive' && s.time < s.spinUntil ? 1 - (s.spinUntil - s.time) / SPIN_SECONDS : 0;
    const eased = 1 - (1 - spin) ** 2;
    this.vehicle.pivot.set(0, spin ? -80 : 0);
    if (spin) this.vehicle.y -= (80 + Math.sin(spin * Math.PI) * 110) * k;
    // Whoever wants it calm is shaken, not whirled round.
    this.vehicle.rotation = spin ? (this.calm ? Math.sin(spin * 22) * 0.12 : eased * Math.PI * 4) : this.swayed + (lost ? 0 : Math.sin(this.time * 9) * 0.008 * (1 + s.hits * 1.6) * (0.3 + s.speed));
    if (!spin && (this.which === 'boat' || flies(this.which)) && !lost) this.vehicle.y += Math.sin(this.time * 3) * 6;
    // Blinks while nothing counts.
    this.vehicle.alpha = !spin && s.phase === 'drive' && s.time < s.safeUntil && Math.sin(this.time * 24) > 0.2 ? 0.55 : 1;
    const [rear, body, extra, halo] = [this.rear.clear(), this.body.clear(), this.extra.clear(), this.halo.clear()];
    const mood = lost && age > 1.4 ? 'happy' : spin || lost || home ? 'shocked' : 'calm';
    this.rider?.update({ ...this.calmly, phase: 'style', mood: mood as 'happy' }, this.time, dt, 'front');
    this.goal.visible = home;
    this.cry.visible = home && this.time - this.criedAt < 0.95;
    this.passenger.visible = true;
    this.passenger.rotation = 0;
    const seat = SEAT[this.which];
    if (lost) {
      drawWreck(body, this.which, age, this.time);
      // Out in a high arc, then the wings open and up it goes.
      const out = Math.min(1, age / 1.4);
      const rise = Math.max(0, age - 1.4);
      // It stays in the picture and waves until the end.
      const top = (330 - y) / k;
      const at = { x: seat.x + out * 330, y: Math.max(top, seat.y - Math.sin(out * Math.PI * 0.62) * 210 - rise * 125) };
      const sway = rise ? Math.sin(this.time * 2) * 26 : 0;
      this.passenger.position.set(at.x + sway, at.y);
      this.passenger.scale.set(0.2);
      this.passenger.rotation = rise ? 0 : out * Math.PI * 2;
      if (rise) { drawAngel(extra, this.time); drawHalo(halo, -128, this.time); }
      extra.position.set(at.x + sway, at.y);
      halo.position.set(at.x + sway, at.y);
      extra.visible = halo.visible = true;
      return;
    }
    extra.visible = halo.visible = true;
    extra.position.set(0, 0);
    drawRear(rear, this.which, this.time, s.hits);
    drawVehicle(body, this.which, this.time, s.way, s.hits);
    if (!home) {
      this.passenger.position.set(seat.x, seat.y + Math.sin(this.time * 7) * 2);
      this.passenger.scale.set(seat.k);
      return;
    }
    // The hospital comes into the picture, then the stretcher rolls to its door.
    const come = 1 - (1 - Math.min(1, age / 1.3)) ** 3;
    const door = Math.min(this.layout.width / 2 - 360, x + 820);
    this.goal.position.set(door + (1 - come) * (this.layout.width + 300), y - 4);
    const roll = Math.max(0, Math.min(1, (age - 1.2) / 3.4));
    const far = 150 + (door - x - 150 * k) * roll;
    const inside = roll >= 1;
    this.passenger.visible = !inside;
    if (roll > 0 && !inside) {
      const hop = -Math.abs(Math.sin(this.time * 13)) * 7;
      drawStretcher(extra, roll * 40);
      extra.position.set(far / k, hop);
      this.passenger.position.set(far / k - 70, -58 + hop);
      this.passenger.scale.set(0.19);
      this.passenger.rotation = -0.35;
    } else {
      this.passenger.position.set(seat.x, seat.y);
      this.passenger.scale.set(seat.k);
    }
    this.cry.text = Math.floor(this.criedAt * 3) % 2 ? 'AUA! AUA!' : 'AUAAA!';
    this.cry.position.set(x + far - 30, y - 250 * k);
    this.cry.scale.set(1 + Math.max(0, 0.3 - (this.time - this.criedAt)) * 1.6);
    this.cry.rotation = -0.09 + Math.sin(this.time * 20) * 0.03;
  }

  /** How far it still is, from here to the hospital. */
  private drawBar(s: ReadonlyRideState): void {
    const g = this.gauges;
    const half = Math.min(560, this.layout.width / 2 - 60);
    const [y, w] = [928, half * 2];
    inkShape(g, wonkyBox(-half - 26, y - 34, w + 52, 74, 24, 3), { fill: 0xb9c5f5, line: 7 });
    inkShape(g, wonkyBox(-half, y - 13, w - 40, 30, 13, 1), { fill: 0xffffff, line: 5 });
    const share = rideShare(s);
    if (share > 0.02) g.roundRect(-half + 3, y - 10, (w - 46) * share, 24, 11).fill(0x5fc43a);
    const x = -half + (w - 46) * share;
    // A tiny hospital at the end, a siren that is on its way.
    inkShape(g, [[half - 48, y - 20], [half - 14, y - 46], [half + 20, y - 20], [half + 16, y + 26], [half - 44, y + 26]], { fill: 0xfff6e8, line: 5 });
    this.icon(g, half - 14, y + 2, 0.6);
    inkShape(g, wonkyBox(x - 22, y - 26, 44, 38, 14, 2), { fill: Math.floor(this.time * 6) % 2 ? 0x57d8ff : 0x2b5fff, line: 5 });
    inkStroke(g, [[x - 26, y + 14], [x, y + 16], [x + 26, y + 14]], 9);
    if (share > 0.5 && s.hits === 0) inkShape(g, starPoly(x, y - 8, 5, 13, 6), { fill: 0xffd21f, line: 3 });
  }
}
