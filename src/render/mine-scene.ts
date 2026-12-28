import { Container, Graphics } from 'pixi.js';
import { CART, COLS, FINALE_SECONDS, GOALS, MINE_SECONDS, type MineEvent, POCKETS, ROWS, type ReadonlyMineState, WARN_SECONDS, cellAt, nextDig } from '../core/mine';
import type { Head } from '../core/salon-head';
import { at, limb, turned } from './clinic-draw';
import { FinaleFrame } from './finale-frame';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';
import { type MineLayout, createMineLayout, onScreen, placeOfCell } from './mine-layout';

const SNOT = [0x9fe05a, 0x8ad44e, 0xb2ea6c] as const;
const GEMS = [0x5fc43a, 0xffc62a, 0xff7ad0] as const;
export const MINE_VERDICTS = ['Hatschi! Alles rausgeniest. Ein Stern fürs Mitfahren.', 'Frei geniest! Ein Stern für die Rotznase.', 'Tolle Ausbeute! Zwei Sterne fürs Popel-Team.', 'Popel-König! Drei Sterne, die Nase glänzt!'] as const;

/** A booger with a face, about 60 wide. */
export function drawBooger(g: Graphics, value: number, x: number, y: number, k: number, time: number): void {
  const w = Math.sin(time * 4 + x) * 2;
  inkShape(g, at(smooth([[-28, 6], [-22, -18], [-4, -24 + w], [14, -22], [28, -6], [24, 16], [6, 24 - w], [-18, 22]], true, 5), x, y, k), { fill: GEMS[value - 1]!, line: 5 * k, shade: true, lit: 0.82 });
  for (const s of [-1, 1]) g.circle(x + s * 9 * k, y - 3 * k, 4.4 * k).fill(INK);
  inkStroke(g, at([[-8, 8], [0, 13], [8, 8]], x, y, k), 4 * k, INK, 0.5);
  if (value === 3) for (const [dx, dy] of [[-24, -24], [26, -20]] as const) g.poly(flat(starPoly(x + dx * k, y + dy * k, 4, (13 + Math.sin(time * 7 + dx) * 4) * k, 4 * k))).fill(0xffffff).stroke({ color: INK, width: 2 });
}

/** The booger mine on the screen. */
export class MineScene extends FinaleFrame {
  private readonly wall = new Graphics();
  private readonly nose = new Container();
  private readonly cells = new Graphics();
  private readonly life = new Graphics();
  private cellKey = '';
  private wallKey = '';
  private shake = 0;
  private sneezes = 0;
  private last: ReadonlyMineState | null = null;

  constructor(width: number, compact: boolean) {
    super(width, compact, MINE_VERDICTS);
    this.nose.addChild(this.cells, this.life);
    this.stage.addChild(this.wall, this.nose);
  }

  protected override arrange(width: number, compact: boolean): MineLayout { return createMineLayout(width, compact, true); }

  override resize(width: number, compact: boolean): void {
    super.resize(width, compact);
    this.wallKey = '';
  }

  override seat(head: Head): void {
    super.seat(head);
    this.cellKey = '';
    this.sneezes = 0;
  }

  handle(event: MineEvent): void {
    const spot = 'at' in event ? onScreen(this.layout, event.at.col, event.at.row) : null;
    const cart = onScreen(this.layout, CART.col, CART.row);
    switch (event.type) {
      case 'dug': this.fx.burst('dust', event.cell === 'crust' ? 9 : 5, spot!.x, spot!.y, { speed: 260, life: 0.5, tint: event.cell === 'crust' ? 0xd9a441 : 0x9fe05a }); break;
      case 'picked': this.fx.burst('star', 4 + event.value * 3, spot!.x, spot!.y, { speed: 280, gravity: 150, life: 0.6 }); break;
      case 'full': this.say('Taschen voll! Ab zur Lore, abladen!', 3); break;
      case 'unloaded': this.say(`Rumpel! ${event.count === 1 ? 'Ein Popel' : `${event.count} Popel`} in der Lore: plus ${event.points}!`); this.fx.burst('confetti', 14, cart.x, cart.y - 30, { speed: 420, life: 1 }); break;
      // Two wordings, so it is read out every time.
      case 'warned': this.say(this.sneezes++ % 2 ? 'Achtung, Nieser! Schnell ans Haar oder in die Lore!' : 'Festhalten! Ans Haar oder in die Lore!', WARN_SECONDS); break;
      case 'sneezed':
        this.shake = 1;
        this.say(event.bonus ? `HATSCHI! Gut festgehalten: plus ${event.bonus}!` : event.safe ? 'HATSCHI! In der Lore passiert dir nichts.' : event.lost ? `HATSCHI! ${event.lost === 1 ? 'Ein Popel ist' : `${event.lost} Popel sind`} weggeflogen!` : 'HATSCHI! Bis zur Lore gepustet!', 2.6);
        for (let i = 0; i < 40; i++) this.fx.spawn('water', (Math.random() - 0.5) * 1100, 160 + Math.random() * 500, { angle: Math.PI / 2, spread: 0.5, speed: 900, life: 0.7, tint: 0x9fe05a });
        break;
      case 'finale': this.say('Haaaa… haaaaa… Jetzt kommt der Riesen-Nieser!', 3); break;
      case 'finished': this.shake = 1; this.finish(event.stars); break;
      default: break;
    }
  }

  protected override icon(g: Graphics, x: number, y: number, k: number): void { drawBooger(g, 1, x, y, k, 0); }
  protected override trophy(g: Graphics, x: number, y: number, k: number): void { if (this.last) this.drawCart(g, this.last, x, y, k); }

  private words(s: ReadonlyMineState): string {
    if (s.phase === 'ready' || s.time - s.since < 4 && s.phase === 'dig') return 'Popel-Bergwerk! Tipp dahin, wo die Figur graben soll.';
    if (s.miner.bag.length >= POCKETS) return 'Taschen voll! Tipp auf die Lore.';
    if (s.miner.bag.length) return 'Weiter so! Bring die Beute zur Lore.';
    return 'Sammel Popel ein, bevor es kitzelt!';
  }

  private drawWall(width: number, skin: number): void {
    const key = `${width}|${skin}`;
    if (key === this.wallKey) return;
    this.wallKey = key;
    const g = this.wall.clear();
    const half = width / 2 + 60;
    const flesh = mix(skin, 0xff6f8f, 0.62);
    g.rect(-half, -200, 2 * half, 1500).fill(mix(flesh, INK, 0.25));
    inkShape(g, smooth([[-640, 90], [-300, 60], [0, 96], [300, 58], [640, 92], [700, 460], [640, 850], [220, 880], [0, 862], [-220, 880], [-640, 850], [-700, 460]], true, 8), { fill: flesh, line: 12, shade: true, lit: 0.96 });
    for (let i = 0; i < 7; i++) inkStroke(g, [[-600 + i * 190, 130 + (i % 2) * 340], [-540 + i * 190, 190 + (i % 2) * 340], [-560 + i * 190, 260 + (i % 2) * 340]], 14, mix(flesh, INK, 0.16), 0.2);
  }

  private drawCells(s: ReadonlyMineState): void {
    const key = s.cells.join('');
    if (key === this.cellKey) return;
    this.cellKey = key;
    const g = this.cells.clear();
    const solid = (col: number, row: number): boolean => col >= 0 && row >= 0 && col < COLS && row < ROWS && (s.cells[cellAt(col, row)] === 'snot' || s.cells[cellAt(col, row)] === 'crust');
    // One big mass first, so there are no seams, then the pieces.
    for (const [grow, color] of [[9, INK], [0, 0]] as const) s.cells.forEach((cell, i) => {
      const [col, row] = [i % COLS, Math.floor(i / COLS)];
      if (!solid(col, row)) return;
      const { x, y } = placeOfCell(col, row);
      const fill = grow ? color : cell === 'crust' ? 0xd9a441 : SNOT[(col * 7 + row * 5) % 3]!;
      g.poly(flat(wonkyBox(x - 50 - grow, y - 48 - grow, 100 + grow * 2, 96 + grow * 2, grow ? 26 : 20, grow ? 1 : 2))).fill(fill);
    });
    s.cells.forEach((cell, i) => {
      const [col, row] = [i % COLS, Math.floor(i / COLS)];
      const { x, y } = placeOfCell(col, row);
      if (cell === 'crust') { for (const p of [[[-34, -20], [-10, -8], [-18, 14], [4, 26]], [[14, -34], [22, -10], [38, 0]]] as Pt[][]) inkStroke(g, at(p, x, y), 7, 0x8a5a1f, 0.4); }
      else if (cell === 'snot') { inkStroke(g, at([[-32, -22], [-14, -32], [6, -30]], x, y), 9, 0xe6ffc0, 0.2); g.circle(x + 20, y + 16, 6 + ((col * 3 + row) % 4) * 2).fill(mix(SNOT[0], INK, 0.16)); }
    });
  }

  /** A sturdy hair with a root and a curl to hold on to; it calls for the miner when it tickles. */
  private drawHair(g: Graphics, x: number, y: number, held: boolean, wind: number, warn: boolean): void {
    const { time } = this;
    const beat = 0.5 + 0.5 * Math.sin(time * 11);
    if (warn && !held) g.circle(x, y, 52 + beat * 16).fill({ color: 0xffd21f, alpha: 0.75 }).stroke({ color: INK, width: 6 });
    const sway = Math.sin(time * (wind ? 30 : 2) + x) * (wind ? 14 : 6);
    const k = warn ? 1.12 + beat * 0.1 : 1;
    inkShape(g, ellipse(x - 4, y - 46 * k, 17 * k, 11 * k, 16), { fill: 0xffb3c4, line: 5 });
    for (const [w, color] of [[27, INK], [15, 0x6b3b1f]] as const) { const line = smooth([[x - 4, y - 46 * k], [x + 8, y - 14 * k], [x - 6 + sway * 0.4, y + 14 * k], [x + 10 + sway, y + 38 * k], [x + 30 + sway, y + 26 * k], [x + 20 + sway, y + 8 * k]], false, 8); g.moveTo(...line[0]!); for (const p of line.slice(1)) g.lineTo(...p); g.stroke({ width: w * k, color, cap: 'round', join: 'round' }); }
    if (!held && !warn) g.circle(x, y - 2, 46 + Math.sin(time * 5) * 2).stroke({ color: 0xffffff, width: 4, alpha: 0.55 });
  }

  private drawMiner(g: Graphics, s: ReadonlyMineState): void {
    const { miner, sneeze } = s;
    const { x, y } = placeOfCell(miner.x, miner.y);
    const { time } = this;
    const f = miner.facing;
    const walking = s.path.length > 0 && miner.digging === 0;
    const swing = miner.digging > 0 ? Math.sin(time * 26) : 0;
    const step = walking ? Math.sin(time * 20) * 9 : 0;
    const holding = s.cells[cellAt(miner.col, miner.row)] === 'hair' && !walking;
    const blown = sneeze.state === 'blow' && holding ? 0.9 : 0;
    const p = (pts: readonly Pt[]): Pt[] => turned(pts.map(([a, b]): Pt => [a * f, b]), -blown * f, x, y + Math.abs(step) * -0.4);
    for (const d of [-1, 1]) inkShape(g, p(wonkyBox(d * 11 - 10 + d * step * 0.5, 22, 22, 18, 6, 1)), { fill: 0x4b3b7a, line: 4 });
    inkShape(g, p(smooth([[-24, 28], [-22, -2], [0, -10], [22, -2], [24, 28]], true, 5)), { fill: 0x3a7bff, line: 5, shade: true, lit: 0.86 });
    inkShape(g, p(ellipse(0, -16, 23, 21, 20)), { fill: 0xffd9b8, line: 5, shade: true, lit: 0.86 });
    inkShape(g, p(smooth([[-27, -20], [-20, -42], [0, -48], [20, -42], [29, -20]], true, 5)), { fill: 0xffd21f, line: 5, shade: true, lit: 0.84 });
    const [lx, ly] = p([[12, -36]])[0]!;
    g.circle(lx, ly, 9).fill(0xffffff).stroke({ color: INK, width: 3.5 });
    for (const d of [2, 14]) { const [ex, ey] = p([[d, -13]])[0]!; g.circle(ex, ey, sneeze.state === 'warn' ? 5 : 3.6).fill(INK); }
    // The pick swings while digging
    const arm = turned([[0, 0], [30, -26]], swing * 0.8, 16, 6) as [Pt, Pt];
    inkStroke(g, p([arm[0], [(arm[0][0] + arm[1][0]) / 2, (arm[0][1] + arm[1][1]) / 2], arm[1]]), 11, 0x8a5a2b, 0.8);
    const [hx, hy] = arm[1];
    inkStroke(g, p([[hx - 20, hy + 6], [hx + 2, hy - 8], [hx + 20, hy + 8]]), 15, INK, 0.4);
    inkStroke(g, p([[hx - 16, hy + 4], [hx + 2, hy - 7], [hx + 16, hy + 6]]), 7, 0xdfe6ff, 0.5);
    miner.bag.forEach((v, i) => drawBooger(g, v, x - f * 30 - f * (i % 2) * 14, y + 4 - i * 13, 0.42, time));
  }

  private drawCart(g: Graphics, s: ReadonlyMineState, x: number, y: number, k = 1): void {
    const pile = Math.min(9, Math.ceil(s.points / 3));
    for (let i = 0; i < pile; i++) drawBooger(g, 1 + ((i * 2) % 3), x + (((i % 4) - 1.5) * 21 + (i > 3 ? 8 : 0)) * k, y - (12 + Math.floor(i / 4) * 17) * k, 0.55 * k, this.time);
    inkShape(g, at([[-48, -12], [48, -14], [36, 30], [-36, 30]], x, y, k), { fill: 0xb8703a, line: 6 * k, shade: true, lit: 0.88 });
    for (const d of [-22, 22]) { g.circle(x + d * k, y + 36 * k, 11 * k).fill(0xdfe6ff).stroke({ color: INK, width: 5 * k }); }
  }

  private drawPockets(s: ReadonlyMineState): void {
    const g = this.gauges;
    const { pockets } = this.layout;
    const square = pockets.w === pockets.h;
    inkShape(g, wonkyBox(pockets.x, pockets.y, pockets.w, pockets.h, 24, 3), { fill: 0xb9c5f5, line: 7 });
    for (let i = 0; i < POCKETS; i++) {
      const [x, y] = square ? [pockets.x + 54 + (i % 2) * 88, pockets.y + 54 + Math.floor(i / 2) * 88] : [pockets.x + 58 + i * 101, pockets.y + pockets.h / 2];
      inkShape(g, wonkyBox(x - 40, y - 40, 80, 80, 16, 2), { fill: 0xe6ecff, line: 5 });
      const v = s.miner.bag[i];
      if (v) drawBooger(g, v, x, y, 1.12, this.time);
    }
  }

  update(s: ReadonlyMineState, dt: number): void {
    const done = s.phase === 'done';
    this.last = s;
    this.begin(dt, done);
    const { time, layout } = this;
    this.shake *= Math.exp(-dt * 3.4);
    const inFinale = s.phase === 'finale';
    const warn = s.sneeze.state === 'warn' && s.phase === 'dig';
    const swell = inFinale ? (s.time - s.since) / FINALE_SECONDS : warn ? 0.35 : 0;
    const tremble = this.calm ? 0 : this.shake * 16 + swell * 13;
    const { k, y: down } = layout.grid;
    this.nose.position.set(Math.sin(time * 47) * tremble, down + Math.cos(time * 39) * tremble);
    this.nose.scale.set(k * (1 + (warn || inFinale ? Math.sin(time * 5) * 0.012 : 0)));
    this.drawWall(layout.width, this.head?.look.skin ?? 0xffd9b8);
    this.nose.visible = !done;
    if (!done) {
      const g = this.life.clear();
      const f = this.front;
      this.drawCells(s);
      const cart = placeOfCell(CART.col, CART.row);
      for (const d of [-1, 1]) limb(g, [[cart.x - 150, cart.y + 42 + d * 3], [cart.x + 150, cart.y + 42 + d * 3]], 5, 0x8a5a2b, 3);
      if (warn) g.circle(cart.x, cart.y, 60 + Math.sin(time * 11) * 9).fill({ color: 0xffd21f, alpha: 0.75 }).stroke({ color: INK, width: 6 });
      this.drawCart(g, s, cart.x, cart.y);
      s.cells.forEach((cell, i) => { if (cell === 'hair') { const { x, y } = placeOfCell(i % COLS, Math.floor(i / COLS)); this.drawHair(g, x, y, s.miner.col === i % COLS && s.miner.row === Math.floor(i / COLS), s.sneeze.state === 'blow' ? 1 : 0, warn); } });
      s.boogers.forEach((v, i) => { if (v) { const { x, y } = placeOfCell(i % COLS, Math.floor(i / COLS)); drawBooger(g, v, x, y + Math.sin(time * 2 + i) * 3, 1, time); } });
      const goal = s.path.at(-1);
      if (goal) { const { x, y } = placeOfCell(goal.col, goal.row); g.circle(x, y, 40 + Math.sin(time * 8) * 4).stroke({ color: 0xffd21f, width: 7 }); }
      this.drawMiner(g, s);
      if (s.sneeze.state === 'blow' || inFinale) for (let i = 0; i < 14; i++) { const t = (time * 2.4 + i * 0.37) % 1; const x = -560 + ((i * 173) % 1120); inkStroke(g, [[x, 130 + t * 560], [x + 20, 200 + t * 560], [x - 10, 290 + t * 560]], 13 * (inFinale ? swell : 1), 0xffffff, 0.2); }
      const next = warn || time < this.helpUntil ? nextDig(s) : null;
      if (warn && next && !(next.col === s.miner.col && next.row === s.miner.row)) {
        // This way! An arrow from the miner to the nearest shelter
        const [a, b] = [placeOfCell(s.miner.x, s.miner.y), placeOfCell(next.col, next.row)];
        const len = Math.hypot(b.x - a.x, b.y - a.y);
        const angle = Math.atan2(b.y - a.y, b.x - a.x);
        const reach = Math.max(70, len - 50);
        inkShape(g, turned([[44, -13], [reach - 34, -13], [reach - 34, -34], [reach + 10, 0], [reach - 34, 34], [reach - 34, 13], [44, 13]], angle, a.x, a.y), { fill: Math.sin(time * 14) > 0 ? 0xffffff : 0xffd21f, line: 7 });
      }
      if (warn || inFinale) {
        // A red rim that closes in, never a flash
        const left = inFinale ? 1 - swell : (s.sneeze.at - s.time) / WARN_SECONDS;
        const [half, wide] = [layout.width / 2 + 40, 26 + (1 - left) * 46];
        f.rect(-half, -100, wide + 40, 1200).rect(half - wide - 40, -100, wide + 40, 1200).rect(-half, 1000 - wide * 0.5, half * 2, 200).fill({ color: 0xff3d3d, alpha: 0.7 });
      }
      if (time < this.helpUntil && next && !warn) { const { x, y } = onScreen(layout, next.col, next.row); const star = flat(starPoly(x, y, 14, 76 + Math.sin(time * 9) * 9, 58 + Math.sin(time * 9) * 9, time)); f.poly(star).stroke({ color: INK, width: 15 }).poly(star).stroke({ color: 0xffd21f, width: 8 }); }
      this.drawPockets(s);
      this.progress(s.points, GOALS[s.level], s.phase === 'dig' ? 1 - (s.time - s.since) / MINE_SECONDS : 0);
    }
    this.finishFrame(s.points, this.words(s));
  }
}
