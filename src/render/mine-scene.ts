import { Container, Graphics } from 'pixi.js';
import { CART, COLS, FINALE_SECONDS, GOALS, MINE_SECONDS, type MineEvent, POCKETS, ROWS, type ReadonlyMineState, WARN_SECONDS, cellAt, nextDig } from '../core/mine';
import { Salon } from '../core/salon';
import type { Head } from '../core/salon-head';
import { at, limb, turned } from './clinic-draw';
import { button, centre, label } from './controls';
import { Fx } from './fx';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';
import { type MineLayout, createMineLayout, placeOfCell } from './mine-layout';
import { SalonHeadView } from './salon-head';

const SNOT = [0x9fe05a, 0x8ad44e, 0xb2ea6c] as const;
const GEMS = [0x5fc43a, 0xffc62a, 0xff7ad0] as const;
export const MINE_VERDICTS = ['', 'Frei geniest! Ein Stern für die Rotznase.', 'Tolle Ausbeute! Zwei Sterne fürs Popel-Team.', 'Popel-König! Drei Sterne, die Nase glänzt!'] as const;

/** A booger with a face, about 60 wide. */
export function drawBooger(g: Graphics, value: number, x: number, y: number, k: number, time: number): void {
  const w = Math.sin(time * 4 + x) * 2;
  inkShape(g, at(smooth([[-28, 6], [-22, -18], [-4, -24 + w], [14, -22], [28, -6], [24, 16], [6, 24 - w], [-18, 22]], true, 5), x, y, k), { fill: GEMS[value - 1]!, line: 5 * k, shade: true, lit: 0.82 });
  for (const s of [-1, 1]) g.circle(x + s * 9 * k, y - 3 * k, 4.4 * k).fill(INK);
  inkStroke(g, at([[-8, 8], [0, 13], [8, 8]], x, y, k), 4 * k, INK, 0.5);
  if (value === 3) for (const [dx, dy] of [[-24, -24], [26, -20]] as const) g.poly(flat(starPoly(x + dx * k, y + dy * k, 4, (13 + Math.sin(time * 7 + dx) * 4) * k, 4 * k))).fill(0xffffff).stroke({ color: INK, width: 2 });
}

/** The booger mine on the screen. */
export class MineScene {
  readonly view = new Container();
  layout: MineLayout;
  private helpUntil = -1;
  calm = false;
  private readonly wall = new Graphics();
  private readonly nose = new Container();
  private readonly cells = new Graphics();
  private readonly life = new Graphics();
  private readonly fx = new Fx();
  private readonly headSlot = new Container();
  private readonly front = new Graphics();
  private readonly hud = new Container();
  private readonly gauges = new Graphics();
  private readonly model = new Salon(1).state;
  private head: SalonHeadView | null = null;
  private time = 0;
  private cellKey = '';
  private wallKey = '';
  private note = { text: '', until: 0 };
  private captionText = label('', 34);
  private points = label('0', 50, 'Bangers');
  private nextButton = new Container();
  private speaker = new Graphics();
  private readableNote = false;
  private shake = 0;
  private wide = 0;

  constructor(width: number, compact: boolean) {
    this.layout = createMineLayout(width, compact);
    this.nose.addChild(this.cells, this.life);
    this.view.addChild(this.wall, this.nose, this.headSlot, this.front, this.gauges, this.hud, this.fx.view);
    this.build();
  }

  get hint(): string { return this.captionText.text; }
  set readable(on: boolean) { this.readableNote = on; this.speaker.visible = on; }

  resize(width: number, compact: boolean): void {
    this.layout = createMineLayout(width, compact);
    this.wallKey = '';
    this.build();
  }

  seat(head: Head): void {
    this.head?.view.destroy({ children: true });
    this.head = new SalonHeadView(head, true);
    this.head.view.scale.set(0.9);
    this.headSlot.addChild(this.head.view);
    this.cellKey = '';
    this.note.text = '';
  }

  help(): void { this.helpUntil = this.time + 6; }
  /** The way out is open. */
  get ready(): boolean { return this.wide >= 1; }

  private say(text: string, seconds = 2.6): void { this.note = { text, until: this.time + seconds }; }

  handle(event: MineEvent): void {
    const spot = 'at' in event ? placeOfCell(event.at.col, event.at.row) : null;
    const cart = placeOfCell(CART.col, CART.row);
    switch (event.type) {
      case 'dug': this.fx.burst('dust', event.cell === 'crust' ? 9 : 5, spot!.x, spot!.y, { speed: 260, life: 0.5, tint: event.cell === 'crust' ? 0xd9a441 : 0x9fe05a }); break;
      case 'picked': this.fx.burst('star', 4 + event.value * 3, spot!.x, spot!.y, { speed: 280, gravity: 150, life: 0.6 }); break;
      case 'full': this.say('Taschen voll! Ab zur Lore, abladen!', 3); break;
      case 'unloaded': this.say(`Rumpel! ${event.count === 1 ? 'Ein Popel' : `${event.count} Popel`} in der Lore: plus ${event.points}!`); this.fx.burst('confetti', 14, cart.x, cart.y - 30, { speed: 420, life: 1 }); break;
      case 'warned': this.say('Haaa… haaa… Halt dich an einem Nasenhaar fest!', WARN_SECONDS); break;
      case 'sneezed':
        this.shake = 1;
        this.say(event.safe ? 'HATSCHI! Gut festgehalten: plus 1!' : event.lost ? `HATSCHI! ${event.lost === 1 ? 'Ein Popel ist' : `${event.lost} Popel sind`} weggeflogen!` : 'HATSCHI! Bis zur Lore gepustet!', 2.6);
        for (let i = 0; i < 40; i++) this.fx.spawn('water', (Math.random() - 0.5) * 1100, 160 + Math.random() * 500, { angle: Math.PI / 2, spread: 0.5, speed: 900, life: 0.7, tint: 0x9fe05a });
        break;
      case 'finale': this.say('Haaaa… haaaaa… Alle Mann in die Lore!', 1.5); break;
      case 'finished': this.say(MINE_VERDICTS[event.stars]!, 99); this.shake = 1; this.fx.burst('confetti', 70, 0, 420, { speed: 900, life: 2.2 }); break;
      default: break;
    }
  }

  private build(): void {
    const { hint } = this;
    for (const c of this.hud.removeChildren()) c.destroy({ children: true });
    const { counter, help, caption, next, compact } = this.layout;
    const corner = new Graphics();
    const size = counter.h / 88;
    const [kx, ky] = centre(counter);
    inkShape(corner, wonkyBox(counter.x, counter.y, counter.w, counter.h, 20 * size, 3), { fill: 0x3a7bff, line: 6, shade: true, lit: 0.95 });
    drawBooger(corner, 1, kx - 34 * size, ky, size * 0.95, 0);
    this.points = label('0', 46 * size, 'Bangers', 0xffffff);
    this.points.style.stroke = { color: INK, width: 9, join: 'round' };
    this.points.position.set(kx + 26 * size, ky);
    const q = button(help, 0xffd21f);
    q.addChild(Object.assign(label('?', help.w * 0.78, 'Bangers'), { y: -3 }));
    const box = new Container();
    box.position.set(...centre(caption));
    const paper = new Graphics();
    inkShape(paper, wonkyBox(-caption.w / 2, -caption.h / 2, caption.w, caption.h, 16, 3), { fill: 0xfff3b0, line: 7 });
    this.captionText = label(hint, compact ? 48 : 34);
    Object.assign(this.captionText.style, { wordWrap: true, wordWrapWidth: caption.w - 60, lineHeight: compact ? 52 : 38 });
    const i = (this.speaker = new Graphics());
    i.circle(0, 0, 22).fill(0x19d3b0).stroke({ color: INK, width: 5 }).poly([-12, -5, -6, -5, 2, -12, 2, 12, -6, 5, -12, 5]).fill(INK);
    i.position.set(caption.w / 2 - 16, -caption.h / 2 + 8);
    i.visible = this.readableNote;
    box.addChild(paper, this.captionText, i);
    this.fitCaption();
    this.nextButton = button(next, 0x19d3b0);
    this.nextButton.addChild(Object.assign(label('Der Nächste, bitte!', 46, 'Bangers'), { y: -3 }));
    this.hud.addChild(corner, this.points, q, box, this.nextButton);
  }

  private fitCaption(): void {
    this.captionText.scale.set(1);
    this.captionText.scale.set(Math.min(1, (this.layout.caption.h - 16) / this.captionText.height));
  }
  private caption(text: string): void {
    if (this.captionText.text === text) return;
    this.captionText.text = text;
    this.fitCaption();
  }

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

  private drawHair(g: Graphics, x: number, y: number, held: boolean, wind: number): void {
    const sway = Math.sin(this.time * (wind ? 30 : 2) + x) * (wind ? 14 : 6);
    for (const [w, color] of [[27, INK], [15, 0x6b3b1f]] as const) { const line = smooth([[x - 8, y - 62], [x + 12, y - 26], [x - 10 + sway * 0.4, y + 8], [x + 12 + sway, y + 44]], false, 8); g.moveTo(...line[0]!); for (const p of line.slice(1)) g.lineTo(...p); g.stroke({ width: w, color, cap: 'round' }); }
    if (!held) g.circle(x, y - 4, 45 + Math.sin(this.time * 5) * 3).stroke({ color: 0xffffff, width: 5, alpha: 0.6 });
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

  private drawGauges(s: ReadonlyMineState): void {
    const g = this.gauges.clear();
    const { pockets, gauge } = this.layout;
    this.gauges.visible = s.phase === 'dig' || s.phase === 'finale';
    if (!this.gauges.visible) return;
    inkShape(g, wonkyBox(pockets.x, pockets.y, pockets.w, pockets.h, 24, 3), { fill: 0xb9c5f5, line: 7 });
    for (let i = 0; i < POCKETS; i++) {
      const [x, y] = [pockets.x + 58 + i * 101, pockets.y + pockets.h / 2];
      inkShape(g, wonkyBox(x - 42, y - 42, 84, 84, 16, 2), { fill: 0xe6ecff, line: 5 });
      const v = s.miner.bag[i];
      if (v) drawBooger(g, v, x, y, 1.15, this.time);
    }
    // A nose that itches more and more, and the way to the stars
    inkShape(g, wonkyBox(gauge.x, gauge.y, gauge.w, gauge.h, 24, 3), { fill: 0xb9c5f5, line: 7 });
    const [two, three] = GOALS[s.level];
    const bar = { x: gauge.x + 34, y: gauge.y + 74, w: gauge.w - 70, h: 30 };
    inkShape(g, wonkyBox(bar.x, bar.y, bar.w, bar.h, 13, 1), { fill: 0xffffff, line: 5 });
    const share = Math.min(1, s.points / three);
    if (share > 0.03) g.roundRect(bar.x + 3, bar.y + 3, (bar.w - 6) * share, bar.h - 6, 11).fill(0x5fc43a);
    for (const [i, v] of [0.001, two / three, 1].entries()) inkShape(g, starPoly(bar.x + bar.w * v, bar.y + 14, 5, 25, 11, -0.1), { fill: share >= v && (i > 0 || s.points > 0) || i === 0 ? 0xffd21f : 0xd5dcf5, line: 5 });
    const left = Math.max(0, 1 - (s.time - s.since) / MINE_SECONDS);
    const time = s.phase === 'dig' ? left : 0;
    inkShape(g, wonkyBox(bar.x, gauge.y + 20, bar.w, 26, 12, 1), { fill: 0xffffff, line: 5 });
    if (time > 0.02) g.roundRect(bar.x + 3, gauge.y + 23, (bar.w - 6) * time, 20, 9).fill(time < 0.2 ? 0xff5f5f : 0x57b8ff);
  }

  update(s: ReadonlyMineState, dt: number): void {
    this.time += dt;
    const { time } = this;
    const { look } = this.model.head;
    this.shake *= Math.exp(-dt * 3.4);
    const inFinale = s.phase === 'finale';
    const done = s.phase === 'done';
    const swell = inFinale ? (s.time - s.since) / FINALE_SECONDS : s.sneeze.state === 'warn' ? 0.35 : 0;
    const tremble = this.calm ? 0 : this.shake * 16 + swell * 13;
    this.nose.position.set(Math.sin(time * 47) * tremble, Math.cos(time * 39) * tremble);
    this.nose.scale.set(1 + (s.sneeze.state === 'warn' || inFinale ? Math.sin(time * 5) * 0.012 : 0));
    this.drawWall(this.layout.width, this.headLook?.skin ?? look.skin);
    this.nose.visible = !done;
    this.headSlot.visible = done;
    this.gauges.visible = !done;
    const g = this.life.clear();
    const f = this.front.clear();
    if (!done) {
      this.drawCells(s);
      const cart = placeOfCell(CART.col, CART.row);
      for (const d of [-1, 1]) limb(g, [[cart.x - 150, cart.y + 42 + d * 3], [cart.x + 150, cart.y + 42 + d * 3]], 5, 0x8a5a2b, 3);
      this.drawCart(g, s, cart.x, cart.y);
      s.cells.forEach((cell, i) => { if (cell === 'hair') { const { x, y } = placeOfCell(i % COLS, Math.floor(i / COLS)); this.drawHair(g, x, y, s.miner.col === i % COLS && s.miner.row === Math.floor(i / COLS), s.sneeze.state === 'blow' ? 1 : 0); } });
      s.boogers.forEach((v, i) => { if (v) { const { x, y } = placeOfCell(i % COLS, Math.floor(i / COLS)); drawBooger(g, v, x, y + Math.sin(time * 2 + i) * 3, 1, time); } });
      const goal = s.path.at(-1);
      if (goal) { const { x, y } = placeOfCell(goal.col, goal.row); g.circle(x, y, 40 + Math.sin(time * 8) * 4).stroke({ color: 0xffd21f, width: 7 }); }
      this.drawMiner(g, s);
      if (s.sneeze.state === 'blow' || inFinale) for (let i = 0; i < 14; i++) { const t = (time * 2.4 + i * 0.37) % 1; const x = -560 + ((i * 173) % 1120); inkStroke(g, [[x, 130 + t * 560], [x + 20, 200 + t * 560], [x - 10, 290 + t * 560]], 13 * (inFinale ? swell : 1), 0xffffff, 0.2); }
      if (s.sneeze.state === 'warn' || inFinale) {
        const left = inFinale ? 1 - swell : (s.sneeze.at - s.time) / WARN_SECONDS;
        f.rect(-this.layout.width, 0, this.layout.width * 2, 1000).fill({ color: 0xff3d3d, alpha: 0.07 + (1 - left) * 0.1 });
      }
      if (time < this.helpUntil) { const next = nextDig(s); if (next) { const { x, y } = placeOfCell(next.col, next.row); const star = flat(starPoly(x, y, 14, 76 + Math.sin(time * 9) * 9, 58 + Math.sin(time * 9) * 9, time)); f.poly(star).stroke({ color: INK, width: 15 }).poly(star).stroke({ color: 0xffd21f, width: 8 }); } }
      this.drawGauges(s);
      this.wide = 0;
    } else {
      // Out they come: the cart lands in front of the happy nose.
      this.wide = Math.min(1, this.wide + dt * 1.4);
      const k = 1 - (1 - this.wide) ** 3;
      this.head?.update({ ...this.model, phase: 'style', mood: this.wide < 0.4 ? 'shocked' : 'happy' }, time, dt, 'front');
      this.headSlot.position.set(0, 120);
      const [cx, cy] = [k * 380, 530 + k * 190 - Math.sin(k * Math.PI) * 330];
      this.drawCart(f, s, cx, cy, 1 + k * 0.9);
      for (let i = 0; i < 3; i++) {
        const pop = Math.max(0, Math.min(1, this.wide * 3 - 0.8 - i * 0.6));
        if (pop > 0) inkShape(f, starPoly(-530 + (i === 1 ? 20 : 0), 260 + i * 140, 5, 62 * pop + 0.1, 28 * pop + 0.1, (i - 1) * 0.15), { fill: i < s.stars ? 0xffd21f : 0xb9c5f5, line: 8, shade: true, lit: 0.84 });
      }
    }
    this.points.text = String(s.points);
    this.nextButton.visible = done && this.wide >= 1;
    this.nextButton.rotation = Math.sin(time * 4) * 0.02;
    if (time > this.note.until) this.note.text = '';
    this.caption(this.note.text || (done ? MINE_VERDICTS[s.stars]! : this.words(s)));
    this.fx.update(dt);
  }

  /** What the wall is made of. */
  headLook: { skin: number } | null = null;
}
