import { Container, Graphics } from 'pixi.js';
import { CUT_GOALS, CUT_SECONDS, type CutEvent, EXACT, MASKS, MirrorCut, ROWS, type ReadonlyCutState, SHEET, rowY } from '../core/mirror-cut';
import { Salon } from '../core/salon';
import type { Head } from '../core/salon-head';
import { CUT } from './beauty-text';
import { turned } from './clinic-draw';
import { FinaleFrame } from './finale-frame';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, wonkyBox } from './ink';
import { SalonHeadView } from './salon-head';

const PEEL = 0x3f9a3a;
const FLESH = 0xc9f08a;

/** The mask as it has been cut, around its middle. */
const maskOf = (s: ReadonlyCutState): Pt[] => ([1, 0] as const).flatMap((side) => { const half = s.cuts[side].map((c, row): Pt => [(side ? 1 : -1) * (c ?? SHEET.half), rowY(row)]); return side ? half : half.reverse(); });
function drawMask(g: Graphics, outline: readonly Pt[], time: number): void {
  inkShape(g, outline, { fill: FLESH, line: 11, shade: 0x9fd060, lit: 0.96 });
  // Pips, and two slices for the eyes
  for (let i = 0; i < 16; i++) { const [x, y] = [((i * 83) % 260) - 130, 330 + ((i * 137) % 360)]; g.ellipse(x, y, 6, 10).fill({ color: 0xf6ffd6, alpha: 0.9 }); }
  for (const s of [-1, 1]) {
    inkShape(g, ellipse(s * 94, 388, 62, 60, 30), { fill: PEEL, line: 8 });
    g.poly(flat(ellipse(s * 94, 388, 50, 48, 30))).fill(0xe6ffb8);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + time * 0.2; g.ellipse(s * 94 + Math.cos(a) * 26, 388 + Math.sin(a) * 25, 6, 9).fill(0xa5d35a); }
  }
  inkShape(g, smooth([[-52, 620], [0, 604], [52, 620], [0, 652]], true, 6), { fill: 0x3a0626, line: 7 });
}

/** The mirror cut on the screen. */
export class CutScene extends FinaleFrame {
  private readonly table = new Graphics();
  private readonly slot = new Container();
  private readonly sheet = new Graphics();
  private readonly tools = new Graphics();
  private readonly mood = new Salon(1).state;
  private patient: SalonHeadView | null = null;
  private tableKey = '';
  private rolling: { x: number; y: number; at: number }[] = [];
  private masks = 0;

  constructor(width: number, compact: boolean) {
    super(width, compact, CUT.verdicts);
    this.slot.scale.set(0.84);
    this.slot.position.set(0, 120);
    this.stage.addChild(this.table, this.slot, this.sheet, this.tools);
  }

  override seat(head: Head): void {
    super.seat(head);
    this.patient?.view.destroy({ children: true });
    this.patient = new SalonHeadView(head, true);
    this.slot.addChild(this.patient.view);
    this.rolling = [];
    this.masks = 0;
  }

  handle(event: CutEvent): void {
    switch (event.type) {
      case 'finished': return this.finish(event.stars);
      case 'snipped': if (event.good) this.fx.burst('foam', 2, event.x, event.y, { speed: 200, life: 0.4, tint: FLESH }); return;
      case 'rolled': this.rolling.push({ x: event.x, y: event.y, at: this.time }); return this.say(CUT.olive, 1.8);
      case 'maskDone': this.say(`+${event.points}! ${CUT.done[this.masks++ % 3]}`, 1.8); return this.fx.burst('water', 26, 0, 460, { speed: 620, life: 1 });
      case 'newMask': return this.say(CUT.next, 1.2);
    }
  }

  private drawTable(): void {
    const key = String(this.layout.width);
    if (key === this.tableKey) return;
    this.tableKey = key;
    const g = this.table.clear();
    const half = this.layout.width / 2 + 60;
    g.rect(-half, -200, half * 2, 1500).fill(0xffb0cf);
    for (let x = -Math.ceil(half / 120) * 120; x < half; x += 120) for (let y = -120; y < 1100; y += 120) if ((x + y) % 240 === 0) g.rect(x, y, 120, 120).fill({ color: 0xffffff, alpha: 0.35 });
    inkShape(g, wonkyBox(-SHEET.half - 90, 152, SHEET.half * 2 + 180, 676, 46, 5), { fill: 0xe0a868, line: 12, shade: true, lit: 0.97 });
    for (const y of [230, 420, 610, 770]) inkStroke(g, [[-SHEET.half - 60, y], [0, y + 10], [SHEET.half + 60, y - 4]], 8, 0xc98a4a, 0.3);
  }

  private scissors(g: Graphics, side: 0 | 1, x: number, y: number, busy: boolean): void {
    const open = busy ? 0.16 + Math.abs(Math.sin(this.time * 14)) * 0.26 : 0.3;
    // The hands come in from outside, so nothing hides behind the note.
    const lie = side ? 1.05 : -1.05;
    const p = (pts: readonly Pt[], d: number): Pt[] => turned(turned(pts, d * open), lie, x, y).map(([a, b]): Pt => [a + Math.sin(lie) * 58, b - Math.cos(lie) * 58]);
    for (const d of [-1, 1]) {
      inkShape(g, p([[-9, -8], [9, -8], [4, 62], [-3, 62]], d), { fill: 0xdfe6ff, line: 6 });
      const [[hx, hy]] = p([[-d * 16, -52]], d) as [Pt];
      g.ellipse(hx, hy, 24, 27).stroke({ color: INK, width: 21 }).ellipse(hx, hy, 24, 27).stroke({ color: side ? 0xff3d8b : 0x3a7bff, width: 10 });
    }
    const [[cx, cy]] = p([[0, 0]], 0) as [Pt];
    g.circle(cx, cy, 8).fill(INK);
  }

  update(s: ReadonlyCutState, dt: number): void {
    const done = s.phase === 'done';
    this.begin(dt, done);
    this.stage.visible = !done;
    if (!done) {
      const { time } = this;
      this.drawTable();
      const showing = s.phase === 'show';
      this.slot.visible = showing;
      const g = this.sheet.clear();
      const t = this.tools.clear();
      if (showing && this.patient) {
        this.patient.warp = this.reshape?.() ?? null;
        this.patient.update({ ...this.mood, phase: 'style', mood: 'happy' }, time, dt, 'front');
        const k = this.patient.worn.clear();
        // Exactly the one that has been cut, however crooked
        const fall = Math.max(0, 1 - (s.time - s.since) * 3);
        drawMask(k, maskOf(s).map(([x, y]): Pt => [x * 0.9, y - fall * 300]), time);
        for (let i = 0; i < 4; i++) { const d = (time * 0.7 + i / 4) % 1; k.poly(flat(ellipse(-140 + i * 92, 740 + d * 100, 8, 12, 12))).fill({ color: 0x9fe8ff, alpha: 1 - d }); }
      } else this.drawSheet(g, t, s);
      this.rolling = this.rolling.filter((o) => time - o.at < 1.2);
      for (const o of this.rolling) { const p = time - o.at; olive(t, o.x + Math.sign(o.x) * p * 480, o.y + p * p * 420, p * 14); }
      for (let i = 0; i < MASKS; i++) { const [x, y] = [-this.layout.width / 2 + 100, 260 + i * 130]; inkShape(t, ellipse(x, y, 44, 50, 28), { fill: i < s.mask - (showing ? 0 : 1) ? FLESH : 0xffffff, line: 8, shade: true, lit: 0.92 }); if (i < s.mask - (showing ? 0 : 1)) for (const d of [-1, 1]) t.circle(x + d * 15, y - 8, 10).fill(PEEL); }
      this.progress(s.points, CUT_GOALS[s.level], 1 - (s.time - s.began) / CUT_SECONDS);
    }
    this.finishFrame(s.points, s.mask === 1 && MirrorCut.next(s, 0) < 6 ? CUT.start : CUT.go);
  }

  private drawSheet(g: Graphics, t: Graphics, s: ReadonlyCutState): void {
    const { time } = this;
    const { half, top, bottom } = SHEET;
    // A slab of cucumber; what has been cut off lies a little apart.
    const rim = 26;
    inkShape(g, wonkyBox(-half - rim, top - 34, half * 2 + rim * 2, bottom - top + 68, 60, 3), { fill: PEEL, line: 10 });
    g.poly(flat(wonkyBox(-half - rim + 16, top - 20, half * 2 + rim * 2 - 32, bottom - top + 40, 48, 3))).fill(FLESH);
    for (let i = 0; i < 40; i++) g.ellipse(((i * 151) % 600) - 300, top + 10 + ((i * 89) % 540), 6, 11).fill({ color: 0xf6ffd6, alpha: 0.85 });
    inkStroke(g, [[0, top - 20], [0, (top + bottom) / 2], [0, bottom + 20]], 6, 0x8fc050, 1);
    for (const side of [0, 1] as const) {
      const f = side ? 1 : -1;
      const line = s.line.map((far, row): Pt => [f * far, rowY(row)]);
      const path = smooth(line, false, 4);
      const track = (width: number, color: number, alpha = 1): void => { g.moveTo(...path[0]!); for (const q of path.slice(1)) g.lineTo(...q); g.stroke({ width, color, alpha, cap: 'round', join: 'round' }); };
      track(EXACT[s.level] * 2, 0xffffff, 0.42);
      path.forEach(([x, y], i) => { if (i % 5 < 3 && path[i + 1]) g.moveTo(x, y).lineTo(...path[i + 1]!).stroke({ width: 9, color: INK, cap: 'round' }); });
      const cut = s.cuts[side].flatMap((c, row): Pt[] => (c === null ? [] : [[f * c, rowY(row)]]));
      if (cut.length > 1) { for (const [w, color] of [[17, INK], [8, 0xe0a868]] as const) { g.moveTo(...cut[0]!); for (const q of cut.slice(1)) g.lineTo(...q); g.stroke({ width: w, color, cap: 'round', join: 'round' }); } }
      const next = MirrorCut.next(s, side);
      const finger = Object.values(s.fingers).find((e) => e.side === side) ?? (MirrorCut.paired(s) ? undefined : Object.values(s.fingers)[0]);
      const at: Pt = finger ? [f * Math.max(20, Math.min(half, Math.abs(finger.x))), Math.max(rowY(Math.max(0, next - 1)), Math.min(finger.y, rowY(Math.min(ROWS - 1, next)) + 20))] : next ? [f * (s.cuts[side][Math.min(ROWS, next) - 1] ?? s.line[0]!), rowY(Math.min(ROWS, next) - 1)] : [f * s.line[0]!, top - 12];
      if (next < ROWS) {
        // Here it goes on
        if (!finger) { const p = 0.5 + 0.5 * Math.sin(time * 6); g.circle(...line[next]!, 30 + p * 12).stroke({ color: 0xff3d8b, width: 9 }); }
        this.scissors(t, side, at[0], at[1], Boolean(finger));
      }
    }
    for (const o of s.olives) if (!o.hit) { const { x, y } = MirrorCut.oliveAt(s, o); olive(g, x, y, Math.sin(time * 2 + o.row) * 0.2); }
  }

  protected override trophy(g: Graphics, x: number, y: number, k: number): void {
    inkShape(g, ellipse(x, y, 82 * k, 78 * k, 34), { fill: PEEL, line: 8 * k });
    g.poly(flat(ellipse(x, y, 66 * k, 62 * k, 34))).fill(FLESH);
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.ellipse(x + Math.cos(a) * 36 * k, y + Math.sin(a) * 34 * k, 6 * k, 10 * k).fill(0xffffff); }
    for (const s of [-1, 1]) g.circle(x + s * 18 * k, y - 6 * k, 7 * k).fill(INK);
    inkStroke(g, [[x - 18 * k, y + 16 * k], [x, y + 26 * k], [x + 18 * k, y + 16 * k]], 7 * k, INK, 0.4);
  }
  protected override icon(g: Graphics, x: number, y: number, k: number): void { inkShape(g, ellipse(x, y, 30 * k, 29 * k, 26), { fill: PEEL, line: 5 * k }); g.poly(flat(ellipse(x, y, 22 * k, 21 * k, 24))).fill(FLESH); for (let i = 0; i < 5; i++) g.circle(x + Math.cos(i * 1.26) * 12 * k, y + Math.sin(i * 1.26) * 11 * k, 3 * k).fill(0xffffff); }
}
function olive(g: Graphics, x: number, y: number, turn: number): void {
  inkShape(g, turned(ellipse(0, 0, 30, 24, 22), turn, x, y), { fill: 0x7a9a2a, line: 7, shade: true, lit: 0.84 });
  const [[hx, hy]] = turned([[17, 0]], turn, x, y) as [Pt];
  g.circle(hx, hy, 8).fill(0xff3d3d).stroke({ color: INK, width: 4 });
  for (const s of [-1, 1]) { const [[ex, ey]] = turned([[-6 + s * 8, -6]], turn, x, y) as [Pt]; g.circle(ex, ey, 5).fill(0xffffff).circle(ex, ey, 2.4).fill(INK); }
}
