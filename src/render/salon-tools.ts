import { Container, Graphics } from 'pixi.js';
import { BLUSHES, DYES, LIPS, SHADOWS, type SalonTool } from '../core/salon-content';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';
import { drawJewel, drawPin } from './salon-head';
import type { Art } from './tools';

export const SALON_TOOL_NAMES: Record<SalonTool, string> = {
  spray: 'Brause', shampoo: 'Shampoo', blower: 'Föhn', scissors: 'Schere', clipper: 'Haarschneider', comb: 'Kamm', tonic: 'Haarwuchsmittel',
  dye: 'Haarfarbe', roller: 'Lockenwickler', iron: 'Lockenstab', braider: 'Flechten', dreader: 'Dreadlocks', knotter: 'Knoten', pin: 'Haarpins',
  shaver: 'Rasierer', stencil: 'Schablone', ring: 'Ringe', stud: 'Stecker',
  shadow: 'Lidschatten', liner: 'Lidstrich', mascara: 'Wimperntusche', blush: 'Rouge', lipstick: 'Lippenstift', pad: 'Wattepad',
};
export const SALON_TRAY_NAMES = ['Schneiden', 'Frisur', 'Bart & Schmuck', 'Schminken'] as const;
const STEEL = 0xdfe6ff;

/** The colour that goes with the choice, for tools that have one. */
export const tintOf = (tool: SalonTool, choice: number): number | null =>
  ({ dye: DYES, shadow: SHADOWS, lipstick: LIPS, blush: BLUSHES } as Partial<Record<SalonTool, readonly number[]>>)[tool]?.[choice] ?? null;

/** A salon tool with its tip at the origin and the handle pointing down. */
export class SalonToolArt implements Art {
  readonly view = new Container();
  private readonly base = new Graphics();
  private readonly moving = new Graphics();
  private choice = 0;

  constructor(readonly id: SalonTool) {
    this.view.addChild(this.moving, this.base);
    this.draw();
  }

  /** Shows the chosen colour or shape. */
  choose(choice: number): void {
    if (choice === this.choice) return;
    this.choice = choice;
    this.draw();
  }

  private draw(): void {
    const g = this.base.clear();
    const handle = (fill: number, y = 110, half = 26): void => inkShape(g, smooth([[-half, y], [half, y - 4], [half + 9, y + 50], [half + 3, 300], [-half - 2, 300], [-half - 9, y + 50]], true, 6), { fill, line: 7, shade: true, lit: 0.86 });
    const tint = tintOf(this.id, this.choice);
    switch (this.id) {
      case 'spray':
        inkShape(g, smooth([[-14, 92], [14, 92], [17, 150], [-15, 150]], true, 5), { fill: STEEL, line: 6 });
        handle(0x3a7bff, 138);
        inkShape(g, smooth([[-50, 8], [48, 2], [56, 40], [26, 100], [-24, 102], [-56, 44]], true, 6), { fill: 0x5fd0ff, line: 7, shade: true, lit: 0.86 });
        for (const x of [-32, -11, 11, 32]) g.circle(x, 20, 5).fill(INK);
        break;
      case 'shampoo':
        inkShape(g, smooth([[-30, 14], [-34, -8], [-12, -24], [10, -18], [30, -26], [36, 0], [22, 18]], true, 6), { fill: 0xffffff, line: 5, shade: 0xc9e4ff, lit: 0.82 });
        inkShape(g, wonkyBox(-10, 14, 20, 34, 4, 1), { fill: STEEL, line: 5 });
        inkShape(g, wonkyBox(-34, 44, 68, 32, 9, 2), { fill: 0xffd21f, line: 6 });
        inkShape(g, smooth([[-44, 78], [44, 76], [62, 130], [56, 296], [-56, 298], [-62, 130]], true, 6), { fill: 0xb18cff, line: 7, shade: true, lit: 0.88 });
        for (const [x, y, r] of [[-18, 170, 19], [16, 150, 14], [14, 200, 22]] as const) inkShape(g, ellipse(x, y, r, r, 16), { fill: 0xffffff, line: 4 });
        break;
      case 'blower':
        handle(0xff8ac6, 132, 21);
        inkShape(g, wonkyBox(-32, 0, 64, 42, 8, 2), { fill: 0x4b3b7a, line: 6 });
        inkShape(g, smooth([[-38, 36], [38, 34], [72, 90], [58, 152], [0, 172], [-56, 152], [-70, 92]], true, 6), { fill: 0xff5fae, line: 7, shade: true, lit: 0.86 });
        inkShape(g, starPoly(0, 100, 5, 30, 14), { fill: 0xffd21f, line: 5 });
        break;
      case 'clipper':
        handle(0x18b89a, 56, 34);
        inkShape(g, wonkyBox(-40, 26, 80, 40, 9, 2), { fill: 0xffd21f, line: 6 });
        for (let i = 0; i < 6; i++) inkShape(g, [[-37 + i * 13, 30], [-31 + i * 13, 0], [-26 + i * 13, 30]], { fill: STEEL, line: 4 });
        inkShape(g, ellipse(0, 124, 15, 20), { fill: 0xff3d8b, line: 5 });
        break;
      case 'comb':
        inkShape(g, wonkyBox(4, -26, 34, 320, 13, 2), { fill: 0xffb03a, line: 7, shade: true, lit: 0.86 });
        for (let i = 0; i < 10; i++) inkShape(g, wonkyBox(-34, -20 + i * 18, 44, 10, 4, 0.5), { fill: 0xffb03a, line: 4 });
        break;
      case 'tonic':
        inkShape(g, wonkyBox(-14, 6, 28, 46, 5, 1), { fill: STEEL, line: 6 });
        inkShape(g, wonkyBox(-26, 46, 52, 34, 8, 2), { fill: 0xff7a1a, line: 6 });
        inkShape(g, smooth([[-34, 82], [34, 80], [64, 150], [58, 296], [-58, 298], [-64, 150]], true, 6), { fill: 0x7be04f, line: 7, shade: true, lit: 0.88 });
        inkShape(g, wonkyBox(-42, 158, 84, 88, 10, 3), { fill: 0xffffff, line: 5 });
        // A moustache on the label says it all.
        for (const s of [-1, 1]) inkShape(g, smooth([[0, 200], [s * 18, 188], [s * 34, 202], [s * 30, 184], [s * 38, 214], [s * 14, 214]], true, 5), { fill: INK, line: 0 });
        break;
      case 'dye':
        handle(0x4b3b7a, 96, 17);
        inkShape(g, wonkyBox(-32, 56, 64, 48, 10, 2), { fill: STEEL, line: 6 });
        inkShape(g, smooth([[-30, 60], [-34, 18], [-14, -8], [10, 2], [32, -4], [32, 58]], true, 5), { fill: tint!, line: 6, shade: true, lit: 0.84 });
        break;
      case 'roller':
        inkShape(g, wonkyBox(-40, -30, 80, 150, 24, 3), { fill: 0xff5fae, line: 7, shade: true, lit: 0.86 });
        for (let i = 0; i < 9; i++) g.circle(-20 + (i % 3) * 20, 4 + Math.floor(i / 3) * 40, 7).fill(INK);
        handle(0xffd21f, 118, 13);
        break;
      case 'iron':
        inkShape(g, wonkyBox(-15, -20, 30, 166, 13, 1), { fill: STEEL, line: 6, shade: 0x9aa6d8, lit: 0.82 });
        inkShape(g, smooth([[16, 20], [30, 60], [32, 150], [16, 146]], true, 5), { fill: 0xb9c5f5, line: 5 });
        handle(0x9b59f0, 136);
        inkShape(g, ellipse(0, 186, 11, 11), { fill: 0xff3d3d, line: 5 });
        break;
      case 'braider':
        for (let i = 0; i < 7; i++) for (const s of [-1, 1]) {
          const y = 14 + i * 34 + (s > 0 ? 17 : 0);
          inkShape(g, ellipse(0, 0, 32, 19, 20).map(([u, v]): Pt => [s * 15 + u * 0.75 + v * 0.66 * s, y - u * 0.66 * s + v * 0.75]), { fill: 0xffc21a, line: 5, shade: true, lit: 0.84 });
        }
        inkShape(g, [[-18, 6], [18, 4], [24, -34], [6, -20], [0, -44], [-8, -20], [-24, -32]], { fill: 0xffc21a, line: 5 });
        inkShape(g, wonkyBox(-24, -6, 48, 20, 7, 2), { fill: 0xff3d8b, line: 6 });
        break;
      case 'dreader':
        for (const [x, c] of [[-28, 0x7a3b1d], [28, 0xb05a2a], [0, 0x8a4a22]] as const) {
          inkShape(g, smooth([[x - 14, 270], [x - 20, 130], [x - 13, 0], [x, -18], [x + 14, 0], [x + 20, 130], [x + 15, 270]], true, 6), { fill: c, line: 6, shade: true, lit: 0.88 });
          for (let y = 20; y < 250; y += 34) inkStroke(g, [[x - 14, y], [x, y + 8], [x + 15, y - 2]], 6, mix(c, INK, 0.6), 0.2);
        }
        inkShape(g, wonkyBox(-52, 206, 104, 34, 12, 3), { fill: 0xffd21f, line: 6 });
        break;
      case 'knotter':
        inkShape(g, smooth([[-34, 96], [34, 96], [50, 180], [36, 292], [-36, 292], [-50, 180]], true, 6), { fill: 0xff7a1a, line: 7, shade: true, lit: 0.88 });
        inkShape(g, ellipse(0, 44, 62, 56), { fill: 0xff7a1a, line: 7, shade: true, lit: 0.84 });
        inkStroke(g, [[-40, 54], [-6, 10], [34, 38], [6, 72], [-14, 50]], 9, 0xa63d10, 0.2);
        inkShape(g, wonkyBox(-46, 92, 92, 24, 10, 2), { fill: 0x5fd0ff, line: 6 });
        break;
      case 'pin':
        inkShape(g, smooth([[-10, 30], [10, 30], [16, 160], [4, 290], [-6, 290], [-16, 160]], true, 5), { fill: STEEL, line: 6, shade: 0x9aa6d8, lit: 0.82 });
        drawPin(g, this.choice, 0, 6, 1.9);
        break;
      case 'shaver':
        handle(0xff7a1a, 78, 16);
        inkShape(g, wonkyBox(-52, 0, 104, 34, 9, 2), { fill: STEEL, line: 6, shade: 0x9aa6d8, lit: 0.82 });
        for (const y of [9, 19]) inkStroke(g, [[-42, y], [42, y]], 5, INK, 0.7);
        inkShape(g, smooth([[-26, 34], [26, 34], [16, 84], [-16, 84]], true, 5), { fill: 0xffb27a, line: 6 });
        break;
      case 'stencil':
        inkShape(g, smooth([[-78, 40], [-40, -6], [40, -10], [80, 34], [66, 150], [0, 196], [-66, 152]], true, 6), { fill: 0x5fd0ff, line: 7, shade: true, lit: 0.9 });
        this.drawShape(g);
        handle(0x3a7bff, 186, 15);
        break;
      case 'ring': case 'stud':
        inkShape(g, wonkyBox(-46, 70, 92, 224, 18, 3), { fill: 0xff9ac4, line: 7, shade: true, lit: 0.9 });
        inkShape(g, wonkyBox(-32, 92, 64, 50, 10, 2), { fill: 0xffffff, line: 5 });
        inkStroke(g, [[-18, 118], [0, 128], [20, 114]], 7, INK, 0.3);
        drawJewel(g, { kind: this.id, style: this.choice }, 0, this.id === 'ring' ? 14 : 22, 2.1);
        break;
      case 'shadow': case 'blush':
        handle(this.id === 'shadow' ? 0x9b59f0 : 0xff8a3d, 104, 14);
        inkShape(g, wonkyBox(-20, 70, 40, 44, 8, 2), { fill: STEEL, line: 6 });
        inkShape(g, this.id === 'shadow' ? smooth([[-18, 74], [-24, 26], [0, -10], [24, 24], [18, 74]], true, 6) : smooth([[-22, 76], [-50, 26], [-30, -10], [30, -12], [50, 24], [22, 76]], true, 6), { fill: tint!, line: 6, shade: true, lit: 0.82 });
        break;
      case 'liner':
        inkShape(g, [[-15, 62], [0, -4], [15, 62]], { fill: 0xffe0b8, line: 6 });
        inkShape(g, [[-6, 22], [0, -6], [6, 22]], { fill: INK, line: 2 });
        inkShape(g, wonkyBox(-19, 58, 38, 236, 7, 2), { fill: 0x4b3b7a, line: 7, shade: true, lit: 0.84 });
        break;
      case 'mascara':
        inkShape(g, wonkyBox(-5, 60, 10, 70, 3, 0.5), { fill: STEEL, line: 5 });
        for (let i = 0; i < 9; i++) inkStroke(g, [[-18 + Math.abs(i - 4) * 1.5, -8 + i * 9], [0, -10 + i * 9], [18 - Math.abs(i - 4) * 1.5, -6 + i * 9]], 8, INK, 0.5);
        handle(0x19d3b0, 122, 19);
        break;
      case 'lipstick':
        inkShape(g, smooth([[-23, 86], [-24, 20], [4, -12], [24, 4], [23, 86]], true, 4), { fill: tint!, line: 6, shade: true, lit: 0.82 });
        inkShape(g, wonkyBox(-30, 80, 60, 66, 7, 2), { fill: 0xffd21f, line: 6, shade: true, lit: 0.82 });
        inkShape(g, wonkyBox(-40, 138, 80, 156, 11, 2), { fill: 0x4b3b7a, line: 7, shade: true, lit: 0.88 });
        break;
      case 'pad':
        inkShape(g, ellipse(0, 40, 62, 60), { fill: 0xffffff, line: 7, shade: 0xc9d3f7, lit: 0.88 });
        for (const [x, y] of [[-24, 24], [8, 12], [28, 42], [-8, 56], [-30, 60], [16, 76]] as const) inkStroke(g, [[x - 7, y], [x, y + 5], [x + 7, y]], 5, 0x9aa6d8, 0.3);
        break;
      case 'scissors': break;
    }
  }

  private drawShape(g: Graphics): void {
    const dark = 0x1f4f9b;
    if (this.choice === 0 || this.choice === 3) for (const s of [-1, 1]) g.poly(flat(smooth([[0, 64], [s * 24, 50], [s * 50, 74], [s * 24, 80]], true, 5))).fill(dark);
    if (this.choice === 1 || this.choice === 3) g.poly(flat(smooth([[-22, 104], [22, 104], [14, 150], [0, 172], [-14, 150]], true, 5))).fill(dark);
    if (this.choice === 2) for (const s of [-1, 1]) g.poly(flat(smooth([[s * 42, 30], [s * 60, 34], [s * 54, 120], [s * 38, 128]], true, 5))).fill(dark);
  }

  update(time: number, working: boolean): void {
    const g = this.moving.clear();
    const beat = (rate: number): number => (working ? Math.sin(time * rate) : 0);
    this.base.position.set(0, 0);
    this.base.rotation = 0;
    this.base.scale.set(1);
    switch (this.id) {
      case 'scissors': {
        const open = working ? 0.12 + Math.abs(Math.sin(time * 14)) * 0.3 : 0.22;
        for (const s of [-1, 1]) {
          const a = s * open;
          const at = (pts: readonly Pt[]): Pt[] => pts.map(([x, y]): Pt => [x * Math.cos(a) - (y - 110) * Math.sin(a), 110 + x * Math.sin(a) + (y - 110) * Math.cos(a)]);
          inkShape(g, at([[-3 * s, -16], [15 * s, 40], [16 * s, 120], [-9 * s, 124]]), { fill: STEEL, line: 6, shade: 0x9aa6d8, lit: 0.8 });
          inkShape(g, at(smooth([[-12 * s, 112], [12 * s, 112], [-4 * s, 190], [-24 * s, 190]], true, 5)), { fill: 0xff3d8b, line: 6 });
          const [cx, cy] = at([[-22 * s, 226]])[0]!;
          g.ellipse(cx, cy, 33, 42).stroke({ color: INK, width: 27 }).ellipse(cx, cy, 33, 42).stroke({ color: 0xff3d8b, width: 14 });
        }
        inkShape(g, ellipse(0, 110, 11, 11), { fill: 0xffd21f, line: 5 });
        break;
      }
      case 'spray': this.base.y = Math.abs(beat(37)) * 5; break;
      case 'blower':
        this.base.x = beat(90) * 1.6;
        for (let i = 0; i < 5 && working; i++) inkStroke(g, [[-28 + i * 14, -4], [-34 + i * 17, -22 - ((time * 170 + i * 17) % 30)]], 6, 0xffb03a, 0.3);
        break;
      case 'clipper': this.base.x = beat(110) * 2.6; break;
      case 'iron':
        this.base.rotation = beat(9) * 0.16;
        for (let i = 0; i < 3 && working; i++) { const t = (time * 1.3 + i / 3) % 1; g.circle(Math.sin(i * 4 + time * 3) * 18, -26 - t * 70, 10 + t * 10).fill({ color: 0xffffff, alpha: 0.7 * (1 - t) }); }
        break;
      case 'comb': case 'dye': case 'blush': case 'shampoo': this.base.position.set(beat(13) * 9, beat(26) * 4); break;
      case 'shadow': case 'lipstick': this.base.x = beat(10) * 8; break;
      case 'mascara': case 'liner': this.base.rotation = beat(14) * 0.1; break;
      case 'shaver': this.base.y = beat(18) * 6; break;
      case 'tonic': this.base.rotation = beat(20) * 0.09; break;
      case 'braider': case 'dreader': case 'knotter': case 'roller': this.base.rotation = beat(22) * 0.14; break;
      case 'pad': this.base.position.set(beat(12) * 10, working ? Math.cos(time * 12) * 8 : 0); break;
      default: break;
    }
  }
}
