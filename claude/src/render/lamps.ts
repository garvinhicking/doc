import { Container, Graphics } from 'pixi.js';
import type { ReadonlyGameState } from '../core/game';
import type { LampModel } from '../core/practice';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';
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
  private readonly panels = COLORS.map(() => new Graphics());
  private readonly drawn = ['', '', ''];
  /** Current drag on each switch, for pulling cords and turning knobs. */
  readonly pulls: ({ dx: number; dy: number } | null)[] = [null, null, null];
  private readonly spring = [0, 0, 0];
  private darkness = 0.72;
  private raise = 0;
  /** 1 when all lamps are pulled up out of the picture. */
  private away = 0;
  private kick = [0, 0, 0];

  constructor() {
    this.beams.blendMode = 'add';
    this.light.addChild(this.dark, this.beams);
    this.view.addChild(this.arms, ...this.heads, ...this.panels);
  }

  bump(lamp: number): void {
    this.kick[lamp] = 1;
  }

  update(state: ReadonlyGameState, layout: Layout, time: number, farewell: boolean): void {
    const lit = state.lamps.reduce((n, l) => n + l.level * (l.aligned || state.phase === 'treat' ? 1 : 0.45), 0);
    // The old patient leaves in full light.
    const goal = farewell || state.phase === 'party' ? 0 : Math.max(0, 0.72 * (1 - lit / 3));
    this.darkness += (goal - this.darkness) * 0.12;
    this.away += ((layout.lit ? 1 : 0) - this.away) * 0.09;
    this.view.position.y = -430 * this.away * this.away;
    this.view.visible = this.away < 0.985;
    this.dark.clear().rect(-layout.width, -500, layout.width * 2, 2000).fill({ color: 0x1b0c4d, alpha: this.darkness });

    const b = this.beams.clear();
    const arms = this.arms.clear();
    const party = state.phase === 'party';
    state.lamps.forEach((lamp, i) => {
      const at = layout.lamps[i]!;
      const head = this.heads[i]!;
      const key = `${state.lampModel}|${lamp.on}`;
      if (this.drawn[i] !== key) {
        this.drawn[i] = key;
        this.drawHead(head, state.lampModel, COLORS[i]!, lamp.on);
      }
      this.drawSwitch(i, state.lampModel, lamp.level, layout, time);
      const panel = this.panels[i]!;
      panel.visible = !party;
      // The next dark switch fidgets for attention.
      const wanted = state.phase === 'lights' && i === state.lamps.findIndex((l) => !l.on) && !this.pulls[i];
      panel.position.x = wanted && Math.sin(time * 2.4) > 0.3 ? Math.sin(time * 34) * 5 : 0;
      this.kick[i]! *= 0.93;
      const wobble = Math.sin(time * 26) * this.kick[i]! * 0.14;
      const angle = Math.atan2(lamp.aim.y - at.y, lamp.aim.x - at.x) - Math.PI / 2;
      // The middle lamp makes room for the hairdo once everything is set.
      this.raise += ((state.phase === 'treat' ? 1 : 0) - this.raise) * 0.03;
      const up = i !== 1 ? 0 : party ? -260 : -58 * this.raise;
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
      if (lamp.level < 0.05 || party) return;
      const dx = lamp.aim.x - at.x;
      const dy = lamp.aim.y - at.y;
      const len = Math.hypot(dx, dy) || 1;
      const [nx, ny] = [-dy / len, dx / len];
      const r = lamp.aligned ? 190 : 125;
      const from = 60;
      const [sx, sy] = [at.x + (dx / len) * 40, at.y + (dy / len) * 40];
      const strength = (state.phase === 'lights' ? 0.2 / (1 + state.lamps.filter((l) => l.aligned).length) : 0.05) * lamp.level;
      b.poly([sx + nx * from, sy + ny * from, lamp.aim.x + nx * r, lamp.aim.y + ny * r, lamp.aim.x - nx * r, lamp.aim.y - ny * r, sx - nx * from, sy - ny * from])
        .fill({ color: 0xffe9a0, alpha: strength * 0.7 });
      b.poly(flat(ellipse(lamp.aim.x, lamp.aim.y, r, r * 0.86, 36))).fill({ color: 0xffe9a0, alpha: strength });
      if (state.phase === 'lights') b.poly(flat(ellipse(lamp.aim.x, lamp.aim.y, r * 0.72, r * 0.62, 36))).fill({ color: 0xffe9a0, alpha: strength });
    });
  }

  /** Every model has its own silhouette; the opening always points down (+y). */
  private drawHead(g: Graphics, model: LampModel, color: number, on: boolean): void {
    g.clear();
    const lens = (rx: number, ry: number, y: number): void => {
      inkShape(g, ellipse(0, y, rx, ry), { fill: on ? 0xfff3b0 : 0x8c86b8, line: 7 });
      g.poly(flat(ellipse(0, y + 2, rx * 0.7, ry * 0.62))).fill(on ? 0xffffff : 0x736ca3);
    };
    const body = { fill: color, line: 8, shade: true, lit: 0.88, anchor: [0.3, 0.3] } as const;
    switch (model) {
      case 'toggle':
        inkShape(g, smooth([[-34, -74], [34, -74], [62, -30], [104, 34], [-104, 34], [-62, -30]], true, 6), body);
        lens(101, 27, 38);
        break;
      case 'push': // Flying saucer
        inkShape(g, ellipse(0, -44, 48, 44), { ...body, fill: 0x9fe8ff });
        inkShape(g, smooth([[-52, -34], [52, -34], [116, 10], [92, 36], [-92, 36], [-116, 10]], true, 6), body);
        for (const x of [-72, -36, 0, 36, 72]) inkShape(g, ellipse(x, 2, 10, 10), { fill: on ? 0xffd21f : 0x736ca3, line: 4 });
        lens(76, 20, 36);
        break;
      case 'knob': // Eyeball
        inkShape(g, ellipse(0, -14, 86, 80), { fill: 0xffffff, line: 8, shade: 0xc9d3f7, lit: 0.88 });
        for (const s of [-1, 1]) inkStroke(g, [[s * 34, -76], [s * 48, -52], [s * 40, -34], [s * 60, -18]], 7, 0xff5b6e, 0.2);
        inkShape(g, ellipse(0, 32, 62, 36), { fill: color, line: 7 });
        lens(40, 21, 38);
        break;
      case 'dimmer': // Flower
        for (let i = 0; i < 9; i++) {
          const a = (i / 9) * Math.PI * 2;
          inkShape(g, ellipse(Math.cos(a) * 74, 16 + Math.sin(a) * 34, 32, 26, 18), { ...body, line: 7 });
        }
        inkShape(g, smooth([[-14, -86], [14, -86], [38, -24], [-38, -24]], true, 5), { ...body, fill: 0x5fc93a });
        lens(58, 27, 18);
        break;
      case 'cord': // Grandma's shade with fringe
        inkShape(g, smooth([[-44, -78], [0, -84], [44, -78], [70, -20], [98, 30], [0, 42], [-98, 30], [-70, -20]], true, 6), body);
        for (const x of [-62, -22, 22, 62]) inkShape(g, ellipse(x, -4 - Math.abs(x) * 0.08, 12, 12), { fill: 0xffffff, line: 4 });
        lens(92, 20, 32);
        for (let i = 0; i < 9; i++) inkStroke(g, [[-88 + i * 22, 38 + Math.sin((i / 8) * Math.PI) * 12], [-90 + i * 22, 64 + Math.sin((i / 8) * Math.PI) * 12]], 12, i % 2 ? 0xffd21f : 0xffffff, 0.7);
        break;
      case 'button': // Robot
        inkShape(g, wonkyBox(-74, -76, 148, 104, 20, 4), body);
        inkStroke(g, [[0, -78], [6, -98], [0, -112]], 11, INK, 0.8);
        inkShape(g, starPoly(0, -114, 5, 20, 10), { fill: on ? 0xffd21f : 0x8c86b8, line: 5 });
        for (const s of [-1, 1]) {
          inkShape(g, ellipse(s * 32, -36, 21, 21), { fill: 0xffffff, line: 6 });
          g.circle(s * 32 + (on ? 0 : 5), on ? -34 : -28, 8).fill(INK);
        }
        lens(82, 24, 32);
        break;
    }
    inkStroke(g, [[-52, -22], [-36, -48], [-14, -60]], 11, 0xffffff, 0.2);
  }

  private drawSwitch(i: number, model: LampModel, level: number, layout: Layout, time: number): void {
    const g = this.panels[i]!.clear();
    const r = layout.switches[i]!;
    const [cx, cy] = [r.x + r.w / 2, r.y + r.h / 2];
    const pull = this.pulls[i] ?? null;
    const on = level >= 0.5;
    const lamp = layout.lamps[i]!;
    // Cable to the lamp.
    inkStroke(g, [[lamp.x + (cx - lamp.x) * 0.2, lamp.y + (cy - lamp.y) * 0.3], [(cx + lamp.x) / 2 + 14, (cy + lamp.y) / 2], [cx, cy - 30]], 9, INK, 0.8);
    const glow = on ? 0x5cf06a : 0xff4040;
    if (model === 'cord') {
      // The cord springs back after the pull.
      const target = pull ? Math.min(80, Math.max(0, pull.dy)) : 0;
      this.spring[i] = this.spring[i]! + (target - this.spring[i]!) * (pull ? 0.5 : 0.18);
      const y = cy + 8 + this.spring[i]! + (pull ? 0 : Math.sin(time * 2 + i) * 3);
      inkStroke(g, [[cx, -20], [cx + 4, (cy + y) / 2 - 34], [cx, y - 18]], 10, INK, 1);
      inkShape(g, starPoly(cx, y + 12, 5, 42, 22, Math.sin(time * 2 + i) * 0.1), { fill: on ? 0xffd21f : 0xff9ac4, line: 7, shade: true, lit: 0.8 });
      return;
    }
    inkShape(g, wonkyBox(r.x + 6, r.y + 8, r.w - 12, r.h - 16, 20, 3), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.93 });
    switch (model) {
      case 'toggle': {
        inkShape(g, ellipse(cx, cy, 26, 32), { fill: 0x8c86b8, line: 5 });
        const s = on ? -1 : 1;
        inkStroke(g, [[cx, cy], [cx + 2, cy + s * 18], [cx, cy + s * 34]], 24, INK, 0.9);
        inkShape(g, ellipse(cx, cy + s * 30, 16, 14), { fill: glow, line: 5, shade: true, lit: 0.75 });
        break;
      }
      case 'push': {
        // A rubber nose that gets squashed.
        const flat = pull ? 0.62 : 1 + Math.sin(time * 3 + i) * 0.03;
        inkShape(g, smooth([[-12, -34], [12, -34], [30, 2], [34, 20], [14, 30], [0, 26], [-14, 30], [-34, 20], [-30, 2]], true, 5).map(([x, y]): Pt => [cx + x * (2 - flat), cy + y * flat + (1 - flat) * 20]), { fill: on ? 0xff5f8a : 0xc9a2d8, line: 6, shade: true, lit: 0.82 });
        for (const s of [-1, 1]) g.ellipse(cx + s * 15 * (2 - flat), cy + 20, 6, 5 * flat).fill(INK);
        break;
      }
      case 'knob': {
        const turn = (on ? 0.9 : -0.9) + (pull ? Math.min(1, Math.hypot(pull.dx, pull.dy) / 60) * (on ? -1.8 : 1.8) : 0);
        inkShape(g, starPoly(cx, cy, 10, 36, 30, turn), { fill: 0xff8a1f, line: 6, shade: true, lit: 0.82 });
        inkStroke(g, [[cx, cy], [cx + Math.sin(turn) * 26, cy - Math.cos(turn) * 26]], 11, 0xffffff, 0.8);
        inkShape(g, ellipse(cx + 34, cy + 38, 8, 8), { fill: glow, line: 4 });
        // Turning arrow.
        inkStroke(g, [[cx - 38, cy - 20], [cx - 22, cy - 41], [cx + 4, cy - 47], [cx + 26, cy - 38]], 7, 0xff3d8b, 0.6);
        inkShape(g, [[cx + 20, cy - 52], [cx + 42, cy - 26], [cx + 12, cy - 28]], { fill: 0xff3d8b, line: 3 });
        break;
      }
      case 'dimmer': {
        // From moon to sun.
        g.circle(cx - 30, cy - 38, 11).fill(0x7a5cff).circle(cx - 25, cy - 41, 9).fill(0xffffff);
        inkShape(g, starPoly(cx + 30, cy - 37, 8, 14, 8, time * 0.5), { fill: 0xffd21f, line: 3 });
        inkStroke(g, [[cx - 11, cy - 37], [cx, cy - 37], [cx + 8, cy - 37]], 5, 0xff3d8b, 0.9);
        g.poly([cx + 5, cy - 45, cx + 15, cy - 37, cx + 5, cy - 29]).fill(0xff3d8b);
        inkStroke(g, [[cx - 36, cy], [cx, cy + 1], [cx + 36, cy]], 17, INK, 1);
        if (level > 0.04) inkStroke(g, [[cx - 34, cy], [cx - 34 + level * 34, cy], [cx - 34 + level * 68, cy]], 8, 0xffd21f, 1);
        inkShape(g, wonkyBox(cx - 47 + level * 68, cy - 25, 26, 50, 9, 2), { fill: glow, line: 5, shade: true, lit: 0.8 });
        break;
      }
      case 'button':
        inkShape(g, ellipse(cx, cy + 4, 35, 33), { fill: 0x8c86b8, line: 5 });
        inkShape(g, ellipse(cx, cy + (on || pull ? 2 : -6), 28, 26), { fill: glow, line: 5, shade: true, lit: 0.78 });
        g.ellipse(cx - 9, cy - 14, 8, 5).fill(0xffffff);
        break;
    }
  }
}
