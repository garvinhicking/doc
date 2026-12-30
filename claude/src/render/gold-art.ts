import type { Graphics } from 'pixi.js';
import { LOOSE, type ReadonlyCase } from '../core/clinic';
import { CRUSTS, HANKY, NUGGET, NUGGET_OUT, VAULT } from '../core/ent';
import { at, sparkles } from './clinic-draw';
import type { Moment } from './clinic-scene';
import { INK, type Pt, ellipse, inkShape, inkStroke, mix, shadeOf, smooth, starPoly, wonkyBox } from './ink';

/** A gold rush in a nose. */
const during = (c: ReadonlyCase, step: number): boolean => c.step === step && !c.solved;
const past = (c: ReadonlyCase, step: number): boolean => c.step > step || c.solved;
/** Half the width of each finger; the hole in the nose has the same four sizes. */
const SIZES = [19, 29, 41, 56] as const;

/** Size of the fingers on the tiles, and half the width they have there. */
export const TILE_SCALE = 0.82;
export const fingerOf = (size: number): number => SIZES[size % 4]! * TILE_SCALE * 1.04;
/** The hole lets the right one in with a little air, and nothing thicker. */
export const holeOf = (size: number): number => fingerOf(size) + 4;

function face(g: Graphics, x: number, y: number, k: number, glad: boolean): void {
  for (const s of [-1, 1]) if (glad) inkStroke(g, at([[s * 17 - 8, 0], [s * 17, -8], [s * 17 + 8, 0]], x, y, k), 6 * k, INK, 0.4); else g.circle(x + s * 17 * k, y, 6.5 * k).fill(INK);
  inkStroke(g, at([[-10, 15], [0, glad ? 26 : 20], [10, 15]], x, y, k), 6 * k, INK, 0.4);
}
/** A finger that points up; `x`, `y` is its tip. */
export function drawFinger(g: Graphics, size: number, x: number, y: number, k: number, long: number, skin: number): void {
  const w = SIZES[size % 4]! * k;
  inkShape(g, smooth([[x - w, y + long], [x - w * 1.04, y + w * 1.2], [x - w * 0.7, y + w * 0.2], [x, y - w * 0.12], [x + w * 0.7, y + w * 0.2], [x + w * 1.04, y + w * 1.2], [x + w, y + long]], true, 6), { fill: skin, line: 7 * Math.max(0.7, k), shade: true, lit: 0.92 });
  inkShape(g, smooth([[x - w * 0.55, y + w * 1.15], [x - w * 0.5, y + w * 0.45], [x, y + w * 0.2], [x + w * 0.5, y + w * 0.45], [x + w * 0.55, y + w * 1.15], [x, y + w * 1.35]], true, 5), { fill: mix(skin, 0xffffff, 0.55), line: 4 * Math.max(0.7, k) });
}
function nugget(g: Graphics, x: number, y: number, k: number, time: number, glad: boolean): void {
  inkShape(g, at(smooth([[-62, 14], [-50, -34], [-8, -54], [40, -42], [66, 2], [44, 42], [-4, 50], [-46, 44]], true, 4), x, y, k), { fill: 0xffd21f, line: 8 * k, shade: 0xd98a00, lit: 0.86 });
  for (const [a, b, r] of [[-26, -22, 11], [22, -26, 7]] as const) g.circle(x + a * k, y + b * k, r * k).fill({ color: 0xffffff, alpha: 0.85 });
  face(g, x, y + 2 * k, 1.05 * k, glad);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + time * 0.8; const r = (82 + Math.sin(time * 4 + i) * 8) * k; inkShape(g, starPoly(x + Math.cos(a) * r, y + Math.sin(a) * r, 4, 15 * k, 5 * k, a), { fill: 0xffffff, line: 3.5 * k }); }
}
const BOOGERS = [0x9fe05a, 0xc4d94a, 0x7fc24a, 0xb8c93a, 0x93d06a] as const;
function booger(g: Graphics, i: number, x: number, y: number, k: number, time: number): void {
  inkShape(g, at(smooth(Array.from({ length: 11 }, (_, n): Pt => { const a = (n / 11) * Math.PI * 2; const r = (n % 2 ? 82 : 66) + Math.sin(n * 2.3 + i) * 9; return [Math.cos(a) * r, Math.sin(a) * r * 0.86]; }), true, 4), x, y, k), { fill: BOOGERS[i % 5]!, line: 8 * k, shade: true, lit: 0.88 });
  face(g, x, y - 6 * k, 1.35 * k, false);
  if (k > 0.5) inkStroke(g, at([[-46, -30], [-24, -46], [4, -50]], x, y, k), 11 * k, 0xffffff, 0.2);
  void time;
}
/** The whole wall in one colour, for everything outside the cave. */
const wall = (g: Graphics, fill: number): void => { g.rect(-1500, -200, 3000, 1500).fill(fill); };

function safe(g: Graphics, x: number, y: number, k: number, open: boolean, turn: number): void {
  inkShape(g, at(wonkyBox(-190, -190, 380, 380, 34, 4), x, y, k), { fill: 0x5a6bb5, line: 12 * k, shade: true, lit: 0.95 });
  for (const s of [-1, 1]) inkShape(g, at(wonkyBox(s * 130 - 34, 184, 68, 34, 8, 1), x, y, k), { fill: 0x3b2f63, line: 8 * k });
  if (open) return inkShape(g, at(wonkyBox(-146, -146, 292, 292, 22, 3), x, y, k), { fill: 0x241a4d, line: 9 * k });
  inkShape(g, at(wonkyBox(-150, -150, 300, 300, 24, 3), x, y, k), { fill: 0x8fa0e0, line: 9 * k, shade: true, lit: 0.94 });
  inkShape(g, at(ellipse(0, 0, 92, 92, 40), x, y, k), { fill: 0xffd21f, line: 9 * k, shade: true, lit: 0.9 });
  for (let i = 0; i < 3; i++) { const a = turn + (i / 3) * Math.PI * 2; inkStroke(g, at([[0, 0], [Math.cos(a) * 60, Math.sin(a) * 60], [Math.cos(a) * 118, Math.sin(a) * 118]], x, y, k), 21 * k, INK, 1); inkStroke(g, at([[0, 0], [Math.cos(a) * 60, Math.sin(a) * 60], [Math.cos(a) * 114, Math.sin(a) * 114]], x, y, k), 10 * k, 0xdfe6ff, 1); inkShape(g, at(ellipse(Math.cos(a) * 118, Math.sin(a) * 118, 17, 17, 16), x, y, k), { fill: 0xff3d8b, line: 5 * k }); }
}

/** `cave` has been drawn already; the steps outside of it cover it. */
export function drawGold(g: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time, state } = m;
  if (during(c, 0)) {
    // The nose from below, with one free hole of the size that is wanted
    wall(g, skin);
    const wob = Math.sin(time * 22) * m.jelly * 9;
    inkShape(g, smooth([[-330, 420], [-290, 230], [-130, 110], [0, 70], [130, 110], [290, 230], [330, 420], [230, 560], [0, 590], [-230, 560]], true, 8).map(([x, y]): Pt => [x + wob, y]), { fill: mix(skin, 0xff9a8a, 0.18), line: 13, shade: true, lit: 0.95 });
    // Bridge, wings and a shine make it a nose.
    inkStroke(g, [[-70, -200], [-96, -40], [-120, 84]], 15, shadeOf(skin, 0.35), 0.4);
    inkStroke(g, [[70, -200], [96, -40], [120, 84]], 15, shadeOf(skin, 0.35), 0.4);
    for (const s of [-1, 1]) inkStroke(g, [[s * 246, 300], [s * 268, 400], [s * 214, 500]], 13, shadeOf(skin, 0.4), 0.3);
    inkShape(g, smooth([[-22, 330], [22, 330], [30, 440], [16, 540], [-16, 540], [-30, 440]], true, 6), { fill: mix(skin, 0xff9a8a, 0.32), line: 0 });
    g.ellipse(-70, 210, 62, 34).fill({ color: 0xffffff, alpha: 0.5 });
    const r = holeOf(c.variant);
    // The other one is stopped up.
    inkShape(g, ellipse(150, 420, 74, 86, 32), { fill: shadeOf(skin, 0.6), line: 10 });
    booger(g, 2, 150, 424, 0.82, time);
    const pulse = 1 + Math.sin(time * 4) * 0.03;
    inkShape(g, ellipse(-140, 420, r * pulse, (r + 9) * pulse, 36), { fill: 0x3a1430, line: 10 });
    g.circle(-140, 420, r + 46 + Math.sin(time * 5) * 5).stroke({ color: INK, width: 13 }).circle(-140, 420, r + 46 + Math.sin(time * 5) * 5).stroke({ color: 0xffd21f, width: 7 });
    if (Math.sin(time * 3) > 0) inkShape(g, starPoly(-140, 420, 4, 19, 6, 0.3), { fill: 0xffd21f, line: 3.5 });
    return;
  }
  if (during(c, 4)) {
    wall(g, 0x7b5bd0);
    safe(g, VAULT.x, VAULT.y, 1, true, 0);
    // The door stands open beside it.
    inkShape(g, [[VAULT.x + 150, VAULT.y - 150], [VAULT.x + 214, VAULT.y - 190], [VAULT.x + 214, VAULT.y + 190], [VAULT.x + 150, VAULT.y + 150]], { fill: 0x8fa0e0, line: 9, shade: true, lit: 0.9 });
    const q = c.pieces[0]!;
    return nugget(g, q.x, q.y, 1.15, time, true);
  }
  if (during(c, 5) || c.solved) {
    wall(g, 0x7b5bd0);
    if (c.solved) for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2 + time * 0.3; g.poly([0, 420, Math.cos(a) * 1100, 420 + Math.sin(a) * 1100, Math.cos(a + 0.24) * 1100, 420 + Math.sin(a + 0.24) * 1100]).fill({ color: 0xffd21f, alpha: 0.28 }); }
    safe(g, 0, 420, 1.35, false, c.solved ? time * 0.6 : c.parts[0]! * Math.PI * 4);
    if (c.solved) { sparkles(g, 0, 420, time, 330); }
    return;
  }
  // Inside
  const { x: tx, y: ty, down } = state.tool;
  const pulling = during(c, 3);
  const done = CRUSTS.length;
  const out = past(c, 1) ? done + (past(c, 2) ? 1 : 0) : c.parts.filter((p) => p === 1).length;
  hanky(g, out);
  const far = pulling ? c.parts[0]! : 0;
  const [x, y] = [NUGGET.x + (NUGGET_OUT.x - NUGGET.x) * far, NUGGET.y + (NUGGET_OUT.y - NUGGET.y) * far + (pulling && down ? Math.sin(time * 34) * 4 : 0)];
  if (pulling) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + time * 0.5; g.poly([x, y, x + Math.cos(a) * 420, y + Math.sin(a) * 420, x + Math.cos(a + 0.26) * 420, y + Math.sin(a + 0.26) * 420]).fill({ color: 0xffd21f, alpha: 0.14 + far * 0.2 }); }
  nugget(g, x, y, 0.95 + far * 0.45, time, pulling);
  // What hangs at the nail is drawn with the finger, everything else sits where it always was.
  const load = c.target >= 0 && (during(c, 1) || during(c, 2)) ? c.target : -1;
  const digging = (i: number): number => (c.parts[i] ?? 0) / LOOSE;
  // The gold stays hidden until its own turn; only a corner glitters.
  if (during(c, 1)) crust(g, NUGGET.x, NUGGET.y, 1.04);
  const places = during(c, 1) ? CRUSTS : during(c, 2) ? [NUGGET] : [];
  // The same one the rules take: the nearest within reach.
  let scraped = -1;
  if (down && load < 0) places.forEach((p, i) => { const far = Math.hypot(tx - p.x, ty - p.y); if (c.parts[i]! < 1 && far <= (m.move?.reach ?? 112) && (scraped < 0 || far < Math.hypot(tx - places[scraped]!.x, ty - places[scraped]!.y))) scraped = i; });
  places.forEach((p, i) => {
    if (c.parts[i]! >= 1 || i === load) return;
    const near = scraped === i;
    const loose = digging(i);
    // It leans after the finger, more and more the looser it is.
    const [ox, oy] = near ? [(tx - p.x) * 0.34 * (0.25 + loose), (ty - p.y) * 0.34 * (0.25 + loose)] : [0, 0];
    const wob = near ? Math.sin(time * 30) * 4 * (0.3 + loose) : 0;
    if (during(c, 2)) crust(g, p.x + ox + wob, p.y + oy, 1.04 - loose * 0.2);
    else booger(g, i, p.x + ox + wob, p.y + oy, 1.08 - loose * 0.26, time);
    // Slime strings hold on to the wall.
    if (loose > 0.15) for (let n = 0; n < 3; n++) { const a = n * 2.1 + i; string(g, p.x + Math.cos(a) * 92, p.y + Math.sin(a) * 82, p.x + ox + Math.cos(a) * 52, p.y + oy + Math.sin(a) * 46, 11 * (1.1 - loose * 0.6)); }
  });
  if (past(c, 1) && !pulling && !during(c, 2)) return;
  // Dirt never goes away again: every bit of scraping leaves some.
  const grime = grimeOf(c);
  // How the finger stands: idle and straight, bent round what it scrapes, or hooked like the shovel of an excavator.
  const p = scraped >= 0 ? places[scraped]! : null;
  // Hooked behind the nugget as soon as it is taken
  const hooked = pulling && (far > 0 || (down && Math.hypot(tx - x, ty - y) < 120));
  const tip = hooked ? { x: x + 74, y: y - 34 } : down ? { x: tx, y: ty } : { x: 60 + Math.sin(time * 1.3) * 16, y: 640 + Math.sin(time * 1.9) * 12 };
  const aim = hooked ? Math.PI * 0.8 : load >= 0 ? (tip.x < HANKY.x ? Math.PI * 0.12 : Math.PI * 0.88) : p ? aimAt(tip, p) : -Math.PI / 2 + Math.sin(time * 1.6) * 0.12;
  if (load >= 0) {
    const home = places[load]!;
    const away = Math.hypot(tx - home.x, ty - home.y);
    if (away < 260) string(g, home.x, home.y, tx, ty, 13 * (1 - away / 260));
  }
  // Pictures for those who do not read: round and round, then over there.
  if (m.state.level === 'easy' || m.state.time < m.state.helpUntil) {
    const next = places.findIndex((_, i) => c.parts[i]! < 1);
    if (load >= 0) { const hop = Math.abs(Math.sin(time * 4)) * 18; inkShape(g, [[HANKY.x - 30, HANKY.y - 128 - hop], [HANKY.x + 30, HANKY.y - 128 - hop], [HANKY.x + 30, HANKY.y - 96 - hop], [HANKY.x + 54, HANKY.y - 96 - hop], [HANKY.x, HANKY.y - 52 - hop], [HANKY.x - 54, HANKY.y - 96 - hop], [HANKY.x - 30, HANKY.y - 96 - hop]], { fill: 0xffd21f, line: 7 }); }
    else if (scraped < 0 && next >= 0 && !pulling) { const { x: cx, y: cy } = places[next]!; const from = time * 2.4; const arc = Array.from({ length: 9 }, (_, i): Pt => [cx + Math.cos(from + i * 0.5) * 106, cy + Math.sin(from + i * 0.5) * 98]); inkStroke(g, arc, 24, INK, 0.3); inkStroke(g, arc, 13, 0xffffff, 0.3); }
  }
  digger(g, c.variant, tip, aim, down ? c.value * 0.6 : 0, grime, time, skin, () => { if (load < 0) return; const k = during(c, 2) ? 0.86 : 0.8; const [bx, by] = [tip.x + Math.cos(aim) * 22, tip.y + Math.sin(aim) * 22 + 20]; if (during(c, 2)) crust(g, bx, by, k); else booger(g, load, bx, by, k, time); });
}

/** A string of slime that gets thin in the middle. */
function string(g: Graphics, ax: number, ay: number, bx: number, by: number, w: number): void {
  if (w < 1.5) return;
  const mid: Pt = [(ax + bx) / 2, (ay + by) / 2 + 12];
  inkStroke(g, [[ax, ay], mid, [bx, by]], w + 7, INK, 0.5);
  inkStroke(g, [[ax, ay], mid, [bx, by]], w, 0xb6ec6a, 0.5);
}
/** The last crust over the gold only lets a corner through. */
function crust(g: Graphics, x: number, y: number, k: number): void {
  inkShape(g, at(smooth([[-96, 6], [-78, -56], [-16, -84], [34, -46], [22, -10], [78, 4], [92, 40], [52, 80], [-30, 84], [-82, 58]], true, 4), x - 6, y + 6, k), { fill: 0x8a9a3a, line: 9 * k, shade: true, lit: 0.9 });
  for (const [a, b] of [[-40, -20], [10, 40], [-30, 46]] as const) g.ellipse(x + a * k, y + b * k, 9 * k, 7 * k).fill(0x5f6f2a);
}
/** Where the excavator dumps its load. */
function hanky(g: Graphics, n: number): void {
  const { x, y } = HANKY;
  // A cloth with four corners, a blue border and creases
  inkShape(g, [[x - 118, y - 34], [x - 30, y - 46], [x + 40, y - 38], [x + 92, y - 56], [x + 86, y + 6], [x + 94, y + 66], [x + 10, y + 56], [x - 104, y + 72], [x - 110, y + 14]], { fill: 0xffffff, line: 8, shade: 0xc9d3f7, lit: 0.94 });
  inkStroke(g, [[x - 98, y - 20], [x - 26, y - 30], [x + 38, y - 22], [x + 74, y - 36]], 8, 0x57b8ff, 1);
  inkStroke(g, [[x - 88, y + 56], [x + 8, y + 40], [x + 76, y + 50]], 8, 0x57b8ff, 1);
  for (let i = 0; i < n; i++) booger(g, i, x - 58 + (i % 4) * 38, y + 10 - Math.floor(i / 4) * 30 - (i % 2) * 10, 0.32, 0);
}

/** Lengths from the knuckle to the tip. */
const BONES = [330, 260, 150] as const;
/** What the nail has gone through so far, 0 to 1; it only ever grows. */
export function grimeOf(c: ReadonlyCase): number {
  const all = CRUSTS.length + 1;
  if (past(c, 2)) return 1;
  const parts = c.parts.reduce((a, p) => a + (p >= 1 ? 1 : (p / LOOSE) * 0.7), 0);
  return during(c, 2) ? (CRUSTS.length + parts) / all : during(c, 1) ? parts / all : 0;
}
/** From the tip to what is scraped. The finger comes from below, so it never folds back over itself. */
export function aimAt(tip: { x: number; y: number }, p: { x: number; y: number }): number {
  const off = Math.atan2(p.x - tip.x, tip.y - p.y);
  return -Math.PI / 2 + Math.max(-1.6, Math.min(1.6, off));
}
/** Knuckle, both joints and the tip. `side` runs smoothly from -1 to 1: to which side the middle joint sticks out. */
export function jointsOf(tip: { x: number; y: number }, aim: number, side: number): [Pt, Pt, Pt, Pt] {
  const [l1, l2, l3] = BONES;
  const last: Pt = [tip.x - Math.cos(aim) * l3, tip.y - Math.sin(aim) * l3];
  // The hand stands to the left, away from the handkerchief, and pushes further in if the finger is too short.
  const bx = tip.x * 0.3 - 70;
  const reach = l1 + l2 - 34;
  const by = Math.min(1010, last[1] + Math.sqrt(Math.max(0, reach ** 2 - (last[0] - bx) ** 2)));
  const [dx, dy] = [last[0] - bx, last[1] - by];
  const d = Math.max(90, Math.min(reach, Math.hypot(dx, dy)));
  const bend = Math.acos(Math.max(-1, Math.min(1, (l1 ** 2 + d ** 2 - l2 ** 2) / (2 * l1 * d)))) * side;
  const base = Math.atan2(dy, dx) + bend;
  return [[bx, by], [bx + Math.cos(base) * l1, by + Math.sin(base) * l1], last, [tip.x, tip.y]];
}
let pose = { aim: -Math.PI / 2, at: 0, side: -1, to: -1, roll: 0 };
/** A finger with three joints: the tip goes where one touches, everything behind it follows and bends. */
function digger(g: Graphics, size: number, tip: { x: number; y: number }, aim: number, roll: number, grime: number, time: number, skin: number, load: () => void): void {
  // It turns, it does not jump; the middle joint changes sides only for a good reason.
  const dt = Math.max(0, Math.min(0.1, time - pose.at));
  const turn = Math.atan2(Math.sin(aim - pose.aim), Math.cos(aim - pose.aim));
  const to = Math.cos(aim) > 0.4 ? -1 : Math.cos(aim) < -0.4 ? 1 : pose.to;
  pose = { aim: pose.aim + turn * Math.min(1, dt * 11), at: time, to, side: pose.side + (to - pose.side) * Math.min(1, dt * 6), roll: pose.roll + (roll - pose.roll) * Math.min(1, dt * 9) };
  const a = pose.aim;
  const w = 24 + SIZES[size % 4]! * 0.62;
  const [[bx, by], elbow, last] = jointsOf(tip, a, pose.side);
  // A fist behind it: the back of the hand, three curled fingers side by side and a thumb laid across.
  const fist = by + 70;
  inkShape(g, wonkyBox(bx - w - 224, fist + 40, w * 2 + 250, 900, 60, 5), { fill: skin, line: 10, shade: true, lit: 0.96 });
  for (const n of [2, 1, 0]) {
    const [fx, fy] = [bx - w - 76 - n * 66, fist - 6 + n * 17];
    inkShape(g, wonkyBox(fx, fy, 74, 176, 26, 2), { fill: skin, line: 9, shade: true, lit: 0.93 });
    for (const q of [52, 66]) inkStroke(g, [[fx + 16, fy + q], [fx + 37, fy + q + 5], [fx + 58, fy + q]], 5, shadeOf(skin, 0.45), 0.2);
  }
  const thumb: Pt[] = [[bx + w + 6, fist + 250], [bx + w * 0.2, fist + 178], [bx - w - 96, fist + 164]];
  inkStroke(g, thumb, 88, INK, 1);
  inkStroke(g, thumb, 70, skin, 1);
  inkShape(g, ellipse(bx - w - 104, fist + 160, 27, 21, 20), { fill: mix(skin, 0xffffff, 0.55), line: 5 });
  const joints: Pt[] = [[bx, by + 150], [bx, by], elbow, last, [tip.x, tip.y]];
  const widths = [w * 2.3, w * 2.2, w * 2.05, w * 1.8];
  const bone = (i: number, extra: number, fill: number): void => { const [p, q] = [joints[i]!, joints[i + 1]!]; g.moveTo(p[0], p[1]).lineTo(q[0], q[1]).stroke({ color: fill, width: widths[i]! + extra, cap: 'round' }); };
  for (let i = 0; i < 4; i++) bone(i, 18, INK);
  for (let i = 0; i < 4; i++) bone(i, 0, skin);
  // Creases on the inside of every joint
  for (const [i, k] of [[1, 0.95], [2, 0.9], [3, 0.8]] as const) {
    const [p, q, r] = [joints[i - 1]!, joints[i]!, joints[i + 1]!];
    const n = Math.atan2((r[1] - p[1]), (r[0] - p[0])) + Math.PI / 2;
    for (const o of [-9, 9]) { const [cx, cy] = [q[0] + Math.cos(n - Math.PI / 2) * o, q[1] + Math.sin(n - Math.PI / 2) * o]; inkStroke(g, [[cx - Math.cos(n) * w * 0.55 * k, cy - Math.sin(n) * w * 0.55 * k], [cx + 3, cy], [cx + Math.cos(n) * w * 0.55 * k, cy + Math.sin(n) * w * 0.55 * k]], 6, shadeOf(skin, 0.45), 0.2); }
  }
  load();
  // Everything at the tip turns with it: nail, dirt and slime.
  const local = (u: number, v: number): Pt => [tip.x + Math.cos(a) * u - Math.sin(a) * v, tip.y + Math.sin(a) * u + Math.cos(a) * v];
  // The finger rolls: the nail wanders to one side, gets narrow and comes back on the other.
  const [show, shift] = [Math.cos(pose.roll), Math.sin(pose.roll) * w * 0.62];
  if (show > 0.12) {
    const n = (u: number, v: number): Pt => local(u, v * show + shift);
    inkShape(g, smooth([n(w * 0.72, 0), n(w * 0.5, w * 0.52), n(-w * 0.35, w * 0.6), n(-w * 0.75, 0), n(-w * 0.35, -w * 0.6), n(w * 0.5, -w * 0.52)], true, 5), { fill: mix(mix(skin, 0xffffff, 0.6), 0x8a9a3a, grime * 0.75), line: 6, shade: true, lit: 0.88 });
    // The black rim grows, then come lumps and strings.
    if (grime > 0.03) inkStroke(g, [n(w * 0.36, w * 0.5), n(w * 0.78, 0), n(w * 0.36, -w * 0.5)], (7 + grime * 17) * Math.max(0.5, show), mix(0x6b5a2a, 0x4f5f1a, grime), 0.5);
  } else for (const o of [-0.3, 0, 0.3]) inkStroke(g, [local(w * (0.5 + o * 0.5), -w * 0.42), local(w * (0.62 + o * 0.5), 0), local(w * (0.5 + o * 0.5), w * 0.42)], 5, shadeOf(skin, 0.4), 0.2);
  const lumps = Math.round(grime * 9);
  for (let i = 0; i < lumps; i++) { const [px, py] = local(w * (0.55 - (i % 5) * 0.42), w * (i % 2 ? 0.72 : -0.72) * (0.7 + (i % 3) * 0.16)); inkShape(g, ellipse(px, py, 10 + (i % 3) * 5, 9 + (i % 2) * 5, 14), { fill: BOOGERS[i % 5]!, line: 4, shade: true, lit: 0.84 }); }
  for (let i = 0; i < Math.ceil(grime * 4 - 0.2); i++) {
    const [px, py] = local(w * (0.5 - i * 0.55), w * 0.5 * (i % 2 ? 1 : -1));
    const long = 26 + grime * 58 + Math.sin(time * 2.2 + i * 1.7) * 16;
    string(g, px, py, px + Math.sin(time * 1.5 + i) * 7, py + long, 9);
    inkShape(g, ellipse(px + Math.sin(time * 1.5 + i) * 7, py + long + 6, 9, 11, 14), { fill: 0xb6ec6a, line: 4 });
  }
}
