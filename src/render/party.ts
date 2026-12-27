import { Container, Graphics, Text } from 'pixi.js';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, starPoly } from './ink';

const TILES = [0xff6fae, 0xffd21f, 0x57b8ff, 0xa5e52d, 0xffffff, 0xb18cff];
const CHEERS = ['Zahntastisch!', 'Strahlemann-Alarm!', 'Blitzeblank!', 'Beißt wieder!'];

/** Disco ball, rotating light rays and the cheer banner. */
export class PartyView {
  readonly back = new Container();
  readonly front = new Container();
  private readonly rays = new Graphics();
  private readonly ball = new Graphics();
  private readonly sparks = new Graphics();
  private readonly banner = new Text({
    text: '', anchor: 0.5,
    style: { fontFamily: 'Bangers', fontSize: 104, fill: 0xffd21f, stroke: { color: INK, width: 20, join: 'round' }, letterSpacing: 3, padding: 24 },
  });

  constructor(private readonly cheers: readonly string[] = CHEERS) {
    this.back.addChild(this.rays);
    this.front.addChild(this.ball, this.sparks, this.banner);
    this.back.visible = this.front.visible = false;
  }

  update(active: boolean, elapsed: number, patientNumber: number, time: number, width: number): void {
    this.back.visible = this.front.visible = active;
    if (!active) return;
    const drop = 1 - (1 - Math.min(1, elapsed * 1.4)) ** 3;
    const y = -140 + drop * 330;
    // Beside the head, so brows and hair stay in view.
    this.back.x = this.ball.x = this.sparks.x = -Math.min(width / 2 - 110, 500);
    const r = this.rays.clear();
    for (let i = 0; i < 12; i++) {
      const a = time * 0.35 + (i / 12) * Math.PI * 2;
      const len = width;
      r.poly([0, y, Math.cos(a) * len, y + Math.sin(a) * len, Math.cos(a + 0.24) * len, y + Math.sin(a + 0.24) * len]).fill({ color: TILES[i % TILES.length]!, alpha: 0.9 });
    }
    const g = this.ball.clear();
    inkStroke(g, [[0, -80], [3, y / 2 - 50], [0, y - 80]], 10, INK, 1);
    inkShape(g, ellipse(0, y, 88, 88, 40), { fill: 0x9fb0f0, line: 9 });
    for (let row = -3; row <= 3; row++) {
      const ry = row * 24;
      const half = Math.sqrt(Math.max(0, 84 * 84 - ry * ry));
      for (let col = 0; col < 9; col++) {
        const t = ((col + time * 1.4) % 9) / 9;
        const x0 = -Math.cos(t * Math.PI) * half;
        const x1 = -Math.cos(Math.min(1, t + 0.1) * Math.PI) * half;
        const flash = (col * 7 + row * 5 + Math.floor(time * 6)) % 11 === 0;
        g.poly([x0, y + ry - 10, x1, y + ry - 10, x1, y + ry + 10, x0, y + ry + 10]).fill(flash ? 0xffffff : TILES[(((col + row * 2) % 6) + 6) % 6]!);
      }
    }
    const s = this.sparks.clear();
    for (let i = 0; i < 4; i++) {
      const pulse = Math.max(0, Math.sin(time * 5 + i * 1.7));
      const at: Pt = [Math.cos(i * 1.9) * 70, y + Math.sin(i * 1.9) * 64];
      s.poly(flat(starPoly(at[0], at[1], 4, 44 * pulse + 0.1, 9 * pulse + 0.1))).fill(0xffffff);
    }
    this.banner.text = this.cheers[(patientNumber - 1) % this.cheers.length]!;
    const pop = Math.min(1, Math.max(0, elapsed * 2.4 - 0.5));
    this.banner.scale.set((pop + Math.sin(pop * Math.PI) * 0.35) * Math.min(1, (width - 60) / 900));
    this.banner.rotation = -0.05 + Math.sin(time * 3) * 0.02;
    this.banner.position.set(40, 92);
  }
}
