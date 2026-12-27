import { Container, Graphics } from 'pixi.js';
import { isUpper, TOOTH_COUNT } from '../core/geometry';
import type { ReadonlyGameState } from '../core/game';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';

const FILM = 0x14233f;
const BONE = 0xc9f5ff;

/** Large x-ray film that drops in beside the head once the root was found, and stays until the syringe has worked. */
export class XrayView {
  readonly view = new Container();
  private readonly film = new Graphics();
  private readonly glow = new Graphics();
  private shown = 0;
  private tooth = 0;

  constructor() {
    this.view.addChild(this.film, this.glow);
    this.view.visible = false;
  }

  update(state: ReadonlyGameState, time: number, dt: number): void {
    // During a blackout the film would hang in front of a switch.
    const index = state.phase === 'treat' && state.lamps.every((l) => l.on) ? state.teeth.findIndex((t, i) => i < TOOTH_COUNT && t.problem === 'root' && !t.healed && t.step === 1) : -1;
    if (index >= 0) this.tooth = index;
    this.shown += ((index >= 0 ? 1 : 0) - this.shown) * (1 - Math.exp(-dt * 9));
    this.view.visible = this.shown > 0.02;
    if (!this.view.visible) return;
    this.view.position.set(-418, 222 - (1 - this.shown) * 600);
    this.view.rotation = -0.05 + Math.sin(time * 2.2) * 0.025;
    const t = state.teeth[this.tooth]!;
    this.draw(t.step === 0 ? t.progress : 1, isUpper(this.tooth) ? 1 : -1, time);
  }

  private draw(progress: number, f: number, time: number): void {
    const g = this.film.clear();
    inkShape(g, wonkyBox(-108, -140, 216, 280, 14, 5), { fill: 0xe8ecff, line: 8 });
    inkShape(g, wonkyBox(-92, -124, 184, 248, 8, 3), { fill: FILM, line: 5 });
    for (const s of [-1, 1]) inkShape(g, wonkyBox(s * 62 - 13, -162, 26, 42, 6, 2), { fill: 0xff3d8b, line: 5 });
    const place = (pts: readonly Pt[]): Pt[] => pts.map(([a, b]): Pt => [a, b * f]);
    const tooth: Pt[] = [[-54, 88], [0, 78], [54, 88], [64, 34], [52, -8], [42, -92], [22, -84], [8, -14], [-8, -14], [-22, -84], [-42, -92], [-52, -8], [-64, 34]];
    for (const s of [-1, 1]) {
      const neighbour = smooth(tooth.map(([a, b]): Pt => [a * 0.7 + s * 100, b * 0.9]), true, 5).map(([a, b]): Pt => [Math.max(-88, Math.min(88, a)), b]);
      g.poly(flat(place(neighbour))).fill(mix(FILM, BONE, 0.22 * progress));
    }
    g.poly(flat(place(smooth(tooth, true, 6)))).fill(mix(FILM, BONE, 0.15 + progress * 0.85));
    g.poly(flat(place(smooth([[-24, 32], [24, 32], [30, -72], [14, 4], [-14, 4], [-30, -72]], true, 4)))).fill(mix(FILM, BONE, 0.1 + progress * 0.35));

    const glow = this.glow.clear();
    // The culprits sit at the tips of the roots and do not like being seen.
    if (progress > 0.45) for (const s of [-1, 1]) {
      const r = 21 + Math.sin(time * 7 + s) * 3;
      const [cx, cy] = [s * 34, -92 * f];
      glow.poly(flat(starPoly(cx, cy, 9, r * 1.5, r, time * s * 0.6))).fill({ color: 0xff2a3d, alpha: 0.45 });
      inkShape(glow, ellipse(cx, cy, r, r * 0.92), { fill: 0xff2a3d, line: 4 });
      for (const e of [-1, 1]) {
        glow.circle(cx + e * 7, cy - 4, 6).fill(0xffffff);
        glow.circle(cx + e * 6, cy - 3, 2.6).fill(INK);
      }
      inkStroke(glow, [[cx - 7, cy + 10], [cx, cy + 6], [cx + 7, cy + 10]], 3.5, INK, 0.3);
    }
    if (progress < 1) {
      const y = 118 - progress * 236;
      inkStroke(glow, [[-86, y], [0, y], [86, y]], 7, 0x7dffb0, 1);
    }
  }
}
