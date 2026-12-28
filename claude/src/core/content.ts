export type ToolId =
  | 'drill' | 'shower' | 'dryer' | 'filling' | 'sealant' | 'suction'
  | 'toothpaste' | 'brush' | 'floss' | 'pick' | 'scraper' | 'tongueCleaner'
  | 'xray' | 'syringe' | 'spreader' | 'pliers' | 'spareTooth' | 'mouthwash'
  | 'loupe' | 'glue' | 'crown' | 'bridge' | 'braces' | 'lipBalm' | 'razor';
export type ProblemId =
  | 'cavity' | 'plaque' | 'rotten' | 'broken' | 'missing' | 'stuck' | 'wobbly' | 'gums' | 'tartar' | 'root' | 'crooked' | 'blueberry'
  | 'microbes' | 'coatedTongue' | 'dryLips' | 'chappedLips' | 'carrot' | 'fishbone' | 'icicle' | 'goldTooth' | 'brokenFang';
export type Order = 'aah' | 'tongueIn' | 'tongueOut' | 'swallow' | 'mouthClose' | 'eyesClose' | 'calm';

export interface ToolSpec {
  /** Hurts or scares when used in the wrong place. */
  nasty?: boolean;
  /** Sprays water. */
  wet?: boolean;
}

export const TOOLS: Record<ToolId, ToolSpec> = {
  drill: { nasty: true },
  shower: { wet: true },
  dryer: {},
  filling: {},
  sealant: {},
  suction: {},
  toothpaste: {},
  brush: {},
  floss: {},
  pick: { nasty: true },
  scraper: { nasty: true },
  tongueCleaner: {},
  xray: {},
  syringe: { nasty: true },
  spreader: { nasty: true },
  pliers: { nasty: true },
  spareTooth: {},
  mouthwash: { wet: true },
  loupe: {},
  glue: {},
  crown: {},
  bridge: {},
  braces: {},
  lipBalm: {},
  razor: {},
};

/** Tools per tray, in display order. Frequently used tools may lie on several trays. */
export const TRAYS: readonly (readonly ToolId[])[] = [
  ['xray', 'syringe', 'drill', 'filling', 'sealant'],
  ['toothpaste', 'brush', 'floss', 'pick', 'scraper', 'tongueCleaner'],
  ['syringe', 'spreader', 'pliers', 'spareTooth', 'mouthwash'],
  ['glue', 'crown', 'bridge', 'braces', 'lipBalm', 'razor'],
];

/** Always at hand, whatever tray is visible. */
export const PINNED: readonly ToolId[] = ['loupe', 'suction', 'shower', 'dryer'];
export const atHand = (tray: number, tool: ToolId): boolean => PINNED.includes(tool) || TRAYS[tray]!.includes(tool);

/** Direction of the shorter way between two trays. */
export function trayDirection(from: number, to: number): 1 | -1 {
  const ahead = (to - from + TRAYS.length) % TRAYS.length;
  return ahead <= TRAYS.length / 2 ? 1 : -1;
}

/** Steps that are done on the magnified tooth. */
export type FineKind = 'drill' | 'fill' | 'scrub' | 'hunt' | 'scan' | 'steady';

export interface TreatmentStep {
  tool: ToolId;
  /** Working time; for fine work only a rough guide. */
  seconds: number;
  fine?: FineKind;
}

export const PROBLEMS: Record<ProblemId, readonly TreatmentStep[]> = {
  cavity: [
    { tool: 'drill', seconds: 2.2, fine: 'drill' },
    { tool: 'shower', seconds: 1.4 },
    { tool: 'dryer', seconds: 1.4 },
    { tool: 'filling', seconds: 1.8, fine: 'fill' },
  ],
  plaque: [{ tool: 'toothpaste', seconds: 1.3 }, { tool: 'brush', seconds: 2, fine: 'scrub' }, { tool: 'shower', seconds: 1.2 }],
  rotten: [{ tool: 'syringe', seconds: 1.4, fine: 'steady' }, { tool: 'pliers', seconds: 2 }, { tool: 'mouthwash', seconds: 1.2 }, { tool: 'spareTooth', seconds: 1.3 }],
  broken: [{ tool: 'dryer', seconds: 1.2 }, { tool: 'glue', seconds: 1.3 }, { tool: 'crown', seconds: 1.4 }],
  missing: [{ tool: 'glue', seconds: 1.4 }, { tool: 'bridge', seconds: 1.6 }],
  stuck: [{ tool: 'pick', seconds: 1.8 }, { tool: 'floss', seconds: 1.6 }],
  wobbly: [{ tool: 'floss', seconds: 2 }, { tool: 'mouthwash', seconds: 1.3 }],
  gums: [{ tool: 'scraper', seconds: 1.8 }, { tool: 'mouthwash', seconds: 1.5 }],
  tartar: [{ tool: 'scraper', seconds: 2, fine: 'scrub' }, { tool: 'toothpaste', seconds: 1 }, { tool: 'brush', seconds: 1.4 }],
  root: [
    { tool: 'xray', seconds: 1.4, fine: 'scan' },
    { tool: 'syringe', seconds: 1.3 },
    { tool: 'drill', seconds: 1.6, fine: 'drill' },
    { tool: 'shower', seconds: 1.1 },
    { tool: 'sealant', seconds: 1.4 },
  ],
  crooked: [{ tool: 'spreader', seconds: 1.8 }, { tool: 'braces', seconds: 1.8 }],
  blueberry: [{ tool: 'shower', seconds: 1.3 }, { tool: 'toothpaste', seconds: 1.1 }, { tool: 'brush', seconds: 1.8, fine: 'scrub' }],
  microbes: [{ tool: 'loupe', seconds: 6, fine: 'hunt' }, { tool: 'mouthwash', seconds: 1.3 }],
  coatedTongue: [{ tool: 'tongueCleaner', seconds: 2.2 }, { tool: 'shower', seconds: 1.2 }],
  dryLips: [{ tool: 'lipBalm', seconds: 2 }],
  carrot: [{ tool: 'pick', seconds: 2 }, { tool: 'brush', seconds: 1.4 }],
  fishbone: [{ tool: 'pick', seconds: 1.8 }, { tool: 'mouthwash', seconds: 1.3 }],
  icicle: [{ tool: 'dryer', seconds: 2.4 }],
  goldTooth: [{ tool: 'pliers', seconds: 2 }, { tool: 'glue', seconds: 1.3 }, { tool: 'crown', seconds: 1.5 }],
  brokenFang: [{ tool: 'shower', seconds: 1.2 }, { tool: 'glue', seconds: 1.3 }, { tool: 'spareTooth', seconds: 1.5 }],
  chappedLips: [{ tool: 'brush', seconds: 1.4 }, { tool: 'lipBalm', seconds: 1.8 }],
};

/** Only fun characters bring these, always on these upper teeth. */
export const SPECIAL_SPOTS: Partial<Record<ProblemId, readonly number[]>> = {
  carrot: [2, 5], fishbone: [2, 5], icicle: [1, 2, 5, 6], goldTooth: [3, 4], brokenFang: [1, 6],
};
export const TONGUE_PROBLEMS: readonly ProblemId[] = ['coatedTongue'];
export const LIP_PROBLEMS: readonly ProblemId[] = ['dryLips', 'chappedLips'];
export const TOOTH_PROBLEMS = (Object.keys(PROBLEMS) as ProblemId[]).filter((p) => !(p in SPECIAL_SPOTS) && !TONGUE_PROBLEMS.includes(p) && !LIP_PROBLEMS.includes(p));
/** Third problem of the very first patient. */
export const EASY_PROBLEMS: readonly ProblemId[] = ['stuck', 'wobbly', 'gums', 'coatedTongue', 'dryLips'];

export const ORDERS: readonly Order[] = ['aah', 'mouthClose', 'tongueIn', 'tongueOut', 'swallow', 'eyesClose', 'calm'];
