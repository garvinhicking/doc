import { Container, Graphics } from 'pixi.js';
import type { Look } from '../core/look';
import { type Trinket, necklacePoint } from '../core/mess';
import { INK, type Pt, ellipse, inkShape, inkStroke, smooth, starPoly } from './ink';

const GOLD = 0xffd21f;
const BEADS = { none: [0xffffff], pearls: [0xffffff], gold: [GOLD], candy: [0xff6fae, 0xa5e52d, 0x57b8ff, GOLD] };
const FLOOR = 868;
const LIFE = 2.2;

export function drawEarring(g: Graphics, style: Look['earrings'], [x, y]: Pt, s: number): void {
  const gold = { fill: 0xffd21f, line: 5, shade: true, lit: 0.78 } as const;
  switch (style) {
    case 'hoop':
      g.circle(x, y + 26, 28).stroke({ color: INK, width: 19 }).circle(x, y + 26, 28).stroke({ color: 0xffd21f, width: 9 });
      break;
    case 'star':
      inkShape(g, starPoly(x, y + 20, 5, 30, 14, s * 0.2), gold);
      break;
    case 'tooth':
      g.circle(x, y + 2, 9).stroke({ color: INK, width: 9 }).circle(x, y + 2, 9).stroke({ color: 0xffd21f, width: 4 });
      inkShape(g, smooth([[-27, -24], [0, -15], [27, -24], [31, 6], [18, 42], [6, 16], [-6, 16], [-18, 42], [-31, 6]].map(([a, b]): Pt => [x + a!, y + 38 + b!]), true, 5), { fill: 0xffffff, line: 5, shade: 0xc9d3f7, lit: 0.82 });
      g.circle(x - 9, y + 34, 4).circle(x + 9, y + 34, 4).fill(INK);
      inkStroke(g, [[x - 7, y + 43], [x, y + 48], [x + 7, y + 43]], 4, INK, 0.5);
      break;
    default: break;
  }
}

export function drawNecklace(g: Graphics, style: Look['necklace']): void {
  if (style === 'none') return;
  const colors = BEADS[style];
  for (let i = 0; i <= 10; i++) {
    const { x, y } = necklacePoint((i / 10) * 2 - 1);
    const r = style === 'gold' ? 17 : 14 + (i % 3) * 2;
    inkShape(g, ellipse(x, y, r, style === 'gold' ? 11 : r), { fill: colors[i % colors.length]!, line: 5, shade: true, lit: 0.76 });
  }
  inkShape(g, starPoly(0, 860, 5, 34, 16), { fill: 0xff3d8b, line: 6, shade: true, lit: 0.8 });
}

interface Falling {
  g: Graphics;
  vx: number;
  vy: number;
  spin: number;
  age: number;
}

/** Clipped jewellery tumbles down and bounces on the tray. */
export class FallingTrinkets {
  readonly view = new Container();
  private readonly items: Falling[] = [];

  drop(what: Trinket, look: Look, x: number, y: number): void {
    if (what === 'necklace') {
      const colors = BEADS[look.necklace];
      for (let i = 0; i < 11; i++) {
        const at = necklacePoint((i / 10) * 2 - 1);
        this.add((g) => inkShape(g, ellipse(0, 0, 15, 15), { fill: colors[i % colors.length]!, line: 5, shade: true, lit: 0.76 }), at.x, at.y, (i - 5) * 62, -260 - (i % 3) * 130);
      }
    } else if (what === 'earring') this.add((g) => drawEarring(g, look.earrings, [0, -26], 1), x, y, x < 0 ? 90 : -90, -340);
    else this.add((g) => {
      for (const [color, width] of [[INK, 18], [GOLD, 8]] as const) g.moveTo(16, -12).arc(0, 0, 20, -0.7, Math.PI + 0.7).stroke({ color, width, cap: 'round' });
    }, x, y, 110, -380);
  }

  private add(draw: (g: Graphics) => void, x: number, y: number, vx: number, vy: number): void {
    const g = this.view.addChild(new Graphics());
    draw(g);
    g.position.set(x, y);
    this.items.push({ g, vx, vy, spin: vx / 16, age: 0 });
  }

  update(dt: number): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const p = this.items[i]!;
      p.age += dt;
      p.vy += 2100 * dt;
      p.g.x += p.vx * dt;
      p.g.y += p.vy * dt;
      p.g.rotation += p.spin * dt;
      if (p.g.y > FLOOR && p.vy > 0) {
        p.g.y = FLOOR;
        p.vy *= -0.52;
        p.vx *= 0.8;
        p.spin *= -0.7;
      }
      p.g.alpha = Math.min(1, (LIFE - p.age) * 3);
      if (p.age < LIFE) continue;
      p.g.destroy();
      this.items.splice(i, 1);
    }
  }
}
