import { type Container, Graphics } from 'pixi.js';
import { type ReadonlyRaceState, pieceAt } from '../core/race';
import { PIECE, type Section, TUBE } from '../core/race-track';
import { INK, mix } from './ink';

/** Bigger is a longer lens. */
const FOCUS = 520;
/** So far behind the ball is the eye. */
export const BEHIND = 13;
const NEAREST = 2.2;
const BAND = 4;
/** Bands of the wall. */
const BANDS = 46;
const SIDES = 24;
/** How strongly bends show. */
const BEND = 0.0105;
/** Middle of the tunnel on the screen. */
export const MIDDLE = 450;
export const SIGHT = BANDS * BAND;
/** So far the light moves on the screen for one unit across, if the eye follows it by this share. */
export const reachOf = (lead: number): number => ((TUBE * FOCUS) / BEHIND) * (1 - lead);

const DEEP = 0x2b0b33;
const WALLS: Record<Section, { wall: number; alt: number; fold: number; spot: number }> = {
  colon: { wall: 0xff8c9e, alt: 0xff9fae, fold: 0xc8486f, spot: 0xffc0c6 },
  gut: { wall: 0xffab6b, alt: 0xffbb83, fold: 0xd0632f, spot: 0xffd9a8 },
  stomach: { wall: 0xc9d84a, alt: 0xb6c63a, fold: 0x7c8f1e, spot: 0xeef38a },
  gullet: { wall: 0xe06bb0, alt: 0xea80bf, fold: 0xa03482, spot: 0xffb4de },
};

/** How wide the tunnel is drawn at a place; never narrower than it drives. */
function wide(section: Section, z: number, angle: number): number {
  switch (section) {
    case 'colon': return 1.02 + 0.13 * Math.abs(Math.sin((z / 24) * Math.PI)) + 0.03 * Math.cos(angle * 3);
    case 'gut': return 1.02 + 0.06 * Math.abs(Math.sin((z / 12) * Math.PI));
    case 'stomach': return 1.12 + 0.07 * Math.sin(angle * 5 + z * 0.07) + 0.05 * Math.sin(z * 0.11);
    case 'gullet': return 1.01 + 0.025 * Math.cos(angle * 6);
  }
}
const foldEvery: Record<Section, number> = { colon: 6, gut: 3, stomach: 9, gullet: 12 };

/** Above 0 if the three points go round like the sides of a ring. */
const turn = (a: readonly [number, number], b: readonly [number, number], c: readonly [number, number]): number => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

export interface Projection {
  x: number;
  y: number;
  /** Pixels per unit of the tunnel's half width. */
  scale: number;
  /** Units in front of the eye. */
  depth: number;
}

/** The tunnel as rings behind each other, painted from far to near. Plain shapes, so it also runs where there is no WebGL. */
export class Tunnel {
  private readonly wall = new Graphics();
  /** Where the middle of the tunnel is, `BAND` units apart, seen from the eye. */
  private readonly middles: { z: number; x: number; y: number }[] = [];
  private track: ReadonlyRaceState['track'] | null = null;
  private eye = { x: 0, y: 0, z: 0 };

  constructor(parent: Container) {
    parent.addChild(this.wall);
  }

  /** `eyeX` and `eyeY` say how far the eye follows the ball. */
  update(state: ReadonlyRaceState, eyeZ: number, eyeX: number, eyeY: number): void {
    const { track } = state;
    this.eye = { x: eyeX * TUBE, y: eyeY * TUBE, z: eyeZ };
    const first = Math.floor((eyeZ + NEAREST) / BAND);
    this.middles.length = 0;
    this.track = track;
    for (let k = 0; k <= BANDS; k++) this.middles.push({ z: (first + k) * BAND, ...this.middleAt((first + k) * BAND) });
    const g = this.wall.clear();
    // Far away it is dark.
    const end = this.ring(BANDS, 1, track);
    g.poly(end.flat()).fill(DEEP);
    for (let k = BANDS - 1; k >= 0; k--) {
      const near = this.middles[k]!;
      if (this.middles[k + 1]!.z <= -4 || near.z >= track.length) continue;
      const { section } = pieceAt(track, near.z + 1);
      const { wall, alt, fold, spot } = WALLS[section];
      const every = foldEvery[section];
      const index = first + k;
      const folded = ((index % every) + every) % every === 0;
      // By distance and not by number, or the colours would jump with every new band.
      const dark = Math.min(1, (Math.max(0, near.z - eyeZ) / (SIGHT - BAND * 2)) ** 0.62 * 1.04);
      const dim = (color: number): number => mix(color, DEEP, dark);
      const outer = this.ring(k, 1.004, track);
      const inner = this.ring(k + 1, 0.985, track);
      // In a bend the far ring sticks out of the near one. As one shape that would be filled wrongly.
      const crossed = outer.map((a, i) => {
        const [b, c, d] = [outer[(i + 1) % SIDES]!, inner[(i + 1) % SIDES]!, inner[i]!];
        return turn(a, b, c) <= 0 || turn(a, c, d) <= 0;
      });
      const patch = (from: number, to: number, color: number): void => {
        if (crossed.slice(from, to).includes(true)) {
          for (let i = from; i < to; i++) {
            const [a, b, c, d] = [outer[i]!, outer[(i + 1) % SIDES]!, inner[(i + 1) % SIDES]!, inner[i]!];
            for (const [p, q, r] of [[a, b, c], [a, c, d]] as const) if (Math.abs(turn(p, q, r)) > 0.01) g.poly([...p, ...q, ...r]).fill(color);
          }
          return;
        }
        const points: number[] = [];
        for (let i = from; i <= to; i++) points.push(...outer[i % SIDES]!);
        for (let i = to; i >= from; i--) points.push(...inner[i % SIDES]!);
        g.poly(points).fill(color);
      };
      const base = dim(folded ? fold : wall);
      patch(0, SIDES / 2, base);
      patch(SIDES / 2, SIDES, base);
      const stripe = dim(folded ? mix(fold, INK, 0.16) : alt);
      for (let i = 0; i < SIDES; i += 4) patch(i, i + 2, stripe);
      if (section === 'gullet') for (let i = 1; i < SIDES; i += 4) patch(i, i + 1, dim(fold));
      if (folded) g.poly(outer.flat()).stroke({ color: dim(INK), width: Math.min(16, 150 / Math.max(9, near.z - eyeZ)) + 1 });
      else if (k < 26 && index % 2) for (let i = 0; i < 3; i++) {
        // Dots on the wall show how fast it goes.
        const a = ((index * 7 + i * 9) % SIDES + SIDES) % SIDES;
        const [p, q] = [outer[a]!, inner[a]!];
        const size = (TUBE * FOCUS * 0.05) / Math.max(4, near.z + 2 - eyeZ);
        g.ellipse((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, size * 1.2, size).fill(dim(spot));
      }
    }
  }

  private ring(k: number, more: number, track: ReadonlyRaceState['track']): [number, number][] {
    const m = this.middles[k]!;
    const zoom = FOCUS / Math.max(NEAREST * 0.6, m.z - this.eye.z);
    // Where two sections meet both have the same ring, so there is no gap.
    const [before, after] = [pieceAt(track, m.z - 1).section, pieceAt(track, m.z + 1).section];
    return Array.from({ length: SIDES }, (_, i) => {
      const angle = (i / SIDES) * Math.PI * 2;
      const r = ((wide(before, m.z, angle) + wide(after, m.z, angle)) / 2) * TUBE * more;
      return [(m.x + Math.cos(angle) * r - this.eye.x) * zoom, MIDDLE + (m.y + Math.sin(angle) * r - this.eye.y) * zoom];
    });
  }

  /** Where something in the tunnel is on the screen; null behind the eye or too far away. */
  project(z: number, x: number, y: number): Projection | null {
    const depth = z - this.eye.z;
    if (depth < NEAREST * 0.8 || depth > SIGHT) return null;
    const at = this.middleAt(z);
    const zoom = FOCUS / depth;
    return { x: (at.x + x * TUBE - this.eye.x) * zoom, y: MIDDLE + (at.y + y * TUBE - this.eye.y) * zoom, scale: TUBE * zoom, depth };
  }

  /** How far the bends have moved the tunnel aside. Up to the ball everything is straight, so what one steers is what one sees. */
  private middleAt(z: number): { x: number; y: number } {
    const from = this.eye.z + BEHIND;
    let [x, y] = [0, 0];
    // Every piece adds its share exactly, so nothing jumps however the eye moves.
    for (let a = from; a < z && this.track; ) {
      const b = Math.min(z, (Math.floor(a / PIECE + 1e-9) + 1) * PIECE);
      const { bendX, bendY } = pieceAt(this.track, (a + b) / 2);
      const share = (((z - a) ** 2 - (z - b) ** 2) / 2) * BEND;
      x += bendX * share;
      y += bendY * share;
      a = b;
    }
    return { x, y };
  }

  /** Whether the wall of a bend hides this point. */
  hidden(p: Projection): boolean {
    return this.middles.some((m) => {
      const depth = m.z - this.eye.z;
      if (depth >= p.depth || depth < BEHIND) return false;
      const zoom = FOCUS / depth;
      return Math.hypot(p.x - (m.x - this.eye.x) * zoom, p.y - MIDDLE - (m.y - this.eye.y) * zoom) > TUBE * 1.08 * zoom;
    });
  }
}
