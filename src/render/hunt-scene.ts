import { Container, Graphics } from 'pixi.js';
import { HUNT_GOALS, HUNT_SECONDS, type HuntEvent, type Item, LENS_REACH, LOOK_SECONDS, ROOM, type ReadonlyHuntState, type Thing } from '../core/hunt';
import type { Head } from '../core/salon-head';
import { shirtOf } from './body-art';
import { at, birds, limb } from './clinic-draw';
import { FinaleFrame } from './finale-frame';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';
import { drawGlasses } from './optics-draw';

export const HUNT_VERDICTS = ['Gut gesucht! Ein Stern.', 'Gefunden ist gefunden! Ein Stern.', 'Adlerauge! Zwei Sterne.', 'Du siehst alles! Drei Sterne!'] as const;
const WALLS = [0xffb3c8, 0x9fd8ff, 0xc9e89a, 0xffd59a, 0xcbb8ff] as const;
const COPIES = [[0, 0], [1, 0.2], [-0.9, 0.5], [0.2, -1], [-0.4, -0.8]] as const;

/** Furniture and pets, about 110 wide; the eyes, if any, are at (0, -8). */
export function drawThing(g: Graphics, thing: Thing): void {
  const eyes = (x = 0, y = -8, k = 1): void => { for (const s of [-1, 1]) g.circle(x + s * 15 * k, y, 9 * k).fill(0xffffff).stroke({ color: INK, width: 4 }).circle(x + s * 15 * k, y + 1, 4 * k).fill(INK); };
  switch (thing) {
    case 'plant': for (const [a, b] of [[-46, -44], [0, -72], [46, -42], [-28, -66], [28, -64]] as const) inkShape(g, smooth([[0, 10], [a * 0.3 - 9, b * 0.5], [a, b], [a * 0.5 + 9, b * 0.4]], true, 5), { fill: 0x5cc046, line: 5 }); inkShape(g, [[-34, 8], [34, 8], [24, 58], [-24, 58]], { fill: 0xe0703a, line: 7, shade: true, lit: 0.88 }); break;
    case 'cat': for (const s of [-1, 1]) inkShape(g, at([[s * 38, -20], [s * 38, -62], [s * 8, -42]], 0, 0), { fill: 0xffa53a, line: 6 }); inkShape(g, ellipse(0, 34, 40, 30, 24), { fill: 0xffa53a, line: 7, shade: true, lit: 0.88 }); inkShape(g, ellipse(0, -10, 46, 38, 28), { fill: 0xffa53a, line: 7, shade: true, lit: 0.88 }); eyes(); inkStroke(g, [[-8, 12], [0, 17], [8, 12]], 6, INK, 0.4); break;
    case 'lamp': inkShape(g, [[-22, -58], [22, -58], [48, 0], [-48, 0]], { fill: 0xffd21f, line: 7, shade: true, lit: 0.88 }); inkShape(g, wonkyBox(-6, 0, 12, 46, 3, 1), { fill: 0x4b3b7a, line: 5 }); inkShape(g, ellipse(0, 52, 34, 11, 20), { fill: 0x4b3b7a, line: 6 }); break;
    case 'teapot': inkStroke(g, [[40, -6], [70, -14], [74, -40]], 21, INK, 0.7); inkStroke(g, [[-42, -20], [-78, -8], [-44, 26]], 15, INK, 0.8); inkShape(g, ellipse(0, 6, 50, 42, 28), { fill: 0x57b8ff, line: 7, shade: true, lit: 0.86 }); inkShape(g, ellipse(0, -38, 25, 10, 18), { fill: 0xffffff, line: 5 }); g.circle(0, -52, 8).fill(0xff5fae).stroke({ color: INK, width: 4 }); break;
    case 'books': [[0xff5f5f, 46, 36], [0x3fbf9a, 52, 10], [0xffd21f, 42, -16], [0x9b59f0, 48, -42]].forEach(([c, w, y], i) => inkShape(g, wonkyBox(-w! + (i % 2) * 6, y! - 12, w! * 2, 24, 5, 2), { fill: c!, line: 6 })); break;
    case 'clock': inkShape(g, ellipse(0, 0, 54, 54, 34), { fill: 0xffffff, line: 9, shade: 0xc9d3f7, lit: 0.9 }); for (let i = 0; i < 12; i++) g.circle(Math.cos((i / 6) * Math.PI) * 42, Math.sin((i / 6) * Math.PI) * 42, 3).fill(INK); inkStroke(g, [[0, 0], [2, -16], [0, -34]], 9, INK, 0.8); inkStroke(g, [[0, 0], [12, 4], [25, 9]], 9, INK, 0.8); break;
    case 'fishbowl': g.poly(flat(ellipse(0, 0, 54, 50, 30))).fill(0xbfefff).stroke({ color: INK, width: 8 }); g.poly(flat(ellipse(0, 10, 46, 36, 28))).fill(0x57b8ff); inkShape(g, [[22, 8], [42, -8], [42, 24]], { fill: 0xff7a1a, line: 4 }); inkShape(g, ellipse(0, 8, 27, 18, 20), { fill: 0xff7a1a, line: 5 }); eyes(-8, 3, 0.5); break;
    case 'cake': inkShape(g, wonkyBox(-52, -6, 104, 56, 10, 2), { fill: 0xe0a060, line: 7, shade: true, lit: 0.9 }); inkShape(g, smooth([[-56, -10], [-40, -36], [40, -36], [56, -10], [40, 8], [22, -4], [2, 12], [-20, -2], [-40, 10]], true, 6), { fill: 0xff9ac4, line: 6 }); inkShape(g, ellipse(0, -46, 13, 13, 16), { fill: 0xe8174f, line: 5 }); break;
    case 'shoe': inkShape(g, smooth([[-54, -34], [-14, -38], [6, -4], [52, 8], [58, 36], [-54, 38]], true, 6), { fill: 0xff3d6e, line: 7, shade: true, lit: 0.88 }); inkShape(g, wonkyBox(-60, 32, 122, 17, 7, 1), { fill: 0xffffff, line: 6 }); for (let i = 0; i < 3; i++) inkStroke(g, [[-8 + i * 14, -20 + i * 9], [2 + i * 14, -26 + i * 9], [10 + i * 14, -22 + i * 9]], 6, 0xffffff, 0.6); break;
    default: inkShape(g, wonkyBox(-42, -52, 84, 58, 10, 2), { fill: 0x9fd8ff, line: 7, shade: true, lit: 0.9 }); inkShape(g, wonkyBox(-32, 6, 64, 44, 8, 2), { fill: 0xffd21f, line: 7 }); eyes(0, -26); inkStroke(g, [[-14, -4], [0, -4], [14, -4]], 6, INK, 0.8); inkStroke(g, [[0, -54], [2, -64], [0, -74]], 6, INK, 1); g.circle(0, -76, 7).fill(0xff3d3d);
  }
}
/** Where lost glasses sit on each thing. */
const PERCH: Partial<Record<Thing, Pt>> = { cat: [0, -8], robot: [0, -26], fishbowl: [-6, -34], clock: [0, -6], cake: [0, 20], shoe: [18, -2], books: [0, -56], lamp: [0, -28], teapot: [0, 2], plant: [0, 30] };

interface View { item: Item | null; box: Container; copies: Graphics[] }

/** A blurred room; near the lens everything gets clear. */
export class HuntScene extends FinaleFrame {
  private readonly wall = new Graphics();
  private readonly walker = new Graphics();
  private readonly slot = new Container();
  private readonly lens = new Graphics();
  private readonly game = new Container();
  private views: View[] = [];
  private roomKey = '';
  private seed = 0;

  constructor(width: number, compact: boolean) {
    super(width, compact, HUNT_VERDICTS);
    this.game.addChild(this.wall, this.walker, this.slot, this.lens);
    this.stage.addChild(this.game);
  }

  override seat(head: Head): void {
    super.seat(head);
    this.roomKey = '';
    this.seed++;
  }

  handle(event: HuntEvent, state: ReadonlyHuntState): void {
    switch (event.type) {
      case 'found': {
        const { x, y } = state.items[event.index]!;
        this.fx.burst('star', 16, x, y, { speed: 480, gravity: 150, life: 0.8 });
        this.say(event.left ? `Gefunden! Noch ${event.left === 1 ? 'eine' : event.left} in diesem Zimmer.` : 'Alle drei! Auf ins nächste Zimmer!', 1.8);
        break;
      }
      case 'newRoom': this.fx.burst('confetti', 24, 0, 420, { speed: 700, life: 1.2 }); break;
      case 'bumped': this.fx.burst('star', 7, event.x, 664, { speed: 300, life: 0.6 }); break;
      case 'finished': this.finish(event.stars); break;
    }
  }

  protected override trophy(g: Graphics, x: number, y: number, k: number): void {
    for (let i = 0; i < Math.min(3, this.score); i++) drawGlasses(g, { shape: i, color: i }, [x - 34 * k, y + (i * 34 - 40) * k], [x + 34 * k, y + (i * 34 - 40) * k], 25 * k, 0.6);
    inkShape(g, at(smooth([[-92, 34], [92, 30], [74, 84], [-74, 86]], true, 6), x, y, k), { fill: 0xb8703a, line: 7 * k, shade: true, lit: 0.9 });
  }

  /** Every thing is drawn once as a few faint copies; later they only move. */
  private furnish(s: ReadonlyHuntState): void {
    const key = `${this.seed}|${s.room}|${this.layout.width}`;
    if (key === this.roomKey) return;
    this.roomKey = key;
    const color = WALLS[s.room % WALLS.length]!;
    const half = this.layout.width / 2 + 60;
    const g = this.wall.clear();
    g.rect(-half, -200, half * 2, 1500).fill(color);
    for (let i = 0; i < 26; i++) { const x = -half + (i + 0.5) * ((half * 2) / 26); g.poly(flat(wonkyBox(x - 9, -200, 18, 1100, 4, 0))).fill(mix(color, 0xffffff, 0.24)); }
    g.rect(-half, 826, half * 2, 400).fill(mix(color, INK, 0.32));
    for (const y of [345, 550, 752]) inkShape(g, wonkyBox(-585, y, 1170, 21, 7, 2), { fill: 0xb8703a, line: 7 });
    for (const c of this.slot.removeChildren()) c.destroy({ children: true });
    this.views = s.items.map((item) => {
      const box = new Container();
      box.position.set(item.x, item.y);
      const copies = COPIES.map(() => {
        const copy = new Graphics();
        drawThing(copy, item.thing);
        const perch = PERCH[item.thing];
        if (item.glasses && perch) drawGlasses(copy, { shape: s.room % 3, color: item.thing === 'cake' || item.thing === 'shoe' || item.thing === 'plant' ? 1 : 0 }, [perch[0] - 19, perch[1]], [perch[0] + 19, perch[1]], 17, 0.5);
        return copy;
      });
      box.addChild(...copies);
      this.slot.addChild(box);
      return { item: item as Item, box, copies };
    });
  }

  private drawWalker(s: ReadonlyHuntState): void {
    const g = this.walker.clear();
    const { walker } = s;
    const { time } = this;
    const look = this.head?.look;
    if (!look) return;
    const [x, y] = [walker.x, 812];
    const dizzy = walker.dizzy > 0;
    const step = dizzy ? 0 : Math.sin(time * 9);
    const f = Math.sign(walker.speed) * (dizzy ? -1 : 1);
    for (const d of [-1, 1]) limb(g, [[x + d * 13, y - 20], [x + d * 15 + d * step * 17, y + 18]], 19, 0x4b3b7a, 5);
    inkShape(g, smooth([[x - 31, y - 82], [x + 31, y - 82], [x + 36, y - 12], [x - 36, y - 12]], true, 5), { fill: shirtOf(look), line: 6, shade: true, lit: 0.88 });
    // Arms stretched out into the fog
    for (const d of [0, 1]) limb(g, [[x + f * 14, y - 64 + d * 10], [x + f * (54 + step * 5), y - 70 + d * 16 + step * 4]], 15, look.skin, 5);
    inkShape(g, ellipse(x, y - 112, 36, 36, 26), { fill: look.skin, line: 6, shade: true, lit: 0.88 });
    inkShape(g, smooth([[x - 38, y - 116], [x - 30, y - 150], [x, y - 158], [x + 30, y - 150], [x + 38, y - 116], [x, y - 134]], true, 6), { fill: look.hairColor, line: 6 });
    for (const d of [-1, 1]) inkStroke(g, [[x + f * 9 + d * 12 - 7, y - 110], [x + f * 9 + d * 12, y - 107], [x + f * 9 + d * 12 + 7, y - 110]], 6, INK, 0.5);
    if (dizzy) { g.ellipse(x + f * 8, y - 92, 6, 7).fill(INK); birds(g, x, y - 166, 46, time, 2); } else inkStroke(g, [[x + f * 8 - 8, y - 93], [x + f * 8, y - 90], [x + f * 8 + 8, y - 94]], 5, INK, 0.5);
  }

  private drawLens(s: ReadonlyHuntState): void {
    const g = this.lens.clear();
    const { x, y } = s.lens;
    const r = 112;
    limb(g, [[x + 80, y + 82], [x + 142, y + 150]], 30, 0xff3d8b, 8);
    g.circle(x, y, r).fill({ color: 0xffffff, alpha: 0.16 }).stroke({ color: INK, width: 28 }).circle(x, y, r).stroke({ color: 0xffd21f, width: 15 });
    inkStroke(g, [[x - 72, y - 24], [x - 50, y - 62], [x - 10, y - 78]], 15, 0xffffff, 0.2);
    const item = s.look.index >= 0 ? s.items[s.look.index]! : null;
    // Something is being looked at; the ring closes only around glasses.
    if (item?.glasses && !item.found) { const part = Math.min(1, s.look.time / LOOK_SECONDS); g.moveTo(x, y - r).arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + part * Math.PI * 2 - 0.001).stroke({ color: 0x3fdc5a, width: 17 }); }
  }

  update(s: ReadonlyHuntState, dt: number): void {
    const done = s.phase === 'done';
    this.begin(dt, done);
    this.game.visible = !done;
    if (!done) {
      this.furnish(s);
      const { time } = this;
      const helped = time < this.helpUntil;
      for (const { item, box, copies } of this.views) {
        const far = Math.hypot(box.x - s.lens.x, box.y - s.lens.y);
        const blur = item?.found ? 0 : Math.max(0, Math.min(1, (far - LENS_REACH * 0.8) / 90));
        copies.forEach((copy, i) => {
          const [dx, dy] = COPIES[i]!;
          copy.position.set(dx * blur * 23, dy * blur * 23);
          copy.alpha = i === 0 ? 1 - blur * 0.72 : blur * 0.3;
          copy.visible = i === 0 || blur > 0.03;
        });
        box.scale.set(item?.found ? 1.12 + Math.sin(time * 8) * 0.04 : 1);
      }
      this.drawWalker(s);
      this.drawLens(s);
      const f = this.front;
      const next = helped ? s.items.find((item) => item.glasses && !item.found) : undefined;
      if (next) { const star = flat(starPoly(next.x, next.y, 14, 104 + Math.sin(time * 9) * 9, 84 + Math.sin(time * 9) * 9, time)); f.poly(star).stroke({ color: INK, width: 15 }).poly(star).stroke({ color: 0xffd21f, width: 8 }); }
      for (const item of s.items) if (item.found) inkStroke(f, [[item.x + 24, item.y + 34], [item.x + 40, item.y + 52], [item.x + 74, item.y + 8]], 23, INK, 0.7);
      for (const item of s.items) if (item.found) inkStroke(f, [[item.x + 26, item.y + 34], [item.x + 40, item.y + 48], [item.x + 72, item.y + 11]], 12, 0x3fdc5a, 0.7);
      this.progress(s.points, HUNT_GOALS[s.level], 1 - (s.time - s.since) / HUNT_SECONDS);
    }
    this.finishFrame(s.points, s.time - s.since < 5 ? 'Brillen-Alarm! Zieh die Lupe durchs Zimmer und such drei Brillen.' : 'Brille entdeckt? Dann halt die Lupe kurz still!');
  }
}
export const insideRoom = (x: number, y: number): boolean => x > ROOM.left - 80 && x < ROOM.right + 150 && y > ROOM.top - 50 && y < ROOM.bottom + 160;
/** The finger holds the handle, so it does not cover what the lens shows. */
export const LENS_AWAY = { x: -124, y: -136 } as const;
