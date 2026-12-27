import { Container, Graphics } from 'pixi.js';
import type { ReadonlyGameState } from '../core/game';
import { toScenePoint } from '../core/geometry';
import { SURPRISE_SECONDS, germAt } from '../core/surprises';
import { drawGerm } from './germs';
import { INK, inkStroke } from './ink';

const COLORS = [0x9be02b, 0xff7a1f, 0x2fd6ff, 0xff5fb0];
/** Somebody is watching from the dark. */
const WATCHERS: readonly (readonly [x: number, y: number, size: number])[] = [[-320, 175, 0.9], [335, 300, 0.75], [-300, 750, 0.7], [290, 745, 0.9]];

/** Loose germs on the face and eyes in the dark. */
export class SurpriseView {
  readonly view = new Container();
  private readonly dark = new Graphics();
  private readonly germs: { box: Container; legs: Graphics; x: number }[] = [];

  constructor() {
    this.view.addChild(this.dark);
    for (const fill of COLORS) {
      const box = new Container();
      const legs = new Graphics();
      const body = new Graphics();
      drawGerm(body, fill);
      box.addChild(legs, body);
      box.visible = false;
      this.germs.push({ box, legs, x: 0 });
      this.view.addChild(box);
    }
  }

  update(state: ReadonlyGameState, time: number): void {
    const { surprise } = state;
    const running = surprise?.stage === 'running' && state.phase === 'treat';
    this.germs.forEach((item, i) => {
      const germ = running ? surprise.germs[i] : undefined;
      item.box.visible = !!germ && !germ.caught;
      if (!germ || !running) return;
      const age = time - surprise.startedAt;
      const p = toScenePoint(germAt(germ, age), state.patient.head);
      const pop = Math.min(1, age * 4) * Math.min(1, Math.max(0, (SURPRISE_SECONDS.germs - age) * 3));
      item.box.position.set(p.x, p.y - Math.abs(Math.sin(time * 13 + i)) * 12);
      item.box.scale.set((p.x < item.x ? 1.35 : -1.35) * pop, 1.35 * pop);
      item.box.rotation = Math.sin(time * 13 + i) * 0.14;
      item.x = p.x;
      item.legs.clear();
      for (const s of [-1, 1]) inkStroke(item.legs, [[s * 12, 22], [s * 14 + Math.sin(time * 26 + i) * s * 14, 48]], 9, INK, 1);
    });

    const g = this.dark.clear();
    if (!running || surprise.id !== 'blackout') return;
    WATCHERS.forEach(([x, y, size], i) => {
      // Each lamp that is back on chases some of them away.
      if (state.lamps.filter((l) => l.on).length > i) return;
      const open = (time * 0.7 + i * 0.37) % 1 > 0.12 ? 1 : 0.1;
      const look = Math.sin(time * 1.3 + i * 2) * 7 * size;
      for (const s of [-1, 1]) {
        const ex = x + s * 25 * size;
        g.ellipse(ex, y, 20 * size, 25 * size * open).fill(i % 2 ? 0xffe45c : 0xffffff).stroke({ color: INK, width: 5 });
        if (open === 1) g.circle(ex + look, y, 8 * size).fill(INK);
      }
    });
  }
}
