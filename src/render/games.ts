import { Container, Graphics } from 'pixi.js';
import { LOUPE_RADIUS } from '../core/fine';
import type { ReadonlyGameState } from '../core/game';
import type { Look } from '../core/look';
import { type Bands, type Build, type GameNote, HOOKS, type Joint, type MiniGame, SHOWN_SECONDS, SLOTS, bandHome, gameHint, isOffered, pieceHome } from '../core/minigame';
import { type Enamel, drawEnamel, enamelOf } from './enamel';
import { buildMove, drawMove } from './game-moves';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';

type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
type P = { readonly x: number; readonly y: number };

export const BAND_COLORS = [0xff3d8b, 0x3a7bff, 0x5cc046, 0xff8a1f] as const;
/** Out of the game; seen from the middle of the loupe. */
export const CLOSE_BUTTON = { x: -258, y: -246, r: 44 } as const;
const GUM = 0xff7fa0;

/** The smallest ring round some points. */
function hull(points: readonly Pt[]): Pt[] {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: readonly Pt[]): Pt[] => {
    const out: Pt[] = [];
    for (const c of list) {
      while (out.length > 1) {
        const [a, b] = [out.at(-2)!, out.at(-1)!];
        if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(c);
    }
    out.pop();
    return out;
  };
  return [...half(p), ...half([...p].reverse())];
}
/** A rubber band stretched round these places. */
const stretched = (places: readonly P[], r: number): Pt[] => hull(places.flatMap(({ x, y }) => Array.from({ length: 14 }, (_, i): Pt => [x + Math.cos(i * 0.449) * r, y + Math.sin(i * 0.449) * r])));

const JOINTS: Record<Joint, readonly Pt[]> = {
  round: [[0, -24], [12, -23], [22, -13], [25, 0], [22, 13], [12, 23], [0, 24]],
  square: [[0, -20], [21, -20], [21, 20], [0, 20]],
  spike: [[0, -26], [27, 0], [0, 26]],
};
const [W, H] = [66, 84];
/** Outline of a part of the bridge: humps on top, a hollow below, a notch on the left, a nose on the right. */
function pieceShape(left: Joint | null, right: Joint | null): Pt[] {
  const top = smooth([[-W, -52], [-46, -H], [-18, -68], [0, -80], [18, -68], [46, -H], [W, -52]], false, 5);
  return [
    ...top,
    ...(right ? JOINTS[right].map(([x, y]): Pt => [W + x, y]) : []),
    [W, 62], [48, H], [30, 70], [0, 54], [-30, 70], [-48, H], [-W, 62],
    ...(left ? [...JOINTS[left]].reverse().map(([x, y]): Pt => [-W + x, y]) : []),
  ];
}

/** The little games in the glass, with a face beside it that tells how it feels. */
export class GameView {
  /** Behind the rim of the loupe. */
  readonly view = new Container();
  /** On top of everything: beads, face and the way out. */
  readonly front = new Container();
  private readonly back = new Graphics();
  private readonly teeth = new Container();
  private readonly moving = new Graphics();
  private readonly beads = new Graphics();
  private readonly face = new Graphics();
  private readonly close = new Graphics();
  private key = '';
  /** Eased angle of every part and where things are drawn, so that nothing jumps. */
  private turns: number[] = [];
  private at: Pt | null = null;
  private straight = 0;
  private react: { note: Exclude<GameNote, 'done'> | null; at: number; upside: boolean } = { note: null, at: -9, upside: false };
  private time = 0;
  /** Bands that have flown away: colour and moment. */
  private flying: { color: number; at: number; from: Pt } | null = null;

  constructor() {
    this.view.addChild(this.back, this.teeth, this.moving);
    this.front.addChild(this.beads, this.face, this.close);
    const { r } = CLOSE_BUTTON;
    inkShape(this.close, ellipse(0, 0, r, r, 30), { fill: 0xffffff, line: 8 });
    for (const s of [-1, 1]) inkStroke(this.close, [[-15 * s, -15], [15 * s, 15]], 13, 0xff3d8b, 0.7);
    this.close.position.set(CLOSE_BUTTON.x, CLOSE_BUTTON.y);
  }

  handle(note: Exclude<GameNote, 'done'>, game: DeepReadonly<MiniGame>): void {
    const upside = game.kind === 'build' && this.lastRot === 2;
    this.react = { note, at: this.time, upside };
    if (note === 'twang' && game.kind === 'bands' && this.at) this.flying = { color: BAND_COLORS[game.goals[game.held ?? 0]!.color]!, at: this.time, from: this.at };
  }
  private lastRot = 0;

  update(state: ReadonlyGameState, game: DeepReadonly<MiniGame>, dt: number): void {
    this.time = state.time;
    const { time } = this;
    const look = state.patient.look as Look;
    const enamel = enamelOf(look);
    const key = `${state.patientNumber}|${state.closeup}|${game.kind}|${'thing' in game ? game.thing : ''}`;
    if (key !== this.key) {
      this.key = key;
      this.turns = game.kind === 'build' ? game.pieces.map((p) => p.rot) : [];
      this.straight = game.progress;
      this.at = null;
      this.flying = null;
      this.react.note = null;
      this.back.clear().circle(0, 0, LOUPE_RADIUS).fill(0xb01a4c);
      if (game.kind === 'bands') this.buildRow(game, enamel);
      else if (game.kind === 'build') this.buildGap(enamel);
      else buildMove(this.back, this.teeth, game, enamel);
    }
    const carry = game.carry;
    if (!carry) this.at = null;
    else {
      const k = this.at ? 1 - Math.exp(-dt * 26) : 1;
      this.at = this.at ? [this.at[0] + (carry.x - this.at[0]) * k, this.at[1] + (carry.y - this.at[1]) * k] : [carry.x, carry.y];
    }
    const g = this.moving.clear();
    if (game.kind === 'bands') this.drawBands(g, game, dt);
    else if (game.kind === 'build') this.drawBuild(g, game, dt);
    else drawMove(g, this.teeth, game, this.at, time);
    // Which crown fits is the whole riddle, so only the question mark tells.
    if (state.time < state.hint.until || (game.level === 'simple' && !(game.kind === 'shade' && game.placed === null))) this.drawHint(g, game);
    this.drawBeads(game);
    this.drawFace(look, game);
    this.close.scale.set(1 + Math.sin(time * 2) * 0.02);
  }

  // --- rubber bands -----------------------------------------------------------------------------------------------

  private buildRow(game: DeepReadonly<Bands>, enamel: Enamel): void {
    for (const c of this.teeth.removeChildren()) c.destroy({ children: true });
    const b = this.back;
    b.poly(flat(smooth([[-340, -340], [340, -340], [340, -196], [216, -214], [144, -192], [72, -214], [0, -192], [-72, -214], [-144, -192], [-216, -214], [-340, -196]], true, 5))).fill(GUM);
    b.poly(flat(smooth([[-340, 170], [-216, 178], [-144, 160], [-72, 178], [0, 160], [72, 178], [144, 160], [216, 178], [340, 170], [340, 340], [-340, 340]], true, 5))).fill(GUM);
    HOOKS.forEach(({ x, y }, i) => {
      const box = new Container();
      const g = new Graphics();
      const upper = i < 4;
      const [w, h] = upper ? [68, 98] : [64, 84];
      inkShape(g, smooth([[-w, -h], [0, -h * 1.05], [w, -h], [w * 1.02, 0], [w * 0.92, h * 0.85], [w * 0.4, h], [-w * 0.4, h], [-w * 0.92, h * 0.85], [-w * 1.02, 0]].map(([a, c]): Pt => [a!, c! * (upper ? 1 : -1)]), true, 5), { fill: 0xfffdf2, line: 8, shade: 0xc9d3f7, lit: 0.9, anchor: [0.3, 0.3] });
      const gloss = new Graphics();
      drawEnamel(gloss, w, h, upper ? 1 : -1, enamel, false, i);
      const bracket = new Graphics();
      inkShape(bracket, wonkyBox(-25, -23, 50, 46, 9, 1.5), { fill: 0xdfe6ff, line: 6, shade: 0x9aa6d8, lit: 0.8 });
      inkShape(bracket, ellipse(0, 0, 12, 12), { fill: 0xffc21a, line: 4 });
      box.addChild(g, gloss, bracket);
      box.position.set(x, y);
      if (i === game.crooked) box.label = 'crooked';
      this.teeth.addChild(box);
    });
  }

  private drawBands(g: Graphics, game: DeepReadonly<Bands>, dt: number): void {
    const { time } = this;
    const share = game.goals.filter((b) => b.done).length / game.goals.length;
    this.straight += (share - this.straight) * (1 - Math.exp(-dt * 5));
    const box = this.teeth.getChildByLabel('crooked');
    const side = game.crooked === 1 ? 1 : -1;
    if (box) box.rotation = side * (0.42 * (1 - this.straight)) + Math.sin(time * 30) * 0.03 * Math.max(0, 1 - (time - this.react.at) * 3) + (game.ending > 0 ? Math.sin(game.ending * 14) * 0.08 : 0);
    // The wire runs from bracket to bracket.
    for (const row of [0, 4]) {
      const line = HOOKS.slice(row, row + 4).map(({ x, y }): Pt => [x, y]);
      const wire: Pt[] = [[-330, line[0]![1]], ...line, [330, line[3]![1]]];
      inkStroke(g, wire, 10, INK, 1);
      inkStroke(g, wire, 4.5, 0xe9eeff, 1);
    }
    const fade = game.level === 'tricky' ? Math.min(1, Math.max(0, (SHOWN_SECONDS - game.clock) * 1.5)) : 1;
    game.goals.forEach((goal, i) => {
      const color = BAND_COLORS[goal.color]!;
      const places = goal.set.map((h) => HOOKS[h]!);
      if (!goal.done && isOffered(game, i) && fade > 0) {
        // The wanted shape as a dashed ring.
        const ring = stretched(places, 27 + i * 3);
        for (let k = 0; k < ring.length; k++) {
          const [a, c] = [ring[k]!, ring[(k + 1) % ring.length]!];
          const long = Math.hypot(c[0] - a[0], c[1] - a[1]);
          const n = Math.max(1, Math.round(long / 26));
          for (let d = 0; d < n; d++) if (long > 20 ? d % 2 === 0 : k % 2 === 0) g.moveTo(a[0] + ((c[0] - a[0]) * d) / n, a[1] + ((c[1] - a[1]) * d) / n).lineTo(a[0] + ((c[0] - a[0]) * (d + 1)) / n, a[1] + ((c[1] - a[1]) * (d + 1)) / n).stroke({ color, width: 8, alpha: 0.85 * fade, cap: 'round' });
        }
      }
      // Dots in its colour stay at the hooks, one beside the other.
      if (!goal.done && isOffered(game, i)) for (const h of goal.set) {
        const n = game.goals.slice(0, i).filter((o, k) => !o.done && isOffered(game, k) && o.set.includes(h)).length;
        const { x, y } = HOOKS[h]!;
        g.circle(x - 26 + n * 26, y - 42, 11).fill(color).stroke({ color: INK, width: 4 });
      }
    });
    const band = (places: readonly P[], color: number, r = 21): void => {
      const ring = stretched(places, r);
      // A little further than once round, so that no seam is left.
      const loop = flat([...ring, ring[0]!, ring[1]!, ring[2]!]);
      for (const [width, tint] of [[19, INK], [10, color]] as const) g.poly(loop, false).stroke({ color: tint, width, join: 'round', cap: 'round' });
      g.poly(loop, false).stroke({ color: 0xffffff, width: 2.5, alpha: 0.6, join: 'round' });
    };
    game.goals.forEach((goal, i) => {
      const held = game.held === i && this.at !== null;
      const places: P[] = goal.hung.map((h) => HOOKS[h]!);
      if (held) places.push({ x: this.at![0], y: this.at![1] });
      if (places.length) band(places, BAND_COLORS[goal.color]!, goal.done ? 21 + Math.max(0, 1 - (time - this.react.at) * 4) * 7 : 19);
      if (goal.hung.length || held || !isOffered(game, i)) return;
      const { x, y } = bandHome(game, i);
      inkShape(g, ellipse(x, y + 8, 48, 28), { fill: 0xe6ecff, line: 6, shade: true, lit: 0.85 });
      band([{ x: x - 8, y: y - 2 + Math.sin(time * 4 + i) * 2 }, { x: x + 8, y: y - 2 + Math.sin(time * 4 + i) * 2 }], BAND_COLORS[goal.color]!, 17);
    });
    if (this.flying) {
      const t = (time - this.flying.at) / 0.5;
      if (t > 1) this.flying = null;
      else { const [x, y] = this.flying.from; band([{ x: x + (FACE.x - x) * t, y: y + (FACE.y - y) * t - Math.sin(t * Math.PI) * 130 }], this.flying.color, 15); }
    }
  }

  // --- bridge -----------------------------------------------------------------------------------------------------

  private buildGap(enamel: Enamel): void {
    for (const c of this.teeth.removeChildren()) c.destroy({ children: true });
    const b = this.back;
    b.poly(flat(smooth([[-340, 66], [-214, 72], [-140, 84], [-70, 60], [0, 52], [70, 60], [140, 84], [214, 72], [340, 66], [340, 340], [-340, 340]], true, 5))).fill(GUM);
    for (const s of [-1, 1]) {
      const g = new Graphics();
      // Two teeth, ground down so that the bridge fits on top of them.
      inkShape(g, smooth([[-46, 74], [-42, 8], [-26, -14], [0, -8], [26, -14], [42, 8], [46, 74]], true, 5), { fill: 0xffefc4, line: 8, shade: 0xd9b36a, lit: 0.88 });
      const gloss = new Graphics();
      drawEnamel(gloss, 40, 40, -1, enamel, false, s + 1);
      gloss.position.y = 26;
      g.position.set(s * 140, 14);
      gloss.position.x = s * 140;
      this.teeth.addChild(g, gloss);
      inkShape(b, smooth([[s * 232, -150], [s * 330, -160], [s * 340, 90], [s * 226, 84]], true, 5), { fill: 0xf1ead6, line: 8, shade: 0xb9bfe6, lit: 0.9 });
    }
    inkShape(b, wonkyBox(-262, 146, 524, 118, 34, 3), { fill: 0xe6ecff, line: 8, shade: 0xb9c5f5, lit: 0.93 });
  }

  private drawBuild(g: Graphics, game: DeepReadonly<Build>, dt: number): void {
    const { time } = this;
    const sink = game.ending > 0 ? Math.min(1, game.ending / 0.45) ** 2 : 0;
    const joints = (id: number): [Joint | null, Joint | null] => (id === 0 ? [null, game.joints[0]] : id === 1 ? [game.joints[0], game.joints[1]] : id === 2 ? [game.joints[1], null] : [game.joints[2], game.joints[2]]);
    const place = (id: number, x: number, y: number, k: number, turn: number): ((points: readonly Pt[]) => Pt[]) => {
      const [c, s] = [Math.cos(turn) * k, Math.sin(turn) * k];
      return (points) => points.map(([a, b]): Pt => [x + a * c - b * s, y + a * s + b * c]);
    };
    SLOTS.forEach(({ x, y }, id) => {
      if (game.pieces.some((p) => p.id === id && p.placed)) return;
      const shape = game.level === 'tricky' ? pieceShape(null, null) : pieceShape(...joints(id));
      const at = place(id, x, y, 1, 0);
      g.poly(flat(at(shape))).fill({ color: 0x5c0a2c, alpha: 0.75 }).stroke({ color: 0xffffff, width: 6, alpha: 0.75 });
    });
    const draw = (piece: DeepReadonly<Build>['pieces'][number], i: number, x: number, y: number, k: number): void => {
      // Turns the short way, always forwards.
      const now = this.turns[i]!;
      const gap = ((((piece.rot - now) % 4) + 6) % 4) - 2;
      this.turns[i] = now + (gap < -1.9 ? 2 : gap) * (1 - Math.exp(-dt * 18));
      const at = place(piece.id, x, y, k, (this.turns[i]! * Math.PI) / 2);
      const gold = piece.id === 0 || piece.id === 2;
      inkShape(g, at(pieceShape(...joints(piece.id))), { fill: gold ? 0xffc21a : 0xfffdf2, line: 8 * Math.sqrt(k), shade: gold ? 0xd9861a : 0xc9d3f7, lit: 0.88 });
      inkStroke(g, at([[-40, -46], [-44, -6], [-40, 30]]), 9 * k, 0xffffff, 0.3);
      // A face shows which way is up.
      for (const s of [-1, 1]) { const [ex, ey] = at([[s * 17, -14]])[0]!; g.circle(ex, ey, 7 * k).fill(INK); }
      inkStroke(g, at(piece.id === 3 ? [[-14, 18], [0, 12], [14, 18]] : [[-16, 10], [0, 20], [16, 10]]), 6 * k, INK, 0.4);
    };
    game.pieces.forEach((piece, i) => {
      if (piece.placed) { const { x, y } = SLOTS[piece.id]!; return draw(piece, i, x, y + sink * 34 + (game.ending > 0.5 ? Math.sin(game.ending * 20) * 3 : 0), 1); }
      if (game.held === i && this.at) return;
      const { x, y } = pieceHome(game, piece.home);
      const shake = this.react.note === 'bounced' ? Math.sin(time * 40) * 5 * Math.max(0, 1 - (time - this.react.at) * 2.5) : 0;
      draw(piece, i, x + shake, y, 0.62);
    });
    if (game.held !== null && this.at) {
      this.lastRot = game.pieces[game.held]!.rot;
      draw(game.pieces[game.held]!, game.held, this.at[0], this.at[1], 0.96);
    }
    if (sink === 1) for (const s of [-1, 0, 1]) g.poly(flat(starPoly(s * 140, 40 + Math.sin(time * 9 + s) * 8, 4, 26, 8, time))).fill(0xffffff).stroke({ color: INK, width: 4 });
  }

  // --- around it --------------------------------------------------------------------------------------------------

  private drawHint(g: Graphics, game: DeepReadonly<MiniGame>): void {
    const hint = gameHint(game);
    if (!hint) return;
    const { time } = this;
    const pulse = 0.5 + 0.5 * Math.sin(time * 7);
    const ring = ({ x, y }: P, r: number): void => { for (const [width, color] of [[15, INK], [7, pulse > 0.5 ? 0xffffff : 0xffd21f]] as const) g.circle(x, y, r + pulse * 7).stroke({ color, width }); };
    if (hint.lift) {
      // Up with the finger.
      const [x, y] = [hint.at.x + 104, hint.at.y + 74];
      for (const [width, color] of [[24, INK], [13, 0x3fdc5a]] as const) for (const line of [[[x, y - 60 - pulse * 14], [x, y - 124 - pulse * 14]], [[x - 26, y - 100 - pulse * 14], [x, y - 128 - pulse * 14], [x + 26, y - 100 - pulse * 14]]] as const) g.poly(line.flat(), false).stroke({ color, width, cap: 'round', join: 'round' });
      return;
    }
    if (!game.carry && !(hint.flow && game.down)) ring(hint.at, 50);
    if (!hint.to && hint.flow) return;
    if (!hint.to) {
      // Round and round: tap to turn.
      const { x, y } = hint.at;
      g.moveTo(x + Math.cos(time * 3) * 66, y + Math.sin(time * 3) * 66).arc(x, y, 66, time * 3, time * 3 + 2.2).stroke({ color: 0xff3d8b, width: 9, cap: 'round' });
      return;
    }
    ring(hint.to, 38);
    const from = game.carry ?? hint.at;
    for (let i = 0; i < 4; i++) {
      const t = (time * 0.8 + i / 4) % 1;
      g.circle(from.x + (hint.to.x - from.x) * t, from.y + (hint.to.y - from.y) * t, 9).fill({ color: 0xffd21f, alpha: Math.sin(t * Math.PI) }).stroke({ color: INK, width: 3, alpha: Math.sin(t * Math.PI) });
    }
  }

  /** One bead on the rim for every band or part. */
  private drawBeads(game: DeepReadonly<MiniGame>): void {
    const g = this.beads.clear();
    const n = game.kind === 'bands' ? game.goals.length : game.kind === 'build' || game.kind === 'spread' ? 3 : 5;
    const done = Math.floor(game.progress * n + 1e-6);
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.19;
      inkShape(g, ellipse(Math.cos(a) * (LOUPE_RADIUS + 12), Math.sin(a) * (LOUPE_RADIUS + 12), 23, 23), { fill: i < done ? 0x3fdc5a : 0xffffff, line: 6, shade: true, lit: 0.8 });
    }
  }

  /** What the patient makes of it, since the glass hides the real face. */
  private drawFace(look: Look, game: DeepReadonly<MiniGame>): void {
    const g = this.face.clear();
    const { time, react } = this;
    const age = time - react.at;
    const is = (note: string, seconds = 1.3): boolean => react.note === note && age < seconds;
    const [wrong, glad] = [is('twang', 2.4) || is('bounced', 1.6), is('snapped') || is('clicked') || game.ending > 0];
    const jump = glad ? -Math.abs(Math.sin(age * 11)) * 12 : 0;
    const at = (points: readonly Pt[]): Pt[] => points.map(([x, y]): Pt => [FACE.x + x, FACE.y + y + jump]);
    inkShape(g, at(ellipse(0, 0, 72, 72, 34)), { fill: 0xffffff, line: 8 });
    inkShape(g, at(smooth([[-46, -34], [0, -50], [46, -34], [50, 10], [30, 48], [0, 56], [-30, 48], [-50, 10]], true, 5)), { fill: look.skin, line: 6, shade: true, lit: 0.9 });
    inkShape(g, at(smooth([[-52, -8], [-54, -44], [-20, -62], [24, -62], [54, -42], [52, -8], [36, -30], [0, -38], [-36, -30]], true, 5)), { fill: look.hairColor, line: 5, shade: true, lit: 0.85 });
    // Eyes follow whatever hangs at the finger, and squint at a band on the nose.
    const [px, py] = this.at ?? [0, -40];
    const squint = game.kind === 'bands' && is('twang', 2.4) && age > 0.45;
    for (const s of [-1, 1]) {
      const [x, y] = at([[s * 19, -10]])[0]!;
      g.circle(x, y, 13).fill(0xffffff).stroke({ color: INK, width: 4 });
      if (glad) inkStroke(g, at([[s * 19 - 8, -7], [s * 19, -14], [s * 19 + 8, -7]]), 5, INK, 0.5);
      else { const a = Math.atan2(py - y, px - x); g.circle(squint ? x - s * 6 : x + Math.cos(a) * 5, squint ? y + 5 : y + Math.sin(a) * 5, 5.5).fill(look.eyeColor).stroke({ color: INK, width: 2 }); }
    }
    inkShape(g, at(ellipse(0, 9, 9, 7)), { fill: mix(look.skin, 0xe0455f, 0.3), line: 4 });
    if (glad) inkShape(g, at(smooth([[-24, 22], [0, 27], [24, 22], [14, 42], [-14, 42]], true, 4)), { fill: 0x8f1240, line: 4 });
    else if (is('bounced', 1.6)) {
      inkShape(g, at(ellipse(0, 32, 17, 12)), { fill: 0x3a0626, line: 4 });
      // Upside down it makes a fine vampire.
      if (react.upside) for (const s of [-1, 1]) inkShape(g, at([[s * 5, 22], [s * 13, 23], [s * 9, 43]]), { fill: 0xffffff, line: 3 });
    } else if (wrong) inkShape(g, at(ellipse(0, 32, 9, 9)), { fill: 0x3a0626, line: 4 });
    else inkStroke(g, at([[-15, 29], [0, 34], [15, 29]]), 6, INK, 0.5);
    if (squint && this.react.note === 'twang') for (const [width, color] of [[11, INK], [6, BAND_COLORS[0]]] as const) g.ellipse(FACE.x, FACE.y + 9 + jump, 17, 12).stroke({ color, width });
  }
}
const FACE = { x: -268, y: 238 } as const;
