import { Container, Graphics } from 'pixi.js';
import { type RaceEvent, type ReadonlyRaceState, ghostAt, pieceAt, progress } from '../core/race';
import type { Section } from '../core/race-track';
import { Salon } from '../core/salon';
import type { SalonMood } from '../core/salon';
import type { Head } from '../core/salon-head';
import { button, centre, label, helpButton } from './controls';
import { Fx } from './fx';
import { PLAYER_COLORS, TurnCall } from './gallery';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';
import type { Rect } from './layout';
import { PartyView } from './party';
import { type RaceLayout, createRaceLayout } from './race-layout';
import { PARADE, SalonHeadView } from './salon-head';
import { BEHIND, MIDDLE, Tunnel, reachOf } from './tunnel';

export const SECTION_NAMES: Record<Section, string> = { colon: 'Dickdarm', gut: 'Dünndarm', stomach: 'Magen', gullet: 'Speiseröhre' };
const SECTION_TEXT: Record<Section, string> = {
  colon: 'Dickdarm! Er ist etwa anderthalb Meter lang.', gut: 'Dünndarm! Viele Meter lang und voller Kurven.', stomach: 'Magen! Seine Säure ist fast so scharf wie Batteriesäure.', gullet: 'Speiseröhre! Gleich kommen die Zähne.',
};
const CRASH_TEXT = ['„Autsch!“ Der Patient guckt gequält.', '„Uff, das hab ich gespürt!“', '„He, da wohne ich!“', '„Aua! Das war die Kurve!“'] as const;
const HELP_TEXT = 'Zieh mit dem Finger, dann folgt die Kamera. Polyp voraus? Ausweichen oder „Schnipp“!';
const CHEERS = ['Darmhaft gut!', 'Durch dick und dünn!', 'Ass Zero Weltmeister!', 'Freie Fahrt im Darm!'] as const;
export const VERDICTS: Record<number, string> = { 3: '„Ich hab fast nichts gemerkt!“', 2: '„Das kitzelt noch beim Lachen.“', 1: '„Holprig, aber lustig! Nochmal?“' };

/** The winding bowel on the map, from the exit at the bottom to the teeth on top, in a box of 200 by 260. */
const WAY: readonly Pt[] = smooth([
  [100, 252], [100, 222], [58, 214], [30, 196], [26, 150], [34, 112], [70, 104], [110, 112], [150, 102], [172, 128], [168, 170], [140, 182], [104, 172], [70, 162], [66, 142], [104, 138], [140, 146],
  [128, 126], [96, 90], [92, 72], [124, 66], [132, 44], [108, 34], [102, 18], [100, 4],
], false, 6);
const WAY_LENGTHS = WAY.reduce<number[]>((sums, p, i) => [...sums, i ? sums[i - 1]! + Math.hypot(p[0] - WAY[i - 1]![0], p[1] - WAY[i - 1]![1]) : 0], []);
/** Point on the map for a share of the way. */
export function onMap(share: number): Pt {
  const goal = Math.min(1, Math.max(0, share)) * WAY_LENGTHS.at(-1)!;
  const i = Math.max(1, WAY_LENGTHS.findIndex((l) => l >= goal));
  const [a, b] = [WAY[i - 1]!, WAY[i]!];
  const t = (goal - WAY_LENGTHS[i - 1]!) / (WAY_LENGTHS[i]! - WAY_LENGTHS[i - 1]! || 1);
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}
export const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

const POLYP_COLORS = [0xff5f8a, 0xb14dff, 0xff7a1a, 0x2fbf9b, 0xe8174f, 0x5a7bff] as const;

/** Something in the tunnel, drawn for a half width of 100 around the origin. */
class ObstacleArt {
  /** Comes out from behind a bend little by little; below 0 it was never shown. */
  seen = -1;
  readonly view = new Container();
  private readonly turning = new Graphics();
  private readonly body = new Graphics();
  constructor(kind: string, variant: number, angle: number) {
    this.view.addChild(this.turning, this.body);
    const g = this.body;
    const color = POLYP_COLORS[variant % POLYP_COLORS.length]!;
    if (kind === 'polyp') {
      // The stalk leads to the wall it grows on.
      this.turning.rotation = angle;
      inkShape(this.turning, smooth([[40, -34], [150, -46], [210, -70], [210, 70], [150, 46], [40, 34]], true, 5), { fill: mix(color, INK, 0.18), line: 9 });
      inkShape(g, smooth([[-4, -100], [66, -82], [99, -16], [80, 62], [16, 98], [-62, 82], [-98, 12], [-76, -66]], true, 7), { fill: color, line: 11, shade: true, lit: 0.84 });
      for (const [x, y, r] of [[-58, -34, 13], [52, 44, 16], [-34, 60, 11], [60, -40, 9]] as const) g.circle(x, y, r).fill(mix(color, 0xffffff, 0.35));
      for (const [x, r] of [[-26, 25], [30, 31]] as const) {
        inkShape(g, ellipse(x, -14, r, r * 1.15, 18), { fill: 0xffffff, line: 7 });
        g.circle(x + 3, -8, r * 0.42).fill(INK);
      }
      inkStroke(g, [[-54, -58], [-26, -46], [-8, -40]], 13, INK, 0.4);
      inkStroke(g, [[64, -62], [34, -50], [12, -42]], 13, INK, 0.4);
      if (variant % 2) inkShape(g, smooth([[-30, 36], [0, 30], [36, 34], [22, 60], [-16, 60]], true, 5), { fill: 0x3a0626, line: 5 });
      else inkStroke(g, [[-26, 50], [0, 38], [32, 48]], 11, INK, 0.4);
    } else if (kind === 'puddle') {
      inkShape(g, smooth([[-100, 4], [-66, -34], [-14, -26], [30, -48], [92, -14], [84, 30], [30, 42], [-24, 34], [-74, 42]], true, 7), { fill: 0xb0125f, line: 9, shade: 0x7c0a4a, lit: 0.88 });
      inkStroke(g, [[-60, -10], [-20, -14], [10, -24]], 11, 0xff7fb8, 0.2);
      // A slice of beetroot tells what it is.
      inkShape(g, ellipse(36, 4, 27, 19, 20), { fill: 0xe0438f, line: 6 });
      g.ellipse(36, 4, 15, 10).stroke({ color: 0xffa9d0, width: 4 });
    } else if (kind === 'lump') {
      inkShape(g, smooth([[-84, 66], [-90, 26], [-54, 8], [-58, -24], [-18, -38], [-6, -82], [30, -60], [28, -34], [60, -16], [58, 12], [92, 32], [82, 68], [0, 80]], true, 6), { fill: 0x8a5a2b, line: 10, shade: true, lit: 0.86 });
      for (const x of [-24, 22]) { g.circle(x, 18, 15).fill(0xffffff).stroke({ color: INK, width: 5 }); g.circle(x + 2, 21, 6).fill(INK); }
      inkStroke(g, [[-22, 46], [0, 56], [24, 45]], 9, INK, 0.4);
    } else {
      for (const [x, y, r] of [[-50, 16, 46], [48, 18, 44], [0, -22, 54], [2, 34, 46]] as const) inkShape(g, ellipse(x, y, r, r * 0.9, 22), { fill: 0xb8f06a, line: 8 });
      for (const [x, y, r] of [[-50, 16, 44], [48, 18, 42], [0, -22, 52], [2, 34, 44]] as const) g.ellipse(x, y, r, r * 0.9).fill(0xb8f06a);
      for (const y of [-26, 0, 26]) inkShape(g, [[-24, y + 12], [0, y - 14], [24, y + 12], [24, y + 26], [0, y + 2], [-24, y + 26]], { fill: 0xffffff, line: 5 });
    }
  }
}

/** The race on the screen. */
export class RaceScene {
  readonly view = new Container();
  layout: RaceLayout;
  /** Shakes and turns less. */
  calm = false;
  private readonly world = new Container();
  private readonly tunnel: Tunnel;
  private readonly things = new Container();
  private readonly gate = new Graphics();
  private readonly teeth = new Graphics();
  private readonly ghost = new Graphics();
  private readonly hose = new Graphics();
  private readonly ball = new Container();
  private readonly ballArt = new Graphics();
  private readonly lasso = new Graphics();
  private readonly lens = new Graphics();
  private readonly fx = new Fx();
  private readonly partyView = new PartyView(CHEERS);
  private readonly hud = new Container();
  private readonly overlay = new Container();
  private readonly call = new TurnCall();
  private readonly arts = new Map<number, ObstacleArt>();
  private readonly shout = label('', 200, 'Bangers', 0xffd21f);
  private shoutAge = 9;
  private time = 0;
  private shake = 0;
  private track: unknown = null;
  private eye = { x: 0, y: 0 };
  /** The place on the way that is shown. The rules count in fixed steps, so frames get unequal shares; this runs evenly. */
  private z = 0;
  /** The rules wait while the race counts in again after the options. */
  still = false;
  private note: { text: string; until: number } = { text: '', until: 0 };
  private patient!: SalonHeadView;
  private patientHead!: Head;
  private readonly model = new Salon(1).state;
  private mood: { is: SalonMood; until: number } = { is: 'calm', until: 0 };
  private flying: { art: ObstacleArt; from: Pt; size: number; age: number }[] = [];
  private lines = 0;
  // Parts of the controls that change
  private captionText = label('', 27);
  private captionBox = new Container();
  private speaker = new Graphics();
  private count = label('0', 50, 'Bangers');
  private mapDots = new Graphics();
  private mapBox: Rect = { x: 0, y: 0, w: 1, h: 1 };
  private buttons: Partial<Record<'gas' | 'brake' | 'snare' | 'next' | 'quit', Container>> = {};
  private quitText = label('Feierabend', 40, 'Bangers');
  private faceSlot = new Container();
  private driving = new Container();
  private partyBox = new Container();
  private nameTag = new Container();
  private nameKey = '';
  private quitting = false;
  private readableNote = false;

  constructor(width: number, compact: boolean) {
    this.layout = createRaceLayout(width, compact);
    this.tunnel = new Tunnel(this.world);
    this.drawGate();
    this.drawTeeth();
    this.drawBall(this.ballArt, 0x5fd0ff);
    this.drawBall(this.ghost, 0xffffff);
    this.ghost.alpha = 0.45;
    this.ball.addChild(this.ballArt);
    this.world.addChild(this.teeth, this.things, this.gate, this.ghost, this.lasso, this.hose, this.ball, this.fx.view);
    this.shout.style.stroke = { color: INK, width: 30, join: 'round' };
    this.shout.position.set(0, MIDDLE - 40);
    this.view.addChild(this.world, this.lens, this.partyView.back, this.partyView.front, this.hud, this.overlay, this.shout, this.call.view);
    this.patientHead = this.model.head as Head;
    this.patient = new SalonHeadView(this.patientHead, true);
    this.buildHud();
  }

  /** How far the eye follows the light. */
  private get lead(): number { return this.calm ? 0.34 : 0.56; }
  /** How far a finger goes for one unit across when the light keeps up with it. */
  get reach(): number { return reachOf(this.lead); }

  get hint(): string {
    return this.captionText.text;
  }

  get background(): number {
    return this.patientHead.look.skin;
  }

  set readable(on: boolean) {
    this.readableNote = on;
    this.speaker.visible = on;
  }

  confirmQuit(): boolean {
    const sure = this.quitting;
    this.quitting = true;
    this.quitText.text = 'Wirklich?';
    return sure;
  }

  /** Counts in again after a pause. */
  recount(left: number): void {
    this.cry(String(left));
  }

  help(): void {
    this.say(HELP_TEXT, 6);
  }

  resize(width: number, compact: boolean, state: ReadonlyRaceState): void {
    this.layout = createRaceLayout(width, compact);
    const { hint } = this;
    this.buildHud();
    this.caption(hint);
    if (state.phase === 'party') this.showResults(state);
  }

  private say(text: string, seconds = 3): void {
    this.note = { text, until: this.time + seconds };
  }

  /** The patient whose bowels are driven through. */
  seat(head: Head): void {
    this.patient.view.destroy({ children: true });
    this.patientHead = head;
    this.patient = new SalonHeadView(head, true);
    this.mood = { is: 'calm', until: 0 };
  }

  handle(event: RaceEvent, state: ReadonlyRaceState): void {
    const at: Pt = [this.ball.x, this.ball.y];
    switch (event.type) {
      case 'turnAnnounced': this.call.announce(state.players[state.player]!, state.player, state.player ? 'Fahr gegen den Geist!' : `${state.players[1]!} feuert an`, 'Jetzt fährt'); break;
      case 'count':
        this.cry(String(event.left));
        if (event.left === 3) this.say(HELP_TEXT, 5);
        break;
      case 'go': this.cry('Los!'); break;
      case 'crashed':
        this.shake = 1;
        this.feel('pain', 1.5);
        this.say(CRASH_TEXT[this.lines++ % CRASH_TEXT.length]!, 2.4);
        this.fx.burst('star', 12, ...at, { speed: 520, gravity: 300, life: 0.8 });
        break;
      case 'snared': {
        const o = state.track.obstacles[event.obstacle]!;
        const p = this.tunnel.project(o.z, o.x, o.y);
        const art = this.arts.get(event.obstacle);
        if (p && art) {
          this.arts.delete(event.obstacle);
          this.overlay.addChild(art.view);
          this.flying.push({ art, from: [p.x, p.y], size: (p.scale * o.size) / 100, age: 0 });
          this.fx.burst('star', 8, p.x, p.y, { speed: 380, gravity: 100, life: 0.7 });
        }
        this.say('Schnipp! Polyp eingesammelt.', 1.8);
        break;
      }
      case 'snapped': this.say({ far: 'Zu früh! Warte, bis der Polyp ganz nah ist.', side: 'Vorbei! Ziel mit der Kamera auf den Polypen.', none: 'Schnapp! Da war kein Polyp.' }[event.miss], 1.8); break;
      case 'slipped': this.say('Rote Bete! Das ist rutschig.', 2); this.feel('shocked', 0.8); break;
      case 'smeared': this.say('Igitt! Das klebt auf der Linse.', 2.2); break;
      case 'boosted': this.say('Pups-Turbo!', 1.8); this.feel('giggle', 1.4); this.fx.burst('puff', 16, ...at, { speed: 460, gravity: 0, life: 0.7, tint: 0xb8f06a }); break;
      case 'section': this.say(SECTION_TEXT[state.track.pieces[event.piece]!.section], 4); break;
      case 'finished':
        this.say(VERDICTS[event.stars]!, 5);
        if (state.phase === 'party') {
          this.showResults(state);
          for (const x of [-500, 0, 500]) this.fx.burst('confetti', 30, x, 80, { speed: 620, life: 2.4 });
        }
        break;
      default: break;
    }
  }

  private feel(is: SalonMood, seconds: number): void {
    this.mood = { is, until: this.time + seconds };
  }

  private cry(text: string): void {
    this.shout.text = text;
    this.shoutAge = 0;
  }

  private caption(text: string): void {
    if (this.captionText.text === text) return;
    this.captionText.text = text;
    this.captionText.scale.set(1);
    this.captionText.scale.set(Math.min(1, (this.layout.caption.h - 18) / this.captionText.height));
  }

  /** The rim where everything begins, with a hole of half width 100. */
  private drawGate(): void {
    const skin = 0xffb48f;
    const g = this.gate;
    const outer = 1500;
    const hole = ellipse(0, 0, 104, 104, 40);
    // A plate with a hole, made of slices.
    for (let i = 0; i < 40; i++) {
      const [a, b] = [hole[i]!, hole[(i + 1) % 40]!];
      const k = outer / 104;
      g.poly([a[0], a[1], b[0], b[1], b[0] * k, b[1] * k, a[0] * k, a[1] * k]).fill(skin).stroke({ color: skin, width: 2 });
    }
    // Two cheeks and the crease between them
    for (const s of [-1, 1]) inkStroke(g, [[s * 26, s < 0 ? -150 : 150], [s * 10, s < 0 ? -420 : 420], [s * 34, s < 0 ? -900 : 900]], 26, mix(skin, 0xa03a4a, 0.55), 0.4);
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + 0.1;
      const long = 150 + (i % 3) * 34;
      inkStroke(g, [[Math.cos(a) * 106, Math.sin(a) * 106], [Math.cos(a + 0.05) * (106 + long) / 2 * 1.2, Math.sin(a + 0.05) * (106 + long) / 2 * 1.2], [Math.cos(a) * long, Math.sin(a) * long]], 13, mix(skin, 0xa03a4a, 0.75), 0.2);
    }
    g.circle(0, 0, 108).stroke({ color: INK, width: 13 });
    g.circle(0, 0, 124).stroke({ color: 0xe0708a, width: 20 });
  }

  /** The finish: the teeth from behind, with daylight between them. */
  private drawTeeth(): void {
    const g = this.teeth;
    g.poly(flat(ellipse(0, 0, 124, 118, 40))).fill(0x8a1846);
    g.poly(flat(ellipse(0, 0, 92, 78, 36))).fill(0xbfeaff);
    g.poly(flat(starPoly(0, 0, 16, 84, 48))).fill(0xfff6c9);
    for (const s of [-1, 1]) {
      for (let i = -3; i <= 3; i++) {
        const [x, y] = [i * 25, s * (74 - Math.abs(i) * 7)];
        inkShape(g, wonkyBox(x - 12, y - (s < 0 ? 12 : 34), 24, 46, 8, 1), { fill: 0xffffff, line: 4, shade: 0xc9d3f7, lit: 0.86 });
      }
      g.poly(flat(smooth([[-112, s * 52], [-60, s * 86], [0, s * 96], [60, s * 86], [112, s * 52], [92, s * 104], [0, s * 122], [-92, s * 104]], true, 5))).fill(0xff6f8f);
    }
  }

  private drawBall(g: Graphics, color: number): void {
    inkShape(g, ellipse(0, 0, 50, 48, 30), { fill: color, line: 8, shade: true, lit: 0.86 });
    inkShape(g, ellipse(0, 2, 31, 30, 26), { fill: 0x2b2147, line: 5 });
    g.circle(0, 2, 20).fill(0xfff27a).circle(-6, -5, 7).fill(0xffffff);
    for (const s of [-1, 1]) inkShape(g, ellipse(s * 44, -34, 13, 13, 16), { fill: 0xffd21f, line: 6 });
  }

  private buildHud(): void {
    // The patient survives every new layout, wherever they are just now.
    this.patient.view.removeFromParent();
    this.faceSlot.mask = null;
    this.faceSlot.removeFromParent();
    for (const c of this.hud.removeChildren()) c.destroy({ children: true });
    const { layout } = this;
    this.driving = new Container();
    this.partyBox = new Container();
    this.nameTag = new Container();
    this.nameKey = '';
    const { counter, help, caption, map, face } = layout;
    const corner = new Graphics();
    const size = counter.h / 88;
    const [kx, ky] = centre(counter);
    inkShape(corner, wonkyBox(counter.x, counter.y, counter.w, counter.h, 20 * size, 3), { fill: 0x3a7bff, line: 6, shade: true, lit: 0.95 });
    // A caught polyp with the number on its belly
    inkShape(corner, ellipse(kx, ky + 3 * size, 37 * size, 34 * size, 24), { fill: 0xff5f8a, line: 6, shade: true, lit: 0.84 });
    for (const s of [-1, 1]) corner.circle(kx + s * 15 * size, ky - 24 * size, 12 * size).fill(0xffffff).stroke({ color: INK, width: 5 }).circle(kx + s * 14 * size, ky - 22 * size, 5 * size).fill(INK);
    this.count = label('0', 50 * size, 'Bangers');
    this.count.scale.set(0.84);
    this.count.position.set(kx, ky + 12 * size);
    const q = helpButton(help);

    this.captionBox = new Container();
    this.captionBox.position.set(...centre(caption));
    this.captionBox.rotation = -0.02;
    const type = Math.min(layout.compact ? 48 : 31, (27 * caption.w) / 286);
    this.captionText = label('', type);
    Object.assign(this.captionText.style, { wordWrap: true, wordWrapWidth: caption.w - 30, lineHeight: type * 1.2 });
    const paper = new Graphics();
    inkShape(paper, wonkyBox(-caption.w / 2, -caption.h / 2, caption.w, caption.h, 16, 4), { fill: 0xfff3b0, line: 7 });
    const i = (this.speaker = new Graphics());
    i.circle(0, 0, 22).fill(0x19d3b0).stroke({ color: INK, width: 5 });
    i.poly([-12, -5, -6, -5, 2, -12, 2, 12, -6, 5, -12, 5]).fill(INK);
    i.position.set(caption.w / 2 - 14, -caption.h / 2 + 6);
    i.visible = this.readableNote;
    this.captionBox.addChild(paper, this.captionText, i);

    // The patient watches from a porthole.
    const frame = new Graphics();
    const [fx, fy] = centre(face);
    const r = face.w / 2 - 8;
    inkShape(frame, ellipse(fx, fy, r, r, 44), { fill: 0x9fd8ff, line: 10 });
    const mask = new Graphics().circle(fx, fy, r - 6).fill(0xffffff);
    const rim = new Graphics().circle(fx, fy, r - 2).stroke({ color: 0xffd21f, width: 13 }).circle(fx, fy, r - 10).stroke({ color: INK, width: 5 });
    this.faceSlot.position.set(fx, fy);
    this.faceSlot.scale.set((r / 400) * 0.98);
    this.faceSlot.mask = mask;
    this.driving.addChild(frame, mask, this.faceSlot, rim);
    this.patient.view.position.set(0, -450);
    this.patient.view.scale.set(1);
    this.faceSlot.addChild(this.patient.view);

    const board = new Graphics();
    inkShape(board, wonkyBox(map.x, map.y, map.w, map.h, 24, 4), { fill: 0xe6ecff, line: 8, shade: 0xb9c5f5, lit: 0.96 });
    const k = Math.min((map.w - 30) / 200, (map.h - 34) / 262);
    this.mapBox = { x: map.x + map.w / 2 - 100 * k, y: map.y + 15, w: k, h: k };
    const put = ([x, y]: Pt): Pt => [this.mapBox.x + x * k, this.mapBox.y + y * k];
    const path = WAY.map(put);
    const thread = (width: number, color: number, points: readonly Pt[]): void => {
      board.moveTo(...points[0]!);
      for (const p of points.slice(1)) board.lineTo(...p);
      board.stroke({ color, width: width * k, cap: 'round', join: 'round' });
    };
    thread(21, INK, path);
    for (const [from, to, color] of [[0, 0.37, 0xff8c9e], [0.36, 0.67, 0xffab6b], [0.66, 0.83, 0xc9d84a], [0.82, 1, 0xe06bb0]] as const) thread(14, color, path.slice(Math.floor(from * path.length), Math.ceil(to * path.length)));
    for (const x of [-9, 0, 9]) board.rect(...put([100 + x - 4, -2]), 8 * k, 11 * k).fill(0xffffff).stroke({ color: INK, width: 3 });
    this.mapDots = new Graphics();
    this.driving.addChild(board, this.mapDots);

    this.buttons = {};
    const big = (key: 'gas' | 'brake' | 'snare', rect: Rect, color: number, text: string, icon: (g: Graphics) => void): void => {
      const b = button(rect, color);
      const g = new Graphics();
      icon(g);
      const s = Math.min(rect.w / 140, rect.h / 170);
      const words = label(text, 40, 'Bangers');
      if (key === 'snare') { g.position.set(-rect.w * 0.24, -4); g.scale.set(s * 0.95); words.position.set(rect.w * 0.14, -4); words.scale.set(Math.min(1.7, (rect.w * 0.54) / words.width)); }
      else { g.position.set(0, -26 * s); g.scale.set(s * 0.9); words.position.set(0, 44 * s); words.scale.set(Math.min(s, (rect.w - 24) / words.width)); }
      b.addChild(g, words);
      this.buttons[key] = b;
      this.driving.addChild(b);
    };
    big('snare', layout.snare, 0xffd21f, 'Schnipp!', (g) => {
      g.ellipse(0, -22, 36, 30).stroke({ color: INK, width: 17 }).ellipse(0, -22, 36, 30).stroke({ color: 0xffffff, width: 7 });
      inkStroke(g, [[0, 8], [10, 34], [2, 62]], 15, INK, 0.8);
    });
    big('brake', layout.brake, 0xff9ac4, 'Bremse', (g) => { inkShape(g, wonkyBox(-26, -26, 52, 52, 9, 2), { fill: 0xffffff, line: 6 }); });
    big('gas', layout.gas, 0x19d3b0, 'Gas', (g) => { inkShape(g, [[-24, -32], [34, 0], [-24, 32]], { fill: 0xffffff, line: 6 }); });
    this.buttons.next = button(layout.next, 0x19d3b0);
    this.buttons.next.addChild(Object.assign(label('Der Nächste, bitte!', 56, 'Bangers'), { y: -3 }));
    this.buttons.quit = button(layout.quit, 0xffd21f);
    this.quitText = label(this.quitting ? 'Wirklich?' : 'Feierabend', 40, 'Bangers');
    this.buttons.quit.addChild(Object.assign(this.quitText, { y: -3 }));
    this.hud.addChild(this.driving, this.partyBox, this.captionBox, corner, this.count, q, this.nameTag, this.buttons.next, this.buttons.quit);
  }

  private showResults(state: ReadonlyRaceState): void {
    for (const c of this.partyBox.removeChildren()) if (c !== this.patient.view) c.destroy({ children: true });
    state.results.forEach((result, i) => {
      const rect = this.layout.results[i]!;
      const card = new Container();
      card.position.set(...centre(rect));
      card.rotation = i ? 0.04 : -0.04;
      const g = new Graphics();
      inkShape(g, wonkyBox(-rect.w / 2, -rect.h / 2, rect.w, rect.h, 18, 4), { fill: 0xffffff, line: 8 });
      const best = state.results.length === 2 && result.seconds === Math.min(...state.results.map((r) => r.seconds));
      const name = label(state.players[i] ?? 'Deine Fahrt', 44, 'Bangers', state.players.length ? PLAYER_COLORS[i]! : INK);
      name.scale.set(Math.min(1, (rect.w - 40) / name.width));
      name.y = -134;
      for (let k = 0; k < 3; k++) inkShape(g, starPoly((k - 1) * 74, -66, 5, 35, 16, (k - 1) * 0.15), { fill: k < result.stars ? 0xffd21f : 0xb9c5f5, line: 6, shade: true, lit: 0.8 });
      const lines = label(`${result.caught} ${result.caught === 1 ? 'Polyp' : 'Polypen'} geschnappt\n${result.crashes} Mal gerumst`, 25);
      lines.y = 74;
      card.addChild(g, name, Object.assign(label(clock(result.seconds), 74, 'Bangers'), { y: -4 }), lines);
      if (best) card.addChild(Object.assign(label('Schneller!', 30, 'Bangers', 0xe8174f), { y: 134 }));
      this.partyBox.addChild(card);
    });
  }

  private updateName(state: ReadonlyRaceState): void {
    const name = state.players[state.player] ?? '';
    this.nameTag.visible = name !== '' && state.phase !== 'call' && state.phase !== 'party';
    const key = `${state.player}|${name}`;
    if (key === this.nameKey || !name) return;
    this.nameKey = key;
    for (const c of this.nameTag.removeChildren()) c.destroy({ children: true });
    const { name: rect } = this.layout;
    const g = new Graphics();
    inkShape(g, wonkyBox(-rect.w / 2, -rect.h / 2, rect.w, rect.h, 14, 3), { fill: PLAYER_COLORS[state.player]!, line: 7 });
    const text = label(name, 40, 'Bangers', 0xffffff);
    text.scale.set(Math.min(1, (rect.w - 44) / text.width));
    text.y = -3;
    this.nameTag.position.set(...centre(rect));
    this.nameTag.addChild(g, text);
  }

  update(state: ReadonlyRaceState, dt: number): void {
    this.time += dt;
    const { time } = this;
    const { run, track } = state;
    const party = state.phase === 'party';
    if (this.track !== track) {
      this.track = track;
      for (const art of this.arts.values()) art.view.destroy({ children: true });
      this.arts.clear();
    }
    const { lead } = this;
    // Lagging behind a light that follows the finger at once would make it swing back.
    const ease = state.level === 'simple' ? 1 : 1 - Math.exp(-dt * 9);
    this.eye.x += (run.x * lead - this.eye.x) * ease;
    this.eye.y += (run.y * lead - this.eye.y) * ease;
    // Before the start the eye comes closer to the rim.
    const wait = state.phase === 'ready' ? Math.max(0, 1 - (state.time - state.since) / 2.6) : state.phase === 'call' || state.phase === 'title' ? 1 : 0;
    const driving = state.phase === 'drive' && !this.still;
    if (driving) this.z += run.speed * dt;
    const behind = run.z - this.z;
    this.z = Math.abs(behind) > 2 || !driving ? run.z : this.z + behind * (1 - Math.exp(-dt * 6));
    const eyeZ = this.z - BEHIND - 58 * wait * wait;
    this.shake *= Math.exp(-dt * 5);
    const rock = this.calm ? 0 : this.shake;
    this.world.position.set(Math.sin(time * 71) * 16 * rock, MIDDLE + Math.cos(time * 83) * 13 * rock);
    this.world.pivot.set(0, MIDDLE);
    const { bendX } = pieceAt(track, run.z + 20);
    this.world.rotation += ((this.calm ? 0 : -bendX * 0.07) - this.world.rotation) * (1 - Math.exp(-dt * 3));
    this.world.visible = !party;
    this.tunnel.update(state, eyeZ, this.eye.x, this.eye.y);
    this.drawThings(state, dt);
    this.drawBallAt(state, dt);
    this.drawLens(state);

    if (time > this.mood.until) this.mood = { is: party ? 'happy' : 'calm', until: Infinity };
    // Big and dancing at the party, small in the porthole before.
    const { model: calm } = this;
    const slot = party ? this.partyBox : this.faceSlot;
    if (this.patient.view.parent !== slot) {
      slot.addChildAt(this.patient.view, 0);
      this.patient.view.position.set(0, party ? 190 : -450);
      this.patient.view.scale.set(party ? 0.78 : 1);
    }
    this.patient.update({ ...calm, phase: party ? 'party' : 'style', mood: this.mood.is }, time, dt, party ? PARADE[Math.floor((state.time - state.since) / 1.6) % 4]! : 'front');

    this.faceSlot.pivot.x = this.mood.is === 'pain' && !this.calm ? Math.sin(time * 40) * 14 : 0;
    this.driving.visible = !party;
    this.partyBox.visible = party;
    const ready = party && state.time > state.since + 1.2;
    this.buttons.next!.visible = this.buttons.quit!.visible = ready;
    if (!party) { this.quitting = false; this.quitText.text = 'Feierabend'; }
    this.buttons.next!.scale.set(1 + Math.sin(time * 5) * 0.035);
    this.buttons.gas!.scale.set(state.gas ? 0.92 : 1);
    this.buttons.brake!.scale.set(state.brake ? 0.92 : 1);
    const loaded = Math.min(1, (run.time - run.snareAt) / Math.max(0.1, run.snareReadyAt - run.snareAt));
    this.buttons.snare!.alpha = 0.55 + 0.45 * loaded;
    this.buttons.snare!.scale.set(loaded < 1 ? 0.92 + loaded * 0.08 : 1);
    this.count.text = String(run.caught.length);
    this.drawMap(state);
    this.updateName(state);
    this.partyView.update(party, state.time - state.since, state.round, time, this.layout.width);
    this.caption(time < this.note.until ? this.note.text : party ? VERDICTS[state.results.at(-1)?.stars ?? 3]! : `${SECTION_NAMES[pieceAt(track, run.z).section]} · ${clock(run.time)}`);
    this.call.update(state.phase === 'call', dt, this.layout.width);
    this.shoutAge += dt;
    this.shout.visible = this.shoutAge < 0.9;
    this.shout.scale.set(Math.min(1, this.shoutAge * 7) * (1.2 - this.shoutAge * 0.25));
    this.shout.alpha = Math.min(1, (0.9 - this.shoutAge) * 5);
    this.fx.update(dt);
    for (const f of [...this.flying]) {
      f.age += dt * 1.8;
      const [tx, ty] = centre(this.layout.counter);
      const t = Math.min(1, f.age);
      f.art.view.position.set(f.from[0] + (tx - f.from[0]) * t, f.from[1] + (ty - f.from[1]) * t - Math.sin(t * Math.PI) * 160);
      f.art.view.scale.set(f.size * (1 - t * 0.8));
      f.art.view.rotation = t * 9;
      if (t >= 1) { f.art.view.destroy({ children: true }); this.flying.splice(this.flying.indexOf(f), 1); }
    }
  }

  private drawThings(state: ReadonlyRaceState, dt: number): void {
    const { track, run } = state;
    const place = (thing: Container, z: number, x: number, y: number, size: number): boolean => {
      const p = this.tunnel.project(z, x, y);
      thing.visible = p !== null && !this.tunnel.hidden(p);
      if (!p) return false;
      thing.position.set(p.x, p.y);
      thing.scale.set((p.scale * size) / 100);
      // Out of the dark
      thing.alpha = Math.min(1, (184 - p.depth) / 50);
      return true;
    };
    // The nearest is drawn last. A few that just passed stay until they leave the picture.
    for (let i = Math.min(track.obstacles.length - 1, run.passed + 14); i >= Math.max(0, run.passed - 3); i--) {
      const o = track.obstacles[i]!;
      if (run.caught.includes(i)) continue;
      let art = this.arts.get(i);
      if (!art) {
        art = new ObstacleArt(o.kind, o.variant, Math.atan2(o.y, o.x));
        this.arts.set(i, art);
      }
      if (!place(art.view, o.z, o.x, o.y, o.size)) continue;
      const free = art.view.visible ? 1 : 0;
      art.seen = art.seen < 0 ? free : Math.max(0, Math.min(1, art.seen + (free ? dt : -dt) * 6));
      art.view.visible = art.seen > 0;
      art.view.alpha *= art.seen;
      if (art.view.parent !== this.things) this.things.addChild(art.view);
      art.view.zIndex = -o.z;
      art.view.rotation = o.kind === 'polyp' ? Math.sin(this.time * 4 + i) * 0.09 : 0;
    }
    this.things.sortableChildren = true;
    for (const [i, art] of this.arts) if (i < run.passed - 3) { art.view.destroy({ children: true }); this.arts.delete(i); }
    place(this.gate, -3, 0, 0, 1);
    this.gate.alpha = 1;
    place(this.teeth, track.length + 1, 0, 0, 1);
    const ghost = ghostAt(state);
    this.ghost.visible = false;
    if (ghost) {
      place(this.ghost, ghost.z, ghost.x, ghost.y, 0.24);
      this.ghost.alpha = Math.min(this.ghost.alpha, 0.5);
    }
  }

  private drawBallAt(state: ReadonlyRaceState, dt: number): void {
    const { run } = state;
    const p = this.tunnel.project(this.z, run.x, run.y);
    const { time } = this;
    this.ball.visible = this.hose.visible = p !== null && state.phase !== 'call';
    this.lasso.clear();
    if (!p) return;
    this.ball.position.set(p.x, p.y);
    this.ball.scale.set(Math.max(0.35, (p.scale * 0.135) / 50));
    const swing = Math.max(-1.6, Math.min(1.6, run.vx));
    const slipping = run.time < run.slipUntil;
    this.ball.rotation += ((slipping ? Math.sin(time * 16) * 0.7 : swing * 0.22) - this.ball.rotation) * (1 - Math.exp(-dt * 12));
    // Three gentle blinks in a row, never a flicker.
    const blinking = run.time < run.blinkUntil;
    this.ball.alpha = blinking ? 0.62 + 0.38 * Math.cos((run.blinkUntil - run.time) * Math.PI * 2 * 1.9) : 1;
    const h = this.hose.clear();
    const [x0, y0] = [p.x, p.y + 30 * this.ball.scale.y];
    const bend: Pt[] = [[x0, y0], [x0 * 0.9 - swing * 24, y0 + (1040 - y0) * 0.45], [x0 * 0.5, 1060]];
    inkStroke(h, bend, 66 * this.ball.scale.x, INK, 0.55);
    inkStroke(h, bend, 46 * this.ball.scale.x, 0x4b3b7a, 0.55);
    // The snare shoots forward and comes back.
    const t = (run.time - run.snareAt) / 0.42;
    if (t >= 0 && t < 1) {
      const reach = Math.sin(t * Math.PI);
      const far = this.tunnel.project(this.z + 24 * reach + 0.5, run.x, run.y) ?? p;
      const g = this.lasso;
      inkStroke(g, [[p.x, p.y], [(p.x + far.x) / 2 + 14, (p.y + far.y) / 2], [far.x, far.y]], 15, INK, 0.8);
      const r = Math.max(18, far.scale * 0.3) * (0.5 + reach * 0.5);
      g.ellipse(far.x, far.y, r, r * 0.86).stroke({ color: INK, width: 17 }).ellipse(far.x, far.y, r, r * 0.86).stroke({ color: 0xffffff, width: 8 });
    }
    if (state.phase === 'drive' && !this.calm && (state.gas || run.time < run.boostUntil) && Math.random() < dt * 40) {
      const a = Math.random() * Math.PI * 2;
      this.fx.spawn('puff', Math.cos(a) * 330, MIDDLE + Math.sin(a) * 330, { angle: a, spread: 0.1, speed: 900, gravity: 0, life: 0.35, scale: 0.7 });
    }
  }

  /** What sticks to the lens slides down slowly; the middle stays clear enough to drive. */
  private drawLens(state: ReadonlyRaceState): void {
    const g = this.lens.clear();
    const { run } = state;
    const left = run.smearUntil - run.time;
    if (left <= 0 || state.phase !== 'drive') return;
    const alpha = Math.min(1, left * 2.4);
    this.lens.alpha = alpha;
    const slide = (2.6 - left) * 34;
    for (const [x, y, r] of [[-190, 250, 96], [150, 190, 78], [230, 520, 104], [-250, 600, 84], [-20, 760, 70]] as const) {
      inkShape(g, smooth([[-1, 0.1], [-0.5, -0.8], [0.2, -0.62], [0.8, -0.72], [1, 0.1], [0.62, 0.6], [0.3, 0.5], [0.12, 1.4], [-0.16, 0.6], [-0.7, 0.75]], true, 6).map(([a, b]): Pt => [x + a * r, y + slide + b * r]), { fill: 0x8a5a2b, line: 8, shade: true, lit: 0.86 });
    }
  }

  private drawMap(state: ReadonlyRaceState): void {
    const g = this.mapDots.clear();
    const { x, y, w: k } = this.mapBox;
    const dot = (share: number, color: number, r: number): void => {
      const p = onMap(share);
      g.circle(x + p[0] * k, y + p[1] * k, (r + 3.5) * k).fill(INK).circle(x + p[0] * k, y + p[1] * k, r * k).fill(color);
    };
    const ghost = ghostAt(state);
    if (ghost) dot(ghost.z / state.track.length, 0xffffff, 8);
    dot(progress(state), 0xfff27a, 10 + Math.sin(this.time * 7) * 1.4);
  }
}
