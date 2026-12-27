import type { PatientProfile, SpecialDebrisKind } from './patient';
import { MOUTH_AIM_CENTER, type PatientPosture } from './practiceRoom';
import type { Prng } from './prng';
import {
  getToolDefinition,
  getTrayIndexForTool,
  type ToolId,
} from './tools';
import { clamp, distanceBetween, type Vec2 } from './types';

export const ALL_CONDITION_KINDS = [
  'rotten-tooth',
  'broken-tooth',
  'cavity',
  'food-debris',
  'loose-tooth',
  'periodontitis',
  'crooked-tooth',
  'dry-lips',
  'chapped-lips',
  'coated-tongue',
  'root-inflammation',
  // Creative kid-friendly additions
  'tartar-buildup',
  'chocolate-stain',
  'missing-gap',
  'icicles',
] as const;

export type ConditionKind = (typeof ALL_CONDITION_KINDS)[number];

export type TreatmentTargetType = 'tooth' | 'lips' | 'tongue';

export type DebrisVisualKind =
  | SpecialDebrisKind
  | 'spinach'
  | 'popcorn'
  | 'cookie';

export type CuredVisualKind =
  | 'clean'
  | 'filled'
  | 'crown'
  | 'braces'
  | 'bridge'
  | 'gold-tooth';

export interface TreatmentStep {
  readonly toolId: ToolId;
  readonly requiresProgress: boolean;
  readonly speedMultiplier: number;
}

export interface TreatmentItem {
  readonly id: string;
  readonly kind: ConditionKind;
  readonly label: string;
  readonly targetType: TreatmentTargetType;
  readonly toothIndex: number | null;
  readonly anchor: Vec2;
  readonly hitRadiusPx: number;
  readonly steps: readonly TreatmentStep[];
  readonly currentStepIndex: number;
  /** 0..1 progress for the active step (shown as 0%..100% comic gauge). */
  readonly stepProgress: number;
  readonly cured: boolean;
  readonly debrisVisual?: DebrisVisualKind;
  readonly resultVisual: CuredVisualKind;
  readonly xrayRevealed: boolean;
  readonly numbed: boolean;
  readonly extracted: boolean;
}

export interface ActiveHint {
  readonly itemId: string;
  readonly anchor: Vec2;
  readonly requiredToolId: ToolId;
  readonly requiredTrayIndex: 0 | 1 | 2 | 3;
  readonly remainingMs: number;
}

export interface TreatmentStageVisual {
  readonly completedTools: readonly ToolId[];
  readonly drilledClean: boolean;
  readonly hasFilling: boolean;
  readonly hasSealant: boolean;
  readonly hasGlue: boolean;
  readonly hasFoam: boolean;
  readonly hasBrushed: boolean;
  readonly hasMouthwash: boolean;
  readonly isExpanded: boolean;
  readonly crookedAngleRad: number;
}

/**
 * Pure headless projection of visible multi-step intermediate treatment visuals
 * (clean drilled cavity, filling plug, sealant sheen, glue dab, foam bubbles,
 * wet brushed sheen, mouthwash bubbles, and crooked-tooth tilt angle before/after expander).
 */
export function getTreatmentStageVisual(
  item: TreatmentItem,
): TreatmentStageVisual {
  const completedCount = item.cured
    ? item.steps.length
    : Math.max(0, Math.min(item.currentStepIndex, item.steps.length));
  const completedTools = item.steps
    .slice(0, completedCount)
    .map((step) => step.toolId);

  const has = (toolId: ToolId): boolean => completedTools.includes(toolId);
  const drilledClean = !item.cured && has('drill');
  const hasFilling = !item.cured && has('filling');
  const hasSealant = !item.cured && has('sealant');
  const hasGlue = !item.cured && has('glue');
  const hasFoam = !item.cured && has('foam-paste') && !has('toothbrush');
  const hasBrushed = !item.cured && has('toothbrush');
  const hasMouthwash = !item.cured && has('mouthwash');
  const isExpanded = item.cured || has('expander');

  let crookedAngleRad = 0;
  if (item.kind === 'crooked-tooth' && !item.cured && !isExpanded) {
    crookedAngleRad = (item.toothIndex ?? 0) % 2 === 0 ? -0.26 : 0.26;
  }

  return {
    completedTools,
    drilledClean,
    hasFilling,
    hasSealant,
    hasGlue,
    hasFoam,
    hasBrushed,
    hasMouthwash,
    isExpanded,
    crookedAngleRad,
  };
}

export interface TreatmentPlanSnapshot {
  readonly items: readonly TreatmentItem[];
  readonly totalCount: number;
  readonly remainingCount: number;
  readonly allCured: boolean;
  readonly hasGoldTooth: boolean;
  readonly activeHint: ActiveHint | null;
  readonly activeProgressGauge: {
    readonly anchor: Vec2;
    readonly percent: number;
    readonly toolId: ToolId;
  } | null;
}

export interface ToolApplyResult {
  readonly matched: boolean;
  readonly wrongTool: boolean;
  readonly blockedReason: 'lights' | 'mouth-closed' | 'tongue-needed' | 'obstacle' | null;
  readonly itemId: string | null;
  readonly stepCompleted: boolean;
  readonly itemCured: boolean;
  readonly allCured: boolean;
  readonly progressPercent: number;
  readonly expectedToolId: ToolId | null;
}

interface ConditionSpec {
  readonly label: string;
  readonly targetType: TreatmentTargetType;
  readonly steps: readonly ToolId[];
  readonly resultVisual: CuredVisualKind;
}

export const CONDITION_SPECS: Record<ConditionKind, ConditionSpec> = {
  'rotten-tooth': {
    label: 'Fauler Zahn',
    targetType: 'tooth',
    steps: ['syringe', 'pliers', 'glue', 'replacement-tooth'],
    resultVisual: 'clean',
  },
  'broken-tooth': {
    label: 'Abgebrochener Zahn',
    targetType: 'tooth',
    steps: ['drill', 'glue', 'crown'],
    resultVisual: 'crown',
  },
  cavity: {
    label: 'Loch im Zahn',
    targetType: 'tooth',
    steps: ['drill', 'filling', 'sealant', 'dryer'],
    resultVisual: 'filled',
  },
  'food-debris': {
    label: 'Essensrest',
    targetType: 'tooth',
    steps: ['debris-picker', 'floss'],
    resultVisual: 'clean',
  },
  'loose-tooth': {
    label: 'Wackelzahn',
    targetType: 'tooth',
    steps: ['syringe', 'pliers', 'replacement-tooth'],
    resultVisual: 'clean',
  },
  periodontitis: {
    label: 'Parodontitis',
    targetType: 'tooth',
    steps: ['scraper', 'mouthwash', 'water-spray'],
    resultVisual: 'clean',
  },
  'crooked-tooth': {
    label: 'Schräger Zahn',
    targetType: 'tooth',
    steps: ['expander', 'braces'],
    resultVisual: 'braces',
  },
  'dry-lips': {
    label: 'Trockene Lippen',
    targetType: 'lips',
    steps: ['lip-balm'],
    resultVisual: 'clean',
  },
  'chapped-lips': {
    label: 'Spröde Lippen',
    targetType: 'lips',
    steps: ['water-spray', 'lip-balm'],
    resultVisual: 'clean',
  },
  'coated-tongue': {
    label: 'Belegte Zunge',
    targetType: 'tongue',
    steps: ['tongue-cleaner', 'mouthwash'],
    resultVisual: 'clean',
  },
  'root-inflammation': {
    label: 'Wurzelentzündung',
    targetType: 'tooth',
    steps: ['xray', 'mouthwash', 'filling', 'sealant'],
    resultVisual: 'filled',
  },
  'tartar-buildup': {
    label: 'Zahnstein-Panzer',
    targetType: 'tooth',
    steps: ['scraper', 'water-spray'],
    resultVisual: 'clean',
  },
  'chocolate-stain': {
    label: 'Schoko-Belag',
    targetType: 'tooth',
    steps: ['foam-paste', 'toothbrush', 'water-spray'],
    resultVisual: 'clean',
  },
  'missing-gap': {
    label: 'Zahnlücke',
    targetType: 'tooth',
    steps: ['glue', 'bridge', 'dryer'],
    resultVisual: 'bridge',
  },
  icicles: {
    label: 'Eiszapfen',
    targetType: 'tooth',
    steps: ['dryer'],
    resultVisual: 'clean',
  },
};

const GENERAL_TOOTH_CONDITIONS: readonly ConditionKind[] = [
  'rotten-tooth',
  'broken-tooth',
  'cavity',
  'food-debris',
  'loose-tooth',
  'periodontitis',
  'crooked-tooth',
  'root-inflammation',
  'tartar-buildup',
  'chocolate-stain',
  'missing-gap',
];

const GENERAL_DEBRIS_VISUALS: readonly DebrisVisualKind[] = [
  'spinach',
  'popcorn',
  'cookie',
];

export const LIPS_TARGET_ANCHOR: Vec2 = {
  x: MOUTH_AIM_CENTER.x,
  y: MOUTH_AIM_CENTER.y + 134,
};

export const TONGUE_TARGET_ANCHOR: Vec2 = {
  x: MOUTH_AIM_CENTER.x,
  y: MOUTH_AIM_CENTER.y + 68,
};

export function createTreatmentItem(
  id: string,
  kind: ConditionKind,
  patient: PatientProfile,
  toothIndex: number | null,
  options?: {
    readonly debrisVisual?: DebrisVisualKind;
    readonly resultVisual?: CuredVisualKind;
  },
): TreatmentItem {
  const spec = CONDITION_SPECS[kind];
  let anchor: Vec2 = { ...MOUTH_AIM_CENTER };
  let hitRadiusPx = 56;
  let resolvedToothIndex: number | null = null;

  if (spec.targetType === 'tooth') {
    const idx = clamp(toothIndex ?? 3, 0, patient.teethLayout.length - 1);
    const slot = patient.teethLayout[idx]!;
    resolvedToothIndex = idx;
    anchor = { ...slot.center };
    hitRadiusPx = 54;
  } else if (spec.targetType === 'lips') {
    anchor = { ...LIPS_TARGET_ANCHOR };
    hitRadiusPx = 185;
  } else {
    anchor = { ...TONGUE_TARGET_ANCHOR };
    hitRadiusPx = 120;
  }

  const steps: TreatmentStep[] = spec.steps.map((toolId) => {
    const def = getToolDefinition(toolId);
    return {
      toolId,
      requiresProgress: def.continuousAction,
      speedMultiplier: def.continuousAction ? 1 : 2,
    };
  });

  const wantsGold =
    patient.specialTraits.wantsGoldTooth &&
    (kind === 'rotten-tooth' || kind === 'loose-tooth');

  return {
    id,
    kind,
    label: spec.label,
    targetType: spec.targetType,
    toothIndex: resolvedToothIndex,
    anchor,
    hitRadiusPx,
    steps,
    currentStepIndex: 0,
    stepProgress: 0,
    cured: false,
    debrisVisual: options?.debrisVisual,
    resultVisual: wantsGold
      ? 'gold-tooth'
      : (options?.resultVisual ?? spec.resultVisual),
    xrayRevealed: kind !== 'root-inflammation',
    numbed: false,
    extracted: false,
  };
}

/**
 * Generates a balanced, kid-friendly treatment plan for the given patient & difficulty (1..5).
 * Always honors signature special-character conditions (carrot, fishbone, dino-bone, icicles,
 * pirate gold tooth, vampire broken fang).
 */
export function generateTreatmentPlan(
  prng: Prng,
  patient: PatientProfile,
  difficultyLevel: number,
): readonly TreatmentItem[] {
  const targetCount = clamp(1 + difficultyLevel, 2, 6);
  const items: TreatmentItem[] = [];
  const usedToothIndices = new Set<number>();
  let nextId = 1;

  const claimTooth = (preferred?: number): number => {
    if (preferred !== undefined && !usedToothIndices.has(preferred)) {
      usedToothIndices.add(preferred);
      return preferred;
    }
    const free = patient.teethLayout
      .map((t) => t.index)
      .filter((idx) => !usedToothIndices.has(idx));
    const chosen = prng.pick(free.length > 0 ? free : [0]);
    usedToothIndices.add(chosen);
    return chosen;
  };

  // 1. Signature special-character conditions first!
  if (patient.specialTraits.preferredDebrisKind) {
    items.push(
      createTreatmentItem(
        `treat-${nextId++}`,
        'food-debris',
        patient,
        claimTooth(3),
        { debrisVisual: patient.specialTraits.preferredDebrisKind },
      ),
    );
  }

  if (patient.specialTraits.hasIcicles) {
    items.push(
      createTreatmentItem(`treat-${nextId++}`, 'icicles', patient, claimTooth(4)),
    );
  }

  if (patient.specialTraits.wantsGoldTooth) {
    items.push(
      createTreatmentItem(
        `treat-${nextId++}`,
        'rotten-tooth',
        patient,
        claimTooth(5),
        { resultVisual: 'gold-tooth' },
      ),
    );
  }

  if (patient.specialTraits.brokenVampireFangSlot !== null) {
    items.push(
      createTreatmentItem(
        `treat-${nextId++}`,
        'broken-tooth',
        patient,
        claimTooth(patient.specialTraits.brokenVampireFangSlot),
      ),
    );
  }

  // 2. Optionally include 1 lip or tongue condition for rich variety
  if (items.length < targetCount && prng.chance(0.45)) {
    const extraKind = prng.pick([
      'dry-lips',
      'chapped-lips',
      'coated-tongue',
    ] as const);
    items.push(createTreatmentItem(`treat-${nextId++}`, extraKind, patient, null));
  }

  // 3. Fill remaining slots with varied tooth conditions
  while (items.length < targetCount) {
    const kind = prng.pick(GENERAL_TOOTH_CONDITIONS);
    const debrisVisual =
      kind === 'food-debris' ? prng.pick(GENERAL_DEBRIS_VISUALS) : undefined;
    items.push(
      createTreatmentItem(`treat-${nextId++}`, kind, patient, claimTooth(), {
        debrisVisual,
      }),
    );
  }

  return items;
}

/**
 * Pure headless treatment state machine managing progress gauges, remaining counters,
 * hint highlighting, and win-condition detection.
 */
export class TreatmentPlanState {
  private items: TreatmentItem[] = [];
  private activeHint: ActiveHint | null = null;
  private activeProgressGauge: {
    readonly anchor: Vec2;
    readonly percent: number;
    readonly toolId: ToolId;
  } | null = null;
  private gaugeDecayMs = 0;

  resetForPatient(
    prng: Prng,
    patient: PatientProfile,
    difficultyLevel: number,
  ): TreatmentPlanSnapshot {
    this.items = generateTreatmentPlan(prng, patient, difficultyLevel).slice();
    this.activeHint = null;
    this.activeProgressGauge = null;
    this.gaugeDecayMs = 0;
    return this.getSnapshot();
  }

  setItems(items: readonly TreatmentItem[]): TreatmentPlanSnapshot {
    this.items = items.map((item) => ({
      ...item,
      anchor: { ...item.anchor },
      steps: item.steps.slice(),
    }));
    this.activeHint = null;
    this.activeProgressGauge = null;
    return this.getSnapshot();
  }

  getSnapshot(): TreatmentPlanSnapshot {
    const remainingCount = this.items.filter((i) => !i.cured).length;
    const hasGoldTooth = this.items.some(
      (i) => i.cured && i.resultVisual === 'gold-tooth',
    );
    return {
      items: this.items.map((item) => ({
        ...item,
        anchor: { ...item.anchor },
        steps: item.steps.slice(),
      })),
      totalCount: this.items.length,
      remainingCount,
      allCured: this.items.length > 0 && remainingCount === 0,
      hasGoldTooth,
      activeHint: this.activeHint
        ? { ...this.activeHint, anchor: { ...this.activeHint.anchor } }
        : null,
      activeProgressGauge: this.activeProgressGauge
        ? {
            ...this.activeProgressGauge,
            anchor: { ...this.activeProgressGauge.anchor },
          }
        : null,
    };
  }

  requestHint(durationMs = 5500): ActiveHint | null {
    const nextItem = this.items.find((item) => !item.cured);
    if (!nextItem) {
      this.activeHint = null;
      return null;
    }
    const step = nextItem.steps[nextItem.currentStepIndex];
    if (!step) return null;

    this.activeHint = {
      itemId: nextItem.id,
      anchor: { ...nextItem.anchor },
      requiredToolId: step.toolId,
      requiredTrayIndex: getTrayIndexForTool(step.toolId),
      remainingMs: Math.max(1000, durationMs),
    };
    return { ...this.activeHint, anchor: { ...this.activeHint.anchor } };
  }

  clearHint(): void {
    this.activeHint = null;
  }

  /**
   * Attempts to apply a dentist tool at a virtual 1920x1080 point.
   */
  applyToolAt(
    toolId: ToolId,
    point: Vec2,
    amount: number,
    context: {
      readonly lightsReady: boolean;
      readonly blockedByObstacle: boolean;
      readonly posture: PatientPosture;
    },
  ): ToolApplyResult {
    const safeAmount =
      Number.isFinite(amount) && amount > 0 ? clamp(amount, 0, 1) : 0;
    if (safeAmount <= 0) {
      return this.noMatchResult(null, false, null);
    }

    if (!context.lightsReady) {
      return this.noMatchResult('lights', false, null);
    }

    if (context.blockedByObstacle) {
      return this.noMatchResult('obstacle', false, null);
    }

    // Find closest uncured target within generous hit radius
    let bestIndex = -1;
    let bestDist = Number.POSITIVE_INFINITY;
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i]!;
      if (item.cured) continue;
      // Lips can be treated even if mouth is closed; teeth & tongue require mouth open
      if (item.targetType !== 'lips' && !context.posture.mouthOpen) {
        continue;
      }
      const dist = distanceBetween(point, item.anchor);
      if (dist <= item.hitRadiusPx && dist < bestDist) {
        bestDist = dist;
        bestIndex = i;
      }
    }

    if (bestIndex === -1) {
      if (!context.posture.mouthOpen) {
        return this.noMatchResult('mouth-closed', false, null);
      }
      return this.noMatchResult(null, false, null);
    }

    const item = this.items[bestIndex]!;
    const currentStep = item.steps[item.currentStepIndex];
    if (!currentStep) {
      return this.noMatchResult(null, false, null);
    }

    if (currentStep.toolId !== toolId) {
      return {
        matched: false,
        wrongTool: true,
        blockedReason: null,
        itemId: item.id,
        stepCompleted: false,
        itemCured: false,
        allCured: false,
        progressPercent: Math.round(item.stepProgress * 100),
        expectedToolId: currentStep.toolId,
      };
    }

    // Correct tool! Advance step progress (instant for discrete tools, gradual for continuous tools)
    const increment = currentStep.requiresProgress
      ? safeAmount * currentStep.speedMultiplier
      : 1;
    const nextProgress = clamp(item.stepProgress + increment, 0, 1);
    const stepCompleted = nextProgress >= 1;

    let nextStepIndex = item.currentStepIndex;
    let finalProgress = nextProgress;
    let cured = false;
    let xrayRevealed = item.xrayRevealed;
    let numbed = item.numbed;
    let extracted = item.extracted;

    if (toolId === 'xray' && nextProgress >= 0.4) {
      xrayRevealed = true;
    }

    if (stepCompleted) {
      if (toolId === 'syringe') numbed = true;
      if (toolId === 'pliers') extracted = true;
      if (toolId === 'xray') xrayRevealed = true;

      if (item.currentStepIndex + 1 >= item.steps.length) {
        cured = true;
        finalProgress = 1;
      } else {
        nextStepIndex = item.currentStepIndex + 1;
        finalProgress = 0;
      }
    }

    const updatedItem: TreatmentItem = {
      ...item,
      currentStepIndex: nextStepIndex,
      stepProgress: finalProgress,
      cured,
      xrayRevealed,
      numbed,
      extracted,
    };
    this.items[bestIndex] = updatedItem;

    // Update live 0..100% progress gauge for continuous actions
    if (currentStep.requiresProgress && !stepCompleted) {
      this.activeProgressGauge = {
        anchor: { ...updatedItem.anchor },
        percent: Math.round(nextProgress * 100),
        toolId,
      };
      this.gaugeDecayMs = 650;
    } else if (stepCompleted) {
      this.activeProgressGauge = null;
      this.gaugeDecayMs = 0;
    }

    // Clear hint once the hinted step completes
    if (stepCompleted && this.activeHint?.itemId === item.id) {
      this.activeHint = null;
    }

    const allCured = this.items.every((entry) => entry.cured);

    return {
      matched: true,
      wrongTool: false,
      blockedReason: null,
      itemId: updatedItem.id,
      stepCompleted,
      itemCured: cured,
      allCured,
      progressPercent: stepCompleted ? 100 : Math.round(nextProgress * 100),
      expectedToolId: currentStep.toolId,
    };
  }

  tick(dtMs: number): void {
    if (this.activeHint) {
      const nextRemaining = this.activeHint.remainingMs - dtMs;
      if (nextRemaining <= 0) {
        this.activeHint = null;
      } else {
        this.activeHint = { ...this.activeHint, remainingMs: nextRemaining };
      }
    }

    if (this.gaugeDecayMs > 0) {
      this.gaugeDecayMs = Math.max(0, this.gaugeDecayMs - dtMs);
      if (this.gaugeDecayMs === 0) {
        this.activeProgressGauge = null;
      }
    }
  }

  private noMatchResult(
    blockedReason: ToolApplyResult['blockedReason'],
    wrongTool: boolean,
    expectedToolId: ToolId | null,
  ): ToolApplyResult {
    return {
      matched: false,
      wrongTool,
      blockedReason,
      itemId: null,
      stepCompleted: false,
      itemCured: false,
      allCured: false,
      progressPercent: 0,
      expectedToolId,
    };
  }
}
