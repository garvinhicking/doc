import type { Rng } from './rng';

export const KINDS = ['boy', 'girl', 'man', 'woman'] as const;
export const HAIR_STYLES = {
  boy: ['spikes', 'mop', 'curls'],
  girl: ['pigtails', 'bob', 'curls'],
  man: ['quiff', 'spikes', 'bald'],
  woman: ['beehive', 'bob', 'curls'],
} as const;
export const SKINS = [0xffd9b8, 0xf6b98a, 0xd98e5a, 0xa8653a, 0x74432a, 0xffc7a6] as const;
export const HAIR_COLORS = [0x2b1a3d, 0x7a3b1d, 0xffc21a, 0xff6a1f, 0x18c5b5, 0xff4fa0, 0xe9e4f5] as const;
export const EYE_COLORS = [0x2f9bff, 0x2fbf5b, 0x8a5a2b, 0x9b59f0, 0xe08a1e] as const;
export const BACKGROUNDS = [0x19d3b0, 0xffc21a, 0xff6fae, 0x57b8ff, 0xa5e52d, 0xff8a3d, 0xb18cff] as const;

export const EYE_SHAPES = ['round', 'tall', 'flat', 'droopy'] as const;
export const BROW_SHAPES = ['arch', 'bushy', 'zigzag', 'thin', 'mono'] as const;
export const TOOTH_SHAPES = ['normal', 'square', 'pointy', 'crooked', 'gappy'] as const;
export const EARRINGS = ['none', 'hoop', 'star', 'tooth'] as const;
export const BEARDS = ['none', 'mustache', 'goatee', 'handlebar', 'sideburns'] as const;
export const NECKLACES = ['none', 'pearls', 'gold', 'candy'] as const;
export const PIERCINGS = ['none', 'nose', 'brow'] as const;
export const EYE_SHADOWS = [0x18c5b5, 0xb14dff, 0xff4fa0, 0x3a7bff] as const;
export const LIPSTICKS = [0xe8174f, 0xb0189a, 0xff5a1f, 0x5a1a8a] as const;

export interface Makeup {
  eyeShadow: number;
  lipstick: number;
}

/** Head distortion. Everything above the mouth leans, so mouth and teeth stay where the rules expect them. */
export interface Shape {
  /** Sideways shift per unit above LEAN_LINE. */
  lean: number;
  topWidth: number;
  topHeight: number;
  jaw: number;
  /** Sizes of left and right eye. */
  eyes: readonly [number, number];
  ears: readonly [number, number];
  nose: number;
}
export const LEAN_LINE = 500;
export const MAX_LEAN = 0.13;

export type Kind = (typeof KINDS)[number];
export type HairStyle = (typeof HAIR_STYLES)[Kind][number];

export interface Look {
  kind: Kind;
  hair: HairStyle;
  skin: number;
  hairColor: number;
  eyeColor: number;
  eyeShape: (typeof EYE_SHAPES)[number];
  brows: (typeof BROW_SHAPES)[number];
  browColor: number;
  teeth: (typeof TOOTH_SHAPES)[number];
  earrings: (typeof EARRINGS)[number];
  beard: (typeof BEARDS)[number];
  necklace: (typeof NECKLACES)[number];
  piercing: (typeof PIERCINGS)[number];
  makeup: Makeup | null;
  shape: Shape;
  background: number;
}

function pickOther<T>(rng: Rng, items: readonly T[], previous: T | undefined): T {
  return rng.pick(items.filter((i) => i !== previous));
}

export const isChild = (kind: Kind): boolean => kind === 'boy' || kind === 'girl';

/** Hair must stand out from the background. */
export const MIN_CONTRAST = 90;
export const colorDistance = (a: number, b: number): number =>
  Math.hypot(...[16, 8, 0].map((s) => ((a >> s) & 255) - ((b >> s) & 255)));

function createShape(rng: Rng, kind: Kind): Shape {
  const child = isChild(kind);
  const side = rng.chance(0.5) ? 1 : -1;
  const big = child ? rng.range(1.16, 1.28) : rng.range(0.98, 1.1);
  const small = big * rng.range(0.7, 0.86);
  return {
    lean: side * rng.range(0.05, MAX_LEAN),
    topWidth: child ? rng.range(1.02, 1.14) : rng.range(0.78, 1.1),
    topHeight: child ? rng.range(0.78, 0.88) : rng.range(0.98, 1.16),
    jaw: child ? rng.range(0.9, 0.98) : kind === 'man' ? rng.range(1.04, 1.2) : rng.range(0.94, 1.06),
    eyes: rng.chance(0.5) ? [big, small] : [small, big],
    ears: [rng.range(0.8, 1.35), rng.range(0.8, 1.35)],
    nose: child ? rng.range(0.7, 0.9) : rng.range(0.9, 1.45),
  };
}

/** Kind and background always differ from the previous patient. */
export function createLook(rng: Rng, previous?: Look): Look {
  const kind = pickOther(rng, KINDS, previous?.kind);
  const hairColor = rng.pick(HAIR_COLORS);
  const backgrounds = BACKGROUNDS.filter((c) => colorDistance(c, hairColor) >= MIN_CONTRAST);
  const rarely = <T>(items: readonly T[], chance: number): T => (rng.chance(chance) ? rng.pick(items.slice(1)) : items[0]!);
  const adult = !isChild(kind);
  return {
    kind,
    hair: rng.pick<HairStyle>(HAIR_STYLES[kind]),
    skin: rng.pick(SKINS),
    hairColor,
    eyeColor: rng.pick(EYE_COLORS),
    eyeShape: rng.pick(EYE_SHAPES),
    brows: rng.pick(BROW_SHAPES),
    browColor: rng.chance(0.65) ? hairColor : rng.pick(HAIR_COLORS),
    teeth: rng.pick(TOOTH_SHAPES),
    earrings: rarely(EARRINGS, kind === 'woman' || kind === 'girl' ? 0.75 : 0.25),
    beard: kind === 'man' ? rarely(BEARDS, 0.7) : 'none',
    necklace: rarely(NECKLACES, 0.5),
    piercing: adult ? rarely(PIERCINGS, 0.35) : 'none',
    makeup: kind === 'woman' || (kind === 'girl' && rng.chance(0.25)) ? { eyeShadow: rng.pick(EYE_SHADOWS), lipstick: rng.pick(LIPSTICKS) } : null,
    shape: createShape(rng, kind),
    background: pickOther(rng, backgrounds, previous?.background),
  };
}
