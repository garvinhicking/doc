import { GUISES, type GuiseId } from './guises';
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
export const TOOTH_SHAPES = ['normal', 'square', 'pointy', 'crooked', 'gappy', 'bunny'] as const;
export const SILHOUETTES = ['egg', 'block', 'bean', 'pear', 'cone'] as const;
/** Only children get these. */
export const KID_DETAILS = ['none', 'plaster', 'clip', 'butterfly', 'star'] as const;
const WHITE_HAIR = 0xe9e4f5;
const BEARD_COLORS = [0x2b1a3d, 0x7a3b1d, 0xffc21a, 0xff6a1f, WHITE_HAIR] as const;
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
  silhouette: (typeof SILHOUETTES)[number];
  topWidth: number;
  topHeight: number;
  jaw: number;
  /** Extra chin length and sideways offset. */
  chin: number;
  chinShift: number;
  cheeks: readonly [number, number];
  /** Vertical offsets of left and right eye. */
  eyeDrop: readonly [number, number];
  noseTilt: number;
  mouthTilt: number;
  /** Sizes of left and right eye. */
  eyes: readonly [number, number];
  ears: readonly [number, number];
  nose: number;
}
export const LEAN_LINE = 500;
export const MAX_LEAN = 0.2;

export type Kind = (typeof KINDS)[number];
export type HairStyle = (typeof HAIR_STYLES)[Kind][number];

export interface Look {
  kind: Kind;
  /** Fun character, or `null` for an ordinary human. */
  guise: GuiseId | null;
  /** Picks one of three costumes. */
  variant: number;
  hair: HairStyle;
  skin: number;
  hairColor: number;
  eyeColor: number;
  eyeShape: (typeof EYE_SHAPES)[number];
  brows: (typeof BROW_SHAPES)[number];
  browColor: number;
  teeth: (typeof TOOTH_SHAPES)[number] | 'hare' | 'fangs' | 'dino';
  earrings: (typeof EARRINGS)[number];
  beard: (typeof BEARDS)[number];
  beardColor: number;
  kidDetail: (typeof KID_DETAILS)[number];
  necklace: (typeof NECKLACES)[number];
  piercing: (typeof PIERCINGS)[number];
  makeup: Makeup | null;
  shape: Shape;
  background: number;
}

export interface EyeBox {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

/** A number that belongs to these looks. It follows from them alone, so nothing has to be drawn by lot for it. */
export function looksSeed(look: Look): number {
  let seed = 17;
  for (const v of [look.skin, look.hairColor, look.eyeColor, look.background]) seed = (Math.imul(seed, 31) + v) >>> 0;
  return seed;
}
/** How discoloured the teeth are, 0 to 1. Milk teeth are whiter. */
export function stainOf(look: Look): number {
  const luck = (looksSeed(look) % 1000) / 1000;
  return isChild(look.kind) ? 0.15 + luck * 0.4 : 0.35 + luck * 0.65;
}
/** From here on brushing is not enough. Never reached by children, whose teeth are not bleached. */
export const BLEACH_FROM = 0.65;

/** Eyes before the head leans. Drawing and hit test share these numbers. */
export function eyeBoxes(look: Pick<Look, 'shape' | 'eyeShape'>): readonly [EyeBox, EyeBox] {
  const { shape, eyeShape } = look;
  const [fx, fy] = { round: [1, 0.96], tall: [0.86, 1.18], flat: [1.08, 0.8], droopy: [1, 1] }[eyeShape] as [number, number];
  const eye = (i: 0 | 1): EyeBox => ({ x: i ? 94 : -94, y: 322 + shape.eyeDrop[i], rx: 65 * shape.eyes[i] * fx, ry: 75 * shape.eyes[i] * fy });
  return [eye(0), eye(1)];
}

export const leanX = (shape: Shape, y: number): number => Math.max(0, LEAN_LINE - y) * shape.lean;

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
  const drop = rng.range(14, 34);
  return {
    silhouette: rng.pick(child ? SILHOUETTES.slice(0, 3) : SILHOUETTES),
    chin: child ? 0 : rng.range(0, 46),
    chinShift: rng.range(-1, 1) * (child ? 14 : 40),
    cheeks: [rng.range(1, 1.13), rng.range(1, 1.13)],
    eyeDrop: rng.chance(0.5) ? [drop, -drop * 0.6] : [-drop * 0.6, drop],
    noseTilt: rng.range(-0.22, 0.22),
    mouthTilt: rng.range(-0.09, 0.09),
    lean: side * rng.range(0.09, MAX_LEAN),
    topWidth: child ? rng.range(1.02, 1.14) : rng.range(0.78, 1.1),
    topHeight: child ? rng.range(0.78, 0.88) : rng.range(0.98, 1.16),
    jaw: child ? rng.range(0.9, 0.98) : kind === 'man' ? rng.range(1.04, 1.2) : rng.range(0.94, 1.06),
    eyes: rng.chance(0.5) ? [big, small] : [small, big],
    ears: child ? [rng.range(1.05, 1.6), rng.range(1.05, 1.6)] : [rng.range(0.75, 1.45), rng.range(0.75, 1.45)],
    nose: child ? rng.range(0.6, 0.78) : rng.range(0.9, 1.6),
  };
}

export const isAnimal = (look: Pick<Look, 'guise'>): boolean => look.guise !== null && GUISES[look.guise].animal;

/** Dresses up a human. Animals wear no jewellery, make-up or beard. */
function disguise(rng: Rng, human: Look, guise: GuiseId, previous?: Look): Look {
  const spec = GUISES[guise];
  const skin = spec.skins.length ? rng.pick(spec.skins) : human.skin;
  const hairColor = spec.hairs.length ? rng.pick(spec.hairs) : human.hairColor;
  const clear = BACKGROUNDS.filter((c) => c !== previous?.background && [skin, hairColor].every((other) => colorDistance(c, other) >= MIN_CONTRAST));
  const look: Look = {
    ...human, guise, variant: rng.int(0, 2), skin, hairColor, teeth: spec.teeth,
    background: clear.length ? rng.pick(clear) : human.background,
    beard: guise === 'pirate' ? rng.pick(['goatee', 'handlebar'] as const) : 'none',
    beardColor: hairColor, browColor: hairColor, kidDetail: 'none', makeup: null, piercing: 'none', necklace: 'none',
    earrings: guise === 'pirate' ? 'hoop' : 'none',
    eyeShape: guise === 'sloth' ? 'droopy' : human.eyeShape,
    hair: human.hair === 'bald' ? 'spikes' : human.hair,
    shape: { ...human.shape, silhouette: spec.silhouette, chin: Math.min(20, human.shape.chin), topWidth: 1, topHeight: spec.animal ? 0.8 : 0.95 },
  };
  return spec.animal ? { ...look, shape: { ...look.shape, lean: look.shape.lean * 0.6, nose: 1, ears: [1, 1] } } : look;
}

/** Kind and background always differ from the previous patient. */
export function createLook(rng: Rng, previous?: Look, guise: GuiseId | null = null): Look {
  const human = createHuman(rng, previous, guise ? rng.pick(GUISES[guise].kinds) : undefined);
  return guise ? disguise(rng, human, guise, previous) : human;
}

function createHuman(rng: Rng, previous?: Look, fixed?: Kind): Look {
  const kind = fixed ?? pickOther(rng, KINDS, previous?.kind);
  const adult = !isChild(kind);
  const hairColor = rng.pick(adult ? HAIR_COLORS : HAIR_COLORS.filter((c) => c !== WHITE_HAIR));
  const backgrounds = BACKGROUNDS.filter((c) => colorDistance(c, hairColor) >= MIN_CONTRAST);
  const rarely = <T>(items: readonly T[], chance: number): T => (rng.chance(chance) ? rng.pick(items.slice(1)) : items[0]!);
  return {
    kind,
    guise: null,
    variant: 0,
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
    beardColor: (BEARD_COLORS as readonly number[]).includes(hairColor) ? hairColor : rng.pick(BEARD_COLORS),
    kidDetail: adult ? 'none' : rarely(KID_DETAILS, 0.8),
    necklace: rarely(NECKLACES, 0.5),
    piercing: adult ? rarely(PIERCINGS, 0.35) : 'none',
    makeup: kind === 'woman' ? { eyeShadow: rng.pick(EYE_SHADOWS), lipstick: rng.pick(LIPSTICKS) } : null,
    shape: createShape(rng, kind),
    background: pickOther(rng, backgrounds, previous?.background),
  };
}
