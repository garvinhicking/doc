import { Container, Graphics, GraphicsContext, Text } from 'pixi.js';
import type { Stuff } from '../core/content';
import { GAP, LIP_W, LOUPE, LOUPE_RADIUS, TONGUE_W, TOOTH_H, TOOTH_W, cellCentre, createFine, gumRim, jag, lipEdges, reachOf, steadyAt, toothEdge } from '../core/fine';
import { type ReadonlyGameState, openGame } from '../core/game';
import type { Look } from '../core/look';
import { drawEnamel, enamelOf } from './enamel';
import { GameView } from './games';
import { MirrorGlass } from './mirror';
import { drawGerm } from './germs';
import { lipColorOf } from './mouth';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';

const R = LOUPE_RADIUS;
const GERMS = [0x9be02b, 0xff8a1f, 0xff5fae, 0x4fb8ff, 0xc27bff, 0xffd21f, 0x35c9a0] as const;
const VERDICTS = { 3: 'Meisterhaft!', 2: 'Sauber!', 1: 'Geschafft!' } as const;

/** Outline of the magnified tooth, exactly where the core draws the line. */
const TOOTH: Pt[] = Array.from({ length: 56 }, (_, i): Pt => {
  const a = (i / 56) * Math.PI * 2;
  const [x, y] = [Math.cos(a), Math.sin(a)];
  const r = (Math.abs(x / TOOTH_W) ** 3.2 + Math.abs(y / TOOTH_H) ** 3.2) ** (-1 / 3.2);
  return [x * r, y * r];
});

/** Colours vary a little from cell to cell. */
const PALETTES: Record<Stuff | 'fill' | 'seal' | 'plaque' | 'berry', readonly [number, number, number]> = {
  hole: [0x6b3f1d, 0x7d4a20, 0x5a3318], fill: [0x7fe3d4, 0x8eeadd, 0x72d8c8], seal: [0xc7a6ff, 0xd4baff, 0xb892fa],
  dust: [0xe6d3a8, 0xd2b682, 0xf2e6c6], drops: [0x5cc8ff, 0x86dcff, 0x3fb4f2], paste: [0x9ff3e4, 0xffffff, 0x7fe6d6], foam: [0xffffff, 0xeaf6ff, 0xd9f0ff],
  plaque: [0xd6dc2c, 0xe4e85a, 0xc2c91f], berry: [0x5a34b8, 0x6d47cc, 0x4a2a9c], tartar: [0xb59a5a, 0xcdb878, 0x9c8248], carrot: [0xff8a1f, 0xffa64a, 0xe87412], germs: [0xa9e05a, 0xbdea78, 0x97d048],
  gumline: [0xb9a254, 0xcfbb70, 0x9c8a40], stump: [0x9fd8ff, 0xb8e4ff, 0x86caf5], socket: [0x9fd8ff, 0xb8e4ff, 0x86caf5], crumbs: [0x4fae2b, 0xffb03a, 0xff5b5b],
  fur: [0xb9d66a, 0xd9e8a0, 0x9cc04a], suds: [0xffffff, 0xe2f4ff, 0xcdeaff], flakes: [0xfbe3d2, 0xf3d3bd, 0xffeee2], balm: [0xff9ac4, 0xffb3d3, 0xff86b8], none: [0xffffff, 0xffffff, 0xffffff],
};
/** These are put on, all others are taken off. */
const COVERS: readonly string[] = ['fill', 'cover'];

/** The big magnifying glass with the tooth surface in it. Only looks at the state. */
export class LoupeView {
  readonly view = new Container();
  private readonly glass = new Container();
  private readonly back = new Graphics();
  private readonly tooth = new Graphics();
  /** Soft colours and structure of the tooth. */
  private readonly gloss = new Container();
  /** The rim of the gum lies on top of them. */
  private readonly gum = new Graphics();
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
  readonly games = new GameView();
  private readonly mirror = new MirrorGlass();
  /** The rim of the mirror. */
  private readonly silver = new Graphics();
  private readonly dot = new GraphicsContext().poly(flat(ellipse(0, 0, 17, 17, 9))).fill(0xffffff);
  /** Loose skin with a rolled up corner. */
  private readonly flake = new GraphicsContext().poly([-19, -7, -9, -15, 3, -11, 15, -14, 20, -2, 11, 4, 15, 13, 2, 10, -7, 16, -12, 6, -20, 4]).fill(0xffffff);
  /** A drop that hangs. */
  private readonly drop = new GraphicsContext().poly(flat(smooth([[0, -21], [11, 0], [13, 10], [0, 19], [-13, 10], [-11, 0]], true, 4))).fill(0xffffff);
  private cells: { index: number; ink: Graphics; fill: Graphics; size: number }[] = [];
  private key = '';
  private shown = 0;
  private praise = 0;
  private jolt = 0;

  constructor() {
    const mask = new Graphics().circle(0, 0, R).fill(0xffffff);
    this.glass.addChild(this.back, this.tooth, this.gloss, this.gum, this.holeInk, this.hole, this.dirtInk, this.dirt, this.germLayer, this.front, this.aim, mask);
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
    this.glass.addChildAt(this.games.view, this.glass.getChildIndex(this.aim));
    this.glass.addChildAt(this.mirror.view, this.glass.getChildIndex(this.aim));
    const m = this.silver;
    // A long thin handle, as every dentist has it.
    inkShape(m, [[240, -262], [262, -240], [470, -440], [448, -462]], { fill: 0xc7d0f5, line: 10, shade: 0x8a96cc, lit: 0.7 });
    m.circle(0, 0, R + 12).stroke({ color: INK, width: 42 }).circle(0, 0, R + 12).stroke({ color: 0xc7d0f5, width: 24 }).circle(0, 0, R + 6).stroke({ color: 0xffffff, width: 6 });
    m.visible = false;
    this.view.addChild(this.glass, this.rim, this.silver, this.gauge, this.games.front, this.mirror.front, this.verdict);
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

  private build(state: ReadonlyGameState, tooth: number): void {
    const { fine: job, problem } = state.teeth[tooth]!;
    const fine = job!;
    const { kind, stuff, shape, up: f } = fine;
    const look = state.patient.look as Look;
    const film = kind === 'scan';
    const b = this.back.clear();
    const g = this.tooth.clear();
    for (const c of this.gloss.removeChildren()) c.destroy();
    const at = (points: readonly (readonly number[])[]): Pt[] => points.map(([x, y]): Pt => [x!, y! * f]);
    b.circle(0, 0, R).fill(film ? 0x14233f : shape === 'lips' ? look.skin : 0xb01a4c);
    const gums = (): void => {
      const gum = smooth(at([[-360, -360], [360, -360], [360, -150], [250, -118], [170, -176], [0, -204], [-170, -176], [-250, -118], [-360, -150]]), true, 6);
      b.poly(flat(gum)).fill(0xff7fa0);
      for (let i = 0; i < 16; i++) b.ellipse(-290 + ((i * 97) % 580), -f * (225 + ((i * 53) % 80)), 8, 5).fill(0xff9db6);
    };
    const neighbours = (): void => { for (const s of [-1, 1]) inkShape(b, TOOTH.map(([x, y]): Pt => [x * 0.9 + s * 322, y * 0.94 + f * 14]), { fill: 0xf1ead6, line: 9, shade: 0xb9bfe6, lit: 0.9 }); };
    const enamel = { fill: kind === 'drill' ? 0xfff3c9 : 0xfffdf2, line: 11, shade: 0xc9d3f7, lit: 0.93, anchor: [0.3, 0.3] as [number, number] };
    if (film) {
      g.poly(flat(TOOTH)).fill(0x203a63);
      // A molar with two roots and its canals.
      const root = (points: number[][], fill: number): void => { g.poly(flat(smooth(points.map(([x, y]): Pt => [x!, -y! * f]), true, 6))).fill(fill).stroke({ color: 0x6f9bd6, width: 5 }); };
      root([[-140, -30], [-120, -150], [-60, -186], [0, -168], [60, -186], [120, -150], [140, -30], [118, 60], [92, 160], [66, 222], [36, 190], [26, 90], [0, 46], [-26, 90], [-36, 190], [-66, 222], [-92, 160], [-118, 60]], 0x3a5f98);
      root([[-70, -90], [0, -70], [70, -90], [78, 0], [66, 110], [62, 190], [50, 110], [30, 20], [0, 0], [-30, 20], [-50, 110], [-62, 190], [-66, 110], [-78, 0]], 0x18294a);
    } else if (shape === 'tongue') {
      const edge: Pt[] = [[-TONGUE_W, -360], [TONGUE_W, -360], ...Array.from({ length: 21 }, (_, i): Pt => { const a = (i / 20) * Math.PI; return [Math.cos(a) * (TONGUE_W + 8), 70 + Math.sin(a) * 164]; })];
      inkShape(g, edge, { fill: 0xff5f8a, line: 12, shade: 0xd42a63, lit: 0.92, anchor: [0.4, 0.3] });
      inkStroke(g, [[0, -330], [4, -80], [-3, 90], [0, 170]], 16, 0xb81d55);
      for (let i = 0; i < 44; i++) g.ellipse(-165 + ((i * 83) % 330), -290 + ((i * 131) % 470), 8, 6).fill(0xff8fb0);
    } else if (shape === 'lips') {
      const line = Array.from({ length: 41 }, (_, i) => -1 + i / 20);
      const [top, mid, bottom] = [0, 1, 2].map((k) => line.map((t): Pt => [t * LIP_W, lipEdges(t)[k]!])) as [Pt[], Pt[], Pt[]];
      const color = lipColorOf(look);
      inkShape(g, [...mid, ...[...bottom].reverse()], { fill: color, line: 11, shade: true, lit: 0.9 });
      inkShape(g, [...top, ...[...mid].reverse()], { fill: mix(color, 0x5a1030, 0.12), line: 11, shade: true, lit: 0.92 });
      inkStroke(g, mid, 13, INK, 0.3);
      // Fine furrows as real lips have them.
      for (let i = -9; i <= 9; i++) { const t = i / 10.5; const [u, m, d] = lipEdges(t); for (const [from, to] of [[u, m], [m, d]] as const) inkStroke(g, [[t * LIP_W, from + (to - from) * 0.28], [t * LIP_W * 0.98 + 3, from + (to - from) * 0.72]], 5, mix(color, 0x5a1030, 0.3), 0.2); }
    } else if (shape === 'gap') {
      gums();
      for (const s of [-1, 1]) {
        inkShape(g, TOOTH.map(([x, y]): Pt => [x + s * (TOOTH_W + GAP), y]), enamel);
        this.addEnamel(s * (TOOTH_W + GAP), f, look, tooth + s);
      }
      for (const s of [-1, 1]) inkStroke(g, [[s * 300, -130], [s * 310, 0], [s * 296, 120]], 18, 0xffffff);
    } else if (shape === 'socket') {
      neighbours();
      b.poly(flat(smooth(at([[-360, -360], [360, -360], [360, 90], [215, 96], [150, 34], [0, 24], [-150, 34], [-215, 96], [-360, 90]]), true, 6))).fill(0xff7fa0).stroke({ color: INK, width: 9 });
      inkShape(g, at(ellipse(0, -70, 146, 112, 36)), { fill: 0x8f1240, line: 10 });
    } else {
      // Gums around the neck of the tooth, neighbours at the sides.
      neighbours();
      gums();
      const cut = shape === 'stump' ? [...TOOTH.filter(([x, y]) => y * f < jag(x)), ...Array.from({ length: 15 }, (_, i): Pt => { const x = -160 + (i * 320) / 14; return [f > 0 ? x : -x, jag(f > 0 ? x : -x) * f]; })] : TOOTH;
      const [cx, cy] = [0, shape === 'stump' ? -80 * f : 0];
      const body = shape === 'stump' ? [...cut].sort((p, q) => Math.atan2(p[1] - cy, p[0] - cx) - Math.atan2(q[1] - cy, q[0] - cx)) : TOOTH;
      inkShape(g, body, shape === 'stump' ? { ...enamel, fill: 0xffe9b8, shade: 0xd9a441 } : enamel);
      if (shape !== 'stump') this.addEnamel(0, f, look, tooth);
      inkStroke(g, at([[-122, -130], [-132, -40], [-124, shape === 'stump' ? -10 : 120]]), 18, 0xffffff);
    }
    const gum = this.gum.clear();
    if (shape === 'gum') {
      // Swollen and sore as long as there is something under its rim.
      const rim = Array.from({ length: 27 }, (_, i): Pt => { const x = -364 + i * 28; return [x, -gumRim(Math.max(-262, Math.min(262, x))) * f]; });
      inkShape(gum, [[-364, -400 * f], ...rim, [364, -400 * f]], { fill: 0xf0405e, line: 10, shade: true, lit: 0.94 });
      for (let i = 0; i < 14; i++) gum.ellipse(-280 + ((i * 97) % 560), -f * (215 + ((i * 53) % 90)), 9, 6).fill(0xff7f92);
    }
    if (kind === 'steady') {
      // The needle goes into the gum, so that is what we look at.
      gum.poly(flat(smooth(at([[-360, -360], [360, -360], [360, 80], [205, 128], [150, 34], [0, -14], [-150, 34], [-205, 128], [-360, 80]]), true, 6))).fill(0xff8aa8).stroke({ color: INK, width: 9 });
      for (let i = 0; i < 26; i++) gum.ellipse(-290 + ((i * 131) % 580), -f * (60 + ((i * 47) % 240)), 9, 6).fill(0xffa6bd);
    }
    for (const c of [this.holeInk, this.hole, this.dirtInk, this.dirt, this.germLayer]) for (const x of c.removeChildren()) x.destroy({ children: true });
    const palette = PALETTES[kind === 'fill' ? 'fill' : kind === 'cover' && stuff === 'hole' ? 'seal' : stuff];
    // Below the foam it still has the colour of what is wrong.
    const stain = stuff === 'foam' ? (problem === 'blueberry' ? PALETTES.berry : problem === 'plaque' ? PALETTES.plaque : problem === 'tartar' ? PALETTES.tartar : null) : null;
    const form = stuff === 'flakes' ? this.flake : stuff === 'drops' ? this.drop : this.dot;
    this.cells = [];
    const holed = stuff === 'hole';
    // What was drilled before is still there while it is rinsed.
    if (stuff === 'dust') this.stampHole(fine, state.patientNumber * 20 + tooth);
    for (const index of fine.cells) {
      const p = cellCentre(index);
      const stamp = (layer: Container, tint: number, scale: number, context = this.dot): Graphics => {
        const d = new Graphics(context);
        d.position.set(p.x + ((index * 37) % 9) - 4, p.y + ((index * 53) % 9) - 4);
        if (context === this.flake) d.rotation = (index * 1.7) % 6.28;
        d.tint = tint;
        d.scale.set(scale);
        layer.addChild(d);
        return d;
      };
      if (holed) {
        stamp(this.holeInk, INK, 1.4);
        stamp(this.hole, kind === 'drill' ? 0xffd9b0 : index % 3 ? 0x7a2a4a : 0x6a2241, 1.05);
      }
      // Big drops and flakes stand apart, everything else closes to a surface.
      if ((form === this.drop && index % 3) || (form === this.flake && index % 2)) continue;
      const tint = stain && (index * 13) % 5 < 3 ? stain[index % 3]! : palette[(index * 7) % 3]!;
      this.cells.push({ index, ink: stamp(this.dirtInk, kind === 'hunt' ? 0x4e8f1a : form === this.flake ? 0xa8506a : INK, 0, form), fill: stamp(this.dirt, tint, 0, form), size: -1 });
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

  private addEnamel(x: number, f: 1 | -1, look: Look, index: number): void {
    const g = new Graphics();
    drawEnamel(g, TOOTH_W, TOOTH_H, f, enamelOf(look), true, index);
    g.position.x = x;
    this.gloss.addChild(g);
  }

  /** The hole of the same tooth, only to look at. */
  private stampHole(fine: { readonly up: 1 | -1; readonly hard: boolean }, seed: number): void {
    const { cells } = createFine('drill', 'drill', seed, fine.up, fine.hard);
    for (const index of cells) for (const [layer, tint, scale] of [[this.holeInk, INK, 1.4], [this.hole, index % 3 ? 0x7a2a4a : 0x6a2241, 1.05]] as const) {
      const p = cellCentre(index);
      const d = new Graphics(this.dot);
      d.position.set(p.x + ((index * 37) % 9) - 4, p.y + ((index * 53) % 9) - 4);
      d.tint = tint;
      d.scale.set(scale);
      layer.addChild(d);
    }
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
    const game = state.mirror ? null : openGame(state);
    const wanted = Boolean(fine || game || state.mirror);
    this.shown += ((wanted ? 1 : 0) - this.shown) * (1 - Math.exp(-dt * (wanted ? 10 : 7)));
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
    this.games.front.visible = game !== null;
    this.mirror.front.visible = state.mirror !== null;
    if (wanted) this.silver.visible = state.mirror !== null;
    this.rim.alpha = this.silver.visible ? 0 : 1;
    if (!visible) this.silver.visible = false;
    if (!visible) return;
    const size = this.shown + Math.sin(this.shown * Math.PI) * 0.06;
    for (const c of [this.glass, this.rim, this.silver, this.gauge]) {
      c.scale.set(size);
      c.position.set(Math.sin(time * 61) * this.jolt * 10, Math.cos(time * 53) * this.jolt * 7);
    }
    if (state.mirror) {
      this.key = 'mirror';
      this.mirror.view.visible = true;
      this.games.view.visible = false;
      this.gauge.clear();
      this.aim.clear();
      this.mirror.front.scale.set(size);
      return this.mirror.update(state, dt);
    }
    if (wanted) this.mirror.view.visible = false;
    if (game) {
      this.key = 'game';
      this.games.view.visible = true;
      this.gauge.clear();
      this.aim.clear();
      this.games.front.scale.set(size);
      return this.games.update(state, game, dt);
    }
    if (!fine || closeup === null || !tool.active) return;
    this.games.view.visible = false;
    const key = `${state.patientNumber}|${closeup}|${state.teeth[closeup]!.step}`;
    if (key !== this.key) {
      this.key = key;
      this.build(state, closeup);
    }
    const { kind } = fine;
    const late = fine.progress > 0.85 || fine.worked > fine.seconds * 1.6;
    const covers = COVERS.includes(kind);
    for (const cell of this.cells) {
      const left = fine.dirt[cell.index]!;
      const amount = covers ? 1 - left : left;
      // The last rests twinkle.
      const beg = late && left > 0 && !covers ? 1 + Math.sin(time * 9 + cell.index) * 0.22 : 1;
      // It gets less bit by bit, so all the work can be seen.
      const wanted = amount <= 0 ? 0 : (covers ? 0.3 + amount * 0.8 : 0.24 + amount * 0.86) * beg;
      if (wanted === cell.size) continue;
      cell.size = wanted;
      cell.fill.visible = cell.ink.visible = wanted > 0;
      cell.fill.scale.set(wanted);
      cell.ink.scale.set(wanted + (kind === 'hunt' ? 0.14 : amount < 0.15 ? 0.12 : 0.34));
      cell.fill.alpha = cell.ink.alpha = Math.min(1, 0.25 + amount * 1.6);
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
    // Bare places twinkle, above all at the edge.
    if (COVERS.includes(fine.kind) && fine.progress > 0.55) fine.cells.forEach((i) => {
      if (fine.dirt[i]! <= 0 || (!late && i % 3)) return;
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
