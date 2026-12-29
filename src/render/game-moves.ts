import { type Container, Graphics } from 'pixi.js';
import { LOUPE_RADIUS } from '../core/fine';
import { BITES, type Bite, type Blow, dropSize, isSpitting, POOL, POOL_RADIUS, type Swirl, swimmer, CROWN_TAPS, isGelling, ROW, sweepSpot, type Sweep, type Extract, LOOP, type MoveGame, type Noose, PLIERS, type Pull, SCREW, SCREW_RADIUS, SPREADER, STUMP, type Screw, type Shade, type Spread, THREAD, TUG, TUGS, type Thaw, crownHome, iceTip, isMoment, loopSpot, onWay, swingOf, wayLength } from '../core/minigame-moves';
import { type Enamel, drawEnamel } from './enamel';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, mix, smooth, starPoly, wonkyBox } from './ink';

type DeepReadonly<T> = T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
type Turned = (points: readonly Pt[]) => Pt[];
const GUM = 0xff7fa0;
const GREEN = 0x3fdc5a;
const STEEL = { fill: 0xdfe6ff, line: 6, shade: 0x9aa6d8, lit: 0.8 } as const;

/** Everything that can be painted is given in the place of the thing and turned with it. */
const turned = (x: number, y: number, angle: number, k = 1): Turned => { const [c, s] = [Math.cos(angle) * k, Math.sin(angle) * k]; return (points) => points.map(([a, b]): Pt => [x + a * c - b * s, y + a * s + b * c]); };
const toothShape = (w: number, h: number): Pt[] => smooth([[-w * 0.9, -h], [0, -h * 1.05], [w * 0.9, -h], [w, 0], [w * 0.92, h * 0.85], [w * 0.4, h], [-w * 0.4, h], [-w * 0.92, h * 0.85], [-w, 0]], true, 5);

/** The gum along the top, with an arch over every tooth. */
function gumAbove(g: Graphics, low = -168): void {
  g.poly(flat(smooth([[-340, -340], [340, -340], [340, low - 8], [200, low - 24], [100, low + 8], [0, low - 26], [-100, low + 8], [-200, low - 24], [-340, low - 8]], true, 5))).fill(GUM);
  inkStroke(g, smooth([[-340, low - 8], [-200, low - 24], [-100, low + 8], [0, low - 26], [100, low + 8], [200, low - 24], [340, low - 8]], false, 5), 7, INK, 1);
}
/** A tooth that does not move, with its enamel. */
function stands(teeth: Container, x: number, y: number, w: number, h: number, enamel: Enamel | null, index: number, fill = 0xfffdf2, shade = 0xc9d3f7): void {
  const g = new Graphics();
  inkShape(g, toothShape(w, h), { fill, line: 8, shade, lit: 0.9, anchor: [0.3, 0.3] });
  g.position.set(x, y);
  teeth.addChild(g);
  if (!enamel) return;
  const gloss = new Graphics();
  drawEnamel(gloss, w, h, 1, enamel, false, index);
  gloss.position.set(x, y);
  teeth.addChild(gloss);
}
function eyes(g: Graphics, at: Turned, y: number, mood: 'glad' | 'grim' | 'plain', gap = 18): void {
  for (const s of [-1, 1]) {
    if (mood === 'glad') inkStroke(g, at([[s * gap - 8, y + 3], [s * gap, y - 6], [s * gap + 8, y + 3]]), 6, INK, 0.5);
    else { const [x, z] = at([[s * gap, y]])[0]!; g.circle(x, z, 7).fill(INK); }
    if (mood === 'grim') inkStroke(g, at([[s * gap + s * 13, y - 19], [s * gap - s * 8, y - 11]]), 6, INK, 0.5);
  }
  inkStroke(g, at(mood === 'grim' ? [[-14, y + 26], [0, y + 18], [14, y + 26]] : [[-14, y + 18], [0, y + 27], [14, y + 18]]), 6, INK, 0.5);
}
/** Where to take hold: a pink knob with a white rim, the same in every game. */
function knob(g: Graphics, x: number, y: number, r: number, held: boolean, time: number, color = 0xff3d8b): void {
  const k = held ? 0.9 : 1 + Math.sin(time * 4) * 0.05;
  inkShape(g, ellipse(x, y, r * k, r * k, 26), { fill: 0xffffff, line: 7 });
  inkShape(g, ellipse(x, y, r * 0.66 * k, r * 0.66 * k, 22), { fill: color, line: 4, shade: true, lit: 0.8 });
}
function arrow(g: Graphics, x: number, y: number, dx: number, dy: number, time: number, color = 0xffd21f): void {
  const hop = 6 + Math.sin(time * 6) * 6;
  const [a, b] = [x + dx * hop, y + dy * hop];
  const p: Pt[] = [[a - dy * 11, b + dx * 11], [a + dx * 26 - dy * 11, b + dy * 26 + dx * 11], [a + dx * 26 - dy * 24, b + dy * 26 + dx * 24], [a + dx * 54, b + dy * 54], [a + dx * 26 + dy * 24, b + dy * 26 - dx * 24], [a + dx * 26 + dy * 11, b + dy * 26 - dx * 11], [a + dy * 11, b - dx * 11]];
  inkShape(g, p, { fill: color, line: 6 });
}
const sparkle = (g: Graphics, x: number, y: number, r: number, turn: number): void => { g.poly(flat(starPoly(x, y, 4, r, r * 0.3, turn))).fill(0xffffff).stroke({ color: INK, width: 4 }); };
export const crownColor = (shade: number): number => mix(0xffffff, 0xf0b02c, shade * 0.72);

/** The unmoving part of a game, painted once. */
export function buildMove(b: Graphics, teeth: Container, game: DeepReadonly<MoveGame>, enamel: Enamel): void {
  for (const c of teeth.removeChildren()) c.destroy({ children: true });
  b.clear().circle(0, 0, LOUPE_RADIUS).fill(0xb01a4c);
  switch (game.kind) {
    case 'pull':
      gumAbove(b);
      for (const s of [-1, 1]) { stands(teeth, s * 92, -76, 82, 112, enamel, s + 1); stands(teeth, s * 268, -84, 82, 104, enamel, s + 5); }
      return;
    case 'extract':
    case 'noose':
      gumAbove(b);
      b.poly(flat(ellipse(0, -186, 54, 26))).fill(0x7a0f38);
      for (const s of [-1, 1]) stands(teeth, s * 200, -88, 84, 104, enamel, s + 1);
      return;
    case 'shade':
      gumAbove(b);
      for (const s of [-1, 1]) stands(teeth, s * 172, -78, 82, 112, null, 0, crownColor(game.wanted), mix(crownColor(game.wanted), 0x8f7fd0, 0.35));
      stands(teeth, 0, -132, 46, 58, null, 0, 0xffefc4, 0xd9b36a);
      inkShape(b, wonkyBox(-184, 150, 396, 128, 34, 3), { fill: 0xe6ecff, line: 8, shade: 0xb9c5f5, lit: 0.93 });
      return;
    case 'screw':
      gumAbove(b, -112);
      for (const s of [-1, 1]) stands(teeth, s * 246, -44, 82, 92, enamel, s + 1);
      return;
    case 'spread':
      gumAbove(b);
      return;
    case 'polish':
    case 'bleach':
      gumAbove(b, -170);
      b.poly(flat(smooth([[-340, 150], [-200, 158], [-100, 144], [0, 160], [100, 144], [200, 158], [340, 150], [340, 340], [-340, 340]], true, 5))).fill(GUM);
      // A tongue that keeps still for once.
      inkShape(b, smooth([[-120, 30], [-60, -6], [0, 6], [60, -6], [120, 30], [90, 90], [-90, 90]], true, 6), { fill: 0xe8527c, line: 6, shade: true, lit: 0.85 });
      for (let i = 0; i < ROW * 2; i++) {
        const { x, y } = sweepSpot(i);
        const upper = i < ROW;
        const [w, h] = upper ? [44, 74] : [42, 66];
        const g = new Graphics();
        inkShape(g, toothShape(w, h).map(([a, c]): Pt => [a, upper ? c : -c]), { fill: 0xffffff, line: 7, shade: 0xd4dcf9, lit: 0.9, anchor: [0.3, 0.3] });
        g.position.set(x, y);
        // What has to go lies on top and fades.
        const stain = new Graphics();
        stain.poly(flat(toothShape(w - 4, h - 4).map(([a, c]): Pt => [a, upper ? c : -c]))).fill({ color: mix(enamel.neck, 0xf2c94c, 0.6), alpha: 0.25 + enamel.strength * 0.5 });
        for (const [a, c, r] of [[-0.4, -0.3, 9], [0.35, 0.2, 12], [-0.1, 0.55, 7]] as const) stain.ellipse(a * w, c * h * (upper ? 1 : -1), r, r * 0.8).fill({ color: mix(enamel.neck, 0x9a6a1c, 0.5), alpha: 0.4 });
        drawEnamel(stain, w, h, upper ? 1 : -1, enamel, false, i);
        stain.position.set(x, y);
        stain.label = `stain${i}`;
        teeth.addChild(g, stain);
      }
      return;
    case 'bite':
      // Seen from above: a molar with its valleys
      b.poly(flat(smooth([[-300, -300], [300, -300], [300, 300], [-300, 300]], true, 3))).fill(GUM);
      { const g = new Graphics(); inkShape(g, smooth([[-196, -84], [-110, -130], [0, -112], [110, -130], [196, -84], [206, 40], [180, 158], [90, 190], [0, 174], [-90, 190], [-180, 158], [-206, 40]], true, 5), { fill: 0xffffff, line: 10, shade: 0xc9d3f7, lit: 0.92 }); for (const way of [[[-150, 30], [-60, 10], [0, 40], [60, 10], [150, 30]], [[0, -80], [10, -20], [0, 40], [-10, 100], [0, 140]]] as const) inkStroke(g, way as readonly Pt[], 11, 0xc3cdf2, 0.3); teeth.addChild(g); }
      return;
    case 'thaw':
      gumAbove(b);
      for (const s of [-1, 1]) stands(teeth, s * 196, -100, 84, 92, enamel, s + 1);
      stands(teeth, 0, -122, 92, 80, enamel, 1, 0xcdeeff, 0x8fc6f2);
      return;
    case 'blow': {
      const stump = game.thing === 'stump';
      gumAbove(b, stump ? -160 : -186);
      for (const s of [-1, 1]) stands(teeth, s * 316, -10, 118, 206, enamel, s + 1);
      if (!stump) stands(teeth, 0, 6, 188, 214, enamel, 0);
      const g = new Graphics();
      if (stump) {
        // Broken off crookedly, with the soft inside showing.
        inkShape(g, smooth([[-180, -172], [0, -184], [180, -172], [190, -40], [172, 62], [118, 26], [66, 88], [6, 40], [-58, 94], [-112, 34], [-174, 70], [-190, -40]], true, 4), { fill: 0xfffdf2, line: 9, shade: 0xc9d3f7, lit: 0.92, anchor: [0.3, 0.3] });
        g.poly(flat(smooth([[-150, 30], [-112, 6], [-58, 62], [6, 12], [66, 58], [118, 0], [150, 26], [120, -18], [0, -30], [-120, -14]], true, 4))).fill(0xf3d9a4);
      } else inkShape(g, smooth([[-62, -30], [-20, -62], [46, -50], [70, 0], [44, 54], [-22, 60], [-66, 22]], true, 6), { fill: 0x7a2a4a, line: 8, shade: 0x4f0a30, lit: 0.86 });
      teeth.addChild(g);
      return;
    }
    case 'swirl': {
      gumAbove(b, -226);
      for (let i = -3; i <= 3; i++) stands(teeth, i * 84, -196 + i * i * 5, 40, 50, enamel, i + 3);
      const { x, y } = POOL;
      inkShape(b, ellipse(x, y, POOL_RADIUS + 16, POOL_RADIUS * 0.9 + 16, 48), { fill: 0xe8527c, line: 9 });
      b.poly(flat(ellipse(x, y, POOL_RADIUS, POOL_RADIUS * 0.9, 48))).fill(0x37c9b4);
    }
  }
}

/** The moving part, painted for every picture. `at` is where the held thing hangs. */
export function drawMove(g: Graphics, teeth: Container, game: DeepReadonly<MoveGame>, at: Pt | null, time: number): void {
  switch (game.kind) {
    case 'polish':
    case 'bleach': return drawSweep(g, teeth, game, at, time);
    case 'pull': return drawPull(g, game, time);
    case 'extract': return drawExtract(g, game, time);
    case 'noose': return drawNoose(g, game, time);
    case 'shade': return drawShade(g, game, at, time);
    case 'screw': return drawScrew(g, game, time);
    case 'spread': return drawSpread(g, game, time);
    case 'thaw': return drawThaw(g, game, at, time);
    case 'bite': return drawBite(g, game, at, time);
    case 'blow': return drawBlow(g, game, at, time);
    case 'swirl': return drawSwirl(g, game, at, time);
  }
}

function drawPull(g: Graphics, game: DeepReadonly<Pull>, time: number): void {
  const long = wayLength(game);
  const here = onWay(game.way, game.out);
  // Dots mark the way out.
  if (game.loose === 1) for (let s = Math.ceil((game.out + 30) / 26) * 26; s < long + 14; s += 26) { const p = onWay(game.way, s); g.circle(p.x, p.y, 7).fill(0xffd21f).stroke({ color: INK, width: 3.5 }); }
  // It gives a little like rubber.
  let [ox, oy] = [0, 0];
  if (game.grip && game.carry) { const [x, y] = [game.carry.x - here.x, game.carry.y - here.y]; const far = Math.hypot(x, y); const k = far > 0 ? Math.min(1, 30 / far) : 0; [ox, oy] = [x * k, y * k]; }
  const tremble = game.strain > 0 ? Math.sin(time * 60) * 4 : 0;
  const gone = game.ending * 260;
  const place = (s: number): Pt => { const share = Math.max(0, 1 - (game.out - s) / 120); const p = s < 0 ? { x: 0, y: 14 + s } : onWay(game.way, s); return [p.x + ox * share + tremble * share, p.y + oy * share + gone]; };
  const body = Array.from({ length: 9 }, (_, i) => place(game.out - 130 + i * 16.25));
  const [hx, hy] = body.at(-1)!;
  const angle = Math.atan2(hy - body[4]![1], hx - body[4]![0]) - Math.PI / 2;
  if (game.thing === 'food') {
    // Spinach, of course.
    inkStroke(g, body, 44, INK, 0.5);
    inkStroke(g, body, 31, 0x4fae2b, 0.5);
    body.forEach(([x, y], i) => { if (i % 2) inkShape(g, ellipse(x + (i % 4 === 1 ? 19 : -19), y, 15, 11), { fill: 0x6fd03c, line: 5, shade: true, lit: 0.8 }); });
    inkStroke(g, body, 5, 0x2c7a16, 0.6);
  } else if (game.thing === 'carrot') {
    const c = turned(hx, hy, angle);
    for (const a of [-20, 0, 20]) inkStroke(g, c([[0, -6], [a, 26], [a * 1.8, 58]]), 14, 0x3da32a, 0.4);
    inkShape(g, smooth(c([[0, -150], [22, -86], [34, -24], [22, 2], [-22, 2], [-34, -24], [-22, -86]]), true, 5), { fill: 0xff8a1f, line: 7, shade: true, lit: 0.82 });
    for (const [a, b] of [[-22, -34], [6, -56], [-14, -84]] as const) inkStroke(g, c([[a, b], [a + 17, b + 3]]), 6, 0xb84f0c, 0.4);
  } else {
    const c = turned(hx, hy, angle);
    const ribs: Pt[][] = [[[0, -140], [0, -70], [0, 0]], ...[-118, -86, -54].map((b, i): Pt[] => [[-24 - i * 5, b - 22], [0, b], [24 + i * 5, b - 22]])];
    for (const [width, color] of [[19, INK], [9, 0xffffff]] as const) for (const rib of ribs) inkStroke(g, c(rib), width, color, 1);
    inkShape(g, smooth(c([[-24, -16], [24, -16], [32, 10], [0, 38], [-32, 10]]), true, 5), { fill: 0xffffff, line: 6, shade: 0xc9d3f7, lit: 0.85 });
  }
  if (game.ending > 0) return sparkle(g, 0, 20, 34 + Math.sin(time * 9) * 8, time);
  knob(g, hx, hy, 34, game.grip !== null, time);
  if (game.level === 'tricky' && game.clock > 5) return;
  if (game.loose < 1 && game.thing === 'carrot') for (const s of [-1, 1]) arrow(g, hx + s * 46, hy, s, 0, time);
  if (game.loose < 1 && game.thing === 'bone') arrow(g, hx + 78, hy + 20, 0, -1, time);
}

function drawExtract(g: Graphics, game: DeepReadonly<Extract>, time: number): void {
  const left = game.fibres[0] + game.fibres[1];
  const drop = game.out * 150 + game.ending * 160;
  const angle = -game.lean * 0.34;
  // Turns round its root.
  const at = turned(0, -176 + drop, angle);
  const total = { simple: 2, easy: 3, tricky: 4 }[game.level];
  for (const s of [0, 1] as const) for (let i = 0; i < game.fibres[s]; i++) {
    const x = (s ? 1 : -1) * (16 + i * (46 / total));
    const end = at([[x * 0.9, 34]])[0]!;
    inkStroke(g, [[x * 1.35, -214], [(x * 1.35 + end[0]) / 2 + Math.sin(time * 8 + i) * 3, (-214 + end[1]) / 2], end], 13, INK, 1);
    inkStroke(g, [[x * 1.35, -214], [(x * 1.35 + end[0]) / 2 + Math.sin(time * 8 + i) * 3, (-214 + end[1]) / 2], end], 6, 0xffc4d6, 1);
  }
  const wood = game.thing === 'wood';
  const body = toothShape(72, 98).map(([x, y]): Pt => [x, y + 118]);
  inkShape(g, at(body), wood ? { fill: 0xb9793f, line: 8, shade: 0x7a4520, lit: 0.86 } : { fill: 0xd9c25a, line: 8, shade: 0x8f7a2c, lit: 0.86 });
  if (wood) for (const x of [-36, 2, 38]) inkStroke(g, at([[x, 44], [x + 8, 110], [x - 4, 190]]), 6, 0x6b3d1a, 0.4);
  else for (const [x, y, r] of [[-38, 66, 15], [34, 176, 19], [40, 84, 9]] as const) g.poly(flat(at(ellipse(x, y, r, r * 0.8)))).fill(0x6e5a1c);
  eyes(g, at, 104, left > 0 ? 'grim' : 'glad');
  if (game.ending > 0) return sparkle(g, 0, -60, 34 + Math.sin(time * 9) * 8, time);
  // Jaws round the tooth, both legs meet in the knob.
  const [hx, hy] = [game.lean * 104, PLIERS.y + game.out * 150 + 8];
  for (const s of [-1, 1]) {
    const [a, b] = at([[s * 80, 120], [s * 66, 196]]) as [Pt, Pt];
    for (const [width, color] of [[27, INK], [15, 0xc7d0f5]] as const) inkStroke(g, smooth([a, b, [(b[0] + hx) / 2 - s * 10, (b[1] + hy) / 2], [hx + s * 14, hy]], false, 5), width, color, 1);
  }
  knob(g, hx, hy, 36, game.grip !== null, time, 0x3a7bff);
  if (game.level === 'tricky' && game.clock > 5) return;
  if (left === 0) return arrow(g, hx + 70, hy - 10, 0, 1, time);
  for (const s of [-1, 1]) if (game.side !== s) arrow(g, hx + s * 48, hy, s, 0, time);
}

function drawNoose(g: Graphics, game: DeepReadonly<Noose>, time: number): void {
  const all = game.laid.every(Boolean);
  const window = { simple: 0.62, easy: 0.46, tricky: 0.32 }[game.level];
  const now = all && isMoment(game);
  // Leans forward in the right moment.
  const lean = all ? (now ? Math.sin((swingOf(game) / window) * Math.PI) : -0.25 * Math.sin(((swingOf(game) - window) / (1 - window)) * Math.PI)) : Math.sin(time * 3) * 0.3;
  const flight = game.ending * 420;
  const at = turned(0, -200 + game.tugs * 12 + game.pull * 10 + flight, lean * (0.12 + game.tugs * 0.05) + game.ending * 3);
  // Right where nobody's finger is: the whole tooth glows green in the right moment.
  if (now && game.ending === 0) g.poly(flat(at(toothShape(86, 100).map(([x, y]): Pt => [x, y + 104])))).fill({ color: GREEN, alpha: 0.9 }).stroke({ color: INK, width: 5 });
  inkShape(g, at(toothShape(66, 84).map(([x, y]): Pt => [x, y + 104])), { fill: 0xfffdf2, line: 8, shade: 0xc9d3f7, lit: 0.88 });
  eyes(g, at, 96, now || game.ending > 0 ? 'glad' : 'plain');
  if (game.ending > 0) return sparkle(g, 0, -150, 34 + Math.sin(time * 9) * 8, time);
  const spots = game.laid.map((_, i): Pt => { const p = loopSpot(game, i); return [p.x, p.y]; });
  const n = spots.length;
  const thread = (points: readonly Pt[]): void => { for (const [width, color] of [[17, INK], [8, now ? GREEN : 0xff3d8b]] as const) g.poly(flat(points), false).stroke({ color, width, join: 'round', cap: 'round' }); };
  if (!all) {
    for (let i = 0; i < n; i++) if (game.laid[i] && game.laid[(i + 1) % n]) thread([spots[i]!, spots[(i + 1) % n]!]);
    const begun = game.laid.includes(true);
    spots.forEach(([x, y], i) => {
      const next = begun ? !game.laid[i] && (game.laid[(i + 1) % n]! || game.laid[(i + n - 1) % n]!) : i === 0;
      const r = game.laid[i] ? 13 : next ? 22 + Math.sin(time * 6) * 4 : 14;
      inkShape(g, ellipse(x, y, r, r, 20), { fill: game.laid[i] ? 0xff3d8b : next ? 0xffd21f : 0xffffff, line: 5 });
    });
    return;
  }
  const low = THREAD.y + game.pull * TUG;
  thread([...spots.map(([x, y]): Pt => [LOOP.x + (x - LOOP.x) * 0.72, LOOP.y + (y - LOOP.y) * 0.72 + game.pull * 8]), [LOOP.x, LOOP.y + LOOP.ry * 0.72 + game.pull * 8]]);
  thread([[0, LOOP.y + LOOP.ry * 0.72 + game.pull * 8], [Math.sin(time * 3) * 9 * (1 - game.pull), (low - 20) / 2], [0, low]]);
  // Green means now; the ring closes until the next time.
  const wait = now ? 0 : 1 - (swingOf(game) - window) / (1 - window);
  for (const [width, color] of [[19, INK], [10, now ? GREEN : 0xc9c3dd]] as const) g.circle(0, low, 50 + wait * 26).stroke({ color, width });
  knob(g, 0, low, 34, game.grip !== null, time, now ? GREEN : 0xff3d8b);
  if (now) arrow(g, 84, low - 18, 0, 1, time, GREEN);
  for (let i = 0; i < TUGS; i++) inkShape(g, starPoly(128 + i * 40, 196 - i * 16, 5, 18, 8, -0.3), { fill: i < game.tugs ? 0xffd21f : 0xffffff, line: 5 });
}

function drawShade(g: Graphics, game: DeepReadonly<Shade>, at: Pt | null, time: number): void {
  const crown = (i: number, x: number, y: number, k: number, tilt = 0): void => {
    const c = turned(x, y, tilt, k);
    const color = crownColor(game.crowns[i]!);
    inkShape(g, c(toothShape(80, 106)), { fill: color, line: 8 * Math.sqrt(k), shade: mix(color, 0x8f7fd0, 0.35), lit: 0.9 });
    // A face, so that nobody takes it for one of the teeth beside it.
    if (k < 1 || game.ending > 0) eyes(g, c, 4, game.ending > 0 ? 'glad' : 'plain', 24);
  };
  game.crowns.forEach((_, i) => {
    if (game.placed === i) return crown(i, STUMP.x, -78 + (CROWN_TAPS - game.taps) * 15, 1.01, (CROWN_TAPS - game.taps) * 0.035);
    if (game.held === i && at) return;
    const { x, y } = crownHome(game, i);
    crown(i, x, y, 0.4);
  });
  if (game.held !== null && at) return crown(game.held, at[0], at[1], 0.86, Math.sin(time * 5) * 0.05);
  if (game.placed === null) return g.poly(flat(toothShape(80, 106).map(([x, y]): Pt => [x, y - 62]))).stroke({ color: 0xffffff, width: 5, alpha: 0.55 }), undefined;
  if (game.ending > 0) return sparkle(g, 56, -128, 34 + Math.sin(time * 9) * 8, time);
  arrow(g, 0, 124, 0, -1, time);
}

function drawScrew(g: Graphics, game: DeepReadonly<Screw>, time: number): void {
  const share = game.turned / game.turns;
  const spin = game.turned * Math.PI * 2;
  const fits = game.turned >= game.turns;
  const y = -4 + (1 - share) * 62;
  // The screw goes up into the gum, its thread runs along.
  inkShape(g, wonkyBox(-24, y - 158, 48, 96, 8, 0), STEEL);
  for (let i = 0; i < 5; i++) { const t = ((i + game.turned * 2) % 5) * 18; inkStroke(g, [[-27, y - 150 + t], [27, y - 142 + t]], 6, INK, 1); }
  // Whatever goes in is hidden by the gum.
  g.poly(flat(smooth([[-104, -260], [104, -260], [100, -106], [50, -112], [0, -106], [-50, -112], [-100, -106]], true, 5))).fill(GUM);
  inkStroke(g, smooth([[-100, -104], [-50, -112], [0, -106], [50, -112], [100, -104]], false, 5), 7, INK, 1);
  const fang = game.thing === 'fang';
  const shape = fang ? smooth([[-58, -66], [0, -72], [58, -66], [60, -8], [30, 54], [0, 92], [-30, 54], [-60, -8]], true, 5) : toothShape(66, 72);
  inkShape(g, shape.map(([a, b]): Pt => [a, b + y]), { fill: 0xffffff, line: 8, shade: 0xc9d3f7, lit: 0.86 });
  // The face goes round with it.
  for (const a of [-0.36, 0.36]) { const front = Math.cos(spin + a); if (front > 0.1) g.ellipse(Math.sin(spin + a) * 52, y - 10, 7 * front + 1, 8).fill(INK); }
  if (Math.cos(spin) > 0.2) inkStroke(g, [-0.3, 0, 0.3].map((a): Pt => [Math.sin(spin + a) * 52, y + 14 + (a === 0 ? 9 : 0)]), 6, INK, 0.5);
  if (game.ending > 0) { for (const s of [-1, 1]) sparkle(g, s * 84, y - 30, 30 + Math.sin(time * 9 + s) * 8, time); return; }
  // The dial: round to the right until it is full.
  const top = -Math.PI / 2;
  const { x: cx, y: cy } = SCREW;
  const ring = (from: number, to: number, width: number, color: number): void => { g.moveTo(cx + Math.cos(from) * SCREW_RADIUS, cy + Math.sin(from) * SCREW_RADIUS).arc(cx, cy, SCREW_RADIUS, from, to).stroke({ color, width, cap: 'round' }); };
  ring(top, top + Math.PI * 1.999, 30, INK);
  ring(top, top + Math.PI * 1.999, 19, fits ? GREEN : 0xffffff);
  if (!fits && share > 0) ring(top, top + share * Math.PI * 1.999, 19, 0xffd21f);
  const angle = game.angle ?? top;
  if (!fits) for (const a of [0.55, 0.95]) { const b = angle + a; const c = turned(cx + Math.cos(b) * SCREW_RADIUS, cy + Math.sin(b) * SCREW_RADIUS, b + Math.PI / 2); inkStroke(g, c([[-7, -10], [7, 0], [-7, 10]]), 8, INK, 1); }
  knob(g, cx + Math.cos(angle) * SCREW_RADIUS, cy + Math.sin(angle) * SCREW_RADIUS, 36, game.angle !== null, time, fits ? GREEN : 0xff3d8b);
}

function drawSpread(g: Graphics, game: DeepReadonly<Spread>, time: number): void {
  const done = game.ending > 0;
  const rounds = done ? game.zones.length : game.round;
  const wide = 84 + rounds * 9 + (done ? 0 : game.open * 26);
  for (const s of [-1, 1]) inkShape(g, turned(s * (wide + 74), -90, s * 0.03)(toothShape(76, 100)), { fill: 0xfffdf2, line: 8, shade: 0xc9d3f7, lit: 0.9 });
  // The squeezed one in the middle breathes more easily every time.
  const slim = Math.min(1, 0.62 + rounds * 0.1 + game.open * 0.08);
  const at = turned(0, -92, (0.5 - rounds * 0.13) * (1 - game.open * 0.25));
  inkShape(g, at(toothShape(74 * slim, 92)), { fill: 0xfffdf2, line: 8, shade: 0xc9d3f7, lit: 0.88 });
  eyes(g, at, -8, done ? 'glad' : rounds > 1 ? 'plain' : 'grim', 18);
  if (done) return sparkle(g, 0, 60, 34 + Math.sin(time * 9) * 8, time);
  for (const s of [-1, 1]) for (const [width, color] of [[29, INK], [16, 0xc7d0f5]] as const) inkStroke(g, smooth([[s * (wide - 8), -30], [s * (wide * 0.8), 40], [-s * 12, 118], [-s * (18 + (1 - game.open) * 26), SPREADER.y]], false, 5), width, color, 1);
  // The dial: the hand has to be in the green part.
  const [from, to] = game.zones[game.round]!;
  const [cx, cy, r] = [0, 92, 96];
  const angle = (v: number): number => Math.PI * (1 + v);
  inkShape(g, [...ellipse(cx, cy, r + 14, r + 14, 40).filter(([, y]) => y <= cy + 1).sort((a, b) => a[0] - b[0]), [cx + r + 14, cy + 16], [cx - r - 14, cy + 16]], { fill: 0xffffff, line: 7 });
  const arc = (a: number, b: number, color: number, width: number): void => { g.moveTo(cx + Math.cos(angle(a)) * (r - 14), cy + Math.sin(angle(a)) * (r - 14)).arc(cx, cy, r - 14, angle(a), angle(b)).stroke({ color, width }); };
  arc(0, 1, 0xffc9d8, 30);
  arc(from, to, GREEN, 30);
  const good = game.open >= from && game.open <= to;
  inkStroke(g, [[cx, cy], [cx + Math.cos(angle(game.open)) * (r - 4), cy + Math.sin(angle(game.open)) * (r - 4)]], 11, INK, 0.5);
  inkShape(g, ellipse(cx, cy, 13, 13), { fill: good ? GREEN : 0xffc21a, line: 5 });
  knob(g, SPREADER.x, SPREADER.y, game.held ? 40 : 46, game.held, time, good ? GREEN : 0xff3d8b);
}

function drawSweep(g: Graphics, teeth: Container, game: DeepReadonly<Sweep>, at: Pt | null, time: number): void {
  const gelling = isGelling(game);
  game.stain.forEach((left, i) => {
    const layer = teeth.getChildByLabel(`stain${i}`);
    if (layer) layer.alpha = left;
    const { x, y } = sweepSpot(i);
    const gel = game.gel[i]!;
    if (game.kind === 'bleach' && gel > 0 && left > 0) {
      // Blue jelly, glows under the lamp.
      const lit = game.tooth === i && !gelling;
      g.poly(flat(smooth([[-36, -46], [0, -54], [36, -46], [38, 40], [12, 56], [-14, 48], [-38, 52]], true, 5).map(([a, b]): Pt => [x + a * gel, y + b * gel]))).fill({ color: lit ? 0x9fe8ff : 0x4fb4ff, alpha: 0.35 + 0.35 * left }).stroke({ color: 0x2a6bd8, width: 4, alpha: 0.8 * left });
      g.ellipse(x - 14 * gel, y - 22 * gel, 7, 12).fill({ color: 0xffffff, alpha: 0.8 * left });
    }
    if (left === 0) {
      // Clean ones twinkle one after the other.
      const t = (time * 0.7 + i * 0.37) % 2.4;
      if (t < 0.5) { const r = 24 * Math.sin((t / 0.5) * Math.PI); g.poly(flat(starPoly(x + 16, y - 30, 4, r, r * 0.3, 0))).fill(0xffe14a).stroke({ color: 0xffffff, width: 3 }); }
      if (game.ending > 0) eyes(g, turned(x, y, 0, 0.72), -4, 'glad', 20);
    }
  });
  if (!at || game.ending > 0) return;
  const [x, y] = at;
  if (game.kind === 'polish') {
    const c = turned(x, y, -0.35 + Math.sin(time * 22) * (game.tooth >= 0 ? 0.08 : 0));
    // Foam where it is brushed.
    if (game.tooth >= 0) for (let i = 0; i < 9; i++) { const a = i * 2.4; const r = 26 + ((i * 7 + time * 40) % 30); g.circle(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8, 8 + (i % 3) * 4).fill(0xffffff).stroke({ color: 0x9fb6ef, width: 3 }); }
    for (let i = 0; i < 5; i++) inkShape(g, c(wonkyBox(-40 + i * 16, -20, 13, 26, 4, 0)), { fill: i % 2 ? 0xffffff : 0x57c8ff, line: 4 });
    inkShape(g, c(wonkyBox(-46, 4, 92, 24, 11, 1)), { fill: 0xa5e52d, line: 6, shade: true, lit: 0.84 });
    return inkShape(g, c(wonkyBox(38, 6, 128, 20, 9, 1)), { fill: 0xa5e52d, line: 6, shade: true, lit: 0.84 });
  }
  if (gelling) {
    const c = turned(x, y, -0.7);
    inkShape(g, c(ellipse(0, 0, 13, 13)), { fill: 0x4fb4ff, line: 5 });
    inkShape(g, c([[8, -8], [40, -15], [40, 15], [8, 8]]), { fill: 0xffffff, line: 5 });
    return inkShape(g, c(wonkyBox(40, -21, 104, 42, 12, 1)), { fill: 0x3a7bff, line: 6, shade: true, lit: 0.84 });
  }
  // The light is a wide blue cone.
  g.circle(x, y, 74 + Math.sin(time * 9) * 3).fill({ color: 0x8fd8ff, alpha: 0.34 }).stroke({ color: 0xffffff, width: 5, alpha: 0.85 });
  g.circle(x, y, 40).fill({ color: 0xffffff, alpha: 0.25 });
  const c = turned(x + 66, y + 74, 0.84);
  inkShape(g, c([[-26, -34], [12, -22], [12, 22], [-26, 34]]), { fill: 0x3a7bff, line: 6, shade: true, lit: 0.82 });
  inkShape(g, c(wonkyBox(10, -19, 92, 38, 12, 1)), { fill: 0xffffff, line: 6, shade: 0xb9c5f5, lit: 0.84 });
}

function drawBite(g: Graphics, game: DeepReadonly<Bite>, at: Pt | null, time: number): void {
  if (game.ending > 0) for (const s of [-1, 0, 1]) sparkle(g, s * 90, 20 + Math.abs(s) * 26, 28 + Math.sin(time * 9 + s) * 8, time);
  if (game.bites === BITES || game.bites > 0) {
    // The dots come with every bite and go with the polisher.
    const shown = game.bites / BITES;
    game.dots.forEach((d, i) => {
      if (d.left <= 0) return;
      const k = (0.5 + d.left * 0.5) * shown;
      g.poly(flat(ellipse(d.x, d.y, 38 * k, 33 * k, 24))).fill({ color: 0x3a6bff, alpha: 0.35 + d.left * 0.65 }).stroke({ color: INK, width: 5 });
      if (game.bites === BITES) eyes(g, turned(d.x, d.y - 4, 0), 0, game.polishing ? 'grim' : 'plain', 11 + (i % 2));
    });
  }
  const since = game.clock - game.bitten;
  if (game.bites < BITES || since < 0.5) {
    // The upper tooth with coloured paper below it; every tap makes it snap down.
    const down = since < 0.35 ? Math.sin((since / 0.35) * Math.PI) : 0;
    const y = -196 + down * 190 - (game.bites === BITES ? Math.max(0, since - 0.25) * 900 : 0);
    inkShape(g, smooth([[-250, y + 92], [-120, y + 104], [0, y + 90], [120, y + 104], [250, y + 90], [250, y + 126], [120, y + 138], [0, y + 124], [-120, y + 138], [-250, y + 126]], true, 4), { fill: 0x3a6bff, line: 6, shade: true, lit: 0.9 });
    inkShape(g, smooth([[-180, y - 170], [180, y - 170], [190, y + 20], [150, y + 84], [90, y + 60], [40, y + 92], [-40, y + 92], [-90, y + 60], [-150, y + 84], [-190, y + 20]], true, 5), { fill: 0xffffff, line: 9, shade: 0xc9d3f7, lit: 0.93 });
    eyes(g, turned(0, y, 0), 0, down > 0.3 ? 'grim' : 'plain', 20);
    return;
  }
  if (!at || game.ending > 0) return;
  const c = turned(at[0] + 12, at[1] + 12, -0.75);
  inkShape(g, c(ellipse(0, 0, 25, 25, 18)), { fill: 0xffa9d0, line: 6, shade: true, lit: 0.84 });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 + (game.polishing ? time * 22 : 0); inkStroke(g, c([[0, 0], [Math.cos(a) * 12, Math.sin(a) * 12], [Math.cos(a) * 22, Math.sin(a) * 22]]), 4, INK, 0.6); }
  inkShape(g, c(wonkyBox(-11, 24, 22, 46, 5, 1)), STEEL);
  inkShape(g, c(wonkyBox(-19, 66, 38, 120, 12, 2)), { fill: 0x19d3b0, line: 7, shade: true, lit: 0.88 });
}
function drawThaw(g: Graphics, game: DeepReadonly<Thaw>, at: Pt | null, time: number): void {
  if (game.ending > 0) { for (const s of [-1, 0, 1]) sparkle(g, s * 60, -60 + Math.abs(s) * 20, 28 + Math.sin(time * 9 + s) * 8, time); return; }
  const share = game.left / game.pieces;
  const long = share * 270;
  const tip = iceTip(game);
  const cold = Math.sin(time * 34) * (game.blowing ? 3 : 0);
  /** Middle and half width of the ice this far down. */
  const ice = (t: number): readonly [number, number, number] => [tip.x * t * t + cold * t, -78 + long * t, 62 * (1 - (t * share) ** 1.5 * 0.86)];
  const [left, right]: [Pt[], Pt[]] = [[], []];
  for (let i = 0; i <= 8; i++) { const [x, y, w] = ice(i / 8); left.push([x - w, y]); right.push([x + w, y]); }
  const [ex, ey] = ice(1);
  inkShape(g, [...left, [ex, ey + 22], ...right.reverse()], { fill: 0xa9e6ff, line: 8, shade: 0x5fb4ee, lit: 0.85 });
  for (let i = 1; i < Math.ceil(game.left); i++) { const [x, y, w] = ice(i / game.left); inkStroke(g, [[x - w * 0.8, y - 4], [x, y + 5], [x + w * 0.8, y - 4]], 4, 0xffffff, 0.4); }
  if (long > 90) eyes(g, turned(ice(0.25)[0], ice(0.25)[1], 0), 0, game.blowing ? 'grim' : 'plain', 17);
  if (game.strain > 0.2) inkStroke(g, [[-30, -40], [-6, -16], [-18, 4], [14, 26]], 7, INK, 0.5);
  // Where to blow.
  const pulse = Math.sin(time * 6) * 5;
  for (const [width, color] of [[13, INK], [6, game.blowing ? 0xff8a1f : 0xffd21f]] as const) g.circle(tip.x, tip.y, 46 + pulse).stroke({ color, width });
  for (let i = 0; i < (game.blowing ? 4 : 1); i++) { const t = (time * 1.1 + i / 4) % 1; g.circle(ex + Math.sin(i * 5) * 14, ey + 26 + t * 120, 8 * (1 - t * 0.4)).fill(0x7fdcff).stroke({ color: INK, width: 3.5 }); }
  if (!at) return;
  // Warm air from below, the dryer hangs beside the finger.
  const [x, y] = [at[0], at[1]];
  for (let i = 0; i < 3; i++) { const t = (time * 1.6 + i / 3) % 1; const r = 34 + t * 48; g.moveTo(x + 92 - r, y + 58 - r * 0.5).quadraticCurveTo(x + 70 - r, y + 82 - r * 0.5, x + 84 - r, y + 104 - r * 0.5).stroke({ color: 0xff8a1f, width: 9, alpha: 1 - t, cap: 'round' }); }
  const c = turned(x + 82, y + 84, 0.8);
  inkShape(g, c(wonkyBox(-22, -30, 84, 60, 20, 2)), { fill: 0xff3d8b, line: 7, shade: true, lit: 0.84 });
  inkShape(g, c(wonkyBox(-40, -22, 24, 44, 6, 1)), STEEL);
}

/** The dryer beside the finger; its nose points to where the air goes. */
function dryer(g: Graphics, x: number, y: number, time: number, blowing: boolean): void {
  for (let i = 0; i < 3; i++) {
    const t = (time * 1.7 + i / 3) % 1;
    g.circle(x, y, 20 + t * 96).stroke({ color: blowing ? 0xff8a1f : 0xffc98a, width: 9 * (1 - t) + 2, alpha: (1 - t) * 0.75 });
  }
  const c = turned(x + 24, y + 26, 0.8);
  inkShape(g, c(wonkyBox(14, -30, 92, 60, 20, 2)), { fill: 0xff3d8b, line: 7, shade: true, lit: 0.84 });
  inkShape(g, c(wonkyBox(-6, -22, 26, 44, 6, 1)), STEEL);
}

function drawBlow(g: Graphics, game: DeepReadonly<Blow>, at: Pt | null, time: number): void {
  if (game.ending > 0) { for (const s of [-1, 0, 1]) sparkle(g, s * 96, -50 + Math.abs(s) * 34, 34 + Math.sin(time * 9 + s) * 9, time); return; }
  for (const d of game.drops) {
    const r = dropSize(d.water);
    const [bx, by] = [d.x - d.tail.x, d.y - d.tail.y];
    const long = Math.hypot(bx, by);
    // The wet track it leaves on the glassy tooth.
    if (long > 6) for (const [w, color, alpha] of [[r * 1.5, 0x5cc8ff, 0.3], [r * 0.6, 0xffffff, 0.4]] as const) g.moveTo(d.tail.x - bx * 0.7, d.tail.y - by * 0.7).lineTo(d.x, d.y).stroke({ color, width: w, alpha, cap: 'round' });
    // Pressed flat in front, drawn out behind, and always wobbling a little.
    const speed = Math.min(1, Math.hypot(d.vx, d.vy) / 160);
    const wobble = Math.sin(time * 13 + d.x * 0.05) * 0.05;
    const c = turned(d.x, d.y, long > 6 ? Math.atan2(by, bx) : 0);
    inkShape(g, c(smooth([[r * (1 + wobble), 0], [r * 0.68, r * 0.78], [-r * 0.3, r * (0.92 - speed * 0.12)], [-r * (1 + speed * 0.75), 0], [-r * 0.3, -r * (0.92 - speed * 0.12)], [r * 0.68, -r * 0.78]], true, 5)), { fill: 0x5cc8ff, line: 6, shade: 0x2f8fe0, lit: 0.82 });
    g.ellipse(d.x - r * 0.3, d.y - r * 0.4, r * 0.26, r * 0.17).fill(0xffffff);
    if (r > 25) eyes(g, turned(d.x, d.y + 2, 0, r / 48), 0, speed > 0.3 ? 'grim' : 'plain', 17);
    // Steam where the warmth takes something off.
    if (speed > 0.3) { const t = (time * 1.4 + d.y * 0.01) % 1; g.circle(d.x + Math.sin(time * 5) * 8, d.y - r - t * 34, 7 + t * 6).fill({ color: 0xffffff, alpha: (1 - t) * 0.7 }); }
  }
  if (at) dryer(g, at[0], at[1], time, game.blowing);
}

const CAPS = [0xff3d8b, 0xffd21f, 0x8a4dff, 0xff8a1f, 0x3a7bff, 0xa5e52d, 0xff5b5b, 0xffffff] as const;
function drawSwirl(g: Graphics, game: DeepReadonly<Swirl>, at: Pt | null, time: number): void {
  const spitting = isSpitting(game);
  const wild = Math.min(1, Math.abs(game.spin) / 6);
  // Foam arms that turn with the water, deeper towards the middle.
  if (!spitting || game.ending === 0) {
    g.poly(flat(ellipse(POOL.x, POOL.y, 46 + wild * 40, 38 + wild * 34, 30))).fill({ color: 0x0f7f86, alpha: 0.25 + wild * 0.45 });
    for (let k = 0; k < 4; k++) {
      const arm = Array.from({ length: 12 }, (_, i): Pt => { const t = i / 11; const a = game.turn * 1.4 + k * 1.571 - t * (0.5 + wild * 2.2) * (Math.sign(game.spin) || 1); const r = 30 + t * 148; return [POOL.x + Math.cos(a) * r, POOL.y + Math.sin(a) * r * 0.88]; });
      g.moveTo(...arm[0]!);
      for (const p of arm.slice(1)) g.lineTo(...p);
      g.stroke({ color: 0xffffff, width: 8, alpha: 0.35 + wild * 0.35, cap: 'round', join: 'round' });
    }
  }
  const gone = game.ending > 0 ? Math.min(1, game.ending / 0.7) : 0;
  const sink = spitting ? game.out * 70 : 0;
  game.dizzy.forEach((dizzy, i) => {
    const p = swimmer(game, i);
    const bob = Math.sin(time * 3 + i * 2) * 5;
    const [x, y] = [p.x + (gone ? Math.sin(i * 2.4) * 90 * gone : 0), p.y + bob + sink + gone * gone * 520 - gone * 90];
    const lean = dizzy === 1 ? time * 3 + i : Math.sin(time * 2 + i) * 0.12;
    const c = turned(x, y, gone ? time * 9 + i : dizzy === 1 ? Math.sin(lean) * 0.6 : lean);
    // Swimming ring, germ, bathing cap.
    inkShape(g, c(ellipse(0, 15, 41, 25, 24)), { fill: 0xffffff, line: 6 });
    for (const a of [0.3, 1.9, 3.4, 5]) { const [sx, sy] = c([[Math.cos(a) * 34, 15 + Math.sin(a) * 19]])[0]!; g.circle(sx, sy, 7).fill(0xff3d6e); }
    inkShape(g, c(smooth([[-27, 6], [-24, -24], [0, -35], [24, -24], [27, 6], [12, 17], [-12, 17]], true, 5)), { fill: dizzy === 1 ? 0xc9e87a : 0x8fdc4a, line: 6, shade: true, lit: 0.84 });
    inkShape(g, c(smooth([[-27, -17], [-19, -40], [0, -48], [19, -40], [27, -17], [0, -24]], true, 5)), { fill: CAPS[i % CAPS.length]!, line: 5, shade: true, lit: 0.82 });
    if (dizzy === 1) {
      for (const s of [-1, 1]) {
        const eye = Array.from({ length: 11 }, (_, k): Pt => { const a = k * 1.1 + time * 5 * s; const r = 1 + k * 0.85; return [s * 11 + Math.cos(a) * r, -6 + Math.sin(a) * r]; });
        inkStroke(g, c(eye), 3.5, INK, 0.5);
      }
      const t = time * 4 + i;
      for (const k of [0, 2.1, 4.2]) g.poly(flat(starPoly(x + Math.cos(t + k) * 33, y - 46 + Math.sin(t + k) * 9, 5, 9, 4, t))).fill(0xffd21f).stroke({ color: INK, width: 3 });
    } else eyes(g, c, -7, dizzy > 0 ? 'grim' : 'glad', 11);
  });
  if (game.ending > 0) {
    // Out it goes.
    for (let i = 0; i < 16; i++) { const t = (game.ending * 1.5 + i / 16) % 1; g.circle(Math.sin(i * 7) * (30 + t * 130), 60 + t * 240, 15 * (1 - t * 0.5)).fill(0x7ff0df).stroke({ color: INK, width: 4 }); }
    return;
  }
  if (spitting) for (const s of [-1, 0, 1]) arrow(g, s * 92, 96 + Math.abs(s) * -14, 0, 1, time);
  if (game.strain > 0.5) for (let i = 0; i < 6; i++) { const t = (time * 2 + i / 6) % 1; const a = i * 1.05; g.circle(POOL.x + Math.cos(a) * (150 + t * 110), POOL.y + Math.sin(a) * (140 + t * 100), 13 * (1 - t * 0.5)).fill(0x7ff0df).stroke({ color: INK, width: 4 }); }
  if (at) knob(g, at[0], at[1], 25, true, time, 0x18b89a);
}
