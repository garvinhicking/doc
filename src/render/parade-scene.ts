import { Container, Graphics } from 'pixi.js';
import { PARADE_COLS, PARADE_GOALS, PARADE_ROWS, PARADE_SECONDS, type ParadeEvent, RIPE, type ReadonlyParadeState, STREAK } from '../core/parade';
import type { Head } from '../core/salon-head';
import { FinaleFrame } from './finale-frame';
import { at, turned } from './clinic-draw';
import { label } from './controls';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';

const [CELL_W, CELL_H, TOP] = [152, 158, 226];
export const placeOfBubble = (index: number): { x: number; y: number } => ({ x: ((index % PARADE_COLS) - (PARADE_COLS - 1) / 2) * CELL_W, y: TOP + Math.floor(index / PARADE_COLS) * CELL_H });
/** The bubble under a finger. */
export function bubbleAt(x: number, y: number): number | null {
  const [col, row] = [Math.round(x / CELL_W + (PARADE_COLS - 1) / 2), Math.round((y - TOP) / CELL_H)];
  return col < 0 || row < 0 || col >= PARADE_COLS || row >= PARADE_ROWS ? null : row * PARADE_COLS + col + 0;
}
export const PARADE_VERDICTS = ['', 'Geploppt ist geploppt! Ein Stern.', 'Plopp-Profi! Zwei Sterne.', 'Plopp-Weltmeister! Drei Sterne!'] as const;
const COLORS = [0xff8ac6, 0x57b8ff, 0xa5e52d, 0xb18cff] as const;

/** The popping parade on the screen. */
export class ParadeScene extends FinaleFrame {
  private readonly mat = new Graphics();
  private readonly life = new Graphics();
  private readonly streakText = label('', 60, 'Bangers', 0xffd21f);
  private matKey = '';
  /** Moments of the last pop and squeak of each place, for wobbling. */
  private readonly popped = new Map<number, number>();
  private readonly squeaked = new Map<number, number>();
  private readonly game = new Container();

  constructor(width: number, compact: boolean) {
    super(width, compact, PARADE_VERDICTS);
    this.streakText.style.stroke = { color: INK, width: 11, join: 'round' };
    this.game.addChild(this.mat, this.life, this.streakText);
    this.stage.addChild(this.game);
  }

  override seat(head: Head): void {
    super.seat(head);
    this.popped.clear();
    this.squeaked.clear();
  }

  handle(event: ParadeEvent): void {
    if (event.type === 'finished') return this.finish(event.stars);
    const { x, y } = placeOfBubble(event.index);
    switch (event.type) {
      case 'popped':
        this.popped.set(event.index, this.time);
        this.fx.burst('foam', event.gold ? 20 : 11, x, y, { speed: 460, life: 0.6, tint: event.gold ? 0xffe066 : 0xfff3b0 });
        if (event.gold) this.fx.burst('star', 9, x, y, { speed: 380, life: 0.7 });
        if (event.streak % STREAK === 0) { this.say(`${event.streak} in Serie! Plus 2 extra!`, 1.6); this.fx.burst('confetti', 20, x, y, { speed: 520, life: 1.2 }); }
        break;
      case 'squeaked': this.squeaked.set(event.index, this.time); this.say('Quietsch! Die ist noch nicht reif. Warte aufs Leuchten!', 1.8); break;
      case 'flew': this.fx.burst('star', 4, x, y, { speed: 240, life: 0.5 }); break;
      case 'burst': this.popped.set(event.index, this.time); this.fx.burst('puff', 5, x, y, { speed: 160, life: 0.5 }); break;
    }
  }

  private drawMat(): void {
    const key = String(this.layout.width);
    if (key === this.matKey) return;
    this.matKey = key;
    const g = this.mat.clear();
    const half = this.layout.width / 2 + 60;
    g.rect(-half, -200, half * 2, 1500).fill(0x3a7bff);
    for (let i = 0; i < 40; i++) g.circle(-half + ((i * 197) % (half * 2)), (i * 131) % 1000, 13 + (i % 4) * 7).fill({ color: 0xffffff, alpha: 0.1 });
    inkShape(g, wonkyBox(-560, 138, 1120, 684, 54, 6), { fill: 0xffd9ec, line: 12, shade: true, lit: 0.97 });
    for (let i = 0; i < PARADE_COLS * PARADE_ROWS; i++) { const { x, y } = placeOfBubble(i); g.poly(flat(ellipse(x, y, 66, 66, 32))).fill(0xf2b8d4); }
  }

  private drawBubble(g: Graphics, b: ReadonlyParadeState['bubbles'][number], i: number): void {
    const { time } = this;
    const { x, y } = placeOfBubble(i);
    const gone = time - (this.popped.get(i) ?? -9);
    if (gone < 0.35) for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; const r = 40 + gone * 150; inkStroke(g, [[x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a) * (r + 16), y + Math.sin(a) * (r + 16)], [x + Math.cos(a) * (r + 30), y + Math.sin(a) * (r + 30)]], 13 * (1 - gone / 0.35), INK, 0.4); }
    if (b.size <= 0.02) return;
    const ripe = b.size > RIPE;
    const over = Math.max(0, (b.size - 0.82) / 0.18);
    const squeak = Math.max(0, 1 - (time - (this.squeaked.get(i) ?? -9)) * 3);
    const wob = Math.sin(time * (ripe ? 10 : 3) + i) * (ripe ? 3 : 1) + Math.sin(time * 45) * (over * 5 + squeak * 7);
    const r = 16 + Math.min(1, b.size / RIPE) * 38 + over * 9;
    if (ripe) g.circle(x, y, r + 11 + Math.sin(time * 8 + i) * 4).fill({ color: 0xffffff, alpha: 0.75 });
    const fill = b.kind === 'gold' ? 0xffc62a : ripe ? COLORS[i % 4]! : mix(COLORS[i % 4]!, 0xffffff, 0.45);
    inkShape(g, ellipse(x, y, r + wob, r - wob, 30), { fill, line: 7, shade: true, lit: 0.86 });
    inkStroke(g, at([[-0.6, -0.2], [-0.4, -0.6], [0, -0.7]], x, y, r), r * 0.2, 0xffffff, 0.2);
    if (ripe && b.kind !== 'beetle') inkShape(g, ellipse(x + 2, y - r * 0.55, r * 0.34, r * 0.28, 18), { fill: 0xfffbe0, line: 4 });
    const k = r / 54;
    for (const s of [-1, 1]) { g.circle(x + s * 17 * k, y, (over > 0.3 ? 11 : 8) * k).fill(0xffffff).stroke({ color: INK, width: 4 * k }).circle(x + s * 17 * k, y + 1, 3.6 * k).fill(INK); }
    if (ripe) g.ellipse(x, y + 21 * k, 8 * k, (6 + over * 6) * k).fill(INK); else inkStroke(g, [[x - 9 * k, y + 18 * k], [x, y + 23 * k], [x + 9 * k, y + 18 * k]], 5 * k, INK, 0.4);
    if (b.kind === 'gold') g.poly(flat(starPoly(x + r * 0.7, y - r * 0.7, 4, 21 + Math.sin(time * 9) * 5, 6))).fill(0xffffff).stroke({ color: INK, width: 3 });
    if (b.kind === 'beetle') this.drawBeetle(g, x, y - r * 0.5);
  }

  private drawBeetle(g: Graphics, x: number, y: number): void {
    const wing = Math.sin(this.time * 5) * 0.1;
    const body = (points: readonly Pt[]): Pt[] => turned(points, wing, x, y);
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) inkStroke(g, body([[s * 20, -10 + i * 12], [s * 36, -14 + i * 14], [s * 42, -4 + i * 14]]), 7, INK, 0.6);
    inkShape(g, body(ellipse(0, 0, 32, 28, 24)), { fill: 0xff3d3d, line: 6, shade: true, lit: 0.84 });
    inkStroke(g, body([[0, -26], [2, 0], [0, 27]]), 6, INK, 0.8);
    for (const [a, b] of [[-15, -5], [14, -9], [-12, 12], [15, 10]] as const) { const [[px, py]] = body([[a, b]]) as [Pt]; g.circle(px, py, 5).fill(INK); }
    inkShape(g, body(ellipse(0, -29, 18, 13, 18)), { fill: INK, line: 0 });
    for (const s of [-1, 1]) { const [[px, py]] = body([[s * 8, -31]]) as [Pt]; g.circle(px, py, 5).fill(0xffffff); }
  }

  /** On the plate in front of the patient at the end: a mountain of foil. */
  protected override trophy(g: Graphics, x: number, y: number, k: number): void {
    for (let i = 0; i < 6; i++) inkShape(g, ellipse(x + (((i % 3) - 1) * 44 + (i > 2 ? 12 : 0)) * k, y - (Math.floor(i / 3) * 38) * k, 30 * k, 28 * k, 22), { fill: COLORS[i % 4]!, line: 6 * k, shade: true, lit: 0.84 });
    inkShape(g, at(smooth([[-92, 14], [92, 10], [70, 56], [-70, 58]], true, 6), x, y, k), { fill: 0xffffff, line: 7 * k, shade: 0xc9d3f7, lit: 0.9 });
  }

  update(s: ReadonlyParadeState, dt: number): void {
    const done = s.phase === 'done';
    this.begin(dt, done);
    this.game.visible = !done;
    if (!done) {
      this.drawMat();
      const g = this.life.clear();
      s.bubbles.forEach((b, i) => this.drawBubble(g, b, i));
      this.streakText.visible = s.streak > 1;
      this.streakText.text = `${s.streak}×`;
      this.streakText.position.set(-340, 912);
      this.streakText.scale.set(1 + (s.streak % STREAK) * 0.07);
      this.progress(s.points, PARADE_GOALS[s.level], 1 - (s.time - s.since) / PARADE_SECONDS);
    }
    this.finishFrame(s.points, s.time - s.since < 5 ? 'Plopp-Parade! Tipp die reifen Blasen an. Alle Finger dürfen!' : 'Leuchtet sie weiß? Dann ist sie reif!');
  }
}
