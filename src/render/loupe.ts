import { Container, Graphics, GraphicsContext, Text } from 'pixi.js';
import type { ToolId } from '../core/content';
import { COLS, LOUPE, LOUPE_RADIUS, ROWS, cellCentre, reachOf, steadyAt, toothEdge } from '../core/fine';
import type { ReadonlyGameState } from '../core/game';
import { isUpper } from '../core/geometry';
import { drawGerm } from './germs';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';

const R = LOUPE_RADIUS;
const GERMS = [0x9be02b, 0xff8a1f, 0xff5fae, 0x4fb8ff, 0xc27bff, 0xffd21f, 0x35c9a0] as const;
const VERDICTS = { 3: 'Meisterhaft!', 2: 'Sauber!', 1: 'Geschafft!' } as const;

/** Outline of the magnified tooth, exactly where the core draws the line. */
const TOOTH: Pt[] = Array.from({ length: 56 }, (_, i): Pt => {
  const a = (i / 56) * Math.PI * 2;
  const [x, y] = [Math.cos(a), Math.sin(a)];
  const r = toothEdge(x, y) ** (-1 / 3.2);
  return [x * r, y * r];
});

/** Dirt colours vary a little from cell to cell. */
const PALETTES = {
  drill: [0x6b3f1d, 0x7d4a20, 0x5a3318],
  fill: [0x7fe3d4, 0x8eeadd, 0x72d8c8],
  brush: [0xd6dc2c, 0xe4e85a, 0xc2c91f],
  berry: [0x5a34b8, 0x6d47cc, 0x4a2a9c],
  scraper: [0xb59a5a, 0xcdb878, 0x9c8248],
  hunt: [0xa9e05a, 0xbdea78, 0x97d048],
} as const;

/** The big magnifying glass with the tooth surface in it. Only looks at the state. */
export class LoupeView {
  readonly view = new Container();
  private readonly glass = new Container();
  private readonly back = new Graphics();
  private readonly tooth = new Graphics();
  private readonly holeInk = new Container();
  private readonly hole = new Container();
  private readonly dirtInk = new Container();
  private readonly dirt = new Container();
  private readonly front = new Graphics();
  private readonly germs: { box: Container; body: Graphics; extra: Graphics }[] = [];
  private readonly germLayer = new Container();
  private readonly aim = new Graphics();
  private readonly rim = new Graphics();
  private readonly gauge = new Graphics();
  private readonly verdict = new Container();
  private readonly dot = new GraphicsContext().poly(flat(ellipse(0, 0, 17, 17, 9))).fill(0xffffff);
  private cells: { index: number; ink: Graphics; fill: Graphics; size: number }[] = [];
  private key = '';
  private shown = 0;
  private praise = 0;
  private jolt = 0;

  constructor() {
    const mask = new Graphics().circle(0, 0, R).fill(0xffffff);
    this.glass.addChild(this.back, this.tooth, this.holeInk, this.hole, this.dirtInk, this.dirt, this.germLayer, this.front, this.aim, mask);
    this.glass.mask = mask;
    const g = this.rim;
    // Handle to the upper right, out of the way of the hand.
    inkShape(g, smooth([[222, -262], [262, -222], [420, -372], [398, -432], [352, -410]], true, 5), { fill: 0xff3d8b, line: 10, shade: true, lit: 0.86 });
    g.circle(0, 0, R + 12).stroke({ color: INK, width: 42 }).circle(0, 0, R + 12).stroke({ color: 0xffc21a, width: 24 });
    g.moveTo(Math.cos(-2.6) * (R + 16), Math.sin(-2.6) * (R + 16)).arc(0, 0, R + 16, -2.6, -1.7).stroke({ color: 0xffffff, width: 8, cap: 'round' });
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + 0.4;
      g.circle(Math.cos(a) * (R + 12), Math.sin(a) * (R + 12), 6).fill(INK);
    }
    this.view.addChild(this.glass, this.rim, this.gauge, this.verdict);
    this.view.position.set(LOUPE.x, LOUPE.y);
    this.view.visible = false;
  }

  /** Slips shake the glass. */
  bump(): void {
    this.jolt = 1;
  }

  /** Something more urgent happens. */
  hush(): void {
    this.praise = 0;
  }

  praiseWith(stars: 1 | 2 | 3): void {
    this.praise = 1.5;
    for (const c of this.verdict.removeChildren()) c.destroy({ children: true });
    const g = new Graphics();
    for (let i = 0; i < 3; i++) inkShape(g, starPoly((i - 1) * 118, i === 1 ? -26 : 0, 5, 62, 28, (i - 1) * 0.2), { fill: i < stars ? 0xffd21f : 0x8a7fc0, line: 9, shade: true, lit: 0.8 });
    const text = new Text({ text: VERDICTS[stars], anchor: 0.5, resolution: 2, style: { fontFamily: 'Bangers', fontSize: 92, fill: 0xffffff, stroke: { color: INK, width: 18, join: 'round' }, padding: 16 } });
    text.y = 108;
    this.verdict.addChild(g, text);
  }

  private build(state: ReadonlyGameState, tooth: number, tool: ToolId): void {
    const fine = state.teeth[tooth]!.fine!;
    const f = isUpper(tooth) ? 1 : -1;
    const { kind } = fine;
    const film = kind === 'scan';
    this.back.clear();
    this.back.circle(0, 0, R).fill(film ? 0x14233f : 0xb01a4c);
    if (!film) {
      // Gums around the neck of the tooth, neighbours at the sides.
      for (const s of [-1, 1]) inkShape(this.back, TOOTH.map(([x, y]): Pt => [x * 0.9 + s * 322, y * 0.94 + f * 14]), { fill: 0xf1ead6, line: 9, shade: 0xb9bfe6, lit: 0.9 });
      const gum = smooth([[-360, -360], [360, -360], [360, -150], [250, -118], [170, -176], [0, -204], [-170, -176], [-250, -118], [-360, -150]].map(([x, y]): Pt => [x!, y! * f]), true, 6);
      this.back.poly(flat(gum)).fill(0xff7fa0);
      for (let i = 0; i < 16; i++) this.back.ellipse(-290 + ((i * 97) % 580), -f * (225 + ((i * 53) % 80)), 8, 5).fill(0xff9db6);
    }
    const g = this.tooth.clear();
    if (film) g.poly(flat(TOOTH)).fill(0x203a63);
    else {
      inkShape(g, TOOTH, { fill: kind === 'drill' ? 0xfff3c9 : 0xfffdf2, line: 11, shade: 0xc9d3f7, lit: 0.93, anchor: [0.3, 0.3] });
      inkStroke(g, [[-122, -130], [-132, 0], [-118, 120]], 18, 0xffffff);
    }
    if (film) {
      // A molar with two roots and its canals.
      const shape = (points: number[][], fill: number): void => { g.poly(flat(smooth(points.map(([x, y]): Pt => [x!, -y! * f]), true, 6))).fill(fill).stroke({ color: 0x6f9bd6, width: 5 }); };
      shape([[-140, -30], [-120, -150], [-60, -186], [0, -168], [60, -186], [120, -150], [140, -30], [118, 60], [92, 160], [66, 222], [36, 190], [26, 90], [0, 46], [-26, 90], [-36, 190], [-66, 222], [-92, 160], [-118, 60]], 0x3a5f98);
      shape([[-70, -90], [0, -70], [70, -90], [78, 0], [66, 110], [62, 190], [50, 110], [30, 20], [0, 0], [-30, 20], [-50, 110], [-62, 190], [-66, 110], [-78, 0]], 0x18294a);
    }
    if (kind === 'steady') {
      // The needle goes into the gum, so that is what we look at.
      g.poly(flat(smooth([[-360, -360], [360, -360], [360, 80], [205, 128], [150, 34], [0, -14], [-150, 34], [-205, 128], [-360, 80]].map(([x, y]): Pt => [x!, y! * f]), true, 6))).fill(0xff8aa8).stroke({ color: INK, width: 9 });
      for (let i = 0; i < 26; i++) g.ellipse(-290 + ((i * 131) % 580), -f * (60 + ((i * 47) % 240)), 9, 6).fill(0xffa6bd);
    }
    for (const c of [this.holeInk, this.hole, this.dirtInk, this.dirt, this.germLayer]) for (const x of c.removeChildren()) x.destroy({ children: true });
    const palette = PALETTES[kind === 'drill' || kind === 'fill' || kind === 'hunt' ? kind : tool === 'scraper' ? 'scraper' : state.teeth[tooth]!.problem === 'blueberry' ? 'berry' : 'brush'];
    this.cells = [];
    for (let index = 0; index < COLS * ROWS; index++) {
      if (!fine.job[index]) continue;
      const p = cellCentre(index);
      const at = (layer: Container, tint: number, scale: number): Graphics => {
        const d = new Graphics(this.dot);
        d.position.set(p.x + ((index * 37) % 9) - 4, p.y + ((index * 53) % 9) - 4);
        d.tint = tint;
        d.scale.set(scale);
        layer.addChild(d);
        return d;
      };
      if (kind === 'drill' || kind === 'fill') {
        at(this.holeInk, INK, 1.4);
        at(this.hole, kind === 'drill' ? 0xffd9b0 : index % 3 ? 0x7a2a4a : 0x6a2241, 1.05);
      }
      this.cells.push({ index, ink: at(this.dirtInk, kind === 'hunt' ? 0x4e8f1a : INK, 0), fill: at(this.dirt, palette[(index * 7) % 3]!, 0), size: -1 });
    }
    this.dirt.alpha = this.dirtInk.alpha = 1;
    this.germs.length = 0;
    fine.critters.forEach((c, i) => {
      const box = new Container();
      const body = new Graphics();
      const extra = new Graphics();
      if (c.good) this.drawFriend(body);
      else drawGerm(body, GERMS[i % GERMS.length]!);
      box.addChild(body, extra);
      this.germLayer.addChild(box);
      this.germs.push({ box, body, extra });
    });
  }

  /** Useful bacteria: round, blue, with a heart. */
  private drawFriend(g: Graphics): void {
    inkShape(g, ellipse(0, 0, 34, 31), { fill: 0x8fd8ff, line: 5, shade: true, lit: 0.84 });
    inkShape(g, smooth([[0, 24], [-15, 9], [-9, 0], [0, 6], [9, 0], [15, 9]], true, 4), { fill: 0xff3d6b, line: 3 });
    for (const s of [-1, 1]) g.circle(s * 11, -9, 6.5).fill(0xffffff).stroke({ color: INK, width: 3 }).circle(s * 11, -8, 3).fill(INK);
  }

  update(state: ReadonlyGameState, dt: number): void {
    const { closeup, time, tool } = state;
    const fine = closeup === null ? null : state.teeth[closeup]!.fine;
    this.shown += ((fine ? 1 : 0) - this.shown) * (1 - Math.exp(-dt * (fine ? 10 : 7)));
    this.praise = Math.max(0, this.praise - dt);
    this.jolt *= Math.exp(-dt * 7);
    const visible = this.shown > 0.02;
    this.view.visible = visible || this.praise > 0;
    this.glass.visible = this.rim.visible = this.gauge.visible = visible;
    const pop = Math.min(1, (1.5 - this.praise) * 6);
    this.verdict.visible = this.praise > 0;
    this.verdict.scale.set(pop + Math.sin(pop * Math.PI) * 0.4);
    this.verdict.alpha = Math.min(1, this.praise * 4);
    this.verdict.rotation = -0.05 + Math.sin(time * 5) * 0.03;
    if (!visible) return;
    const size = this.shown + Math.sin(this.shown * Math.PI) * 0.06;
    for (const c of [this.glass, this.rim, this.gauge]) {
      c.scale.set(size);
      c.position.set(Math.sin(time * 61) * this.jolt * 10, Math.cos(time * 53) * this.jolt * 7);
    }
    if (!fine || closeup === null || !tool.active) return;
    const key = `${state.patientNumber}|${closeup}|${state.teeth[closeup]!.step}`;
    if (key !== this.key) {
      this.key = key;
      this.build(state, closeup, tool.active);
    }
    const { kind } = fine;
    const late = fine.progress > 0.8 || fine.worked > 12;
    for (const cell of this.cells) {
      const left = fine.dirt[cell.index]!;
      const amount = kind === 'fill' ? 1 - left : left;
      // The last rests twinkle.
      const beg = late && left > 0 && kind !== 'fill' ? 1 + Math.sin(time * 9 + cell.index) * 0.22 : 1;
      const wanted = amount <= 0 ? 0 : (0.55 + amount * 0.55) * beg;
      if (wanted === cell.size) continue;
      cell.size = wanted;
      cell.fill.visible = cell.ink.visible = wanted > 0;
      cell.fill.scale.set(wanted);
      cell.ink.scale.set(wanted + (kind === 'hunt' ? 0.14 : 0.34));
    }
    this.drawCritters(state, fine);
    this.drawFront(state, fine, late);
  }

  private drawCritters(state: ReadonlyGameState, fine: NonNullable<ReadonlyGameState['teeth'][number]['fine']>): void {
    const { time, tool } = state;
    fine.critters.forEach((c, i) => {
      const item = this.germs[i];
      if (!item) return;
      const { box, body, extra } = item;
      if (c.gone) {
        box.scale.set(box.scale.x * 0.8);
        box.rotation += 0.3;
        box.visible = box.scale.x > 0.05;
        return;
      }
      const gap = Math.hypot(tool.tip.x - LOUPE.x - c.x, tool.tip.y - LOUPE.y - c.y);
      const lit = tool.down && gap < reachOf(fine) + 8;
      const shiver = lit || (fine.kind === 'drill' && tool.working) ? Math.sin(time * 70 + i) * 3.5 : 0;
      box.position.set(c.x + shiver, c.y + Math.sin(time * 5 + i) * 3);
      box.visible = true;
      const size = (fine.kind === 'drill' ? 0.72 : 0.92) * (c.good ? 1 : 0.35 + c.life * 0.65);
      box.scale.set(size);
      body.rotation = Math.sin(time * 3 + i * 2) * 0.12;
      const g = extra.clear();
      if (!c.good && !lit) for (const s of [-1, 1]) inkStroke(g, [[s * 12, 26], [s * 15 + Math.sin(time * 16 + i) * s * 8, 44]], 8, INK, 1);
    });
  }

  private drawFront(state: ReadonlyGameState, fine: NonNullable<ReadonlyGameState['teeth'][number]['fine']>, late: boolean): void {
    const { time, tool } = state;
    const [x, y] = [tool.tip.x - LOUPE.x, tool.tip.y - LOUPE.y];
    const reach = reachOf(fine);
    const g = this.front.clear();
    for (const m of fine.marks) {
      if (fine.kind === 'fill') inkShape(g, smooth([[-20, -10], [4, -20], [22, -4], [12, 18], [-12, 16]].map(([a, b]): Pt => [m.x + a!, m.y + b!]), true, 5), { fill: 0x7fe3d4, line: 5, shade: true, lit: 0.8 });
      else if (fine.kind === 'scan') inkShape(g, starPoly(m.x, m.y, 8, 30, 18, time * 0.4), { fill: 0xff6a4a, line: 5 });
      else if (fine.kind !== 'hunt') {
        inkShape(g, wonkyBox(m.x - 30, m.y - 11, 60, 22, 10, 3), { fill: 0xffb98a, line: 4 });
        g.circle(m.x - 5, m.y - 3, 2.5).circle(m.x + 5, m.y - 3, 2.5).circle(m.x - 5, m.y + 4, 2.5).circle(m.x + 5, m.y + 4, 2.5).fill(0xa8643c);
      }
    }
    if (fine.kind === 'scan') this.drawFilm(g, fine, x, y, tool.down, time);
    if (fine.kind === 'steady') {
      const p = steadyAt(fine);
      const inside = tool.down && Math.hypot(x - p.x, y - p.y) < reach;
      g.circle(p.x, p.y, reach).fill({ color: inside ? 0x5cf06a : 0xffffff, alpha: 0.45 }).circle(p.x, p.y, reach).stroke({ color: INK, width: 10 }).circle(p.x, p.y, reach).stroke({ color: inside ? 0x5cf06a : 0xffd21f, width: 5 });
      g.moveTo(p.x, p.y - reach - 14).arc(p.x, p.y, reach + 14, -Math.PI / 2, -Math.PI / 2 + Math.max(0.01, fine.progress) * Math.PI * 2).stroke({ color: 0xc27bff, width: 12 });
      // The numb patch grows.
      g.poly(flat(starPoly(p.x, p.y, 9, 12 + fine.progress * 20, 8 + fine.progress * 14, time))).fill({ color: 0xc27bff, alpha: 0.8 });
    }
    if (late && fine.kind === 'fill') fine.dirt.forEach((d, i) => {
      if (d <= 0) return;
      const p = cellCentre(i);
      g.poly(flat(starPoly(p.x, p.y, 4, 12 + Math.sin(time * 9 + i) * 4, 4))).fill(0xffffff);
    });

    const a = this.aim.clear();
    if (tool.tip.y < 830) {
      const colour = fine.hot ? 0xff3d2e : fine.kind === 'hunt' ? 0xfff27a : 0xffffff;
      if (fine.kind === 'hunt' && tool.down) a.circle(x, y, reach + 8).fill({ color: 0xfff27a, alpha: 0.42 });
      if (fine.kind !== 'steady') a.circle(x, y, reach).stroke({ color: INK, width: 8, alpha: 0.8 }).circle(x, y, reach).stroke({ color: colour, width: 4 });
      if (fine.hot) for (let i = 0; i < 4; i++) {
        const t = (time * 0.9 + i / 4) % 1;
        a.circle(x + Math.sin(i * 3 + time * 3) * 20, y - 20 - t * 110, 14 + t * 22).fill({ color: 0xffffff, alpha: 0.7 * (1 - t) });
      }
    }
    const e = this.gauge.clear();
    if (fine.kind !== 'drill') return;
    // Heat climbs along the left rim.
    const from = Math.PI * 1.22;
    const span = Math.PI * 0.44;
    const [sx, sy] = [Math.cos(from - span) * (R + 12), Math.sin(from - span) * (R + 12)];
    e.moveTo(sx, sy).arc(0, 0, R + 12, from - span, from).stroke({ color: INK, width: 26, cap: 'round' });
    if (fine.heat > 0.01) e.moveTo(sx, sy).arc(0, 0, R + 12, from - span, from - span + span * fine.heat).stroke({ color: mix(0xffd21f, 0xff2a1a, fine.heat), width: 15, cap: 'round' });
    const [hx, hy] = [Math.cos(from) * (R + 12), Math.sin(from) * (R + 12)];
    inkShape(e, smooth([[0, -34], [18, -6], [22, 14], [0, 28], [-22, 14], [-12, 0], [-10, -14]].map(([p, q]): Pt => [hx + p!, hy + q!]), true, 5), { fill: fine.hot && Math.sin(time * 18) > 0 ? 0xffffff : 0xff6a1f, line: 6 });
  }

  /** Only a round patch of the film lights up around the device. */
  private drawFilm(g: Graphics, fine: { readonly target: { readonly x: number; readonly y: number }; readonly near: number; readonly held: number }, x: number, y: number, down: boolean, time: number): void {
    const { target } = fine;
    const beam = 122;
    const near = (px: number, py: number): number => (down ? Math.max(0, 1 - Math.hypot(px - x, py - y) / beam) : 0);
    // Roots and canals as dots that light up near the beam.
    for (let i = 0; i < 340; i++) {
      const [px, py] = [-165 + (i % 20) * 17.4, -216 + Math.floor(i / 20) * 27];
      const k = near(px, py);
      if (k <= 0 || toothEdge(px, py) > 1) continue;
      g.circle(px, py, 13).fill({ color: 0xc9f5ff, alpha: k * 0.5 });
    }
    const k = near(target.x, target.y);
    if (k > 0.12 || fine.held > 0) {
      const r = 24 + Math.sin(time * 9) * 4 + fine.held * 14;
      g.poly(flat(starPoly(target.x, target.y, 9, r * 1.6, r, time * 0.8))).fill({ color: 0xff2a3d, alpha: Math.max(k, fine.held) * 0.6 });
      inkShape(g, ellipse(target.x, target.y, r * 0.8, r * 0.74), { fill: 0xff2a3d, line: 5 });
      for (const s of [-1, 1]) g.circle(target.x + s * 8, target.y - 4, 6.5).fill(0xffffff).circle(target.x + s * 7, target.y - 3, 3).fill(INK);
    }
    if (down) {
      const wave = 1 - fine.near;
      for (let i = 0; i < 2; i++) {
        const t = (time * (1 + fine.near * 3) + i / 2) % 1;
        g.circle(x, y, 40 + t * 70).stroke({ color: mix(0xff3d3d, 0x7dffb0, wave), width: 7 * (1 - t), alpha: 1 - t });
      }
      if (fine.held > 0) g.moveTo(x, y - 58).arc(x, y, 58, -Math.PI / 2, -Math.PI / 2 + fine.held * Math.PI * 2).stroke({ color: 0xffd21f, width: 13 });
    }
  }
}
