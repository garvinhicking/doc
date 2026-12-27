import { Container, Graphics } from 'pixi.js';
import type { ReadonlyGameState } from '../core/game';
import { earringPoint } from '../core/mess';
import { NECK, toFace } from '../core/geometry';
import { GUISES } from '../core/guises';
import { LEAN_LINE, type Look, colorDistance, eyeBoxes, isAnimal, isChild, leanX } from '../core/look';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';
import { MouthView, visibleOpen } from './mouth';
import { drawAnimalNose, drawCostume, drawMuzzle, keepsHair } from './guises';
import { GreetingView } from './greetings';
import { ObstacleView } from './obstacles';
import { drawEarring, drawNecklace } from './trinkets';

const mirror = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]): Pt => [-x, y]).reverse();
/** Builds a closed symmetric outline from its right half, listed top to bottom. */
const symmetric = (right: readonly Pt[], steps = 7): Pt[] => smooth([...right, ...mirror(right)], true, steps);

/** Half widths of the skull at SKULL_ROWS for each silhouette, and how wide the hair sits on it. */
const SKULL_ROWS = [104, 150, 262, 390, 500] as const;
const SKULLS: Record<Look['shape']['silhouette'], { rows: readonly number[]; hair: number }> = {
  egg: { rows: [80, 200, 270, 276, 264], hair: 1.03 },
  block: { rows: [206, 262, 272, 270, 268], hair: 1.06 },
  bean: { rows: [78, 190, 246, 262, 270], hair: 0.98 },
  pear: { rows: [44, 128, 192, 240, 288], hair: 0.8 },
  cone: { rows: [16, 82, 172, 238, 276], hair: 0.74 },
};
const HAIRLINE = 215;

const SHIRTS = [0xff3d8b, 0x2f6bff, 0xffd21f, 0x18b89a, 0xff7a1a, 0x8a4dff];

export class PatientView {
  readonly view = new Container();
  /** The worn bib lies above the body and below the chin. */
  readonly bibSlot = new Container();
  private readonly head = new Container();
  private readonly skull = new Graphics();
  private readonly eyes = new Graphics();
  private readonly drips = new Graphics();
  /** Drawn above the hair, as in every good cartoon. */
  private readonly brows = new Graphics();
  private readonly cheeks = new Graphics();
  private readonly mouth: MouthView;
  private readonly arms = [new Container(), new Container()];
  private readonly beard = new Graphics();
  private readonly upper = new Container();
  private readonly hair: Graphics[];
  private readonly nose = new Graphics();
  private readonly detail = new Graphics();
  private readonly necklace = new Graphics();
  private readonly lather = new Graphics();
  readonly obstacle: ObstacleView;
  readonly greeting: GreetingView;
  private wave = 0;
  /** Wet strands over the forehead, and the ball of fluff after blow-drying. */
  private readonly strands = new Graphics();
  private readonly fuzz = new Graphics();
  private readonly cape = new Graphics();
  /** Speed of dancing, waving and leaving. */
  private readonly pace: number;
  /** Seconds it takes to leave the stage. */
  readonly exit: number;
  private doze = 0;
  private roar = 0;
  private hairKey = '';
  private readonly hairWidth: number;
  private latherKey = '';
  private ringed = true;
  private skullKey = '';
  private rage = 0;
  private fright = 0;
  private readonly browInk: number;
  private gaze = { x: 0, y: 0 };

  constructor(private readonly look: Look) {
    this.pace = look.guise ? GUISES[look.guise].tempo : 1;
    this.exit = look.guise === 'sloth' ? 2.4 : 0.9;
    this.mouth = new MouthView(look.makeup?.lipstick ?? (isAnimal(look) ? mix(look.skin, 0x4a1838, 0.55) : mix(look.skin, 0xe0455f, 0.5)), look.teeth, look.shape.mouthTilt);
    this.mouth.panting = look.guise === 'dog';
    this.greeting = new GreetingView(look);
    this.obstacle = new ObstacleView(look.beardColor, look.skin);
    // Brows do the acting, so they must never drown in the hair.
    const brow = shadeOf(look.browColor, 0.4);
    this.browInk = colorDistance(brow, look.hairColor) > 110 ? brow : colorDistance(look.hairColor, INK) < 110 ? mix(look.hairColor, 0xffffff, 0.6) : mix(look.hairColor, INK, 0.75);
    const shirt = isAnimal(look) ? shadeOf(look.skin, 0.12) : SHIRTS[(look.eyeColor + look.hairColor) % SHIRTS.length]!;
    const body = new Graphics();
    this.drawBody(body, shirt);
    this.arms.forEach((arm, i) => this.buildArm(arm, i ? 1 : -1, shirt));
    const hairBack = new Graphics();
    const hairFront = new Graphics();
    this.hair = [hairBack, hairFront];
    if (keepsHair(look)) this.drawHair(hairBack, hairFront);
    const under = new Graphics();
    drawCostume({ cape: this.cape, back: hairBack, under, front: hairFront }, look);
    this.drawNose(this.nose, look.piercing === 'nose');
    // Hair, eyes and nose lean together with the skull; mouth and teeth stay put.
    const lean = (c: Container): void => {
      c.pivot.y = LEAN_LINE;
      c.position.y = LEAN_LINE;
      c.skew.x = -Math.atan(look.shape.lean);
    };
    const behind = new Container();
    behind.addChild(this.cape, this.fuzz, hairBack);
    this.drawKidDetail(this.detail);
    this.upper.addChild(under, this.nose, this.eyes, hairFront, this.strands, this.detail, this.brows, this.greeting.view);
    lean(behind);
    lean(this.upper);
    this.hairWidth = look.shape.topWidth * SKULLS[look.shape.silhouette].hair;
    this.head.addChild(behind, this.skull, this.cheeks, this.lather, this.mouth.view, this.beard, this.obstacle.view, this.upper, this.drips);
    this.head.pivot.set(NECK.x, NECK.y);
    // Children are narrower below the head, too.
    if (isChild(look.kind)) body.scale.x = 0.76;
    drawNecklace(this.necklace, look.necklace);
    this.view.addChild(body, this.bibSlot, this.necklace, this.head, ...this.arms);
  }

  /** Leaves the stage waving; `t` runs from 0 to 1. */
  leave(t: number, width: number): void {
    this.view.position.set(-t * t * (width / 2 + 700), -Math.abs(Math.sin(t * 14)) * 50);
    this.view.rotation = -t * 0.12;
    if (this.look.guise === 'hero') {
      // Up, up and away.
      this.view.position.set(-t * t * width * 0.4, -t * t * 1500);
      this.view.rotation = -t * 0.5;
      this.cape.skew.x = Math.sin(t * 38) * 0.16;
      this.cape.scale.y = 1 + t * 0.5;
    } else if (this.look.guise === 'sloth') {
      this.view.position.set(-t * t * (width / 2 + 700), Math.sin(t * 12) * 12);
    } else if (this.look.guise === 'rabbit') this.view.position.y = -Math.abs(Math.sin(t * 11)) * 190;
    this.arms.forEach((arm, i) => { arm.rotation = (i ? 1 : -1) * 0.1 + Math.sin(t * 30 * this.pace) * 0.2; });
  }

  update(state: ReadonlyGameState, time: number, dt: number): void {
    const p = state.patient;
    const { look } = this;
    const party = state.phase === 'party';
    const partyTime = party ? state.time - state.partyAt : 0;
    const beat = time * this.pace;
    const hop = party ? -Math.abs(Math.sin(beat * 6)) * 26 : 0;
    this.head.position.set(NECK.x + p.head.x, NECK.y + p.head.y + hop);
    const quirk = state.time < p.quirkUntil;
    if (quirk && look.guise === 'cat') this.head.x += Math.sin(time * 95) * 3;
    if (quirk && look.guise === 'lion') this.head.y += Math.sin(time * 60) * 5;
    const sniff = look.guise === 'rabbit' ? 0.5 + 0.5 * Math.sin(time * 1.3) : quirk && look.guise === 'meerkat' ? 1 : 0;
    this.nose.y = 380 + Math.sin(time * 28) * 6 * sniff;
    this.head.rotation = p.head.angle + (party ? Math.sin(beat * 6) * 0.07 : 0);
    // Nodding off: the head sinks to the shoulder.
    this.doze += ((p.asleep ? 1 : 0) - this.doze) * (1 - Math.exp(-dt * (p.asleep ? 1.6 : 7)));
    this.head.rotation += this.doze * 0.16;
    this.head.y += this.doze * (26 + Math.sin(time * 1.9) * 9);
    this.roar += ((quirk && look.guise === 'lion' ? 1 : 0) - this.roar) * (1 - Math.exp(-dt * 13));

    const open = visibleOpen(state, time);
    const ease = (v: number, on: boolean): number => (Math.abs(v - (on ? 1 : 0)) < 0.02 ? (on ? 1 : 0) : v + ((on ? 1 : 0) - v) * 0.15);
    this.rage = ease(this.rage, p.mood === 'angry');
    this.fright = ease(this.fright, state.time < p.shockUntil || (p.mood === 'scared' && state.time < p.moodUntil));
    this.greeting.update(state.greetings, time, dt);
    const { mess } = p;
    this.updateMess(mess, time);
    for (const h of this.hair) {
      const costume = !keepsHair(look);
      const tall = costume ? 1 : this.look.hair === 'beehive' || this.look.hair === 'quiff' ? 0.78 : Math.min(1, this.look.shape.topHeight);
      // Wet hair hangs flat, blow-dried hair explodes.
      h.scale.x = this.hairWidth * (1 - (costume ? 0 : mess.wet * 0.07) + mess.fluff * 0.08 + this.roar * 0.14);
      h.tint = mix(mix(0xffffff, 0xff7a7a, isAnimal(look) ? this.rage * 0.6 : 0), 0x8f97cf, mess.wet * (costume ? 0.6 : 1));
      // Ears, hats and eye patches do not go limp like hair.
      const lift = tall * (1 + this.roar * 0.12 - (costume ? 0 : mess.wet * 0.34) + mess.fluff * (this.look.hair === 'bald' ? 0.9 : 0.06) + this.fright * (0.2 + Math.sin(time * 50) * 0.015));
      const pressed = this.greeting.hatted ? 0.66 : 1;
      h.scale.y = lift * pressed;
      h.position.y = HAIRLINE * (1 - lift * pressed);
    }
    const key = `${open.toFixed(3)}|${this.rage.toFixed(2)}|${mess.earrings}|${mess.beard.toFixed(2)}`;
    if (key !== this.skullKey) {
      this.skullKey = key;
      this.drawSkull(open, mess.earrings);
      this.drawBeard(open, mess.beard);
    }
    this.drawLather(mess.foam, open);
    this.obstacle.update(state.obstacle, time, dt);
    // Whatever is pulled comes towards the player, in front of nose and hair.
    const top = this.obstacle.loose ? this.head.children.length - 1 : this.head.getChildIndex(this.upper) - (this.head.getChildIndex(this.obstacle.view) < this.head.getChildIndex(this.upper) ? 1 : 0);
    if (this.head.getChildIndex(this.obstacle.view) !== top) this.head.setChildIndex(this.obstacle.view, top);
    this.mouth.update(state, time);
    this.drawEyes(state, time);
    this.drawCheeks(p.mood);
    this.drawDrips(state, time);

    this.arms.forEach((arm, i) => {
      const side = i ? 1 : -1;
      const rise = party ? 1 - (1 - Math.min(1, partyTime * 2.2 * this.pace)) ** 3 : 0;
      arm.visible = party;
      arm.position.set(side * (395 + Math.sin(beat * 6 + i) * 14), 1500 - rise * 640 + Math.abs(Math.sin(beat * 6 + i * 0.8)) * -34);
      arm.rotation = side * (0.1 + Math.sin(beat * 12 + i) * 0.1);
      if (i === 0 || party) return;
      // Raised for a high five, then pulled back.
      const hello = state.phase === 'lights' && state.greetings.some((g) => g.id === 'highfive' && !g.done);
      this.wave += ((hello ? 1 : 0) - this.wave) * (1 - Math.exp(-dt * (hello ? 7 : 12)));
      arm.visible = this.wave > 0.02;
      arm.position.set(405, 1500 - this.wave * 640 + Math.sin(beat * 5) * 8);
      arm.rotation = 0.06 + Math.sin(beat * 7) * 0.07;
    });
  }

  private updateMess(mess: ReadonlyGameState['patient']['mess'], time: number): void {
    const { look } = this;
    const { kidDetail } = look;
    if (kidDetail === 'butterfly' || kidDetail === 'star') this.detail.alpha = mess.makeup;
    if (look.makeup) this.mouth.tintLips(mix(mix(look.skin, 0xe0455f, 0.5), look.makeup.lipstick, mess.makeup));
    this.necklace.visible = mess.necklace;
    const ringed = look.piercing === 'nose' && mess.piercing;
    if (ringed !== this.ringed) {
      this.ringed = ringed;
      this.drawNose(this.nose.clear(), ringed);
    }
    this.drawHairState(mess.wet, mess.fluff);
    this.beard.visible = mess.beard > 0;
    this.beard.position.x = mess.beard < 1 && mess.beard > 0 ? Math.sin(time * 90) * 2 : 0;
  }

  private drawHairState(wet: number, fluff: number): void {
    const { hair, hairColor, guise } = this.look;
    const key = `${wet.toFixed(2)}|${fluff.toFixed(2)}`;
    const costume = !keepsHair(this.look) && guise !== 'vampire';
    if (key === this.hairKey || (hair === 'bald' && !costume)) return;
    this.hairKey = key;
    const g = this.strands.clear();
    const dark = mix(hairColor, 0x1b2a6b, 0.42);
    const length = Math.max(0, wet - 0.12) * 1.14;
    if (length > 0 && isAnimal(this.look)) {
      // Soaked fur clings to the cheeks in pointed tufts.
      const fur = shadeOf(this.look.skin, 0.3);
      for (const s of [-1, 1]) for (const [x, y, len] of [[266, 330, 74], [262, 410, 92], [236, 500, 70], [178, 160, 60], [96, 128, 54]] as const) {
        inkShape(g, [[s * (x - 17), y], [s * (x + 15), y - 6], [s * (x + (y < 200 ? 0 : 14)), y + len * length]], { fill: fur, line: 6 });
      }
    } else if (length > 0 && !costume) [[-236, 190], [-178, 120], [-112, 165], [-34, 96], [46, 150], [118, 104], [184, 170], [240, 200]].forEach(([x, len], i) => {
      const end = 188 + len! * length;
      const lean = (i % 2 ? 14 : -10) * length;
      inkShape(g, smooth([[x! - 21, 168], [x! + 21, 168], [x! + 15 + lean * 0.5, 180 + len! * length * 0.6], [x! + lean, end], [x! - 13 + lean * 0.4, 180 + len! * length * 0.55]], true, 5), { fill: dark, line: 6 });
    });
    const f = this.fuzz.clear();
    if (fluff < 0.05) return;
    // Wider than high, so it never leaves the screen.
    const pts: Pt[] = [];
    for (let i = 0; i <= 26; i++) {
      const a = Math.PI * (0.94 + (i / 26) * 1.12);
      const r = (i % 2 ? 1.16 : 0.9) + ((i * 7) % 5) * 0.028;
      pts.push([Math.cos(a) * 408 * r * (0.55 + fluff * 0.45), 262 + Math.sin(a) * 236 * r * (0.6 + fluff * 0.4)]);
    }
    inkShape(f, pts, { fill: shadeOf(hairColor, 0.12), line: 9, shade: true, lit: 0.92 });
    for (const [x, y] of [[-338, 210], [-268, 92], [270, 92], [340, 214]] as const) inkStroke(f, [[x * 0.92, y + 26], [x, y], [x * 0.98, y - 24]], 8, shadeOf(hairColor, 0.55), 0.2);
  }

  /** A foamy Santa beard that grows with the toothpaste. */
  private drawLather(foam: number, open: number): void {
    const key = `${foam.toFixed(2)}|${open.toFixed(2)}`;
    if (key === this.latherKey) return;
    this.latherKey = key;
    const g = this.lather.clear();
    if (foam < 0.03) return;
    const blob = (x: number, y: number, r: number): void => inkShape(g, ellipse(x, y, r, r * 0.92, 18), { fill: 0xffffff, line: 5, shade: 0xc9e4ff, lit: 0.82 });
    // Three overlapping rows, the outermost first.
    for (const [row, count] of [[0, 13], [1, 12], [2, 9]] as const) for (let i = 0; i < count; i++) {
      const t = (i / (count - 1)) * 2 - 1;
      const grow = Math.min(1, Math.max(0, foam * 1.7 - (1 - Math.abs(t)) * 0.5 - (2 - row) * 0.12));
      const width = 282 - row * 34;
      if (grow > 0.05) blob(t * width, 505 + row * 8 + (1 - t * t) * (292 - row * 48 + open * 80) + (i % 2) * 12, (46 - row * 5 + (i % 3) * 8) * grow);
    }
    for (let i = 0; i < 7; i++) blob((i - 3) * 38, 486 - (i % 2) * 8, (20 + (i % 3) * 4) * foam);
    if (foam > 0.6) blob(6, 420, 26 * foam);
  }

  private drawBody(g: Graphics, shirt: number): void {
    const { skin, guise } = this.look;
    if (guise === 'hero' || guise === 'vampire') inkShape(g, symmetric([[90, 780], [330, 812], [520, 900], [590, 1060]]), { fill: guise === 'hero' ? 0xe0243c : 0x2a1c44, line: 9, shade: true, lit: 0.9 });
    inkShape(g, symmetric([[60, 830], [250, 842], [400, 900], [440, 1040]]), { fill: shirt, line: 8, shade: true, lit: 0.95 });
    inkShape(g, symmetric([[88, 700], [92, 820], [120, 890]]), { fill: shadeOf(skin, 0.28), line: 7 });
  }

  private buildArm(arm: Container, side: number, shirt: number): void {
    const g = new Graphics();
    const { skin } = this.look;
    inkShape(g, smooth([[-52, -190], [52, -190], [66, 60], [80, 420], [-80, 420], [-66, 60]], true, 6), { fill: shirt, line: 8, shade: true, lit: 0.88 });
    inkShape(g, smooth([[-40, -290], [40, -290], [46, -180], [-46, -180]], true, 5), { fill: skin, line: 7 });
    for (const [x, y, r] of [[-62, -430, -0.5], [-24, -470, -0.15], [20, -472, 0.12], [60, -440, 0.42]] as const) {
      const f = ellipse(0, 0, 21, 52, 20).map(([a, b]): Pt => [x + a * Math.cos(r) - b * Math.sin(r), y + a * Math.sin(r) + b * Math.cos(r)]);
      inkShape(g, f, { fill: skin, line: 7, shade: true, lit: 0.82 });
    }
    inkShape(g, smooth([[88, -372], [122, -392], [130, -360], [78, -300]], true, 5), { fill: skin, line: 7 });
    inkShape(g, smooth([[-72, -400], [0, -425], [72, -400], [82, -330], [40, -272], [-40, -272], [-78, -330]], true, 6), { fill: skin, line: 7, shade: true, lit: 0.86 });
    inkStroke(g, [[-36, -330], [0, -316], [38, -336]], 7);
    g.scale.x = side < 0 ? 1 : -1;
    arm.addChild(g);
  }

  private drawSkull(open: number, earrings: readonly [boolean, boolean]): void {
    const { kind } = this.look;
    const skin = mix(this.look.skin, 0xff2a2a, this.rage * 0.55);
    const g = this.skull.clear();
    const man = kind === 'man' ? 1 : 0;
    const young = isChild(kind) ? 1 : 0;
    const { shape } = this.look;
    const warp = (pts: readonly Pt[]): Pt[] => pts.map((p) => this.warp(p));
    for (const s of isAnimal(this.look) || (this.look.guise === 'hero' && this.look.variant === 0) ? [] : [-1, 1]) {
      const size = shape.ears[s < 0 ? 0 : 1];
      const grow = ([x, y]: Pt): Pt => [(238 + (x - 238) * size) * s, 415 + (y - 415) * size];
      const ear = warp(smooth(([[238, 385], [292, 338], [338, 372], [326, 446], [272, 482]] as Pt[]).map(grow), true, 7));
      inkShape(g, ear, { fill: skin, line: 7, shade: true, lit: 0.82, anchor: [0.3, 0.2] });
      inkStroke(g, warp(([[286, 372], [312, 396], [290, 420], [298, 444]] as Pt[]).map(grow)), 8, shadeOf(skin, 0.55));
      const ring = earringPoint(this.look, s < 0 ? 0 : 1);
      if (earrings[s < 0 ? 0 : 1]) drawEarring(g, this.look.earrings, this.warp([ring.x, ring.y]), s);
    }
    const chin = 742 + shape.chin + open * 88;
    const rows = SKULLS[shape.silhouette].rows;
    const half = (side: -1 | 1): Pt[] => {
      const cheek = shape.cheeks[side < 0 ? 0 : 1];
      const puff = young * 14;
      return [
        ...SKULL_ROWS.map((y, i): Pt => [(rows[i]! + (i > 2 ? puff : 0)) * (i > 2 ? cheek : 1), y]),
        [(270 + puff * 0.8 + open * 8) * cheek, 590 + open * 30],
        [(226 + open * 12) * shape.jaw, 668 + open * 72], [(116 + man * 14) * shape.jaw ** 2, chin - 14],
      ].map(([x, y]): Pt => {
        const bend = shape.silhouette === 'bean' ? Math.sin(((y! - 104) / 640) * Math.PI) * 30 - 12 : 0;
        const slide = Math.max(0, y! - 600) / 150;
        return this.warp([x! * side + bend + slide * shape.chinShift, y!]);
      });
    };
    const face = smooth([...half(1), ...half(-1).reverse()], true, 7);
    inkShape(g, face, { fill: skin, line: 9, shade: true, lit: 0.93, anchor: [0.28, 0.35] });
    drawMuzzle(g, this.look, open);
    if (man && !isAnimal(this.look)) for (let i = 0; i < 22; i++) {
      const a = 0.35 + (i / 21) * 2.44;
      g.circle(Math.cos(a) * (228 - (i % 3) * 14), 600 + open * 55 + Math.sin(a) * (118 + open * 22 - (i % 3) * 12), 2.6).fill({ color: INK, alpha: 0.45 });
    }
  }

  /** Same distortion as the leaning containers, for shapes that also reach below the mouth line. */
  private warp([x, y]: Pt): Pt {
    const { topWidth, topHeight } = this.look.shape;
    const t = Math.min(1, Math.max(0, (560 - y) / 260));
    const width = 1 + (topWidth - 1) * t * t * (3 - 2 * t);
    const yy = y < 330 ? 330 - (330 - y) * topHeight : y;
    return [x * width + leanX(this.look.shape, yy), yy];
  }

  private drawBeard(open: number, left: number): void {
    const g = this.beard.clear();
    const { beard, beardColor: browColor } = this.look;
    const { chinShift, chin } = this.look.shape;
    if (beard === 'none') return;
    const style = { fill: browColor, line: 6, shade: true, lit: 0.86 } as const;
    const bottom = 554 + open * 223;
    // Every part shrinks towards its own root, never into the mouth or over the eyes.
    const size = 0.3 + left * 0.7;
    const lip = ([x, y]: Pt): Pt => [x * size, 480 + (y - 480) * size];
    if (beard === 'mustache' || beard === 'goatee') {
      inkShape(g, smooth([[0, 474], [48, 462], [104, 482], [132, 522], [84, 512], [40, 510], [0, 500], [-46, 512], [-92, 508], [-126, 530], [-100, 480], [-44, 460]], true, 6).map(lip), style);
      for (const x of [-80, -36, 34, 78]) inkStroke(g, ([[x * 0.8, 474], [x, 488], [x * 1.12, 503]] as Pt[]).map(lip), 5, shadeOf(browColor, 0.6), 0.2);
    }
    if (beard === 'handlebar') for (const s of [-1, 1]) {
      const tip = s > 0 ? 0 : 26;
      inkShape(g, smooth(([[0, 474], [70, 460], [156, 490], [222, 474], [252, 424 + tip], [226, 398 + tip], [272, 392 + tip], [290, 440 + tip], [246, 508], [160, 526], [62, 506], [0, 500]] as Pt[]).map(([x, y]): Pt => [x * s, y]), true, 6).map(lip), { ...style, shade: false });
    }
    if (beard === 'goatee') {
      // Shaggy tuft hanging from the chin, squeezed while the mouth is open.
      const x0 = chinShift * 0.8;
      const y0 = Math.min(803, Math.max(bottom + 26, 712 + chin * 0.7 + open * 88));
      const len = (120 - open * 62) * size;
      const tuft: Pt[] = [[-86, 0], [-40, 12], [0, 6], [42, 12], [86, -2], [74, 0.45 * len], [52, 0.36 * len], [44, 0.8 * len], [18, 0.62 * len], [4, len], [-16, 0.66 * len], [-42, 0.84 * len], [-50, 0.4 * len], [-76, 0.5 * len]];
      inkShape(g, tuft.map(([x, y]): Pt => [x * size + x0, y + y0]), { ...style, shade: false });
      for (const x of [-46, -16, 16, 46]) if (left > 0.5) inkStroke(g, [[x0 + x, y0 + 18], [x0 + x * 0.95, y0 + 0.3 * len + 8], [x0 + x * 0.8, y0 + 0.55 * len]], 7, shadeOf(browColor, 0.6), 0.2);
    }
    if (beard === 'sideburns') for (const s of [-1, 1]) {
      const pts: Pt[] = [[222, 270], [274, 280], [284, 420], [286, 540], [262, 590 + open * 24], [246, 556 + open * 18], [226, 566 + open * 18], [224, 520], [198, 512], [214, 470], [204, 440], [226, 400]];
      const cut = (y: number): number => 270 + (y - 270) * left;
      inkShape(g, pts.map(([x, y]) => this.warp([x * s, cut(y)])), { ...style, shade: false });
      for (const [x, y] of [[250, 390], [252, 450], [246, 505]] as const) if (y + 40 < cut(560)) inkStroke(g, [this.warp([x * s, y - 24]), this.warp([(x - 5) * s, y]), this.warp([(x - 16) * s, y + 20])], 7, shadeOf(browColor, 0.6), 0.2);
    }
  }

  private drawCheeks(mood: string): void {
    const { skin, kind } = this.look;
    const g = this.cheeks.clear();
    const hot = mood === 'tickled' || mood === 'angry' || mood === 'jubilant';
    for (const s of [-1, 1]) {
      g.poly(flat(ellipse(s * 196, 456, 44, 29))).fill(mix(skin, 0xff2f62, hot ? 0.55 : 0.26));
      if (isChild(kind)) for (const [x, y] of [[176, 446], [197, 462], [216, 445]] as const) g.circle(s * x, y, 4.2).fill(shadeOf(skin, 0.55));
      else inkStroke(g, [[s * 208, 446], [s * 196, 458], [s * 190, 474]], 5, shadeOf(skin, 0.5));
    }
  }

  private drawKidDetail(g: Graphics): void {
    const { kidDetail } = this.look;
    if (kidDetail === 'plaster') {
      const at = (x: number, y: number): Pt => [176 + x * 0.88 - y * 0.47, 452 + x * 0.47 + y * 0.88];
      inkShape(g, wonkyBox(-52, -17, 104, 34, 15, 2).map(([x, y]) => at(x, y)), { fill: 0xffc98f, line: 6 });
      inkShape(g, wonkyBox(-18, -15, 36, 30, 4, 1).map(([x, y]) => at(x, y)), { fill: 0xffe9d0, line: 3 });
    } else if (kidDetail === 'star') {
      inkShape(g, starPoly(-182, 440, 5, 50, 23, 0.2), { fill: 0xffd21f, line: 5, shade: true, lit: 0.8 });
    } else if (kidDetail === 'butterfly') {
      for (const s of [-1, 1]) {
        inkShape(g, ellipse(s * 172, 428, 46, 32), { fill: 0xff4fa0, line: 5 });
        inkShape(g, ellipse(s * 158, 474, 30, 23), { fill: 0x57b8ff, line: 5 });
        g.circle(s * 184, 426, 11).fill(0xffffff);
      }
    } else if (kidDetail === 'clip') {
      inkShape(g, smooth([[-218, 176], [-170, 150], [-166, 214]], true, 4), { fill: 0xffd21f, line: 6 });
      inkShape(g, smooth([[-112, 128], [-160, 150], [-154, 204]], true, 4), { fill: 0xffd21f, line: 6 });
      inkShape(g, ellipse(-163, 172, 15, 15), { fill: 0xff3d8b, line: 5 });
    }
  }

  private drawNose(g: Graphics, ringed: boolean): void {
    const { skin, kind } = this.look;
    g.pivot.set(0, 380);
    g.position.set(0, 380);
    g.rotation = this.look.shape.noseTilt * (isAnimal(this.look) ? 0.3 : 1);
    if (drawAnimalNose(g, this.look)) return;
    const fill = mix(skin, 0xff4a55, 0.24);
    const big = this.look.shape.nose * (kind === 'woman' ? 0.88 : 1);
    const pts: Pt[] = [[-6, 352], [18, 376], [30, 412], [52, 440], [38, 466], [4, 460], [-34, 468], [-50, 442], [-26, 414], [-20, 380]];
    inkShape(g, smooth(pts.map(([x, y]): Pt => [x * big, 415 + (y - 415) * big]), true, 6), { fill, line: 7, shade: true, lit: 0.82, anchor: [0.35, 0.45] });
    g.ellipse(-12 * big, 424, 9, 13).fill(mix(fill, 0xffffff, 0.75));
    g.ellipse(-22 * big, 415 + 41 * big, 7, 4.5).ellipse(24 * big, 415 + 39 * big, 7, 4.5).fill(INK);
    if (ringed) {
      // Open ring through one nostril.
      const [x, y] = [33 * big, 415 + 46 * big];
      for (const [color, width] of [[INK, 14], [0xffd21f, 6]] as const) g.moveTo(x + Math.cos(-0.7) * 16, y + Math.sin(-0.7) * 16).arc(x, y, 16, -0.7, Math.PI + 0.7).stroke({ color, width, cap: 'round' });
    }
  }

  private drawEyes(state: ReadonlyGameState, time: number): void {
    const p = state.patient;
    const { skin, eyeColor, kind, eyeShape, brows, makeup } = this.look;
    const g = this.eyes.clear();
    const b = this.brows.clear();
    const mood = p.mood;
    const happy = !(state.time < p.shockUntil) && (mood === 'jubilant' || mood === 'tickled');
    const shocked = state.time < p.shockUntil;
    const wide = shocked ? 1.42 : mood === 'scared' ? 1.14 : 1;
    const tip = toFace(state.tool.tip, p.head);
    const watching = state.tool.active !== null;
    const goal = watching ? { x: tip.x, y: tip.y } : { x: Math.sin(time * 0.6) * 260, y: 420 + Math.cos(time * 0.43) * 160 };
    this.gaze.x += (goal.x - this.gaze.x) * 0.18;
    this.gaze.y += (goal.y - this.gaze.y) * 0.18;

    eyeBoxes(this.look).forEach((eye, i) => {
      const s = i ? 1 : -1;
      const rx = eye.rx * wide;
      const ry = eye.ry * wide;
      const [cx, cy] = [eye.x, eye.y];
      const paint = makeup ? p.mess.makeup : 0;
      const lid = mix(shadeOf(skin, 0.16), makeup?.eyeShadow ?? 0, paint);
      if (makeup && !happy && paint > 0.02) g.poly(flat(ellipse(cx, cy - 9, rx + 11, ry + 7))).fill({ color: makeup.eyeShadow, alpha: paint });
      // Mascara and eye shadow run down the cheeks.
      if (makeup && paint > 0 && paint < 1) for (const [dx, len] of [[-0.5, 90], [0, 130], [0.45, 70]] as const) {
        const run = len * Math.min(1, (1 - paint) * 2);
        inkStroke(g, [[cx + dx * rx, cy + ry * 0.8], [cx + dx * rx + 6, cy + ry + run * 0.5], [cx + dx * rx - 3, cy + ry + run]], 15, mix(makeup.eyeShadow, INK, 0.35), 0.5);
      }
      const roaring = this.roar > 0.3;
      if (happy || roaring) {
        // Laughing eyes: bold strokes without a disc, a bit different on each side.
        if (eyeShape === 'tall' || roaring) {
          inkStroke(g, [[cx + s * rx * 0.8, cy - ry * 0.5], [cx - s * rx * 0.1, cy - ry * 0.12], [cx - s * rx * 0.7, cy]], 19, INK, 0.45);
          inkStroke(g, [[cx + s * rx * 0.8, cy + ry * 0.45], [cx - s * rx * 0.1, cy + ry * 0.1], [cx - s * rx * 0.7, cy]], 19, INK, 0.45);
        } else {
          const bend = ry * (i ? 0.95 : 0.7);
          inkStroke(g, [[cx - rx * 0.95, cy + 24], [cx - rx * 0.5, cy + 24 - bend], [cx + rx * 0.5, cy + 24 - bend], [cx + rx * 0.95, cy + 24]], 22, INK, 0.4);
          inkStroke(g, [[cx - rx * 0.45, cy + 44], [cx, cy + 53], [cx + rx * 0.45, cy + 44]], 8, INK, 0.2);
        }
        for (const d of [-20, 4]) inkStroke(g, [[cx + s * (rx + 10), cy + d], [cx + s * (rx + 22), cy + d - 2], [cx + s * (rx + 36), cy + d * 1.7]], 8, INK, 0.2);
      } else if (p.eyelids > 0.96) {
        const bend = 24;
        inkShape(g, ellipse(cx, cy, rx * 0.95, ry * 0.86), { fill: lid, line: 5 });
        inkStroke(g, [[cx - rx * 0.8, cy + 14], [cx - rx * 0.3, cy + 14 + bend], [cx + rx * 0.3, cy + 14 + bend], [cx + rx * 0.8, cy + 14]], 15, INK, 0.4);
      } else {
        inkShape(g, ellipse(cx, cy, rx, ry), { fill: 0xffffff, line: 7, shade: 0xcfd8fb, lit: 0.9, anchor: [0.4, 0.75] });
        const dx = Math.max(-1, Math.min(1, (this.gaze.x - cx) / 200));
        const dy = Math.max(-1, Math.min(1, (this.gaze.y - cy) / 260));
        const shiver = mood === 'scared' ? Math.sin(time * 60 + i) * 1.5 : 0;
        const iris = shocked ? 13 : mood === 'scared' ? 17 : 29;
        const [ix, iy] = [cx + dx * (rx - iris - 8) + shiver, cy + dy * (ry - iris - 10)];
        g.circle(ix, iy, iris + 4).fill(INK).circle(ix, iy, iris).fill(eyeColor).circle(ix, iy, iris * 0.52).fill(INK);
        g.circle(ix - iris * 0.35, iy - iris * 0.4, iris * 0.32).fill(0xffffff);
        // Upper lid, slanted by mood.
        const rest = { calm: 0.24, relieved: 0.44, sad: 0.36, angry: 0.36, scared: 0, tickled: 0, jubilant: 0 }[mood] + (eyeShape === 'droopy' && mood !== 'scared' ? 0.12 : 0);
        const slant = mood === 'angry' ? 26 * -s : mood === 'sad' ? 22 * s : eyeShape === 'droopy' ? 16 * s : 0;
        const cover = shocked ? 0 : rest + (1 - rest) * p.eyelids;
        if (cover > 0.02) {
          const edge = cy - ry + cover * 2 * ry;
          const lidLine = (x: number): number => edge + ((x - cx) / rx) * slant + (cover > 0.5 ? 10 : 6) * (1 - ((x - cx) / rx) ** 2);
          const cap = ellipse(cx, cy, rx, ry, 40).map(([x, y]): Pt => [x, Math.min(y, lidLine(x))]);
          g.poly(flat(cap)).fill(lid);
          const chord = Math.sqrt(Math.max(0, 1 - ((edge - cy) / ry) ** 2)) * rx + 5;
          inkStroke(g, [-1, -0.4, 0.4, 1].map((t): Pt => [cx + t * chord, lidLine(cx + t * chord * 0.95)]), 9, INK, 0.6);
        }
      }
      if (!happy && (kind === 'girl' || kind === 'woman')) {
        for (const [a, len] of [[-0.95, 24], [-0.65, 28], [-0.35, 24]] as const) {
          const [bx, by] = [cx + s * Math.cos(a) * rx, cy + Math.sin(a) * ry];
          inkStroke(g, [[bx, by], [bx + s * len * 0.7, by - len * 0.45], [bx + s * len, by - len]], 10, INK, 0.2);
        }
      }
      // Brows do most of the acting.
      const lift = { scared: -26, angry: 26, sad: -4, relieved: -10, tickled: -20, jubilant: -30, calm: 0 }[mood];
      const inner = { scared: -22, angry: 30, sad: -30, relieved: -6, tickled: -4, jubilant: 0, calm: 0 }[mood];
      const by = cy - ry - 20 + lift + (mood === 'jubilant' ? Math.sin(time * 12 + i) * 6 : 0);
      const brow: Pt[] = [[cx - s * 52, by + inner], [cx - s * 8, by - 15 + inner * 0.3], [cx + s * 34, by - 13], [cx + s * 66, by + 12 - inner * 0.35]];
      const left = p.mess.brows[i as 0 | 1];
      const [mx, my] = [cx + s * 7, by - 5];
      if (left > 0) this.drawBrow(b, left === 1 ? brow : brow.map(([x, y]): Pt => [mx + (x - mx) * left, my + (y - my) * left]), s, brows, this.browInk);
      if (this.look.piercing === 'brow' && p.mess.piercing && i === 1) for (const dy of [-19, 19]) inkShape(b, ellipse(cx + 48, by + dy, 8, 8), { fill: 0xe6ecff, line: 4 });
    });
  }

  private drawBrow(g: Graphics, brow: readonly Pt[], s: number, shape: Look['brows'], color: number): void {
    if (shape === 'zigzag') {
      const [a, b] = [brow[0]!, brow[3]!];
      const pts = [0, 0.2, 0.4, 0.6, 0.8, 1].map((t, k): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 14 + (k % 2 ? -13 : 11)]);
      g.poly(flat([...pts, ...pts.map(([x, y]): Pt => [x, y + 17]).reverse()])).fill(color).stroke({ color: INK, width: 6, join: 'round' });
      return;
    }
    const w = { arch: 26, bushy: 44, thin: 11, mono: 30 }[shape];
    const line = shape === 'mono' ? [[brow[0]![0] - s * 34, brow[0]![1] + 8] as Pt, ...brow] : brow;
    inkStroke(g, line, w + 11, INK, 0.5);
    inkStroke(g, line, w, color, 0.45);
    if (shape === 'bushy') for (let k = 0; k < 5; k++) {
      const p = brow[Math.min(3, Math.floor(k * 0.8))]!;
      const x = p[0] + s * ((k * 13) % 22);
      inkStroke(g, [[x, p[1] - 10], [x + s * 5, p[1] - 28], [x + s * 15, p[1] - 38]], 9, INK, 0.2);
    }
  }

  private drawDrips(state: ReadonlyGameState, time: number): void {
    const p = state.patient;
    const g = this.drips.clear();
    const drop = (x: number, y: number, r: number, color = 0x7fdcff): void => {
      inkShape(g, smooth([[x, y - r * 1.7], [x + r, y + r * 0.2], [x, y + r], [x - r, y + r * 0.2]], true, 5), { fill: color, line: 4 });
      g.ellipse(x - r * 0.35, y, r * 0.2, r * 0.38).fill(0xffffff);
    };
    if (p.asleep) {
      // Breathing in and out through the nose.
      const r = 34 + Math.sin(time * 1.9) * 24;
      inkShape(g, ellipse(22 + r * 0.75, 462 + r * 0.6, r, r), { fill: 0xb8f0e0, line: 5 });
      g.ellipse(22 + r * 0.45, 462 + r * 0.25, r * 0.22, r * 0.3).fill(0xffffff);
    }
    if (p.asleep) for (let i = 0; i < 3; i++) {
      const t = (time * 0.35 + i / 3) % 1;
      const size = 20 + t * 38;
      const [x, y] = [250 + t * 120 + Math.sin(time * 2 + i) * 10, 250 - t * 210];
      const z: Pt[] = [[x, y], [x + size, y], [x, y + size], [x + size, y + size]];
      inkStroke(g, z, 17, INK, 1);
      inkStroke(g, z, 8, 0xffffff, 1);
    }
    if (p.fear > 0.55 && state.phase !== 'party') for (let i = 0; i < 4; i++) {
      const phase = (time * 0.45 + i * 0.29) % 1;
      const s = i % 2 ? 1 : -1;
      drop(s * (222 + (i > 1 ? 24 : 0) + phase * 8), 215 + (i > 1 ? 70 : 0) + phase * phase * 170, 13 * Math.min(1, phase * 6));
    }
    if (p.mood === 'sad') for (const s of [-1, 1]) {
      for (let i = 0; i < 7; i++) {
        const phase = (time * 1.3 + i / 7) % 1;
        drop(s * (150 + phase * 250), 330 - Math.sin(phase * Math.PI) * 130 + phase * phase * 330, 11 + (i % 3) * 4);
      }
    }
    if (p.mood === 'angry') for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const puff = (time * 1.6 + i / 3) % 1;
        const size = 22 + puff * 34;
        g.poly(flat(starPoly(s * (322 + puff * 150), 400 - puff * 80 + Math.sin(i * 5) * 16, 8, size, size * 0.72, puff))).fill({ color: 0xffffff, alpha: Math.min(1, (1 - puff) * 3) }).stroke({ color: INK, width: 5, alpha: Math.min(1, (1 - puff) * 3) });
      }
    }
    const soaked = state.time < p.wetUntil ? 9 : Math.round(p.mess.wet * 9);
    for (let i = 0; i < soaked; i++) {
      const phase = (time * (0.6 + (i % 4) * 0.13) + i * 0.37) % 1;
      drop(((i * 97) % 500) - 250, 190 + ((i * 53) % 90) + phase * phase * 520, 10 + (i % 3) * 3, 0x4cc9ff);
    }
  }

  private drawHair(back: Graphics, front: Graphics): void {
    const { hair, hairColor: fill } = this.look;
    const style = { fill, line: 8, shade: true, lit: 0.9 } as const;
    const gloss = mix(fill, 0xffffff, 0.45);
    const flip = (pts: Pt[]): Pt[] => pts.map(([x, y]): Pt => [-x, y]);
    switch (hair) {
      case 'spikes': {
        const pts: Pt[] = [[-286, 330]];
        const tips: Pt[] = [[-350, 190], [-290, 60], [-180, -20], [-40, -54], [120, -40], [250, 30], [345, 150]];
        const dips: Pt[] = [[-262, 190], [-214, 104], [-116, 66], [34, 50], [160, 82], [242, 170]];
        tips.forEach((t, i) => { pts.push(t); if (dips[i]) pts.push(dips[i]!); });
        pts.push([286, 330], [246, 240], [190, 214], [150, 172], [80, 226], [20, 168], [-50, 224], [-110, 172], [-176, 222], [-246, 250]);
        inkShape(front, pts, { ...style, shade: false });
        front.poly(flat([[-250, 118], [-180, 24], [-130, 96], [-40, -6], [10, 82], [-60, 120], [-160, 140]])).fill(gloss);
        front.poly(flat([[286, 330], [345, 150], [242, 170], [250, 30], [206, 120], [214, 214], [246, 240]])).fill(shadeOf(fill));
        break;
      }
      case 'mop':
        inkShape(front, smooth([[-292, 350], [-318, 200], [-220, 60], [-30, 8], [190, 40], [310, 180], [296, 352], [252, 262], [214, 206], [150, 246], [98, 200], [30, 250], [-30, 204], [-96, 254], [-150, 210], [-214, 268], [-252, 268]], true, 7), { ...style, shade: false });
        inkStroke(front, [[-250, 190], [-150, 78], [10, 46]], 26, gloss, 0.1);
        inkStroke(front, [[120, 66], [30, 110], [-10, 190]], 9, INK, 0.1);
        inkStroke(front, [[160, 74], [190, 120], [190, 190]], 9, INK, 0.1);
        inkStroke(front, [[-60, 60], [-130, 120], [-140, 196]], 9, INK, 0.1);
        break;
      case 'curls': {
        const balls: [number, number, number][] = [[-292, 330, 58], [292, 330, 58], [-300, 236, 68], [300, 236, 68], [-246, 140, 76], [246, 140, 76], [-150, 72, 80], [150, 72, 80], [0, 48, 88]];
        for (const [x, y, r] of balls) inkShape(back, ellipse(x, y, r + 8, r + 8), { ...style, line: 9 });
        for (const [x, y, r] of [[-190, 168, 56], [-96, 142, 58], [0, 132, 60], [96, 142, 58], [190, 168, 56]] as const) {
          inkShape(front, ellipse(x, y, r, r * 0.9), style);
          inkStroke(front, [[x - r * 0.4, y + r * 0.1], [x - r * 0.1, y - r * 0.4], [x + r * 0.35, y - r * 0.05], [x + r * 0.02, y + r * 0.28]], 8, shadeOf(fill, 0.6), 0.2);
        }
        break;
      }
      case 'pigtails': {
        const tail: Pt[] = [[250, 260], [350, 200], [430, 290], [440, 430], [384, 560], [352, 440], [300, 350]];
        for (const t of [tail, flip(tail)]) inkShape(back, smooth(t, true, 7), { ...style, lit: 0.84 });
        inkShape(front, smooth([[-284, 340], [-296, 200], [-190, 70], [0, 32], [190, 70], [296, 200], [284, 340], [246, 252], [150, 190], [10, 170], [-20, 128], [-46, 176], [-160, 196], [-246, 252]], true, 7), { ...style, shade: false });
        inkStroke(front, [[-240, 200], [-150, 104], [-50, 74]], 24, gloss, 0.1);
        inkStroke(front, [[-18, 40], [-24, 80], [-20, 128]], 8, INK, 0.2);
        for (const s of [-1, 1]) {
          inkShape(front, ellipse(s * 306, 232, 34, 34), { fill: 0xff3d8b, line: 7, shade: true, lit: 0.78 });
          inkShape(front, ellipse(s * 306, 232, 12, 12), { fill: 0xffffff, line: 4 });
        }
        break;
      }
      case 'bob':
        inkShape(back, symmetric([[90, 14], [286, 90], [366, 300], [378, 520], [318, 660], [222, 620]]), { ...style, line: 9, lit: 0.95 });
        inkShape(front, smooth([[-282, 420], [-304, 210], [-200, 66], [0, 26], [200, 66], [304, 210], [282, 420], [254, 300], [226, 214], [120, 226], [0, 214], [-120, 226], [-226, 214], [-254, 300]], true, 7), { ...style, shade: false });
        inkStroke(front, [[-230, 176], [-120, 116], [40, 108], [190, 142]], 24, gloss, 0.1);
        for (const x of [-130, -44, 50, 140]) inkStroke(front, [[x * 0.8, 130], [x, 180], [x * 1.05, 222]], 7, INK, 0.1);
        break;
      case 'quiff':
        inkShape(front, smooth([[-280, 360], [-300, 220], [-262, 120], [-120, 96], [-190, 20], [-60, -44], [130, -60], [276, 10], [300, 130], [294, 240], [280, 360], [250, 250], [210, 180], [70, 172], [-90, 196], [-226, 196], [-250, 260]], true, 7), { ...style, shade: false });
        inkStroke(front, [[-150, 24], [0, -14], [150, -10], [232, 60]], 26, gloss, 0.1);
        inkStroke(front, [[-116, 98], [40, 70], [170, 90], [236, 150]], 10, INK, 0.1);
        break;
      case 'beehive': {
        inkShape(back, symmetric([[80, 60], [300, 170], [332, 330], [296, 440]]), { ...style, line: 9 });
        inkShape(front, symmetric([[70, -92], [196, -38], [246, 70], [282, 220], [284, 340], [244, 246], [120, 178]]), { ...style, shade: false });
        for (const y of [-26, 44, 116]) inkStroke(front, [[-190 - y * 0.35, y + 26], [-60, y + 2], [70, y + 10], [190 + y * 0.35, y + 22]], 10, INK, 0.1);
        inkStroke(front, [[-160, 26], [-70, -40], [20, -58]], 24, gloss, 0.1);
        inkShape(front, starPoly(178, 128, 5, 44, 20, 0.2), { fill: 0xffd21f, line: 6 });
        break;
      }
      case 'bald':
        for (const s of [-1, 1]) {
          inkShape(front, ([[232, 214], [292, 206], [286, 244], [330, 250], [304, 282], [346, 312], [302, 324], [318, 362], [262, 352], [246, 300], [250, 256]] as Pt[]).map(([x, y]): Pt => [s * x, y]), { ...style, shade: false });
          for (const y of [246, 290, 330]) inkStroke(front, [[s * 256, y - 12], [s * 276, y], [s * 292, y + 2]], 7, shadeOf(fill, 0.6), 0.2);
        }
        inkStroke(front, [[-110, 150], [-60, 126], [10, 122]], 22, mix(this.look.skin, 0xffffff, 0.7), 0.1);
        inkStroke(front, [[6, 108], [22, 40], [76, 22], [84, 62]], 11, INK, 0.3);
        inkStroke(front, [[-10, 108], [-20, 56], [-62, 46]], 9, INK, 0.3);
        break;
    }
  }
}
