import { Container, Graphics } from 'pixi.js';
import type { ReadonlyGameState } from '../core/game';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth } from './ink';
import type { Layout } from './layout';

const COLORS = [0xff3d8b, 0xffd21f, 0x19d3b0];

/** Darkness, light beams and the three lamps. */
export class LampsView {
  readonly light = new Container();
  readonly view = new Container();
  private readonly dark = new Graphics();
  private readonly beams = new Graphics();
  private readonly arms = new Graphics();
  private readonly heads = COLORS.map(() => new Graphics());
  private readonly drawn = [false, false, false];
  private darkness = 0.72;
  private kick = [0, 0, 0];

  constructor() {
    this.beams.blendMode = 'add';
    this.light.addChild(this.dark, this.beams);
    this.view.addChild(this.arms, ...this.heads);
    this.heads.forEach((h, i) => this.drawHead(h, COLORS[i]!, false));
  }

  bump(lamp: number): void {
    this.kick[lamp] = 1;
  }

  update(state: ReadonlyGameState, layout: Layout, time: number, farewell: boolean): void {
    const lit = state.lamps.reduce((n, l) => n + (l.on ? (l.aligned || state.phase === 'treat' ? 1 : 0.45) : 0), 0);
    // The old patient leaves in full light.
    const goal = farewell || state.phase === 'party' ? 0 : Math.max(0, 0.72 * (1 - lit / 3));
    this.darkness += (goal - this.darkness) * 0.12;
    this.dark.clear().rect(-layout.width, -500, layout.width * 2, 2000).fill({ color: 0x1b0c4d, alpha: this.darkness });

    const b = this.beams.clear();
    const arms = this.arms.clear();
    const party = state.phase === 'party';
    state.lamps.forEach((lamp, i) => {
      const at = layout.lamps[i]!;
      const head = this.heads[i]!;
      if (this.drawn[i] !== lamp.on) {
        this.drawn[i] = lamp.on;
        this.drawHead(head, COLORS[i]!, lamp.on);
      }
      this.kick[i]! *= 0.93;
      const wobble = Math.sin(time * 26) * this.kick[i]! * 0.14;
      const angle = Math.atan2(lamp.aim.y - at.y, lamp.aim.x - at.x) - Math.PI / 2;
      const up = party && i === 1 ? -260 : 0;
      head.position.set(at.x, at.y + up);
      head.rotation = angle + wobble;
      head.scale.set(i === 1 ? 0.8 : 1);

      if (i === 1) inkStroke(arms, [[at.x, -60 + up], [at.x + 5, 0 + up], [at.x, at.y - 30 + up]], 22, INK, 1);
      else {
        const s = i ? 1 : -1;
        const path: Pt[] = [[at.x + s * 210, -40], [at.x + s * 90, 40], [at.x + s * 128, at.y - 40], [at.x + s * 22, at.y]];
        inkStroke(arms, path, 34, INK, 1);
        inkStroke(arms, path, 18, 0xd4dcff, 1);
        inkShape(arms, ellipse(at.x + s * 90, 40, 19, 19), { fill: COLORS[i]!, line: 6 });
      }
      if (!lamp.on || party) return;
      const dx = lamp.aim.x - at.x;
      const dy = lamp.aim.y - at.y;
      const len = Math.hypot(dx, dy) || 1;
      const [nx, ny] = [-dy / len, dx / len];
      const r = lamp.aligned ? 190 : 125;
      const from = 60;
      const [sx, sy] = [at.x + (dx / len) * 40, at.y + (dy / len) * 40];
      const strength = state.phase === 'lights' ? 0.2 : 0.05;
      b.poly([sx + nx * from, sy + ny * from, lamp.aim.x + nx * r, lamp.aim.y + ny * r, lamp.aim.x - nx * r, lamp.aim.y - ny * r, sx - nx * from, sy - ny * from])
        .fill({ color: 0xffe9a0, alpha: strength * 0.7 });
      b.poly(flat(ellipse(lamp.aim.x, lamp.aim.y, r, r * 0.86, 36))).fill({ color: 0xffe9a0, alpha: strength });
      if (state.phase === 'lights') b.poly(flat(ellipse(lamp.aim.x, lamp.aim.y, r * 0.72, r * 0.62, 36))).fill({ color: 0xffe9a0, alpha: strength });
    });
  }

  private drawHead(g: Graphics, color: number, on: boolean): void {
    g.clear();
    inkShape(g, smooth([[-34, -74], [34, -74], [62, -30], [104, 34], [-104, 34], [-62, -30]], true, 6), { fill: color, line: 8, shade: true, lit: 0.88, anchor: [0.3, 0.3] });
    inkStroke(g, [[-54, -14], [-34, -46], [-10, -58]], 13, 0xffffff, 0.2);
    inkShape(g, ellipse(0, 38, 101, 27), { fill: on ? 0xfff3b0 : 0x8c86b8, line: 7 });
    g.poly(flat(ellipse(0, 40, 72, 17))).fill(on ? 0xffffff : 0x736ca3);
    // Big push button on the lamp.
    inkShape(g, ellipse(0, -72, 27, 27), { fill: on ? 0x5cf06a : 0xff4040, line: 7, shade: true, lit: 0.72 });
    g.ellipse(-8, -81, 7, 5).fill(0xffffff);
  }
}
