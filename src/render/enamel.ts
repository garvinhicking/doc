import type { Graphics } from 'pixi.js';
import { type Look, isChild } from '../core/look';
import { type Pt, flat, inkStroke, mix } from './ink';

/** How the teeth of one person look close up: everybody has their own. */
export interface Enamel {
  /** 0.25 hardly any structure, 1 a lot of character. */
  strength: number;
  /** Colour at the neck of the tooth and at the biting edge. */
  neck: number;
  edge: number;
  seed: number;
}
const NECKS = [0xf2c25e, 0xe6a650, 0xdcb27c, 0xcfa676, 0xf0a277] as const;
const EDGES = [0x9fb6ef, 0xa9c4ea, 0xb7b3e6, 0x9cc7e6] as const;

/** Follows from the looks alone, so nothing has to be drawn by lot for it. */
export function enamelOf(look: Look): Enamel {
  let seed = 17;
  for (const v of [look.skin, look.hairColor, look.eyeColor, look.background]) seed = (Math.imul(seed, 31) + v) >>> 0;
  const luck = (seed % 1000) / 1000;
  // Milk teeth are smooth and white.
  const strength = isChild(look.kind) ? 0.15 + luck * 0.4 : 0.35 + luck * 0.65;
  return { strength, neck: NECKS[seed % NECKS.length]!, edge: EDGES[(seed >>> 4) % EDGES.length]!, seed: seed % 9973 };
}

/**
 * Roundness, soft colours and fine structures on top of a drawn tooth. `x` and `y` are half its size, `f` is 1 if the gum
 * is at the top. `close` is the view through the loupe, where every detail can be seen.
 */
export function drawEnamel(g: Graphics, x: number, y: number, f: number, { strength, neck, edge, seed }: Enamel, close = false, index = 0): void {
  const n = seed + index * 101;
  const luck = (i: number): number => { const v = Math.sin(n * 12.9898 + i * 78.233) * 43758.5453; return v - Math.floor(v); };
  /** Half the width of the tooth at this height, a little inside its outline; `b` runs from -1 at the gum to 1. */
  const wide = (b: number): number => x * 0.9 * (1 - Math.abs(b) ** 3.4) ** 0.31;
  const across = (from: number, to: number, bend: number): Pt[] => {
    const top: Pt[] = [];
    const low: Pt[] = [];
    for (let i = 0; i <= 10; i++) {
      const a = i / 5 - 1;
      const dip = bend * (1 - a * a);
      top.push([a * wide(from), (from * y + dip) * f]);
      low.push([a * wide(to), (to * y + dip) * f]);
    }
    return [...top, ...low.reverse()];
  };
  const bands = close ? 9 : 4;
  // Warm at the neck, cool and glassy at the biting edge; many thin layers make it soft.
  for (let i = 0; i < bands; i++) {
    const k = i / bands;
    g.poly(flat(across(-0.95, -0.12 - k * 0.72, y * 0.07))).fill({ color: neck, alpha: ((close ? 0.95 : 1.5) * strength) / bands });
    g.poly(flat(across(0.5 + k * 0.38, 0.95, -y * 0.03))).fill({ color: edge, alpha: ((close ? 1 : 1.5) * strength) / bands });
  }
  // The side away from the light, and a cold gleam at its very edge.
  const side = (from: number, to: number): Pt[] => {
    const out: Pt[] = [];
    for (let i = 0; i <= 10; i++) { const b = -0.84 + i * 0.168; out.push([wide(b) * from, b * y * f]); }
    for (let i = 10; i >= 0; i--) { const b = -0.84 + i * 0.168; out.push([wide(b) * (to + Math.abs(b) * (from - to) * 0.7), b * y * f]); }
    return out;
  };
  const round = close ? 6 : 3;
  for (let i = 0; i < round; i++) g.poly(flat(side(1, 0.9 - (i / round) * 0.42))).fill({ color: 0x7f86c4, alpha: ((close ? 0.36 : 0.6) + strength * 0.3) / round });
  // Two shallow furrows from the neck to the three little hills of the edge.
  const line = close ? 9 : 3.6;
  for (const a of [-0.3, 0.28]) {
    const s = a + (luck(1) - 0.5) * 0.1;
    const path = (shift: number): Pt[] => [[s * x * 0.8 + shift, -0.42 * y * f], [s * x + shift, 0.12 * y * f], [s * x * 1.08 + shift, 0.74 * y * f]];
    for (const [w, shift, color, alpha] of [[line, 0, 0x9d9ac4, close ? 0.26 : 0.55], [line * 0.6, -line * 0.7, 0xffffff, 0.7]] as const) g.moveTo(...path(shift)[0]!).quadraticCurveTo(...path(shift)[1]!, ...path(shift)[2]!).stroke({ color, width: w, alpha: alpha * (0.35 + strength * 0.65), cap: 'round' });
  }
  if (!close) {
    if (strength > 0.55) g.circle((luck(2) - 0.5) * x, (luck(3) - 0.3) * y * 0.8, 2.6).fill({ color: 0xffffff, alpha: 0.8 });
    return;
  }
  // Growth lines, like the rings of a tree.
  for (let i = 0; i < 15; i++) {
    const b = -0.8 + i * 0.075 + luck(i + 10) * 0.02;
    const w = wide(b) * (0.82 + luck(i + 30) * 0.12);
    g.moveTo(-w, (b * y + 2) * f).quadraticCurveTo(0, (b * y + 20) * f, w, (b * y + 2) * f).stroke({ color: mix(neck, 0x8a7fc0, 0.45), width: 2.6, alpha: (0.08 + 0.42 * strength) * (1 - i / 19) });
  }
  // Pores, milky clouds and a few hair cracks.
  for (let i = 0; i < 46 * strength; i++) {
    const b = luck(i + 50) * 1.6 - 0.8;
    g.circle((luck(i + 120) * 2 - 1) * wide(b) * 0.9, b * y * f, 1.6 + luck(i + 200) * 2.2).fill({ color: i % 3 ? 0xffffff : mix(neck, 0x7d6aa0, 0.4), alpha: 0.5 });
  }
  for (let i = 0; i < 3 + strength * 3; i++) {
    const b = luck(i + 300) * 1.3 - 0.5;
    const [cx, cy, r] = [(luck(i + 320) * 2 - 1) * wide(b) * 0.7, b * y * f, 12 + luck(i + 340) * 20];
    for (const k of [1, 0.66, 0.36]) g.ellipse(cx, cy, r * k * 1.3, r * k).fill({ color: 0xffffff, alpha: 0.26 });
  }
  for (let i = 0; i < Math.round(strength * 3.4) - 1; i++) {
    const at = (luck(i + 400) * 2 - 1) * x * 0.62;
    const from = 0.1 + luck(i + 410) * 0.3;
    inkStroke(g, [0, 1, 2, 3, 4].map((k): Pt => [at + (luck(i * 7 + k + 420) - 0.5) * 16, (from + k * 0.14) * y * f]), 4, mix(edge, 0x6a5f96, 0.45), 0.2);
  }
  // Light through the thin edge.
  g.poly(flat(across(0.84, 0.95, -y * 0.02))).fill({ color: 0xffffff, alpha: 0.35 });
}
