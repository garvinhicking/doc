import { Container, Graphics } from 'pixi.js';
import { OBSTACLES, type Obstacle, type ObstacleId } from '../core/obstacles';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';

const GUM = 0xff7fc4;
const NOODLE = 0xffd766;

/** Whatever blocks the mouth. Origin is the middle of the closed mouth. */
export class ObstacleView {
  readonly view = new Container();
  private readonly item = new Graphics();
  private readonly live = new Graphics();
  private id: ObstacleId | null = null;
  private burst = false;
  private flight: { vx: number; vy: number; age: number } | null = null;
  private tug = 0;
  private strain = 0;
  private lastEnd: Pt = [40, 150];

  constructor(private readonly beardColor: number, private readonly skin: number) {
    this.view.position.set(0, 556);
    this.view.addChild(this.live, this.item);
  }

  bump(): void {
    this.tug = 1;
  }

  /** Pulled or flying, so it belongs in front of the face. */
  get loose(): boolean {
    return this.flight !== null || this.strain > 0.04;
  }

  /** The thing flies off in the direction it was pulled. */
  release(pull: { x: number; y: number }): void {
    const d = Math.hypot(pull.x, pull.y);
    const [x, y] = d > 1 ? [pull.x / d, pull.y / d] : [0.7, -0.7];
    this.flight = { vx: x * 900, vy: y * 700 - 500, age: 0 };
  }

  update(obstacle: Readonly<Obstacle> | null, time: number, dt: number): void {
    if (this.flight) return this.fly(dt);
    this.view.visible = obstacle !== null;
    if (!obstacle) return;
    if (this.id !== obstacle.id || this.burst !== obstacle.burst) {
      this.id = obstacle.id;
      this.burst = obstacle.burst;
      this.draw(this.item.clear(), obstacle);
    }
    this.tug *= Math.exp(-dt * 6);
    const need = OBSTACLES[obstacle.id].distance ?? 1;
    const strain = Math.min(1, Math.hypot(obstacle.pull.x, obstacle.pull.y) / need);
    this.strain = strain;
    const tremble = strain * Math.sin(time * 70) * 4 + this.tug * Math.sin(time * 34) * 14;
    // The mouth holds on: it moves less than the finger.
    const x = obstacle.pull.x * 0.72 + obstacle.progress * 26;
    const y = obstacle.pull.y * 0.72 + obstacle.progress * 26;
    this.item.position.set(obstacle.id === 'spaghetti' ? 0 : x + tremble, obstacle.id === 'spaghetti' ? 0 : y);
    this.item.rotation = obstacle.id === 'longBeard' || obstacle.id === 'spaghetti' ? 0 : Math.sin(time * 1.7) * 0.03 + strain * 0.12;
    this.animate(obstacle, x, y, time, strain);
  }

  private fly(dt: number): void {
    const f = this.flight!;
    f.age += dt;
    f.vy += 1900 * dt;
    if (this.id === 'spaghetti') this.whip(f.age, f.vx, f.vy);
    else this.live.clear();
    this.item.x += f.vx * dt;
    this.item.y += f.vy * dt;
    if (this.id === 'spaghetti') this.item.visible = false;
    this.item.rotation += dt * 9;
    if (f.age > 1.3) this.view.visible = false;
  }

  /** The loose noodle whips away behind its frightened meatball. */
  private whip(age: number, vx: number, vy: number): void {
    this.lastEnd = [this.lastEnd[0] + vx * 0.017, this.lastEnd[1] + vy * 0.017];
    const back = Math.min(1, age * 5);
    const tail: Pt = [(this.lastEnd[0] - Math.sign(vx) * 330) * back, (this.lastEnd[1] + 130) * back + 2 * (1 - back)];
    this.drawNoodles(this.live.clear(), tail, this.lastEnd, age * 6, true);
  }

  private drawNoodles(g: Graphics, from: Pt, end: Pt, time: number, scared: boolean): void {
    for (let i = 0; i < 3; i++) {
      const w = Math.sin(time * 3 + i * 2) * (scared ? 46 : 12);
      const mid = (t: number, dx: number): Pt => [from[0] + (end[0] - from[0]) * t + dx, from[1] + (end[1] - from[1]) * t];
      const [a, b] = [mid(0.35, i * 44 - 52 + w), mid(0.7, i * 18 - 20 - w)];
      const path: Pt[] = [[from[0] - 26 + i * 26, from[1]], a, b, [end[0] - 22 + i * 20, end[1] + (i % 2) * 26]];
      inkStroke(g, path, 24, INK, 0.9);
      inkStroke(g, path, 14, NOODLE, 0.9);
    }
    const [x, y] = end;
    const eye = scared ? 13 : 8;
    inkShape(g, ellipse(x, y + 26, 36, 34), { fill: 0xb5532b, line: 6, shade: true, lit: 0.8 });
    g.circle(x - 12, y + 18, eye).circle(x + 14, y + 18, eye).fill(0xffffff).stroke({ color: INK, width: 3 });
    g.circle(x - 11, y + 20, 3.5).circle(x + 13, y + 20, 3.5).fill(INK);
    if (scared) g.ellipse(x + 1, y + 42, 7, 9).fill(INK);
  }

  private animate(o: Readonly<Obstacle>, x: number, y: number, time: number, strain: number): void {
    const g = this.live.clear();
    switch (o.id) {
      case 'cigarette':
        for (let i = 0; i < 4; i++) {
          const t = (time * 0.45 + i / 4) % 1;
          const size = 13 + t * 30;
          g.poly(flat(starPoly(x + 214 + Math.sin(time * 2 + i * 2) * 14 + t * 30, y + 24 - t * 210, 7, size, size * 0.74, t * 2))).fill({ color: 0xe8e4f2, alpha: (1 - t) * 0.9 }).stroke({ color: INK, width: 4, alpha: 1 - t });
        }
        break;
      case 'pipe':
        for (let i = 0; i < 6; i++) {
          const t = (time * 0.32 + i / 6) % 1;
          const r = 14 + t * 26 + (i % 3) * 9;
          const [bx, by] = [x + 190 + Math.sin(time * 1.6 + i * 1.9) * 34, y + 40 - t * 330];
          g.circle(bx, by, r).fill({ color: [0x9be7ff, 0xffc4ec, 0xd6ffb0][i % 3]!, alpha: 0.8 }).stroke({ color: INK, width: 4 });
          g.moveTo(bx + Math.cos(0.2) * r * 0.7, by + Math.sin(0.2) * r * 0.7).arc(bx, by, r * 0.7, 0.2, 1.3).stroke({ color: 0xffffff, width: 4, cap: 'round' });
          g.ellipse(bx - r * 0.35, by - r * 0.35, r * 0.25, r * 0.16).fill(0xffffff);
        }
        break;
      case 'bubblegum':
        if (o.burst) {
          // Sticky strings between finger and face.
          for (let i = -2; i <= 2 && strain > 0.05; i++) inkStroke(g, [[i * 46, 0], [i * 30 + x * 0.5, y * 0.5 + 22 * strain], [x + i * 16, y]], 16 * (1 - strain * 0.6), GUM, 0.7);
        } else {
          // Stretches with the finger until it bursts.
          const size = 0.86 + Math.sin(time * 1.9) * 0.16;
          const pull = Math.min(1.3, Math.hypot(o.pull.x, o.pull.y) / 110);
          this.item.scale.set(size + Math.sin(time * 11) * 0.012 + pull * 0.26, size - Math.sin(time * 11) * 0.012 - pull * 0.12);
        }
        if (o.burst) this.item.scale.set(1);
        break;
      case 'longBeard':
        this.item.scale.set(1 - o.progress * 0.25, 1 - o.progress * 0.72 + this.tug * Math.sin(time * 26) * 0.08);
        this.item.rotation = this.tug * Math.sin(time * 22) * 0.12;
        if (this.tug > 0.04) {
          // The frog looks out to see who is knocking.
          const jump = Math.sin(Math.min(1, this.tug) * Math.PI) * 150;
          inkShape(g, ellipse(200, 40 - jump, 40, 32), { fill: 0x5fc93a, line: 6, shade: true, lit: 0.78 });
          for (const s of [-1, 1]) {
            g.circle(200 + s * 18, 12 - jump, 14).fill(0xffffff).stroke({ color: INK, width: 4 });
            g.circle(200 + s * 18, 14 - jump, 5).fill(INK);
          }
          inkStroke(g, [[180, 48 - jump], [200, 56 - jump], [220, 48 - jump]], 5, INK, 0.4);
        }
        break;
      case 'horn': {
        // Rolls out with every breath, and as long as it goes when somebody pulls.
        const out = Math.max(this.tug, strain, 0.5 + 0.5 * Math.sin(time * 2.6)) * 200;
        const from: Pt = [x + 136, y];
        const end: Pt = [from[0] + out, y + Math.sin(time * 9) * 6];
        for (const [w, c] of [[72, INK], [54, 0xff5fae]] as const) inkStroke(g, [from, [(from[0] + end[0]) / 2, y + 4], end], w, c, 1);
        for (let i = 1; i * 38 < out; i++) inkStroke(g, [[from[0] + i * 38, y - 23], [from[0] + i * 38 + 6, y + 23]], 10, 0xffd21f, 1);
        const curl = Array.from({ length: 12 }, (_, i): Pt => { const a = -Math.PI / 2 + i * 0.75; const r = 52 - i * 3.3; return [end[0] + Math.cos(a) * r, end[1] - 10 + Math.sin(a) * r]; });
        inkStroke(g, curl, 26, INK, 1);
        inkStroke(g, curl, 13, 0x57b8ff, 1);
        break;
      }
      case 'candyfloss': {
        // Shrinks and drips under water.
        const left = 1 - o.progress * 0.75;
        this.item.scale.set(left * (1 + Math.sin(time * 2.2) * 0.02), left);
        if (o.progress > 0.02 && strain < 0.02) for (let i = 0; i < 6; i++) { const t = (time * 1.3 + i / 6) % 1; g.poly(flat(ellipse(-120 + i * 48, 70 + t * 190, 9, 14))).fill(0xff8ac6).stroke({ color: INK, width: 3 }); }
        break;
      }
      case 'marshmallow':
        this.item.scale.set(1 - strain * 0.24 + this.tug * Math.sin(time * 30) * 0.08, 1 + strain * 0.3);
        break;
      case 'snorkel':
        for (let i = 0; i < 4; i++) {
          const t = (time * 0.5 + i / 4) % 1;
          g.circle(x + 214 + Math.sin(time * 3 + i * 2) * 20, y - 340 - t * 150, 9 + (i % 3) * 7).fill({ color: 0x9be7ff, alpha: 0.85 * (1 - t) }).stroke({ color: INK, width: 4, alpha: 1 - t });
        }
        // Somebody lives in there.
        if (this.tug > 0.04 || Math.sin(time * 0.9) > 0.3) {
          const up = Math.max(this.tug, Math.min(1, (Math.sin(time * 0.9) - 0.3) * 3));
          const fy = y - 316 - up * 46;
          inkShape(g, ellipse(x + 216, fy, 30, 36), { fill: 0xff6a3d, line: 6, shade: true, lit: 0.8 });
          for (const s of [-1, 1]) { g.circle(x + 216 + s * 12, fy - 10, 9).fill(0xffffff).stroke({ color: INK, width: 3 }); g.circle(x + 216 + s * 12, fy - 9, 4).fill(INK); }
          g.ellipse(x + 216, fy + 12, 6, 7).fill(INK);
        }
        break;
      case 'spaghetti': {
        // Endless: the pulled length comes out of the mouth.
        // The meatball stays above the tray.
        this.lastEnd = [40 + x * 1.35, Math.min(262, 150 + y * 1.35 + this.tug * Math.sin(time * 30) * 14)];
        this.drawNoodles(g, [0, 2], this.lastEnd, time, false);
        break;
      }
      default: break;
    }
  }

  private draw(g: Graphics, { id, burst }: Readonly<Obstacle>): void {
    g.scale.set(1);
    switch (id) {
      case 'cigarette': {
        const at = (px: number, py: number): Pt => [px * 0.99 - py * 0.13, px * 0.13 + py * 0.99];
        inkShape(g, wonkyBox(10, -19, 200, 38, 7, 2).map(([a, b]) => at(a, b)), { fill: 0xffffff, line: 7, shade: true, lit: 0.85 });
        inkShape(g, wonkyBox(10, -19, 62, 38, 7, 2).map(([a, b]) => at(a, b)), { fill: 0xffa23a, line: 6 });
        for (const [a, b] of [[24, -6], [44, 7], [56, -9]] as const) g.circle(...at(a, b), 4).fill(0xb9691a);
        inkShape(g, starPoly(...at(214, 0), 8, 24, 16, 0.3), { fill: 0xff3d2a, line: 5 });
        // A disgusted little face.
        g.circle(...at(112, -4), 5).circle(...at(140, -4), 5).fill(INK);
        inkStroke(g, [at(110, 10), at(126, 5), at(142, 11)], 5, INK, 0.5);
        break;
      }
      case 'pipe':
        inkStroke(g, [[4, 0], [90, 14], [140, 66], [160, 84]], 34, INK, 1);
        inkStroke(g, [[4, 0], [90, 14], [140, 66], [160, 84]], 19, 0xff3d8b, 1);
        inkShape(g, smooth([[128, 34], [246, 26], [250, 96], [214, 148], [160, 148], [128, 104]], true, 6), { fill: 0x19cdbb, line: 8, shade: true, lit: 0.84 });
        inkShape(g, ellipse(188, 32, 60, 17), { fill: 0xe8fbff, line: 6 });
        for (const [a, b, r] of [[150, 22, 20], [184, 10, 26], [222, 20, 21]] as const) inkShape(g, ellipse(a, b, r, r), { fill: 0xffffff, line: 5, shade: 0xc4ecff, lit: 0.8 });
        for (const [a, b] of [[160, 84], [200, 70], [216, 108], [180, 122]] as const) g.circle(a, b, 9).fill(0xffd21f).stroke({ color: INK, width: 3 });
        inkShape(g, wonkyBox(66, -6, 26, 40, 5, 2), { fill: 0xffd21f, line: 5 });
        break;
      case 'longBeard': {
        const fill = this.beardColor;
        const tips: Pt[] = [];
        for (let i = 0; i <= 12; i++) {
          const t = (i / 12) * 2 - 1;
          tips.push([-t * 236, 60 + (1 - t * t) * 246 + (i % 2 ? -42 : 14)]);
        }
        inkShape(g, [[-262, -78], [-120, -70], [0, -88], [130, -70], [262, -78], [268, 10], ...tips, [-268, 10]], { fill, line: 9, shade: true, lit: 0.92 });
        for (const px of [-190, -118, -44, 30, 104, 180]) inkStroke(g, [[px, -34], [px * 0.96 + 12, 60], [px * 0.86 - 8, 150]], 10, shadeOf(fill, 0.55), 0.15);
        // Things that got lost in there.
        inkShape(g, ellipse(118, 66, 26, 20), { fill: 0x5fc93a, line: 5, shade: true, lit: 0.75 });
        g.circle(110, 60, 4).circle(126, 60, 4).fill(INK);
        inkShape(g, wonkyBox(-150, 76, 58, 20, 6, 3), { fill: 0xffd21f, line: 5 });
        inkShape(g, starPoly(-20, 196, 5, 24, 11, 0.3), { fill: 0xff3d8b, line: 5 });
        break;
      }
      case 'bubblegum':
        if (burst) {
          inkShape(g, smooth([[-196, -60], [-130, -30], [-120, -112], [-60, -56], [0, -120], [46, -60], [128, -104], [126, -34], [204, -30], [146, 26], [186, 96], [96, 72], [44, 142], [0, 82], [-70, 128], [-88, 66], [-176, 84], [-140, 20]], true, 5), { fill: GUM, line: 8, shade: true, lit: 0.9 });
          inkStroke(g, [[-90, -20], [-40, -42], [20, -40]], 15, 0xffffff, 0.1);
          inkStroke(g, [[-60, 22], [0, 32], [64, 20]], 9, mix(GUM, INK, 0.5), 0.4);
        } else {
          inkShape(g, ellipse(0, 26, 172, 166, 40), { fill: GUM, line: 9, shade: true, lit: 0.9, anchor: [0.3, 0.3] });
          inkStroke(g, [[-112, -8], [-90, -66], [-36, -100]], 26, 0xffffff, 0.1);
          g.ellipse(-116, 34, 11, 17).fill(0xffffff);
        }
        break;
      case 'lollipop': {
        inkStroke(g, [[16, 70], [40, 190], [52, 330]], 30, INK, 1);
        inkStroke(g, [[16, 70], [40, 190], [52, 326]], 16, 0xffffff, 1);
        inkShape(g, ellipse(0, 0, 142, 136, 40), { fill: 0xff3d6e, line: 9, shade: true, lit: 0.92 });
        for (let arm = 0; arm < 4; arm++) {
          const path = Array.from({ length: 9 }, (_, i): Pt => {
            const a = arm * (Math.PI / 2) + i * 0.36;
            return [Math.cos(a) * i * 15.5, Math.sin(a) * i * 15];
          });
          inkStroke(g, path, 34, [0xffffff, 0xffd21f, 0x57b8ff, 0xffffff][arm]!, 0.3);
        }
        inkStroke(g, [[-104, -28], [-80, -78], [-34, -104]], 17, 0xffffff, 0.2);
        break;
      }
      case 'bone': {
        const half: Pt[] = [[0, -30], [130, -34], [168, -84], [226, -78], [240, -26], [218, 0], [244, 30], [222, 80], [166, 82], [130, 36], [0, 32]];
        inkShape(g, smooth([...half, ...half.slice(1, -1).map(([a, b]): Pt => [-a, b]).reverse()], true, 6), { fill: 0xfff6df, line: 9, shade: true, lit: 0.88 });
        inkStroke(g, [[-120, -12], [-30, -15], [60, -12]], 10, 0xffffff, 0.1);
        for (const [a, b] of [[30, 12], [64, 6], [96, 14]] as const) inkStroke(g, [[a, b], [a + 8, b + 12]], 6, 0xb99a6a, 0.3);
        break;
      }
      case 'horn':
        inkShape(g, [[-34, -28], [126, -62], [130, 62], [-34, 28]], { fill: 0xffd21f, line: 8, shade: true, lit: 0.86 });
        for (const a of [12, 66]) inkStroke(g, [[a, -36 - a * 0.16], [a + 18, 0], [a, 36 + a * 0.16]], 17, 0xff3d8b, 0.2);
        inkShape(g, ellipse(128, 0, 23, 64), { fill: 0x19cdbb, line: 7 });
        break;
      case 'candyfloss':
        for (const [a, b, r] of [[-150, -20, 74], [150, -14, 72], [-96, 66, 88], [98, 70, 86], [0, 116, 100], [-46, 10, 84], [56, 14, 82]] as const) inkShape(g, starPoly(a, b, 11, r, r * 0.86, a), { fill: a < 0 ? 0xffb3dc : 0xffc6e6, line: 7, shade: 0xff8ac6, lit: 0.88 });
        for (const [a, b] of [[-90, 40], [70, 46], [-10, 104]] as const) inkStroke(g, [[a - 32, b], [a - 6, b - 22], [a + 26, b - 4], [a + 8, b + 16]], 8, 0xffffff, 0.3);
        inkStroke(g, [[30, 190], [42, 262]], 22, INK, 1);
        inkStroke(g, [[30, 190], [42, 258]], 11, 0xfff3d0, 1);
        break;
      case 'marshmallow':
        inkShape(g, smooth([[-136, -66], [-60, -84], [60, -84], [136, -66], [146, 10], [134, 92], [50, 112], [-50, 112], [-134, 92], [-146, 10]], true, 7), { fill: 0xfff6fb, line: 9, shade: 0xffcfe6, lit: 0.86 });
        inkStroke(g, [[-104, -34], [-40, -50], [40, -50]], 15, 0xffffff, 0.1);
        // It would rather not be eaten.
        for (const s of [-1, 1]) { g.circle(s * 42, 8, 17).fill(0xffffff).stroke({ color: INK, width: 5 }); g.circle(s * 42 + 3, 12, 7).fill(INK); g.ellipse(s * 86, 44, 17, 10).fill(0xffa6cf); }
        inkStroke(g, [[-20, 54], [0, 42], [20, 54]], 8, INK, 0.3);
        break;
      case 'snorkel':
        for (const [w, c] of [[52, INK], [34, 0xff8a1f]] as const) inkStroke(g, [[0, 6], [120, 40], [212, 0], [226, -120], [216, -300]], w, c, 1);
        inkStroke(g, [[208, -20], [216, -120], [208, -270]], 8, 0xffd9a0, 0.4);
        inkShape(g, smooth([[-70, -26], [0, -36], [66, -24], [70, 26], [0, 40], [-70, 28]], true, 5), { fill: 0x3a7bff, line: 8, shade: true, lit: 0.85 });
        inkShape(g, wonkyBox(184, -330, 64, 40, 10, 2), { fill: 0xffd21f, line: 7 });
        break;
      case 'duck':
        inkShape(g, smooth([[-160, 20], [-190, -34], [-120, -22], [-30, -10], [70, -20], [138, 20], [128, 92], [40, 126], [-80, 120], [-146, 82]], true, 7), { fill: 0xffd21f, line: 9, shade: true, lit: 0.88 });
        inkShape(g, ellipse(74, -64, 74, 70), { fill: 0xffd21f, line: 9, shade: true, lit: 0.85 });
        inkShape(g, smooth([[128, -72], [196, -78], [214, -52], [186, -32], [128, -40]], true, 6), { fill: 0xff8a1f, line: 7, shade: true, lit: 0.8 });
        inkStroke(g, [[134, -56], [170, -54], [204, -56]], 6, INK, 0.3);
        inkShape(g, ellipse(88, -80, 20, 23), { fill: 0xffffff, line: 6 });
        g.circle(94, -77, 9).fill(INK);
        inkShape(g, smooth([[-90, 24], [0, 14], [30, 52], [-20, 88], [-86, 74]], true, 6), { fill: 0xffe45c, line: 7 });
        inkStroke(g, [[50, -136], [66, -160], [84, -134]], 11, INK, 0.3);
        break;
      case 'spaghetti':
        inkShape(g, smooth([[-56, -14], [0, -24], [56, -14], [62, 14], [0, 26], [-62, 14]], true, 5), { fill: mix(this.skin, 0xe0342a, 0.75), line: 6 });
        break;
    }
  }
}
