import { Container, Graphics } from 'pixi.js';
import { type Greeting, type GreetingId, PULL_OFF } from '../core/greetings';
import { type Look, eyeBoxes } from '../core/look';
import { INK, type Pt, ellipse, inkShape, inkStroke, smooth, starPoly } from './ink';

const HATS: readonly ((g: Graphics) => void)[] = [
  // Woolly hat, two sizes too big.
  (g) => {
    inkShape(g, smooth([[-300, 226], [-312, 96], [-200, -22], [-20, -58], [180, -30], [306, 86], [302, 226]], true, 7), { fill: 0x2fb8ff, line: 10, shade: true, lit: 0.9 });
    for (const [y, color] of [[44, 0xffd21f], [112, 0xff4f8b]] as const) {
      const zigzag = Array.from({ length: 13 }, (_, i): Pt => [-252 + i * 42, y + (i % 2 ? 22 : -14)]);
      inkStroke(g, zigzag, 24, color, 0.8);
    }
    inkShape(g, smooth([[-322, 158], [0, 126], [322, 158], [330, 244], [0, 212], [-330, 244]], true, 7), { fill: 0xff4f8b, line: 9, shade: true, lit: 0.85 });
    for (let x = -276; x <= 276; x += 46) inkStroke(g, [[x, 160 - 22 * (1 - (x / 300) ** 2)], [x * 1.02, 224 - 22 * (1 - (x / 300) ** 2)]], 7, INK, 0.4);
    inkShape(g, starPoly(-60, -66, 13, 78, 58, 0.3), { fill: 0xffffff, line: 8, shade: true, lit: 0.8 });
  },
  // Cooking pot with a noodle.
  (g) => {
    inkShape(g, [[-392, 60], [-286, 44], [-286, 96], [-392, 104]], { fill: 0x3a2f55, line: 9 });
    inkShape(g, [[392, 80], [286, 58], [286, 110], [392, 126]], { fill: 0x3a2f55, line: 9 });
    inkShape(g, smooth([[-292, 222], [-300, -20], [-262, -46], [262, -34], [302, -8], [292, 226], [0, 198]], true, 4), { fill: 0xb9c5de, line: 10, shade: true, lit: 0.88 });
    inkStroke(g, [[-236, -2], [-230, 150]], 20, 0xffffff, 0.2);
    inkShape(g, smooth([[-318, 184], [0, 158], [318, 188], [324, 240], [0, 208], [-324, 236]], true, 6), { fill: 0x8f9dc0, line: 9 });
    for (const [width, color] of [[26, INK], [14, 0xffd766]] as const) inkStroke(g, [[96, 176], [112, 240], [82, 282], [120, 322]], width, color, 0.9);
  },
  // Traffic cone.
  (g) => {
    inkShape(g, [[-206, 210], [-64, -84], [44, -92], [222, 204]], { fill: 0xff7a1f, line: 10, shade: true, lit: 0.84 });
    inkShape(g, [[-160, 114], [-116, 24], [104, 16], [160, 104]], { fill: 0xffffff, line: 7, shade: true, lit: 0.84 });
    inkShape(g, smooth([[-330, 184], [0, 164], [336, 176], [348, 236], [0, 232], [-342, 246]], true, 4), { fill: 0xe85a10, line: 10, shade: true, lit: 0.85 });
  },
];

/** Hats are squashed towards the brim so their tops stay on the screen, and sit a bit too low. */
const HAT_HEIGHT = 0.7;
const HAT_DROP = 240 * (1 - HAT_HEIGHT) + 14;

const LENS = 0x2a1c44;
function drawShades(g: Graphics, look: Look, style: number): void {
  const eyes = eyeBoxes(look);
  const [a, b] = [eyes[0]!, eyes[1]!];
  inkStroke(g, [[-280, 330], [a.x, a.y - 12], [b.x, b.y - 12], [280, 330]], 26, INK, 1);
  for (const e of eyes) {
    const r = Math.max(e.rx, e.ry) + 30;
    const frame = [0xff3d8b, 0xffd21f, 0x5ce05c][style]!;
    const outline = (k: number): Pt[] =>
      style === 0 ? smooth(([[0, 1.05], [-1.1, 0.1], [-0.95, -0.75], [-0.35, -0.85], [0, -0.45], [0.35, -0.85], [0.95, -0.75], [1.1, 0.1]] as Pt[]).map(([x, y]): Pt => [e.x + x * r * k, e.y + y * r * k]), true, 6)
      : style === 1 ? starPoly(e.x, e.y, 5, r * 1.45 * k, r * 0.82 * k, 0.1)
      : ellipse(e.x, e.y, r * 1.1 * k, r * 0.86 * k);
    inkShape(g, outline(1.05), { fill: frame, line: 9, shade: true, lit: 0.85 });
    inkShape(g, outline(0.74), { fill: LENS, line: 5, shade: 0x5a3f8f, lit: 0.75 });
    inkStroke(g, [[e.x - r * 0.35, e.y + r * 0.1], [e.x + r * 0.05, e.y - r * 0.35]], 11, 0xffffff, 0.3);
  }
}

/** Hat and glasses on the head, and the bird that lives under the hat. */
export class GreetingView {
  readonly view = new Container();
  private readonly items = new Map<GreetingId, { g: Graphics; flight: { vx: number; vy: number; age: number } | null }>();
  private readonly bird = new Graphics();
  private birdAge = -1;
  private tug = 0;

  constructor(private readonly look: Look) {
    this.bird.visible = false;
    this.view.addChild(this.bird);
  }

  /** The hat is still on, so the hair is squashed. */
  hatted = false;

  bump(): void {
    this.tug = 1;
  }

  release(id: GreetingId, pull: Pt): void {
    const item = this.items.get(id);
    if (!item) return;
    const d = Math.hypot(pull[0], pull[1]);
    const [x, y] = d > 1 ? [pull[0] / d, pull[1] / d] : [0.6, -0.8];
    item.flight = { vx: x * 1100, vy: y * 800 - 500, age: 0 };
    if (id === 'hat') this.birdAge = 0;
  }

  update(greetings: readonly Greeting[], time: number, dt: number): void {
    this.tug *= Math.exp(-dt * 6);
    this.hatted = greetings.some((g) => g.id === 'hat' && !g.done);
    for (const { id, style, pull, progress, done } of greetings) {
      if (id !== 'hat' && id !== 'shades') continue;
      let item = this.items.get(id);
      if (!item) {
        if (done) continue;
        item = { g: new Graphics(), flight: null };
        if (id === 'hat') {
          HATS[style]!(item.g);
          item.g.scale.y = HAT_HEIGHT;
          item.g.y = HAT_DROP;
        }
        else drawShades(item.g, this.look, style);
        this.items.set(id, item);
        this.view.addChild(item.g);
      }
      const { g, flight } = item;
      if (flight) {
        flight.age += dt;
        flight.vy += 1900 * dt;
        g.x += flight.vx * dt;
        g.y += flight.vy * dt;
        g.rotation += dt * 4 * Math.sign(flight.vx || 1);
        g.visible = flight.age < 1.4;
        continue;
      }
      // A hop now and then shows that it is loose.
      const beat = (time + (id === 'hat' ? 0 : 1.6)) % 3.2;
      const hop = beat < 0.7 ? Math.abs(Math.sin((beat / 0.7) * Math.PI * 2)) * (1 - beat / 0.7) : 0;
      const strain = Math.min(1, Math.hypot(pull.x, pull.y) / PULL_OFF);
      g.position.set(pull.x * 0.75 + Math.sin(time * 70) * strain * 4, (id === 'hat' ? HAT_DROP : 0) + pull.y * 0.75 - progress * 40 + Math.sin(time * 1.4) * 2 - hop * 46);
      g.rotation = Math.sin(time * 0.9) * 0.012 + hop * 0.09 + this.tug * Math.sin(time * 34) * 0.05;
    }
    this.updateBird(time, dt);
  }

  private updateBird(time: number, dt: number): void {
    const g = this.bird.clear();
    this.bird.visible = this.birdAge >= 0 && this.birdAge < 2.6;
    if (!this.bird.visible) return;
    this.birdAge += dt;
    const fly = Math.max(0, this.birdAge - 0.9);
    const [x, y] = [-165 - fly * 420 + Math.sin(time * 5) * fly * 30, 150 - fly * 150];
    const flap = fly > 0 ? Math.sin(time * 34) * 46 : -6;
    inkShape(g, [[x + 40, y - 4], [x + 96, y - 26], [x + 88, y + 18]], { fill: 0xffb400, line: 6 });
    inkShape(g, ellipse(x, y, 58, 50), { fill: 0xffd21f, line: 7, shade: true, lit: 0.82 });
    inkShape(g, smooth([[x - 6, y], [x + 44, y - flap], [x + 60, y - flap * 0.5 + 16], [x + 18, y + 22]], true, 5), { fill: 0xffa21f, line: 6 });
    inkShape(g, [[x - 52, y - 8], [x - 96, y + 4], [x - 50, y + 16]], { fill: 0xff7a1f, line: 5 });
    for (const [dx, r] of [[-34, 14], [-4, 18]] as const) g.circle(x + dx, y - 26, r).fill(0xffffff).stroke({ color: INK, width: 5 }).circle(x + dx - 4, y - 24, 5).fill(INK);
  }
}
