import type { ToolId } from './content';

/** How a tool wants to be moved at the tooth. */
export type Technique = 'hold' | 'rub' | 'tug' | 'tap' | 'steady';

const SPECIAL: Partial<Record<ToolId, Technique>> = {
  brush: 'rub', floss: 'rub', scraper: 'rub', tongueCleaner: 'rub', lipBalm: 'rub',
  pliers: 'tug', pick: 'tug',
  crown: 'tap', bridge: 'tap', spareTooth: 'tap',
  syringe: 'steady',
};
export const techniqueOf = (tool: ToolId): Technique => SPECIAL[tool] ?? 'hold';

/** Holding still always works, only slower. */
const LAZY = 0.35;
/** Tip speed in units per second that adds the normal pace, and the fastest that counts. */
const RUB_SPEED = 500;
const RUB_LIMIT = 900;
/** A syringe moved faster than this pauses. */
export const SHAKY_SPEED = 320;
/** Seconds of work in one change of direction and in one tap. */
export const TUG_WORK = 0.22;
export const TAP_WORK = 0.42;
/** Shortest stroke that counts as a tug. */
const TUG_STROKE = 14;
/** While rubbing, the tip may leave the tooth by this much. */
export const STICKY_REACH = 90;

/** Work per second for a tip moving at this speed. */
export function pace(technique: Technique, speed: number): number {
  if (technique === 'hold') return 1;
  if (technique === 'steady') return speed > SHAKY_SPEED ? 0 : 1;
  return technique === 'rub' ? LAZY + Math.min(speed, RUB_LIMIT) / RUB_SPEED : LAZY;
}

/** Follows the pressed tool tip: smoothed speed, changes of direction and taps. */
export class Motion {
  speed = 0;
  private path = 0;
  private stroke = { x: 0, y: 0 };
  private tugs = 0;
  private taps = 0;

  press(): void {
    this.reset();
    this.taps = 1;
  }

  reset(): void {
    this.speed = this.path = this.tugs = this.taps = 0;
    this.stroke = { x: 0, y: 0 };
  }

  move(dx: number, dy: number): void {
    this.path += Math.hypot(dx, dy);
    const { x, y } = this.stroke;
    if (x * dx + y * dy < 0 && Math.hypot(x, y) > TUG_STROKE) {
      this.tugs++;
      this.stroke = { x: dx, y: dy };
    } else this.stroke = { x: x + dx, y: y + dy };
  }

  /** Once per simulation step. */
  tick(step: number): void {
    this.speed += (this.path / step - this.speed) * Math.min(1, step / 0.1);
    this.path = 0;
  }

  /** Seconds of work from tugs or taps since the last call. */
  take(technique: Technique): number {
    const work = technique === 'tug' ? this.tugs * TUG_WORK : technique === 'tap' ? this.taps * TAP_WORK : 0;
    this.tugs = this.taps = 0;
    return work;
  }
}
