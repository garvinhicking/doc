import { Container, Graphics } from 'pixi.js';
import { BOTTLES, CELL, CUPS, DISH, FILTER_TILES, type Hole, MESH_Y, WHEEL, blocking, cupAt, FIELDS, FORMS, type Form, GROUPS, GROUP_TILES, type Group, HUE_EXACT, type LabEvent, type LabGame, type LabHint, NET, type ReadonlyLabState, type Sort, bunch, hueOf, spotOf } from '../core/lab';
import type { Head } from '../core/salon-head';
import { label } from './controls';
import { FinaleFrame } from './finale-frame';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, progressRing, smooth, starPoly, wonkyBox } from './ink';

export const LAB_VERDICTS = ['Labor zu!', 'Laborhelfer! Ein Stern.', 'Laborprofi! Zwei Sterne.', 'Laborgenie! Drei Sterne.'] as const;
const ROSE = 0xff7d8e;
const BLUE = 0x3d6bff;
const PINK = 0xff5fb0;
/** What stops the leak; every colour has a shape of its own. */
const PLATES = [0xffd21f, 0x57b8ff, 0x8fe06a, 0xff8a1f, 0xb58cff] as const;
export const FORM_NAMES: Record<Form, string> = { target: 'Zielscheibe', drop: 'Tropfen', sickle: 'Sichel', star: 'Stachelkugel', egg: 'Ei' };
const ICONS: Record<LabGame, Sort> = { count: 'white', stain: 'white', clump: 'red', safari: 'target', net: 'plate', filter: 'red', swim: 'red' };
/** Colours of the swimmers, with a name for the note. */
const SWIM_TINTS = [0xff3d8b, 0x3a9bff, 0xffc21f, 0x4fc04a, 0x9b59f0] as const;
const SWIM_NAMES = ['pinken', 'blauen', 'gelben', 'grünen', 'lila'] as const;
const WASTE = [0xa5e04a, 0xc9a04a, 0x7fbf9a] as const;
type Of<K extends LabGame> = Extract<ReadonlyLabState['game'], { kind: K }>;

const placed = (points: readonly Pt[], x: number, y: number, k = 1, tilt = 0): Pt[] => points.map(([a, b]): Pt => [x + (a * Math.cos(tilt) - b * Math.sin(tilt)) * k, y + (a * Math.sin(tilt) + b * Math.cos(tilt)) * k]);
const ring = (n: number, r: (i: number) => number): Pt[] => Array.from({ length: n }, (_, i): Pt => { const a = (i / n) * Math.PI * 2; return [Math.cos(a) * r(i), Math.sin(a) * r(i)]; });
const OUTLINES: Record<Sort, readonly Pt[]> = {
  red: ellipse(0, 0, 34, 32, 22),
  white: smooth(ring(9, (i) => (i % 2 ? 44 : 40)), true, 4),
  plate: smooth(ring(10, (i) => (i % 2 ? 24 : 15)), true, 3),
  target: ellipse(0, 0, 36, 35, 24),
  drop: smooth([[0, -50], [13, -20], [30, 8], [20, 32], [0, 38], [-20, 32], [-30, 8], [-13, -20]], true, 4),
  sickle: smooth([[-46, -20], [-26, 12], [0, 24], [26, 12], [46, -20], [36, 22], [0, 46], [-36, 22]], true, 4),
  star: ring(18, (i) => (i % 2 ? 42 : 27)),
  egg: ellipse(0, 0, 25, 41, 24),
};
const eyes = (g: Graphics, x: number, y: number, k: number, blink = false): void => {
  for (const s of [-1, 1]) if (blink) inkStroke(g, [[x + (s * 11 - 5) * k, y], [x + s * 11 * k, y - 4 * k], [x + (s * 11 + 5) * k, y]], 4 * k, INK, 0.4); else g.circle(x + s * 11 * k, y, 4.5 * k).fill(INK);
  inkStroke(g, [[x - 6 * k, y + 10 * k], [x, y + 14 * k], [x + 6 * k, y + 10 * k]], 4 * k, INK, 0.4);
};

/** One cell with a face, about 70 wide at size 1. */
export function drawCell(g: Graphics, sort: Sort, x: number, y: number, k: number, tilt = 0, glad = false): void {
  const line = 5 * k;
  if (sort === 'white') {
    inkShape(g, placed(OUTLINES.white, x, y, k, tilt), { fill: 0xffffff, line, shade: 0xc9d3f7, lit: 0.92 });
    // The kernel has several lobes, like a purple hairdo.
    for (const [a, b, r] of [[-19, -12, 11], [0, -20, 13], [19, -12, 11]] as const) g.circle(x + a * k, y + b * k, r * k).fill(0x8a5ae0);
    return eyes(g, x, y + 9 * k, k, glad);
  }
  if (sort === 'plate') { inkShape(g, placed(OUTLINES.plate, x, y, k, tilt), { fill: 0xffd21f, line, shade: true, lit: 0.88 }); return eyes(g, x, y - 3 * k, k * 0.62, glad); }
  inkShape(g, placed(OUTLINES[sort], x, y, k, sort === 'red' || sort === 'target' ? 0 : tilt), { fill: ROSE, line, shade: true, lit: 0.88 });
  // Healthy ones are flat in the middle; a target has another dot there.
  if (sort === 'red') g.poly(flat(ellipse(x, y, 18 * k, 16 * k, 18))).fill(mix(ROSE, 0xffffff, 0.35));
  if (sort === 'target') { g.poly(flat(ellipse(x, y, 25 * k, 24 * k, 20))).fill(0xffe3e6); g.poly(flat(ellipse(x, y, 13 * k, 12 * k, 16))).fill(mix(ROSE, INK, 0.25)); }
  if (sort !== 'target') eyes(g, x, y + (sort === 'sickle' ? 22 * k * Math.cos(tilt) : 0), k * 0.8, glad);
}

/** The hat says which group a cell belongs to: a party hat for A, a bobble cap for B, both, or none. */
export function drawGroup(g: Graphics, group: Group, x: number, y: number, k: number, glad = false): void {
  drawCell(g, 'red', x, y, k * 1.1, 0, glad);
  const a = group.includes('A');
  const b = group.includes('B');
  if (a) {
    const dx = b ? -18 : 0;
    inkShape(g, placed([[-17, 0], [0, -44], [17, 0]], x + dx * k, y - 26 * k, k, b ? -0.3 : 0), { fill: 0xffd21f, line: 4.5 * k, shade: true, lit: 0.88 });
  }
  if (b) {
    const dx = a ? 18 : 0;
    inkShape(g, placed(smooth([[-22, 2], [-18, -18], [0, -28], [18, -18], [22, 2]], true, 4), x + dx * k, y - 26 * k, k, a ? 0.3 : 0), { fill: 0x3a7bff, line: 4.5 * k, shade: true, lit: 0.88 });
    g.circle(x + (dx + (a ? 8 : 0)) * k, y - 56 * k, 8 * k).fill(0xffffff).stroke({ color: INK, width: 4 * k });
  }
}
const PLATE_SHAPES: readonly (readonly Pt[])[] = [
  smooth(ring(10, (i) => (i % 2 ? 42 : 33)), true, 3), wonkyBox(-35, -35, 70, 70, 18, 2), smooth(ring(6, (i) => (i % 2 ? 43 : 24)).map(([a, b]): Pt => [b, -a]), true, 4),
  smooth([[0, -42], [40, 0], [0, 42], [-40, 0]], true, 3), smooth([[0, 40], [-40, -4], [-24, -36], [0, -20], [24, -36], [40, -4]], true, 4),
];

/** Five games in the blood laboratory: a dish under the microscope, bottles, blood groups, a camera and a hose with a leak. */
export class LabScene extends FinaleFrame {
  private which: LabGame = 'count';
  private readonly table = new Graphics();
  private readonly back = new Graphics();
  private readonly things = new Graphics();
  private readonly words = new Container();
  private readonly game = new Container();
  /** What the still picture shows at the moment. */
  private drawn = '';
  private shown: number[] = [];
  private drops: number[] = [];
  /** How far every cell of the two fields has come to the middle. */
  private hugs: number[][] = [];
  private giggle = { x: 0, y: 0, at: -9 };
  private flash = -9;
  private spin = 0;
  private flow = 0;

  constructor(width: number, compact: boolean) {
    super(width, compact, LAB_VERDICTS);
    this.game.addChild(this.table, this.back, this.things, this.words);
    this.stage.addChild(this.game);
  }

  get kind(): LabGame { return this.which; }
  /** The picture beside the points belongs to the game. */
  set kind(kind: LabGame) { this.which = kind; this.resize(this.layout.width, this.layout.compact); }

  override seat(head: Head): void {
    super.seat(head);
    this.fresh();
  }
  override resize(width: number, compact: boolean): void { super.resize(width, compact); this.drawn = ''; }
  private fresh(): void {
    this.drawn = '';
    this.shown = [];
    this.drops = [];
    this.hugs = [];
    this.spin = 0;
    this.flash = -9;
    this.leakAt = -9;
    this.leakSeen = -9;
  }

  handle(event: LabEvent, state: ReadonlyLabState): void {
    switch (event.type) {
      case 'hit':
        this.fx.burst('star', this.kind === 'net' ? Math.min(18, event.n * 2) : 7, event.at.x, event.at.y, { speed: 420, life: 0.7 });
        if (this.kind === 'net') return this.fall(state, event.at);
        if (this.kind === 'filter') return this.say(['Er wackelt! Noch einmal.', 'Zack! Klumpen gelöst.'][event.n] ?? 'Blitzsauber! Eine Dialyse hilft, wenn die Nieren es nicht allein schaffen.', event.n > 1 ? 3 : 1.4);
        if (this.kind === 'safari') { this.flash = this.time; return this.say('Klick! Tolles Foto!', 1.4); }
        if (this.kind === 'clump' && event.at.y > 700) return this.say(`Genau, Gruppe ${(state.game as Of<'clump'>).group === '0' ? 'Null' : (state.game as Of<'clump'>).group}!`, 1.6);
        return;
      case 'miss':
        this.giggle = { ...event.at, at: this.time };
        return this.say(this.oops(state, event.at), 1.7);
      case 'poured': return;
      case 'little': return this.say('Die Farbe stimmt! Gieß von beiden noch etwas mehr.', 2.8);
      case 'early': return this.say('Erst beide Schalen prüfen!', 1.8);
      case 'right': if (this.kind === 'filter') return this.say('Der passt! Müll raus, Zellen bleiben. Jetzt pumpen!', 3); return this.say('Genau die Farbe! Jetzt im Kreis schwenken.', 3);
      case 'tested': return this.say(event.clump ? 'Hut entdeckt! Alle haken sich ein: Das klumpt.' : 'Kein Hut, nichts klumpt. Auch das ist ein Ergebnis!', 2.8);
      case 'leaks': return this.say(event.hole === 'tiny' ? 'Zu kleine Löcher! Da geht gar nichts durch.' : 'Zu große Löcher! Halt, die Blutkörperchen fallen mit durch.', 3);
      case 'pumped': return;
      case 'caught': return;
      case 'wrongCup': this.giggle = { ...event.at, at: this.time }; return this.say(['Der ist gesund und hat die gesuchte Farbe!', 'Der rührt sich nicht mehr. Ab in den Becher mit den X-Augen!', 'Zähl mal nach: zu viele Augen oder zu viel Antrieb!'][event.cup] ?? 'Der ist gesund, hat aber eine andere Farbe. Er darf bleiben.', 3.2);
      case 'shuffled': this.shown = []; return this.say('Nichts passt mehr? Einmal schütteln!', 2);
      case 'round':
        if (this.kind === 'count') return this.say('Alle weißen gezählt! Jetzt die gelben Plättchen.', 3);
        this.fresh();
        return;
      case 'finished': return this.finish(event.stars);
    }
  }
  private oops(state: ReadonlyLabState, at: { x: number; y: number }): string {
    switch (this.kind) {
      case 'count': return '„Hihi, ich bin rot!“';
      case 'safari': return '„Such weiter! Ich bin kugelrund.“';
      case 'net': return 'Such drei oder mehr, die sich berühren!';
      default: return at.y > 700 ? 'Schau noch mal: Welche Schale klumpt?' : (state.game as Of<'clump'>).fields[at.x < 0 ? 0 : 1]!.tries > 1 ? 'Rutscht wieder ab. Hier hakt nichts!' : 'Wusch, abgerutscht!';
    }
  }

  /** Everything above the gap falls into it. */
  private fall(state: ReadonlyLabState, at: { x: number; y: number }): void {
    const old = this.shown;
    const { grid } = state.game as Of<'net'>;
    if (old.length !== grid.length) return;
    const i = Math.round((at.y - NET.y) / NET.size) * NET.cols + Math.round((at.x - NET.x) / NET.size);
    const gone = bunch(old, i);
    for (const j of gone) this.fx.burst('dust', 2, spotOf(j).x, spotOf(j).y, { speed: 240, life: 0.5 });
    for (let c = 0; c < NET.cols; c++) {
      const kept: number[] = [];
      for (let r = 0; r < NET.rows; r++) if (!gone.includes(r * NET.cols + c)) kept.push(r);
      const n = NET.rows - kept.length;
      for (let r = 0; r < NET.rows; r++) this.drops[r * NET.cols + c] = r < n ? n * NET.size : (r - kept[r - n]!) * NET.size;
    }
    this.shown = [...grid];
  }

  protected trophy(g: Graphics, x: number, y: number, k: number): void { if (this.which === 'swim') return drawSwimmer(g, { x: x + 20 * k, y, a: -0.3, color: 1, still: false, eyes: 2, tails: 1, prop: false }, k * 1.5, this.time); drawCell(g, this.kind === 'count' ? 'white' : this.kind === 'net' ? 'plate' : 'red', x, y, k * 1.5, 0, true); }
  protected override icon(g: Graphics, x: number, y: number, k: number): void { if (this.which === 'swim') return drawSwimmer(g, { x: x + 14 * k, y, a: 0, color: 1, still: false, eyes: 2, tails: 1, prop: false }, k * 0.6, 0); drawCell(g, ICONS[this.which] ?? 'red', x, y, k * (this.which === 'net' ? 1.2 : 0.85)); }

  // --- things that stand still ----------------------------------------------------------------------------------------

  private still(key: string, draw: (g: Graphics) => void): void {
    if (this.drawn === key) return;
    this.drawn = key;
    for (const w of this.words.removeChildren()) w.destroy();
    this.drawTable(this.table.clear());
    draw(this.back.clear());
  }
  private word(text: string, x: number, y: number, size = 40): void { const t = label(text, size, 'Bangers', 0xffffff); t.style.stroke = { color: INK, width: size / 4, join: 'round' }; t.position.set(x, y); this.words.addChild(t); }

  private drawTable(g: Graphics): void {
    const half = this.layout.width / 2 + 40;
    g.rect(-half, -400, half * 2, 1800).fill(0x8fe3e0);
    for (let x = -half; x < half; x += 120) g.rect(x, -400, 5, 1100).fill({ color: 0xffffff, alpha: 0.4 });
    for (let y = -40; y < 700; y += 120) g.rect(-half, y, half * 2, 5).fill({ color: 0xffffff, alpha: 0.4 });
    inkShape(g, [[-half - 20, 640], [half + 20, 640], [half + 20, 1500], [-half - 20, 1500]], { fill: 0xffc77d, line: 9, shade: true, lit: 0.98 });
    // Test tubes that nod off on both sides, if there is room for them
    if (half < 660) return;
    for (const s of [-1, 1]) for (let i = 0; i < (half < 800 ? 2 : 3); i++) {
      const [x, y] = [s * (half - 120 - i * 74), 560];
      inkShape(g, smooth([[x - 24, y - 130], [x + 24, y - 130], [x + 24, y + 60], [x, y + 88], [x - 24, y + 60]], true, 4), { fill: 0xf4ffff, line: 6 });
      inkShape(g, smooth([[x - 19, y - 30 - i * 18], [x + 19, y - 34 - i * 18], [x + 19, y + 56], [x, y + 80], [x - 19, y + 56]], true, 4), { fill: [0xb9f08a, 0xff9ac4, 0xffd21f][i]!, line: 0 });
      eyes(g, x, y + 20, 0.9, i === 1);
    }
  }
  private drawDish(g: Graphics, r: number, fill: number, rim = 0xeafcff): void {
    g.ellipse(DISH.x + 10, DISH.y + 24, r + 34, r + 30).fill({ color: INK, alpha: 0.22 });
    inkShape(g, ellipse(DISH.x, DISH.y, r + 30, r + 28, 64), { fill: rim, line: 10, lit: 0.96, shade: true });
    inkShape(g, ellipse(DISH.x, DISH.y, r, r, 60), { fill, line: 7 });
  }

  // --- the games ------------------------------------------------------------------------------------------------------

  private wobbleOf(x: number, y: number): number { const age = this.time - this.giggle.at; return age < 0.6 && !this.calm && Math.hypot(this.giggle.x - x, this.giggle.y - y) < 40 ? Math.sin(age * 40) * 0.3 * (1 - age / 0.6) : 0; }

  private drawCount(g: Graphics, game: Of<'count'>): void {
    this.still('dish', (b) => this.drawDish(b, DISH.r, 0xffeef0));
    const rank = (c: { readonly sort: Sort; readonly done: boolean }): number => (c.sort === 'red' ? 0 : c.done || c.sort !== game.sort ? 1 : 2);
    game.cells.map((c, i) => ({ c, i })).sort((a, b) => rank(a.c) - rank(b.c)).forEach(({ c, i }) => {
      const wob = Math.sin(this.time * 1.6 + i) * 0.14 + this.wobbleOf(c.x, c.y);
      if (c.done) g.circle(c.x, c.y, CELL * (c.sort === 'white' ? 1.4 : 0.95)).fill({ color: 0x3fdc5a, alpha: 0.5 });
      drawCell(g, c.sort, c.x, c.y, 1.04, wob, c.done);
      if (c.done) tick(g, c.x + 24, c.y + 22, 0.75);
    });
    const count = (sort: Sort): string => `${game.cells.filter((c) => c.sort === sort && c.done).length}`;
    this.board([['white', count('white')], ['plate', count('plate')]], game.sort === 'white' ? 0 : 1);
  }

  private drawSafari(g: Graphics, s: ReadonlyLabState, game: Of<'safari'>): void {
    this.still('dish', (b) => this.drawDish(b, DISH.r, 0xffeef0));
    game.cells.map((c, i) => ({ c, i })).sort((a, b) => Number(a.c.sort !== 'red') - Number(b.c.sort !== 'red')).forEach(({ c, i }) => {
      const wob = Math.sin(this.time * 1.2 + i) * 0.22 + this.wobbleOf(c.x, c.y);
      if (c.done) g.circle(c.x, c.y, CELL * 1.5).fill({ color: 0x3fdc5a, alpha: 0.5 });
      drawCell(g, c.sort, c.x, c.y, 1.1, wob, c.done);
      if (c.done) tick(g, c.x + 26, c.y + 26, 0.75);
    });
    const f = this.front;
    if (s.finger) {
      // The camera shows it big above the finger, so that the finger hides nothing.
      const { x, y } = game.finder;
      f.circle(x, y, 52).stroke({ color: INK, width: 13 }).circle(x, y, 52).stroke({ color: 0xffffff, width: 6 });
      const [lx, ly] = [Math.max(-330, Math.min(330, x + (x > 0 ? -150 : 150))), Math.max(250, y - 150)];
      inkShape(f, wonkyBox(lx - 104, ly - 92, 208, 184, 30, 3), { fill: 0x4b3b7a, line: 9, shade: true, lit: 0.95 });
      inkShape(f, wonkyBox(lx - 26, ly - 116, 52, 28, 8, 1), { fill: 0xffd21f, line: 7 });
      f.circle(lx, ly, 78).fill(0xffeef0).stroke({ color: INK, width: 7 });
      const c = game.cells[game.on];
      if (c) drawCell(f, c.sort, lx, ly, 1.65, Math.sin(this.time * 1.2 + game.on) * 0.22);
      if (c && c.sort !== 'red' && game.rest > 0) progressRing(f, lx, ly, 78, Math.min(1, game.rest / 0.45));
    }
    const lit = 1 - (this.time - this.flash) * 4;
    if (lit > 0 && !this.calm) f.circle(DISH.x, DISH.y, DISH.r).fill({ color: 0xffffff, alpha: lit * 0.45 });
    const photographed = new Set(game.cells.filter((c) => c.done).map((c) => c.sort));
    this.board(FORMS.filter((form) => game.wanted.includes(form)).map((form) => [form, photographed.has(form) ? 'ok' : '']), -1);
  }

  private drawStain(g: Graphics, game: Of<'stain'>, dt: number): void {
    const wanted = mix(BLUE, PINK, game.target);
    // The rim is painted in the colour that is wanted, so both lie side by side.
    this.still(`stain ${game.target}`, (b) => this.drawDish(b, 236, 0xffffff, wanted));
    const all = game.blue + game.pink;
    if (game.stage === 'swirl') this.spin += dt * (game.angle === null ? 0.3 : 3);
    if (all > 0.01) {
      const r = 236 * Math.sqrt(Math.min(1, all)) * 0.96;
      inkShape(g, smooth(ring(16, (i) => r * (1 + Math.sin(i * 2.4 + this.time * 3) * 0.012)).map(([a, b]): Pt => [DISH.x + a, DISH.y + b]), true, 3), { fill: mix(BLUE, PINK, hueOf(game)), line: 0 });
    }
    // White cells come out of the white the more it is swirled.
    if (game.stage === 'swirl') for (let i = 0; i < 6; i++) {
      const a = this.spin + (i / 6) * Math.PI * 2;
      const k = Math.min(1, game.swirl * 1.6 - i * 0.1);
      if (k > 0.05) drawCell(g, 'white', DISH.x + Math.cos(a) * (i % 2 ? 80 : 160), DISH.y + Math.sin(a) * (i % 2 ? 76 : 150), k * 1.25, a, true);
    }
    for (const what of ['blue', 'pink'] as const) {
      const p = BOTTLES[what];
      const on = game.pouring === what;
      const s = what === 'blue' ? 1 : -1;
      const fill = what === 'blue' ? BLUE : PINK;
      const [x, y, tilt] = on ? [s * -210, 250, s * 2.05] : [p.x, p.y, 0];
      if (on) { const [sx, sy] = [x + s * 116, y + 58]; inkStroke(this.front, [[sx, sy], [sx + s * 20, sy + 60], [sx + s * 24 + Math.sin(this.time * 20) * 3, DISH.y - 20]], 26, INK, 0.7); inkStroke(this.front, [[sx, sy], [sx + s * 20, sy + 60], [sx + s * 24 + Math.sin(this.time * 20) * 3, DISH.y - 20]], 15, fill, 0.7); }
      const f = this.front;
      inkShape(f, placed([[-26, -132], [26, -132], [26, -78], [-26, -78]], x, y, 1, tilt), { fill: 0xffffff, line: 7 });
      inkShape(f, placed(smooth([[-34, -88], [34, -88], [74, -30], [74, 92], [-74, 92], [-74, -30]], true, 5), x, y, 1, tilt), { fill, line: 9, shade: true, lit: 0.9 });
      if (!on) { eyes(f, x, y + 4, 2.1); if (game.stage === 'mix') f.circle(x, y + 4, 122 + Math.sin(this.time * 5) * 6).stroke({ color: 0xffffff, width: 7, alpha: 0.8 }); }
    }
    this.rail(game);
  }
  /** From blue to pink, with the wanted place in between. */
  private rail(game: Of<'stain'>): void {
    const g = this.gauges;
    const { gauge } = this.layout;
    inkShape(g, wonkyBox(gauge.x, gauge.y, gauge.w, gauge.h, 24, 3), { fill: 0xffffff, line: 7 });
    const [x, y, w] = [gauge.x + 46, gauge.y + 46, gauge.w - 92];
    for (let i = 0; i < 24; i++) g.rect(x + (w / 24) * i, y, w / 24 + 1, 38).fill(mix(BLUE, PINK, i / 23));
    g.rect(x, y, w, 38).stroke({ color: INK, width: 6 });
    const near = HUE_EXACT[this.levelNow] * w;
    g.rect(x + game.target * w - near, y - 10, near * 2, 58).stroke({ color: INK, width: 13 }).rect(x + game.target * w - near, y - 10, near * 2, 58).stroke({ color: 0xffd21f, width: 7 });
    if (game.blue + game.pink > 0) inkShape(g, [[x + hueOf(game) * w, y + 30], [x + hueOf(game) * w + 20, y + 66], [x + hueOf(game) * w - 20, y + 66]], { fill: 0xffffff, line: 6 });
  }
  private levelNow: 'easy' | 'tricky' = 'easy';

  private drawClump(g: Graphics, game: Of<'clump'>, dt: number): void {
    this.still('fields', (b) => {
      FIELDS.forEach((f, i) => {
        b.ellipse(f.x + 8, f.y + 20, f.r + 24, f.r + 20).fill({ color: INK, alpha: 0.22 });
        inkShape(b, ellipse(f.x, f.y, f.r + 22, f.r + 20, 54), { fill: i ? 0x3a7bff : 0xffd21f, line: 9, shade: true, lit: 0.96 });
        inkShape(b, ellipse(f.x, f.y, f.r - 6, f.r - 6, 50), { fill: i ? 0xe0edff : 0xfff7d6, line: 7 });
        this.word(i ? 'Mittel gegen B' : 'Mittel gegen A', f.x, f.y - f.r - 8, 42);
      });
    });
    game.fields.forEach((field, f) => {
      const place = FIELDS[f]!;
      // What is in the dish: little hooks, in the colour of the hat they fit.
      for (let i = 0; i < 7; i++) {
        const [a, r] = [i * 2.4 + this.time * 0.25, 40 + ((i * 53) % 130)];
        const [x, y] = [place.x + Math.cos(a) * r, place.y + Math.sin(a) * r];
        inkStroke(g, [[x - 12, y - 14], [x, y], [x + 12, y - 14]], 9, f ? 0x3a7bff : 0xe0a800, 0.6);
        inkStroke(g, [[x, y], [x + 1, y + 9], [x, y + 18]], 9, f ? 0x3a7bff : 0xe0a800, 0.6);
      }
      const hugs = (this.hugs[f] ??= []);
      field.cells.forEach((c, i) => {
        const k = (hugs[i] = Math.min(c.hooked ? 1 : 0, (hugs[i] ?? 0) + dt * 3));
        const a = (i / field.cells.length) * Math.PI * 2;
        const slide = this.wobbleOf(c.x, c.y);
        const x = c.x + (place.x + Math.cos(a) * 50 - c.x) * k + slide * 70;
        const y = c.y + (place.y + 14 + Math.sin(a) * 46 - c.y) * k + (k ? 0 : Math.sin(this.time * 2 + i) * 5);
        // Only the test takes the cloth off: each dish shows the one hat it can find.
        if (c.hooked) drawGroup(g, f ? 'B' : 'A', x, y, 1, k === 1);
        else { drawGroup(g, '0', x, y, 1); if (field.result === 'open') cloth(g, x, y); }
      });
      if (field.result === 'clump') tick(g, place.x + 118, place.y + 122, 1.5);
      if (field.result === 'clear') { const [x, y] = [place.x + 118, place.y + 122]; g.circle(x, y, 32).fill(0xffffff).stroke({ color: INK, width: 7 }); inkStroke(g, [[x - 15, y], [x, y], [x + 15, y]], 10, INK, 1); }
    });
    const open = game.fields.some((f) => f.result === 'open');
    GROUPS.forEach((group, i) => {
      const p = GROUP_TILES[i]!;
      const lift = open ? 0 : Math.sin(this.time * 3 + i) * 5;
      const wob = this.wobbleOf(p.x, p.y) * 30;
      inkShape(g, wonkyBox(p.x - 74 + wob, p.y - 64 + lift, 148, 132, 24, 3), { fill: open ? 0xc3cbe6 : [0xfff3b0, 0xd6f7ff, 0xffd9ec, 0xe2ffd0][i]!, line: 7, shade: true, lit: 0.95 });
      drawGroup(g, group, p.x - 26 + wob, p.y + 18 + lift, 0.82);
    });
    if (this.words.children.length < 6) GROUPS.forEach((group, i) => this.word(group, GROUP_TILES[i]!.x + 40, GROUP_TILES[i]!.y + 14, 48));
  }

  private drawNet(g: Graphics, s: ReadonlyLabState, game: Of<'net'>, dt: number): void {
    this.still('net', (b) => {
      const [x, y, w, h] = [NET.x - 66, NET.y - 66, NET.size * NET.cols + 32, NET.size * NET.rows + 32];
      inkShape(b, wonkyBox(x, y, w, h, 40, 2), { fill: 0xffd3da, line: 11, shade: true, lit: 0.99 });
    });
    if (this.shown.length !== game.grid.length) { this.shown = [...game.grid]; this.drops = game.grid.map(() => 0); }
    const { grid } = game;
    this.drops = this.drops.map((d) => (d > 0.5 ? Math.max(0, d - dt * (this.calm ? 2400 : 1100)) : 0));
    const still = this.drops.every((d) => d === 0);
    // Threads between neighbours that belong together
    if (still) grid.forEach((v, i) => {
      const p = spotOf(i);
      if (i % NET.cols < NET.cols - 1 && grid[i + 1] === v) g.rect(p.x + 20, p.y - 17, NET.size - 40, 34).fill(mix(PLATES[v]!, 0xffffff, 0.25)).rect(p.x + 20, p.y - 17, NET.size - 40, 34).stroke({ color: INK, width: 4 });
      if (grid[i + NET.cols] === v) g.rect(p.x - 17, p.y + 20, 34, NET.size - 40).fill(mix(PLATES[v]!, 0xffffff, 0.25)).rect(p.x - 17, p.y + 20, 34, NET.size - 40).stroke({ color: INK, width: 4 });
    });
    grid.forEach((v, i) => {
      const p = spotOf(i);
      const y = p.y - (this.drops[i] ?? 0);
      if (y < NET.y - 50) return;
      inkShape(g, placed(PLATE_SHAPES[v]!, p.x, y, 1, this.wobbleOf(p.x, p.y)), { fill: PLATES[v]!, line: 6, shade: true, lit: 0.88 });
      eyes(g, p.x, y - 2, 1.05);
    });
    this.drawHose(s, dt);
  }
  /** The hose gets its patch, thread by thread. */
  private drawHose(s: ReadonlyLabState, dt: number): void {
    const g = this.gauges;
    const { gauge } = this.layout;
    const share = Math.min(1, s.points / s.goal);
    this.flow += dt * 90;
    const [x, y, w, h] = [gauge.x, gauge.y + 26, gauge.w, 84];
    inkShape(g, wonkyBox(x, y, w, h, 34, 2), { fill: 0xffe3c2, line: 8, shade: true, lit: 0.92 });
    for (let i = 0; i < 6; i++) drawCell(g, 'red', x + 40 + ((i * (w - 80)) / 6 + this.flow) % (w - 80), y + 44, 0.62);
    const [cx, half] = [x + w / 2, 118];
    g.poly(flat([[cx - half, y - 9], [cx + half, y - 9], [cx + half * 0.72, y + 16], [cx + half * 0.6, y + 8], [cx + half * 0.32, y + 42], [cx + half * 0.12, y + 24], [cx - half * 0.14, y + 50], [cx - half * 0.36, y + 22], [cx - half * 0.58, y + 36], [cx - half * 0.76, y + 10]])).fill(0x8fe3e0).stroke({ color: INK, width: 7 });
    const rows = Math.round(share * 9);
    for (let i = 0; i < rows; i++) { const t = -1 + ((i + 0.5) / 9) * 2; inkStroke(g, [[cx + t * half, y - 8], [cx + t * half * 0.9 + 8, y + 18], [cx + t * half * 0.8, y + 44]], 13, INK, 0.7); inkStroke(g, [[cx + t * half, y - 8], [cx + t * half * 0.9 + 8, y + 18], [cx + t * half * 0.8, y + 44]], 7, PLATES[i % 5]!, 0.7); }
    for (let i = 0; i < Math.round(share * 3); i++) inkStroke(g, [[cx - half + i * 8, y + 4 + i * 14], [cx, y + 8 + i * 15], [cx + half - i * 8, y + 4 + i * 14]], 6, 0xffffff, 0.6);
  }

  /** Above the filter swims what comes from the body, below runs clean water that takes the waste along. */
  private drawFilter(g: Graphics, game: Of<'filter'>): void {
    this.still('filter', (b) => {
      inkShape(b, wonkyBox(-470, 196, 940, 200, 60, 3), { fill: 0xffeef0, line: 11, shade: true, lit: 0.98 });
      inkShape(b, wonkyBox(-470, 446, 940, 170, 60, 3), { fill: 0xbfeaff, line: 11, shade: true, lit: 0.98 });
      for (const s of [-1, 1]) inkShape(b, wonkyBox(s * 520 - 60, 250, 120, 90, 20, 2), { fill: 0xffd3da, line: 9, shade: true, lit: 0.94 });
    });
    const { time } = this;
    const since = time - this.leakAt;
    if (game.wrong && game.tried !== this.leakSeen) { this.leakSeen = game.tried; this.leakAt = time; }
    const trying = game.wrong !== null && since < 2.6 ? game.wrong : null;
    const moving = game.stage === 'pump' && game.angle !== null && blocking(game) < 0;
    this.flow += moving ? 5 : 0.8;
    // Red ones go round, whatever happens; only through huge holes they drop.
    for (let i = 0; i < 9; i++) {
      const x = -420 + ((i * 97 + this.flow * 0.9) % 840);
      const fall = trying === 'huge' ? Math.min(1, Math.max(0, since * 1.4 - (i % 3) * 0.3)) : 0;
      drawCell(g, 'red', x, 286 + Math.sin(i * 2.1 + time * 2) * 46 + fall * 236, 0.92, 0, fall > 0 ? false : game.flow > 0.5);
    }
    for (let i = 0; i < 12; i++) {
      const gone = game.flow * 12 > i;
      const x = -400 + ((i * 71 + this.flow * 0.6) % 800);
      const leak = trying === 'huge' ? Math.min(1, Math.max(0, since * 1.4 - (i % 4) * 0.2)) : 0;
      const age = gone ? Math.min(1, (game.flow * 12 - i) * 0.8) : leak;
      if (gone && age >= 1) { const t = (time * 0.4 + i / 12) % 1; if (i % 2) waste(g, i, -440 + t * 880, 530 + Math.sin(i + time * 2) * 32, 0.62, time); continue; }
      // Holes that are too small: everything bumps against them and stays.
      if (trying === 'tiny') { waste(g, i, x, 372 - Math.abs(Math.sin(time * 5 + i * 1.3)) * 60, 0.8, time); continue; }
      waste(g, i, x, 300 + Math.cos(i * 1.7 + time * 1.6) * 52 + age * 220, 0.8, time);
    }
    this.mesh(g, trying ?? (game.stage === 'pump' ? 'right' : null), 420, 440, 1);
    game.lumps.forEach((l, i) => {
      if (l.left <= 0 || game.flow < l.at - 0.06 || game.stage !== 'pump') return;
      const k = 0.8 + l.left * 0.25;
      const shake = this.wobbleOf(l.x, MESH_Y) * 20 + (blocking(game) === i ? Math.sin(time * 9) * 3 : 0);
      inkShape(g, smooth(ring(9, (n) => (n % 2 ? 62 : 48) * k).map(([a, b]): Pt => [l.x + a + shake, MESH_Y - 12 + b * 0.8]), true, 4), { fill: 0xa5e04a, line: 8, shade: true, lit: 0.88 });
      eyes(g, l.x + shake, MESH_Y - 20, 1.7);
      if (blocking(game) === i) this.front.circle(l.x, MESH_Y, 86 + Math.sin(time * 6) * 7).stroke({ color: INK, width: 13 }).circle(l.x, MESH_Y, 86 + Math.sin(time * 6) * 7).stroke({ color: 0xffd21f, width: 7 });
    });
    if (game.stage === 'choose') game.order.forEach((hole, i) => {
      const p = FILTER_TILES[i]!;
      const lift = Math.sin(time * 3 + i) * 5;
      inkShape(this.front, wonkyBox(p.x - 92, p.y - 80 + lift, 184, 160, 24, 3), { fill: [0xfff3b0, 0xd6f7ff, 0xffd9ec][i]!, line: 8, shade: true, lit: 0.95 });
      // One cell and one piece of waste above the holes, to compare the sizes
      this.mesh(this.front, hole, p.y + lift + 44, 74, 0.72, p.x);
      drawCell(this.front, 'red', p.x - 32, p.y + lift - 14, 0.56);
      waste(this.front, 0, p.x + 34, p.y + lift - 10, 0.36, 0);
      if (game.wrong === hole) { const c: Pt = [p.x + 66, p.y - 58 + lift]; for (const s of [-1, 1]) { inkStroke(this.front, [[c[0] - 17, c[1] - 17 * s], c, [c[0] + 17, c[1] + 17 * s]], 19, INK, 1); inkStroke(this.front, [[c[0] - 17, c[1] - 17 * s], c, [c[0] + 17, c[1] + 17 * s]], 10, 0xff3d6e, 1); } }
    });
    else {
      const a = game.angle ?? game.flow * Math.PI * 6;
      inkShape(this.front, ellipse(WHEEL.x, WHEEL.y, WHEEL.r + 22, WHEEL.r + 18, 48), { fill: 0x3a7bff, line: 10, shade: true, lit: 0.92 });
      inkShape(this.front, ellipse(WHEEL.x, WHEEL.y, WHEEL.r - 22, WHEEL.r - 24, 40), { fill: 0xffffff, line: 7 });
      for (let i = 0; i < 3; i++) { const b = a + (i / 3) * Math.PI * 2; inkStroke(this.front, [[WHEEL.x, WHEEL.y], [WHEEL.x + Math.cos(b) * 50, WHEEL.y + Math.sin(b) * 48], [WHEEL.x + Math.cos(b) * WHEEL.r, WHEEL.y + Math.sin(b) * (WHEEL.r - 4)]], 19, INK, 1); }
      inkShape(this.front, ellipse(WHEEL.x + Math.cos(a) * WHEEL.r, WHEEL.y + Math.sin(a) * (WHEEL.r - 4), 31, 31, 24), { fill: 0xffd21f, line: 8, shade: true, lit: 0.86 });
      eyes(this.front, WHEEL.x, WHEEL.y - 4, 1.8, moving);
    }
    // How clean it is
    const { gauge } = this.layout;
    inkShape(this.gauges, wonkyBox(gauge.x + 260, gauge.y + 40, gauge.w - 280, 50, 20, 2), { fill: 0xffffff, line: 7 });
    if (game.flow > 0.02) this.gauges.roundRect(gauge.x + 266, gauge.y + 46, (gauge.w - 292) * game.flow, 38, 14).fill(0x5fc43a);
  }
  private leakAt = -9;
  private leakSeen = -9;
  /** A net with small, middle or big holes; `null` is still open. */
  private mesh(g: Graphics, hole: Hole | null, y: number, half: number, k: number, x = 0): void {
    if (hole === null) { for (let i = 0; i < 16; i++) g.rect(x - half + i * (half / 8), y - 5, half / 14, 10).fill({ color: INK, alpha: 0.35 }); return; }
    const gap = { tiny: 15, right: 38, huge: 92 }[hole] * (half < 100 ? 0.5 : 1);
    const beam = (hole === 'tiny' ? 13 : 19) * k;
    for (let q = x - half; q <= x + half + 1; q += gap + beam) inkShape(g, wonkyBox(q - beam / 2, y - 22 * k, beam, 44 * k, 5, 1), { fill: 0x19b89a, line: 4 * k });
  }

  private drawSwim(g: Graphics, s: ReadonlyLabState, game: Of<'swim'>): void {
    this.still('pond', (b) => this.drawDish(b, DISH.r, 0xe2f8ff));
    const shown = game.swimmers.map((it, i) => ({ it, i })).filter(({ it }) => it.cup < 0);
    // The one at the hook lies on top of everything.
    for (const { it, i } of shown) if (i !== game.held) drawSwimmer(g, { ...it, a: it.a + this.wobbleOf(it.x, it.y) }, 1.05, this.time + i);
    CUPS.forEach((c, i) => {
      const over = game.held >= 0 && s.finger !== null && cupAt(s.finger) === i;
      const f = this.front;
      const inside = game.swimmers.filter((it) => it.cup === i);
      const [w, y] = [i === 0 ? 132 : 132, c.y - (over ? 8 : 0)];
      inkShape(f, [[c.x - w, y - 58], [c.x + w, y - 58], [c.x + w - 22, y + 74], [c.x - w + 22, y + 74]], { fill: over ? 0xfff3b0 : 0xffffff, line: 9, shade: true, lit: 0.95 });
      // What belongs in here is painted on the cup.
      // The third cup shows one reason after the other: eyes, a second tail, a propeller.
      const why = i === 2 ? Math.floor(this.time / 1.6) % 3 : -1;
      const sample = { x: c.x - 58, y: y + 10, a: -0.15, still: i === 1, eyes: why === 0 ? 3 : 2, tails: why === 1 ? 2 : 1, prop: why === 2, color: i === 0 ? game.wanted : -1 };
      drawSwimmer(f, sample, 0.95, i === 1 ? 0 : this.time);
      const places = [5, 3, 4][i]!;
      for (let n = 0; n < places; n++) { const [px, py] = [c.x + 22 + (n % 3) * 34, y - 12 + Math.floor(n / 3) * 38]; f.circle(px, py, 13).fill(n < inside.length ? 0x3fdc5a : 0xe6ecff).stroke({ color: INK, width: 5 }); }
    });
    const held = game.swimmers[game.held];
    if (held) {
      const f = this.front;
      inkStroke(f, [[held.x + 8, held.y - 34], [held.x + 60, held.y - 190], [held.x + 90, held.y - 420]], 13, INK, 1);
      inkStroke(f, [[held.x + 8, held.y - 34], [held.x + 60, held.y - 190], [held.x + 90, held.y - 420]], 5, 0xffffff, 1);
      f.circle(held.x, held.y, 58).stroke({ color: INK, width: 14 }).circle(held.x, held.y, 58).stroke({ color: 0xff8a1f, width: 7 });
      drawSwimmer(f, { ...held, a: held.still ? held.a : Math.sin(this.time * 9) * 0.4 }, 1.25, this.time * 2);
    }
  }

  /** What is looked for, with numbers or ticks. */
  private board(items: readonly (readonly [Sort, string])[], now: number): void {
    const g = this.gauges;
    const { gauge } = this.layout;
    inkShape(g, wonkyBox(gauge.x, gauge.y, gauge.w, gauge.h, 24, 3), { fill: 0xffffff, line: 7 });
    const w = (gauge.w - 30) / items.length;
    items.forEach(([sort, text], i) => {
      const [x, y] = [gauge.x + 15 + w * (i + 0.5), gauge.y + gauge.h / 2];
      if (i === now) inkShape(g, wonkyBox(x - w / 2 + 6, y - 50, w - 12, 100, 20, 2), { fill: 0xfff3b0, line: 5 });
      drawCell(g, sort, x - (now < 0 ? 0 : 50), y, sort === 'plate' ? 1.5 : 1.1, 0, text === 'ok');
      if (text === 'ok') tick(g, x + 32, y + 26, 0.95);
      this.tally(g, now < 0 ? '' : text, x + 40, y);
    });
  }
  /** Numbers as strokes: they change too often for words. */
  private tally(g: Graphics, text: string, x: number, y: number): void {
    const n = Number(text);
    if (!text || !n) return;
    for (let i = 0; i < n; i++) {
      const [q, r] = [Math.floor(i / 5), i % 5];
      const left = x + q * 74 - 10;
      if (r < 4) inkStroke(g, [[left + r * 13, y - 24], [left + r * 13 + 2, y], [left + r * 13, y + 24]], 8, INK, 0.8);
      else inkStroke(g, [[left - 8, y + 18], [left + 20, y], [left + 48, y - 18]], 8, 0xff3d8b, 0.8);
    }
  }

  private hintOf(s: ReadonlyLabState): string {
    const { game } = s;
    switch (game.kind) {
      case 'count': return game.sort === 'white' ? 'Tipp alle weißen Blutkörperchen an!' : 'Und jetzt alle gelben Blutplättchen!';
      case 'safari': return 'Such die besonderen Formen und halt die Kamera drauf!';
      case 'stain': return game.stage === 'swirl' ? 'Schwenk die Schale im Kreis!' : game.pouring && Math.abs(hueOf(game) - game.target) < HUE_EXACT[s.level] && game.blue + game.pink > 0.45 ? 'Stimmt! Loslassen!' : 'Halt eine Flasche gedrückt! Misch die Farbe vom Rand.';
      case 'clump': return game.fields.some((f) => f.result === 'open') ? 'Was steckt unterm Tuch? Tipp die Zellen an!' : 'Welche Blutgruppe ist das?';
      case 'filter': return game.stage === 'choose' ? 'Welcher Filter lässt den Müll durch und hält die Zellen fest?' : blocking(game) >= 0 ? 'Verstopft! Tipp den Klumpen weg.' : 'Dreh das Pumpenrad im Kreis!';
      case 'swim': return `Angel alle ${SWIM_NAMES[game.wanted]!}, alle Reglosen und alle mit zu vielen Augen oder zwei Antrieben!`;
      case 'net': return 'Flick das Loch im Schlauch: Tipp auf drei oder mehr gleiche!';
    }
  }

  update(s: ReadonlyLabState, dt: number, next: LabHint | null): void {
    const done = s.phase === 'done';
    this.levelNow = s.level;
    this.begin(dt, done);
    this.game.visible = !done;
    if (!done && s.phase !== 'ready') {
      const g = this.things.clear();
      const { game } = s;
      switch (game.kind) {
        case 'count': this.drawCount(g, game); break;
        case 'safari': this.drawSafari(g, s, game); break;
        case 'stain': this.drawStain(g, game, dt); break;
        case 'clump': this.drawClump(g, game, dt); break;
        case 'net': this.drawNet(g, s, game, dt); break;
        case 'filter': this.drawFilter(g, game); break;
        case 'swim': this.drawSwim(g, s, game); break;
      }
      if (next && this.time < this.helpUntil) {
        const star = flat(starPoly(next.x, next.y, 14, 78 + Math.sin(this.time * 9) * 7, 64 + Math.sin(this.time * 9) * 7, this.time));
        this.front.poly(star).stroke({ color: INK, width: 15 }).poly(star).stroke({ color: 0xffd21f, width: 8 });
      }
    }
    this.finishFrame(s.points, this.hintOf(s));
  }
}
/** Hides what a cell wears on its head. */
function cloth(g: Graphics, x: number, y: number): void {
  inkShape(g, smooth([[x - 34, y - 8], [x - 26, y - 44], [x, y - 58], [x + 26, y - 44], [x + 34, y - 8], [x + 16, y - 16], [x, y - 7], [x - 16, y - 16]], true, 4), { fill: 0xb58cff, line: 5, shade: true, lit: 0.9 });
  inkStroke(g, [[x - 8, y - 42], [x + 2, y - 48], [x + 8, y - 39], [x, y - 31]], 5, 0xffffff, 0.5);
  g.circle(x, y - 23, 3.2).fill(0xffffff);
}
/** A little pest that has to go. */
function waste(g: Graphics, i: number, x: number, y: number, k: number, time: number): void {
  inkShape(g, placed(ring(12, (n) => (n % 2 ? 25 : 16)), x, y, k, time * 0.6 + i), { fill: WASTE[i % 3]!, line: 4.5 * k, shade: true, lit: 0.86 });
  eyes(g, x, y - 2 * k, 0.72 * k);
}
type Fish = { x: number; y: number; a: number; color: number; still: boolean; eyes: number; tails: number; prop: boolean };
/** A colourful fantasy swimmer: a drop with eyes in front and its drive behind. */
export function drawSwimmer(g: Graphics, it: Readonly<Fish>, k: number, time: number): void {
  // On a cup a colourless one means any colour.
  const fill = it.color < 0 ? 0xd3d8e8 : SWIM_TINTS[it.color % SWIM_TINTS.length]!;
  const d = (points: readonly Pt[]): Pt[] => placed(points, it.x, it.y, k, it.a);
  for (let n = 0; n < it.tails; n++) {
    const off = it.tails > 1 ? (n - (it.tails - 1) / 2) * 24 : 0;
    const wag = it.still ? 0 : Math.sin(time * 9 + n * 2) * 13;
    const tail: Pt[] = [[-22, off * 0.5], [-40, off + wag * 0.4], [-58, off * 1.3 - wag], [-78, off * 1.5 + wag * (it.still ? 0 : 1)]];
    inkStroke(g, d(tail), 15 * k, INK, 0.5);
    inkStroke(g, d(tail), 7 * k, fill, 0.5);
  }
  if (it.prop) {
    // Three bright blades on a short shaft, close to the body
    const turn = it.still ? 0 : time * 6;
    inkStroke(g, d([[-10, -18], [-14, -28], [-16, -36]]), 11 * k, INK, 1);
    [0xff3d4e, 0xffd21f, 0xffffff].forEach((tint, n) => { const a = turn + (n / 3) * Math.PI * 2; inkShape(g, d(ellipse(0, 0, 15, 8, 14).map(([p, q]): Pt => [-16 + (p + 14) * Math.cos(a) - q * Math.sin(a), -38 + (p + 14) * Math.sin(a) + q * Math.cos(a)])), { fill: tint, line: 4 * k }); });
  }
  inkShape(g, d(smooth([[36, 0], [26, 20], [0, 26], [-22, 15], [-30, 0], [-22, -15], [0, -26], [26, -20]], true, 5)), { fill, line: 5.5 * k, shade: true, lit: 0.88 });
  const spots: Pt[] = it.eyes === 2 ? [[14, -9], [14, 9]] : it.eyes === 3 ? [[17, -22], [32, 0], [17, 22]] : [[32, -10], [32, 10], [12, -25], [12, 25], [10, 0]];
  // Too many of them stick out all round, so that they can be counted on a phone.
  const big = it.eyes > 2 ? 1.35 : 1;
  for (const [a, b] of spots) {
    const [[x, y]] = d([[a, b]]) as [Pt];
    if (it.still) { for (const s of [-1, 1]) inkStroke(g, [[x - 5 * k, y - 5 * k * s], [x, y], [x + 5 * k, y + 5 * k * s]], 4 * k, INK, 1); continue; }
    g.circle(x, y, 7.5 * k * big).fill(0xffffff).stroke({ color: INK, width: 3 * k }).circle(x + Math.cos(it.a) * 2 * k, y + Math.sin(it.a) * 2 * k, 3.2 * k * big).fill(INK);
  }
}
function tick(g: Graphics, x: number, y: number, k: number): void {
  const line: Pt[] = [[x - 18 * k, y], [x - 4 * k, y + 15 * k], [x + 22 * k, y - 18 * k]];
  inkStroke(g, line, 20 * k, INK, 0.7);
  inkStroke(g, line, 11 * k, 0x3fdc5a, 0.7);
}
