import type { Rng } from './rng';

const STEP = 1 / 120;
/** How fast it falls and how much of that is left after a bounce, in heights of the screen. */
const GRAVITY = 2.6;
const BOUNCE = 0.78;
/** It never gets tired before it is out. */
const LEAST_HOP = 1.15;
/** Seconds until it has left. */
const CROSSING = 3.4;
/** The jelly inside. */
const STIFF = 260;
const DAMPING = 7;
const FLATTEST = 0.48;

/** Something round that falls in from above and hops out at the side. Lengths are pixels of the screen. */
export class Drop {
  x: number;
  y: number;
  angle: number;
  bounces = 0;
  /** Above zero it is flat, below it is stretched. */
  squash = 0;
  private readonly vx: number;
  private vy = 0;
  private wobble = 0;
  private spin: number;
  private rest = 0;

  constructor(rng: Rng, private readonly width: number, private readonly height: number, readonly radius: number) {
    const side = rng.chance(0.5) ? 1 : -1;
    this.x = width * (0.5 - side * rng.range(0.05, 0.3));
    this.y = -radius;
    this.angle = rng.range(-0.6, 0.6);
    const way = side > 0 ? width - this.x : this.x;
    this.vx = (side * (way + radius * 2)) / CROSSING;
    this.spin = side * rng.range(2.5, 5);
  }

  get gone(): boolean { return this.x < -this.radius * 1.8 || this.x > this.width + this.radius * 1.8; }

  /** Flat things get wider, long ones thinner. */
  get scale(): { x: number; y: number } { return { x: 1 / (1 - this.squash), y: 1 - this.squash }; }

  advance(seconds: number): void {
    for (this.rest += seconds; this.rest >= STEP; this.rest -= STEP) this.step();
  }

  private step(): void {
    this.vy += GRAVITY * this.height * STEP;
    this.x += this.vx * STEP;
    this.y += this.vy * STEP;
    this.angle += this.spin * STEP;
    this.wobble += (-STIFF * this.squash - DAMPING * this.wobble) * STEP;
    this.squash = Math.max(-0.35, Math.min(FLATTEST, this.squash + this.wobble * STEP));
    const floor = this.height - this.radius;
    if (this.y < floor || this.vy < 0) return;
    this.y = floor;
    this.wobble = 7.5 * (this.vy / (GRAVITY * this.height)) * 1.6;
    this.vy = -Math.max(this.vy * BOUNCE, LEAST_HOP * this.height);
    this.spin *= this.bounces % 2 ? 0.7 : 1.5;
    this.bounces++;
  }
}
