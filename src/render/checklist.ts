import { Container, Graphics } from 'pixi.js';
import { type ListEntry, type ReadonlyGameState, glowingTooth, treatmentList } from '../core/game';
import { LIPS, MOUTH, TONGUE, TOOTH_COUNT } from '../core/geometry';
import { label } from './controls';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';
import { type Layout, type Rect, contains } from './layout';
import { ToolArt } from './tools';

/** A tick, about 40 wide. */
function tick(g: Graphics, x: number, y: number, k: number): void {
  const at = ([[-17, 1], [-5, 15], [19, -17]] as Pt[]).map(([a, b]): Pt => [x + a * k, y + b * k]);
  inkStroke(g, at, 19 * k, INK, 0.8);
  inkStroke(g, at, 10 * k, 0x3fdc5a, 0.8);
}

/** Both rows of teeth with the sick one coloured, about 88 by 50. */
function mouthMap(g: Graphics, spot: number, x: number, y: number, color: number): void {
  if (spot === TONGUE) return inkShape(g, smooth([[x - 17, y - 22], [x + 17, y - 22], [x + 21, y + 8], [x, y + 25], [x - 21, y + 8]], true, 6), { fill: color, line: 5 });
  if (spot === LIPS) { inkShape(g, smooth([[x - 38, y], [x - 14, y - 17], [x, y - 10], [x + 14, y - 17], [x + 38, y], [x, y + 21]], true, 6), { fill: color, line: 5 }); return inkStroke(g, [[x - 32, y], [x, y + 4], [x + 32, y]], 5); }
  for (let i = 0; i < TOOTH_COUNT; i++) {
    const column = i % 8;
    const bend = Math.abs(column - 3.5) ** 2 * 0.7;
    const [cx, cy] = [x + (column - 3.5) * 11.5, i < 8 ? y - 14 + bend : y + 14 - bend];
    const sick = i === spot;
    if (spot === MOUTH) { g.poly(flat(wonkyBox(cx - 5.5, cy - 9, 11, 18, 3, 0.5))).fill(color).stroke({ color: INK, width: 3 }); continue; }
    g.poly(flat(wonkyBox(cx - (sick ? 9 : 5.5), cy - (sick ? 12 : 8), sick ? 18 : 11, sick ? 24 : 16, 3, 0.5))).fill(sick ? color : 0xffffff).stroke({ color: INK, width: sick ? 4 : 2 });
  }
}

/** Everything that is wrong with the patient, step by step; unfolds beside the counter. */
export class Checklist {
  readonly view = new Container();
  open = false;
  private rect: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private key = '';
  private patient = -1;
  private readonly marker = new Graphics();
  private readonly paper = new Container();
  /** Sparkles round the line that was chosen. */
  private readonly sparks = new Graphics();
  private rows: { tooth: number | null; rect: Rect; current: boolean }[] = [];
  /** The sparkles keep still. */
  calm = false;
  private now: Container[] = [];
  private unfold = 0;

  constructor(private readonly names: Readonly<Record<string, string>>) {
    this.view.addChild(this.marker, this.paper, this.sparks);
    // Above all panels, below the marks of the help.
    this.view.zIndex = 4;
  }

  /** A finger came down on it. */
  at(x: number, y: number): boolean { return this.view.visible && contains(this.rect, x, y); }

  /** The line under a finger, or null beside them; there are no gaps between lines. */
  rowAt(x: number, y: number): { readonly tooth: number | null } | null { return this.view.visible ? this.rows.find(({ rect: r }) => x >= r.x && x <= r.x + r.w && y >= r.y - 4 && y < r.y + r.h + 4) ?? null : null; }
  /** Middle of every line, for the browser test. */
  get places(): { tooth: number | null; x: number; y: number }[] { return this.rows.map(({ tooth, rect: r }) => ({ tooth, x: r.x + r.w / 2, y: r.y + r.h / 2 })); }

  private drawSparks(time: number, shown: boolean): void {
    const g = this.sparks.clear();
    const row = shown && this.unfold === 1 ? this.rows.find((r) => r.current) : undefined;
    if (!row) return;
    const { x, y, w, h } = row.rect;
    const beat = this.calm ? 0.7 : 0.5 + 0.5 * Math.sin(time * 5);
    for (const [width, color] of [[14, INK], [8, mix(0xffb000, 0xfff27a, beat)]] as const) g.roundRect(x - 2, y - 2, w + 4, h + 4, 17).stroke({ color, width });
    // Little stars wander along the rim and twinkle.
    const round = 2 * (w + h);
    for (let i = 0; i < 9; i++) {
      let at = (((i / 9) + (this.calm ? 0 : time * 0.035)) % 1) * round;
      const [px, py] = at < w ? [x + at, y] : (at -= w) < h ? [x + w, y + at] : (at -= h) < w ? [x + w - at, y + h] : [x, y + h - (at - w)];
      const r = this.calm ? 11 : 5 + 11 * Math.abs(Math.sin(time * 3.1 + i * 2.3));
      g.poly(flat(starPoly(px, py, 4, r, r * 0.3, this.calm ? 0 : time * 0.8 + i))).fill(0xffffff).stroke({ color: INK, width: 3 });
    }
  }

  /** `tooth` tells where a spot of the mouth is on the screen. */
  update(state: ReadonlyGameState, layout: Layout, time: number, dt: number, tooth: (spot: number) => Pt): void {
    if (state.patientNumber !== this.patient || state.phase !== 'treat') this.open = false;
    this.patient = state.patientNumber;
    // It waits while the big loupe is open.
    this.view.visible = this.open && layout.lit && state.closeup === null && state.mirror === null;
    this.unfold = this.view.visible ? Math.min(1, this.unfold + dt * 6) : 0;
    if (!this.view.visible) return this.drawSparks(time, false);
    const list = treatmentList(state);
    const key = `${JSON.stringify(list)}|${layout.width}|${layout.compact}`;
    if (key !== this.key) { this.key = key; this.build(list, layout); }
    this.drawSparks(time, state.level === 'simple');
    const pulse = 0.5 + 0.5 * Math.sin(time * 7);
    this.paper.scale.set(1, 1 - (1 - this.unfold) ** 3);
    for (const c of this.now) c.scale.set(1.08 + pulse * 0.12);
    const g = this.marker.clear();
    const current = list.find((e) => e.current && e.tooth !== null);
    // One sign is enough where the tooth itself glows.
    if (!current || current.tooth === glowingTooth(state)) return;
    const [x, y] = tooth(current.tooth!);
    const r = (current.tooth! < TOOTH_COUNT ? 52 : 92) + pulse * 8;
    for (const [width, color] of [[17, INK], [8, 0xffd21f]] as const) g.poly(flat(ellipse(x, y, r, r, 30))).stroke({ color, width });
  }

  private build(list: readonly ListEntry[], layout: Layout): void {
    for (const c of this.paper.removeChildren()) c.destroy({ children: true });
    this.now = [];
    const { options, compact, width, rail, tray, bubble } = layout;
    const n = list.length;
    // Over the hair: beside the corner, clear of all panels, and above the teeth that begin at about 480.
    const top = 16;
    const left = options.x + options.w + 14;
    const end = rail ? Math.min(tray.x > left ? tray.x : Infinity, bubble.x > left ? bubble.x : Infinity, width / 2) : width / 2;
    const row = Math.min(compact ? 104 : 84, (450 - top) / n);
    const k = row / 84;
    const steps = Math.max(...list.map((e) => e.steps.length));
    const map = 112 * k;
    const cell = 66 * k;
    const w = Math.min(end - 16 - left, map + (compact ? 330 : 250) + steps * cell + 74 * k);
    this.rect = { x: left, y: top, w, h: n * row + 22 };
    const { x, y, h } = this.rect;
    this.paper.position.set(0, y);
    this.paper.pivot.set(0, y);
    const g = new Graphics();
    inkShape(g, wonkyBox(x, y, w, h, 26, 4), { fill: 0xffffff, line: 8 });
    this.paper.addChild(g);
    this.rows = list.map(({ tooth, current }, i) => ({ tooth, current, rect: { x: x + 11, y: y + 15 + i * row, w: w - 22, h: row - 8 } }));
    list.forEach((entry, i) => {
      const cy = y + 11 + (i + 0.5) * row;
      inkShape(g, wonkyBox(x + 11, cy - row / 2 + 4, w - 22, row - 8, 15, 2), { fill: entry.healed ? 0xd6f5cf : entry.current ? 0xffe066 : 0xe6ecff, line: entry.current ? 6 : 3 });
      const cx = x + 16 + map / 2;
      if (entry.tooth === null) this.paper.addChild(Object.assign(label('?', 52 * k, 'Bangers', 0xff3d8b), { x: cx, y: cy }));
      else {
        const teeth = new Graphics();
        mouthMap(teeth, entry.tooth, 0, 0, entry.healed ? 0x3fdc5a : 0xff3d6e);
        teeth.scale.set(k * 1.05);
        teeth.position.set(cx, cy);
        this.paper.addChild(teeth);
      }
      const right = x + w - 20 - 54 * k;
      const from = right - steps * cell;
      const room = from - (x + map + 24) - 8;
      const text = label(entry.problem ? this.names[entry.problem]! : 'Finde heraus, was hier los ist!', 25 * Math.min(1.25, k * 1.05));
      Object.assign(text.style, { wordWrap: true, wordWrapWidth: room, align: 'left', lineHeight: 26 * Math.min(1.25, k * 1.05) });
      text.anchor.set(0, 0.5);
      text.position.set(x + map + 24, cy);
      text.scale.set(Math.min(1, room / text.width, (row - 14) / text.height));
      this.paper.addChild(text);
      entry.steps.forEach((step, s) => {
        const box = new Container();
        const plate = new Graphics();
        inkShape(plate, wonkyBox(-28, -28, 56, 56, 13, 2), { fill: step.now ? 0xffffff : step.done ? 0xbdeeb2 : 0xf4f6ff, line: step.now ? 7 : 3 });
        box.addChild(plate);
        if (step.tool) {
          const art = new ToolArt(step.tool);
          art.view.scale.set(0.165);
          art.view.rotation = -0.72;
          art.view.position.set(-17, -18);
          art.view.alpha = step.done ? 0.45 : step.now ? 1 : 0.75;
          box.addChild(art.view);
        } else box.addChild(label('?', 38, 'Bangers', 0xff3d8b));
        if (step.done) { const done = new Graphics(); tick(done, 9, 9, 0.8); box.addChild(done); }
        const holder = new Container();
        holder.scale.set(k);
        holder.position.set(from + (s + 0.5) * cell, cy);
        holder.addChild(box);
        this.paper.addChild(holder);
        if (step.now) this.now.push(box);
      });
      if (entry.healed) { const done = new Graphics(); tick(done, right + 30 * k, cy, 1.15 * k); this.paper.addChild(done); }
    });
  }
}
