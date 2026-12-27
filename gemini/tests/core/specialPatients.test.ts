import { describe, expect, it } from 'vitest';
import { GameEngine } from '@core/engine';
import type { CoreEvent } from '@core/events';
import {
  ALL_MOUTH_OBSTACLES,
  OBSTACLE_HIT_RADIUS_PX,
  advanceObstacleRemoval,
  createMouthObstacle,
  generateMouthObstacle,
  hitTestMouthObstacle,
  isAdultExtraObstacle,
} from '@core/obstacles';
import { PatientController } from '@core/patient';
import { createPrng } from '@core/prng';
import {
  SPECIAL_SPECIES_LIST,
  generateSpecialPatient,
} from '@core/specialPatients';

describe('Special Patients (all 11) & Mouth Obstacles', () => {
  it('generates all 11 special comic patients deterministically with their signature traits and valid vampire fang slot', () => {
    const prngA = createPrng(202611);
    const prngB = createPrng(202611);
    expect(SPECIAL_SPECIES_LIST).toHaveLength(11);

    const bySpecies = new Map(
      SPECIAL_SPECIES_LIST.map((species, idx) => {
        const a = generateSpecialPatient(prngA, species, idx + 1);
        const b = generateSpecialPatient(prngB, species, idx + 1);
        expect(a).toEqual(b);
        return [species, a] as const;
      }),
    );

    expect(bySpecies.get('superhero')?.specialTraits.maskColorHex).toBeTruthy();
    expect(bySpecies.get('rabbit')?.appearance.toothShape).toBe('buck-teeth');
    expect(bySpecies.get('rabbit')?.specialTraits.preferredDebrisKind).toBe('carrot-piece');
    expect(bySpecies.get('lion')?.specialTraits.roarsOnOpenMouth).toBe(true);
    expect(bySpecies.get('dog')?.specialTraits.pantsFrequently).toBe(true);
    expect(bySpecies.get('cat')?.specialTraits.purrsOnReassure).toBe(true);
    expect(bySpecies.get('cat')?.specialTraits.preferredDebrisKind).toBe('fishbone');
    expect(bySpecies.get('yeti')?.specialTraits.hasIcicles).toBe(true);
    expect(bySpecies.get('dinosaur')?.appearance.toothShape).toBe('extra-pointy');
    expect(bySpecies.get('dinosaur')?.specialTraits.preferredDebrisKind).toBe('dino-bone');
    expect(bySpecies.get('sloth')?.specialTraits.animationTimeScale).toBeLessThan(0.4);
    expect(bySpecies.get('sloth')?.specialTraits.drowsyDozeEnabled).toBe(true);
    expect(bySpecies.get('meerkat')?.specialTraits.nervousEyeScan).toBe(true);
    expect(bySpecies.get('pirate')?.specialTraits.wantsGoldTooth).toBe(true);

    const fangSlot = bySpecies.get('vampire')?.specialTraits.brokenVampireFangSlot;
    expect(fangSlot).not.toBeNull();
    expect(fangSlot!).toBeGreaterThanOrEqual(0);
    expect(fangSlot!).toBeLessThanOrEqual(7);
  });

  it('mixes humans and special patients without repeating the same special species twice in a row and attaches long-beard automatically', () => {
    const prng = createPrng(9911);
    const controller = new PatientController(prng);

    let humanCount = 0;
    let specialCount = 0;
    let prevSpecial: string | null = null;
    let sawLongBeardObstacle = false;

    for (let i = 1; i <= 50; i++) {
      const p = controller.spawnNextPatient(prng, i, { allowAdultExtras: false });
      if (p.specialTraits.specialSpecies) {
        specialCount++;
        expect(p.specialTraits.specialSpecies).not.toBe(prevSpecial);
        prevSpecial = p.specialTraits.specialSpecies;
      } else {
        humanCount++;
        prevSpecial = null;
      }
      if (p.obstacle) {
        expect(isAdultExtraObstacle(p.obstacle.kind)).toBe(false);
      }
      if (p.appearance.beardStyle === 'long-beard') {
        expect(p.obstacle?.kind).toBe('long-beard');
        expect(p.obstacle?.requiresShaver).toBe(true);
        sawLongBeardObstacle = true;
      }
    }

    expect(humanCount).toBeGreaterThan(5);
    expect(specialCount).toBeGreaterThan(5);
    expect(sawLongBeardObstacle).toBe(true);
  });

  it('makes all 3 lamps wobble when the lion says "Aaah!" and makes the cat purr happily on reassure', () => {
    const lionEngine = new GameEngine({ seed: 101 });
    const lionEvents: CoreEvent[] = [];
    lionEngine.events.onAny((e) => lionEvents.push(e));
    lionEngine.startSession({ playerCount: 1 }, { forceSpecial: 'lion' });

    lionEngine.applySpeechCommand('open-mouth');
    const lamps = lionEngine.getPracticeRoomSnapshot().lamps;
    expect(lamps.every((l) => l.wobble > 1)).toBe(true);
    expect(
      lionEvents.some((e) => e.type === 'audio:cue' && e.cueId === 'special:lion-roar'),
    ).toBe(true);

    const catEngine = new GameEngine({ seed: 202 });
    const catEvents: CoreEvent[] = [];
    catEngine.events.onAny((e) => catEvents.push(e));
    catEngine.startSession({ playerCount: 1 }, { forceSpecial: 'cat' });

    catEngine.applySpeechCommand('reassure');
    expect(catEngine.getPatientSnapshot().animation.emotion).toBe('happy');
    expect(
      catEvents.some((e) => e.type === 'audio:cue' && e.cueId === 'special:cat-purr'),
    ).toBe(true);
  });

  it('simulates sloth drowsiness + tap/command wakeup, meerkat left/right eye scanning, and panting dog tongue disruptions', () => {
    // Sloth dozes off gradually, wakes up on tap AND on open-mouth
    const slothEngine = new GameEngine({ seed: 303 });
    slothEngine.startSession({ playerCount: 1 }, { forceSpecial: 'sloth' });
    for (let i = 0; i < 60; i++) {
      slothEngine.tick(50);
    }
    expect(slothEngine.getPatientSnapshot().animation.drowsiness).toBeGreaterThan(0.3);
    slothEngine.handlePointerSamples([
      { pointerId: 1, phase: 'down', x: 960, y: 400, timestampMs: 10 },
      { pointerId: 1, phase: 'up', x: 960, y: 400, timestampMs: 25 },
    ]);
    expect(slothEngine.getPatientSnapshot().animation.drowsiness).toBe(0);

    for (let i = 0; i < 60; i++) {
      slothEngine.tick(50);
    }
    expect(slothEngine.getPatientSnapshot().animation.drowsiness).toBeGreaterThan(0.3);
    slothEngine.applySpeechCommand('open-mouth');
    expect(slothEngine.getPatientSnapshot().animation.drowsiness).toBe(0);

    // Meerkat scans eyes between left (< 0) and right (> 0)
    const meerkatEngine = new GameEngine({ seed: 404 });
    meerkatEngine.startSession({ playerCount: 1 }, { forceSpecial: 'meerkat' });
    const seenLooks = new Set<number>();
    for (let i = 0; i < 60; i++) {
      meerkatEngine.tick(50);
      const look = meerkatEngine.getPatientSnapshot().animation.eyeLookX;
      if (look !== 0) seenLooks.add(Math.sign(look));
    }
    expect(seenLooks.has(-1)).toBe(true);
    expect(seenLooks.has(1)).toBe(true);

    // Dog pants frequently -> tongue-out disruption triggers quickly once mouth is open & lights ready
    const dogEngine = new GameEngine({ seed: 505 });
    dogEngine.startSession({ playerCount: 1 }, { forceSpecial: 'dog' });
    for (const slot of ['left', 'top', 'right'] as const) {
      dogEngine.practiceRoom.activateLampControl(slot);
      dogEngine.practiceRoom.snapLampToMouth(slot);
    }
    dogEngine.applySpeechCommand('open-mouth');
    let tonguePopped = false;
    for (let i = 0; i < 160; i++) {
      dogEngine.tick(50);
      if (dogEngine.getPracticeRoomSnapshot().posture.tongueOut) {
        tonguePopped = true;
        break;
      }
    }
    expect(tonguePopped).toBe(true);
  });

  it('enforces allowAdultExtras, blocks treatment readiness until obstacle is removed, and guards obstacle helpers', () => {
    expect(ALL_MOUTH_OBSTACLES).toHaveLength(9);

    // Parent toggle OFF -> never generates cigarette or bubble-pipe even for 60 adults
    const prngOff = createPrng(606);
    for (let i = 0; i < 60; i++) {
      const obs = generateMouthObstacle(prngOff, {
        isAdult: true,
        allowAdultExtras: false,
        hasLongBeard: false,
        spawnProbability: 1,
      });
      expect(obs).not.toBeNull();
      expect(isAdultExtraObstacle(obs!.kind)).toBe(false);
    }

    // Parent toggle ON -> both adult extras appear for adults, never for kids
    const prngOn = createPrng(707);
    const seenAdultKinds = new Set<string>();
    for (let i = 0; i < 120; i++) {
      const adultObs = generateMouthObstacle(prngOn, {
        isAdult: true,
        allowAdultExtras: true,
        hasLongBeard: false,
        spawnProbability: 1,
      });
      seenAdultKinds.add(adultObs!.kind);

      const kidObs = generateMouthObstacle(prngOn, {
        isAdult: false,
        allowAdultExtras: true,
        hasLongBeard: false,
        spawnProbability: 1,
      });
      expect(isAdultExtraObstacle(kidObs!.kind)).toBe(false);
    }
    expect(seenAdultKinds.has('cigarette')).toBe(true);
    expect(seenAdultKinds.has('bubble-pipe')).toBe(true);

    // Guard advanceObstacleRemoval & hitTestMouthObstacle
    const gum = createMouthObstacle('bubblegum');
    expect(advanceObstacleRemoval(gum, Number.NaN)).toBe(gum);
    expect(advanceObstacleRemoval(gum, -0.5)).toBe(gum);
    expect(hitTestMouthObstacle(null, gum.anchor)).toBe(false);
    expect(hitTestMouthObstacle(gum, gum.anchor)).toBe(true);
    expect(
      hitTestMouthObstacle(gum, {
        x: gum.anchor.x + OBSTACLE_HIT_RADIUS_PX + 20,
        y: gum.anchor.y,
      }),
    ).toBe(false);

    // Interactive readiness blocking + 2x tap removal + shaver-only long-beard + deep-clone immutability
    const engine = new GameEngine({ seed: 808 });
    const events: CoreEvent[] = [];
    engine.events.onAny((e) => events.push(e));
    engine.startSession({ playerCount: 1 });

    for (const slot of ['left', 'top', 'right'] as const) {
      engine.practiceRoom.activateLampControl(slot);
      engine.practiceRoom.snapLampToMouth(slot);
    }
    engine.applySpeechCommand('open-mouth');

    // Attach party horn -> blocks canTreatTeeth until removed by 2 quick taps
    const horn = createMouthObstacle('party-horn');
    engine.patient.setObstacle(horn);
    expect(engine.getTreatmentReadiness().blockedByObstacle).toBe(true);
    expect(engine.getTreatmentReadiness().canTreatTeeth).toBe(false);

    // Anchor snapshot deep-clone immutability check
    const snap = engine.getPatientSnapshot();
    (snap.obstacle!.anchor as { x: number }).x = -9999;
    expect(engine.getPatientSnapshot().obstacle!.anchor.x).toBe(horn.anchor.x);

    for (let tap = 0; tap < 2; tap++) {
      engine.handlePointerSamples([
        { pointerId: 1, phase: 'down', x: horn.anchor.x, y: horn.anchor.y, timestampMs: tap * 40 + 10 },
        { pointerId: 1, phase: 'up', x: horn.anchor.x, y: horn.anchor.y, timestampMs: tap * 40 + 20 },
      ]);
    }

    expect(engine.patient.hasActiveObstacle()).toBe(false);
    expect(engine.getTreatmentReadiness().blockedByObstacle).toBe(false);
    expect(engine.getTreatmentReadiness().canTreatTeeth).toBe(true);
    expect(
      events.some((e) => e.type === 'audio:cue' && e.cueId === 'obstacle:removed:party-horn'),
    ).toBe(true);

    // long-beard requires shaver: bare taps do NOT remove it, while progressObstacle lowers beardCoverage
    const beard = createMouthObstacle('long-beard');
    engine.patient.setObstacle(beard);
    engine.patient.mutateAppearance({ beardStyle: 'long-beard', beardCoverage: 1 });
    engine.handlePointerSamples([
      { pointerId: 1, phase: 'down', x: beard.anchor.x, y: beard.anchor.y, timestampMs: 200 },
      { pointerId: 1, phase: 'up', x: beard.anchor.x, y: beard.anchor.y, timestampMs: 215 },
    ]);
    expect(engine.patient.hasActiveObstacle()).toBe(true);

    engine.patient.progressObstacle(0.5);
    expect(engine.getPatientSnapshot().appearance.beardCoverage).toBeCloseTo(0.5, 4);
    engine.patient.progressObstacle(0.6);
    expect(engine.patient.hasActiveObstacle()).toBe(false);
    expect(engine.getPatientSnapshot().appearance.beardCoverage).toBe(0);
  });
});
