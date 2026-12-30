import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import type { Guest, ReadonlyGameState } from '../core/game';
import { type Look, isAnimal } from '../core/look';
import type { Doctor } from '../core/hospital';
import { Salon } from '../core/salon';
import type { Head } from '../core/salon-head';
import { limb } from './clinic-draw';
import { label } from './controls';
import { Fx } from './fx';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';
import { type Rect, contains } from './layout';
import { PatientView } from './patient';
import { SalonHeadView, type Warp } from './salon-head';
import { drawSymptom } from './symptoms';
import { type Exit, LIFT_OFF, exitPose, pickExit } from './waiting-exits';

/** What somebody does to pass the time. */
export const ANTICS = ['legs', 'sleep', 'sneeze', 'paper', 'bounce', 'balloon', 'fly'] as const;
export type Antic = (typeof ANTICS)[number];

/** Head and shoulders of a guest, whatever profession draws them. The origin is that of the scenes. */
export interface Puppet {
  view: Container;
  look: Look;
  /** The same object as long as the same person waits; somebody who comes back another day is a new one. */
  who: object;
  update(time: number, dt: number, mood: 'calm' | 'happy' | 'asleep'): void;
}
export interface WaitingGuest {
  puppet: Puppet;
  /** What they say about their trouble. */
  says: string;
  /** Something they cannot hide. */
  cactus?: boolean;
  /** Which doctor they want to see, in the hospital only. */
  sign?: { readonly id: Doctor; readonly name: string; readonly picture: Texture | null };
}

/** `dress` shows what brings them here, if that can be seen in the face. */
export function headPuppet(head: Head, dress?: { warp: Warp | null; wear(g: Graphics, time: number): void }): Puppet {
  const view = new SalonHeadView(head, true);
  const model = new Salon(1).state;
  view.warp = dress?.warp ?? null;
  return { view: view.view, look: head.look, who: head, update: (time, dt, mood) => { view.update({ ...model, phase: 'style', mood: mood === 'asleep' ? 'wet' : mood, tool: { ...model.tool, x: 0, y: 420 } }, time, dt, 'front'); dress?.wear(view.worn.clear(), time); } };
}
export function patientPuppet(guest: Guest, state: ReadonlyGameState): Puppet {
  const view = new PatientView(guest.patient.look);
  const still = { ...state, patient: { ...guest.patient, eyesShutUntil: -1, moodUntil: -1, shockUntil: -1, quirkUntil: -1 }, teeth: guest.teeth, obstacle: guest.obstacle, greetings: [], phase: 'treat', closeup: null, surprise: null, tool: { ...state.tool, active: null, down: false, working: false, contact: { kind: 'none' }, target: null } } as unknown as ReadonlyGameState;
  return { view: view.view, look: guest.patient.look, who: guest.patient, update: (time, dt, mood) => view.update({ ...still, patient: { ...still.patient, eyelids: mood === 'asleep' ? 1 : 0 }, time: state.time + 9 + time }, time, dt) };
}

const SCALE = 0.42;
/** Where the shoulders end and the seat is. */
const SEAT = 690;
/** Below here the guest has a body for sitting. */
const NECK = 622;
const SHIRTS = [0xff3d8b, 0xffd21f, 0x18b89a, 0x8a4dff, 0xffffff] as const;
const CHAIRS = [0xff6fae, 0x57b8ff, 0xa5e52d, 0xffc21a, 0xb18cff] as const;
/** Props of these would hide what somebody has. */
const QUIET_ANTICS: readonly Antic[] = ['legs', 'sleep', 'sneeze', 'bounce', 'fly'];
/** Where the feet stand, and where they stand if a sign has to fit below them. */
const FEET = 905;
const RAISED = 838;
const TROUSERS = [0x4b3b7a, 0x2f6bff, 0xff7a1a] as const;
const PICK_SECONDS = 0.8;
/** Everybody leaves in their own way, somebody new hops in. The chairs stay. */
const LEAVE_SECONDS = 2.3;
const STAGGER = 0.1;
const ARRIVE_SECONDS = 0.8;

/** Three people wait, fool around and hope to be next. */
export class WaitingScene {
  readonly view = new Container();
  layout: { options: Rect; out: Rect } = { options: { x: 0, y: 0, w: 0, h: 0 }, out: { x: 0, y: 0, w: 0, h: 0 } };
  private readonly out = new Container();
  /** Since when everybody is on the way out, or -1. */
  private leftAt = -1;
  /** Whoever stays keeps fooling around in the same way. */
  private readonly antics = new WeakMap<object, Antic>();
  private calm = false;
  private readonly room = new Graphics();
  private readonly people = new Container();
  /** Below the guests: the pictures of their doctors. */
  private readonly signs = new Container();
  private readonly fx = new Fx();
  private readonly title = label('', 84, 'Bangers', 0xffd21f);
  private seats: { guest: WaitingGuest; antic: Antic; x: number; back: Graphics; body: Container; front: Graphics; bubble: Container; symptom: Graphics; sneezed: number; arrives: boolean; rear: Container; fore: Container; cushion: Graphics; wings: Graphics; halo: Graphics; exit: Exit; started: boolean; frames: Container[] }[] = [];
  /** Backs of the chairs, people behind the seats, seats, people in front of them, bubbles. */
  private readonly layers = Array.from({ length: 5 }, () => new Container());
  /** Only while testing: these ways out, chair by chair. */
  exits: readonly Exit[] | null = null;
  /** Size of everybody; five have to share the room. */
  private size = 1;
  private time = 0;
  private picked = -1;
  private pickedAt = 0;
  private spoken = '';

  constructor(private width: number, private compact: boolean) {
    this.title.style.stroke = { color: INK, width: 18, join: 'round' };
    this.people.addChild(...this.layers);
    this.view.addChild(this.room, this.signs, this.people, this.title, this.out, this.fx.view);
    this.resize(width, compact);
  }

  get hint(): string { return this.spoken; }
  /** Whoever was chosen has got up. */
  get ready(): boolean { return this.picked >= 0 && this.time - this.pickedAt > PICK_SECONDS; }
  get choice(): number { return this.picked; }

  /** All chairs are empty and others may come. */
  get cleared(): boolean { return this.leftAt >= 0 && (this.calm || this.time - this.leftAt > LEAVE_SECONDS * 0.9 + STAGGER * (this.seats.length - 1)); }
  /** How they are leaving, for the sounds. */
  get leaving(): readonly Exit[] { return this.leftAt < 0 || this.calm ? [] : this.seats.map((s) => s.exit); }

  /** `others` tells that they come in the place of those who were sent out. */
  open(guests: readonly WaitingGuest[], question: string, seed: number, others = false): void {
    this.close();
    this.leftAt = -1;
    this.time = 0;
    this.picked = -1;
    this.title.text = question;
    this.spoken = [question, ...guests.map((g) => (g.sign ? `${g.sign.name}: ${g.says}` : g.says))].join(' ');
    const known = guests.map(({ puppet }) => this.antics.get(puppet.who));
    const strangers = others || known.some(Boolean);
    // Everybody does something else.
    const antics = [...(guests.some((g) => g.sign) ? QUIET_ANTICS : ANTICS)].sort((a, b) => ((ANTICS.indexOf(a) + 1) * 7919 * seed) % 101 - ((ANTICS.indexOf(b) + 1) * 7919 * seed) % 101).filter((a) => !known.includes(a));
    this.seats = guests.map((guest, i) => {
      const antic = known[i] ?? antics.shift()!;
      this.antics.set(guest.puppet.who, antic);
      const seat = { guest, antic, x: 0, back: new Graphics(), body: new Container(), front: new Graphics(), bubble: new Container(), symptom: new Graphics(), sneezed: 0, arrives: strangers && !known[i], rear: new Container(), fore: new Container(), cushion: new Graphics(), wings: new Graphics(), halo: new Graphics(), exit: 'hop' as Exit, started: false, frames: [] as Container[] };
      guest.puppet.view.scale.set(SCALE);
      const cover = new Graphics().rect(-300, -600, 600, NECK + 600).fill(0xffffff);
      const { look } = guest.puppet;
      const shirt = new Graphics();
      inkShape(shirt, smooth([[-44, NECK - 16], [0, NECK - 6], [44, NECK - 16], [112, NECK + 10], [136, SEAT + 30], [-136, SEAT + 30], [-112, NECK + 10]], true, 6), { fill: isAnimal(look) ? shadeOf(look.skin, 0.12) : SHIRTS[(look.hairColor + i) % SHIRTS.length]!, line: 8, shade: true, lit: 0.93 });
      seat.body.addChild(guest.puppet.view, cover, shirt, seat.symptom);
      guest.puppet.view.mask = cover;
      const words = label(guest.says, this.compact ? 40 : 28);
      Object.assign(words.style, { wordWrap: true, wordWrapWidth: guests.length > 3 ? 300 : this.compact ? 456 : 320, lineHeight: this.compact ? 42 : 32 });
      const [w, h] = [Math.max(200, words.width + 44), words.height + 34];
      const paper = new Graphics();
      inkShape(paper, [[-20, h / 2 - 8], [26, h / 2 - 8], [4, h / 2 + 36]], { fill: 0xffffff, line: 7 });
      inkShape(paper, wonkyBox(-w / 2, -h / 2, w, h, 24, 4), { fill: 0xffffff, line: 7 });
      paper.poly([-15, h / 2 - 12, 21, h / 2 - 12, 8, h / 2 + 8]).fill(0xffffff);
      seat.bubble.addChild(paper, words);
      // The person is in two layers, behind and in front of the seat of the chair.
      seat.rear.addChild(seat.wings, seat.body);
      seat.fore.addChild(seat.front, seat.halo);
      // All chairs share their layers, so that whoever leaves passes in front of all of them.
      seat.frames = [seat.back, seat.rear, seat.cushion, seat.fore, seat.bubble].map((part, k) => { const frame = new Container(); frame.addChild(part); this.layers[k]!.addChild(frame); return frame; });
      if (guest.sign) this.signs.addChild(this.signOf(guest.sign));
      return seat;
    });
    this.resize(this.width, this.compact);
  }

  close(): void {
    this.seats = [];
    for (const c of [...this.layers.flatMap((l) => l.removeChildren()), ...this.signs.removeChildren()]) c.destroy({ children: true });
  }

  private signOf({ name, picture }: NonNullable<WaitingGuest['sign']>): Container {
    const sign = new Container();
    const text = label(name, 34, 'Bangers', INK);
    text.scale.set(Math.min(1, 178 / text.width));
    const w = 104 + text.width;
    const plate = new Graphics();
    inkShape(plate, wonkyBox(-w / 2, -43, w, 86, 26, 3), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.94 });
    text.position.set(33, 0);
    sign.addChild(plate, text);
    if (picture) {
      const image = new Sprite({ texture: picture, anchor: 0.5, width: 68, height: 68 });
      image.position.set(-w / 2 + 49, 0);
      sign.addChild(image);
    }
    return sign;
  }

  resize(width: number, compact: boolean): void {
    this.width = width;
    this.compact = compact;
    const size = compact ? 120 : 84;
    const [w, h] = compact ? [250, 104] : [200, 76];
    this.layout = { options: { x: -width / 2 + 18, y: 18, w: size, h: size }, out: { x: width / 2 - 18 - w, y: 18, w, h } };
    this.drawOut();
    this.title.position.set(0, compact ? 50 : 66);
    this.title.scale.set(Math.min(compact ? 0.86 : 1, (width - 2 * w - 80) / Math.max(1, this.title.width / this.title.scale.x)));
    const n = Math.max(3, this.seats.length);
    const gap = Math.min(520, (width - 40) / n);
    const signed = this.signs.children.length > 0;
    this.size = signed ? Math.min(0.86, gap / 352) : 1;
    this.signs.children.forEach((c, i) => { c.position.set((i - (n - 1) / 2) * gap, 924); c.scale.set(Math.min(1.1, (gap - 12) / c.width * c.scale.x)); });
    this.seats.forEach((seat, i) => { seat.x = (i - (this.seats.length - 1) / 2) * gap; for (const f of seat.frames) f.x = seat.x; });
    this.drawRoom();
  }

  /** Returns whether somebody was called in by this touch. */
  tap(x: number, y: number): boolean {
    // An impatient second tap on the button before is not a choice.
    if (this.picked >= 0 || this.leftAt >= 0 || this.time < 1) return false;
    const i = this.seats.findIndex((seat) => Math.abs(x - seat.x) < Math.min(230, (this.width - 40) / 2 / Math.max(3, this.seats.length)) && y > 130 && y < 990);
    if (i < 0) return false;
    this.picked = i;
    this.pickedAt = this.time;
    this.fx.burst('confetti', 26, this.seats[i]!.x, 420, { speed: 560, life: 1.2 });
    return true;
  }

  /** Returns whether everybody was sent out by this touch. */
  tapOut(x: number, y: number): boolean {
    if (this.picked >= 0 || this.leftAt >= 0 || this.time < 1 || !contains(this.layout.out, x, y)) return false;
    this.leftAt = this.time;
    this.seats.forEach((seat, i) => { seat.exit = this.exits?.[i % this.exits.length] ?? pickExit(Math.random); });
    return true;
  }

  private drawOut(): void {
    for (const c of this.out.removeChildren()) c.destroy({ children: true });
    const { x, y, w, h } = this.layout.out;
    const g = new Graphics();
    inkShape(g, wonkyBox(-w / 2, -h / 2, w, h, 22, 4), { fill: 0xff8a1f, line: 7, shade: true, lit: 0.88 });
    const text = label('Alle raus!', h * 0.44, 'Bangers', 0xffffff);
    text.style.stroke = { color: INK, width: h * 0.13, join: 'round' };
    this.out.addChild(g, text);
    this.out.position.set(x + w / 2, y + h / 2);
  }

  /** Middle of each guest, for the help and the browser test. */
  get places(): Pt[] { return this.seats.map((s) => [s.x, 520]); }

  private drawRoom(): void {
    const g = this.room.clear();
    const half = this.width / 2 + 500;
    g.rect(-half, -400, 2 * half, 1300).fill(0x8fe3d2);
    for (let x = -Math.ceil(half / 130) * 130, i = 0; x < half; x += 130, i++) if (i % 2) g.rect(x, -400, 130, 1300).fill(0x7fd8c6);
    const floor = this.signs.children.length ? 780 : 846;
    g.rect(-half, floor, 2 * half, 766).fill(0xffc98a).rect(-half, floor - 8, 2 * half, 14).fill(INK);
    // Posters nobody reads, and a plant that has waited for years.
    const free = this.width / 2 - 70;
    const roomy = this.width > 1750 && this.seats.length <= 3;
    for (const s of [-1, 1]) if (roomy) {
      inkShape(g, wonkyBox(s * free - 90, 250, 180, 230, 8, 5), { fill: s < 0 ? 0xffe066 : 0xffb3dc, line: 8 });
      if (s < 0) { g.circle(s * free, 340, 42).fill(0xffffff).stroke({ color: INK, width: 6 }); g.circle(s * free + 8, 344, 14).fill(INK); }
      else inkShape(g, starPoly(s * free, 350, 5, 52, 24, 0.2), { fill: 0xffffff, line: 6 });
      inkStroke(g, [[s * free - 50, 430], [s * free, 424], [s * free + 50, 432]], 9, INK, 0.2);
    }
    if (roomy) {
      for (const a of [-0.9, -0.4, 0.1, 0.6]) inkStroke(g, [[free, 780], [free + a * 70, 680], [free + a * 150, 640 + Math.abs(a) * 60]], 24, 0x3da32a, 0.2);
      inkShape(g, [[free - 60, 770], [free + 60, 770], [free + 44, 880], [free - 44, 880]], { fill: 0xe0653a, line: 8, shade: true, lit: 0.9 });
    }
  }

  update(dt: number, calm: boolean): void {
    this.time += dt;
    this.calm = calm;
    const { time } = this;
    this.out.alpha = this.picked >= 0 || this.leftAt >= 0 ? 0.45 : 1;
    this.title.rotation = calm ? 0 : Math.sin(time * 1.6) * 0.012;
    // Nobody sits any more, so everybody is in front of the seats as well.
    const [, rear, cushions] = this.layers;
    const passing = this.leftAt >= 0;
    if ((this.people.getChildIndex(rear!) > this.people.getChildIndex(cushions!)) !== passing) this.people.swapChildren(rear!, cushions!);
    this.seats.forEach((seat, i) => this.drawSeat(seat, i, time, dt, calm));
    this.fx.update(dt);
  }

  private drawSeat(seat: (typeof this.seats)[number], i: number, time: number, dt: number, calm: boolean): void {
    const { guest, back, front, body, bubble } = seat;
    const t0 = time + i * 1.7;
    for (const frame of seat.frames) {
      frame.position.set(seat.x, this.size === 1 ? 0 : RAISED - FEET * this.size);
      frame.scale.set(this.size);
    }
    // To the door on their side, or in through it.
    const side = seat.x < -1 || (seat.x < 1 && i % 2) ? -1 : 1;
    const gone = this.leftAt >= 0 && !calm ? Math.max(0, (time - this.leftAt - i * STAGGER) / LEAVE_SECONDS) : 0;
    const missing = seat.arrives && !calm ? Math.max(0, 1 - time / ARRIVE_SECONDS) : 0;
    const far = (this.width / 2 + Math.abs(seat.x) + 420) / this.size;
    const pose = gone > 0 ? exitPose(seat.exit, gone, side, far, 1250 / this.size) : exitPose('hop', missing, side, far, 0);
    for (const layer of [seat.rear, seat.fore]) {
      layer.pivot.set(0, FEET);
      layer.position.set(pose.x, FEET + pose.y);
      layer.rotation = pose.turn;
      layer.scale.set(pose.wide, pose.tall);
    }
    if (gone > (seat.exit === 'rocket' ? LIFT_OFF : 0) && !seat.started) {
      seat.started = true;
      if (seat.exit === 'rocket') this.fx.burst('puff', 16, seat.x, 860, { speed: 460, gravity: -40, life: 0.9 });
      if (seat.exit === 'angel') this.fx.burst('star', 14, seat.x, 420, { speed: 380, gravity: 60, life: 1.1 });
    }
    this.drawWings(seat, gone, time);
    const up0 = Math.max(Math.min(1, gone * 7), Math.min(1, missing * 5));
    const sign = this.signs.children[i];
    if (sign) sign.alpha = this.leftAt >= 0 ? 1 - Math.min(1, gone * 3) : 1 - missing;
    if (guest.sign) drawSymptom(seat.symptom.clear(), guest.sign.id, guest.puppet.look, t0, calm);
    const chosen = this.picked === i;
    const others = this.picked >= 0 && !chosen;
    /** On the way out or in nobody sits. */
    const standing = chosen || up0 > 0;
    const antic = this.picked >= 0 || up0 > 0 ? 'none' : seat.antic;
    const t = t0;
    const up = chosen ? Math.min(1, (time - this.pickedAt) / 0.35) : 0;
    let [lift, tilt, swing] = [0, 0, Math.sin(t * 2) * 0.1];
    if (chosen) lift = up * 70 + Math.abs(Math.sin((time - this.pickedAt) * 11)) * 46;
    else if (up0 > 0) lift = up0 * 70;
    else if (others) tilt = 0.07;
    const cycle = t % 3.6;
    switch (antic) {
      case 'legs': swing = Math.sin(t * 7) * 0.7; break;
      case 'sleep': tilt = 0.16 + Math.sin(t * 1.3) * 0.05; break;
      case 'sneeze':
        // Aaah, aaah, choo! The chair jumps along.
        tilt = cycle < 2.2 ? -0.05 * Math.max(0, Math.sin(cycle * 4)) - cycle * 0.03 : 0.2 * Math.max(0, 1 - (cycle - 2.2) * 2);
        lift = cycle > 2.2 && cycle < 2.6 ? Math.sin((cycle - 2.2) * 7.85) * 44 : 0;
        if (cycle >= 2.2 && time - seat.sneezed > 2) { seat.sneezed = time; for (let k = 0; k < 9; k++) this.fx.spawn('water', seat.x, 480, { angle: Math.PI / 2, spread: 2.2, speed: 420, life: 0.6 }); }
        break;
      case 'bounce': lift = Math.abs(Math.sin(t * 5)) * 38; swing = Math.sin(t * 10) * 0.3; break;
      case 'balloon': lift = (0.5 + 0.5 * Math.sin(t * 1.1)) * 74; swing = Math.sin(t * 5) * 0.4; break;
      case 'fly': tilt = Math.sin(t * 2.3) * 0.1; break;
      default: break;
    }
    if (calm && !up0) { lift = chosen ? 40 : 0; tilt *= 0.4; }
    const seatY = SEAT - lift;
    guest.puppet.update(time, dt, chosen || seat.exit === 'angel' && gone > 0 ? 'happy' : antic === 'sleep' ? 'asleep' : 'calm');
    body.position.set(0, -lift);
    // Bends at the waist.
    body.pivot.set(0, SEAT);
    body.y += SEAT;
    body.rotation = tilt;
    guest.puppet.view.position.set(0, SEAT - 985 * SCALE);

    const chair = CHAIRS[i % CHAIRS.length]!;
    const b = back.clear();
    const jump = antic === 'sneeze' ? lift * 0.6 : 0;
    inkShape(b, wonkyBox(-150, 430 - jump, 300, 330, 40, 6), { fill: chair, line: 10, shade: true, lit: 0.94 });
    for (const s of [-1, 1]) inkStroke(b, [[s * 126, 760 - jump], [s * 150, 890 - jump]], 26, INK, 1);
    for (const s of [-1, 1]) inkStroke(b, [[s * 126, 760 - jump], [s * 149, 884 - jump]], 12, shadeOf(chair, 0.4), 1);

    const g = front.clear();
    const skin = guest.puppet.look.skin;
    const trousers = TROUSERS[(i + guest.puppet.look.variant) % 3]!;
    const kick = gone > 0 && seat.exit === 'crawl' ? Math.sin(time * 22) * 0.5 : 0;
    if (standing) for (const s of [-1, 1] as const) this.leg(g, s, seatY + 30, 0.05 * s + kick * s, trousers, true);
    inkShape(seat.cushion.clear(), wonkyBox(-172, 716 - jump, 344, 54, 24, 4), { fill: mix(chair, 0xffffff, 0.2), line: 9, shade: true, lit: 0.9 });
    if (!standing) for (const s of [-1, 1] as const) this.leg(g, s, seatY + 22, swing * s, trousers, false);
    inkShape(g, smooth([[-122, seatY - 24], [0, seatY - 34], [122, seatY - 24], [130, seatY + 40], [0, seatY + 56], [-130, seatY + 40]], true, 6), { fill: trousers, line: 8, shade: true, lit: 0.92 });
    if (guest.cactus && !standing) this.cactus(g, 132, seatY + 26, t);
    this.prop(g, antic, t, seatY, skin);
    bubble.visible = !others && this.leftAt < 0 && missing === 0;
    bubble.position.set(0, (this.compact ? 178 : 200) - lift * 0.4);
    bubble.rotation = Math.sin(t * 1.4) * 0.02;
    bubble.scale.set(Math.min(1, Math.max(0, (time - (seat.arrives && !calm ? ARRIVE_SECONDS : 0)) * 3 - i * 0.6)));
    if (chosen) for (const s of [-1, 1] as const) {
      limb(g, [[s * 110, seatY - 90], [s * 190, seatY - 170], [s * (200 + Math.sin(time * 16) * 20), seatY - 290]], 46, guest.puppet.look.skin);
      inkShape(g, ellipse(s * (200 + Math.sin(time * 16) * 20), seatY - 300, 34, 32, 20), { fill: skin, line: 6, shade: true, lit: 0.88 });
    }
  }

  /** White wings, a ring over the head and a wave for everybody who has to stay down here. */
  private drawWings(seat: (typeof this.seats)[number], gone: number, time: number): void {
    const [w, h] = [seat.wings.clear(), seat.halo.clear()];
    if (seat.exit !== 'angel' || gone <= 0) return;
    const grown = Math.min(1, gone * 6);
    const flap = Math.sin(time * 13) * 0.24;
    for (const s of [-1, 1]) for (const [k, long] of [[0, 1], [1, 0.78], [2, 0.56]] as const) {
      const a = -0.75 + k * 0.42 + flap;
      const tip: Pt = [s * (70 + Math.cos(a) * 250 * long * grown), 560 + Math.sin(a) * 250 * long * grown];
      inkShape(w, smooth([[s * 60, 528 + k * 16], [(s * 60 + tip[0]) / 2, (528 + tip[1]) / 2 - 34], tip, [(s * 60 + tip[0]) / 2, (590 + tip[1]) / 2 + 22], [s * 60, 596 + k * 10]], true, 5), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.9 });
    }
    const y = 214 + Math.sin(time * 5) * 6;
    h.ellipse(0, y, 84 * grown, 24 * grown).stroke({ color: INK, width: 22 }).ellipse(0, y, 84 * grown, 24 * grown).stroke({ color: 0xffd21f, width: 11 });
    const hand = Math.sin(time * 10) * 26;
    limb(h, [[112, 590], [176, 520], [186 + hand, 424]], 40, seat.guest.puppet.look.skin);
  }

  private leg(g: Graphics, s: 1 | -1, y: number, swing: number, color: number, standing: boolean): void {
    const knee: Pt = [s * (standing ? 62 : 84), y + (standing ? 50 : 44)];
    const foot: Pt = [knee[0] + Math.sin(swing) * 130, knee[1] + Math.cos(swing) * (standing ? 100 : 118)];
    limb(g, [[s * 60, y], knee, foot], 62, color);
    inkShape(g, smooth([[foot[0] - 34, foot[1] - 20], [foot[0] + 34, foot[1] - 20], [foot[0] + s * 26 + 36, foot[1] + 24], [foot[0] + s * 26 - 36, foot[1] + 24]], true, 5), { fill: 0xffffff, line: 7, shade: true, lit: 0.88 });
  }

  private cactus(g: Graphics, x: number, y: number, t: number): void {
    const w = Math.sin(t * 9) * 4;
    inkShape(g, smooth([[x - 26, y + 50], [x - 34 + w, y - 40], [x + w, y - 74], [x + 34 + w, y - 40], [x + 28, y + 50]], true, 6), { fill: 0x3fae4a, line: 7, shade: true, lit: 0.88 });
    for (let k = 0; k < 7; k++) { const [px, py] = [x + ((k * 29) % 56) - 28 + w, y - 50 + ((k * 41) % 90)]; inkStroke(g, [[px, py], [px + (k % 2 ? 13 : -13), py - 9]], 4, INK, 0.2); }
    inkShape(g, starPoly(x + w, y - 80, 6, 20, 9, t * 0.3), { fill: 0xff6fae, line: 5 });
  }

  private prop(g: Graphics, antic: Antic | 'none', t: number, y: number, skin: number): void {
    // Where five sit close together, dreams rise straight up.
    const wide = this.size === 1 ? 1 : 0.2;
    const fist = (x: number, py: number): void => inkShape(g, ellipse(x, py, 27, 25, 18), { fill: skin, line: 6, shade: true, lit: 0.88 });
    switch (antic) {
      case 'sleep':
        for (let k = 0; k < 3; k++) { const p = (t * 0.4 + k / 3) % 1; const [x, zy, s] = [130 + p * 70 * wide, 420 - p * 130, (12 + p * 18) * (wide === 1 ? 1 : 0.6)]; g.moveTo(x - s, zy - s).lineTo(x + s, zy - s).lineTo(x - s, zy + s).lineTo(x + s, zy + s).stroke({ color: INK, width: 9, join: 'round', cap: 'round' }); }
        break;
      case 'paper':
        // Upside down, as everybody can see.
        inkShape(g, [[-150, y - 150], [-4, y - 128], [-4, y + 20], [-150, y - 6]], { fill: 0xffffff, line: 7 });
        inkShape(g, [[150, y - 150], [4, y - 128], [4, y + 20], [150, y - 6]], { fill: 0xf1ecdc, line: 7 });
        for (const s of [-1, 1]) for (let k = 0; k < 4; k++) inkStroke(g, [[s * 126, y - 122 + k * 26], [s * 28, y - 108 + k * 26]], 6, 0xb9b2c9, 0);
        inkShape(g, wonkyBox(-126, y - 44, 60, 40, 4, 2), { fill: 0xffb03a, line: 4 });
        fist(-150, y - 62); fist(150, y - 62);
        break;
      case 'balloon': {
        const x = 150 + Math.sin(t * 1.7) * 16;
        inkStroke(g, [[128, y - 60], [140, y - 190], [x, y - 310]], 6, INK, 0.4);
        inkShape(g, ellipse(x, y - 380, 62, 74, 32), { fill: 0xff3d6e, line: 8, shade: true, lit: 0.86 });
        inkStroke(g, [[x - 32, y - 396], [x - 22, y - 424]], 11, 0xffffff, 0.2);
        fist(128, y - 60);
        break;
      }
      case 'fly': {
        const [x, fy] = [Math.cos(t * 3.1) * 190, 470 + Math.sin(t * 4.7) * 90];
        for (const s of [-1, 1]) g.poly(flat(ellipse(x + s * 13, fy - 13 - Math.abs(Math.sin(t * 60)) * 6, 13, 9, 14))).fill(0xffffff).stroke({ color: INK, width: 3 });
        g.circle(x, fy, 12).fill(INK).circle(x - 5, fy - 3, 4).circle(x + 5, fy - 3, 4).fill(0xff5f5f);
        break;
      }
      default: break;
    }
  }
}
