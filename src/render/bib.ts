import { Container, Graphics } from 'pixi.js';
import type { Bib, BibStyle } from '../core/practice';
import { INK, type Pt, ellipse, inkShape, inkStroke, smooth, starPoly, wonkyBox } from './ink';

const W = 205;
const H = 250;
const SHAPE = smooth([[-128, 0], [-60, 34], [0, 42], [60, 34], [128, 0], [W - 14, 34], [W, 130], [W - 6, H], [-W + 6, H], [-W, 130], [-W + 14, 34]], true, 6);

/** Origin is the neckline, the cloth hangs down. */
export class BibView {
  readonly view = new Container();
  private readonly cloth = new Graphics();
  private readonly strap = new Graphics();

  constructor(private readonly style: BibStyle) {
    this.view.addChild(this.strap, this.cloth);
    this.drawCloth();
  }

  /** Strips are cut to the cloth so that patterns never leave the outline. */
  private stripe(y0: number, y1: number, color: number): void {
    const half = (y: number): number => (y < 34 ? 150 + y : W - 12);
    this.cloth.poly([-half(y0), y0, half(y0), y0, half(y1), y1, -half(y1), y1]).fill(color);
  }

  private drawCloth(): void {
    const g = this.cloth;
    const base: Record<BibStyle, number> = { white: 0xffffff, colorful: 0xffe45c, checked: 0xffffff, striped: 0xffffff, buttons: 0xa5e52d, clamps: 0x8be9d6, elastic: 0xffb3d4 };
    inkShape(g, SHAPE, { fill: base[this.style], line: 7, shade: true, lit: 0.95 });
    switch (this.style) {
      case 'white':
        inkShape(g, smooth([[-26, 78], [0, 84], [26, 78], [32, 102], [18, 136], [5, 112], [-5, 112], [-18, 136], [-32, 102]], true, 5), { fill: 0x57b8ff, line: 5 });
        break;
      case 'colorful':
        [[-140, 70, 0xff3d8b], [-70, 104, 0x3a7bff], [8, 74, 0x19d3b0], [84, 110, 0xff7a1a], [150, 66, 0x9b59f0], [-120, 170, 0x19d3b0], [-20, 176, 0xff3d8b], [70, 190, 0x3a7bff], [150, 170, 0xff3d8b]]
          .forEach(([x, y, c], i) => inkShape(g, i % 2 ? starPoly(x!, y!, 5, 27, 13, i) : ellipse(x!, y!, 20, 20), { fill: c!, line: 4 }));
        break;
      case 'checked':
        for (let row = 0; row < 6; row++) for (let col = 0; col < 9; col++) if ((row + col) % 2) g.rect(-176 + col * 39, 48 + row * 33, 39, 33).fill(0xff4a5e);
        break;
      case 'striped':
        for (let i = 0; i < 4; i++) this.stripe(58 + i * 48, 82 + i * 48, i % 2 ? 0xffd21f : 0x3a7bff);
        break;
      case 'buttons':
        [0xff3d8b, 0xffd21f, 0x57b8ff, 0xffffff].forEach((c, i) => {
          const y = 74 + i * 46;
          inkShape(g, ellipse(i % 2 ? 5 : -5, y, 18, 18), { fill: c, line: 5, shade: true, lit: 0.8 });
          for (const [x, dy] of [[-5, -5], [5, -5], [-5, 5], [5, 5]] as const) g.circle((i % 2 ? 5 : -5) + x, y + dy, 2.4).fill(INK);
        });
        break;
      case 'clamps':
        for (const s of [-1, 1]) inkShape(g, starPoly(s * 90, 130, 4, 34, 13), { fill: 0xffffff, line: 5 });
        break;
      case 'elastic':
        for (let i = 0; i < 4; i++) inkStroke(g, [[-150, 80 + i * 42], [-75, 92 + i * 42], [0, 80 + i * 42], [75, 92 + i * 42], [150, 80 + i * 42]], 10, 0xff3d8b, 0.8);
        break;
    }
  }

  update(bib: Bib | Readonly<Bib>, time: number): void {
    const age = time - bib.wornAt;
    const bounce = bib.worn ? Math.exp(-age * 5) * Math.sin(age * 26) : 0;
    this.view.scale.set(bib.worn ? 1 + bounce * 0.16 : 0.62, bib.worn ? 1 - bounce * 0.22 : 0.4);
    const g = this.strap.clear();
    if (!bib.worn) return;
    for (const s of [-1, 1]) {
      const from: Pt = [s * 126, 8];
      const to: Pt = [s * 84, -76];
      if (this.style === 'elastic') {
        const pts = Array.from({ length: 9 }, (_, i): Pt => [from[0] + (to[0] - from[0]) * (i / 8) + (i % 2 ? 9 : -9) * (1 - bounce), from[1] + (to[1] - from[1]) * (i / 8)]);
        inkStroke(g, pts, 17, INK, 1);
        inkStroke(g, pts, 7, 0xff3d8b, 1);
      } else if (this.style === 'clamps') {
        for (let i = 0; i < 5; i++) g.circle(from[0] + (to[0] - from[0]) * (i / 4), from[1] + (to[1] - from[1]) * (i / 4), 8).stroke({ color: INK, width: 5 });
        inkShape(g, wonkyBox(from[0] - 15, -20 + bounce * 14, 30, 52, 8, 2), { fill: 0xff8a1f, line: 6, shade: true, lit: 0.8 });
      } else {
        inkStroke(g, [from, [s * 112, -34], to], 24, INK, 1);
        inkStroke(g, [from, [s * 112, -34], to], 12, 0xffffff, 1);
        if (this.style === 'buttons') inkShape(g, ellipse(from[0], from[1], 17, 17), { fill: 0xff3d8b, line: 5 });
      }
    }
  }
}
