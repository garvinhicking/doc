import { Container, Graphics } from 'pixi.js';
import type { Bib, BibStyle } from '../core/practice';
import { INK, type Pt, ellipse, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';

/** Wide cape: only its wings beside the chin stay visible above the tray. */
const SHAPE = smooth([[-150, -34], [-70, 22], [0, 34], [70, 22], [150, -34], [236, -86], [318, -62], [344, 40], [330, 190], [0, 214], [-330, 190], [-344, 40], [-318, -62], [-236, -86]], true, 6);
const COLORS: Record<BibStyle, number> = { white: 0xffffff, colorful: 0xffe45c, checked: 0xffffff, striped: 0xffffff, buttons: 0xa5e52d, clamps: 0x8be9d6, elastic: 0xffb3d4 };
const POP = 0.14;

const inside = (x: number, y: number): boolean => {
  const ax = Math.abs(x);
  const top = ax < 150 ? 44 : ax < 236 ? -26 - (ax - 150) * 0.6 : -70 + (ax - 236) * 0.2;
  return y > top && ax < 322;
};

/** Origin is the neckline, the cloth hangs down. */
export class BibView {
  readonly view = new Container();
  private readonly cloth = new Graphics();
  private readonly fastener = new Graphics();
  private settled = false;

  constructor(private readonly style: BibStyle) {
    this.view.addChild(this.cloth, this.fastener);
    this.drawCloth();
  }

  private drawCloth(): void {
    const g = this.cloth;
    inkShape(g, SHAPE, { fill: COLORS[this.style], line: 7, shade: true, lit: 0.96 });
    const grid = (stepX: number, stepY: number, draw: (x: number, y: number, i: number) => void): void => {
      let i = 0;
      for (let y = -48; y < 180; y += stepY) for (let x = -300; x <= 300; x += stepX) if (inside(x, y)) draw(x, y, i++);
    };
    switch (this.style) {
      case 'white':
        for (const s of [-1, 1]) inkShape(g, smooth([[-26, -26], [0, -18], [26, -26], [31, 2], [18, 40], [6, 16], [-6, 16], [-18, 40], [-31, 2]], true, 5).map(([x, y]): Pt => [s * 262 + x, y + 2]), { fill: 0x57b8ff, line: 5 });
        break;
      case 'colorful':
        grid(60, 56, (x, y, i) => {
          const fill = [0xff3d8b, 0x3a7bff, 0x19d3b0, 0xff7a1a, 0x9b59f0][(i * 3) % 5]!;
          inkShape(g, i % 2 ? starPoly(x, y + 14, 5, 25, 12, i) : ellipse(x, y + 14, 17, 17), { fill, line: 4 });
        });
        break;
      case 'checked':
        grid(33.33, 33, (x, y) => { if ((Math.round((x + 300) / 33.33) + Math.round((y + 48) / 33)) % 2) g.rect(x - 16, y - 8, 33, 33).fill(0xff4a5e); });
        break;
      case 'striped':
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) inkStroke(g, [[s * (178 + i * 40), -40 - Math.min(i, 2) * 8], [s * (186 + i * 40), 50], [s * (180 + i * 38), 180]], 19, i % 2 ? 0xffd21f : 0x3a7bff, 1);
        break;
      case 'clamps':
        grid(74, 62, (x, y) => inkShape(g, starPoly(x, y + 16, 4, 23, 9), { fill: 0xffffff, line: 4 }));
        break;
      case 'elastic':
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) inkStroke(g, [[s * 172, -14 + i * 42], [s * 212, -26 + i * 42], [s * 252, -12 + i * 42], [s * 316, -24 + i * 42]], 10, 0xff3d8b, 0.8);
        break;
      case 'buttons':
        break;
    }
  }

  /** Every model is fastened in its own way, one side after the other. */
  private drawFastener(age: number, worn: boolean): void {
    const g = this.fastener.clear();
    const pop = (at: number): number => {
      const t = worn ? age - at : 9;
      return t <= 0 ? 0 : 1 + Math.exp(-t * 9) * Math.sin(t * 34) * 0.7;
    };
    if (this.style === 'buttons') {
      [[-268, -30], [-256, 24], [256, 24], [268, -30]].forEach(([x, y], i) => {
        const k = pop(i * POP);
        if (k <= 0) return;
        inkShape(g, ellipse(x!, y!, 22 * k, 22 * k), { fill: [0xff3d8b, 0xffd21f, 0x57b8ff, 0xffffff][i]!, line: 5, shade: true, lit: 0.8 });
        for (const [dx, dy] of [[-6, -6], [6, -6], [-6, 6], [6, 6]] as const) g.circle(x! + dx * k, y! + dy * k, 3).fill(INK);
      });
    }
    if (!worn) return;
    for (const s of [-1, 1]) {
      const k = pop(s < 0 ? 0.12 : 0.36);
      const from: Pt = [s * 246, -68];
      const to: Pt = [s * 196, -170];
      if (this.style === 'elastic') {
        const wave = Math.exp(-age * 2.6) * Math.sin(age * 38) * 26 + 9;
        const pts = Array.from({ length: 9 }, (_, i): Pt => [from[0] + (to[0] - from[0]) * (i / 8) + (i % 2 ? wave : -wave), from[1] + (to[1] - from[1]) * (i / 8)]);
        inkStroke(g, pts, 18, INK, 1);
        inkStroke(g, pts, 8, 0xff3d8b, 1);
        continue;
      }
      inkStroke(g, [from, [s * 226, -120], to], 24, INK, 1);
      inkStroke(g, [from, [s * 226, -120], to], 12, this.style === 'clamps' ? 0xdfe6ff : COLORS[this.style], 1);
      if (k <= 0) continue;
      const at = (x: number, y: number): Pt => [from[0] + x * k * s, from[1] + y * k + 8];
      if (this.style === 'clamps') {
        const gape = Math.max(0, k - 1) * 40 + 6;
        for (const d of [-1, 1]) inkShape(g, ([[-6, -30], [16, -34 - gape], [34, -10], [30, 26 + d * gape], [4, 22]] as Pt[]).map(([x, y]) => at(x * d, y)), { fill: 0xff8a1f, line: 6, shade: true, lit: 0.8 });
      } else if (this.style === 'checked') {
        for (const d of [-1, 1]) inkShape(g, smooth(([[0, 0], [d * 34, -24], [d * 44, 4], [d * 32, 24]] as Pt[]).map(([x, y]) => at(x, y)), true, 5), { fill: 0xff4a5e, line: 6, shade: true, lit: 0.8 });
        inkShape(g, ellipse(...at(0, 0), 11 * k, 11 * k), { fill: 0xffffff, line: 5 });
      } else if (this.style === 'striped') {
        inkStroke(g, [at(-26, 30), at(0, 2), at(28, 34)], 20, INK, 0.8);
        inkStroke(g, [at(-26, 30), at(0, 2), at(28, 34)], 10, 0xffd21f, 0.8);
        inkShape(g, ellipse(...at(0, 0), 18 * k, 15 * k), { fill: 0x3a7bff, line: 5 });
      } else if (this.style === 'colorful') {
        inkShape(g, smooth(([[0, 28], [-30, -2], [-22, -24], [0, -10], [22, -24], [30, -2]] as Pt[]).map(([x, y]) => at(x, y)), true, 5), { fill: 0xff3d6e, line: 6, shade: true, lit: 0.8 });
      } else if (this.style === 'white') {
        inkShape(g, wonkyBox(-32, -13, 64, 26, 9, 3).map(([x, y]) => at(x * 0.8 - y * 0.6, x * 0.6 + y * 0.8)), { fill: 0xffc98f, line: 6 });
      }
    }
  }

  update(bib: Readonly<Bib>, time: number): void {
    const age = time - bib.wornAt;
    const bounce = bib.worn ? Math.exp(-age * 5) * Math.sin(age * 26) : 0;
    this.view.scale.set(bib.worn ? 1 + bounce * 0.12 : 0.47, bib.worn ? 1 - bounce * 0.2 : 0.42);
    if (this.settled) return;
    this.drawFastener(age, bib.worn);
    this.settled = bib.worn && age > 2.5;
  }
}
