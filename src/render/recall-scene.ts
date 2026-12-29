import { Container, Graphics } from 'pixi.js';
import { type Memory, PAIRS, type ReadonlyRecallState, type RecallEvent, SCREWS } from '../core/recall';
import type { Head } from '../core/salon-head';
import { FinaleFrame } from './finale-frame';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from "./ink";
import { MEMORY_TEXT, drawMemory } from './recall-art';

export const RECALL_VERDICTS = ['Deckel zu!', 'Alles wieder da! Ein Stern.', 'Kluges Köpfchen! Zwei Sterne.', 'Ein Gedächtnis wie ein Elefant! Drei Sterne.'] as const;
const BRAIN = 0xff9fc0;

/** A head from above: first the lid with its screws, then the brain with everything that is remembered in it. */
export class RecallScene extends FinaleFrame {
  private readonly bowl = new Graphics();
  private readonly brain = new Graphics();
  private readonly cards = new Graphics();
  private readonly lid = new Graphics();
  private readonly tool = new Graphics();
  private readonly game = new Container();
  private drawn: Head | null = null;
  /** How open every fold is drawn, eased. */
  private wideness: number[] = [];
  private poked: { x: number; y: number; at: number } = { x: 0, y: 0, at: -9 };
  private lidGone = 0;
  private glad = -9;
  private round = 0;

  constructor(width: number, compact: boolean) {
    super(width, compact, RECALL_VERDICTS);
    this.game.addChild(this.bowl, this.brain, this.cards, this.lid, this.tool);
    this.stage.addChild(this.game);
  }

  override seat(head: Head): void {
    super.seat(head);
    this.drawn = null;
    this.wideness = [];
    this.lidGone = 0;
    this.round++;
  }

  handle(event: RecallEvent, state: ReadonlyRecallState): void {
    switch (event.type) {
      case 'unscrewed': { const p = SCREWS[event.index]!; this.fx.burst('dust', 10, p.x, p.y, { speed: 420, life: 0.7 }); return; }
      case 'opened': this.fx.burst('puff', 16, 0, 420, { speed: 380, gravity: -90, life: 1 }); return this.say('Das Gehirn selbst spürt nichts. Aber ran dürfen in echt nur Chirurgen!', 5);
      case 'pressed': { const f = state.folds[event.index]!; this.poked = { x: f.x, y: f.y, at: this.time }; return; }
      case 'pair':
        this.glad = this.time;
        for (const f of state.folds) if (f.memory === event.memory) this.fx.burst('star', 9, f.x, f.y, { speed: 420, life: 0.8 });
        return this.say(MEMORY_TEXT[event.memory], 4.2);
      case 'different': return this.say('Zwei verschiedene! Merk dir, wo was war.', 2);
      case 'finished': return this.finish(event.stars);
    }
  }

  protected trophy(g: Graphics, x: number, y: number, k: number): void {
    inkShape(g, brainShape(x, y, 0.17 * k), { fill: BRAIN, line: 6 * k, shade: true, lit: 0.9 });
    for (const s of [-1, 1]) g.circle(x + s * 18 * k, y - 4 * k, 5 * k).fill(INK);
    inkStroke(g, [[x - 14 * k, y + 12 * k], [x, y + 20 * k], [x + 14 * k, y + 12 * k]], 5 * k, INK, 0.3);
  }
  protected override icon(g: Graphics, x: number, y: number, k: number): void { this.trophy(g, x, y, k * 0.55); }

  /** Hair and the rim of the skull, once for every head. */
  private drawHead(head: Head): void {
    const g = this.bowl.clear();
    const { hairColor, skin } = head.look;
    for (const s of [-1, 1]) inkShape(g, ellipse(s * 600, 560, 66, 96, 26), { fill: skin, line: 9, shade: true, lit: 0.9 });
    const hair = Array.from({ length: 44 }, (_, i): Pt => { const a = (i / 44) * Math.PI * 2; const r = 1 + (i % 2 ? 0.055 : 0) + Math.sin(i * 2.3) * 0.016; return [Math.cos(a) * 604 * r, 512 + Math.sin(a) * 362 * r]; });
    inkShape(g, smooth(hair, true, 3), { fill: hairColor, line: 11, shade: true, lit: 0.94 });
    inkShape(g, ellipse(0, 512, 548, 322, 60), { fill: 0xfff6e0, line: 9, shade: 0xe3d3b0, lit: 0.95 });
    inkShape(g, ellipse(0, 516, 512, 292, 60), { fill: 0x7d1f4a, line: 8 });
  }

  private drawBrain(s: ReadonlyRecallState): void {
    const g = this.brain.clear();
    const breath = 1 + Math.sin(this.time * 2) * 0.006;
    inkShape(g, brainShape(0, 512, breath), { fill: BRAIN, line: 9, shade: true, lit: 0.94 });
    const groove = mix(BRAIN, 0xa8325f, 0.55);
    inkStroke(g, [[0, 262], [-14, 380], [12, 520], [-10, 640], [0, 764]], 15, groove, 0.3);
    s.folds.forEach((f, i) => {
      if (f.found) return;
      // Every fold is a soft cushion with a squiggle, dented by the finger.
      const press = Math.max(0, 1 - (this.time - this.poked.at) * 4) * (Math.hypot(this.poked.x - f.x, this.poked.y - f.y) < 5 ? 1 : 0);
      const [w, h] = [82 * (1 + press * 0.12), 72 * (1 - press * 0.2)];
      inkShape(g, smooth(Array.from({ length: 9 }, (_, n): Pt => { const a = (n / 9) * Math.PI * 2 + i; return [f.x + Math.cos(a) * w * (1 + Math.sin(n * 2.6 + i) * 0.07), f.y + press * 8 + Math.sin(a) * h * (1 + Math.cos(n * 1.9 + i) * 0.07)]; }), true, 6), { fill: mix(BRAIN, 0xffffff, 0.16), line: 7, shade: 0xe87aa6, lit: 0.9 });
      const m = i % 2 ? 1 : -1;
      inkStroke(g, [[f.x - 44, f.y + 8 * m], [f.x - 20, f.y - 22 * m], [f.x + 2, f.y + 16 * m], [f.x + 24, f.y - 20 * m], [f.x + 44, f.y + 6 * m]], 11, groove, 0.2);
    });
  }

  private drawCards(s: ReadonlyRecallState, dt: number): void {
    const g = this.cards.clear();
    s.folds.forEach((f, i) => {
      const goal = f.found || s.open.includes(i) ? 1 : 0;
      const was = this.wideness[i] ?? 0;
      const k = (this.wideness[i] = was + (goal - was) * (1 - Math.exp(-dt * 14)));
      if (k < 0.03) return;
      const wob = f.found ? 1 : 1 + Math.sin(this.time * 9) * 0.02;
      const r = 86 * k * wob;
      inkShape(g, ellipse(f.x, f.y, r, r * 0.97, 34), { fill: f.found ? 0xe2ffd0 : 0xffffff, line: 8, shade: f.found ? 0xa5dc8a : 0xc9d3f7, lit: 0.95 });
      if (k > 0.4) drawMemory(g, f.memory, f.x, f.y, k * 1.08);
      if (f.found && k > 0.9) { inkStroke(g, [[f.x + 40, f.y + 52], [f.x + 54, f.y + 68], [f.x + 82, f.y + 36]], 19, INK, 0.6); inkStroke(g, [[f.x + 41, f.y + 53], [f.x + 54, f.y + 65], [f.x + 80, f.y + 38]], 10, 0x3fdc5a, 0.6); }
    });
  }

  private drawLid(s: ReadonlyRecallState, dt: number, closed: boolean, head: Head): void {
    const g = this.lid.clear();
    if (closed) this.lidGone = 0; else this.lidGone = Math.min(1, this.lidGone + dt * (this.calm ? 9 : 1.5));
    if (this.lidGone >= 1) return;
    // Like the lid of a biscuit tin: up it goes, with a wobble.
    const t = this.lidGone ** 1.6;
    const [y, tilt] = [512 - t * 1150, t * 0.5];
    const d = (points: readonly Pt[]): Pt[] => points.map(([a, b]): Pt => [a * Math.cos(tilt) - b * Math.sin(tilt), y + a * Math.sin(tilt) + b * Math.cos(tilt)]);
    inkShape(g, d(ellipse(0, 0, 540, 314, 60)), { fill: 0xfff6e0, line: 11, shade: 0xe3d3b0, lit: 0.94 });
    g.poly(flat(d(ellipse(-190, -140, 130, 52, 30)))).fill({ color: 0xffffff, alpha: 0.7 });
    // Three hairs that stayed on it, and a sticker of the maker
    for (const x of [-36, 0, 36]) inkStroke(g, d([[x * 0.5, -210], [x, -250], [x * 1.9, -282]]), 11, head.look.hairColor, 0.3);
    inkShape(g, d(wonkyBox(-92, 96, 184, 84, 20, 3)), { fill: 0xffd21f, line: 7, shade: true, lit: 0.92 });
    inkShape(g, d(brainShape(0, 136, 0.1)), { fill: BRAIN, line: 4 });
    s.screws.forEach((out, i) => {
      if (out >= 1) return;
      const p = SCREWS[i]!;
      const [[x, py]] = d([[p.x, p.y - 512]]) as [Pt];
      const turn = out * 18;
      const up = out * 34;
      g.ellipse(x + 6, py + 12, 46, 36).fill({ color: 0x8a6a4a, alpha: 0.35 });
      inkShape(g, ellipse(x, py - up, 44, 40, 28), { fill: 0xdfe6ff, line: 8, shade: 0x9aa6d8, lit: 0.86 });
      for (const a of [turn, turn + Math.PI / 2]) inkStroke(g, [[x - Math.cos(a) * 26, py - up - Math.sin(a) * 23], [x, py - up], [x + Math.cos(a) * 26, py - up + Math.sin(a) * 23]], 13, INK, 0);
      if (out > 0) g.moveTo(x, py - 66).arc(x, py, 66, -Math.PI / 2, -Math.PI / 2 + out * Math.PI * 2).stroke({ color: 0x3fdc5a, width: 13 });
    });
  }

  /** The drill at the lid; later a stick with a rubber tip that only shows while it pokes. */
  private drawTool(s: ReadonlyRecallState): void {
    const g = this.tool.clear();
    const { time } = this;
    if (s.phase === 'lid') {
      if (!s.finger) return;
      const on = SCREWS.some((p, i) => s.screws[i]! < 1 && Math.hypot(p.x - s.finger!.x, p.y - s.finger!.y) < 92);
      const [x, y] = [s.finger.x + (on && !this.calm ? Math.sin(time * 90) * 3 : 0), s.finger.y];
      inkStroke(g, [[x, y], [x + 30, y + 26], [x + 52, y + 46]], 19, INK, 0);
      inkStroke(g, [[x + 3, y + 3], [x + 30, y + 26], [x + 52, y + 46]], 9, 0xdfe6ff, 0);
      const a = 0.76;
      const d = (points: readonly Pt[]): Pt[] => points.map(([p, q]): Pt => [x + 50 + p * Math.cos(a) - q * Math.sin(a), y + 44 + p * Math.sin(a) + q * Math.cos(a)]);
      inkShape(g, d(wonkyBox(0, -32, 118, 64, 18, 2)), { fill: 0xff8a1f, line: 8, shade: true, lit: 0.88 });
      inkShape(g, d(wonkyBox(64, 20, 44, 104, 14, 2)), { fill: 0x4b3b7a, line: 8, shade: true, lit: 0.88 });
      return;
    }
    const age = time - this.poked.at;
    if (age > 0.45) return;
    const back = Math.max(0, age - 0.12) * 210;
    const [x, y] = [this.poked.x + 6 + back, this.poked.y + 6 + back];
    inkStroke(g, [[x, y], [x + 90, y + 90], [x + 190, y + 190]], 30, INK, 0);
    inkStroke(g, [[x, y], [x + 90, y + 90], [x + 190, y + 190]], 17, 0xffd21f, 0);
    inkShape(g, ellipse(x, y, 27, 27, 24), { fill: 0x3a7bff, line: 7, shade: true, lit: 0.84 });
  }

  /** One little socket for every pair instead of a clock. */
  private drawPairs(s: ReadonlyRecallState): void {
    const g = this.gauges;
    const { gauge } = this.layout;
    inkShape(g, wonkyBox(gauge.x, gauge.y, gauge.w, gauge.h, 24, 3), { fill: 0xb9c5f5, line: 7 });
    const n = PAIRS[s.level];
    const found: Memory[] = [];
    for (const f of s.folds) if (f.found && !found.includes(f.memory)) found.push(f.memory);
    const tall = gauge.h > gauge.w;
    const [cols, rows] = tall ? [1, n] : [n, 1];
    const cell = Math.min((gauge.w - 24) / cols, (gauge.h - 24) / rows);
    for (let i = 0; i < n; i++) {
      const [x, y] = [gauge.x + gauge.w / 2 + ((tall ? 0 : i - (n - 1) / 2) * (gauge.w - 24)) / cols, gauge.y + gauge.h / 2 + ((tall ? i - (n - 1) / 2 : 0) * (gauge.h - 24)) / rows];
      inkShape(g, ellipse(x, y, cell * 0.44, cell * 0.44, 24), { fill: i < found.length ? 0xe2ffd0 : 0x8f9bd0, line: 5 });
      if (i < found.length) drawMemory(g, found[i]!, x, y, cell * 0.0062);
    }
  }

  update(s: ReadonlyRecallState, dt: number, next: { x: number; y: number } | null): void {
    const done = s.phase === 'done';
    this.begin(dt, done);
    this.game.visible = !done;
    if (!done && this.head) {
      if (this.drawn !== this.head) { this.drawn = this.head; this.drawHead(this.head); }
      const closed = s.phase === 'lid' || s.phase === 'ready';
      this.brain.visible = this.cards.visible = !closed;
      if (!closed) { this.drawBrain(s); this.drawCards(s, dt); }
      this.drawLid(s, dt, closed, this.head);
      this.drawTool(s);
      this.drawPairs(s);
      if (next && this.time < this.helpUntil) {
        const star = flat(starPoly(next.x, next.y, 14, 118 + Math.sin(this.time * 9) * 9, 98 + Math.sin(this.time * 9) * 9, this.time));
        this.front.poly(star).stroke({ color: INK, width: 15 }).poly(star).stroke({ color: 0xffd21f, width: 8 });
      }
      if (this.time - this.glad < 1.2 && !this.calm) this.game.y = -Math.abs(Math.sin((this.time - this.glad) * 9)) * 9 * (1.2 - this.time + this.glad); else this.game.y = 0;
    }
    this.finishFrame(s.points, s.phase === 'lid' ? 'Halt den Bohrer auf jede Schraube, dann geht der Deckel auf!' : s.open.length === 1 ? 'Wo steckt dieselbe Erinnerung noch einmal?' : 'Drück zwei Windungen mit derselben Erinnerung!');
  }
}
/** Two halves with bumps all round, 960 wide at size 1. */
function brainShape(x: number, y: number, k: number): Pt[] {
  return smooth(Array.from({ length: 34 }, (_, i): Pt => { const a = (i / 34) * Math.PI * 2 - Math.PI / 2; const dent = Math.exp(-((Math.min(i, 34 - i) / 1.3) ** 2)) * 0.1 + Math.exp(-(((i - 17) / 1.3) ** 2)) * 0.08; const r = 1 + (i % 2 ? 0.035 : -0.015) - dent; return [x + Math.cos(a) * 484 * r * k, y + Math.sin(a) * 268 * r * k]; }), true, 4);
}
