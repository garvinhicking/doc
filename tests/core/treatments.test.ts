import { describe, expect, it } from 'vitest';
import { GameEngine } from '@core/engine';
import type { CoreEvent } from '@core/events';
import { createMouthObstacle } from '@core/obstacles';
import { generateHumanPatient } from '@core/patient';
import { createPrng } from '@core/prng';
import { generateSpecialPatient } from '@core/specialPatients';
import {
  ALL_TOOL_IDS,
  TOOL_CATALOG,
  TRAY_DEFINITIONS,
  type ToolId,
} from '@core/tools';
import {
  ALL_CONDITION_KINDS,
  CONDITION_SPECS,
  TreatmentPlanState,
  createTreatmentItem,
  generateTreatmentPlan,
} from '@core/treatments';

describe('Dental Conditions (15), Tools (24 in 4x6 Trays), and Hint System', () => {
  it('organizes all 24 tools uniquely into 4 trays of 6 tools and uses every tool across conditions or care utilities', () => {
    expect(ALL_TOOL_IDS).toHaveLength(24);
    expect(TRAY_DEFINITIONS).toHaveLength(4);

    const trayTools = new Set<ToolId>();
    for (const tray of TRAY_DEFINITIONS) {
      expect(tray.tools).toHaveLength(6);
      for (const toolId of tray.tools) {
        expect(trayTools.has(toolId)).toBe(false);
        expect(TOOL_CATALOG[toolId].trayIndex).toBe(tray.index);
        trayTools.add(toolId);
      }
    }
    expect(trayTools.size).toBe(24);

    const usedTools = new Set<ToolId>(['shaver', 'suction']);
    for (const kind of ALL_CONDITION_KINDS) {
      for (const toolId of CONDITION_SPECS[kind].steps) {
        usedTools.add(toolId);
      }
    }
    expect(usedTools.size).toBe(24);
  });

  it('resolves every one of the 15 conditions deterministically, reveals x-ray root, and decays gauge cleanly', () => {
    const patient = generateHumanPatient(createPrng(101), 1, 'boy');
    const readyContext = {
      lightsReady: true,
      blockedByObstacle: false,
      posture: {
        mouthOpen: true,
        tongueOut: true,
        eyesClosed: false,
        anxiety: 0.2,
        droolLevel: 0.1,
        calmBoostTimerMs: 0,
      },
    };

    expect(ALL_CONDITION_KINDS).toHaveLength(15);

    for (const kind of ALL_CONDITION_KINDS) {
      const state = new TreatmentPlanState();
      const item = createTreatmentItem(`fixture-${kind}`, kind, patient, 3);
      state.setItems([item]);

      if (kind === 'root-inflammation') {
        expect(state.getSnapshot().items[0]?.xrayRevealed).toBe(false);
      }

      for (const step of item.steps) {
        if (step.requiresProgress) {
          const partial = state.applyToolAt(step.toolId, item.anchor, 0.45, readyContext);
          expect(partial.matched).toBe(true);
          expect(partial.stepCompleted).toBe(false);
          expect(partial.progressPercent).toBe(45);
          expect(state.getSnapshot().activeProgressGauge?.percent).toBe(45);

          if (kind === 'root-inflammation' && step.toolId === 'xray') {
            expect(state.getSnapshot().items[0]?.xrayRevealed).toBe(true);
          }

          // Gauge decays after idle ticks
          state.tick(700);
          expect(state.getSnapshot().activeProgressGauge).toBeNull();

          const finished = state.applyToolAt(step.toolId, item.anchor, 0.7, readyContext);
          expect(finished.matched).toBe(true);
          expect(finished.stepCompleted).toBe(true);
        } else {
          const done = state.applyToolAt(step.toolId, item.anchor, 0.5, readyContext);
          expect(done.matched).toBe(true);
          expect(done.stepCompleted).toBe(true);
        }
      }

      expect(state.getSnapshot().allCured).toBe(true);
      expect(state.getSnapshot().remainingCount).toBe(0);
    }
  });

  it('enforces blocked reasons, allows treating lips with mouth closed, guards invalid amounts, and scales difficulty 1..5 with unique teeth', () => {
    const prng = createPrng(5151);
    const patient = generateHumanPatient(prng, 1, 'girl');

    // Difficulty 1..5 produces 2..6 conditions with strictly unique tooth indices
    for (let diff = 1; diff <= 5; diff++) {
      const plan = generateTreatmentPlan(prng, patient, diff);
      expect(plan).toHaveLength(1 + diff);
      const toothIds = plan
        .map((i) => i.toothIndex)
        .filter((idx): idx is number => idx !== null);
      expect(new Set(toothIds).size).toBe(toothIds.length);
    }

    // Blocked reasons & dry-lips treatable while mouth closed
    const state = new TreatmentPlanState();
    const cavity = createTreatmentItem('t1', 'cavity', patient, 3);
    const lips = createTreatmentItem('t2', 'dry-lips', patient, null);
    state.setItems([cavity, lips]);

    const closedPosture = {
      mouthOpen: false,
      tongueOut: false,
      eyesClosed: false,
      anxiety: 0.2,
      droolLevel: 0.1,
      calmBoostTimerMs: 0,
    };

    // Invalid amounts return safe no-match
    expect(
      state.applyToolAt('drill', cavity.anchor, 0, {
        lightsReady: true,
        blockedByObstacle: false,
        posture: { ...closedPosture, mouthOpen: true },
      }).matched,
    ).toBe(false);
    expect(
      state.applyToolAt('drill', cavity.anchor, Number.NaN, {
        lightsReady: true,
        blockedByObstacle: false,
        posture: { ...closedPosture, mouthOpen: true },
      }).matched,
    ).toBe(false);

    // Blocked by lights
    expect(
      state.applyToolAt('drill', cavity.anchor, 0.5, {
        lightsReady: false,
        blockedByObstacle: false,
        posture: { ...closedPosture, mouthOpen: true },
      }).blockedReason,
    ).toBe('lights');

    // Blocked by obstacle
    expect(
      state.applyToolAt('drill', cavity.anchor, 0.5, {
        lightsReady: true,
        blockedByObstacle: true,
        posture: { ...closedPosture, mouthOpen: true },
      }).blockedReason,
    ).toBe('obstacle');

    // Cavity blocked when mouth closed, but dry-lips CAN be treated with mouth closed!
    expect(
      state.applyToolAt('drill', cavity.anchor, 0.5, {
        lightsReady: true,
        blockedByObstacle: false,
        posture: closedPosture,
      }).blockedReason,
    ).toBe('mouth-closed');

    const lipRes = state.applyToolAt('lip-balm', lips.anchor, 1, {
      lightsReady: true,
      blockedByObstacle: false,
      posture: closedPosture,
    });
    expect(lipRes.matched).toBe(true);
    expect(lipRes.itemCured).toBe(true);
  });

  it('assigns signature conditions to rabbit, cat, dinosaur, yeti, pirate, and vampire', () => {
    const prng = createPrng(3030);

    const rabbitPlan = generateTreatmentPlan(
      prng,
      generateSpecialPatient(prng, 'rabbit', 1),
      2,
    );
    expect(
      rabbitPlan.some(
        (i) => i.kind === 'food-debris' && i.debrisVisual === 'carrot-piece',
      ),
    ).toBe(true);

    const catPlan = generateTreatmentPlan(
      prng,
      generateSpecialPatient(prng, 'cat', 2),
      2,
    );
    expect(
      catPlan.some(
        (i) => i.kind === 'food-debris' && i.debrisVisual === 'fishbone',
      ),
    ).toBe(true);

    const dinoPlan = generateTreatmentPlan(
      prng,
      generateSpecialPatient(prng, 'dinosaur', 3),
      2,
    );
    expect(
      dinoPlan.some(
        (i) => i.kind === 'food-debris' && i.debrisVisual === 'dino-bone',
      ),
    ).toBe(true);

    const yetiPlan = generateTreatmentPlan(
      prng,
      generateSpecialPatient(prng, 'yeti', 4),
      2,
    );
    expect(yetiPlan.some((i) => i.kind === 'icicles')).toBe(true);

    const piratePlan = generateTreatmentPlan(
      prng,
      generateSpecialPatient(prng, 'pirate', 5),
      2,
    );
    expect(piratePlan.some((i) => i.resultVisual === 'gold-tooth')).toBe(true);

    const vampire = generateSpecialPatient(prng, 'vampire', 6);
    const vampirePlan = generateTreatmentPlan(prng, vampire, 2);
    expect(
      vampirePlan.some(
        (i) =>
          i.kind === 'broken-tooth' &&
          i.toothIndex === vampire.specialTraits.brokenVampireFangSlot,
      ),
    ).toBe(true);
  });

  it('guards phase, debounces wrong/suction audio, hit-tests shaver, expires hints, and completes full pirate victory flow', () => {
    const engine = new GameEngine({ seed: 4242 });
    const events: CoreEvent[] = [];
    engine.events.onAny((e) => events.push(e));

    // Outside 'playing' phase -> requestHint returns null and applyToolAt is a safe no-op
    expect(engine.requestHint()).toBeNull();
    expect(engine.applyToolAt('drill', { x: 960, y: 585 }, 1).matched).toBe(false);

    engine.startSession({ playerCount: 1 }, { forceSpecial: 'pirate' });
    engine.patient.setObstacle(null);

    for (const slot of ['left', 'top', 'right'] as const) {
      engine.practiceRoom.activateLampControl(slot);
      engine.practiceRoom.snapLampToMouth(slot);
    }
    engine.applySpeechCommand('open-mouth');

    // Hint lifecycle: requestHint -> expires after 6000ms
    const tempHint = engine.requestHint();
    expect(tempHint).not.toBeNull();
    for (let i = 0; i < 120; i++) {
      engine.tick(50);
    }
    expect(engine.getTreatmentSnapshot().activeHint).toBeNull();

    // Re-open mouth in case autonomous disruption closed it during 6s wait
    engine.applySpeechCommand('open-mouth');
    const firstHint = engine.requestHint()!;
    expect(firstHint.requiredTrayIndex).toBe(
      TOOL_CATALOG[firstHint.requiredToolId].trayIndex,
    );

    // Wrong tool audio debounce: 5 rapid calls emit tool:wrong audio only ONCE
    const wrongTool: ToolId =
      firstHint.requiredToolId === 'drill' ? 'toothbrush' : 'drill';
    const wrongBefore = events.filter(
      (e) => e.type === 'audio:cue' && e.cueId === 'tool:wrong',
    ).length;
    for (let i = 0; i < 5; i++) {
      const res = engine.applyToolAt(wrongTool, firstHint.anchor, 0.5);
      expect(res.wrongTool).toBe(true);
    }
    const wrongAfter = events.filter(
      (e) => e.type === 'audio:cue' && e.cueId === 'tool:wrong',
    ).length;
    expect(wrongAfter - wrongBefore).toBe(1);

    // Follow hints all the way to victory!
    let guard = 0;
    while (engine.getPhase() === 'playing' && guard < 40) {
      guard++;
      const hint = engine.requestHint();
      if (!hint) break;
      engine.applyToolAt(hint.requiredToolId, hint.anchor, 1);
    }

    expect(engine.getPhase()).toBe('victory');
    expect(engine.getTreatmentSnapshot().remainingCount).toBe(0);
    expect(engine.getTreatmentSnapshot().hasGoldTooth).toBe(true);
    expect(engine.getSessionSnapshot().practiceWall).toHaveLength(1);
    expect(
      engine.getSessionSnapshot().practiceWall[0]?.visualSummary.hasGoldTooth,
    ).toBe(true);

    // Shaver hit-test: far away (0, 0) does NOT shave beard; touching beard shaves it cleanly
    engine.advanceToNextPatient();
    const beard = createMouthObstacle('long-beard');
    engine.patient.setObstacle(beard);
    engine.patient.mutateAppearance({ beardStyle: 'long-beard', beardCoverage: 1 });
    engine.applyToolAt('shaver', { x: 0, y: 0 }, 1);
    expect(engine.patient.hasActiveObstacle()).toBe(true);

    engine.applyToolAt('shaver', beard.anchor, 1);
    expect(engine.patient.hasActiveObstacle()).toBe(false);

    // Suction clears drool and debounces rapid calls
    engine.applySpeechCommand('open-mouth');
    engine.practiceRoom.applyExternalReaction({ droolLevel: 0.9 });
    const suctionBefore = events.filter(
      (e) => e.type === 'audio:cue' && e.cueId === 'tool:suction',
    ).length;
    engine.applyToolAt('suction', { x: 960, y: 585 }, 0.4);
    engine.applyToolAt('suction', { x: 960, y: 585 }, 0.4);
    const suctionAfter = events.filter(
      (e) => e.type === 'audio:cue' && e.cueId === 'tool:suction',
    ).length;
    expect(suctionAfter - suctionBefore).toBe(1);
    expect(engine.getPracticeRoomSnapshot().posture.droolLevel).toBeLessThan(0.35);
  });
});
