import { Container, Graphics } from 'pixi.js';
import { type Look, eyeBoxes, isChild } from '../core/look';
import { METALS, PINS, STUDS } from '../core/salon-content';
import {
  type Head, type Jewel, LOCK_HALF, LOCK_REACH, type Lock, SKULL, SPOTS, type View, facing, hang, inShape, isSeen, jawAt, leaned, lockOrder, lockPoint,
  partBox, spotPoint, tuftPoint,
} from '../core/salon-head';
import type { ReadonlySalonState, SalonMood } from '../core/salon';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, moved, shadeOf, smooth, starPoly, wonkyBox } from './ink';

const CAPES = [0xff6fae, 0x2f9bff, 0xffd21f, 0x9b59f0, 0xff8a3d] as const;
const ROLLERS = [0xff5fae, 0x5fd0ff, 0xa5e52d, 0xffb03a] as const;

/** Little ornaments around the origin, about 30 wide. Shared by hair, tray and wish list. */
export function drawPin(g: Graphics, pin: number, x: number, y: number, k = 1): void {
  const at = (pts: readonly Pt[]): Pt[] => pts.map(([a, b]): Pt => [x + a * k, y + b * k]);
  const line = 5 * Math.min(1, k);
  switch (PINS[pin]) {
    case 'heart': inkShape(g, at(smooth([[0, 24], [-25, 0], [-20, -19], [-6, -19], [0, -8], [6, -19], [20, -19], [25, 0]], true, 6)), { fill: 0xff3d6e, line, shade: true, lit: 0.78 }); break;
    case 'star': inkShape(g, at(starPoly(0, 0, 5, 30, 14, 0.15)), { fill: 0xffd21f, line, shade: true, lit: 0.78 }); break;
    case 'bow':
      for (const s of [-1, 1]) inkShape(g, at(smooth([[0, 0], [s * 26, -20], [s * 34, 2], [s * 25, 20]], true, 5)), { fill: 0xff5fae, line, shade: true, lit: 0.8 });
      inkShape(g, at(ellipse(0, 0, 9, 11, 14)), { fill: 0xffffff, line });
      break;
    case 'flower':
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - 0.3; inkShape(g, at(ellipse(Math.cos(a) * 16, Math.sin(a) * 16, 12, 12, 14)), { fill: 0xffffff, line: line * 0.8 }); }
      inkShape(g, at(ellipse(0, 0, 10, 10, 14)), { fill: 0xffb03a, line: line * 0.8 });
      break;
    default:
      inkShape(g, at(smooth([[-20, -5], [-28, -16], [-38, -7], [-33, 1], [-38, 10], [-27, 16], [-20, 6], [20, 6], [27, 16], [38, 10], [33, 1], [38, -7], [28, -16], [20, -5]], true, 4)), { fill: 0xfff6df, line });
  }
}

export function drawJewel(g: Graphics, jewel: Jewel, x: number, y: number, k = 1): void {
  if (jewel.kind === 'ring') {
    const color = METALS[jewel.style] ?? METALS[0];
    for (const [c, width] of [[INK, 17], [color, 8]] as const) g.moveTo(x + Math.cos(-1.1) * 21 * k, y + (8 + Math.sin(-1.1) * 21) * k).arc(x, y + 8 * k, 21 * k, -1.1, Math.PI + 1.1).stroke({ color: c, width: width * k, cap: 'round' });
    return;
  }
  const shape = STUDS[jewel.style];
  if (shape === 'heart') return drawPin(g, 0, x, y, 0.72 * k);
  if (shape === 'star') return drawPin(g, 1, x, y, 0.72 * k);
  inkShape(g, ellipse(x, y, 13 * k, 13 * k, 18), { fill: 0xe6ecff, line: 5 * k, shade: 0x8fa0e0, lit: 0.7 });
}

/** Up to this length there are only bristles, no locks. */
const CROPPED = 0.13;

/** One lock along its middle line. */
function drawLock(g: Graphics, look: Look, lock: Lock, index: number, view: View): void {
  g.clear();
  if (lock.length <= CROPPED && !lock.roller) {
    const p = lockPoint(look, lock, view, 30);
    if (lock.pin !== null) drawPin(g, lock.pin, p.x, p.y, 1.05);
    return;
  }
  const long = Math.max(26, hang(lock) * LOCK_REACH);
  const at = (s: number, side = 0): Pt => {
    const p = lockPoint(look, lock, view, s);
    if (!side) return [p.x, p.y];
    const [a, b] = [lockPoint(look, lock, view, s - 6), lockPoint(look, lock, view, s + 6)];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    // Seen from the end there is no direction; then it hangs down.
    const [nx, ny] = len < 1 ? [1, 0] : [(b.y - a.y) / len, -(b.x - a.x) / len];
    return [p.x + nx * side, p.y + ny * side];
  };
  const tone = [0, 0.09, 0.17][((index * 7) % 3)]!;
  const wet = mix(mix(lock.color, lock.paint, lock.dye), 0x1b2a6b, lock.wet * 0.42);
  const fill = shadeOf(wet, tone + Math.max(0, 0.5 - facing(lock.angle, view)) * 0.12);
  const dark = shadeOf(fill, 0.55);
  const gloss = mix(fill, 0xffffff, 0.5);
  const slim = 1 - lock.wet * 0.24;
  const width = LOCK_HALF * slim * (lock.row === 'nape' ? 0.95 : 1.12);
  const along = (n: number): number[] => Array.from({ length: n + 1 }, (_, i) => (i / n) * long);
  const strip = (half: (t: number) => number, n = Math.max(4, Math.round(long / 34))): Pt[] => {
    const s = along(n);
    return smooth([...s.map((v) => at(v, half(v / long))), ...s.map((v) => at(v, -half(v / long))).reverse()], true, 4);
  };
  if (lock.roller) {
    const [x, y] = at(46);
    const tilt = Math.max(-0.7, Math.min(0.7, x / 420));
    const turned = (pts: readonly Pt[]): Pt[] => pts.map(([a, b]): Pt => [x + a * Math.cos(tilt) - b * Math.sin(tilt), y + a * Math.sin(tilt) + b * Math.cos(tilt)]);
    inkShape(g, turned(wonkyBox(-50, -29, 100, 58, 17, 2)), { fill: ROLLERS[index % ROLLERS.length]!, line: 6, shade: true, lit: 0.86 });
    inkShape(g, turned(wonkyBox(-32, -34, 64, 68, 14, 3)), { fill, line: 5, shade: true, lit: 0.86 });
    for (const d of [-14, 4]) inkStroke(g, turned([[-26, d], [0, d + 6], [26, d - 1]]), 6, dark, 0.2);
    return;
  }
  if (lock.hairdo === 'loose') {
    const swing = ((index * 13) % 5) - 2;
    const s = [...(lock.row === 'top' ? [-88, -44] : []), ...along(Math.max(3, Math.round(long / 60)))];
    const wave = (t: number): number => Math.sin(t * 5 + index) * 5 * (1 - lock.wet);
    const half = (t: number): number => t < 0 ? width * Math.max(0.25, 0.82 + t * long * 0.0066) : width * (0.82 + 0.3 * Math.sin(Math.min(1, t * 1.2) * Math.PI)) * (t > 0.7 ? 1 - ((t - 0.7) / 0.3) * 0.62 : 1);
    const tip = at(long + 20, swing * 4);
    inkShape(g, [...smooth([...s.map((v) => at(v, half(v / long) + wave(v / long)))], false, 4), tip, ...smooth(s.map((v) => at(v, -half(v / long) + wave(v / long))).reverse(), false, 4)], { fill, line: 5 });
    if (long > 90) {
      inkStroke(g, [at(long * 0.45, width * 0.3), at(long * 0.7, width * 0.2), at(long * 0.94, width * 0.1)], 5, dark, 0.1);
      if (lock.glossy) inkStroke(g, [at(long * 0.5, -width * 0.5), at(long * 0.62, -width * 0.52), at(long * 0.74, -width * 0.42)], 12, 0xffffff, 0.1);
      if (index % 2 === 0 || lock.glossy) inkStroke(g, [at(34, -width * 0.45), at(74, -width * 0.5), at(Math.min(long - 20, 128), -width * 0.42)], 13, gloss, 0.1);
    }
  } else if (lock.hairdo === 'curl') {
    const n = Math.max(2, Math.round(long / 46));
    for (let i = 0; i < n; i++) {
      const [x, y] = at(((i + 0.5) / n) * long, i % 2 ? 11 : -11);
      const r = 37 - (i / n) * 9;
      inkShape(g, ellipse(x, y, r * 1.08, r * 0.86, 20), { fill, line: 5, shade: true, lit: 0.86 });
      const d = i % 2 ? 1 : -1;
      inkStroke(g, [[x - d * r * 0.6, y + r * 0.1], [x - d * r * 0.1, y - r * 0.44], [x + d * r * 0.42, y - r * 0.05], [x, y + r * 0.3]], 7, dark, 0.2);
    }
  } else if (lock.hairdo === 'braid') {
    const n = Math.max(3, Math.round((long - 30) / 29));
    const [ex, ey] = at(long);
    inkShape(g, [[ex - 17, ey - 14], [ex + 17, ey - 14], [ex + 23, ey + 25], [ex + 8, ey + 15], [ex, ey + 34], [ex - 9, ey + 15], [ex - 22, ey + 23]], { fill, line: 5 });
    for (let i = 0; i < n; i++) for (const d of [-1, 1]) {
      const [x, y] = at(((i + (d > 0 ? 0.5 : 0)) / n) * (long - 18), d * 13);
      const a = d * 0.72;
      inkShape(g, ellipse(0, 0, 23, 14.5, 18).map(([u, v]): Pt => [x + u * Math.cos(a) + v * Math.sin(a), y - u * Math.sin(a) + v * Math.cos(a)]), { fill, line: 4.5, shade: true, lit: 0.84 });
    }
    inkShape(g, wonkyBox(ex - 18, ey - 20, 36, 15, 6, 1), { fill: ROLLERS[index % ROLLERS.length]!, line: 5 });
  } else if (lock.hairdo === 'dread') {
    inkShape(g, strip((t) => 20 + Math.sin(t * long * 0.11 + index) * 3.5), { fill, line: 5.5, shade: true, lit: 0.9 });
    for (let s = 20; s < long - 8; s += 25) inkStroke(g, [at(s, 16), at(s + 7, 0), at(s - 3, -16)], 6, dark, 0.2);
    if (long > 150) { const [x, y] = at(long * 0.72); inkShape(g, wonkyBox(x - 24, y - 10, 48, 20, 8, 1), { fill: 0xffd21f, line: 5 }); }
  } else {
    // A little bun with loose ends.
    const r = 33 + lock.length * 24;
    const p = lockPoint(look, lock, view, 26);
    const out = Math.max(-1, Math.min(1, p.x / 270));
    const [x, y] = [p.x + out * 26, p.y - (lock.row === 'top' ? 26 : 4)];
    for (const [dx, dy] of [[-0.9, -0.8], [0.95, -0.65], [0.6, 1.05]] as const) inkStroke(g, [[x, y], [x + dx * r * 0.9, y + dy * r * 0.8], [x + dx * r * 1.35, y + dy * r * 1.1]], 15, INK, 0.3);
    inkShape(g, ellipse(x, y, r, r * 0.9, 24), { fill, line: 6, shade: true, lit: 0.84 });
    inkStroke(g, [[x - r * 0.65, y + r * 0.2], [x - r * 0.1, y - r * 0.55], [x + r * 0.55, y - r * 0.1], [x + r * 0.1, y + r * 0.42], [x - r * 0.2, y + r * 0.1]], 8, dark, 0.2);
  }
  if (lock.dirt > 0.05) {
    const [x, y] = at(Math.min(long * 0.6, 150));
    if (index % 3 === 0) {
      inkShape(g, smooth([[x - 26, y + 8], [x - 4, y - 17], [x + 28, y - 12], [x + 8, y + 14]], true, 6).map(([a, b]): Pt => [x + (a - x) * lock.dirt, y + (b - y) * lock.dirt]), { fill: 0x7cc142, line: 5 });
      inkStroke(g, [[x - 18, y + 5], [x + 18, y - 8]], 4);
    } else if (index % 3 === 1) {
      inkShape(g, smooth([[x - 20, y - 10], [x + 6, y - 20], [x + 21, y - 2], [x + 12, y + 18], [x - 14, y + 14]], true, 6).map(([a, b]): Pt => [x + (a - x) * lock.dirt, y + (b - y) * lock.dirt]), { fill: 0x8a5a2b, line: 5 });
    } else {
      inkStroke(g, [[x - 30, y + 14], [x, y], [x + 30, y - 16]], 15 * lock.dirt, INK, 0.7);
      inkStroke(g, [[x - 27, y + 13], [x, y], [x + 27, y - 15]], 7 * lock.dirt, 0xa8653a, 0.7);
    }
  }
  if (lock.foam > 0.03) for (let i = 0; i < 4; i++) {
    const [x, y] = at(24 + (i / 3) * Math.min(long * 0.8, 190), i % 2 ? 13 : -12);
    const r = (24 + ((index + i) % 3) * 6) * lock.foam;
    inkShape(g, ellipse(x, y, r, r * 0.92, 18), { fill: 0xffffff, line: 5, shade: 0xc9e4ff, lit: 0.82 });
  }
  if (lock.pin !== null) { const [x, y] = at(lock.hairdo === 'knot' ? 4 : 52); drawPin(g, lock.pin, x, y, 1.05); }
}

/** A face that is not where it was: other features, moved, pulled tight or without brows. Only seen from the front. */
export interface Warp {
  look: Look;
  /** How far left eye, right eye, nose and mouth have wandered. */
  shifts: readonly [Pt, Pt, Pt, Pt];
  /** 0 to 1: brows and corners of the mouth go up. */
  tight: number;
  browless: boolean;
  /** Things have come loose and lie on top of hair and beard. */
  loose?: boolean;
}
const STAY: Warp['shifts'] = [[0, 0], [0, 0], [0, 0], [0, 0]];

/** The customer in the barber's chair, drawn from the side one looks from. */
export class SalonHeadView {
  readonly view = new Container();
  private readonly head = new Container();
  private readonly body = new Graphics();
  private readonly behind = new Container();
  private readonly skull = new Graphics();
  private readonly cap = new Graphics();
  private readonly face = new Graphics();
  private readonly stencil = new Graphics();
  private readonly beard = new Graphics();
  private readonly hair = new Container();
  private readonly ears = new Graphics();
  private readonly brows = new Graphics();
  private readonly jewels = new Graphics();
  /** Whatever somebody else puts on the face; it nods and hops along with the head. */
  readonly worn = new Graphics();
  private readonly locks: Graphics[];
  private readonly lockKeys: string[] = [];
  private shown: View | null = null;
  private capKey = '';
  private beardKey = '';
  private jewelKey = '';
  private squash = 1;
  private gaze: Pt = [0, 420];
  private skullKey = '';
  /** What a surgeon has made of the face, `null` for the way it was. */
  warp: Warp | null = null;
  private model: Head;
  /** Nothing left but the skull and the hair on it. */
  bare = false;
  /** Something else is where the mouth was. */
  mouthless = false;
  /** Without neck and gown, for a body that is drawn by somebody else. */
  set headOnly(on: boolean) { this.body.visible = !on; }

  /** `gown` dresses for the doctor instead of the barber. */
  constructor(private readonly own: Head, private readonly gown = false) {
    const model = (this.model = own);
    this.locks = model.locks.map(() => new Graphics());
    this.head.addChild(this.behind, this.body, this.skull, this.cap, this.stencil, this.face, this.beard, this.hair, this.ears, this.brows, this.jewels, this.worn);
    this.head.pivot.set(0, 760);
    this.head.position.set(0, 760);
    this.view.addChild(this.head);
  }

  /** `turning` shows another side than the one being worked on, as at the party. */
  update(state: ReadonlySalonState, time: number, dt: number, turning: View | null = null): void {
    const view = turning ?? state.view;
    const look = this.warp?.look ?? this.own.look;
    if (look !== this.model.look) this.model = { ...this.own, look };
    const { shape } = look;
    const skull = `${shape.ears}|${shape.chin}|${shape.jaw}|${shape.cheeks}`;
    if (view !== this.shown) this.turn(view); else if (skull !== this.skullKey) this.drawSkull(view);
    this.skullKey = skull;
    this.head.setChildIndex(this.face, this.head.getChildIndex(this.warp?.loose ? this.ears : this.stencil) + (this.head.getChildIndex(this.face) > this.head.getChildIndex(this.warp?.loose ? this.ears : this.stencil) ? 1 : 0));
    this.squash += (1 - this.squash) * (1 - Math.exp(-dt * 16));
    const party = state.phase === 'party';
    const { mood, tool } = state;
    // At the party the head makes room for the banner.
    const size = party ? 0.88 : 1;
    this.head.scale.set(this.squash * size, size);
    this.head.y = 760 + (party ? -Math.abs(Math.sin(time * 6)) * 24 : 0);
    this.head.rotation = party ? Math.sin(time * 6) * 0.045 : mood === 'giggle' ? Math.sin(time * 38) * 0.008 : 0;

    // Whoever works on the face looks through the hair.
    const onFace = tool.active !== null && ['shadow', 'liner', 'mascara', 'blush', 'lipstick', 'pad', 'ring', 'stud', 'stencil', 'shaver'].includes(tool.active);
    const blowing = tool.working && tool.active === 'blower';
    this.model.locks.forEach((lock, i) => {
      const g = this.locks[i]!;
      if (!g.parent) return;
      const key = `${view}|${lock.length.toFixed(2)}|${lock.color}|${lock.paint}|${lock.dye.toFixed(1)}|${lock.wet.toFixed(1)}|${lock.dirt.toFixed(1)}|${lock.foam.toFixed(1)}|${lock.glossy}|${lock.hairdo}|${lock.roller}|${lock.pin}`;
      if (key !== this.lockKeys[i]) {
        this.lockKeys[i] = key;
        drawLock(g, this.model.look, lock, i, view);
        const root = lockPoint(this.model.look, lock, view, 0);
        g.pivot.set(root.x, root.y);
        g.position.set(root.x, root.y);
      }
      const root = g.pivot;
      const wind = blowing ? Math.max(0, 1 - Math.hypot(root.x - tool.x, root.y - tool.y) / 420) * 0.16 : 0;
      const twist = lock.work > 0 ? Math.sin(time * 40) * 0.05 : 0;
      g.rotation = Math.sin(time * 1.4 + i) * 0.006 + (party ? Math.sin(time * 12 + i) * 0.035 : 0) + wind * Math.sin(time * 26 + i * 2) + twist;
      const before = view !== 'back' && lock.row === 'top' && Math.abs(lock.angle) <= 62;
      g.alpha += ((onFace && before ? 0.3 : 1) - g.alpha) * 0.2;
    });
    for (const part of [this.skull, this.cap, this.stencil, this.beard, this.ears, this.brows, this.jewels]) part.visible = !this.bare;
    this.drawCap(view);
    if (this.bare) this.drawBones(time); else this.drawFace(state, view, time, dt);
    this.drawBeard(state, view);
    const key = `${view}|${JSON.stringify(this.model.jewels)}`;
    if (key !== this.jewelKey) {
      this.jewelKey = key;
      const g = this.jewels.clear();
      for (const spot of SPOTS) {
        const jewel = this.model.jewels[spot];
        const p = jewel && spotPoint(this.model.look, spot, view);
        if (jewel && p) drawJewel(g, jewel, p.x, p.y, spot.startsWith('ear') ? 1.35 : 1);
      }
    }
  }

  private turn(view: View): void {
    if (this.shown) this.squash = 0.12;
    this.shown = view;
    const order = this.model.locks.map((lock, i) => ({ lock, i })).filter(({ lock }) => isSeen(lock, view)).sort((a, b) => lockOrder(a.lock, view) - lockOrder(b.lock, view));
    this.behind.removeChildren();
    this.hair.removeChildren();
    for (const { lock, i } of order) (facing(lock.angle, view) < 0.02 && lock.row !== 'top' ? this.behind : this.hair).addChild(this.locks[i]!);
    this.drawBody(view);
    this.drawSkull(view);
  }

  private drawBody(view: View): void {
    const g = this.body.clear();
    const { look } = this.model;
    const wide = (isChild(look.kind) ? 0.8 : 1) * (view === 'left' || view === 'right' ? 0.82 : 1);
    const cape = this.gown ? 0x9fe0ff : CAPES.find((c, i) => i >= look.variant && Math.abs(c - look.background) > 0x20000) ?? CAPES[1];
    const back = view === 'left' ? -44 : view === 'right' ? 44 : 0;
    inkShape(g, [[back - 92, 640], [back + 92, 640], [104, 830], [-104, 830]], { fill: shadeOf(look.skin, 0.26), line: 7 });
    const bell = smooth([[-104, 800], [0, 822], [104, 800], [330 * wide, 850], [470 * wide, 940], [560 * wide, 1160], [-560 * wide, 1160], [-470 * wide, 940], [-330 * wide, 850]], true, 6);
    inkShape(g, bell, { fill: cape, line: 9, shade: true, lit: 0.95 });
    for (const [x, y] of [[-330, 930], [-190, 890], [-60, 930], [80, 890], [210, 940], [340, 910]] as const) {
      if (this.gown) {
        g.poly(flat(starPoly(x * wide, y, 5, 18, 8, x))).fill(0xffffff);
        continue;
      }
      // Tiny scissors as a pattern.
      for (const s of [-1, 1]) {
        inkStroke(g, [[x * wide - s * 9, y + 15], [x * wide, y], [x * wide + s * 15, y - 25]], 8, 0xffffff, 0.4);
        g.circle(x * wide - s * 13, y + 20, 7).stroke({ color: 0xffffff, width: 4 });
      }
    }
    inkShape(g, wonkyBox(-112, 786, 224, 34, 15, 3), { fill: 0xffffff, line: 7 });
  }

  private drawSkull(view: View): void {
    const { look } = this.model;
    const { skin, shape } = look;
    const g = this.skull.clear();
    const ears = this.ears.clear();
    const chin = 742 + shape.chin * 0.7;
    let outline: Pt[];
    if (view === 'front' || view === 'back') {
      const half = (side: 1 | -1): Pt[] => {
        const cheek = shape.cheeks[(side > 0) === (view === 'front') ? 1 : 0];
        const top = [10, 32, 55, 78].map((a): Pt => [Math.sin((a * Math.PI) / 180) * 268, SKULL.y - Math.cos((a * Math.PI) / 180) * 212]);
        // From behind there is no chin, the head runs into the neck.
        const low = view === 'back' ? ([[266, 420], [252, 500], [212, 580], [158, 650], [118, 705]] as Pt[]) : [420, 520, 600, 670].map((y): Pt => [jawAt(look, y) * (1 + (cheek - 1) * 0.7), y]);
        return [...top, ...low, view === 'back' ? [90, 752] as Pt : [100 * shape.jaw, chin - 8] as Pt].map(([x, y]) => {
          const p = leaned(look, view, x * side, y);
          return [p.x + (Math.max(0, y - 600) / 150) * shape.chinShift * 0.6 * (view === 'front' ? 1 : -1), p.y];
        });
      };
      outline = smooth([...half(1), ...half(-1).reverse()], true, 7);
    } else {
      const f = view === 'left' ? 1 : -1;
      const half = jawAt(look, 700);
      outline = smooth(([[0, 118], [150, 142], [240, 214], [268, 300], [250, 372], [258, 470], [254, 540], [246, 610], [half + 34, 690], [half - 20, chin], [40, chin - 16], [-70, 690], [-170, 610], [-236, 480], [-272, 350], [-240, 214], [-140, 140]] as Pt[]).map(([x, y]): Pt => [x * f, y]), true, 7);
    }
    inkShape(g, outline, { fill: skin, line: 9, shade: true, lit: 0.94, anchor: [0.3, 0.3] });
    const ear = (x: number, y: number, side: number, size: number): void => {
      if (size <= 0) return;
      const grow = (pts: readonly Pt[]): Pt[] => pts.map(([a, b]): Pt => [x + a * side * size, y + b * size]);
      inkShape(ears, grow(smooth([[-22, -30], [22, -74], [70, -44], [62, 34], [10, 66], [-14, 40]], true, 7)), { fill: skin, line: 7, shade: true, lit: 0.82, anchor: [0.3, 0.2] });
      inkStroke(ears, grow([[12, -36], [42, -20], [22, 6], [28, 30]]), 8, shadeOf(skin, 0.55));
    };
    const { ears: size } = shape;
    const fit = (v: number): number => (v === 0 ? 0 : 0.72 + v * 0.3);
    if (view === 'front' || view === 'back') for (const s of [-1, 1] as const) {
      const p = leaned(look, view, s * 270, 418);
      ear(p.x, p.y, s, fit(size[(s > 0) === (view === 'front') ? 1 : 0]));
    } else ear(view === 'left' ? -30 : 30, 420, view === 'left' ? -1 : 1, fit(size[view === 'left' ? 0 : 1]) * 1.12);
    if (view === 'back') for (const s of [-1, 1]) inkStroke(g, [[s * 44, 640], [s * 36, 690], [s * 42, 730]], 8, shadeOf(skin, 0.5), 0.2);
  }

  /** Shadow under the hair and stubble, so no skin shines through. */
  private drawCap(view: View): void {
    const { look, locks } = this.model;
    const key = `${view}|${locks.map((l) => (l.length > CROPPED ? 'h' : l.length.toFixed(2)) + l.color).join()}`;
    if (key === this.capKey) return;
    this.capKey = key;
    const g = this.cap.clear();
    const seen = locks.map((lock, i) => ({ lock, i })).filter(({ lock }) => lock.length > 0.005 && facing(lock.angle, view) > -0.12);
    const patch = (lock: Lock, s: number, ink: boolean, off = 0): void => {
      const p = lockPoint(look, off ? { angle: lock.angle + off, row: lock.row } : lock, view, s);
      const flatness = Math.max(0.3, facing(lock.angle, view));
      const cropped = lock.length <= CROPPED;
      if (ink && cropped) return;
      const more = ink ? 6 : 0;
      const fill = ink ? INK : cropped ? mix(look.skin, lock.color, 0.34 + lock.length * 3) : shadeOf(lock.color, 0.3);
      // Towards the rim patches get narrower, so they stay on the skull.
      const inwards = p.x - Math.sign(p.x) * (1 - flatness) * 22;
      g.poly(flat(ellipse(inwards, p.y, 24 + 36 * flatness + more, 44 + more, 16))).fill(fill);
    };
    for (const ink of [true, false]) {
      for (const { lock } of seen) if (lock.row === 'top') patch(lock, -52, ink);
      for (const { lock } of seen) for (const s of lock.row === 'side' ? [0, 60, 120, 180, 235] : lock.row === 'nape' ? [0, 45] : [0, 50, 100]) {
        patch(lock, s, ink);
        // Cropped areas get a calm edge.
        if (!ink && lock.length <= CROPPED) for (const off of [-7, 7]) patch(lock, s, false, off);
      }
    }
    for (const { lock, i } of seen) if (lock.length <= CROPPED) for (let k = 0; k < 10; k++) {
      const p = lockPoint(look, { angle: lock.angle + ((k * 37 + i * 11) % 19) - 9, row: lock.row }, view, (k * 29 + i * 5) % (lock.row === 'side' ? 200 : lock.row === 'nape' ? 70 : 110));
      const long = 4 + lock.length * 190;
      if (Math.abs(p.x) < 276) inkStroke(g, [[p.x, p.y], [p.x + 1, p.y + long * 0.5], [p.x + 2, p.y + long]], 5, shadeOf(lock.color, 0.5), 0.5);
    }
    const bald = locks.filter((l) => l.row === 'top' && l.length < 0.01 && facing(l.angle, view) > 0.3).length;
    if (bald > 4) inkStroke(g, [[-120, 196], [-70, 158], [6, 146]], 24, mix(look.skin, 0xffffff, 0.75), 0.1);
  }

  /** A cheerful skull that belongs to this hair. */
  private drawBones(time: number): void {
    const g = this.face.clear();
    const chatter = Math.max(0, Math.sin(time * 11)) * 12;
    inkShape(g, smooth([[-150, 560], [150, 560], [136, 690 + chatter], [60, 742 + chatter], [-60, 742 + chatter], [-136, 690 + chatter]], true, 7), { fill: 0xfff6dc, line: 9, shade: 0xd9cba4, lit: 0.92 });
    inkShape(g, smooth([[0, 118], [170, 160], [262, 300], [236, 450], [170, 540], [120, 610], [-120, 610], [-170, 540], [-236, 450], [-262, 300], [-170, 160]], true, 8), { fill: 0xfff6dc, line: 11, shade: 0xd9cba4, lit: 0.94 });
    for (const s of [-1, 1]) {
      const [x, y] = [s * 104, 350];
      g.poly(flat(ellipse(x, y, 74, 80, 30))).fill(INK);
      const near = 6 * Math.sin(time * 1.3);
      g.circle(x + near, y + 6, 24).fill(0xffffff).circle(x + near + 5, y + 9, 10).fill(this.model.look.eyeColor);
    }
    g.poly([-24, 476, 0, 432, 24, 476, 0, 466]).fill(INK);
    for (let i = -3; i < 4; i++) { inkShape(g, wonkyBox(i * 30 - 13, 562, 26, 40, 7, 1), { fill: 0xffffff, line: 5 }); inkShape(g, wonkyBox(i * 28 - 12, 616 + chatter, 24, 34, 7, 1), { fill: 0xffffff, line: 5 }); }
  }

  private drawFace(state: ReadonlySalonState, view: View, time: number, dt: number): void {
    const { look } = this.model;
    const { skin } = look;
    const g = this.face.clear();
    const b = this.brows.clear();
    if (view === 'back') return;
    const { mood, tool } = state;
    const front = view === 'front';
    const f = view === 'left' ? 1 : -1;
    const goal: Pt = tool.active ? [tool.x, tool.y] : [Math.sin(time * 0.6) * 260, 420 + Math.cos(time * 0.43) * 160];
    const ease = 1 - Math.exp(-dt * 11);
    this.gaze = [this.gaze[0] + (goal[0] - this.gaze[0]) * ease, this.gaze[1] + (goal[1] - this.gaze[1]) * ease];

    // Cheeks
    for (const [i, part] of [[0, 'cheekLeft'], [1, 'cheekRight']] as const) {
      const box = partBox(look, part, view);
      const paint = this.model.cheeks[i];
      if (!box) continue;
      g.poly(flat(ellipse(box.x, box.y, 44, 29))).fill(mix(skin, 0xff2f62, mood === 'giggle' || mood === 'happy' ? 0.45 : 0.24));
      if (paint.amount > 0) g.poly(flat(ellipse(box.x, box.y, box.rx, box.ry))).fill({ color: paint.color, alpha: paint.amount * 0.85 });
      if (isChild(look.kind)) for (const [x, y] of [[-20, -8], [0, 6], [19, -9]] as const) g.circle(box.x + x, box.y + y, 4).fill(shadeOf(skin, 0.55));
    }
    if (!this.mouthless) this.drawMouth(g, mood, view, time);
    const { shifts, tight, browless } = (front ? this.warp : null) ?? { shifts: STAY, tight: 0, browless: false };
    if (look.shape.nose > 0) this.drawNose(g, front ? 0 : f, shifts[2]);

    eyeBoxes(look).forEach((_, i) => {
      const box = partBox(look, i ? 'eyeRight' : 'eyeLeft', view);
      if (!box) return;
      const paint = this.model.eyes[i as 0 | 1];
      const s = front ? (i ? 1 : -1) : -f;
      const wide = mood === 'shocked' ? 1.18 : 1 + tight * 0.12;
      const [cx, cy] = [box.x + shifts[i]![0], box.y + shifts[i]![1]];
      const [rx, ry] = [box.rx * wide, box.ry * wide];
      const lid = mix(shadeOf(skin, 0.16), paint.shadow.color, paint.shadow.amount);
      if (paint.shadow.amount > 0.02) g.poly(flat(ellipse(cx, cy - 11, rx + 14, ry + 10))).fill({ color: paint.shadow.color, alpha: paint.shadow.amount });
      const lash = look.kind === 'girl' || look.kind === 'woman' ? 0.25 : 0;
      const closed = mood === 'wet';
      const hurt = mood === 'pain';
      const laughing = mood === 'happy' || mood === 'giggle';
      if (laughing) {
        inkStroke(g, [[cx - rx * 0.95, cy + 24], [cx - rx * 0.5, cy + 24 - ry * 0.8], [cx + rx * 0.5, cy + 24 - ry * 0.8], [cx + rx * 0.95, cy + 24]], 22 + paint.liner * 8, INK, 0.4);
      } else if (hurt) {
        // Squeezed shut, with a tear
        const inner = front ? -s : f;
        for (const d of [-1, 1]) inkStroke(g, [[cx - inner * rx * 0.85, cy + d * ry * 0.52], [cx, cy + d * ry * 0.2], [cx + inner * rx * 0.75, cy]], 20, INK, 0.45);
        const run = (time * 1.4 + i * 0.4) % 1;
        const [tx, ty] = [cx - inner * rx * 0.7, cy + ry * 0.55 + run * 90];
        inkShape(g, smooth([[tx, ty - 24], [tx + 14, ty + 3], [tx, ty + 15], [tx - 14, ty + 3]], true, 5), { fill: 0x7fdcff, line: 4 });
      } else if (closed) {
        inkShape(g, ellipse(cx, cy, rx * 0.95, ry * 0.86), { fill: lid, line: 5 });
        inkStroke(g, [[cx - rx * 0.8, cy - 12], [cx, cy + 14], [cx + rx * 0.8, cy - 8]], 16, INK, 0.4);
        for (const d of [-1, 1]) inkStroke(g, [[cx + d * 14, cy + 6], [cx + d * 32, cy + 26]], 8, INK, 0.3);
      } else {
        inkShape(g, ellipse(cx, cy, rx, ry), { fill: 0xffffff, line: 7 + paint.liner * 6, shade: 0xcfd8fb, lit: 0.9, anchor: [0.4, 0.75] });
        const iris = mood === 'shocked' ? 14 : 28;
        const dx = Math.max(-1, Math.min(1, (this.gaze[0] - cx) / 200));
        const dy = Math.max(-1, Math.min(1, (this.gaze[1] - cy) / 260));
        const [ix, iy] = [cx + dx * Math.max(2, rx - iris - 8) + (front ? 0 : f * 5), cy + dy * (ry - iris - 10)];
        g.ellipse(ix, iy, (iris + 4) * (front ? 1 : 0.82), iris + 4).fill(INK).ellipse(ix, iy, iris * (front ? 1 : 0.82), iris).fill(look.eyeColor).circle(ix, iy, iris * 0.5).fill(INK);
        g.circle(ix - iris * 0.35, iy - iris * 0.4, iris * 0.32).fill(0xffffff);
        const blink = Math.max(0, 1 - Math.abs(((time + i * 0.03) % 4.3) - 0.1) * 11);
        const cover = mood === 'shocked' ? 0 : Math.max(blink, (look.eyeShape === 'droopy' ? 0.36 : 0.24) * (1 - tight));
        if (cover > 0.02) {
          const edge = cy - ry + cover * 2 * ry;
          const slant = look.eyeShape === 'droopy' ? 14 * s : 0;
          const line = (x: number): number => edge + ((x - cx) / rx) * slant + 7 * (1 - ((x - cx) / rx) ** 2);
          g.poly(flat(ellipse(cx, cy, rx, ry, 40).map(([x, y]): Pt => [x, Math.min(y, line(x))]))).fill(lid);
          const chord = Math.sqrt(Math.max(0, 1 - ((edge - cy) / ry) ** 2)) * rx + 5;
          inkStroke(g, [-1, -0.4, 0.4, 1].map((t): Pt => [cx + t * chord, line(cx + t * chord * 0.95)]), 9 + paint.liner * 9, INK, 0.6);
          if (paint.liner > 0.3) inkStroke(g, [[cx + s * chord * 0.8, line(cx + s * chord * 0.8)], [cx + s * (chord + 14), edge - 10], [cx + s * (chord + 34 * paint.liner), edge - 30 * paint.liner]], 15, INK, 0.2);
        }
      }
      const lashes = Math.max(lash, paint.mascara);
      if (lashes > 0.05) for (const [a, len] of [[-1.25, 30], [-0.95, 36], [-0.65, 40], [-0.35, 36]] as const) {
        const [bx, by] = [cx + s * Math.cos(a) * rx, cy + Math.sin(a) * ry * (laughing ? 0.6 : 1)];
        const l = len * lashes * 1.25;
        inkStroke(g, [[bx, by], [bx + s * l * 0.6, by - l * 0.5], [bx + s * l * 0.85, by - l]], 8 + lashes * 5, INK, 0.2);
      }
      const lift = hurt ? 26 : mood === 'shocked' ? -30 : laughing ? -18 : 0;
      if (browless) return;
      const by = cy - ry - 22 + lift - tight * 46;
      const k = front ? 1 : 0.7;
      const thick = { arch: 26, bushy: 42, thin: 13, mono: 30, zigzag: 24 }[look.brows];
      const brow: Pt[] = look.brows === 'zigzag'
        ? [[cx - s * 56 * k, by + 4], [cx - s * 28 * k, by - 18], [cx, by], [cx + s * 28 * k, by - 18], [cx + s * 60 * k, by + 6]]
        : [[cx - s * 54 * k, by + 4], [cx - s * 8 * k, by - 15], [cx + s * 34 * k, by - 13], [cx + s * 64 * k, by + 10]];
      inkStroke(b, brow, thick + 11, INK, 0.5);
      inkStroke(b, brow, thick, mix(look.browColor, 0xffffff, 0.28), 0.45);
    });
  }

  private drawNose(g: Graphics, f: number, [sx, sy]: Pt): void {
    const { look } = this.model;
    const fill = mix(look.skin, 0xff4a55, 0.24);
    const big = look.shape.nose * (look.kind === 'woman' ? 0.88 : 1);
    if (f === 0) {
      const tilt = look.shape.noseTilt * 0.5;
      const pts: Pt[] = [[-6, 352], [18, 376], [30, 412], [52, 440], [38, 466], [4, 460], [-34, 468], [-50, 442], [-26, 414], [-20, 380]];
      const lean = leaned(look, 'front', 0, 415);
      const p = { x: lean.x + sx, y: 415 + sy };
      inkShape(g, smooth(pts.map(([x, y]): Pt => [p.x + x * big + (y - 415) * -tilt, p.y + (y - 415) * big]), true, 6), { fill, line: 7, shade: true, lit: 0.82, anchor: [0.35, 0.45] });
      g.ellipse(p.x - 12 * big, p.y + 9, 9, 13).fill(mix(fill, 0xffffff, 0.75));
      g.ellipse(p.x - 22 * big, p.y + 41 * big, 7, 4.5).ellipse(p.x + 24 * big, p.y + 39 * big, 7, 4.5).fill(INK);
      return;
    }
    // In profile the nose may finally show what it has got.
    const pts: Pt[] = [[238, 360], [262, 372], [290 + 24 * big, 410], [306 + 34 * big, 438], [290 + 26 * big, 466], [256, 470], [236, 440]];
    inkShape(g, smooth(pts.map(([x, y]): Pt => [x * f, y]), true, 6), { fill, line: 7, shade: true, lit: 0.84, anchor: [0.4, 0.3] });
    g.ellipse(f * 268, 456, 8, 5).fill(INK);
    g.ellipse(f * (292 + 22 * big), 424, 8, 11).fill(mix(fill, 0xffffff, 0.75));
  }

  private drawMouth(g: Graphics, mood: SalonMood, view: View, time: number): void {
    const { look, lips } = this.model;
    const color = mix(mix(look.skin, 0xe0455f, 0.5), lips.color, lips.amount);
    const front = view === 'front';
    const f = view === 'left' ? 1 : -1;
    const tilt = look.shape.mouthTilt;
    const [x0, k] = front ? [0, 1] : [f * 214, 0.5];
    const [mx, my] = (front && this.warp?.shifts[3]) || [0, 0];
    const tight = front ? this.warp?.tight ?? 0 : 0;
    // Pulled from behind, a mouth gets wide and its corners rise.
    const at = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]): Pt => [x0 + mx + x * k * (1 + tight * 0.45), 566 + my + y - (x / 100) ** 2 * tight * 48 + x * tilt * (front ? 1 : 0)]);
    if (mood === 'pain') {
      // Clenched teeth
      inkShape(g, at(smooth([[-104, -30], [0, -20], [104, -34], [112, 8], [96, 40], [0, 32], [-98, 42], [-112, 6]], true, 6)), { fill: color, line: 7 });
      inkShape(g, at([[-88, -16], [0, -8], [88, -19], [92, 24], [0, 18], [-86, 27]]), { fill: 0xffffff, line: 4 });
      inkStroke(g, at([[-88, 5], [0, 5], [90, 3]]), 6, INK, 0.7);
      for (const x of [-58, -29, 0, 29, 58]) inkStroke(g, at([[x, -11], [x, 6], [x, 20]]), 5, INK, 0.7);
    } else if (mood === 'shocked' || mood === 'wet') {
      inkShape(g, at(ellipse(0, 4, 40, 34)), { fill: color, line: 7 });
      g.poly(flat(at(ellipse(0, 6, 25, 20)))).fill(0x3a0626);
    } else if (mood === 'happy' || mood === 'giggle') {
      const open = mood === 'giggle' ? 40 + Math.sin(time * 30) * 6 : 54;
      inkShape(g, at(smooth([[-112, -20], [-50, -8], [0, -4], [54, -10], [114, -24], [84, open * 0.8], [0, open + 14], [-80, open * 0.8]], true, 6)), { fill: color, line: 7 });
      g.poly(flat(at(smooth([[-90, -6], [0, 8], [92, -9], [66, open * 0.66], [0, open - 2], [-62, open * 0.66]], true, 6)))).fill(0x3a0626);
      g.poly(flat(at([[-78, -2], [0, 9], [80, -5], [70, 16], [0, 25], [-68, 17]]))).fill(0xffffff);
      g.poly(flat(at(ellipse(4, open - 13, 34, 12)))).fill(0xff5f8a);
    } else if (tight > 0.25) {
      // Pulled so far that all the teeth come out
      const open = 16 + tight * 22;
      inkShape(g, at(smooth([[-100, -14], [-40, -20], [0, -16], [40, -20], [100, -16], [70, open], [0, open + 12], [-70, open]], true, 6)), { fill: color, line: 7 });
      inkShape(g, at(smooth([[-84, -6], [0, -4], [84, -8], [60, open - 8], [0, open], [-60, open - 8]], true, 6)), { fill: 0xffffff, line: 4 });
      for (const x of [-52, -26, 0, 26, 52]) inkStroke(g, at([[x, -4], [x, open * 0.4], [x, open - 6]]), 5, INK, 0.6);
    } else {
      inkShape(g, at(smooth([[-94, -8], [-40, -24], [0, -15], [42, -25], [96, -12], [54, 24], [0, 34], [-50, 25]], true, 6)), { fill: color, line: 6, shade: true, lit: 0.86 });
      inkStroke(g, at([[-92, -8], [-34, 4], [36, 4], [98, -14]]), 9, INK, 0.3);
      if (lips.amount > 0.3) g.poly(flat(at(ellipse(-24, 15, 16, 5)))).fill({ color: 0xffffff, alpha: lips.amount * 0.75 });
    }
  }

  private drawBeard(state: ReadonlySalonState, view: View): void {
    const { look, beard, beardColor } = this.model;
    const key = `${view}|${beardColor}|${state.stencil}|${state.mood === 'happy' || state.mood === 'giggle'}|${beard.map((t) => t.length.toFixed(1)).join('')}`;
    if (key === this.beardKey) return;
    this.beardKey = key;
    const s = this.stencil.clear();
    const { stencil } = state;
    if (stencil) {
      const spots = beard.filter((t) => inShape(stencil, t)).map((t) => tuftPoint(look, t, view)).filter((p) => p !== null);
      for (const [r, color] of [[47, INK], [41, 0x5fd0ff], [30, INK], [26, look.skin]] as const) for (const p of spots) s.ellipse(p.x, p.y + 8, r, r).fill(color);
    }
    const g = this.beard.clear();
    const tufts = beard.map((t, i) => ({ t, i, p: tuftPoint(look, t, view) })).filter((e) => e.p && e.t.length > 0).sort((a, b) => b.t.y - a.t.y);
    for (const { t, p, i } of tufts) if (t.length < 0.15) for (const d of [-9, 6]) g.circle(p!.x + d, p!.y + ((i * 7) % 11) - 5, 3).fill({ color: INK, alpha: 0.5 });
    // From the side the rows lie further apart.
    const stretch = view === 'front' ? 1 : 1.35;
    const shape = ({ t, p, i }: (typeof tufts)[number], more: number): Pt[] => {
      const w = (13 + t.length * 14) * stretch + more;
      const h = 16 + t.length * 26 + more;
      const lean = ((i * 5) % 7) - 3 + p!.x * 0.03;
      return [[p!.x - w, p!.y - 6], [p!.x - w * 0.6, p!.y - 19 - more], [p!.x + w * 0.6, p!.y - 19 - more], [p!.x + w, p!.y - 6], [p!.x + w * 0.55 + lean, p!.y + h * 0.6], [p!.x + lean, p!.y + h], [p!.x - w * 0.5 + lean, p!.y + h * 0.55]];
    };
    const full = tufts.filter((e) => e.t.length >= 0.15);
    for (const e of full) g.poly(flat(shape(e, 6))).fill(INK).ellipse(e.p!.x, e.p!.y, (18 + 8 * e.t.length) * stretch + 6, 30).fill(INK);
    // One dense mass; the tufts only fray its edge.
    for (const e of full) g.ellipse(e.p!.x, e.p!.y, (18 + 8 * e.t.length) * stretch, 24).fill(beardColor);
    for (const e of full) g.poly(flat(shape(e, 0))).fill(shadeOf(beardColor, e.i % 3 === 0 ? 0.12 : 0));
    for (const { p, i } of full) if (i % 2) inkStroke(g, moved([[-5, -6], [-3, 6], [2, 18]], p!.x, p!.y), 6, shadeOf(beardColor, 0.5), 0.2);
  }
}

/** Order in which the head shows itself at the party. */
export const PARADE: readonly View[] = ['front', 'right', 'back', 'left'];
