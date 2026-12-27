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

export type Kind = (typeof KINDS)[number];
export type HairStyle = (typeof HAIR_STYLES)[Kind][number];

export interface Look {
  kind: Kind;
  hair: HairStyle;
  skin: number;
  hairColor: number;
  eyeColor: number;
  background: number;
}

function pickOther<T>(rng: Rng, items: readonly T[], previous: T | undefined): T {
  return rng.pick(items.filter((i) => i !== previous));
}

/** Kind and background always differ from the previous patient. */
export function createLook(rng: Rng, previous?: Look): Look {
  const kind = pickOther(rng, KINDS, previous?.kind);
  return {
    kind,
    hair: rng.pick<HairStyle>(HAIR_STYLES[kind]),
    skin: rng.pick(SKINS),
    hairColor: rng.pick(HAIR_COLORS),
    eyeColor: rng.pick(EYE_COLORS),
    background: pickOther(rng, BACKGROUNDS, previous?.background),
  };
}
