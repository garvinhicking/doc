import { describe, expect, it } from 'vitest';
import { createPrng } from '@core/prng';
import { generateHumanPatient } from '@core/patient';
import { ALL_TOOL_IDS, type ToolId } from '@core/tools';
import {
  ALL_CONDITION_KINDS,
  CONDITION_SPECS,
  TreatmentPlanState,
  createTreatmentItem,
  getTreatmentStageVisual,
} from '@core/treatments';
import { worldToHeadLocal } from '@renderer/comicPrimitives';

describe('Multi-Step Treatment Stage Visuals, X-Ray Transform & 24-Tool Coverage', () => {
  const readyCtx = {
    lightsReady: true,
    blockedByObstacle: false,
    posture: {
      mouthOpen: true,
      tongueOut: true,
      eyesClosed: false,
      droolLevel: 0,
      anxiety: 0,
      calmBoostTimerMs: 0,
    },
  };

  it('tracks cavity intermediate stages cleanly: raw -> drilledClean -> hasFilling -> hasSealant -> cured', () => {
    const plan = new TreatmentPlanState();
    const patient = generateHumanPatient(createPrng(11), 1, 'boy');
    plan.setItems([createTreatmentItem('t-1', 'cavity', patient, 2)]);

    let item = plan.getSnapshot().items[0]!;
    expect(getTreatmentStageVisual(item)).toMatchObject({
      drilledClean: false,
      hasFilling: false,
      hasSealant: false,
    });

    plan.applyToolAt('drill', item.anchor, 2, readyCtx);
    item = plan.getSnapshot().items[0]!;
    expect(getTreatmentStageVisual(item)).toMatchObject({
      drilledClean: true,
      hasFilling: false,
      hasSealant: false,
    });

    plan.applyToolAt('filling', item.anchor, 2, readyCtx);
    item = plan.getSnapshot().items[0]!;
    expect(getTreatmentStageVisual(item)).toMatchObject({
      drilledClean: true,
      hasFilling: true,
      hasSealant: false,
    });

    plan.applyToolAt('sealant', item.anchor, 2, readyCtx);
    item = plan.getSnapshot().items[0]!;
    expect(getTreatmentStageVisual(item)).toMatchObject({
      drilledClean: true,
      hasFilling: true,
      hasSealant: true,
    });

    plan.applyToolAt('dryer', item.anchor, 2, readyCtx);
    item = plan.getSnapshot().items[0]!;
    expect(item.cured).toBe(true);
    expect(getTreatmentStageVisual(item)).toMatchObject({
      drilledClean: false,
      hasFilling: false,
      hasSealant: false,
    });
  });

  it('tilts crooked-tooth with alternating even/odd angles and straightens to 0 rad after expander', () => {
    const plan = new TreatmentPlanState();
    const patient = generateHumanPatient(createPrng(22), 1, 'girl');
    plan.setItems([
      createTreatmentItem('t-even', 'crooked-tooth', patient, 2),
      createTreatmentItem('t-odd', 'crooked-tooth', patient, 3),
    ]);

    const [evenItem, oddItem] = plan.getSnapshot().items;
    const evenStage = getTreatmentStageVisual(evenItem!);
    const oddStage = getTreatmentStageVisual(oddItem!);
    expect(evenStage.crookedAngleRad).toBeLessThan(-0.15);
    expect(oddStage.crookedAngleRad).toBeGreaterThan(0.15);

    plan.applyToolAt('expander', oddItem!.anchor, 2, readyCtx);
    const after = getTreatmentStageVisual(plan.getSnapshot().items[1]!);
    expect(after.isExpanded).toBe(true);
    expect(after.crookedAngleRad).toBe(0);
  });

  it('tracks full chocolate-stain (foam -> brushed -> rinsed) and root-inflammation (xray -> mouthwash -> filling -> sealant -> cured)', () => {
    const plan = new TreatmentPlanState();
    const patient = generateHumanPatient(createPrng(33), 1, 'man');
    plan.setItems([
      createTreatmentItem('t-choc', 'chocolate-stain', patient, 1),
      createTreatmentItem('t-root', 'root-inflammation', patient, 5),
      createTreatmentItem('t-broken', 'broken-tooth', patient, 4),
    ]);

    const [choc, root, broken] = plan.getSnapshot().items;

    // chocolate-stain: foam-paste -> toothbrush (hasBrushed = true, hasFoam = false) -> water-spray (cured)
    plan.applyToolAt('foam-paste', choc!.anchor, 2, readyCtx);
    expect(getTreatmentStageVisual(plan.getSnapshot().items[0]!)).toMatchObject({
      hasFoam: true,
      hasBrushed: false,
    });
    plan.applyToolAt('toothbrush', choc!.anchor, 2, readyCtx);
    expect(getTreatmentStageVisual(plan.getSnapshot().items[0]!)).toMatchObject({
      hasFoam: false,
      hasBrushed: true,
    });
    plan.applyToolAt('water-spray', choc!.anchor, 2, readyCtx);
    expect(plan.getSnapshot().items[0]!.cured).toBe(true);
    expect(getTreatmentStageVisual(plan.getSnapshot().items[0]!).hasBrushed).toBe(
      false,
    );

    // root-inflammation: xray -> mouthwash -> filling -> sealant -> cured
    plan.applyToolAt('xray', root!.anchor, 2, readyCtx);
    expect(plan.getSnapshot().items[1]!.xrayRevealed).toBe(true);
    plan.applyToolAt('mouthwash', root!.anchor, 2, readyCtx);
    expect(getTreatmentStageVisual(plan.getSnapshot().items[1]!).hasMouthwash).toBe(
      true,
    );
    plan.applyToolAt('filling', root!.anchor, 2, readyCtx);
    expect(getTreatmentStageVisual(plan.getSnapshot().items[1]!).hasFilling).toBe(
      true,
    );
    plan.applyToolAt('sealant', root!.anchor, 2, readyCtx);
    expect(plan.getSnapshot().items[1]!.cured).toBe(true);

    // broken-tooth glue stage
    plan.applyToolAt('drill', broken!.anchor, 2, readyCtx);
    plan.applyToolAt('glue', broken!.anchor, 2, readyCtx);
    expect(getTreatmentStageVisual(plan.getSnapshot().items[2]!).hasGlue).toBe(
      true,
    );
  });

  it('clamps out-of-range currentStepIndex safely and validates all 24 ToolIds', () => {
    const patient = generateHumanPatient(createPrng(44), 1, 'woman');
    const base = createTreatmentItem('t-guard', 'cavity', patient, 0);
    expect(
      getTreatmentStageVisual({ ...base, currentStepIndex: -1 }).completedTools,
    ).toHaveLength(0);
    expect(
      getTreatmentStageVisual({ ...base, currentStepIndex: 99 }).completedTools,
    ).toHaveLength(base.steps.length);

    const validSet = new Set<ToolId>(ALL_TOOL_IDS);
    expect(ALL_TOOL_IDS).toHaveLength(24);
    for (const kind of ALL_CONDITION_KINDS) {
      const spec = CONDITION_SPECS[kind];
      expect(spec.steps.length).toBeGreaterThan(0);
      for (const toolId of spec.steps) {
        expect(validSet.has(toolId)).toBe(true);
      }
    }
  });

  it('transforms world X-ray scanner coordinates accurately into pivoted/scaled headLayer local space', () => {
    const pivot = { x: 960, y: 468 };
    // Identity at rest
    expect(
      worldToHeadLocal({ x: 1000, y: 585 }, pivot, { x: 960, y: 468 }, { x: 1, y: 1 }),
    ).toEqual({ x: 1000, y: 585 });

    // Shifted by headTurnX (+60) & headShake (-20) + bounce squash (1.05, 0.95)
    const local = worldToHeadLocal(
      { x: 1000, y: 585 },
      pivot,
      { x: 960 + 40, y: 468 + 10 },
      { x: 1.05, y: 0.95 },
    );
    expect(local.x).toBeCloseTo(960, 5);
    expect(local.y).toBeCloseTo(468 + 107 / 0.95, 4);

    // Safe guard on 0 / NaN scale
    const safe = worldToHeadLocal(
      { x: 980, y: 500 },
      pivot,
      { x: 960, y: 468 },
      { x: 0, y: Number.NaN },
    );
    expect(safe).toEqual({ x: 980, y: 500 });
  });
});
