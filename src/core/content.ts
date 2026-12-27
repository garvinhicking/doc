export type ToolId = 'drill' | 'shower' | 'dryer' | 'filling' | 'suction' | 'brush';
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
  suction: {},
  brush: {},
};

/** Tools per tray, in display order. */
export const TRAYS: readonly (readonly ToolId[])[] = [['drill', 'shower', 'dryer', 'filling', 'suction', 'brush']];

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
