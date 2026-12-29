import type { Graphics } from 'pixi.js';
import { type ReadonlyCase, SURF_EXACT, surfOff } from '../core/clinic';
import { SEA, SEA_HALF } from '../core/ent';
import { sparkles } from './clinic-draw';
import type { Moment } from './clinic-scene';
import { INK, type Pt, ellipse, flat, inkShape, inkStroke, smooth, starPoly } from './ink';

/** The sea in the ear: a pale wave is the tone somebody hears, the bright one carries the surfer. */
const LINE = 470;
/** From the place of the finger to the wave: right is faster, up is higher. */
const speedOf = (x: number): number => 0.5 + (x - SEA.x) / SEA_HALF.x / 2;
const heightOf = (y: number): number => 0.5 - (y - SEA.y) / SEA_HALF.y / 2;
const wave = (speed: number, height: number, x: number, phase: number): number => LINE - Math.sin((x / 1000) * (5 + speed * 22) + phase) * (24 + height * 150);

/** How far both waves have run. */
const tide = { mine: 0, goal: 0, at: 0 };

/** What is still missing, in words. */
export function surfHint(c: ReadonlyCase, level: 'easy' | 'tricky', down = true): string {
  if (c.solved || c.pieces.length < 2) return '';
  const { x, y } = surfOff(c.pieces, SEA_HALF);
  const near = SURF_EXACT[level] * (c.parts[0]! > 0 ? 1.3 : 1);
  const speed = Math.abs(x) < near ? '' : x < 0 ? 'schneller (nach rechts)' : 'langsamer (nach links)';
  const height = Math.abs(y) < near ? '' : y > 0 ? 'höher (nach oben)' : 'tiefer (nach unten)';
  if (!speed && !height) return down ? 'Genau der Ton! Fünf Sekunden halten!' : 'Das war er! Leg den Finger wieder hin und halt ihn.';
  return speed && height ? `Reite ${speed} und ${height}!` : `Fast! Nur noch ${speed || height}.`;
}

export function drawSurf(g: Graphics, front: Graphics, c: ReadonlyCase, m: Moment, skin: number): void {
  const { time } = m;
  m.still('sea', (b) => {
    b.rect(-1500, -200, 3000, 1500).fill(0xffd9a0);
    for (let i = 0; i < 9; i++) b.poly([0, 300, Math.cos(-0.2 - i * 0.34) * 1700, 300 + Math.sin(-0.2 - i * 0.34) * 1700, Math.cos(-0.36 - i * 0.34) * 1700, 300 + Math.sin(-0.36 - i * 0.34) * 1700]).fill({ color: 0xffc06a, alpha: 0.6 });
    inkShape(b, ellipse(0, 300, 128, 128, 44), { fill: 0xff8a5a, line: 10, shade: true, lit: 0.92 });
  });
  const [now, goal] = c.pieces.length > 1 ? c.pieces as [{ x: number; y: number }, { x: number; y: number }] : [SEA, SEA];
  const hold = c.solved ? 1 : c.parts[0] ?? 0;
  const [s1, h1] = [speedOf(now.x), heightOf(now.y)];
  const [s2, h2] = [speedOf(goal.x), heightOf(goal.y)];
  // Both waves really run: faster ones cross the ear faster, not only closer together.
  const dt = Math.max(0, Math.min(0.1, time - tide.at)) * (m.calm ? 0.5 : 1);
  const rate = (speed: number): number => ((5 + speed * 22) / 1000) * (110 + speed * 190);
  tide.at = time;
  tide.goal -= rate(s2) * dt;
  tide.mine -= rate(s1) * dt;
  // At the same speed they fall into step.
  if (Math.abs(s1 - s2) < 0.08) { const lag = Math.atan2(Math.sin(tide.goal - tide.mine), Math.cos(tide.goal - tide.mine)); tide.mine += lag * Math.min(1, dt * 5); }
  const xs = Array.from({ length: 101 }, (_, i) => -1500 + i * 30);
  // The wanted wave, pale and dotted with little ears of its own
  if (!c.solved) {
    const line = xs.map((x): Pt => [x, wave(s2, h2, x, tide.goal)]);
    // It lights up while its tone is to be heard.
    const sounding = Math.floor(m.state.time / 0.42) % 2 === 1;
    inkStroke(g, line, sounding ? 62 : 52, sounding ? 0xfff3b0 : 0xffffff, 1);
    inkStroke(g, line, 36, hold > 0 ? 0xbdf5c4 : 0xe6d2ff, 1);
  }
  const mine = xs.map((x): Pt => [x, wave(s1, h1, x, tide.mine)]);
  g.poly(flat([...mine, [1500, 1300], [-1500, 1300]])).fill({ color: 0x2f9bff, alpha: 0.72 });
  inkStroke(g, mine, 22, INK, 1);
  inkStroke(g, mine, 12, hold > 0 ? 0x3fdc5a : 0xeaffff, 1);
  for (let i = 0; i < 7; i++) { const x = -600 + i * 200 + Math.sin(time + i) * 20; inkStroke(g, [[x - 34, 690 + (i % 3) * 46], [x, 680 + (i % 3) * 46], [x + 34, 690 + (i % 3) * 46]], 9, 0xffffff, 0.3); }
  // The surfer leans with the wave.
  const y = wave(s1, h1, 0, tide.mine);
  const lean = Math.atan2(wave(s1, h1, 34, tide.mine) - wave(s1, h1, -34, tide.mine), 68) * 0.8;
  const d = (points: readonly Pt[]): Pt[] => points.map(([a, b]): Pt => [a * Math.cos(lean) - b * Math.sin(lean), y - 16 + a * Math.sin(lean) + b * Math.cos(lean)]);
  const arms = Math.sin(time * 6) * 12;
  inkShape(g, d(smooth([[-112, -6], [-60, 10], [60, 10], [124, -22], [64, -10], [-60, -12]], true, 5)), { fill: 0xff3d8b, line: 8, shade: true, lit: 0.88 });
  for (const s of [-1, 1]) { inkStroke(g, d([[s * 12, -70], [s * 34, -44], [s * 30, -14]]), 27, INK, 1); inkStroke(g, d([[s * 12, -70], [s * 34, -44], [s * 30, -14]]), 15, skin, 1); }
  inkShape(g, d(smooth([[-26, -72], [26, -72], [30, -130], [-30, -130]], true, 4)), { fill: 0xffd21f, line: 7, shade: true, lit: 0.88 });
  for (const s of [-1, 1]) { inkStroke(g, d([[s * 24, -122], [s * 62, -128 - arms * s], [s * 92, -146 + arms * s]]), 23, INK, 1); inkStroke(g, d([[s * 24, -122], [s * 62, -128 - arms * s], [s * 92, -146 + arms * s]]), 12, skin, 1); }
  // An ear for a head: it is the one that has to find the tone.
  inkShape(g, d(smooth([[-24, -136], [-42, -178], [-28, -222], [10, -236], [42, -208], [38, -172], [16, -138]], true, 6)), { fill: skin, line: 8, shade: true, lit: 0.9 });
  inkStroke(g, d([[-12, -206], [10, -216], [24, -194], [8, -178]]), 7, INK, 0.4);
  for (const s of [-1, 1]) for (const [[x, q]] of [d([[s * 11 - 4, -186]])] as [Pt][]) g.circle(x, q, 7).fill(0xffffff).stroke({ color: INK, width: 3.5 }).circle(x + 2, q, 3).fill(INK);
  if (c.solved) return void sparkles(front, 0, 330, time, 330);
  // The ring that runs for five seconds
  const [rx, ry] = [0, 160];
  inkShape(front, ellipse(rx, ry, 62, 62, 36), { fill: 0xffffff, line: 8 });
  if (hold > 0) { front.beginPath().arc(rx, ry, 48, -Math.PI / 2, -Math.PI / 2 + hold * Math.PI * 2).stroke({ color: 0x3fdc5a, width: 19 }); }
  const left = Math.ceil((1 - hold) * 5);
  for (let i = 0; i < left; i++) { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2; front.circle(rx + Math.cos(a) * 22, ry + Math.sin(a) * 22, 7).fill(hold > 0 ? 0x3fdc5a : 0xb9c5f5); }
  // Four arrows round the finger's field; the ones that help are bright.
  const off = surfOff(c.pieces, SEA_HALF);
  const near = SURF_EXACT[m.state.level];
  const arrow = (x: number, q: number, a: number, on: boolean): void => {
    const p = (points: readonly Pt[]): Pt[] => points.map(([u, v]): Pt => [x + u * Math.cos(a) - v * Math.sin(a), q + u * Math.sin(a) + v * Math.cos(a)]);
    const k = on ? 1 + Math.sin(time * 6) * 0.14 : 0.8;
    inkShape(front, p([[34 * k, 0], [-14 * k, -30 * k], [-14 * k, 30 * k]]), { fill: on ? 0xffd21f : 0xffffff, line: 7 });
  };
  const lit = m.state.level === 'easy' || m.state.time < m.state.helpUntil;
  arrow(338, SEA.y, 0, lit && off.x < -near);
  arrow(-338, SEA.y, Math.PI, lit && off.x > near);
  arrow(0, 262, -Math.PI / 2, lit && off.y > near);
  arrow(0, 716, Math.PI / 2, lit && off.y < -near);
  snail(front, -330, SEA.y + 92);
  hare(front, 330, SEA.y + 92);
  if (hold > 0) for (let i = 0; i < 3; i++) inkShape(front, starPoly(-120 + i * 120, 90 + Math.sin(time * 5 + i) * 12, 5, 17, 8, i), { fill: 0xffd21f, line: 4 });
}

/** Slow on the left, fast on the right. */
function snail(g: Graphics, x: number, y: number): void {
  inkStroke(g, [[x - 40, y + 24], [x, y + 28], [x + 34, y + 22], [x + 44, y - 8]], 21, INK, 0.7);
  inkStroke(g, [[x - 40, y + 24], [x, y + 28], [x + 34, y + 22], [x + 44, y - 8]], 10, 0xffe0a0, 0.7);
  inkShape(g, ellipse(x - 6, y, 29, 27, 24), { fill: 0xff8ac6, line: 6, shade: true, lit: 0.88 });
  g.moveTo(x - 6, y).arc(x - 2, y, 10, Math.PI, Math.PI * 2.5).stroke({ color: INK, width: 5 });
  for (const s of [0, 1]) inkStroke(g, [[x + 42 + s * 6, y - 10], [x + 42 + s * 14, y - 24], [x + 42 + s * 18, y - 32]], 5, INK, 0.7);
}
function hare(g: Graphics, x: number, y: number): void {
  for (const s of [0, 1]) inkShape(g, ellipse(x - 4 - s * 16, y - 34, 9, 25, 16), { fill: 0xffffff, line: 5, shade: 0xc9d3f7, lit: 0.88 });
  inkShape(g, ellipse(x, y, 32, 27, 24), { fill: 0xffffff, line: 6, shade: 0xc9d3f7, lit: 0.9 });
  g.circle(x + 12, y - 6, 5).fill(INK);
  inkShape(g, ellipse(x + 30, y + 4, 7, 6, 12), { fill: 0xff8ac6, line: 4 });
  for (let i = 0; i < 3; i++) inkStroke(g, [[x - 44, y - 12 + i * 14], [x - 58, y - 11 + i * 14], [x - 70 + i * 6, y - 12 + i * 14]], 6, INK, 0.4);
}
