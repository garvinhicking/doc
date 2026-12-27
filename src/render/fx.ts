import { Container, Graphics, GraphicsContext } from 'pixi.js';
import { INK, flat, smooth, starPoly } from './ink';

export type ParticleKind = 'water' | 'dust' | 'star' | 'confetti' | 'foam' | 'puff' | 'hair';

interface Particle {
  g: Graphics;
  vx: number;
  vy: number;
  gravity: number;
  spin: number;
  flutter: number;
  life: number;
  age: number;
}

const contexts: Record<ParticleKind, GraphicsContext[]> = {
  water: [new GraphicsContext().poly(flat(smooth([[0, -15], [8, 3], [0, 10], [-8, 3]], true, 4))).fill(0x4cc9ff).stroke({ color: INK, width: 3 })],
  dust: [0xfff3c9, 0xc79a5a, 0x8a5a2b].map((c) => new GraphicsContext().poly([-6, -4, 3, -7, 7, 2, -1, 6]).fill(c).stroke({ color: INK, width: 2 })),
  star: [0xffffff, 0xffd21f, 0xff8ac6].map((c) => new GraphicsContext().poly(flat(starPoly(0, 0, 4, 22, 7))).fill(c).stroke({ color: INK, width: 3.5 })),
  confetti: [0xff3d8b, 0xffd21f, 0x19d3b0, 0x3a7bff, 0xa5e52d, 0xffffff].map((c, i) =>
    (i % 3 === 2 ? new GraphicsContext().circle(0, 0, 11) : new GraphicsContext().poly([-13, -7, 12, -9, 14, 7, -11, 8])).fill(c).stroke({ color: INK, width: 3 })),
  hair: [new GraphicsContext().poly([-3, -14, 3, -13, 5, 0, 2, 13, -4, 12, -1, 0]).fill(0xffffff).stroke({ color: INK, width: 2 })],
  foam: [new GraphicsContext().circle(0, 0, 9).fill(0xffffff).stroke({ color: INK, width: 2.5 })],
  puff: [new GraphicsContext().circle(0, 0, 12).fill({ color: 0xffe9d0, alpha: 0.75 })],
};
const LIMIT = 260;

/** Pure decoration, so it may use its own randomness. */
export class Fx {
  readonly view = new Container();
  private readonly items: Particle[] = [];
  private readonly pool: Graphics[] = [];

  spawn(kind: ParticleKind, x: number, y: number, options: { angle?: number; spread?: number; speed?: number; life?: number; gravity?: number; scale?: number; tint?: number } = {}): void {
    if (this.items.length >= LIMIT) return;
    const { angle = -Math.PI / 2, spread = Math.PI * 2, speed = 300, life = 0.8, gravity = 900, scale = 1, tint = 0xffffff } = options;
    const variants = contexts[kind];
    const g = this.pool.pop() ?? this.view.addChild(new Graphics());
    g.context = variants[Math.floor(Math.random() * variants.length)]!;
    g.visible = true;
    g.tint = tint;
    g.position.set(x, y);
    g.alpha = 1;
    g.scale.set(scale * (0.7 + Math.random() * 0.6));
    g.rotation = kind === 'water' ? 0 : Math.random() * 6;
    const a = angle + (Math.random() - 0.5) * spread;
    const v = speed * (0.6 + Math.random() * 0.8);
    this.items.push({ g, vx: Math.cos(a) * v, vy: Math.sin(a) * v, gravity, life, age: 0, spin: kind === 'water' ? 0 : (Math.random() - 0.5) * 9, flutter: kind === 'confetti' ? 1 : 0 });
  }

  burst(kind: ParticleKind, count: number, x: number, y: number, options?: Parameters<Fx['spawn']>[3]): void {
    for (let i = 0; i < count; i++) this.spawn(kind, x, y, options);
  }

  update(dt: number): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i]!;
      p.age += dt;
      if (p.age >= p.life) {
        p.g.visible = false;
        this.pool.push(p.g);
        this.items[i] = this.items[this.items.length - 1]!;
        this.items.pop();
        continue;
      }
      p.vy += p.gravity * dt;
      if (p.flutter) {
        p.vy = Math.min(p.vy, 260);
        p.g.skew.x = Math.sin(p.age * 9 + p.life * 30) * 0.9;
      }
      p.g.x += p.vx * dt;
      p.g.y += p.vy * dt;
      p.g.rotation += p.spin * dt;
      p.g.alpha = Math.min(1, (p.life - p.age) * 5);
    }
  }
}
