import type { ProblemId } from './content';
import type { Kind, Look } from './look';

export const GUISE_IDS = ['hero', 'rabbit', 'lion', 'dog', 'cat', 'yeti', 'dino', 'sloth', 'meerkat', 'pirate', 'vampire'] as const;
export type GuiseId = (typeof GUISE_IDS)[number];

export interface GuiseSpec {
  animal: boolean;
  kinds: readonly Kind[];
  /** Skin or fur; empty keeps the human colours. */
  skins: readonly number[];
  /** Mane, ears, hair and brows. */
  hairs: readonly number[];
  teeth: Look['teeth'];
  silhouette: Look['shape']['silhouette'];
  problems: readonly ProblemId[];
  /** Speed of all movements. */
  tempo: number;
}

const COMMON = { animal: true, tempo: 1, problems: [] as readonly ProblemId[] };

export const GUISES: Record<GuiseId, GuiseSpec> = {
  hero: { ...COMMON, animal: false, kinds: ['man', 'woman', 'boy', 'girl'], skins: [], hairs: [], teeth: 'square', silhouette: 'block' },
  rabbit: { ...COMMON, kinds: ['boy', 'girl'], skins: [0xf2ece4, 0xc9bfd6, 0xc79468], hairs: [0xb9a7c9, 0x8a5a3b], teeth: 'hare', silhouette: 'egg', problems: ['carrot'] },
  lion: { ...COMMON, kinds: ['man'], skins: [0xffc24a, 0xf2a93b], hairs: [0xb8481a, 0x7a2f12, 0xe0561f], teeth: 'fangs', silhouette: 'block' },
  dog: { ...COMMON, kinds: ['boy', 'girl'], skins: [0xe9b777, 0xf0e4d2, 0xb9b3c4], hairs: [0x6b3d22, 0x3a2b45], teeth: 'fangs', silhouette: 'bean' },
  cat: { ...COMMON, kinds: ['girl', 'woman'], skins: [0xf59a3c, 0x8f8aa8, 0xf4efe6], hairs: [0xa84a14, 0x3d3357], teeth: 'fangs', silhouette: 'egg', problems: ['fishbone'] },
  yeti: { ...COMMON, kinds: ['man'], skins: [0x9fc9f5], hairs: [0xf4f8ff], teeth: 'square', silhouette: 'block', problems: ['icicle', 'icicle'] },
  dino: { ...COMMON, kinds: ['man', 'boy'], skins: [0x6fce4b, 0x35b8a0], hairs: [0xff7a2a, 0x8a4dff], teeth: 'dino', silhouette: 'block' },
  sloth: { ...COMMON, kinds: ['man', 'woman'], skins: [0xb08a62, 0x9a8570], hairs: [0x5e4630], teeth: 'gappy', silhouette: 'egg', tempo: 0.32 },
  meerkat: { ...COMMON, kinds: ['boy', 'girl'], skins: [0xe0b277, 0xcf9a5e], hairs: [0x5a3a28], teeth: 'pointy', silhouette: 'bean' },
  pirate: { ...COMMON, animal: false, kinds: ['man'], skins: [], hairs: [0x2b1a3d, 0x7a3b1d, 0xff6a1f], teeth: 'gappy', silhouette: 'block', problems: ['goldTooth'] },
  vampire: { ...COMMON, animal: false, kinds: ['man', 'woman'], skins: [0xd9def2, 0xcfe3dc], hairs: [0x2b1a3d], teeth: 'fangs', silhouette: 'egg', problems: ['brokenFang'] },
};
