import { Container, Graphics } from 'pixi.js';
import type { ToolId } from '../core/content';
import { gestureOf, poseOf } from './gestures';
import { INSTRUMENTS } from './instruments';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';

export const TOOL_NAMES: Record<ToolId, string> = {
  drill: 'Bohrer', shower: 'Spülbrause', dryer: 'Trockner', filling: 'Füllung', sealant: 'Dichtung', suction: 'Sabbersauger',
  toothpaste: 'Zahncreme', brush: 'Bürste', floss: 'Zahnseide', pick: 'Zieher', scraper: 'Kratzer', tongueCleaner: 'Zungenreiniger',
  xray: 'Röntgengerät', syringe: 'Spritze', spreader: 'Weitungszange', pliers: 'Zahnzange', spareTooth: 'Ersatzzahn', mouthwash: 'Spülwasser',
  loupe: 'Keimlupe', glue: 'Kleber', crown: 'Krone', bridge: 'Brücke', braces: 'Zahnspange', lipBalm: 'Mundcreme', razor: 'Rasierer',
};
export const TRAY_NAMES = ['Bohren', 'Putzen', 'Ziehen', 'Schön machen'] as const;
export const TRAY_COLORS = [0x5fe0cf, 0xa5e52d, 0xff9ac4, 0xffb27a] as const;

const STEEL = 0xdfe6ff;
const GLOVE = 0x5fd0ff;

/** Whatever a hand can hold. */
export interface Art {
  readonly id: string;
  readonly view: Container;
  update(time: number, working: boolean, progress: number): void;
}

/** A tool with its tip at the origin and the handle pointing down (+y). */
export class ToolArt implements Art {
  readonly view = new Container();
  private readonly base = new Graphics();
  private readonly moving = new Graphics();

  constructor(readonly id: ToolId) {
    this.view.addChild(this.moving, this.base);
    this.drawBase();
    this.update(0, false, 0);
  }

  private drawBase(): void {
    const g = this.base;
    switch (this.id) {
      case 'drill':
        inkShape(g, wonkyBox(-9, 30, 18, 46, 5, 1), { fill: STEEL, line: 5, shade: 0x9aa6d8, lit: 0.8 });
        inkShape(g, smooth([[-26, 74], [24, 70], [36, 120], [30, 300], [-28, 300], [-36, 120]], true, 6), { fill: 0x12cdb4, line: 7, shade: true, lit: 0.86 });
        for (const y of [116, 140, 270]) inkStroke(g, [[-34, y], [0, y + 6], [34, y]], 13, 0xffd21f, 0.8);
        inkShape(g, ellipse(2, 94, 11, 11), { fill: 0xff3d8b, line: 5 });
        break;
      case 'shower':
        inkShape(g, smooth([[-15, 2], [15, 2], [13, 40], [32, 92], [2, 104], [-16, 50]], true, 6), { fill: STEEL, line: 6, shade: 0x9aa6d8, lit: 0.82 });
        inkShape(g, smooth([[-14, 94], [36, 84], [42, 150], [32, 300], [-26, 300], [-28, 150]], true, 6), { fill: 0x3a7bff, line: 7, shade: true, lit: 0.86 });
        inkShape(g, ellipse(4, 124, 17, 14), { fill: 0xffd21f, line: 5, shade: true, lit: 0.75 });
        for (const x of [-9, 0, 9]) g.circle(x, 6, 2.6).fill(INK);
        break;
      case 'dryer':
        inkShape(g, wonkyBox(-24, 0, 48, 40, 7, 2), { fill: 0x4b3b7a, line: 6 });
        inkShape(g, smooth([[-32, 34], [32, 34], [64, 84], [54, 142], [0, 160], [-54, 142], [-64, 84]], true, 6), { fill: 0xff5fae, line: 7, shade: true, lit: 0.86 });
        inkShape(g, smooth([[-20, 142], [32, 140], [36, 300], [-14, 300]], true, 5), { fill: 0xff8ac6, line: 7, shade: true, lit: 0.86 });
        inkShape(g, ellipse(0, 96, 26, 26), { fill: 0xffd21f, line: 5 });
        break;
      case 'suction':
        inkShape(g, smooth([[-17, 0], [17, -3], [21, 24], [16, 62], [42, 110], [10, 126], [-15, 72], [-21, 24]], true, 6), { fill: 0xd9f7ff, line: 6, shade: 0x8fd6ee, lit: 0.82 });
        inkShape(g, smooth([[-8, 112], [48, 100], [50, 160], [38, 300], [-22, 300], [-18, 160]], true, 6), { fill: 0x9b59f0, line: 7, shade: true, lit: 0.86 });
        for (const y of [14, 30]) inkStroke(g, [[-9, y], [8, y]], 6, INK, 0.6);
        inkStroke(g, [[-14, 142], [14, 148], [44, 138]], 13, 0xa5e52d, 0.8);
        break;
      case 'brush':
        inkShape(g, smooth([[4, -30], [34, -26], [38, 34], [24, 84], [6, 84], [-2, 34]], true, 6), { fill: 0xffffff, line: 6, shade: 0xc9d3f7, lit: 0.84 });
        inkShape(g, smooth([[0, 82], [30, 82], [44, 140], [36, 300], [-16, 300], [-18, 140]], true, 6), { fill: 0xa5e52d, line: 7, shade: true, lit: 0.86 });
        inkShape(g, ellipse(13, 136, 15, 19), { fill: 0xff3d8b, line: 5, shade: true, lit: 0.75 });
        break;
      default:
        INSTRUMENTS[this.id]?.(g);
        break;
    }
  }

  /** `progress` drives slow details such as the plunger. */
  update(time: number, working: boolean, progress: number): void {
    const g = this.moving.clear();
    this.base.position.set(0, 0);
    this.base.scale.set(1);
    this.base.rotation = 0;
    const beat = (rate: number): number => (working ? Math.sin(time * rate) : 0);
    const hop = (rate: number): number => Math.abs(beat(rate));
    switch (this.id) {
      case 'drill': {
        const turn = working ? time * 40 : 0;
        inkShape(g, smooth([[-4, 36], [4, 36], [8, 14], [0, -3], [-8, 14]], true, 5), { fill: STEEL, line: 4 });
        for (let i = 0; i < 3; i++) {
          const y = 5 + ((i * 10 + turn * 6) % 28);
          inkStroke(g, [[-8, y + 3], [8, y - 3]], 5, INK, 0.6);
        }
        this.base.x = working ? Math.sin(time * 110) * 1.8 : 0;
        break;
      }
      case 'dryer':
        for (let i = 0; i < 5 && working; i++) inkStroke(g, [[-20 + i * 10, -4], [-24 + i * 12, -16 - ((time * 160 + i * 17) % 24)]], 5, 0xffb03a, 0.3);
        break;
      case 'filling': {
        // A wobbly blob that watches where it goes.
        const k = 1 - progress * 0.65;
        const w = Math.sin(time * 6) * 3;
        inkShape(g, smooth([[-30, 12], [-34 + w, -8], [-14, -26 - w], [6 + w, -22], [18, -34 + w], [32, -12], [30, 12]], true, 5).map(([x, y]): Pt => [x * k, 8 + (y - 8) * k]), { fill: 0xffffff, line: 5, shade: 0xbfe9ff, lit: 0.8 });
        g.circle(-6 * k + w * 0.3, -6 * k, 9 * k).fill(0xffffff).stroke({ color: INK, width: 3 });
        g.circle(-4 * k + w * 0.5, -9 * k, 4 * k).fill(INK);
        this.base.rotation = beat(12) * 0.06;
        break;
      }
      case 'brush': {
        const jig = working ? Math.sin(time * 70) * 5 : 0;
        for (let i = 0; i < 6; i++) inkShape(g, wonkyBox(-22 + Math.abs(jig) * 0.4, -24 + i * 10 + jig, 28, 8, 3, 0.5), { fill: i % 2 ? 0x57b8ff : 0xff6fae, line: 3 });
        break;
      }
      case 'suction':
        for (let i = 0; i < 4 && working; i++) {
          const phase = (time * 1.6 + i * 0.25) % 1;
          this.moving.circle(Math.sin(i * 9) * 26 * (1 - phase), -34 * (1 - phase), 7 - phase * 3).fill(0x9be7ff).stroke({ color: INK, width: 2.5 });
        }
        break;
      case 'syringe': {
        const push = progress * 58;
        inkShape(g, wonkyBox(-9, 196 + push * 0.4, 18, 84, 4, 1), { fill: STEEL, line: 5 });
        inkShape(g, wonkyBox(-36, 278 - push * 0.4, 72, 20, 7, 2), { fill: 0xff8a1f, line: 6 });
        break;
      }
      case 'xray':
        for (let i = 0; i < 3 && working; i++) {
          const r = 20 + ((time * 90 + i * 26) % 78);
          g.moveTo(-r * 0.7, -14 - r * 0.7).arc(0, -14, r, -Math.PI * 0.75, -Math.PI * 0.25).stroke({ color: 0x7dffb0, width: 8 });
        }
        break;
      case 'loupe':
        for (let i = 0; i < 6 && working; i++) {
          const a = time * 3 + i * 1.05;
          inkStroke(g, [[Math.cos(a) * 20, Math.sin(a) * 20], [Math.cos(a) * 44, Math.sin(a) * 44]], 8, 0xfff27a, 0.3);
        }
        break;
      case 'razor':
        this.base.x = working ? Math.sin(time * 120) * 2.4 : 0;
        break;
      case 'floss':
        this.base.x = beat(24) * 13;
        break;
      case 'tongueCleaner':
        this.base.y = hop(7) * 22;
        break;
      case 'scraper':
        // Short jerks: slow push, quick pull.
        this.base.y = working ? ((time * 5) % 1) * -12 + 6 : 0;
        this.base.rotation = beat(31) * 0.03;
        break;
      case 'pliers':
        this.base.scale.x = 1 - hop(8) * 0.34;
        this.base.y = hop(8) * 8;
        break;
      case 'spreader':
        this.base.scale.x = 1 + progress * 0.45 + beat(20) * 0.04;
        break;
      case 'pick':
        this.base.rotation = beat(9) * 0.2;
        this.base.y = hop(9) * 9;
        break;
      case 'shower':
        // Recoil of the water jet.
        this.base.position.set(beat(70) * 1.6, hop(37) * 6);
        break;
      case 'sealant':
        this.base.position.set(beat(10) * 12, 0);
        this.base.rotation = beat(10) * -0.12;
        break;
      case 'toothpaste': {
        const squeeze = hop(8);
        this.base.scale.set(1 - squeeze * 0.16, 1 + squeeze * 0.05);
        const long = 10 + squeeze * 26;
        inkShape(g, smooth([[-12, 4], [-14, -long * 0.5], [-4 - squeeze * 9, -long], [10, -long * 0.8], [13, 4]], true, 5), { fill: 0x9ff3e4, line: 4 });
        break;
      }
      case 'spareTooth':
        this.base.rotation = beat(19) * 0.12;
        this.base.x = beat(13) * 4;
        break;
      case 'mouthwash':
        this.base.rotation = beat(8) * 0.11;
        this.base.scale.y = 1 - hop(16) * 0.05;
        break;
      case 'glue': {
        this.base.scale.x = 1 - hop(5) * 0.12;
        // Sticky strings.
        for (let i = -1; i <= 1 && working; i++) inkStroke(g, [[i * 4, 4], [i * 13 + Math.sin(time * 9 + i) * 5, -14], [i * 20, -30 - hop(5) * 10]], 6, i ? 0x9fd8ff : 0xffffff, 0.3);
        break;
      }
      case 'crown':
        this.base.y = -hop(10) * 14;
        for (let i = 0; i < 3; i++) g.poly(flat(starPoly(-46 + i * 46, -56 - (i % 2) * 16, 4, 13 * Math.abs(Math.sin(time * 4 + i * 2)), 3))).fill(0xffffff).stroke({ color: INK, width: 2 });
        break;
      case 'bridge':
        // See-saw.
        this.base.rotation = beat(11) * 0.17;
        break;
      case 'braces':
        // Snaps like a set of teeth.
        this.base.scale.y = 1 - hop(14) * 0.16;
        this.base.y = -hop(14) * 10;
        break;
      case 'lipBalm':
        this.base.position.set(beat(7) * 10, (working ? Math.cos(time * 7) : 0) * 6);
        break;
    }
  }
}

/** The button that sets off a tool which has been aimed before. */
export interface Press {
  readonly on: boolean;
  readonly held: boolean;
}
/** Around the middle of the screen the arm stays on its side. */
const FLANK = 40;
/** From the tip to where the hand holds the tool. */
const GRASP = 250;

/** Gloved hand of the player holding the active tool. */
export class HandView<Id extends string = ToolId> {
  readonly view = new Container();
  private readonly behind = new Graphics();
  private readonly front = new Graphics();
  private readonly slot = new Container();
  private art: Art | null = null;
  private readonly arm = new Container();
  /** Shows exactly where the tool will work. */
  private readonly cross = new Graphics();
  trigger: Press | null = null;
  /** Put aside, so it does not aim at anything. */
  parked = false;
  private press = 0;
  private pressedAt = -9;
  private time = 0;
  private flank: 1 | -1 = 1;
  private turned = 1;

  constructor(private readonly make: (id: Id) => Art) {
    const b = this.behind;
    inkShape(b, smooth([[-60, 330], [66, 318], [120, 640], [150, 1100], [-120, 1100], [-90, 640]], true, 6), { fill: 0xffffff, line: 9, shade: 0xc3cdf5, lit: 0.9 });
    inkShape(b, wonkyBox(-78, 306, 158, 44, 14, 4), { fill: 0xffffff, line: 8, shade: 0xc3cdf5, lit: 0.88 });
    inkShape(b, smooth([[-54, 176], [30, 150], [74, 200], [70, 318], [-54, 326], [-74, 250]], true, 6), { fill: GLOVE, line: 8, shade: true, lit: 0.88 });
    const f = this.front;
    const finger = (x: number, y: number, len: number, tilt: number): void => {
      const pts = ellipse(0, 0, len, 20, 22).map(([a, c]): Pt => [x + a * Math.cos(tilt) - c * Math.sin(tilt), y + a * Math.sin(tilt) + c * Math.cos(tilt)]);
      inkShape(f, pts, { fill: GLOVE, line: 6, shade: true, lit: 0.82, anchor: [0.3, 0.2] });
    };
    finger(20, 292, 46, -0.1);
    finger(16, 256, 51, -0.14);
    finger(12, 218, 53, -0.2);
    finger(-34, 190, 42, 0.95);
    this.arm.addChild(this.behind, this.slot, this.front);
    this.view.addChild(this.arm, this.cross);
    this.view.visible = false;
  }

  setTool(id: Id | null): void {
    this.view.visible = id !== null;
    if (this.art?.id === id) return;
    this.art?.view.destroy({ children: true });
    this.art = id ? this.make(id) : null;
    if (this.art) this.slot.addChild(this.art.view);
  }

  get held(): Art | null {
    return this.art;
  }

  /** Under the loupe the glove turns to glass, so nothing hides the work. */
  set ghost(on: boolean) {
    this.behind.alpha = this.front.alpha += ((on ? 0.28 : 1) - this.front.alpha) * 0.15;
  }

  /** Which side the arm comes from right now. */
  get side(): 1 | -1 { return this.flank; }

  /** `side` is -1 for a hand that comes from the left as long as it works there; in the right half it always comes from the right. */
  update(x: number, y: number, time: number, working: boolean, progress: number, side: 1 | -1 = 1): void {
    const shake = working && this.art?.id === 'drill' ? Math.sin(time * 85) * 2.2 : 0;
    this.view.position.set(x + shake, y);
    const dt = Math.min(0.1, Math.max(0, time - this.time));
    this.time = time;
    this.flank = x > (this.flank > 0 ? -FLANK : FLANK) ? 1 : side;
    this.turned += (this.flank - this.turned) * (1 - Math.exp(-dt * 16));
    this.view.rotation = (-0.42 + Math.sin(time * 1.7) * 0.015) * this.turned;
    this.view.scale.set(0.92 * this.turned, 0.92);
    const held = Boolean(this.trigger?.on && this.trigger.held);
    this.perform(held, dt);
    const plunge = held && this.art !== null && gestureOf(this.art.id) === 'plunge';
    this.art?.update(time, working || held, plunge ? Math.max(progress, this.press) : progress);
  }

  /** While aiming the tool hovers over the place; the button lets it do what it is made for. */
  private perform(held: boolean, dt: number): void {
    const aimed = Boolean(this.trigger?.on) && this.art !== null && !this.parked;
    this.cross.visible = aimed;
    if (held && this.press < 0.02) this.pressedAt = this.time;
    this.press += ((held ? 1 : 0) - this.press) * (1 - Math.exp(-dt * (held ? 34 : 14)));
    const gesture = this.art ? gestureOf(this.art.id) : 'hold';
    const pose = aimed ? poseOf(gesture, this.press, this.time - this.pressedAt) : { x: 0, y: 0, turn: 0, swing: 0, wide: 1 };
    // A swing turns round the hand, everything else happens at the tip.
    this.arm.pivot.set(0, GRASP);
    this.arm.position.set(pose.x, GRASP + pose.y);
    this.arm.rotation = pose.swing;
    this.slot.rotation = pose.turn;
    this.slot.scale.x = pose.wide;
    if (!aimed) return;
    const g = this.cross.clear();
    const r = 25 - this.press * 8;
    if (gesture === 'shine' && this.press > 0.05) g.poly(flat(starPoly(0, 0, 10, 92 * this.press, 50 * this.press, this.time))).fill({ color: 0xfff27a, alpha: 0.4 });
    for (const [width, color] of [[11, INK], [5, this.press > 0.5 ? 0xffd21f : 0xffffff]] as const) {
      g.circle(0, 0, r).stroke({ color, width });
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) g.moveTo(dx * (r - 9), dy * (r - 9)).lineTo(dx * (r + 13), dy * (r + 13)).stroke({ color, width, cap: 'round' });
    }
    g.circle(0, 0, 5).fill(0xff3d8b).stroke({ color: INK, width: 2 });
  }
}
