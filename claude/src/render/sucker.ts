import { Container, Graphics } from 'pixi.js';
import { type ReadonlyGameState, canHook } from '../core/game';
import { type Side, hookSpot, toScenePoint } from '../core/geometry';
import { INK } from './ink';
import { ToolArt } from './tools';

const SIDES = [-1, 1] as const;
/** So long it can be seen falling. */
const FALL_SECONDS = 0.8;

/** The sucker in the corner of the mouth, and the circles that show where it can hang. */
export class SuckerView {
  readonly view = new Container();
  private readonly zones = new Graphics();
  private readonly art = new ToolArt('suction');
  private gone: { side: Side; fell: boolean; at: number } | null = null;
  private time = 0;

  constructor() {
    this.art.view.visible = false;
    this.view.addChild(this.art.view, this.zones);
  }

  release(side: Side, fell: boolean): void { this.gone = { side, fell, at: this.time }; }

  update(state: ReadonlyGameState, time: number, _dt: number): void {
    this.time = time;
    const { patient, hook, tool } = state;
    const g = this.zones.clear();
    const treat = state.phase === 'treat';
    const spot = (side: Side): { x: number; y: number } => toScenePoint(hookSpot(side, patient.mouthOpen), patient.head);
    if (canHook(state)) for (const side of SIDES) {
      const { x, y } = spot(side);
      const near = Math.hypot(tool.tip.x - x, tool.tip.y - y) < 78;
      const r = 27 + Math.sin(time * 5) * 3 + (near ? 9 : 0);
      g.circle(x, y, r).fill({ color: near ? 0x3fdc5a : 0xffffff, alpha: near ? 0.65 : 0.45 }).stroke({ color: INK, width: 10 });
      g.circle(x, y, r).stroke({ color: near ? 0x3fdc5a : 0xffd21f, width: 5 });
    }
    const { view } = this.art;
    const falling = this.gone && time - this.gone.at < FALL_SECONDS ? this.gone : null;
    const side = hook ?? falling?.side ?? null;
    view.visible = treat && side !== null;
    if (side === null || !treat) return;
    const t = hook === null && falling ? (time - falling.at) / FALL_SECONDS : 0;
    const { x, y } = spot(side);
    // The handle hangs outwards, clear of the teeth.
    view.scale.set(0.62 * (falling && !falling.fell ? 1 - t : 1));
    view.position.set(x + side * t * 60, y + (falling?.fell ? t * t * 620 - t * 90 : 0));
    view.rotation = side * (-0.62 + t * 4 * (falling?.fell ? 1 : 0)) + Math.sin(time * 9) * 0.03;
    this.art.update(time, hook !== null, 0);
  }
}
