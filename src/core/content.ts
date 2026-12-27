export type ToolId =
  | 'drill' | 'shower' | 'dryer' | 'filling' | 'sealant' | 'suction'
  | 'toothpaste' | 'brush' | 'floss' | 'pick' | 'scraper' | 'tongueCleaner'
  | 'xray' | 'syringe' | 'spreader' | 'pliers' | 'spareTooth' | 'mouthwash'
  | 'glue' | 'crown' | 'bridge' | 'braces' | 'lipBalm' | 'razor';
export type ProblemId = 'cavity' | 'plaque';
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
  glue: {},
  crown: {},
  bridge: {},
  braces: {},
  lipBalm: {},
  razor: {},
};

/** Tools per tray, in display order. Frequently used tools may lie on several trays. */
export const TRAYS: readonly (readonly ToolId[])[] = [
  ['drill', 'shower', 'dryer', 'filling', 'sealant', 'suction'],
  ['toothpaste', 'brush', 'shower', 'floss', 'pick', 'scraper', 'tongueCleaner'],
  ['xray', 'syringe', 'spreader', 'pliers', 'spareTooth', 'mouthwash'],
  ['glue', 'crown', 'bridge', 'braces', 'lipBalm', 'razor'],
];

/** Direction of the shorter way between two trays. */
export function trayDirection(from: number, to: number): 1 | -1 {
  const ahead = (to - from + TRAYS.length) % TRAYS.length;
  return ahead <= TRAYS.length / 2 ? 1 : -1;
}

export interface TreatmentStep {
  tool: ToolId;
  seconds: number;
}

export const PROBLEMS: Record<ProblemId, readonly TreatmentStep[]> = {
  cavity: [
    { tool: 'drill', seconds: 2.2 },
    { tool: 'shower', seconds: 1.4 },
    { tool: 'dryer', seconds: 1.4 },
    { tool: 'filling', seconds: 1.8 },
  ],
  plaque: [
    { tool: 'brush', seconds: 2.4 },
    { tool: 'shower', seconds: 1.2 },
  ],
};

export const ORDERS: readonly Order[] = ['aah', 'mouthClose', 'tongueIn', 'tongueOut', 'swallow', 'eyesClose', 'calm'];
